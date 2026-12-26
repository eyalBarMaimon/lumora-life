// One living game per browser. Every open copy of the city takes more than a gigabyte on the graphics card, so two or three forgotten tabs
// fill it and then everything stops and jumps. The newest tab plays; the older ones save, let go of everything and show a small card.
// A tab that opens in the background waits until somebody looks at it.
import { h, icon } from '../ui/dom.js';
import { L } from './i18n.js';
import { saveNow, freeze } from './state.js';
const KEY = 'lumora-asleep', id = Math.random().toString(36).slice(2), T = (en, he) => L({ en, he });
const ch = typeof BroadcastChannel === 'function' ? new BroadcastChannel('lumora-tab') : null, heard = new Set(); let awake = false, leaving = false;
const say = (k) => ch?.postMessage({ k, id }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hear = (k, ms) => new Promise((r) => { const f = (m) => { if (m === k) { heard.delete(f); r(true); } }; heard.add(f); setTimeout(() => { heard.delete(f); r(false); }, ms); });
const flag = (v) => { try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch { /* private window */ } }, asleep = () => { try { return !!sessionStorage.getItem(KEY); } catch { return false; } };
if (ch) ch.onmessage = async ({ data }) => {
  if (!data || data.id === id) return; for (const f of [...heard]) f(data.k);
  if (!awake || leaving) return; if (data.k === 'who') say('here');
  else if (data.k === 'mine') { leaving = true; say('leaving'); await Promise.race([saveNow('tab'), wait(2500)]); freeze(); say('gone'); flag(true); location.reload(); }
};
const seen = () => (document.hidden ? new Promise((r) => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); }) : Promise.resolve());
// Is somebody playing? A tab that is still building its city is too busy to answer a message, so the browser itself keeps the answer: the
// playing tab holds a lock until it closes. (Where there are no locks, a message with a long wait has to do.)
const locks = navigator.locks, hold = () => { locks?.request('lumora-play', { mode: 'shared' }, () => new Promise(() => {})).catch(() => {}); };
async function taken() { try { if (locks) return (await locks.query()).held.some((l) => l.name === 'lumora-play'); } catch { /* ask instead */ } say('who'); return hear('here', 6000); }
// resolves when this tab is the one that plays
export async function claimTab() {
  if (!ch) return false;
  if (asleep() || document.hidden) {
    let go; const click = new Promise((r) => { go = r; }), card = h('div', { class: 'one-tab', role: 'dialog', 'aria-label': 'Lumora Life' }, h('div', { class: 'one-card' }, icon('home'), h('h2', {}, T('Lumora is open in another tab', 'לומורה פתוחה בלשונית אחרת')), h('p', {}, T('This tab is resting so that the game runs smoothly. Everything is saved.', 'הלשונית הזאת נחה כדי שהמשחק ירוץ חלק. הכול שמור.')), h('button', { class: 'btn primary', onclick: () => go(true) }, T('Play here', 'לשחק כאן'))));
    document.body.append(card);
    // nobody plays any more? then this tab wakes up by itself as soon as it is looked at
    const alone = (async () => { for (;;) { await seen(); if (!(await taken())) return true; await wait(1500); } })();
    await Promise.race([click, alone]); card.remove();
  }
  flag(false); hold(); const l = hear('leaving', 220), g = hear('gone', 3200); say('mine'); const took = await l; if (took) await g; awake = true; return took;   // true = the game moved here from a tab that was playing
}
