const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');const HTML=process.argv[2]||'/home/user/rail-breaker/index.html';const TAG=process.argv[3]||'before';
const VP=[[800,450],[1366,768]];
const SCAN=()=>{
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
 const parse=s=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(',').map(Number);return{r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1};};
 const over=(f,b)=>[f.r*f.a+b[0]*(1-f.a),f.g*f.a+b[1]*(1-f.a),f.b*f.a+b[2]*(1-f.a)];
 const ratio=(a,b)=>{const L1=lum(a),L2=lum(b),hi=Math.max(L1,L2),lo=Math.min(L1,L2);return(hi+.05)/(lo+.05);};
 const out=[];const seen=new Set();
 for(const root of ['#ui','#hud']){const R=document.querySelector(root);if(!R)continue;
  const w=document.createTreeWalker(R,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')continue;
   let el=e,vis=true,op=1;while(el&&el!==document.body){const c=getComputedStyle(el);if(c.display==='none'){vis=false;break;}op*=parseFloat(c.opacity);el=el.parentElement;}if(!vis)continue;
   const r=e.getBoundingClientRect();if(r.width===0||r.height===0)continue;
   // effective background: nearest ancestor with bg colour, else gradient heuristics
   let bg=null,b=e,note='';while(b&&b!==document.body){const c=getComputedStyle(b);const bc=parse(c.backgroundColor);
     if(bc&&bc.a>0){bg=bc;break;}
     if(c.backgroundImage&&c.backgroundImage!=='none'){const cols=[...c.backgroundImage.matchAll(/rgba?\([^)]+\)|#[0-9a-f]{6}/gi)].map(m=>m[0]);const cc=cols.map(x=>x[0]==='#'?{r:parseInt(x.slice(1,3),16),g:parseInt(x.slice(3,5),16),b:parseInt(x.slice(5,7),16),a:1}:parse(x));
       // worst case = the colour with least contrast against the text
       const fg0=parse(cs.color);let worst=null,wr=99;for(const k of cc){const bb=over(k,[20,60,140]);const rr=ratio(over(fg0,bb),bb);if(rr<wr){wr=rr;worst=k;}}bg=worst;note='gradient(worst stop)';break;}
     b=b.parentElement;}
   let bgc=bg?over(bg,[20,60,140]):[60,150,230]; if(!bg)note='over 3D scene (assumed sky blue)';
   const fg=parse(cs.color);const fgc=over({r:fg.r,g:fg.g,b:fg.b,a:fg.a*op},bgc);
   const hasOutline=/rgb/.test(cs.textShadow||'')&&cs.textShadow!=='none';
   const fs_=parseFloat(cs.fontSize),bold=parseInt(cs.fontWeight)>=700;const large=fs_>=24||(fs_>=18.66&&bold);
   const key=t+'|'+cs.fontSize;if(seen.has(key))continue;seen.add(key);
   out.push({t:t.slice(0,34),size:+fs_.toFixed(1),ratio:+ratio(fgc,bgc).toFixed(2),need:(large||hasOutline&&fs_>=20)?3:4.5,outlined:hasOutline,note,right:Math.round(r.right),bottom:Math.round(r.bottom)});}}
 const panel=document.querySelector('#ui .panel');
 return{texts:out,vw:innerWidth,vh:innerHeight,panel:panel?{sh:panel.scrollHeight,ch:panel.clientHeight,top:Math.round(panel.getBoundingClientRect().top),bottom:Math.round(panel.getBoundingClientRect().bottom)}:null,
  btns:[...document.querySelectorAll('#ui .btn')].map(b=>{const r=b.getBoundingClientRect();return{t:b.textContent.trim(),inView:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};})};};
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const res={};
for(const [W,H] of VP){
 const p=await b.newPage({viewport:{width:W,height:H}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+HTML);await p.waitForTimeout(400);await p.evaluate(bot);
 const R=res[W+'x'+H]={};
 const grab=async name=>{await p.waitForTimeout(250);R[name]=await p.evaluate(SCAN);await p.screenshot({path:`shots/${TAG}_${W}_${name}.png`});};
 await p.waitForTimeout(3500);await grab('intro');
 await p.keyboard.press('Space');await p.waitForTimeout(300);await grab('menu');
 await p.click('text=How to play');await grab('how');await p.click('button:text-is("Back")');
 await p.click('text=Settings');await grab('settings');await p.click('button:text-is("Back")');
 await p.click('text=Start');await grab('levels');
 await p.click('.card >> nth=0');await p.waitForTimeout(300);
 await p.evaluate(()=>{const s=n=>{for(let i=0;i<n;i++)__dbg.step(.016)};s(60);});await grab('hud_z1_start');
 await p.evaluate(()=>{startLevel(5);for(let i=0;i<330;i++)__dbg.step(.016);});await grab('hud_z6');
 await p.keyboard.press('Escape');await grab('pause');await p.click('text=Resume');
 await p.evaluate(()=>{startLevel(0);let n=0;while(scene==='play'&&n++<20000)__dbg.step(.016);});await p.waitForTimeout(300);await grab('fail');
 await p.click('text=Retry');await p.waitForTimeout(200);
 await p.evaluate(()=>{__seed(2);runBot(0,{reaction:.22,boostSlack:6},2);});await grab('result_z1');
 await p.click('text=Retry');await p.waitForTimeout(200);
 await p.evaluate(()=>{__seed(2);runBot(3,{reaction:.22,boostSlack:6,detour:true,useGem:true},2);});await grab('result_z4');
 await p.evaluate(()=>{startEnding();});await p.waitForTimeout(500);await p.evaluate(()=>{});
 res[W+'x'+H].errs=errs;await p.close();}
fs.writeFileSync(`ui_${TAG}.json`,JSON.stringify(res));
for(const k of Object.keys(res)){console.log('==',k);for(const [s,v] of Object.entries(res[k])){if(s==='errs')continue;
 const bad=v.texts.filter(x=>x.size<12||x.ratio<x.need);const clip=v.panel&&(v.panel.sh>v.panel.ch+1);const off=v.btns.filter(x=>!x.inView).map(x=>x.t);
 console.log(s.padEnd(14),'textos',String(v.texts.length).padStart(3),'| fallas',bad.length,'| panel recortado',!!clip,'| botones fuera de vista',JSON.stringify(off));
 bad.forEach(x=>console.log('     -',JSON.stringify(x.t),x.size+'px','ratio',x.ratio,'(min '+x.need+')',x.outlined?'[contorno]':'',x.note));}}
await b.close();})();
