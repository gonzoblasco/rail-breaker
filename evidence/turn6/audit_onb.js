const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const HTML=process.argv[2]||'/home/user/rail-breaker/index.html';
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:800,height:450}});await p.goto('file://'+HTML);await p.waitForTimeout(400);await p.evaluate(bot);
const out=await p.evaluate(()=>{const L=[];let lastO='',lastT='',first={};
 const so=window.sfx;window.sfx=function(n,a){const t=G?+G.t.toFixed(1):0;if(['swing','ram','charge','gem','miss','clang','thunk','stall'].includes(n)&&!first[n]){first[n]=t;L.push(t+'s  [1ª vez acción/sonido] '+n);}return so.apply(this,arguments);};
 startLevel(0);__seed(2);BOT.reset({reaction:.22,boostSlack:6,detour:false,useGem:true},2);
 let n=0;while(scene==='play'&&G.phase==='run'&&n++<9000){BOT.tick(.016);__dbg.step(.016);const t=+G.t.toFixed(1);
  const o=$('obj').style.display!=='none'?$('obj').textContent:'';if(o!==lastO){lastO=o;L.push(t+'s  OBJETIVO: '+o);}
  const ts=$('toast').style.display!=='none'?$('toast').textContent:'';if(ts!==lastT){lastT=ts;if(ts)L.push(t+'s  AVISO:    '+ts);}
  if(!first.boost&&G.P.boosting){first.boost=t;L.push(t+'s  [1ª vez acción] BOOST (Space)');}
  if(!first.gemE&&G.gem===false&&first.gem){}
 }
 BOT.releaseAll();return L;});
out.forEach(x=>console.log(x));await b.close();})();
