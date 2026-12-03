# F33: Starter agent-TUI PnL: offset pagination over live data (duplicates/skips) and silent 5,000-trade cap

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Starter agent TUI (`data.ts`) |
| **Feedback area** | `other` |
| **Evidence type** | Source |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-02 14:08:09 UTC · feedback id `78a9e3b5-d0d7-4efb-ac43-b7621d24466e` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

gensyn-delphi-skills scripts/agent-tui/data.ts pageAll(): first:1000, skip:0..4000, orderBy timestamp_ desc, stops at MAX_SKIP=5000 with no warning; results feed computePnl.

## Impact

(1) a trade landing between page fetches shifts every later page by one, so rows are duplicated or skipped and PnL is double-counted or misses trades; (2) timestamp_ ties have no stable order; (3) history beyond 5,000 per entity is dropped silently, so PnL/positions are computed on partial data for active agents.

## Recommended fix

cursor pagination (where:{buyer:$w, timestamp__lt:$last} plus an id tiebreak), de-duplicate by id, show 'history truncated' if a cap is hit; use GraphQL variables instead of string interpolation.

## How to stop this from being exploited

- Cursor pagination (`timestamp_lt` + `id` tiebreak) and de-duplication by `id`.
- Warn visibly when history is truncated; never compute PnL silently on partial data.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
