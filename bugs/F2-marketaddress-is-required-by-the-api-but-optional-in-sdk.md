# F2 · 🟠 Medium · marketAddress is required by the API but optional in SDK types/validation (wastes the 10/min submit bucket)

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | SDK `SubmitEvidenceParams` |
| **Feedback area** | `api` |
| **Evidence type** | LIVE + source |
| **Automated repro** | `node audit/repro/repro.mjs --only F2 --submit` |
| **Reported to Delphi** | ✅ 2026-12-02 14:08:12 UTC · feedback id `9c8cd9f0-3789-4d4e-baae-c449666013ae` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

openapi.json POST /submissions multipart schema: required:[marketAddress]. SDK 2.6.1 SubmitEvidenceParams.marketAddress?: string, and submitEvidence silently leaves it out; its client-side check only requires note/links/files. Live: POST without marketAddress -> 400 invalid_request field marketAddress, submit call bucket 10 -> 9 (req 8a93aee8-d510-4142-bc82-940f2617553c, also 5afa6012-50fb-4ff4-8eaf-a47a30fe6924). No slot used.

## Impact

the type invites a mistake that costs calls from the scarce 10/min submit bucket.

## Recommended fix

make marketAddress required in the type and validate it client-side.

## How to stop this from being exploited

- Make `marketAddress` required in the type and validate it client-side before using a scarce submit call.

## Verify the fix

Run `node audit/repro/repro.mjs --only F2`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
