const {chromium}=require('playwright');
const html=process.argv[2];
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html);await p.waitForTimeout(400);
const r=await p.evaluate(()=>{
 const out={};
 for(const chain0 of [0,5]){
  for(const how of ['hammer','charge']){
   __dbg.act('play',3);                                   // zone 4 has stacked blockades
   const o=W.obs.find(x=>x.type==='S');
   G.chain=chain0;G.chainT=4;G.score=0;G.maxChain=chain0;
   if(how==='hammer'){demolish(o,'hammer');demolish(o,'hammer');demolish(o,'hammer');}   // 3 layers, 3 swings
   else demolish(o,'charge');                                                              // one gem blast
   out[how+'_chain'+chain0]={score:G.score,chainAfter:G.chain,alive:o.alive};
  }}
 return out;});
console.log(JSON.stringify(r,null,1));console.log('errs',errs.join('|'));await b.close();})();
