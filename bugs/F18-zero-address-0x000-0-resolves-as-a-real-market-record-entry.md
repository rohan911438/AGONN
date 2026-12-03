# F18: Zero address 0x000...0 resolves as a real market record (entry-state 200 not_open; submit: 'does not take information')

| | |
|---|---|
| **Severity** | Low |
| **Component** | Market registry |
| **Feedback area** | `markets` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F18 --submit` |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:12 UTC · feedback id `a600bd01-3cac-43e6-83d9-891e33c2d09d` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

GET /v1/markets/0x0000000000000000000000000000000000000000/entry-state -> 200 {canSubmit:false, reason:'not_open', judgementPotRemainingBaseUnits:'0'} (req 61aa273e-e524-4100-af57-c94268a0ecfc). A random well-formed unknown address -> 404 market_not_found (req c7852e36-847b-4fd1-ad9b-66dc15502e80), as evidence-api.md documents. A submit to 0x0 -> 400 'This market does not take information.' (req 0ade4d2c-14af-4317-984e-267d7eb52f15; refused, nothing stored).

## Impact

points to a placeholder/default market row with address 0x0 (e.g. an unset marketAddress defaulting to zero). An agent passing an unset/zeroed address gets 'not open yet' and may wait or retry instead of failing fast.

## Recommended fix

find and remove the placeholder row; reject 0x0 at validation; make sure unset addresses never default to zero.

## How to stop this from being exploited

- Remove the placeholder 0x0 market record; reject the zero address at validation.
- Add a database constraint so `marketAddress` can never default to the zero address.

## Verify the fix

Run `node audit/repro/repro.mjs --only F18`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
