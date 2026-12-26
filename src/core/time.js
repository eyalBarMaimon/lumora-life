// Game clock: 1 real second = 1 game minute (60 s = 1 hour, 24 min = 1 day).
// Day 1 is a Sunday. A year has 4 seasons of 7 days each.
import { st, markDirty } from './state.js';
import { bus } from './events.js';
import { t } from './i18n.js';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function clock(minutes = st().time.minutes) {
  const m = Math.floor(minutes);
  const day = Math.floor(m / 1440) + 1;
  const hour = Math.floor((m % 1440) / 60);
  const minute = m % 60;
  const weekday = (day - 1) % 7;
  const season = Math.floor(((day - 1) % 28) / 7);
  const year = Math.floor((day - 1) / 28) + 1;
  const dayOfSeason = ((day - 1) % 7) + 1;
  return { day, hour, minute, weekday, season, year, dayOfSeason, frac: (m % 1440) / 1440, total: m };
}
export const fmtTime = (c) => `${String(c.hour).padStart(2, '0')}:${String(c.minute).padStart(2, '0')}`;

function hash(n) { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// Weather for a given day: deterministic so every system agrees
export function weatherFor(day) {
  const season = Math.floor(((day - 1) % 28) / 7);
  const r = hash(day);
  const table = [
    [['sunny', 0.5], ['cloudy', 0.3], ['rain', 0.2]],
    [['sunny', 0.75], ['cloudy', 0.17], ['storm', 0.08]],
    [['cloudy', 0.4], ['rain', 0.35], ['sunny', 0.25]],
    [['rain', 0.35], ['snow', 0.3], ['cloudy', 0.25], ['storm', 0.1]],
  ][season];
  let acc = 0;
  for (const [w, p] of table) { acc += p; if (r <= acc) return w; }
  return table[0][0];
}
export function temperature(c = clock()) {
  const base = [18, 29, 19, 9][c.season];
  const daily = -Math.cos(((c.hour + c.minute / 60 - 3) / 24) * Math.PI * 2) * 5;
  const w = weatherFor(c.day);
  const adj = w === 'rain' || w === 'storm' ? -3 : w === 'snow' ? -9 : w === 'sunny' ? 2 : 0;
  return Math.round(base + daily + adj + (hash(c.day * 3) - 0.5) * 4);
}

// days until a season starts (0 = it is now)
export const daysToSeason = (season, c = clock()) => (c.season === season ? 0 : ((season * 7 - ((c.day - 1) % 28)) + 28) % 28);
export function isOpen(place, c = clock()) {
  if (place.season != null && c.season !== place.season) return false;   // some places open for one season only
  if (!place.hours) return true;
  const [o, cl] = place.hours;
  if (o === 0 && cl === 24) return true;
  return c.hour >= o && c.hour < cl;
}

let last = null;
let speed = 1; // minutes per real second (can be raised briefly while sleeping)
export function setTimeSpeed(s) { speed = s; }
export function tickTime(dt) {
  const s = st();
  s.time.minutes += dt * speed;
  const c = clock();
  if (!last || last.hour !== c.hour) { bus.emit('hour', c); markDirty(); }
  if (!last || last.day !== c.day) bus.emit('day', c);
  if (!last || last.minute !== c.minute) bus.emit('minute', c);
  last = c;
}
// frames are capped, so on a slow computer a fast-forward can fall short: finish it exactly, hour by hour
export function catchUp(goal) {
  speed = 1;
  while (goal - st().time.minutes > 0.01) tickTime(Math.min(30, goal - st().time.minutes));
}
// "Open only in winter · opens in 5 days"
export const seasonText = (p, c = clock()) => { const n = daysToSeason(p.season, c), a = t('season_only', { s: t('season_' + SEASONS[p.season]) }); return n ? `${a} · ${n === 1 ? t('season_tmr') : t('season_in', { n })}` : a; };
