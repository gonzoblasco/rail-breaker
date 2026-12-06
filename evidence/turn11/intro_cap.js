// usage: node intro_cap.js <html> <outdir> [step=0.5] [W H]  -- deterministic: rAF is replaced, frames are driven by hand at 60 fps
const {chromium}=require('playwright');const fs=require('fs');
const [html,out,stepS='0.5',Wd='800',Hd='450']=process.argv.slice(2);const STEP=+stepS;
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:+Wd,height:+Hd}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await p.addInitScript(()=>{window.__cb=null;window.requestAnimationFrame=cb=>{window.__cb=cb;return 1;};Math.random=(()=>{let s=12345;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();});
 await p.goto('file://'+html);await p.waitForTimeout(500);
 await p.evaluate(()=>{window.__ts=1000;startIntro();window.__fr=()=>{window.__ts+=1000/60;window.__cb(window.__ts);};window.__fr();});
 const rows=[];const N=Math.round(15.5/STEP);
 for(let i=0;i<=N;i++){
  const r=await p.evaluate(()=>{const o={t:+sceneT.toFixed(2),scene};
    const P=(x,y,z)=>{const q=proj(x,y,z);return q?{x:Math.round(q.x),y:Math.round(q.y),on:q.x>-20&&q.x<innerWidth+20&&q.y>-20&&q.y<innerHeight+20}:null;};
    if(scene==='intro'){const F=(typeof IS!=='undefined'&&IS)?IS.front:introS;const tr=pathAt(W,F);o.trainFront=+F.toFixed(2);o.loco=P(tr.x,2,tr.z);const tl=pathAt(W,F-26);o.tail=P(tl.x,2,tl.z);o.hero=((typeof IS!=='undefined'&&IS)?IS.heroOn:sceneT>9)?P(heroX.x,1,heroX.z):null;if(typeof IS!=='undefined'&&IS){o.alive=IS.obs.map(x=>x.alive?x.hp:0).join('');o.clamped=IS.clamped;}
     }
    return o;});
  rows.push(r);await p.screenshot({path:`${out}/f_${String(i).padStart(2,'0')}_${r.t.toFixed(1)}s.png`});
  if(i<N)await p.evaluate(n=>{for(let k=0;k<n;k++)window.__fr();},Math.round(STEP*60));
  if(r.scene!=='intro'){break;}
 }
 fs.writeFileSync(out+'/probe.json',JSON.stringify({rows,errs},null,1));console.log(rows.map(r=>JSON.stringify(r)).join('\n'),'\nERR',errs.join('|'));await b.close();})();
