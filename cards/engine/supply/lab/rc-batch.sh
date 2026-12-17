#!/usr/bin/env bash
# Run in supply/lab. Args: new folder, worker count, pairs, optional list of seed indexes.
set -eu
mkdir -p "$1"
pids=()
for ((i=0;i<$2;i++)); do
 node rc-run.mjs "$1" "$i" "$2" "$3" "${4:-}" >"$1/$i.log" 2>&1 &
 pids+=("$!")
done
exitcode=0
for pid in "${pids[@]}"; do wait "$pid" || exitcode=1; done
exit "$exitcode"
