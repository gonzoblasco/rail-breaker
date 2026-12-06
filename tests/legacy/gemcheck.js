const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(400);await p.evaluate(bot);
for(let L=1;L<6;L++){
 const r=await p.evaluate(L=>{__seed(1);__dbg.act('play',L);G.gem=true;BOT.reset({reaction:.22,boostSlack:6});let uses=0;const orig=window.usePower;window.usePower=function(){if(G.gem)uses++;return orig();};
  let n=0;while(scene==='play'&&n<14400){BOT.tick(1/60);__dbg.step(1/60);n++;}window.usePower=orig;BOT.releaseAll();
  return{uses,score:G.score,win:scene==='result',medal:G.res&&G.res.medal,gold:LV[L].medals[2],max:null};},L);
 console.log('Z'+(L+1),JSON.stringify(r));}
await b.close();})();
