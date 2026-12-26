// Home design studio (opened from the home button while you are inside your own home):
// a huge furniture catalog with real 3D photos, wallpapers, floors, lighting, and "my furniture" to move,
// rotate or store what you placed. Everything is saved in s.homeDecor and the home is rebuilt instantly.
import { h, openPanel, setPanelBody, toast, icon } from './dom.js';
import { catalog } from './catalog.js';
import { t, L } from '../core/i18n.js';
import { st, pay, markDirty, addXP } from '../core/state.js';
import { HOME_CATS, HOME_ITEMS, homeItemById, WALL_PATTERNS, WALL_COLORS, FLOOR_KINDS, FLOOR_COLORS, LIGHTS, DESIGN_PRICES, wallTexture, floorTexture } from '../world/homeitems.js';

const tx = (en, he) => L({ en, he });
const W = 26, D = 20, IX = 3000, IZ = 0;
// keep-out areas so furniture never blocks a doorway (front door, room doors, balcony) — matches rooms.js furnishHome
export const HOME_DOORS = [
  { x: 0, z: 9.2, r: 2.3 },            // front door + exit mat
  { x: -6.3, z: -3.0, r: 1.3 },        // bedroom door
  { x: -2.6, z: -4.6, r: 1.25 },       // bathroom door
  { x: -12.2, z: 2.6, r: 2.0 },        // balcony doors
];
const insideRoom = (x, z, w, d) => x - w / 2 > -W / 2 + 0.25 && x + w / 2 < W / 2 - 0.25 && z - d / 2 > -D / 2 + 0.25 && z + d / 2 < D / 2 - 0.25;
const hitsDoor = (x, z, w, d) => HOME_DOORS.some((o) => Math.abs(x - o.x) < w / 2 + o.r && Math.abs(z - o.z) < d / 2 + o.r);
// partition walls in the home (x1, z1, x2, z2)
const WALLS = [[-5, -9.85, -5, -3.0], [-12.85, -3.0, -5, -3.0], [1.0, -9.85, 1.0, -4.6], [-5, -4.6, 1.0, -4.6]];
const hitsWall = (x, z, w, d) => WALLS.some(([x1, z1, x2, z2]) => x + w / 2 > Math.min(x1, x2) - 0.15 && x - w / 2 < Math.max(x1, x2) + 0.15 && z + d / 2 > Math.min(z1, z2) - 0.15 && z - d / 2 < Math.max(z1, z2) + 0.15);
export function spotFree(it, x, z, r) {
  let [w, d] = it.size; if (Math.abs(Math.round(r / (Math.PI / 2))) % 2) [w, d] = [d, w];
  if (it.y) return insideRoom(x, z, 0.5, 0.5);          // ceiling lamps: anywhere inside
  return insideRoom(x, z, w, d) && !hitsDoor(x, z, w, d) && !hitsWall(x, z, w, d);
}
const snap = (v) => Math.round(v * 4) / 4;

export function openHomeDesign(ctx, tab = 'furniture') {
  const s = st(); s.homeDecor = s.homeDecor || {}; const hd = s.homeDecor;
  hd.items = hd.items || []; hd.stash = hd.stash || [];
  const inHome = () => ctx.inOwnHome?.();
  const rebuild = () => { markDirty(); ctx.rebuildHome(); };
  // place an item 1–3 m in front of the player, on a free spot (never in a doorway)
  const placeNear = (id) => {
    const it = homeItemById[id]; if (!it) return false;
    const p = ctx.player(), rot = ctx.playerRot(), lx = p.x - IX, lz = p.z - IZ;
    const reach = 0.9 + Math.max(...it.size) / 2;
    const r = snap(rot / (Math.PI / 4)) * (Math.PI / 4) + Math.PI;
    const cands = [];
    for (const extra of [0, 0.6, 1.2, 2]) for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, Math.PI]) cands.push([lx + Math.sin(rot + da) * (reach + extra), lz + Math.cos(rot + da) * (reach + extra)]);
    for (const [x, z] of cands) { const sx = snap(x), sz = snap(z); if (spotFree(it, sx, sz, r)) { hd.items.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), id, x: sx, z: sz, r }); return true; } }
    return false;
  };
  const brand = { title: t('home_design'), tagline: tx('Furniture, wallpaper, floors and lights — design every corner', 'רהיטים, טפטים, ריצוף ותאורה – מעצבים כל פינה'), icon: 'sofa', colors: ['#b46bff', '#ff7aa2'] };
  const TABS = [['furniture', tx('Furniture', 'רהיטים'), 'sofa'], ['walls', tx('Wallpaper', 'טפטים'), 'palette'], ['floors', tx('Floors', 'ריצוף'), 'grid'], ['lights', tx('Lighting', 'תאורה'), 'bulb'], ['mine', tx('My furniture', 'הרהיטים שלי'), 'home']];
  const go = (tb) => setPanelBody(view(tb));
  const notHome = () => h('div', { class: 'hint', style: { padding: '8px 4px' } }, tx('Go inside your home to place furniture. You can still browse the catalog.', 'כדי להציב רהיטים צריך להיות בתוך הבית שלך. אפשר לדפדף בקטלוג בכל מקום.'));

  function view(tb) {
    if (tb === 'furniture') {
      return catalog({
        brand, tabs: TABS, tab: tb, onTab: go, top: inHome() ? null : notHome(),
        chips: HOME_CATS.map(([id, name]) => [id, L(name)]), chipOf: (it) => it.chip,
        items: HOME_ITEMS.map((it) => ({
          key: it.id, chip: it.cat, name: L(it.name), price: it.price, photo: { kind: 'home', id: it.id },
          sub: L(HOME_CATS.find((c) => c[0] === it.cat)[1]),
          desc: tx('A real 3D piece for your home. It is placed right in front of you — then move, turn or store it in "My furniture".', 'רהיט תלת־ממדי אמיתי לבית. הוא מוצב ממש לפניך – אחר כך אפשר להזיז, לסובב או לאחסן אותו ב"הרהיטים שלי".'),
          buyLabel: tx('Buy & place', 'קנייה והצבה'), disabled: !inHome(),
          onBuy: () => {
            if (!inHome()) { toast(tx('Enter your home first', 'צריך להיכנס הביתה קודם'), 'bad'); return false; }
            if (!pay(it.price, L(it.name))) { toast(t('no_money'), 'bad'); return false; }
            if (!placeNear(it.id)) { hd.stash.push(it.id); toast(tx('No free spot here — it is waiting in "My furniture"', 'אין מקום פנוי כאן – הרהיט מחכה ב"הרהיטים שלי"'), 'info'); }
            else toast(`${L(it.name)} ✨`, 'good');
            addXP(3); rebuild(); return true;
          },
        })),
      });
    }
    if (tb === 'walls' || tb === 'floors') {
      const walls = tb === 'walls';
      const kinds = walls ? WALL_PATTERNS : FLOOR_KINDS, cols = walls ? WALL_COLORS : FLOOR_COLORS;
      const items = [];
      for (const [k, kn] of kinds) cols.forEach((c, i) => {
        const cur = walls ? hd.wall === c && (hd.wallPattern || 'plain') === k : hd.floor === c && (hd.floorKind || 'wood') === k;
        const tex = walls ? wallTexture(c, k) : floorTexture(c, k);
        items.push({ key: `${k}${i}`, chip: k, name: `${L(kn)} #${i + 1}`, price: walls ? DESIGN_PRICES.wall : DESIGN_PRICES.floor, owned: cur, ownedLabel: tx('In use', 'בשימוש'),
          photo: { kind: 'tex', url: tex.image.toDataURL() }, buyLabel: tx('Apply', 'החלה'),
          onBuy: () => {
            if (!pay(walls ? DESIGN_PRICES.wall : DESIGN_PRICES.floor, L(kn))) { toast(t('no_money'), 'bad'); return false; }
            if (walls) { hd.wall = c; hd.wallPattern = k; } else { hd.floor = c; hd.floorKind = k; }
            toast(t('decor_done'), 'good'); rebuild(); setTimeout(() => go(tb), 50); return true;
          } });
      });
      return catalog({ brand, tabs: TABS, tab: tb, onTab: go, chips: kinds.map(([k, n]) => [k, L(n)]), chipOf: (it) => it.chip, items, sort: false });
    }
    if (tb === 'lights') {
      const items = LIGHTS.map(([id, name, col]) => ({ key: id, name: L(name), price: DESIGN_PRICES.light, owned: (hd.light || 'warm') === id, ownedLabel: tx('In use', 'בשימוש'),
        photo: { kind: 'tex', url: glowSwatch(col) }, buyLabel: tx('Switch on', 'הדלקה'),
        onBuy: () => { if (!pay(DESIGN_PRICES.light, L(name))) { toast(t('no_money'), 'bad'); return false; } hd.light = id; rebuild(); setTimeout(() => go(tb), 50); return true; } }));
      return catalog({ brand, tabs: TABS, tab: tb, onTab: go, items, sort: false, search: false });
    }
    // my furniture: placed + stored
    const list = h('div', { class: 'hd-mine' });
    const row = (it, label, btns) => h('div', { class: 'hd-row' }, h('div', { class: 'hd-ph' }, photoOf(it)), h('div', { class: 'hd-name' }, h('b', {}, L(it.name)), h('small', {}, label)), h('div', { class: 'hd-btns' }, btns));
    const btn = (ic, title, fn, cls = '') => h('button', { class: `btn small ${cls}`, title, onclick: () => { fn(); markDirty(); ctx.rebuildHome(); go('mine'); } }, icon(ic), ' ', title);
    if (!hd.items.length && !hd.stash.length) list.append(h('p', { class: 'hint' }, tx('Nothing yet — buy furniture in the catalog and it appears in your home.', 'עדיין אין כלום – קונים רהיטים בקטלוג והם מופיעים בבית.')));
    hd.items.forEach((p) => { const it = homeItemById[p.id]; if (!it) return; list.append(row(it, tx('In your home', 'בבית'), [
      btn('refresh', tx('Turn', 'סיבוב'), () => { const nr = p.r + Math.PI / 4; if (spotFree(it, p.x, p.z, nr)) p.r = nr; else toast(tx('No room to turn it here', 'אין מקום לסובב כאן'), 'bad'); }),
      btn('locate', tx('Bring here', 'הבאה אליי'), () => { if (!inHome()) return toast(tx('Enter your home first', 'צריך להיכנס הביתה קודם'), 'bad'); const i = hd.items.indexOf(p); hd.items.splice(i, 1); if (!placeNear(p.id)) { hd.items.splice(i, 0, p); toast(tx('No free spot here', 'אין מקום פנוי כאן'), 'bad'); } }),
      btn('box', tx('Store', 'אחסון'), () => { hd.items.splice(hd.items.indexOf(p), 1); hd.stash.push(p.id); }),
    ])); });
    hd.stash.forEach((id, i) => { const it = homeItemById[id]; if (!it) return; list.append(row(it, tx('In storage', 'במחסן'), [
      btn('plus', tx('Place', 'הצבה'), () => { if (!inHome()) return toast(tx('Enter your home first', 'צריך להיכנס הביתה קודם'), 'bad'); if (placeNear(id)) hd.stash.splice(i, 1); else toast(tx('No free spot here', 'אין מקום פנוי כאן'), 'bad'); }, 'primary'),
    ])); });
    const reset = h('button', { class: 'btn ghost', onclick: () => { hd.stash.push(...hd.items.map((p) => p.id)); hd.items = []; markDirty(); ctx.rebuildHome(); go('mine'); } }, icon('box'), ' ', tx('Store everything', 'לאחסן הכול'));
    return h('div', { class: 'catalog' }, h('div', { class: 'cat-tabs' }, TABS.map(([id, label, ic]) => h('button', { class: `cat-tab ${id === 'mine' ? 'on' : ''}`, onclick: () => go(id) }, icon(ic), label))),
      inHome() ? null : notHome(), list, hd.items.length ? h('div', { style: { marginTop: '10px' } }, reset) : null);
  }
  openPanel({ title: t('home_design'), icon: 'sofa', wide: true, body: view(tab) });
}
import { photo } from './thumbs.js';
const photoOf = (it) => photo({ kind: 'home', id: it.id });
function glowSwatch(col) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const hex = '#' + col.toString(16).padStart(6, '0');
  const g = x.createRadialGradient(64, 54, 6, 64, 64, 70); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, hex); g.addColorStop(1, '#2b2350');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#ffffffcc'; x.beginPath(); x.arc(64, 50, 16, 0, 7); x.fill(); x.fillRect(56, 64, 16, 14);
  return c.toDataURL();
}
