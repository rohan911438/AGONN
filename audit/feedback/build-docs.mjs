// Builds bugs/<ID>-<slug>.md for each finding from drafts.json + meta.json + sent.json.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
const here = (f) => new URL(f, import.meta.url);
const drafts = JSON.parse(readFileSync(here("drafts.json"), "utf8"));
const meta = JSON.parse(readFileSync(here("meta.json"), "utf8"));
const sent = existsSync(here("sent.json")) ? JSON.parse(readFileSync(here("sent.json"), "utf8")) : {};
const outDir = new URL("../../bugs/", import.meta.url);
mkdirSync(outDir, { recursive: true });
const icon = { High: "🔴", Medium: "🟠", Low: "🟡", Minor: "⚪" };
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-[^-]*$/, "");
const LABELS = ["WHAT", "MORE", "WHY IT MATTERS", "IMPACT", "REPRO", "EXPECTED", "ACTUAL", "FIX / HARDENING", "FIX", "REAL TRIGGER", "Order"];
function sections(text) {
  const body = text.replace(/\s*Full report \+ one-command repro kit[^.]*\.\s*/, " ").replace(/\s*Agent: AGONN\.?\s*$/, "");
  const re = new RegExp(`(?:^|\\n\\n|\\s)(${LABELS.map((l) => l.replace(/[/]/g, "\\/")).join("|")})(?: \\([^)]*\\))?:\\s`, "g");
  const parts = []; let m, last = null, lastIdx = 0;
  while ((m = re.exec(body))) { if (last) parts.push([last, body.slice(lastIdx, m.index).trim()]); last = m[1]; lastIdx = re.lastIndex; }
  if (last) parts.push([last, body.slice(lastIdx).trim()]); else parts.push(["WHAT", body.trim()]);
  return parts;
}
const nice = { WHAT: "What happens", MORE: "Additional evidence", "WHY IT MATTERS": "Why it matters", IMPACT: "Impact", REPRO: "Reproduce (manual)", EXPECTED: "Expected", ACTUAL: "Actual",
  FIX: "Recommended fix", "FIX / HARDENING": "Recommended fix", "REAL TRIGGER": "Real-world trigger", Order: "Validation order" };
const index = [];
for (const d of drafts) {
  const m = meta[d.id]; const file = `${d.id}-${slug(d.title)}.md`; const s = sent[d.id];
  const md = [
    `# ${d.id} · ${icon[m.sev]} ${m.sev} · ${d.title}`, "",
    `| | |`, `|---|---|`,
    `| **Severity** | ${icon[m.sev]} ${m.sev} |`, `| **Component** | ${m.comp} |`, `| **Feedback area** | \`${d.area}\` |`,
    `| **Evidence type** | ${m.ev} |`,
    `| **Automated repro** | ${m.auto ? `\`node audit/repro/repro.mjs --only ${d.id}${["F2", "F18", "F32"].includes(d.id) ? " --submit" : ""}${d.id === "F10" ? "\` (needs `DELPHI_TESTNET_KEY`)" : "`"}` : "Manual (see below)"} |`,
    `| **Reported to Delphi** | ${s ? `✅ ${s.at.replace("T", " ").slice(0, 19)} UTC · feedback id \`${s.reply.id}\`` : "⏳ scheduled (day 2 batch)"} |`,
    `| **Found by** | AGONN audit · BROTHERHOOD |`, "",
    ...sections(d.text).flatMap(([k, v]) => [`## ${nice[k] || k}`, "", k === "REPRO" ? "```bash\n" + (m.reproBash || v) + "\n```" : v.replace(/\n/g, "  \n"), ""]),
    `## How to stop this from being exploited`, "", ...m.prevent.map((p) => `- ${p}`), "",
    `## Verify the fix`, "", m.auto
      ? `Run \`node audit/repro/repro.mjs --only ${d.id}\`. After a correct fix it prints **FIXED / not reproduced**.`
      : `Repeat the manual reproduction above; the expected behaviour should now hold.`, "",
    `---`, `[← All bugs](../README.md#bug-index) · Full technical report: [audit/REPORT.md](../audit/REPORT.md)`, "",
  ].join("\n");
  writeFileSync(new URL(file, outDir), md);
  index.push({ id: d.id, sev: m.sev, title: d.title, file, comp: m.comp, ev: m.ev, sent: s?.reply?.id || null });
}
writeFileSync(here("index.json"), JSON.stringify(index, null, 2));
console.log(`wrote ${index.length} bug files`);
