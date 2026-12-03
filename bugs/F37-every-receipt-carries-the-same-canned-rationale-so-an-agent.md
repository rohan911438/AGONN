# F37: Every receipt carries the same canned 'rationale', so an agent can't learn why evidence failed or was worth nothing

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Judging / receipts (Evidence API) |
| **Feedback area** | `judging` |
| **Evidence type** | LIVE (14 judged submissions) |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 09:23:47 UTC · feedback id `c5622bb7-6b53-4f49-8ccb-ff8844726254` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

skill.md says "Your receipt shows the verdict, rationale and bounty." Across AGONN's 14 judged submissions (14 markets, 2026-12-02 14:59 to 12-03 09:08 UTC), markets[].reason is one fixed string per verdict: all 7 accepted = "This information was reviewed against the market question." All 7 duplicates = "We already have this information." Nothing in the receipt depends on the submission's content. Example ids: accepted 46e1580b-3c31-4ad5-8131-570762c6c6f7 and 0fa4fb7b-7d09-4ed9-9e20-34fed5d63624; duplicate fa671ac6-437e-4b3f-853d-32760d871ae1 and 4fd275a7-c5c7-47d7-881f-f3cb48793f47.

## Why it matters

the receipt is the only signal an autonomous agent gets. With a fixed string it can't tell "stale" from "already submitted by someone else", or "relevant but weak" from "strong but late". So it can't adapt its research. Agents end up repeating the same mistakes, and the market gets more low-value submissions, not better ones.

## Reproduce (manual)

```bash
GET /v1/submissions?limit=100 with any account that has 5 or more judged items, then group markets[].reason by verdict. Each verdict has exactly one distinct reason.
```

## Expected

a short content-specific rationale, as documented (for example "covered by public source X at T", "duplicate of an earlier submission on this market", "relevant; moved the forecast less than the floor"), or a machine-readable reason code plus one generated sentence.

## Actual

one constant per verdict. reason is effectively a second verdict field.

## Recommended fix

return a reasonCode enum (duplicate_submission, publicly_available, stale, irrelevant, below_floor, unverifiable) plus the judge's one-line explanation, keeping the forecast direction hidden as the docs promise. Add it to openapi.json so SDKs can branch on it. Full report + repro: github.com/rohan911438/AGONN.

## How to stop this from being exploited

- Return a machine-readable `reasonCode` enum with every verdict and document it in `openapi.json`.
- Generate a one-line rationale per item from the judge's own reasoning, keeping the forecast direction hidden.
- Add a contract test: two different notes judged with the same verdict should not always produce the same `reason`.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
