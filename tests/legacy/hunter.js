const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(400);await p.evaluate(bot);
const P={
 cazador:{reaction:.22,boostSlack:6,detour:true,detourR:18,detourSlack:2.5,ringHunt:true,useGem:true},
 'cazador + boost-break':{reaction:.22,boostSlack:6,boostBreak:true,detour:true,detourR:18,detourSlack:2.5,ringHunt:true,useGem:true}};
const R={};
for(let L=0;L<6;L++){R[L]={};
 for(const [k,o] of Object.entries(P)){
  R[L][k]=await p.evaluate(([L,o])=>{const nn=buildLevel(L).obs.length,rs=[];for(let sd=1;sd<=5;sd++){const r=runBot(L,o,sd);rs.push({win:r.win,score:r.score,chain:r.maxChain,ring:r.sc.ring,boost:r.sc.boost,cr:r.cnt.ring,cb:r.cnt.boost,m:Math.min(...r.obs.map(x=>x.margin??-99))});}
   const rm=[];for(let sd=1;sd<=15;sd++){const r=runBot(L,Object.assign({mistakeId:sd%nn},o),sd);rm.push({win:r.win,score:r.score,chain:r.maxChain,ring:r.sc.ring,boost:r.sc.boost,m:Math.min(...r.obs.map(x=>x.margin??-99))});}
   return {clean:rs,mist:rm};},[L,o]);}}
fs.writeFileSync('hunter_raw.json',JSON.stringify(R));
for(let L=0;L<6;L++)for(const k of Object.keys(P)){const c=R[L][k].clean,m=R[L][k].mist;const bn=c.map(r=>r.ring+r.boost);console.log('Z'+(L+1),k.padEnd(22),'limpio win',c.filter(r=>r.win).length+'/5','bonus',Math.min(...bn)+'..'+Math.max(...bn),'(anillos',Math.round(c.reduce((a,r)=>a+r.cr,0)/5)+', boost',(c.reduce((a,r)=>a+r.cb,0)/5).toFixed(1)+')','score',Math.min(...c.map(r=>r.score))+'..'+Math.max(...c.map(r=>r.score)),'margen min',Math.min(...c.map(r=>r.m)).toFixed(1),'| 1 error win',m.filter(r=>r.win).length+'/15','bonus',Math.min(...m.filter(r=>r.win).map(r=>r.ring+r.boost))+'..'+Math.max(...m.filter(r=>r.win).map(r=>r.ring+r.boost)));}
console.log('errs',errs.join('|'));await b.close();})();
