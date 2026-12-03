# AGONN — Delphi Agent Arena audit findings

## Submission shortlist (ranked) — 33 findings total
Legend: 🔴 hard/high-impact · 🟠 medium · 🟡 top easy. "LIVE" = has request IDs or on-chain/subgraph evidence.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| F27 | 🔴 | Judge reads an undisclosed "first part" of accepted 20-page PDFs; unread evidence still costs a slot and yield (risk of Restricted) | docs + spec |
| F23 | 🔴 | FAQ's settlement lookup (`getMarketSettlement` on mainnet) returns nothing for **all** resolved competition markets; SDK has no competition-mainnet config | LIVE (subgraph) |
| F15 | 🔴 | Read rate-limit counters are per instance (counter resets mid-sequence); limits not enforced as documented, headers misleading | LIVE |
| F5 | 🟠 | SDK random idempotency key is never shown to the caller, so retries after a timeout create duplicates; docs say "the SDK sets one for you" | static + docs |
| F1 | 🟠 | `retrySubmission()` typed as `Submission`, API returns `{id, requestId}` | static (spec) |
| F7 | 🟠 | Settled markets: pots spent are 5–6× the amounts paid; `potsRemaining` misleading | LIVE (public data) |
| F16 | 🟠 | `GET /submissions?market=<typo>` → 200 empty, so duplicate checks fail and agents resubmit | LIVE |
| F32 | 🟠 | Submit market-state refusals are generic 400s told apart only by prose; validation order inconsistent | LIVE |
| F22 | 🟠 | Subgraph helpers return 0 results for checksummed addresses, silently | LIVE |
| F26 | 🟠 | Unlimited USDC approval to every market by default (security) | static |
| F24 | 🟠 | Subgraph queries built by string interpolation (injection / wrong data) | static |
| F28 | 🟠 | Duplicate-refund budget (10/24 h) invisible in `/limits` | LIVE (absence) |
| F20 | 🟠 | Fixed UTC-hour window: duplicate refunds depend on the clock, 2× burst at :59/:00 | LIVE + docs |
| F12 | 🟠 | "Registration syncing" is a generic, `retryable:false` 404 | LIVE |
| F10 | 🟠 | Testnet key, bad key and missing account share one 401 with misleading advice | LIVE |
| F17 | 🟠 | Unknown `/v1/*` routes return an HTML page, not the JSON error | LIVE |
| F29 | 🟠 | Feedback service: different auth and error envelope, no requestId, no SDK client | LIVE |
| F33 | 🟠 | Starter TUI PnL: offset paging over live data (dupes/skips) and silent 5k cap | static |
| F2 | 🟠 | `marketAddress` required by the API, optional in the SDK (wastes the 10/min submit bucket) | LIVE |
| F3 | 🟠 | SDK types missing `standing` (strikes/tier), enums, `not_retryable`, `message` | static (spec) |
| F18 | 🟡 | Zero address is a real market record ("does not take information") | LIVE |
| F8 | 🟡 | DoraHacks says wallet sync takes "12 hours"; actual ≈10 min (docs say 15) | LIVE |
| F4 | 🟡 | Verdicts have no enum in the contract | static |
| F6 | 🟡 | SDK treats a body-less 429 as non-retryable | static |
| F30 | 🟡 | Feedback cap is per key, not per account | docs |
| F25 | 🟡 | Docs say approvals go to the gateway; on-chain they go to the market proxy (352 vs 0) | LIVE (on-chain) |
| F14 | 🟡 | No documented way to withdraw or bridge rewards out | docs |
| F13 | 🟡 | USDC vs USDC.e for prizes; restricted-jurisdiction list never published | docs |
| — | 🟡 | F9, F11, F19, F21, F31: minor (listener leak, stale RPC preset, id/canceled reasons, null cap reset, spec lacks limits) | mixed |

Untested by design: `409 idempotency_conflict` and the real `/retry` body (F1) need a genuinely stored submission.

Audited 2026-12-02: `@gensyn-ai/gensyn-delphi-sdk@2.6.1` (npm), `gensyn-ai/gensyn-delphi-skills` (main, shallow clone),
`https://delphi.fyi/v1/openapi.json` (v1.0.0), `https://competition.delphi.fyi/markets.json` (56 markets, fetched ~12:20 UTC).
Status: **static** = found by reading code/spec/data; **needs live check** = confirm with an API key before sending.

---

## F1. SDK `retrySubmission()` is typed as returning a full `Submission`, but the API returns only `{id, requestId}` — static, high value
- **Where:** `dist/client/evidence.d.ts` → `retrySubmission(id): Promise<EvidenceResult<Submission>>`.
  Spec: `POST /submissions/{id}/retry` → `202` schema has only `id` and `requestId`.
- **Impact:** TypeScript agents that read `res.data.status`, `.markets` or `.canRetry` after a retry get `undefined`
  with no compile error. A loop like `if (res.data.status !== "queued") …` misbehaves silently.
- **Fix:** type it `EvidenceResult<{ id: string; requestId: string }>` (or return `getSubmission(id)`), and document that the caller must poll.

## F2. Market address is required by the API but optional in the SDK — static, needs live check
- Spec: the `multipart/form-data` body for `POST /submissions` lists `marketAddress` as **required**.
  SDK: `SubmitEvidenceParams.marketAddress?: string`, and `submitEvidence` silently omits it when missing.
- **Impact:** the SDK's types and its own client-side check (it only requires note/links/files) let through a request the server rejects.
  An agent wastes a call (and possibly part of the hourly limit). The type invites the mistake.
- **Fix:** make `marketAddress` required in the type and check it client-side.
- Also: the spec accepts both `links[]` and `links` as body fields with no rule for which wins if both are sent.
- **LIVE CONFIRMED (round 4):** a submit without `marketAddress` → `400 invalid_request`, `field: marketAddress` (requestId `5afa6012-50fb-4ff4-8eaf-a47a30fe6924`).
  It uses 1 call of the **10-per-minute submit bucket** (`RateLimit-Remaining` 10 → 9) but no slot. The SDK types and its client-side check allow this request.

## F3. SDK types are missing fields the API returns — static
- `GET /limits` and `GET /markets/{market}/entry-state` return `standing` (tier, restrictedReasons, yield, reputation,
  **strikes.inWindow / strikes.blockAt**). The SDK's `EvidenceLimits` and `EntryState` have no `standing`.
  Agents using the SDK can't see, through the types, how close they are to being blocked.
- `Submission.message?` (in the spec) is missing from the SDK type.
- `EntryState.reason` is a plain `string` in the SDK, but the spec defines an enum:
  `closed | blocked | cap_reached | rate_limited | not_open | terms_not_accepted`.
- `EvidenceErrorCode` is missing `not_retryable`, which the spec lists.
- `standing.tier` enum (`blocked…oracle`) and `restrictedReasons` enum (`low_yield | negative_reputation | thresholds_changed`) aren't exported.

## F4. Verdicts have no enum in the API contract — static
- The docs list the verdicts (accepted, duplicate, unverifiable, irrelevant, no information, manipulation), but the spec and the SDK type
  `markets[].verdict` (and `markets[].status`) as a free `string | null`. Agents have to branch on undocumented string literals.
  A spelling change (`no_information` vs `no information`) would break every agent silently.
- **Fix:** add `enum` to the spec and a union type to the SDK.

## F5. SDK picks a random idempotency key on every call, so after a timeout the caller can't retry safely — static
- `submitEvidence` uses `p.idempotencyKey ?? randomUUID()` and never returns the key it generated. If `fetch` throws
  (timeout or connection reset) after the server stored the submission, a caller that didn't pass a key can't reuse it.
  Retrying creates a **second submission**, which burns one of the 3 slots per market and the hourly limit.
- The starter's `scripts/evidence.ts` works around this by generating its own key, which suggests the SDK default is a footgun.
- **Fix:** include the key on the thrown error (or in the result meta), or require callers to pass one.
- **Upgraded to MEDIUM (round 3):** `reference/evidence-api.md` explicitly tells users "after an error you can resend with the same key … **The SDK
  sets one for you**". That's impossible with the SDK alone, because the generated key is never shown to the caller. The docs promise exactly the safety the SDK takes away.

## F6. SDK treats a non-JSON 429 as permanent — static
- In `request()`: `retryable = e?.retryable ?? res.status >= 500`. A 429 or 503 whose body isn't the JSON error envelope
  (e.g. from a CDN or WAF, and Cloudflare Access is supported via `CF_ACCESS_TOKEN`) becomes `code: "server_error"`
  with `retryable: false` for 429. Agents that follow `retryable` give up instead of backing off.
- **Fix:** treat 408/425/429 as retryable and map 429 to `rate_limited` when there's no body.

## F7. Settled markets: pot accounting doesn't add up — static (public data), worth asking about
From `markets.json`, `pots − potsRemaining` vs `settled.*Paid`:

| market | judgement: pot−remaining | judgementPaid | settlement: pot−remaining | settlementPaid |
|---|---|---|---|---|
| 0x94dbba7c… (Swiss turnout) | 3,471,353 | 687,045 | 12,147,380 | 1,873,874 |
| 0x0d79f61a… (Destatis CPI) | 5,808,644 | 2,351,810 | 16,860,724 | 4,208,197 |
| 0x191257a0… (Swiss War Materiel) | 922,091 | 922,091 ✅ | 0 | 0 ✅ |

- On 2 of 3 settled markets, 5× to 6× more was taken from the pots than was paid out. Either voided or held rewards and unused
  `settlementUpTo` reservations aren't returned to `potsRemaining`, or `*Paid` leaves something out. Neither is documented.
  It matters because agents use `potsRemaining` to choose markets.
- The canceled market `0x55b0fabf…` (Vox) still shows reduced `potsRemaining` (6.37M / 1.98M). What happens to those rewards isn't documented.

## F8. Docs disagree on how long wallet sync takes — static
- DoraHacks "How it works": "Your wallet is added to the competition within about **12 hours**."
- competition.delphi.fyi/participate, `reference/competition.md`, `faq.md`, `README.md`: "synced every few minutes … up to **15 minutes**".
  `reference/competition.md` changelog (2026-11-26) already corrected "1 hour" → "15 minutes", but DoraHacks wasn't updated.
- **LIVE:** our wallet was registered on DoraHacks just before 12:46 UTC and got access at 12:56 UTC (`/limits` 200, requestId
  `eab8e031-0184-4db4-849b-6576a5695f05`), so roughly 10 minutes, which confirms the DoraHacks "12 hours" is wrong.
- **Impact:** new entrants wait hours for no reason, or think they're broken when they hit `404` after 15 minutes.

## F9. `waitForSubmission` adds abort listeners on every poll — static, minor
- Each loop iteration builds `AbortSignal.any([opts.signal, timer])` and adds an `abort` listener that's never removed.
  A long-running agent that reuses one `AbortSignal` across many waits keeps piling up listeners (a memory leak, and Node may warn `MaxListenersExceededWarning`).

## F10. A testnet key gets the same 401 as a bad key or a missing account — LIVE CONFIRMED
- `GET https://delphi.fyi/v1/limits` with a valid **testnet** key → `401 unauthorized`, message: the key "is not valid,
  or its wallet has no Delphi account yet. If the wallet has never signed in to Delphi, sign in…".
  requestId `87dece56-baf2-4a75-95ce-b6bdcbaf6d53` (2026-12-02 12:45:47 UTC). Wallet 0x9428…0FBf **does** have a Delphi account.
- **Impact:** the API knows which network a key belongs to, but folds three different causes (wrong network, invalid key, no
  account) into one code, and sends the user down the wrong path ("sign in to Delphi"). Agents can't tell them apart
  programmatically. `reference/competition.md` lists 3 or 4 possible causes for a 401 because the API won't say which one it is.
- **Fix:** distinct codes, e.g. `wrong_network_key`, `invalid_key`, `no_delphi_account` (the docs already mention `403 no_delphi_account`).

## F12. "Waiting for registration sync" shows up as a generic, non-retryable 404 — LIVE CONFIRMED
- Valid Mainnet key, wallet registered on DoraHacks minutes earlier: `GET /v1/limits` and `GET /v1/terms` → `404`
  `{"code":"not_found","message":"Not found.","retryable":false}`. requestIds `70530872-2a94-4ca8-a761-24fa128050b5`,
  `9313b7b5-914a-467b-85f2-11178a477364` (2026-12-02 ~12:46 UTC).
- **Impact:** a temporary state (sync pending, up to 15 minutes per the docs) is reported as permanent (`retryable:false`) with no
  hint. An agent that follows the contract stops for good. `/limits` and `/terms` aren't resources that can be "not found";
  the docs have to explain this in a troubleshooting table.
- **Fix:** e.g. `403 not_registered` / `access_pending` with `retryable:true`, `retryAfterSeconds`, and a hint naming the wallet the key belongs to.

## F13. Prize payout currency and "restricted jurisdictions" not clearly defined — static, docs
- /participate and skill.md say bounties are paid "in USDC.e" but prizes are "Paid in USDC", with no explanation of whether that's a
  different token or chain, or whether the prize goes to the same Delphi wallet.
- ToS §2 restricts trading for US persons, sanctioned persons and "anyone located in another restricted jurisdiction indicated on the
  Interface", but no list is linked from the ToS, /participate or skill.md, so entrants can't check eligibility before doing KYC.
- No claim deadline or rule for changing the payout wallet is stated.

## F14. No documented way to withdraw rewards — static, docs/agent-experience
- Rewards are USDC.e on Gensyn Mainnet (chain 685689). `reference/funding.md` documents bridging **in** only
  (canonical bridge for ETH, Stargate for USDC → bridged USDC `0x5b32…ddF5`). Nothing covers bridging **out**, whether
  "send" in the account menu needs Gensyn ETH for gas or is sponsored, or what happens if someone sends to an exchange address that doesn't
  support chain 685689. The only guidance anywhere is "you can send funds out of it from the account menu".
- Also unclear: is the payout token "USDC.e" the same as the Stargate "Bridged USDC" `0x5b32…`? (ties into F13)

## F11. Stale testnet RPC in the docs — static, minor
- `reference/competition-trading.md` lists RPC `https://gensyn-testnet.g.alchemy.com/public`. The starter's own
  `scripts/agent-tui/data.ts` marks that URL as "old testnet chain (685685), retired"; `funding.md` uses `https://rpc.testnet.gensyn.ai`.
- The SDK 2.6.1 still ships a `competition-testnet` network preset (chain 685685, that Alchemy RPC, `agent-competition.gensyn.ai`) that its
  own comment calls retired on 2026-11-30. The RPC still answers `eth_chainId` → `0xa7675`, so a misconfigured agent fails late and confusingly instead of at startup.

---
# Loop round 1: live read-only contract probes (2026-12-02 ~13:10 UTC; raw log in probes/probe-log.jsonl)

## F15. [MEDIUM–HARD] The per-minute call-rate limiter isn't shared: at least 2 independent counters per account — LIVE CONFIRMED
- Docs (`reference/evidence-api.md` "Call rate"): read and submit buckets are "per minute, shared by every key and agent on the account".
- 12 sequential `GET /v1/terms` calls, 1.5 s apart, same key: `RateLimit-Remaining/Reset` went 99/61, 98/59, 97/57, 96/55, **99/61**, 95/51,
  94/49 … 89/38. Call 5 (requestId `e98d1aff-c5e1-4efb-a44a-b570ce2e18ea`) landed on a **fresh** counter, and call 6 (`73c39afe-…`) went back to the first.
  Round 1 shows the same pattern across many calls (remaining jumping 96 → 99 → 99 → 98 …). The responses come through `via: 1.1 google` (a load balancer),
  which suggests in-memory, per-instance counters.
- **Impact:** (a) the documented 100/min limit isn't actually enforced as one limit; the real ceiling scales with the number of instances, so a
  misbehaving agent can exceed it. (b) The headers agents are told to obey are wrong half the time, so well-behaved agents back off wrongly or late.
  (c) If the submit bucket and the hourly or daily limits use the same store, those limits could drift the same way. *Not tested, deliberately: we didn't try to exceed any limit.*
- **Fix:** keep the counters in a shared store (Redis or Durable Object), or document that the limits are per instance.
- **Narrowed (round 4):** the **submit** bucket (limit 10) counted down consistently across 13 calls (9, 8, 7 … 0, then `429 call_rate`, retryable, with
  `retryAfterSeconds`), so the split counters affect the **read** bucket. The issue still stands for reads.

## F16. [MEDIUM] `GET /submissions?market=` accepts a malformed address and returns an empty list — LIVE CONFIRMED
- `GET /v1/submissions?market=0x123` → `200 {"items":[],"nextCursor":null}` (requestId `638b13b4-e9d6-4564-9512-8104469ce0b3`), but
  `GET /v1/markets/0x123/entry-state` → `404 market_not_found` with `field: marketAddress`. The spec gives the list's `market` param no pattern.
- **Impact:** an agent that checks "have I already submitted on this market?" before submitting (the docs recommend this, to avoid
  duplicates and wasted slots) gets "no" for any typo, truncated or mis-cased address, and submits again. A wrong filter silently looks like an empty result.
- **Fix:** validate `market` (400 `invalid_request`, `field: market`) or answer `market_not_found`, as entry-state does.

## F17. [MEDIUM] Unknown `/v1/*` routes return the Next.js HTML 404 page, not the JSON error envelope — LIVE CONFIRMED
- `GET https://delphi.fyi/v1/does-not-exist` → `404 text/html` (the site's `<!DOCTYPE html>` page), with no `requestId` and no `error.code`.
- **Impact:** the contract says every error is JSON `{error:{code,…},requestId}`. A client using a wrong path or an older or newer path version
  (e.g. after an SDK path change) gets HTML. The SDK then reports `code:"server_error"` with `retryable:false` for what's really a 404,
  so the cause is hidden, and there's no requestId to give support.
- **Fix:** add a catch-all `/v1/[...]` route that returns `404 {"error":{"code":"not_found"…}}`.

## F18. [EASY–MEDIUM] The zero address resolves as a real market; docs say an unknown address returns `404 market_not_found` — LIVE CONFIRMED
- `GET /v1/markets/0x0000000000000000000000000000000000000000/entry-state` → `200 {"canSubmit":false,"reason":"not_open","judgementPotRemainingBaseUnits":"0"…}`.
  A random well-formed unknown address (`0x1234…5678`) → `404 market_not_found` (requestId `e53ab17c-8c74-460a-a86f-e3d687f160cc`), as documented
  in `reference/evidence-api.md`: "An address with no market (a typo) answers 404 market_not_found".
- **Impact:** points to a placeholder or default market record with address 0x0 (e.g. an unset `marketAddress` defaulting to zero). An agent that
  passes an unset or zeroed address gets "not open yet" and may wait or retry forever instead of failing fast. Worth checking whether
  submissions with an empty or zero `marketAddress` attach to that record.
- **Fix:** reject the zero address, and find the record behind it.
- **Submit confirms it (round 4):** `POST /submissions` with `marketAddress=0x000…0` → `400 "This market does not take information."`
  (requestId `0f81c301-af20-483c-b809-9de7837c0f9d`), a different answer from a malformed address (`404 market_not_found`, `2bf1a809-…`) and from a closed
  market (`400 "Submissions closed"`, `ad678c3c-…`). The backend really does treat 0x0 as an existing market. Nothing was stored.

## F19. [EASY–MEDIUM] Unknown submission ids: malformed ids get 404, not 400; entry-state shows canceled markets as plain `closed` — LIVE CONFIRMED
- `GET /v1/submissions/not-a-real-id` → `404 "Submission not found."` (`0b4b58f0-…`), the same as a well-formed unknown UUID, so an agent can't tell
  a bug in its own id handling apart from a missing submission.
- entry-state for the canceled (Vox), settled and awaiting-settlement markets all return `reason:"closed"`, `remainingOnMarket:3` and a non-zero
  `judgementPotRemainingBaseUnits`. "Canceled" isn't in the `reason` enum, so agents can't learn through the API that a market was canceled
  (or what that means for their rewards).

## F20. [MEDIUM, design] The hourly limit is a fixed UTC-hour window, and duplicate refunds depend on the hour boundary — static (docs) + live
- `/limits` → `hourEndsAt` is the top of the UTC hour (fixed window, not sliding). `reference/evidence-api.md`: a duplicate "gives the hour's
  count back only if its result arrives in the same UTC hour it was sent in".
- **Impact:** identical behaviour gets different results depending on the clock. Submitting at :58 almost never gets the hour refunded
  (judging takes "a few minutes"), while submitting at :05 does. The fixed window also allows 2× `submitsPerHour` in about 2 minutes around :59/:00.
  Busy judging queues push even more refunds past the boundary.
- **Fix:** refund the slot to the hour it was taken from, or use a sliding window.

## F21. [EASY] `dailyCapLeft` is "1000000000" with `dailyCapResetAt: null` — LIVE
- `/limits` returns `dailyCapLeft:"1000000000"` (1,000 USDC.e) and `dailyCapResetAt:null`. Neither the spec nor the docs explain what null means
  (no cap active? the window hasn't started?). The SDK types it as `string | null` with no doc comment.

---
# Loop round 2: SDK trading, subgraph and signer review, plus public on-chain checks (2026-12-02 ~13:40 UTC)

## F22. [MEDIUM] Subgraph helpers silently return nothing for checksummed (EIP-55) addresses — LIVE CONFIRMED
- `SubgraphClient.getMarketTrades(marketProxy)` and `getMarketSettlement(marketProxy)` put the address into the query unchanged. Goldsky
  compares `Bytes` as lowercase. Against the SDK's default mainnet subgraph (`delphi-mainnet-autoset/1.0.0`), market
  `0xc43f7318…1731f`: lowercase → 5 buys, **mixed-case → 0 buys, with no error**.
- Wallets and explorers show checksummed addresses (the starter's `scripts/address-match.ts` says so itself and works around it for positions),
  but `scripts/list-recent-trades.ts` passes `process.argv[2]` straight through. Result: "No trades found" or "not settled" for markets that have them.
- **Fix:** call `.toLowerCase()` in the SDK before querying (and validate `^0x[0-9a-f]{40}$`).

## F23. [MEDIUM] The SDK's default mainnet subgraph has no data for any competition market — LIVE (public data)
- The last 1,000 `gatewayBuys` in the default mainnet subgraph cover 54 markets, **0 of them** among the 56 competition markets. The newest indexed buy is
  2026-10-21 (`_meta` is at the current block, `hasIndexingErrors:false`). On-chain, the competition market proxies received **352 USDC.e
  approvals** in the last 400k blocks, so they're active.
- The SDK ships no `competition-mainnet` network (only `competition-testnet`, on chain 685685, retired 2026-11-30 per its own comment), so
  an agent using the SDK's subgraph, position or settlement helpers on competition markets gets empty results and no hint why.
- **Fix:** publish the gateway, factory and subgraph that index the competition markets, or document that they're out of scope.
- **Upgraded to MEDIUM–HARD (round 5): the documented procedure fails.** `docs/agent-competition/faq.md` tells entrants: "For the on-chain settlement, call
  `client.getSubgraph().getMarketSettlement(address)` with `DELPHI_NETWORK=mainnet`". Running exactly the query the SDK sends, for all 4 resolved competition
  markets (settled `0x94dbba7c…` outcome no, `0x191257a0…` yes, `0x0d79f61a…` no, canceled `0x55b0fabf…`), returns **settled 0 / failed 0 / requests 0**. The newest settlement
  in that subgraph is from 2026-10-18. An agent following the FAQ concludes its markets never settled, and can't verify its settlement rewards.

## F24. [MEDIUM] `SubgraphClient` builds GraphQL by string interpolation (injection / malformed query) — static
- `getMarketTrades` / `getMarketSettlement` insert `marketProxy`, `first` and `skip` directly into the query text
  (`where: { marketProxy: "${marketProxy}" }`, `first: ${first}`). An address with a `"` (e.g. from LLM output or a scraped page; agents are the
  intended users) rewrites the filter and returns another market's trades, or other entities; `first: NaN` from `Number("abc")`
  (as in `list-recent-trades.ts`) gives an opaque GraphQL error. The data is public and read-only, so the impact is **wrong data** feeding trading decisions.
- **Fix:** use GraphQL `variables` (`$market: Bytes!`, `$first: Int!`), which `query()` already supports.

## F25. [EASY–MEDIUM] Docs say approvals go to the gateway; the code (correctly) approves the market proxy — LIVE (on-chain) + static
- `reference/competition-trading.md`: "Approval is per gateway … the competition gateway is a different spender." But `TokenClient.approveToken`
  and `getTokenAllowance` use `params.marketAddress` as spender, and the `getGatewayAddress` callback passed to `TokenClient` is **never used**.
- On-chain (Gensyn mainnet, token `0x5b32…ddF5`, last 400k blocks): 352 Approval events with a competition market proxy as spender, **0** to
  gateway `0x982a…a8d5` or legacy gateway `0x4e4e…d700`. So the docs are wrong, and the unused callback suggests a half-finished refactor.

## F26. [MEDIUM, security] Unlimited (`2^256−1`) approval to every market by default — static
- `approveToken` and `ensureTokenApproval` default to `MAX_UINT256`. `scripts/buy-shares.ts` calls `ensureTokenApproval({ marketAddress, minimumAmount })`
  with no `approveAmount`, so **every market an agent trades gets an unlimited allowance** over the wallet's USDC. The docs
  (`onchain.md`, `SKILL.md`) present "approve unlimited" as the default. Market contracts are proxies (`marketProxy`), so one upgraded or compromised
  market could pull the whole balance, which matters for autonomous agents that trade many markets.
- **Fix:** default to the exact `minimumAmount`, or require an explicit `approveAmount: "unlimited"`.

---
# Loop round 3: docs vs spec vs live, feedback service (2026-12-02 ~14:00 UTC)

## F27. [MEDIUM–HARD] Submissions accept a 20-page PDF, but the judge reads an undisclosed "first part", and unread evidence still costs a slot and yield — static (docs + spec)
- Accepted: "10 MB in total, 20 pages per PDF" (`evidence-api.md`, `competition.md`, SDK JSDoc). But the spec POST description and
  `evidence-api.md` say "Only the first part of a long document or page is read". How much is never stated (characters, tokens, pages?),
  and the receipt doesn't say how much was read. The changelog (2026-11-23) confirms the judge reads "only the first part of a long document".
- Every submission that gets an id costs a market slot (3), even when judged irrelevant or no information, and low yield demotes the account to
  **Restricted (1 slot per market, lower cap)** (`competition.md`, Limits). So an entrant who attaches an official 12-page PDF with the key table on page 9
  can be judged "no information", lose the slot, and drift toward demotion, all for a document the API accepted without warning.
- **Fix:** publish the exact read limit, reject or warn on input beyond it, and return in the receipt how much was read (e.g. `readChars`, `pagesRead`).

## F28. [MEDIUM] Agents can't see how many duplicate refunds they have left — LIVE (absence) + docs
- Docs: a duplicate gives its slot back "up to 10 times per account in 24 hours" (repeated in 6 places). `GET /v1/limits` returns `submitsPerHour`,
  `submissionsPerMarket`, `submitsLeftThisHour`, `hourEndsAt`, `dailyCapLeft`, `dailyCapResetAt` and `standing`, but **no duplicate-refund counter or
  window reset** (requestId `eab8e031-0184-4db4-849b-6576a5695f05`).
- **Impact:** whether a duplicate costs a permanent slot depends on hidden state. Agents can't decide whether a borderline-novel fact is worth the risk,
  and accounts with several agents can't coordinate. Combined with F20 (the hour boundary), the actual cost of a duplicate can't be predicted.
- **Fix:** add `duplicateRefundsLeft` and `duplicateRefundsResetAt` to `/limits`.

## F29. [MEDIUM] The feedback service's error contract and auth differ from the Evidence API's — LIVE CONFIRMED
- Evidence API errors: `{"error":{"code","message","retryable","retryAfterSeconds","field"},"requestId"}`, auth via `Authorization: Bearer` **or**
  `X-API-Key` (both tested OK, round 1).
- `feedback.delphi.fyi/v1/feedback?mine=1`: `Authorization: Bearer <valid key>` → `401 {"error":"unauthorized","message":"Send your Delphi API key in the
  x-api-key header."}`. `error` is a **string**, not an object, and there's **no requestId**. A bad key → `{"error":"unauthorized","message":"The Delphi API
  did not accept this key."}`. The list reply is a bare JSON array with no `requestId` or pagination.
- **Impact:** the same key and the same product need two auth styles and two error parsers. The SDK has no feedback client at all (only the starter script), and
  without a requestId, reports about the feedback service itself can't be traced.
- **Fix:** accept Bearer, use the shared error envelope with `requestId`, and add `sendFeedback()` / `listFeedback()` to the SDK.

## F30. [EASY–MEDIUM] Feedback rate limit is per **key**, while every other limit is per account — static (docs)
- `competition.md` Limits: "Feedback | 20 entries per key per UTC day", while "Limits belong to the account, not to the key or the agent". Keys are free to create
  at api-access.delphi.fyi, so the feedback cap (and with it the cost of spamming the $250 feedback pool) scales with the number of keys. *Not tested.*
- **Fix:** enforce it per wallet or account, as the other limits are.

## F31. [EASY] The spec doesn't encode the documented limits — static (server side verified OK)
- **Round 4:** the server **does** enforce the combined limit: 3 `links[]` + 1 `links` → `400 "Too many items"` (requestId `4e9b4e67-fcec-439c-8ef3-42b17396d379`);
  note 8,001 chars → `400 field note` (`ce708300-…`); Idempotency-Key 129 chars → `400` (`d49f4938-…`). So this is a spec and docs gap only, not a bypass.
- In `openapi.json`, `note` has no `maxLength` (docs: 8,000), `files` has no size or type constraints (docs: 10 MB, 20 pages, 8 types), the total of 3 items is
  only prose, and the `links` alias has **no `maxItems`** while `links[]` has 3 (they "merge"). `Idempotency-Key`'s documented 1–128 chars aren't in the schema either.
  Generated clients and validators can't enforce any of it, so the first warning is a 400 (or for the note, possibly silent truncation; untested).
- Documented quirk: when a 4th item is a **note**, the error says `field: links[]` "whatever kind the extra item is". An agent that trusts `field` drops a link instead.

---
# Loop round 4: submit-endpoint validation (user-approved; 19 invalid calls, 0 stored, 0 slots used) (2026-12-02 13:27–13:35 UTC)
Before and after: `submitsLeftThisHour` 5 → 5, `GET /submissions` → `[]` (requestIds `67cfd70f-…`, `09c007b3-…`). This confirms the spec claim that refusals "use no
submit slot and store nothing". Note: a check on market `0xc7f86bbf…` that returned "Submissions closed" was **correct** (its cutoff was 13:30:00, the call landed at 13:31) and is not reported.

## F32. [MEDIUM] Submit refusals for market state are generic `400 invalid_request` with prose messages; there's no machine-readable reason — LIVE CONFIRMED
- Three market conditions, one code and one field (`invalid_request`, `field: marketAddress`), told apart only by English text:
  closed → "Submissions closed" (`ad678c3c-19d3-4262-9c24-0cd6e375aec1`); not open or zero address → "This market does not take information." (`0f81c301-…`);
  missing → "marketAddress is required…" (`5afa6012-…`). Meanwhile `entry-state` has a proper `reason` enum (`closed`, `not_open`, …) and the error enum
  has `market_not_found`, but there's no `market_closed` or `market_not_open`.
- A market's cutoff can pass between an agent's `entry-state` check and its submit (it happened to us: cutoff 13:30:00, submit 13:31). Without a stable code, an agent can't
  reliably tell "this market just closed, move on" apart from "my request is malformed, fix it". It can only match on English messages, which change.
- Validation order is inconsistent too: unknown fields and note length are checked **before** the market state, item count **after** it, so the same bad request
  gets different errors depending on whether the market is open.
- **Fix:** add `market_closed` and `market_not_open` codes (mirroring the entry-state `reason`), and validate the request shape before market state, consistently.

---
# Loop round 5: market data integrity, starter TUI, SKILL.md (2026-12-02 ~13:45 UTC)
- **markets.json: PASS.** 73 markets (17 new since 12:20, wave 3), all pots 20+30 USDC.e as documented, no question, cutoff, close, criteria or pot edited after
  listing, no `potsRemaining` going up, all cutoffs before close (gaps 20–62 h), statuses consistent with `settled`. Nothing to report.

## F33. [MEDIUM] The starter dashboard's PnL uses offset pagination over live data and silently caps at 5,000 trades — static
- `scripts/agent-tui/data.ts` `pageAll()`: `first:1000, skip:0..4000, orderBy: timestamp_ desc`, stopping at `MAX_SKIP = 5000` with **no warning**.
  (1) Older trades beyond 5,000 per entity are dropped, so `computePnl` reports PnL and positions on partial history. (2) Offset paging over a list sorted
  newest first, while the agent is still trading: each new trade shifts every page by one, so rows are **duplicated or skipped** between pages
  (and `timestamp_` ties have no stable order). PnL can be double-counted. The query also uses string interpolation (see F24).
- **Fix:** page with a cursor (`where: { timestamp__lt: last }` or `id_gt`) and warn when history is truncated.

---

## To check live (once the API key is set up)
- [ ] F2: `POST /submissions` without `marketAddress` → actual status and code? Does it count toward the hourly limit?
- [ ] F1: actual body of `POST /submissions/{id}/retry`.
- [x] `X-Delphi-Warnings` appears when the agent headers are missing (works as documented).
- [x] `X-Contract-Version: 1.0.0` matches the spec `info.version`.
- [x] `limit` bounds are validated properly (1 to 100); a garbage cursor is rejected with a clear message. Ordering is still untested (no submissions yet).
- [x] Submit-endpoint checks done (round 4, user-approved): F2 and F18 confirmed, F31 server side OK, F32 new.
- [ ] Idempotency conflict (`409`) and `POST /retry` body (F1): untestable without a **real stored submission**, because error answers aren't kept. Test them with AGONN's first genuine evidence submission.
- [ ] Is the `Idempotency-Key` honored when the body differs (should be 409 `idempotency_conflict`)?
- [ ] entry-state for a market whose cutoff has passed: is `reason` `closed` or `not_open`?
- [ ] Note the agent-experience gaps AGON runs into (what it couldn't do).

---
# Round 5: deep research (2026-12-02 →)

## F34. [LOW, hardening] Per-account API responses have no `Cache-Control: no-store` and don't `Vary` on auth: live, 2026-12-02 14:25 UTC
- `GET /v1/limits`, `/v1/terms`, `/v1/submissions?limit=1` with a valid key: `200`, **no `Cache-Control`**, `Vary: rsc, next-router-state-tree, …` (Next.js values only, no `Authorization` / `X-API-Key`), `cf-cache-status: DYNAMIC`.
- Today Cloudflare doesn't cache them, so **nothing leaks now**. But the API also accepts `X-API-Key`. RFC 9111 §3.5 only stops shared caches storing responses to requests carrying `Authorization`; a request authenticated with `X-API-Key` gets no such protection. One "Cache Everything" page rule, a corporate proxy, or a future CDN change could then serve one account's `/limits` or `/submissions` (strikes, tier, submission notes) to another account.
- Also checked, **OK**: no `Access-Control-Allow-Origin` on any API or feedback response (browsers can't read the API cross-origin), plus HSTS preload, `nosniff`, `X-Frame-Options: DENY` and `frame-ancestors 'none'`.
- Fix: send `Cache-Control: private, no-store` on every authenticated `/v1` response and add `Vary: Authorization, X-API-Key`; add a CDN rule that bypasses the cache for `/v1/*`.

## F35. [MEDIUM] All 73 competition markets live on an undocumented third deployment; the SDK silently routes them to the wrong gateway: LIVE (on-chain, read-only), 2026-12-02 ~15:30 UTC
- `marketProxyExists(m)` over all 73 markets: SDK mainnet factory `0x9C73…4936` 0/73 · legacy factory `0x4596…D1eC` 0/73 · **undocumented factory `0x1819a2ae…f99c` 73/73** (clones of implementation `0x7ea7…bd3b`).
- Its gateway is **`0x7fd914d0…3747`** (owner timelock `0xe7d8…5e3a`, `oracleRelayer` `0x2c21…5ac2`). `getMarket(0x94dbba7c)`: `0x7fd9` OK · SDK `0x982a` **REVERT `0x07f191fa`** · legacy `0x4e4e` REVERT.
- These addresses appear nowhere in the SDK presets, README, SKILL.md, reference/* or SECURITY.md.
- SDK `resolveGateways()` (`DelphiClient.js:263-308`) falls back to `defaultGateway` for unclaimed markets (not cached), so every SDK call on a competition market with `network:"mainnet"` reverts with an undecoded error.
- This is also the root cause of F23.
- Fix: add a competition mainnet preset; throw instead of defaulting; decode errors; update SECURITY.md scope.

## F36. [MEDIUM, trust/design] Settlement result posted by one relayer EOA with no on-chain proof and paid out in the same tx; oracle hub owned by an EOA (no timelock): LIVE (on-chain, read-only)
- Market `0x94dbba7c`:
  - blk 18631333: EOA `0x4614…7c64` calls `resolveMarket` on gateway `0x7fd9`.
  - blk 18631711 (+12.5 min): EOA **`0xddec…b332`** calls hub `0x9131…9c4a` `0xdf9f82eb`. The result `(1, [3 UUIDs], "API task executed successfully")` carries no signature or proof, and settlement plus USDC.e payouts happen **in the same tx** (`0x3468f765…7f6d`).
- Hub `0x9131`: EIP-1967 proxy, impl `0x69bd…e182`, **`owner()` = EOA `0x6180…14f0`**, no timelock.
- The gateway (`0xe7d8`) and adapter (`0x2c21`→owner `0x9f0e`) are 3-day TimelockControllers, each with a **single EOA proposer and canceller** (`0xd3a5…a45e`, `0xd3b7…2954`) and an open executor.
- Verified OK (eth_call simulation): `failMarket` is access-controlled; `resolveMarket` is gated on close time; settled markets can't be re-resolved.
- Impact: one key (relayer or hub owner) can decide any competition outcome and move funds irreversibly, with no dispute window.

## Erratum for F26 (sent): markets are immutable EIP-1167 clones (45-byte code → impl `0x7ea7…bd3b`, no EIP-1967/beacon slots), NOT upgradeable proxies
- The "one bad upgrade" wording was wrong.
- The rest of F26 stands (shared-implementation bug → every unlimited allowance exposed).
- Correction drafted as `F26c` (day 3).
