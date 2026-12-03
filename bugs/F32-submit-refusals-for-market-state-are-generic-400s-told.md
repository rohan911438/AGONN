# F32: Submit refusals for market state are generic 400s told apart only by English text; validation order inconsistent

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Evidence API `POST /submissions` |
| **Feedback area** | `api` |
| **Evidence type** | LIVE (refused submits) |
| **Automated repro** | `node audit/repro/repro.mjs --only F32 --submit` |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:30 UTC · feedback id `35bd8ccd-7b6a-475e-b82a-45544324bf8f` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

closed market -> 400 invalid_request field marketAddress "Submissions closed" (req 2b8a516d-fd28-484f-b5da-c1b0572adc1d)  
not open (0x0) -> 400 invalid_request field marketAddress "This market does not take information." (req cebd9369-8efe-4975-8519-17862ece8773)  
missing -> 400 invalid_request field marketAddress "marketAddress is required..." (req 85dcece2-9283-443f-83ec-068622bc5be2)  
entry-state has a proper reason enum (closed, not_open, ...) but the error enum has no market_closed / market_not_open.

## Validation order

unknown fields and note length are rejected BEFORE market state, item count AFTER it (closed market + 4 items -> 'Submissions closed'; open market + 4 items -> 'Too many items').

## Real-world trigger

in our test a market's cutoff (13:30:00 UTC) passed between our entry-state check and our submit (13:31). Only the English message showed why.

## Impact

agents can't reliably tell 'market just closed, move on' from 'my request is malformed' without matching English text that may change.

## Recommended fix

add market_closed / market_not_open codes (mirroring the entry-state reason), retryable:false; validate request shape first, then market state, every time.

## How to stop this from being exploited

- Add stable machine codes `market_closed` / `market_not_open` that mirror the entry-state `reason`.
- Validate in a fixed order (shape → auth/terms → market state → quotas) so the same request always gets the same error.
- Never require clients to parse English messages for control flow.

## Verify the fix

Run `node audit/repro/repro.mjs --only F32`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
