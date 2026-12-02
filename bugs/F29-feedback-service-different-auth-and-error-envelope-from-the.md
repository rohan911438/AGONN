# F29 · 🟠 Medium · Feedback service: different auth and error envelope from the Evidence API, no requestId, no SDK client

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | Feedback service |
| **Feedback area** | `api` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F29` |
| **Reported to Delphi** | ✅ 2026-12-02 14:08:06 UTC · feedback id `1a6938a7-c99c-429f-b97c-394e27bb7186` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

GET https://feedback.delphi.fyi/v1/feedback?mine=1 with Authorization: Bearer <valid Mainnet key> -> 401 {"error":"unauthorized","message":"Send your Delphi API key in the x-api-key header."}. error is a STRING (the Evidence API uses an object), there's no requestId, and the list reply is a bare JSON array. The Evidence API accepts both Bearer and X-API-Key.

## Impact

same key, same product, two auth styles and two error parsers; problems with the feedback service itself can't be traced; the SDK has no feedback client (only the starter script).

## Recommended fix

accept both auth headers; use the shared error envelope with requestId; add sendFeedback()/listFeedback() to the SDK.

## How to stop this from being exploited

- One shared auth middleware and error envelope (with `requestId`) across all Delphi APIs.
- Add `sendFeedback()` / `listFeedback()` to the SDK so agents don't hand-roll requests.

## Verify the fix

Run `node audit/repro/repro.mjs --only F29`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
