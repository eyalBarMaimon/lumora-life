// Lumora Life – entry point. Wires world, player, systems and UI together.
import * as THREE from 'three';
import { initApi, api } from './core/api.js';
import { st, markDirty, earn, addNews, changeNeeds, addXP, saveNow, pay, cityRule } from './core/state.js';
import { t, L, setLang } from './core/i18n.js';
import { bus } from './core/events.js';
import { clock, tickTime, weatherFor, isOpen, seasonText, setTimeSpeed, catchUp } from './core/time.js';
import { buildCity, resolveCollisions } from './world/city.js';
import { createSky } from './world/sky.js';
import { createLightRig } from './world/lightrig.js';
import { createWarmup } from './core/warmup.js';
import { claimTab } from './core/onetab.js';
import { comeBack } from './core/visit.js';
import { createCuller } from './core/culler.js';
import { buildInterior } from './world/interior.js';
import { createNPCs } from './world/npcs.js';
import { placeById, doorOf, PLACES, BUS_STOPS, VEHICLES, districtAt, WORLD, BUS_FARE, PET_HOME, eggById, JOBS, homePlace, homeSpot, homeName, HOODS_AT, isUnit, unitInfo, unitLabel } from './world/data.js';
import { punctuality } from './ui/jobs.js';
import { createRideFX } from './world/ridefx.js';
import { createOnline } from './game/online.js';
import { ensureHome, claimHome, isMine, isFree, ownerOf, startOwnerSync, refreshOwners } from './game/homes.js';
import { createPlayer, createCamera, createPetFollower, groundAt, input, WALK, vehSpeed } from './game/player.js';
import { createNav, nearestStop, setNavObstacles } from './game/nav.js';
import { initMusic, partyMusic } from './core/music.js';
import { initQuests, advanceSecret } from './game/quests.js';
import { tickEggs } from './game/eggs.js';
import { runOnboarding } from './ui/onboarding.js';
import { createHUD, openGuide } from './ui/hud.js';
import { openMap, TAXI_FARE } from './ui/map.js';
import { createTaxi } from './game/taxi.js';
import { createCable } from './game/skycable.js';
import { createParking } from './game/parking.js';
import { openPhone } from './ui/phone.js';
import { notifyMessage, watchInbox } from './ui/notify.js';
import { tone } from './game/work.js';
import { createFestival } from './world/festival.js';
import { festNow, SHOWS } from './game/festdata.js';
import { openFestStall, joinShow } from './ui/festplay.js';
import { openPlacePanel, openBoard, openWardrobe } from './ui/places.js';
import { openHomeDesign } from './ui/homedesign.js';
import { createCelebration } from './game/celebrate.js';
import { createHangout } from './game/hangout.js';
import { createWork } from './game/work.js';
import { createClasses, classMinute } from './game/classes.js';
import { createSchool } from './game/school.js';
import { createCinema } from './game/cinema.js';
import { createHotel } from './game/hotel.js';
import { createRegions } from './game/regions.js';
import { createEmbeds } from './game/embeds.js';
import { drawIcon } from './ui/icons.js';
import { careOpen } from './ui/petplay.js';
import { stageOpen } from './ui/stage3d.js';
import { createCamView, stampSticker, PHOTO_FILTERS } from './ui/camview.js';
import { createClinic } from './game/clinic.js';
import { h, icon, toast, openPanel, closePanel, panelOpen } from './ui/dom.js';
import { toon, mesh, setQuality } from './world/mats.js';
import { deferCharacters, dressWaiting } from './world/character.js';
import { createTransit, stopById, lineById, BUS } from './world/transit.js';
import { createWaterFX } from './world/water.js';
import { waterAt, waterKind } from './world/terrain.js';
import { createResidents, INVITES } from './game/residents.js';
import { createMayor } from './game/mayor.js';
import { createCeremonies } from './game/ceremony.js';
import { createQuality } from './core/quality.js';
import { createEventMarks } from './game/eventmarks.js';
import { createFilmDays } from './game/filmdays.js';
import { iconMarker } from './world/badges.js';
import { openResident } from './ui/social.js';
import { openCruise } from './game/cruise.js';

const loading = document.getElementById('loading');
const setProgress = (p) => { loading.querySelector('.bar i').style.width = `${p}%`; };
{ // welcome text + rotating tips on the loading screen
  const tips = ['ld_tip1', 'ld_tip2', 'ld_tip3', 'ld_tip4', 'ld_tip5']; let ti = Math.floor(Math.random() * tips.length);
  const wl = loading.querySelector('.ld-welcome'), tp = loading.querySelector('.ld-tip');
  const show = () => { if (wl) wl.textContent = t('ld_welcome'); if (tp) tp.textContent = '✨ ' + t(tips[ti++ % tips.length]); };
  show(); setInterval(() => { if (!loading.classList.contains('hide')) show(); }, 3500);
}

// pick a sensible default quality per device the first time
export function autoQuality() {
  const mobile = matchMedia('(pointer: coarse)').matches;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  if (mobile && (mem <= 3 || cores <= 4)) return 'low';
  if (mobile) return 'medium';
  return cores <= 4 ? 'medium' : 'high';
}

// lets the loading screen move between the heavy steps
const breathe = () => new Promise((r) => { setTimeout(r, 40); requestAnimationFrame(() => setTimeout(r, 0)); });

async function boot() {
  const moved = await claimTab(); setProgress(10);
  await initApi();
  setProgress(30);
  loading.classList.add('hide');
  await runOnboarding();
  loading.classList.remove('hide');
  setProgress(50);
  await breathe();
  await startGame(moved);
}

async function startGame(moved) {
  const s = st(), newDay = comeBack(api?.session?.username, moved);
  setLang(s.settings.lang || 'he');
  if (!s.settings.qualityChosen) { s.settings.quality = autoQuality(); s.settings.qualityChosen = 'auto'; }
  const Qn = s.settings.quality || 'high';
  setQuality(Qn);
  initMusic(s.settings);
  document.documentElement.dataset.quality = Qn;

  // ---------- renderer / scene ----------
  const renderer = new THREE.WebGLRenderer({ antialias: Qn !== 'low', powerPreference: 'high-performance' });
  THREE.Texture.DEFAULT_ANISOTROPY = Qn === 'low' ? 2 : 8;   // signs, floors and roads stay sharp from the side
  const picture = createQuality(renderer, Qn);
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the bright candy colours saturated
  renderer.toneMappingExposure = 1.18;   // bright, sunny, cheerful
  renderer.shadowMap.enabled = Qn !== 'low';
  renderer.shadowMap.type = THREE.PCFShadowMap;
  document.getElementById('game').append(renderer.domElement);
  // the graphics card was reset (a phone waking up, a driver update): save and come back with a fresh picture
  // the graphics card was reset (a full or busy card): save and start the page again. When that keeps happening, wait for a tap instead of going round in circles
  let back = false; const again = () => { if (back) return; back = true; Promise.race([Promise.resolve(saveNow('context')).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]).finally(() => location.reload()); };
  renderer.domElement.addEventListener('webglcontextrestored', again);
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); let log = []; try { log = JSON.parse(sessionStorage.getItem('lumora-gfx') || '[]').filter((t) => Date.now() - t < 180000); log.push(Date.now()); sessionStorage.setItem('lumora-gfx', JSON.stringify(log)); } catch { /* private mode */ }
    if (log.length < 3) return setTimeout(again, 3000);
    document.body.append(h('div', { class: 'one-tab', role: 'alertdialog', id: 'gfx-lost' }, h('div', { class: 'one-card' }, h('h2', {}, L({ en: 'The graphics card is very busy', he: 'כרטיס המסך עמוס מאוד' })), h('p', {}, L({ en: 'Your game is saved. Close other games or heavy tabs, then continue.', he: 'המשחק שמור. כדאי לסגור משחקים או כרטיסיות כבדות אחרות, ואז להמשיך.' })), h('button', { class: 'btn primary', onclick: again }, L({ en: 'Continue', he: 'להמשיך לשחק' })))));
  });
  const scene = new THREE.Scene();
  renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has('debug');   // checking every shader makes the first picture wait
  deferCharacters(true);   // the crowd gets dressed after the game is on screen, nearest first
  const city = buildCity(scene);
  setProgress(70); await breathe();
  const sky = createSky(scene, renderer);
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow && Qn !== 'high') o.shadow.mapSize.set(1024, 1024); else if (o.isDirectionalLight && o.castShadow && !matchMedia('(pointer: coarse)').matches) o.shadow.mapSize.set(3072, 3072); });
  const transit = createTransit(scene, city);
  const npcs = createNPCs(scene, Qn === 'low' ? 14 : 24);
  // a "?" floats over characters who have a message / task for you
  const questMarks = npcs.list.filter((n) => n.special).map((n) => { const sp = iconMarker('help', '#ffb020', 0.75); scene.add(sp); return { n, s: sp }; });
  setProgress(80); await breathe();
  const cam = createCamera(renderer), rig = createLightRig(scene), culler = createCuller(scene, cam.camera), warm = createWarmup({ renderer, scene, camera: cam.camera, rig });
  deferCharacters(false); const player = createPlayer(scene, s.look); deferCharacters(true);
  const pet = createPetFollower(scene);
  const nav = createNav(scene);
  setNavObstacles(city.colliders);
  const fx = createWaterFX(scene), rideFx = createRideFX(scene);
  setProgress(85);
  window.addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); picture.resize(); setLayout(); });

  // layout classes used by CSS (portrait / landscape / tablet / desktop, touch / mouse)
  function setLayout() {
    const el = document.documentElement, w = innerWidth, hh = innerHeight, touch = matchMedia('(pointer: coarse)').matches;
    el.classList.toggle('portrait', hh >= w); el.classList.toggle('landscape', w > hh);
    el.classList.toggle('compact', Math.min(w, hh) < 520);
    el.classList.toggle('tablet', touch && Math.min(w, hh) >= 600);
    el.classList.toggle('desktop', !touch); el.classList.toggle('touch', touch);
  }
  setLayout();

  // litter for the beach clean-up city task
  const litter = [];
  function syncLitter() {
    litter.forEach((l) => scene.remove(l.mesh)); litter.length = 0;
    const ct = s.quests.city;
    if (ct?.id === 'beach' && !ct.done) {
      const left = 5 - ct.progress;
      for (let i = 0; i < left; i++) {
        const x = -180 + i * 85 + (i % 2) * 20, z = WORLD.beachZ + 18 + (i % 3) * 5;
        const m = mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8), toon(0x3ddc97), x, groundAt(x, z) + 0.2, z); m.rotation.z = Math.PI / 2;
        scene.add(m); litter.push({ mesh: m, x, z });
      }
    }
  }

  // ---------- position ----------
  const home = homeSpot(s.profile.home) || placeById.home_family;
  const homeDoor = doorOf(home);
  if (s.pos?.region === 'hoods') s.pos = { ...s.pos, x: s.pos.x + 1600 + HOODS_AT[0], region: undefined };   // the neighborhoods used to be a place outside the city
  const farPos = s.pos?.region ? { ...s.pos } : null;   // saved in a place outside the city: go back there once everything is ready
  if (s.pos && !s.pos.inside && Math.abs(s.pos.x) < 1000) { player.teleport(s.pos.x, s.pos.z, s.pos.rot || 0); }
  else { player.teleport(homeDoor.x + Math.sin(homeDoor.rot) * 3, homeDoor.z + Math.cos(homeDoor.rot) * 3, homeDoor.rot); }
  cam.yaw = player.rot;
  cam.snap(player.pos);
  // homes: make sure nobody else lives in your home (one owner per house); otherwise you get a free one
  ensureHome().then((r) => {
    city.refreshSigns(); startOwnerSync();
    if (r.moved) toast(L({ en: `Your old home was taken, so you got a new one: ${L(homeName(r.id))} 🏡`, he: `הבית הקודם שלך כבר תפוס, אז קיבלת בית חדש: ${L(homeName(r.id))} 🏡` }), 'good', 7000);
  });
  bus.on('homesChanged', () => { city.refreshSigns(); regions?.refreshSigns(true); embeds?.refreshSigns(true); });
  bus.on('minute', (c) => { if (!work.active) punctuality(c); classMinute(c); });

  // ---------- state-driven world ----------
  const applyProjects = () => city.setProjects(Object.fromEntries(Object.entries(s.city.projects).map(([k, v]) => [k, v === true])));
  applyProjects();
  city.setSeason(clock().season); bus.on('hour', (c) => city.gates.setSeason(c.season));
  const activeVehicleDef = () => { const v = s.vehicles.find((x) => x.id === s.activeVehicle); return v ? { def: VEHICLES.find((d) => d.id === v.id), color: v.color, finish: v.finish } : null; };
  let riding = false;
  function setRiding(on) {
    const v = activeVehicleDef(), was = riding;
    riding = on && !!v && !interior && !transit.state.ridingBus && !regions?.riding && !taxi?.riding && !cable?.riding && !regions?.current?.def.noRide;
    player.setVehicle(riding ? v.def : null, v?.color, v?.finish); if (riding && parking) parking.mounted(); else if (was) parking?.sync();
    if (riding && !s.rideTip) { s.rideTip = true; markDirty(); toast(L({ en: 'Hold Shift (or the run button) for turbo 🔥 · Space brakes', he: 'החזיקו Shift (או את כפתור הריצה) לטורבו 🔥 · רווח = בלימה' }), 'info', 7000); }
  }
  const petCorner = () => ({
    furniture: (s.petHome?.owned || []).map((id) => PET_HOME.find((f) => f.id === id)).filter(Boolean),
    pets: s.pets.filter((p) => p.id !== s.activePet),
    eggs: (s.eggs || []).map((e) => ({ def: eggById[e.type], cracks: e.progress >= 100 ? 1 : e.progress >= 75 ? 0.5 : 0 })),
  });
  const syncPet = () => { const p = s.pets.find((x) => x.id === s.activePet); if (p) { const days = (s.time.minutes - p.born) / 1440; p.stage = days >= 6 ? 'adult' : days >= 2 ? 'young' : 'baby'; } pet.set(p || null); pet.teleport(player.pos); };
  syncPet();
  bus.on('updating', () => toast(t('updating'), 'good'));
  bus.on('petsChanged', syncPet);
  bus.on('petsChanged', () => rebuildHome());
  bus.on('eggsChanged', () => rebuildHome());
  syncLitter();

  // ---------- interiors ----------
  let taxi = null, cable = null, parking = null;   // game/taxi.js, game/skycable.js, game/parking.js
  const carried = () => !!(regions?.riding || regions?.busy || taxi?.riding || cable?.riding || parking?.washing());
  let regions = null;   // places outside the city
  let embeds = null;    // special areas inside the city (the magic forest, the light park, the cloud path)
  const zoneOf = () => regions?.current?.out || embeds?.at(player.pos)?.view || city;   // colliders, zones and camera walls of where we are
  let interior = null; let interiorPlace = null; let outsidePos = null;
  // staff-only rooms open for employees of this place (the kitchen for cooks, the stock room for cashiers)
  function staffRole(place) { const j = s.jobs.current && JOBS[s.jobs.current]; return j && place && j.place === place.id ? j.role || 'staff' : null; }
  const work = createWork({ scene, player, getInterior: () => interior });
  const classes = createClasses({ scene, player, cam, getInterior: () => interior, getPlace: () => (interior ? interiorPlace : null), isWorking: () => work.active });
  const school = createSchool({ scene, player, cam, getInterior: () => interior, getPlace: () => (interior ? interiorPlace : null), isWorking: () => work.active });
  const cinema = createCinema({ scene, renderer, player, cam, input, getInterior: () => interior });
  const clinic = createClinic({ player, cam, getInterior: () => interior });
  const hotel = createHotel({ player, cam, getInterior: () => interior, getPlace: () => (interior ? interiorPlace : null), switchView: (v, a) => switchView(v, a), rideTo: (b, f, via) => rideTo(b, f, via), isWorking: () => work.active, ctx: () => ctx });
  function startShift(jobId) {
    const job = JOBS[jobId];
    if (!job.role) return work.start(jobId);
    if (!interior || interiorPlace?.id !== job.place) return toast(L({ en: 'Go inside your workplace to start the shift', he: 'צריך להיכנס למקום העבודה כדי להתחיל משמרת' }), 'bad');
    // rebuild the room for the shift (your station is free, the customers are yours)
    fade(() => {
      interior.dispose(); interior = buildInterior(scene, interiorPlace, { staffRole: staffRole(interiorPlace), working: job.role });
      const w = interior.work, spot = job.role === 'cook' ? w.stove : job.role === 'waiter' ? { x: w.pass.x, z: w.pass.z + 0.6 } : w.till;
      player.teleport(interior.IX + spot.x, interior.IZ + spot.z + (job.role === 'cook' ? 0.3 : 0), job.role === 'seller' || job.role === 'cashier' ? Math.PI : Math.PI);
      cam.snap(player.pos);
      work.start(jobId);
    });
  }
  // walking into a doorway enters / leaves on its own; after a switch the player must step out of the doorway first
  let autoHold = true, autoKey = null, autoD = 0;
  // ---- homes: houses (one owner each) and apartment buildings (lobby -> hallway floors -> apartments)
  const lobbyOf = (b) => ({ ...b, type: 'lobby', name: b.name, building: b.id });
  const hallOf = (b, f) => ({ ...b, type: 'hall', id: `${b.id}@${f}`, floor: f, building: b.id, name: { en: `${b.name.en} · Floor ${f}`, he: `${b.name.he} · קומה ${f}` } });
  const unitOf = (id) => { const { building } = unitInfo(id), b = placeById[building]; return { ...b, type: 'home', home: true, apt: true, id, building, floor: unitInfo(id).floor, apts: undefined, icon: '🏠', name: homeName(id) }; };
  const ownerName = (id) => ownerOf(id) || '';
  function houseDoor(place) {
    if (isMine(place.id)) return enter(place);
    if (!isFree(place.id)) return toast(L({ en: `This is ${ownerName(place.id)}'s house — private`, he: `זה הבית של ${ownerName(place.id)} – פרטי` }), 'bad');
    offerHome(place.id);
  }
  // a free house / apartment: move in (you leave your old home; everything you own comes with you)
  function offerHome(id) {
    openPanel({ title: L(homeName(id)), icon: 'home', body: h('div', { class: 'home-offer' },
      h('p', {}, L({ en: 'This home is free! Do you want to move in? Your furniture and pets move with you, and your old home becomes free for another player.', he: 'הבית הזה פנוי! רוצה לעבור לגור כאן? הרהיטים והחיות עוברים איתך, והבית הקודם שלך מתפנה לשחקן אחר.' })),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: async (e) => {
          e.target.disabled = true;
          const r = await claimHome(id);
          closePanel();
          if (!r.ok) return toast(L({ en: 'Someone just moved in here — try another home', he: 'מישהו בדיוק עבר לגור כאן – נסו בית אחר' }), 'bad');
          toast(L({ en: `Welcome to your new home: ${L(homeName(id))} 🏡`, he: `ברוכים הבאים לבית החדש: ${L(homeName(id))} 🏡` }), 'good', 5000);
          addNews?.(L({ en: `Moved to ${L(homeName(id))}`, he: `עברתי לגור ב${L(homeName(id))}` }));
          city.refreshSigns(); if (interior && interiorPlace?.type === 'hall') switchView(hallOf(placeById[interiorPlace.building], interiorPlace.floor), 'keep');
        } }, L({ en: 'Move in', he: 'לעבור לגור כאן' })),
        h('button', { class: 'btn ghost', onclick: () => closePanel() }, L({ en: 'Not now', he: 'לא עכשיו' })))) });
  }
  // swap the current interior for another view in the same building (elevator / stairs / apartment door)
  function switchView(vp, arrive) {
    autoHold = true;
    fade(() => {
      if (!interior) return;
      interior.dispose(); interiorPlace = vp;
      interior = buildInterior(scene, vp, { home: s.homeDecor, petCorner: petCorner(), staffRole: vp.type === 'hotel' && !vp.inn ? staffRole(placeById.hotel) : null, ownerOf, isMine, me: api?.session?.username, ...hotel.opts() });
      const z = arrive && arrive !== 'keep' ? interior.zones.find((q) => q.kind === arrive || `${q.kind}:${q.id}` === arrive) : null;
      if (arrive === 'keep') { /* stay */ }
      else if (z) player.teleport(z.x, z.z + 1.6, 0);
      else player.teleport(interior.spawn.x, interior.spawn.z, interior.spawn.rot);
      cam.yaw = 0; cam.snap(player.pos);
      if (vp.home) { bus.emit('enter', { place: vp }); }
    }, 450);
  }
  function rideTo(b, floor, via) {
    const cur = interiorPlace?.floor || 0;
    if (floor === cur || lifting) return;
    lifting = true; closePanel();
    const ov = h('div', { class: `lift-ride ${via}` }, h('div', { class: 'lift-box' },
      h('div', { class: 'lift-num' }, String(cur || L({ en: 'L', he: 'ל' }))), h('div', { class: 'lift-arrow' }, floor > cur ? '▲' : '▼'),
      h('div', { class: 'lift-cap' }, via === 'stairs' ? L(floor > cur ? { en: 'Going up the stairs…', he: 'עולים במדרגות…' } : { en: 'Going down the stairs…', he: 'יורדים במדרגות…' }) : L({ en: 'Elevator', he: 'מעלית' }))));
    document.getElementById('ui').append(ov);
    const steps = Math.abs(floor - cur), dir = Math.sign(floor - cur); let k = 0;
    const tick = setInterval(() => { k++; const n = cur + dir * k; ov.querySelector('.lift-num').textContent = n === 0 ? L({ en: 'L', he: 'ל' }) : String(n); if (k >= steps) { clearInterval(tick); } }, via === 'stairs' ? 650 : 420);
    setTimeout(() => {
      lifting = false; switchView(b.id === 'hotel' || b.inn ? hotel.view(floor) : floor === 0 ? lobbyOf(b) : hallOf(b, floor), via === 'stairs' ? 'stairs' : 'elevator');
      setTimeout(() => ov.remove(), 500);
    }, steps * (via === 'stairs' ? 650 : 420) + 350);
  }
  function openLift(b) {
    if (b.id === 'hotel' || b.inn) return hotel.openLift();
    const cur = interiorPlace?.type === 'hall' ? interiorPlace.floor : 0, F = b.apts.floors;
    const row = (f) => {
      const units = f === 0 ? [] : Array.from({ length: b.apts.units }, (_, u) => `${b.id}#${f}-${u + 1}`);
      const mine = units.some((id) => isMine(id)), free = units.filter((id) => isFree(id)).length;
      return h('button', { class: `lift-floor ${f === cur ? 'here' : ''} ${mine ? 'mine' : ''}`, disabled: f === cur, onclick: () => rideTo(b, f, 'elevator') },
        h('b', {}, f === 0 ? L({ en: 'Lobby', he: 'לובי' }) : String(f)),
        h('span', {}, f === 0 ? L({ en: 'Exit to the street', he: 'יציאה לרחוב' }) : mine ? L({ en: 'Your apartment ★', he: 'הדירה שלך ★' }) : free ? L({ en: `${free} free`, he: `${free} פנויות` }) : L({ en: 'all taken', he: 'הכול תפוס' })));
    };
    openPanel({ title: L({ en: 'Elevator', he: 'מעלית' }), icon: 'home', body: h('div', { class: 'lift-panel' }, Array.from({ length: F + 1 }, (_, i) => row(F - i))) });
  }
  function openStairs(b) {
    const cur = interiorPlace?.type === 'hall' ? interiorPlace.floor : 0, F = b.apts.floors;
    const opts = [];
    if (cur < F) opts.push(h('button', { class: 'btn primary', onclick: () => rideTo(b, cur + 1, 'stairs') }, '▲ ', L({ en: `Up to floor ${cur + 1}`, he: `לעלות לקומה ${cur + 1}` })));
    if (cur > 0) opts.push(h('button', { class: 'btn', onclick: () => rideTo(b, cur - 1, 'stairs') }, '▼ ', cur === 1 ? L({ en: 'Down to the lobby', he: 'לרדת ללובי' }) : L({ en: `Down to floor ${cur - 1}`, he: `לרדת לקומה ${cur - 1}` })));
    openPanel({ title: L({ en: 'Stairs', he: 'מדרגות' }), icon: 'home', body: h('div', { class: 'row stairs-row' }, opts) });
  }
  function aptDoor(id) {
    if (isMine(id)) return switchView(unitOf(id));
    if (!isFree(id)) return toast(L({ en: `Apartment ${unitLabel(id)} — ${ownerName(id)} lives here`, he: `דירה ${unitLabel(id)} – כאן גר/ה ${ownerName(id)}` }), 'bad');
    offerHome(id);
  }
  function enter(place, pre, view) {
    if (place.metro && !pre) { discover(place.id); regions.travel('metro', { gate: place.metro, params: { at: place.metro } }); return; }
    if (place.cable !== undefined && !pre) { discover(place.id); cable.open(place); return; }
    if (place.lot && !pre) { discover(place.id); parking.open(place); return; }
    if (place.port && !pre) { discover(place.id); openCruise('city', (id, o) => regions.travel(id, o)); return; }
    if (place.season != null && !pre && !isOpen(place)) { toast(seasonText(place), 'info', 5000); return; }
    if (place.travel && !pre) { if (!isOpen(place)) { const [o, c] = place.hours; toast(t('closed_msg', { a: o, b: c % 24 }), 'bad'); return; } discover(place.id); regions.travel(place.travel, { gate: 'city' }); return; }
    if (!place.home && !isOpen(place)) { const [o, c] = place.hours; toast(t('closed_msg', { a: o, b: c % 24 }), 'bad'); return; }
    if (place.house && !isMine(place.id)) { houseDoor(place); return; }
    if (place.apts && !view) view = lobbyOf(place);
    setRiding(false); autoHold = true;
    outsidePos = { x: player.pos.x, z: player.pos.z, y: player.pos.y };
    fade(() => {
      if (pre) { pre(); outsidePos = { x: player.pos.x, z: player.pos.z, y: player.pos.y }; }
      interiorPlace = view || place;
      interior = buildInterior(scene, interiorPlace, { home: s.homeDecor, petCorner: petCorner(), staffRole: staffRole(place), ownerOf, isMine, me: api?.session?.username, ...hotel.opts() });
      player.teleport(interior.spawn.x, interior.spawn.z, interior.spawn.rot);
      cam.yaw = 0; cam.snap(player.pos);
      npcs.setVisible(false); residents.setVisible(false); transit.root.visible = false;
      if (!place.region && !place.fixed) discover(place.id);
      bus.emit('enter', { place: interiorPlace });
      if (interiorPlace.home && !s.homeTipShown) { s.homeTipShown = true; toast(t('home_tip'), 'info', 5000); }
    });
  }
  function exitInterior() {
    if (hotel.exit()) return;
    if (interiorPlace?.apt) return switchView(hallOf(placeById[interiorPlace.building], interiorPlace.floor), 'aptdoor:' + interiorPlace.id);
    if (interiorPlace?.type === 'hall') return openStairs(placeById[interiorPlace.building]);
    const place = interiorPlace?.building ? placeById[interiorPlace.building] : interiorPlace; autoHold = true;
    if (work.active) work.end(true);
    fade(() => {
      interior.dispose(); interior = null; interiorPlace = null;
      const d = doorOf(place);
      player.teleport(d.x + Math.sin(d.rot) * 2.5, d.z + Math.cos(d.rot) * 2.5, d.rot, place.region && outsidePos?.y ? outsidePos.y + 0.3 : 0);
      cam.yaw = d.rot; cam.snap(player.pos);
      pet.teleport(player.pos); transit.root.visible = !regions.current;
    });
  }
  function rebuildHome() { if (interior && interiorPlace?.home) { const p = { x: player.pos.x, z: player.pos.z }; interior.dispose(); interior = buildInterior(scene, interiorPlace, { home: s.homeDecor, petCorner: petCorner(), ownerOf, isMine }); player.teleport(p.x, p.z); } }
  const fadeEl = h('div', { class: 'fade' }); document.getElementById('ui').append(fadeEl);
  // one change of place at a time: walking into a door and pressing the button together must not build the room twice
  let fading = false, lifting = false;
  function fade(mid, ms = 350) {
    if (fading) return; fading = true;
    fadeEl.classList.add('on');
    const lift = () => { fading = false; setTimeout(() => { if (!fading) fadeEl.classList.remove('on'); }, 60); };
    setTimeout(() => { const was = interior; try { mid(); } catch (e) { lift(); throw e; } if (interior && interior !== was) warm.place(interior.group, player.pos, true).then(lift, lift); else lift(); }, ms);
  }
  function discover(id) {
    if (s.discovered[id]) return;
    s.discovered[id] = true; markDirty();
    const p = placeById[id];
    if (p) { toast(`🧭 ${t('discovered_place')}: ${p.icon} ${L(p.name)}`, 'good'); addXP(10); }
  }

  // ---------- navigation helpers ----------
  const speeds = () => ({ walk: WALK, vehicle: activeVehicleDef() ? vehSpeed(activeVehicleDef().def) * 0.8 : 20 });
  function navigate(target, mode) {
    if (regions.current) return toast(L({ en: 'First go back to Lumora city', he: 'קודם חוזרים לעיר לומורה' }), 'bad');
    if (interior) { toast(t('nav_after_exit')); }
    if (mode === 'car') { if (!s.vehicles.length) mode = 'walk'; else setRiding(true); }
    nav.start(target, mode, player.pos, speeds());
    toast(`🧭 ${t('nav_started')}: ${target.name}`, 'info');
  }
  function navigateToPlace(id) { const p = placeById[id]; const d = doorOf(p); navigate({ x: d.x + Math.sin(d.rot || 0) * 1.5, z: d.z + Math.cos(d.rot || 0) * 1.5, name: L(p.name), placeId: id }, 'walk'); }
  function fastTravel(target, place) {
    if (interior) { toast(t('nav_after_exit'), 'bad'); return; }
    if (transit.state.ridingBus) return;
    if (regions.current) return toast(L({ en: 'First go back to Lumora city', he: 'קודם חוזרים לעיר לומורה' }), 'bad');
    if (cable.riding) return; if (s.money < TAXI_FARE && !cityRule('bus')) { toast(t('no_money'), 'bad'); return; }
    nav.cancel(); target = { ...target, name: L(place.name) }; const o = hailed; hailed = null; return o && Math.hypot(o.pos.x - player.pos.x, o.pos.z - player.pos.z) < 40 ? taxi.orderFrom(target, place, o) : taxi.order(target, place);
  }
  let hailed = null;
  bus.on('arrived', (d) => {
    toast(`🎉 ${t('arrived_at')} ${d.name}`, 'good', 3500);
    addXP(5);
    if (d.placeId) bus.emit('reachPlace', { id: d.placeId });
  });
  bus.on('navAtStop', (d) => toast(`🚏 ${t('at_stop_tip', { s: L(d.toStop.name) })}`, 'info', 5000));

  // ---------- real buses ----------
  let busy = false;
  const busFare = () => {
    if (cityRule('bus')) return true;   // the mayor made rides free for some days
    if (s.bank.transit >= BUS_FARE) { s.bank.transit -= BUS_FARE; s.bank.history.unshift({ t: s.time.minutes, a: -BUS_FARE, label: 'CityGo', acc: 'transit' }); markDirty(); return true; }
    if (pay(BUS_FARE, 'CityGo')) return true;
    return false;
  };
  // wait at a stop for a line (or board right away if it is already here)
  function waitForBus(stopId, lineId, destId) {
    if (transit.state.ridingBus) return;
    const stop = stopById[stopId];
    if (Math.hypot(stop.pos[0] - player.pos.x, stop.pos[1] - player.pos.z) > 14) { toast(t('go_to_stop'), 'bad'); return; }
    setRiding(false);
    transit.state.waiting = { stop: stopId, line: lineId, dest: destId };
    const e = transit.eta(lineId, stopId);
    toast(`${t('waiting_for_line', { l: lineId })} · ${e.min <= 0 ? t('bus_here') : t('bus_arrives_in', { n: e.min })}`, 'info', 4000);
  }
  // Inside a bus the player walks in a bus-local space around (BX, BZ) with axis-aligned seats and walls;
  // every frame that space is mapped onto the moving bus (character, camera), so you really walk and sit inside it.
  const BX = 8000, BZ = 0;
  const busCol = BUS.colliders.map((c) => ({ minX: BX + c.minX, maxX: BX + c.maxX, minZ: BZ + c.minZ, maxZ: BZ + c.maxZ }))
    .concat(BUS.poles.map((p) => ({ x: BX + p.x, z: BZ + p.z, r: 0.04 })));
  const busBounds = { minX: BX + BUS.inner.minX, maxX: BX + BUS.inner.maxX, minZ: BZ + BUS.inner.minZ, maxZ: BZ + BUS.inner.maxZ };
  let busPose = null; const hereV = new THREE.Vector3();
  const nearestDoor = (lz) => BUS.doors.reduce((a, d) => (Math.abs(d.z - lz) < Math.abs(a.z - lz) ? d : a));
  function boardBus(v) {
    if (!transit.doorsOpen(v)) { toast(t('bus_doors_closed'), 'bad'); return; }
    const w = transit.state.waiting;
    if (!busFare()) { toast(t('transit_low'), 'bad'); transit.state.waiting = null; return; }
    let dest = w && (!w.line || w.line === v.line.id) && w.dest && w.dest !== w.stop ? w.dest : null;
    if (!dest && nav.phase === 'atStop' && nav.target?.toStop) dest = nav.target.toStop.id;
    setRiding(false);
    const l = transit.toLocal(v, player.pos.x, player.pos.z);
    const door = nearestDoor(l.z);
    transit.boardPlayer(v, dest);
    player.teleport(BX - 0.75, BZ + door.z, Math.PI / 2);   // just inside the door, facing the aisle
    transit.state.playerSeat = null; busPose = null; transit.state.leftBus = null;
    pet.setVisible(false); input.enabled = true;
    s.stats.bus++; markDirty();
    bus.emit('busBoard', { line: v.line.id });
    toast(`${t('line')} ${v.line.id} · ${L(v.line.dest)} — ${t('bus_inside_tip')}`, 'good', 5000);
  }
  function exitBus() {
    const v = transit.state.ridingBus; if (!v) return; busAutoAt = performance.now() + 3000;   // do not walk straight back in
    if (!transit.doorsOpen(v)) { requestStop(); return; }
    const door = nearestDoor(player.pos.z - BZ);
    const out = transit.toWorld(v, -BUS.W / 2 - 2.2, door.z);   // down the step onto the kerb
    const p = new THREE.Vector3(out.x, 0, out.z); resolveCollisions(p, 0.35, city.colliders);
    player.teleport(p.x, p.z, v.mesh.rotation.y - Math.PI / 2);
    transit.state.playerSeat = null; busPose = null; transit.state.leftBus = v;
    cam.yaw = v.mesh.rotation.y - Math.PI / 2 + 0.6; cam.snap(player.pos);   // street side, looking back at you and the bus
    transit.alightPlayer(v, v.atStop);
  }
  transit.state.onAlight = (stopId) => {
    const stop = stopById[stopId];
    pet.setVisible(true); pet.teleport(player.pos);
    toast(`🔔 ${t('arrived_at')} ${L(stop.name)}`, 'good');
    bus.emit('busRide', { to: stopId }); bus.emit('stopVisited', { id: stopId });
    nav.afterBusRide(player.pos);
  };
  transit.state.onReachStop = (v, stopId) => toast(`🔔 ${L(stopById[stopId].name)} — ${t('walk_to_door')}`, 'good', 6000);
  // keep the doors open while the player is about to get on or off
  transit.state.holdBus = (v) => {
    const st = transit.state;
    if (st.ridingBus === v) { const lz = player.pos.z - BZ; return player.pos.x - BX < -0.2 && BUS.doors.some((d) => Math.abs(lz - d.z) < 1.2); }
    if (st.ridingBus || interior || st.leftBus === v) return false;
    const w = st.waiting;
    if (w && v.atStop === w.stop && (!w.line || w.line === v.line.id) && Math.hypot(player.pos.x - v.pos.x, player.pos.z - v.pos.z) < 18) return true;
    const l = transit.toLocal(v, player.pos.x, player.pos.z);
    return l.x < 0 && l.x > -BUS.W / 2 - 3.5 && Math.abs(l.z) < BUS.L / 2 + 1;
  };
  // world position/rotation of the character from its bus-local position
  function placeInBus(v) {
    const w = transit.toWorld(v, player.pos.x - BX, player.pos.z - BZ);
    player.char.root.position.set(w.x, v.mesh.position.y + BUS.FLOOR + player.pos.y, w.z);
    player.char.root.rotation.y = player.rot + v.mesh.rotation.y;
  }
  const carry = (vec, a, b) => { const c = Math.cos(a.yaw), sn = Math.sin(a.yaw), dx = vec.x - a.x, dz = vec.z - a.z; const lx = dx * c - dz * sn, lz = dx * sn + dz * c; const c2 = Math.cos(b.yaw), s2 = Math.sin(b.yaw); vec.x = b.x + lx * c2 + lz * s2; vec.z = b.z - lx * s2 + lz * c2; };
  const busBlocks = (v) => (x, y, z) => { const l = transit.toLocal(v, x, z); return Math.abs(l.x) > BUS.W / 2 - 0.18 || l.z > BUS.L / 2 - 0.3 || l.z < -BUS.L / 2 + 0.25 || y > v.mesh.position.y + BUS.ROOF - 0.12 || y < BUS.FLOOR + 0.25; };
  const requestStop = () => { const v = transit.state.ridingBus; if (!v) return; transit.state.alightAt = transit.nextStopOf(v, 1); toast(`🔔 ${t('stop_requested')}: ${L(stopById[transit.state.alightAt].name)}`, 'info'); };
  const setAlight = (stopId) => { transit.state.alightAt = stopId; };
  // the old "ride" API from the CityGo app now waits for a real bus
  function rideBus(from, to, line) { waitForBus(from.id, line.id, to.id); }

  // ---------- AI residents ----------
  const residents = createResidents(scene, { transit, onInvite: (b, key) => hud.showInvite(b, INVITES[key], () => { const inv = residents.acceptInvite(b); if (!ctx.hangout.active) ctx.hangout.invite([b.id], inv.place); navigateToPlace(inv.place); bus.emit('inviteAccepted', { bot: b.id }); }, () => residents.declineInvite(b)) });

  // ---------- sleep / rest ----------
  function sleep() {
    const c = clock();
    const target = ((c.hour >= 7 ? 24 : 0) + 7) * 60 - (c.hour * 60 + c.minute);
    rest(target, 100, true);
  }
  // in your own home: lie down in the bed under the blanket, the screen slowly goes black, and 3 seconds later it is over
  // wake = the night is already over: the morning light comes in, and you get up
  function lieInBed(minutes, energy, full, wake) {
    const bed = interior.bed, it = interior;
    input.enabled = false; player.setVehicle(null);
    player.teleport(bed.x, bed.z, 0); player.sitAt({ x: bed.x, z: bed.z, rot: 0, y: bed.y, lie: true, asleep: true });
    const blanket = new THREE.Group(), cloth = toon(bed.color), fold = toon(new THREE.Color(bed.color).lerp(new THREE.Color(0xffffff), 0.35).getHex());
    const top = mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), cloth, 0, 0, 0); top.scale.set(0.39, 0.27, 0.62); blanket.add(top);
    const hem = mesh(new THREE.CapsuleGeometry(0.045, 0.5, 6, 14), fold, 0, 0.13, -0.5); hem.rotation.z = Math.PI / 2; blanket.add(hem);
    const toes = mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), cloth, 0, 0, 0.44); toes.scale.set(0.27, 0.31, 0.2); blanket.add(toes);
    blanket.position.set(bed.x - it.IX, bed.y - 0.02, bed.z - it.IZ + 0.36); it.group.add(blanket);
    const oldPitch = cam.pitch, oldDist = cam.targetDist; cam.yaw = 0.75; cam.pitch = 0.62; cam.targetDist = 3.3; cam.dist = 3.3; cam.snap(player.pos);
    const zz = h('div', { class: 'zzz' }, h('i', {}, 'Z'), h('i', {}, 'z'), h('i', {}, 'z')), night = h('div', { class: `bed-night ${full ? '' : 'nap'}` }), root = document.getElementById('ui');
    root.append(night, zz); document.body.classList.add('asleep');
    if (wake) night.remove(); else requestAnimationFrame(() => requestAnimationFrame(() => night.classList.add('on')));
    const goal = s.time.minutes + minutes; setTimeSpeed(minutes / 3);
    setTimeout(() => {
      catchUp(goal); zz.remove(); saveNow('sleep');
      if (!wake) changeNeeds({ energy, hunger: full ? -20 : -5 });
      if (interior === it) { player.seat = null; player.teleport(bed.up[0], bed.up[1], 0); it.group.remove(blanket); blanket.traverse((o) => o.geometry?.dispose()); cam.yaw = 0.5; cam.pitch = oldPitch; cam.targetDist = oldDist; cam.snap(player.pos); player.char.wave = 1; }
      night.classList.add('morning'); input.enabled = true; document.body.classList.remove('asleep');
      if (!wake) toast(full ? t('good_morning') : t('rested'), 'good');
      setTimeout(() => night.remove(), 1000);
    }, wake ? 2600 : 3000);
  }
  // back in the game after a break: the morning of the next day, in your own bed
  // abroad nobody can teleport home: the way back is a flight, and at night there is the room in the hotel
  function toRoom() {
    const land = regions.abroad(), inHall = regions.id === 'terminal' || regions.id === 'arrivals' || regions.id === 'flight';
    if (regions.riding || player.seat?.lock || inHall) return toast(L({ en: 'You are at the airport. Go out first, and then to your hotel', he: 'אנחנו בשדה התעופה. קודם יוצאים, ואז אפשר להגיע למלון' }), 'info', 4500);
    if (s.cruise && !s.abroad) { closePanel(); return regions.travel('ship', { gate: 'board', kind: { en: 'Back to your cabin', he: 'חוזרים לתא שלך באונייה' } }); }
    const inns = regions.current.places.filter((p) => p.inn || p.type === 'resort'), mine = hotel.myInn(inns), out = (p) => () => { if (interior) { interior.dispose(); interior = null; interiorPlace = null; } const d = doorOf(p); player.teleport(d.x + Math.sin(d.rot) * 2.5, d.z + Math.cos(d.rot) * 2.5, d.rot + Math.PI); cam.yaw = d.rot; cam.snap(player.pos); pet.teleport(player.pos); };
    if (mine) {
      const v = hotel.roomOf(mine); if (interior && interiorPlace?.id === v.id) return toast(L({ en: 'You are already in your room', he: 'אתם כבר בחדר שלכם' }));
      nav.cancel(); setRiding(false); closePanel(); return enter(mine, () => { out(mine)(); toast(L({ en: 'Your hotel room', he: 'החדר שלך במלון' }), 'good'); }, v);
    }
    openPanel({ title: L({ en: 'Where do we sleep abroad?', he: 'איפה ישנים בחו״ל?' }), icon: 'bed', body: h('div', { class: 'home-offer', 'data-noroom': land }, h('p', {}, L({ en: 'From abroad you cannot jump home. Take a room in a hotel here, and this button will always bring you to it. To go home, fly from the airport.', he: 'מחו״ל אי אפשר להשתגר הביתה. לוקחים חדר במלון כאן, והכפתור הזה תמיד יביא אותך אליו. כדי לחזור הביתה טסים משדה התעופה.' })),
      h('div', { class: 'inn-list' }, inns.map((p) => h('button', { class: 'btn', 'data-inn': p.id, onclick: () => { closePanel(); if (regions.riding) return; setRiding(false); fade(out(p)); } }, icon('bed'), L(p.name))))) });
  }
  function wakeUp() {
    const hello = () => toast(L({ en: `Good morning! Day ${clock().day} begins`, he: `בוקר טוב! מתחיל יום ${clock().day}` }), 'good', 5000), home = homePlace(s.profile.home);
    if (farPos && s.abroad) {   // the morning abroad begins in the hotel room, if there is one
      const t1 = performance.now(), wait = setInterval(() => { if (regions.busy && performance.now() - t1 < 15000) return; clearInterval(wait); const inn = regions.id === s.abroad && hotel.myInn(regions.current.places); if (!inn) return hello(); toRoom(); const t2 = performance.now(), look = setInterval(() => { if ((fading || !interior?.bed) && performance.now() - t2 < 12000) return; clearInterval(look); if (interior?.bed) lieInBed(0, 0, true, true); hello(); }, 80); }, 120); return;
    }
    if (farPos || !home) return hello();
    const black = h('div', { class: 'bed-night on now' }), lift = () => { black.classList.remove('now'); black.classList.add('morning'); setTimeout(() => black.remove(), 1100); hello(); }; document.getElementById('ui').append(black); input.enabled = false;
    enter(home, () => { const d = doorOf(home); player.teleport(d.x + Math.sin(d.rot) * 2.5, d.z + Math.cos(d.rot) * 2.5, d.rot); pet.teleport(player.pos); }, isUnit(s.profile.home) ? unitOf(s.profile.home) : undefined);
    const t0 = performance.now(), look = setInterval(() => { if ((fading || !interior) && performance.now() - t0 < 12000) return; clearInterval(look); input.enabled = true; if (interior?.bed) lieInBed(0, 0, true, true); lift(); }, 60);
  }
  function rest(minutes, energy, full = false) {
    if (interior?.bed && (interiorPlace?.home || interiorPlace?.view === 'room' || interiorPlace?.type === 'resort' || interiorPlace?.type === 'cabin')) return lieInBed(minutes, energy, full);
    input.enabled = false;
    const overlay = h('div', { class: 'ride sleep' }, h('div', { class: 'ride-card' }, h('div', { class: 'big' }, full ? '😴' : '🛋️'), h('b', {}, full ? t('sleeping') : t('resting'))));
    document.getElementById('ui').append(overlay);
    const goal = s.time.minutes + minutes; setTimeSpeed(minutes / 3);
    setTimeout(() => {
      catchUp(goal); overlay.remove(); input.enabled = true;
      changeNeeds({ energy, hunger: full ? -20 : -5 });
      toast(full ? t('good_morning') : t('rested'), 'good');
      saveNow('sleep');
    }, 3000);
  }

  // ---------- photos ----------
  const camView = createCamView({ cam, player, renderer, scene, badges: { setVisible: (v) => { city.badges.setVisible(v && !regions.current); regions.current?.badges?.setVisible(v); } }, blocked: () => (transit.state.ridingBus ? null : interior ? interior.blocksCamera : zoneOf().blocksCamera), onShare: (url) => openPhone(ctx, 'social', url) });
  function takePhoto({ filter, sticker, selfie }) {
    const cc = cam.camera, oldP = cc.position.clone(), oldQ = cc.quaternion.clone();
    if (selfie) {   // the camera is held in front of the face
      const r = player.rot + 0.28, y = player.pos.y; player.char.root.rotation.y = player.rot; if (!player.seat) { player.char.wave = 1.2; player.char.animate(0.3, 0); }
      cc.position.set(player.pos.x + Math.sin(r) * 2.7, y + 1.75, player.pos.z + Math.cos(r) * 2.7); cc.lookAt(player.pos.x, y + 1.3, player.pos.z); cc.updateMatrixWorld();
    }
    renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam.camera);
    const src = renderer.domElement;
    const w = 640, hgt = Math.round((w * src.height) / src.width);
    const c = document.createElement('canvas'); c.width = w; c.height = hgt;
    const g = c.getContext('2d');
    g.filter = PHOTO_FILTERS[filter] || 'none';
    g.drawImage(src, 0, 0, w, hgt);
    g.filter = 'none';
    if (sticker) stampSticker(g, sticker, w - 64, 64, 44);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 20px Rubik, Arial'; g.fillText('Lumora Life', 16, hgt - 16);
    if (selfie) { cc.position.copy(oldP); cc.quaternion.copy(oldQ); cc.updateMatrixWorld(); }
    return c.toDataURL('image/jpeg', 0.78);
  }

  // ---------- interaction ----------
  let currentZone = null, busAutoAt = 0;
  function findZone() {
    const p = player.pos;
    if (carried()) return null;
    const rv = transit.state.ridingBus;
    if (rv) {
      const lx = p.x - BX, lz = p.z - BZ;
      if (transit.doorsOpen(rv) && lx < -0.15 && BUS.doors.some((d) => Math.abs(lz - d.z) < d.w / 2 + 0.6)) return { kind: 'busexit' };
      if (player.seat) return null;
      let bi = -1, bd2 = 1.05; const taken = rv.mesh.userData.seatsTaken;
      BUS.seats.forEach((st, i) => { if (taken[i]) return; const d = Math.hypot(lx - st.x, lz - st.z); if (d < bd2) { bd2 = d; bi = i; } });
      return bi >= 0 ? { kind: 'busseat', i: bi } : null;
    }
    if (!interior && !regions.current) for (const v of transit.buses()) {
      if (!transit.doorsOpen(v) || Math.hypot(v.pos.x - p.x, v.pos.z - p.z) > 12) continue;
      const l = transit.toLocal(v, p.x, p.z);
      if (l.x < -BUS.W / 2 + 0.3 && l.x > -BUS.W / 2 - 2.8 && BUS.doors.some((d) => Math.abs(l.z - d.z) < d.w / 2 + 0.8)) return { kind: 'busdoor', v };
    }
    if (!interior && !regions.current) { const z = taxi.zone(p) || parking.washZone(p); if (z) return z; }
    const list = interior ? interior.zones : zoneOf().zones;
    let best = null, bd = Infinity;
    for (const z of list) {
      if (z.kind === 'stall' && !z.active) continue;
      if ((z.kind === 'towel' || z.kind === 'lounger' || z.seat) && player.seat) continue;
      if (z.y0 !== undefined && (player.pos.y < z.y0 || player.pos.y >= z.y1)) continue;   // other storey
      const d = Math.hypot(p.x - z.x, p.z - z.z);
      if (d < z.r && d < bd) { bd = d; best = z; }
    }
    if (!interior) {
      for (const l of litter) if (Math.hypot(p.x - l.x, p.z - l.z) < 2.5) return { kind: 'litter', l };
      const b = residents.nearest(p, 2.8);
      if (b && (!best || Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < bd)) return { kind: 'resident', b };
      const n = npcs.nearest(p, 2.8);
      if (n && (!best || Math.hypot(p.x - n.pos.x, p.z - n.pos.z) < bd)) return { kind: 'npc', npc: n };
      if (!best && player.mode === 'swim') return { kind: 'swim' };
    }
    // any free bench, chair, sofa, swing or hammock close by
    if (!player.seat && (!best || best.kind === 'bus' || (best.kind === 'panel' && bd > 1.1))) {
      const q = nearSeat(p, best ? 1.15 : 1.4); if (q) return { kind: 'sit', q };
    }
    const last = best || (!interior && !regions.current ? parking.zone(p) : null); if (last || player.seat) return last;
    const pal = hangout.nearest(p, 1.9); return pal ? { kind: 'resident', b: pal } : null;   // a friend who is with you: only when there is nothing else to do here
  }
  function nearSeat(p, max) {
    if (player.mode === 'swim' || player.mode === 'dive' || (riding && player.speedNow > 3)) return null;
    let q = null, qd = max;
    for (const c of (interior ? interior.seats : zoneOf().seats) || []) {
      if (Math.abs(c.y - player.pos.y) > 1.2 || ctx.hangout?.seatTaken(c)) continue;
      const d = Math.hypot(p.x - c.x, p.z - c.z); if (d >= qd) continue;
      if (interior ? interior.npcs?.some((n) => { const o = n.c?.root?.position || n.root?.position; return o && Math.hypot(o.x - c.x, o.z - c.z) < 0.45; }) : residents.nearest(c, 0.5) || npcs.nearest(c, 0.5)) continue;   // taken
      qd = d; q = c;
    }
    return q;
  }
  function takeSeat(q) {
    const back = { x: player.pos.x, y: player.pos.y, z: player.pos.z };
    setRiding(false); player.sitAt({ x: q.x, z: q.z, y: q.y, rot: q.rot, seatY: q.h, lie: q.lie, follow: q.follow, back });
    changeNeeds({ energy: 3, fun: q.swing ? 5 : 2 }); bus.emit('relax', { kind: q.lie ? 'hammock' : q.swing ? 'swing' : 'bench' });
  }
  function zoneLabel(z) {
    if (!z) return null;
    switch (z.kind) {
      case 'door': if (z.place.house) return isMine(z.place.id) ? L({ en: `${t('enter')} your home`, he: 'כניסה הביתה' }) : isFree(z.place.id) ? L({ en: `${L(z.place.name)} · free home`, he: `${L(z.place.name)} · בית פנוי` }) : L({ en: `${ownerName(z.place.id)}'s house`, he: `הבית של ${ownerName(z.place.id)}` });
        return `${t('enter')} ${L(z.place.name)}${!z.place.home && !isOpen(z.place) ? ' (' + (z.place.season != null ? seasonText(z.place) : t('closed_now')) + ')' : ''}`;
      case 'elevator': return L({ en: 'Call the elevator', he: 'להזמין מעלית' });
      case 'stairs': return L({ en: 'Stairs', he: 'מדרגות' });
      case 'aptdoor': return isMine(z.id) ? L({ en: `Enter your apartment ${unitLabel(z.id)}`, he: `להיכנס לדירה שלך ${unitLabel(z.id)}` }) : isFree(z.id) ? L({ en: `Apartment ${unitLabel(z.id)} · free`, he: `דירה ${unitLabel(z.id)} · פנויה` }) : L({ en: `Apartment ${unitLabel(z.id)} · ${ownerName(z.id)}`, he: `דירה ${unitLabel(z.id)} · ${ownerName(z.id)}` });
      case 'exit': return interiorPlace?.type === 'hotelfloor' ? (interiorPlace.view === 'room' ? L({ en: 'To the hallway', he: 'ליציאה למסדרון' }) : L({ en: 'Elevator', he: 'מעלית' })) : interiorPlace?.apt ? L({ en: 'To the hallway', he: 'ליציאה למסדרון' }) : interiorPlace?.type === 'hall' ? L({ en: 'Stairs', he: 'מדרגות' }) : t('exit');
      case 'work': case 'class': return z.label;
      case 'staffonly': return z.open ? null : L({ en: 'Staff only', he: 'לעובדים בלבד' });
      case 'panel': return z.place ? t('zone_visit', { n: L(z.place.name) }) : t('zone_' + (z.label || 'counter'));
      case 'board': return t('read_board');
      case 'bus': { const a = transit.arrivals(z.stop.id)[0]; return `${L(z.stop.name)}${a ? ` · ${a.line.id} ${a.min <= 0 ? t('bus_here') : a.min + "'"}` : ''}`; }
      case 'stall': return fest.riding || city.playground.riding ? null : L(z.label);
      case 'npc': return `${t('talk_to')} ${L(z.npc.name)}`;
      case 'resident': return `${t('talk_to')} ${z.b.username}`;
      case 'secret': return t('investigate');
      case 'lake': return t('lake_look');
      case 'litter': return t('pick_litter');
      case 'towel': return t('lie_towel');
      case 'lounger': return t('sit_lounger');
      case 'sit': return z.q.lie ? L({ en: 'Lie in the hammock', he: 'לשכב בערסל' }) : z.q.swing ? L({ en: 'Swing', he: 'להתנדנד בנדנדה' }) : L({ en: 'Sit down', he: 'לשבת' });
      case 'dive': return t('dive_board');
      case 'swim': return null;
      case 'busdoor': return `${t('board_bus')} ${z.v.line.id} · ${L(z.v.line.dest)}`;
      case 'busexit': return t('exit_bus');
      case 'busseat': return t('sit_seat');
    }
    return null;
  }
  function interact() {
    const z = currentZone;
    if (panelOpen() || busy || fading || lifting || regions.busy || cinema.active || school.active || (classes.active && !(classes.active.hunting && (z?.kind === 'class' || z?.kind === 'exit')))) return;
    if (transit.state.ridingBus && !z) { if (player.seat) return; requestStop(); return; }
    if (!z) return;
    if (z.kind === 'sit') return takeSeat(z.q);
    if (z.kind === 'busdoor') return boardBus(z.v);
    if (z.kind === 'busexit') return exitBus();
    if (z.kind === 'busseat') { const st = BUS.seats[z.i]; player.sitAt({ x: BX + st.x, z: BZ + st.z + 0.02, rot: st.rot, y: st.bench ? 0.17 : 0, seatY: 0.47 }); transit.state.playerSeat = z.i; cam.yaw = transit.state.ridingBus.mesh.rotation.y + (st.x < 0 ? 0.95 : -0.95); cam.pitch = 0.3; return; }
    if (z.kind === 'door') { if (z.place.house) return houseDoor(z.place); enter(z.place); }
    else if (z.kind === 'elevator') openLift(placeById[interiorPlace.building || interiorPlace.id]);
    else if (z.kind === 'stairs') openStairs(placeById[interiorPlace.building]);
    else if (z.kind === 'aptdoor') aptDoor(z.id);
    else if (z.kind === 'exit') exitInterior();
    else if (z.kind === 'panel' && z.tab === 'mayor') mayor.open(interior);
    else if (z.kind === 'panel') openPlacePanel(z.place || interiorPlace, z.tab, ctx);
    else if (z.kind === 'work') work.interact(z);
    else if (z.kind === 'class') z.act();
    else if (z.kind === 'staffonly') { if (!z.open) toast(L({ en: 'Staff only — this area is for employees of this place', he: 'לעובדים בלבד – האזור הזה מיועד לעובדי המקום' }), 'bad'); }
    else if (z.kind === 'board') openBoard(ctx);
    else if (z.kind === 'bus') { bus.emit('stopVisited', { id: z.stop.id }); openPhone(ctx, 'citygo', nav.active && nav.phase === 'atStop' ? nav.target.toStop.id : null); }
    else if (z.kind === 'stall') { if (fest.riding || city.playground.riding) return; if (z.id.startsWith('pg_')) setRiding(false); z.act(); }
    else if (z.kind === 'npc') talk(z.npc);
    else if (z.kind === 'resident') { residents.talkTo(z.b); s.stats.talks++; markDirty(); player.char.wave = 1; bus.emit('talk', { name: z.b.username }); openResident(ctx, residents, z.b); }
    else if (z.kind === 'secret') {
      discover('secret_fox');
      const night = sky.night > 0.5;
      if ((s.quests.secret || 0) === 2 && night) { advanceSecret('findDen'); toast('🦊 ' + t('fox_found'), 'good', 6000); }
      else openPanel({ title: L(placeById.secret_fox.name), icon: '🦊', body: h('p', {}, s.quests.secretDone ? t('den_after') : night ? t('den_night_early') : t('den_day')) });
    } else if (z.kind === 'lake') { discover('lake'); changeNeeds({ fun: 8 }); openPanel({ title: L(placeById.lake.name), icon: '🦆', body: h('p', {}, t('lake_text')) }); }
    else if (z.kind === 'litter') { scene.remove(z.l.mesh); litter.splice(litter.indexOf(z.l), 1); bus.emit('litter'); toast('♻️ +1', 'good'); }
    else if (z.kind === 'towel' || z.kind === 'lounger') { setRiding(false); player.sitAt({ x: z.x, z: z.z, rot: z.rot, y: z.y, lie: z.kind === 'towel' }); changeNeeds({ energy: 4, fun: 3 }); bus.emit('relax', { kind: z.kind }); }
    else if (z.kind === 'dive') { setRiding(false); player.teleport(z.x - 1.6, z.z, -Math.PI / 2); player.pos.y = 1.05; player.launch(-4.2, 9.5, 0); changeNeeds({ fun: 6 }); bus.emit('dive'); }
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
    openPanel({ title: name, icon: 'chat', body: h('div', { class: 'dialog' }, h('p', {}, text), h('button', { class: 'btn', onclick: closePanel }, t('bye'))) });
    changeNeeds({ fun: 2 });
    bus.emit('talk', { name });
  }
  // jump / dive buttons for touch
  const jump = () => { input.jump = true; };

  // ---------- context passed to UI ----------
  const ctx = {
    player: () => player.pos, playerRot: () => player.rot, face: (r) => { player.rot = r; }, nav, transit, residents,
    openMap: (focus) => openMap(ctx, focus), openPhone: (app, arg) => openPhone(ctx, app, arg), openGuide,
    navigate, navigateToPlace, fastTravel, cancelNav: () => { nav.cancel(); toast(t('nav_cancelled')); },
    // free, instant teleport home (from the street or from inside any building)
    goHome: () => {
      if (interior && interiorPlace.home) return toast(t('already_home'));
      if (transit.state.ridingBus) return toast(t('home_tp_bus'), 'bad');
      if (carried()) return;
      if (regions.abroad()) return toRoom();
      const home = homePlace(s.profile.home); if (!home) return toast(L({ en: 'You have no home yet. Walk up to a free house to choose one', he: 'עדיין אין לך בית. אפשר לגשת לבית פנוי ולבחור אותו' }), 'info', 5000);
      nav.cancel(); setRiding(false);
      enter(home, () => {
        if (interior) { interior.dispose(); interior = null; interiorPlace = null; }
        regions.close(); const d = doorOf(home); player.teleport(d.x + Math.sin(d.rot) * 2.5, d.z + Math.cos(d.rot) * 2.5, d.rot); pet.teleport(player.pos);
        toast(t('home_tp'), 'good');
      }, isUnit(s.profile.home) ? unitOf(s.profile.home) : undefined);
    },
    classes, school, hotel, clinic, startShift, endShift: (force) => work.end(force), working: () => work.active, refreshAccess: () => interior?.setAccess(staffRole(interiorPlace)),
    abroad: () => regions.abroad(), inOwnHome: () => !!(interior && interiorPlace?.home), openHomeDesign: (tab) => openHomeDesign(ctx, tab),
    interact, jump, openCamera: (o) => camView.open(o), rideBus, waitForBus, requestStop, setAlight, exitBus, sleep, rest, takePhoto, rebuildHome,
    openPets: (tab) => hud.openPets(tab),
    refreshLook: () => { player.char.setLook(s.look); bus.emit('look'); },
    atStop: () => !interior && !regions.current && BUS_STOPS.find((b) => Math.hypot(b.pos[0] - player.pos.x, b.pos[1] - player.pos.z) < 8) || null,
    nearestStopId: () => nearestStop(player.pos).id,
    navigateToNearestStop: () => { const b = nearestStop(player.pos); navigate({ x: b.pos[0], z: b.pos[1], name: L(b.name) }, 'walk'); },
    toggleVehicle: () => { if (interior) return toast(t('vehicle_inside'), 'bad'); if (player.mode !== 'ground' || carried()) return; if (riding && !regions.current) { setRiding(false); parking.leaveHere(); } else setRiding(!riding); },
    vehiclesChanged: () => { if (riding) setRiding(true); parking.sync(); },
    projectsChanged: applyProjects,
    cityTaskChanged: syncLitter,
    petTrick: (n) => pet.doTrick(n),
    wave: () => (player.char.wave = 1.2),
    setRiding: (v) => setRiding(v), dance: () => { player.dancing = true; bus.emit('danced'); },
    applyQuality: async () => { s.settings.qualityChosen = 'user'; markDirty(); await saveNow('quality'); location.reload(); },
    applyHelp: () => hud.applyHelp(),
    indoor: () => !!interior,
    swimming: () => player.mode === 'swim' || player.mode === 'dive',
  };
  regions = ctx.regions = createRegions({ get mayor() { return ctx.mayor; }, scene, player, cam, city, transit, pet, nav, bus, ctx, drawIcon, sky, fade, setRiding, npcs, residents, enter: (p) => enter(p), sleep: () => sleep(), openPlace: (p, tab) => openPlacePanel(p, tab || 'main', ctx), openMap: () => openMap(ctx), openPhone: (a) => openPhone(ctx, a), celebrate: () => celebration.start?.(),
    fadeOn: (on) => fadeEl.classList.toggle('on', on), prepare: (root) => warm.place(root, player.pos, true), hidePeople: () => { npcs.setVisible(false); residents.setVisible(false); for (const m of questMarks) m.s.visible = false; },
    goRoom: () => ctx.goHome(), leaveInterior: () => { if (work.active) work.end(true); if (interior) { interior.dispose(); interior = null; interiorPlace = null; } } });
  embeds = ctx.embeds = createEmbeds({ scene, player, city, makeApi: regions.makeApi, bindQuests: regions.bindQuests, onBuilt: (a) => setNavObstacles(a.K.out.colliders.map((c) => (c.r !== undefined ? { ...c, x: c.x + a.dx, z: c.z + a.dz } : { minX: c.minX + a.dx, maxX: c.maxX + a.dx, minZ: c.minZ + a.dz, maxZ: c.maxZ + a.dz })), 0.7, true) });
  taxi = ctx.taxi = createTaxi({ scene, transit, player, cam, city, nav, bus, pay: (n, l) => cityRule('bus') || pay(n, l), fare: TAXI_FARE, fade, setRiding, fx, addXP, resolve: (q) => resolveCollisions(q, 0.6, city.colliders) });
  taxi.hail = (o) => { hailed = o; toast(L({ en: 'Where to? Choose a place on the map and press Taxi', he: 'לאן נוסעים? בוחרים מקום במפה ולוחצים על מונית' }), 'info', 5000); openMap(ctx); };
  cable = ctx.cable = createCable({ city, player, cam, pay, bus, addXP, changeNeeds, setRiding, nav });
  parking = ctx.parking = createParking({ scene: city.root, city, player, pay, ctx, setRiding, isRiding: () => riding, homeDoor: () => { const o = homeSpot(s.profile.home); return o ? doorOf(o) : null; }, changeNeeds, addXP, fade }); placeById.pk_garage.brushing = () => parking.washing(); parking.sync(); setInterval(() => parking.sync(), 5000); bus.on('homeMoved', () => parking.sync());
  const pushOut = (p, r) => { transit.pushOut(p, r); taxi.pushOut(p, r); };
  bus.on('region', () => { taxi.cancel(); cable.cancel(); });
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
  const fest = createFestival({ scene, colliders: city.colliders, zones: city.zones, player, cam, onStall: (x) => openFestStall(x, ctx), onShow: joinShow, onRide: () => {
    if (fest.riding) return; if (!pay(4, L({ en: 'Carousel', he: 'קרוסלה' }))) return toast(t('no_money'), 'bad'); setRiding(false); fest.startRide(); changeNeeds({ fun: 18 }); addXP(10); toast(L({ en: 'Hold on tight! Move to get off', he: 'להחזיק חזק! זזים כדי לרדת' }), 'good');
  } });
  ctx.fest = fest;
  city.playground.bind(player, (r) => {
    if (r.all) toast(L({ en: 'Playground champion! You tried everything: +40 ₪', he: 'אלוף גן השעשועים! ניסית את כל המתקנים: +40 ₪' }), 'good', 6000);
    else if (r.first) toast(L({ en: `Fun! ${r.n} of 8 play areas today`, he: `איזה כיף! ${r.n} מתוך 8 מתקנים היום` }), 'good');
  });
  const ceremony = ctx.ceremony = createCeremonies({ scene, player, cam, colliders: city.colliders, zones: city.zones });
  bus.on('hour', ceremony.hour);
  const mayor = ctx.mayor = createMayor({ scene, player, cam, colliders: city.colliders, zones: city.zones, embeds, people: () => npcs.list.filter((n) => n.special).map((n) => n.pos), navigate: (a) => ctx.navigate(a), enterHall: () => navigateToPlace('cityhall') });
  const filmdays = ctx.filmdays = createFilmDays({ scene, player, cam, colliders: city.colliders, zones: city.zones, input, navigate: (a, m) => ctx.navigate(a, m), fade: (on) => fadeEl.classList.toggle('on', on), host: { refresh: () => ctx.refreshLook(), wardrobe: () => openWardrobe(ctx, t('wardrobe')), shop: () => navigateToPlace('boutique'), free: () => input.enabled !== false && !carried() && !interior?.cinema && !cinema?.active, away: () => !!regions.current || !!interior, leave: async (pos) => { if (work.active) work.end(true); if (regions.current || interior) await regions.travel('city', { pos, quiet: true }); if (riding) setRiding(false); } } });
  bus.on('hour', filmdays.hour);
  // the clear sign of everything that is on right now
  const marks = ctx.marks = createEventMarks({ scene, player, camera: cam.camera, root: document.querySelector('.hud'), navigate: (a, m) => ctx.navigate(a, m), sources: () => {
    const list = [...ceremony.marks(), ...filmdays.marks(), ...mayor.marks()].filter((q) => q.live).map((q) => ({ ...q, id: q.icon + Math.round(q.x) + '_' + Math.round(q.z) })), F = worldEvents.F || {};
    if (F.market) list.push({ id: 'fair', x: 0, z: 0, to: [9, 9], icon: 'tent', color: '#e0368f', name: F.theme.name });
    if (F.show) list.push({ id: 'show', x: 18, z: 16, to: [10.5, 8.5], icon: SHOWS[F.show].icon, color: SHOWS[F.show].color, name: SHOWS[F.show].name });
    return list;
  } });
  function worldEvents(c) {
    const F = festNow(c); worldEvents.F = F;
    if (F.market) fest.open(F.theme); else fest.close();
    city.setFest(!!F.market); fest.setShow(F.show); fest.fireworks = F.fireworks || mayor.fireworks(); city.setConcert(!!F.show);
    worldEvents.concert = !!F.show; worldEvents.fair = !!F.market;
    if (F.market) addNews({ key: 'fair' + c.day, icon: '🎪', title: { en: `${F.theme.name.en} is open in Star Plaza!`, he: `${F.theme.name.he} נפתח בכיכר!` }, body: { en: 'Stalls, prize games, a carousel and gifts until 23:00.', he: 'דוכנים, משחקי פרסים, קרוסלה ומתנות עד 23:00.' } });
    if (F.show) addNews({ key: 'show' + F.show + c.day, icon: '🎤', title: { en: `On the plaza stage now: ${SHOWS[F.show].name.en}`, he: `עכשיו על במת הכיכר: ${SHOWS[F.show].name.he}` } });
    if (F.fireworks) { addNews({ key: 'fire' + c.day, icon: '✨', title: { en: 'Fireworks over the plaza!', he: 'זיקוקים מעל הכיכר!' } }); if (!interior && !regions.current && worldEvents.fired !== c.day) toast(L({ en: 'The fireworks are starting! Look up over the plaza', he: 'הזיקוקים מתחילים! להסתכל לשמיים מעל הכיכר' }), 'good', 5000); worldEvents.fired = c.day; }
    if (c.season === 1 && c.hour === 10) addNews({ key: 'pool' + c.day, icon: '🏊', title: { en: 'Splash Lagoon is open – lifeguard on duty', he: 'לגונת ספלאש פתוחה – מציל במשמרת' }, body: { en: 'Try the diving board! Hold C to dive underwater.', he: 'נסו את המקפצה! החזיקו C כדי לצלול מתחת למים.' } });
  }
  // the snow mountain closes when winter ends and the desert when summer ends: whoever is still there gets a ride home
  const seasonGates = (c) => {
    for (const p of PLACES) if (p.season != null) {
      if (c.dayOfSeason === 1 && c.season === p.season) { addNews({ key: 'open' + p.id + c.day, icon: p.icon, title: { en: `${p.name.en} has appeared in Lumora!`, he: `${p.name.he} הופיע בלומורה!` }, body: { en: 'It is here for 7 days and then it is gone. Look for it on the map.', he: 'הוא כאן ל־7 ימים ואז נעלם. מחפשים אותו במפה.' } }); }
      if (c.season !== p.season && regions.id === p.travel) { toast(L({ en: `The season is over and ${p.name.en} is gone. See you next year!`, he: `העונה נגמרה ו${p.name.he} נעלם. נתראה בשנה הבאה!` }), 'info', 6000); regions.travel('city', { place: p.id }); }
    }
  };
  bus.on('hour', worldEvents); bus.on('day', worldEvents);
  bus.on('hour', () => tickEggs());
  bus.on('eggReady', (e) => { toast(`🐣 ${t('egg_ready_toast', { n: L(eggById[e.type].name) })}`, 'good', 6000); addNews({ key: 'eggready' + e.id, icon: '🐣', title: { en: 'An egg is about to hatch! Open Pets → Nursery.', he: 'ביצה עומדת לבקוע! פותחים חיות ← משתלת ביצים.' } }); });
  bus.on('day', (c) => {
    city.setSeason(c.season); seasonGates(c);
    if (s.time.paid === c.day) return; s.time.paid = c.day;   // once a day, also when the page is loaded again
    if (s.bank.savings > 0) { const i = Math.max(1, Math.round(s.bank.savings * 0.02)); s.bank.savings += i; s.bank.history.unshift({ t: s.time.minutes, a: i, label: 'interest', acc: 'savings' }); }
    for (const p of s.pets) p.hunger = Math.max(0, p.hunger - 25);
    tickEggs();
    if (c.dayOfSeason === 1) addNews({ key: 'season' + c.day, icon: ['🌸', '☀️', '🍂', '❄️'][c.season], title: { en: `A new season begins in Lumora`, he: 'עונה חדשה מתחילה בלומורה' }, body: { en: 'Trees and parks change color. Check the Events app for the seasonal festival!', he: 'העצים והפארקים מחליפים צבע. בדקו באפליקציית האירועים את הפסטיבל העונתי!' } });
    markDirty();
  });
  worldEvents(clock());
  if (!s.news.length) addNews({ key: 'welcome', icon: '👋', mayor: true, title: { en: 'The Mayor welcomes new residents!', he: 'ראש העיר מברך את התושבים החדשים!' }, body: { en: 'Visit City Hall to help build a Ferris wheel, a pier and new plaza gardens.', he: 'בקרו בעירייה ועזרו לבנות גלגל ענק, מזח וגינות חדשות בכיכר.' } });
  addNews({ key: 'buses2', icon: '🚌', title: { en: 'New: 4 real bus lines with live arrival times', he: 'חדש: 4 קווי אוטובוס אמיתיים עם זמני הגעה חיים' }, body: { en: 'Wait at any stop, board with E and ride across the city. Line maps are in CityGo.', he: 'חכו בתחנה, עלו עם E ונסעו ברחבי העיר. מפות הקווים נמצאות ב-CityGo.' } });

  const celebration = createCelebration(scene, player);
  watchInbox({ open: (m) => openPhone(ctx, 'mail', m), sound: () => { if (s.settings.sound !== false) [880, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'sine', 0.1, i * 0.09)); } });
  const friendSays = (b, text) => notifyMessage({ from: b.name, text, img: residents.portraitOf(b), onOpen: () => openResident(ctx, residents, b) });
  bus.on('friendMsg', ({ b, text }) => friendSays(b, text));
  bus.on('inviteSent', ({ bot }) => { const b = residents.byId[bot], R = [{ en: 'Yay! I am on my way!', he: 'איזה כיף! כבר בדרך!' }, { en: 'Thanks for the invite, see you in a moment!', he: 'תודה על ההזמנה, נתראה עוד רגע!' }, { en: 'Sounds great, coming!', he: 'נשמע מעולה, אני בדרך!' }]; if (b) setTimeout(() => friendSays(b, R[b.idx % 3]), 900); });
  // the place where other players can see you: the same street, world, shop or hotel floor. rooms, homes and the plane are private
  const online = ctx.online = createOnline({ scene, api, player, ctx, where: () => (interior ? (interiorPlace.home || interiorPlace.apt || interiorPlace.view === 'room' ? '' : 'in:' + interiorPlace.id) : regions.current ? (regions.busy || regions.id === 'flight' ? '' : regions.id + (regions.current.params?.at ? ':' + regions.current.params.at : '')) : player.hidden ? '' : 'city') });
  const hangout = ctx.hangout = createHangout({ scene, camera: cam.camera, player, residents, transit,
    env: () => { const W = zoneOf(), at = interior || regions.current || city; return { world: interior ? 'in' : regions.current ? regions.id : 'city', key: at, place: interiorPlace?.building || interiorPlace?.id, indoor: !!interior, home: !!(interior && interiorPlace?.home && isMine(interiorPlace.id)), spawn: interior?.spawn, zones: at.zones || W.zones, colliders: interior ? interior.colliders : W.colliders, bounds: interior ? interior.bounds : W.bounds, seats: interior ? interior.seats : W.seats, vehicle: riding, t: city.time(),
      busy: !!(transit.state.ridingBus || player.hidden || player.seat?.lock || cinema.active || taxi.riding || cable.riding || regions.busy || regions.riding || fading || lifting || classes.active || work.active), stop: !!(player.seat?.asleep || work.active) }; },
    api: { dance: () => ctx.dance(), photo: () => ctx.openCamera({ side: 'front' }), music: partyMusic, goHome: () => ctx.goHome(), go: (id) => navigateToPlace(id), occupied: (q) => (interior ? !!interior.npcs?.some((n) => n.root && Math.hypot(n.root.position.x - q.x, n.root.position.z - q.z) < 0.45) : !!npcs.nearest(q, 0.5)) } });
  bus.on('levelUp', (lvl) => celebration.start(lvl));
  bus.on('lang', () => { fest.refresh(); city.refreshSigns(); transit.refreshSigns(); regions.refreshSigns(); embeds.refreshSigns(); });
  bus.on('saveFailed', () => toast(t('save_failed'), 'bad'));

  // water feedback
  player.onSplash = (x, y, z, k) => fx.splash(x, y, z, k);
  player.onMode = (m, prev) => {
    if (m === 'swim' && prev !== 'dive') { setRiding(false); bus.emit('swim', { kind: waterKind(player.pos.x, player.pos.z) }); if (!s.swimTipShown) { s.swimTipShown = true; markDirty(); toast(t('swim_tip'), 'info', 6000); } }
    if (m === 'dive') bus.emit('dive');
  };

  // first-time welcome
  if (!s.welcomed) {
    s.welcomed = true; markDirty();
    openPanel({ title: t('welcome_title', { n: s.profile.charName }), icon: 'hand', body: h('div', { class: 'dialog' }, h('p', {}, t('welcome_text', { h: L(home.name) })), h('button', { class: 'btn primary', onclick: closePanel }, t('lets_go'))) });
  }

  // ---------- main loop ----------
  deferCharacters(false); dressWaiting(player.pos, 90);   // whoever stands next to you is ready from the first moment
  // everything heavy happens here, behind the loading screen, and not later in the middle of a walk
  {
    const T0 = performance.now(), log = warm.log = {}, mark = (k) => { log[k] = Math.round(performance.now() - T0) + '/' + warm.names(); };
    if (Qn !== 'low') for (const a of embeds.list) { await embeds.build(a); mark('area ' + a.id); await breathe(); }
    embeds.update(0, player.pos, sky.night, !!farPos); setProgress(90); await breathe(); rig.update(0, player.pos, false); scene.updateMatrixWorld();
    if (Qn !== 'low') for (const t1 = performance.now(); dressWaiting(player.pos, 220) && performance.now() - t1 < 4000;) await breathe(); mark('people');
    await warm.programs(scene, 9000); mark('programs'); setProgress(94); await breathe(); warm.picture(scene, Qn !== 'low'); mark('picture'); setProgress(97); await breathe(); await warm.rooms(6000); mark('rooms'); setProgress(100);
  }
  let last = performance.now(); let walkAcc = 0; let needT = 0; let rippleT = 0; let swimAcc = 0; 
  loading.classList.add('hide');
  const camTarget = new THREE.Vector3();
  let resting = false;
  function loop() {
    requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!interior) dressWaiting(player.pos);
    tickTime(dt);
    // a big 3D game covers the screen: the city rests and gives its memory on the graphics card to the game
    if (stageOpen()) { if (!resting) { resting = true; renderer.setPixelRatio(0.05); } return; } if (resting) { resting = false; picture.resize(); }
    const c = clock();
    const indoor = !!interior, far = regions.current, W = zoneOf();
    const wt = city.time();
    const rideV = transit.state.ridingBus;
    // movement
    player.slow = s.needs.energy < 10 ? 0.7 : 1;
    const before = player.walked, swumBefore = player.swum;
    if (!rideV) player.update(dt, cam.yaw, indoor ? interior.colliders : W.colliders, indoor ? interior.bounds : W.bounds, { pushOut: indoor || far ? null : pushOut });
    else { player.update(dt, cam.yaw - rideV.mesh.rotation.y, busCol, busBounds); if (!player.seat) transit.state.playerSeat = null; }
    const here = rideV ? hereV.set(rideV.pos.x, 0, rideV.pos.z) : player.pos;
    const moved = player.walked - before;
    if (moved > 0) { s.stats.walked += moved; walkAcc += moved; if (walkAcc > 5) { bus.emit('walk', { amount: walkAcc }); walkAcc = 0; markDirty(); } }
    const swum = player.swum - swumBefore;
    if (swum > 0) { s.stats.swum = (s.stats.swum || 0) + swum; swimAcc += swum; if (swimAcc > 10) { bus.emit('swimDist', { amount: swimAcc }); swimAcc = 0; markDirty(); } }
    if (indoor) interior.update(dt, player.pos);
    celebration.update(dt);
    work.update(dt); classes.update(dt); school.update(dt); hotel.update(dt); clinic.update(dt);
    // needs decay (per game minute)
    needT += dt;
    if (needT > 5) { changeNeeds({ hunger: player.mode === 'swim' ? -0.5 : -0.35, energy: player.mode === 'swim' ? -0.4 : player.seat ? 0.6 : -0.25, fun: player.mode === 'swim' || player.mode === 'dive' ? 0.4 : -0.2 }); needT = 0; }
    // world
    if (far && !indoor) regions.update(dt, sky.night); else regions.updateRide(dt);
    embeds.update(dt, player.pos, sky.night, indoor || !!far);
    if (!indoor && !far) {
      city.update(dt, here);
      city.badges.update(wt, cam.camera.position);
      for (const m of questMarks) { m.s.visible = m.n.c.root.visible; m.s.position.set(m.n.pos.x, m.n.c.root.position.y + 2.45 + Math.sin(wt * 2.4) * 0.12, m.n.pos.z); }
      taxi.update(dt); cable.update(dt); parking.update(dt); transit.update(dt, rideV || taxi.riding || cable.riding ? null : player.pos, taxi.peds(), cam.camera.position);
      if (rideV) placeInBus(rideV);
      transit.tickBoards(dt, here);
      npcs.update(dt, here, { concert: worldEvents.concert, stage: city.stagePos });
      residents.update(dt, here, { indoor, colliders: city.colliders, t: wt, busy: panelOpen() || !!rideV || hangout.active });
      // waiting at a stop: board when our bus has its doors open
      const w = transit.state.waiting;
      if (w && !rideV) {
        const stop = stopById[w.stop];
        if (Math.hypot(stop.pos[0] - player.pos.x, stop.pos[1] - player.pos.z) > 16) { transit.state.waiting = null; toast(t('left_stop')); }
        else { const v = transit.busAtStop(w.stop, w.line); if (v && w.told !== v.id) { w.told = v.id; toast(`🚌 ${t('line')} ${v.line.id} ${t('bus_here')} — ${t('walk_to_door_board')}`, 'good', 6000); } }
      }
    }
    {   // water effects (outdoors and in the hotel pool)
      rippleT -= dt;
      if (player.mode === 'swim' || player.mode === 'wade') { if (rippleT <= 0 && (player.speedNow > 0.5 || player.mode === 'swim')) { rippleT = player.speedNow > 0.5 ? 0.28 : 0.9; fx.ripple(player.pos.x, player.water, player.pos.z, player.mode === 'swim' ? 1 : 0.6); } }
      if (player.mode === 'dive' && Math.random() < dt * 8) fx.bubble(player.pos.x, player.pos.y + 1.6, player.pos.z, player.water ?? 0);
      if (!indoor && !far) for (const b of residents.list) if (b.mode === 'swim' && b.c.root.visible && Math.random() < dt * 1.2) fx.ripple(b.pos.x, (waterAt(b.pos.x, b.pos.z, wt) ?? 0), b.pos.z, 0.8);
    }
    fx.update(dt);
    const region = districtAt(player.pos.x, player.pos.z);
    const camPos = rideV ? rideV.pos : player.pos;
    const night = sky.update(dt, c.frac, { x: indoor ? 0 : camPos.x, z: indoor ? 0 : camPos.z, indoor }, weatherFor(c.day), region, indoor ? null : far ? far.def.sky : embeds.pal());
    city.setNight(night); transit.setNight(night); fest.update(dt, night, indoor || !!far); ceremony.update(dt, indoor || !!far); mayor.update(dt, night, indoor || !!far); filmdays.update(dt, indoor || !!far); city.playground.update(dt, night, indoor || !!far);
    rideFx.update(dt, { riding: riding && !indoor && !rideV, player, night, unitText: L({ en: 'km/h', he: 'קמ״ש' }), sound: s.settings.sound !== false });
    if (!rideV) pet.update(dt, player);
    nav.update(dt, rideV ? rideV.pos : player.pos, indoor || !!far);
    // discover places & zones
    if (!indoor && !rideV && !far) {
      for (const p of PLACES) { if (s.discovered[p.id] || p.secret || p.house || (p.season != null && !isOpen(p))) continue; const d = doorOf(p); if (Math.hypot(d.x - player.pos.x, d.z - player.pos.z) < 14) discover(p.id); }
      if (Math.hypot(player.pos.x, player.pos.z) < 26) bus.emit('reachPlace', { id: 'plaza' });
      if (worldEvents.concert && Math.hypot(player.pos.x - city.stagePos.x, player.pos.z - city.stagePos.z) < 14 && !s.events.attended[worldEvents.F.show + c.day]) {
        s.events.attended[worldEvents.F.show + c.day] = true; changeNeeds({ fun: 30 }); addXP(25); toast(L({ en: `You are at the show: ${SHOWS[worldEvents.F.show].name.en}`, he: `הגעת למופע: ${SHOWS[worldEvents.F.show].name.he}` }), 'good'); markDirty();
      }
    }
    currentZone = findZone();
    // walk straight in through an open bus door (no button needed)
    if (currentZone?.kind === 'busdoor' && player.speedNow > 0.5 && !player.seat && performance.now() > busAutoAt) {
      const v = currentZone.v, l = transit.toLocal(v, player.pos.x, player.pos.z), ahead = transit.toLocal(v, player.pos.x + Math.sin(player.rot), player.pos.z + Math.cos(player.rot));
      if (l.x > -BUS.W / 2 - 1.3 && ahead.x - l.x > 0.45) { busAutoAt = performance.now() + 2500; boardBus(v); }
    }
    {
      const z = currentZone, k = z && (z.kind === 'door' || z.kind === 'exit') ? z.kind + (z.id || '') : null;
      if (!k) { autoHold = false; autoKey = null; }
      else {
        // enter when the player walks towards the door (not when dropped there by a teleport / taxi, nor when walking away)
        const d = Math.hypot(player.pos.x - z.x, player.pos.z - z.z);
        if (k !== autoKey) { autoKey = k; autoD = d; }
        autoD = Math.max(autoD, d);
        if (!autoHold && !(riding && player.speedNow > 7) && d < autoD - 0.3 && player.speedNow > 0.4 && !busy && !panelOpen() && !player.seat && (player.mode === 'ground' || player.mode === 'air')) { autoHold = true; interact(); }   // once per approach
      }
    }
    // camera
    if (rideV) {
      // the camera rides along: carried by the bus motion, kept inside its shell
      const pose = { v: rideV, x: rideV.mesh.position.x, z: rideV.mesh.position.z, yaw: rideV.mesh.rotation.y };
      if (busPose && busPose.v === rideV) { carry(cam.camera.position, busPose, pose); carry(cam.look, busPose, pose); cam.yaw += pose.yaw - busPose.yaw; }
      busPose = pose;
      camTarget.copy(player.char.root.position);
      cam.update(dt, camTarget, false, busBlocks(rideV), { headH: player.seat ? 1.12 : 1.5, minD: 0.45, t: wt });
    }
    else {
      const sw = player.mode === 'swim' || player.mode === 'dive';
      camTarget.set(player.pos.x, player.pos.y, player.pos.z);
      cam.update(dt, camTarget, indoor, indoor ? interior.blocksCamera : W.blocksCamera, { headH: sw ? 1.0 : player.seat?.asleep ? 0.2 : player.seat?.lie ? 0.45 : player.seat ? 1.05 : 1.45, swim: sw, maxY: player.mode === 'dive' && player.water != null && player.pos.y < player.water - 1.3 ? player.water - 0.3 : null, t: wt, heading: riding && player.speedNow > 1 ? player.rot : undefined, rush: riding && !indoor ? Math.min(1, player.speedNow / 44) : 0 });
    }
    cinema.update(dt); hangout.update(dt); online.update(dt);
    if (!indoor && cam.override) cam.override(dt, cam.camera); else if (indoor && cam.close) cam.close(dt, cam.camera);
    fx.setUnderwater(!indoor && !cam.override && cam.underwater, scene);
    marks.update(dt, indoor || !!far || !!cam.override);
    hud.update(dt, { prompt: zoneLabel(currentZone), nav, pos: rideV ? rideV.pos : player.pos, rot: player.rot, camYaw: cam.yaw, indoor, riding, mode: player.mode, seated: !!player.seat,
      ride: rideV ? { v: rideV, next: transit.nextStopOf(rideV, 1), alight: transit.state.alightAt, atStop: rideV.atStop } : null,
      waiting: transit.state.waiting, zoneKind: currentZone?.kind });
    // save position
    if (regions.pending) s.pos = regions.pending;
    else s.pos = far ? { x: indoor ? outsidePos.x : player.pos.x, z: indoor ? outsidePos.z : player.pos.z, y: indoor ? 99 : player.pos.y + 0.4, rot: player.rot, region: far.def.id } : indoor ? { x: outsidePos.x, z: outsidePos.z, rot: player.rot } : rideV ? { x: rideV.pos.x, z: rideV.pos.z, rot: player.rot } : { x: player.pos.x, z: player.pos.z, rot: player.rot };
    camView.frame(dt);
    if (warm.covered) return; rig.update(dt, player.pos, indoor || !!far); culler.update();
    picture.before(); if (!careOpen() && !stageOpen()) renderer.render(scene, cam.camera);   // the pet close-up covers the whole screen
    picture.after();
  }
  if (farPos) regions.restore(farPos);
  if (newDay) wakeUp();
  loop();
  window.__lumora = { online, culler, warm, rig, embeds, mayor, picture, marks, hangout, cinema, ceremony, filmdays, regions, camView, fest, work, classes, school, celebration, st, player, nav, city, scene, ctx, api, cam, taxi, cable, parking, THREE, transit, residents, fx, rideFx, renderer, BUS, zone: () => currentZone, interior: () => interior, interiorPlace: () => interiorPlace };
  void earn; void lineById;
}

boot().catch((e) => { console.error(e); document.getElementById('loading').innerHTML = `<div class="logo">Lumora<span>Life</span></div><p style="color:#fff">Error: ${e.message}</p>`; });
