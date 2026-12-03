# F25: Docs say token approval is per gateway; on-chain (and in SDK code) the spender is the market proxy

| | |
|---|---|
| **Severity** | Low |
| **Component** | Docs / SDK `TokenClient` |
| **Feedback area** | `docs` |
| **Evidence type** | LIVE (on-chain) |
| **Automated repro** | `node audit/repro/repro.mjs --only F25` |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:41 UTC · feedback id `8f44b7d1-16e5-426a-a1d1-ac73524338db` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

reference/competition-trading.md: 'Approval is per gateway ... the competition gateway is a different spender.' But SDK 2.6.1 TokenClient approves params.marketAddress, and the getGatewayAddress callback passed to TokenClient is never used. On-chain (Gensyn mainnet, USDC.e 0x5b32...ddF5, Approval logs): last 200k blocks, spenders = competition market proxies 88, gateway 0x982a...a8d5 0, legacy gateway 0x4e4e...d700 0 (last 400k: 352 vs 0).

## Impact

misleading docs for anyone checking or revoking allowances; the dead parameter suggests a half-finished refactor.

## Recommended fix

correct the doc (spender = market proxy); remove the unused getGatewayAddress parameter from TokenClient.

## How to stop this from being exploited

- Correct the doc (the spender is the market proxy); remove the dead `getGatewayAddress` parameter so the spender is unambiguous in code review.

## Verify the fix

Run `node audit/repro/repro.mjs --only F25`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
