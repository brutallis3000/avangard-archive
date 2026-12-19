# Patch 041 — Unified combat

PvP authoritative server and PvE server/client share identical rules, with campaign hooks and legacy-save compatibility. PvP browser preview is unchanged. Story boss IDs 220/221 are protected from instant execution, diplomacy and targeted resurrection. New campaign runs use the new rules; existing runs retain legacy rules. 

40,000 simulated campaign battles: 150 legal varied decks, deterministic player policy and current campaign bot. Not live-player win rates.

| Act | Wins | Losses | Draws |
|---|---:|---:|---:|
| 1 |4524|5075|401|
| 2 |3676|5812|512|
| 3 |2860|6752|388|
| 4 |2073|7513|414|

Shared rules parity: 188 cards, 6016 target checks, 7336 legal plays, no discrepancies. Same counts for old vs new PvP. 54 client checks. 748 individual campaign card plays, 4 skipped for unavailable required targets (card 178), no failures. To prevent source drift run node scripts/sync-grimoire-combat.mjs --check.
