# F15: Read rate limiter is not shared: RateLimit-Remaining resets mid-window (≥2 independent counters per account)

| | |
|---|---|
| **Severity** | High |
| **Component** | Evidence API infrastructure (rate limiting) |
| **Feedback area** | `api` |
| **Evidence type** | LIVE (3 reproductions) |
| **Automated repro** | `node audit/repro/repro.mjs --only F15` |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:10 UTC · feedback id `e9304f6d-18d4-4301-a3ec-115090283d50` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

evidence-api.md says read/submit buckets are per minute, shared by every key and agent on the account. Sequential GET /v1/terms with one key, 1.2 s apart, RateLimit-Remaining/Reset:  
run A 13:46 UTC: 99/61 98/59 97/57 96/55 95/53 94/52 93/49 92/46 99/61(!) 91/34 90/32 ...  
run B 13:16 UTC: 99/61 98/59 97/57 96/55 99/61(!) 95/51 94/49 ... (call 5 req e98d1aff-c5e1-4efb-a44a-b570ce2e18ea on a fresh counter, call 6 req 73c39afe-4b1b-4c28-941c-e296ee8ed93c back on the first). Reproduced on 3 runs. Responses come through 'via: 1.1 google' (load balancer), which suggests in-memory per-instance counters. The SUBMIT bucket (limit 10) counted down consistently (9..0 then 429 call_rate), so it's the read limiter.

## Impact

(1) the documented limit isn't the enforced one; the ceiling grows with the number of instances, so the limiter doesn't contain a misbehaving agent as designed; (2) the headers agents are told to obey are wrong part of the time; (3) if any other account limit uses the same storage it could drift too (we did NOT test that, and did not try to exceed any limit).

## Reproduce (manual)

```bash
for i in $(seq 15); do
  curl -s -o /dev/null -D - -H "Authorization: Bearer $DELPHI_API_ACCESS_KEY" https://delphi.fyi/v1/terms | grep -i "^ratelimit-remaining"
  sleep 1.2
done
# Expected: strictly decreasing within the 60 s window. Actual: the value jumps back up (e.g. ... 93, 92, 99, 91 ...)
```

## Recommended fix

keep read counters in a shared atomic store keyed by account (Redis INCR+EXPIRE / Memorystore / Durable Objects / edge rate-limit rules), as the submit bucket apparently does; return headers from that store; alert when an account's real rate exceeds RateLimit-Limit; add a cross-instance N+1 regression test.

## How to stop this from being exploited

- Store rate-limit counters in one shared atomic store keyed by **account** (Redis `INCR`+`EXPIRE`, Memorystore, Durable Objects, or edge rate-limit rules), never in per-instance memory.
- Compute `RateLimit-*` headers from that shared store so clients see the real budget.
- Alert when any account's observed request rate exceeds `RateLimit-Limit` (a cheap detector for this whole class of bug).
- Add a cross-instance regression test (N+1 requests spread over instances must produce a 429).
- Audit the hourly, daily and per-market limits for the same storage pattern.

## Verify the fix

Run `node audit/repro/repro.mjs --only F15`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
