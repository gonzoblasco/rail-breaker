// Deterministic verification of the intro. rAF is replaced; frames are driven by hand at 60 fps. The game file is only read.
const {chromium}=require('playwright');const fs=require('fs');
const HTML=process.argv[2]||'/home/user/rail-breaker/index.html',OUT=process.argv[3]||'verify_intro.json';
const INIT=()=>{window.__cb=null;window.requestAnimationFrame=cb=>{window.__cb=cb;return 1;};Math.random=(()=>{let s=777;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();};
const BOOT=()=>{window.__ts=1000;window.__fr=()=>{window.__ts+=1000/60;window.__cb(window.__ts);};window.__fr();startIntro();window.__fr();};
const RUN=()=>{
 const R={frames:0,minGap:1e9,minGapT:0,minHeroTrain:1e9,maxAcc:0,v0:null,trainFirstVis:null,heroFirstDrawn:null,heroFirstVis:null,cleared:null,clamped:0,endT:null,maxShake:0,maxFlash:0,flashOn:[],flashCol:{},events:[],sceneAtEnd:null,trainVisAtT0:null};
 const W_=innerWidth,H_=innerHeight,vis=q=>q&&q.x>0&&q.x<W_&&q.y>0&&q.y<H_;let prevV=0,prevFlash=0,CL=null,CLAMP=0;
 for(let i=0;i<60*17&&scene==='intro';i++){
  window.__fr();if(scene!=='intro'){R.endT=+sceneT.toFixed(2);break;}
  R.frames++;const t=sceneT;CL=IS.cleared;CLAMP=Math.max(CLAMP,IS.clamped);
  let trainVis=false,minX=1e9;for(let k=-23;k<=3.5;k+=2.5){const q0=pathAt(W,IS.front+k),kk=Math.hypot(q0.dx,q0.dz);for(const lat of[-1.3,1.3])for(const y of[.6,3]){const q=proj(q0.x-q0.dz/kk*lat,y,q0.z+q0.dx/kk*lat);if(vis(q)){trainVis=true;minX=Math.min(minX,q.x);}}}
  if(i===0)R.trainVisAtT0=trainVis;
  if(trainVis&&!R.trainFirstVis)R.trainFirstVis={t:+t.toFixed(2),minXpx:Math.round(minX),front:+IS.front.toFixed(2),v:+IS.v.toFixed(2)};
  if(R.v0===null)R.v0=+IS.v.toFixed(3);
  if(i>2)R.maxAcc=Math.max(R.maxAcc,Math.abs(IS.v-prevV)*60);prevV=IS.v;
  for(const o of IS.obs)if(o.alive){const gap=(o.s-o.r)-(IS.front+3.9);if(gap<R.minGap){R.minGap=+gap.toFixed(2);R.minGapT=+t.toFixed(2);}}
  if(IS.heroOn){const q=proj(heroX.x,1,heroX.z),v=vis(q);
   if(!R.heroFirstDrawn)R.heroFirstDrawn={t:+t.toFixed(2),onScreen:!!v,x:q&&Math.round(q.x),y:q&&Math.round(q.y)};
   if(v&&!R.heroFirstVis)R.heroFirstVis={t:+t.toFixed(2),x:Math.round(q.x),y:Math.round(q.y)};
   for(let s=IS.front-23.4;s<=IS.front+3.9;s+=1){const p=pathAt(W,s),d=Math.hypot(p.x-heroX.x,p.z-heroX.z);if(d<R.minHeroTrain){R.minHeroTrain=+d.toFixed(2);R.minHeroTrainT=+t.toFixed(2);}}}
  R.maxShake=Math.max(R.maxShake,shake);R.maxFlash=Math.max(R.maxFlash,flashA);
  if(flashA>prevFlash+.01&&flashA>=.2){R.flashOn.push(+t.toFixed(2));R.flashCol[flashC]=1;}prevFlash=flashA;
 }
 R.cleared=CL;R.clamped=CLAMP;R.sceneAtEnd=scene;return R;};
const SKIP=async(p,how)=>{ // real input paths
 if(how==='click')await p.evaluate(()=>document.querySelector('#ui .skip').click());
 else if(how==='esc')await p.keyboard.press('Escape');else if(how==='space')await p.keyboard.press('Space');else if(how==='enter')await p.keyboard.press('Enter');
 else await p.evaluate(()=>act('toMenu'));};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const all={viewports:{},skip:[],rm:{}};
 const newPage=async(w,h,opts)=>{const bb=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const ctx=await bb.newContext(Object.assign({viewport:{width:w,height:h}},opts||{}));const p=await ctx.newPage();p.__b=bb;p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error')p.errs.push(m.text());});await p.addInitScript(INIT);await p.goto('file://'+HTML);await p.waitForTimeout(400);await p.evaluate(BOOT);return p;};
 // A. full run per viewport
 for(const [w,h] of [[800,450],[1366,768],[1280,720],[1024,768],[2560,1080],[390,844]]){const p=await newPage(w,h);const r=await p.evaluate(RUN);r.errs=p.errs;all.viewports[w+'x'+h]=r;console.log(w+'x'+h,JSON.stringify(r).slice(0,900));await p.__b.close();}
 // B. skip at many moments with every input path; nothing may be left behind
 {const p=await newPage(800,450);const times=[0,.1,.5,1,2,2.9,3.9,4.5,5.3,5.5,6.4,7,7.8,8.9,9.5,10.3,11,12,13,14.1];const hows=['click','esc','space','enter','act'];let n=0;
  for(const T of times){const how=hows[n++%hows.length];
   const r=await p.evaluate(T=>{startIntro();window.__fr();for(let i=0;i<Math.round(T*60);i++)window.__fr();return{t:+sceneT.toFixed(2),hasIS:!!IS};},T);
   await SKIP(p,how);
   const c=await p.evaluate(()=>{const q=[];for(let i=0;i<90;i++)window.__fr();
    return{scene,IS:IS===null,parts:parts.length,pops:pops.length,shake,flashA,boost:boostNode===null,menuPanel:!!document.querySelector('#ui .panel'),introCap:!!document.getElementById('introCap'),skipBtn:!!document.querySelector('#ui .skip'),obs:W.obs.length,alive:W.obs.filter(o=>o.alive).length,hudHidden:document.getElementById('hud').style.display==='none'};});
   // go on playing zone 1 for a moment: no intro leftovers
   const g=await p.evaluate(()=>{startLevel(0);for(let i=0;i<30;i++)window.__dbg.step(.016);return{scene,parts:parts.length,pops:pops.length,G:!!G,t:+G.t.toFixed(2)};});
   const ok=c.scene==='menu'&&c.IS&&c.parts<=40&&c.pops===0&&c.shake<.05&&c.flashA<.05&&c.boost&&c.menuPanel&&!c.introCap&&!c.skipBtn&&c.obs===5&&c.alive===5&&g.scene==='play'&&g.pops===0;
   all.skip.push({at:T,how,before:r,after:c,play:g,ok});await p.evaluate(()=>toMenu());}
  all.skipErrs=p.errs;await p.__b.close();}
 // C. reduced motion: no shake, no flashes; normal motion keeps the gameplay-style reactions
 for(const [name,opt] of [['reduce',{reducedMotion:'reduce'}],['no-preference',{reducedMotion:'no-preference'}]]){const p=await newPage(800,450,opt);const m=await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);const r=await p.evaluate(RUN);all.rm[name]={matches:m,maxShake:r.maxShake,maxFlash:r.maxFlash,flashOn:r.flashOn,flashCol:r.flashCol,errs:p.errs};await p.__b.close();}
 fs.writeFileSync(OUT,JSON.stringify(all,null,1));
 // verdicts
 const V=[];const add=(n,ok,d)=>V.push({check:n,ok:!!ok,detail:d});
 for(const k in all.viewports){const r=all.viewports[k];
  add(`[${k}] train completely off-screen at t=0`,r.trainVisAtT0===false,'');
  add(`[${k}] train enters from the left edge (first visible frame, leftmost pixel <= 40 px)`,r.trainFirstVis&&r.trainFirstVis.minXpx<=40,JSON.stringify(r.trainFirstVis));
  add(`[${k}] train starts from rest and accelerates smoothly (v0=0, max accel < 3 u/s^2)`,Math.abs(r.v0)<.01&&r.maxAcc<3,`v0=${r.v0} maxAcc=${r.maxAcc.toFixed(2)}`);
  add(`[${k}] hero's first drawn frame is off-screen, enters from an edge`,r.heroFirstDrawn&&r.heroFirstDrawn.onScreen===false&&r.heroFirstVis&&(r.heroFirstVis.x<60||r.heroFirstVis.y>H(k)-60||r.heroFirstVis.x>W(k)-60||r.heroFirstVis.y<60),JSON.stringify([r.heroFirstDrawn,r.heroFirstVis]));
  add(`[${k}] train never closer than 1.0 u to a standing barricade (min gap)`,r.minGap>=1,`min gap ${r.minGap} at t=${r.minGapT}`);
  add(`[${k}] safety clamp never had to act`,r.clamped===0,`clamped=${r.clamped}`);
  add(`[${k}] all 3 barricades cleared by the hero, then intro ends by itself`,r.cleared&&r.cleared.length===3&&r.endT>14&&r.endT<14.6&&r.sceneAtEnd==='menu',JSON.stringify(r.cleared)+' end '+r.endT);
  add(`[${k}] hero never overlaps the train body (distance >= 2.0)`,r.minHeroTrain>=2,`min ${r.minHeroTrain} at t=${r.minHeroTrainT}`);}
 add('skip at 20 moments x 5 input paths leaves nothing behind (menu, IS null, no particles/popups/shake/flash/boost sound/caption/skip button, play works)',all.skip.every(s=>s.ok)&&!all.skipErrs.length,`${all.skip.filter(s=>s.ok).length}/${all.skip.length} ok, errs ${all.skipErrs.length}`);
 add('reduce-motion: media query active, shake=0 and flash=0 for the whole intro',all.rm.reduce.matches&&all.rm.reduce.maxShake===0&&all.rm.reduce.maxFlash===0,JSON.stringify(all.rm.reduce));
 add('normal motion: flashes only white, >= 1.0 s apart, 3 in total',all.rm['no-preference'].flashOn.length===3&&Object.keys(all.rm['no-preference'].flashCol).join()==='#fff'&&all.rm['no-preference'].flashOn.every((t,i,a)=>i===0||t-a[i-1]>=1),JSON.stringify(all.rm['no-preference']));
 function H(k){return +k.split('x')[1];}function W(k){return +k.split('x')[0];}
 fs.writeFileSync(OUT.replace('.json','_verdict.json'),JSON.stringify(V,null,1));
 for(const v of V)console.log((v.ok?'PASS ':'FAIL ')+v.check+(v.ok?'':'  -> '+v.detail));
 console.log(V.filter(v=>v.ok).length+'/'+V.length+' pass');await b.close();})();
