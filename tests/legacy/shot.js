const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:800,height:450}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(500);await p.evaluate(bot);
async function find(L,key,want,max){for(let id=0;id<max;id++){const o={reaction:.22,boostSlack:6};o[key]=id;if(key==='dawdleId')o.dawdleSec=5;const r=await p.evaluate(([L,o])=>{const r=runBot(L,o,1);return{win:r.win,medal:r.res&&r.res.medal,score:r.score};},[L,o]);if(r.win&&r.medal===want)return {id,score:r.score};}return null;}
async function capture(name,L,opts,want){
 const f=await find(L,opts,want,15);if(!f){console.log(name,'no case');return;}
 const o={reaction:.22,boostSlack:6};o[opts]=f.id;if(opts==='dawdleId')o.dawdleSec=5;
 await p.evaluate(([L,o])=>{SAVE.best=[];runBot(L,o,1);},[L,o]);
 await p.waitForTimeout(500);
 const box=await p.evaluate(()=>{const r=x=>{const e=[...document.querySelectorAll('#ui .btn')].find(b=>b.textContent.toLowerCase().includes(x));const q=e.getBoundingClientRect();return[Math.round(q.top),Math.round(q.bottom)];};const n=document.querySelector('#ui .next').getBoundingClientRect();return{next:r('next level'),retry:r('retry'),menu:r('main menu'),line:document.querySelector('#ui .next').textContent,lineFits:document.querySelector('#ui .next').scrollWidth<=document.querySelector('#ui .next').clientWidth+1,lineH:Math.round(n.height),vh:innerHeight};});
 console.log(name,JSON.stringify(f),JSON.stringify(box));
 await p.screenshot({path:name+'.png'});}
await capture('m_silver_z5_800',4,'mistakeId',2);
await capture('m_bronze_z3_800',2,'dawdleId',1);
// gold
await p.evaluate(()=>{SAVE.best=[];runBot(5,{reaction:.22,boostSlack:6},1);});await p.waitForTimeout(400);
console.log('gold line:',await p.evaluate(()=>document.querySelector('#ui .next').textContent));await p.screenshot({path:'m_gold_z6_800.png'});
await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(300);await p.screenshot({path:'m_gold_z6_1280.png'});
console.log('errs',errs.join('|'));await b.close();})();
