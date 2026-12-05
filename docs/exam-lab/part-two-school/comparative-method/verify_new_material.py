"""Replay the 74 authored objects independently and bind both critiques to their blind receipts."""
import gzip,hashlib,importlib.util,json,re
from collections import Counter
from pathlib import Path
MODEL='claude-fable-5-2'
FIELDS=('prompt_tokens','completion_tokens','total_tokens')
DRIVER='738df684fb91e8539d8c9184026c66a5faaf901ba106ffde7772dab8800f7a5e'
CORPUS='0550e480e871160894957244e506edf8144ab7eb0d144f907c5a1d4404165817'
def sha(data):
    return hashlib.sha256(data).hexdigest()
def canonical(obj):
    return json.dumps(obj,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
def verify(folder):
    archive=folder/'evidence';corpus=(folder/'corpus.json').read_bytes();driver=folder/'audit.py'
    if sha(corpus)!=CORPUS or sha(driver.read_bytes())!=DRIVER:raise ValueError('unrecognized new-material questions or request builder')
    spec=importlib.util.spec_from_file_location('pinned_new_material_request_definition',driver)
    definition=importlib.util.module_from_spec(spec);spec.loader.exec_module(definition)
    items=json.loads(corpus)['items'];cases={case['id']:case for case in items}
    assert len(cases)==len(items)==74
    expected_kinds={'entry':39,'pair':28,'error-review':7}
    assert dict(Counter(c['kind'] for c in items))==expected_kinds
    intents={};outcomes={};success={};paid={};held=set();dupes=[];all_states=Counter();roles=Counter();kinds=Counter();by_number=Counter()
    for index,f in enumerate(sorted(archive.glob('[0-9]*.jsonl.gz')),1):
        if int(f.name[:5])!=index:raise ValueError('missing immutable event file')
        with gzip.open(f,'rt',encoding='utf8') as stream:
            for r in map(json.loads,stream):
                ident,role=r['job'].split('/');obj=cases[ident]
                blind=['blind-base','blind-change'] if obj['kind']=='pair' else ['blind']
                if role not in [*blind,'math','pedagogy'] or r['number']!=obj['number'] or r['kind']!=obj['kind'] or r['case_sha256']!=sha(canonical(obj)):raise ValueError('wrong subject, role, kind or object hash')
                att=r['attempt_id']
                if r['type']=='intent':
                    if att in intents:raise ValueError('duplicate intent')
                    previous={k:success[ident+'/'+k] for k in blind if ident+'/'+k in success}
                    expected=[previous[k]['provider_id'] for k in blind] if role in ('math','pedagogy') else []
                    if r['prior_ids']!=expected:raise ValueError('source receipts mismatch')
                    body=definition.make_request(obj,role,previous)
                    if r['requested_model']!=MODEL or r['request_sha256']!=sha(canonical(body)):raise ValueError('request content does not reproduce')
                    intents[att]=r
                    continue
                if r['type']!='outcome' or att in outcomes or att not in intents:raise ValueError('outcome is unbound or repeated')
                if any(r[k]!=intents[att][k] for k in intents[att] if k!='type'):raise ValueError('outcome changes its intent')
                outcomes[att]=r;state=r['state'];all_states[state]+=1
                provider=r.get('provider_id')
                if provider:
                    if provider in paid:dupes.append(att);held.add(r['job'])
                    else:paid[provider]=r
                if state=='success' and r['job'] not in held:
                    if r['job'] in success or not provider or r.get('model')!=MODEL or r.get('finish_reason')!='stop' or not (r.get('answer') or '').strip():raise ValueError('incomplete or duplicate successful job')
                    success[r['job']]=r;roles[role]+=1
                if state in ('uncertain','blocked') or (state=='retryable' and r['try']>=3):held.add(r['job'])
    unanswered=sorted(set(intents)-set(outcomes));held.update(intents[att]['job'] for att in unanswered)
    complete=[];both=[];tokens=Counter();missing=[];cuts=Counter();empty=0;incomplete=0
    for ident,case in cases.items():
        blind=['blind-base','blind-change'] if case['kind']=='pair' else ['blind']
        if all(ident+'/'+k in success for k in ('math','pedagogy')):both.append(ident)
        if all(ident+'/'+k in success for k in [*blind,'math','pedagogy']):
            complete.append(ident);kinds[case['kind']]+=1;by_number[case['number']]+=1
    for provider,r in paid.items():
        u=r.get('usage');cuts[r.get('finish_reason') or 'missing']+=1
        empty+=not (r.get('answer') or '').strip();incomplete+=r['state']!='success'
        if not u:missing.append(provider);continue
        if not all(type(u.get(k))==int and u[k]>=0 for k in FIELDS) or u['prompt_tokens']+u['completion_tokens']!=u['total_tokens']:raise ValueError('malformed usage '+provider)
        tokens.update({k:u[k] for k in FIELDS})
    report=json.loads((archive/'progress.json').read_text())
    compared={'objects':len(cases),'planned_jobs':sum(4 if c['kind']=='pair' else 3 for c in cases.values()),'unique_successes':len(success),'success_by_role':dict(roles),'fully_reviewed_objects':len(complete),'unique_provider_ids':len(paid),'duplicate_provider_outcomes':dupes,'quarantined_jobs':sorted(held),'requests_with_terminal_state':dict(all_states),'outstanding_intents':unanswered,'usage':{k:tokens[k] for k in FIELDS},'usage_missing':len(missing)}
    for k,want in compared.items():
        if report[k]!=want:raise ValueError('published new-material summary differs for '+k+'; use the commit which last wrote progress.json')
    summary={**compared,'checkpoint':report['updated_at'],'nonempty_responses':len(paid)-empty,'empty_provider_receipts':empty,'incomplete_provider_receipts':incomplete,'finish_reason':dict(cuts),'fully_reviewed_by_kind':dict(kinds),'fully_reviewed_by_subject':dict(sorted(by_number.items())),'fully_reviewed_ids':sorted(complete),'math_and_pedagogy_ids':sorted(both),'missing_usage_provider_ids':missing,'object_source_sha256':CORPUS}
    if (folder/'source-commit.txt').is_file():
        commit=(folder/'source-commit.txt').read_text().strip()
        if not re.fullmatch('[0-9a-f]{40}',commit):raise ValueError('unrecognized source commit')
        summary['snapshot_commit']=commit
    return summary,paid
if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('folder',type=Path);a=p.parse_args()
    print(json.dumps(verify(a.folder)[0],indent=2,ensure_ascii=False))
