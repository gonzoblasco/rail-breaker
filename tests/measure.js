// usage: node measure.js <html path> <out.json> [levels]
const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
const [,, html,out,lv]=process.argv;const levels=(lv||'0,1,2,3,4,5').split(',').map(Number);
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html);await p.waitForTimeout(500);await p.evaluate(bot);
const R={};
for(const L of levels){
 const info=await p.evaluate(L=>{const w=buildLevel(L);return{len:w.len,speed:w.speed,grace:w.grace,n:w.obs.length,base:w.base,medals:w.medals,types:w.obs.map(o=>o.type).join('')};},L);
 const comp={reaction:.22,boostSlack:6};
 const ideal=await p.evaluate(L=>runBot(L,{reaction:.12,boostSlack:99},1),L);          // best-case player, no mistakes
 const clean=await p.evaluate(L=>runBot(L,{reaction:.22,boostSlack:6},1),L);            // competent, no mistakes
 // competent player with ONE mistake, tried at every obstacle and 3 loot seeds
 const mist=[];for(let id=0;id<info.n;id++)for(const sd of [1,2,3])mist.push(await p.evaluate(([L,id,sd])=>{const r=runBot(L,{reaction:.22,boostSlack:6,mistakeId:id},sd);return{id,sd,win:r.win,minM:Math.min(...r.obs.map(o=>o.margin===null?-99:o.margin)),score:r.score,t:r.t};},[L,id,sd]));
 // casual player: slower reactions, never boosts, no gem, one mistake
 const casual=[];for(let id=0;id<info.n;id++)casual.push(await p.evaluate(([L,id])=>{const r=runBot(L,{reaction:.4,boostSlack:0,useGem:false,detour:false,mistakeId:id},5);return{id,win:r.win,minM:Math.min(...r.obs.map(o=>o.margin===null?-99:o.margin))};},[L,id]));
 R[L]={info,ideal,clean,mist,casual};
 const mm=mist.map(r=>r.minM),wr=mist.filter(r=>r.win).length/mist.length,cw=casual.filter(r=>r.win).length/casual.length;
 console.log('L'+(L+1),JSON.stringify(info.types),'len',info.len,'spd',info.speed,'| ideal min',Math.min(...ideal.obs.map(o=>o.margin??-99)),'win',ideal.win,'| clean min',Math.min(...clean.obs.map(o=>o.margin??-99)),'win',clean.win,'| 1-mistake worst',Math.min(...mm).toFixed(1),'winrate',wr.toFixed(2),'| casual winrate',cw.toFixed(2));
}
fs.writeFileSync(out,JSON.stringify(R));console.log('errs',errs.join('|'));await b.close();})();
