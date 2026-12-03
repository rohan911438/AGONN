# F19: Malformed submission id gives 404 (not 400); canceled markets show as plain 'closed' in entry-state

| | |
|---|---|
| **Severity** | Minor |
| **Component** | Evidence API |
| **Feedback area** | `api` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F19` |
| **Reported to Delphi** | Yes, 2026-12-03 08:02:04 UTC · feedback id `fa29d05a-1aeb-4bad-b9fb-dd953ecedaae` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

GET /v1/submissions/not-a-real-id -> 404 'Submission not found.' (req 0398d248-5b27-4056-ba9a-f836a3204654), the same as a well-formed unknown UUID, so an agent can't tell a bug in its own id handling from a missing submission. entry-state for the canceled market 0x55b0fabf (and settled/awaiting ones) returns reason:'closed', remainingOnMarket:3 and a non-zero judgementPotRemainingBaseUnits; 'canceled' isn't in the reason enum, so agents can't learn through the API that a market was canceled (or what it means for their rewards).

## Recommended fix

400 invalid_request field:id for malformed ids; add reason 'canceled' (and 'settled') to entry-state.

## How to stop this from being exploited

- `400` for malformed ids; add `canceled`/`settled` to the entry-state reason enum.

## Verify the fix

Run `node audit/repro/repro.mjs --only F19`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
