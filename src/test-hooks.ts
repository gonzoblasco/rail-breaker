// window.__test: what the old tests reached through script-level globals (scene, G, W, SAVE, lvl, runBot, proj, ...).
// Loaded ONLY by `--mode test` builds (see main.ts); the normal build and the single-file build do not contain it.
import { gs, keys, mouse } from './sim/state.ts';
import { SAVE } from './sim/save.ts';
import { LV, buildLevel, pathAt } from './sim/levels.ts';
import { nextObs } from './sim/gameplay.ts';
import { proj } from './sim/camera.ts';
import { simStep } from './sim/step.ts';
import { updateView } from './sim/camera.ts';
import { act } from './ui/ui.ts';
import * as scenes from './scenes/scenes.ts';
import { createBot, installSeededRandom, runBot, zoneBattery, seed } from './bots/bot.ts';

// Browser input path = real DOM events on window, exactly what tests/bot.js dispatched (so the listeners, initAudio() etc. run).
let mx = 0, my = 0;
const env = {
  key(code: string, on: boolean) { window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true })); },
  mmove(x: number, y: number) { mx = x; my = y; window.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true })); },
  mbtn(on: boolean) { window.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 0, clientX: mx, clientY: my, bubbles: true })); },
  begin(level: number) { act('play', level); },
  step(dt: number) { simStep(dt); updateView(dt); },
};
const bot = createBot(env);

/** same probe tests/…/intro_cap.js used (projected positions of loco, tail and hero during the intro) */
function probe() {
  const o: any = { t: +scenes.sceneT.toFixed(2), scene: gs.scene };
  const P = (x: number, y: number, z: number) => { const q = proj(x, y, z); return q ? { x: Math.round(q.x), y: Math.round(q.y), on: q.x > -20 && q.x < innerWidth + 20 && q.y > -20 && q.y < innerHeight + 20 } : null; };
  if (gs.scene === 'intro') {
    const IS = scenes.IS, F = IS.front, tr = pathAt(gs.W, F);
    o.trainFront = +F.toFixed(2); o.loco = P(tr.x, 2, tr.z);
    const tl = pathAt(gs.W, F - 26); o.tail = P(tl.x, 2, tl.z);
    o.hero = IS.heroOn ? P(scenes.heroX.x, 1, scenes.heroX.z) : null;
    o.alive = IS.obs.map((x: any) => x.alive ? x.hp : 0).join(''); o.clamped = IS.clamped;
  }
  return o;
}

(window as any).__test = {
  gs, SAVE, LV, buildLevel, nextObs, proj, keys, mouse, seed, installSeededRandom, probe,
  startIntro: scenes.startIntro,
  get sceneT() { return scenes.sceneT; },
  get IS() { return scenes.IS; },
  runBot: (level: number, opts: any, sd: number) => runBot(bot, env, level, opts, sd),
  zoneBattery: (L: number) => zoneBattery(bot, env, buildLevel, L),
  bot,
};
