"""Reconcile independently downloaded Fable receipts with the published checkpoint."""
import argparse
import gzip
import json
from collections import Counter, defaultdict
from pathlib import Path


def verify(directory):
    progress = json.loads((directory / 'progress.json').read_text())
    roles, tokens, finishes, attempts, failures = (Counter() for _ in range(5))
    by_number = defaultdict(Counter)
    encountered, provider_ids, task_numbers = set(), set(), {}
    for batch in range(1, progress['batches'] + 1):
        source = directory / f'batch-{batch:03d}.jsonl.gz'
        with gzip.open(source, 'rt', encoding='utf-8') as stream:
            for lineno, line in enumerate(stream, 1):
                row = json.loads(line)
                where = f'{source.name}:{lineno}'
                key = row['role'], row['task_id']
                if key in encountered:
                    raise ValueError(f'{where}: duplicate role and task {key}')
                encountered.add(key)
                number = int(row['number'])
                if number not in range(13, 20) or task_numbers.setdefault(key[1], number) != number:
                    raise ValueError(f'{where}: invalid or inconsistent number')
                attempts[row['attempts']] += 1
                if not row.get('provider_id'):
                    failures[row.get('error', 'unknown')] += 1
                    continue
                receipt = row['provider_id']
                if receipt in provider_ids or not row.get('answer') or row['model'] != progress['model']:
                    raise ValueError(f'{where}: duplicate or incomplete provider response')
                provider_ids.add(receipt)
                usage = row['usage']
                values = {k: usage[k] for k in ('prompt_tokens','completion_tokens','total_tokens')}
                if min(values.values()) <= 0 or values['prompt_tokens'] + values['completion_tokens'] != values['total_tokens']:
                    raise ValueError(f'{where}: inconsistent provider token counts')
                tokens.update(values)
                roles[key[0]] += 1
                by_number[number].update({'receipts': 1, 'tokens': values['total_tokens'], key[0]: 1})
                finishes[row['finish_reason']] += 1
    actual = dict(tokens)
    if (len(provider_ids) != progress['confirmed_responses'] or dict(roles) != progress['responses_by_role']
            or actual != progress['usage'] or dict(failures) != progress['failed_jobs']):
        raise ValueError('Published checkpoint differs from the receipts. Use files from one Git revision.')
    return {'checkpoint':progress['updated_at'], 'state':progress['state'], 'unique_provider_receipts': len(provider_ids),
            'usage':actual, 'distinct_authored_tasks': len(task_numbers), 'roles': dict(roles), 'finish_reason':dict(finishes),
            'api_attempts_per_job': dict(attempts), 'failed_jobs':dict(failures), 'official_number':dict(sorted(by_number.items()))}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, help='One revision containing progress.json and its gzipped numbered batches')
    print(json.dumps(verify(parser.parse_args().directory), indent=2, ensure_ascii=False))
