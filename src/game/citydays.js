// The special days of Lumora: the mayor's ceremonies, the film shooting days and the premieres. Everything is decided by the day number.
import { st } from '../core/state.js';
const tx = (en, he) => ({ en, he });

// new corners of the city. Each one is covered until the mayor cuts the ribbon, and then stays for good
export const CORNERS = [
  { id: 'butterfly', x: 100, z: 84, icon: 'butterfly', ic: '🦋', color: 0xff7ab8, name: tx('Butterfly Garden', 'גן הפרפרים'), act: tx('Watch the butterflies', 'להתבונן בפרפרים'), done: tx('A blue butterfly landed on your hand!', 'פרפר כחול נחת לך על היד!'), needs: { fun: 10, energy: 4 } },
  { id: 'well', x: -80, z: 102, icon: 'star', ic: '🌟', color: 0x5aa9ff, name: tx('Wishing Well', 'באר המשאלות'), act: tx('Make a wish', 'להביע משאלה'), done: tx('Your coin sparkled. The wish is on its way!', 'המטבע נצנץ. המשאלה בדרך!'), needs: { fun: 10 } },
  { id: 'music', x: 138, z: 58, icon: 'music', ic: '🎵', color: 0xffb52e, name: tx('Musical Corner', 'הפינה המוזיקלית'), act: tx('Play the giant xylophone', 'לנגן בקסילופון הענק'), done: tx('What a lovely tune!', 'איזו מנגינה יפה!'), needs: { fun: 12 }, tune: true },
  { id: 'books', x: -104, z: 22, icon: 'book', ic: '📚', color: 0x3fae5a, name: tx('Street Library', 'ספריית הרחוב'), act: tx('Read a short story', 'לקרוא סיפור קצר'), done: tx('A great story! You feel a little wiser', 'סיפור נהדר! הרגשת קצת חכמה יותר'), needs: { fun: 8, energy: 4 }, xp: 8 },
  { id: 'chess', x: -182, z: 0, icon: 'grid', ic: '♟️', color: 0x8a6bff, name: tx('Giant Chess', 'שחמט ענק'), act: tx('Move a giant piece', 'להזיז כלי ענק'), done: tx('Clever move!', 'מהלך חכם!'), needs: { fun: 10 }, xp: 5 },
  { id: 'telescope', x: 58, z: -152, icon: 'sparkle', ic: '🔭', color: 0x4b5bd6, name: tx('Star Lookout', 'מצפה הכוכבים'), act: tx('Look through the telescope', 'להביט בטלסקופ'), done: tx('You found the constellation of the fox!', 'מצאת את קבוצת הכוכבים של השועל!'), needs: { fun: 12 } },
  { id: 'pets', x: -160, z: 58, icon: 'paw', ic: '🐾', color: 0xff8a3d, name: tx('Pet Corner', 'פינת החיות'), act: tx('Give water to the pets', 'לתת מים לחיות'), done: tx('Happy tails are wagging!', 'הזנבות מכשכשים משמחה!'), needs: { fun: 10 } },
  { id: 'statue', x: 80, z: -84, icon: 'trophy', ic: '🏆', color: 0xffc93c, name: tx('The Golden Friends', 'פסל החברים'), act: tx('Rub the statue for luck', 'ללטף את הפסל למזל'), done: tx('Good luck is coming your way', 'המזל בדרך אליך'), needs: { fun: 8 } },
];
export const cornerById = Object.fromEntries(CORNERS.map((c) => [c.id, c]));
export const CEREMONY = { from: 15, to: 18 };
export const city = () => { const s = st(); s.city ||= { projects: {}, suggestions: 0 }; s.city.corners ||= {}; s.city.ribbons ||= []; return s.city; };
export const nextCorner = () => CORNERS.find((c) => !city().corners[c.id]) || null;
// every second day; when all corners are open the mayor honours a citizen or plants a tree instead
export function ceremonyOn(day) {
  if (day % 2) return null; const s = city(); if (s.last?.day === day) return s.last; const c = nextCorner(); if (c) return { day, kind: 'ribbon', id: c.id };
  const spot = CORNERS[(day / 2) % CORNERS.length]; return { day, kind: day % 4 ? 'medal' : 'tree', id: spot.id };
}
export const ceremonyName = (e) => { const c = cornerById[e.id]; return e.kind === 'ribbon' ? tx(`Opening of the ${c.name.en}`, `פתיחת ${c.name.he}`) : e.kind === 'medal' ? tx('A medal for a good neighbour', 'מדליה לשכן טוב') : tx('The mayor plants a tree', 'ראש העיר נוטע עץ'); };

// ---------- films: a new one every four days. Two shooting days in a row, and exactly ten days after the second one the gala premiere ----------
export const SHOOT = { from: 10, to: 17 }, PREMIERE = { from: 19, to: 23, x: 138, z: 22 };
export const MADE_IDS = ['agent', 'ducks', 'summer'], WAIT = 10;
export const premiereOf = (k) => k * 4 + 2 + WAIT;   // round k is filmed on days 4k + 1 and 4k + 2
const cycle = (day) => Math.floor((day - 1) / 4);
export const movies = (day) => { const s = st(), m = s.movies ||= { out: [], roles: {} }; if (m.start === undefined && day) m.start = cycle(day); m.out ||= []; m.when ||= {}; m.roles ||= {}; m.acted ||= 0; m.posed ||= 0; return m; };
export function filmDay(day) {
  const m = movies(day), of = (k) => MADE_IDS[(((k - m.start) % 3) + 3) % 3], d = day % 4; if (d === 1 || d === 2) return { day, kind: 'shoot', id: of(cycle(day)), part: d - 1 };
  if (d) return null; const k = (day - 2 - WAIT) / 4, id = of(k); if (k < m.start || (k < m.start + 3 && m.out.includes(id) && m.when[id] !== day)) return null; return { day, kind: 'premiere', id };
}
// films whose premiere has passed; also when the player slept through it
export function release(day, hour) { const m = movies(day), fresh = []; for (let k = m.start; k <= cycle(day) && k < m.start + 3; k++) { const p = premiereOf(k), id = MADE_IDS[(k - m.start) % 3]; if ((day > p || (day === p && hour >= PREMIERE.from)) && !m.out.includes(id)) { m.out.push(id); m.when[id] = p; fresh.push(id); } } return fresh; }
