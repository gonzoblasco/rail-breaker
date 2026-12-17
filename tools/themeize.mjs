// Turn 15: one-shot migration that replaces hardcoded colour literals in render/ui/scenes by theme reads (TH.x.y) and audits every replacement:
// the theme value at that path must equal the literal it replaces (or, for css: paths, the CSS variable must hold that literal).
// Kept in tools/ as the record of the migration (like migrate-step0.mjs). Run on a clean checkout of main; it is NOT idempotent.
import fs from 'node:fs';
const { themes } = await import('../src/theme/theme.ts'); const O = themes.original;
const get = p => p.split('.').reduce((o, k) => o?.[k], O);
const LIT = /(['"`]?)(#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\))\1/g;   // literal, with its own quotes when quoted
const log = []; let bad = 0;
function run(file, pre, paths) {
  let s = fs.readFileSync(file, 'utf8');
  for (const [a, b] of pre) { if (s.split(a).length !== 2) { console.error('PRE-REPLACE not unique/found in', file, ':', a.slice(0, 70)); bad++; continue; } s = s.replace(a, b); }
  let i = 0; s = s.replace(LIT, (m, q, lit) => {
    const p = paths[i++]; if (p === undefined) { console.error('more literals than paths in', file, 'at', lit); bad++; return m; }
    let val, rep; if (p.startsWith('css:')) { const v = p.slice(4); val = O.css[v]; rep = `var(${v})`; if (q) rep = q + rep + q; } else { val = get(p); rep = 'TH.' + p; }
    if (String(val).toLowerCase() !== lit.toLowerCase()) { console.error(`AUDIT FAIL ${file} #${i - 1}: literal ${lit} != theme ${p} = ${val}`); bad++; }
    else log.push(`${file} #${i - 1} ${lit} -> ${p}`);
    return rep;
  });
  s = s.replace('@@DANGER@@', "createRadialGradient(W_/2,H_/2,H_*TH.fx.danger.r0,W_/2,H_/2,H_*TH.fx.danger.r1);gr.addColorStop(0,TH.fx.danger.inner);gr.addColorStop(1,`rgba(${TH.fx.danger.rgb},${TH.fx.danger.base+Math.sin(gs.now/90)*TH.fx.danger.amp})`);");
  if (i !== paths.length) { console.error(`COUNT MISMATCH ${file}: ${i} literals, ${paths.length} paths`); bad++; }
  fs.writeFileSync(file, s);
}
const FRAME_LAST = process.env.FRAME_LAST;
const IMP = (rel) => `import { TH, onThemeChange } from '${rel}theme/theme.ts';\n`;
// ---- world.ts (80 literals after the critter array is replaced as a unit)
run('src/render/world.ts', [
  ["const cc=['#ff9ecb','#7df3ff','#ffb347','#b4ff7a'];", "const cc=TH.train.critters;"],
  ["export function drawWorld(fx0,fz0){\n const Z=gs.W.Z,", "export function drawWorld(fx0,fz0){\n const Z=TH.zone(gs.W.Z),"],
  ["const Z=ZONES[zi];let fixed=false;", "const Z=TH.zone(ZONES[zi]);let fixed=false;"],
  ["export const OBSC={};", "export const OBSC={};onThemeChange(()=>{for(const k in OBSC)delete OBSC[k];});"],
  ["import { fxRand } from '../sim/rng.ts';\n", "import { fxRand } from '../sim/rng.ts';\n" + IMP('../')],
], ['hills.cloud', 'track.ballast', 'track.ties', 'track.rail', 'track.rail', 'station.post', 'station.post', 'station.beam', 'station.beamTrim', 'station.padA', 'station.padB',
  'decor.stem', 'decor.leaf2', 'decor.lampPost', 'decor.lampAlt', 'decor.cloud', 'decor.cloud', 'decor.gear', 'decor.gearHub', 'decor.gear', 'marker.ring', 'marker.beam',
  'obstacle.L.base', 'obstacle.R.base', 'obstacle.stripeA', 'obstacle.stripeB', 'obstacle.L.bar', 'obstacle.L.post', 'obstacle.L.beacon',
  'obstacle.R.plinth', 'obstacle.R.bolt', 'obstacle.R.spike', 'obstacle.R.light', 'obstacle.S.band',
  'hero.body', 'hero.dark', 'hero.shadow', 'hero.boostRing', 'hero.boostTail', 'hero.belly', 'hero.muzzle', 'hero.nose', 'hero.strap', 'hero.goggle', 'hero.pupilStalled', 'hero.pupil',
  'hero.earInner', 'hero.hand', 'hero.boot', 'hero.collar', 'hero.scarf', 'hero.tailTip', 'hero.charge', 'hero.hammerHandle', 'hero.hammerHead', 'hero.hammerHandle', 'hero.hammerHead', 'hero.hammerBand', 'hero.swoosh',
  'train.loco.body', 'train.loco.cab', 'train.loco.front', 'train.loco.stack', 'train.loco.stackCap', 'train.loco.lamp', 'train.loco.catcher', 'train.wheel', 'train.loco.roof', 'train.smoke',
  'train.car.odd', 'train.car.even', 'train.car.roof', 'train.car.window', 'train.wheel', 'pick.ring', 'pick.gem', 'pick.gemBeam', 'pick.charge', 'pick.charge', 'rubble.shadow']);
// ---- frame.ts
run('src/render/frame.ts', [
  ["const Z=gs.W.Z;gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uL,new Float32Array([.4,.85,.35]));", "const Z=TH.zone(gs.W.Z);gl.uniformMatrix4fv(U.uVP,false,vp);gl.uniform3fv(U.uL,TH.light);"],
  ["gl.uniform2f(U.uFr,70,210);", "gl.uniform2f(U.uFr,TH.fog.near,TH.fog.far);"],
  [FRAME_LAST, FRAME_LAST + IMP('../')],
], ['base.c2', 'fx.nextBeacon', 'fx.nextBeacon', 'fx.wave.ring', 'fx.wave.disc']);
// ---- gl.ts
run('src/render/gl.ts', [
  ["export const OLC=hx('#0b1e5b');", "export let OLC=hx(TH.fx.outlineColor);onThemeChange(()=>{OLC=hx(TH.fx.outlineColor);});"],
  ["const t=o.ot||.12;", "const t=o.ot||TH.fx.outlineWidth;"],
  ["import { TAU, hx } from '../sim/util.ts';\n", "import { TAU, hx } from '../sim/util.ts';\n" + IMP('../')],
], []);
// ---- overlay.ts
run('src/render/overlay.ts', [
  ["fx.font=`italic 900 ${p.size*(1+Math.max(0,.3-p.t)*2)}px Impact,sans-serif`;fx.textAlign='center';fx.lineWidth=6;fx.strokeStyle='#0b1e5b';fx.strokeText(p.s,q.x,q.y);fx.fillStyle=p.col;fx.fillText(p.s,q.x,q.y);}\n  fx.globalAlpha=1;gs.pops=gs.pops.filter(p=>p.t<1.4);}\n if(gs.scene==='play'",
   "fx.font=`italic 900 ${p.size*(1+Math.max(0,.3-p.t)*2)}px ${TH.fx.popFamily}`;fx.textAlign='center';fx.lineWidth=6;fx.strokeStyle=TH.fx.popStroke;fx.strokeText(p.s,q.x,q.y);fx.fillStyle=p.col;fx.fillText(p.s,q.x,q.y);}\n  fx.globalAlpha=1;gs.pops=gs.pops.filter(p=>p.t<1.4);}\n if(gs.scene==='play'"],
  ["fx.font=`italic 900 ${p.size*(1+Math.max(0,.3-p.t)*2)}px Impact,sans-serif`;fx.textAlign='center';fx.lineWidth=6;fx.strokeStyle='#0b1e5b';fx.strokeText(p.s,q.x,q.y);fx.fillStyle=p.col;fx.fillText(p.s,q.x,q.y);}\n  fx.globalAlpha=1;gs.pops=gs.pops.filter(p=>p.t<1.4);\n  // markers",
   "fx.font=`italic 900 ${p.size*(1+Math.max(0,.3-p.t)*2)}px ${TH.fx.popFamily}`;fx.textAlign='center';fx.lineWidth=6;fx.strokeStyle=TH.fx.popStroke;fx.strokeText(p.s,q.x,q.y);fx.fillStyle=p.col;fx.fillText(p.s,q.x,q.y);}\n  fx.globalAlpha=1;gs.pops=gs.pops.filter(p=>p.t<1.4);\n  // markers"],
  ["if(g.P.boosting){fx.strokeStyle='rgba(255,255,255,.55)';fx.lineWidth=2;for(let i=0;i<22;i++)", "if(g.P.boosting&&TH.fx.streaks.on){fx.strokeStyle=TH.fx.streaks.color;fx.lineWidth=TH.fx.streaks.width;for(let i=0;i<TH.fx.streaks.n;i++)"],
  ["createRadialGradient(W_/2,H_/2,H_*.35,W_/2,H_/2,H_*.9);gr.addColorStop(0,'rgba(255,0,0,0)');gr.addColorStop(1,`rgba(255,40,30,${.35+Math.sin(gs.now/90)*.15})`);",
   "@@DANGER@@"],
  ["fx.font='italic 900 20px Impact';", "fx.font=TH.fx.marker.font20;"], ["fx.font='italic 900 17px Impact';", "fx.font=TH.fx.marker.font17;"],
  ["import { fxRand } from '../sim/rng.ts';\n", "import { fxRand } from '../sim/rng.ts';\n" + IMP('../')],
], ['fx.marker.next', 'fx.marker.convoy', 'fx.marker.go', 'fx.marker.stroke', 'fx.marker.stroke', 'css:--ok', 'css:--ok', 'css:--accent', 'css:--danger', 'css:--ok']);
// ---- scenes.ts
run('src/scenes/scenes.ts', [
  ["crit=['#ff9ecb','#7df3ff','#ffb347','#b4ff7a','#ffd31a','#c79bff','#ff7a70','#9bd1ff'].map(", "crit=TH.scene.critters.map("],
  ["import { fxRand } from '../sim/rng.ts';\n", "import { fxRand } from '../sim/rng.ts';\n" + IMP('../')],
], ['scene.eye', 'scene.layer', 'scene.burstA', 'scene.burstB', 'scene.flash', 'scene.boostBreak', 'scene.smoke', 'scene.trailA', 'scene.trailB', 'scene.smoke']);
// ---- ui.ts
run('src/ui/ui.ts', [
  ["export function setTheme(){const Z=gs.W.Z;document.body.style.background=`linear-gradient(${Z.sky} 0%,${Z.hor} 55%)`;}", "export function setTheme(){const Z=TH.zone(gs.W.Z);document.body.style.background=`linear-gradient(${Z.sky} 0%,${Z.hor} ${TH.sky.stop}%)`;}\nonThemeChange(()=>{if(gs.W)setTheme();});"],
  ["import { gs, keys, mouse } from '../sim/state.ts';\n", "import { gs, keys, mouse } from '../sim/state.ts';\n" + IMP('../')],
], ['css:--accent', 'css:--danger']);
console.log(log.length, 'replacements audited OK; problems:', bad); process.exit(bad ? 1 : 0);
