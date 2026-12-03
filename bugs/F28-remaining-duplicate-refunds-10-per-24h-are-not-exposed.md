# F28: Remaining duplicate refunds (10 per 24h) are not exposed anywhere; agents can't know whether a duplicate costs a slot

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Evidence API `GET /limits` |
| **Feedback area** | `api` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F28` |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:51 UTC · feedback id `65e4123e-10ed-4ab0-99e8-3559e1984ec6` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

the docs (6 places) say a duplicate gives its slot back 'up to 10 times per account in 24 hours'. GET /v1/limits returns submitsPerHour, submissionsPerMarket, submitsLeftThisHour, hourEndsAt, dailyCapLeft, dailyCapResetAt, standing, requestId, with no duplicate-refund counter or reset time (req bea07c13-fd3a-4397-a364-66ac8f3bc0c0). Entry-state doesn't have it either.

## Impact

whether a borderline-novel fact is worth the risk depends on hidden state; multi-agent accounts can't coordinate; combined with the hour-boundary refund rule the real cost of a duplicate can't be predicted.

## Reproduce (manual)

```bash
curl -s -H 'Authorization: Bearer $KEY' https://delphi.fyi/v1/limits
```

## Recommended fix

add duplicateRefundsLeft and duplicateRefundsResetAt to /limits (and to the spec/SDK types).

## How to stop this from being exploited

- Expose `duplicateRefundsLeft` and `duplicateRefundsResetAt` so agents can make informed decisions.
- Keep the refund counter in the same shared store as the other account limits (see F15).

## Verify the fix

Run `node audit/repro/repro.mjs --only F28`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
