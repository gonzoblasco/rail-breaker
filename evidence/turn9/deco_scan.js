const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.goto('file://'+process.argv[2]);await p.waitForTimeout(400);
const out=await p.evaluate(()=>{
 const lab=h=>{let[r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
  let X=(r*.4124+g*.3576+b*.1805)/.95047,Y=r*.2126+g*.7152+b*.0722,Z=(r*.0193+g*.1192+b*.9505)/1.08883;const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;return[116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];};
 const dE=(a,b)=>{const x=lab(a),y=lab(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);};
 const res=[];
 ZONES.forEach((Z,zi)=>{
  const OB=[];for(const t of['L','R','S']){obsPalette(zi,t).cols.forEach(c=>OB.push([t,c]));}
  OB.push(['L','#ff3b30'],['R','#b44bff'],['R','#c9d1e6'],['R','#e6ecff'],['L','#ffffff'],['stripe','#0b1e5b']);
  const DEC=[['pillar body (cilindro)',Z.pil],['pillar banda/tapa (cilindro+domo)',Z.acc],['flores (esfera con tallo)',Z.flower]];
  const k=Z.deco;
  DEC.push([k==='tree'?'arbol: follaje':k==='palm'?'palmera: hojas (conos)':k==='lamp'?'farola: esfera luminosa A':k==='crystal'?'cristal A (cono)':k==='cloud'?'nube':'engranaje: nucleo',k==='cloud'?'#ffffff':(k==='gear'?Z.acc:Z.leaf)]);
  if(k==='lamp')DEC.push(['farola: esfera luminosa B',Z.acc]);if(k==='crystal')DEC.push(['cristal B (cono)',Z.trunk]);if(k==='tree'||k==='palm')DEC.push(['tronco',Z.trunk]);if(k==='gear')DEC.push(['engranaje: cuerpo','#4a4a52']);
  for(const[n,c]of DEC){let best=null;for(const[t,oc]of OB){const d=dE(c,oc);if(!best||d<best.d)best={d,t,oc};}
   res.push({zone:'Z'+(zi+1)+' '+Z.name,obj:n,col:c,near:best.t+' '+best.oc,dE:+best.d.toFixed(1)});}});
 return res;});
console.log('zona'.padEnd(20),'decoracion'.padEnd(36),'color'.padEnd(9),'obstaculo mas parecido'.padEnd(18),'dE');
for(const r of out)console.log(r.zone.padEnd(20),r.obj.padEnd(36),r.col.padEnd(9),r.near.padEnd(18),String(r.dE).padStart(5),r.dE<20?'  PARECIDO':'');
require('fs').writeFileSync(process.argv[3],JSON.stringify(out));await b.close();})();
