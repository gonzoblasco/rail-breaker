const {chromium}=require('playwright');const fs=require('fs');const bot=fs.readFileSync('bot.js','utf8');
const HTML='/home/user/rail-breaker/index.html';
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
for(const [W,H] of [[800,450],[1366,768]]){
 const p=await b.newPage({viewport:{width:W,height:H}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML);await p.waitForTimeout(500);await p.evaluate(bot);
 let n=0;const sh=async name=>{await p.waitForTimeout(250);await p.screenshot({path:`cs2/${W}_${String(++n).padStart(2,'0')}_${name}.png`});};
 await p.waitForTimeout(1500);await sh('intro_a');await p.waitForTimeout(3500);await sh('intro_b');
 await p.keyboard.press('Space');await p.waitForTimeout(300);await sh('menu');
 await p.click('text=How to play');await sh('how_to_play');await p.click('button:text-is("Back")');
 await p.click('text=Settings');await sh('settings');await p.click('text=Attempt log');await sh('attempt_log');await p.click('button:text-is("Back")');await p.click('button:text-is("Back")');
 await p.click('text=Start');await sh('zone_select');
 await p.click('.card >> nth=0');await p.waitForTimeout(300);
 await p.evaluate(()=>{for(let i=0;i<60;i++)__dbg.step(.016);});await sh('play_z1_start');
 await p.keyboard.press('Escape');await sh('pause');await p.click('text=Resume');
 for(const L of [1,2,3,4,5]){await p.evaluate(L=>{startLevel(L);for(let i=0;i<5;i++)__dbg.step(.016);const o=[...W.obs].sort((a,b)=>a.s-b.s)[1];G.P.x=o.x-5;G.P.z=o.z+1;G.P.face=Math.PI/2;for(let i=0;i<25;i++)__dbg.step(.016);$('toast').style.display='none';},L);await sh('play_z'+(L+1));}
 await p.evaluate(()=>{startLevel(3);let n=0;while(scene==='play'&&G.phase==='run'&&n++<20000)__dbg.step(.016);for(let i=0;i<8;i++)__dbg.step(.016);});await sh('crash_moment');
 await p.waitForSelector('text=Retry');await p.waitForTimeout(300);await sh('fail_screen');await p.click('text=Retry');await p.waitForTimeout(200);
 await p.evaluate(()=>{__seed(2);runBot(3,{reaction:.22,boostSlack:6,detour:true,useGem:true},2);});await sh('result_z4');
 await p.evaluate(()=>{startLevel(0);__dbg.step(.016);W.obs.forEach(o=>o.alive=false);winLevel();for(let i=0;i<40;i++)__dbg.step(.016);});await sh('zone_clear_moment');
 await p.evaluate(()=>{startEnding();});await p.waitForTimeout(4000);await sh('ending_a');await p.waitForTimeout(12000);await sh('ending_b');
 try{await p.waitForSelector('text=Back to main menu',{timeout:240000});await p.waitForTimeout(600);await sh('ending_final');}catch(e){console.log('ending final timeout',W);}
 console.log(W,'screens',n,'errs',errs.join('|'));await p.close();}
await b.close();})();
