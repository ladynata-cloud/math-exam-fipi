#!/usr/bin/env bash
# Readiness and optional continuation in the existing Codespace. Uses only its fixed research branch.
set -euo pipefail
export GIT_TERMINAL_PROMPT=0 GIT_PAGER=cat
mode=${1:---check}
case "$mode" in --check|--execute-approved) ;; *) echo "Use --check or the separately authorised --execute-approved." >&2; exit 2;; esac
if (( $# > 1 )); then exit 2; fi
tools_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
run_directory=/workspaces/mathexam-school-comparative-20261206
repo=/workspaces/math-exam-fipi
branch=research/fable-course-transfer-20261206
tracking_ref=refs/mathexam-audit/continuation-tip
prefix=docs/exam-lab/part-two-school/comparative-audit/
evidence="$run_directory/evidence"
exec 9>"$run_directory/continuation-controller.lock"
if ! flock -n 9; then echo "Another continuation controller is active." >&2; exit 3; fi
# Prefer the original Codespace checkout; explicitly identify the same repository if it was named differently.
if ! git -C "$repo" rev-parse --git-dir >/dev/null 2>&1; then
  repo=
  for candidate in /workspaces/*; do
    if ! git -C "$candidate" rev-parse --git-dir >/dev/null 2>&1; then continue; fi
    case "$(git -C "$candidate" remote get-url origin 2>/dev/null || true)" in
      *github.com/ladynata-cloud/math-exam-fipi*|*github.com:ladynata-cloud/math-exam-fipi*) repo="$candidate"; break;;
    esac
  done
  [[ -n "$repo" ]] || { echo "The existing MathExam Git checkout could not be identified." >&2; exit 3; }
fi
for required in "$repo" "$run_directory/compare_paced.py" "$run_directory/bulk-cases.json" "$run_directory/matrix.json" "$evidence/progress.json" "$evidence/ledger.sqlite" "$evidence/runner.lock"; do
  test -e "$required" || { echo "Configured research path is absent: $required" >&2; exit 3; }
done
case "$(git -C "$repo" remote get-url origin)" in *github.com/ladynata-cloud/math-exam-fipi*|*github.com:ladynata-cloud/math-exam-fipi*) ;;
  *) echo "The original checkout does not identify the intended GitHub repository." >&2; exit 3;; esac
(cd "$tools_dir" && sha256sum -c checksums.sha256 >/dev/null)
start=$(date -u -d '2026-12-05 20:20:00' +%s)
latest_start=$(date -u -d '2026-12-05 20:35:10' +%s)
hard=$(date -u -d '2026-12-05 20:38:00' +%s)
status_path="$run_directory/continuation-controller.status"
marker="$run_directory/one-time-comparative-extension.json"
refresh() { git -C "$repo" fetch --no-write-fetch-head --no-tags origin "refs/heads/$branch:$tracking_ref" >/dev/null 2>&1; }
while :; do
  now=$(date -u +%s)
  if [[ -f "$marker" ]]; then
    if [[ "$mode" == --check ]]; then echo "This original ledger already consumed its single continuation. No provider calls."; exit 0; fi
    if [[ ! -s "$status_path" ]]; then
      if (( now < hard )); then echo "A previous controller reserved this ledger; no second paid run."; exit 3; fi
      echo "Previous run ended without a confirmed controller status. Publishing durable receipts as interrupted." >&2
      saved_status=124
    else saved_status=$(cat "$status_path"); fi
    first=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["source_commit"])' "$marker")
    exec python3 -B "$tools_dir/publish_window.py" --repo "$repo" --evidence "$evidence" --initial "$first" --runner-status "$saved_status"
  fi
  info=$(python3 - "$evidence/progress.json" <<'PY'
import json,sys
p=json.load(open(sys.argv[1]));errors=p.get('failed_jobs',{});state=p.get('state','')
if p.get('usage',{}).get('total_tokens',0)>=45082001 or state=='target_reached':print('target')
elif any(errors.get('HTTP '+str(c),0) for c in (401,402,403)):print('blocked')
elif state=='window_ended' and p.get('cutoff_utc')=='2026-12-05T20:20:00Z':print('eligible')
else:print(state)
PY
)
  if [[ "$info" == target || "$info" == blocked ]]; then echo "Original ledger terminates with $info. No provider calls."; exit 0; fi
  if (( now >= latest_start )); then echo "Insufficient time for a new continuation. No provider calls."; exit 0; fi
  if (( now < start )) || [[ "$info" == running || "$info" == starting ]] || ! flock -n "$evidence/runner.lock" true; then
    if [[ "$mode" == --check ]]; then echo "Original worker state=$info. Continuation is waiting; no provider calls."; exit 0; fi
    sleep 12; continue
  fi
  if [[ "$info" != eligible ]]; then echo "Original terminal state is $info; only window_ended permits extension." >&2; exit 3; fi
  if ! refresh; then
    if [[ "$mode" == --check ]]; then echo "Original Git snapshot has not been fetched." >&2; exit 3; fi
    sleep 8; continue
  fi
  first=$(git -C "$repo" log -1 --format=%H "$tracking_ref" -- "${prefix}progress.json")
  if [[ -z "$first" ]] || ! cmp -s "$evidence/progress.json" <(git -C "$repo" show "$first:${prefix}progress.json"); then
    if [[ "$mode" == --check ]]; then echo "Git final progress differs from the local ledger." >&2; exit 3; fi
    sleep 8; continue
  fi
  args=(--repo "$repo" --source-commit "$first" --driver "$run_directory/compare_paced.py" --cases "$run_directory/bulk-cases.json" --matrix "$run_directory/matrix.json" --evidence "$evidence")
  if [[ "$mode" == --check ]]; then exec python3 -B "$tools_dir/continue_window.py" "${args[@]}"; fi
  status=0
  python3 -B "$tools_dir/continue_window.py" "${args[@]}" --execute-approved || status=$?
  if [[ ! -f "$marker" ]]; then echo "Guard blocked execution before a paid continuation started." >&2; exit 3; fi
  printf '%s\n' "$status" >"$status_path.tmp"
  mv "$status_path.tmp" "$status_path"
done
