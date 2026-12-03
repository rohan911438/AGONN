// Lists our feedback on feedback.delphi.fyi and reports anything new: new fields (status, reply, reward...), changed values or a changed count.
// Snapshot kept in feedback-snapshot.json (local only). Usage: node agent/check-feedback.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const root = new URL("../", import.meta.url);
const env = Object.fromEntries(readFileSync(new URL(".env", root), "utf8").split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const r = await fetch("https://feedback.delphi.fyi/v1/feedback?mine=1", { headers: { "x-api-key": env.DELPHI_API_ACCESS_KEY, "User-Agent": "AGONN-feedback/1.0" } });
const t = await r.text(); if (r.status !== 200) { console.log("feedback list HTTP", r.status, t.slice(0, 200)); process.exit(0); }
const items = JSON.parse(t); const list = Array.isArray(items) ? items : items.items || items.feedback || [];
const BASE = ["id", "topic", "wallet", "area", "title", "text", "marketId", "submissionId", "createdAt"];
const snapF = new URL("feedback-snapshot.json", import.meta.url);
const prev = existsSync(snapF) ? JSON.parse(readFileSync(snapF, "utf8")) : {};
const changes = [];
for (const x of list) {
  const extra = Object.fromEntries(Object.entries(x).filter(([k, v]) => !BASE.includes(k) || (k === "marketId" || k === "submissionId") && v != null));
  const key = JSON.stringify(extra);
  if (Object.keys(extra).length && prev[x.id] !== key) changes.push(`${x.id.slice(0, 8)} "${x.title.slice(0, 60)}" -> ${key.slice(0, 300)}`);
  prev[x.id] = key;
}
if (!top_level_ok(items)) changes.push("response shape changed: " + t.slice(0, 200));
function top_level_ok(j) { return Array.isArray(j); }
writeFileSync(snapF, JSON.stringify(prev, null, 1));
console.log(`feedback: ${list.length} stored; ${changes.length ? "CHANGES:\n" + changes.join("\n") : "no status/reply/reward fields yet"}`);
