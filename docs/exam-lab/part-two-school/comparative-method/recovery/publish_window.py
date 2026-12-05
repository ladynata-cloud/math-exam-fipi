"""Publish the terminal SQLite receipt prefix atomically to the fixed research branch. No provider connection."""
import argparse,base64,collections,datetime,fcntl,gzip,json,os,shutil,sqlite3,subprocess,tempfile
from pathlib import Path
from prepare import AUDIT,MODEL,compact,ledger_digest,sha
from continue_window import TARGET,sqlrows
BRANCH='research/fable-course-transfer-20261206'
TRACK='refs/mathexam-audit/continuation-tip'
def refresh(repo):
    git(repo,'fetch','--no-write-fetch-head','--no-tags','origin','refs/heads/'+BRANCH+':'+TRACK)
    return git(repo,'rev-parse',TRACK).decode().strip()
def git(repo,*cmd,data=None,env=None):
    p=subprocess.run(['git','-C',str(repo),*cmd],input=data,capture_output=True,env=env,timeout=120)
    if p.returncode:raise RuntimeError('Git command failed: '+cmd[0])
    return p.stdout
def github_api(method,route,payload=None):
    command=['gh','api','--method',method,'repos/ladynata-cloud/math-exam-fipi/'+route]
    if payload is not None:command+=['--input','-']
    result=subprocess.run(command,input=None if payload is None else compact(payload).encode(),capture_output=True,timeout=75)
    if result.returncode:raise RuntimeError('GitHub research ref operation declined')
    return json.loads(result.stdout)
def publish_with_github(repo,tip,expected_tree,patch):
    if not shutil.which('gh'):raise RuntimeError('GitHub CLI fallback unavailable')
    remote=github_api('GET','git/ref/heads/'+BRANCH)
    if remote['object']['sha']!=tip:raise RuntimeError('research branch advanced')
    entries=[]
    for name,payload in patch.items():
        blob=github_api('POST','git/blobs',{'encoding':'base64','content':base64.b64encode(payload).decode()})['sha']
        if blob!=githash(payload):raise ValueError('GitHub returned an unexpected blob')
        entries.append({'path':AUDIT+name,'mode':'100644','type':'blob','sha':blob})
    base=git(repo,'rev-parse',tip+'^{tree}').decode().strip()
    tree=github_api('POST','git/trees',{'base_tree':base,'tree':entries})['sha']
    if tree!=expected_tree:raise ValueError('GitHub and local research trees differ')
    commit=github_api('POST','git/commits',{'message':'Verify the bounded continuation and preserve distinct provider receipts','tree':tree,'parents':[tip]})['sha']
    result=github_api('PATCH','git/refs/heads/'+BRANCH,{'sha':commit,'force':False})
    if result['object']['sha']!=commit:raise RuntimeError('GitHub branch did not advance to the validated commit')
    return commit
def objects(repo,tip):
    listing=git(repo,'ls-tree','-r','-z',tip,'--',AUDIT).split(b'\0');out={}
    for entry in listing:
        if entry:
            meta,path=entry.split(b'\t',1);out[path.decode()[len(AUDIT):]]=meta.decode().split()[2]
    return out
def githash(b):
    import hashlib
    return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def document(rows,state,stamp,batches):
    counts=collections.Counter();errors=collections.Counter();tokens=collections.Counter();ids=set()
    for _,role,ident,text in rows:
        r=json.loads(text);provider=r.get('provider_id')
        if provider:
            if r.get('model')!=MODEL or provider in ids:raise ValueError('duplicate ID or unexpected provider model')
            ids.add(provider);counts[role]+=1;u=r['usage']
            if u['prompt_tokens']+u['completion_tokens']!=u['total_tokens']:raise ValueError('inconsistent usage')
            tokens.update({k:u[k] for k in ['prompt_tokens','completion_tokens','total_tokens']})
        else:errors[r['error']]+=1
    return {'state':state,'updated_at':stamp,'model':MODEL,'authored_cases':330,'confirmed_responses':len(ids),'usage':dict(tokens),'responses_by_role':dict(counts),'failed_jobs':dict(errors),'batches':batches,'additional_token_target':TARGET,'cutoff_utc':'2026-12-05T20:38:00Z','max_workers':24}
def archive_plan(repo,tip,evidence,rows,old_exports):
    present=objects(repo,tip);names=sorted(n for n in present if n.startswith('batch-') and n.endswith('.jsonl.gz'))
    expected={i:upto for i,upto in old_exports};offset=0;boundaries=[];additions={}
    for index in range(1,len(rows)+1):
        if offset==len(rows):break
        name=f'batch-{index:03d}.jsonl.gz';local=evidence/name
        payload=local.read_bytes() if local.is_file() else None
        if name in present:
            if payload is None or githash(payload)!=present[name]:payload=git(repo,'cat-file','blob',present[name])
        elif payload is None:
            until=expected.get(index);rest=[r for r in rows[offset:offset+125] if until is None or r[0]<=until]
            payload=gzip.compress(('\n'.join(r[3] for r in rest)+'\n').encode(),mtime=0)
        lines=gzip.decompress(payload).decode().rstrip('\n').split('\n');following=rows[offset:offset+len(lines)]
        if not following or len(lines)>125 or [r[3] for r in following]!=lines:raise ValueError('archive is not the exact next SQLite interval: '+name)
        offset+=len(lines);upper=following[-1][0]
        if index in expected and expected[index]!=upper:raise ValueError('exported SQLite watermark mismatch')
        boundaries.append((index,upper));actual=present.get(name)
        if actual and actual!=githash(payload):raise ValueError('would overwrite an immutable published batch')
        if not actual:additions[name]=payload
    if offset!=len(rows) or len(names)>len(boundaries) or any(name!=f'batch-{i:03d}.jsonl.gz' for i,name in enumerate(names,1)):raise ValueError('unexpected batch sequence')
    return additions,boundaries,present
def publish(a):
    evidence=a.evidence.resolve();marker=json.loads((evidence.parent/'one-time-comparative-extension.json').read_text())
    if marker['source_commit']!=a.initial:raise ValueError('extension marker/source mismatch')
    with (evidence/'runner.lock').open('r+') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB);rows,exports=sqlrows(evidence)
        when=datetime.datetime.now(datetime.timezone.utc).isoformat()
        old= json.loads(git(a.repo,'show',a.initial+':'+AUDIT+'progress.json'))
        n=old['confirmed_responses']+sum(old['failed_jobs'].values())
        if ledger_digest((r,i,t) for _,r,i,t in rows[:n])!=marker['original_ledger_sha256']:raise ValueError('original receipt prefix changed')
        for attempt in range(4):
            tip=refresh(a.repo)
            git(a.repo,'merge-base','--is-ancestor',a.initial,tip)
            additions,bounds,present=archive_plan(a.repo,tip,evidence,rows,exports)
            prior=(evidence/'progress.json').read_bytes();p=json.loads(prior)
            provisional=document(rows,'extension_interrupted',when,len(bounds))
            fields=['model','confirmed_responses','usage','responses_by_role','failed_jobs','batches','additional_token_target','cutoff_utc','max_workers']
            consistent=all(p.get(k)==provisional[k] for k in fields)
            if a.runner_status==0 and consistent and p['state'] in ('target_reached','window_ended','research_complete_or_provider_blocked'):
                final_bytes=prior;final=p
            else:
                if a.runner_status==0 and provisional['usage']['total_tokens']>=TARGET:provisional['state']='target_reached'
                final=provisional;final_bytes=(json.dumps(final,ensure_ascii=False,indent=2)+'\n').encode()
            side=compact({'source_commit':a.initial,'previous_ledger_sha256':marker['original_ledger_sha256'],'previous_tokens':marker['starting_tokens'],'previous_receipts':old['confirmed_responses'],'verified_ledger_sha256':ledger_digest((r,i,t) for _,r,i,t in rows),'verified_tokens':final['usage']['total_tokens'],'verified_provider_ids':final['confirmed_responses'],'runner_exit_status':a.runner_status,'terminal_state':final['state'],'window_started_at':marker['started_at'],'new_submission_cutoff':marker['last_new_provider_submission_utc'],'hard_deadline':marker['hard_deadline_utc']}).encode()+b'\n'
            side_name='continuation-20261205.json'
            if present.get(side_name) and present[side_name]!=githash(side):raise ValueError('different continuation evidence already exists')
            patch=dict(additions)
            if present.get('progress.json')!=githash(final_bytes):patch['progress.json']=final_bytes
            if present.get(side_name)!=githash(side):patch[side_name]=side
            if patch:
                with tempfile.TemporaryDirectory() as work:
                    env={**os.environ,'GIT_INDEX_FILE':str(Path(work)/'index'),'GIT_TERMINAL_PROMPT':'0'}
                    git(a.repo,'read-tree',tip,env=env)
                    for name,payload in patch.items():
                        blob=git(a.repo,'hash-object','-w','--stdin',data=payload).decode().strip()
                        git(a.repo,'update-index','--add','--cacheinfo','100644,'+blob+','+AUDIT+name,env=env)
                    tree=git(a.repo,'write-tree',env=env).decode().strip()
                    commit=git(a.repo,'-c','user.name=MathExam research','-c','user.email=mathexam-research@users.noreply.github.com','commit-tree',tree,'-p',tip,'-m','Verify the bounded continuation and preserve distinct provider receipts').decode().strip()
                    try:git(a.repo,'push','origin',commit+':refs/heads/'+BRANCH,env=env)
                    except RuntimeError:
                        try:commit=publish_with_github(a.repo,tip,tree,patch)
                        except RuntimeError:
                            if attempt==3:raise
                            continue
            else:commit=tip
            review=refresh(a.repo)
            all_blobs=objects(a.repo,review)
            if all_blobs.get('progress.json')!=githash(final_bytes) or all_blobs.get(side_name)!=githash(side) or any(all_blobs.get(k)!=githash(v) for k,v in additions.items()):raise ValueError('post-push re-read differs')
            for name,data in additions.items():
                path=evidence/name
                if path.exists() and path.read_bytes()!=data:raise ValueError('local immutable batch conflict')
                if not path.exists():path.write_bytes(data)
            db=sqlite3.connect(evidence/'ledger.sqlite')
            try:
                db.executemany('INSERT OR IGNORE INTO exported(n,upto) VALUES(?,?)',bounds);db.commit()
            finally:db.close()
            tmp=evidence/'progress.continuation.tmp';tmp.write_bytes(final_bytes);os.replace(tmp,evidence/'progress.json')
            print(compact({'published_commit':commit,'verified_branch_head':review,'state':final['state'],'batches':len(bounds),'newly_published_batches':len(additions),'verified_usage':final['usage'],'verified_receipts':final['confirmed_responses'],'provider_calls':0}),flush=True)
            return
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--repo',type=Path,required=True);p.add_argument('--evidence',type=Path,required=True);p.add_argument('--initial',required=True);p.add_argument('--runner-status',type=int,required=True)
    publish(p.parse_args())
