"""Audit comparative Fable receipts, their dependencies, case assignments and usage."""
import argparse
import ast
from collections import Counter
import gzip
import json
from pathlib import Path
import re

def arguments():
    parser = argparse.ArgumentParser()
    parser.add_argument('--cases', type=Path, required=True)
    parser.add_argument('--matrix', type=Path, required=True)
    parser.add_argument('--progress', type=Path)
    parser.add_argument('--lenses',type=Path,default=Path(__file__).with_name('lenses.py'))
    parser.add_argument('batches', nargs='+', type=Path)
    return parser.parse_args()

def read(path):
    with (gzip.open(path, 'rt', encoding='utf8') if path.suffix=='.gz' else path.open(encoding='utf8')) as f:
        return json.load(f)

def verify(args):
    tasks = {x['id']:x for x in read(args.cases)['cases']}
    matrix = read(args.matrix)
    assert tasks.keys() == matrix.keys(), 'corpus/matrix ID mismatch'
    assignments = {}
    for node in ast.parse(args.lenses.read_text(encoding='utf8')).body:
        if isinstance(node,ast.Assign) and len(node.targets)==1 and isinstance(node.targets[0],ast.Name) and node.targets[0].id in ('LENSES','DEPENDENCIES'):
            assignments[node.targets[0].id]=ast.literal_eval(node.value)
    roles_allowed={name for name,_ in assignments['LENSES']}
    prerequisites=assignments['DEPENDENCIES']
    seen = set()
    by_role_and_id = {}
    successful = {}
    roles, errors, numbers, finish, formatting= (Counter() for _ in range(5))
    usage = Counter()
    reviewed = 0
    empty_ids=set()
    reviews_of_empty=0
    for filename in args.batches:
        with gzip.open(filename,'rt',encoding='utf8') as handle:
            for line_num, line in enumerate(handle, 1):
                row = json.loads(line)
                ident, role = row['task_id'], row['role']
                trail=f'{filename.name}:{line_num} {ident} {role}'
                assert role in roles_allowed, 'unrecognized role '+trail
                assert (role,ident) not in seen, 'duplicate job '+trail
                seen.add((role,ident))
                assert row['number']==tasks[ident]['labNumber'], 'wrong subject '+trail
                assert re.fullmatch('[0-9a-f]{64}',row['request_sha256']), 'invalid request digest '+trail
                partners=matrix[ident]['partners']
                if row.get('study_version')=='paced-comparisons-v2':
                    expected = partners[:3]
                else:
                    expected = [partners[0],partners[2] if role in {'scope-boundaries','counterexample-lab','single-change','review-transfer'} else partners[1]]
                assert row['compared_ids']==expected, 'incorrect assignment '+trail
                deps=row['reviewed_provider_ids']
                assert len(deps)==len(set(deps)), 'duplicate review input '+trail
                expected_deps=[by_role_and_id[(prereq,ident)] for prereq in prerequisites.get(role,[]) if (prereq,ident) in by_role_and_id]
                assert deps==expected_deps, 'missing, duplicate or unrelated review source '+trail
                if not row.get('provider_id'):
                    assert row.get('error') and not row.get('usage'), 'failure with ambiguous usage '+trail
                    errors[row['error']]+=1
                    continue
                assert row['provider_id'] not in successful, 'duplicate provider receipt '+trail
                assert row['model']=='claude-fable-5-2' and isinstance(row['answer'],str), 'wrong model or invalid completion type '+trail
                if not row['answer'].strip():empty_ids.add(row['provider_id'])
                reviews_of_empty+=bool(set(deps)&empty_ids)
                successful[row['provider_id']]=ident
                by_role_and_id[(role,ident)]=row['provider_id']
                reviewed+=bool(deps)
                roles[role]+=1
                numbers[int(row['number'])]+=1
                u=row['usage']
                assert all(type(u[k]) is int and u[k]>=0 for k in ('prompt_tokens','completion_tokens','total_tokens')), 'bad token count '+trail
                assert u['prompt_tokens']+u['completion_tokens']==u['total_tokens'], 'inconsistent usage '+trail
                for k in ('prompt_tokens','completion_tokens','total_tokens'):
                    usage[k]+=u[k]
                finish[row.get('finish_reason','missing')]+=1
                answer=row['answer'].strip()
                if answer.startswith('```'):
                    answer=re.sub(r'^\x60{3}(?:json)?\s*|\s*\x60{3}$','',answer,flags=re.I)
                try:
                    parsed=json.loads(answer)
                    formatting['json_object' if isinstance(parsed,dict) else 'json_other']+=1
                except ValueError:
                    formatting['not_single_json_document']+=1
    result={'batches':len(args.batches),'recorded_jobs':len(seen),'confirmed_responses':len(successful),'distinct_successful_tasks':len(set(successful.values())),'with_named_source_receipts':reviewed,'nonempty_responses':len(successful)-len(empty_ids),'empty_provider_receipts':len(empty_ids),'reviews_with_empty_source':reviews_of_empty,'responses_by_subject':dict(sorted(numbers.items())),'responses_by_role':dict(roles),'failed_jobs':dict(errors),'usage':dict(usage),'finish_reason':dict(finish),'response_format':dict(formatting)}
    if args.progress:
        report=read(args.progress)
        for field in ('batches','confirmed_responses','responses_by_role','failed_jobs','usage'):
            assert report[field]==result[field], f'published progress differs for {field}'
        result['matched_progress_updated_at']=report['updated_at']
    return result

if __name__=='__main__':
    print(json.dumps(verify(arguments()),ensure_ascii=False,indent=2))
