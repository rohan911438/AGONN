# F26 · 🟠 Medium · SDK/starter default to UNLIMITED (2^256-1) USDC approval to every market proxy (security)

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | SDK `TokenClient` / starter `buy-shares.ts` |
| **Feedback area** | `other` |
| **Evidence type** | Source + on-chain |
| **Automated repro** | `node audit/repro/repro.mjs --only F26` |
| **Reported to Delphi** | ✅ 2026-12-02 14:07:46 UTC · feedback id `2e56db76-7275-4074-a6f6-762c86eaa6cc` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

SDK 2.6.1 token.js: approveToken amount = params.amount ?? MAX_UINT256; ensureTokenApproval approveAmount = params.approveAmount ?? MAX_UINT256. Starter scripts/buy-shares.ts calls ensureTokenApproval({marketAddress, minimumAmount}) without approveAmount; onchain.md and SKILL.md present 'approve unlimited' as the default. On-chain the spender is the market proxy (USDC.e Approval logs: competition market proxies are spenders, gateway 0), so every market an agent trades gets an unlimited allowance over the agent's whole balance.

## Impact

an autonomous agent that trades many markets builds up unlimited allowances to many upgradeable proxies; one bad upgrade, compromise or implementation bug in any of them can pull the full balance.

## Recommended fix

default to exactly minimumAmount (or maxTokensIn); require an explicit approveAmount:'unlimited' opt-in with a warning in the docs; consider EIP-2612 permit / Permit2 per trade so no standing allowance exists; add revokeApproval() and a list-allowances helper.

## How to stop this from being exploited

- Default approvals to the **exact** amount needed (`maxTokensIn`); make unlimited an explicit opt-in with a warning.
- Prefer EIP-2612 `permit` or Permit2 per trade so no standing allowance exists.
- Ship `revokeApproval()` and a list-allowances helper; recommend revoking after a market settles.
- Document the risk for autonomous agents that trade many upgradeable market proxies.

## Verify the fix

Run `node audit/repro/repro.mjs --only F26`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
