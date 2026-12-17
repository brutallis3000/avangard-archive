#!/usr/bin/env bash
set -eu
mkdir -p "$1"
pids=()
for ((i=0;i<$2;i++)); do
 MAGIC_TRIAL=1 node lab/magic-dose.mjs "$1" "$i" "$2" "$3" >"$1/magic-$i.log" 2>&1 &
 pids+=("$!")
done
exitcode=0
for pid in "${pids[@]}"; do wait "$pid" || exitcode=1; done
exit "$exitcode"
