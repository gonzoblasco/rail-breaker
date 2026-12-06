const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(500);await p.evaluate(bot);
await p.evaluate(()=>{__seed(1);__dbg.act('play',1);BOT.reset({reaction:.12,boostSlack:99,boostBreak:true,detour:true,useGem:true},1);});
let got=null,ring=false;
for(let i=0;i<3000&&!got;i++){
 const s=await p.evaluate(()=>{for(let k=0;k<4;k++){BOT.tick(1/60);__dbg.step(1/60);}return{scene,boost:pops.filter(x=>x.s.startsWith('BOOST')).length,ring:pops.filter(x=>x.s==='+10').length,score:G.score};});
 if(s.boost>0){got=s;}
 if(s.scene!=='play')break;
}
console.log('found',JSON.stringify(got));
await p.waitForTimeout(250);await p.screenshot({path:'pop_boostbreak.png'});
console.log('pops on screen:',await p.evaluate(()=>pops.map(x=>x.s).join(' | ')));
console.log('errs',errs.join('|'));await b.close();})();
