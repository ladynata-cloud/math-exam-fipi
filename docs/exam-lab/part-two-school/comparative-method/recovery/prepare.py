"""Prepare exact eligible requests from one immutable research commit. This program makes no provider requests."""
import argparse, base64, gzip, hashlib, importlib.util, json, re, subprocess, sys, tempfile
from collections import Counter
from pathlib import Path
from unittest.mock import patch

PREFIX='docs/exam-lab/part-two-school/'
AUDIT=PREFIX+'comparative-audit/'
METHOD=PREFIX+'comparative-method/'
MODEL='claude-fable-5-2'
PRIORITY={'contrast-cues','scope-boundaries','misconception-split'}
TERMINAL={'target_reached','research_complete_or_provider_blocked','window_ended'}
PIN={'compare.py':'5ad950f2cccc738aec588fa9e3e257c1e6f51593bb40c1c6d3c4bf9b36ad1fe3','compare_paced.py':'fc0c53368bc74cdbedc1ae6cba033b005c5550c2e94b09af00c09d80a54dfab9','lenses.py':'55a2cabaf6c667476e64b3d05000e8a867c3937775465fa461685b88dd0e4a4e','bulk-cases.json.gz':'174b57d4a1200d7f0fde07ea6305cfc69c837a6236eb9db33b577d380b1078f1','matrix.json.gz':'9ccbaf91eac179ccd4577b7db070047a6a1ae4191111575b33abc3975dbd92b9'}
def compact(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def sha(data):
    return hashlib.sha256(data).hexdigest()
def git(repo,*args):
    return subprocess.check_output(['git','-C',str(repo),*args])
def archived(repo,commit,path):
    return git(repo,'show',commit+':'+path)
def ledger_digest(rows):
    digest=hashlib.sha256()
    for role,ident,text in sorted(rows):
        digest.update(compact([role,ident,sha(text.encode())]).encode()+b'\n')
    return digest.hexdigest()
def load_script(name,path):
    spec=importlib.util.spec_from_file_location(name,path)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    return mod
class Captured(Exception):
    pass
def capture(url,*,data,headers):
    if url!='https://cheapdev.store/v1/chat/completions':raise ValueError('unexpected endpoint')
    raise Captured(data)
def recreate(mod,proposal,failed,matrix,cards,lookup):
    role=failed['role'];ident=failed['task_id']; g=matrix[ident];s=failed['compared_ids']
    is_v2=failed.get('study_version')=='paced-comparisons-v2'
    if is_v2:
        if s!=g['partners'][:3]:raise ValueError('v2 partner mismatch')
        details={'A':ident,'B':s[0],'C':s[1],'D':s[2],**g['study']}
    else:
        far=role in ('scope-boundaries','counterexample-lab','single-change','review-transfer')
        selected=[g['partners'][0],g['partners'][2 if far else 1]]
        if s!=selected:raise ValueError('v1 partner mismatch')
        kind='far' if far else 'contrast'
        details={'A':ident,'B':s[0],('D' if far else 'C'):s[-1],'near':g['study']['near'],kind:g['study'][kind],'point_to_check':g['study']['teacherChecks']['errorA']}
    context=[]
    for receipt in failed['reviewed_provider_ids']:
        row=lookup[receipt]
        if row['task_id']!=ident:raise ValueError('unrelated predecessor')
        context.append({'role':row['role'],'provider_id':receipt,'proposal':row['answer']})
    with patch.object(mod.urllib.request,'Request',side_effect=capture):
        try:mod.query(proposal,cards[ident],[cards[x] for x in s],context,details,'offline-placeholder')
        except Captured as exc: body=exc.args[0]
        else:raise RuntimeError('request not intercepted for exact reconstruction')
    if sha(body)!=failed['request_sha256']:raise ValueError('request body drift '+ident+' '+role)
    return body
def prepare(repo,commit,allow_partial):
    if not re.fullmatch('[0-9a-f]{40}',commit) or git(repo,'rev-parse',commit+'^{commit}').decode().strip()!=commit:raise ValueError('pin a full immutable Git commit SHA')
    progress=json.loads(archived(repo,commit,AUDIT+'progress.json'));terminal=progress['state'] in TERMINAL
    if not terminal and not allow_partial:raise ValueError('original worker still running')
    if progress['model']!=MODEL:raise ValueError('wrong original model')
    tracker=[];seen={};lookup={};failures=[];source_files={};used=Counter()
    for idx in range(1,progress['batches']+1):
        name=f'batch-{idx:03d}.jsonl.gz'; raw=archived(repo,commit,AUDIT+name);source_files[name]=sha(raw)
        for line in gzip.decompress(raw).decode().rstrip('\n').split('\n'):
            row=json.loads(line);key=(row['role'],row['task_id'])
            if key in seen:raise ValueError('repeated original pair '+str(key))
            seen[key]=row;tracker.append((*key,line))
            if row.get('provider_id'):
                receipt=row['provider_id']
                if receipt in lookup or row.get('model')!=MODEL:raise ValueError('duplicate provider ID or model mismatch')
                lookup[receipt]=row
                for which in ('prompt_tokens','completion_tokens','total_tokens'):used[which]+=row['usage'][which]
            elif row.get('error') in ('HTTP 429','HTTP 529') and not row.get('usage'):
                failures.append((row,name,sha(line.encode())))
    errors=Counter(r['error'] for r in seen.values() if not r.get('provider_id'))
    if len(lookup)!=progress['confirmed_responses'] or dict(used)!=progress['usage'] or dict(errors)!=progress['failed_jobs']:raise ValueError('archive/progress mismatch')
    jobs=[]
    with tempfile.TemporaryDirectory() as tmp:
        temp=Path(tmp)
        for n,wanted in PIN.items():
            b=archived(repo,commit,METHOD+n)
            if sha(b)!=wanted:raise ValueError('source checksum mismatch '+n)
            (temp/n).write_bytes(b)
        sys.path.insert(0,str(temp))
        try:
            one=load_script('original_v1',temp/'compare.py');two=load_script('original_v2',temp/'compare_paced.py')
            roles=dict(one.LENSES)
            cards={r['id']:r for r in json.loads(gzip.decompress((temp/'bulk-cases.json.gz').read_bytes()))['cases']}
            matrix=json.loads(gzip.decompress((temp/'matrix.json.gz').read_bytes()))
            for row,batch,line_sha in failures:
                role=row['role']; ident=row['task_id']
                mod=two if row.get('study_version')=='paced-comparisons-v2' else one
                body=recreate(mod,roles[role],row,matrix,cards,lookup)
                jobs.append({'task_id':ident,'role':role,'number':row['number'],'compared_ids':row['compared_ids'],
                  'reviewed_provider_ids':row['reviewed_provider_ids'],'original_error':row['error'],
                  'original_batch':batch,'original_record_sha256':line_sha,'request_sha256':row['request_sha256'],
                  'body_b64':base64.b64encode(body).decode()})
        finally:sys.path.pop(0)
    jobs.sort(key=lambda j:(0 if j['role'].startswith('review-') else 1 if j['role'] in PRIORITY else 2,j['task_id'].split('/')[-1],j['number'],j['role'],j['task_id']))
    return {'version':1,'source_commit':commit,'source_state':progress['state'],'source_updated_at':progress['updated_at'],
      'source_ledger_sha256':ledger_digest(tracker),'batches_sha256':source_files,'original_jobs':len(seen),
      'original_receipts':len(lookup),'original_error_counts':dict(errors),'jobs':jobs}
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--repo',type=Path,required=True);ap.add_argument('--source-commit',required=True);ap.add_argument('--out',type=Path,required=True)
    ap.add_argument('--inspect-running',action='store_true',help='Permit a preview plan; its state makes it ineligible for execution')
    a=ap.parse_args();plan=prepare(a.repo,a.source_commit,a.inspect_running)
    raw=gzip.compress((compact(plan)+'\n').encode(),mtime=0)
    if a.out.exists() and a.out.read_bytes()!=raw:raise SystemExit('refusing to overwrite a different sealed plan')
    a.out.write_bytes(raw)
    print(compact({'source_commit':plan['source_commit'],'state':plan['source_state'],'original_receipts':plan['original_receipts'],'eligible':len(plan['jobs']),'sha256':sha(raw),'errors':plan['original_error_counts']}))
