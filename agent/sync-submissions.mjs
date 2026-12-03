// Pulls our submissions and verdicts from the Evidence API into agent/submissions.json (public-safe: no keys, no full notes).
// Usage: node agent/sync-submissions.mjs   (then rebuild the README)
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../", import.meta.url);
const env = Object.fromEntries(readFileSync(new URL(".env", root), "utf8").split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const H = { Authorization: `Bearer ${env.DELPHI_API_ACCESS_KEY}`, "User-Agent": "AGONN/1.0" };
const markets = await (await fetch("https://competition.delphi.fyi/markets.json")).json();
const mlist = Array.isArray(markets) ? markets : markets.markets || Object.values(markets)[0];
const q = Object.fromEntries(mlist.map((m) => [m.address.toLowerCase(), m]));
const log = readFileSync(new URL("evidence-log.jsonl", root), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((x) => x.type === "submit" && x.receipt?.id);
const out = [];
for (const s of log) {
  const r = await (await fetch(`https://delphi.fyi/v1/submissions/${s.receipt.id}`, { headers: H })).json();
  const mk = (r.markets || [])[0] || {};
  const m = q[s.market.toLowerCase()] || {};
  out.push({ id: s.receipt.id, submittedAt: s.receipt.createdAt, market: s.market, question: m.question || "", category: m.categoryLabel || m.category || "",
    closesAt: m.closesAt || null, sources: s.links, status: r.status, verdict: mk.verdict || null, reason: mk.reason || null,
    judgmentBounty: mk.bounty?.amount ?? null, settlementUpTo: mk.settlementUpTo ?? null, refunded: mk.refunded || false, marketSettled: !!m.settled });
}
writeFileSync(new URL("submissions.json", import.meta.url), JSON.stringify(out, null, 1));
const c = out.reduce((a, x) => ((a[x.verdict || x.status] = (a[x.verdict || x.status] || 0) + 1), a), {});
console.log(`submissions.json: ${out.length} submissions, ${new Set(out.map((x) => x.market)).size} markets`, c);
