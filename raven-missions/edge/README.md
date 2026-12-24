# Existing Raven — isolated Telegram test adapter

The adapter is deployed only to the existing `avangard-raven` Edge Function; it deliberately does not render or write the website, db.json, or character tables. Actual group/topic settings are private deployment configuration and must not be put into Git. Set `RAVEN_TEST_CHAT_ID` and `RAVEN_TEST_TOPIC_ID` (or inject at deploy time), with existing `RAVEN_BOT_TOKEN` / `RAVEN_WEBHOOK_SECRET` already in Edge secrets. The one-time bind hash and tick token are stored in the dedicated service-role-only `public.raven_mission_test_state` table, not in this repo. The function refuses messages outside the configured group/topic. Group admins control the schedule; one-time binding also requires bot admin rights.

Use `pg_cron` + `pg_net` to POST to the function once per minute only when the bot state contains due sessions or undelivered outbox items. Header `x-raven-test-tick` carries a dedicated random tick token read from the isolated table. Telegram webhook is authenticated by `X-Telegram-Bot-Api-Secret-Token` and set to max_connections=1 during binding. Keep verify_jwt=false because the webhook performs its own authentication. The webhook adapter serializes JSON state changes by compare-and-swap revision; persistent delivery lease prevents simultaneous outbox workers. Existing bot data remains untouched.

## Live test commands (only configured topic)

- `/testopen msn_test_citadel` — five slots; `msn_test_scout` — six; `msn_test_hunt` — four; `msn_test_diplomacy` — five. These clearly labelled fixtures bypass the Thursday rule for immediate testing only.
- `/missions` — published open missions plus labelled fixture missions; `/schedule ID [DD.MM.YYYY] [HH:MM]`; `/time ID [DD.MM.YYYY] HH:MM`; `/close ID` or `/cancel ID`. Real openings remain Thursday at 18:00 Moscow by default. Existing closed fixture can be reopened for another test.
- `ЗАПИШИТЕ НА ЦИТАДЕЛЬ`, `ЗАПИШИТЕ НА РАЗВЕДКУ`, `ЗАПИШИТЕ НА ОХОТУ`, `ЗАПИШИТЕ НА ДИПЛОМАТИЮ` route independently. No website account required. `/roster` for lineup, `ВЫПИШИТЕ НА …` to leave; first reserve is promoted.

Cron and queue are test-only. For rollback, unschedule `raven-mission-test-minute`, archive state, redeploy backed-up v6 Edge Function source under the same name and restore webhook allowed_updates to `['message','callback_query']` using the previous setup procedure. Do not delete prior Raven account records. The website integration in this PR remains undeployed.
