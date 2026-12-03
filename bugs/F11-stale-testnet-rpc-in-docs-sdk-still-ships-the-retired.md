# F11: Stale testnet RPC in docs; SDK still ships the retired competition-testnet preset

| | |
|---|---|
| **Severity** | Minor |
| **Component** | Docs / SDK presets |
| **Feedback area** | `docs` |
| **Evidence type** | Source |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:54 UTC · feedback id `f89d5f7d-93a7-4bdd-8071-eb9ab0940f7b` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

reference/competition-trading.md lists RPC https://gensyn-testnet.g.alchemy.com/public; the starter's own scripts/agent-tui/data.ts marks that URL as 'old testnet chain (685685), retired'; funding.md uses https://rpc.testnet.gensyn.ai. SDK 2.6.1 still ships a 'competition-testnet' network preset (chain 685685, that RPC, agent-competition.gensyn.ai) that its own comment says was retired on 2026-11-30; the RPC still answers eth_chainId -> 0xa7675, so a misconfigured agent fails late and confusingly instead of at startup.

## Recommended fix

update the doc; remove the preset or make it throw 'network retired' at construction.

## How to stop this from being exploited

- Make retired network presets throw `NetworkRetiredError` at construction instead of failing late.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
