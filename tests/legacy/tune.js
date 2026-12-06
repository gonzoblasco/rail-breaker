// usage: node tune.js overrides.json  (levels = keys). Applies overrides to LV in memory, prints margin summary.
const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const ov=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const html=process.argv[3]||'/home/user/rail-breaker/index.html';
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html);await p.waitForTimeout(400);await p.evaluate(bot);
await p.evaluate(ov=>{for(const k in ov)Object.assign(LV[+k],ov[k]);},ov);
for(const k of Object.keys(ov)){const L=+k;
 const info=await p.evaluate(L=>{const w=buildLevel(L);return{n:w.obs.length,len:w.len,s:w.obs.map(o=>Math.round(o.s)),t:w.obs.map(o=>o.type).join('')};},L);
 const mn=r=>Math.min(...r.obs.map(o=>o.margin??-99));
 const ideal=await p.evaluate(L=>runBot(L,{reaction:.12,boostSlack:99},1),L);
 const clean=await p.evaluate(L=>runBot(L,{reaction:.22,boostSlack:6},1),L);
 const mist=[];for(let id=0;id<info.n;id++)for(const sd of [1,2])mist.push(await p.evaluate(([L,id,sd])=>{const r=runBot(L,{reaction:.22,boostSlack:6,mistakeId:id},sd);return{id,win:r.win,m:Math.min(...r.obs.map(o=>o.margin??-99))};},[L,id,sd]));
 const cas=[];for(let id=0;id<info.n;id++)cas.push(await p.evaluate(([L,id])=>{const r=runBot(L,{reaction:.4,boostSlack:0,useGem:false,detour:false,mistakeId:id},5);return{win:r.win};},[L,id]));
 const nb=await p.evaluate(L=>{const r=runBot(L,{reaction:.22,boostSlack:0},1);return{win:r.win,m:Math.min(...r.obs.map(o=>o.margin??-99))};},L); // competent but never boosts
 console.log(`L${L+1} ${info.t} len${info.len} spd${LV_speed(ov[k])} ideal ${mn(ideal).toFixed(1)}${ideal.win?'':'(LOSS)'} clean ${mn(clean).toFixed(1)}${clean.win?'':'(LOSS)'} noBoost ${nb.m.toFixed(1)}${nb.win?'':'(LOSS)'} | 1mistake worst ${Math.min(...mist.map(r=>r.m)).toFixed(1)} win ${(mist.filter(r=>r.win).length/mist.length).toFixed(2)} | casual win ${(cas.filter(r=>r.win).length/cas.length).toFixed(2)}`);
 console.log('   s:',info.s.join(','),' clean margins:',clean.obs.map(o=>o.margin).join(','));
}
console.log('errs',errs.join('|'));await b.close();
function LV_speed(o){return o.speed??'-';}
})();
