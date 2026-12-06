import re,sys
p='/home/user/rail-breaker/index.html'
s=open(p,encoding='utf-8').read()

# 1) drawSceneExtras: intro branch
a=s.index("if(scene==='intro'){\n  const t=sceneT;drawTrain(introS,0);")
b=s.index(" }else if(scene==='ending'){",a)
s=s[:a]+"""if(scene==='intro'){
  if(IS){drawTrain(IS.front,0);for(const r of IS.rub)drawRubble(r);for(const o of IS.obs)if(o.alive)drawObstacle(o,o.x,o.z);
   if(IS.heroOn){drawHero(heroX,now/1000,{y:heroX.hop||0});if(heroX.swing>=0)drawHammerSwing(heroX);}}
  drawParts(dt);
"""+s[b:]

# 2) introTick + startIntro
a=s.index("let introS=0,endS=0;\nfunction introTick(dt){")
b=s.index("function startEnding(){")
NEW=r"""let endS=0,IS=null;
/* ---- INTRO: everything below is a pure function of sceneT (deterministic, same result at any frame rate).
   Story: barricades stand on the rails -> the Critter Express rolls in from off-screen, accelerating from rest -> the runner clears the
   barricades with the SAME moves and effects as gameplay (boost ram, hammer swing, layer by layer) before the train arrives.
   Hard guard: the train front can never get closer than a safety gap to a barricade that is still standing. ---- */
const IN={obs:[['L',64],['R',75],['S',86]],s0:26,t0:.3,tA:8,vmax:6.5,end:15.8,
 hornT:3.4,dashA:4.6,ramT:6.1,slideB:6.55,toR:[6.55,7.4],swingT:[[7.45,1],[8.85,2],[9.45,2],[10.05,2]],toS:[7.9,8.75],stepA:[10.35,11.2],hopT:11.3};
const rmQ=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):null;
const introRM=()=>!!(rmQ&&rmQ.matches);            // OS-level "reduce motion": no screen shake, no white flashes in the intro
const introShake=a=>{if(!introRM())doShake(a);},introFlash=(c,a)=>{if(!introRM())doFlash(c,a);};
const EZ={lin:x=>x,smooth:x=>x*x*(3-2*x),out:x=>1-(1-x)*(1-x)};
function trainFront(t){const x=clamp((t-IN.t0)/IN.tA,0,1);let s=IN.s0+IN.vmax*IN.tA*(x*x*x-x*x*x*x/2);if(t>IN.t0+IN.tA)s+=IN.vmax*(t-IN.t0-IN.tA);return s;}
function introW2(u,v){const q=pathAt(W,u),k=Math.hypot(q.dx,q.dz);return{x:q.x-q.dz/k*v,z:q.z+q.dx/k*v};}
function introDemolish(o,how){ // same visual/audio reactions as demolish() in gameplay (no score, no loot)
 o.hit=.25;const layers=o.hp;o.hp--;const cols=OCOL[o.type];
 burst(o.x,1.2,o.z,o.type==='S'?16:22,cols[Math.floor(Math.random()*cols.length)],10,.5,1.1,{rx:Math.random()*3,sp:6});
 if(o.hp>0){sfx('hit');introShake(.4);popText(o.x,4.2,o.z,'LAYER '+(3-o.hp)+'/3','#ffb703',22);return;}
 o.alive=false;o.tc=sceneT;IS.rub.push({x:o.x,z:o.z,r:o.type==='S'?3.4:2.4,ch:Array.from({length:6},()=>[Math.random()*2-1,Math.random()*2-1,Math.random()*TAU,.3+Math.random()*.4]),col:cols[0]});
 burst(o.x,1.5,o.z,26,'#ffffff',9,.4,.9,{e:1});burst(o.x,.8,o.z,14,'#aaa',4,1.1,1.2,{g:-1,e:0});
 sfx(how==='ram'?'ram':'hit');introShake(.7);introFlash('#fff',.25);
 if(how==='ram')popText(o.x,5.9,o.z,'BOOST BREAK','#7df3ff',30);
 IS.cleared.push({type:o.type,t:+sceneT.toFixed(2)});}
function introEnd(){ // called by toMenu(): leaves nothing of the intro behind (skip at any moment, or natural end)
 if(!IS&&!pops.length)return;IS=null;parts=[];pops=[];shake=0;flashA=0;boostSnd(false);}
function introTick(dt){if(!IS)return;sceneT+=dt;const t=sceneT;
 for(const o of IS.obs)if(o.hit>0)o.hit-=dt;
 /* train: smooth acceleration from rest, starts fully off-screen; never closer than the safety gap to a standing barricade */
 let f=trainFront(t);for(const o of IS.obs)if(o.alive){const lim=o.s-o.r-.5-3.9-.4;if(f>lim){f=lim;IS.clamped=1;}}
 IS.v=(f-IS.front)/Math.max(dt,1e-4);IS.front=Math.max(IS.front,f);
 if(!IS.ev.horn&&t>=IN.hornT){IS.ev.horn=1;sfx('horn');}
 if(Math.random()<.5){const ph=pathAt(W,IS.front+1.7);P(ph.x,4.4,ph.z,0,2,0,1.2,1,'#ffffff',{g:-.5});}
 /* hero: closed-form legs in world space (no integration drift) */
 const H=IS.H,h=heroX,px0=h.x,pz0=h.z;let leg=null;
 for(const L of H.legs)if(t>=L.a)leg=L;
 if(t>=IN.dashA){IS.heroOn=true;
  let x,z,mode='hold';
  if(leg){const k=EZ[leg.e](clamp((t-leg.a)/(leg.b-leg.a),0,1));x=lerp(leg.from.x,leg.to.x,k);z=lerp(leg.from.z,leg.to.z,k);mode=t<leg.b?leg.m:'hold';
   if(t>=leg.b&&leg.hold)h.tf=leg.hold;}
  else{x=H.A.x;z=H.A.z;}
  h.x=x;h.z=z;
  if(dt>0){h.vx=(x-px0)/dt;h.vz=(z-pz0)/dt;}
  const spd=Math.hypot(h.vx,h.vz);
  if(spd>1.5&&mode!=='hold')h.tf=Math.atan2(h.vx,h.vz);
  if(h.tf!==undefined){let d=h.tf-h.face;d=Math.atan2(Math.sin(d),Math.cos(d));h.face+=d*(1-Math.exp(-14*dt));}
  const wantB=(mode==='dash'||mode==='slide');
  if(wantB&&!h.boosting){boostSnd(true);}if(!wantB&&h.boosting){boostSnd(false);}
  h.boosting=wantB;
  if(h.boosting&&Math.random()<.9)P(h.x-Math.sin(h.face)*.6,.5,h.z-Math.cos(h.face)*.6,(Math.random()-.5)*2,Math.random()*1.5,(Math.random()-.5)*2,.35,.45,Math.random()<.5?'#7df3ff':'#ffffff',{g:0,e:1});
  h.anim+=dt*(spd*1.1);h.sq=Math.max(0,h.sq-dt*4);
  if(!IS.ev.ram&&t>=IN.ramT){IS.ev.ram=1;introDemolish(IS.obs[0],'ram');h.sq=.8;}
  for(let i=0;i<IN.swingT.length;i++){const[ts,oi]=IN.swingT[i],e=IS.sw[i];
   if(t>=ts&&!e.on){e.on=1;h.swing=0;h.swingA=h.face;sfx('swing');}
   if(e.on&&!e.done){h.swing=t-ts;if(h.swing>=.12&&!e.hit){e.hit=1;introDemolish(IS.obs[oi],'hammer');h.sq=.7;}if(h.swing>=.32){e.done=1;h.swing=-1;}}}
  h.hop=t>=IN.hopT?Math.abs(Math.sin((t-IN.hopT)*5))*1.1:0;}
 /* camera: one continuous move, no cuts; the track runs across the frame so the train enters at the left edge */
 const e=clamp(t/IN.end,0,1),ez=EZ.smooth(e),sc=lerp(58,72,ez),qc=pathAt(W,sc),kc=Math.hypot(qc.dx,qc.dz),cpx=-qc.dz/kc,cpz=qc.dx/kc,lat=lerp(24,19,ez);
 cam.ex=qc.x+cpx*lat;cam.ez=qc.z+cpz*lat;cam.ey=lerp(16,13,ez);cam.tx=qc.x-cpx*2;cam.tz=qc.z-cpz*2;cam.ty=1.2;cam.fov=50;
 const c=$('introCap');if(c){const txt=t<3.2?'The Scrap Gang has barricaded every rail...':t<5?'The Critter Express never stops.':t<IN.end-1.2?'Only one runner is fast enough. Clear the way!':'';if(c.textContent!==txt){c.textContent=txt;c.style.animation='none';c.offsetHeight;c.style.animation='';}}
 const tt=$('introTitle');if(tt)tt.style.opacity=t<3.2?1:0;
 if(t>IN.end)act('toMenu');}
function startIntro(){W=buildLevel(0);G=null;scene='intro';sceneT=0;parts=[];pops=[];W.marker=null;setTheme();music('menu');
 /* intro staging only (this W is thrown away by toMenu): keep the camera-side strip of the route free of scenery that could hide the action */
 const side=(x,z)=>{let bi=-1,bd=1e9;for(let i=20;i<Math.min(W.pts.length-2,125);i+=2){const q=W.pts[i],d=Math.hypot(q.x-x,q.z-z);if(d<bd){bd=d;bi=i;}}
  if(bi<24||bi>118)return false;const q=W.pts[bi],q2=W.pts[bi+1],dx=q2.x-q.x,dz=q2.z-q.z,k=Math.hypot(dx,dz)||1,l=(x-q.x)*(-dz/k)+(z-q.z)*(dx/k);return l>-4.5&&l<34;};
 W.decor=W.decor.filter(d=>!side(d.x,d.z));W.pillars=W.pillars.filter(d=>!side(d.x,d.z));
 const A=introW2(36,22),C1=introW2(62.31,1.33),X2=introW2(65.8,-1),P3=introW2(71.2,0),P4=introW2(82.4,0),P5=introW2(82.4,6.5);
 const tg=u=>{const q=pathAt(W,u);return Math.atan2(q.dx,q.dz);};
 IS={obs:IN.obs.map(([type,s])=>{const q=pathAt(W,s);return{type,s,x:q.x,z:q.z,ry:Math.atan2(q.dx,q.dz),hp:type==='S'?3:1,alive:true,hit:0,r:type==='R'?1.9:type==='S'?1.7:1.4};}),
  rub:[],front:IN.s0,v:0,heroOn:false,ev:{},sw:IN.swingT.map(()=>({})),clamped:0,cleared:[],
  H:{A,legs:[{a:IN.dashA,b:IN.ramT,from:A,to:C1,m:'dash',e:'lin'},{a:IN.ramT,b:IN.slideB,from:C1,to:X2,m:'slide',e:'out'},
   {a:IN.toR[0],b:IN.toR[1],from:X2,to:P3,m:'run',e:'smooth',hold:tg(71.2)},{a:IN.toS[0],b:IN.toS[1],from:P3,to:P4,m:'run',e:'smooth',hold:tg(82.4)},
   {a:IN.stepA[0],b:IN.stepA[1],from:P4,to:P5,m:'run',e:'smooth',hold:tg(82.4)+Math.PI}]}};
 heroX={x:A.x,z:A.z,face:tg(40),tf:tg(40),vx:0,vz:0,anim:0,sq:0,boosting:false,stall:0,swing:-1,commit:0,hop:0};
 showUI('intro');$('hud').style.display='none';}
"""
s=s[:a]+NEW+s[b:]

# 3) overlay: popups during the intro (same drawing code as gameplay popups)
s=s.replace("function drawOverlay(dt){\n const W_=innerWidth,H_=innerHeight;\n if(scene==='play'&&G){const g=G;",
"""function drawOverlay(dt){
 const W_=innerWidth,H_=innerHeight;
 if(scene==='intro'){for(const p of pops){p.t+=dt;const q=proj(p.x,p.y+p.t*2.5,p.z);if(!q)continue;const a=1-clamp((p.t-.8)/.6,0,1);fx.globalAlpha=a;fx.font=`italic 900 ${p.size*(1+Math.max(0,.3-p.t)*2)}px Impact,sans-serif`;fx.textAlign='center';fx.lineWidth=6;fx.strokeStyle='#0b1e5b';fx.strokeText(p.s,q.x,q.y);fx.fillStyle=p.col;fx.fillText(p.s,q.x,q.y);}
  fx.globalAlpha=1;pops=pops.filter(p=>p.t<1.4);}
 if(scene==='play'&&G){const g=G;""",1)

# 4) toMenu cleans the intro
s=s.replace("function toMenu(){boostSnd(false);","function toMenu(){introEnd();boostSnd(false);",1)
open(p,'w',encoding='utf-8').write(s)
print('ok',len(s))
