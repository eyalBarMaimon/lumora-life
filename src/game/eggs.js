// Egg care: eggs need warmth, cleaning and love. Needs drop over game time; care actions refill them and push the
// hatching forward. The more care an egg gets, the faster it hatches, the better the odds of a rare animal (or a
// shiny one) and the stronger the new pet's bond with you.
import { st, markDirty, addXP, addNews } from '../core/state.js';
import { bus } from '../core/events.js';
import { eggById, EGG_CARE, petById, PET_HOME } from '../world/data.js';

export const MAX_EGGS = 3, MAX_PETS = 8;
const RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

function homeBonus() {
  const own = st().petHome?.owned || [];
  let warm = 1, speed = 1;
  for (const id of own) { const f = PET_HOME.find((x) => x.id === id); if (f?.eggWarm) warm = Math.min(warm, f.eggWarm); if (f?.eggSpeed) speed = Math.max(speed, f.eggSpeed); }
  return { warm, speed };
}
export function addEgg(typeId) {
  const s = st(); s.eggs = s.eggs || [];
  const egg = { id: 'e' + Date.now() + Math.floor(Math.random() * 99), type: typeId, laid: s.time.minutes, last: s.time.minutes, warmth: 70, clean: 80, love: 50, progress: 0, care: 0, cds: {} };
  s.eggs.push(egg); markDirty(); bus.emit('eggsChanged');
  return egg;
}
export const eggQuality = (e) => (e.warmth + e.clean + e.love) / 300;
// 0..1: how much care the egg got relative to what it needs
export const careScore = (e) => Math.min(1, e.care / Math.max(6, eggById[e.type].hours * 0.55));
export const careStage = (e) => (e.progress >= 100 ? 'ready' : e.progress >= 75 ? 'wiggle' : e.progress >= 40 ? 'warm' : 'new');

export function tickEggs() {
  const s = st(); if (!s.eggs?.length) return;
  const now = s.time.minutes; const hb = homeBonus();
  for (const e of s.eggs) {
    const dtH = Math.max(0, Math.min(48, (now - (e.last ?? now)) / 60)); e.last = now;
    if (!dtH || e.progress >= 100) continue;
    const def = eggById[e.type];
    e.warmth = Math.max(0, e.warmth - 9 * hb.warm * dtH);
    e.clean = Math.max(0, e.clean - 5 * dtH);
    e.love = Math.max(0, e.love - 7 * dtH);
    const q = Math.min(e.warmth, e.clean, e.love) <= 0 ? 0.12 : 0.25 + 0.75 * eggQuality(e);
    e.progress = Math.min(100, e.progress + (100 / def.hours) * q * hb.speed * dtH);
    if (e.progress >= 100 && !e.notified) { e.notified = true; bus.emit('eggReady', e); }
  }
  markDirty();
}

export function careEgg(e, actionId) {
  const s = st(); const a = EGG_CARE.find((x) => x.id === actionId); const def = eggById[e.type];
  if (e.progress >= 100) return { ok: false, msg: 'egg_ready_tap' };
  const now = s.time.minutes;
  const left = (e.cds[actionId] || 0) + a.cd - now;
  if (left > 0) return { ok: false, msg: 'egg_wait', n: Math.ceil(left) };
  e.cds[actionId] = now;
  if (a.stat === 'turn') { e.warmth = Math.min(100, e.warmth + 5); e.love = Math.min(100, e.love + 8); }
  else e[a.stat] = Math.min(100, e[a.stat] + a.amount);
  // every care action is worth ~1.5 hours of hatching (2.5 for turning), more when the egg is happy
  const hoursWorth = (a.stat === 'turn' ? 2.5 : 1.5) * (0.6 + 0.6 * eggQuality(e)) * homeBonus().speed;
  e.progress = Math.min(100, e.progress + (100 / def.hours) * hoursWorth);
  e.care++; addXP(2); markDirty();
  if (e.progress >= 100 && !e.notified) { e.notified = true; bus.emit('eggReady', e); }
  bus.emit('eggCare', { egg: e, action: actionId });
  return { ok: true };
}
export function useEggItem(e, item) {
  if (item.egg === 'warm') e.warmth = 100;
  if (item.egg === 'boost') e.progress = Math.min(100, e.progress + 10);
  e.care++; markDirty();
  if (e.progress >= 100 && !e.notified) { e.notified = true; bus.emit('eggReady', e); }
}

// picks the species: care makes the rarer animals in the egg's pool more likely
export function rollHatch(e) {
  const def = eggById[e.type]; const cs = careScore(e);
  const base = Math.min(...def.pool.map(([sp]) => RANK[petById[sp].rarity]));
  const weighted = def.pool.map(([sp, w]) => [sp, Math.max(w, RANK[petById[sp].rarity] > base ? 1.5 : 0) * (1 + (RANK[petById[sp].rarity] - base) * cs * 1.6)]).filter(([, w]) => w > 0);
  const sum = weighted.reduce((a, [, w]) => a + w, 0);
  let r = Math.random() * sum, pick = weighted[0][0];
  for (const [sp, w] of weighted) { if ((r -= w) <= 0) { pick = sp; break; } }
  const shiny = Math.random() < 0.02 + cs * 0.1;
  return { type: pick, shiny, bond: Math.round(10 + cs * 40), cs };
}
export function hatchEgg(e, roll, name) {
  const s = st();
  s.eggs = s.eggs.filter((x) => x !== e);
  const def = petById[roll.type];
  const pet = { id: 'p' + Date.now(), type: roll.type, name: (name || def.name[s.settings.lang] || def.name.en).slice(0, 12), born: s.time.minutes, friendship: roll.bond, hunger: 90, tricks: [], wear: {},
    shiny: roll.shiny, fromEgg: e.type, personality: ['playful', 'calm', 'curious', 'brave'][Math.floor(Math.random() * 4)] };
  s.pets.push(pet);
  if (!s.activePet) s.activePet = pet.id;
  addXP(30 + RANK[def.rarity] * 25);
  addNews({ key: 'hatch' + pet.id, icon: '🐣', title: { en: `${s.profile.charName}'s egg hatched: a ${roll.shiny ? 'shiny ' : ''}${def.name.en}!`, he: `הביצה של ${s.profile.charName} בקעה: ${def.name.he}${roll.shiny ? ' נוצץ/ת' : ''}!` } });
  markDirty(); bus.emit('eggsChanged'); bus.emit('petsChanged');
  return pet;
}
