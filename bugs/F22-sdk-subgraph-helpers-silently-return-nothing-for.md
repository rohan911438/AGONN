# F22 · 🟠 Medium · SDK subgraph helpers silently return nothing for checksummed (EIP-55) market addresses

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | SDK `SubgraphClient` |
| **Feedback area** | `api` |
| **Evidence type** | LIVE (public subgraph) |
| **Automated repro** | `node audit/repro/repro.mjs --only F22` |
| **Reported to Delphi** | ✅ 2026-12-02 14:07:33 UTC · feedback id `3f11cfdd-2df2-433f-aef5-7c51c48003c6` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

SubgraphClient.getMarketTrades / getMarketSettlement (SDK 2.6.1 subgraph.js) put marketProxy into the query unchanged; Goldsky compares Bytes in lowercase. On the default mainnet subgraph, market 0xc43f7318bf91915dba2a3a02489bded2adc1731f: lowercase -> 5 buys; mixed-case -> 0 buys, no error.  
The starter's scripts/address-match.ts itself says wallets/explorers show checksummed addresses, yet scripts/list-recent-trades.ts passes process.argv[2] straight through, so it reports 'No trades found' for traded markets.

## Reproduce (manual)

```bash
query {gatewayBuys(first:5, where:{marketProxy:"<address>"}){id}} with the lowercase and then the checksummed form of the same address.
```

## Impact

wrong 'no trades / not settled' results feed agent decisions.

## Recommended fix

in every SDK subgraph helper, validate ^0x[0-9a-fA-F]{40}$ and call .toLowerCase() before querying.

## How to stop this from being exploited

- Normalise addresses with `.toLowerCase()` after validation in every SDK entry point.
- Add a unit test passing a checksummed address that must return the same rows as the lowercase one.

## Verify the fix

Run `node audit/repro/repro.mjs --only F22`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
