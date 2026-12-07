// @ts-nocheck -- renderer code, same convention as the rest of render/.
// Planar projected shadows (spike, turn 14b). Quality flag, OFF by default: nothing in this file runs unless quality.shadows is true.
// How: every caster volume (main bodies only) is drawn through the game's own program with its model matrix premultiplied by a shear
// that flattens it onto a plane just above the track, along the existing light direction. Flat colour (uE=1), opaque, no outline (an outline = one more draw per primitive).
import { MESH, U, bind, gl } from './gl.ts';
import { M4 } from '../sim/math3d.ts';
import { pathAt } from '../sim/levels.ts';
import { gs } from '../sim/state.ts';
import { hx } from '../sim/util.ts';

export const quality = { shadows: false };
/** the direction the shader's light uniform gets (render() uploads this very constant) */
export const LIGHT = [.4, .85, .35];
const H = .22;                                  // shadow plane: above the ties (top .2), so it shows on the track and on the floor
const kx = LIGHT[0] / LIGHT[1], kz = LIGHT[2] / LIGHT[1];
const SHEAR = new Float32Array([1, 0, 0, 0, -kx, 0, -kz, 0, 0, 0, 1, 0, kx * H, H, kz * H, 1]);
const NAVY = [0x0b, 0x1e, 0x5b];
/** 55% of the way from the zone's floor tone g2 to the outline navy; hex so the contrast gate can use the same value */
export function shadowHex(Z) {
  const g = [1, 3, 5].map(i => parseInt(Z.g2.slice(i, i + 2), 16));
  return '#' + g.map((v, i) => Math.round(v + (NAVY[i] - v) * .55).toString(16).padStart(2, '0')).join('');
}
function model(x, y, z, sx, sy, sz, ry, rx, rz) {
  const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
  return new Float32Array([(a * e + b * d * f) * sx, c * f * sx, (-b * e + a * d * f) * sx, 0, (-a * f + b * d * e) * sy, c * e * sy, (b * f + a * d * e) * sy, 0, b * c * sz, -d * sz, a * c * sz, 0, x, y, z, 1]);
}
const prim = (m, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => {
  bind(MESH[m]); gl.uniformMatrix4fv(U.uM, false, M4.mul(SHEAR, model(x, y, z, sx, sy, sz, ry, rx, rz))); gl.drawArrays(gl.TRIANGLES, 0, MESH[m].n);
};
function obstacle(o) {
  const x = o.x, z = o.z;
  if (o.type === 'L') { prim('box', x, .6, z, 2.6, 1.2, 1.1, o.ry); prim('cyl', x, 1.5, z, .15, .6, .15); }
  else if (o.type === 'R') { prim('box', x, 1.15, z, 3.6, 2.3, 1.2, o.ry); prim('box', x, .2, z, 4, .4, 1.6, o.ry); }
  else for (let i = 0; i < o.hp; i++) prim('box', x, .6 + i * 1.2, z, 2.4, 1.15, 2.4, o.ry + i * .3);
}
function train(s) {
  const part = (off, loco) => {
    const p = pathAt(gs.W, s - off), ry = Math.atan2(p.dx, p.dz), c = Math.cos(ry), sn = Math.sin(ry);
    const H_ = (m, lx, ly, lz, a, b, cc) => prim(m, p.x + lx * c + lz * sn, ly, p.z - lx * sn + lz * c, a, b, cc, ry);
    if (loco) { H_('box', 0, 1.4, 0, 2.5, 1.7, 4.8); H_('box', 0, 2.6, -1.4, 2.3, 1.4, 2); H_('cyl', 0, 2.5, 1.7, .9, 1.3, .9); }
    else H_('box', 0, 1.4, 0, 2.5, 1.7, 4.2);
  };
  part(0, true); for (let i = 0; i < 4; i++) part(5.6 + i * 5.2, false);
}
function hero(p) { const c = Math.cos(p.face), s = Math.sin(p.face); prim('sph', p.x, .85, p.z, 1.1, 1.2, 1); prim('sph', p.x + s * .1, 1.7, p.z + c * .1, 1.2, 1.05, 1.1); }
/** obs: obstacles to cast (already filtered to the ones drawn); trainS: convoy position along the route or null; heroP: hero state or null */
export function drawShadows(obs, trainS, heroP) {
  const c = hx(shadowHex(gs.W.Z));
  gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -2);
  gl.uniform1f(U.uOl, 0); gl.uniform3fv(U.uC, c); gl.uniform1f(U.uE, 1); gl.uniform1f(U.uA, 1); gl.uniform1f(U.uChk, 0);
  for (const o of obs) obstacle(o);
  if (trainS !== null) train(trainS);
  if (heroP) hero(heroP);
  gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE);
}
