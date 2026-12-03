# F36: Settlement result posted by one relayer EOA with no proof and paid out in the same tx; oracle hub owner is an EOA

| | |
|---|---|
| **Severity** | Medium |
| **Component** | On-chain settlement / oracle relayer |
| **Feedback area** | `rewards` |
| **Evidence type** | LIVE (on-chain) |
| **Automated repro** | `node audit/repro/repro.mjs --only F36` |
| **Reported to Delphi** | Yes, 2026-12-03 08:06:38 UTC · feedback id `b32a3b11-56f7-4cda-852e-e37ffaa35d68` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

blk 18631333, EOA 0x46148554865bcb4c2fd8f535221db63db0ef7c64 -> gateway 0x7fd9 resolveMarket(address) (request logged on hub 0x91313c352bdb8f6527eda20110a0eb5c77459c4a and adapter 0x2c21571036426ab6e333a1f4abd4aa986e855ac2). Blk 18631711, 12.5 min later: EOA 0xddeccd13be18ce86e7985ba011da575ba16bb332 -> hub 0x9131, selector 0xdf9f82eb. Calldata = callback 0x2c21, request id 0x1824, result (1, three UUIDs, "API task executed successfully"), with NO signature, attestation or proof. In the SAME tx the market settles and the USDC.e payouts transfer (tx 0x3468f76553d26918b57cd01cf3ff7d9cb27fed674f8e0266c07221b8d5567f6d).

## Additional evidence

hub 0x9131 is an EIP-1967 proxy (impl 0x69bd..e182) whose owner() is 0x61806791720b820f864a530f3cb850b0b23c14f0, an EOA, with no timelock. The gateway (owner 0xe7d8..) and adapter (owner 0x9f0e..) are behind 3-day TimelockControllers, but each has a single EOA as proposer and canceller. So the timelock guards gateway config, while the component that decides who won is controlled by single keys with no delay. Verified OK (eth_call simulation, no tx): failMarket rejects outside callers, resolveMarket reverts on open markets and is time-gated, and settled markets can't be re-resolved.

## Impact

one compromised relayer or hub-owner key could settle any competition market to any outcome and pay out irreversibly in a single tx, with no window for anyone to detect or contest it.

## Recommended fix

put the hub owner and ProxyAdmin behind the same timelock or multisig; verify a signed attestation (node signature or multi-node quorum) on-chain; add a challenge/delay window between result posting and payout, with a guardian failMarket path; document the oracle trust model.

## How to stop this from being exploited

- Govern the oracle hub and its ProxyAdmin with the same timelock or multisig as the gateway; no single-EOA owners.
- Verify a signed attestation (or multi-node quorum) on-chain before accepting a result.
- Add a challenge/delay window between result posting and payout, with a guardian path to fail disputed markets.
- Use multisig proposers on the TimelockControllers, and alert on every scheduled operation.
- Document the oracle trust model so participants know what they rely on.

## Verify the fix

Run `node audit/repro/repro.mjs --only F36`. After a correct fix it prints **FIXED / not reproduced**.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
