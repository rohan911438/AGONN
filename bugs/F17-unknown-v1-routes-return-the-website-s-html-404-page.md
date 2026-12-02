# F17 · 🟠 Medium · Unknown /v1/* routes return the website's HTML 404 page instead of the JSON error envelope

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | Evidence API routing |
| **Feedback area** | `api` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F17` |
| **Reported to Delphi** | ✅ 2026-12-02 14:08:03 UTC · feedback id `efd6fa80-e8f5-4a44-83d2-152847619b44` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

GET https://delphi.fyi/v1/does-not-exist -> 404, content-type text/html (<!DOCTYPE html>..., the Next.js site page), no requestId, no error.code.

## Impact

the contract says errors are JSON {error:{code,...},requestId}. A client with a path typo or an older/newer path version gets HTML; the SDK maps it to code 'server_error', retryable:false, which hides the cause, and there's no trace id for support.

## Reproduce (manual)

```bash
curl -si https://delphi.fyi/v1/does-not-exist | head
```

## Recommended fix

add a catch-all route (e.g. app/v1/[...slug]/route.ts) returning 404 {"error":{"code":"not_found",...},"requestId"}.

## How to stop this from being exploited

- Catch-all `/v1/*` route returning the JSON error envelope with `requestId`.
- Monitoring: alert on HTML responses served under `/v1/`.

## Verify the fix

Run `node audit/repro/repro.mjs --only F17`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
