// Hash of the SIMULATION state, used by the determinism gate (tests/determinism*.mjs): same seed + same input => same hash on every frame,
// whatever rendering and audio do. Floats are hashed by their exact bits.
// Deliberately NOT hashed (purely cosmetic): particles, floating texts, shake/flash, the rubble chunk layout `rub[].ch`, and the render camera `rview`.
import { cam, gs, keys, mouse, seen, view } from './state.ts';
import { SAVE } from './save.ts';

const dv = new DataView(new ArrayBuffer(8));
let h1 = 0, h2 = 0;
function byte(b: number) { h1 = Math.imul(h1 ^ b, 0x01000193); h2 = Math.imul(h2 ^ (b + 0x5b), 0x85EBCA6B); h2 ^= h2 >>> 13; }
function num(x: number) { dv.setFloat64(0, x); for (let i = 0; i < 8; i++) byte(dv.getUint8(i)); }
function str(s: string) { num(s.length); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); byte(c & 255); byte(c >> 8); } }
const SKIP = new Set(['ch']);
function walk(v: any) {
  if (v === null) { byte(0); return; }
  switch (typeof v) {
    case 'number': byte(1); num(v); return;
    case 'boolean': byte(v ? 3 : 2); return;
    case 'string': byte(4); str(v); return;
    case 'undefined': byte(5); return;
    case 'function': return;
    default:
      if (Array.isArray(v) || ArrayBuffer.isView(v)) { byte(6); const a = v as any; num(a.length); for (let i = 0; i < a.length; i++) walk(a[i]); return; }
      byte(7); const ks = Object.keys(v).filter(k => !SKIP.has(k)).sort(); num(ks.length);
      for (const k of ks) { str(k); walk(v[k]); }
  }
}

/** everything the hash covers (exported so a failing gate can show WHICH field differs) */
export function simState(): any {
  return {
    scene: gs.scene, paused: gs.paused, lvl: gs.lvl, hitstop: gs.hitstop, slowmo: gs.slowmo, tension: gs.tension, duck: gs.duck, waves: gs.waves,
    G: gs.G, obs: gs.W ? gs.W.obs : null, marker: gs.W ? gs.W.marker : null,
    cam, view: { vp: view.vp, x: view.x, y: view.y, z: view.z, ex: view.ex, ey: view.ey, ez: view.ez, tanH: view.tanH, aspect: view.aspect },
    save: { unlocked: SAVE.unlocked, best: SAVE.best }, seen,
    mouse, keys: Object.keys(keys).filter(k => keys[k]).sort(),   // only what is held: a key that was pressed once stays in the object as `false`
  };
}

export function simHash(): string {
  h1 = 0x811c9dc5 | 0; h2 = 0x12345678;
  walk(simState());
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
