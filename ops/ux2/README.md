# UX 2.0 — test only
Visual overlay for the Grimoire. No database changes, network calls, new assets or rule changes. Inspired by Open UI interaction methodology (https://github.com/21ar/open-ui/blob/main/AI.md): preserve anchors, use existing controls and existing design tokens, offer keyboard alternatives and reduced motion. No third-party code or recordings included.

- Existing pack flip/seal/reveal logic is retained. Refine rare card burst and add optional short vibration for individual reveals on compatible touch devices.
- Album: responsive larger inspection dialog, next/previous buttons, keyboard arrows with focus restoration and horizontal touch swipe over the artwork. Never navigate outside the filtered visible catalogue; existing zoom handlers remain authoritative.
- Deck: desktop drag between reserve and active draft calls the existing enabled transfer button; no changes to deck order, cap, validation, save or battle. Animate visible rearrangements from existing sorts. On mobile an enabled transfer button is also a touch drag handle; ordinary taps remain the original action and scrolling remains available outside the handle. Native HTML drag is not relied on for touch.
- In-battle existing authoritative arrival/shift/destruction effects are kept. Smooth the existing cinematic canvas entry only; do not infer kills or transitions from DOM, alter timing or introduce new effects that can compete with the action engine.
- PvE chapter scenes, in-game tab transitions, wallet increases, newly visible confirmed quest/achievement completion animate without modifying values. No vibration when reduced motion is enabled; unsupported vibration is safely ignored.

## Test branch safety
GitHub main is currently behind the REG.RU client (archive manifest points to 067; earlier QA documented 069+ on the server). Never deploy the archive manifest to production. Changes to the two archive manifests are for source integration/testing only. To stage a fresh copy from a verified current test host, copy `cards/ux-motion-2.js` into that copy and run:
```sh
node ops/ux2/patch-manifest.mjs current-grimoire.html test-grimoire.html
node ops/ux2/patch-manifest.mjs current-pve.html test-pve.html
```
The patcher only inserts one script tag; existing client URLs and versions are retained. Output must be a new file. No live database writes during UX QA; use mocks or a truly isolated staging project. Production deployment, merge and server config changes are prohibited until independently approved.

## Verification
```sh
node --check cards/ux-motion-2.js
node --test ops/ux2/*.test.*
```
Seven automated unit/static tests passed: transfer directions and enablement, horizontal versus vertical gesture, filtered catalogue bounds, currency parse, no game/network APIs, manifest exact preservation, manifest refusal. Browser binary is unavailable in the current environment; rendered desktop/mobile checks and real match replay are pending. Manual browser gate: test touch 390px, desktop 1440px, keyboard, reduced motion; open pack individually and show all; drag between reserve/current with disabled control, cancel and scroll; use album in each finish (normal/gold/diamond); tab switch and chapters; confirm no animation for unchanged balances; replay existing PvP/Raven/PvE effects and compare combat state. No live use of shared production Supabase for QA.

Two additional offline Playwright smoke tests are included (desktop album/drag and mobile bounds/tap/reduced-motion). Both were explicitly skipped locally because the browser executable is missing. To run on a configured environment, install a compatible Playwright Chromium and rerun `node --test ops/ux2/browser.test.mjs`; the tests use a synthetic shadow DOM fixture, abort external requests and never open the live game.
