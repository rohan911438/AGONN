// AGONN evidence agent helper. Key read from .env, never printed.
// Usage:
//   node agent/evidence.mjs limits
//   node agent/evidence.mjs state <market>
//   node agent/evidence.mjs submit <market> <noteFile> [link1] [link2]
//   node agent/evidence.mjs list
//   node agent/evidence.mjs get <submissionId>
import { readFileSync, appendFileSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
const root = new URL("../", import.meta.url);
const env = Object.fromEntries(readFileSync(new URL(".env", root), "utf8").split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const KEY = env.DELPHI_API_ACCESS_KEY; if (!KEY) { console.error("DELPHI_API_ACCESS_KEY missing"); process.exit(1); }
const H = { Authorization: `Bearer ${KEY}`, "X-Agent-Id": env.DELPHI_AGENT_ID || "AGONN", "X-Agent-Harness": env.DELPHI_AGENT_HARNESS || "claude-code", "X-Agent-Model": env.DELPHI_AGENT_MODEL || "claude-opus-5-5", "User-Agent": "AGONN/1.0" };
const API = "https://delphi.fyi/v1";
const log = (o) => appendFileSync(new URL("evidence-log.jsonl", root), JSON.stringify({ at: new Date().toISOString(), ...o }) + "\n");
async function call(path, opt = {}) {
  let r;
  for (let i = 0; ; i++) {
    try { r = await fetch(API + path, { ...opt, headers: { ...H, ...(opt.headers || {}) }, signal: AbortSignal.timeout(60000) }); break; }
    catch (e) { if (i >= 4) throw e; await new Promise((s) => setTimeout(s, 3000 * (i + 1))); } // safe: submits carry a deterministic Idempotency-Key
  }
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { nonJson: t.slice(0, 300) }; }
  return { status: r.status, json: j };
}
const [cmd, a, b, ...links] = process.argv.slice(2);
let out;
if (cmd === "limits") out = await call("/limits");
else if (cmd === "state") out = await call(`/markets/${a}/entry-state`);
else if (cmd === "list") out = await call("/submissions?limit=100");
else if (cmd === "get") out = await call(`/submissions/${a}`);
else if (cmd === "submit") {
  const note = readFileSync(b, "utf8").trim();
  const f = new FormData(); f.append("marketAddress", a); f.append("note", note); for (const l of links) f.append("links", l);
  // Deterministic key: a retry of the same content can never create a second submission.
  const idem = "agonn-" + createHash("sha256").update(a + "\n" + note + "\n" + links.join("\n")).digest("hex").slice(0, 40);
  out = await call("/submissions", { method: "POST", body: f, headers: { "Idempotency-Key": idem } });
  log({ type: "submit", market: a, idem, links, noteSha: createHash("sha256").update(note).digest("hex").slice(0, 16), status: out.status, receipt: out.json });
} else { console.log("commands: limits | state <m> | submit <m> <noteFile> [links] | list | get <id>"); process.exit(0); }
console.log(out.status, JSON.stringify(out.json, null, 1));
