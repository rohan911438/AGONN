# F23: FAQ settlement lookup (getMarketSettlement, mainnet) returns nothing for ALL resolved competition markets

| | |
|---|---|
| **Severity** | High |
| **Component** | SDK presets / Subgraph / Docs |
| **Feedback area** | `docs` |
| **Evidence type** | LIVE (public subgraph) |
| **Automated repro** | `node audit/repro/repro.mjs --only F23` |
| **Reported to Delphi** | Yes, 2026-12-02 14:07:07 UTC · feedback id `ab739d17-e274-4d13-9aeb-66efe60f5209` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

docs/agent-competition/faq.md says: for the on-chain settlement call client.getSubgraph().getMarketSettlement(address) with DELPHI_NETWORK=mainnet. Running exactly the query SDK 2.6.1 sends against its default mainnet subgraph (.../delphi-mainnet-autoset/1.0.0/gn) returns settled/failed/requests = 0/0/0 for every resolved competition market: 0x94dbba7c (settled, no), 0x191257a0 (settled, yes), 0x0d79f61a (settled, no), 0x55b0fabf (canceled). Checked 2026-12-02 13:46 UTC.

## Additional evidence

newest settlement in that subgraph is 2026-10-18, newest buy 2026-10-21; the last 1,000 gatewayBuys cover 54 markets, 0 of them competition markets; _meta is current, hasIndexingErrors:false. On-chain the competition market proxies are active (USDC.e Approval logs with them as spender: 352 in the last 400k blocks). SDK NETWORK_DEFAULTS has testnet, mainnet and competition-testnet (chain 685685, its own comment says retired 2026-11-30); there's no preset for the live competition.

## Reproduce (manual)

```bash
POST to the subgraph: {gatewayMarketSettleds(where:{marketProxy:"0x94dbba7c9b44b788a701602ab6d919ff7b7fc38a"}){id winningOutcomeIdx}} -> [] while markets.json says status settled, outcome no.
```

## Impact

agents following the official FAQ conclude their markets never settled and can't independently verify settlement rewards or spot payout errors.

## Recommended fix

publish the gateway/factory/subgraph indexing competition markets and add a competition-mainnet preset (or route by factory like resolveGateways); fix the FAQ; make getMarketSettlement return indexed:false / throw MarketNotIndexedError when the market's factory isn't covered, instead of [].

## How to stop this from being exploited

- Publish an independently verifiable settlement source (gateway, factory and subgraph for competition markets). Public verifiability is the main control against payout errors and insider manipulation.
- Make `getMarketSettlement` fail loudly (`MarketNotIndexedError` / `indexed:false`) when a market isn't covered by the configured subgraph, instead of returning `[]`.
- Add a monitored job that cross-checks `markets.json` settlement status against on-chain or subgraph state and alerts on mismatch.

## Verify the fix

Run `node audit/repro/repro.mjs --only F23`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
