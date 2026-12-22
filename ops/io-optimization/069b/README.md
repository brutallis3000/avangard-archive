# Menu and PvE IO candidate — isolated branch only

Apply only to copies, never the active asset. This is a conservative legacy-RPC optimization; it does not switch projects, modify DB schemas, change auth, balance, rules, rewards or game action handling. The legacy 60-second presence TTL remains unchanged. The separate 120-second v2 presence migration remains gated.

## Current-source checkpoint — 2026-12-22

Read-only text copies from REG.RU ISPmanager; editor closed without saving. The current PvE page manifest references `/cards/field-055.js?v=055` and `/pve/connect-balance069.js?v=069`. Connector 069 imports `combat-balance069.mjs`, `native-river.js`, `music-067.js`, and UI 055. Preserve those imports. The older archive connector 064 is **not** a release baseline. The copied field/UI match archive text except a trailing newline; menu 067 contains the newer soundtrack. Do not copy archived builds over production. Hashes below are local text-copy SHA256, not remote file-system checksums.

| Source | SHA256 |
|---|---|
| menu-067.js | 6665d344e3f8b1b5d51a9c4523bc70dcdcb494b93f347f051f942485f7c5f0cd |
| cards/field-055.js | fea9760649b70d82f2007b1be8f6adf940e76abf5c57e8419ddb408f497a73bd |
| pve/connect-balance069.js | efa5a75f6e4d4a9467ecbf74271f63d521021b1fcd393391f15c206501fb4e1e |
| pve/ui-055.js | d19e6acbcf9a7565bd66ff3e6e23fbbeeb3db53822117f80df888dd72786fb04 |
| pve/index.html | 24790ed2cf2412aba79f61efd877607a89ef24ef751c763539f6dd1f410ae1a9 |

- Menu and PvE: current 20s → 30s heartbeat, nominal 180 → 120 requests/hour per continuously visible tab before transitions, minus one third. Cancel timers while hidden or page-hidden, avoid rapid visibility-triggered duplicates, reject stale hidden responses, retain last count during a transient error. Menu soundtrack and canvas code remain intact.
- PvE field: use a PvE-only copy of the field asset. Never fetch solely because the battle DOM/counter was redrawn. Refresh immediately on entry/exit, coalesce pending mode updates, use bounded RPC timeout. If start response is lost, a subsequent leave clears possible committed activity. The shared PvP/Raven field asset is unchanged.
- PvE connector: share only identical in-flight read requests scoped to the viewer and current generation. Invalidate before and after mutations, and on account change. No settled cache, no mutation replay, no removal of authoritative token checks. A lost move response is still reconciled via authoritative read. This saves only overlapping duplicate reads; the actual IO benefit is not measured.

## Build and local integration
Use exact current source text copies, in a separate directory, with filenames as below. The patcher refuses unmatched/non-unique snippets. Do not commit raw hosting backups.

```sh
export GRIMOIRE_MENU_SOURCE=/path/to/menu-067.js
export GRIMOIRE_FIELD_SOURCE=/path/to/field-055.js
export GRIMOIRE_PVE_SOURCE=/path/to/connect-balance069.js
export GRIMOIRE_PVE_UI_SOURCE=/path/to/ui-055.js
export GRIMOIRE_069A_SOURCE=/path/to/grimoire-balance069a.js
node ops/io-optimization/069b/patch-menu-pve.mjs menu "$GRIMOIRE_MENU_SOURCE" /tmp/menu-067-io-test.js
node ops/io-optimization/069b/patch-menu-pve.mjs field "$GRIMOIRE_FIELD_SOURCE" /tmp/field-pve-069b.js
node ops/io-optimization/069b/patch-menu-pve.mjs connect "$GRIMOIRE_PVE_SOURCE" /tmp/connect-balance069-io-test.js
node --check /tmp/menu-067-io-test.js
node --check /tmp/field-pve-069b.js
node --check /tmp/connect-balance069-io-test.js
node --test ops/io-optimization/tests/*.test.mjs ops/io-optimization/069a/client.test.mjs ops/io-optimization/069b/integration.test.mjs ops/io-optimization/069b/http-integration.test.mjs
```

Local result: **34 passed, zero failures** (13 earlier tests + 5 069a + 13 menu/PvE VM + 3 loopback HTTP). Full current menu/field scripts execute in a simulated DOM, and actual UI turn handler and connector communicate with a disposable HTTP server at 127.0.0.1. The server commits mock turn before cutting connection; duplicate click results in one move, one recovery read and one UI reward sync. All 3 generated assets pass syntax checks. No request goes to production APIs. This is not a real database or browser rendering test.

Optional browser smoke suite `browser.test.mjs` requires Playwright 1.62.1 and installed compatible Chromium (set CHROMIUM_PATH). It intercepts all requests, blocks external origins and uses fake API responses. Syntax verified, but **not run successfully**: executable /usr/bin/chromium is a wrapper pointing to a missing browser binary in current environment. Run before release on an environment with Chromium:
```sh
node --test ops/io-optimization/069b/browser.test.mjs
```

## Remaining staging gate
No disposable Supabase branch exists: creation was rejected (Branching supported on Pro plan or above). Both existing projects are used by live clients despite the game DB name; do not test writes there. No subscription upgrade authorized. Use a separate approved/free disposable environment or authorized paid staging only. Do not deploy or merge into main.

Stage unique asset names referenced only by isolated page copies (`/cards/field-pve-069b.js`, `/pve/connect-balance069-io-test.js` and separate menu asset). Keep the shared original field file intact, inspect actual menu page manifest before changing its reference. Ensure all routes/API keys point at disposable services and test auth before opening a staged game. Verify guest/authenticated presence, user switch, background/resume, start/finish/resume every act, PvP/Raven unchanged, lost-response reward idempotency in actual DB, exact rules and spell parity, and monitor request counts. The existing 069a production-bundle patch remains separately scoped. Production publication requires separate approval.

## Supplemental release checkpoint (12:19 MSK, 2026-12-22)

- Read-only inspection of current central PostgreSQL function definitions confirmed that activity modes are `online/raven/pve/pvp/leave`, anonymous callers cannot write, active expiry is 60s, and `leave` clears the battle mode. Executed guest RPC twice inside `BEGIN READ ONLY; SET LOCAL ROLE anon; ... ROLLBACK;`: both returned four integer counters; no database write. This is not an authenticated battle test.
- `release-gate.mjs SNAPSHOT_DIR NEW_OUTPUT_DIR` creates the candidate assets only when all five exact text-copy hashes and both PvE manifest references match; tested and candidate checksums match the earlier builds. It never writes to the hosting server or activates anything. Re-run on fresh copies before any release.
- `make-offline-browser-qa.mjs NEW_HTML` generates a self-contained synthetic DOM/browser smoke page with CSP disabling all connections and an in-page mock transport. Build succeeded, but browser refused the local file protocol; **not counted as passed**. Do not circumvent the browser security gate. Use a permitted independent testing environment with installed Chromium.
- Re-ran 34 local VM/HTTP tests: all passed, no failures. Actual authenticated database and rendered browser integration still not completed. No deployment.
