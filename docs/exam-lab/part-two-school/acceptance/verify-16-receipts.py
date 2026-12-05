"""Reconcile provider receipts for the 48 authored optimal-choice exercises."""
import argparse
from collections import Counter, defaultdict
import gzip
import json
import re
from pathlib import Path


def verify(cases_path, receipts_path):
    corpus = json.loads(cases_path.read_text())
    subset = {c['id']: c for c in corpus['cases'] if c['id'].startswith('optimal-choice/')}
    if len(subset) != 48 or any(c['labNumber'] != 16 for c in subset.values()):
        raise ValueError('Expected 48 distinct optimization exercise IDs in lab 16')
    roles = defaultdict(lambda: {'totals': Counter(), 'attempts': Counter(), 'finish': Counter(), 'structure': Counter(), 'batches': set()})
    seen, receipts = set(), set()
    for batch in sorted(receipts_path.glob('batch-*.jsonl.gz')):
        with gzip.open(batch, 'rt', encoding='utf-8') as lines:
            for line in lines:
                row = json.loads(line)
                ident = row.get('task_id')
                if ident not in subset:
                    continue
                key = row['role'], ident
                if key in seen:
                    raise ValueError(f'Duplicate task and role {key}')
                seen.add(key)
                stage = roles[key[0]]
                stage['batches'].add(batch.name)
                stage['attempts'][row['attempts']] += 1
                rid = row.get('provider_id')
                if not rid:
                    stage['finish']['unconfirmed'] += 1
                    continue
                if (rid in receipts or row.get('number') != 16 or not row.get('answer')
                        or row.get('model') != 'claude-fable-5-2'):
                    raise ValueError(f'Invalid provider receipt {key}')
                receipts.add(rid)
                counts = {k: row['usage'][k] for k in ('prompt_tokens','completion_tokens','total_tokens')}
                if counts['prompt_tokens'] + counts['completion_tokens'] != counts['total_tokens']:
                    raise ValueError(f'Inconsistent usage {key}')
                stage['totals'].update(counts)
                stage['finish'][row['finish_reason']] += 1
                value = re.sub(r'^\s*```(?:json)?\s*|\s*```\s*$', '', row['answer']).strip()
                try:
                    data = json.loads(value)
                except ValueError:
                    data = None
                stage['structure']['object' if isinstance(data,dict) else 'text'] += 1
    return {'confirmedReceipts': len(receipts), 'distinctCases': len({ident for _,ident in seen}),
            'tokens': sum(s['totals']['total_tokens'] for s in roles.values()),
            'roles': {k: {**s, 'batches': sorted(s['batches'])} for k,s in roles.items()}}


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cases', type=Path)
    cli.add_argument('receipts', type=Path)
    args = cli.parse_args()
    print(json.dumps(verify(args.cases, args.receipts), indent=2, ensure_ascii=False))
