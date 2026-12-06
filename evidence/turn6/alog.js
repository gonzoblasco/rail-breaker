const d=JSON.parse(require('fs').readFileSync(process.argv[2]));const c={};const mus=[];let seg='';
for(const e of d.log){if(e.ev[0]==='#'){seg=e.ev;continue;}
 if(e.ev==='sfx'){const k=e.a.split(',')[0];c[k]=c[k]||{n:0,segs:new Set()};c[k].n++;c[k].segs.add(seg||'menu/start/pause/fail');}
 if(e.ev==='music'||e.ev==='boostSnd'||e.ev==='setSound')mus.push(e.ev+'('+e.a+') scene='+e.scene+' t='+e.t+' mode='+e.mus+' gain='+e.gain+' duck='+e.duck);}
console.log('SFX disparados:');for(const[k,v]of Object.entries(c))console.log(' ',k.padEnd(8),String(v.n).padStart(4),[...v.segs].join(' | '));
console.log('\nmusic/boost/sound calls (first 60):');mus.slice(0,60).forEach(x=>console.log(' ',x));
