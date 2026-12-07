// @ts-nocheck -- spike code: exploratory, outside src/, never part of the default build.
// The game page (unchanged src/main.ts) + a three.js rendering of the zone-1 intro scene on a second canvas, for measurements only.
import '../src/main.ts';
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, BufferGeometry, Float32BufferAttribute,
  MeshBasicMaterial, MeshStandardMaterial, HemisphereLight, DirectionalLight, Color, SRGBColorSpace, LinearSRGBColorSpace, ACESFilmicToneMapping, NoToneMapping, REVISION } from 'three';
// named imports on purpose: lets the bundler drop every three.js class the spike does not use (measured in Gate D)
const THREE = { WebGLRenderer, Scene, PerspectiveCamera, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, HemisphereLight, DirectionalLight, Color, SRGBColorSpace, LinearSRGBColorSpace, ACESFilmicToneMapping, NoToneMapping, REVISION };
import { gs, cam } from '../src/sim/state.ts';
import { pathAt } from '../src/sim/levels.ts';
import { OCOL } from '../src/sim/gameplay.ts';
import * as scenes from '../src/scenes/scenes.ts';
import { render } from '../src/render/frame.ts';
import { gl as gameGL, glc } from '../src/render/gl.ts';
import { obsPalette } from '../src/render/world.ts';
import { ZONES } from '../src/sim/levels.ts';

let FULL = null;
/** the CURRENT renderer on the reduced scene (floor + route + train + 3 obstacles) or on the full intro frame: page state only (scenery arrays swapped), src/ code untouched */
function setReduced(on) { gs.W.decor = on ? [] : FULL.decor; gs.W.pillars = on ? [] : FULL.pillars; gs.W.hills = on ? [] : FULL.hills; gs.W.clouds = on ? [] : FULL.clouds; scenes.IS.heroOn = false; scenes.IS.rub = []; }
// ---------------------------------------------------------------- scene state (page state only; the code of src/ is not touched)
function prepare(reduced) {
  scenes.startIntro();
  for (let i = 0; i < 150; i++) { gs.now += 1000 / 60; scenes.introTick(1 / 60); }       // sceneT = 2.5 s: obstacles standing, camera framing them
  scenes.IS.front = 56;                                                                  // the train is still off-screen at 2.5 s; place its front 5.8 units before the Roadblock's safety gap so all of it is in view
  FULL = { decor: gs.W.decor, pillars: gs.W.pillars, hills: gs.W.hills, clouds: gs.W.clouds };
  if (reduced) setReduced(true);
  gs.parts = []; gs.pops = []; gs.shake = 0; gs.flashA = 0; gs.now = 2500;
  return { sceneT: +scenes.sceneT.toFixed(2), front: scenes.IS.front, cam: { ...cam } };
}

// ---------------------------------------------------------------- three.js version of the scene
const GEO = { box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(.5, 18, 12), cyl: new THREE.CylinderGeometry(.5, .5, 1, 16), cone: new THREE.ConeGeometry(.5, 1, 16) };
const CAT = ['', 'floor:g1', 'floor:g2', 'L:0', 'R:0', 'S:0', 'S:1', 'S:2'];

function buildScene(variant, k = 1) {
  const scene = new THREE.Scene(), Z = gs.W.Z, IS = scenes.IS;
  const mats = new Map();
  const mat = (col, e) => {
    const k = col + '|' + (e || 0); if (mats.has(k)) return mats.get(k);
    const m = variant === 'base' ? new THREE.MeshBasicMaterial({ color: col })
      : new THREE.MeshStandardMaterial({ color: col, roughness: .85, metalness: 0, emissive: e ? col : '#000000', emissiveIntensity: e || 0 });
    mats.set(k, m); return m;
  };
  const prim = (kind, x, y, z, sx, sy, sz, col, o = {}) => {
    const m = new THREE.Mesh(GEO[kind], mat(col, o.e)); m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.rotation.order = 'YXZ'; m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); if (o.cat) m.userData.cat = o.cat; scene.add(m); return m;
  };
  // floor: 5x5 checker as two merged vertex-only geometries (no texture, no asset); same parity rule as the game's shader
  {
    const R = 100, cx = Math.round(cam.tx / 5) * 5, cz = Math.round(cam.tz / 5) * 5, P = [[], []];
    for (let x = cx - R; x < cx + R; x += 5) for (let z = cz - R; z < cz + R; z += 5) {
      const k = (((Math.floor(x / 5) + Math.floor(z / 5)) % 2) + 2) % 2; const a = P[k];
      a.push(x, -.1, z, x, -.1, z + 5, x + 5, -.1, z, x + 5, -.1, z, x, -.1, z + 5, x + 5, -.1, z + 5);
    }
    [Z.g1, Z.g2].forEach((c, k) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P[k], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P[k].length / 3 * 3).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
      const m = new THREE.Mesh(g, mat(c)); m.userData.cat = k === 0 ? 'floor:g1' : 'floor:g2'; scene.add(m);
    });
  }
  // route: ties, bed, two rails (same dimensions as drawWorld)
  {
    const pts = gs.W.pts;
    for (let i = 0; i < pts.length - 2; i += 2) {
      const p = pts[i]; if (Math.abs(p.x - cam.tx) >= 62 || Math.abs(p.z - cam.tz) >= 62) continue;
      const q = pts[i + 2], dx = q.x - p.x, dz = q.z - p.z, k = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), px = -dz / k, pz = dx / k;
      prim('box', p.x, .04, p.z, 4.2, .08, 2.6, '#7b7f8e', { ry }); prim('box', p.x, .14, p.z, 3.4, .12, .55, '#6b4a2b', { ry });
      prim('box', p.x + px, .3, p.z + pz, .2, .2, 2.3, '#e6ecff', { ry }); prim('box', p.x - px, .3, p.z - pz, .2, .2, 2.3, '#e6ecff', { ry });
    }
  }
  // train: same parts as drawTrain
  {
    const part = (off, kind, i) => {
      const sp = IS.front - off, p = pathAt(gs.W, sp), ry = Math.atan2(p.dx, p.dz), c = Math.cos(ry), sn = Math.sin(ry);
      const H = (m, lx, ly, lz, a, b, cc, col, o = {}) => prim(m, p.x + lx * c + lz * sn, ly, p.z - lx * sn + lz * c, a, b, cc, col, { ...o, ry: (o.ry || 0) + ry });
      if (kind === 'loco') {
        H('box', 0, 1.4, 0, 2.5, 1.7, 4.8, '#e83a30'); H('box', 0, 2.6, -1.4, 2.3, 1.4, 2, '#1f6bff'); H('box', 0, 1.5, 2.7, 1.8, 1.1, 1.1, '#ffd31a'); H('cyl', 0, 2.5, 1.7, .9, 1.3, .9, '#222a44');
        H('cone', 0, 3.35, 1.7, .8, .5, .8, '#ffd31a'); H('sph', 0, 1.8, 3.35, .7, .7, .4, '#fff7a0', { e: 1 }); H('cone', 0, .5, 3.3, 2.4, .9, .9, '#ffd31a', { rx: 1.57 });
        for (const sx of [-1, 1]) for (const z of [-1.5, .3, 1.9]) H('cyl', sx * 1.3, .55, z, 1.1, .3, 1.1, '#222a44', { rz: 1.57 });
        H('box', 0, 3.4, -1.4, 2.5, .3, 2.2, '#ffd31a');
      } else {
        const col = i % 2 ? '#ffd31a' : '#2ec4b6'; H('box', 0, 1.4, 0, 2.5, 1.7, 4.2, col); H('box', 0, 2.4, 0, 2.6, .3, 4.4, '#e83a30');
        for (const sx of [-1, 1]) for (const z of [-1.1, 0, 1.1]) H('box', sx * 1.27, 1.7, z, .1, .6, .7, '#bff3ff', { e: .8 });
        for (const sx of [-1, 1]) for (const z of [-1.4, 1.4]) H('cyl', sx * 1.3, .55, z, 1.1, .3, 1.1, '#222a44', { rz: 1.57 });
        const cc = ['#ff9ecb', '#7df3ff', '#ffb347', '#b4ff7a'];
        H('sph', -.5, 2.9 + Math.abs(Math.sin(gs.now / 200 + i)) * .3, .4, .8, .8, .8, cc[i % 4]); H('sph', .5, 2.9 + Math.abs(Math.sin(gs.now / 230 + i * 2)) * .3, -.5, .8, .8, .8, cc[(i + 2) % 4]);
      }
    };
    part(0, 'loco'); for (let i = 0; i < 4; i++) part(5.6 + i * 5.2, 'car', i);
  }
  // obstacles: same parts as drawObstacle; the body boxes carry a category for the contrast measurement
  const zi = ZONES.indexOf(gs.W.Z);
  const stripe = (x, y, z, ry, len, dep, n) => { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < n; i++) { const t = (i - (n - 1) / 2) * (len / n); prim('box', x + c * t, y, z - s * t, len / n * .8, .1, dep, i % 2 ? '#0b1e5b' : '#ffffff', { ry }); } };
  for (const o of IS.obs) {
    if (!o.alive) continue; const PL = obsPalette(zi, o.type), PC = PL.cols, x = o.x, z = o.z, T = gs.now / 1000;
    if (o.type === 'L') {
      prim('box', x, .6, z, 2.6, 1.2, 1.1, PC[0], { ry: o.ry, cat: 'L:0' }); if (PL.fixed) stripe(x, 1.25, z, o.ry, 2.4, 1.0, 6);
      for (let i = -1; i <= 1; i++) { const c = Math.cos(o.ry), s = Math.sin(o.ry); prim('box', x + c * i * .8 + s * .6, .65, z - s * i * .8 + c * .6, .35, 1.3, .12, '#ffffff', { ry: o.ry, rz: .6 }); }
      prim('cyl', x, 1.5, z, .15, .6, .15, '#333333'); prim('sph', x, 1.9, z, .5, .5, .5, '#ff3b30', { e: Math.sin(T * 8) > 0 ? 1 : .3 });
    } else if (o.type === 'R') {
      const c = Math.cos(o.ry), s = Math.sin(o.ry);
      prim('box', x, 1.15, z, 3.6, 2.3, 1.2, PC[0], { ry: o.ry, cat: 'R:0' }); if (PL.fixed) stripe(x, 2.35, z, o.ry, 3.4, 1.0, 8); prim('box', x, .2, z, 4, .4, 1.6, '#4c566a', { ry: o.ry });
      for (let i = -1; i <= 1; i += 2) for (let j = 0; j < 2; j++) prim('sph', x + c * i * 1.4 + s * .65, .5 + j * 1.3, z - s * i * 1.4 + c * .65, .25, .25, .25, '#c9d1e6');
      for (let i = -2; i <= 2; i++) prim('cone', x + c * i * .75, 2.7, z - s * i * .75, .45, .9, .45, '#e6ecff');
      prim('sph', x + s * .7, 1.2, z + c * .7, .9, .9, .5, '#b44bff', { e: .8 + Math.sin(T * 5) * .2, ry: o.ry });
    } else {
      for (let i = 0; i < o.hp; i++) { const y = .6 + i * 1.2; prim('box', x, y, z, 2.4, 1.15, 2.4, PC[i], { ry: o.ry + i * .3, cat: 'S:' + i }); if (PL.fixed && i === o.hp - 1) stripe(x, y + .62, z, o.ry + i * .3, 2.2, 2.0, 6); prim('box', x, y, z, 2.5, .2, 2.5, '#2a2a44', { ry: o.ry + i * .3 }); }
    }
  }
  // lights: ONE hemisphere + ONE directional. Headline intensities 1.0 / 2.0 were fixed before measuring and never changed.
  // k = PI gives the secondary 'legacy-equivalent' variant (three >= r155 dropped the PI factor of the old light units, so the same numbers look PI times darker); reported next to the headline, not instead of it.
  if (variant !== 'base') {
    scene.add(new THREE.HemisphereLight(Z.hor, Z.g2, 1.0 * k));
    const d = new THREE.DirectionalLight('#ffffff', 2.0 * k); d.position.set(.4, .85, .35).multiplyScalar(80); scene.add(d);
  }
  return scene;
}

function makeCamera() {
  const w = glc.width, h = glc.height, c = new THREE.PerspectiveCamera(cam.fov, w / h, .5, 420);
  c.position.set(cam.ex, cam.ey, cam.ez); c.lookAt(cam.tx, cam.ty, cam.tz); c.updateMatrixWorld(); return c;
}
let R3 = null;
function renderer3(aa = true) {
  const cv = document.createElement('canvas'), w = glc.width, h = glc.height; cv.width = w; cv.height = h;
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: aa, alpha: true, preserveDrawingBuffer: true }); r.setSize(w, h, false); r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace; return r;
}
function setVariant(r, variant) { r.toneMapping = variant === 'tone' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; r.toneMappingExposure = 1; }

// ---------------------------------------------------------------- measurements
const lum = (r, g, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const ratio = (a, b) => { const x = lum(...a), y = lum(...b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

function contrast(k = 1) {
  const r = renderer3(false); setVariant(r, 'tone'); const scene = buildScene('tone', k), camr = makeCamera(); const w = glc.width, h = glc.height;
  const px = () => { const gl = r.getContext(), b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
  r.render(scene, camr); const beauty = px();
  // mask pass: every categorised mesh gets a flat id colour, everything else id 0 (black); no tone mapping, linear output, so the bytes are the ids
  r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
  const saved = []; const idMats = CAT.map((_, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(i * 30 / 255, 0, 0, THREE.LinearSRGBColorSpace), toneMapped: false }));
  scene.traverse(o => { if (o.isMesh) { saved.push([o, o.material]); o.material = idMats[Math.max(0, CAT.indexOf(o.userData.cat || ''))]; } });
  r.setClearColor(0x000000, 0); r.render(scene, camr); const mask = px();
  const acc = CAT.map(() => ({ n: 0, s: [0, 0, 0], lums: [] }));
  for (let i = 0; i < w * h; i++) { const id = Math.round(mask[i * 4] / 30), a = mask[i * 4 + 3]; if (!id || a < 255) continue; const A = acc[id]; A.n++; for (let c = 0; c < 3; c++) A.s[c] += beauty[i * 4 + c]; A.lums.push([lum(beauty[i * 4], beauty[i * 4 + 1], beauty[i * 4 + 2]), beauty[i * 4], beauty[i * 4 + 1], beauty[i * 4 + 2]]); }
  const mean = A => A.s.map(v => v / Math.max(1, A.n)), bright = A => { const L = [...A.lums].sort((p, q) => q[0] - p[0]).slice(0, Math.max(1, Math.floor(A.lums.length * .1))); return [1, 2, 3].map(c => L.reduce((s, v) => s + v[c], 0) / L.length); }, dark = A => { const L = [...A.lums].sort((p, q) => p[0] - q[0]).slice(0, Math.max(1, Math.floor(A.lums.length * .1))); return [1, 2, 3].map(c => L.reduce((s, v) => s + v[c], 0) / L.length); };
  const floor = [acc[1], acc[2]], out = { pixels: Object.fromEntries(CAT.slice(1).map((c, i) => [c, acc[i + 1].n])), floorMean: floor.map(mean).map(v => v.map(Math.round)), types: {} };
  for (const t of ['L', 'R', 'S']) {
    const cats = CAT.map((c, i) => [c, i]).filter(([c]) => c.startsWith(t + ':')).filter(([, i]) => acc[i].n > 0);
    let worst = 99, worstDark = 99, worstBright = 99, detail = [];
    for (const [c, i] of cats) {
      const m = mean(acc[i]), d = dark(acc[i]), br = bright(acc[i]); const rb = Math.min(ratio(br, mean(floor[0])), ratio(br, mean(floor[1]))); worstBright = Math.min(worstBright, rb); const rm = Math.min(ratio(m, mean(floor[0])), ratio(m, mean(floor[1]))), rd = Math.min(ratio(d, mean(floor[0])), ratio(d, mean(floor[1])));
      detail.push({ mat: c, brightest10: br.map(Math.round), brightRatio: +rb.toFixed(2), px: acc[i].n, mean: m.map(Math.round), meanRatio: +rm.toFixed(2), darkest10: d.map(Math.round), darkRatio: +rd.toFixed(2) }); worst = Math.min(worst, rm); worstDark = Math.min(worstDark, rd);
    }
    out.types[t] = { ratio: +worst.toFixed(2), ratioDarkest10pct: +worstDark.toFixed(2), ratioBrightest10pct: +worstBright.toFixed(2), detail };
  }
  r.dispose(); return out;
}

function cost(rounds = 8, per = 4) {
  const rc = renderer3(true); const camr = makeCamera();
  const variants = { three_base: buildScene('base'), three_lights: buildScene('lights'), three_tone: buildScene('tone') };
  const px = new Uint8Array(4), syncG = () => gameGL.readPixels(0, 0, 1, 1, gameGL.RGBA, gameGL.UNSIGNED_BYTE, px), g3 = rc.getContext(), sync3 = () => g3.readPixels(0, 0, 1, 1, g3.RGBA, g3.UNSIGNED_BYTE, px);
  const fns = { current_full: () => { setReduced(false); gs.parts.length = 0; render(.016, .016); syncG(); }, current_reduced: () => { setReduced(true); gs.parts.length = 0; render(.016, .016); syncG(); } };
  for (const v of Object.keys(variants)) fns[v] = () => { setVariant(rc, v.replace('three_', '')); rc.render(variants[v], camr); sync3(); };
  const stats = {}; for (const v of Object.keys(variants)) { setVariant(rc, v.replace('three_', '')); rc.render(variants[v], camr); stats[v] = { drawCalls: rc.info.render.calls, triangles: rc.info.render.triangles }; }
  const keys = Object.keys(fns), S = {}; keys.forEach(k => S[k] = []);
  for (const k of keys) fns[k]();
  for (let ro = 0; ro < rounds; ro++) for (const k of keys) for (let i = 0; i < per; i++) { const a = performance.now(); fns[k](); S[k].push(performance.now() - a); }
  const q = (a, p) => { a = [...a].sort((x, y) => x - y); return a[Math.floor((a.length - 1) * p)]; };
  const ms = {}; keys.forEach(k => ms[k] = { med: +q(S[k], .5).toFixed(2), p25: +q(S[k], .25).toFixed(2), p75: +q(S[k], .75).toFixed(2) });
  rc.dispose(); return { ms, stats, shader: gameGL.getParameter(gameGL.VERSION) };
}
function currentStats(reduced) {
  setReduced(reduced); gs.parts.length = 0;   // draw calls/triangles of the current renderer for one frame (counted by wrapping drawArrays)
  let calls = 0, tris = 0; const d = gameGL.drawArrays.bind(gameGL); gameGL.drawArrays = (m, f, c) => { calls++; tris += c / 3; return d(m, f, c); };
  render(.016, .016); gameGL.drawArrays = d; return { drawCalls: calls, triangles: Math.round(tris) };
}
// show one renderer at a time and hide the HUD/overlay, for the contact sheet screenshots
function show(which) {
  glc.style.visibility = which === 'game' ? 'visible' : 'hidden';
  let cv = document.getElementById('spike3'); if (which === 'three' || which === 'three_pi') {
    if (!cv) { R3 = renderer3(true); cv = R3.domElement; cv.id = 'spike3'; cv.style.cssText = glc.style.cssText + ';position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2'; document.body.appendChild(cv); }
    setVariant(R3, 'tone'); R3.render(buildScene('tone', which === 'three_pi' ? Math.PI : 1), makeCamera()); cv.style.display = 'block'; cv.style.visibility = 'visible';
  } else if (cv) cv.style.display = 'none';
  for (const id of ['fx', 'ui', 'hud', 'center', 'toast', 'warn']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; }
}
window.__spike = { prepare, contrast, cost, currentStats, show, renderGame: (reduced) => { setReduced(reduced); gs.parts.length = 0; render(.016, .016); }, THREE_REVISION: THREE.REVISION };
