#!/usr/bin/env node
/**
 * AGONN — reproduction kit for the Delphi Agent Arena audit (see ../REPORT.md).
 *
 * Re-verifies every reproducible finding and prints BUG PRESENT / FIXED / SKIPPED with fresh evidence.
 * Node 18+, zero dependencies. Never prints the API key.
 *
 *   DELPHI_API_ACCESS_KEY=<mainnet key> node repro.mjs            # read-only checks (API + public data + SDK source)
 *   DELPHI_API_ACCESS_KEY=<key> node repro.mjs --submit           # + invalid-submit checks (refused by design: store nothing, use no slot;
 *                                                                 #   they do use the 10/min submit call bucket)
 *   DELPHI_TESTNET_KEY=<testnet key> ...                          # optional, enables F10
 *   node repro.mjs --only F15,F23                                 # run a subset
 *   node repro.mjs --json                                         # machine-readable output
 *
 * Safety: low volume (~45 requests, paced); no trading, no signing, no evidence stored, no feedback sent,
 * no other accounts' data (public market list / subgraph / chain logs only, aggregated).
 */
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const API = "https://delphi.fyi/v1";
const FEEDBACK = "https://feedback.delphi.fyi/v1/feedback";
const MARKETS = "https://competition.delphi.fyi/markets.json";
const SUBGRAPH = "https://api.goldsky.com/api/public/project_cmnoqdag1obop01z3efnu8ssq/subgraphs/delphi-mainnet-autoset/1.0.0/gn";
const RPC = "https://rpc-gensyn-mainnet.t.conduit.xyz";
const USDCE = "0x5b32c997211621d55a89Cc5abAF1cC21F3A6ddF5";
const GATEWAY = "0x982a67ae92d8de361957249fb2bb4a62bcc6a8d5";
const LEGACY_GATEWAY = "0x4e4e85c52e0f414cc67ee88d0c649ec81698d700";
const SDK = "@gensyn-ai/gensyn-delphi-sdk@2.6.1";
const ZERO = "0x0000000000000000000000000000000000000000";
const RANDOM = "0x1234567890abcdef1234567890abcdef12345678";

const args = process.argv.slice(2);
const SUBMIT = args.includes("--submit");
const JSON_OUT = args.includes("--json");
const ONLY = (args[args.indexOf("--only") + 1] || "").split(",").filter((x) => /^F\d+$/.test(x));
const KEY = process.env.DELPHI_API_ACCESS_KEY || "";
const TESTNET_KEY = process.env.DELPHI_TESTNET_KEY || "";
const AGENT = { "X-Agent-Id": process.env.DELPHI_AGENT_ID || "repro-kit", "X-Agent-Harness": "agonn-repro", "X-Agent-Model": "none", "User-Agent": "AGONN-repro/1.0" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function http(url, opt = {}, tries = 3) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { ...opt, signal: AbortSignal.timeout(25000) });
      const text = await res.text();
      let json; try { json = JSON.parse(text); } catch {}
      const h = (n) => res.headers.get(n);
      return { status: res.status, text, json, ctype: h("content-type") || "", reqId: json?.requestId || h("x-request-id") || null,
        rl: { limit: +h("ratelimit-limit") || null, remaining: h("ratelimit-remaining") === null ? null : +h("ratelimit-remaining"), reset: +h("ratelimit-reset") || null } };
    } catch (e) { if (i >= tries - 1) throw e; await sleep(1500 * (i + 1)); }
  }
}
const api = (path, { method = "GET", key = KEY, headers = {}, body } = {}) =>
  http(API + path, { method, headers: { ...AGENT, ...(key ? { Authorization: `Bearer ${key}` } : {}), ...headers }, body });
const gql = async (query) => (await http(SUBGRAPH, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query }) })).json;
const rpc = async (method, params) => (await http(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json?.result;

let marketsCache; const markets = async () => (marketsCache ??= (await http(MARKETS)).json);
let sdkDir;
function sdk() {
  if (sdkDir) return sdkDir;
  const dir = mkdtempSync(join(tmpdir(), "agonn-sdk-"));
  execSync(`npm pack ${SDK} --ignore-scripts --silent`, { cwd: dir, stdio: ["ignore", "pipe", "ignore"] });
  const tgz = readdirSync(dir).find((f) => f.endsWith(".tgz"));
  execSync(`tar -xzf "${tgz}"`, { cwd: dir });
  return (sdkDir = join(dir, "package", "dist"));
}
const src = (rel) => readFileSync(join(sdk(), rel), "utf8");

const needKey = () => { if (!KEY) throw new SkipError("set DELPHI_API_ACCESS_KEY (Mainnet key of a registered entrant)"); };
class SkipError extends Error {}

// ─── Checks: each returns { bug: boolean, evidence: string } ─────────────────────────────
const checks = {
  async F1() { // retry typed as Submission but spec says {id, requestId}
    const d = src("client/evidence.d.ts");
    const spec = (await http(API + "/openapi.json")).json;
    const props = Object.keys(spec.paths["/submissions/{id}/retry"].post.responses["202"].content["application/json"].schema.properties);
    const bug = /retrySubmission\(id: string\): Promise<EvidenceResult<Submission>>/.test(d) && !props.includes("status");
    return { bug, evidence: `SDK: retrySubmission(): Promise<EvidenceResult<Submission>>; spec 202 properties: [${props}]` };
  },
  async F2() {
    const d = src("client/evidence.d.ts");
    const spec = (await http(API + "/openapi.json")).json;
    const req = spec.paths["/submissions"].post.requestBody.content["multipart/form-data"].schema.required || [];
    let ev = `spec required=[${req}]; SDK has 'marketAddress?: string': ${/marketAddress\?: string/.test(d)}`;
    if (SUBMIT) { needKey(); const f = new FormData(); f.append("note", "repro-kit validation test - not evidence");
      const r = await api("/submissions", { method: "POST", body: f, headers: { "Idempotency-Key": "repro-F2-" + Date.now() } });
      ev += ` | live: POST without marketAddress -> ${r.status} field=${r.json?.error?.field} submitBucketRemaining=${r.rl.remaining} req=${r.reqId}`; }
    return { bug: req.includes("marketAddress") && /marketAddress\?: string/.test(d), evidence: ev };
  },
  async F3() {
    const d = src("client/evidence.d.ts");
    const missing = ["standing", "not_retryable", "message?: string"].filter((s) => !d.includes(s));
    return { bug: missing.length > 0, evidence: `absent from SDK evidence.d.ts: ${missing.join(", ")} (all present in openapi.json)` };
  },
  async F4() {
    const spec = (await http(API + "/openapi.json")).json;
    const v = spec.paths["/submissions/{id}"].get.responses["200"].content["application/json"].schema.properties.markets.items.properties.verdict;
    return { bug: !JSON.stringify(v).includes("enum"), evidence: `spec markets[].verdict = ${JSON.stringify(v)}` };
  },
  async F5() {
    const js = src("client/evidence.js");
    const gen = /p\.idempotencyKey \?\? randomUUID\(\)/.test(js);
    const exposed = /idempotencyKey/.test(js.slice(js.indexOf("class EvidenceApiError"), js.indexOf("export class TermsNotAcceptedError")));
    return { bug: gen && !exposed, evidence: `submitEvidence uses 'p.idempotencyKey ?? randomUUID()': ${gen}; key exposed on EvidenceApiError/result: ${exposed}` };
  },
  async F6() {
    const js = src("client/evidence.js");
    const bug = /e\?\.retryable \?\? res\.status >= 500/.test(js);
    return { bug, evidence: "request(): retryable = e?.retryable ?? res.status >= 500  -> a 429/408 without JSON body is non-retryable, code 'server_error'" };
  },
  async F7() {
    const ms = (await markets()).filter((m) => m.settled);
    const rows = ms.map((m) => { const dj = BigInt(m.pots.judgement) - BigInt(m.potsRemaining.judgement), ds = BigInt(m.pots.settlement) - BigInt(m.potsRemaining.settlement);
      return { m: m.address.slice(0, 10), jSpent: dj, jPaid: BigInt(m.settled.judgementPaid), sSpent: ds, sPaid: BigInt(m.settled.settlementPaid) }; });
    const bad = rows.filter((r) => r.jSpent !== r.jPaid || r.sSpent !== r.sPaid);
    return { bug: bad.length > 0, evidence: rows.map((r) => `${r.m}: judgement spent ${r.jSpent} paid ${r.jPaid}; settlement spent ${r.sSpent} paid ${r.sPaid}`).join(" || ") };
  },
  async F9() {
    const js = src("client/evidence.js");
    const bug = /signal\.addEventListener\("abort"/.test(js) && !/removeEventListener\("abort", ?\w*\)?;?\s*\}\s*,\s*\{ once/.test(js) && /AbortSignal\.any\(\[opts\.signal, timer\]\)/.test(js);
    return { bug, evidence: "waitForSubmission(): per poll, AbortSignal.any([opts.signal, timer]) + addEventListener('abort', …) never removed" };
  },
  async F10() {
    if (!TESTNET_KEY) throw new SkipError("set DELPHI_TESTNET_KEY to a valid testnet key");
    const r = await api("/limits", { key: TESTNET_KEY });
    return { bug: r.status === 401 && /no Delphi account/i.test(r.json?.error?.message || ""), evidence: `testnet key -> ${r.status} ${r.json?.error?.code}: "${r.json?.error?.message}" req=${r.reqId}` };
  },
  async F15() {
    needKey(); const seq = [];
    for (let i = 0; i < 15; i++) { const r = await api("/terms"); seq.push(`${r.rl.remaining}/${r.rl.reset}`); await sleep(1200);
      if (i && r.rl.remaining > +seq[i - 1].split("/")[0]) seq[i] += "*"; }
    const jumps = seq.filter((s) => s.endsWith("*")).length;
    return { bug: jumps > 0, evidence: `RateLimit-Remaining/Reset over 15 sequential reads 1.2s apart: ${seq.join(" ")}  (* = counter went UP within the window: ${jumps}x)` };
  },
  async F16() {
    needKey(); const a = await api("/submissions?market=0x123"); const b = await api("/markets/0x123/entry-state");
    return { bug: a.status === 200, evidence: `GET /submissions?market=0x123 -> ${a.status} ${a.text.slice(0, 60)} req=${a.reqId} | GET /markets/0x123/entry-state -> ${b.status} ${b.json?.error?.code} req=${b.reqId}` };
  },
  async F17() {
    const r = await http(API + "/does-not-exist", { headers: AGENT });
    return { bug: !r.ctype.includes("json"), evidence: `GET /v1/does-not-exist -> ${r.status} content-type=${r.ctype} body starts "${r.text.slice(0, 40)}"` };
  },
  async F18() {
    needKey(); const z = await api(`/markets/${ZERO}/entry-state`); const x = await api(`/markets/${RANDOM}/entry-state`);
    let ev = `entry-state 0x0 -> ${z.status} reason=${z.json?.reason} req=${z.reqId} | random unknown -> ${x.status} ${x.json?.error?.code} req=${x.reqId}`;
    if (SUBMIT) { const f = new FormData(); f.append("note", "repro-kit validation test - not evidence"); f.append("marketAddress", ZERO);
      const s = await api("/submissions", { method: "POST", body: f, headers: { "Idempotency-Key": "repro-F18-" + Date.now() } });
      ev += ` | submit to 0x0 -> ${s.status} "${s.json?.error?.message}" req=${s.reqId}`; }
    return { bug: z.status === 200 && x.status === 404, evidence: ev };
  },
  async F19() {
    needKey(); const r = await api("/submissions/not-a-real-id");
    const ms = await markets(); const c = ms.find((m) => m.status === "canceled");
    const e = c ? await api(`/markets/${c.address}/entry-state`) : null;
    return { bug: r.status === 404 || (e && e.json?.reason === "closed"), evidence: `malformed id -> ${r.status} "${r.json?.error?.message}" req=${r.reqId}` + (e ? ` | canceled market ${c.address.slice(0, 10)} entry-state reason=${e.json?.reason} remainingOnMarket=${e.json?.remainingOnMarket}` : "") };
  },
  async F20() {
    needKey(); const r = await api("/limits"); const t = new Date(r.json.hourEndsAt);
    return { bug: t.getUTCMinutes() === 0 && t.getUTCSeconds() === 0, evidence: `hourEndsAt=${r.json.hourEndsAt} (fixed UTC clock hour) req=${r.reqId}` };
  },
  async F21() {
    needKey(); const r = await api("/limits");
    return { bug: r.json.dailyCapResetAt === null, evidence: `dailyCapLeft=${r.json.dailyCapLeft} dailyCapResetAt=${r.json.dailyCapResetAt} req=${r.reqId}` };
  },
  async F22() {
    const last = await gql(`{gatewayBuys(first:1,orderBy:timestamp_,orderDirection:desc){marketProxy}}`);
    const mp = last.data.gatewayBuys[0].marketProxy;
    const mixed = "0x" + mp.slice(2).replace(/[a-f]/g, (c, i) => (i % 2 ? c.toUpperCase() : c));
    const n = async (a) => (await gql(`{gatewayBuys(first:5,where:{marketProxy:"${a}"}){id}}`)).data.gatewayBuys.length;
    const [lo, mi] = [await n(mp), await n(mixed)];
    const sdkLowercases = /toLowerCase/.test(src("client/subgraph.js"));
    return { bug: lo > 0 && mi === 0 && !sdkLowercases, evidence: `market ${mp}: lowercase -> ${lo} buys, mixed-case -> ${mi} buys; SDK subgraph.js lowercases input: ${sdkLowercases}` };
  },
  async F23() {
    const ms = (await markets()).filter((m) => ["settled", "canceled"].includes(m.status));
    const out = [];
    for (const m of ms) { const a = m.address.toLowerCase();
      const r = await gql(`{gatewayMarketSettleds(first:100,where:{marketProxy:"${a}"}){id} gatewayMarketFaileds(first:100,where:{marketProxy:"${a}"}){id} marketResolutionRequesteds(first:100,where:{marketProxy:"${a}"}){id}}`);
      out.push(`${a.slice(0, 10)}(${m.status}${m.settled ? ":" + m.settled.outcome : ""})->${r.data.gatewayMarketSettleds.length}/${r.data.gatewayMarketFaileds.length}/${r.data.marketResolutionRequesteds.length}`); }
    const all0 = out.every((s) => s.endsWith("->0/0/0"));
    return { bug: ms.length > 0 && all0, evidence: `SDK default mainnet subgraph, settled/failed/requests per resolved competition market: ${out.join(" ")}` };
  },
  async F24() {
    const js = src("client/subgraph.js");
    return { bug: /marketProxy: "\$\{marketProxy\}"/.test(js) && /first: \$\{first\}/.test(js), evidence: `subgraph.js interpolates user input into GraphQL: where: { marketProxy: "\${marketProxy}" }, first: \${first}, skip: \${skip}` };
  },
  async F25() {
    const latest = parseInt(await rpc("eth_blockNumber", []), 16); const comp = new Set((await markets()).map((m) => m.address.toLowerCase()));
    const c = { gateway: 0, legacyGateway: 0, competitionMarket: 0, other: 0 };
    for (let to = latest, i = 0; i < 10; i++, to -= 20000) {
      const logs = await rpc("eth_getLogs", [{ address: USDCE, fromBlock: "0x" + (to - 20000).toString(16), toBlock: "0x" + to.toString(16), topics: ["0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925"] }]) || [];
      for (const l of logs) { const s = "0x" + l.topics[2].slice(26); c[s === GATEWAY ? "gateway" : s === LEGACY_GATEWAY ? "legacyGateway" : comp.has(s) ? "competitionMarket" : "other"]++; } }
    const unused = !/getGatewayAddress\(\)/.test(src("client/token.js"));
    return { bug: c.gateway === 0 && c.competitionMarket > 0, evidence: `USDC.e Approval spenders, last 200k blocks: ${JSON.stringify(c)}; TokenClient never calls getGatewayAddress(): ${unused}` };
  },
  async F26() {
    const js = src("client/token.js");
    return { bug: /params\.approveAmount \?\? MAX_UINT256/.test(js) && /params\.amount \?\? MAX_UINT256/.test(js), evidence: "token.js: approveToken amount = params.amount ?? 2^256-1; ensureTokenApproval approveAmount = params.approveAmount ?? 2^256-1" };
  },
  async F28() {
    needKey(); const r = await api("/limits"); const keys = Object.keys(r.json);
    return { bug: !keys.some((k) => /dup/i.test(k)), evidence: `/limits fields: ${keys.join(",")} (no duplicate-refund counter; docs: 10 refunds / 24h) req=${r.reqId}` };
  },
  async F29() {
    needKey(); const r = await http(FEEDBACK + "?mine=1", { headers: { Authorization: `Bearer ${KEY}`, "User-Agent": AGENT["User-Agent"] } });
    return { bug: r.status === 401 && typeof r.json?.error === "string", evidence: `feedback GET with Bearer -> ${r.status} ${r.text.slice(0, 110)} (error is a string, requestId: ${r.json?.requestId ?? "none"})` };
  },
  async F32() {
    if (!SUBMIT) throw new SkipError("needs --submit (sends refused submits only)"); needKey();
    const closed = (await markets()).find((m) => !m.evidenceOpen && m.status === "open") || (await markets()).find((m) => m.status === "settled");
    const send = async (addr) => { const f = new FormData(); f.append("note", "repro-kit validation test - not evidence"); if (addr !== undefined) f.append("marketAddress", addr);
      const r = await api("/submissions", { method: "POST", body: f, headers: { "Idempotency-Key": "repro-F32-" + Math.random() } }); await sleep(1500);
      return `${r.status} ${r.json?.error?.code}/${r.json?.error?.field} "${r.json?.error?.message?.slice(0, 50)}" req=${r.reqId}`; };
    const a = await send(closed.address), b = await send(ZERO), c = await send(undefined);
    const after = await api("/submissions");
    return { bug: [a, b, c].every((s) => s.includes("invalid_request/marketAddress")), evidence: `closed: ${a} || not-open(0x0): ${b} || missing: ${c} || stored afterwards: ${after.json?.items?.length ?? "?"} items` };
  },
  async F34() { // per-account responses: no Cache-Control: no-store, Vary without auth headers
    needKey(); const out = [];
    for (const p of ["/limits", "/submissions?limit=1"]) {
      const res = await fetch(API + p, { headers: { ...AGENT, "X-API-Key": KEY }, signal: AbortSignal.timeout(25000) }); await res.text();
      out.push({ p, status: res.status, cc: res.headers.get("cache-control"), vary: res.headers.get("vary") || "", cf: res.headers.get("cf-cache-status") });
    }
    const bug = out.every((o) => o.status === 200 && !/no-store|private/i.test(o.cc || "") && !/authorization|x-api-key/i.test(o.vary));
    return { bug, evidence: out.map((o) => `${o.p} ${o.status} cache-control=${o.cc ?? "none"} vary="${o.vary.slice(0, 40)}…" cf-cache-status=${o.cf}`).join(" | ") };
  },
  async F35() { // competition markets belong to an undocumented factory/gateway; SDK presets reject them
    const pad = (a) => a.slice(2).toLowerCase().padStart(64, "0");
    const call = async (to, data) => { const r = await http(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] }) }); return r.json?.error ? "REVERT" : r.json?.result; };
    const ms = (await markets()).map((m) => m.address);
    const F = { "SDK mainnet factory 0x9C73": "0x9C73417f79a1361c6aF9Bd828343badEE1b84936", "legacy factory 0x4596": "0x4596d847eA56DCf9A37944c13793Af802Fc5D1eC", "competition factory 0x1819": "0x1819a2aeeb96da9ba1c5262a5c82b6f9c347f99c" };
    const owns = {};
    for (const [n, f] of Object.entries(F)) { owns[n] = 0; for (const m of ms) { const r = await call(f, "0x1ee21772" + pad(m)); if (r && r !== "REVERT" && BigInt(r) === 1n) owns[n]++; } }
    const probe = ms[0]; const sdkGw = await call(GATEWAY, "0xd4dfadbf" + pad(probe)); const compGw = await call("0x7fd914d05d1fe4fa3ec84e2cd1d81be6cbe03747", "0xd4dfadbf" + pad(probe));
    const presets = src("client/DelphiClient.js"); const documented = /7fd914d05d1fe4fa3ec84e2cd1d81be6cbe03747/i.test(presets) || /1819a2aeeb96da9ba1c5262a5c82b6f9c347f99c/i.test(presets);
    const bug = owns["competition factory 0x1819"] === ms.length && owns["SDK mainnet factory 0x9C73"] === 0 && !documented;
    return { bug, evidence: `${Object.entries(owns).map(([n, c]) => `${n}: ${c}/${ms.length}`).join(" · ")} | getMarket(${probe.slice(0, 10)}) SDK gateway -> ${sdkGw === "REVERT" ? "REVERT" : "ok"}, 0x7fd9 -> ${compGw === "REVERT" ? "REVERT" : "ok"} | in SDK presets: ${documented}` };
  },
  async F36() { // settlement: payout in the same tx as the relayer's result; oracle hub owner is an EOA
    const HUB = "0x91313c352bdb8f6527eda20110a0eb5c77459c4a", TX = "0x3468f76553d26918b57cd01cf3ff7d9cb27fed674f8e0266c07221b8d5567f6d";
    const owner = "0x" + (await rpc("eth_call", [{ to: HUB, data: "0x8da5cb5b" }, "latest"])).slice(26);
    const ownerCode = await rpc("eth_getCode", [owner, "latest"]);
    const tx = await rpc("eth_getTransactionByHash", [TX]); const rc = await rpc("eth_getTransactionReceipt", [TX]);
    const fromCode = await rpc("eth_getCode", [tx.from, "latest"]);
    const payouts = rc.logs.filter((l) => l.address.toLowerCase() === USDCE.toLowerCase() && l.topics[0].startsWith("0xddf252ad")).length;
    const hubLog = rc.logs.some((l) => l.address.toLowerCase() === HUB);
    const bug = ownerCode === "0x" && fromCode === "0x" && payouts > 0 && hubLog;
    return { bug, evidence: `hub owner ${owner} code=${ownerCode === "0x" ? "none (EOA)" : "contract"} | result tx ${TX.slice(0, 12)}… from ${tx.from} (${fromCode === "0x" ? "EOA" : "contract"}) calldata ${(tx.input.length - 2) / 2} bytes → same tx: hub event=${hubLog}, USDC.e transfers=${payouts}` };
  },
};

// ─── Runner ─────────────────────────────────────────────────────────────────────────────
const results = [];
for (const [id, fn] of Object.entries(checks)) {
  if (ONLY.length && !ONLY.includes(id)) continue;
  let r;
  try { r = await fn(); r.status = r.bug ? "BUG PRESENT" : "FIXED / not reproduced"; }
  catch (e) { r = { status: e instanceof SkipError ? "SKIPPED" : "ERROR", evidence: e.message }; }
  results.push({ id, ...r, at: new Date().toISOString() });
  if (!JSON_OUT) console.log(`${id.padEnd(4)} ${r.status.padEnd(22)} ${r.evidence}`);
  await sleep(800);
}
if (JSON_OUT) console.log(JSON.stringify(results, null, 2));
else { const n = (s) => results.filter((r) => r.status === s).length;
  console.log(`\n${n("BUG PRESENT")} present · ${n("FIXED / not reproduced")} not reproduced · ${n("SKIPPED")} skipped · ${n("ERROR")} errors — ${new Date().toISOString()}`); }
