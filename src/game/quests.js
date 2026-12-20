// Quests: interactive tutorial, daily quests, City Hall tasks, the secret story, achievements.
import { bus } from '../core/events.js';
import { st, earn, addXP, markDirty, addNews } from '../core/state.js';
import { clock } from '../core/time.js';

// --- tutorial (stepwise, each completed by a game event) ---
export const TUTORIAL = [
  { id: 'move', ev: 'walk', need: 15, hint: 'joystick', reward: 5 },
  { id: 'home', ev: 'enter', match: (d) => d.place.home, hint: null, reward: 5 },
  { id: 'map', ev: 'mapOpened', hint: 'btnMap', reward: 5 },
  { id: 'nav', ev: 'reachPlace', match: (d) => d.id === 'plaza', hint: 'btnMap', reward: 10 },
  { id: 'board', ev: 'board', hint: null, reward: 5 },
  { id: 'phone', ev: 'phoneOpened', hint: 'btnPhone', reward: 5 },
  { id: 'shop', ev: 'ate', hint: null, reward: 10 },
  { id: 'bank', ev: 'bankOpened', hint: 'btnPhone', reward: 5 },
  { id: 'bus', ev: 'busRide', hint: null, reward: 10 },
  { id: 'quests', ev: 'questsOpened', hint: 'btnQuests', reward: 5 },
  { id: 'city', ev: 'enter', match: (d) => d.place.id === 'cityhall', hint: null, reward: 30 },
];

// --- daily quests ---
export const DAILY_POOL = [
  { id: 'walk', ev: 'walk', goal: 400, reward: 25 },
  { id: 'eat', ev: 'ate', goal: 2, reward: 15 },
  { id: 'talk', ev: 'talk', goal: 3, reward: 20 },
  { id: 'photo', ev: 'photo', goal: 1, reward: 15 },
  { id: 'shift', ev: 'shift', goal: 1, reward: 35 },
  { id: 'bus', ev: 'busRide', goal: 1, reward: 20 },
  { id: 'read', ev: 'read', goal: 1, reward: 15 },
  { id: 'lesson', ev: 'lesson', goal: 1, reward: 20 },
  { id: 'buy', ev: 'purchase', goal: 3, reward: 15 },
  { id: 'pet', ev: 'petPlay', goal: 2, reward: 20, needsPet: true },
];

// --- City Hall tasks ---
export const CITY_TASKS = [
  { id: 'flyers', ev: 'stopVisited', goal: 3, reward: 60, unique: true },
  { id: 'beach', ev: 'litter', goal: 5, reward: 70 },
  { id: 'survey', ev: 'talk', goal: 5, reward: 50 },
];

// --- secret story ---
export const SECRET_STEPS = ['talkCaptain', 'readBook', 'findDen'];

export const ACHIEVEMENTS = [
  { id: 'first_buy', icon: '🛍️', test: (s) => s.stats.bought >= 1 },
  { id: 'first_shift', icon: '💼', test: (s) => s.stats.shifts >= 1 },
  { id: 'level5', icon: '⭐', test: (s) => s.level >= 5 },
  { id: 'rich', icon: '💰', test: (s) => s.money + s.bank.checking + s.bank.savings >= 1000 },
  { id: 'pet', icon: '🐾', test: (s) => s.pets.length >= 1 },
  { id: 'wheels', icon: '🚲', test: (s) => s.vehicles.length >= 1 },
  { id: 'secret', icon: '🦊', test: (s) => !!s.quests.secretDone },
  { id: 'builder', icon: '🏗️', test: (s) => Object.values(s.city.projects).filter((v) => v === true).length >= 1 },
  { id: 'scholar', icon: '🎓', test: (s) => s.study.lessons >= 5 },
  { id: 'explorer', icon: '🧭', test: (s) => Object.keys(s.discovered).length >= 12 },
];

let notify = () => {};
export function initQuests(onNotify) {
  notify = onNotify;
  ensureDaily();
  const evs = new Set([...TUTORIAL.map((x) => x.ev), ...DAILY_POOL.map((x) => x.ev), ...CITY_TASKS.map((x) => x.ev)]);
  for (const ev of evs) bus.on(ev, (d) => handle(ev, d));
  bus.on('day', () => ensureDaily());
  setInterval(checkAchievements, 3000);
}

export function ensureDaily() {
  const s = st(); const day = clock().day;
  if (s.quests.daily?.day === day) return;
  const pool = DAILY_POOL.filter((q) => !q.needsPet || s.pets.length);
  const picks = [];
  let seed = day * 9301;
  while (picks.length < 3) { seed = (seed * 16807) % 2147483647; const q = pool[seed % pool.length]; if (!picks.includes(q.id)) picks.push(q.id); }
  s.quests.daily = { day, list: picks.map((id) => ({ id, progress: 0, done: false })) };
  markDirty();
  bus.emit('questsChanged');
}

function handle(ev, d = {}) {
  const s = st();
  const amount = ev === 'walk' ? d.amount || 0 : 1;
  // tutorial
  if (!s.tutorialDone && !s.quests.tutorialPaused) {
    const step = TUTORIAL[s.quests.tutorial];
    if (step && step.ev === ev && (!step.match || step.match(d))) {
      s.quests.tutProgress = (s.quests.tutProgress || 0) + amount;
      if (s.quests.tutProgress >= (step.need || 1)) {
        s.quests.tutProgress = 0;
        s.quests.tutorial++;
        earn(step.reward, 'quest'); addXP(15);
        if (s.quests.tutorial >= TUTORIAL.length) {
          s.tutorialDone = true;
          if (!s.wardrobe.includes('top_tee_city')) s.wardrobe.push('top_tee_city');
          notify('tutorialDone');
        } else notify('tutorialStep', TUTORIAL[s.quests.tutorial]);
        markDirty(); bus.emit('questsChanged');
      }
    }
  }
  // daily
  for (const q of s.quests.daily?.list || []) {
    const def = DAILY_POOL.find((x) => x.id === q.id);
    if (q.done || def.ev !== ev) continue;
    q.progress = Math.min(def.goal, q.progress + amount);
    if (q.progress >= def.goal) { q.done = true; earn(def.reward, 'daily_quest'); addXP(30); notify('dailyDone', def); }
    markDirty(); bus.emit('questsChanged');
  }
  // city task
  const ct = s.quests.city;
  if (ct && !ct.done) {
    const def = CITY_TASKS.find((x) => x.id === ct.id);
    if (def.ev === ev) {
      if (def.unique) { ct.seen = ct.seen || []; if (ct.seen.includes(d.id)) return; ct.seen.push(d.id); }
      ct.progress = Math.min(def.goal, ct.progress + 1);
      if (ct.progress >= def.goal) { ct.done = true; earn(def.reward, 'city_task'); addXP(50); notify('cityDone', def); s.city.tasksDone = (s.city.tasksDone || 0) + 1; }
      markDirty(); bus.emit('questsChanged');
    }
  }
}

export function advanceSecret(step) {
  const s = st();
  const i = SECRET_STEPS.indexOf(step);
  const cur = s.quests.secret || 0;
  if (i !== cur) return false;
  s.quests.secret = cur + 1;
  if (s.quests.secret >= SECRET_STEPS.length) {
    s.quests.secretDone = true;
    s.pets.push({ id: 'p' + Date.now(), type: 'fox', name: 'Lumi', born: s.time.minutes, friendship: 30, hunger: 80, tricks: [], personality: 'curious' });
    if (!s.activePet) s.activePet = s.pets[s.pets.length - 1].id;
    earn(200, 'secret'); addXP(150);
    addNews({ key: 'fox', icon: '🦊', title: { en: 'A glowing fox was found in Whisper Woods!', he: 'שועל זוהר נמצא ביער הלחישות!' }, body: { en: 'A resident discovered the legendary fox den. The fox chose a new friend!', he: 'תושב/ת גילה את מאורת השועל האגדית. השועל בחר חבר חדש!' } });
    bus.emit('petsChanged');
  }
  markDirty(); bus.emit('questsChanged');
  notify('secretStep', s.quests.secret);
  return true;
}

const got = new Set();
function checkAchievements() {
  const s = st();
  s.achievements = s.achievements || [];
  for (const a of ACHIEVEMENTS) {
    if (!s.achievements.includes(a.id) && a.test(s)) {
      s.achievements.push(a.id);
      if (!got.has(a.id)) { got.add(a.id); notify('achievement', a); addXP(40); }
      markDirty();
    }
  }
}
