"""Bind independently reviewed mathematical disagreements to immutable new-material outputs."""

import argparse
import gzip
import hashlib
import json
from pathlib import Path

from verify_new_material import verify


def checked_decisions(folder, decisions_path):
    snapshot, paid = verify(folder)
    decisions = json.loads(decisions_path.read_text(encoding='utf8'))
    inputs = {case['id']: case for case in json.loads((folder/'corpus.json').read_text())['items']}
    cited = {provider for decision in decisions for provider in decision['provider_ids']}
    locations = {}
    for path in sorted((folder/'evidence').glob('*.jsonl.gz')):
        with gzip.open(path, 'rt', encoding='utf8') as handle:
            for line_number, line in enumerate(handle, 1):
                provider = json.loads(line).get('provider_id')
                if provider in cited:
                    if provider in locations:
                        raise ValueError('Repeated receipt in public archives: '+provider)
                    locations[provider] = {'file': path.name, 'line': line_number,
                                           'archive_sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
    if set(locations) != cited:
        raise ValueError('No archived outcome for one or more cited IDs')
    completed = []
    for decision in decisions:
        task = decision['task']
        if not all(isinstance(decision.get(field),str) and decision[field].strip()
                   for field in ('finding','decision','independent_evidence')):
            raise ValueError('Incomplete mathematical review for '+task)
        if task not in inputs or not decision.get('provider_ids'):
            raise ValueError('Missing original task or receipts for '+task)
        proofs = []
        for provider in decision['provider_ids']:
            row = paid[provider]
            if row['state'] != 'success' or row['job'].split('/')[0] != task:
                raise ValueError('Receipt does not belong to the reviewed task '+task)
            proofs.append({'provider_id': provider, 'role': row['job'].split('/')[1],
                           'request_sha256': row['request_sha256'],
                           'answer_sha256': hashlib.sha256(row['answer'].encode()).hexdigest(),
                           **locations[provider]})
        completed.append({**decision, 'number':inputs[task]['number'], 'receipts':proofs})
    return {'snapshot_commit':snapshot.get('snapshot_commit'),'corpus_sha256':snapshot['object_source_sha256'],
            'decision_count': len(completed), 'cited_receipts':len(cited),'decisions':completed}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('decisions', type=Path)
    args = parser.parse_args()
    print(json.dumps(checked_decisions(args.folder,args.decisions),ensure_ascii=False,indent=2))
