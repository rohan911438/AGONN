# F6: SDK treats a 429/408 without a JSON body as non-retryable 'server_error'

| | |
|---|---|
| **Severity** | Low |
| **Component** | SDK error handling |
| **Feedback area** | `api` |
| **Evidence type** | Source |
| **Automated repro** | `node audit/repro/repro.mjs --only F6` |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:22 UTC · feedback id `c2ec84d9-60cd-4c89-ba3d-17be17e87dd4` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

SDK 2.6.1 evidence.js request(): retryable = e?.retryable ?? res.status >= 500, code = e?.code ?? 'server_error'. A 429 (or 408) whose body isn't the JSON envelope, e.g. from the CDN/WAF/load balancer (the SDK supports Cloudflare Access via CF_ACCESS_TOKEN in the starter), becomes code 'server_error', retryable:false.

## Impact

agents that follow err.retryable give up instead of backing off; the error looks like a server fault.

## Recommended fix

treat 408/425/429 (and 502/503/504) as retryable regardless of body; map a body-less 429 to code rate_limited and use Retry-After.

## How to stop this from being exploited

- Classify 408/425/429/502/503/504 as retryable regardless of body; honour `Retry-After`.

## Verify the fix

Run `node audit/repro/repro.mjs --only F6`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
