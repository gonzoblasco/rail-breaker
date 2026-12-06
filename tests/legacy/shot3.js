const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:800,height:450}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(500);await p.evaluate(bot);
const cases={
 'r3_bronze_z3_800':[2,{reaction:.22,boostSlack:6,detour:true,detourR:18,detourSlack:2.5,ringHunt:true,useGem:true}],
 'r3_silver_z5_800':[4,{reaction:.22,boostSlack:6,detour:true,useGem:true}],
 'r3_gold_z5_800':[4,{reaction:.12,boostSlack:99,boostBreak:true,detour:true,useGem:true}]};
for(const [name,[L,o]] of Object.entries(cases)){
 await p.evaluate(([L,o])=>{SAVE.best=[];runBot(L,o,1);},[L,o]);await p.waitForTimeout(500);
 const box=await p.evaluate(()=>{const q=x=>{const e=[...document.querySelectorAll('#ui .btn')].find(b=>b.textContent.toLowerCase().includes(x)).getBoundingClientRect();return[Math.round(e.top),Math.round(e.bottom)];};const n=document.querySelector('#ui .next'),pn=document.querySelector('#ui .panel').getBoundingClientRect();return{next:q('next level'),retry:q('retry'),menu:q('main menu'),line:n.textContent,lineFits:n.scrollWidth<=n.clientWidth+1,panel:[Math.round(pn.top),Math.round(pn.bottom)],vh:innerHeight,medal:G.res.medal,brk:[...document.querySelectorAll('.brk div')].map(d=>d.textContent)};});
 console.log(name,JSON.stringify(box));await p.screenshot({path:name+'.png'});}
console.log('errs',errs.join('|'));await b.close();})();
