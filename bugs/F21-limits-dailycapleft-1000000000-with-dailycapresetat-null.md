# F21: /limits dailyCapLeft '1000000000' with dailyCapResetAt null: semantics undocumented

| | |
|---|---|
| **Severity** | Minor |
| **Component** | Evidence API `/limits` |
| **Feedback area** | `api` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F21` |
| **Reported to Delphi** | Yes, 2026-12-03 08:02:07 UTC · feedback id `3ebfdb32-928f-4c8d-a059-6198fec5efd1` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

GET /v1/limits returns dailyCapLeft:'1000000000' (1,000 USDC.e) and dailyCapResetAt:null (req 66cd5919-e78e-4b70-bf80-1ad2eaa7b92d). Neither the spec, the docs nor the SDK types explain what null means (no cap active? the window hasn't started because nothing was earned yet?) or when the 24h window starts.

## Recommended fix

document the window semantics (rolling from first reward vs UTC day) and return the effective reset time, or describe null explicitly in the spec.

## How to stop this from being exploited

- Document the daily-cap window and always return an effective reset time.

## Verify the fix

Run `node audit/repro/repro.mjs --only F21`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
