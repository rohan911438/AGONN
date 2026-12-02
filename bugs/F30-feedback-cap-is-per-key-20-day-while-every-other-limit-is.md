# F30 · 🟡 Low · Feedback cap is per KEY (20/day) while every other limit is per account; keys are free to create

| | |
|---|---|
| **Severity** | 🟡 Low |
| **Component** | Feedback limits |
| **Feedback area** | `other` |
| **Evidence type** | Docs (not tested) |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | ⏳ scheduled (day 2 batch) |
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
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
