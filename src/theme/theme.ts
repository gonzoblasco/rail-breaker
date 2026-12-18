// Turn 15 (step 1 of the visual-styles work): every visual colour and style constant of the render and the UI lives here.
// `original` holds EXACTLY the values that used to be hardcoded (same strings, so hx() and the CSS see the same bytes).
// - TH is the current theme (a live ES binding: `import { TH }` always reads the current one). It is resolved ONCE at startup (default original)
//   and only changes through setTheme(id): the Settings dropdown (turn 17, via prefs.ts) and tests.
// - Reads are plain property reads: nothing is allocated or built per frame. Everything derived is rebuilt once per theme change (listeners).
// - What does NOT live here and why: zone palettes (sky/floor/deco) and obstacle S colours are data of src/sim (out of bounds), so they are read
//   through `zone(Z)`, which in Original returns the zone object itself; shader constants (3 shading bands, rim, checker size) stay in the GLSL.
// - The `reserved` keys are for the three future styles (golden hour, speed prism, paper diorama). Original values = off or today's behaviour; none of the
//   new effects is implemented, and only `fx.outlineWidth` and `fx.streaks` (today's behaviour) are read by the renderer.

const original = {
  id: 'original', label: 'Original',
  /** palette of a zone (sky, hor, g1, g2, flower, trunk, leaf, pil, acc, deco): identity in Original */
  zone: (Z: any): any => Z,
  sky: { stop: 55 },                                  // % of the body gradient where the horizon colour is reached
  fog: { near: 70, far: 210 },
  light: new Float32Array([.4, .85, .35]),
  base: { c2: '#000000' },                            // default second checker colour uniform
  hills: { cloud: '#ffffff' },
  track: { ballast: '#7b7f8e', ties: '#6b4a2b', rail: '#e6ecff' },
  station: { post: '#ffffff', beam: '#ff3b30', beamTrim: '#ffffff', padA: '#ffffff', padB: '#222a44' },
  marker: { ring: '#ffd31a', beam: '#ffd31a' },
  decor: { stem: '#2d9d3b', leaf2: '#2dbd4e', lampPost: '#3a3a7a', lampAlt: '#b58cff', cloud: '#ffffff', gear: '#4a4a52', gearHub: '#8a8076' },
  obstacle: {
    stripeA: '#0b1e5b', stripeB: '#ffffff',
    L: { base: '#ff8a00', bar: '#ffffff', post: '#333', beacon: '#ff3b30' },
    R: { base: '#8a96ad', plinth: '#4c566a', bolt: '#c9d1e6', spike: '#e6ecff', light: '#b44bff' },
    S: { band: '#2a2a44' },                           // the three S layer colours are OCOL.S in src/sim
  },
  hero: {
    body: '#14b8a6', dark: '#0d8a7d', shadow: '#000000', boostRing: '#7df3ff', boostTail: '#ff3b30', belly: '#ffffff', muzzle: '#ffffff', nose: '#ff3b30',
    strap: '#ffd31a', goggle: '#bff3ff', pupilStalled: '#aaa', pupil: '#ff8a00', earInner: '#ff9ecb', hand: '#ffffff', boot: '#ffd31a', collar: '#ff3b30',
    scarf: '#ff3b30', tailTip: '#ffffff', charge: '#ffe94d', hammerHandle: '#8a5a2b', hammerHead: '#c9d1e6', hammerBand: '#ffd31a', swoosh: '#ffffff',
  },
  train: {
    wheel: '#222a44', smoke: '#ffffff',
    loco: { body: '#e83a30', cab: '#1f6bff', front: '#ffd31a', stack: '#222a44', stackCap: '#ffd31a', lamp: '#fff7a0', catcher: '#ffd31a', roof: '#ffd31a' },
    car: { odd: '#ffd31a', even: '#2ec4b6', roof: '#e83a30', window: '#bff3ff' },
    critters: ['#ff9ecb', '#7df3ff', '#ffb347', '#b4ff7a'],
  },
  pick: { ring: '#ffd31a', gem: '#ff5ae0', gemBeam: '#ff5ae0', charge: '#46e06a' },
  rubble: { shadow: '#000000' },
  scene: {                                            // intro/ending staging colours handed to the effects helpers
    eye: '#111', layer: '#ffb703', burstA: '#ffffff', burstB: '#aaa', flash: '#fff', boostBreak: '#7df3ff', smoke: '#ffffff', trailA: '#7df3ff', trailB: '#ffffff',
    critters: ['#ff9ecb', '#7df3ff', '#ffb347', '#b4ff7a', '#ffd31a', '#c79bff', '#ff7a70', '#9bd1ff'],
  },
  fx: {
    outlineColor: '#0b1e5b', outlineWidth: .12,       // outlineWidth: read by D() (today's .12)
    wave: { ring: '#ff5ae0', disc: '#ffffff' }, nextBeacon: '#ffd31a',
    popStroke: '#0b1e5b', popFamily: 'Impact,sans-serif',
    marker: { next: '#ffd31a', convoy: '#ff3b30', go: '#ffd31a', stroke: '#0b1e5b', font20: 'italic 900 20px Impact', font17: 'italic 900 17px Impact' },
    streaks: { on: true, n: 22, color: 'rgba(255,255,255,.55)', width: 2 },   // today's speed lines while boosting (read by the overlay)
    danger: { inner: 'rgba(255,0,0,0)', rgb: '255,40,30', base: .35, amp: .15, r0: .35, r1: .9 },
  },
  /** reserved for the future styles; Original = off or today's behaviour; NOT implemented / not read by the renderer yet */
  reserved: { floorPerspective: true, vignette: 0, letterbox: 0, glow: 0, tiltShift: 0, hudShape: 'original' },
  /** CSS custom properties (index.html uses var(--x)); set once per theme change on :root. Colours, fonts, radii of the HUD and menus. */
  css: {
    '--body-bg': '#4aa8ff', '--text': '#fff', '--navy': '#0b1e5b', '--panel-a': 'rgba(14,40,120,.93)', '--panel-b': 'rgba(8,22,70,.95)', '--shadow': 'rgba(0,0,0,.35)',
    '--accent': '#ffd31a', '--red-sub': '#d93a2f', '--btn-hi': '#ffe45c', '--btn-lo': '#ffb800', '--red-dark': '#b71c14',
    '--tint-08': 'rgba(255,255,255,.08)', '--tint-10': 'rgba(255,255,255,.1)', '--tint-12': 'rgba(255,255,255,.12)', '--tint-15': 'rgba(255,255,255,.15)',
    '--kbd-edge': '#8aa', '--accent-25': 'rgba(255,211,26,.25)', '--accent-70': 'rgba(255,211,26,.7)', '--accent-95': 'rgba(255,211,26,.95)',
    '--medal-gold-a': '#fff6a0', '--medal-gold-b': '#ffc400', '--medal-silver': '#b7c2d6', '--medal-bronze-a': '#ffc08a', '--medal-bronze-b': '#c06a2c',
    '--medal-none': '#334', '--medal-none-edge': '#667', '--ice': '#bff3ff', '--new-text': '#a8130b', '--box': 'rgba(8,22,70,.82)', '--toast': 'rgba(8,22,70,.92)',
    '--chain': '#ff7a70', '--track-a': '#ffffff33', '--track-b': '#ffffff30', '--ok': '#46e06a', '--danger': '#ff3b30', '--boost-a': '#18a0ff', '--boost-b': '#7df3ff',
    '--gem-off': '#555', '--gem-pink': '#ff5ae0', '--gem-purple': '#a020f0', '--log-bg': '#081646',
    '--f-body': '"Trebuchet MS","Arial Black",Verdana,sans-serif', '--f-button': '"Trebuchet MS",sans-serif', '--f-display': 'Impact,sans-serif',
    '--f-display-bare': 'Impact', '--f-display-arial': 'Impact,"Arial Black",sans-serif', '--f-mono': 'monospace', '--f-sans': 'sans-serif',
    '--r-box': '8px', '--r-chip': '6px', '--r-key': '4px', '--r-bar': '9px', '--r-round': '50%', '--r-tiny': '3px', '--r-panel': '10px',
  } as Record<string, string>,
};

export type Theme = typeof original;
/** the registry. Shipped: only `original` (Original must always stay available and identical). Tests may add temporary entries at runtime. */
export const themes: Record<string, Theme> = { original };

const listeners: Array<() => void> = [];
/** register work to redo when the theme changes (derived values, caches). Called once per change, never per frame. */
export function onThemeChange(fn: () => void) { listeners.push(fn); }

function applyCss(t: Theme) { if (typeof document === 'undefined') return; const s = document.documentElement.style; for (const k in t.css) s.setProperty(k, t.css[k]); }

/** the current theme: resolved once at startup (original), changed only by setTheme(id) */
export let TH: Theme = original;
applyCss(TH);

/** switch the theme (the Settings dropdown and tests). Unknown id, or an inherited name like "constructor": ignored (returns false). */
export function setTheme(id: string): boolean {
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(themes, id)) return false;
  const t = themes[id];
  TH = t; applyCss(t); for (const f of listeners) f(); return true;
}
