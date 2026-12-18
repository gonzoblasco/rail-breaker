// Browser implementation of the simulation's `host` hooks (the DOM/audio side effects the old code did inline).
import { host } from '../sim/host.ts';
import { $ } from '../dom.ts';
import { sfx, boostSnd, music } from '../audio/audio.ts';
import { showUI, setZoneSky } from './ui.ts';

Object.assign(host, {
  sfx, boostSnd, music,
  toast(s: string | null) { const e = $('toast'); if (s === null) { e.style.display = 'none'; return; } e.textContent = s; e.style.display = 'block'; },
  center(s: string, color?: string) { const e = $('center'); if (color) e.style.color = color; e.textContent = s; },
  warn(on: boolean) { $('warn').style.display = on ? 'block' : 'none'; },
  hud(on: boolean) { $('hud').style.display = on ? 'block' : 'none'; },
  screen(name: string) { showUI(name); },
  zone(n: number, name: string) { $('lvlN').textContent = 'ZONE ' + n; $('lvlT').textContent = name.toUpperCase(); },
  theme() { setZoneSky(); },
  go() { $('center').textContent = 'GO!'; setTimeout(() => { if ($('center').textContent === 'GO!') $('center').textContent = ''; }, 900); },
  later(fn: () => void, ms: number) { return setTimeout(fn, ms); },
});
