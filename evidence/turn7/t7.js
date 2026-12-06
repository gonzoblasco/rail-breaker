const {chromium}=require('playwright');const fs=require('fs');const bot=fs.readFileSync('bot.js','utf8');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const ctx=await b.newContext({viewport:{width:800,height:450},permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///home/user/rail-breaker/index.html');await p.waitForTimeout(400);await p.evaluate(bot);
await p.keyboard.press('Space');await p.waitForTimeout(300);
// advice per obstacle type via real runs: casual bot with one mistake on zones 4 & 5 (it loses sometimes), plus an idle loss in zone 4
const adv=await p.evaluate(()=>{const out=[];
 for(const L of [3,4]){const n=buildLevel(L).obs.length;for(let sd=1;sd<=12;sd++){__seed(sd);const r=runBot(L,{reactRange:[.40,.55],boostSlack:0,useGem:false,detour:false,mistakeId:sd%n},sd);if(!r.win&&G.advice)out.push('Z'+(L+1)+' '+G.advice.a+' '+G.advice.b);}}
 return out;});
console.log('Avisos generados por derrotas reales del bot casual:');[...new Set(adv)].forEach(x=>console.log(' -',x));
// idle loss in zone 4 -> real fail screen
await p.evaluate(()=>{startLevel(3);let n=0;while(scene==='play'&&G.phase==='run'&&n++<20000)__dbg.step(.016);});
await p.waitForSelector('text=Retry');await p.waitForTimeout(300);await p.screenshot({path:'shots/t7_fail_800.png'});
const vis=await p.evaluate(()=>[...document.querySelectorAll('#ui .btn')].map(b=>{const r=b.getBoundingClientRect();return b.textContent+':'+(r.top>=0&&r.bottom<=innerHeight)}));console.log('botones fail',vis.join(' | '));
console.log('linea fail:',await p.evaluate(()=>document.querySelector('p.why').textContent));
await p.setViewportSize({width:1366,height:768});await p.waitForTimeout(200);await p.screenshot({path:'shots/t7_fail_1366.png'});await p.setViewportSize({width:800,height:450});
// log view
await p.click('text=Back to main menu');await p.click('text=Settings');await p.click('text=Attempt log');await p.waitForTimeout(300);await p.screenshot({path:'shots/t7_log_800.png'});
const lv=await p.evaluate(()=>{const pn=document.querySelector('#ui .panel');return{sh:pn.scrollHeight,ch:pn.clientHeight,btns:[...document.querySelectorAll('#ui .btn')].map(b=>{const r=b.getBoundingClientRect();return b.textContent+':'+(r.top>=0&&r.bottom<=innerHeight)})}});console.log('log panel',JSON.stringify(lv));
await p.click('text=Copy as text');await p.waitForTimeout(300);
console.log('copiado al portapapeles:',(await p.evaluate(()=>navigator.clipboard.readText().catch(e=>'ERR '+e))).split('\n').slice(0,8).join('\n'));
console.log('boton:',await p.evaluate(()=>document.querySelector('[data-act=logCopy]').textContent));
// reset needs two clicks; progress must survive
const before=await p.evaluate(()=>({log:SAVE.log.length,unl:SAVE.unlocked}));
await p.click('text=Reset log');console.log('1er clic ->',await p.evaluate(()=>[SAVE.log.length,document.querySelector('[data-act=logReset]').textContent]));
await p.click('text=Really reset?');const after=await p.evaluate(()=>({log:SAVE.log.length,unl:SAVE.unlocked,stored:JSON.parse(localStorage.getItem('railbreaker_v2')).log.length}));
console.log('antes',JSON.stringify(before),'despues',JSON.stringify(after));await p.screenshot({path:'shots/t7_log_reset.png'});
console.log('errs',errs.join('|'));await b.close();})();
