# F34: Per-account /v1 responses lack Cache-Control: no-store and Vary on auth (X-API-Key responses cacheable)

| | |
|---|---|
| **Severity** | Low |
| **Component** | Evidence API (HTTP caching) |
| **Feedback area** | `api` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F34` |
| **Reported to Delphi** | Yes, 2026-12-03 08:06:32 UTC · feedback id `885d2f7d-937f-4b82-9254-66e29fd4e4cd` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

authenticated GET /v1/limits, /v1/terms, /v1/submissions return 200 with NO Cache-Control header and Vary: rsc, next-router-state-tree, ... only (no Authorization / X-API-Key). cf-cache-status is DYNAMIC today, so nothing leaks now.

## Why it matters

the API accepts X-API-Key. RFC 9111 3.5 only stops shared caches storing responses to requests with an Authorization header, so X-API-Key responses have no such protection. A Cloudflare Cache Everything rule, a corporate proxy, or a future CDN change could serve one account's /limits or /submissions (tier, strikes, submission notes) to another.

## Reproduce (manual)

```bash
curl -sD- -o/dev/null -H "X-API-Key: $KEY" https://delphi.fyi/v1/limits | grep -iE "cache-control|vary|cf-cache"  -> no cache-control, vary has no auth header.
```

## Expected

Cache-Control: private, no-store and Vary: Authorization, X-API-Key on every authenticated /v1 response.

## Recommended fix

set those headers in the /v1 middleware and add a CDN bypass-cache rule for /v1/*. Also verified OK: no Access-Control-Allow-Origin anywhere (no CORS exposure), HSTS preload, nosniff, X-Frame-Options DENY.

## How to stop this from being exploited

- Send `Cache-Control: private, no-store` on every authenticated `/v1` response.
- Add `Vary: Authorization, X-API-Key` so no cache can mix up accounts.
- Add a CDN bypass-cache rule for `/v1/*` and a monitor that alerts if `cf-cache-status` is ever HIT on `/v1`.

## Verify the fix

Run `node audit/repro/repro.mjs --only F34`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
