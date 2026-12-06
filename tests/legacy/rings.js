const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
await p.goto('file:///home/user/rail-breaker/reference/rail-breaker.single-file.html');await p.waitForTimeout(400);
const r=await p.evaluate(()=>{const o=[];for(let L=0;L<6;L++){const w=buildLevel(L);const free=w.pick.length,n=w.obs.length,drops=n*4;o.push({zona:L+1,obst:n,anillosLibres:free,dropsMedios:drops,totalMedio:free+drops,maxPts:(free+drops)*10});}return o;});
console.log(r.map(x=>JSON.stringify(x)).join('\n'));await b.close();})();
