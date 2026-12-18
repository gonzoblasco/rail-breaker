// Browser entry. Order matters only for the viewport getters and the host hooks being installed before the first frame.
import { viewport } from './sim/state.ts';
import { pinRandom, setLegacyRng, seedAll, seedAudio, seedFx, seedSim } from './sim/rng.ts';
import { glc } from './render/gl.ts';
import './ui/host-browser.ts';
import './debug.ts';
import { frame } from './render/frame.ts';
import { startIntro } from './scenes/scenes.ts';
import { initPrefs } from './theme/prefs.ts';
import { themes } from './theme/theme.ts';

// the simulation reads screen size through `viewport`; in the browser these are the same live reads the old code did
Object.defineProperties(viewport, {
  vw: { get: () => innerWidth }, vh: { get: () => innerHeight },
  cw: { get: () => glc.width }, ch: { get: () => glc.height },
});

// test hooks exist only in `--mode test` builds; the constant folds away in the normal build
if (import.meta.env.MODE === 'test') import('./test-hooks.ts');

// each session gets its own seeds (crypto, so the global Math.random sequence is untouched); tests re-seed explicitly (seedAll)
// `?seed=N` (tests only, e.g. pixel captures) fixes all three streams instead
const qs = new URLSearchParams(location.search).get('seed');
const pin = new URLSearchParams(location.search).get('pin'); if (pin !== null) pinRandom(+pin);   // `?pin=0.5` (tests only): every random draw returns that constant
if (new URLSearchParams(location.search).get('legacy') === '1') setLegacyRng(true);   // `?legacy=1` (tests only): the old shared Math.random sequence, see sim/rng.ts
if (qs !== null) seedAll(+qs); else { const sd = crypto.getRandomValues(new Uint32Array(3)); seedSim(sd[0]); seedFx(sd[1]); seedAudio(sd[2]); }
// turn 17: saved visual style + toggle, read ONCE here (see theme/prefs.ts). In test builds only (the condition folds away in the normal build):
//   `?style=<id>` overrides the saved style (not saved), and window.__extraThemes (set by a test before load) adds temporary registry entries.
let styleOverride: string | null = null;
if (import.meta.env.MODE === 'test') {
  const x = (window as any).__extraThemes;
  if (x) for (const k in x) themes[k] = { ...themes.original, ...x[k], id: k, css: { ...themes.original.css, ...(x[k].css || {}) } };
  styleOverride = new URLSearchParams(location.search).get('style');
}
initPrefs(styleOverride);
startIntro();
requestAnimationFrame(frame);
