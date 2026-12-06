const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:800,height:450}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(500);await p.evaluate(bot);
const st=()=>p.evaluate(()=>({scene,paused,t:G?+G.t.toFixed(2):null,cs:G?+G.conv.s.toFixed(2):null,px:G?+G.P.x.toFixed(2):null}));
const ok=(n,c)=>console.log((c?'PASS ':'FAIL ')+n);
await p.keyboard.press('Space');await p.waitForTimeout(300);
ok('intro skipped -> menu',(await st()).scene==='menu');
await p.click('text=Start');await p.click('.card >> nth=0');await p.waitForTimeout(800);
ok('level started',(await st()).scene==='play');
// PAUSE
await p.keyboard.press('Escape');await p.waitForTimeout(300);const a=await st();await p.screenshot({path:'f_pause.png'});
await p.keyboard.down('KeyD');await p.waitForTimeout(1500);await p.keyboard.up('KeyD');const c=await st();
ok('pause freezes time, convoy and player',a.paused&&c.t===a.t&&c.cs===a.cs&&c.px===a.px);
await p.click('text=Resume');await p.waitForTimeout(800);const d=await st();ok('resume runs again',!d.paused&&d.t>a.t);
// RESTART from pause
await p.waitForTimeout(1500);const before=(await st()).t;
await p.keyboard.press('Escape');await p.waitForTimeout(200);await p.click('text=Restart level');await p.waitForTimeout(400);const e=await st();
ok('restart level resets the clock',e.scene==='play'&&!e.paused&&e.t<before);
// BACK TO MENU from pause
await p.keyboard.press('Escape');await p.waitForTimeout(200);await p.click('text=Back to main menu');await p.waitForTimeout(300);ok('pause -> main menu',(await st()).scene==='menu');
// FAIL -> RETRY (idle until convoy hits)
await p.click('text=Start');await p.click('.card >> nth=0');
await p.waitForFunction(()=>scene==='fail',null,{timeout:120000});await p.waitForTimeout(300);await p.screenshot({path:'f_fail.png'});ok('idle convoy crash -> fail screen',true);
await p.click('text=Retry');await p.waitForTimeout(500);ok('fail Retry restarts level',(await st()).scene==='play'&&(await st()).t<2);
// WIN (bot via fixed-step) -> result -> Retry
await p.evaluate(()=>{window.__r=runBot(0,{reaction:.22,boostSlack:6},1);});
ok('bot wins zone 1',(await st()).scene==='result');await p.screenshot({path:'f_result_800.png'});
await p.click('text=Retry');await p.waitForTimeout(400);ok('result Retry restarts',(await st()).scene==='play');
await p.evaluate(()=>{window.__r=runBot(0,{reaction:.22,boostSlack:6},1);});
await p.click('text=Next level');await p.waitForTimeout(500);const nx=await p.evaluate(()=>({scene,lvl,name:W.name}));ok('Next level -> zone 2 ('+nx.name+')',nx.scene==='play'&&nx.lvl===1);
await p.keyboard.press('Escape');await p.click('text=Back to main menu');
// unlock persisted
ok('zone 2 unlocked + best kept',await p.evaluate(()=>SAVE.unlocked>=2&&SAVE.best[0].score>0));
// ENDING via settings, natural end with button
await p.click('text=Settings');await p.click('text=Play ending scene');await p.waitForTimeout(500);ok('ending scene starts',(await st()).scene==='ending');
await p.waitForSelector('text=Back to main menu',{timeout:240000});await p.screenshot({path:'f_ending.png'});
await p.click('text=Back to main menu');await p.waitForTimeout(400);ok('ending -> main menu',(await st()).scene==='menu');
// FINALE after beating zone 6
await p.evaluate(()=>{SAVE.unlocked=6;window.__r=runBot(5,{reaction:.22,boostSlack:6},1);});
ok('bot wins zone 6',(await st()).scene==='result');await p.screenshot({path:'f_result_z6.png'});
await p.click('text=Finale');await p.waitForTimeout(600);ok('Finale -> ending scene',(await st()).scene==='ending');
await p.keyboard.press('Escape');await p.waitForTimeout(300);ok('Esc in ending -> main menu',(await st()).scene==='menu');
console.log('errs',errs.join('|'));await b.close();})();
