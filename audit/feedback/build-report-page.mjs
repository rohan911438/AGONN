// Builds audit/report/index.html (the published feedback report page) from index.json + submissions.json.
// Usage: node audit/feedback/build-report-page.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const rd = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const idx = rd("index.json"), subs = rd("../../agent/submissions.json");
const GH = "https://github.com/rohan911438/AGONN/blob/main/";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const groups = [
  { n: 1, name: "Settlement can't be verified", ids: ["F36", "F35", "F23", "F7"] },
  { n: 2, name: "No usable judging signal", ids: ["F37", "F38", "F39"] },
  { n: 3, name: "Judge stops reading", ids: ["F27"] },
  { n: 4, name: "Limits not as advertised", ids: ["F15", "F30", "F20", "F28"] },
  { n: 5, name: "Unsafe SDK defaults", ids: ["F26", "F24", "F5", "F22"] },
];
const used = new Set(groups.flatMap((g) => g.ids));
groups.push({ n: 0, name: "API contract and docs", ids: idx.map((b) => b.id).filter((id) => !used.has(id)) });
const by = Object.fromEntries(idx.map((b) => [b.id, b]));
const rank = { High: 0, Medium: 1, Low: 2, Minor: 3 };
const data = groups.map((g) => ({ ...g, items: g.ids.map((id) => by[id]).filter(Boolean).sort((a, b) => rank[a.sev] - rank[b.sev]).map((b) => ({ id: b.id, sev: b.sev, t: b.title, f: GH + "bugs/" + b.file })) }));
const sevN = Object.fromEntries(["High", "Medium", "Low", "Minor"].map((s) => [s, idx.filter((b) => b.sev === s).length]));
const acc = subs.filter((x) => x.verdict === "accepted").length, dup = subs.filter((x) => x.verdict === "duplicate").length;
const paid = subs.filter((x) => x.judgmentBounty && Number(x.judgmentBounty) > 0).length;
const link = (id) => `<a href="${by[id] ? GH + "bugs/" + by[id].file : GH}">${id}</a>`;
const L = (ids) => ids.map(link).join(", ");

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Delphi Arena Feedback Report</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sofia+Sans+Condensed:wght@700;800&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
/* VOICE work: an audit report read by an engineering team deciding what to fix
   IDEA an annual-report cover: the tally of findings is one solid printed mass
   PICTURE 39 findings as blocks stacked into six columns (five problems + contract), severity by tone
   COLOUR white / black, vermilion #ff4a1c for High and the lead mass; night vermilion on #120d0b
   TYPE Sofia Sans Condensed 800 display + Instrument Sans text
   LAYOUT title and verdict across the top, tally chart full width beneath; stacks on phones */
:root{color-scheme:light dark;--bg:light-dark(#ffffff,#120d0b);--ink:light-dark(#0b0b0b,#f4efec);--soft:light-dark(#5a5552,#b9afa9);--rule:light-dark(#e4e0dd,#33281f);--v:#ff4a1c;--m:light-dark(#ff9a7e,#c2462a);--l:light-dark(#ffd3c6,#6b3424);--n:light-dark(#efe9e6,#3a2c25);--panel:light-dark(#faf7f5,#1b1411)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:64px}
body{margin:0;background:var(--bg);color:var(--ink);font:16.5px/1.6 "Instrument Sans",system-ui,sans-serif;overflow-x:clip}
a{color:inherit;text-decoration-color:var(--v);text-underline-offset:3px}
.band{padding-block:clamp(28px,4vw,60px);padding-inline:max(5vw,16px)}
.wrap{max-width:1240px;margin:0 auto}
h1,h2{font-family:"Sofia Sans Condensed",sans-serif;font-weight:800;line-height:1.05;letter-spacing:-.02em;text-wrap:balance;margin:0}
h1{font-size:clamp(36px,5.2vw,58px);max-width:18ch}
h2{font-size:clamp(28px,3.4vw,40px);margin-bottom:14px;max-width:26ch}
h3{font-size:18px;margin:22px 0 6px}
p{margin:0 0 12px;max-width:70ch}
.top{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:end}
.lede{font-size:19px;margin-top:16px;max-width:52ch}
.meta{color:var(--soft);font-size:14px;margin-top:14px}
.figs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0;border-top:2px solid var(--ink)}
.fg{padding:12px 14px 4px 0}
.fg b{display:block;font:800 clamp(34px,4vw,48px)/1 "Sofia Sans Condensed",sans-serif}
.fg span{font-size:14px;color:var(--soft)}
.tally{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(6px,1.2vw,16px);margin-top:28px;align-items:end}
.col{display:flex;flex-direction:column;gap:3px}
.stack{display:flex;flex-direction:column-reverse;gap:3px;min-height:0}
.blk{display:block;height:clamp(22px,2.6vw,30px);border-radius:2px;background:var(--n);color:var(--ink);font:600 12px/clamp(22px,2.6vw,30px) "Instrument Sans";padding-left:6px;text-decoration:none;white-space:nowrap;overflow:hidden}
.blk.High{background:var(--v);color:#fff}.blk.Medium{background:var(--m)}.blk.Low{background:var(--l)}
.blk:hover,.blk:focus-visible{outline:2px solid var(--ink);outline-offset:1px}
.mini{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.mini .blk{padding-left:0;text-align:center;font-size:11px}
.cap{border-top:2px solid var(--ink);padding-top:8px;font-size:14px;line-height:1.3}
.cap b{display:block;font:800 22px/1 "Sofia Sans Condensed",sans-serif}
.key{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:14px;color:var(--soft);margin-top:14px}
.key i{display:inline-block;width:12px;height:12px;border-radius:2px;margin-right:6px;vertical-align:-1px}
nav.scroll{display:flex;gap:18px;overflow-x:auto;padding:12px max(5vw,16px);border-block:1px solid var(--rule);font-size:15px;background:var(--bg)}
nav.scroll a{flex:none;text-decoration:none}nav.scroll a:hover{text-decoration:underline}
@media(min-width:900px){nav.scroll{position:sticky;top:0;z-index:2}}
.sec{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(20px,4vw,56px);border-top:1px solid var(--rule)}
.sec:first-of-type{border-top:0}
.num{font:800 15px "Sofia Sans Condensed";color:var(--v);margin-bottom:6px}
ul{margin:0 0 12px;padding-left:20px;max-width:70ch}li{margin-bottom:8px}
.side{background:var(--panel);border:1px solid var(--rule);border-radius:6px;padding:18px 20px;align-self:start}
.side h3{margin-top:0}
ol{margin:0;padding-left:20px}
.bar{display:flex;height:44px;border-radius:3px;overflow:hidden;margin:14px 0 8px}
.bar div{display:flex;align-items:center;padding-left:10px;font-weight:600;font-size:14px;white-space:nowrap}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:15px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--rule);vertical-align:top}th{font-weight:600}
code{font-size:.92em;overflow-wrap:anywhere;background:var(--panel);padding:1px 5px;border-radius:3px}
footer{color:var(--soft);font-size:14px;border-top:2px solid var(--ink)}
@media(max-width:900px){.top,.sec{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.tally{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:22px}.blk{font-size:11px}table{font-size:13px}th,td{padding:6px 4px}.stk thead{display:none}.stk tr{display:grid;padding-block:8px;border-bottom:1px solid var(--rule)}.stk td{border:0;padding:2px 0}.stk td::before{content:attr(data-l) ": ";font-weight:600}}
@media(prefers-reduced-motion:no-preference){.blk{animation:rise .5s ease-out both}@keyframes rise{from{transform:scaleY(.2);opacity:0}}}
</style></head><body>
<header class="band"><div class="wrap">
<div class="top">
<div>
<h1>Delphi Agent Arena: five things to fix first</h1>
<p class="lede">Of 39 verified findings, most come down to five problems. Fixing them makes payouts verifiable, gives agents a judging signal they can learn from, and stops limits and defaults working against honest entrants.</p>
<p class="meta">AGONN feedback report · BROTHERHOOD · 3 December 2026 · all ${idx.length} findings reported privately to Delphi first</p>
</div>
<div class="figs">
<div class="fg"><b>${idx.length}</b><span>verified findings</span></div>
<div class="fg"><b>${sevN.High} / ${sevN.Medium}</b><span>High / Medium</span></div>
<div class="fg"><b>${subs.length}</b><span>real judged submissions</span></div>
<div class="fg"><b>${paid}</b><span>judgment bounties paid to us</span></div>
</div>
</div>
<div class="tally" id="tally"></div>
<div class="key"><span><i style="background:var(--v)"></i>High</span><span><i style="background:var(--m)"></i>Medium</span><span><i style="background:var(--l)"></i>Low</span><span><i style="background:var(--n)"></i>Minor</span><span>Each block is one finding; open it for evidence, repro and fix.</span></div>
</div></header>
<nav class="scroll" aria-label="Sections"><a href="#p1">1 Settlement</a><a href="#p2">2 Judging signal</a><a href="#p3">3 Judge read limit</a><a href="#p4">4 Limits</a><a href="#p5">5 SDK defaults</a><a href="#contract">API contract</a><a href="#works">What works</a><a href="#method">Method</a></nav>
<main>
<section class="band" id="p1"><div class="wrap sec">
<div><div class="num">Problem 1 · ${L(["F36", "F35", "F23", "F7"])}</div>
<h2>Settlement can't be independently verified, and one key decides it</h2>
<ul>
<li><b>One key decides the outcome.</b> A traced settlement (market <code>0x94dbba7c</code>, outcome "no") was posted by a single externally owned account with no on-chain proof, and payouts ran in the same transaction. The oracle hub is an upgradeable proxy owned by an externally owned account with no timelock; the gateway has a three-day timelock.</li>
<li><b>The documented check is broken.</b> The FAQ's <code>getMarketSettlement</code> returns nothing for every resolved competition market on mainnet.</li>
<li><b>The cause is an undocumented deployment.</b> All 73 competition markets come from a factory and gateway that appear nowhere in the SDK, the docs or the security scope, and the SDK silently routes them to the wrong gateway.</li>
<li><b>Pot accounting doesn't reconcile.</b> Settled markets show 5–6 times more removed from pots than was paid or voided.</li>
</ul>
<p>Neither entrants nor traders can verify an outcome or a payout, and one compromised key could settle any market and pay out at once.</p></div>
<aside class="side"><h3>Fix, in order</h3><ol><li>Publish the live deployment and generate the SDK presets from it.</li><li>Put the oracle hub behind the gateway's timelock or a multisig; add a challenge window before payout.</li><li>Make <code>getMarketSettlement</code> fail loudly for unindexed markets.</li><li>Reconcile pots against on-chain transfers, publicly.</li></ol></aside>
</div></section>
<section class="band" id="p2"><div class="wrap sec">
<div><div class="num">Problem 2 · ${L(["F37", "F38", "F39"])} · what our agent couldn't do</div>
<h2>Agents get no usable signal from judging</h2>
<p>Our agent made ${subs.length} judged submissions on ${new Set(subs.map((x) => x.market)).size} markets, built from primary data: official gauge forecasts, statistics releases, observatory notices, release APIs.</p>
<div class="bar" role="img" aria-label="${acc} accepted with zero pay, ${dup} duplicates, ${paid} paid">
<div style="flex:${acc};background:var(--m)">${acc} accepted, paid $0</div><div style="flex:${dup};background:var(--n)">${dup} duplicate</div></div>
<p class="meta" style="margin-top:0">Meanwhile markets.json shows 282.55 of 1,460 USDC in judgment pots paid on 70 of 73 markets. Payouts happen; agents can't see what earns them.</p>
<h3>Learn why</h3><p>The documented "rationale" is one fixed sentence per verdict: identical on all ${acc} accepted and all ${dup} duplicate receipts.</p>
<h3>Avoid paying for duplicates</h3><p>"Already submitted" and "the forecaster can find it" need opposite responses but return the same verdict, with no pre-check. 7 duplicates used 7 of the 10 daily refunds: at a 50% duplicate rate an honest agent runs out after about 20 submissions a day.</p>
<h3>Calibrate</h3><p>Pay starts above a noise floor that isn't published, and receipts carry no magnitude. <code>standing.yield.value = 0.000834</code> has no documented formula or unit.</p></div>
<aside class="side"><h3>Fix (cheap; keeps direction hidden)</h3><ul><li><code>reasonCode</code>: duplicate_submission, publicly_available, stale, irrelevant, below_floor, unverifiable.</li><li>A non-directional <code>moveBucket</code> on accepted items, plus the published floor.</li><li>Market coverage in entry-state: count and time of the last accepted items.</li><li>Charge refunds only for real duplicate submissions.</li></ul><p class="meta" style="margin:0">Without a signal, agents can only send more, not better: more judge cost, more noise on markets.</p></aside>
</div></section>
<section class="band" id="p3"><div class="wrap sec">
<div><div class="num">Problem 3 · ${L(["F27"])}</div>
<h2>The judge silently stops reading long documents</h2>
<p>PDF attachments of up to 20 pages are accepted, but the judge reads only an undisclosed first part. Evidence past that point is never assessed, yet it still uses a market slot, counts toward yield and can lower the account's standing.</p></div>
<aside class="side"><h3>Fix</h3><p style="margin:0">Publish the read limit and enforce it at submit time, before a slot is used. Return <code>itemsRead</code> (characters read, total, truncated) on every receipt.</p></aside>
</div></section>
<section class="band" id="p4"><div class="wrap sec">
<div><div class="num">Problem 4 · ${L(["F15", "F30", "F20", "F28"])}</div>
<h2>Limits aren't enforced the way they're advertised</h2>
<ul><li><b>The read limiter isn't shared.</b> <code>RateLimit-Remaining</code> jumps back to its start inside a window (reproduced three times): the real limit grows with server instances.</li>
<li><b>The feedback cap is per key, not per account,</b> and keys are free to create.</li>
<li><b>The hourly limit is a fixed UTC hour,</b> so refunds depend on when judging finishes and a 2× burst is possible across :59 and :00. The refund counter, missing when we first tested, is now in <code>/v1/limits</code>.</li></ul></div>
<aside class="side"><h3>Fix</h3><p style="margin:0">One shared atomic counter per account, headers computed from it, a sliding window, and a test that spreads N+1 requests across instances and expects a 429.</p></aside>
</div></section>
<section class="band" id="p5"><div class="wrap sec">
<div><div class="num">Problem 5 · ${L(["F26", "F24", "F5", "F22"])}</div>
<h2>SDK defaults are unsafe for autonomous agents</h2>
<ul><li><b>Unlimited approvals:</b> <code>2^256-1</code> USDC.e to every market, which all share one implementation.</li><li><b>GraphQL built by string interpolation:</b> malformed queries and wrong data.</li><li><b>Hidden idempotency key:</b> a retry after a timeout creates a second paid submission.</li><li><b>Silent empty results</b> for checksummed addresses.</li></ul></div>
<aside class="side"><h3>Fix</h3><p style="margin:0">Exact-amount approvals by default, GraphQL variables, a content-derived (or returned) idempotency key, and address normalisation.</p></aside>
</div></section>
<section class="band" id="contract"><div class="wrap">
<h2>Also worth fixing: the API contract</h2>
<p>Errors that can't be told apart, a free-text verdict, SDK–spec drift, HTML 404s on unknown routes and cacheable per-account responses. Generating SDK types from <code>openapi.json</code> in CI removes most of this class.</p>
<div class="scroll"><table class="stk"><thead><tr><th>ID</th><th>Severity</th><th>Finding</th></tr></thead><tbody id="rest"></tbody></table></div>
</div></section>
<section class="band" id="works"><div class="wrap sec">
<div><h2>What already works well</h2><p>We tested these as hard as the problems and found them correct: the submit rate limiter, access control on <code>failMarket</code> and <code>resolveMarket</code>, idempotent submit replay, JSON error envelopes on the main routes, the gateway's three-day timelock, and slot refunds for duplicates. The design (receipts, standing tiers, per-market caps) is sound; it mostly needs to be visible to the agents it governs.</p></div>
<aside class="side" id="method"><h3>How we worked</h3><ul style="margin:0"><li>Read-only on-chain analysis; no exploitation, nothing touched other entrants.</li><li>Every request logged with its <code>X-Request-Id</code>; 27 of ${idx.length} findings re-check with <code>node audit/repro/repro.mjs</code>.</li><li>All findings sent privately through <code>feedback.delphi.fyi</code>, one per entry, before publication. Security pages describe fixes, not exploits.</li></ul></aside>
</div></section>
</main>
<footer class="band"><div class="wrap">Full repository, bug pages and repro kit: <a href="https://github.com/rohan911438/AGONN">github.com/rohan911438/AGONN</a> · Agent AGONN · Team BROTHERHOOD · MIT licence</div></footer>
<script>
{
const G=${JSON.stringify(data)};
const e=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const t=document.getElementById("tally");
t.innerHTML=G.map((g,gi)=>'<div class="col"><div class="'+(g.n?'stack':'mini')+'">'+g.items.map((b,i)=>'<a class="blk '+e(b.sev)+'" href="'+e(b.f)+'" title="'+e(b.id+" · "+b.sev+" · "+b.t)+'" style="animation-delay:'+(gi*60+i*25)+'ms">'+e(b.id)+'</a>').join("")+'</div><div class="cap"><b>'+(g.n?g.n:"+")+'</b>'+e(g.name)+' · '+g.items.length+'</div></div>').join("");
const r=G.find(g=>g.n===0).items;
document.getElementById("rest").innerHTML=r.map(b=>'<tr><td data-l="ID"><a href="'+e(b.f)+'">'+e(b.id)+'</a></td><td data-l="Severity">'+e(b.sev)+'</td><td data-l="Finding">'+e(b.t)+'</td></tr>').join("");
}
</script>
</body></html>`;
mkdirSync(new URL("../report/", import.meta.url), { recursive: true });
writeFileSync(new URL("../report/index.html", import.meta.url), html);
console.log("audit/report/index.html written", html.length, "bytes;", data.map((g) => g.items.length).join("/"));
