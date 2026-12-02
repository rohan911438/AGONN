# F5 · 🟠 Medium · SDK: random Idempotency-Key is never exposed, so retry after timeout duplicates (docs: "SDK sets one for you")

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | SDK `EvidenceClient.submitEvidence` |
| **Feedback area** | `api` |
| **Evidence type** | Source + docs |
| **Automated repro** | `node audit/repro/repro.mjs --only F5` |
| **Reported to Delphi** | ✅ 2026-12-02 14:07:13 UTC · feedback id `e2aeb1b5-9d78-4f2f-b076-f7b2a7874c6b` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

@gensyn-ai/gensyn-delphi-sdk 2.6.1 dist/client/evidence.js submitEvidence: headers {'Idempotency-Key': p.idempotencyKey ?? randomUUID()}. The generated key isn't put on EvidenceApiError, EvidenceMeta or the result. evidence-api.md says "after an error you can resend with the same key ... The SDK sets one for you." That isn't possible with the SDK alone. (The starter's scripts/evidence.ts generates its own key to work around this.)

## Reproduce (manual)

```bash
call submitEvidence({note, marketAddress}) without a key, with a fetch that throws after the server stored the request (timeout/connection reset). Retry the same call -> a new UUID -> a second stored submission.
```

## Impact

each accidental duplicate uses one of 3 market slots plus the hourly limit, and may be judged duplicate (refunds capped at 10/24h). The docs promise exactly the safeguard the SDK removes.

## Recommended fix

generate the key before the request and attach it to every outcome (err.idempotencyKey, result.meta.idempotencyKey), or derive it deterministically (sha256(marketAddress+note+links+file hashes)) so a naive retry is safe; update the docs.

## How to stop this from being exploited

- Generate the Idempotency-Key before the request and expose it on every outcome (`err.idempotencyKey`, `result.meta.idempotencyKey`).
- Or derive it deterministically from the content (`sha256(market+note+links+fileHashes)`), so naive retries can never create duplicates.
- Server side: consider content-hash de-duplication per account and market within a short window, independent of the header.

## Verify the fix

Run `node audit/repro/repro.mjs --only F5`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
