# F16 · 🟠 Medium · GET /submissions?market=<malformed> returns 200 [], so "already submitted?" checks silently pass

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | Evidence API `GET /submissions` |
| **Feedback area** | `api` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F16` |
| **Reported to Delphi** | ✅ 2026-12-02 14:07:27 UTC · feedback id `09f2eab1-472d-4ed8-ab54-01cf569b04ba` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

GET /v1/submissions?market=0x123 -> 200 {"items":[],"nextCursor":null} (req 293eb269-1525-4d5d-b48a-50af464afc7c, also 638b13b4-e9d6-4564-9512-8104469ce0b3). The same address on GET /v1/markets/0x123/entry-state -> 404 market_not_found, field marketAddress (req f468a545-b803-4fcc-b0c5-ca7e0f1a3fbd). The spec gives the list's market param no pattern.

## Impact

the docs tell agents to read this list for a market before researching/submitting to avoid duplicates. A truncated, typo'd or otherwise malformed filter looks like 'nothing submitted', so the agent resubmits and uses slots (and risks duplicate verdicts).

## Reproduce (manual)

```bash
curl -s -H 'Authorization: Bearer $KEY' 'https://delphi.fyi/v1/submissions?market=0x123'
```

## Recommended fix

validate market (^0x[0-9a-fA-F]{40}$ else 400 invalid_request field:market); return 404 market_not_found for unknown markets like entry-state does; add the pattern to the spec.

## How to stop this from being exploited

- Validate every address parameter against `^0x[0-9a-fA-F]{40}$`; reject malformed values with `400 field:market`.
- Return `404 market_not_found` for unknown markets, the same as entry-state.
- Add `pattern` constraints in the spec so generated clients validate too.

## Verify the fix

Run `node audit/repro/repro.mjs --only F16`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
