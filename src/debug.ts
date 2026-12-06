// window.__dbg: the debug handle the single-file game always exposed (kept as-is, the old flow scripts used it).
import { gs, keys, mouse, cam } from './sim/state.ts';
import { SAVE } from './sim/save.ts';
import { simStep } from './sim/step.ts';
import { updateView } from './sim/camera.ts';
import { startLevel } from './sim/game.ts';
import { demolish, winLevel, failLevel } from './sim/gameplay.ts';
import { act, setPaused } from './ui/ui.ts';
import { startEnding } from './scenes/scenes.ts';

(window as any).__dbg = {
  step(dt: number) { const sd = simStep(dt); updateView(dt); return sd; },
  get G() { return gs.G; }, get W() { return gs.W; }, get scene() { return gs.scene; },
  act, startLevel, keys, mouse, SAVE, get cam() { return cam; }, demolish, winLevel, failLevel, startEnding, setPaused,
};
