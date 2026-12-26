// The mayor of Lumora: every second day at 15:00 a ceremony. A red ribbon in front of a new corner of the city, a medal or a tree; the player can hold the scissors.
import * as THREE from 'three';
import { st, markDirty, addXP, changeNeeds, earn, addNews } from '../core/state.js';
import { clock } from '../core/time.js';
import { bus } from '../core/events.js';
import { L } from '../core/i18n.js';
import { h, toast, ui, icon, openPanel, closePanel } from '../ui/dom.js';
import { CORNERS, cornerById, CEREMONY, city, ceremonyOn, ceremonyName } from './citydays.js';
import { BUILD, RADIUS, cover, ribbon, scissors, podium, balloonArch } from '../world/corners3d.js';
import { createSite, settle, bestSide } from '../world/site.js';
import { PROPS } from '../world/props.js';
import { groundAt } from '../world/terrain.js';
import { disposeTree, basic } from '../world/mats.js';
import * as F from '../world/furniture.js';
import { createSongs } from '../core/songs.js';
import { tone } from './work.js';
import { openWonder } from '../ui/wonders.js';
const PI = Math.PI, tx = (en, he) => ({ en, he }), T = (en, he) => L({ en, he });
export const MAYOR = { skin: 0xe0a47a, hair: 'short', hairColor: 0xf4f0e8, eyeColor: 0x3b2a1a, face: 'smile', top: 'top_jacket_white', bottom: 'bot_pants_black', shoes: 'shoes_black', hat: null, glasses: 'glasses_round', bag: null, necklace: null, coat: null };
const pose = (s, o = {}) => ({ s, ...o }), TALK = [pose([0, 0, 0, 0, -0.9, 0.05, -1.2, -0.15, 0.3, 0.05]), pose([0, 0, 0, 0, -0.5, -0.8, -1.3, -1.1, 0.5, 0.45]), pose([0, 0, 0, 0, 0, -1.5, -0.2, -0.3, 0.05, 0.6])], CUT = pose([0, 0, 0, 0, -1.15, -1.15, -0.45, -0.45, -0.12, -0.12], { sx: 0.06, hx: 0.12 }), CLAP = (t) => pose([0, 0, 0.05, 0.05, -1.35, -1.35, -0.7, -0.7, Math.sin(t * 13) * 0.16 - 0.05, Math.sin(t * 13) * 0.16 - 0.05]), CHEER = (t) => pose([0, 0, 0.1, 0.1, -2.8, -2.8, -0.2, -0.2, 0.3 + Math.sin(t * 9) * 0.14, 0.3 - Math.sin(t * 9) * 0.14], { y: Math.abs(Math.sin(t * 6)) * 0.1 });

export function createCeremonies({ scene, player, cam, colliders, zones }) {
  const built = {}, sound = () => st().settings.sound !== false, note = (...a) => { if (sound()) tone(...a); }; let ev = null, t = 0;
  const side = {}; const ryOf = (c) => (side[c.id] ??= bestSide(c.x, c.z, colliders.filter((q) => !q.corner)));
  // ---------- the corners themselves ----------
  function stand(c, open) {
    drop(c.id); const g = new THREE.Group(), y = groundAt(c.x, c.z, 1), ry = ryOf(c), ticks = []; g.position.set(c.x, y, c.z); g.rotation.y = ry; if (open) BUILD[c.id](g, (f) => ticks.push(f)); else g.add(cover(c)); settle(g, ticks); scene.add(g); const cols = []; const r = open ? RADIUS[c.id] : 3.7; if (r) cols.push({ x: c.x, z: c.z, r, corner: true }); colliders.push(...cols);
    let zone = null; if (open) { const zr = Math.max(r + 1.5, 2.2), b = r + 1.1; zone = { kind: 'stall', id: 'corner_' + c.id, active: true, x: c.x + Math.sin(ry) * b, z: c.z + Math.cos(ry) * b, r: zr * 0.75, label: c.act, act: () => use(c) }; zones.push(zone); }
    built[c.id] = { g, ticks, cols, zone, open, c };
  }
  function drop(id) { const b = built[id]; if (!b) return; for (const q of b.cols) colliders.splice(colliders.indexOf(q), 1); if (b.zone) zones.splice(zones.indexOf(b.zone), 1); scene.remove(b.g); disposeTree(b.g); delete built[id]; }
  // every corner is a little scene of its own (ui/wonders.js); the good feeling comes when it was played to the end
  function use(c) { openWonder(c.id, (won) => { if (won) enjoyed(c); }); }
  function enjoyed(c) {
    const s = city(), day = clock().day; s.used ||= {}; const first = s.used[c.id] !== day;
    toast(L(c.done), 'good', 3500); if (!first) return; s.used[c.id] = day; changeNeeds(c.needs); if (c.xp) addXP(c.xp); markDirty();
  }
  function sync() { const s = city(), next = CORNERS.find((c) => !s.corners[c.id]); for (const c of CORNERS) { const want = !!s.corners[c.id] || (ev?.def.id === c.id && ev.unveiled), show = want || c === next; if (!show) drop(c.id); else if (!built[c.id] || built[c.id].open !== want) stand(c, want); } }

  // ---------- one ceremony ----------
  const LINES = { ribbon: (c, n) => [tx(`Dear residents, ${n}, welcome!`, `תושבים יקרים, ${n}, ברוכים הבאים!`), tx('Our city grows because we build it together.', 'העיר שלנו גדלה כי אנחנו בונים אותה ביחד.'), tx(`Today we open: ${c.name.en}!`, `היום אנחנו פותחים את ${c.name.he}!`)], medal: (c, n) => [tx('Dear residents, good to see you all!', 'תושבים יקרים, איזה כיף לראות את כולכם!'), tx('A city is made of people who help each other.', 'עיר טובה בנויה מאנשים שעוזרים זה לזה.'), tx(`Today the medal goes to ${n}!`, `המדליה היום הולכת אל ${n}!`)], tree: () => [tx('Dear residents, a tree is a gift to the future.', 'תושבים יקרים, עץ הוא מתנה לעתיד.'), tx('Every leaf gives us clean air and shade.', 'כל עלה נותן לנו אוויר נקי וצל.'), tx('Who will water it with me?', 'מי ישקה אותו איתי?')] };
  const INVITE = { ribbon: tx('Cut the ribbon with the mayor', 'לגזור את הסרט עם ראש העיר'), medal: tx('Receive the medal', 'לקבל את המדליה'), tree: tx('Water the new tree', 'להשקות את העץ החדש') };
  function open(def) {
    const c = cornerById[def.id], ry = ryOf(c), site = createSite({ scene, colliders, zones, x: c.x, z: c.z, ry }), rb = def.kind === 'ribbon', cols = [c.color, 0xffffff, 0xffd34e, 0x7c5cff];
    const e = { def, c, site, phase: 'wait', pt: 0, line: 0, joined: false, songs: createSongs(() => (sound() ? 0.5 : 0)) }; const deco = new THREE.Group(); F.P(deco, F.BX(2.2, 0.03, 9), 0xc4121f, 0, 0.05, 8.6); for (const s of [-1, 1]) F.P(deco, F.BX(0.1, 0.035, 9), 0xffc93c, s * 1.05, 0.055, 8.6); deco.add(balloonArch(3.7, cols)); deco.children.at(-1).position.z = 5.2; const pd = podium(); pd.position.set(-2.7, 0, 6.4); deco.add(pd); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { F.P(deco, F.CY(0.05, 0.05, 0.95, 8), 0xffc93c, s * 1.5, 0.48, 8.4 + i * 1.8); F.P(deco, F.SP(0.09, 10), 0xffc93c, s * 1.5, 1.0, 8.4 + i * 1.8); if (i < 2) F.P(deco, F.CY(0.03, 0.03, 1.8, 6), 0xc4121f, s * 1.5, 0.82, 9.3 + i * 1.8, 0, PI / 2); }
    settle(deco); site.add(deco); if (rb) { e.rib = ribbon(4.6); site.add(e.rib.g, 0, 6.6); e.sc = scissors(); e.sc.scale.setScalar(1.35); } if (def.kind === 'tree') { e.tree = PROPS.tree({}); e.tree.scale.setScalar(0.28); site.add(e.tree, 2.6, 6.4); }
    e.mayor = site.person(MAYOR, -2.7, 5.7, 0); e.mayor.pose = (q) => pose([0, 0, 0, 0, 0, -2.6, -0.1, -0.3, 0.05, 0.25 + Math.sin(q * 5) * 0.25]); const sash = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.03, 6, 26).scale(0.74, 1.12, 0.72), basic(0x3f7bff)); sash.position.set(0, 1.02, 0.03); sash.rotation.z = 0.62; e.mayor.c.root.add(sash);
    e.photo = site.person({ hat: 'hat_cap_black', bag: null }, 3.3, 9.6, Math.atan2(-3.3, -3.4)); e.photo.pose = pose([-0.2, 0.1, 0.3, 0.1, -1.55, -1.55, -1.35, -1.35, -0.1, -0.1], { hx: 0.08 }); const camB = new THREE.Group(); F.P(camB, F.RB(0.26, 0.18, 0.14, 0.03), 0x2b2b3a, 0, 0, 0); F.P(camB, F.CY(0.07, 0.08, 0.12, 14), 0x15151c, 0, 0, 0.12, 0, PI / 2); camB.position.set(0, 1.5, 0.4); e.photo.c.root.add(camB); e.flash = new THREE.PointLight(0xffffff, 0, 14, 1.4); e.flash.position.set(0, 1.7, 0.7); e.photo.c.root.add(e.flash);
    const list = []; for (let b = 8.2; b < 15; b += 1.15) for (let a = -7; a <= 7; a += 1.1) if (Math.abs(a) > 2 && Math.hypot(a - 3.3, b - 9.6) > 1.2 && Math.random() < 0.8) list.push([a + (Math.random() - 0.5) * 0.4, b + (Math.random() - 0.5) * 0.4]); for (const s of [-1, 1]) for (let b = 5.6; b < 8; b += 1.1) list.push([s * 5.6, b], [s * 6.7, b + 0.4]); e.crowd = site.crowd(site.spots(list, [0, 5.4]).slice(0, 70)); e.people = e.crowd.mesh.geometry.instanceCount;
    e.zone = site.zone(0, 8.6, 2.6, INVITE[def.kind], () => join(e)); e.zone.active = false; site.circ(-2.7, 6.4, 0.7); ev = e; sync(); return e;
  }
  const go = (e, p) => { e.phase = p; e.pt = 0; };
  function join(e) { if (e.phase !== 'invite') return; e.joined = true; e.zone.active = false; act(e); }
  function act(e) { go(e, 'act'); e.mayor.pose = null; e.n = 3; const { site } = e; site.walkTo(e.mayor, e.def.kind === 'ribbon' ? 0.55 : 0.8, 5.75, 2.4, () => { e.mayor.r = 0; }); if (e.joined) { const [x, z] = site.world(-0.55, 5.75); player.setVehicle?.(null); player.teleport(x, z, site.root.rotation.y); e.lock = [x, z]; cam.yaw = site.root.rotation.y + 0.35; cam.pitch = 0.16; cam.targetDist = 6.4; } }
  function moment(e) {
    go(e, 'party'); const { site, def, c } = e; e.crowd.joy = 1; site.confetti(9); e.songs.start(); e.songs.cheer(1.3, 5); [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => note(f, i > 5 ? 0.7 : 0.16, 'square', 0.07), i * 130)); e.mayor.pose = CLAP; if (def.kind === 'ribbon') { e.unveiled = true; lift(c); } if (e.joined) { player.pose = null; e.cheer = true; if (def.kind === 'tree') e.grow = 0; reward(e); }
    site.say(e.mayor, def.kind === 'ribbon' ? tx(`${c.name.en} is open!`, `${c.name.he} נפתח!`) : def.kind === 'medal' ? tx('Well deserved!', 'מגיע לך!') : tx('Grow tall, little tree!', 'שתגדל גבוה, עץ קטן!'), 6); finish(def, e.joined);
  }
  // the cover flies up and shows what is under it
  function lift(c) { const b = built[c.id]; if (b && !b.open) { const g = b.g; for (const q of b.cols) colliders.splice(colliders.indexOf(q), 1); delete built[c.id]; const y0 = g.position.y; let k = 0; ev.site.tick((_, dt) => { if (k > 1) return; k += dt / 1.6; g.position.y = y0 + k * k * 14; g.scale.setScalar(Math.max(0.01, 1 - k * 0.75)); g.rotation.y += dt * 2; if (k > 1) { scene.remove(g); disposeTree(g); } }); } sync(); }
  function reward(e) { const s = city(), n = st().profile?.charName || ''; s.ribbons.push({ day: e.def.day, id: e.def.id, kind: e.def.kind }); if (s.ribbons.length > 60) s.ribbons.shift(); addXP(30); changeNeeds({ fun: 18 }); earn(e.def.kind === 'medal' ? 60 : 40, L(ceremonyName(e.def))); bus.emit('ceremony', e.def); markDirty(); setTimeout(() => newspaper(e, n), 5200); }
  function newspaper(e, n) { if (!ev || ev !== e) return; const c = e.c, k = e.def.kind; openPanel({ title: T('The Lumora Times', 'עיתון לומורה'), icon: 'news', body: h('div', { class: 'cd-paper' }, h('small', {}, T(`Day ${e.def.day} · special edition`, `יום ${e.def.day} · מהדורה מיוחדת`)), h('h3', {}, k === 'ribbon' ? T(`${n} and the mayor opened the ${c.name.en}`, `${n} וראש העיר פתחו את ${c.name.he}`) : k === 'medal' ? T(`${n} received the good neighbour medal`, `${n} עם מדליית השכן הטוב`) : T(`${n} watered the new city tree`, `${n} והעץ החדש של העיר`)), h('div', { class: 'cd-pic', style: { '--c': '#' + c.color.toString(16).padStart(6, '0') } }, icon(k === 'ribbon' ? c.icon : k === 'medal' ? 'trophy' : 'leaf')), h('p', {}, T(`Dozens of residents came and clapped. "I am proud of our city", said the mayor.`, 'עשרות תושבים הגיעו ומחאו כפיים. "אני גאה בעיר שלנו", אמר ראש העיר.')), h('button', { class: 'btn primary', onclick: closePanel }, T('Keep the page', 'לשמור את הדף'))) }); }
  function finish(def, joined) {
    const s = city(), c = cornerById[def.id]; if (s.last?.day === def.day && s.last.done) return; s.last = { ...def, done: true, joined: !!joined }; if (def.kind === 'ribbon') { s.corners[c.id] = def.day; addNews({ key: 'corner' + c.id, icon: c.ic, mayor: true, title: tx(`The mayor opened the ${c.name.en}!`, `ראש העיר פתח את ${c.name.he}!`), body: tx('The ribbon was cut and the new corner is open to everyone, all day long.', 'הסרט נגזר והפינה החדשה פתוחה לכולם, כל היום.') }); }
    markDirty(); sync();
  }
  function close() { if (!ev) return; const e = ev; ev = null; if (player.pose && e.joined) player.pose = null; e.songs.dispose(); e.site.dispose(); sync(); }

  // ---------- the clock ----------
  function hour(c) {
    const today = ceremonyOn(c.day), s = city(); if (s.plan && s.plan.day < c.day && !(s.last?.day === s.plan.day)) { finish(s.plan, false); } if (ev && ev.def.day !== c.day) close(); if (!today || today.done) { if (ev && c.hour >= CEREMONY.to + 1) close(); return; }
    s.plan = { day: today.day, kind: today.kind, id: today.id }; const name = ceremonyName(today); if (c.hour >= 8 && c.hour < CEREMONY.to) addNews({ key: 'cer' + c.day, icon: '🎀', mayor: true, title: tx(`Today at 15:00: ${name.en}`, `היום ב־15:00: ${name.he}`), body: tx('The mayor invites everybody. Look for the ribbon on the map; you can cut it together.', 'ראש העיר מזמין את כולם. מחפשים את הסרט במפה, ואפשר לגזור אותו יחד איתו.') });
    if (c.hour >= CEREMONY.from - 1 && c.hour < CEREMONY.to && !ev) { open(today); if (c.hour >= CEREMONY.from) toast(T(`The mayor's ceremony is starting: ${name.en}. It is marked on the map`, `הטקס של ראש העיר מתחיל: ${name.he}. הוא מסומן במפה`), 'good', 6000); } else if (c.hour === CEREMONY.from && ev) toast(T(`The mayor's ceremony is starting: ${name.en}. It is marked on the map`, `הטקס של ראש העיר מתחיל: ${name.he}. הוא מסומן במפה`), 'good', 6000);
    if (c.hour >= CEREMONY.to) { if (ev && ev.phase !== 'party') { ev.phase === 'wait' ? (finish(today, false), close()) : null; } else if (!ev) finish(today, false); }
  }
  const self = {
    get event() { return ev; }, built, sync, hour, close, open: (d) => { close(); return open(d); }, force: (p) => { if (ev) go(ev, p); },
    // for the map: today's ceremony and the open corners
    marks() { const s = city(), c = clock(), d = ceremonyOn(c.day), out = CORNERS.filter((q) => s.corners[q.id]).map((q) => ({ x: q.x, z: q.z, name: q.name, icon: q.icon, color: '#' + q.color.toString(16).padStart(6, '0') })); if (d && !d.done && c.hour >= 8) { const q = cornerById[d.id], to = ev ? [ev.zone.x, ev.zone.z] : [q.x, q.z]; out.push({ x: to[0], z: to[1], to, live: !!ev && c.hour >= CEREMONY.from, name: ceremonyName(d), icon: 'gift', color: '#e5232f', now: true }); } return out; },
    update(dt, hidden) {
      t += dt; for (const b of Object.values(built)) { const d = Math.hypot(player.pos.x - b.c.x, player.pos.z - b.c.z); b.g.visible = !hidden && d < 170; if (b.g.visible && d < 70) { for (const f of b.ticks) f(t); if (b.play !== undefined && b.play < 3) { b.play += dt; b.g.userData.play?.(b.play); } } }
      const e = ev; if (!e) return; const d = e.site.update(dt, t, player, hidden), c = clock(), { site } = e; e.pt += dt; e.flash.intensity = Math.max(0, e.flash.intensity - dt * 90); if (hidden) { if (e.lock) { e.lock = null; player.pose = null; } return; }
      const started = c.hour >= CEREMONY.from && c.hour < 24;
      if (e.phase === 'wait') { if (started && (d < 26 || c.hour + c.minute / 60 > CEREMONY.to - 0.6)) { go(e, 'speech'); e.line = 0; e.songs.start(); e.songs.cheer(0.6, 2); } }
      else if (e.phase === 'speech') { const lines = LINES[e.def.kind](e.c, st().profile?.charName || T('friends', 'חברים')); if (e.pt > e.line * 4.6 + 0.6 && e.line < lines.length) { site.say(e.mayor, lines[e.line], 4.4); e.mayor.pose = TALK[e.line % 3]; e.line++; if (e.line === 3) e.crowd.joy = 0.7; } else if (e.pt > lines.length * 4.6 + 0.6) { go(e, 'invite'); e.zone.active = true; site.say(e.mayor, e.def.kind === 'ribbon' ? tx('Who will cut the ribbon with me?', 'מי רוצה לגזור איתי את הסרט?') : INVITE[e.def.kind], 7); e.mayor.pose = TALK[2]; } }
      else if (e.phase === 'invite') { if (e.pt > 25) { e.zone.active = false; act(e); } else if (e.mayor.talk <= 0) site.say(e.mayor, tx('Come up to the red carpet!', 'בואו אל השטיח האדום!'), 5); }
      else if (e.phase === 'act') {
        if (e.lock) { player.pos.x = e.lock[0]; player.pos.z = e.lock[1]; player.rot = site.root.rotation.y; player.pose = e.def.kind === 'medal' ? null : CUT; } if (e.pt > 1.6) e.mayor.pose = CUT; if (e.sc && !e.sc.parent && e.pt > 1.6) { site.add(e.sc, 0, 6.35, 0, 1.12); e.sc.rotation.set(PI / 2 - 0.15, 0, 0); } if (e.sc?.parent) e.sc.userData.open(e.n > 0 ? 0.75 + Math.sin(t * 6) * 0.25 : Math.max(0, 1 - (e.pt - 5.2) * 4));
        const n = 3 - Math.floor((e.pt - 2.2) / 1); if (e.pt > 2.2 && n < e.n + (e.cd ? 0 : 1) && n > 0) { e.n = n; e.cd = true; site.say(e.mayor, String(n) + '…', 1.1); note(440, 0.14, 'triangle', 0.2); } if (e.pt > 5.2) e.n = 0; if (e.rib && e.pt > 5.4) e.rib.set(Math.min(1, (e.pt - 5.4) / 0.9)); if (e.def.kind === 'medal' && e.joined && e.pt > 4 && !e.medal) { const m = e.medal = new THREE.Group(); F.P(m, F.CY(0.12, 0.12, 0.03, 24), 0xffc93c, 0, 0, 0, 0, PI / 2); F.P(m, F.BX(0.05, 0.4, 0.012), 0x3f7bff, -0.07, 0.24, -0.02, 0, 0, 0.3); F.P(m, F.BX(0.05, 0.4, 0.012), 0x3f7bff, 0.07, 0.24, -0.02, 0, 0, -0.3); m.position.set(0, 0.98, 0.27); player.char.root.add(m); } if (e.pt > 5.7) { e.flash.intensity = 24; moment(e); }
      } else if (e.phase === 'party') { if (e.rib && e.pt < 1.2) e.rib.set(Math.min(1, 0.33 + e.pt)); if (e.sc?.parent && e.pt > 1.5) e.sc.removeFromParent(); if (e.cheer) { if (e.pt < 4.6) { player.pose = CHEER(t); if (e.lock) { player.pos.x = e.lock[0]; player.pos.z = e.lock[1]; } } else { player.pose = null; e.lock = null; e.cheer = false; } } if (e.pt < 9 && Math.floor(e.pt * 1.4) !== e.fl) { e.fl = Math.floor(e.pt * 1.4); e.flash.intensity = 24; } if (e.tree) { e.grow = Math.min(1, (e.grow ?? 0) + dt / 4); e.tree.scale.setScalar(0.28 + e.grow * 0.6); } e.crowd.joy = Math.max(0.35, 1 - e.pt / 30); if (e.pt > 40 && d > 24 || e.pt > 90) { if (e.medal) { e.medal.removeFromParent(); disposeTree(e.medal); } close(); } }
    },
  };
  sync(); hour(clock()); return self;
}
