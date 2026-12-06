const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const HTML=process.argv[2]||'/home/user/rail-breaker/index.html';const TAG=process.argv[3]||'before';
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:800,height:450}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+HTML);await p.waitForTimeout(400);await p.evaluate(bot);
await p.evaluate(()=>{window.k=(c,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c,bubbles:true}));window.stepN=n=>{for(let i=0;i<n;i++)__dbg.step(.016)};
 window.FXS=()=>({parts:parts.length,pops:pops.length,shake:+(+shake).toFixed(2),flash:+flashA.toFixed(2),hs:+(+hitstop).toFixed(2),slow:+(+slowmo).toFixed(2),sq:G?+G.P.sq.toFixed(2):0,commit:G?+G.P.commit.toFixed(2):0,bump:G?+G.P.bump.toFixed(2):0,boosting:G?G.P.boosting:0,stall:G?+G.P.stall.toFixed(2):0,swing:G?+G.P.swing.toFixed(2):0});});
await p.keyboard.press('Space');await p.waitForTimeout(300);
const out={};
const shot=async n=>{await p.waitForTimeout(120);await p.screenshot({path:`shots/anim_${TAG}_${n}.png`});};
// 1. missed swing: real mouse click aimed at open ground, no obstacle near
await p.evaluate(()=>{startLevel(0);stepN(30);});
await p.mouse.move(520,300);await p.evaluate(()=>stepN(3));
const f0=await p.evaluate(()=>FXS());await p.mouse.down();await p.evaluate(()=>stepN(2));await p.mouse.up();
await p.evaluate(()=>stepN(12));out.swing_mid=await p.evaluate(()=>FXS());await shot('1_swing');
await p.evaluate(()=>stepN(6));out.miss=await p.evaluate(()=>FXS());await shot('1b_miss_recovery');
out.miss_before=f0;
// 2. bounce on reinforced barrier (zone 2 has R) - real collision code
await p.evaluate(()=>{startLevel(0);stepN(5);const o=W.obs.find(q=>q.type==='R'),pl=G.P;pl.x=o.x-3;pl.z=o.z;pl.face=Math.PI/2;});
await p.evaluate(()=>{k('KeyD',true);stepN(18);});out.bounce_before=await p.evaluate(()=>FXS());
await p.evaluate(()=>stepN(14));out.bounce=await p.evaluate(()=>FXS());await shot('2_bounce');await p.evaluate(()=>k('KeyD',false));
// 3. boost
await p.evaluate(()=>{startLevel(0);stepN(40);k('KeyW',true);k('Space',true);stepN(30);});out.boost=await p.evaluate(()=>FXS());await shot('3_boost');await p.evaluate(()=>{k('Space',false);k('KeyW',false);});
// 4. ring pickup
const rr=await p.evaluate(()=>{startLevel(0);stepN(60);const r=G.pick.find(q=>q.t==='ring'&&q.land);if(!r)return null;const a=FXS();G.P.x=r.x;G.P.z=r.z;stepN(2);return{a,b:FXS(),score:G.score,boost:G.boost};});out.ring=rr;await shot('4_ring');
// 5. gem
const gg=await p.evaluate(()=>{for(let L=0;L<6;L++){startLevel(L);stepN(60);const r=G.pick.find(q=>q.t==='gem'&&q.land);if(r){const a=FXS();G.P.x=r.x;G.P.z=r.z;stepN(2);return{L,a,b:FXS(),has:G.gem};}}return null;});out.gem=gg;await shot('5_gem');
// 6. stall
await p.evaluate(()=>{startLevel(3);stepN(5);const o=W.obs.find(q=>q.type==='R'),g=G,pl=g.P;g.strain=90;pl.x=o.x-2;pl.z=o.z;pl.vx=9;k('KeyD',true);stepN(25);k('KeyD',false);});out.stall=await p.evaluate(()=>FXS());await shot('6_stall');
// 7. win pose (presentation only: call winLevel after clearing) and fail (idle, real)
await p.evaluate(()=>{startLevel(0);stepN(5);W.obs.forEach(o=>o.alive=false);winLevel();stepN(40);});out.win=await p.evaluate(()=>FXS());await shot('7_win');
await p.evaluate(()=>stepN(70));await shot('7b_win_late');
await p.evaluate(()=>{startLevel(0);let n=0;while(G.phase==='run'&&n++<20000)__dbg.step(.016);stepN(25);});out.fail=await p.evaluate(()=>FXS());await shot('8_fail');
// 9. combo/chain popup & loot on smash (hit)
console.log(JSON.stringify(out,null,0));console.log('errs',errs.join('|'));fs.writeFileSync(`anim_${TAG}.json`,JSON.stringify(out));await b.close();})();
