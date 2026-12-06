(function(){
 // deterministic Math.random so loot drops are reproducible per seed
 let _s=1;function mul(){_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
 Math.random=mul;window.__seed=n=>{_s=n*7919+13;};
 const down={};let S=null;
 function key(code,on){if(!!down[code]===on)return;down[code]=on;window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code,bubbles:true}));}
 function mmove(x,y){window.dispatchEvent(new MouseEvent('mousemove',{clientX:x,clientY:y,bubbles:true}));}
 function mbtn(on){window.dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:0,clientX:S.mx||0,clientY:S.my||0,bubbles:true}));}
 function releaseMove(){['KeyW','KeyA','KeyS','KeyD'].forEach(k=>key(k,false));}
 function releaseAll(){releaseMove();key('Space',false);key('KeyE',false);}
 const dead=o=>W.grace+(o.s-3.7)/W.speed;      // game time at which the convoy reaches this obstacle
 function mk(seed){let a=(seed*2654435761)>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
 function reset(opts,seed){releaseAll();S=Object.assign({reaction:.22,boostSlack:6,detour:true,useGem:true,mistakeId:-1,dawdleId:-1,mistDone:false,aim:0,hes:0,clicking:false,log:{},gemTap:false,mx:0,my:0,rng:mk((seed||1)+99),acq:0,lastTgt:-1,curReact:null,boostBreak:false},opts||{});S.draw=()=>S.reactRange?S.reactRange[0]+S.rng()*(S.reactRange[1]-S.reactRange[0]):S.reaction;S.curReact=S.draw();}
 function aimAt(x,z){const q=proj(x,1,z);if(q){S.mx=q.x;S.my=q.y;mmove(q.x,q.y);}}
 function tick(dt){
  const g=G;if(!g||scene!=='play'||g.phase!=='run'||paused){releaseAll();return;}
  const p=g.P;
  if(S.clicking){mbtn(false);S.clicking=false;}
  if(S.gemTap){key('KeyE',false);S.gemTap=false;}
  for(const o of W.obs)if(!o.alive&&!S.log[o.id])S.log[o.id]={tc:g.t,type:o.type};
  const o=nextObs();if(!o){releaseAll();return;}
  const sp=Math.hypot(p.vx,p.vz);
  if(S.reactRange&&!S.noAcq&&S.lastTgt!==o.id){S.lastTgt=o.id;S.acq=S.draw();}
  if(S.acq>0){S.acq-=dt;releaseMove();key('Space',false);return;}
  if(p.stall>0){releaseAll();return;}
  // power charge: use on clusters (>=2 inside the blast) or as an emergency
  if(S.useGem&&g.gem){const near=W.obs.filter(q=>q.alive&&Math.hypot(q.x-p.x,q.z-p.z)<9).length;
   if(near>=2||(near>=1&&dead(o)-g.t<2.5)){key('KeyE',true);S.gemTap=true;}}
  // choose goal
  const dO=Math.hypot(o.x-p.x,o.z-p.z),slack=dead(o)-g.t-dO/13;
  let gx,gz,mode;
  if(o.type==='L'){gx=o.x;gz=o.z;mode='ram';}
  else{const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||1;gx=o.x+dx/d*(o.r+2.2);gz=o.z+dz/d*(o.r+2.2);mode='swing';}
  let detour=false;
  if(S.detour&&slack>(S.detourSlack??5)){let best=null,bd=S.detourR??9;for(const k of g.pick){if(k.dead||!k.land)continue;const d=Math.hypot(k.x-p.x,k.z-p.z);if(d<bd){bd=d;best=k;}}if(best&&(S.ringHunt||g.boost<85||best.t!=='ring')){gx=best.x;gz=best.z;detour=true;}}
  // mistake: hesitate before a roadblock
  if(!S.mistDone&&o.id===S.mistakeId&&o.type==='L'&&dO<14&&!detour){S.hes=1.6;S.mistDone=true;}
  if(S.dawdleId>=0&&!S.dawdleDone&&o.id===S.dawdleId&&dO<14){S.hes=S.dawdleSec||5;S.dawdleDone=true;}
  if(S.hes>0){S.hes-=dt;releaseAll();return;}
  // steering with simple avoidance of pillars and other obstacles
  let sx=gx-p.x,sz=gz-p.z;const dg=Math.hypot(sx,sz)||1;sx/=dg;sz/=dg;
  const rep=(q,r)=>{const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)||1,lim=r+3.2;if(d<lim){const w=(1-(d-r)/3.2)*2.2;sx+=dx/d*w;sz+=dz/d*w;}};
  for(const q of W.pillars)rep(q,q.r);
  for(const q of W.obs)if(q.alive&&q!==o)rep(q,q.r);
  const sl=Math.hypot(sx,sz)||1;sx/=sl;sz/=sl;
  let go=true;
  if(mode==='swing'&&!detour){if(dg<sp/3.4+.5)go=false;}
  if(!go)releaseMove();else{key('KeyD',sx>.38);key('KeyA',sx<-.38);key('KeyS',sz>.38);key('KeyW',sz<-.38);}
  // boost: only when running late and far from the target; never into a barrier
  const wantBoost=!detour&&S.boostSlack>0&&slack<S.boostSlack&&dg>12&&g.boost>6;
  const bb=S.boostBreak&&o.type==='L'&&!detour&&g.boost>5&&dg>1.2;
  key('Space',wantBoost||bb);
  // hammer
  if(mode==='swing'&&!detour){
   const reach=dO-o.r;
   if(reach<9)aimAt(o.x,o.z);
   if(reach<=3.2&&p.swing<0&&p.commit<=0){
    S.aim+=dt;
    if(S.aim>=S.curReact){
     if(!S.mistDone&&o.id===S.mistakeId){S.mistDone=true;aimAt(p.x-(o.x-p.x)*2,p.z-(o.z-p.z)*2);} // swing at thin air: a real miss
     mbtn(true);S.clicking=true;S.aim=0;S.curReact=S.draw();}
   }else if(reach>3.2)S.aim=0;
  }
 }
 window.BOT={reset,tick,releaseAll,get S(){return S;}};
 window.runBot=function(level,opts,seed){
  __seed(seed||1);__dbg.act('play',level);BOT.reset(opts,seed||1);const dt=1/60;let n=0;
  while(scene==='play'&&n<60*240){BOT.tick(dt);__dbg.step(dt);n++;}
  BOT.releaseAll();
  const obs=W.obs.map(o=>{const l=BOT.S.log[o.id];const dl=dead(o);return{id:o.id,type:o.type,s:Math.round(o.s),dead:+dl.toFixed(1),tc:l?+l.tc.toFixed(1):null,margin:l?+(dl-l.tc).toFixed(1):null};});
  return{win:scene==='result',scene,t:+G.t.toFixed(1),score:G.score,maxChain:G.maxChain,sc:Object.assign({},G.sc),cnt:Object.assign({},G.cnt),bonus:G.sc.ring+G.sc.boost,obs,crash:G.crash?G.crash.id:null,res:G.res||null};
 };
 window.attachRealtime=function(){let last=performance.now();const f=ts=>{requestAnimationFrame(f);const dt=Math.min(.05,(ts-last)/1000);last=ts;BOT.tick(dt);};requestAnimationFrame(f);};
})();
