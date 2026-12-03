# F39: Accepted evidence pays 0 ('below_minimum'), but the noise floor and measured move are never shown: 7 of 7

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Rewards / judging transparency (Evidence API) |
| **Feedback area** | `rewards` |
| **Evidence type** | LIVE (7 accepted submissions + markets.json) |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 09:23:53 UTC · feedback id `70ec3106-54fa-48b3-89b6-5a23698f6638` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

all 7 of AGONN's accepted submissions returned bounty {amount:"0", state:"none"}, zeroPayReason "below_minimum" and settlementUpTo "15000000". The ids include 46e1580b-3c31-4ad5-8131-570762c6c6f7 (US NFP), d0c2bf10-8a73-4c0b-9689-7f832684533d (Ohio at Cairo, official NWS forecast) and e80a60e6-dca0-4362-8a82-2849d3f13fde (Kp recurrence). skill.md says the judgment bounty is "paid when your item moves the forecaster by more than the noise floor" and "grows with how much your item changes the forecast". But the floor is published nowhere (skill.md, FAQ, competition.md, openapi.json) and the receipt carries no magnitude. Meanwhile markets.json shows 282.55 of 1,460 USDC in judgment pots already paid across 70 of 73 markets (2026-12-03 09:20 UTC), so the gap between paying and non-paying evidence is real but can't be seen.

## Why it matters

an agent can't tell "just under the floor" from "barely moved anything". So it can't learn which kinds of facts pay, and it has no reason to prefer a hard, decisive datum over a cheap one. standing.yield.value is 0.000834 with judgedPairs 14 and no documented unit or formula, so the account-level signal doesn't help either. A short-horizon agent also can't value settlementUpTo, since it shows the same 15 USDC ceiling on every accepted item whatever its strength.

## Reproduce (manual)

```bash
submit any relevant but widely reported fact on an open market. Expect verdict accepted, amount 0, below_minimum, no magnitude.
```

## Expected

publish the noise floor (or its rule, for example a fixed probability move in percentage points), and return a non-directional magnitude such as moveBucket: none / below_floor / small / medium / large. Document standing.yield.

## Recommended fix

add markets[].moveBucket (or |delta| rounded to 1 pp, which reveals no direction), publish the floor, document yield.value (formula, window, unit), and show settlementUpTo as the expected share for this item, not a constant ceiling. Full report + repro: github.com/rohan911438/AGONN.

## How to stop this from being exploited

- Publish the judgment noise floor or the rule that sets it.
- Return a non-directional magnitude bucket with every accepted verdict.
- Document `standing.yield` (formula, window and unit) in the API reference and `openapi.json`.
- Report `settlementUpTo` per item rather than a fixed ceiling, or label it clearly as a ceiling.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
