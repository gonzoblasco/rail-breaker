// The simulation never touches the DOM or audio. Everything it used to do on the page (sounds, HUD text,
// screens, timers) goes through this table. Defaults are no-ops, so the sim runs headless in Node;
// the browser entry (src/ui/host-browser.ts) installs the real implementations.
export const host = {
  sfx(_name: string, _arg?: any) {},
  boostSnd(_on: boolean) {},
  music(_mode: string) {},
  /** show a hint toast (string) or hide it (null) */
  toast(_s: string | null) {},
  /** big centre text; colour is only changed when given (like the old code) */
  center(_s: string, _color?: string) {},
  /** hide the strain-warning overlay */
  warn(_on: boolean) {},
  hud(_on: boolean) {},
  /** open a UI screen by name ('' closes it) */
  screen(_name: string) {},
  /** HUD zone label */
  zone(_n: number, _name: string) {},
  /** re-apply the page background for the current level */
  theme() {},
  /** "GO!" flash */
  go() {},
  /** deferred call (fireworks); real timers by default */
  later(fn: () => void, ms: number) { return setTimeout(fn, ms); },
};
