// Record a run's input and replay it from the same seed (determinism gate). Works in Node and in the browser.
import { cam, gs, keys, mouse, seen, viewport } from '../sim/state.ts';
import { startLevel } from '../sim/game.ts';
import { SAVE } from '../sim/save.ts';
import { simStep } from '../sim/step.ts';
import { updateView } from '../sim/camera.ts';
import { seedAll } from '../sim/rng.ts';
import { simHash } from '../sim/hash.ts';

export interface Frame { k: string[]; m: [number, number, boolean, boolean] }   // pressed keys (incl. the internal _e latch), mouse x, y, down, pressed
export interface Recording { level: number; seed: number; frames: Frame[] }

export const TS0 = 1000, FRAME_MS = 1000 / 60;
export const tsAt = (k: number) => TS0 + k * FRAME_MS;
/** the dt the real frame() derives from two consecutive timestamps; the sim-only replay uses the very same expression */
export const dtAt = (k: number) => Math.min(.05, (tsAt(k) - tsAt(k - 1)) / 1000);

export const snapshotInput = (): Frame => ({ k: Object.keys(keys).filter(c => keys[c]), m: [mouse.x, mouse.y, !!mouse.down, !!mouse.pressed] });
export function applyInput(f: Frame) { for (const c of Object.keys(keys)) keys[c] = false; for (const c of f.k) keys[c] = true; mouse.x = f.m[0]; mouse.y = f.m[1]; mouse.down = f.m[2]; mouse.pressed = f.m[3]; }

/** startLevel() does not reset camera/view/mouse/keys (legacy behaviour kept on purpose), and the first simStep aims with the previous `view`.
 *  So a run starts from one canonical state: no hints shown yet, fresh save, nothing pressed, mouse centred, fov 50, view derived from the freshly snapped camera. */
function canonicalStart(rec: Recording) {
  for (const k of Object.keys(keys)) delete keys[k];
  Object.assign(mouse, { x: viewport.vw / 2, y: viewport.vh / 2, down: false, pressed: false, wx: 0, wz: 0 });
  for (const k of Object.keys(seen)) delete seen[k];     // one-time hints are session-global state that startLevel() does not reset
  SAVE.unlocked = 1; SAVE.best = []; SAVE.log = [];        // a finished run writes best scores into the save, and the NEXT run's result compares against them
  cam.fov = 50; gs.now = TS0;
  seedAll(rec.seed); startLevel(rec.level); updateView(0);
}

export interface ReplayHooks {
  /** called once before the run (e.g. render a priming frame) */ prime?: () => void;
  /** called at 'before' (inputs applied, nothing stepped), 'mid' (after simStep, before the camera update) and 'after' of each frame */ busy?: (phase: 'before' | 'mid' | 'after', k: number) => void;
  /** if given it replaces simStep+updateView: it must run one REAL frame (renderer included) for timestamp ts */ frame?: (ts: number, k: number) => void;
}
export function replay(rec: Recording, hooks: ReplayHooks = {}): string[] {
  hooks.prime?.();
  canonicalStart(rec);
  const out: string[] = [];
  for (let k = 1; k <= rec.frames.length; k++) {
    applyInput(rec.frames[k - 1]); hooks.busy?.('before', k);
    if (hooks.frame) hooks.frame(tsAt(k), k); else { const dt = dtAt(k); gs.now = tsAt(k); simStep(dt); hooks.busy?.('mid', k); updateView(dt); }
    hooks.busy?.('after', k); out.push(simHash());
  }
  return out;
}

/** Record a bot run (new RNG) as per-frame input, from the same canonical start the replays use, with the same per-frame dt.
 *  Node only: the bot's input goes straight into keys/mouse. Returns the recording and the hash after every frame. */
export function record(bot: any, level: number, opts: any, botSeed: number, maxFrames = 60 * 240): { rec: Recording; hashes: string[] } {
  const rec: Recording = { level, seed: botSeed * 7919 + 13, frames: [] };
  canonicalStart(rec); bot.reset(opts, botSeed);
  const hashes: string[] = [];
  for (let k = 1; k <= maxFrames && gs.scene === 'play'; k++) {
    const dt = dtAt(k); bot.tick(dt); rec.frames.push(snapshotInput());
    gs.now = tsAt(k); simStep(dt); updateView(dt); hashes.push(simHash());
  }
  bot.releaseAll();
  return { rec, hashes };
}
