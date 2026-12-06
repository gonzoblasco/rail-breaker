// casual bot: reaction drawn per action from U[0.40,0.55]; N seeded runs per zone; each seed picks the obstacle where its one mistake happens
const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const html=process.argv[2]||'/home/user/rail-breaker/index.html';const N=+(process.argv[3]||40);
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html);await p.waitForTimeout(400);await p.evaluate(bot);
const out={};
for(const L of [3,4,5]){
 const r=await p.evaluate(([L,N,NOACQ])=>{const n=buildLevel(L).obs.length;let wm=0,wn=0;const lost={};const mm=[];
  for(let sd=1;sd<=N;sd++){
   const base={reactRange:[.40,.55],noAcq:NOACQ,boostSlack:0,useGem:false,detour:false};
   const a=runBot(L,Object.assign({mistakeId:sd%n},base),sd);if(a.win)wm++;else lost[a.crash]=(lost[a.crash]||0)+1;mm.push(Math.min(...a.obs.map(o=>o.margin??-99)));
   const c=runBot(L,base,sd);if(c.win)wn++;}
  mm.sort((x,y)=>x-y);return{n,wm,wn,N,lost,minMargin:mm[0].toFixed(1),medMargin:mm[mm.length>>1].toFixed(1)};},[L,N,process.argv[4]==='swingonly']);
 console.log('Z'+(L+1),(process.argv[4]==='swingonly'?'casual SWING-ONLY reaction 0.40-0.55:':'casual ALL-ACTIONS reaction 0.40-0.55:')+' 1 error -> win',Math.round(r.wm/r.N*100)+'% ('+r.wm+'/'+r.N+')','| no error -> win',Math.round(r.wn/r.N*100)+'% ('+r.wn+'/'+r.N+')','| margin min/med',r.minMargin+'/'+r.medMargin,'| losses by obstacle id',JSON.stringify(r.lost));}
console.log('errs',errs.join('|'));await b.close();})();
