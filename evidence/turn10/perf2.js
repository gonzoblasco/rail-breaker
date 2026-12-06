// IN-MEMORY effect-cost harness v2 (single page, interleaved rounds => no drift between variants). The game file is never written.
const {chromium}=require('playwright');const fs=require('fs');
const HTML='/home/user/rail-breaker/index.html';
const PAGEJS=`(()=>{
 window.requestAnimationFrame=()=>0;               // stop the game's own loop so it does not compete with the measurement
 const W0=glc.width,H0=glc.height,out={};
 const ext=n=>gl.getExtension(n);
 out.gl={version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(ext('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
  exts:['WEBGL_depth_texture','OES_texture_float','OES_texture_half_float','EXT_color_buffer_half_float','OES_standard_derivatives','ANGLE_instanced_arrays','WEBGL_draw_buffers'].map(n=>n+':'+(ext(n)?'si':'no')),webgl2:!!document.createElement('canvas').getContext('webgl2'),maxTex:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
 startLevel(3);for(let i=0;i<5;i++)__dbg.step(.016);const o=[...W.obs].sort((a,b)=>a.s-b.s)[1];G.P.x=o.x-5;G.P.z=o.z+1;G.P.face=Math.PI/2;for(let i=0;i<25;i++)__dbg.step(.016);
 const px=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 // --- game program variants built from the game's own shader strings (patched in memory)
 const names=['uM','uVP','uC','uC2','uL','uFog','uFr','uCam','uE','uA','uChk','uOl'];
 const link=(vs,fs)=>{const p=gl.createProgram(),a=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);};a(gl.VERTEX_SHADER,vs);a(gl.FRAGMENT_SHADER,fs);gl.bindAttribLocation(p,aP,'aP');gl.bindAttribLocation(p,aN,'aN');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;};
 const P0=prog;
 const P_ibl=link(VS,FS.replace('varying vec3 vN;','varying vec3 vN;uniform sampler2D uEnv;').replace('col=mix(col*s+rim,uC,uE);','vec3 Vv=normalize(uCam-vW);vec3 rr=reflect(-Vv,n);vec2 uv=vec2(atan(rr.z,rr.x)*0.1592+0.5,rr.y*0.5+0.5);vec3 env=texture2D(uEnv,uv).rgb;vec3 irr=texture2D(uEnv,vec2(n.x*0.5+0.5,n.y*0.5+0.5)).rgb;col=mix(col*(s*0.8+0.4*irr)+env*0.15*pow(1.0-max(dot(n,Vv),0.0),3.0),uC,uE);'));
 const P_sh=link(VS.replace('varying vec3 vN;','varying vec3 vN;uniform mat4 uLVP;varying vec4 vL;').replace('gl_Position=uVP*w;','gl_Position=uVP*w;vL=uLVP*w;'),FS.replace('varying vec3 vN;','varying vec3 vN;varying vec4 vL;uniform sampler2D uSM;').replace('col=mix(col*s+rim,uC,uE);','col=mix(col*s+rim,uC,uE);vec3 sp=vL.xyz/vL.w*0.5+0.5;float shd=0.0;for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.0)-0.5,floor(float(i)/2.0)-0.5)*0.0012;shd+=step(sp.z-0.004,texture2D(uSM,sp.xy+o).r);}col*=mix(1.0,mix(0.55,1.0,shd*0.25),1.0-uE);'));
 let curP=P0;const useGame=p=>{curP=p;gl.useProgram(p);names.forEach(n=>{U[n]=gl.getUniformLocation(p,n);});};
 // --- fullscreen machinery
 const mkP=fs=>{const p=gl.createProgram(),a=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);};a(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}');a(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 v;'+fs);gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;};
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 function tex(w,h,depth){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(depth)gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));return t;}
 function fbo(w,h,dep){const f=gl.createFramebuffer(),c=tex(w,h,false);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);let d=null;if(dep){d=tex(w,h,true);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{f,c,d,w,h};}
 function pass(p,target,inputs){gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,target?target.f:null);gl.viewport(0,0,target?target.w:W0,target?target.h:H0);gl.useProgram(p);
  inputs.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(gl.getUniformLocation(p,'t'+i),i);});const lt=gl.getUniformLocation(p,'px');if(lt)gl.uniform2f(lt,1/(target?target.w:W0),1/(target?target.h:H0));
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.useProgram(curP);}
 const S='uniform sampler2D t0;uniform sampler2D t1;uniform vec2 px;';
 const COPY=mkP(S+'void main(){gl_FragColor=texture2D(t0,v);}');
 const GRADE=mkP(S+'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec4 c=texture2D(t0,v);vec3 x=c.rgb*1.15;x=aces(x);float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,1.25);x=pow(x,vec3(.95))*vec3(1.04,1.0,.94)+vec3(.012,.0,.02);vec2 q=v-.5;x*=1.-dot(q,q)*.9;gl_FragColor=vec4(x,c.a);}');
 const BR=mkP(S+'void main(){vec4 c=texture2D(t0,v);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c.rgb*smoothstep(.55,.9,l),1.);}');
 const BLH=mkP(S+'void main(){vec3 s=texture2D(t0,v).rgb*.227;s+=(texture2D(t0,v+vec2(px.x*1.38,0.)).rgb+texture2D(t0,v-vec2(px.x*1.38,0.)).rgb)*.316;s+=(texture2D(t0,v+vec2(px.x*3.23,0.)).rgb+texture2D(t0,v-vec2(px.x*3.23,0.)).rgb)*.07;gl_FragColor=vec4(s,1.);}');
 const BLV=mkP(S+'void main(){vec3 s=texture2D(t0,v).rgb*.227;s+=(texture2D(t0,v+vec2(0.,px.y*1.38)).rgb+texture2D(t0,v-vec2(0.,px.y*1.38)).rgb)*.316;s+=(texture2D(t0,v+vec2(0.,px.y*3.23)).rgb+texture2D(t0,v-vec2(0.,px.y*3.23)).rgb)*.07;gl_FragColor=vec4(s,1.);}');
 const ADD=mkP(S+'void main(){vec4 c=texture2D(t0,v);gl_FragColor=vec4(c.rgb+texture2D(t1,v).rgb*.8,c.a);}');
 const MB=mkP(S+'void main(){vec2 d=(v-.5)*.035;vec4 s=vec4(0.);for(int i=0;i<12;i++){s+=texture2D(t0,v-d*float(i));}gl_FragColor=s/12.;}');
 const AO=mkP(S+'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float d=texture2D(t1,v).r;float occ=0.;for(int i=0;i<12;i++){float a=h(v*37.+float(i))*6.283,r=h(v*91.+float(i))*.02+.004;float s=texture2D(t1,v+vec2(cos(a),sin(a))*r).r;occ+=step(.0008,d-s)*smoothstep(0.,.02,.02-(d-s));}gl_FragColor=vec4(vec3(1.-occ/12.*.8),1.);}');
 const AOC=mkP(S+'void main(){vec4 c=texture2D(t0,v);gl_FragColor=vec4(c.rgb*texture2D(t1,v).r,c.a);}');
 const LINES=mkP(S+'float h(float x){return fract(sin(x*127.1)*43758.5453);}void main(){vec4 c=texture2D(t0,v);vec2 q=v-.5;float r=length(q),a=atan(q.y,q.x);float k=floor(a*40.);float st=smoothstep(.35,.6,r)*step(.82,h(k+floor(h(k)*8.)))*(.5+.5*h(k*3.));gl_FragColor=vec4(c.rgb+vec3(st*.55),c.a);}');
 const sc=fbo(W0,H0,true),h1=fbo(W0>>1,H0>>1,false),h2=fbo(W0>>1,H0>>1,false),q1=fbo(W0>>2,H0>>2,false),q2=fbo(W0>>2,H0>>2,false),e1=fbo(W0>>3,H0>>3,false),e2=fbo(W0>>3,H0>>3,false),aA=fbo(W0>>1,H0>>1,false),aB=fbo(W0>>1,H0>>1,false),m1=fbo(W0,H0,false),m2=fbo(W0,H0,false);
 const toScene=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,sc.f);render(.016,.016);gl.bindFramebuffer(gl.FRAMEBUFFER,null);};
 const blur=()=>{pass(BR,h1,[sc.c]);pass(BLH,h2,[h1.c]);pass(BLV,h1,[h2.c]);pass(COPY,q1,[h1.c]);pass(BLH,q2,[q1.c]);pass(BLV,q1,[q2.c]);pass(COPY,e1,[q1.c]);pass(BLH,e2,[e1.c]);pass(BLV,e1,[e2.c]);};
 const aoPass=()=>{pass(AO,aA,[sc.c,sc.d]);pass(BLH,aB,[aA.c]);pass(BLV,aA,[aB.c]);};
 // --- IBL env texture (unit 0 is the sampler default; the game uses no textures)
 const env=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,env);{const d=new Uint8Array(256*128*4);for(let i=0;i<d.length;i+=4){const k=(i/4)%256/256,l=Math.floor(i/1024)/128;d[i]=200*(.5+.5*Math.sin(k*6.28))+30;d[i+1]=120+100*l;d[i+2]=255*l;d[i+3]=255;}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,128,0,gl.RGBA,gl.UNSIGNED_BYTE,d);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));}
 // --- record one frame's draw list (P0), for the shadow pass replay + profile
 const rec=[];{let lastBuf=null,lastM=null,lastOl=0;const bb=gl.bindBuffer.bind(gl),um=gl.uniformMatrix4fv.bind(gl),u1=gl.uniform1f.bind(gl),d2=gl.drawArrays.bind(gl);
  gl.bindBuffer=(t,b)=>{if(t===gl.ARRAY_BUFFER)lastBuf=b;return bb(t,b);};gl.uniformMatrix4fv=(l,tr,m)=>{if(l===U.uM)lastM=new Float32Array(m);return um(l,tr,m);};gl.uniform1f=(l,v)=>{if(l===U.uOl)lastOl=v;return u1(l,v);};gl.drawArrays=(m,f,c)=>{rec.push({b:lastBuf,m:lastM,n:c,ol:lastOl});return d2(m,f,c);};
  render(.016,.016);sync();gl.bindBuffer=bb;gl.uniformMatrix4fv=um;gl.uniform1f=u1;gl.drawArrays=d2;}
 const lit=rec.filter(r=>!r.ol&&r.m);out.profile={drawsPerFrame:rec.length,outlineDraws:rec.filter(r=>r.ol).length,shadowCasterDraws:lit.length,triangles:Math.round(rec.reduce((a,r)=>a+r.n,0)/3)};
 const SZ=1024,sm=fbo(SZ,SZ,true);
 const dp=gl.createProgram();{const a=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);gl.attachShader(dp,sh);};a(gl.VERTEX_SHADER,'attribute vec3 aP;uniform mat4 uM;uniform mat4 uL;void main(){gl_Position=uL*uM*vec4(aP,1.);}');a(gl.FRAGMENT_SHADER,'precision mediump float;void main(){gl_FragColor=vec4(vec3(gl_FragCoord.z),1.);}');gl.bindAttribLocation(dp,aP,'aP');gl.linkProgram(dp);}
 const uM2=gl.getUniformLocation(dp,'uM'),uL=gl.getUniformLocation(dp,'uL');
 const Ld=[.4,.85,.35],ln=Math.hypot(...Ld),c0=[cam.tx,0,cam.tz],eye=[c0[0]+Ld[0]/ln*80,Ld[1]/ln*80,c0[2]+Ld[2]/ln*80];
 const lk=M4.look(eye,c0,[0,1,0]),orth=new Float32Array([1/45,0,0,0,0,1/45,0,0,0,0,-2/199,0,0,0,-201/199,1]),LVP=M4.mul(orth,lk.m);
 const shadowPass=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,sm.f);gl.viewport(0,0,SZ,SZ);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(dp);gl.uniformMatrix4fv(uL,false,LVP);
  for(const r of lit){gl.bindBuffer(gl.ARRAY_BUFFER,r.b);gl.vertexAttribPointer(aP,3,gl.FLOAT,false,24,0);gl.uniformMatrix4fv(uM2,false,r.m);gl.drawArrays(gl.TRIANGLES,0,r.n);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(curP);};
 useGame(P_sh);gl.uniformMatrix4fv(gl.getUniformLocation(P_sh,'uLVP'),false,LVP);gl.uniform1i(gl.getUniformLocation(P_sh,'uSM'),1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sm.c);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,env);
 useGame(P_ibl);gl.uniform1i(gl.getUniformLocation(P_ibl,'uEnv'),0);useGame(P0);
 const wantD=(c,fn)=>fn;
 const CF={
  base:()=>{useGame(P0);render(.016,.016);},
  fbo_copy:()=>{useGame(P0);toScene();pass(COPY,null,[sc.c]);},
  grade:()=>{useGame(P0);toScene();pass(GRADE,null,[sc.c]);},
  bloom:()=>{useGame(P0);toScene();blur();pass(ADD,null,[sc.c,e1.c]);},
  ssao:()=>{useGame(P0);toScene();aoPass();pass(AOC,null,[sc.c,aA.c]);},
  motionblur:()=>{useGame(P0);toScene();pass(MB,null,[sc.c]);},
  speedlines:()=>{useGame(P0);toScene();pass(LINES,null,[sc.c]);},
  cinematic:()=>{useGame(P0);toScene();blur();pass(ADD,m1,[sc.c,e1.c]);pass(MB,m2,[m1.c]);pass(LINES,m1,[m2.c]);pass(GRADE,null,[m1.c]);},
  cinematic_ssao:()=>{useGame(P0);toScene();aoPass();pass(AOC,m2,[sc.c,aA.c]);pass(COPY,sc,[m2.c]);blur();pass(ADD,m1,[sc.c,e1.c]);pass(MB,m2,[m1.c]);pass(LINES,m1,[m2.c]);pass(GRADE,null,[m1.c]);},
  ibl:()=>{useGame(P_ibl);gl.bindTexture(gl.TEXTURE_2D,env);render(.016,.016);},
  shadow_sample_only:()=>{useGame(P_sh);gl.uniformMatrix4fv(gl.getUniformLocation(P_sh,'uLVP'),false,LVP);gl.uniform1i(gl.getUniformLocation(P_sh,'uSM'),1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sm.c);gl.activeTexture(gl.TEXTURE0);render(.016,.016);},
  shadow_pass_only:()=>{shadowPass();},
  shadow_total:()=>{shadowPass();CF.shadow_sample_only();},
  fov50:()=>{useGame(P0);cam.fov=50;render(.016,.016);},
  fov57:()=>{useGame(P0);cam.fov=57;render(.016,.016);},
  fov70:()=>{useGame(P0);cam.fov=70;render(.016,.016);}};
 // fov override: updateView() eases cam.fov toward the boost target each call, so pin it
 const keys=Object.keys(CF),S2={};keys.forEach(k=>S2[k]=[]);
 for(const k of keys){CF[k]();sync();}                 // warm-up (shader compile etc)
 for(let round=0;round<8;round++)for(const k of keys){for(let i=0;i<4;i++){const a=performance.now();CF[k]();sync();S2[k].push(performance.now()-a);}}
 const q=(a,p)=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor((a.length-1)*p)];};
 out.ms={};keys.forEach(k=>out.ms[k]={med:+q(S2[k],.5).toFixed(2),p25:+q(S2[k],.25).toFixed(2),p75:+q(S2[k],.75).toFixed(2)});
 return out;})()`;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const all={};
 for(const [W,H] of [[800,450],[1366,768]]){const p=await b.newPage({viewport:{width:W,height:H}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+HTML);await p.waitForTimeout(800);let r;try{r=await p.evaluate(PAGEJS);}catch(e){r={error:String(e).slice(0,400)};}
  all[W]=r;console.log(W,JSON.stringify(r).slice(0,2500),errs.join('|'));await p.close();}
 fs.writeFileSync('perf2.json',JSON.stringify(all,null,1));await b.close();})();
