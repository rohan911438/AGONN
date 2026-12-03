// Submits ready items from queue.json in order, up to this hour's remaining limit. Skips held, done or past-cutoff items.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
const q = JSON.parse(readFileSync(new URL("queue.json", import.meta.url)));
const lim = JSON.parse(execFileSync("node", ["evidence.mjs", "limits"], { cwd: new URL(".", import.meta.url) }).toString().replace(/^\d+ /, ""));
let left = lim.submitsLeftThisHour; console.log("left this hour:", left);
for (const it of q) {
  if (left <= 0) break;
  if (it.done || it.hold || new Date(it.cutoff) <= new Date() || !existsSync(new URL(it.note, import.meta.url))) { console.log("skip", it.id, it.done ? "done" : it.hold ? "held" : "cutoff/missing"); continue; }
  const out = execFileSync("node", ["evidence.mjs", "submit", it.market, it.note, ...it.links], { cwd: new URL(".", import.meta.url) }).toString();
  const status = out.slice(0, 3); const j = JSON.parse(out.slice(4));
  console.log(it.id, status, j.id || JSON.stringify(j).slice(0, 200));
  if (status === "202" || status === "200") { it.done = { id: j.id, at: new Date().toISOString() }; left--; } else break;
}
writeFileSync(new URL("queue.json", import.meta.url), JSON.stringify(q, null, 1));
