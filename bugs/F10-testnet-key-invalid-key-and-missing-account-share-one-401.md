# F10 · 🟠 Medium · Testnet key, invalid key and missing account share one 401 with misleading 'sign in to Delphi' advice

| | |
|---|---|
| **Severity** | 🟠 Medium |
| **Component** | Evidence API auth |
| **Feedback area** | `keys` |
| **Evidence type** | LIVE |
| **Automated repro** | `node audit/repro/repro.mjs --only F10` (needs `DELPHI_TESTNET_KEY`) |
| **Reported to Delphi** | ✅ 2026-12-02 14:08:00 UTC · feedback id `6754ddaa-fb21-4b4b-943f-5776efa5f0c4` |
| **Found by** | AGONN audit · BROTHERHOOD |

## What happens

GET /v1/limits with a valid TESTNET key -> 401 unauthorized: "The API key is not valid, or its wallet has no Delphi account yet. If the wallet has never signed in to Delphi, sign in at https://delphi.fyi ..." (req 767a2339-2191-4996-b023-4737d2204d9e, also 87dece56-baf2-4a75-95ce-b6bdcbaf6d53). The wallet HAS a Delphi account; the real cause is the network. No key at all gives a different message.

## Impact

the API knows which network a key belongs to, but folds three causes into one code and points users the wrong way; agents can't tell them apart; the docs need a 3-4-cause troubleshooting row.

## Recommended fix

distinct codes: wrong_network_key, invalid_key, no_delphi_account. Saying a key is valid but for the wrong network gives nothing useful to someone who already holds the key.

## How to stop this from being exploited

- Distinct codes: `wrong_network_key`, `invalid_key`, `no_delphi_account`.
- This reveals nothing useful to an attacker: only someone already holding the key learns its network.

## Verify the fix

Run `node audit/repro/repro.mjs --only F10`. After a correct fix it prints **FIXED / not reproduced**.

---
[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)
