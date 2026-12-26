// Game state: one serializable object, plus helpers that change it and announce the change on the bus.
import { bus } from './events.js';
import { api } from './api.js';
import { CLOTHES, JOBS } from '../world/data.js';

export const SAVE_VERSION = 1;

export function newState() {
  return {
    v: SAVE_VERSION,
    profile: { username: '', charName: '', avatar: '😀', neighborhood: 'family', home: 'home_family' },
    look: { skin: 0xf1c7a5, hair: 'short', hairColor: 0x4a2f1b, eyeColor: 0x3b2a1a, face: 'smile',
      top: 'top_tee_coral', bottom: 'bot_jeans', shoes: 'shoes_white', hat: null, glasses: null, bag: null, necklace: null },
    outfits: [],
    wardrobe: CLOTHES.filter((c) => c.starter).map((c) => c.id),
    money: 150,
    bank: { checking: 100, savings: 0, transit: 10, vip: false, history: [] },
    level: 1, xp: 0,
    needs: { hunger: 80, energy: 90, fun: 70 },
    inventory: { sandwich: 1 },
    pos: null,
    time: { minutes: 8 * 60 },              // total game minutes since day 1, 00:00 (day 1 is a Sunday)
    jobs: { hired: [], shifts: {}, lastShiftDay: {} },
    study: { points: 0, lessons: 0, booksRead: [] },
    pets: [], activePet: null,
    vehicles: [], activeVehicle: null,
    quests: { tutorial: 0, daily: null, claimed: {} },
    stats: { walked: 0, photos: 0, talks: 0, bus: 0, shifts: 0, bought: 0 },
    discovered: {},
    news: [],
    photos: [],
    friends: [],
    city: { projects: {}, suggestions: 0 },
    fair: { lastPrizeDay: -1, prizes: [] },
    events: { attended: {} },
    tutorialDone: false,
    settings: { lang: 'he', quality: 'high', help: true },
  };
}

export const S = { state: newState(), dirty: false };
export const st = () => S.state;

export function loadInto(data) {
  const base = newState();
  // shallow-merge each top-level section so newer fields get defaults
  const merged = { ...base, ...data };
  for (const k of Object.keys(base)) {
    if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && data?.[k] && typeof data[k] === 'object') merged[k] = { ...base[k], ...data[k] };
  }
  // free items that were added after this save was made
  if (Array.isArray(merged.wardrobe)) { const have = new Set(merged.wardrobe); for (const id of base.wardrobe) if (!have.has(id)) merged.wardrobe.push(id); }
  S.state = merged;
}

export function markDirty() { S.dirty = true; }

let saving = false, frozen = false;
export function freeze() { frozen = true; }   // another tab plays now: this one must not write over it
export async function saveNow(reason = 'auto') {
  if (!api?.session || saving || frozen) return false;
  saving = true;
  try {
    await api.save(S.state);
    S.dirty = false;
    bus.emit('saved', reason);
    return true;
  } catch (e) {
    bus.emit('saveFailed', e.message);
    return false;
  } finally { saving = false; }
}
setInterval(() => { if (S.dirty) saveNow('auto'); }, 20000);
window.addEventListener('beforeunload', () => { if (S.dirty && api?.session) saveNow('unload'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.dirty) saveNow('hidden'); });
// Live updates: every open tab and every signed-in player gets a new version as soon as it is published.
// Dev: Vite reloads open pages itself, so save right before. Built game: poll the server's build id, save, then reload.
if (import.meta.hot) import.meta.hot.on('vite:beforeFullReload', () => { if (api?.session) saveNow('update'); });
if (!import.meta.env?.DEV) {
  let seen = null;
  setInterval(async () => {
    try {
      const v = (await (await fetch('/api/health', { cache: 'no-store' })).json()).version;
      if (seen && v && v !== seen) { bus.emit('updating'); if (api?.session) await saveNow('update'); setTimeout(() => location.reload(), 1500); }
      seen = seen || v;
    } catch { /* offline */ }
  }, 30000);
}

// ---- economy ----
export function earn(amount, label, toBank = false) {
  const s = st();
  amount = Math.round(amount);
  if (toBank) s.bank.checking += amount; else s.money += amount;
  s.bank.history.unshift({ t: s.time.minutes, a: amount, label, acc: toBank ? 'bank' : 'cash' });
  s.bank.history.length = Math.min(s.bank.history.length, 60);
  markDirty();
  bus.emit('money', { amount, label });
}
// pays with cash first, then debit card (checking)
// staff discount: 20% off in the shop you work at, while its own panel is open
let shop = null;
export const setShop = (id) => { shop = id; };
export const getShop = () => shop;
export const staffOff = () => !!shop && JOBS[st().jobs?.current]?.place === shop;
// what the mayor decided with the residents (game/mayor.js): 'bus' free rides, 'sale' 15% off in the shops, 'pay' 25% more for a shift
export const cityRule = (id) => (st().city?.policy?.[id] || 0) > st().time.minutes;
export const saleNow = () => !!shop && cityRule('sale');
// everything in the shops abroad costs more (game/regions.js sets the level of the place)
let away = 1; export const setAway = (k) => { away = k; }; export const awayLevel = () => away;
export const priceNow = (n) => (n > 0 && shop && away !== 1 ? Math.max(1, Math.round(n * away)) : n > 0 && (staffOff() || saleNow()) ? Math.max(1, Math.round(n * (staffOff() ? 0.8 : 0.85))) : n);
export function pay(amount, label) {
  const s = st();
  amount = priceNow(amount);
  if (s.bank.vip) amount = Math.max(0, Math.round(amount * 0.9));
  if (s.money + s.bank.checking < amount) return false;
  const fromCash = Math.min(s.money, amount);
  s.money -= fromCash;
  s.bank.checking -= amount - fromCash;
  s.bank.history.unshift({ t: s.time.minutes, a: -amount, label, acc: fromCash === amount ? 'cash' : 'card' });
  s.bank.history.length = Math.min(s.bank.history.length, 60);
  s.stats.bought++;
  markDirty();
  bus.emit('money', { amount: -amount, label });
  bus.emit('purchase', { amount, label });
  return true;
}
export const canAfford = (amount) => st().money + st().bank.checking >= amount;

// ---- progression ----
export const xpForLevel = (lvl) => 100 + (lvl - 1) * 60;
export function addXP(n) {
  const s = st();
  s.xp += Math.round(n);
  let leveled = false;
  while (s.xp >= xpForLevel(s.level)) { s.xp -= xpForLevel(s.level); s.level++; leveled = true; }
  markDirty();
  bus.emit('xp', n);
  if (leveled) { earn(25 * s.level, 'level_up'); bus.emit('levelUp', s.level); }
}
export function changeNeeds({ hunger = 0, energy = 0, fun = 0 }) {
  const n = st().needs;
  n.hunger = clamp(n.hunger + hunger); n.energy = clamp(n.energy + energy); n.fun = clamp(n.fun + fun);
  markDirty();
  bus.emit('needs');
}
export function addItem(id, count = 1) { const inv = st().inventory; inv[id] = (inv[id] || 0) + count; if (inv[id] <= 0) delete inv[id]; markDirty(); bus.emit('inventory'); }
export function addNews(item) {
  const s = st();
  if (item.key && s.news.some((n) => n.key === item.key)) return;
  s.news.unshift({ ...item, t: s.time.minutes });
  s.news.length = Math.min(s.news.length, 40);
  markDirty();
  bus.emit('news', item);
}
const clamp = (v) => Math.max(0, Math.min(100, v));
