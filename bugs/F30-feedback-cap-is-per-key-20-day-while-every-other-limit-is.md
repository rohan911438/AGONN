# F30: Feedback cap is per KEY (20/day) while every other limit is per account; keys are free to create

| | |
|---|---|
| **Severity** | Low |
| **Component** | Feedback limits |
| **Feedback area** | `other` |
| **Evidence type** | Docs (not tested) |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:26 UTC · feedback id `72256260-ea3e-4187-ad5a-1131680d5d3b` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

competition.md Limits: 'Feedback | 20 entries per key per UTC day', while the same page says 'Limits belong to the account, not to the key or the agent'. API keys are self-serve at api-access.delphi.fyi, so the feedback cap (and the cost of flooding the feedback-bounty pool) scales with the number of keys an account creates. We did NOT test this.

## Recommended fix

key the feedback cap by wallet/account like the other limits; optionally de-duplicate near-identical feedback text per account.

## How to stop this from being exploited

- Rate-limit feedback per wallet/account, not per key, consistent with every other limit.
- De-duplicate near-identical feedback text per account to deter flooding of the bounty pool.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
