# Existing Raven — isolated Telegram test adapter

The adapter is deployed only to the existing `avangard-raven` Edge Function; it deliberately does not render or write the website, db.json, or character tables. Actual group/topic settings are private deployment configuration and must not be put into Git. Set `RAVEN_TEST_CHAT_ID` and `RAVEN_TEST_TOPIC_ID` (or inject at deploy time), with existing `RAVEN_BOT_TOKEN` / `RAVEN_WEBHOOK_SECRET` already in Edge secrets. The one-time bind hash and tick token are stored in the dedicated service-role-only `public.raven_mission_test_state` table, not in this repo. The function refuses messages outside the configured group/topic. Only the two named Raven administrators control the schedule; one-time binding also requires bot admin rights.

Use `pg_cron` + `pg_net` to POST to the function once per minute only when the bot state contains due sessions or undelivered outbox items. Header `x-raven-test-tick` carries a dedicated random tick token read from the isolated table. Telegram webhook is authenticated by `X-Telegram-Bot-Api-Secret-Token` and set to max_connections=1 during binding. Keep verify_jwt=false because the webhook performs its own authentication. The webhook adapter serializes JSON state changes by compare-and-swap revision; persistent delivery lease prevents simultaneous outbox workers. Existing bot data remains untouched.

## Live test commands (only configured topic)

- `/testopen msn_test_citadel` — five slots; `msn_test_scout` — six; `msn_test_hunt` — four; `msn_test_diplomacy` — five. These clearly labelled fixtures bypass the Thursday rule for immediate testing only.
- `/missions` — published open missions plus labelled fixture missions; `/schedule ID [DD.MM.YYYY] [HH:MM]`; `/time ID [DD.MM.YYYY] HH:MM`; `/close ID` or `/cancel ID`. Real openings remain Thursday at 18:00 Moscow by default. Existing closed fixture can be reopened for another test.
- `ЗАПИШИТЕ НА ЦИТАДЕЛЬ`, `ЗАПИШИТЕ НА РАЗВЕДКУ`, `ЗАПИШИТЕ НА ОХОТУ`, `ЗАПИШИТЕ НА ДИПЛОМАТИЮ` route independently. No website account required. `/roster` for lineup, `ВЫПИШИТЕ НА …` to leave; first reserve is promoted.

Cron and queue are test-only. For rollback, unschedule `raven-mission-test-minute`, archive state, redeploy backed-up v6 Edge Function source under the same name and restore webhook allowed_updates to `['message','callback_query']` using the previous setup procedure. Do not delete prior Raven account records. The website integration in this PR remains undeployed.

## Admin Mini App — Ставка Маршалов

Separate public shell: https://avangard-raven-marshals.palebasin8.chatgpt.site (the base Avangard website is untouched). Enter via the Raven private chat `/admin` or `/start admin`: the bot verifies membership of the configured Telegram group and Raven's account allowlist and sends a Web App button. Backend `/mini` validates Telegram initData HMAC, one-hour auth lifetime and current group membership and Raven's numeric-ID allowlist on each call; CORS permits only this shell's origin. No bot token/service key or group ID is shipped to the frontend. The mini-app uses the same service-role-only test state row (no new website tables): drafts, version-checked saves, idempotent publication of a single common message, individual session queues, one common Thursday opening announcement and admin-only roster display. One mission per each of the four Marshals, no numeric suffixes. Optional art is an HTTPS link included in the single message, not a media album. Actual site hosting source lives in its separate Site repository. Main stays untouched.

Admin accounts are identified by Telegram usernames during bootstrap and pinned by immutable ID in the test state; the two allowed names are brutallis3000 and brusinjr. Existing group admins can be resolved via authenticated discovery; other named members are pinned on their first authenticated request. Membership is checked every time. Other group admins cannot manage Raven.


## Scheduled publication

Admin drafts accept publishMode (now or scheduled), publishDate and publishTime in Moscow time. Scheduled publication must precede the future Thursday opening. The existing per-minute cron also checks active batches with publishStatus=scheduled and publishAt <= now; the tick atomically queues one announcement, and registration opens only after Telegram confirms sending. Admins may reschedule both dates before publication or only opening after publication; cancelling before publication is silent. No cron or state changes affect the base website.


## Final rosters

The mini app can close each open mission separately, or close all remaining missions in a published batch. The transition and final roster outbox insert are atomic, and repeat close requests do not create duplicate final messages. The final roster uses a valid Telegram username when captured at signup, otherwise the display name. Long final rosters are split without losing players. Unpublished batch closure stays silent. The existing reserve promotion remains active until closure.


## Photo uploads and live flow test

Authenticated mini-photo accepts JPEG/PNG up to 5 MB and uploads it to the requesting administrator’s private bot conversation as a preview. The durable state stores the Telegram file ID under an opaque photo ID, not binary data. Save/publish requires a registered photo ID; photos appear as a single photo caption when short enough, otherwise text plus a photo or album. The gallery is queued after text succeeds, with independent retry. The dedicated live flow test uses the isolated phrase ПРОВЕРКУ ВОРОНА, one place, and the authenticated test tick start/close operations. It never intercepts normal Citadel requests.
