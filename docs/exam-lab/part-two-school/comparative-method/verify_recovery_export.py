"""Verify published refusal recovery against the original immutable comparative archives."""

import gzip
import hashlib
import json
import re
from collections import Counter

FIELDS=('prompt_tokens','completion_tokens','total_tokens')

def sha(data):
    return hashlib.sha256(data).hexdigest()

def verify_recovery(folder, original, previous_ids):
    report=json.loads((folder/'progress.json').read_text())
    eligibility=json.loads(gzip.decompress((folder/'eligibility.json.gz').read_bytes()))
    if not re.fullmatch('[0-9a-f]{40}',report['source_commit']) or eligibility['source_commit']!=report['source_commit']:
        raise ValueError('Recovery does not identify the original terminal Git commit')
    if eligibility['sealed_plan_sha256']!=report['sealed_plan_sha256'] or eligibility['source_ledger_sha256']!=report['source_ledger_sha256']:
        raise ValueError('Recovery source fingerprints differ')
    available={}
    for path in sorted(original.glob('batch-*.jsonl.gz')):
        blob=path.read_bytes()
        if eligibility['original_archives_sha256'].get(path.name)!=sha(blob):
            raise ValueError('Original comparative archive differs or is not sealed')
        for raw in gzip.decompress(blob).splitlines():
            row=json.loads(raw)
            if row.get('provider_id') or row.get('usage') or row.get('error') not in ('HTTP 429','HTTP 529'):
                continue
            key=row['role'],row['task_id']
            if key in available:raise ValueError('Repeated original refusal')
            available[key]=(row,sha(raw),path.name)
    if len(list(original.glob('batch-*.jsonl.gz')))!=len(eligibility['original_archives_sha256']):
        raise ValueError('Missing original archive')
    jobs={}
    for job in eligibility['jobs']:
        key=job['role'],job['task_id']
        if key in jobs or key not in available:raise ValueError('Unexpected refusal in recovery plan')
        row,record_sha,batch=available[key]
        if job['original_error']!=row['error'] or job['original_record_sha256']!=record_sha or job['original_batch']!=batch:
            raise ValueError('Original refusal does not match its public seal')
        for field in ('number','compared_ids','reviewed_provider_ids','request_sha256'):
            if job[field]!=row[field]:raise ValueError('Recovery request differs from original')
        jobs[key]=job
    if set(jobs)!=set(available):raise ValueError('Public recovery plan omitted an eligible pair')
    previous={};paid={};states=Counter();tokens=Counter();received=set();complete=set();incomplete=0;empty=0;finishes=Counter()
    for number,line in enumerate(gzip.decompress((folder/'outcomes.jsonl.gz').read_bytes()).splitlines(),1):
        row=json.loads(line);key=row['role'],row['task_id'];job=jobs[key];state=row['recovery_state'];attempt=row['recovery_attempt']
        prev=previous.get(key)
        if row['index']!=number or attempt!=(prev[0]+1 if prev else 1) or (prev and prev[1]!='throttle') or not 1<=attempt<=3:
            raise ValueError('Repeated ambiguous result or invalid attempt sequence')
        if row['source_commit']!=report['source_commit'] or row['sealed_plan_sha256']!=report['sealed_plan_sha256'] or row['request_sha256']!=job['request_sha256']:
            raise ValueError('Outcome does not match the sealed request')
        if state!='sending' and any(row[field]!=job[field] for field in ('original_error','original_batch','original_record_sha256','compared_ids','reviewed_provider_ids','number')):
            raise ValueError('Recovery outcome lost its original refusal')
        previous[key]=(attempt,state);states[state]+=1
        if state=='throttle' and row['http_status'] not in (429,529):raise ValueError('Unconfirmed throttle')
        if state=='receipt':
            ident=row['provider_id'];usage=row['usage'];answer=row['answer']
            if ident in paid or ident in previous_ids or key in received or row['model']!='claude-fable-5-2' or not isinstance(answer,str):
                raise ValueError('Repeated or unrecognized recovery receipt')
            if any(type(usage[k])!=int or usage[k]<0 for k in FIELDS) or usage[FIELDS[0]]+usage[FIELDS[1]]!=usage[FIELDS[2]]:
                raise ValueError('Invalid recovery usage')
            paid[ident]=row;received.add(key);tokens.update({k:usage[k] for k in FIELDS})
            if row.get('finish_reason')=='stop' and answer.strip():complete.add(key)
            empty+=not answer.strip();incomplete+=not answer.strip() or row.get('finish_reason')!='stop';finishes[row.get('finish_reason') or 'missing']+=1
    expected={'recovery_provider_receipts':len(paid),'nonempty_recovery_answers':len(paid)-empty,'eligible_pairs':len(jobs),'usage':{k:tokens[k] for k in FIELDS},
              'attempt_states':dict(states),'received_by_role':dict(Counter(r for r,i in received)),'completed_by_role':dict(Counter(r for r,i in complete)),
              'missing_receipt_by_role':dict(Counter(r for r,i in jobs.keys()-received)),'unresolved_by_role':dict(Counter(r for r,i in jobs.keys()-complete)),
              'empty_recovery_answers':empty,'incomplete_recovery_receipts':incomplete}
    if any(report[k]!=v for k,v in expected.items()):raise ValueError('Exported recovery summary does not match immutable receipts')
    return {**report,'finish_reason':dict(finishes)},paid
