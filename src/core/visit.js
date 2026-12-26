// Game time stands still while nobody plays. Whoever comes back later wakes up on the morning after the day they left: left on day 20,
// wakes up on day 21 at seven. A page that only loads again (an update, a refresh, the game moving to another tab) is still the same visit.
import { st, markDirty, changeNeeds } from './state.js';
const KEY = 'lumora-visit', GAP = 10 * 60e3, WAKE = 7 * 60;
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } };
let timer = 0;
export function endVisit() { clearInterval(timer); try { sessionStorage.removeItem(KEY); } catch { /* private window */ } }
export function startVisit(user) { const put = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ user, at: Date.now() })); } catch { /* private window */ } }; put(); clearInterval(timer); timer = setInterval(put, 5000); }
export const sameVisit = (user) => { const v = read(); return !!v && v.user === user && Date.now() - v.at < GAP; };
export const nextMorning = (minutes) => (Math.floor(minutes / 1440) + 1) * 1440 + WAKE;
// called once, before the city is built. true = a new morning began
export function comeBack(user, moved) {
  const s = st(), fresh = !!s.pos && !moved && !sameVisit(user); startVisit(user); if (!fresh) return false;
  const was = s.time.minutes; s.time.minutes = nextMorning(was); changeNeeds({ energy: 100 });
  for (const e of s.eggs || []) if (e.last != null) e.last += s.time.minutes - was;   // nothing got hungry or cold in the meantime
  markDirty(); return true;
}
