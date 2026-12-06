// real-time run: the bot plays through the real requestAnimationFrame loop (render, camera, UI), then we poke the real UI
const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const L=+process.argv[2];const tag='rt'+(L+1);
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:800,height:450}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(500);
await p.evaluate(bot);await p.evaluate(()=>__seed(1));
await p.keyboard.press('Space');await p.waitForTimeout(300);          // skip intro (real key)
await p.click('text=Start');await p.waitForTimeout(300);              // real menu clicks
if(L>0)await p.evaluate(L=>{SAVE.unlocked=6},L);
await p.evaluate(L=>__dbg.act('play',L),L);                           // (same call the level card makes)
await p.evaluate(()=>{BOT.reset({reaction:.22,boostSlack:6});attachRealtime();});
const t0=Date.now();let shot=false,swing=false;
while(true){
 const st=await p.evaluate(()=>({scene,phase:G&&G.phase,t:G&&+G.t.toFixed(1),score:G&&G.score,left:W&&W.obs.filter(o=>o.alive).length}));
 if(!swing&&st.scene==='play'&&await p.evaluate(()=>G.P.swing>=0)){await p.screenshot({path:tag+'_swing.png'});swing=true;}
 if(st.phase==='win'&&!shot){await p.waitForTimeout(600);await p.screenshot({path:tag+'_zoneclear.png'});shot=true;}
 if(st.scene==='result'||st.scene==='fail')break;
 if(Date.now()-t0>1500000){console.log('timeout',JSON.stringify(st));break;}
 await p.waitForTimeout(700);
}
await p.waitForTimeout(400);await p.screenshot({path:tag+'_result.png'});
console.log(tag,JSON.stringify(await p.evaluate(()=>({scene,score:G.score,t:+G.t.toFixed(1),res:G.res,chain:G.maxChain}))),'wallSec',Math.round((Date.now()-t0)/1000),'errs',errs.join('|'));
fs.writeFileSync(tag+'_state.json','{}');
await p.evaluate(()=>{BOT.reset({});BOT.releaseAll();});
await b.close();})();
