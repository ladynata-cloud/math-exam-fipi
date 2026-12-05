"""Count paid Fable responses once per provider ID across the three school studies."""
from collections import Counter
import argparse, gzip, hashlib, json
from pathlib import Path
def sha256_answer(value):
    return hashlib.sha256(value.encode()).hexdigest()
def run():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--initial',type=Path,required=True)
    p.add_argument('--bulk',type=Path,required=True)
    p.add_argument('--comparative',type=Path,required=True)
    p.add_argument('--effects',type=Path,help='Optional checked four-case browser report; confirm its source receipts and original or partner tasks')
    args=p.parse_args()
    ids=set(); result={}; total=Counter(); digest=hashlib.sha256(); source={}
    for group,files in [('initial',[args.initial]),('bulk',sorted(args.bulk.glob('batch-*.jsonl.gz'))),('comparative',sorted(args.comparative.glob('batch-*.jsonl.gz')))]:
        if not files: raise ValueError(group+' has no archives')
        num=0;nonempty=0;usage=Counter();fail=Counter()
        for f in files:
            with (gzip.open(f, 'rt', encoding='utf8') if f.suffix=='.gz' else f.open(encoding='utf8')) as handle:
                for line in handle:
                    row=json.loads(line);id=row.get('provider_id',row.get('id'))
                    if not id:
                        if not row.get('error') or row.get('usage'):raise ValueError('ambiguous failure')
                        fail[row['error']]+=1;continue
                    if id in ids or row['model']!='claude-fable-5-2' or not isinstance(row.get('answer'),str):raise ValueError('duplicate or malformed receipt '+id)
                    ids.add(id);num+=1;nonempty+=bool(row['answer'].strip())
                    source[id]=(row.get('number'),[row.get('task_id'),*row.get('compared_ids',[])],row.get('role'),sha256_answer(row['answer']),f.name)
                    u=row['usage']
                    if not all(type(u[k])==int and u[k]>0 for k in ('prompt_tokens','completion_tokens','total_tokens')) or u['prompt_tokens']+u['completion_tokens']!=u['total_tokens']:raise ValueError('invalid tokens '+id)
                    usage.update({k:u[k] for k in ('prompt_tokens','completion_tokens','total_tokens')})
                    digest.update(f"{group}\t{id}\t{u['prompt_tokens']}\t{u['completion_tokens']}\t{u['total_tokens']}\n".encode())
        result[group]={'provider_receipts':num,'nonempty_responses':nonempty,'failed_jobs':dict(fail),'usage':dict(usage),'files':len(files)}
        if group!='initial':
            directory=args.bulk if group=='bulk' else args.comparative
            progress=json.loads((directory/'progress.json').read_text())
            assert progress['confirmed_responses']==num and progress['usage']==dict(usage) and progress['failed_jobs']==dict(fail) and progress['batches']==len(files)
            result[group]['checkpoint']=progress['updated_at']
        total.update(usage)
    out={'model':'claude-fable-5-2','unique_provider_ids':len(ids),'usage':dict(total),'ordered_receipts_and_usage_sha256':digest.hexdigest(),'studies':result}
    if args.effects:
        effects=json.loads(args.effects.read_text());bound=[]
        if len(effects['observed'])!=4 or effects['accepted_records']!=4 or effects['rejected_records']!=4:raise ValueError('four paired browser effects required')
        for example in effects['observed']:
            n,anchors,role,answer_digest,filename=source[example['provider_id']]
            if n!=example['number'] or example['anchor'] not in anchors or not all(example.get(k) for k in ('one_correct_component_rejected','both_components_accepted','first_error_and_correction_survive_reload')):raise ValueError('receipt and observed task do not match')
            bound.append({'number':n,'anchor':example['anchor'],'role':role,'provider_id':example['provider_id'],'source_batch':filename,'answer_sha256':answer_digest})
        out['browser_effects']={'before':effects['before'],'after':effects['after'],'verified_receipts':bound}
    return out
if __name__=='__main__':print(json.dumps(run(),indent=2,ensure_ascii=False))
