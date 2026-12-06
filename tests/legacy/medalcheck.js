const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(400);await p.evaluate(bot);
const MN=['-','BRONCE','PLATA','ORO'];
const profiles={
 'experto (boost+anillos+gema)':{reaction:.12,boostSlack:99,useGem:true,detour:true},
 'competente':{reaction:.22,boostSlack:6,useGem:true,detour:true},
 'competente sin boost':{reaction:.22,boostSlack:0,useGem:true,detour:true},
 'competente sin anillos':{reaction:.22,boostSlack:6,useGem:true,detour:false},
 'casual':{reaction:.4,boostSlack:0,useGem:false,detour:false}};
const res=[];
for(let L=0;L<6;L++){
 const m=await p.evaluate(L=>LV[L].medals,L);const row={L,m};
 for(const [k,o] of Object.entries(profiles)){const r=await p.evaluate(([L,o])=>{const r=runBot(L,o,1);return{win:r.win,score:r.score,medal:r.res&&r.res.medal};},[L,o]);row[k]=r.win?r.score+' '+MN[r.medal]:'PIERDE';}
 // competent + 1 mistake anywhere: medal distribution
 const n=await p.evaluate(L=>buildLevel(L).obs.length,L);const cnt={1:0,2:0,3:0,lose:0};
 for(let id=0;id<n;id++){const r=await p.evaluate(([L,id])=>{const r=runBot(L,{reaction:.22,boostSlack:6,mistakeId:id},1);return{win:r.win,medal:r.res&&r.res.medal};},[L,id]);if(r.win)cnt[r.medal]++;else cnt.lose++;}
 row.mist='oro '+cnt[3]+' / plata '+cnt[2]+' / bronce '+cnt[1]+' / pierde '+cnt.lose+' de '+n;
 // dawdler: freezes 5s at one obstacle (chain breaks for sure)
 const dc={1:0,2:0,3:0,lose:0};for(let id=0;id<n;id++){const r=await p.evaluate(([L,id])=>{const r=runBot(L,{reaction:.22,boostSlack:6,dawdleId:id,dawdleSec:5},1);return{win:r.win,medal:r.res&&r.res.medal};},[L,id]);if(r.win)dc[r.medal]++;else dc.lose++;}
 row.daw='oro '+dc[3]+' / plata '+dc[2]+' / bronce '+dc[1]+' / pierde '+dc.lose;
 console.log('Z'+(L+1),'umbrales(bronce/plata/oro)',m.join('/'));for(const k of Object.keys(profiles))console.log('   ',k.padEnd(30),row[k]);console.log('    competente + 1 error (cada obstaculo):',row.mist);console.log('    competente + pausa de 5 s (cada obstaculo):',row.daw);
}
// does using the power charge hurt the score? count uses and compare
const cu=await p.evaluate(()=>{let uses=0;const orig=window.usePower;window.usePower=function(){if(G.gem)uses++;return orig();};const out=[];for(let L=0;L<6;L++){uses=0;const r=runBot(L,{reaction:.12,boostSlack:99,useGem:true,detour:true},2);out.push('Z'+(L+1)+' gemas usadas '+uses+' score '+r.score);}window.usePower=orig;return out;});
console.log(cu.join(' | '));
console.log('errs',errs.join('|'));await b.close();})();
