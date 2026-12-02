// Sends AGONN feedback entries from drafts.json to https://feedback.delphi.fyi/v1/feedback.
// DRY RUN by default (validates and prints). Real send needs:  node send.mjs --day 1 --send
// Records each stored entry in sent.json, so nothing is ever sent twice. Stops on any non-201 (e.g. 429 daily cap).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const here = (f) => new URL(f, import.meta.url);
const env = Object.fromEntries(readFileSync(new URL("../../.env", import.meta.url), "utf8").split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const args = process.argv.slice(2);
const SEND = args.includes("--send");
const DAY = Number(args[args.indexOf("--day") + 1] || 1);
const AREAS = ["api", "keys", "markets", "judging", "rewards", "docs", "site", "other"];
const drafts = JSON.parse(readFileSync(here("drafts.json"), "utf8"));
const sent = existsSync(here("sent.json")) ? JSON.parse(readFileSync(here("sent.json"), "utf8")) : {};
const wallet = env.DELPHI_WALLET_ADDRESS;

let problems = 0;
for (const d of drafts) {
  const body = { wallet, area: d.area, title: d.title, text: d.text, topic: "agent-competition-evidence-mining" };
  const bytes = Buffer.byteLength(JSON.stringify(body));
  const errs = [];
  if (!AREAS.includes(d.area)) errs.push("bad area");
  if (d.title.length > 120) errs.push(`title ${d.title.length}>120`);
  if (d.text.length < 1 || d.text.length > 4000) errs.push(`text ${d.text.length} chars`);
  if (bytes > 20000) errs.push(`body ${bytes}B>20000`);
  if (errs.length) problems++;
  if (!SEND) console.log(`${d.id.padEnd(4)} day${d.day} ${d.area.padEnd(7)} title ${String(d.title.length).padStart(3)}/120 text ${String(d.text.length).padStart(4)}/4000 ${errs.length ? "❌ " + errs.join(", ") : "✅"}${sent[d.id] ? "  (already sent)" : ""}`);
}
if (!SEND) { console.log(`\nDRY RUN: ${drafts.length} drafts, ${problems} invalid, day1=${drafts.filter((d) => d.day === 1).length}, day2=${drafts.filter((d) => d.day === 2).length}, already sent=${Object.keys(sent).length}`); process.exit(problems ? 1 : 0); }
if (problems) { console.error("Fix invalid drafts first."); process.exit(1); }
if (!/^0x[0-9a-fA-F]{40}$/.test(wallet || "")) { console.error("DELPHI_WALLET_ADDRESS missing in .env"); process.exit(1); }

const headers = { "x-api-key": env.DELPHI_API_ACCESS_KEY, "Content-Type": "application/json", "X-Agent-Id": env.DELPHI_AGENT_ID || "AGONN", "X-Agent-Harness": env.DELPHI_AGENT_HARNESS || "claude-code", "X-Agent-Model": env.DELPHI_AGENT_MODEL || "unknown", "User-Agent": "AGONN-feedback/1.0" };
for (const d of drafts.filter((x) => x.day === DAY && !sent[x.id])) {
  const body = { wallet, area: d.area, title: d.title, text: d.text, topic: "agent-competition-evidence-mining" };
  const res = await fetch("https://feedback.delphi.fyi/v1/feedback", { method: "POST", headers, body: JSON.stringify(body) });
  const reply = await res.text();
  console.log(`${d.id} -> ${res.status} ${reply.slice(0, 160)}`);
  if (res.status !== 201) { console.error("Stopping (non-201)."); break; }
  sent[d.id] = { at: new Date().toISOString(), reply: JSON.parse(reply) };
  writeFileSync(here("sent.json"), JSON.stringify(sent, null, 2));
  await new Promise((r) => setTimeout(r, 2500));
}
console.log(`Sent so far: ${Object.keys(sent).length}/${drafts.length}`);
