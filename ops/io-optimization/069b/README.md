# Menu and PvE IO candidate — isolated branch only

Apply only to copies, never the active asset. This is a conservative legacy-RPC optimization; it does not switch projects, modify DB schemas, change auth, balance, rules, rewards or game action handling. The 60-second legacy presence TTL remains unchanged. The 120-second v2 presence migration remains an independent release gate.

Source baseline: the archive branch `test/io-optimization-20261222`, files `standalone/menu.js`, `cards/field-055.js` and `pve/connect-064.js`. The current REG.RU menu and PvE source versions have **not** been verified; the archive is known to differ from production. The patcher refuses unmatched/non-unique snippets. Before staging compare all current asset versions, inspect diffs, and apply to *current* copies or explicitly port the changes. Do not copy the archived builds or shared PvP field asset over production.

- Menu: keep 30-second heartbeat, cancel timers while hidden or page-hidden, avoid rapid visibility-triggered duplicates, reject stale hidden responses, retain last count during a transient error. No steady-state reduction is claimed.
- PvE field: use a PvE-only copy of the field asset. Keep the legacy 60-second TTL, use 30 seconds instead of 20 (nominal 180 → 120 calls/hour in a continuously visible PvE tab, before extra mode transitions). Never fetch solely because the battle DOM/counter was redrawn. Refresh immediately on entry/exit, coalesce pending mode updates, preserve last successful counts, use bounded RPC timeout. The PvP/Raven field asset is unchanged.
- PvE connector: share only identical in-flight read requests scoped to the viewer and current generation. Invalidate before and after mutations, and on account change. No settled cache, no mutation replay, no removal of authoritative token checks. A lost move response is still reconciled via authoritative read. This saves only overlapping duplicate reads and is not an estimate of actual database load.

## Build and local integration (mock transport)
```sh
node ops/io-optimization/069b/patch-menu-pve.mjs menu standalone/menu.js /tmp/menu-io-test.js
node ops/io-optimization/069b/patch-menu-pve.mjs field cards/field-055.js /tmp/pve-field-io-test.js
node ops/io-optimization/069b/patch-menu-pve.mjs connect pve/connect-064.js /tmp/pve-connect-io-test.js
node --check /tmp/menu-io-test.js
node --check /tmp/pve-field-io-test.js
node --check /tmp/pve-connect-io-test.js
node --test ops/io-optimization/069b/integration.test.mjs ops/io-optimization/tests/*.test.mjs
```
Override GRIMOIRE_MENU_SOURCE, GRIMOIRE_FIELD_SOURCE GRIMOIRE_PVE_SOURCE and GRIMOIRE_PVE_UI_SOURCE for approved local copies. Tests execute the actual patched source sections in VM with a simulated browser lifecycle, clock, and RPC/bridge. The UI test also exercises the actual sendTurn handler with the patched connector: a double click plus a lost committed response results in one move, one recovery read and one UI reward sync. They do not hit actual infrastructure, test rendered layouts or prove database integration.

Local result (2026-12-22): 11 new tests passed, 29 combined with the earlier presence/Council/069a tests, zero failures.

## Remaining staging gate
Obtain the exact current menu, PvE connector, shared field, and page/build manifest from REG.RU. Stage unique asset names referenced only by isolated test pages, point all service clients to a disposable database and test auth (not production or real players). Verify guest/authenticated presence, user switch, background/resume, start/finish/resume every act, PvP/Raven unchanged, lost-response reward idempotency, exact rules and spell parity, and monitor request counts. The existing 069a production-bundle patch remains separately scoped. No deployment, no merges into main, no schema/cron changes.
