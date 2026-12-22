# 069a production-source compatibility checkpoint (no deployment)

Source read from REG.RU ispmanager `www/grimoireofmardita.com/cards/grimoire-balance069a.js`, modified 2026-12-22 01:32:10, displayed size 711.04 KB. Local text copy: 728101 bytes; SHA256 `a0ee4c45d3a98426339efbe3668e92f495287b7f87c9bac1f42d09034f2e942c`. No production file saved or modified. Keep original and candidate locally; do not copy private hosting backups into the public repo.

The narrowly scoped patch changes passive collection views from 35+0–3s to 60+0–3s (about 40% fewer background reads in those views alone); a failed realtime setup retries after 15–18s instead of every second. Lobby, matchmaking, battle, bot, commerce, realtime event handling, reconnect handling, explicit refresh, account change and all mutation/authorization paths retain original behavior. Actual IO savings depend on time in each mode and must be measured after separately approved rollout. No server, schema, price or cron changes made.

```
node ops/io-optimization/069a/patch-client.mjs /path/to/069a.js /different/path/to/069a-io-test.js
node --check /different/path/to/069a-io-test.js
GRIMOIRE_069A_SOURCE=/path/to/069a.js node --test ops/io-optimization/069a/client.test.mjs
```

The patch refuses unmatched or non-unique source snippets. Local syntax check and 5 focused polling/Realtime tests passed, alongside 13 earlier tests. Before deployment confirm the current live source still matches, verify actual menu and PvE/council sources, test in a dedicated isolated environment and review whether passive 60-second refresh is acceptable. No automated publish/merge.
