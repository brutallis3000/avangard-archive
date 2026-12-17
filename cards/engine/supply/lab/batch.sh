#!/usr/bin/env bash
# Run from cards/engine/supply. Outputs are sharded and never overwritten.
set -eu
mkdir -p "$2"
pids=()
for ((i=0;i<$3;i++)); do
 node lab/run.mjs "$1" "$2" "$i" "$3" "$4" "${5:-}" >"$2/$1-$i.log" 2>&1 &
 pids+=("$!")
done
exitcode=0
for pid in "${pids[@]}"; do wait "$pid" || exitcode=1; done
exit "$exitcode"
