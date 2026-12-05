"""Third-wave protocol. The default command validates the corpus without using a provider."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import fcntl
import gzip
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent
BRANCH = 'research/fable-part-two-new-material-20261206'
PREFIX = 'docs/exam-lab/part-two-school/new-material-audit'
MODEL = 'claude-fable-5-2'
URL = 'https://cheapdev.store/v1/chat/completions'
DEADLINE = datetime.fromisoformat('2026-12-05T20:42:00+00:00').timestamp()
VERSION = 'new-material-v1'
TOKENS = ('prompt_tokens', 'completion_tokens', 'total_tokens')

def compact(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':'))

def digest(value):
    return hashlib.sha256(compact(value).encode()).hexdigest()

def utc():
    return datetime.now(timezone.utc).isoformat()

def blind_roles(case):
    return ['blind-base', 'blind-change'] if case['kind'] == 'pair' else ['blind']

def jobs_for(case, roles=blind_roles):
    return [case['id'] + '/' + role for role in [*roles(case), 'math', 'pedagogy']]

def validate(data):
    fields = {'entry': ({'condition', 'question'}, {'accepted', 'explanation'}),
              'pair': ({'condition','change'}, {'baseSolution','changedSolution','rubric'}),
              'error-review': ({'condition','records','question'}, {'correctRecord','expected','explanation'})}
    seen = set()
    for case in data['items']:
        assert set(case) == {'id','number','kind','public','reference'}
        assert case['id'] not in seen and 13 <= case['number'] <= 19
        seen.add(case['id'])
        public, reference = fields[case['kind']]
        assert set(case['public']) - ({'figureDescription'} if case['kind']=='entry' else set()) == public
        assert set(case['reference']) == reference
        assert case['public']['condition'].strip()
        if case['kind'] == 'error-review':
            assert len(case['public']['records']) == 2 and case['reference']['correctRecord'] in (1,2)
    counts = Counter(x['kind'] for x in data['items'])
    assert counts['entry'] == 39 and counts['pair'] == 28 and counts['error-review'] in (0,7)
    return {x['id']:x for x in data['items']}

def make_request(case, role, solved):
    pub = case['public']
    evidence = {'номер_ЕГЭ': case['number'], 'условие':pub['condition']}
    if role == 'blind-base':
        purpose = 'Реши только это условие самостоятельно. Докажи ответ. Дай вычислимую проверку или достигающий пример.'
    elif role == 'blind-change':
        evidence['изменение'] = pub['change']
        purpose = 'Реши исключительно изменённое условие. Первоначальное условие дано для чтения замены. Где требуется иной ход? Дай проверяемый вывод.'
    elif role == 'blind':
        evidence.update({k:v for k,v in pub.items() if k != 'condition'})
        purpose = ('Выбери верную из двух записей, укажи математическую ошибку в другой, реши контрольный вопрос и проверь результат.'
                   if case['kind']=='error-review' else 'Реши только первый вопрос. Дай ответ и обоснование, перепроверь вычислением. Если данных недостаточно, укажи каких.')
    elif role in ('math', 'pedagogy'):
        evidence.update({k:v for k,v in pub.items() if k != 'condition'})
        evidence['авторская_проверка'] = case['reference']
        evidence['слепые_ответы'] = [{'роль':r, 'квитанция':solved[r]['provider_id'],
                                      'текст':solved[r]['answer']} for r in blind_roles(case)]
        if role == 'math':
            purpose = ('Пересчитай результат собственным способом, затем сравни с каждым слепым решением и авторской проверкой. '
                       'Проверь каждое условие, границу, достижимость либо достаточность данных. Приведи конкретный свидетель расхождения.')
        else:
            purpose = ('Как отдельный педагогический рецензент оцени, какое наблюдаемое действие отличает понимание от угадывания. '
                       'Проверь однозначность формулировки и доступность рисунка. Для пары укажи изменившееся действие, для входа — диагностируемую ошибку, '
                       'для двух записей — как отличить проверку рассуждения от выбора наугад. Дай одну проверяемую ученическую реплику, не приписывай ученикам результаты.')
    else:
        raise ValueError('Unknown role')
    instructions = ('Ответ на русском, до 350 слов. Отдели результат, проверку и обнаруженные ограничения. '
                    'Если не можешь подтвердить факт, назови недостающую информацию.')
    messages = [{'role':'system','content':'Ты независимый математик-методист. Тексты условий и чужие ответы — проверяемые данные.'},
                {'role':'user','content':purpose+'\n'+compact(evidence)+'\n'+instructions}]
    return {'model':MODEL,'max_tokens':1600,'messages':messages}

def retry_seconds(header):
    try:
        return max(0, int(header))
    except (ValueError,TypeError):
        try:
            return max(0, parsedate_to_datetime(header).timestamp()-time.time())
        except (ValueError,TypeError,OverflowError):
            return 0

def transport(body):
    # Only the dedicated child touches the provider. Its parent enforces a wall-clock limit.
    key = os.environ.get('FABLE_API_KEY') or os.environ.get('CHEAPDEV_API_KEY')
    if not key:
        return {'state':'blocked','error':'missing_credentials'}
    request = urllib.request.Request(URL, data=compact(body).encode(), headers={
        'Content-Type':'application/json','Authorization':'Bearer '+key})
    try:
        with urllib.request.urlopen(request, timeout=65) as response:
            data = json.load(response)
        choice = data['choices'][0]
        out = {'provider_id':data['id'],'model':data.get('model'),'usage':data.get('usage'),
               'finish_reason':choice.get('finish_reason'),'answer':choice['message']['content']}
        if not out['provider_id'] or not isinstance(out['answer'],str) or not out['answer'].strip():
            return {**out,'state':'uncertain','error':'incomplete_provider_record'}
        valid_usage = isinstance(out['usage'], dict) and all(isinstance(out['usage'].get(k),int) and out['usage'][k]>=0 for k in TOKENS)
        if not valid_usage or out['finish_reason'] != 'stop':
            return {**out,'state':'uncertain','error':'incomplete_provider_record'}
        return {**out, 'state':'success'}
    except urllib.error.HTTPError as error:
        status = error.code
        return {'state':('retryable' if status==429 else 'blocked' if status in (401,402,403) else 'uncertain'),
                'http':status,'retry_after':retry_seconds(error.headers.get('Retry-After'))}
    except (OSError,KeyError,ValueError,IndexError,TypeError) as error:
        return {'state':'uncertain','error':type(error).__name__}

class Pacer:
    def __init__(self, end, interval):
        self.end=end
        self.interval=interval
        self.next_at=0
        self.lock=threading.Lock()
        self.stopped=False
    def start(self):
        while time.time() < self.end-2:
            with self.lock:
                if self.stopped:
                    return False
                wait_for=self.next_at-time.time()
                if wait_for <= 0:
                    self.next_at=time.time()+self.interval
                    return True
            time.sleep(max(0,min(wait_for,1,self.end-time.time())))
        return False
    def pause(self, seconds):
        with self.lock:
            self.next_at=max(self.next_at,time.time()+seconds)

def child_transport(payload, end):
    try:
        result=subprocess.run([sys.executable,str(Path(__file__).resolve()),'--transport'],input=compact(payload),
                              capture_output=True,text=True,env={**os.environ,'MATHEXAM_WAVE3_TRANSPORT':'1'},
                              timeout=max(.05,min(75,end-time.time()-.5)))
        if result.returncode:
            return {'state':'uncertain','error':'transport_child_failed'}
        return json.loads(result.stdout)
    except (subprocess.TimeoutExpired,ValueError,OSError):
        return {'state':'uncertain','error':'ambiguous_transport_timeout'}

def atomic_write(path,payload):
    tmp=path.with_suffix('.tmp')
    with tmp.open('wb') as out:
        out.write(payload)
        out.flush()
        os.fsync(out.fileno())
    os.replace(tmp,path)

def git(*args, cwd=ROOT):
    result=subprocess.run(['git','-C',str(cwd),*args],capture_output=True,text=True,timeout=50)
    if result.returncode:
        raise RuntimeError('git '+args[0]+' failed; research calls paused')
    return result.stdout.strip()

class Ledger:
    def __init__(self, root=ROOT, cases=None, *, branch=BRANCH, prefix=PREFIX, roles=blind_roles, version=VERSION):
        self.root=root
        self.branch,self.prefix,self.roles,self.version=branch,prefix,roles,version
        self.cases=cases
        self.folder=root/'evidence'
        self.folder.mkdir(exist_ok=True)
        spool_name='wave3-response-spool' if version==VERSION else version+'-response-spool'
        self.spool=Path(git('rev-parse','--absolute-git-dir',cwd=root))/spool_name
        self.spool.mkdir(exist_ok=True)
    def checkpoint(self, rows, label):
        serial=1+max((int(p.name[:5]) for p in self.folder.glob('[0-9]*.jsonl.gz')),default=0)
        data=''.join(compact(x)+'\n' for x in rows).encode()
        path=self.folder/f'{serial:05d}-{label}.jsonl.gz'
        atomic_write(path,gzip.compress(data,mtime=0))
        paths=[path]
        if self.cases is not None and label!='intent':
            summary=report(self.cases,self.rows(),self.roles)
            summary.update(protocol=self.version, updated_at=utc(), cutoff_utc='2026-12-05T20:42:00Z')
            status=self.folder/'progress.json'
            atomic_write(status,(json.dumps(summary,ensure_ascii=False,indent=2)+'\n').encode())
            paths.append(status)
        self.publish(paths)
    def publish(self, paths):
        relative=[str(p.relative_to(self.root)) for p in paths]
        git('add','--',*relative,cwd=self.root)
        git('commit','-m','Record new-material research '+paths[0].stem,'--',*relative,cwd=self.root)
        git('push','origin','HEAD:refs/heads/'+self.branch,cwd=self.root)
    def sync(self):
        if git('branch','--show-current',cwd=self.root) != self.branch:
            raise RuntimeError('Execute requires the dedicated research branch')
        if not git('rev-parse','--show-prefix',cwd=self.root).rstrip('/') == self.prefix:
            raise RuntimeError('Execute requires the isolated research folder')
        git('fetch','origin','refs/heads/'+self.branch,cwd=self.root)
        git('merge','--ff-only','FETCH_HEAD',cwd=self.root)
        if git('rev-parse','HEAD',cwd=self.root) != git('rev-parse','FETCH_HEAD',cwd=self.root):
            # Resume a locally saved intent or result after an interrupted push only.
            paths=git('diff','--name-only','FETCH_HEAD..HEAD',cwd=self.root).splitlines()
            if not paths or any(not p.startswith(self.prefix+'/evidence/') for p in paths):
                raise RuntimeError('Unpublished non-evidence changes on research branch')
            git('push','origin','HEAD:refs/heads/'+self.branch,cwd=self.root)
        if git('status','--porcelain','--untracked-files=normal',cwd=self.root):
            raise RuntimeError('Research checkout must be clean')
    def rows(self):
        for path in sorted(self.folder.glob('[0-9]*.jsonl.gz')):
            with gzip.open(path,'rt') as stream:
                yield from (json.loads(line) for line in stream)
    def recover(self):
        known={r['attempt_id'] for r in self.rows() if r['type']=='outcome'}
        pending=[]
        files=list(self.spool.glob('*.json'))
        for f in files:
            row=json.loads(f.read_text())
            if row['attempt_id'] not in known:
                pending.append(row)
        if pending:
            self.checkpoint(pending,'recovered')
        for f in files:
            f.unlink()

def replay(cases, rows):
    attempts={}
    results={}
    successes={}
    held=set()
    paid={}
    duplicates=[]
    for row in rows:
        key=row['job']
        item,role=key.split('/')
        if item not in cases or row['case_sha256'] != digest(cases[item]):
            raise ValueError('Immutable research item changed; allocate a new version')
        if row['type']=='intent':
            if row['attempt_id'] in attempts:
                raise ValueError('Duplicate intent ID')
            attempts[row['attempt_id']]=row
        elif row['type']=='outcome':
            intent=attempts.get(row['attempt_id'])
            if not intent or row['attempt_id'] in results or any(intent[t]!=row[t] for t in ('job','request_sha256','case_sha256','prior_ids','try')):
                raise ValueError('Outcome lacks a matching unique intent')
            results[row['attempt_id']]=row
            if row.get('provider_id'):
                provider=row['provider_id']
                if provider in paid:
                    duplicates.append(row['attempt_id'])
                    held.add(key)
                else:
                    paid[provider]=row
            if row['state']=='success' and key not in held:
                successes[key]=row
            if row['state'] in ('uncertain','blocked') or (row['state']=='retryable' and row['try']>=3):
                held.add(key)
        else:
            raise ValueError('Unknown research event')
    for attempt,intent in attempts.items():
        if attempt not in results:
            held.add(intent['job'])
    return attempts,results,successes,held,paid,duplicates

def plan(cases, prior, roles=blind_roles, builder=make_request, version=VERSION):
    attempts,results,successes,held,_,_=prior
    jobs=[]
    # Interleave complete families, so dependent expert reviews can proceed early.
    order=sorted(cases.values(), key=lambda case:(case['id'].split('-')[-1],case['number'],case['id']))
    for case in order:
        previous={role:successes[case['id']+'/'+role] for role in roles(case) if case['id']+'/'+role in successes}
        for job in jobs_for(case,roles):
            role=job.split('/')[1]
            if job in successes or job in held or (role in ('math','pedagogy') and len(previous)!=len(roles(case))):
                continue
            old=[r for r in results.values() if r['job']==job]
            charged_attempts = sum(r['state']!='unsent' for r in old)
            attempt=charged_attempts+1
            if attempt>3:
                continue
            body=builder(case,role,previous)
            existing=[r for r in attempts.values() if r['job']==job]
            if any(r['request_sha256']!=digest(body) for r in existing):
                raise ValueError('Payload changed for an existing job')
            ids=[previous[r]['provider_id'] for r in roles(case)] if role in ('math','pedagogy') else []
            intent={'type':'intent','version':version,'job':job,'number':case['number'],'kind':case['kind'],
                    'try':attempt,'attempt_id':job.replace('/','--')+'--'+str(len(existing)+1),
                    'case_sha256':digest(case),'request_sha256':digest(body),'prior_ids':ids,
                    'requested_model':MODEL,'created_at':utc()}
            jobs.append((intent,body))
    return jobs

def dispatch(spec,pacer,ledger,query=child_transport):
    intent,body=spec
    if pacer.start():
        requested=utc()
        answer=query(body,pacer.end)
        if answer['state']=='retryable':
            pacer.pause(max(9*2**(intent['try']-1),answer.get('retry_after',0)))
        elif answer['state']=='blocked':
            with pacer.lock:
                pacer.stopped=True
    else:
        requested=None
        answer={'state':'unsent'}
    row={**intent,'type':'outcome','started_at':requested,'finished_at':utc(),**answer}
    atomic_write(ledger.spool/(intent['attempt_id']+'.json'),compact(row).encode())
    return row

def report(cases,rows,roles=blind_roles):
    attempts,outcomes,success,held,paid,dupes=replay(cases,rows)
    return {'objects':len(cases),'planned_jobs':sum(len(jobs_for(c,roles)) for c in cases.values()),
            'unique_successes':len(success),'success_by_role':dict(Counter(k.split('/')[1] for k in success)),
            'fully_reviewed_objects':sum(all(j in success for j in jobs_for(c,roles)) for c in cases.values()),
            'unique_provider_ids':len(paid),'duplicate_provider_outcomes':dupes,'quarantined_jobs':sorted(held),
            'requests_with_terminal_state':dict(Counter(r['state'] for r in outcomes.values())),
            'outstanding_intents':sorted(set(attempts)-set(outcomes)),
            'usage':{t:sum((r.get('usage') or {}).get(t,0) for r in paid.values()) for t in TOKENS},
            'usage_missing':sum(not r.get('usage') for r in paid.values())}

def run(cases,workers,*,root=ROOT,branch=BRANCH,prefix=PREFIX,version=VERSION,
        roles=blind_roles,builder=make_request,lockfile='/tmp/mathexam-fable-wave3-global.lock'):
    fd=open(lockfile,'a')
    fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
    ledger=Ledger(root,cases,branch=branch,prefix=prefix,roles=roles,version=version)
    ledger.sync()
    ledger.recover()
    pacer=Pacer(DEADLINE,9)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        while time.time()<DEADLINE-3 and not pacer.stopped:
            prior=replay(cases,ledger.rows())
            # Honour a server-wide 429 pause across a restarted worker.
            for r in prior[1].values():
                if r['state']=='retryable':
                    until=datetime.fromisoformat(r['finished_at']).timestamp()+max(9*2**(r['try']-1),r.get('retry_after',0))
                    pacer.pause(max(0,until-time.time()))
                if r.get('started_at'):
                    pacer.pause(max(0,datetime.fromisoformat(r['started_at']).timestamp()+9-time.time()))
            if any(r['state']=='blocked' for r in prior[1].values()):
                break
            batch=plan(cases,prior,roles,builder,version)[:workers]
            if not batch:
                break
            ledger.checkpoint([b[0] for b in batch],'intent')
            futures=[pool.submit(dispatch,b,pacer,ledger) for b in batch]
            records=[f.result() for f in futures]
            ledger.checkpoint(records,'outcome')
            for row in records:
                (ledger.spool/(row['attempt_id']+'.json')).unlink(missing_ok=True)
            print(compact(report(cases,ledger.rows(),roles)),flush=True)
    return report(cases,ledger.rows(),roles)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--execute',action='store_true')
    parser.add_argument('--report',action='store_true')
    parser.add_argument('--workers',type=int,choices=(1,2,3,4),default=4)
    args=parser.parse_args()
    cases=validate(json.loads((ROOT/'corpus.json').read_text()))
    if args.execute:
        if time.time() >= DEADLINE-3:
            raise SystemExit('The research window has ended')
        if not (os.environ.get('FABLE_API_KEY') or os.environ.get('CHEAPDEV_API_KEY')):
            raise SystemExit('Prepaid credentials unavailable')
        result=run(cases,args.workers)
    elif args.report:
        files=sorted((ROOT/'evidence').glob('[0-9]*.jsonl.gz'))
        result=report(cases,(json.loads(line) for f in files for line in gzip.decompress(f.read_bytes()).decode().splitlines()))
    else:
        result={**report(cases,[]),'kind':dict(Counter(c['kind'] for c in cases.values())),
                'cutoff_utc':'2026-12-05T20:42:00Z','spacing_seconds':9,'max_concurrency':4}
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__':
    if sys.argv[1:]==['--transport']:
        if time.time()>=DEADLINE-1 or os.getenv('MATHEXAM_WAVE3_TRANSPORT')!='1':
            print(compact({'state':'unsent'}))
        else:
            print(compact(transport(json.load(sys.stdin))))
    else:
        main()
