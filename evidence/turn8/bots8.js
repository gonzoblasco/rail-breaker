const {chromium}=require('playwright');const fs=require('fs');const bot=fs.readFileSync('bot.js','utf8');
const html=process.argv[2],out=process.argv[3];
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});await p.goto('file://'+html);await p.waitForTimeout(400);await p.evaluate(bot);
const R={};
for(const L of [1,3,4,5]){R[L]=await p.evaluate(L=>{const n=buildLevel(L).obs.length,N=40;let cw=0,csum=0;const lost={};
 for(let sd=1;sd<=N;sd++){__seed(sd);const r=runBot(L,{reactRange:[.40,.55],boostSlack:0,useGem:false,detour:false,mistakeId:sd%n},sd);if(r.win)cw++;else lost[r.crash]=(lost[r.crash]||0)+1;csum+=r.score||0;}
 let pw=0,pt=0,pm=99,sumM=0,cnt=0;for(let id=0;id<n;id++)for(const sd of[1,2]){__seed(sd);const r=runBot(L,{reaction:.22,boostSlack:6,detour:true,useGem:true,mistakeId:id},sd);pt++;if(r.win)pw++;const ms=r.obs.map(o=>o.margin??-99);pm=Math.min(pm,Math.min(...ms));sumM+=ms.reduce((a,b)=>a+b,0);cnt+=ms.length;}
 __seed(1);const c=runBot(L,{reaction:.22,boostSlack:6,detour:true,useGem:true},1);
 return{casual:cw,N,lost,casualScoreSum:csum,comp:pw,pt,worst:+pm.toFixed(3),meanMargin:+(sumM/cnt).toFixed(4),cleanMin:+Math.min(...c.obs.map(o=>o.margin)).toFixed(3),cleanScore:c.score};},L);}
fs.writeFileSync(out,JSON.stringify(R));for(const L of Object.keys(R)){const r=R[L];console.log('Z'+(+L+1),'casual',r.casual+'/'+r.N,JSON.stringify(r.lost),'| comp+1err',r.comp+'/'+r.pt,'peor margen',r.worst,'margen medio',r.meanMargin,'| competente limpio: margen min',r.cleanMin,'score',r.cleanScore);}
await b.close();})();
