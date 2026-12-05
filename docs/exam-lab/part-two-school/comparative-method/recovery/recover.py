"""Recover only sealed explicit provider throttles. Default mode checks local evidence without contacting the provider."""
import argparse, base64, fcntl, gzip, http.client, json, os, signal, sqlite3, time, urllib.error, urllib.request
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from prepare import MODEL,TERMINAL,compact,ledger_digest,sha

ENDPOINT='https://cheapdev.store/v1/chat/completions'
CUTOFF=datetime.fromisoformat('2026-12-05T20:42:00+00:00').timestamp()
MAX_ATTEMPTS=3
INTERVAL=5
def readplan(path,digest):
    encoded=path.read_bytes()
    if sha(encoded)!=digest:raise ValueError('wrong sealed plan digest')
    plan=json.loads(gzip.decompress(encoded))
    if plan.get('version')!=1 or plan['source_state'] not in TERMINAL:raise ValueError('plan made from a running or unrecognized snapshot')
    seen=set()
    for job in plan['jobs']:
        key=job['role'],job['task_id']; body=base64.b64decode(job['body_b64'],validate=True)
        if key in seen or job['original_error'] not in ('HTTP 429','HTTP 529') or sha(body)!=job['request_sha256'] or json.loads(body)['model']!=MODEL:raise ValueError('invalid job or request body')
        seen.add(key)
    return plan
def check_live_source(evidence,plan):
    db=sqlite3.connect((evidence/'ledger.sqlite').resolve().as_uri()+'?mode=ro',uri=True)
    try:rows=list(db.execute('SELECT role,id,result FROM records'))
    finally:db.close()
    if len(rows)!=plan['original_jobs'] or ledger_digest(rows)!=plan['source_ledger_sha256']:raise ValueError('source ledger diverged from pinned Git snapshot')
    progress=json.loads((evidence/'progress.json').read_text())
    if progress['state']!=plan['source_state'] or progress['updated_at']!=plan['source_updated_at']:raise ValueError('live progress differs from the pinned terminal checkpoint')
    lookup={(r,i):v for r,i,v in rows};ids=set()
    for _,_,text in rows:
        p=json.loads(text).get('provider_id')
        if p:ids.add(p)
    if len(ids)!=plan['original_receipts']:raise ValueError('source provider count mismatch')
    for job in plan['jobs']:
        original=lookup[(job['role'],job['task_id'])];row=json.loads(original)
        if row.get('provider_id') or row.get('usage') or row['error']!=job['original_error'] or sha(original.encode())!=job['original_record_sha256'] or row['request_sha256']!=job['request_sha256']:raise ValueError('job is not the exact original refusal')
    return ids
def database(path,commit,plan_sha):
    db=sqlite3.connect(path)
    db.execute('PRAGMA synchronous=FULL')
    db.execute('CREATE TABLE IF NOT EXISTS identity(source TEXT PRIMARY KEY,plan TEXT NOT NULL)')
    db.execute('CREATE TABLE IF NOT EXISTS attempts(n INTEGER PRIMARY KEY,role TEXT,task_id TEXT,attempt INTEGER,state TEXT,not_before REAL,result TEXT,UNIQUE(role,task_id,attempt))')
    old=list(db.execute('SELECT source,plan FROM identity'))
    if old and old!=[(commit,plan_sha)]:
        db.close();raise ValueError('another recovery plan already owns this source ledger')
    if not old:db.execute('INSERT INTO identity VALUES(?,?)',(commit,plan_sha));db.commit()
    return db
def delay_after(value,attempt):
    if value and value.strip().isdigit():seconds=int(value.strip())
    else:
        try:seconds=(parsedate_to_datetime(value)-datetime.now(timezone.utc)).total_seconds()
        except (ValueError,TypeError,AttributeError):seconds=0
    return max(10*(2**(attempt-1)),seconds,INTERVAL)
def immutable(path,raw):
    if path.exists():
        if path.read_bytes()!=raw:raise ValueError('immutable output collision '+path.name)
        return
    temporary=path.with_suffix('.writing')
    with temporary.open('wb') as f:f.write(raw);f.flush();os.fsync(f.fileno())
    os.link(temporary,path);temporary.unlink()
def snapshot(db,folder,plan,plan_sha):
    records=folder/'records';records.mkdir(exist_ok=True)
    known=set();tokens={'prompt_tokens':0,'completion_tokens':0,'total_tokens':0};states={};nonempty=0
    for n,state,text in db.execute('SELECT n,state,result FROM attempts ORDER BY n'):
        states[state]=states.get(state,0)+1
        if not text:continue
        row=json.loads(text);raw=(compact(row)+'\n').encode()
        immutable(records/f'{n:05d}-{sha(raw)[:16]}.json',raw)
        if state!='receipt':continue
        if row['provider_id'] in known:raise ValueError('duplicate recovery receipts')
        known.add(row['provider_id']);nonempty+=bool(row['answer'].strip())
        for k in tokens:tokens[k]+=row['usage'][k]
    summary={'source_commit':plan['source_commit'],'source_ledger_sha256':plan['source_ledger_sha256'],'sealed_plan_sha256':plan_sha,'eligible_pairs':len(plan['jobs']),'recovery_provider_receipts':len(known),'nonempty_recovery_answers':nonempty,'usage':tokens,'attempt_states':states,'cutoff_utc':'2026-12-05T20:42:00Z'}
    tmp=folder/'progress.new';tmp.write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n');os.replace(tmp,folder/'progress.json')
    return summary
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None
def deadline_interrupt(signum,frame):
    raise TimeoutError('request deadline')
def call(body,key,seconds):
    req=urllib.request.Request(ENDPOINT,data=body,headers={'Content-Type':'application/json','Authorization':'Bearer '+key})
    old_handler=signal.signal(signal.SIGALRM,deadline_interrupt)
    previous_timer=signal.setitimer(signal.ITIMER_REAL,seconds)
    try:
        with urllib.request.build_opener(NoRedirect).open(req,timeout=seconds) as response: data=response.read()
    except urllib.error.HTTPError as e:
        # Only an explicit throttle without a successful completion may be retried.
        if e.code in (429,529):return 'throttle',{'http_status':e.code,'retry_after':e.headers.get('Retry-After','')}
        return ('provider_blocked' if e.code in (401,402,403) else 'ambiguous'),{'http_status':e.code}
    except (OSError,http.client.HTTPException) as e:
        return 'ambiguous',{'error_type':type(e).__name__}
    finally:
        signal.setitimer(signal.ITIMER_REAL,0)
        signal.signal(signal.SIGALRM,old_handler)
        if previous_timer[0]:signal.setitimer(signal.ITIMER_REAL,*previous_timer)
    digest=sha(data)
    try:
        j=json.loads(data);u=j['usage'];choice=j['choices'][0];ans=choice['message']['content'];receipt=j['id']
        if j['model']!=MODEL or not isinstance(receipt,str) or not receipt or not isinstance(ans,str) or not all(type(u[k])==int and u[k]>=0 for k in ('prompt_tokens','completion_tokens','total_tokens')) or u['prompt_tokens']+u['completion_tokens']!=u['total_tokens']:raise ValueError
        return 'receipt',{'provider_id':receipt,'model':j['model'],'usage':u,'finish_reason':choice.get('finish_reason'),'answer':ans,'provider_response_sha256':digest}
    except (KeyError,ValueError,TypeError,IndexError):
        return 'ambiguous',{'error_type':'uninterpretable_provider_response','provider_response_sha256':digest}
def recover(db,folder,plan,plan_sha,source_ids,key,send=call,clock=time.time,sleep=time.sleep):
    observed=set(source_ids)
    for (raw,) in db.execute("SELECT result FROM attempts WHERE state='receipt'"):
        observed.add(json.loads(raw)['provider_id'])
    if db.execute("SELECT 1 FROM attempts WHERE state='provider_blocked' LIMIT 1").fetchone():
        return snapshot(db,folder,plan,plan_sha)
    pause_until=0
    for role,ident,attempt,state,not_before in db.execute('SELECT role,task_id,attempt,state,not_before FROM attempts'):
        pause_until=max(pause_until,not_before or 0)
    for job in plan['jobs']:
        role,ident=job['role'],job['task_id']
        earlier=db.execute('SELECT attempt,state FROM attempts WHERE role=? AND task_id=? ORDER BY attempt DESC LIMIT 1',(role,ident)).fetchone()
        if earlier and earlier[1]!='throttle':continue
        count=earlier[0] if earlier else 0
        while count<MAX_ATTEMPTS:
            now=clock()
            if now+30>=CUTOFF or pause_until+30>=CUTOFF:return snapshot(db,folder,plan,plan_sha)
            if now<pause_until:sleep(min(10,pause_until-now));continue
            count+=1;body=base64.b64decode(job['body_b64'],validate=True)
            n=db.execute('INSERT INTO attempts(role,task_id,attempt,state,not_before) VALUES(?,?,?,?,?)',(role,ident,count,'sending',now+INTERVAL)).lastrowid;db.commit()
            # A crash after this commit leaves a sending row. A subsequent run skips that pair.
            state,out=send(body,key,min(75,CUTOFF-now))
            receipt=out.get('provider_id')
            if receipt and receipt in observed:state='duplicate_receipt'
            if receipt:observed.add(receipt)
            ended=clock();pause_until=max(now+INTERVAL,ended+(delay_after(out.get('retry_after'),count) if state=='throttle' else 0))
            rec={k:job[k] for k in ('task_id','role','number','compared_ids','reviewed_provider_ids','original_error','original_batch','original_record_sha256','request_sha256')}
            rec.update(source_commit=plan['source_commit'],sealed_plan_sha256=plan_sha,recovery_attempt=count,requested_at=datetime.fromtimestamp(now,timezone.utc).isoformat(),completed_at=datetime.fromtimestamp(ended,timezone.utc).isoformat(),recovery_state=state,**out)
            db.execute('UPDATE attempts SET state=?,not_before=?,result=? WHERE n=?',(state,pause_until,compact(rec),n));db.commit();snapshot(db,folder,plan,plan_sha)
            if state=='provider_blocked':return snapshot(db,folder,plan,plan_sha)
            if state!='throttle':break
    return snapshot(db,folder,plan,plan_sha)
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__);cli.add_argument('--plan',type=Path,required=True);cli.add_argument('--plan-sha256',required=True);cli.add_argument('--evidence',type=Path,required=True)
    mode=cli.add_mutually_exclusive_group()
    mode.add_argument('--execute-approved',action='store_true',help='Perform authorised requests; omission only checks the plan and local terminal ledger.')
    mode.add_argument('--export-existing',action='store_true',help='Recover immutable local receipt files from an existing queue database without provider calls.')
    a=cli.parse_args();plan=readplan(a.plan,a.plan_sha256);evidence=a.evidence.resolve()
    with (evidence/'runner.lock').open('r+') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        source_ids=check_live_source(evidence,plan)
        folder=evidence.parent/'explicit-throttle-recovery'
        if a.export_existing:
            if not (folder/'recovery.sqlite').is_file():raise SystemExit('no recovery ledger to export')
            db=database(folder/'recovery.sqlite',plan['source_commit'],a.plan_sha256)
            try:print(compact(snapshot(db,folder,plan,a.plan_sha256)))
            finally:db.close()
            sys.exit(0)
        if not a.execute_approved:print(compact({'eligible':len(plan['jobs']),'source_commit':plan['source_commit'],'provider_calls':0}));sys.exit(0)
        if time.time()+30>=CUTOFF:raise SystemExit('recovery window ended')
        token=os.environ.get('FABLE_API_KEY') or os.environ.get('CHEAPDEV_API_KEY')
        if not token:raise SystemExit('configured prepaid provider unavailable')
        folder.mkdir(exist_ok=True)
        db=database(folder/'recovery.sqlite',plan['source_commit'],a.plan_sha256)
        try:print(compact(recover(db,folder,plan,a.plan_sha256,source_ids,token)))
        finally:db.close()
