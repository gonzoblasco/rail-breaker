const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const html=process.argv[2]||'/home/user/rail-breaker/index.html';const out=process.argv[3]||'profiles.json';
const SEEDS=5,NS=30;
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html);await p.waitForTimeout(400);await p.evaluate(bot);
const P={
 experto:{o:{reaction:.12,boostSlack:99,boostBreak:true,detour:true,useGem:true},n:SEEDS},
 competente:{o:{reaction:.22,boostSlack:6,detour:true,useGem:true},n:SEEDS},
 'sin desvio a anillos':{o:{reaction:.22,boostSlack:6,detour:false,useGem:true},n:SEEDS},
 'sin boost':{o:{reaction:.22,boostSlack:0,detour:true,useGem:true},n:SEEDS},
 'sin boost ni anillos':{o:{reaction:.22,boostSlack:0,detour:false,useGem:true},n:SEEDS},
 'cazador de anillos':{o:{reaction:.22,boostSlack:6,detour:true,detourR:18,detourSlack:2.5,ringHunt:true,useGem:true},n:SEEDS},
 'cazador + 1 error':{o:{reaction:.22,boostSlack:6,detour:true,detourR:18,detourSlack:2.5,ringHunt:true,useGem:true},n:NS,mist:true},
 'competente + 1 error':{o:{reaction:.22,boostSlack:6,detour:true,useGem:true},n:NS,mist:true},
 'casual (0.40-0.55 + 1 error)':{o:{reactRange:[.40,.55],boostSlack:0,detour:false,useGem:false},n:NS,mist:true}};
const R={};
for(let L=0;L<6;L++){R[L]={};
 for(const [k,d] of Object.entries(P)){
  const rows=await p.evaluate(([L,o,n,mist])=>{const nn=buildLevel(L).obs.length,rs=[];for(let sd=1;sd<=n;sd++){const oo=Object.assign({},o);if(mist)oo.mistakeId=sd%nn;const r=runBot(L,oo,sd);rs.push({win:r.win,medal:r.res&&r.res.medal,score:r.score,chain:r.maxChain,ring:r.sc.ring,boost:r.sc.boost,cr:r.cnt.ring,cb:r.cnt.boost});}return rs;},[L,d.o,d.n,!!d.mist]);
  R[L][k]=rows;}
 console.log('zona',L+1,'listo');}
fs.writeFileSync(out,JSON.stringify(R));console.log('errs',errs.join('|'));await b.close();})();
