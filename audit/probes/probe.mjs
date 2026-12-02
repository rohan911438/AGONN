// Low-volume API contract probe for the AGONN audit. Reads the key from ../../.env, never prints it.
// Usage: node probe.mjs <cases.json>   — each case: {name, method, path, headers?, body?, json?, noAuth?, auth?}
import { readFileSync, appendFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(new URL("../../.env", import.meta.url), "utf8").split(/\r?\n/)
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const KEY = env.DELPHI_API_ACCESS_KEY;
const base = "https://delphi.fyi/v1";
const std = { "X-Agent-Id": env.DELPHI_AGENT_ID, "X-Agent-Harness": env.DELPHI_AGENT_HARNESS, "X-Agent-Model": env.DELPHI_AGENT_MODEL, "User-Agent": "AGONN-audit/0.1" };
const cases = JSON.parse(readFileSync(process.argv[2], "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const c of cases) {
  const auth = c.noAuth ? {} : c.auth ? { [c.auth[0]]: c.auth[1].replace("$KEY", KEY) } : { Authorization: `Bearer ${KEY}` };
  const headers = { ...(c.stdHeaders === false ? { "User-Agent": "AGONN-audit/0.1" } : std), ...auth, ...(c.headers || {}) };
  let body;
  if (c.json !== undefined) { body = JSON.stringify(c.json); headers["Content-Type"] = "application/json"; }
  else if (c.form) { body = new FormData(); for (const [k, v] of c.form) body.append(k, v); }
  else if (c.body !== undefined) body = c.body;
  const t0 = Date.now();
  const res = await fetch(base + c.path, { method: c.method || "GET", headers, body });
  const text = await res.text();
  const h = (n) => res.headers.get(n);
  const line = { name: c.name, status: res.status, ms: Date.now() - t0, reqId: h("x-request-id"), warn: h("x-delphi-warnings"), rl: [h("ratelimit-limit"), h("ratelimit-remaining"), h("ratelimit-reset")].filter(Boolean).join("/") || null, retryAfter: h("retry-after"), ctype: h("content-type"), body: text.length > 700 ? text.slice(0, 700) + "…" : text };
  console.log(JSON.stringify(line));
  appendFileSync(new URL("./probe-log.jsonl", import.meta.url), JSON.stringify({ at: new Date().toISOString(), ...line }) + "\n");
  await sleep(c.delay ?? 1200);
}
