# F35: All 73 competition markets live on an undocumented deployment; SDK silently routes them to the wrong gateway

| | |
|---|---|
| **Severity** | Medium |
| **Component** | SDK presets / deployments / SECURITY.md |
| **Feedback area** | `markets` |
| **Evidence type** | LIVE (on-chain) |
| **Automated repro** | `node audit/repro/repro.mjs --only F35` |
| **Reported to Delphi** | Yes, 2026-12-03 08:06:35 UTC · feedback id `e1e09218-b493-49d4-96a0-442969354cfa` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

marketProxyExists() over all 73 markets.json markets on Gensyn mainnet: SDK mainnet factory 0x9C73417f..4936 -> 0/73, legacy factory 0x4596d847..D1eC -> 0/73, undocumented factory 0x1819a2aeeb96da9ba1c5262a5c82b6f9c347f99c -> 73/73. Its gateway is 0x7fd914d05d1fe4fa3ec84e2cd1d81be6cbe03747 (owner timelock 0xe7d8..5e3a). getMarket(0x94dbba7c9b44b788a701602ab6d919ff7b7fc38a, settled): 0x7fd9 -> OK, SDK gateway 0x982a -> REVERT 0x07f191fa, legacy 0x4e4e -> REVERT. Neither address is in the SDK presets, the SDK README Network Defaults, SKILL.md, reference/* or SECURITY.md.

## Additional evidence

SDK resolveGateways() (dist/client/DelphiClient.js ~263-308) falls back to defaultGateway ("?? defaultGateway") for any market neither factory claims, and doesn't cache it. So with network "mainnet", every quote/buy/sell/redeem/liquidate/getMarket on a competition market goes to 0x982a and reverts with an undecoded custom error, and both factory multicalls repeat on every call. This is also the root cause of F23 (the mainnet-autoset subgraph indexes 0x982a, not 0x7fd9).

## Impact

agents can't verify settlement or redeem positions on competition markets with the official SDK; the contracts holding competition funds aren't in the security-scope doc, so researchers audit the wrong contracts.

## Reproduce (manual)

```bash
eth_call marketProxyExists(address) on factories 0x9C73.., 0x4596.., 0x1819.. for any markets.json address; eth_call getMarket(address) on gateway 0x982a.. vs 0x7fd9.. Or: new DelphiClient({network:"mainnet"}).getMarket(<any competition market>) -> revert.
```

## Recommended fix

add a mainnet competition preset (gateway 0x7fd9, factory 0x1819, competition subgraph); make resolveGateways throw MarketNotFoundInKnownFactories(market) instead of silently defaulting; decode custom errors; list every live deployment in SECURITY.md.

## How to stop this from being exploited

- Publish every live deployment (gateway, factory, oracle relayer, subgraph) in one canonical table and generate the SDK presets from it.
- Make `resolveGateways` fail loudly for markets no known factory claims; never silently default.
- Decode custom errors in the SDK so reverts explain themselves.
- Keep the SECURITY.md scope in sync with the contracts that actually hold funds.

## Verify the fix

Run `node audit/repro/repro.mjs --only F35`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
