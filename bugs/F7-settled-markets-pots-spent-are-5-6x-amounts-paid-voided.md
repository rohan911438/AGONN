# F7: Settled markets: pots spent are 5-6x amounts paid; voided/reserved rewards not returned to potsRemaining

| | |
|---|---|
| **Severity** | Medium |
| **Component** | Rewards accounting / markets.json |
| **Feedback area** | `rewards` |
| **Evidence type** | LIVE (public data) |
| **Automated repro** | `node audit/repro/repro.mjs --only F7` |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:25 UTC · feedback id `ca6e29cf-45b5-4a73-9dd2-28ac408721a7` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

in competition.delphi.fyi/markets.json, for settled markets, (pots - potsRemaining) doesn't match settled.*Paid (USDC.e base units):  
0x94dbba7c: judgement spent 3,471,353 vs judgementPaid 687,045; settlement spent 12,147,380 vs settlementPaid 1,873,874  
0x0d79f61a: judgement spent 5,808,644 vs paid 2,351,810; settlement spent 16,860,724 vs paid 4,208,197  
0x191257a0: judgement 922,091 = 922,091 (consistent); settlement 0 = 0  
Canceled 0x55b0fabf still shows reduced potsRemaining (6,370,436 / 1,977,806).

## Impact

either voided/held rewards and unused settlementUpTo reservations are never released back to the pot (later entrants are paid from a pot that looks emptier than it is, which changes which markets they choose), or *Paid leaves something out. The public numbers can't be reconciled.

## Reproduce (manual)

```bash
fetch markets.json; for status=settled compute BigInt(pots.x)-BigInt(potsRemaining.x) and compare with settled.xPaid.
```

## Recommended fix

release voided rewards and unused settlement reservations to potsRemaining; publish judgementVoided / settlementReserved / settlementReleased so pot = remaining + paid + voided + held always holds; enforce that invariant in the payout job; document what happens to reservations on canceled markets. A public reconciliation makes accounting errors detectable by anyone.

## How to stop this from being exploited

- Enforce the invariant `pot = remaining + paid + voided + held(reserved)` in the payout job, and halt payouts on violation.
- Publish `judgementVoided`, `settlementReserved` and `settlementReleased` per market so anyone can reconcile.
- Release voided rewards and unused settlement reservations back to `potsRemaining` atomically, with an audit log entry.

## Verify the fix

Run `node audit/repro/repro.mjs --only F7`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
