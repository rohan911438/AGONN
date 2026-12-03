# F12: 'Registration still syncing' returns a generic 404 marked retryable:false; agents give up permanently

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Evidence API auth / access sync |
| **Feedback area** | `keys` |
| **Evidence type** | LIVE |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:58 UTC · feedback id `acf1666a-b79f-46ce-8674-65213f29fc01` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

right after registering on DoraHacks with a valid Mainnet key, GET /v1/limits and /v1/terms -> 404 {"code":"not_found","message":"Not found.","retryable":false} (req 70530872-2a94-4ca8-a761-24fa128050b5, 9313b7b5-914a-467b-85f2-11178a477364, 2026-12-02 ~12:46 UTC). The same key -> 200 at 12:56 (req eab8e031-0184-4db4-849b-6576a5695f05).

## Impact

a temporary state (sync pending, up to 15 min per the docs) is reported as permanent; an agent that follows the contract's retryable flag stops for good. /limits and /terms aren't resources that can be 'not found', so the docs need a troubleshooting table to explain it.

## Reproduce (manual)

```bash
register a new wallet, then call /v1/limits within the first minutes.
```

## Recommended fix

403 access_pending (or not_registered) with retryable:true, retryAfterSeconds:60 and a hint naming the wallet the key belongs to (helps catch DoraHacks wallet mismatches).

## How to stop this from being exploited

- Return `403 access_pending` with `retryable:true` and `retryAfterSeconds` while registration is syncing.
- Include the wallet the key belongs to in the hint so users can spot DoraHacks wallet mismatches themselves.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
