#!/usr/bin/env bash
# ff CAMPAIGN COMMAND [ARGS...], using the installed runner and durable queue.
set -eu
campaign_name=${1:-}
if [[ ! $campaign_name =~ ^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$ || $# -lt 2 ]]; then
  echo 'Usage: ff CAMPAIGN init|enqueue|enqueue-batch|enqueue-project|run|status|job|stop|resume|publish ...' >&2
  exit 2
fi
shift
source_dir=$(dirname "$(realpath "${BASH_SOURCE[0]}")")
state_root=${FABLE_STATE_ROOT:-/workspaces/.mathexam-private/fable-first}
export NODE_PATH="${NODE_PATH:-$state_root/node_modules}"
exec python3 "$source_dir/cli.py" --home "$state_root/campaigns/$campaign_name" "$@"
