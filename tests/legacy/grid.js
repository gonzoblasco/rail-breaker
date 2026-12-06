const {chromium}=require('playwright');const fs=require('fs');
const bot=fs.readFileSync('bot.js','utf8');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:540}});
await p.goto('file:///tmp/claude-0/s/142199283858/scratchpad/index_t1.html');await p.waitForTimeout(400);await p.evaluate(bot);
const n=15;const rxs=[.40,.43,.46,.50];
console.log('Zona 6, casual (sin boost, sin gema, 1 error en cada obstaculo posible = 15 corridas). Filas: velocidad del tren; columnas: tiempo de reaccion del jugador');
console.log('vel  | '+rxs.map(r=>('r='+r.toFixed(2)).padEnd(10)).join(''));
for(const sp of [6.6,6.7,6.8,6.9]){
 await p.evaluate(sp=>{LV[5].speed=sp;LV[5].grace=2.5;},sp);
 let row=String(sp).padEnd(5)+'| ';
 for(const rx of rxs){let w=0;for(let id=0;id<n;id++){const r=await p.evaluate(([id,rx])=>runBot(5,{reaction:rx,boostSlack:0,useGem:false,detour:false,mistakeId:id},5).win,[id,rx]);if(r)w++;}row+=(Math.round(w/n*100)+'%').padEnd(10);}
 console.log(row);}
await b.close();})();
