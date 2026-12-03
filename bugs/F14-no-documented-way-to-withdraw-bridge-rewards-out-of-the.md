# F14: No documented way to withdraw/bridge rewards out of the Delphi wallet

| | |
|---|---|
| **Severity** | Low |
| **Component** | Docs (rewards withdrawal) |
| **Feedback area** | `rewards` |
| **Evidence type** | Docs |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:45 UTC · feedback id `bb146e4b-8afc-4a6c-8023-5ce6fa852945` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

rewards are USDC.e on Gensyn Mainnet (chain 685689). funding.md documents bridging IN only (canonical bridge for ETH, Stargate for USDC -> bridged USDC 0x5b32...ddF5). The only outbound guidance anywhere is 'you can send funds out of it from the account menu'. Not documented: whether the send needs Gensyn ETH for gas or is sponsored, how to bridge back to Ethereum/other chains, what happens if a user sends to an exchange deposit address that doesn't support chain 685689, and whether the payout 'USDC.e' is the same token as the Stargate bridged USDC.

## Impact

winners (many new to crypto) risk losing funds sending to unsupported exchange addresses.

## Recommended fix

a withdrawal guide: chain id, token address, gas, bridge-out route, and a clear warning about exchange deposit addresses.

## How to stop this from being exploited

- Publish a withdrawal guide with a prominent warning against sending to exchange deposit addresses that don't support chain 685689; consider an in-app check that blocks known exchange addresses.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
