// usage: node casual.js <html> '<json overrides {levelIdx:{speed,grace}}>' levels
const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
const html=process.argv[2],ov=JSON.parse(process.argv[3]||'{}'),levels=(process.argv[4]||'3,4,5').split(',').map(Number);
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html);await p.waitForTimeout(400);await p.evaluate(bot);
await p.evaluate(ov=>{for(const k in ov)Object.assign(LV[+k],ov[k]);},ov);
for(const L of levels){
 const n=await p.evaluate(L=>buildLevel(L).obs.length,L);const out={};
 for(const rx of [.3,.4,.5]){let w=0,cnt=0;const lost=[];
  for(let id=0;id<n;id++){const r=await p.evaluate(([L,id,rx])=>{const r=runBot(L,{reaction:rx,boostSlack:0,useGem:false,detour:false,mistakeId:id},5);return{win:r.win,crash:r.crash,m:Math.min(...r.obs.map(o=>o.margin??-99))};},[L,id,rx]);cnt++;if(r.win)w++;else lost.push(id+'>'+r.crash);}
  out[rx]=Math.round(w/cnt*100)+'% ('+w+'/'+cnt+')';}
 // also: casual with NO mistake at all, to see the ceiling
 const nm=await p.evaluate(L=>{const r=runBot(L,{reaction:.4,boostSlack:0,useGem:false,detour:false},5);return{win:r.win,m:Math.min(...r.obs.map(o=>o.margin??-99))};},L);
 console.log('Z'+(L+1),'speed',await p.evaluate(L=>LV[L].speed,L),'grace',await p.evaluate(L=>LV[L].grace,L),'| casual+1 mistake win by reaction:',JSON.stringify(out),'| casual no mistake: win',nm.win,'minMargin',nm.m.toFixed(1));
}
console.log('errs',errs.join('|'));await b.close();})();
