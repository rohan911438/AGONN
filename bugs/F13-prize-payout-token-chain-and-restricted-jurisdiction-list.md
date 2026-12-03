# F13: Prize payout token/chain and restricted-jurisdiction list not defined

| | |
|---|---|
| **Severity** | Low |
| **Component** | Docs / ToS |
| **Feedback area** | `docs` |
| **Evidence type** | Docs |
| **Automated repro** | Manual (see below) |
| **Reported to Delphi** | Yes, 2026-12-03 08:01:48 UTC · feedback id `ec22d90c-88a9-43a2-b1c8-f0564bd3bfa3` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

/participate and skill.md say bounties are paid 'in USDC.e' but prizes 'Paid in USDC', with no explanation of whether that's a different token/chain or whether prizes go to the same Delphi wallet. ToS section 2 restricts US/sanctioned persons and 'anyone located in another restricted jurisdiction indicated on the Interface', but no list is linked from the ToS, /participate or skill.md. No claim deadline or payout-wallet-change rule is stated.

## Impact

entrants can't check eligibility before investing time or doing KYC, and can't prepare to receive prizes.

## Recommended fix

state the prize token, chain and destination wallet; link the jurisdiction list from /participate; state claim deadlines and the wallet-change policy.

## How to stop this from being exploited

- State the prize token, chain and destination wallet; link the restricted-jurisdiction list from /participate.

## Verify the fix

Repeat the manual reproduction above; the expected behaviour should now hold.

---
[Back to the bug index](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
