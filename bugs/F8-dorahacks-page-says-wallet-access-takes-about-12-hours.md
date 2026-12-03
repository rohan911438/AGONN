# F8: DoraHacks page says wallet access takes 'about 12 hours'; actual ~10 min (Delphi docs say up to 15)

| | |
|---|---|
| **Severity** | Low |
| **Component** | Docs (DoraHacks) |
| **Feedback area** | `docs` |
| **Evidence type** | LIVE timing |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:17 UTC · feedback id `f46ccc1f-75de-453c-875f-4a082ce9ca03` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

the DoraHacks 'How it Works' text says the wallet is added 'within about 12 hours'. competition.delphi.fyi/participate, reference/competition.md, faq.md and README.md say synced every few minutes, up to 15 minutes (the starter changelog 2026-11-26 corrected '1 hour' -> 15 min, but DoraHacks wasn't updated). Measured: registered ~12:46 UTC, first 200 on /v1/limits at 12:56 UTC (req eab8e031-0184-4db4-849b-6576a5695f05).

## Impact

new entrants wait hours for nothing, or think they're broken when they get 404 after 15 min.

## Recommended fix

update the DoraHacks text to match (and mention the 404 behaviour during sync).

## How to stop this from being exploited

- Keep one source of truth for onboarding facts and link to it from DoraHacks instead of duplicating text.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
