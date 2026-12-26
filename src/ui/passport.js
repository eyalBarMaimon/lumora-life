// The passport: a real little book with your picture, your details, a machine-readable line and a stamp from every country you visited.
import { st, markDirty } from '../core/state.js';
import { L, getLang } from '../core/i18n.js';
import { clock } from '../core/time.js';
import { portrait } from '../world/character.js';
import { REGIONS } from '../world/regions/index.js';
import { h, icon } from './dom.js';
import { ICONS } from './icons.js';
const T = (en, he) => L({ en, he });
const hash = (s) => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0; return a; };
const day2 = (d) => String(d).padStart(2, '0');
// game days as a date: 28 days in a season, four seasons in a year
const dateOf = (d) => { const n = Math.max(0, d - 1), s = Math.floor(n / 28) % 4; return `${day2((n % 28) + 1)} ${T(['SPR', 'SUM', 'AUT', 'WIN'][s], ['אביב', 'קיץ', 'סתיו', 'חורף'][s])} ${1 + Math.floor(n / 112)}`; };
let pic = null, picKey = '';
const photo = () => { const s = st(), k = JSON.stringify(s.look); if (k !== picKey) { picKey = k; try { pic = portrait(s.look, '#dfe9ff', 256); } catch { pic = ''; } } return pic; };
export const passportNo = () => { const n = hash(st().profile.charName + (st().profile.home || '')); return `LM${String(n % 9000000 + 1000000)}`; };
export function addStamp(id) { const s = st(); (s.stamps ||= []).push({ id, d: clock().day }); if (s.stamps.length > 60) s.stamps.shift(); markDirty(); }
const landOf = (id) => (id === 'airport' ? { name: { en: 'Lumora', he: 'לומורה' }, icon: 'home', colors: ['#5b3df5', '#ff70c8'] } : REGIONS[id]);
function stampEl(q, i, fresh) {
  const d = landOf(q.id); if (!d) return null; const k = hash(q.id + q.d + i);
  return h('div', { class: `pp-stamp s${k % 3} ${fresh ? 'fresh' : ''}`, style: { '--c': d.colors[0], '--r': `${(k % 37) - 18}deg` } }, icon(ICONS[d.icon] ? d.icon : 'plane'), h('b', {}, L(d.name)), h('small', {}, dateOf(q.d)));
}
// opts: { fresh: place id that is stamped now }
export function passportBook({ fresh = null } = {}) {
  const s = st(), no = passportNo(), nm = s.profile.charName, latin = nm.toUpperCase().replace(/[^A-Z]/g, '') || 'LUMORAN', born = clock().day, mrz1 = `P<LUM${latin}<<LUMORA`.padEnd(36, '<').slice(0, 36), mrz2 = `${no}<4LUM${String(hash(nm) % 900000 + 100000)}<7${day2(s.level || 1)}LIFE`.padEnd(36, '<').slice(0, 36);
  const row = (en, he, v) => h('div', { class: 'pp-f' }, h('small', {}, getLang() === 'he' ? `${he} · ${en}` : en), h('b', {}, v)), list = (s.stamps || []).slice(-11), img = photo();
  const stamps = h('div', { class: 'pp-stamps' }, list.map((q, i) => stampEl(q, i)), list.length ? null : h('p', { class: 'pp-none' }, T('Your first stamp is waiting for you!', 'החותמת הראשונה שלך מחכה!')));
  const el = h('div', { class: 'pp' }, h('div', { class: 'pp-cover' }, h('small', {}, T('CITY OF LUMORA', 'העיר לומורה')), h('i', {}, icon('globe')), h('b', {}, 'PASSPORT'), h('b', {}, 'דרכון'), h('span', { class: 'pp-chip' })),
    h('div', { class: 'pp-page' }, h('div', { class: 'pp-head' }, h('b', {}, T('LUMORA · PASSPORT', 'לומורה · דרכון')), h('span', {}, no)),
      h('div', { class: 'pp-main' }, h('div', { class: 'pp-pic' }, img ? h('img', { src: img, alt: nm }) : icon('smile'), h('i', { class: 'pp-holo' })), h('div', { class: 'pp-info' }, row('Name', 'שם', nm), row('Nationality', 'אזרחות', T('Lumoran', 'לומורית')), row('Home', 'מקום מגורים', T('Lumora', 'לומורה')), row('Level', 'רמה', String(s.level || 1)), row('Issued', 'תאריך הנפקה', dateOf(1)), row('Valid until', 'בתוקף עד', dateOf(born + 1120))), h('img', { class: 'pp-ghost', src: img || undefined, alt: '' })),
      h('div', { class: 'pp-sign' }, h('small', {}, T('Signature', 'חתימה')), h('em', {}, nm)), h('pre', { class: 'pp-mrz', dir: 'ltr' }, `${mrz1}\n${mrz2}`)),
    h('div', { class: 'pp-page pp-visas' }, h('div', { class: 'pp-head' }, h('b', {}, T('VISAS', 'חותמות')), h('span', {}, `${(s.stamps || []).length}`)), stamps));
  return { el, stamp() { if (!fresh) return; addStamp(fresh); stamps.querySelector('.pp-none')?.remove(); stamps.append(stampEl(st().stamps.at(-1), 99, true)); } };
}
