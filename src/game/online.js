// Other real players: everybody who is in the same place is on the screen, with a name, clothes and a car, and you can talk, dance and meet.
import { buildCharacter } from '../world/character.js';
import { buildVehicleMesh } from '../world/vehicles.js';
import { VEHICLES, placeById, doorOf } from '../world/data.js';
import { REGIONS } from '../world/regions/index.js';
import { textTexture, disposeTree } from '../world/mats.js';
import { isCachedGeo } from '../world/furniture.js';
import * as THREE from 'three';
import { bus } from '../core/events.js';
import { st, markDirty, changeNeeds, addXP } from '../core/state.js';
import { L } from '../core/i18n.js';
import { h, icon, ui, toast, openPanel, closePanel, panelOpen } from '../ui/dom.js';

const T = (en, he) => L({ en, he }), RETRY = [2, 5, 10, 20, 40], WAIT = 90;
const QUICK = [['Hi!', 'היי!'], ['Want to play together?', 'רוצים לשחק יחד?'], ['Follow me!', 'בואו אחריי!'], ['Nice outfit!', 'איזה בגדים יפים!'], ['Let’s dance!', 'בואו לרקוד!'], ['See you later!', 'נתראה אחר כך!']];
export function createOnline({ scene, api, player, ctx, where }) {
  const people = new Map(), log = []; let state = 'off', who = [], count = 0, ctl = null, tries = 0, stopped = false, lastSent = '', sendT = 0, beatT = 0, busy = false, near = null, view = null, world = null;
  const on = () => st().settings.online !== false && api?.mode === 'cloud' && !!api.session;
  const post = (p, b) => fetch('/api/live/' + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + api.session.token }, body: JSON.stringify(b) });

  // ---------- the people ----------
  const tag = (text, o, w) => { const tex = textTexture(text, { w: 512, h: 96, radius: 48, ...o }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.scale.set(w, (w * 96) / 512, 1); s.renderOrder = 9; s.userData.tex = tex; return s; };
  const dropTag = (q, k) => { const s = q[k]; if (!s) return; s.removeFromParent(); s.userData.tex.dispose(); s.material.dispose(); q[k] = null; };
  function come(d) {
    let q = people.get(d.id); if (q) { q.look = d.look; try { q.c?.setLook(d.look); } catch { /* clothes of a newer version */ } return; }
    q = { id: d.id, look: d.look, lvl: d.lvl, s: d.s, x: d.s[0], y: d.s[1], z: d.s[2], r: d.s[3], walk: 0, bubble: null, bubT: 0, v: null, vid: '' }; people.set(d.id, q);
  }
  function dress(q) {
    try { q.c = buildCharacter(q.look); } catch { try { q.c = buildCharacter({}); } catch { return; } }
    q.g = new THREE.Group(); q.g.add(q.c.root); scene.add(q.g); q.c.root.position.set(0, 0, 0); q.name = tag(q.id, { bg: '#2fbf7a', fg: '#ffffff' }, 1.7); q.name.position.y = 2.25; q.g.add(q.name); q.g.position.set(q.x, q.y, q.z);
  }
  function undress(q) { dropTag(q, 'name'); dropTag(q, 'bubble'); if (q.g) { scene.remove(q.g); disposeTree(q.g, isCachedGeo); q.g = q.c = q.v = null; q.vid = ''; } }
  function go(id) { const q = people.get(id); if (!q) return; undress(q); people.delete(id); }
  const clear = () => { for (const id of [...people.keys()]) go(id); };
  function drive(q, c) {
    if (q.vid === c) return; q.vid = c; if (q.v) { q.g.remove(q.v); disposeTree(q.v, isCachedGeo); q.v = null; } if (!c) return; const [id, col] = c.split(':'), v = VEHICLES.find((k) => k.id === id); if (!v) return;
    try { const m = buildVehicleMesh(v, Number(col) || 0xff5c7a); q.v = new THREE.Group(); q.v.add(m); const car = v.kind === 'car' || v.kind === 'sport'; q.v.scale.setScalar(car ? 1 : 0.72); m.position.set(v.model === 'convertible' ? -0.42 : 0, 0, v.model === 'convertible' ? 0.5 : 0); q.g.add(q.v); q.seat = v.kind === 'kick' ? 1.08 : car ? (v.model === 'convertible' ? 0.98 : 0.34) : 1.02; q.kick = v.kind === 'kick'; } catch { q.v = null; }
  }
  function speak(id, text) { log.push([id, text]); if (log.length > 40) log.shift(); view?.(); const q = people.get(id); if (!q?.g) return; dropTag(q, 'bubble'); q.bubble = tag(text, { bg: '#ffffff', fg: '#3b2d6b', w: 768, h: 128 }, 3.2); q.bubble.scale.set(3.2, 0.53, 1); q.bubble.position.y = 2.72; q.g.add(q.bubble); q.bubT = 6; }

  // ---------- the line to the server ----------
  function news(o) {
    if (o.hi) { state = 'on'; tries = 0; me(true); paint(); }
    if (o.in) come(o.in); if (o.out) go(o.out); if (o.m) for (const [id, ...s] of o.m) { const q = people.get(id); if (q) q.s = s; }
    if (o.n !== undefined) { count = o.n; who = o.who; paint(); view?.(); } if (o.say) { speak(o.say[0], o.say[1]); if (!view) toast(`${o.say[0]}: ${o.say[1]}`, 'info', 3500); }
    if (o.do) asked(o.do[0], o.do[1], o); if (o.bye) { stopped = true; }
  }
  async function connect() {
    if (busy || !on()) return; busy = true; ctl = new AbortController(); const mine = ctl;
    try {
      const hp = await (await fetch('/api/health')).json().catch(() => ({})); if (!hp.live) { state = 'old'; paint(); throw new Error('old'); }
      const r = await fetch('/api/live/stream', { headers: { Authorization: 'Bearer ' + api.session.token }, signal: mine.signal }); if (!r.ok) throw new Error('closed');
      const rd = r.body.getReader(), dec = new TextDecoder(); let rest = '';
      for (;;) { const { value, done } = await rd.read(); if (done) break; rest += dec.decode(value, { stream: true }); const l = rest.split('\n'); rest = l.pop(); for (const q of l) if (q) { let o = null; try { o = JSON.parse(q); } catch { continue; } news(o); } }
    } catch { /* the connection closed: try again in a while */ }
    busy = false; clear(); count = 0; who = []; if (state === 'on') state = 'off'; paint(); if (!stopped && on()) setTimeout(connect, (state === 'old' ? WAIT : RETRY[Math.min(tries++, 4)]) * 1000);
  }
  function me(look) {
    if (state !== 'on') return; const w = where(), v = player.vehicle, d = { w: w || '', x: player.pos.x, y: player.char.root.position.y, z: player.pos.z, r: Math.atan2(Math.sin(player.rot), Math.cos(player.rot)), a: player.seat ? (player.seat.lie ? 'lie' : 'sit') : player.dancing ? 'dance' : player.mode, v: player.seat ? player.seat.seatY ?? 0.5 : player.speedNow, c: v && !player.seat ? `${v.id}:${Number(st().vehicles.find((k) => k.id === v.id)?.color) || 0}` : '' };
    const k = JSON.stringify([d.w, d.x.toFixed(1), d.y.toFixed(1), d.z.toFixed(1), d.r.toFixed(1), d.a, d.c]); if (k === lastSent && !look && beatT < 5) return; lastSent = k; beatT = 0; if (look) { d.look = st().look; d.lvl = st().level; }
    post('me', d).then((r) => { if (r.status === 409) ctl?.abort(); }).catch(() => {});
  }
  const offLook = bus.on('look', () => me(true)); void offLook;
  setInterval(() => { if (state === 'on' && document.hidden) { beatT = 9; me(); } }, 8000);

  // ---------- together ----------
  const placeName = (w) => { if (!w) return T('In a private place', 'במקום פרטי'); if (w === 'city') return T('Lumora city', 'העיר לומורה'); if (w.startsWith('in:')) { const p = placeById[w.slice(3).split(/[@#]/)[0]]; return p ? L(p.name) : T('Inside a building', 'בתוך מבנה'); } const r = REGIONS[w.split(':')[0]]; return r ? L(r.name) : T('Far away', 'רחוק מכאן'); };
  function join(id) {
    const w = who.find((q) => q.id === id)?.w, here = where(); if (player.seat?.lock || ctx.regions?.riding) return toast(T('Not in the middle of a ride', 'לא באמצע נסיעה'), 'info');
    if (w && w === here) { const q = people.get(id); if (!q) return; closePanel(); ctx.setRiding?.(false); player.teleport(q.s[0] + Math.sin(q.s[3]) * 1.7, q.s[2] + Math.cos(q.s[3]) * 1.7, q.s[3] + Math.PI, q.s[1] + 0.3); return toast(T(`You are next to ${id}`, `הגעת אל ${id}`), 'good'); }
    if (here === 'city' && w?.startsWith('in:') && placeById[w.slice(3).split(/[@#]/)[0]]) { const p = placeById[w.slice(3).split(/[@#]/)[0]]; if (!p.region) { const d = doorOf(p); closePanel(); player.teleport(d.x + Math.sin(d.rot) * 2.5, d.z + Math.cos(d.rot) * 2.5, d.rot + Math.PI); return toast(T(`${id} is inside. Go in!`, `${id} בפנים. אפשר להיכנס!`), 'good'); } }
    toast(w === 'city' ? T(`${id} is in the city. Go there first`, `${id} בעיר. קודם צריך להגיע לשם`) : T(`${id} is here: ${placeName(w)}. You have to travel there`, `${id} נמצא במקום: ${placeName(w)}. צריך לנסוע או לטוס לשם`), 'info', 5000);
  }
  async function act(id, a, good) { try { const r = await post('do', { to: id, act: a }); if (!r.ok) throw new Error('no'); if (good) toast(good, 'good'); return true; } catch { toast(T('They are not here any more', 'כבר לא כאן'), 'info'); return false; } }
  const friend = (id) => st().friends.some((f) => f.username.toLowerCase() === id.toLowerCase()), addFriend = (id) => { if (friend(id)) return; st().friends.push({ username: id, level: who.find((q) => q.id === id)?.lvl || 1 }); markDirty(); bus.emit('friendAdded'); addXP(15); };
  const prompt = (text, yes, f) => { const el = h('div', { class: 'on-ask', role: 'alertdialog' }, h('p', {}, text), h('div', {}, h('button', { class: 'btn small primary', 'data-yes': 1, onclick: () => { el.remove(); f(); } }, yes), h('button', { class: 'btn small', onclick: () => el.remove() }, T('Not now', 'לא עכשיו')))); document.querySelector('.on-ask')?.remove(); ui().append(el); setTimeout(() => el.remove(), 15000); };
  function asked(id, a) {
    const q = people.get(id); if (q?.c && (a === 'wave' || a === 'hug' || a === 'cheer')) q.c.wave = 2;
    if (a === 'wave') { toast(T(`${id} waves to you!`, `נפנוף שלום מ־${id}!`), 'good'); player.char.wave = 1; changeNeeds({ fun: 2 }); } if (a === 'hug') { toast(T(`A hug from ${id}`, `חיבוק מ־${id}`), 'good'); changeNeeds({ fun: 5 }); } if (a === 'cheer') toast(T(`${id} cheers for you!`, `${id} – מחיאות כפיים בשבילך!`), 'good');
    if (a === 'dance') prompt(T(`${id} invites you to dance`, `הזמנה לרקוד מ־${id}`), T('Dance!', 'לרקוד!'), () => { ctx.dance?.(); changeNeeds({ fun: 6 }); });
    if (a === 'invite') prompt(T(`${id} invites you to come over`, `${id} – הזמנה לבוא ולהיפגש`), T('Go there', 'להגיע'), () => join(id));
    if (a === 'friend') prompt(T(`${id} wants to be your friend`, `בקשת חברות מ־${id}`), T('Yes, friends!', 'כן, חברים!'), () => { addFriend(id); act(id, 'friendyes', T('You are friends now', 'עכשיו אתם חברים')); });
    if (a === 'friendyes') { addFriend(id); toast(T(`${id} said yes: you are friends!`, `${id} – הבקשה אושרה, אתם חברים!`), 'good', 4500); }
  }
  async function say(text) { text = String(text || '').trim(); if (!text) return; if (state !== 'on') return toast(T('Not connected right now', 'אין חיבור כרגע'), 'bad'); const r = await post('say', { text }).then((x) => x.json().then((d) => ({ ok: x.ok, ...d }))).catch(() => ({})); if (!r.ok) return toast(r.error === 'slow_down' ? T('A little slower, please', 'קצת יותר לאט, בבקשה') : T('It was not sent', 'ההודעה לא נשלחה'), 'bad'); log.push([api.session.username, r.text]); if (log.length > 40) log.shift(); player.char.wave = 0.5; view?.(); }
  function person(id) {
    const f = friend(id), same = people.has(id), b = (ic, t, fn, k) => h('button', { class: 'btn', 'data-do': k, onclick: fn }, icon(ic), t);
    openPanel({ title: id, icon: 'user', body: h('div', { class: 'on-person' }, h('p', { class: 'hint' }, `${T('Level', 'רמה')} ${who.find((q) => q.id === id)?.lvl || 1} · ${placeName(who.find((q) => q.id === id)?.w)}`), h('div', { class: 'on-acts' }, b('hand', T('Wave', 'לנופף לשלום'), () => { player.char.wave = 1.2; act(id, 'wave', T('You waved', 'נופפת לשלום')); }, 'wave'), same ? b('heart', T('Hug', 'חיבוק'), () => { act(id, 'hug', T('A big hug!', 'חיבוק גדול!')); closePanel(); }, 'hug') : null, same ? b('dance', T('Dance together', 'לרקוד יחד'), () => { act(id, 'dance', T('Invitation sent', 'ההזמנה נשלחה')); closePanel(); ctx.dance?.(); }, 'dance') : null, b('pin', T('Go to them', 'להגיע לשם'), () => join(id), 'join'), b('send', T('Invite to come here', 'להזמין לכאן'), () => act(id, 'invite', T('Invitation sent', 'ההזמנה נשלחה')), 'invite'), f ? null : b('addUser', T('Ask to be friends', 'בקשת חברות'), () => act(id, 'friend', T('Request sent', 'הבקשה נשלחה')), 'friend'), b('chat', T('Chat', 'צ׳אט'), () => open(), 'chat'), b('ban', T('Block', 'לחסום'), async () => { await api.block(id).catch(() => {}); go(id); closePanel(); toast(T('Blocked. You will not see each other', 'נחסם. לא תראו זה את זה'), 'good'); }, 'block'))) });
  }
  function open() {
    const list = h('div', { class: 'on-list' }), chat = h('div', { class: 'on-log' }), inp = h('input', { maxlength: 120, placeholder: T('Say something to the people around you', 'לכתוב לשחקנים שלידך'), 'data-say': 1, onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') { say(inp.value); inp.value = ''; } } });
    const draw = () => {
      list.replaceChildren(...(state === 'on' ? (who.length ? who.map((q) => h('button', { class: 'on-row', 'data-person': q.id, onclick: () => person(q.id) }, h('i', { class: people.has(q.id) ? 'here' : '' }), h('b', {}, q.id), friend(q.id) ? icon('heart') : null, h('span', {}, placeName(q.w)))) : [h('p', { class: 'hint' }, T('Nobody else is playing right now. Tell your friends to come!', 'אין כרגע עוד שחקנים מחוברים. אפשר לקרוא לחברים לבוא!'))]) : [h('p', { class: 'hint' }, st().settings.online === false ? T('Online play is off.', 'המשחק אונליין כבוי.') : state === 'old' ? T('The game server does not support online play yet.', 'שרת המשחק עדיין לא תומך במשחק אונליין.') : T('Connecting…', 'מתחברים…'))]));
      chat.replaceChildren(...log.slice(-20).map(([a, t]) => h('p', { class: a === api.session?.username ? 'me' : '' }, h('b', {}, a + ': '), t))); chat.scrollTop = 9e9;
    };
    view = () => { if (!list.isConnected) { view = null; return; } draw(); };
    openPanel({ title: T('Players online', 'שחקנים אונליין'), icon: 'users', wide: true, onClose: () => { view = null; }, body: h('div', { class: 'on-body' }, h('label', { class: 'on-sw' }, h('input', { type: 'checkbox', checked: st().settings.online !== false, 'data-online': 1, onchange: (e) => { st().settings.online = e.target.checked; markDirty(); if (e.target.checked) { stopped = false; tries = 0; connect(); } else { ctl?.abort(); } setTimeout(draw, 300); } }), h('span', {}, T('Play with other players', 'לשחק עם שחקנים אחרים'))), list, h('h4', {}, T('Chat around you', 'צ׳אט עם מי שלידך')), chat, h('div', { class: 'on-quick' }, QUICK.map(([en, he]) => h('button', { onclick: () => say(T(en, he)) }, T(en, he)))), h('div', { class: 'row nowrap' }, inp, h('button', { class: 'btn small primary', 'data-send': 1, onclick: () => { say(inp.value); inp.value = ''; } }, icon('send'))), h('p', { class: 'privacy small' }, icon('lock'), ' ', T('Never share your full name, address, phone or school. Numbers and links are hidden.', 'לא מוסרים שם מלא, כתובת, טלפון או בית ספר. מספרים וקישורים מוסתרים.'))) });
    draw(); view = () => { if (list.isConnected) draw(); else view = null; };
  }
  const pill = h('button', { class: 'on-pill', title: T('Players online', 'שחקנים אונליין'), onclick: open }, h('i', {}), h('span', {})), chip = h('button', { class: 'on-near', onclick: () => near && person(near) }, icon('chat'), h('span', {})); ui().append(pill, chip);
  function paint() { pill.classList.toggle('on', state === 'on'); pill.lastChild.textContent = state === 'on' ? T(`${count} online`, count === 1 ? 'אונליין' : `${count} אונליין`) : T('Offline', 'לא מחובר'); pill.style.display = api?.mode === 'cloud' && state !== 'old' ? '' : 'none'; }
  paint(); setTimeout(connect, 1500);

  // ---------- every frame ----------
  const P0 = new THREE.Vector3();
  function update(dt) {
    sendT += dt; beatT += dt; const w = where(); if (w !== world) { world = w; me(); } if (sendT > 0.2) { sendT = 0; me(); } let best = 3.4, bid = null, shown = 0; P0.copy(player.pos);
    for (const q of people.values()) {
      const [x, y, z, r, a, v, c] = q.s, far = Math.hypot(x - P0.x, z - P0.z), vis = far < 130 && shown < 40; if (!vis) { if (q.g) q.g.visible = false; q.x = x; q.y = y; q.z = z; continue; } shown++; if (!q.c) dress(q); if (!q.c) continue; q.g.visible = true;
      const jump = Math.hypot(x - q.x, z - q.z) > 14, k = jump ? 1 : 1 - Math.exp(-dt * 7), ox = q.x, oz = q.z; q.x += (x - q.x) * k; q.y += (y - q.y) * k; q.z += (z - q.z) * k; let d = r - q.r; d = Math.atan2(Math.sin(d), Math.cos(d)); q.r += d * (jump ? 1 : 1 - Math.exp(-dt * 9)); q.walk += ((jump ? 0 : Math.hypot(q.x - ox, q.z - oz) / Math.max(dt, 0.001)) - q.walk) * Math.min(1, dt * 8);
      q.g.position.set(q.x, q.y, q.z); q.c.root.rotation.y = q.r; drive(q, c || ''); if (q.v) q.v.rotation.y = q.r; if (far < 70) q.c.animate(dt, q.v ? 0 : a === 'sit' || a === 'lie' ? 0 : q.walk / 3.2, q.v ? (q.kick ? 'ground' : 'drive') : ['sit', 'lie', 'dance', 'swim', 'dive', 'air', 'wade'].includes(a) ? a : 'ground', { seatY: q.v ? q.seat : a === 'sit' ? v : 0.5, vy: 0 });
      if (q.bubble && (q.bubT -= dt) <= 0) dropTag(q, 'bubble'); if (far < best) { best = far; bid = q.id; }
    }
    if (panelOpen()) bid = null; if (bid !== near) { near = bid; chip.classList.toggle('show', !!near); if (near) chip.lastChild.textContent = T(`Talk to ${near}`, `לדבר עם ${near}`); }
  }
  return { update, open, person, say, act, join, people, get state() { return state; }, get count() { return count; }, get who() { return who; }, stop: () => { stopped = true; ctl?.abort(); } };
}
