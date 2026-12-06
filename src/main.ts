// Browser entry. Order matters only for the viewport getters and the host hooks being installed before the first frame.
import { viewport } from './sim/state.ts';
import { glc } from './render/gl.ts';
import './ui/host-browser.ts';
import './debug.ts';
import { frame } from './render/frame.ts';
import { startIntro } from './scenes/scenes.ts';

// the simulation reads screen size through `viewport`; in the browser these are the same live reads the old code did
Object.defineProperties(viewport, {
  vw: { get: () => innerWidth }, vh: { get: () => innerHeight },
  cw: { get: () => glc.width }, ch: { get: () => glc.height },
});

// test hooks exist only in `--mode test` builds; the constant folds away in the normal build
if (import.meta.env.MODE === 'test') import('./test-hooks.ts');

startIntro();
requestAnimationFrame(frame);
