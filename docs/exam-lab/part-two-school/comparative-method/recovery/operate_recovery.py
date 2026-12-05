"""Run and publish one sealed, serial recovery of explicit HTTP 429/529 refusals."""
import argparse
import fcntl
import gzip
import json
import os
import re
import sqlite3
import sys
import tempfile
import time
from collections import Counter
from pathlib import Path

from prepare import AUDIT, MODEL, PREFIX, compact, prepare, sha
from recover import CUTOFF, INTERVAL, MAX_ATTEMPTS, check_live_source, database, immutable, recover, snapshot
from publish_window import BRANCH, git, githash, github_api

RUN = Path('/workspaces/mathexam-school-comparative-20261206')
DEFAULT_REPO = Path('/workspaces/math-exam-fipi')
REF = 'refs/mathexam-audit/refusal-recovery-tip'
TARGET = 45082001
TOKENS = ('prompt_tokens','completion_tokens','total_tokens')
# Reserve the last minute for durable journal publication. Established connections may wind down to the original hard deadline.
STOP_NEW = CUTOFF-90

def refresh(repo):
    git(repo, 'fetch', '--no-write-fetch-head', '--no-tags', 'origin', 'refs/heads/'+BRANCH+':'+REF)
    return git(repo, 'rev-parse', REF).decode().strip()

def default_repo():
    candidates=[DEFAULT_REPO,*sorted(Path('/workspaces').glob('*'))]
    for path in candidates:
        try: origin=git(path,'remote','get-url','origin').decode().strip().removesuffix('.git')
        except (OSError,RuntimeError): continue
        if re.search(r'github\.com[/:]ladynata-cloud/math-exam-fipi$',origin):
            return path
    raise ValueError('Cannot identify the original MathExam Git working copy')

def compressed(value):
    return gzip.compress((compact(value)+'\n').encode(),mtime=0)

def git_put(repo, files, message):
    # Every name is immutable and scoped to this individual terminal source.
    for attempt in range(4):
        tip=refresh(repo)
        changes={}
        for path,payload in files.items():
            if not path.startswith(PREFIX+'explicit-throttle-audit/'):
                raise ValueError('Only refusal-recovery research paths can be published')
            old=git(repo,'ls-tree',tip,'--',path).decode().strip()
            if old:
                if old.split()[2]!=githash(payload):raise ValueError('Immutable recovery file collision '+path)
            else:changes[path]=payload
        if not changes:return tip
        with tempfile.TemporaryDirectory() as temp:
            env={**os.environ,'GIT_INDEX_FILE':str(Path(temp)/'index'),'GIT_TERMINAL_PROMPT':'0'}
            git(repo,'read-tree',tip,env=env);entries=[]
            for path,payload in changes.items():
                blob=git(repo,'hash-object','-w','--stdin',data=payload).decode().strip()
                git(repo,'update-index','--add','--cacheinfo','100644,'+blob+','+path,env=env)
                entries.append(dict(path=path,mode='100644',type='blob',sha=blob))
            tree=git(repo,'write-tree',env=env).decode().strip()
            commit=git(repo,'-c','user.name=MathExam research','-c','user.email=mathexam-research@users.noreply.github.com',
                       'commit-tree',tree,'-p',tip,'-m',message).decode().strip()
            try:git(repo,'push','origin',commit+':refs/heads/'+BRANCH,env=env)
            except RuntimeError:
                try:
                    if github_api('GET','git/ref/heads/'+BRANCH)['object']['sha']!=tip:continue
                    import base64
                    for entry in entries:
                        payload=changes[entry['path']]
                        found=github_api('POST','git/blobs',{'content':base64.b64encode(payload).decode(),'encoding':'base64'})
                        if found['sha']!=entry['sha']:raise ValueError('GitHub blob differs')
                    parent=git(repo,'rev-parse',tip+'^{tree}').decode().strip()
                    remote_tree=github_api('POST','git/trees',{'base_tree':parent,'tree':entries})['sha']
                    if remote_tree!=tree:raise ValueError('GitHub tree differs')
                    commit=github_api('POST','git/commits',{'message':message,'tree':tree,'parents':[tip]})['sha']
                    github_api('PATCH','git/refs/heads/'+BRANCH,{'sha':commit,'force':False})
                except RuntimeError:
                    if attempt==3:raise
                    continue
        head=refresh(repo)
        for path,payload in files.items():
            if git(repo,'show',head+':'+path)!=payload:raise ValueError('Published recovery bytes differ')
        return head
    raise RuntimeError('The research branch advanced repeatedly; rerun --publish-only')

def original(repo, evidence):
    tip=refresh(repo)
    commit=git(repo,'log','-1','--format=%H',tip,'--',AUDIT+'progress.json').decode().strip()
    if not re.fullmatch('[0-9a-f]{40}',commit):raise ValueError('Missing immutable original progress')
    data=git(repo,'show',commit+':'+AUDIT+'progress.json')
    if data!=(evidence/'progress.json').read_bytes():raise ValueError('Local and Git terminal progress differ')
    summary=json.loads(data)
    if summary['model']!=MODEL:raise ValueError('Wrong model')
    if summary['state']!='target_reached' or summary['usage']['total_tokens']<TARGET:
        raise ValueError('Original study has not reached the required terminal token target')
    if any(summary['failed_jobs'].get('HTTP '+str(v),0) for v in (401,402,403)):
        raise ValueError('Provider authentication or billing issue in original study')
    return commit

def eligibility(plan, plan_sha):
    fields=('role','task_id','number','compared_ids','reviewed_provider_ids','original_error','original_batch','original_record_sha256','request_sha256')
    return {'source_commit':plan['source_commit'],'source_ledger_sha256':plan['source_ledger_sha256'],'sealed_plan_sha256':plan_sha,
            'original_receipts':plan['original_receipts'],'original_error_counts':plan['original_error_counts'],
            'original_archives_sha256':plan['batches_sha256'],'minimum_start_interval_seconds':INTERVAL,'max_attempts_per_pair':MAX_ATTEMPTS,
            'jobs':[{k:j[k] for k in fields} for j in plan['jobs']]}

def audit(db, folder, plan, plan_sha, source_ids):
    summary=snapshot(db,folder,plan,plan_sha)
    eligible={(j['role'],j['task_id']): j for j in plan['jobs']};received=set();complete=set();states=Counter();usage=Counter();ids=set();rows=[];previous={}
    for n,role,ident,attempt,state,raw in db.execute('SELECT n,role,task_id,attempt,state,result FROM attempts ORDER BY n'):
        key=role,ident;origin=eligible[key];prev=previous.get(key)
        if attempt!=(prev[0]+1 if prev else 1) or (prev and prev[1]!='throttle') or not 1<=attempt<=MAX_ATTEMPTS:
            raise ValueError('Unsealed replay or retry of a non-throttled result')
        previous[key]=(attempt,state);states[state]+=1
        if raw:
            row=json.loads(raw)
            for k in ('task_id','role','number','compared_ids','reviewed_provider_ids','original_error','original_batch','original_record_sha256','request_sha256'):
                if row[k]!=origin[k]:raise ValueError('Record differs from the original refusal')
            if row['source_commit']!=plan['source_commit'] or row['sealed_plan_sha256']!=plan_sha or row['recovery_state']!=state or row['recovery_attempt']!=attempt:
                raise ValueError('Recovery record not bound to its sealed plan')
            if state=='receipt':
                id_=row['provider_id'];u=row['usage']
                if id_ in ids or id_ in source_ids or key in received or row['model']!=MODEL:raise ValueError('Repeated receipt, successful pair or wrong model')
                if any(type(u[k])!=int or u[k]<0 for k in TOKENS) or u[TOKENS[0]]+u[TOKENS[1]]!=u[TOKENS[2]]:raise ValueError('Invalid recovery usage')
                ids.add(id_);received.add(key);usage.update({k:u[k] for k in TOKENS})
                if row.get('finish_reason')=='stop' and row['answer'].strip():complete.add(key)
            if state=='throttle' and row.get('http_status') not in (429,529):raise ValueError('Unconfirmed throttle')
        elif state=='sending':
            row={'role':role,'task_id':ident,'recovery_attempt':attempt,'recovery_state':state,
                 'source_commit':plan['source_commit'],'sealed_plan_sha256':plan_sha,'request_sha256':origin['request_sha256']}
        else:raise ValueError('Missing settled record')
        rows.append(dict(index=n,**row))
    if summary['recovery_provider_receipts']!=len(ids) or any(summary['usage'][k]!=usage[k] for k in TOKENS) or summary['attempt_states']!=dict(states):
        raise ValueError('Recovery summary does not match exports')
    summary['received_by_role']=dict(Counter(r for r,i in received))
    summary['completed_by_role']=dict(Counter(r for r,i in complete))
    summary['missing_receipt_by_role']=dict(Counter(r for r,i in eligible.keys()-received))
    summary['unresolved_by_role']=dict(Counter(r for r,i in eligible.keys()-complete))
    summary['empty_recovery_answers']=len(ids)-summary['nonempty_recovery_answers']
    summary['incomplete_recovery_receipts']=sum(r.get('recovery_state')=='receipt' and (r.get('finish_reason')!='stop' or not r.get('answer','').strip()) for r in rows)
    return rows,summary

def run(mode):
    repo=default_repo();evidence=RUN/'evidence';folder=RUN/'explicit-throttle-recovery';folder.mkdir(exist_ok=True)
    with (folder/'controller.lock').open('a+') as controller,(evidence/'runner.lock').open('r+') as lock:
        fcntl.flock(controller,fcntl.LOCK_EX|fcntl.LOCK_NB);fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        commit=original(repo,evidence)
        plan=prepare(repo,commit,False);raw=compressed(plan);plan_sha=sha(raw);source_ids=check_live_source(evidence,plan)
        path=PREFIX+'explicit-throttle-audit/'+commit+'/'
        public_plan=compressed(eligibility(plan,plan_sha))
        if mode=='check':
            return dict(source_commit=commit,eligible=len(plan['jobs']),by_role=dict(Counter(j['role'] for j in plan['jobs'])),provider_calls=0)
        if mode=='execute-approved' and (folder/'reserved.json').exists():raise ValueError('One-time launch already reserved; use --publish-only')
        if mode=='execute-approved':
            if time.time()>=STOP_NEW:raise ValueError('Insufficient time before the cutoff')
            key=os.environ.get('FABLE_API_KEY') or os.environ.get('CHEAPDEV_API_KEY')
            if not key:raise ValueError('Configured prepaid model is unavailable')
        else:
            if not (folder/'reserved.json').exists() or not (folder/'recovery.sqlite').exists():
                raise ValueError('No existing paid run to publish')
            marker=json.loads((folder/'reserved.json').read_text())
            if marker['source_commit']!=commit or marker['sealed_plan_sha256']!=plan_sha:
                raise ValueError('Previous recovery belongs to another terminal source')
        plan_commit=git_put(repo,{path+'eligibility.json.gz':public_plan},'Seal known provider refusals before a one-time independent recovery')
        immutable(folder/'sealed-plan.json.gz',raw)
        db=database(folder/'recovery.sqlite',commit,plan_sha)
        try:
            if mode=='execute-approved':
                if time.time()>=STOP_NEW:raise ValueError('Insufficient time after Git publication')
                immutable(folder/'reserved.json',(compact({'source_commit':commit,'sealed_plan_sha256':plan_sha,'plan_publication':plan_commit})+'\n').encode())
                # Stop before the final Git publication window. The network alarm uses this same tightened absolute deadline.
                import recover as engine
                engine.CUTOFF=min(engine.CUTOFF,CUTOFF-60)
                try:recover(db,folder,plan,plan_sha,source_ids,key)
                finally:
                    rows,summary=audit(db,folder,plan,plan_sha,source_ids)
                    commit_finished=publish_result(repo,path,rows,summary)
            else:
                rows,summary=audit(db,folder,plan,plan_sha,source_ids)
                commit_finished=publish_result(repo,path,rows,summary)
        finally:db.close()
        return dict(source_commit=commit,research_commit=commit_finished,**summary)

def publish_result(repo,path,rows,summary):
    summary={**summary,'effective_last_new_submission_utc':'2026-12-05T20:40:30Z','effective_network_deadline_utc':'2026-12-05T20:41:00Z'}
    return git_put(repo,{path+'outcomes.jsonl.gz':gzip.compress(b''.join((compact(r)+'\n').encode() for r in rows),mtime=0),
                         path+'progress.json':(json.dumps(summary,ensure_ascii=False,indent=2)+'\n').encode()},
                   'Publish distinct recovery receipts and unresolved original refusals')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    flags=parser.add_mutually_exclusive_group()
    for flag in ('check','execute-approved','publish-only'):flags.add_argument('--'+flag,action='store_const',dest='mode',const=flag)
    try:print(compact(run(parser.parse_args().mode or 'check')))
    except BlockingIOError:sys.exit('The original or recovery executor still owns its lock; no provider calls.')
