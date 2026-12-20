// Lumora Life – entry point. Wires world, player, systems and UI together.
import * as THREE from 'three';
import { initApi, api } from './core/api.js';
import { st, markDirty, earn, addNews, changeNeeds, addXP, saveNow, pay } from './core/state.js';
import { t, L, setLang } from './core/i18n.js';
import { bus } from './core/events.js';
import { clock, tickTime, weatherFor, isOpen, setTimeSpeed } from './core/time.js';
import { buildCity, resolveCollisions } from './world/city.js';
import { createSky } from './world/sky.js';
import { buildInterior } from './world/interior.js';
import { createNPCs } from './world/npcs.js';
import { placeById, doorOf, PLACES, BUS_STOPS, VEHICLES, districtAt, WORLD, BUS_LINES } from './world/data.js';
import { createPlayer, createCamera, createPetFollower, groundAt, input, WALK } from './game/player.js';
import { createNav, nearestStop } from './game/nav.js';
import { initQuests, advanceSecret } from './game/quests.js';
import { runOnboarding } from './ui/onboarding.js';
import { createHUD, openGuide } from './ui/hud.js';
import { openMap, TAXI_FARE } from './ui/map.js';
import { openPhone } from './ui/phone.js';
import { openPlacePanel, openBoard, openStall } from './ui/places.js';
import { h, toast, openPanel, closePanel, panelOpen } from './ui/dom.js';
import { toon, mesh } from './world/mats.js';

const loading = document.getElementById('loading');
const setProgress = (p) => { loading.querySelector('.bar i').style.width = `${p}%`; };

async function boot() {
  setProgress(10);
  await initApi();
  setProgress(30);
  loading.classList.add('hide');
  await runOnboarding();
  loading.classList.remove('hide');
  setProgress(50);
  await new Promise((r) => setTimeout(r, 30));
  startGame();
}

function startGame() {
  const s = st();
  setLang(s.settings.lang || 'he');

  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, s.settings.quality === 'low' ? 1 : 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = s.settings.quality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('game').append(renderer.domElement);
  const scene = new THREE.Scene();
  const city = buildCity(scene);
  setProgress(75);
  const sky = createSky(scene, renderer);
  const npcs = createNPCs(scene);
  const cam = createCamera(renderer);
  const player = createPlayer(scene, s.look);
  const pet = createPetFollower(scene);
  const nav = createNav(scene);
  window.addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

  // litter for the beach clean-up city task
  const litter = [];
  function syncLitter() {
    litter.forEach((l) => scene.remove(l.mesh)); litter.length = 0;
    const ct = s.quests.city;
    if (ct?.id === 'beach' && !ct.done) {
      const left = 5 - ct.progress;
      for (let i = 0; i < left; i++) {
        const x = -180 + i * 85 + (i % 2) * 20, z = WORLD.beachZ + 18 + (i % 3) * 5;
        const m = mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8), toon(0x3ddc97), x, 0.4, z); m.rotation.z = Math.PI / 2;
        scene.add(m); litter.push({ mesh: m, x, z });
      }
    }
  }

  // ---------- position ----------
  const home = placeById[s.profile.home];
  const homeDoor = doorOf(home);
  if (s.pos && !s.pos.inside) { player.pos.set(s.pos.x, 0, s.pos.z); player.rot = s.pos.rot || 0; }
  else { player.pos.set(homeDoor.x + Math.sin(homeDoor.rot) * 3, 0, homeDoor.z + Math.cos(homeDoor.rot) * 3); player.rot = homeDoor.rot; }
  // camera on the street side, looking back at the player and the building
  cam.yaw = player.rot;
  cam.snap(player.pos);

  // ---------- state-driven world ----------
  const applyProjects = () => city.setProjects(Object.fromEntries(Object.entries(s.city.projects).map(([k, v]) => [k, v === true])));
  applyProjects();
  city.setSeason(clock().season);
  const activeVehicleDef = () => { const v = s.vehicles.find((x) => x.id === s.activeVehicle); return v ? { def: VEHICLES.find((d) => d.id === v.id), color: v.color } : null; };
  let riding = false;
  function setRiding(on) {
    const v = activeVehicleDef();
    riding = on && !!v && !interior;
    player.setVehicle(riding ? v.def : null, v?.color);
  }
  const syncPet = () => { const p = s.pets.find((x) => x.id === s.activePet); if (p) { const days = (s.time.minutes - p.born) / 1440; p.stage = days >= 6 ? 'adult' : days >= 2 ? 'young' : 'baby'; } pet.set(p || null); pet.teleport(player.pos); };
  syncPet();
  bus.on('petsChanged', syncPet);
  syncLitter();

  // ---------- interiors ----------
  let interior = null; let interiorPlace = null; let outsidePos = null;
  function enter(place) {
    if (!place.home && !isOpen(place)) { const [o, c] = place.hours; toast(t('closed_msg', { a: o, b: c % 24 }), 'bad'); return; }
    if (place.home && place.id !== s.profile.home) { toast(t('private_home'), 'bad'); return; }
    setRiding(false);
    outsidePos = { x: player.pos.x, z: player.pos.z };
    fade(() => {
      interiorPlace = place;
      interior = buildInterior(scene, place, { home: s.homeDecor });
      player.pos.set(interior.spawn.x, 0, interior.spawn.z); player.rot = interior.spawn.rot;
      cam.yaw = 0; cam.snap(player.pos);
      npcs.setVisible(false);
      discover(place.id);
      bus.emit('enter', { place });
      if (place.home && !s.homeTipShown) { s.homeTipShown = true; toast(t('home_tip'), 'info', 5000); }
    });
  }
  function exitInterior() {
    const place = interiorPlace;
    fade(() => {
      interior.dispose(); interior = null; interiorPlace = null;
      const d = doorOf(place);
      player.pos.set(d.x + Math.sin(d.rot) * 2.5, 0, d.z + Math.cos(d.rot) * 2.5);
      player.rot = d.rot; cam.yaw = d.rot; cam.snap(player.pos);
      pet.teleport(player.pos);
    });
  }
  function rebuildHome() { if (interior && interiorPlace?.home) { const p = { x: player.pos.x, z: player.pos.z }; interior.dispose(); interior = buildInterior(scene, interiorPlace, { home: s.homeDecor }); player.pos.set(p.x, 0, p.z); } }
  const fadeEl = h('div', { class: 'fade' }); document.getElementById('ui').append(fadeEl);
  function fade(mid, ms = 350) {
    fadeEl.classList.add('on');
    setTimeout(() => { mid(); setTimeout(() => fadeEl.classList.remove('on'), 60); }, ms);
  }
  function discover(id) {
    if (s.discovered[id]) return;
    s.discovered[id] = true; markDirty();
    const p = placeById[id];
    if (p) { toast(`🧭 ${t('discovered_place')}: ${p.icon} ${L(p.name)}`, 'good'); addXP(10); }
  }

  // ---------- navigation helpers ----------
  const speeds = () => ({ walk: WALK, vehicle: WALK * (activeVehicleDef()?.def.speed || 2) });
  function navigate(target, mode) {
    if (interior) { toast(t('nav_after_exit')); }
    if (mode === 'car') { if (!s.vehicles.length) mode = 'walk'; else setRiding(true); }
    nav.start(target, mode, player.pos, speeds());
    toast(`🧭 ${t('nav_started')}: ${target.name}`, 'info');
  }
  function navigateToPlace(id) { const p = placeById[id]; const d = doorOf(p); navigate({ x: d.x + Math.sin(d.rot || 0) * 1.5, z: d.z + Math.cos(d.rot || 0) * 1.5, name: L(p.name), placeId: id }, 'walk'); }
  function fastTravel(target, place) {
    if (interior) { toast(t('nav_after_exit'), 'bad'); return; }
    if (!pay(TAXI_FARE, t('fast_travel'))) { toast(t('no_money'), 'bad'); return; }
    nav.cancel();
    fade(() => {
      const d = place.size ? doorOf(place) : { x: target.x, z: target.z, rot: 0 };
      player.pos.set(d.x + Math.sin(d.rot || 0) * 3, 0, d.z + Math.cos(d.rot || 0) * 3);
      resolveCollisions(player.pos, 0.6, city.colliders);
      cam.snap(player.pos); pet.teleport(player.pos);
      s.time.minutes += 5;
      toast(`🚕 ${t('arrived_at')} ${L(place.name)}`, 'good');
      bus.emit('reachPlace', { id: place.id });
    }, 600);
  }
  bus.on('arrived', (d) => {
    toast(`🎉 ${t('arrived_at')} ${d.name}`, 'good', 3500);
    addXP(5);
    if (d.placeId) bus.emit('reachPlace', { id: d.placeId });
  });
  bus.on('navAtStop', (d) => toast(`🚏 ${t('at_stop_tip', { s: L(d.toStop.name) })}`, 'info', 5000));

  // ---------- bus rides ----------
  let busy = false;
  function rideBus(from, to, line, waitMin, hops) {
    if (busy) return;
    busy = true; input.enabled = false;
    const overlay = h('div', { class: 'ride' }, h('div', { class: 'ride-card' }, h('div', { class: 'big' }, '🚏'), h('b', {}, `${t('line')} ${line.id} → ${L(to.name)}`), h('p', { class: 'ride-text' }, ''), h('div', { class: 'progress' }, h('i'))));
    document.getElementById('ui').append(overlay);
    const txt = overlay.querySelector('.ride-text'), bar = overlay.querySelector('.progress i');
    let left = waitMin;
    const tick = setInterval(() => {
      left--;
      txt.textContent = t('bus_arrives_in', { n: Math.max(0, left) });
      if (left <= 0) {
        clearInterval(tick);
        overlay.querySelector('.big').textContent = '🚌';
        const travel = hops * 4;
        let k = 0;
        txt.textContent = t('riding');
        const rt = setInterval(() => {
          k++; bar.style.width = `${(k / 20) * 100}%`;
          s.time.minutes += travel / 20;
          if (k >= 20) {
            clearInterval(rt);
            player.pos.set(to.pos[0], 0, to.pos[1] + (to.pos[1] > 0 ? -3 : 3));
            resolveCollisions(player.pos, 0.6, city.colliders);
            cam.snap(player.pos); pet.teleport(player.pos);
            overlay.remove(); busy = false; input.enabled = true;
            s.stats.bus++; markDirty();
            toast(`🔔 ${t('arrived_at')} ${L(to.name)}`, 'good');
            bus.emit('busRide', { to: to.id });
            bus.emit('stopVisited', { id: to.id });
            nav.afterBusRide(player.pos);
          }
        }, 120);
      }
    }, 1000);
    txt.textContent = t('bus_arrives_in', { n: left });
  }

  // ---------- sleep / rest ----------
  function sleep() {
    const c = clock();
    const target = ((c.hour >= 7 ? 24 : 0) + 7) * 60 - (c.hour * 60 + c.minute);
    rest(target, 100, true);
  }
  function rest(minutes, energy, full = false) {
    input.enabled = false;
    const overlay = h('div', { class: 'ride sleep' }, h('div', { class: 'ride-card' }, h('div', { class: 'big' }, full ? '😴' : '🛋️'), h('b', {}, full ? t('sleeping') : t('resting'))));
    document.getElementById('ui').append(overlay);
    setTimeSpeed(minutes / 3);
    setTimeout(() => {
      setTimeSpeed(1); overlay.remove(); input.enabled = true;
      changeNeeds({ energy, hunger: full ? -20 : -5 });
      toast(full ? t('good_morning') : t('rested'), 'good');
      saveNow('sleep');
    }, 3000);
  }

  // ---------- photos ----------
  function takePhoto({ filter, sticker, selfie }) {
    const oldYaw = cam.yaw;
    if (selfie) { cam.yaw = player.rot; cam.update(1, { x: player.pos.x, y: 0, z: player.pos.z }, !!interior); player.char.wave = 1.2; player.char.animate(0.3, 0); }
    renderer.render(scene, cam.camera);
    const src = renderer.domElement;
    const w = 480, hgt = Math.round((w * src.height) / src.width);
    const c = document.createElement('canvas'); c.width = w; c.height = hgt;
    const g = c.getContext('2d');
    g.filter = { none: 'none', warm: 'sepia(.35) saturate(1.4)', bw: 'grayscale(1) contrast(1.1)', dream: 'saturate(1.6) brightness(1.1) hue-rotate(-15deg)', retro: 'sepia(.6) contrast(.9)' }[filter];
    g.drawImage(src, 0, 0, w, hgt);
    g.filter = 'none';
    if (sticker) { g.font = '64px serif'; g.fillText(sticker, w - 90, 80); }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 18px Rubik, Arial'; g.fillText('Lumora Life', 14, hgt - 14);
    if (selfie) cam.yaw = oldYaw;
    return c.toDataURL('image/jpeg', 0.75);
  }

  // ---------- interaction ----------
  let currentZone = null;
  function findZone() {
    const p = player.pos;
    const list = interior ? interior.zones : city.zones;
    let best = null, bd = Infinity;
    for (const z of list) {
      if (z.kind === 'stall' && !z.active) continue;
      const d = Math.hypot(p.x - z.x, p.z - z.z);
      if (d < z.r && d < bd) { bd = d; best = z; }
    }
    if (!interior) {
      for (const l of litter) if (Math.hypot(p.x - l.x, p.z - l.z) < 2.5) return { kind: 'litter', l };
      const n = npcs.nearest(p, 2.8);
      if (n && (!best || Math.hypot(p.x - n.pos.x, p.z - n.pos.z) < bd)) return { kind: 'npc', npc: n };
    }
    return best;
  }
  function zoneLabel(z) {
    if (!z) return null;
    switch (z.kind) {
      case 'door': return `${t('enter')} ${L(z.place.name)}${!z.place.home && !isOpen(z.place) ? ' (' + t('closed_now') + ')' : ''}`;
      case 'exit': return t('exit');
      case 'panel': return t('zone_' + (z.label || 'counter'));
      case 'board': return t('read_board');
      case 'bus': return `${t('bus_stop')}: ${L(z.stop.name)}`;
      case 'stall': return t(z.stall);
      case 'npc': return `${t('talk_to')} ${L(z.npc.name)}`;
      case 'secret': return t('investigate');
      case 'lake': return t('lake_look');
      case 'litter': return t('pick_litter');
    }
    return null;
  }
  function interact() {
    if (panelOpen() || busy) return;
    const z = currentZone;
    if (!z) return;
    if (z.kind === 'door') { if (z.place.home && z.place.id !== s.profile.home) return toast(t('private_home'), 'bad'); enter(z.place); }
    else if (z.kind === 'exit') exitInterior();
    else if (z.kind === 'panel') openPlacePanel(interiorPlace, z.tab, ctx);
    else if (z.kind === 'board') openBoard();
    else if (z.kind === 'bus') { bus.emit('stopVisited', { id: z.stop.id }); openPhone(ctx, 'citygo', nav.active && nav.phase === 'atStop' ? nav.target.toStop.id : null); }
    else if (z.kind === 'stall') openStall(z.stall);
    else if (z.kind === 'npc') talk(z.npc);
    else if (z.kind === 'secret') {
      discover('secret_fox');
      const night = sky.night > 0.5;
      if ((s.quests.secret || 0) === 2 && night) { advanceSecret('findDen'); toast('🦊 ' + t('fox_found'), 'good', 6000); }
      else openPanel({ title: L(placeById.secret_fox.name), icon: '🦊', body: h('p', {}, s.quests.secretDone ? t('den_after') : night ? t('den_night_early') : t('den_day')) });
    } else if (z.kind === 'lake') { discover('lake'); changeNeeds({ fun: 8 }); openPanel({ title: L(placeById.lake.name), icon: '🦆', body: h('p', {}, t('lake_text')) }); }
    else if (z.kind === 'litter') { scene.remove(z.l.mesh); litter.splice(litter.indexOf(z.l), 1); bus.emit('litter'); toast('♻️ +1', 'good'); }
  }
  function talk(n) {
    n.talking = 6; s.stats.talks++; markDirty();
    player.char.wave = 1;
    let text;
    if (n.special === 'sailor') {
      const step = s.quests.secret || 0;
      text = s.quests.secretDone ? t('captain_after') : step === 0 ? t('captain_story') : step === 1 ? t('captain_hint1') : t('captain_hint2');
      if (step === 0) advanceSecret('talkCaptain');
    } else if (n.special === 'gardener') text = s.city.projects.gardens === true ? t('gardener_thanks') : t('gardener_ask');
    else text = L(n.line);
    const name = L(n.name);
    openPanel({ title: name, icon: '💬', body: h('div', { class: 'dialog' }, h('p', {}, text), h('button', { class: 'btn', onclick: closePanel }, t('bye'))) });
    changeNeeds({ fun: 2 });
    bus.emit('talk', { name });
  }

  // ---------- context passed to UI ----------
  const ctx = {
    player: () => player.pos, playerRot: () => player.rot, nav,
    openMap: (focus) => openMap(ctx, focus), openPhone: (app, arg) => openPhone(ctx, app, arg), openGuide,
    navigate, navigateToPlace, fastTravel, cancelNav: () => { nav.cancel(); toast(t('nav_cancelled')); },
    goHome: () => { if (interior && interiorPlace.home) return toast(t('already_home')); navigateToPlace(s.profile.home); },
    interact, rideBus, sleep, rest, takePhoto, rebuildHome,
    refreshLook: () => player.char.setLook(s.look),
    atStop: () => !interior && BUS_STOPS.find((b) => Math.hypot(b.pos[0] - player.pos.x, b.pos[1] - player.pos.z) < 4.5) || null,
    nearestStopId: () => nearestStop(player.pos).id,
    navigateToNearestStop: () => { const b = nearestStop(player.pos); navigate({ x: b.pos[0], z: b.pos[1], name: L(b.name) }, 'walk'); },
    toggleVehicle: () => { if (interior) return toast(t('vehicle_inside'), 'bad'); setRiding(!riding); },
    vehiclesChanged: () => { if (riding) setRiding(true); },
    projectsChanged: applyProjects,
    cityTaskChanged: syncLitter,
    petTrick: (n) => pet.doTrick(n),
    wave: () => (player.char.wave = 1.2),
    applyQuality: () => { renderer.shadowMap.enabled = s.settings.quality !== 'low'; renderer.setPixelRatio(Math.min(devicePixelRatio, s.settings.quality === 'low' ? 1 : 1.75)); scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); },
    applyHelp: () => hud.applyHelp(),
  };
  const hud = createHUD(ctx);
  initQuests((kind, data) => {
    if (kind === 'tutorialStep') toast(`✅ ${t('step_done')}`, 'good');
    if (kind === 'tutorialDone') { toast(`🎓 ${t('tutorial_complete')}`, 'good', 5000); }
    if (kind === 'dailyDone') toast(`📅 ${t('daily_done')}: ${t('dq_' + data.id, { n: data.goal })}`, 'good', 4000);
    if (kind === 'cityDone') { toast(`🏛️ ${t('city_done')}`, 'good', 4000); syncLitter(); }
    if (kind === 'secretStep') toast(`🔮 ${t('secret_progress')}`, 'good', 4000);
    if (kind === 'achievement') toast(`🏆 ${t('ach_' + data.id)}`, 'good', 4500);
  });

  // ---------- world events from the clock ----------
  function worldEvents(c) {
    const fair = c.weekday === 6 && c.hour >= 10 && c.hour < 20;
    const concert = c.weekday === 5 && c.hour >= 19 && c.hour < 22;
    city.setFair(fair);
    city.setConcert(concert);
    worldEvents.concert = concert;
    if (fair) addNews({ key: 'fair' + c.day, icon: '🎪', title: { en: 'The Saturday Fair is open in the plaza!', he: 'יריד השבת פתוח בכיכר!' }, body: { en: 'Food stalls, prize games and gifts until 20:00.', he: 'דוכני אוכל, משחקי פרסים ומתנות עד 20:00.' } });
    if (concert) addNews({ key: 'concert' + c.day, icon: '🎤', title: { en: 'Live concert on the plaza stage tonight!', he: 'הופעה חיה על במת הכיכר הערב!' } });
  }
  bus.on('hour', worldEvents);
  bus.on('day', (c) => {
    city.setSeason(c.season);
    // daily: savings interest, needs of pets
    if (s.bank.savings > 0) { const i = Math.max(1, Math.round(s.bank.savings * 0.02)); s.bank.savings += i; s.bank.history.unshift({ t: s.time.minutes, a: i, label: 'interest', acc: 'savings' }); }
    for (const p of s.pets) p.hunger = Math.max(0, p.hunger - 25);
    if (c.dayOfSeason === 1) addNews({ key: 'season' + c.day, icon: ['🌸', '☀️', '🍂', '❄️'][c.season], title: { en: `A new season begins in Lumora`, he: 'עונה חדשה מתחילה בלומורה' }, body: { en: 'Trees and parks change color. Check the Events app for the seasonal festival!', he: 'העצים והפארקים מחליפים צבע. בדקו באפליקציית האירועים את הפסטיבל העונתי!' } });
    markDirty();
  });
  worldEvents(clock());
  if (!s.news.length) addNews({ key: 'welcome', icon: '👋', mayor: true, title: { en: 'The Mayor welcomes new residents!', he: 'ראש העיר מברך את התושבים החדשים!' }, body: { en: 'Visit City Hall to help build a Ferris wheel, a pier and new plaza gardens.', he: 'בקרו בעירייה ועזרו לבנות גלגל ענק, מזח וגינות חדשות בכיכר.' } });

  bus.on('levelUp', (lvl) => toast(`⭐ ${t('level_up', { n: lvl })}`, 'good', 4000));
  bus.on('lang', () => city.refreshSigns());
  bus.on('saveFailed', () => toast(t('save_failed'), 'bad'));

  // first-time welcome
  if (!s.welcomed) {
    s.welcomed = true; markDirty();
    openPanel({ title: t('welcome_title', { n: s.profile.charName }), icon: '👋', body: h('div', { class: 'dialog' }, h('p', {}, t('welcome_text', { h: L(home.name) })), h('button', { class: 'btn primary', onclick: closePanel }, t('lets_go'))) });
  }

  // ---------- main loop ----------
  let last = performance.now(); let walkAcc = 0; let needT = 0;
  loading.classList.add('hide');
  function loop() {
    requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    tickTime(dt);
    const c = clock();
    const indoor = !!interior;
    // movement
    player.slow = s.needs.energy < 10 ? 0.7 : 1;
    const before = player.walked;
    player.update(dt, cam.yaw, indoor ? interior.colliders : city.colliders, indoor ? interior.bounds : undefined);
    const moved = player.walked - before;
    if (moved > 0) { s.stats.walked += moved; walkAcc += moved; if (walkAcc > 5) { bus.emit('walk', { amount: walkAcc }); walkAcc = 0; markDirty(); } }
    if (indoor) interior.update(dt, player.pos);
    // needs decay (per game minute)
    needT += dt;
    if (needT > 5) { changeNeeds({ hunger: -0.35, energy: -0.25, fun: -0.2 }); needT = 0; }
    // world
    if (!indoor) { city.update(dt, player.pos); npcs.update(dt, player.pos, { concert: worldEvents.concert, stage: city.stagePos }); }
    const region = districtAt(player.pos.x, player.pos.z);
    const night = sky.update(dt, c.frac, { x: indoor ? 0 : player.pos.x, z: indoor ? 0 : player.pos.z, indoor }, weatherFor(c.day), region);
    city.setNight(night);
    pet.update(dt, player);
    nav.update(dt, player.pos, indoor);
    // discover places & zones
    if (!indoor) {
      for (const p of PLACES) { if (s.discovered[p.id] || p.secret) continue; const d = doorOf(p); if (Math.hypot(d.x - player.pos.x, d.z - player.pos.z) < 14) discover(p.id); }
      if (Math.hypot(player.pos.x, player.pos.z) < 26) bus.emit('reachPlace', { id: 'plaza' });
      if (worldEvents.concert && Math.hypot(player.pos.x - city.stagePos.x, player.pos.z - city.stagePos.z) < 14 && !s.events.attended['c' + c.day]) {
        s.events.attended['c' + c.day] = true; changeNeeds({ fun: 30 }); addXP(25); toast('🎤 ' + t('concert_joined'), 'good'); markDirty();
      }
    }
    currentZone = findZone();
    // camera
    cam.update(dt, { x: player.pos.x, y: groundAt(player.pos.x, player.pos.z), z: player.pos.z }, indoor, indoor ? null : city.blocksCamera);
    hud.update(dt, { prompt: zoneLabel(currentZone), nav, pos: player.pos, camYaw: cam.yaw, indoor, riding });
    // save position
    s.pos = indoor ? { x: outsidePos.x, z: outsidePos.z, rot: player.rot } : { x: player.pos.x, z: player.pos.z, rot: player.rot };
    renderer.render(scene, cam.camera);
  }
  loop();
  window.__lumora = { st, player, nav, city, scene, ctx, api, cam, THREE };
  void earn; void BUS_LINES;
}

boot().catch((e) => { console.error(e); document.getElementById('loading').innerHTML = `<div class="logo">Lumora<span>Life</span></div><p style="color:#fff">Error: ${e.message}</p>`; });
