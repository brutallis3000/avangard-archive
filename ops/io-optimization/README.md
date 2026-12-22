# IO optimization — isolated review, no production deployment

This is a candidate patch, not a release. The repository and deployed client have diverged.
Do not publish the repository's older game bundle over the live game.

## Implemented and locally tested

- Council UI: coalesce identical pending list requests per account; avoid duplicate initial-session list load even when the result is empty; invalidate old requests on logout/account switch; delay text-search queries 600 ms. Mutations force a new read rather than reusing an old pending read.
- Council Edge: validate bounded request payload and action before calling central Auth. Every valid request, including every mutation, still performs authoritative user verification and the game RPC still validates developer privileges. No JWT caching, no bypass.
- Presence adapter: use one request at a time; stop when hidden; 40-second heartbeat, immediate mode changes, no rapid retry loop and no old-account UI update. At constant activity the nominal polling rate decreases from 180 to 90 requests/hour/tab. Actual load reduction is not claimed before integration and measurement.
- SQL candidate: move presence writes and aggregate reads to the game database, require the existing verified shadow identity (app_metadata.avangard) for writes, throttle same-mode writes to at most one per 20 seconds, preserve separate menu and battle timestamps. Guests see aggregate counts only. 120-second presence timeout allows the longer heartbeat. Stats remain minute-level; cleanup is not part of each heartbeat.

## Integration gates

1. Obtain the exact deployed client, menu, PvE scripts, build manifest, and deployment backup. Identify every old mardita_activity caller and public counter. Do not edit the live game or deploy an older bundle. Preserve balance and action handlers.
2. Run the SQL in a **separate disposable database** with equivalent auth and roles; not the active game instance despite its name. SQL is intentionally outside supabase/migrations, and this patch schedules no cron jobs.
3. Use the existing GrimoireBridge.gameClient(rootAuthClient, centralSession) as the authenticated secondary client for the new RPC. It already obtains a secondary shadow session; do not send a central JWT directly to a secondary RPC. Use a separate secondary anonymous client with persistent auth and auto-refresh disabled for guest aggregate reads. Example wiring (pseudocode):
   - session: obtain central session via existing auth client
   - submit(session, mode): await bridge.gameClient(...); call grimoire_presence_v2 with activity=mode
   - read(): call grimoire_presence_v2 with activity=null using secondary anonymous client
   - mode(): return online/pve/raven/pvp/leave from the actual current game state
   - start/stop/visibility/change: wire to page lifecycle, auth changes and mode changes. Keep account identity checks in the client. Never retry a gameplay mutation as part of presence.
4. Test anon, expired token, anonymous identity, valid shadow identity, non-shadow identity, account switch, simultaneous tabs, online plus active battle, leave, network failure, PvP/PvE/Raven, and Council read/write/moderation. Check all RLS/grants and stale-snapshot handling. Test cross-device behavior: a leave action may clear the same user's other active battle under the legacy one-mode-per-account design; do not change game-mode semantics without a separate decision.
5. Analytics: use a secure private transfer of stats_samples, stats_visits **and the existing salt**. Do not commit salt, user identifiers, exports, or analytics to Git. Preserve minute sampling and day-boundary logic. The new collector is inactive until a reviewed job is scheduled. Do not stop or delete source statistics until results reconcile and new client is running. During transition compare both counters and history; the two-minute TTL differs from the original one-minute window and must be approved before release.
6. Only after explicit production approval: stage client assets, deploy presence SQL/RPC first, verify, publish matching current client, then retire old traffic and cron once monitoring confirms. Keep old endpoints and data intact for rollback. Roll back client routing to old RPC and restore old cron schedule if necessary; never delete player data as a rollback.

## Central Auth / game bridge (next phase)

The currently deployed game and PvE bridge perform central getUser calls per request; do not skip verification. The current game-client source is required to safely reduce frequent reads without touching moves/rewards. Potential follow-up: send signed secondary sessions for game requests (subject to verified signing keys, short expiry, issuer/audience/subject checks, revocation strategy and equivalent role checks) or use verified asymmetric JWT claims for strictly read-only endpoints where semantics permit. Keep fresh verification for privileged operations, account security and mutations until the full model is reviewed. Do not accept decoded unverified claims or trust user_metadata for roles.

## Measurement

Measure comparable 24-hour windows for 48 hours after approved rollout: old/new RPC request counts, auth getUser requests, Disk IO balance/minimum, CPU iowait, RAM and swap, WAL bytes, temp bytes, API p95/errors. Capture baseline and delta without resetting production statistics. Evaluate the ratio of presence requests by project and per active user (traffic varies). Preserve error/latency budgets and online count correctness. If IO remains low after software optimizations, evaluate compute upgrade; do not auto-upgrade.

Run local contract tests:
```sh
node --test ops/io-optimization/tests/*.test.mjs
```

These tests mock browser/edge transport; they do not prove actual Postgres behavior or live deployment. The SQL requires separate PostgreSQL integration checks before release.
