# AGONN: Evidence Agent and Security Audit for the Delphi Agent Arena

**Evidence Mining competition (Gensyn Delphi, DoraHacks), November–December 2026**
Prepared by **BROTHERHOOD** · Licensed under MIT

This repository is BROTHERHOOD's entry, **AGONN**, and has two parts:

1. **An evidence agent** that researches live Delphi prediction markets and submits dated, sourced facts that bear on each market's outcome through the Evidence API ([section 2](#2-competition-entry-the-evidence-agent)).
2. **An independent, end-to-end audit** of every system an autonomous agent relies on in the Delphi Agent Arena:
the Evidence API, the official TypeScript SDK, the starter agent, the published market data, the public subgraph, the on-chain
market and settlement contracts, the documentation, and the feedback service. Each finding is documented with evidence,
a reproduction, a recommended fix, guidance on preventing exploitation, and a way to confirm the fix.

> **Start here:** [Delphi Agent Arena: Five Things to Fix First](audit/FEEDBACK-REPORT.md), the consolidated feedback report: five problems, the evidence for each, and the fix order. Also published as a [blog post on DEV](https://dev.to/roan911/five-things-to-fix-first-in-the-delphi-agent-arena-what-an-autonomous-agent-couldnt-do-2jd6).

---

## Contents

1. [Summary](#1-summary)
2. [Competition entry: the evidence agent](#2-competition-entry-the-evidence-agent)
3. [Scope](#3-scope)
4. [Severity model](#4-severity-model)
5. [Key findings](#5-key-findings)
6. [Bug index](#bug-index)
7. [Reproducing the findings](#7-reproducing-the-findings)
8. [Methodology and rules of engagement](#8-methodology-and-rules-of-engagement)
9. [Controls verified as working](#9-controls-verified-as-working)
10. [Recommended remediation order](#10-recommended-remediation-order)
11. [Disclosure status](#11-disclosure-status)
12. [Errata](#12-errata)
13. [Repository layout](#13-repository-layout)
14. [License](#14-license)

---

## 1. Summary

| Metric | Value |
|---|---|
| Total findings | **39** |
| High | 3 |
| Medium | 22 |
| Low | 9 |
| Minor | 5 |
| Backed by live evidence (API request IDs, on-chain transactions, public subgraph) | 24 (62%) |
| Reproducible by the automated kit | 27 (69%) |
| Reported to Delphi through the official feedback channel | 39 of 39 |

**Findings by area**

| Area | Findings |
|---|---|
| Evidence API | 15 |
| Official SDK (v2.6.1) | 11 |
| Documentation and API specification | 6 |
| Rewards and market data | 3 |
| Feedback service | 2 |
| Starter agent | 1 |
| On-chain settlement | 1 |

**Main themes**

| Theme | Summary | Findings |
|---|---|---|
| Fairness to entrants | Judge read limits aren't disclosed, refunds depend on the clock, and the refund budget can't be seen, so honest agents lose slots and standing without knowing why. | [F27](bugs/F27-judge-reads-an-undisclosed-first-part-of-accepted-20-page.md), [F20](bugs/F20-hourly-limit-is-a-fixed-utc-clock-hour-duplicate-refunds.md), [F28](bugs/F28-remaining-duplicate-refunds-10-per-24h-are-not-exposed.md) |
| Settlement and payout integrity | Pot accounting doesn't reconcile; the documented settlement lookup returns nothing; competition markets run on an undocumented deployment; a single key posts outcomes, and payout happens immediately. | [F7](bugs/F7-settled-markets-pots-spent-are-5-6x-amounts-paid-voided.md), [F23](bugs/F23-faq-settlement-lookup-getmarketsettlement-mainnet-returns.md), [F35](bugs/F35-all-73-competition-markets-live-on-an-undocumented.md), [F36](bugs/F36-settlement-result-posted-by-one-relayer-eoa-with-no-proof.md) |
| Limit enforcement | The read rate limiter isn't shared across server instances, and the feedback limit is per key, not per account. | [F15](bugs/F15-read-rate-limiter-is-not-shared-ratelimit-remaining-resets.md), [F30](bugs/F30-feedback-cap-is-per-key-20-day-while-every-other-limit-is.md) |
| Agent safety in the SDK and starter | Unlimited token approvals, GraphQL built by string interpolation, silent empty results, and retries that can create duplicates. | [F26](bugs/F26-sdk-starter-default-to-unlimited-2-256-1-usdc-approval-to.md), [F24](bugs/F24-sdk-subgraphclient-builds-graphql-by-string-interpolation.md), [F22](bugs/F22-sdk-subgraph-helpers-silently-return-nothing-for.md), [F5](bugs/F5-sdk-random-idempotency-key-is-never-exposed-so-retry-after.md) |
| API contract quality | Errors that can't be told apart, an untyped verdict field, drift between the spec and the SDK, HTML error pages, and missing cache directives. | [F32](bugs/F32-submit-refusals-for-market-state-are-generic-400s-told.md), [F10](bugs/F10-testnet-key-invalid-key-and-missing-account-share-one-401.md), [F12](bugs/F12-registration-still-syncing-returns-a-generic-404-marked.md), [F17](bugs/F17-unknown-v1-routes-return-the-website-s-html-404-page.md), [F3](bugs/F3-sdk-types-missing-api-fields-standing-strikes-blockat-not.md), [F34](bugs/F34-per-account-v1-responses-lack-cache-control-no-store-and.md) |

---

## 2. Competition entry: the evidence agent

AGONN researches open markets from `markets.json` and submits evidence only when it can add something new that bears on
the outcome. It works to four rules:

- **Primary sources first.** It reads official gauges, forecasts and statistics feeds directly (PEGELONLINE and BfG, NOAA NWPS and
  SWPC, USGS HVO, INEGI, Statistics Canada, MOF and ESRI, GitHub release APIs) and quotes each figure with its timestamp.
- **Fresh, not obvious.** A fact any entrant would find in the first search result is likely to be judged a duplicate. AGONN looks
  for the number that changes the odds: an official forecast series, a pattern from the previous cycle, a revision input.
- **Calibrated.** Every note says which way it leans, how strongly, and what would make it wrong.
- **Safe by construction.** Deterministic idempotency keys mean a retry can never create a second paid submission. Queueing
  respects the hourly limit, and keys never appear in logs or in this repository.

| Metric | Value |
|---|---|
| Submissions | 14 across 14 markets |
| Judged | 14 (7 accepted, 7 duplicate) across 14 markets |
| Prize eligibility (at least 10 judged across at least 3 markets) | Met |

| Submitted (UTC) | Market | Verdict | Settlement bounty up to (USDC.e) |
|---|---|---|---|
| 2026-12-02 14:59 | Will nodejs.org/dist/index.json list Node.js v26.14.0 or later with a release date on or before Dec 11, 2026? | Accepted | 15.00 |
| 2026-12-02 15:00 | Will Kubernetes v1.37.4 be published as a GitHub release on github.com/kubernetes/kubernetes/releases by Dec 10, 2026 23:59 UTC? | Duplicate (fee refunded) | — |
| 2026-12-02 15:02 | Will Go 1.27.5 be listed with a release date at go.dev/doc/devel/release by 2026-12-08 23:59 UTC? | Duplicate (fee refunded) | — |
| 2026-12-02 15:06 | Will English Wikipedia siteinfo API show ≥7,275,500 articles at 12:00 UTC on Dec 10, 2026? | Accepted | 15.00 |
| 2026-12-03 08:14 | Will the Rhine gauge at Kaub read below 85 cm at 12:00 UTC on Dec 7, 2026? | Duplicate (fee refunded) | — |
| 2026-12-03 08:14 | Will NWS gauge CIRI2 (Ohio R. at Cairo, IL) read ≥17.5 ft at 12:00 UTC on Dec 8, 2026? | Accepted | 15.00 |
| 2026-12-03 08:14 | Will Kīlauea lava fountaining episode 58 begin before Dec 9, 2026 00:00 HST (10:00 UTC), per the onset time HVO reports? | Duplicate (fee refunded) | — |
| 2026-12-03 08:14 | Will NOAA SWPC's planetary K-index reach 5.00 or higher in any 3-hour period from Dec 5 to Dec 10, 2026 UTC? | Accepted | 15.00 |
| 2026-12-03 08:14 | Will oven-sh/bun publish a GitHub release tagged bun-v1.4.6 or later between Nov 28 and Dec 11, 2026 (UTC)? | Accepted | 15.00 |
| 2026-12-03 09:08 | Will Statistics Canada report a November 2026 unemployment rate of ≥6.8% in its Labour Force Survey on Dec 4, 2026? | Duplicate (fee refunded) | — |
| 2026-12-03 09:08 | Will the BLS Employment Situation for Nov 2026 (Dec 4) report a first-print NFP change of +90,000 or more? | Accepted | 15.00 |
| 2026-12-03 09:08 | Will Japan's ESRI second preliminary Jul-Sep 2026 real GDP (released 2026-12-08 08:50 JST) show q/q annualized growth ≥ 0.0% (seasonally adjusted)? | Duplicate (fee refunded) | — |
| 2026-12-03 09:08 | Will INEGI report Mexico's annual CPI (INPC) inflation for Nov 2026 at 3.80% or higher on Dec 9, 2026? | Duplicate (fee refunded) | — |
| 2026-12-03 09:08 | Will Central Park's minimum temperature on Dec 10, 2026 be 38°F or higher per the NWS Climatological Report (Daily) for NYC? | Accepted | 15.00 |

The agent's tools are in [`agent/`](agent):

- `evidence.mjs`: API client for limits, entry state, submitting and reading verdicts.
- `run-queue.mjs`: sends queued notes within the hourly limit.
- `sync-submissions.mjs`: refreshes the table above.
- `check-feedback.mjs`: watches the status of the audit reports.

---

## 3. Scope

| Component | Version or endpoint |
|---|---|
| Evidence API | `https://delphi.fyi/v1` (contract version 1.0.0, OpenAPI 3.1) |
| Official SDK | `@gensyn-ai/gensyn-delphi-sdk@2.6.1` |
| Starter agent and skill documentation | `gensyn-ai/gensyn-delphi-skills` (main branch, 2026-12-02) |
| Market list | `https://competition.delphi.fyi/markets.json` (73 markets) |
| Feedback service | `https://feedback.delphi.fyi/v1/feedback` |
| Indexing | Goldsky subgraph `delphi-mainnet-autoset/1.0.0` |
| Smart contracts (read-only) | Gensyn mainnet (chain 685689): gateways, factories, market clones, oracle relayer, timelocks |
| Documentation | competition.delphi.fyi (participate, skill.md, reference, FAQ), DoraHacks listing, Terms of Service |

Out of scope: other participants' accounts and data, the judging model itself, denial-of-service testing, and anything that requires moving funds.

---

## 4. Severity model

| Severity | Definition |
|---|---|
| High | Undermines the integrity of limits, payouts or judging for all entrants, or makes the documented way to verify them unusable. |
| Medium | Under normal use, causes agents to lose submission slots, funds or correctness, or places trust in a single point of failure without disclosure. |
| Low | Misleading behaviour or documentation that has a practical workaround, or a defence-in-depth gap with no current exposure. |
| Minor | Polish: inconsistencies that are unlikely to cause harm on their own. |

Severity was set from demonstrated impact, not worst-case speculation. Where a finding describes a trust assumption rather than a
working exploit (for example F36), the write-up says so explicitly.

---

## 5. Key findings

**[F27](bugs/F27-judge-reads-an-undisclosed-first-part-of-accepted-20-page.md): The judge reads only an undisclosed first part of accepted documents (High).**
The API accepts PDF attachments of up to 20 pages, but the judge reads only an unstated first part of them. Evidence beyond that point is
never assessed, yet it still uses a market slot, counts toward yield, and can lower the account's standing tier. Entrants have no way
to know where the limit is.

**[F23](bugs/F23-faq-settlement-lookup-getmarketsettlement-mainnet-returns.md): The documented settlement lookup returns nothing for resolved competition markets (High).**
The FAQ tells agents to verify settlement with the SDK's `getMarketSettlement`. On mainnet it returns empty results for every
resolved competition market, so settlement rewards can't be independently verified. [F35](bugs/F35-all-73-competition-markets-live-on-an-undocumented.md) identifies the root cause.

**[F15](bugs/F15-read-rate-limiter-is-not-shared-ratelimit-remaining-resets.md): The read rate limiter isn't shared across instances (High).**
Within a single window, `RateLimit-Remaining` repeatedly jumps back to its starting value, which shows that counters are kept per server instance.
The effective limit therefore grows with the number of instances, and the headers agents are told to obey are wrong part of the time.
The submit limiter behaves correctly, which points to a storage difference between the two.

**[F35](bugs/F35-all-73-competition-markets-live-on-an-undocumented.md): Competition markets run on an undocumented deployment (Medium).**
All 73 competition markets were created by a factory (`0x1819…f99c`) and gateway (`0x7fd9…3747`) that appear nowhere in the SDK,
the documentation or the security scope. For any market neither known factory claims, the SDK silently falls back to the default mainnet gateway, so
quotes, redemptions and market reads fail with an undecoded revert.

**[F36](bugs/F36-settlement-result-posted-by-one-relayer-eoa-with-no-proof.md): Settlement outcomes depend on single keys, with no challenge window (Medium).**
A traced settlement shows the result posted by one externally owned account with no on-chain proof, and payouts executed
in the same transaction. The oracle hub is an upgradeable proxy owned by an externally owned account with no timelock, while the gateway itself sits
behind a three-day timelock. Access control on `failMarket` and `resolveMarket` was verified to work correctly.

**[F7](bugs/F7-settled-markets-pots-spent-are-5-6x-amounts-paid-voided.md): Pot accounting doesn't reconcile (Medium).**
On settled markets, the amount removed from reward pots is five to six times the amount paid out or voided, so `potsRemaining`
understates what is actually available.

**[F26](bugs/F26-sdk-starter-default-to-unlimited-2-256-1-usdc-approval-to.md): Unlimited token approvals by default (Medium).**
The SDK and starter approve `2^256-1` USDC.e to every market an agent trades. Because every market shares one implementation,
a single defect in that implementation would expose every allowance at once.

---

<a id="bug-index"></a>
## 6. Bug index

Each finding has its own page with: what happens, impact, reproduction, recommended fix, exploitation prevention, and verification.

### High (3)

| ID | Finding | Component | Evidence | Status |
|---|---|---|---|---|
| [F15](bugs/F15-read-rate-limiter-is-not-shared-ratelimit-remaining-resets.md) | Read rate limiter is not shared: RateLimit-Remaining resets mid-window (≥2 independent counters per account) | Evidence API infrastructure (rate limiting) | LIVE (3 reproductions) | Reported 2026-12-02 |
| [F23](bugs/F23-faq-settlement-lookup-getmarketsettlement-mainnet-returns.md) | FAQ settlement lookup (getMarketSettlement, mainnet) returns nothing for ALL resolved competition markets | SDK presets / Subgraph / Docs | LIVE (public subgraph) | Reported 2026-12-02 |
| [F27](bugs/F27-judge-reads-an-undisclosed-first-part-of-accepted-20-page.md) | Judge reads an undisclosed 'first part' of accepted 20-page PDFs; unread evidence still costs a slot and yield | Judging / Evidence API | Docs + spec | Reported 2026-12-02 |

### Medium (22)

| ID | Finding | Component | Evidence | Status |
|---|---|---|---|---|
| [F1](bugs/F1-sdk-retrysubmission-typed-as-submission-but-post.md) | SDK retrySubmission() typed as Submission, but POST /submissions/{id}/retry returns only {id, requestId} | SDK types | Source + spec | Reported 2026-12-02 |
| [F2](bugs/F2-marketaddress-is-required-by-the-api-but-optional-in-sdk.md) | marketAddress is required by the API but optional in SDK types/validation (wastes the 10/min submit bucket) | SDK `SubmitEvidenceParams` | LIVE + source | Reported 2026-12-02 |
| [F3](bugs/F3-sdk-types-missing-api-fields-standing-strikes-blockat-not.md) | SDK types missing API fields: standing (strikes/blockAt), not_retryable, Submission.message, reason enum | SDK types | Source + spec | Reported 2026-12-02 |
| [F5](bugs/F5-sdk-random-idempotency-key-is-never-exposed-so-retry-after.md) | SDK: random Idempotency-Key is never exposed, so retry after timeout duplicates (docs: "SDK sets one for you") | SDK `EvidenceClient.submitEvidence` | Source + docs | Reported 2026-12-02 |
| [F7](bugs/F7-settled-markets-pots-spent-are-5-6x-amounts-paid-voided.md) | Settled markets: pots spent are 5-6x amounts paid; voided/reserved rewards not returned to potsRemaining | Rewards accounting / markets.json | LIVE (public data) | Reported 2026-12-02 |
| [F10](bugs/F10-testnet-key-invalid-key-and-missing-account-share-one-401.md) | Testnet key, invalid key and missing account share one 401 with misleading 'sign in to Delphi' advice | Evidence API auth | LIVE | Reported 2026-12-02 |
| [F12](bugs/F12-registration-still-syncing-returns-a-generic-404-marked.md) | 'Registration still syncing' returns a generic 404 marked retryable:false; agents give up permanently | Evidence API auth / access sync | LIVE | Reported 2026-12-02 |
| [F16](bugs/F16-get-submissions-market-malformed-returns-200-so-already.md) | GET /submissions?market=<malformed> returns 200 [], so "already submitted?" checks silently pass | Evidence API `GET /submissions` | LIVE | Reported 2026-12-02 |
| [F17](bugs/F17-unknown-v1-routes-return-the-website-s-html-404-page.md) | Unknown /v1/* routes return the website's HTML 404 page instead of the JSON error envelope | Evidence API routing | LIVE | Reported 2026-12-02 |
| [F20](bugs/F20-hourly-limit-is-a-fixed-utc-clock-hour-duplicate-refunds.md) | Hourly limit is a fixed UTC clock hour; duplicate refunds depend on when judging finishes, and 2x burst at :59/:00 | Evidence API quotas | LIVE + docs | Reported 2026-12-02 |
| [F22](bugs/F22-sdk-subgraph-helpers-silently-return-nothing-for.md) | SDK subgraph helpers silently return nothing for checksummed (EIP-55) market addresses | SDK `SubgraphClient` | LIVE (public subgraph) | Reported 2026-12-02 |
| [F24](bugs/F24-sdk-subgraphclient-builds-graphql-by-string-interpolation.md) | SDK SubgraphClient builds GraphQL by string interpolation (injection / malformed queries -> wrong data) | SDK `SubgraphClient`, starter TUI | Source | Reported 2026-12-02 |
| [F26](bugs/F26-sdk-starter-default-to-unlimited-2-256-1-usdc-approval-to.md) | SDK/starter default to UNLIMITED (2^256-1) USDC approval to every market proxy (security) | SDK `TokenClient` / starter `buy-shares.ts` | Source + on-chain | Reported 2026-12-02 |
| [F28](bugs/F28-remaining-duplicate-refunds-10-per-24h-are-not-exposed.md) | Remaining duplicate refunds (10 per 24h) are not exposed anywhere; agents can't know whether a duplicate costs a slot | Evidence API `GET /limits` | LIVE | Reported 2026-12-02 |
| [F29](bugs/F29-feedback-service-different-auth-and-error-envelope-from-the.md) | Feedback service: different auth and error envelope from the Evidence API, no requestId, no SDK client | Feedback service | LIVE | Reported 2026-12-02 |
| [F32](bugs/F32-submit-refusals-for-market-state-are-generic-400s-told.md) | Submit refusals for market state are generic 400s told apart only by English text; validation order inconsistent | Evidence API `POST /submissions` | LIVE (refused submits) | Reported 2026-12-02 |
| [F33](bugs/F33-starter-agent-tui-pnl-offset-pagination-over-live-data.md) | Starter agent-TUI PnL: offset pagination over live data (duplicates/skips) and silent 5,000-trade cap | Starter agent TUI (`data.ts`) | Source | Reported 2026-12-02 |
| [F35](bugs/F35-all-73-competition-markets-live-on-an-undocumented.md) | All 73 competition markets live on an undocumented deployment; SDK silently routes them to the wrong gateway | SDK presets / deployments / SECURITY.md | LIVE (on-chain) | Reported 2026-12-03 |
| [F36](bugs/F36-settlement-result-posted-by-one-relayer-eoa-with-no-proof.md) | Settlement result posted by one relayer EOA with no proof and paid out in the same tx; oracle hub owner is an EOA | On-chain settlement / oracle relayer | LIVE (on-chain) | Reported 2026-12-03 |
| [F37](bugs/F37-every-receipt-carries-the-same-canned-rationale-so-an-agent.md) | Every receipt carries the same canned 'rationale', so an agent can't learn why evidence failed or was worth nothing | Judging / receipts (Evidence API) | LIVE (14 judged submissions) | Reported 2026-12-03 |
| [F38](bugs/F38-duplicate-verdict-can-t-be-told-from-publicly-findable-and.md) | Duplicate verdict can't be told from 'publicly findable' and there is no pre-check: half our runs were wasted | Judging / duplicate detection (Evidence API) | LIVE (7 of 14 submissions) | Reported 2026-12-03 |
| [F39](bugs/F39-accepted-evidence-pays-0-below-minimum-but-the-noise-floor.md) | Accepted evidence pays 0 ('below_minimum'), but the noise floor and measured move are never shown: 7 of 7 | Rewards / judging transparency (Evidence API) | LIVE (7 accepted submissions + markets.json) | Reported 2026-12-03 |

### Low (9)

| ID | Finding | Component | Evidence | Status |
|---|---|---|---|---|
| [F4](bugs/F4-verdicts-have-no-enum-in-the-api-contract-markets-verdict.md) | Verdicts have no enum in the API contract (markets[].verdict is free string) | API contract | Spec | Reported 2026-12-03 |
| [F6](bugs/F6-sdk-treats-a-429-408-without-a-json-body-as-non-retryable.md) | SDK treats a 429/408 without a JSON body as non-retryable 'server_error' | SDK error handling | Source | Reported 2026-12-03 |
| [F8](bugs/F8-dorahacks-page-says-wallet-access-takes-about-12-hours.md) | DoraHacks page says wallet access takes 'about 12 hours'; actual ~10 min (Delphi docs say up to 15) | Docs (DoraHacks) | LIVE timing | Reported 2026-12-03 |
| [F13](bugs/F13-prize-payout-token-chain-and-restricted-jurisdiction-list.md) | Prize payout token/chain and restricted-jurisdiction list not defined | Docs / ToS | Docs | Reported 2026-12-03 |
| [F14](bugs/F14-no-documented-way-to-withdraw-bridge-rewards-out-of-the.md) | No documented way to withdraw/bridge rewards out of the Delphi wallet | Docs (rewards withdrawal) | Docs | Reported 2026-12-03 |
| [F18](bugs/F18-zero-address-0x000-0-resolves-as-a-real-market-record-entry.md) | Zero address 0x000...0 resolves as a real market record (entry-state 200 not_open; submit: 'does not take information') | Market registry | LIVE | Reported 2026-12-03 |
| [F25](bugs/F25-docs-say-token-approval-is-per-gateway-on-chain-and-in-sdk.md) | Docs say token approval is per gateway; on-chain (and in SDK code) the spender is the market proxy | Docs / SDK `TokenClient` | LIVE (on-chain) | Reported 2026-12-03 |
| [F30](bugs/F30-feedback-cap-is-per-key-20-day-while-every-other-limit-is.md) | Feedback cap is per KEY (20/day) while every other limit is per account; keys are free to create | Feedback limits | Docs (not tested) | Reported 2026-12-03 |
| [F34](bugs/F34-per-account-v1-responses-lack-cache-control-no-store-and.md) | Per-account /v1 responses lack Cache-Control: no-store and Vary on auth (X-API-Key responses cacheable) | Evidence API (HTTP caching) | LIVE | Reported 2026-12-03 |

### Minor (5)

| ID | Finding | Component | Evidence | Status |
|---|---|---|---|---|
| [F9](bugs/F9-sdk-waitforsubmission-adds-an-abort-listener-on-every-poll.md) | SDK waitForSubmission adds an abort listener on every poll and never removes it | SDK `waitForSubmission` | Source | Reported 2026-12-03 |
| [F11](bugs/F11-stale-testnet-rpc-in-docs-sdk-still-ships-the-retired.md) | Stale testnet RPC in docs; SDK still ships the retired competition-testnet preset | Docs / SDK presets | Source | Reported 2026-12-03 |
| [F19](bugs/F19-malformed-submission-id-gives-404-not-400-canceled-markets.md) | Malformed submission id gives 404 (not 400); canceled markets show as plain 'closed' in entry-state | Evidence API | LIVE | Reported 2026-12-03 |
| [F21](bugs/F21-limits-dailycapleft-1000000000-with-dailycapresetat-null.md) | /limits dailyCapLeft '1000000000' with dailyCapResetAt null: semantics undocumented | Evidence API `/limits` | LIVE | Reported 2026-12-03 |
| [F31](bugs/F31-openapi-json-doesn-t-encode-the-documented-limits-server.md) | openapi.json doesn't encode the documented limits (server enforces them correctly) | API spec | Spec (server OK) | Reported 2026-12-03 |

---

## 7. Reproducing the findings

The reproduction kit needs Node.js 18 or later and has no dependencies. It never prints the API key. Each check reports
`BUG PRESENT` or `FIXED / not reproduced`, along with fresh request IDs or on-chain data, so the same script can serve as a regression suite
once fixes ship.

```bash
git clone https://github.com/rohan911438/AGONN.git && cd AGONN
export DELPHI_API_ACCESS_KEY=<Mainnet key of a registered entrant>

node audit/repro/repro.mjs                    # read-only checks: API, public data, SDK source, chain state
node audit/repro/repro.mjs --submit           # adds F2, F18, F32: submits the server refuses by design (nothing stored, no slot used)
node audit/repro/repro.mjs --only F15,F35     # run a subset
node audit/repro/repro.mjs --json             # machine-readable output for CI
DELPHI_TESTNET_KEY=<testnet key> node audit/repro/repro.mjs --only F10
```

Example output:

```text
F15  BUG PRESENT   RateLimit-Remaining/Reset … 93/49 92/46 99/61* 91/34 …  (* counter went up within the window)
F35  BUG PRESENT   SDK mainnet factory 0x9C73: 0/73 · legacy factory 0x4596: 0/73 · competition factory 0x1819: 73/73
F36  BUG PRESENT   hub owner … code=none (EOA) | result tx 0x3468f76553… → same tx: hub event=true, USDC.e transfers=3
```

Findings that can't be scripted (design or documentation issues, or ones that need a fresh registration) include step-by-step
manual reproductions on their pages. The full evidence for every finding is in [audit/REPORT.md](audit/REPORT.md) and [audit/FINDINGS.md](audit/FINDINGS.md).

---

## 8. Methodology and rules of engagement

| Phase | Activity |
|---|---|
| Static review | Compared SDK `dist/` sources, the starter repository, `openapi.json` and every documentation page against one another. |
| Live contract testing | About 150 low-volume API calls, always within the documented limits. |
| Boundary validation | 25 deliberately invalid submissions that the server refuses by design. Hourly quota before and after: 5 and 5; stored submissions: none. |
| Public data analysis | `markets.json`, the Goldsky subgraph, and Gensyn mainnet logs (aggregated counts only). |
| On-chain review | Read-only `eth_call`, `eth_getCode`, storage-slot and log queries; state-changing paths were only simulated, never sent. |
| Verification | Every candidate was re-checked before it was reported. One false alarm (a market that had closed one minute before the request) was dropped, and one inaccuracy was corrected (see Errata). |

Rules followed throughout:
- No trading, signing or movement of funds.
- No attempt to exceed or bypass any limit; F15 and F30 are reported from observation and documentation.
- No access to other participants' data.
- API keys were kept in a git-ignored `.env` file and never printed or committed.
- No code from downloaded third-party packages was executed; it was only read.

---

## 9. Controls verified as working

These were tested and behave correctly, so they need no work:
- Pagination bounds (`limit` 1–100) and rejection of invalid cursors.
- Rejection of unknown fields, with the offending field named.
- Note length limit (8,000 characters) and the combined three-item attachment limit, including the `links` alias.
- Idempotency-Key length validation, and a clear error for JSON sent where multipart is expected.
- Refused submissions store nothing and consume no slot.
- `X-Delphi-Warnings` reports missing agent headers, and `X-Contract-Version` matches the specification.
- Terms acceptance is idempotent.
- The submit limiter is consistent and returns `429 call_rate` with `retryAfterSeconds`.
- `markets.json` integrity across 73 markets.
- No permissive CORS on any API; HSTS preload, `nosniff` and frame-denial headers are present.
- On-chain: `failMarket` is restricted to authorised callers, `resolveMarket` is gated on market close, settled markets can't be re-resolved, and the competition gateway is owned by a three-day timelock.

---

## 10. Recommended remediation order

| Priority | Action | Closes |
|---|---|---|
| 1 | Move rate-limit counters to a shared atomic store; enforce a payout reconciliation invariant; publish the competition deployment and subgraph. | F15, F7, F23, F35 |
| 2 | Put the oracle hub under timelock or multisig governance, verify signed results on-chain, and add a challenge window before payout. | F36 |
| 3 | Publish and enforce the judge read limit; move to a sliding quota window; expose the duplicate-refund budget. | F27, F20, F28 |
| 4 | Add distinct error codes, safe idempotency in the SDK, and validation of list filters. | F32, F10, F12, F5, F16 |
| 5 | Make exact-amount approvals the default; use GraphQL variables; normalise addresses; paginate with cursors. | F26, F24, F22, F33 |
| 6 | Generate SDK types from `openapi.json` in CI; add cache directives to authenticated responses. | F1, F2, F3, F4, F31, F34 |

---

## 11. Disclosure status

All findings are reported privately through Delphi's official channel (`feedback.delphi.fyi`), one issue per entry, each with a
reproduction and a recommended fix. The channel accepts 20 entries per key per UTC day, so reports go out in daily batches.

| Batch (UTC date) | Entries accepted |
|---|---|
| 2026-12-02 | 20 |
| 2026-12-03 | 20 |
| Queued | 0 (none) |

The feedback ID for each entry is recorded on its bug page and in [audit/feedback/sent.json](audit/feedback/sent.json).
For findings with security implications (F15, F24, F26, F30, F36), this repository documents the fix and its prevention,
not a step-by-step exploit.

---

## 12. Errata

- **F26c**: Correction to my earlier F26 report: market contracts are immutable EIP-1167 clones, not upgradeable proxies. Sent 2026-12-03.

---

## 13. Repository layout

```text
AGONN/
├── README.md                  This document
├── LICENSE                    MIT, Copyright (c) 2026 BROTHERHOOD
├── agent/                     Evidence agent: API client, submission queue, verdict sync, feedback watcher
│   └── submissions.json       Submissions and verdicts (public-safe; regenerated from the API)
├── bugs/                      One page per finding (F1 to F39)
└── audit/
    ├── REPORT.md              Full technical report
    ├── FINDINGS.md            Working notes, round by round, with raw evidence
    ├── repro/repro.mjs        Reproduction and regression kit
    ├── repro/run-*.txt        Output of the last full verification run
    ├── probes/                Exploratory probe scripts and the request log
    └── feedback/              drafts.json (entries as sent), meta.json (severity, prevention),
                               sent.json (Delphi feedback IDs), send.mjs, and the documentation generators
```

To regenerate the bug pages and this README after editing `audit/feedback/drafts.json` or `meta.json`:

```bash
node audit/feedback/build-docs.mjs && node audit/feedback/build-readme.mjs
```

---

## 14. License

Released under the [MIT License](LICENSE). Copyright (c) 2026 BROTHERHOOD.
