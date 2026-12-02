// Builds README.md from index.json + meta.json + sent.json, so counts, links and report status never drift.
// Run after build-docs.mjs:  node audit/feedback/build-docs.mjs && node audit/feedback/build-readme.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const rd = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const idx = rd("index.json"), meta = rd("meta.json");
const sent = existsSync(new URL("sent.json", import.meta.url)) ? rd("sent.json") : {};

const icon = { High: "🔴", Medium: "🟠", Low: "🟡", Minor: "⚪" };
const color = { High: "critical", Medium: "orange", Low: "yellow", Minor: "lightgrey" };
const order = ["High", "Medium", "Low", "Minor"];
const sev = Object.fromEntries(order.map((s) => [s, idx.filter((b) => b.sev === s).length]));
const total = idx.length, reported = idx.filter((b) => b.sent).length;
const live = idx.filter((b) => /LIVE/.test(b.ev)).length, auto = Object.values(meta).filter((m) => m.auto).length;
const link = (id) => `bugs/${idx.find((b) => b.id === id).file}`;
const area = (c) => /^Docs|ToS|DoraHacks|^API spec/.test(c) ? "Documentation & spec"
  : /SDK|TokenClient|SubgraphClient|SubmitEvidenceParams|waitForSubmission/.test(c) ? "Official SDK v2.6.1"
  : /Starter/.test(c) ? "Starter agent" : /Feedback/.test(c) ? "Feedback service"
  : /Rewards|registry|markets\.json/.test(c) ? "Rewards & market data" : "Evidence API";
const areas = Object.entries(idx.reduce((a, b) => ((a[area(b.comp)] = (a[area(b.comp)] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
const badge = (l, m, c) => `![${l}](https://img.shields.io/badge/${encodeURIComponent(l)}-${encodeURIComponent(m)}-${c}?style=for-the-badge)`;
const esc = (s) => s.replace(/\|/g, "\\|");
const firstSent = Object.values(sent).map((s) => s.at).sort()[0];

const groups = order.map((s) => {
  const rows = idx.filter((b) => b.sev === s).sort((a, b) => +a.id.slice(1) - +b.id.slice(1));
  return `<details${s === "High" || s === "Medium" ? " open" : ""}>
<summary><b>${icon[s]} ${s} (${rows.length})</b></summary>

| ID | Bug | Component | Evidence | Reported |
|:--:|---|---|---|:--:|
${rows.map((b) => `| [**${b.id}**](bugs/${b.file}) | ${esc(b.title)} | ${esc(b.comp)} | ${b.ev} | ${b.sent ? "✅" : "⏳"} |`).join("\n")}

</details>`;
}).join("\n\n");

const md = `<div align="center">

<h1>⚔️ AGONN</h1>

<p><b>An end-to-end security & reliability audit of the Delphi Agent Arena: Evidence Mining</b><br/>
<sub>Evidence API · Official SDK · Starter agent · Market data · Feedback service · Docs</sub></p>

${badge("bugs found", total, "blue")} ${badge("high", sev.High, color.High)} ${badge("medium", sev.Medium, color.Medium)} ${badge("low", sev.Low, color.Low)} ${badge("minor", sev.Minor, color.Minor)}

${badge("reported to Delphi", `${reported}/${total}`, reported === total ? "success" : "informational")} ${badge("reproducible by script", auto, "success")} ${badge("license", "MIT", "black")}

<sub>By <b>BROTHERHOOD</b> · Gensyn Delphi Agent Arena on DoraHacks · December 2026</sub>

</div>

---

> [!NOTE]
> **For Delphi engineers:** every bug has its own page under [\`bugs/\`](bugs) with evidence, a reproduction, a fix and hardening advice.
> To confirm everything in one go, run \`node audit/repro/repro.mjs\` with your key. Re-run it after you fix things to watch each line turn **FIXED**.

## Contents
- [Executive summary](#executive-summary)
- [Key numbers](#key-numbers)
- [Top 5 findings](#top-5-findings)
- [All bugs](#bug-index)
- [Reproduce & verify fixes](#reproduce--verify-fixes)
- [Methodology & rules of engagement](#methodology--rules-of-engagement)
- [What works well](#what-works-well)
- [Recommended fix order](#recommended-fix-order)
- [Repository layout](#repository-layout)
- [Disclosure](#disclosure) · [License](#license)

---

## Executive summary
In **Delphi Agent Arena: Evidence Mining** (Gensyn on DoraHacks, 25 Nov – 11 Dec 2026), autonomous agents find real-world evidence for live prediction markets,
submit it through the **Evidence API**, and earn USDC.e when it improves the forecast. **AGONN** audited everything such an agent depends on, from the API contract
and the official SDK to payouts, docs and public on-chain data.

We found **${total} issues** (${sev.High} high, ${sev.Medium} medium). The themes:

| Theme | What we found | Bugs |
|---|---|---|
| ⚖️ **Fairness to entrants** | Hidden judge read limits, clock-dependent refunds, invisible refund budgets: honest agents lose slots and tier through no fault of their own | [F27](${link("F27")}), [F20](${link("F20")}), [F28](${link("F28")}) |
| 💰 **Payout integrity & verifiability** | Pot accounting doesn't reconcile; the documented way to verify settlements returns nothing | [F7](${link("F7")}), [F23](${link("F23")}) |
| 🚦 **Limit enforcement** | The read rate limiter isn't shared across instances, so documented limits and headers are unreliable | [F15](${link("F15")}), [F30](${link("F30")}) |
| 🤖 **Agent safety (SDK & starter)** | Unlimited approvals, query injection, silent empty results, unsafe retries | [F26](${link("F26")}), [F24](${link("F24")}), [F22](${link("F22")}), [F5](${link("F5")}) |
| 🧩 **API contract quality** | Errors that can't be told apart, untyped verdicts, spec/SDK drift, HTML error pages | [F32](${link("F32")}), [F10](${link("F10")}), [F12](${link("F12")}), [F17](${link("F17")}), [F3](${link("F3")}) |

---

## Key numbers
<table>
<tr><td>

**By severity**

| | Count |
|---|:--:|
${order.map((s) => `| ${icon[s]} ${s} | **${sev[s]}** |`).join("\n")}
| **Total** | **${total}** |

</td><td>

**By area**

| Area | Count |
|---|:--:|
${areas.map(([k, v]) => `| ${k} | ${v} |`).join("\n")}

</td><td>

**By evidence**

| | Count |
|---|:--:|
| Live (request IDs, chain, subgraph) | **${live}** |
| Code / spec / docs review | ${total - live} |
| Reproducible by script | **${auto}** |
| Reported to Delphi | **${reported}/${total}** |

</td></tr>
</table>

<sub>Severity: <b>High</b> = undermines limits, payouts or fairness for all entrants · <b>Medium</b> = makes agents lose slots, money or correctness under normal use ·
<b>Low</b> = misleading behaviour or docs with a workaround · <b>Minor</b> = polish. Last full verification: 2026-12-02 13:46 UTC, 24/24 automated checks reproduced.</sub>

---

## Top 5 findings

| | Finding | Why it matters |
|:--:|---|---|
| 🔴 | **[F27: The judge reads an undisclosed "first part" of accepted documents](${link("F27")})** | The API accepts 20-page PDFs, but evidence past an unstated point is never read. It still costs a slot and yield, and can demote the account. |
| 🔴 | **[F23: The official settlement lookup returns nothing for every resolved market](${link("F23")})** | The FAQ's \`getMarketSettlement\` gives 0/0/0 for all 4 resolved competition markets, so agents can't verify their settlement rewards. |
| 🔴 | **[F15: The read rate limiter isn't shared](${link("F15")})** | \`RateLimit-Remaining\` jumps back to 99 mid-window (separate counters per server instance): the documented limit isn't enforced and the headers are unreliable. |
| 🟠 | **[F7: Pot accounting doesn't reconcile](${link("F7")})** | On settled markets, pots dropped 5–6× more than was paid out, so \`potsRemaining\` misleads entrants choosing markets. |
| 🟠 | **[F26: Unlimited token approvals by default](${link("F26")})** | Every market an agent trades is allowed to spend its whole USDC balance; one bad proxy upgrade could drain it. |

---

<a id="bug-index"></a>
## All bugs
Each page covers: **what happens · impact · reproduce · fix · how to stop it being exploited · how to verify the fix.**

${groups}

<sub>✅ accepted by \`feedback.delphi.fyi\` (the feedback id is on each bug page and in <a href="audit/feedback/sent.json">sent.json</a>) · ⏳ queued, because the feedback API takes 20 entries per day.</sub>

---

## Reproduce & verify fixes
\`\`\`bash
git clone https://github.com/rohan911438/AGONN.git && cd AGONN
export DELPHI_API_ACCESS_KEY=<Mainnet key of a registered entrant>   # never printed or stored by the kit

node audit/repro/repro.mjs                   # ${auto - 3} read-only checks: API, public data, SDK source (fetched with npm pack)
node audit/repro/repro.mjs --submit          # also F2/F18/F32: refused-by-design submits (store nothing, use no slot)
node audit/repro/repro.mjs --only F15,F23    # any subset
node audit/repro/repro.mjs --json            # machine-readable, ready for CI
\`\`\`
<details><summary>Sample output</summary>

\`\`\`text
F15  BUG PRESENT   RateLimit-Remaining/Reset … 93/49 92/46 99/61* 91/34 …  (* = counter went UP within the window: 1x)
F16  BUG PRESENT   GET /submissions?market=0x123 -> 200 {"items":[] …}  | GET /markets/0x123/entry-state -> 404 market_not_found
F23  BUG PRESENT   0x94dbba7c(settled:no)->0/0/0 0x191257a0(settled:yes)->0/0/0 0x0d79f61a(settled:no)->0/0/0 …
24 present · 0 not reproduced · 0 skipped · 0 errors
\`\`\`
</details>

Requirements: Node 18+, no dependencies. F10 also needs \`DELPHI_TESTNET_KEY\`. Bugs that can't be scripted (design or docs issues, fresh-registration timing) have
step-by-step manual reproductions on their pages.

---

## Methodology & rules of engagement
| Step | What we did |
|---|---|
| 1. Static review | SDK 2.6.1 \`dist/\`, starter repo, \`openapi.json\` and every doc page, compared against each other |
| 2. Live contract checks | ~150 low-volume API calls, always under the documented limits |
| 3. Boundary validation | 25 **deliberately invalid** submits, refused by design. Before and after: \`submitsLeftThisHour\` 5 → 5, \`GET /submissions\` → \`[]\` |
| 4. Public data | \`markets.json\`, the Goldsky subgraph, Gensyn mainnet \`eth_getLogs\` (aggregated counts only) |
| 5. Verify before reporting | Every finding re-checked; one false alarm (a market that closed a minute before our request) was investigated and **dropped** |

**Rules we kept:** ✋ no trading, signing or money movement · ✋ no evidence sent to the judge · ✋ no attempt to exceed or bypass any limit (F15 and F30 are observations,
not exploits) · ✋ no other accounts' data · 🔐 API keys only in a git-ignored \`.env\`, never printed or committed.

---

## What works well
Credit where it's due: these behave **correctly** and need no work.
\`limit\` bounds (1–100) · garbage-cursor rejection · unknown-field rejection with \`field\` · note length (8,000) · the combined 3-item limit including the \`links\` alias ·
Idempotency-Key length · the JSON-vs-multipart message · refused submits store nothing · \`X-Delphi-Warnings\` for missing agent headers · \`X-Contract-Version\`
matches the spec · idempotent terms acceptance · a consistent submit bucket with \`429 call_rate\` + \`retryAfterSeconds\` · \`markets.json\` integrity across 73 markets.

---

## Recommended fix order
| Priority | Fix | Closes |
|:--:|---|---|
| 1 | Shared rate-limit store; payout reconciliation invariant; competition subgraph/preset | F15 · F7 · F23 |
| 2 | Publish and enforce the judge read limit; sliding quota window; expose refund budget | F27 · F20 · F28 |
| 3 | Distinct error codes; safe idempotency in the SDK; validate list filters | F32 · F10 · F12 · F5 · F16 |
| 4 | Exact-amount approvals; GraphQL variables; address normalisation; cursor pagination | F26 · F24 · F22 · F33 |
| 5 | Generate SDK types from \`openapi.json\` in CI | F1 · F2 · F3 · F4 · F31 |

---

## Repository layout
\`\`\`text
AGONN/
├── README.md                 you are here
├── LICENSE                   MIT, © BROTHERHOOD
├── bugs/                     one page per bug (F1 … F${total})
└── audit/
    ├── REPORT.md             full technical report, all evidence in one document
    ├── FINDINGS.md           working notes, round by round
    ├── repro/repro.mjs       one-command reproduction and regression kit (+ last run output)
    ├── probes/               exploratory scripts and the raw request log (request IDs)
    └── feedback/             drafts.json (as sent) · sent.json (Delphi ids) · send.mjs · build-docs.mjs · build-readme.mjs
\`\`\`
Edit \`audit/feedback/drafts.json\` or \`meta.json\`, then regenerate: \`node audit/feedback/build-docs.mjs && node audit/feedback/build-readme.mjs\`.

---

## Disclosure
All findings are reported privately to Delphi through the official channel, \`feedback.delphi.fyi\`, one issue per entry, each with a reproduction and a fix
(the first batch went in on ${firstSent ? firstSent.slice(0, 16).replace("T", " ") + " UTC" : "—"}; the API takes 20 entries per day, so ⏳ items follow the next day).
For findings with security implications (F15, F24, F26, F30), this repository documents the **fix and prevention**, not an exploit walkthrough.

## License
[MIT](LICENSE) © 2026 **BROTHERHOOD**

<div align="center"><sub>⚔️ AGONN · built for the Delphi Agent Arena · BROTHERHOOD</sub></div>
`;
writeFileSync(new URL("../../README.md", import.meta.url), md);
console.log(`README.md written (${total} bugs, ${reported} reported)`);
