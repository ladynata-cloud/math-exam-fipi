"""Verify the 72 school cards against their independently computed keys and Fable receipts."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from runpy import run_path
import gzip
import json

HERE = Path(__file__).resolve().parent
ROLES = ('solve', 'diagnose', 'first-move', 'proof', 'transfer', 'critique')


def verify(ledger, repo, archives):
    oracle = run_path(str(HERE / 'verify-18-19.py'))
    rows, discrepancies = oracle['check_bank'](oracle['bank_from_repo'](repo))
    assert not discrepancies, discrepancies
    assert set(rows) == set(ledger['tasks']) and len(rows) == 72
    used = set()
    totals = {key: 0 for key in ('prompt_tokens', 'completion_tokens', 'total_tokens')}
    files = {}
    for task_id, task in ledger['tasks'].items():
        source = rows[task_id]
        assert task['promptSha256'] == source['prompt_sha256'], task_id
        assert task['final'] == source['final'], task_id
        assert task['witness'] == json.loads(json.dumps(source['witness'])), task_id
        assert task['rootCounts'] == source['root_counts'], task_id
        assert set(task['receipts']) == set(ROLES), task_id
        for role, receipt in task['receipts'].items():
            provider = receipt['providerId']
            assert provider.startswith('chatcmpl-') and provider not in used, (task_id, role)
            used.add(provider)
            if archives is None:
                continue
            name = receipt['archive']
            if name not in files:
                raw = (archives / name).read_bytes()
                assert sha256(raw).hexdigest() == ledger['archiveSha256'][name], name
                files[name] = gzip.decompress(raw).splitlines()
            item = json.loads(files[name][receipt['line'] - 1])
            assert (item['provider_id'], item['role'], item['task_id'], item['model']) == (
                provider, role, task_id, ledger['model']), (name, receipt['line'])
            for key in totals:
                totals[key] += item['usage'][key]
    assert len(used) == ledger['count'] == 432
    if archives is not None:
        assert totals == ledger['usage'], totals
    print(f'{len(rows)} математических ключей и свидетелей, {len(used)} уникальных ссылок на квитанции.')
    if archives is not None:
        print(f'Строки и байты {len(files)} архивов совпали. Подтверждённый расход: {totals["total_tokens"]} токенов.')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--repo', type=Path, default=HERE.parents[3])
    parser.add_argument('--archives', type=Path, help='Каталог batch-*.jsonl.gz из снимка первого исследования')
    parser.add_argument('--ledger', type=Path, default=HERE / 'domain-18-19.json')
    args = parser.parse_args()
    verify(json.loads(args.ledger.read_text()), args.repo, args.archives)
