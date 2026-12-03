# F24: SDK SubgraphClient builds GraphQL by string interpolation (injection / malformed queries -> wrong data)

| | |
|---|---|
| **Severity** | Medium |
| **Component** | SDK `SubgraphClient`, starter TUI |
| **Feedback area** | `api` |
| **Evidence type** | Source |
| **Automated repro** | `node audit/repro/repro.mjs --only F24` |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:49 UTC · feedback id `482e1c67-f834-4cad-9117-68106b688f19` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

SDK 2.6.1 subgraph.js: where: { marketProxy: "${marketProxy}" }, first: ${first}, skip: ${skip} are inserted directly into the query text. The starter TUI's pageAll does the same with the wallet.

## Impact

agents are the intended users and often take addresses from LLM output or scraped pages. An input containing a double quote changes the filter and can return other markets' data, which then feeds trading decisions; first:NaN (from Number('abc') in list-recent-trades.ts) gives an opaque GraphQL error. The data is public/read-only, so the risk is wrong decisions, not data exposure.

## Reproduce (manual)

```bash
read subgraph.js getMarketTrades/getMarketSettlement.
```

## Recommended fix

use GraphQL variables (query($m: Bytes!, $first: Int!){ gatewayBuys(first:$first, where:{marketProxy:$m}) {...} }), which query() already supports; validate addresses and integers before sending.

## How to stop this from being exploited

- Use GraphQL **variables** for every user-controlled value; never interpolate strings into query text.
- Validate addresses (`^0x[0-9a-f]{40}$`) and integers (`Number.isInteger`, bounds) before building any query.
- Add a lint rule or test that fails on template literals inside GraphQL query strings.

## Verify the fix

Run `node audit/repro/repro.mjs --only F24`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
