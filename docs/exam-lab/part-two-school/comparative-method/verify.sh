#!/bin/sh
# Recreate the 330-row comparison matrix and check the identities of all inputs. Offline.
set -eu
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT HUP INT TERM
sha256sum -c checksums.sha256
gzip -dc bulk-cases.json.gz > "$work/cases.json"
gzip -dc matrix.json.gz > "$work/expected-matrix.json"
printf '%s  %s\n' 'e61dc126ceee82255e35c0b18ce97f90d953fe85774904843a0f6c4e8821ec40' "$work/cases.json" | sha256sum -c -
python3 -B scale2/generate.py --cases "$work/cases.json" --output "$work/environment.json"
cmp "$work/expected-matrix.json" "$work/matrix.json"
python3 -B - "$work/cases.json" "$work/matrix.json" "$work/environment.json" <<'PY'
from collections import Counter
import hashlib, json, sys
from lenses import LENSES, DEPENDENCIES
with open(sys.argv[1], encoding='utf-8') as f:
    data = json.load(f)
with open(sys.argv[2], encoding='utf-8') as f:
    matrix = json.load(f)
with open(sys.argv[3], encoding='utf-8') as f:
    environment = json.load(f)
cases = data['cases']
ids = {row['id'] for row in cases}
assert data['schemaVersion'] == 2 and len(ids) == len(cases) == 330
assert set(matrix) == ids
assert Counter(row['labNumber'] for row in cases) == {13:48,14:36,15:36,16:102,17:36,18:36,19:36}
stage_names = [label for label, _ in LENSES]
assert len(set(stage_names)) == len(stage_names) == 28
for stage, parents in DEPENDENCIES.items():
    assert all(stage_names.index(p) < stage_names.index(stage) for p in parents)
for anchor,row in matrix.items():
    ids_here = row['partners']
    assert len(ids_here) == len(set(ids_here)) == 3 and anchor not in ids_here and set(ids_here) <= ids
    assert set(row['study']) == {'near','contrast','far','teacherChecks'}
assert len(environment['packets']) == 330 and sum(len(p['tasks']) for p in environment['packets'].values()) == 990
assert environment['source']['caseSetSha256'] == '040d27b001a0dfcdf26b8c66da3984fa7f555bc909b6faaa819e01c8c09beb66'
assert hashlib.sha256(open(sys.argv[2],'rb').read()).hexdigest() == '6382ea44376cb7fa11c119b7b5aa5c7cbc54f5b83f62fc314f039c5aa4d084d8'
print('PASS: 330 anchors, 990 tasks, 28 role specifications and their prerequisites; exact matrix reproduced.')
PY
