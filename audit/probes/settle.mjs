const U="https://api.goldsky.com/api/public/project_cmnoqdag1obop01z3efnu8ssq/subgraphs/delphi-mainnet-autoset/1.0.0/gn";
const q=async(query)=>{for(let k=0;k<3;k++){try{const r=await fetch(U,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query})});return await r.json()}catch{await new Promise(z=>setTimeout(z,1500))}}};
const ms=(await (await fetch("https://competition.delphi.fyi/markets.json")).json()).filter(m=>m.status==="settled"||m.status==="canceled");
for(const m of ms){const a=m.address.toLowerCase();
 // exactly the query SDK getMarketSettlement sends with settlementEconomics=true (mainnet default)
 const r=await q(`{ gatewayMarketSettleds(first:100,where:{marketProxy:"${a}"}){id winningOutcomeIdx marketCreatorReward refund marketCreatorTradingFeesCut} gatewayMarketFaileds(first:100,where:{marketProxy:"${a}"}){id} marketResolutionRequesteds(first:100,where:{marketProxy:"${a}"}){id} }`);
 console.log(m.status, a.slice(0,10), "list says outcome:", m.settled?.outcome ?? "-", "| SDK subgraph ->", r.errors? "ERROR "+r.errors[0].message.slice(0,100) : `settled:${r.data.gatewayMarketSettleds.length} failed:${r.data.gatewayMarketFaileds.length} requests:${r.data.marketResolutionRequesteds.length}`);}
const any=await q(`{gatewayMarketSettleds(first:1,orderBy:timestamp_,orderDirection:desc){timestamp_}}`); console.log("latest settlement indexed:",any.data.gatewayMarketSettleds[0]&&new Date(any.data.gatewayMarketSettleds[0].timestamp_*1000).toISOString());
