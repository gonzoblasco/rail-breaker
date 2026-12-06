const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const HTML=process.argv[2]||'/home/user/rail-breaker/index.html';const OUT=process.argv[3]||'audio_before.json';
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:800,height:450}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__nodes=0;const P=AudioScheduledSourceNode.prototype,s=P.start;P.start=function(){window.__nodes++;return s.apply(this,arguments);};});
await p.goto('file://'+HTML);await p.waitForTimeout(300);await p.evaluate(bot);
await p.evaluate(()=>{window.LOG=[];const T=()=>G&&typeof G.t==='number'?+G.t.toFixed(2):null;
 const snap=()=>({ac:AC?AC.state:'none',gain:master?+master.gain.value.toFixed(2):null,mus:musicMode,duck,boost:!!boostNode});
 const w=(n,f)=>{const o=window[n];window[n]=function(){const r=o.apply(this,arguments);LOG.push({ev:n,a:[].slice.call(arguments).join(','),t:T(),scene,nodes:window.__nodes,...snap()});return r;};};
 ['sfx','music','boostSnd','setSound'].forEach(w);
 window.mark=l=>LOG.push({ev:'#'+l,scene,nodes:window.__nodes,...snap()});
 window.snapNow=snap;
 window.k=(c,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c,bubbles:true}));
 window.stepN=(n,dt)=>{for(let i=0;i<n;i++)__dbg.step(dt||.016);};});
const R={};
const nodesIn=async ms=>{const a=await p.evaluate(()=>window.__nodes);await p.waitForTimeout(ms);return (await p.evaluate(()=>window.__nodes))-a;};
// S0 boot: no gesture
R.boot=await p.evaluate(()=>({scene,...snapNow()}));
// S1 first gesture
await p.keyboard.press('Space');await p.waitForTimeout(200);R.afterGesture=await p.evaluate(()=>({scene,...snapNow()}));
R.menuMusicNodes1s=await nodesIn(1000);
// S2 sound off/on from Settings
await p.click('text=Settings');await p.click('text=Sound: ON');await p.waitForTimeout(200);
R.soundOff=await p.evaluate(()=>({...snapNow(),save:SAVE.sound}));R.soundOffSfxNodes=await p.evaluate(()=>{const a=window.__nodes;sfx('hit');sfx('ui');return window.__nodes-a;});
await p.click('text=Sound: OFF');await p.waitForTimeout(200);R.soundOn=await p.evaluate(()=>({...snapNow(),save:SAVE.sound}));
R.soundOnSfxNodes=await p.evaluate(()=>{const a=window.__nodes;sfx('ui');return window.__nodes-a;});
await p.click('text=Back');
// S3 level start (real click), grace ticks and horn
await p.click('text=Start');await p.click('.card >> nth=0');await p.waitForTimeout(300);
R.levelStart=await p.evaluate(()=>({scene,...snapNow()}));
await p.evaluate(()=>stepN(260));R.afterGrace=await p.evaluate(()=>({t:G.t,...snapNow()}));
// S4 pause/resume
await p.keyboard.press('Escape');await p.waitForTimeout(200);R.paused=await p.evaluate(()=>({paused,...snapNow()}));R.pausedMusicNodes1s=await nodesIn(1000);
await p.click('text=Resume');await p.waitForTimeout(200);R.resumed=await p.evaluate(()=>({paused,...snapNow()}));
// S5 pause -> restart, pause -> menu
await p.keyboard.press('Escape');await p.waitForTimeout(150);await p.click('text=Restart level');await p.waitForTimeout(300);R.restarted=await p.evaluate(()=>({scene,paused,t:G.t,...snapNow()}));
await p.keyboard.press('Escape');await p.waitForTimeout(150);await p.click('text=Back to main menu');await p.waitForTimeout(300);R.toMenu=await p.evaluate(()=>({scene,paused,...snapNow()}));
// S6 idle fail, then retry
await p.evaluate(()=>{mark('idle-run');});await p.click('text=Start');await p.click('.card >> nth=0');await p.waitForTimeout(200);
await p.evaluate(()=>{let n=0;while(scene==='play'&&n++<20000)__dbg.step(.016);});await p.waitForTimeout(300);
R.fail=await p.evaluate(()=>({scene,...snapNow()}));R.failNodes1s=await nodesIn(1000);
await p.click('text=Retry');await p.waitForTimeout(300);R.retry=await p.evaluate(()=>({scene,...snapNow()}));
// S7 trigger-by-event checks with setup (position only), real collision code produces the sound
await p.evaluate(()=>{startLevel(0);stepN(5);mark('thunk-test');const o=W.obs.find(q=>q.type==='L');const g=G,pl=g.P;pl.x=o.x-(o.r+.75)-.6;pl.z=o.z;pl.vx=4;pl.vz=0;stepN(40);});
await p.evaluate(()=>{startLevel(0);stepN(5);mark('fizzle-test');G.gem=true;G.P.x=W.start.x;k('KeyE',true);stepN(3);k('KeyE',false);stepN(3);});
// wrench
const hasFix=await p.evaluate(()=>{startLevel(0);stepN(5);mark('fix-test');const f=G.pick.find(q=>q.t!=='ring'&&q.t!=='gem');if(f){G.P.x=f.x;G.P.z=f.z;stepN(5);return f.t;}return null;});R.fixPickupFound=hasFix;
// strain stall on reinforced barrier
await p.evaluate(()=>{startLevel(3);stepN(5);mark('stall-test');const o=W.obs.find(q=>q.type==='R'),g=G,pl=g.P;g.strain=90;pl.x=o.x-2;pl.z=o.z;pl.vx=9;pl.vz=0;k('KeyD',true);stepN(40);k('KeyD',false);});
// real bot runs: competent with a mistake (zone 4), expert w/ boost breaks (zone 6), full win flow
await p.evaluate(()=>{mark('bot-z4-competent+mistake');__seed(3);const r=runBot(3,{reaction:.22,boostSlack:6,detour:true,useGem:true,mistakeId:2},3);window.__w4=r.win;});
await p.evaluate(()=>{mark('bot-z6-expert');__seed(5);const r=runBot(5,{reaction:.12,boostSlack:99,boostBreak:true,detour:true,useGem:true},5);window.__w6=r.win;});
R.win=await p.evaluate(()=>({scene,w4:window.__w4,w6:window.__w6,...snapNow()}));
const log=await p.evaluate(()=>window.LOG);
fs.writeFileSync(OUT,JSON.stringify({R,log,errs}));
console.log(JSON.stringify(R,null,1));console.log('errs',errs.join('|'));await b.close();})();
