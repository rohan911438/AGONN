const URL_="https://api.goldsky.com/api/public/project_cmnoqdag1obop01z3efnu8ssq/subgraphs/delphi-mainnet-autoset/1.0.0/gn";
const q=async(query)=>{for(let k=0;k<3;k++){try{const r=await fetch(URL_,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query})});return [r.status,await r.text()]}catch(e){await new Promise(z=>setTimeout(z,1500))}}return [0,"fetch failed"]};
const ms=await (await fetch("https://competition.delphi.fyi/markets.json")).json();
// find a competition market with trades in this subgraph
let hit=null;
for(const m of ms.slice(0,56)){ const [,t]=await q(`{gatewayBuys(first:1,where:{marketProxy:"${m.address.toLowerCase()}"}){id}}`); if(t.includes('"id"')){hit=m.address.toLowerCase();break;} }
console.log("market with buys in autoset subgraph:",hit);
const checksum=(await import("node:crypto"), null);
if(hit){
  const mixed=hit.slice(0,2)+hit.slice(2).replace(/[a-f]/g,(c,i)=>i%2?c.toUpperCase():c); // mixed-case variant (as a checksummed address would be)
  for(const [label,a] of [["lowercase",hit],["mixed-case",mixed]]){const [s,t]=await q(`{gatewayBuys(first:5,where:{marketProxy:"${a}"}){id}}`);console.log(label,s,t.slice(0,160));}
}
const meta=await q(`{_meta{block{number timestamp} hasIndexingErrors}}`); console.log("meta",meta[1]);
// injection shape check (harmless): a quote in marketProxy breaks/changes the query
const [s2,t2]=await q(`{gatewayBuys(first:1,where:{marketProxy:"0x" }) { id } }`); console.log("sanity",s2,t2.slice(0,120));
