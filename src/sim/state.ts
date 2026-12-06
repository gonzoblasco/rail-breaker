// Shared game state. In the single-file original these were ~20 script-level `let`s; ES modules cannot
// reassign an imported binding, so the mutable ones live as fields of ONE object (`gs`).
// This module must stay free of DOM/WebGL/audio so the simulation can run in Node.

/** Screen geometry the simulation needs (aiming ray, projection, projection matrix aspect).
 *  vw/vh = CSS pixels (innerWidth/innerHeight), cw/ch = drawing-buffer pixels (canvas width/height).
 *  Node default = the 960x540 viewport the bot harness always used. The browser entry replaces these
 *  with live getters, so reads are exactly the old `innerWidth` / `glc.width`. */
export const viewport = { vw: 960, vh: 540, cw: 960, ch: 540 };

export const gs: any = {
  W: null,            // current level (world)
  G: null,            // current attempt (hero, convoy, score...)
  scene: 'boot',
  paused: false,
  lvl: 0,
  now: 0,             // frame timestamp in ms (only the renderer's animation and menuCam read it)
  parts: [], pops: [], waves: [], sparks: [],
  shake: 0, flashA: 0, flashC: '#fff', hitstop: 0, slowmo: 0,
  tension: 0, duck: false,   // read by the music scheduler
};

export const keys: Record<string, any> = {};
export const mouse: any = { x: viewport.vw / 2, y: viewport.vh / 2, down: false, pressed: false, wx: 0, wz: 0 };
export const cam: any = { ex: 0, ey: 30, ez: 20, tx: 0, ty: 0, tz: 0, fov: 50 };
export const view: any = { m: null, vp: null, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], ex: 0, ey: 0, ez: 0, tanH: 0, aspect: 1 };
export const seen: Record<string, any> = {};
