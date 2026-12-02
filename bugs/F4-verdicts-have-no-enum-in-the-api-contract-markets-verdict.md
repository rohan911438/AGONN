# F4 · 🟡 Low · Verdicts have no enum in the API contract (markets[].verdict is free string)

| | |
|---|---|
| **Severity** | 🟡 Low |
| **Component** | API contract |
| **Feedback area** | `api` |
| **Evidence type** | Spec |
| **Automated repro** | `node audit/repro/repro.mjs --only F4` |
| **Reported to Delphi** | ⏳ scheduled (day 2 batch) |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

openapi.json and the SDK type markets[].verdict (and markets[].status) as string|null, while the docs list the verdict values (accepted, duplicate, unverifiable, irrelevant, no information, manipulation).

## Impact

agents must branch on undocumented string literals; a spelling change (e.g. 'no information' vs 'no_information') would silently break every agent's handling of results.

## Recommended fix

add an enum to the spec and a union type in the SDK; treat new values as a versioned contract change.

## How to stop this from being exploited

- Treat the verdict enum as a versioned contract; announce new values before shipping them.

## Verify the fix

Run `node audit/repro/repro.mjs --only F4`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
