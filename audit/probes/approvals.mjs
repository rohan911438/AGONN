// Read-only: which contracts are USDC.e spenders on Gensyn mainnet (public Approval logs, aggregated; no per-user output).
const RPC="https://rpc-gensyn-mainnet.t.conduit.xyz", TOKEN="0x5b32c997211621d55a89Cc5abAF1cC21F3A6ddF5";
const GW="0x982a67ae92d8de361957249fb2bb4a62bcc6a8d5", LGW="0x4e4e85c52e0f414cc67ee88d0c649ec81698d700";
const rpc=async(m,p)=>{const r=await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)throw new Error(JSON.stringify(j.error));return j.result};
const latest=parseInt(await rpc("eth_blockNumber",[]),16);
const markets=new Set((await (await fetch("https://competition.delphi.fyi/markets.json")).json()).map(m=>m.address.toLowerCase()));
const counts={gateway:0,legacyGateway:0,competitionMarketProxy:0,other:0}; let span=0, from=latest;
for(let i=0;i<20 && span<400000;i++){ const to=from; from=Math.max(0,to-20000); span+=to-from;
  try{ const logs=await rpc("eth_getLogs",[{address:TOKEN,fromBlock:"0x"+from.toString(16),toBlock:"0x"+to.toString(16),topics:["0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925"]}]);
    for(const l of logs){const sp="0x"+l.topics[2].slice(26); counts[sp===GW?"gateway":sp===LGW?"legacyGateway":markets.has(sp)?"competitionMarketProxy":"other"]++;}
  }catch(e){console.log("range err",e.message.slice(0,120));break;} }
console.log({latest,blocksScanned:span,approvalSpenders:counts});
