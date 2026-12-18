// Turn 17: the player's two visual preferences (style, reduce speed effects), saved under ONE namespaced localStorage key.
// - Read ONCE, at startup (initPrefs), never per frame. Per frame the renderer only does a plain read of `PREFS.reduceFx`.
// - Every storage access is in try/catch (the `localStorage` getter itself can throw, e.g. blocked cookies, file:// in some browsers).
//   If storage is unavailable the choice just lives in memory for the session (TH and PREFS are the source of truth, storage is a copy).
// - Anything unexpected (bad JSON, wrong types, unknown or inherited style id such as "constructor") falls back per field:
//   style -> 'original', reduceFx -> the OS prefers-reduced-motion value.
// - The style list is NOT here: it is the `themes` registry in theme.ts (a new theme appears in Settings with no UI edit).
import { TH, themes, setTheme } from './theme.ts';

export const PREFS_KEY = 'railbreaker.prefs.v1';
/** read every frame by the overlay (plain property read, no allocation) */
export const PREFS = { reduceFx: false };

let savedStyle = 'original';   // last valid style id that is (or would be) in storage; a ?style override (test builds) never goes here

const has = (id: unknown): id is string => typeof id === 'string' && Object.prototype.hasOwnProperty.call(themes, id);

function readRaw(): any {
  try {
    const s = localStorage.getItem(PREFS_KEY);
    if (s === null) return null;
    const o = JSON.parse(s);
    return o !== null && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}
function writeRaw(): void {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify({ style: savedStyle, reduceFx: PREFS.reduceFx })); } catch { /* storage full/blocked: the choice lasts for the session only */ }
}
/** OS-level "reduce motion": the default of the toggle when nothing is saved */
export function osReducedMotion(): boolean {
  try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

/** call once at startup, before the first frame. `override` = a style id forced by the caller (test builds only, never saved). */
export function initPrefs(override?: string | null): void {
  const o = readRaw();
  PREFS.reduceFx = o && typeof o.reduceFx === 'boolean' ? o.reduceFx : osReducedMotion();
  savedStyle = o && has(o.style) ? o.style : 'original';
  const id = override && has(override) ? override : savedStyle;
  if (themes[id] !== TH) setTheme(id);
}
/** Settings dropdown: applies at once (no reload) through the single setTheme(id) and saves */
export function chooseStyle(id: string): boolean {
  if (!has(id) || !setTheme(id)) return false;
  savedStyle = id; writeRaw(); return true;
}
export function setReduceFx(v: boolean): void { PREFS.reduceFx = !!v; writeRaw(); }
