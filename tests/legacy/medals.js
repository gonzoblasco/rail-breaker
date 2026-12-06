const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
const html=process.argv[2];
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
await p.goto('file://'+html);await p.waitForTimeout(400);await p.evaluate(bot);
await p.evaluate(()=>{LV[5].speed=6.6;});
const V={
 expert:{reaction:.12,boostSlack:99,useGem:true,detour:true},
 competent:{reaction:.22,boostSlack:6,useGem:true,detour:true},
 noBoost:{reaction:.22,boostSlack:0,useGem:true,detour:true},
 noRings:{reaction:.22,boostSlack:6,useGem:true,detour:false},
 noBoostNoRings:{reaction:.22,boostSlack:0,useGem:true,detour:false},
 casual:{reaction:.4,boostSlack:0,useGem:false,detour:false}};
const out={};
for(let L=0;L<6;L++){
 const info=await p.evaluate(L=>{const w=buildLevel(L);return{n:w.obs.length,base:w.base};},L);out[L]={info};
 for(const [k,o] of Object.entries(V)){const sc=[],ch=[],wins=[];
  for(const sd of [1,2,3]){const r=await p.evaluate(([L,o,sd])=>{const r=runBot(L,o,sd);return{win:r.win,score:r.score,chain:r.maxChain};},[L,o,sd]);sc.push(r.score);ch.push(r.chain);wins.push(r.win);}
  out[L][k]={sc,ch,wins};}
 // competent with one mistake anywhere
 const ms=[];for(let id=0;id<info.n;id++){const r=await p.evaluate(([L,id])=>{const r=runBot(L,{reaction:.22,boostSlack:6,mistakeId:id},1);return{win:r.win,score:r.score};},[L,id]);if(r.win)ms.push(r.score);}
 out[L].mist=ms;
 const f=a=>a.join('/');
 console.log('Z'+(L+1),'base',info.base,'| expert',f(out[L].expert.sc),'ch',f(out[L].expert.ch),'| competent',f(out[L].competent.sc),'ch',f(out[L].competent.ch),'| noBoost',f(out[L].noBoost.sc),'| noRings',f(out[L].noRings.sc),'| noBoost+noRings',f(out[L].noBoostNoRings.sc),'| casual',f(out[L].casual.sc),'wins',f(out[L].casual.wins.map(Number)),'| comp+1mistake min/med/max',Math.min(...ms),ms.sort((a,b)=>a-b)[ms.length>>1],Math.max(...ms));
}
fs.writeFileSync('medals_data.json',JSON.stringify(out));await b.close();})();
