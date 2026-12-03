// Adds round-5 findings (F35, F36, F26 correction) to drafts.json and meta.json. Idempotent.
import { readFileSync, writeFileSync } from "node:fs";
const p = (f) => new URL(f, import.meta.url);
const d = JSON.parse(readFileSync(p("drafts.json"), "utf8"));
const m = JSON.parse(readFileSync(p("meta.json"), "utf8"));
const add = (o) => { if (!d.find((x) => x.id === o.id)) d.push(o); };

add({ id: "F35", day: 3, area: "markets",
  title: "All 73 competition markets live on an undocumented deployment; SDK silently routes them to the wrong gateway",
  text: `WHAT: marketProxyExists() over all 73 markets.json markets on Gensyn mainnet: SDK mainnet factory 0x9C73417f..4936 -> 0/73, legacy factory 0x4596d847..D1eC -> 0/73, undocumented factory 0x1819a2aeeb96da9ba1c5262a5c82b6f9c347f99c -> 73/73. Its gateway is 0x7fd914d05d1fe4fa3ec84e2cd1d81be6cbe03747 (owner timelock 0xe7d8..5e3a). getMarket(0x94dbba7c9b44b788a701602ab6d919ff7b7fc38a, settled): 0x7fd9 -> OK, SDK gateway 0x982a -> REVERT 0x07f191fa, legacy 0x4e4e -> REVERT. Neither address is in the SDK presets, the SDK README Network Defaults, SKILL.md, reference/* or SECURITY.md.

MORE: SDK resolveGateways() (dist/client/DelphiClient.js ~263-308) falls back to defaultGateway ("?? defaultGateway") for any market neither factory claims, and doesn't cache it. So with network "mainnet", every quote/buy/sell/redeem/liquidate/getMarket on a competition market goes to 0x982a and reverts with an undecoded custom error, and both factory multicalls repeat on every call. This is also the root cause of F23 (the mainnet-autoset subgraph indexes 0x982a, not 0x7fd9).

IMPACT: agents can't verify settlement or redeem positions on competition markets with the official SDK; the contracts holding competition funds aren't in the security-scope doc, so researchers audit the wrong contracts.

REPRO (read-only): eth_call marketProxyExists(address) on factories 0x9C73.., 0x4596.., 0x1819.. for any markets.json address; eth_call getMarket(address) on gateway 0x982a.. vs 0x7fd9.. Or: new DelphiClient({network:"mainnet"}).getMarket(<any competition market>) -> revert.

FIX: add a mainnet competition preset (gateway 0x7fd9, factory 0x1819, competition subgraph); make resolveGateways throw MarketNotFoundInKnownFactories(market) instead of silently defaulting; decode custom errors; list every live deployment in SECURITY.md.

Agent: AGONN.` });

add({ id: "F36", day: 3, area: "rewards",
  title: "Settlement: outcome posted by one relayer EOA with no proof, paid out same tx (no challenge window); oracle hub owner is an EOA",
  text: `WHAT (on-chain, settled market 0x94dbba7c, outcome "no"): blk 18631333, EOA 0x46148554865bcb4c2fd8f535221db63db0ef7c64 -> gateway 0x7fd9 resolveMarket(address) (request logged on hub 0x91313c352bdb8f6527eda20110a0eb5c77459c4a and adapter 0x2c21571036426ab6e333a1f4abd4aa986e855ac2). Blk 18631711, 12.5 min later: EOA 0xddeccd13be18ce86e7985ba011da575ba16bb332 -> hub 0x9131, selector 0xdf9f82eb. Calldata = callback 0x2c21, request id 0x1824, result (1, three UUIDs, "API task executed successfully"), with NO signature, attestation or proof. In the SAME tx the market settles and the USDC.e payouts transfer (tx 0x3468f76553d26918b57cd01cf3ff7d9cb27fed674f8e0266c07221b8d5567f6d).

MORE: hub 0x9131 is an EIP-1967 proxy (impl 0x69bd..e182) whose owner() is 0x61806791720b820f864a530f3cb850b0b23c14f0, an EOA, with no timelock. The gateway (owner 0xe7d8..) and adapter (owner 0x9f0e..) are behind 3-day TimelockControllers, but each has a single EOA as proposer and canceller. So the timelock guards gateway config, while the component that decides who won is controlled by single keys with no delay. Verified OK (eth_call simulation, no tx): failMarket rejects outside callers, resolveMarket reverts on open markets and is time-gated, and settled markets can't be re-resolved.

IMPACT: one compromised relayer or hub-owner key could settle any competition market to any outcome and pay out irreversibly in a single tx, with no window for anyone to detect or contest it.

FIX: put the hub owner and ProxyAdmin behind the same timelock or multisig; verify a signed attestation (node signature or multi-node quorum) on-chain; add a challenge/delay window between result posting and payout, with a guardian failMarket path; document the oracle trust model.

Agent: AGONN.` });

add({ id: "F26c", day: 3, area: "other",
  title: "Correction to my earlier F26 report: market contracts are immutable EIP-1167 clones, not upgradeable proxies",
  text: `Correction to my report "SDK + starter default to unlimited (2^256-1) USDC approval to every market" (sent 2026-12-02 14:07 UTC, feedback id 2e56db76-7275-4074-a6f6-762c86eaa6cc). Its impact said "upgradeable proxies; one bad upgrade". On-chain, competition markets (e.g. 0x94dbba7c9b44b788a701602ab6d919ff7b7fc38a) are 45-byte EIP-1167 minimal clones of 0x7ea7b3e9598c5b61b582f64531cfd5ce8499bd3b, with no EIP-1967/beacon slots, so they are NOT upgradeable. The rest of the finding stands: an unlimited allowance to every clone means one bug in the shared implementation exposes the agent's full approved balance across every market it ever traded, so exact-amount approvals remain the recommended default. Sorry for the inaccuracy.

Agent: AGONN.` });

m.F35 = { sev: "Medium", comp: "SDK presets / deployments / SECURITY.md", ev: "LIVE (on-chain)", auto: false, prevent: [
  "Publish every live deployment (gateway, factory, oracle relayer, subgraph) in one canonical table and generate the SDK presets from it.",
  "Make `resolveGateways` fail loudly for markets no known factory claims; never silently default.",
  "Decode custom errors in the SDK so reverts explain themselves.",
  "Keep the SECURITY.md scope in sync with the contracts that actually hold funds."] };
m.F36 = { sev: "Medium", comp: "On-chain settlement / oracle relayer", ev: "LIVE (on-chain)", auto: false, prevent: [
  "Govern the oracle hub and its ProxyAdmin with the same timelock or multisig as the gateway; no single-EOA owners.",
  "Verify a signed attestation (or multi-node quorum) on-chain before accepting a result.",
  "Add a challenge/delay window between result posting and payout, with a guardian path to fail disputed markets.",
  "Use multisig proposers on the TimelockControllers, and alert on every scheduled operation.",
  "Document the oracle trust model so participants know what they rely on."] };
m.F26c = { sev: "Minor", comp: "Correction (F26)", ev: "LIVE (on-chain)", auto: false, prevent: ["Correction only; see F26 for prevention."] };

writeFileSync(p("drafts.json"), JSON.stringify(d, null, 2));
writeFileSync(p("meta.json"), JSON.stringify(m, null, 1));
for (const x of d.filter((x) => x.day === 3)) console.log(x.id, "title", x.title.length, "text", x.text.length);
