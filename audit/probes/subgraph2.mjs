const URL_="https://api.goldsky.com/api/public/project_cmnoqdag1obop01z3efnu8ssq/subgraphs/delphi-mainnet-autoset/1.0.0/gn";
const q=async(query)=>{for(let k=0;k<3;k++){try{const r=await fetch(URL_,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query})});return await r.json()}catch(e){await new Promise(z=>setTimeout(z,1500))}}return null};
const last=await q(`{gatewayBuys(first:1,orderBy:timestamp_,orderDirection:desc){marketProxy timestamp_}}`);
const mp=last.data.gatewayBuys[0].marketProxy; console.log("latest buy market",mp,"at",new Date(last.data.gatewayBuys[0].timestamp_*1000).toISOString());
const mixed="0x"+mp.slice(2).replace(/[a-f]/g,(c,i)=>i%2?c.toUpperCase():c);
for(const [l,a] of [["lowercase",mp],["mixed-case",mixed]]){const r=await q(`{gatewayBuys(first:5,where:{marketProxy:"${a}"}){id}}`);console.log(l,"->",r.errors?("ERROR "+r.errors[0].message.slice(0,140)):(r.data.gatewayBuys.length+" buys"));}
const ms=await (await fetch("https://competition.delphi.fyi/markets.json")).json();
const comp=new Set(ms.map(m=>m.address.toLowerCase()));
const recent=await q(`{gatewayBuys(first:1000,orderBy:timestamp_,orderDirection:desc){marketProxy}}`);
const ids=new Set(recent.data.gatewayBuys.map(b=>b.marketProxy)); console.log("distinct markets in last 1000 buys:",ids.size,"of which competition markets:",[...ids].filter(x=>comp.has(x)).length);
