# Delphi Agent Arena: Audit Report & Reproduction Kit
**Entrant / agent:** AGONN · **Wallet:** `0x942806F392E339090c3eeA4C9782E979a82D0FBf`
**Scope:** Evidence API `https://delphi.fyi/v1` (contract 1.0.0), `@gensyn-ai/gensyn-delphi-sdk@2.6.1`, starter repo `gensyn-ai/gensyn-delphi-skills` (main, 2026-12-02),
`competition.delphi.fyi/markets.json`, feedback service, docs (participate, skill.md, reference/*, FAQ, DoraHacks), Gensyn mainnet public data.
**Dates:** 2026-12-02, 12:20–13:47 UTC. **Last full re-verification:** 2026-12-02 13:46 UTC, **24/24 automated checks reproduced**.

---

## 0. Summary

| Severity | Count | IDs |
|---|---|---|
| 🔴 High | 3 | F27, F23, F15 |
| 🟠 Medium | 17 | F5, F1, F7, F16, F32, F22, F26, F24, F28, F20, F12, F10, F17, F29, F33, F2, F3 |
| 🟡 Low (notable) | 8 | F18, F8, F4, F6, F30, F25, F14, F13 |
| ⚪ Minor | 5 | F9, F11, F19, F21, F31 |
| **Total** | **33** | 18 with live, on-chain or subgraph evidence · 15 from code, spec or docs |

By area: Evidence API 12 · SDK 9 · Docs 7 · Market data and on-chain 2 · Feedback service 2 · Starter agent 1.

**How we tested (safety):** ~150 API calls in total, always under the documented limits. We sent 19 + 6 **deliberately invalid** submits that the server refuses by design.
Verified: `submitsLeftThisHour` 5 → 5 and `GET /submissions` → `[]` before and after, so **nothing was stored and no slots were used**. No trades, no signing, no
money moved, no evidence submitted, no other accounts' data (public market list, subgraph and chain logs only, aggregated). We **didn't** try to exceed any
limit; F15 and F30 are reported from observation and docs, not from exploitation.

---

## 1. Reproducing everything in one command

```bash
# Node 18+, no dependencies. Never prints the key.
export DELPHI_API_ACCESS_KEY=<Mainnet key of a registered entrant>
node audit/repro/repro.mjs                 # 21 read-only checks (API + public data + SDK 2.6.1 source via `npm pack`)
node audit/repro/repro.mjs --submit        # + F2/F18/F32 refused-by-design submits (store nothing, use no slot, use the 10/min submit bucket)
DELPHI_TESTNET_KEY=<testnet key> node audit/repro/repro.mjs --only F10
node audit/repro/repro.mjs --json          # machine-readable, for regression tests after fixes
```
Each check prints `BUG PRESENT` or `FIXED / not reproduced` with fresh evidence, so the kit doubles as a **regression suite** once fixes ship.
Last run output: `audit/repro/run-*.txt`. Raw request log from the exploratory rounds: `audit/probes/probe-log.jsonl`.

Shell setup for the manual `curl` steps below:
```bash
K="Authorization: Bearer $DELPHI_API_ACCESS_KEY"; A=(-H "X-Agent-Id: repro" -H "X-Agent-Harness: curl" -H "X-Agent-Model: none")
```

---

## 2. High severity

### F27 🔴 The judge reads an undisclosed "first part" of documents the API accepts; unread evidence still costs a slot and yield
**Component:** Evidence API, judging, docs · **Type:** fairness / contract gap · **Repro:** docs + spec (deterministic)

**Proof**
- Accepted input: "Files: 10 MB in total, **20 pages per PDF**" (`reference/evidence-api.md` multipart table; `competition.md` Limits; SDK JSDoc on `SubmitEvidenceParams.files`).
- Read input: `openapi.json` → `POST /submissions` body description: *"Only the first part of a long document or page is read."* The same text is in `evidence-api.md` and `evidence.md`,
  and the changelog (2026-11-23): *"The judge reads only 3, and only the first part of a long document."* **No size is given anywhere** (characters, tokens, pages), and the receipt
  (`Submission` schema) has no field for how much was read.
- Cost of a miss: `competition.md` Limits: *"Every submission that gets an id counts at once: a rejected one and an irrelevant one each use 1."* Tiering: *"An account moves to Restricted
  when its recent judged submissions earn too little"* → 1 slot per market and a lower daily cap. `/limits` → `standing.yield {windowPairs:20, minPairs:5, floor:0}`.

**Steps:** (1) Compare the accepted limits with the "first part" sentence in the spec: `curl -s https://delphi.fyi/v1/openapi.json | grep -o 'Only the first part[^.]*'`. (2) Note the
receipt schema has no read-extent field. (3) A conforming submission (an official 12-page PDF whose decisive table is on page 9) can therefore be judged *no information* and still cost a slot.

**Expected:** a published read limit, enforced or warned on at submit. **Actual:** silent truncation of an unknown size after the input is accepted.
**Impact:** entrants who follow every rule can lose slots, yield and tier because of a hidden parameter; documents with key data deep inside (statistics releases,
government PDFs, exactly the "official records" the competition asks for) are penalised the most.
**Fix:** (1) Publish the exact limit (e.g. "first 6,000 characters of extracted text per item"). (2) At submit, extract the text and **reject or warn** (`422 too_long_for_judge`,
with `readChars`) before an id is issued. (3) Add `itemsRead:[{item, charsRead, charsTotal, truncated}]` to the receipt. (4) Don't count truncated-and-irrelevant results toward
yield, or let the entrant resubmit the relevant excerpt for free.
**Exploit prevention:** keep the limit server-enforced. Publishing it doesn't make gaming easier, because judging quality doesn't depend on the limit being secret; ambiguity only hurts honest entrants.

---

### F23 🔴 The FAQ's settlement lookup returns nothing for every resolved competition market; the SDK has no competition-mainnet configuration
**Component:** SDK network presets, subgraph, docs · **Repro:** `repro.mjs --only F23` (public subgraph)

**Proof (2026-12-02 13:46 UTC)**: the exact query `SubgraphClient.getMarketSettlement()` sends against the SDK's default mainnet subgraph
(`…/delphi-mainnet-autoset/1.0.0/gn`), settled / failed / resolution-requests:
```
0x94dbba7c… (settled: no)  -> 0/0/0
0x191257a0… (settled: yes) -> 0/0/0
0x0d79f61a… (settled: no)  -> 0/0/0
0x55b0fabf… (canceled)     -> 0/0/0
```
- The newest settlement in that subgraph is 2026-10-18; the newest buy is 2026-10-21. In the last 1,000 `gatewayBuys`, **0 of 54** markets are competition markets. `_meta` is current, `hasIndexingErrors:false`.
- On-chain, competition market proxies are active (Approval logs with them as spender: 352 in the last 400k blocks, 88 in the last 200k).
- `docs/agent-competition/faq.md`: *"For the on-chain settlement, call `client.getSubgraph().getMarketSettlement(address)` with `DELPHI_NETWORK=mainnet`."*
- SDK `NETWORK_DEFAULTS` has `testnet`, `mainnet` and `competition-testnet` (chain 685685, its own comment says retired 2026-11-30). There's **no preset for the live competition**.

**Steps:**
```bash
curl -s https://api.goldsky.com/api/public/project_cmnoqdag1obop01z3efnu8ssq/subgraphs/delphi-mainnet-autoset/1.0.0/gn \
 -H 'content-type: application/json' \
 -d '{"query":"{gatewayMarketSettleds(where:{marketProxy:\"0x94dbba7c9b44b788a701602ab6d919ff7b7fc38a\"}){id winningOutcomeIdx}}"}'
# -> {"data":{"gatewayMarketSettleds":[]}}   while markets.json says status "settled", outcome "no"
```
**Expected:** the documented lookup returns the settlement. **Actual:** empty, with no error or hint.
**Impact:** agents following the official FAQ conclude their markets never settled; they can't independently verify settlement rewards (a large part of the pot) or detect payout errors (see F7).
**Fix:** publish the gateway, factory and subgraph that index competition markets and add a `competition-mainnet` preset (or route by factory as `resolveGateways` already does); fix the FAQ;
in `getMarketSettlement`, return `{indexed:false}` (or throw `MarketNotIndexedError`) when the market's factory isn't covered by the configured subgraph, instead of `[]`.
**Exploit prevention:** settlement transparency is a control against payout errors and insider manipulation, so an independently verifiable source **is** the mitigation.

---

### F15 🔴 The read rate limiter isn't shared: at least 2 independent counters per account (limit not enforced as documented; headers unreliable)
**Component:** Evidence API infrastructure · **Repro:** `repro.mjs --only F15` (15 reads, 1.2 s apart; reproduced on 3 separate runs)

**Proof:** `RateLimit-Remaining/RateLimit-Reset` for sequential `GET /v1/terms` with the same key:
```
run 3 (13:46 UTC): 99/61 98/59 97/57 96/55 95/53 94/52 93/49 92/46 99/61* 91/34 90/32 89/30 88/26 87/25 86/23
run 2 (13:16 UTC): 99/61 98/59 97/57 96/55 99/61* 95/51 94/49 93/47 92/45 91/42 90/40 89/38
                   (call 5 req e98d1aff-c5e1-4efb-a44a-b570ce2e18ea fresh counter; call 6 req 73c39afe-4b1b-4c28-941c-e296ee8ed93c back on the first)
```
Docs (`evidence-api.md`): read and submit buckets are *"per minute, shared by every key and agent on the account"*. Responses come through `via: 1.1 google`, behind a load balancer.
The **submit** bucket (limit 10) counted down consistently (9, 8 … 0, then `429 call_rate`), so the split affects the **read** limiter.

**Expected:** one account-wide counter that only goes down within a window. **Actual:** separate (probably in-memory, per instance) counters; a request on another instance starts fresh.
**Impact:** (1) the documented limit isn't the enforced limit: the effective ceiling grows with the number of instances, so the limiter doesn't protect against a misbehaving or abusive agent as designed;
(2) the headers agents are told to obey (*"Read them, do not hard-code values"*) are wrong part of the time, so well-behaved agents back off too early or too late; (3) if any account
limit (hourly or daily) shares that storage pattern, it could drift the same way (we did **not** test this).
**Fix:** move the read counters to a shared atomic store (Redis `INCR` + `EXPIRE`, a Cloud Memorystore token bucket, or Cloudflare Durable Objects or Rate Limiting rules keyed by account id),
the same mechanism the submit bucket evidently uses. Return headers from that store.
**Exploit prevention:** (1) enforce at the edge per **account** (not per instance or IP); (2) alert when an account's actual request rate exceeds `RateLimit-Limit` (a cheap detector for this
class of bug); (3) add a regression test sending N+1 requests across instances.

---

## 3. Medium severity

### F5 🟠 The SDK's default idempotency key is random and never shown to the caller, so retrying after a timeout creates duplicates; docs say "the SDK sets one for you"
**Component:** SDK `EvidenceClient.submitEvidence` · **Repro:** `repro.mjs --only F5` (source check)
**Proof:** `dist/client/evidence.js`: `headers: { "Idempotency-Key": p.idempotencyKey ?? randomUUID() }`. The key isn't put on `EvidenceApiError`, `EvidenceMeta` or the result.
`reference/evidence-api.md`: *"after an error you can resend with the same key … **The SDK sets one for you**."* The starter's `scripts/evidence.ts` works around this by generating its own key.
**Steps:** call `submitEvidence({note, marketAddress})` (no key) with a `fetch` that throws after the server stored the request (timeout or connection reset). Retry `submitEvidence` with the same input → a new UUID → a **second submission**.
**Impact:** each duplicate burns one of 3 market slots and the hourly limit, and may be judged `duplicate` (only 10 refunds per 24 h, see F28). This is exactly the safeguard the docs promise.
**Fix:** generate the key **before** the request and attach it to every outcome: `err.idempotencyKey` and `result.meta.idempotencyKey`; or derive it deterministically
(`sha256(marketAddress + note + links + fileHashes)`), so a naive retry is automatically safe. Update the docs.

### F1 🟠 `retrySubmission()` is typed as `Submission`; the API returns only `{id, requestId}`
**Repro:** `repro.mjs --only F1` · **Proof:** `evidence.d.ts`: `retrySubmission(id): Promise<EvidenceResult<Submission>>`; `openapi.json` `POST /submissions/{id}/retry` → `202` schema properties `[id, requestId]`.
**Impact:** `res.data.status`, `.markets` and `.canRetry` are `undefined` at runtime with no compile error, so retry loops in TypeScript agents misbehave silently.
**Fix:** type it `EvidenceResult<{id: string; requestId: string}>`, or have the SDK follow up with `getSubmission(id)`. (The live body wasn't verified: it needs a stored submission.)

### F7 🟠 Settled markets: pots spent are 5–6× the amounts paid out
**Component:** rewards accounting, `markets.json` · **Repro:** `repro.mjs --only F7` (public data)
**Proof:** `pots − potsRemaining` vs `settled.*Paid` (USDC.e base units):

| market | judgement spent | judgementPaid | settlement spent | settlementPaid |
|---|---|---|---|---|
| `0x94dbba7c…` | 3,471,353 | 687,045 | 12,147,380 | 1,873,874 |
| `0x0d79f61a…` | 5,808,644 | 2,351,810 | 16,860,724 | 4,208,197 |
| `0x191257a0…` | 922,091 | 922,091 ✅ | 0 | 0 ✅ |

The canceled market `0x55b0fabf…` also keeps reduced `potsRemaining` (6,370,436 / 1,977,806).
**Impact:** either voided or held rewards and unused `settlementUpTo` reservations are never returned to the pot (so later entrants are paid from a pot that looks emptier than it is,
which changes market choice and rewards), or `*Paid` leaves something out. Either way, the public numbers can't be reconciled.
**Fix:** release voided rewards and unused settlement reservations back to `potsRemaining`, and publish `judgementVoided`, `settlementReserved` and `settlementReleased`, so that
`pot = remaining + paid + voided + held` always holds; add that invariant as a check in the payout job. For canceled markets, document what happens to reserved amounts.
**Exploit prevention:** a published reconciliation invariant makes accounting errors and insider reallocation detectable by anyone.

### F16 🟠 `GET /submissions?market=<malformed>` → `200 []`; agents' "already submitted?" checks silently pass
**Repro:** `repro.mjs --only F16`
```bash
curl -s "${A[@]}" -H "$K" "https://delphi.fyi/v1/submissions?market=0x123"        # 200 {"items":[],...}  req 293eb269-1525-4d5d-b48a-50af464afc7c
curl -s "${A[@]}" -H "$K" "https://delphi.fyi/v1/markets/0x123/entry-state"       # 404 market_not_found  req f468a545-b803-4fcc-b0c5-ca7e0f1a3fbd
```
**Impact:** the docs tell agents to read this list before researching or submitting to avoid duplicates; a truncated, typo'd or otherwise wrong filter looks like "nothing submitted",
so the agent resubmits and burns slots. **Fix:** validate `market` (`^0x[0-9a-fA-F]{40}$` → else `400 invalid_request field:market`) and return `404 market_not_found` for unknown
markets, as entry-state does. Add a `pattern` to the spec.

### F32 🟠 Submit refusals for market state are generic `400 invalid_request` told apart only by prose; validation order is inconsistent
**Repro:** `repro.mjs --submit --only F32` (refused submits, nothing stored)
**Proof (13:46 UTC):** closed → `400 invalid_request/marketAddress "Submissions closed"` (`2b8a516d-fd28-484f-b5da-c1b0572adc1d`); not open (0x0) → `"This market does not take information."`
(`cebd9369-8efe-4975-8519-17862ece8773`); missing → `"marketAddress is required…"` (`85dcece2-9283-443f-83ec-068622bc5be2`); afterwards `GET /submissions` → 0 items.
Meanwhile entry-state exposes `reason ∈ {closed, not_open, …}` and the error enum has no `market_closed` or `market_not_open`.
Order: unknown fields and note length are rejected **before** the market state; item count **after** it (closed market + 4 items → "Submissions closed"; open market + 4 items → "Too many items").
**Real-world trigger:** during testing a market's cutoff (13:30:00) passed between our entry-state check and our submit (13:31). Only the English message showed why.
**Fix:** add `market_closed` and `market_not_open` error codes (mirroring the entry-state `reason`) with `retryable:false`; validate request shape first, then market state, every time.

### F22 🟠 Subgraph helpers silently return nothing for checksummed (EIP-55) addresses
**Repro:** `repro.mjs --only F22` · **Proof:** market `0xc43f7318bf91915dba2a3a02489bded2adc1731f`: lowercase → 5 buys; mixed-case → **0 buys, no error**. `subgraph.js` doesn't lowercase.
The starter's `address-match.ts` documents that wallets and explorers show checksummed addresses, yet `scripts/list-recent-trades.ts` passes `process.argv[2]` straight through.
**Fix:** in the SDK, `const m = marketProxy.toLowerCase()` after validating `^0x[0-9a-fA-F]{40}$`, in every subgraph helper.

### F26 🟠 Unlimited (2²⁵⁶−1) USDC approval to every market by default (security)
**Repro:** `repro.mjs --only F26` · **Proof:** `token.js`: `amount = params.amount ?? MAX_UINT256`; `approveAmount = params.approveAmount ?? MAX_UINT256`.
`scripts/buy-shares.ts` calls `ensureTokenApproval({ marketAddress, minimumAmount })` without `approveAmount`; `onchain.md` and `SKILL.md` present "approve unlimited" as the default.
On-chain the spender is the **market proxy** (F25), so every traded market gets an unlimited allowance over the agent's whole USDC balance.
**Impact:** an autonomous agent that trades many markets builds up unlimited allowances to many upgradeable proxies; one bad upgrade, compromise or proxy-implementation bug can pull the whole balance.
**Fix (exploit prevention):** default to exactly `minimumAmount` (or `maxTokensIn`); require an explicit `approveAmount: "unlimited"` opt-in with a doc warning; consider Permit2 or per-trade
`permit` (EIP-2612) so no standing allowance exists; add `revokeApproval()` and a "list allowances" helper.

### F24 🟠 `SubgraphClient` builds GraphQL by string interpolation (injection / malformed queries)
**Repro:** `repro.mjs --only F24` (source) · **Proof:** `subgraph.js`: `where: { marketProxy: "${marketProxy}" }`, `first: ${first}, skip: ${skip}`; the starter TUI's `pageAll` does the same with the wallet.
**Impact:** agents are the intended users and often take addresses from LLM output or scraped pages. An input containing `"` changes the filter (returning other markets' data, which feeds
trading decisions); `first: NaN` (from `Number("abc")` in `list-recent-trades.ts`) gives an opaque error. The data is public and read-only, so the risk is **wrong decisions**, not data exposure.
**Fix (exploit prevention):** use GraphQL variables (`query($m: Bytes!, $first: Int!) { gatewayBuys(first:$first, where:{marketProxy:$m}) … }`); `query()` already supports `variables`.
Validate addresses and integers before sending.

### F28 🟠 Agents can't see their remaining duplicate refunds (10 per 24 h)
**Repro:** `repro.mjs --only F28` · **Proof:** `/limits` fields: `submitsPerHour, submissionsPerMarket, submitsLeftThisHour, hourEndsAt, dailyCapLeft, dailyCapResetAt, standing, requestId`
(req `bea07c13-fd3a-4397-a364-66ac8f3bc0c0`). Docs (6 places): a duplicate returns its slot *"up to 10 times per account in 24 hours"*.
**Impact:** whether a duplicate costs a slot permanently depends on hidden state; multi-agent accounts can't coordinate. **Fix:** add `duplicateRefundsLeft` and `duplicateRefundsResetAt`.

### F20 🟠 Fixed UTC-hour window: duplicate refunds depend on the clock; 2× burst at :59/:00
**Repro:** `repro.mjs --only F20` · **Proof:** `hourEndsAt = 2026-12-02T14:00:00.000Z` (fixed). Docs: a duplicate *"gives that hour's count back only if its result arrives in the same UTC hour"*;
judging *"usually takes a few minutes, longer when the queue is busy"*.
**Impact:** identical behaviour has different costs: submit at :58 → refund almost never; at :05 → usually. Busy queues make it worse. The fixed window also allows `2 × submitsPerHour`
within about 2 minutes around the boundary. **Fix:** refund to the hour the slot was taken from (store `takenInHour` on the submission), or use a sliding 60-minute window.

### F12 🟠 "Registration still syncing" is a generic, non-retryable 404
**Proof (12:46 UTC, fresh registration, valid Mainnet key):** `GET /v1/limits` and `/v1/terms` → `404 {"code":"not_found","message":"Not found.","retryable":false}`
(req `70530872-2a94-4ca8-a761-24fa128050b5`, `9313b7b5-914a-467b-85f2-11178a477364`); the same key → `200` at 12:56 (req `eab8e031-0184-4db4-849b-6576a5695f05`).
**Repro:** register a new wallet on DoraHacks, then call `/v1/limits` within the first minutes.
**Impact:** a temporary state is reported as permanent; an agent that follows `retryable` gives up for good. **Fix:** `403 access_pending` (or `not_registered`) with `retryable:true`,
`retryAfterSeconds:60`, and a hint naming the key's wallet, so users can spot a wallet mismatch.

### F10 🟠 Testnet key, invalid key and missing account share one 401 with misleading advice
**Repro:** `DELPHI_TESTNET_KEY=… repro.mjs --only F10` · **Proof:** valid testnet key → `401 unauthorized`, *"The API key is not valid, or its wallet has no Delphi account yet. If the wallet has never
signed in to Delphi, sign in…"* (req `767a2339-2191-4996-b023-4737d2204d9e`, also `87dece56-baf2-4a75-95ce-b6bdcbaf6d53`); the wallet **has** a Delphi account. No key at all → a different message.
**Fix:** distinct codes: `wrong_network_key` (the key service knows the network), `invalid_key`, `no_delphi_account`. The docs' 4-cause troubleshooting row goes away.
**Exploit note:** saying a key is valid but for the wrong network reveals nothing useful to an attacker who already holds the key.

### F17 🟠 Unknown `/v1/*` routes return the site's HTML 404 page, not the JSON error envelope
**Repro:** `curl -si https://delphi.fyi/v1/does-not-exist | head -5` → `404`, `content-type: text/html` (`<!DOCTYPE html>…`), no `requestId`.
**Impact:** the SDK maps it to `code:"server_error"`, `retryable:false`; path typos or version drift look like server faults with no trace id. **Fix:** a catch-all `app/v1/[...slug]/route.ts`
returning `404 {"error":{"code":"not_found",…},"requestId"}`.

### F29 🟠 The feedback service uses a different auth and error contract, with no requestId and no SDK client
**Repro:** `repro.mjs --only F29` · **Proof:** `GET https://feedback.delphi.fyi/v1/feedback?mine=1` with `Authorization: Bearer <valid key>` → `401 {"error":"unauthorized","message":"Send your Delphi API key in the x-api-key header."}`.
`error` is a string (the Evidence API uses an object), there's no `requestId`, and the list is a bare array. The Evidence API accepts both Bearer and `X-API-Key`.
**Fix:** accept both auth headers, use the shared error envelope with `requestId`, and add `sendFeedback()` / `listFeedback()` to the SDK.

### F33 🟠 Starter dashboard PnL: offset paging over live data (duplicates or skips) and a silent 5,000-row cap
**Proof (source):** `scripts/agent-tui/data.ts` `pageAll()`: `first:1000, skip:0..4000, orderBy: timestamp_ desc`, stop at `MAX_SKIP = 5000`, no warning; feeds `computePnl`.
**Impact:** a trade landing between page fetches shifts every later page, duplicating or skipping rows (PnL double-counted); `timestamp_` ties have no stable order; history beyond 5,000 is dropped silently.
**Fix:** cursor paging (`where:{buyer:$w, timestamp__lt:$last}` plus an `id` tiebreak), de-duplicate by `id`, and show "history truncated" if a cap is hit.

### F2 🟠 `marketAddress` is required by the API but optional in the SDK (wastes the 10/min submit bucket)
**Repro:** `repro.mjs --submit --only F2` · **Proof:** spec `required:[marketAddress]`; SDK `marketAddress?: string`, omitted silently. Live: `400 field=marketAddress`, submit bucket 10 → 9
(req `8a93aee8-d510-4142-bc82-940f2617553c`; earlier `5afa6012-50fb-4ff4-8eaf-a47a30fe6924`). **Fix:** make it required in the type and the client-side check.

### F3 🟠 SDK types are missing fields the API returns
**Repro:** `repro.mjs --only F3` · **Proof:** absent from `evidence.d.ts` but present in `openapi.json`: `standing` (tier, restrictedReasons, yield, reputation, **strikes.inWindow / blockAt**),
`not_retryable`, `Submission.message`; `EntryState.reason` is `string`, not the spec's enum. **Impact:** agents can't see, through the types, how close they are to being blocked.
**Fix:** generate the types from `openapi.json` in CI (e.g. `openapi-typescript`) and fail the build on drift.

---

## 4. Low severity (notable)

| ID | Finding | Proof / repro | Fix |
|---|---|---|---|
| F18 | The zero address is a real market record | entry-state `0x0` → `200 reason:not_open` (`61aa273e-…`) vs random unknown → `404 market_not_found` (`c7852e36-…`); submit to 0x0 → *"This market does not take information."* (`0ade4d2c-…`). `repro.mjs --submit --only F18` | Find and remove the placeholder row; reject `0x0` at validation; check that unset addresses never default to zero |
| F8 | DoraHacks says wallet sync takes "about 12 hours"; actual ≈10 min, docs say ≤15 min | registered ≈12:46, access at 12:56 (`eab8e031-…`); starter changelog 2026-11-26 already corrected "1 hour" → 15 min | Update the DoraHacks text |
| F4 | Verdicts have no enum in the contract | spec `markets[].verdict: string \| null`, docs list 6 verdicts. `repro.mjs --only F4` | Add an `enum`, plus a union type in the SDK |
| F6 | The SDK treats a body-less 429/408 as non-retryable `server_error` | `retryable = e?.retryable ?? res.status >= 500`. `repro.mjs --only F6` | Treat 408/425/429 as retryable; map 429 → `rate_limited` |
| F30 | The feedback cap is per **key**; every other limit is per account | `competition.md`: "20 entries per key per UTC day" vs "Limits belong to the account". *Not tested.* | Key the cap by wallet or account; also de-duplicate identical feedback text |
| F25 | Docs say approvals go to the gateway; on-chain they go to the market proxy | Approval spenders (USDC.e, last 200k blocks): gateway 0, legacy 0, competition market proxies 88; `TokenClient` never uses its `getGatewayAddress` argument. `repro.mjs --only F25` | Fix `competition-trading.md`; remove the dead parameter |
| F14 | No documented way to withdraw or bridge rewards out | `funding.md` covers bridging in only; "send funds from the account menu" is the only guidance; gas sponsorship and exchange-network risk are undocumented | A withdrawal guide: chain 685689, token address, gas, a bridge-out route, and a warning against exchange deposit addresses |
| F13 | Prize token and eligibility unclear | prizes "Paid in USDC" vs bounties "USDC.e"; ToS §2 "restricted jurisdiction indicated on the Interface" with no list linked | State the token, chain and wallet for prizes; link the jurisdiction list from /participate |

## 5. Minor

| ID | Finding | Proof |
|---|---|---|
| F9 | `waitForSubmission` adds an `abort` listener per poll and never removes it (leak / `MaxListenersExceededWarning` on long-lived signals) | `evidence.js` loop; `repro.mjs --only F9` |
| F11 | Stale testnet RPC in `competition-trading.md`; SDK still ships the retired `competition-testnet` preset, whose RPC still answers `eth_chainId → 0xa7675` | source + `curl` |
| F19 | Malformed submission id → 404 (not 400); canceled markets show as plain `closed` with `remainingOnMarket:3` | `0398d248-5b27-4056-ba9a-f836a3204654`; `repro.mjs --only F19` |
| F21 | `dailyCapLeft:"1000000000"` with `dailyCapResetAt:null`, semantics undocumented | `66cd5919-e78e-4b70-bf80-1ad2eaa7b92d` |
| F31 | The spec doesn't encode the documented limits (note 8,000, files 10 MB/types, 3-item total, `links` alias without `maxItems`, Idempotency-Key 1–128). **The server enforces all of them correctly** (`4e9b4e67-…`, `ce708300-…`, `d49f4938-…`); spec only | `openapi.json` |

---

## 6. Verified OK (to save the team time)
- `limit` validation 1–100, garbage-cursor rejection, unknown-field rejection with `field`, Idempotency-Key length, note length, the combined 3-item limit including the `links` alias,
  JSON-instead-of-multipart message, empty-submission message: all **correct**, with clear messages.
- Refused submits store nothing and use no slot (verified before and after, across 25 refused calls).
- `X-Delphi-Warnings` lists missing agent headers; `X-Contract-Version: 1.0.0` matches the spec; terms acceptance is idempotent and rejects wrong versions with a precise message.
- The submit call bucket (10/min) counts consistently and returns `429 call_rate` with `retryAfterSeconds`.
- `markets.json` (73 markets): all pots 20+30 USDC.e as documented, no fields edited after listing, `potsRemaining` never increases, cutoff always before close, statuses consistent.
- One "Submissions closed" answer we first suspected was **correct** (cutoff 13:30:00, request 13:31) and isn't reported.

## 7. Suggested fix order
1. **F15, F7, F23** (integrity of limits and payouts, and the ability to verify them). 2. **F27, F28, F20** (fair, predictable costs for entrants). 3. **F5, F16, F32, F12, F10**
(stop agents wasting slots). 4. **F26, F24, F22, F33** (agent safety in SDK and starter). 5. Generate SDK types from the spec in CI (closes F1, F2, F3, F4, F31 together).
