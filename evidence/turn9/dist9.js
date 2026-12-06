const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.goto('file:///home/user/rail-breaker/index.html');await p.waitForTimeout(400);
const r=await p.evaluate(()=>[0,1,2,3,4,5].map(L=>{const w=buildLevel(L);return{z:L+1,pillars:w.pillars.length,minPillarDist:+Math.min(...w.pillars.map(q=>distToPath(w,q.x,q.z))).toFixed(1),decor:w.decor.length,minDecorDist:+Math.min(...w.decor.map(q=>distToPath(w,q.x,q.z))).toFixed(1)};}));
r.forEach(x=>console.log(JSON.stringify(x)));await b.close();})();
