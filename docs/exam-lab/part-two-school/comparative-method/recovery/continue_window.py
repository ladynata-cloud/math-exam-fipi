"""One additional bounded window of the pinned original runner. Checking is the default operation."""
import argparse, collections, datetime, fcntl, gzip, json, os, signal, sqlite3, sys, threading, time, types
from pathlib import Path
from prepare import METHOD,AUDIT,PIN,archived,compact,git,ledger_digest,sha
START=datetime.datetime.fromisoformat('2026-12-05T20:20:00+00:00').timestamp()
HARD=datetime.datetime.fromisoformat('2026-12-05T20:38:00+00:00').timestamp()
LAST_SUBMIT=HARD-125
TARGET=45_082_001
RAW_CASES='e61dc126ceee82255e35c0b18ce97f90d953fe85774904843a0f6c4e8821ec40'
RAW_MATRIX='6382ea44376cb7fa11c119b7b5aa5c7cbc54f5b83f62fc314f039c5aa4d084d8'
SOURCE='compare_paced.py'
def validated_clock(now):
    if now<START or now+45>=LAST_SUBMIT:raise ValueError('outside the single extension start window')
def validate_progress(p):
    if p.get('state')!='window_ended' or p.get('cutoff_utc')!='2026-12-05T20:20:00Z' or p.get('additional_token_target')!=TARGET or p.get('max_workers')!=24:raise ValueError('original runner is not at its original terminal deadline')
    if p.get('model')!='claude-fable-5-2' or p['usage']['total_tokens']>=TARGET:raise ValueError('wrong model or covered original token target')
    if any(p['failed_jobs'].get('HTTP '+str(s),0)>0 for s in (401,402,403)):raise ValueError('source contains an authorization or payment stop')
def sqlrows(evidence):
    db=sqlite3.connect((evidence/'ledger.sqlite').resolve().as_uri()+'?mode=ro',uri=True)
    try:
        if db.execute('PRAGMA quick_check').fetchone()!=('ok',):raise ValueError('SQLite integrity check failed')
        return list(db.execute('SELECT rowid,role,id,result FROM records ORDER BY rowid')),list(db.execute('SELECT n,upto FROM exported ORDER BY n'))
    finally:db.close()
def frozen(a):
    if len(a.source_commit)!=40 or any(c not in '0123456789abcdef' for c in a.source_commit) or git(a.repo,'rev-parse',a.source_commit+'^{commit}').decode().strip()!=a.source_commit:raise ValueError('pin a full source commit')
    raw=archived(a.repo,a.source_commit,AUDIT+'progress.json');p=json.loads(raw);validate_progress(p)
    live_source=a.driver.read_bytes()
    if sha(live_source)!=PIN[SOURCE] or live_source!=archived(a.repo,a.source_commit,METHOD+SOURCE):raise ValueError('unmatched original paid runner')
    if sha((a.driver.parent/'lenses.py').read_bytes())!=PIN['lenses.py'] or sha(a.cases.read_bytes())!=RAW_CASES or sha(a.matrix.read_bytes())!=RAW_MATRIX:raise ValueError('input corpus or role definitions changed')
    original=[]; receipts=set();errors=collections.Counter();usage=collections.Counter()
    for i in range(1,p['batches']+1):
        b=archived(a.repo,a.source_commit,AUDIT+f'batch-{i:03d}.jsonl.gz')
        for line in gzip.decompress(b).decode().rstrip('\n').split('\n'):
            r=json.loads(line);original.append((r['role'],r['task_id'],line))
            if r.get('provider_id'):
                if r['provider_id'] in receipts:raise ValueError('duplicate original receipt')
                receipts.add(r['provider_id'])
                for k in ('total_tokens','prompt_tokens','completion_tokens'):usage[k]+=r['usage'][k]
            else:errors[r['error']]+=1
    if len(original)!=len({(r,i) for r,i,_ in original}) or len(receipts)!=p['confirmed_responses'] or dict(usage)!=p['usage'] or dict(errors)!=p['failed_jobs']:raise ValueError('Git receipts diverge from terminal progress')
    return p,raw,ledger_digest(original),len(original),live_source.decode()
def check_under_real_lock(a,proof):
    p,raw,digest,n,_=proof
    if (a.evidence/'progress.json').read_bytes()!=raw:raise ValueError('local progress differs from frozen Git bytes')
    rows,batches=sqlrows(a.evidence)
    if len(rows)!=n or ledger_digest((role,id,line) for _,role,id,line in rows)!=digest or len(batches)!=p['batches'] or not batches or batches[-1]!=(p['batches'],rows[-1][0]):raise ValueError('local ledger or published watermark differs')
    return rows[-1][0],batches
def revised(code):
    old_epoch='2026-12-05T20:20:00+00:00';old_label='2026-12-05T20:20:00Z'
    if code.count(old_epoch)!=1 or code.count(old_label)!=1:raise ValueError('unexpected deadline constants')
    return code.replace(old_epoch,'2026-12-05T20:38:00+00:00').replace(old_label,'2026-12-05T20:38:00Z')
def inspect_or_execute(a,proof):
    marker=a.evidence.parent/'one-time-comparative-extension.json'
    if not a.execute_approved:
        with (a.evidence/'runner.lock').open('r+') as f:
            fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB);validated_clock(time.time());check_under_real_lock(a,proof)
            if marker.exists():raise ValueError('extension already used')
        print(compact({'source_commit':a.source_commit,'provider_calls':0,'prior_tokens':proof[0]['usage']['total_tokens'],'stop_at_reported_tokens':TARGET}),flush=True)
        return
    validated_clock(time.time())
    if not (os.environ.get('FABLE_API_KEY') or os.environ.get('CHEAPDEV_API_KEY')):raise ValueError('configured prepaid provider unavailable')
    module=types.ModuleType('verified_paced_completion');module.__file__=str(a.driver)
    old_lenses=sys.modules.pop('lenses',None)
    sys.path.insert(0,str(a.driver.parent))
    try:exec(compile(revised(proof[4]),str(a.driver),'exec'),module.__dict__)
    finally:
        sys.path.pop(0)
        if old_lenses is not None:sys.modules['lenses']=old_lenses
    receipt_rows=0;old_export=[]
    def real_checked_flock(fd,flags):
        nonlocal receipt_rows,old_export
        if flags!=fcntl.LOCK_EX|fcntl.LOCK_NB or os.fstat(fd.fileno()).st_ino!=os.stat(a.evidence/'runner.lock').st_ino:raise ValueError('invalid original lock')
        fcntl.flock(fd,flags)
        validated_clock(time.time());receipt_rows,old_export=check_under_real_lock(a,proof)
        with marker.open('x') as f:
            f.write(compact({'source_commit':a.source_commit,'original_ledger_sha256':proof[2],'starting_tokens':proof[0]['usage']['total_tokens'],'first_runner_source_sha256':PIN[SOURCE],'target':TARGET,'hard_deadline_utc':'2026-12-05T20:38:00Z','last_new_provider_submission_utc':'2026-12-05T20:35:55Z','started_at':datetime.datetime.now(datetime.timezone.utc).isoformat()})+'\n');f.flush();os.fsync(f.fileno())
    # The original runner itself obtains its actual OS lock before this guard exposes credentials or dispatches work.
    module.fcntl=types.SimpleNamespace(flock=real_checked_flock,LOCK_EX=fcntl.LOCK_EX,LOCK_NB=fcntl.LOCK_NB)
    original_pacer=module.PACER.acquire
    def before_send():
        if time.time()>=LAST_SUBMIT:module.CUTOFF=LAST_SUBMIT;return False
        allowed=original_pacer()
        if time.time()>=LAST_SUBMIT:module.CUTOFF=LAST_SUBMIT;return False
        return allowed
    module.PACER.acquire=before_send
    timer=threading.Timer(max(0,LAST_SUBMIT-time.time()),lambda:setattr(module,'CUTOFF',LAST_SUBMIT));timer.daemon=True;timer.start()
    old_args=sys.argv
    try:
        sys.argv=[str(a.driver),'--cases',str(a.cases),'--matrix',str(a.matrix),'--directory',str(a.evidence),'--workers','24']
        module.main()
    finally:
        timer.cancel();sys.argv=old_args
    rows,exports=sqlrows(a.evidence)
    if not receipt_rows or ledger_digest((r,i,t) for rowid,r,i,t in rows if rowid<=receipt_rows)!=proof[2] or exports[:len(old_export)]!=old_export:raise ValueError('original receipts or published watermarks changed')
    print(compact({'preserved_original_ledger_sha256':proof[2],'records_now':len(rows),'source_commit':a.source_commit}),flush=True)
def supervise(a,proof):
    pid=os.fork()
    if pid==0:
        os.setsid()
        # An independent process alarm still bounds the group if the supervisor is interrupted.
        signal.signal(signal.SIGALRM,lambda *_:os.killpg(os.getpgrp(),signal.SIGKILL))
        signal.setitimer(signal.ITIMER_REAL,max(.01,HARD-time.time()))
        try:inspect_or_execute(a,proof)
        except BaseException as error:
            print('Completion guarded:',str(error),file=sys.stderr,flush=True);os._exit(1)
        os._exit(0)
    while time.time()<HARD:
        finished,status=os.waitpid(pid,os.WNOHANG)
        if finished:return os.waitstatus_to_exitcode(status)
        time.sleep(min(.5,max(.01,HARD-time.time())))
    try:os.killpg(pid,signal.SIGKILL)
    except ProcessLookupError:pass
    _,status=os.waitpid(pid,0)
    print('Hard completion deadline reached; inspect the local receipt tables. One-time guard prevents restart.',file=sys.stderr)
    return 124
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for n in ('repo','evidence','cases','matrix','driver'):cli.add_argument('--'+n,type=Path,required=True)
    cli.add_argument('--source-commit',required=True);cli.add_argument('--execute-approved',action='store_true')
    a=cli.parse_args();validated_clock(time.time());f=frozen(a)
    if a.execute_approved:
        validated_clock(time.time());sys.exit(supervise(a,f))
    inspect_or_execute(a,f)
