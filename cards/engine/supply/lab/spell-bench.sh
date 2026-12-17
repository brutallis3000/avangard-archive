#!/usr/bin/env bash
set -eu
mkdir -p "$1"
pids=()
if [[ $4 != base && $4 != soloOld ]]; then export SPELL_TRIAL=1; fi
for ((i=0;i<$2;i++)); do
 SHIELD_TRIAL=1 SHIELD_PRESSURE=1 node lab/spell-bench.mjs "$1" "$i" "$2" "$3" "$4" >"$1/spells-$i.log" 2>&1 &
 pids+=("$!")
done
exitcode=0
for pid in "${pids[@]}"; do wait "$pid" || exitcode=1; done
exit "$exitcode"
