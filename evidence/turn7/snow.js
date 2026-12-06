const {chromium}=require('playwright');const fs=require('fs');const bot=fs.readFileSync('bot.js','utf8');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:800,height:450}});await p.goto('file:///home/user/rail-breaker/index.html');await p.waitForTimeout(400);await p.evaluate(bot);
const info=await p.evaluate(()=>{const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2];};
 const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 return [0,1,2,3,4,5].map(L=>{const w=buildLevel(L),Z=ZONES[L],ty=w.obs.map(o=>o.type),s=w.obs.map(o=>o.s).sort((a,b)=>a-b),gaps=s.slice(1).map((v,i)=>v-s[i]);
  const g=cr(OCOL.R[0],Z.g1),g2=cr(OCOL.R[1],Z.g2);
  return{z:L+1,name:Z.name,ground:Z.g1,n:ty.length,L:ty.filter(t=>t==='L').length,R:ty.filter(t=>t==='R').length,S:ty.filter(t=>t==='S').length,pairs:gaps.filter(x=>x<10).length,contrastBarrierVsGround:+Math.min(g,g2).toFixed(2),contrastRoadblock:+Math.min(cr(OCOL.L[0],Z.g1),cr(OCOL.L[1],Z.g2)).toFixed(2),speed:LV[L].speed,grace:LV[L].grace};});});
info.forEach(r=>console.log(JSON.stringify(r)));
// current casual / competent numbers for zones 4,5 (strict definition, 40 seeds)
for(const L of [3,4]){const r=await p.evaluate(L=>{const n=buildLevel(L).obs.length,N=40;let cw=0;const lost={};for(let sd=1;sd<=N;sd++){__seed(sd);const r=runBot(L,{reactRange:[.40,.55],boostSlack:0,useGem:false,detour:false,mistakeId:sd%n},sd);if(r.win)cw++;else lost[r.crash]=(lost[r.crash]||0)+1;}
  let pw=0,pt=0;for(let id=0;id<n;id++)for(const sd of[1,2]){const r=runBot(L,{reaction:.22,boostSlack:6,detour:true,useGem:true,mistakeId:id},sd);pt++;if(r.win)pw++;}return{cw,N,lost,pw,pt};},L);console.log('Z'+(L+1),JSON.stringify(r));}
// screenshots: Z4 and Z5, hero near first barrier
for(const L of [3,4]){await p.evaluate(L=>{startLevel(L);for(let i=0;i<5;i++)__dbg.step(.016);const o=[...W.obs].sort((a,b)=>a.s-b.s).find(q=>q.type==='R');G.P.x=o.x-4;G.P.z=o.z;G.P.face=Math.PI/2;for(let i=0;i<20;i++)__dbg.step(.016);$('toast').style.display='none';},L);await p.waitForTimeout(150);await p.screenshot({path:`shots/t7_zone${L+1}_barrier.png`});}
await b.close();})();
