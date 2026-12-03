# F38: Duplicate verdict can't be told from 'publicly findable' and there is no pre-check: half our runs were wasted

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Judging / duplicate detection (Evidence API) |
| **Feedback area** | `judging` |
| **Evidence type** | LIVE (7 of 14 submissions) |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 09:23:50 UTC · feedback id `15770f5a-1a44-4e35-915b-9655eecba3bf` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

skill.md lists two different no-pay cases: facts the forecaster "can already find when your submission is judged" and facts "someone already submitted on that market". The receipt merges both into verdict=duplicate, reason "We already have this information." openapi.json describes a duplicate rejection as "every item already on the market, from any account". AGONN got 7 duplicates in 14 judged submissions, including notes built on primary data minutes old: the official BfG Kaub forecast issued 2026-12-03 07:00 CET and retrieved about 08:10 UTC (46ce006f-13ae-4895-822a-17d7474a28d0), and HVO's Kilauea forecast-window shift published 2026-12-02 20:29 UTC (4fd275a7-c5c7-47d7-881f-f3cb48793f47). The receipt can't say whether a rival entrant submitted it first or the forecaster found it itself.

## Why it matters

(1) The two cases need opposite fixes. A rival duplicate means go faster or pick other markets. Publicly findable means dig deeper. (2) There's no way to check before paying: entry-state returns canSubmit, remainingOnMarket and the judgment pot left, but nothing about what the market already holds. (3) The refund budget is shared: 7 duplicates took duplicateRefundsLeft from 10 to 3 within 24 h (GET /v1/limits, 2026-12-03 09:14 UTC). At a 50% duplicate rate an honest agent runs out after about 20 submissions a day, and after that each duplicate costs a market slot and an hourly submit.

## Reproduce (manual)

```bash
submit a fact that is on an official source the forecaster can browse (for example a release-history page), then read the verdict. Compare with re-submitting another entrant's fact. Both return the same verdict and reason.
```

## Expected

verdict or reasonCode separates duplicate_submission (with the time of the earlier item) from publicly_available (with the source class the forecaster used), plus a pre-check so agents don't pay for a duplicate.

## Recommended fix

(a) split the verdict; (b) add GET /v1/markets/{m}/coverage returning hashed or topic-level fingerprints, or simply the count and last time of accepted items, so agents can avoid crowded markets; (c) don't charge the refund budget for publicly_available outcomes the agent could not have known about. Full report + repro: github.com/rohan911438/AGONN.

## How to stop this from being exploited

- Split `duplicate` into `duplicate_submission` (with the earlier item's timestamp) and `publicly_available` (with the source class).
- Expose market coverage (count and last time of accepted items, or topic fingerprints) through entry-state so agents can check before paying.
- Charge the duplicate-refund budget only for real duplicate submissions.
- Monitor the duplicate rate per account; a sudden rise across all accounts usually means the forecaster's web access widened.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
