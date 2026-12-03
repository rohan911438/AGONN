// Builds README.md from index.json + meta.json + sent.json + drafts.json, so counts, links and report status never drift.
// Usage: node audit/feedback/build-docs.mjs && node audit/feedback/build-readme.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const rd = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const idx = rd("index.json"), meta = rd("meta.json"), drafts = rd("drafts.json");
const sent = existsSync(new URL("sent.json", import.meta.url)) ? rd("sent.json") : {};

const order = ["High", "Medium", "Low", "Minor"];
const sev = Object.fromEntries(order.map((s) => [s, idx.filter((b) => b.sev === s).length]));
const total = idx.length, reported = idx.filter((b) => sent[b.id]).length;
const live = idx.filter((b) => /LIVE/.test(b.ev)).length;
const auto = idx.filter((b) => meta[b.id]?.auto).length;
const link = (id) => `bugs/${idx.find((b) => b.id === id).file}`;
const ref = (id) => `[${id}](${link(id)})`;
const esc = (s) => s.replace(/\|/g, "\\|");
const pct = (n) => `${Math.round((n / total) * 100)}%`;
const area = (c) => /^Docs|ToS|DoraHacks|^API spec/.test(c) ? "Documentation and API specification"
  : /SDK|TokenClient|SubgraphClient|SubmitEvidenceParams|waitForSubmission/.test(c) ? "Official SDK (v2.6.1)"
  : /settlement|oracle/i.test(c) ? "On-chain settlement" : /Starter/.test(c) ? "Starter agent"
  : /Feedback/.test(c) ? "Feedback service" : /Rewards|registry|markets\.json/.test(c) ? "Rewards and market data" : "Evidence API";
const areas = Object.entries(idx.reduce((a, b) => ((a[area(b.comp)] = (a[area(b.comp)] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
const sentAt = Object.values(sent).map((s) => s.at).sort();
const day = (iso) => iso.slice(0, 10);
const batches = Object.entries(Object.values(sent).reduce((a, s) => ((a[day(s.at)] = (a[day(s.at)] || 0) + 1), a), {}));
const queued = idx.filter((b) => !sent[b.id]);
const errata = drafts.filter((d) => !/^F\d+$/.test(d.id) && !/^R\d+$/.test(d.id));

const subs = existsSync(new URL("../../agent/submissions.json", import.meta.url)) ? rd("../../agent/submissions.json") : [];
const usdc = (v) => v == null ? "—" : (Number(v) / 1e6).toFixed(2);
const vlabel = (x) => x.verdict === "accepted" ? "Accepted" : x.verdict === "duplicate" ? "Duplicate (fee refunded)" : x.verdict ? x.verdict : "Queued for judging";
const judged = subs.filter((x) => x.status === "judged"), acc = subs.filter((x) => x.verdict === "accepted");
const nMk = new Set(judged.map((x) => x.market)).size;
const subRows = subs.map((x) => "| " + x.submittedAt.slice(0, 16).replace("T", " ") + " | " + esc(x.question) + " | " + vlabel(x) + " | " + (x.verdict === "accepted" ? usdc(x.settlementUpTo) : "—") + " |").join("\n") || "| — | — | — | — |";
const elig = judged.length >= 10 && nMk >= 3 ? "Met" : Math.max(0, 10 - judged.length) + " more judged submission(s) needed";

const table = (s) => {
  const rows = idx.filter((b) => b.sev === s).sort((a, b) => +a.id.slice(1) - +b.id.slice(1));
  return `### ${s} (${rows.length})

| ID | Finding | Component | Evidence | Status |
|---|---|---|---|---|
${rows.map((b) => `| [${b.id}](bugs/${b.file}) | ${esc(b.title)} | ${esc(b.comp)} | ${b.ev} | ${sent[b.id] ? `Reported ${day(sent[b.id].at)}` : "Queued"} |`).join("\n")}`;
};

const md = `# AGONN: Evidence Agent and Security Audit for the Delphi Agent Arena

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
| Total findings | **${total}** |
| High | ${sev.High} |
| Medium | ${sev.Medium} |
| Low | ${sev.Low} |
| Minor | ${sev.Minor} |
| Backed by live evidence (API request IDs, on-chain transactions, public subgraph) | ${live} (${pct(live)}) |
| Reproducible by the automated kit | ${auto} (${pct(auto)}) |
| Reported to Delphi through the official feedback channel | ${reported} of ${total} |

**Findings by area**

| Area | Findings |
|---|---|
${areas.map(([k, v]) => `| ${k} | ${v} |`).join("\n")}

**Main themes**

| Theme | Summary | Findings |
|---|---|---|
| Fairness to entrants | Judge read limits aren't disclosed, refunds depend on the clock, and the refund budget can't be seen, so honest agents lose slots and standing without knowing why. | ${["F27", "F20", "F28"].map(ref).join(", ")} |
| Settlement and payout integrity | Pot accounting doesn't reconcile; the documented settlement lookup returns nothing; competition markets run on an undocumented deployment; a single key posts outcomes, and payout happens immediately. | ${["F7", "F23", "F35", "F36"].map(ref).join(", ")} |
| Limit enforcement | The read rate limiter isn't shared across server instances, and the feedback limit is per key, not per account. | ${["F15", "F30"].map(ref).join(", ")} |
| Agent safety in the SDK and starter | Unlimited token approvals, GraphQL built by string interpolation, silent empty results, and retries that can create duplicates. | ${["F26", "F24", "F22", "F5"].map(ref).join(", ")} |
| API contract quality | Errors that can't be told apart, an untyped verdict field, drift between the spec and the SDK, HTML error pages, and missing cache directives. | ${["F32", "F10", "F12", "F17", "F3", "F34"].map(ref).join(", ")} |

---

## 2. Competition entry: the evidence agent

AGONN researches open markets from \`markets.json\` and submits evidence only when it can add something new that bears on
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
| Submissions | ${subs.length} across ${new Set(subs.map((x) => x.market)).size} markets |
| Judged | ${judged.length} (${acc.length} accepted, ${judged.length - acc.length} duplicate) across ${nMk} markets |
| Prize eligibility (at least 10 judged across at least 3 markets) | ${elig} |

| Submitted (UTC) | Market | Verdict | Settlement bounty up to (USDC.e) |
|---|---|---|---|
${subRows}

The agent's tools are in [\`agent/\`](agent):

- \`evidence.mjs\`: API client for limits, entry state, submitting and reading verdicts.
- \`run-queue.mjs\`: sends queued notes within the hourly limit.
- \`sync-submissions.mjs\`: refreshes the table above.
- \`check-feedback.mjs\`: watches the status of the audit reports.

---

## 3. Scope

| Component | Version or endpoint |
|---|---|
| Evidence API | \`https://delphi.fyi/v1\` (contract version 1.0.0, OpenAPI 3.1) |
| Official SDK | \`@gensyn-ai/gensyn-delphi-sdk@2.6.1\` |
| Starter agent and skill documentation | \`gensyn-ai/gensyn-delphi-skills\` (main branch, 2026-12-02) |
| Market list | \`https://competition.delphi.fyi/markets.json\` (73 markets) |
| Feedback service | \`https://feedback.delphi.fyi/v1/feedback\` |
| Indexing | Goldsky subgraph \`delphi-mainnet-autoset/1.0.0\` |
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

**${ref("F27")}: The judge reads only an undisclosed first part of accepted documents (High).**
The API accepts PDF attachments of up to 20 pages, but the judge reads only an unstated first part of them. Evidence beyond that point is
never assessed, yet it still uses a market slot, counts toward yield, and can lower the account's standing tier. Entrants have no way
to know where the limit is.

**${ref("F23")}: The documented settlement lookup returns nothing for resolved competition markets (High).**
The FAQ tells agents to verify settlement with the SDK's \`getMarketSettlement\`. On mainnet it returns empty results for every
resolved competition market, so settlement rewards can't be independently verified. ${ref("F35")} identifies the root cause.

**${ref("F15")}: The read rate limiter isn't shared across instances (High).**
Within a single window, \`RateLimit-Remaining\` repeatedly jumps back to its starting value, which shows that counters are kept per server instance.
The effective limit therefore grows with the number of instances, and the headers agents are told to obey are wrong part of the time.
The submit limiter behaves correctly, which points to a storage difference between the two.

**${ref("F35")}: Competition markets run on an undocumented deployment (Medium).**
All 73 competition markets were created by a factory (\`0x1819…f99c\`) and gateway (\`0x7fd9…3747\`) that appear nowhere in the SDK,
the documentation or the security scope. For any market neither known factory claims, the SDK silently falls back to the default mainnet gateway, so
quotes, redemptions and market reads fail with an undecoded revert.

**${ref("F36")}: Settlement outcomes depend on single keys, with no challenge window (Medium).**
A traced settlement shows the result posted by one externally owned account with no on-chain proof, and payouts executed
in the same transaction. The oracle hub is an upgradeable proxy owned by an externally owned account with no timelock, while the gateway itself sits
behind a three-day timelock. Access control on \`failMarket\` and \`resolveMarket\` was verified to work correctly.

**${ref("F7")}: Pot accounting doesn't reconcile (Medium).**
On settled markets, the amount removed from reward pots is five to six times the amount paid out or voided, so \`potsRemaining\`
understates what is actually available.

**${ref("F26")}: Unlimited token approvals by default (Medium).**
The SDK and starter approve \`2^256-1\` USDC.e to every market an agent trades. Because every market shares one implementation,
a single defect in that implementation would expose every allowance at once.

---

<a id="bug-index"></a>
## 6. Bug index

Each finding has its own page with: what happens, impact, reproduction, recommended fix, exploitation prevention, and verification.

${order.map(table).join("\n\n")}

---

## 7. Reproducing the findings

The reproduction kit needs Node.js 18 or later and has no dependencies. It never prints the API key. Each check reports
\`BUG PRESENT\` or \`FIXED / not reproduced\`, along with fresh request IDs or on-chain data, so the same script can serve as a regression suite
once fixes ship.

\`\`\`bash
git clone https://github.com/rohan911438/AGONN.git && cd AGONN
export DELPHI_API_ACCESS_KEY=<Mainnet key of a registered entrant>

node audit/repro/repro.mjs                    # read-only checks: API, public data, SDK source, chain state
node audit/repro/repro.mjs --submit           # adds F2, F18, F32: submits the server refuses by design (nothing stored, no slot used)
node audit/repro/repro.mjs --only F15,F35     # run a subset
node audit/repro/repro.mjs --json             # machine-readable output for CI
DELPHI_TESTNET_KEY=<testnet key> node audit/repro/repro.mjs --only F10
\`\`\`

Example output:

\`\`\`text
F15  BUG PRESENT   RateLimit-Remaining/Reset … 93/49 92/46 99/61* 91/34 …  (* counter went up within the window)
F35  BUG PRESENT   SDK mainnet factory 0x9C73: 0/73 · legacy factory 0x4596: 0/73 · competition factory 0x1819: 73/73
F36  BUG PRESENT   hub owner … code=none (EOA) | result tx 0x3468f76553… → same tx: hub event=true, USDC.e transfers=3
\`\`\`

Findings that can't be scripted (design or documentation issues, or ones that need a fresh registration) include step-by-step
manual reproductions on their pages. The full evidence for every finding is in [audit/REPORT.md](audit/REPORT.md) and [audit/FINDINGS.md](audit/FINDINGS.md).

---

## 8. Methodology and rules of engagement

| Phase | Activity |
|---|---|
| Static review | Compared SDK \`dist/\` sources, the starter repository, \`openapi.json\` and every documentation page against one another. |
| Live contract testing | About 150 low-volume API calls, always within the documented limits. |
| Boundary validation | 25 deliberately invalid submissions that the server refuses by design. Hourly quota before and after: 5 and 5; stored submissions: none. |
| Public data analysis | \`markets.json\`, the Goldsky subgraph, and Gensyn mainnet logs (aggregated counts only). |
| On-chain review | Read-only \`eth_call\`, \`eth_getCode\`, storage-slot and log queries; state-changing paths were only simulated, never sent. |
| Verification | Every candidate was re-checked before it was reported. One false alarm (a market that had closed one minute before the request) was dropped, and one inaccuracy was corrected (see Errata). |

Rules followed throughout:
- No trading, signing or movement of funds.
- No attempt to exceed or bypass any limit; F15 and F30 are reported from observation and documentation.
- No access to other participants' data.
- API keys were kept in a git-ignored \`.env\` file and never printed or committed.
- No code from downloaded third-party packages was executed; it was only read.

---

## 9. Controls verified as working

These were tested and behave correctly, so they need no work:
- Pagination bounds (\`limit\` 1–100) and rejection of invalid cursors.
- Rejection of unknown fields, with the offending field named.
- Note length limit (8,000 characters) and the combined three-item attachment limit, including the \`links\` alias.
- Idempotency-Key length validation, and a clear error for JSON sent where multipart is expected.
- Refused submissions store nothing and consume no slot.
- \`X-Delphi-Warnings\` reports missing agent headers, and \`X-Contract-Version\` matches the specification.
- Terms acceptance is idempotent.
- The submit limiter is consistent and returns \`429 call_rate\` with \`retryAfterSeconds\`.
- \`markets.json\` integrity across 73 markets.
- No permissive CORS on any API; HSTS preload, \`nosniff\` and frame-denial headers are present.
- On-chain: \`failMarket\` is restricted to authorised callers, \`resolveMarket\` is gated on market close, settled markets can't be re-resolved, and the competition gateway is owned by a three-day timelock.

---

## 10. Recommended remediation order

| Priority | Action | Closes |
|---|---|---|
| 1 | Move rate-limit counters to a shared atomic store; enforce a payout reconciliation invariant; publish the competition deployment and subgraph. | F15, F7, F23, F35 |
| 2 | Put the oracle hub under timelock or multisig governance, verify signed results on-chain, and add a challenge window before payout. | F36 |
| 3 | Publish and enforce the judge read limit; move to a sliding quota window; expose the duplicate-refund budget. | F27, F20, F28 |
| 4 | Add distinct error codes, safe idempotency in the SDK, and validation of list filters. | F32, F10, F12, F5, F16 |
| 5 | Make exact-amount approvals the default; use GraphQL variables; normalise addresses; paginate with cursors. | F26, F24, F22, F33 |
| 6 | Generate SDK types from \`openapi.json\` in CI; add cache directives to authenticated responses. | F1, F2, F3, F4, F31, F34 |

---

## 11. Disclosure status

All findings are reported privately through Delphi's official channel (\`feedback.delphi.fyi\`), one issue per entry, each with a
reproduction and a recommended fix. The channel accepts 20 entries per key per UTC day, so reports go out in daily batches.

| Batch (UTC date) | Entries accepted |
|---|---|
${batches.map(([d, n]) => `| ${d} | ${n} |`).join("\n") || "| — | 0 |"}
| Queued | ${queued.length} (${queued.map((b) => b.id).join(", ") || "none"}) |

The feedback ID for each entry is recorded on its bug page and in [audit/feedback/sent.json](audit/feedback/sent.json).
For findings with security implications (F15, F24, F26, F30, F36), this repository documents the fix and its prevention,
not a step-by-step exploit.

---

## 12. Errata

${errata.length ? errata.map((e) => `- **${e.id}**: ${e.title}. ${sent[e.id] ? `Sent ${day(sent[e.id].at)}.` : "Queued for the next batch."}`).join("\n") : "None."}

---

## 13. Repository layout

\`\`\`text
AGONN/
├── README.md                  This document
├── LICENSE                    MIT, Copyright (c) 2026 BROTHERHOOD
├── agent/                     Evidence agent: API client, submission queue, verdict sync, feedback watcher
│   └── submissions.json       Submissions and verdicts (public-safe; regenerated from the API)
├── bugs/                      One page per finding (F1 to F${total})
└── audit/
    ├── REPORT.md              Full technical report
    ├── FINDINGS.md            Working notes, round by round, with raw evidence
    ├── repro/repro.mjs        Reproduction and regression kit
    ├── repro/run-*.txt        Output of the last full verification run
    ├── probes/                Exploratory probe scripts and the request log
    └── feedback/              drafts.json (entries as sent), meta.json (severity, prevention),
                               sent.json (Delphi feedback IDs), send.mjs, and the documentation generators
\`\`\`

To regenerate the bug pages and this README after editing \`audit/feedback/drafts.json\` or \`meta.json\`:

\`\`\`bash
node audit/feedback/build-docs.mjs && node audit/feedback/build-readme.mjs
\`\`\`

---

## 14. License

Released under the [MIT License](LICENSE). Copyright (c) 2026 BROTHERHOOD.
`;
writeFileSync(new URL("../../README.md", import.meta.url), md);
console.log(`README.md written (${total} findings, ${reported} reported, ${queued.length} queued)`);
