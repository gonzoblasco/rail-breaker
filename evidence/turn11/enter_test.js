const {chromium}=require('playwright');
(async()=>{for(const f of process.argv.slice(2)){const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:800,height:450}});
 await p.goto('file://'+f);await p.waitForTimeout(600);const out={};
 for(const k of ['Enter','Space','Escape']){await p.evaluate(()=>{startIntro();});await p.waitForTimeout(150);await p.keyboard.press(k);await p.waitForTimeout(200);out[k]=await p.evaluate(()=>scene);}
 console.log(f.split('/').pop(),JSON.stringify(out));await b.close();}})();
