// AI residents ("players" that are run by the game). Each has a username, a look, a home neighborhood, hobbies and a
// personality, and lives on its own: walks the sidewalks, takes the bus, visits shops, swims, sunbathes, dances at
// concerts, chats with other residents and with the player, sends invitations and posts on Lumigram.
// In the world they look exactly like any player; their profile states that they are AI residents.
import * as THREE from 'three';
import { buildCharacter, randomLook, portrait } from '../world/character.js';
import { placeById, doorOf, BUS_STOPS, districtAt, BLOCKS, BLOCK_HALF } from '../world/data.js';
import { groundAt, waterAt, POOLS, LAKE, FOUNTAIN } from '../world/terrain.js';
import { findPath } from './nav.js';
import { resolveCollisions } from '../world/city.js';
import { clock, weatherFor } from '../core/time.js';
import { L } from '../core/i18n.js';
import { STALLS, stallSpot, festNow } from './festdata.js';
import { st, markDirty } from '../core/state.js';
import { bus } from '../core/events.js';
import { stopById, linesAt } from '../world/transit.js';
import { toon, charRange } from '../world/mats.js';

const T = (en, he) => ({ en, he });
export const HOBBIES = {
  swim: T('Swimming', 'שחייה'), photo: T('Photography', 'צילום'), music: T('Music', 'מוזיקה'), dance: T('Dancing', 'ריקוד'), books: T('Books', 'ספרים'),
  food: T('Food', 'אוכל'), coffee: T('Coffee', 'קפה'), fashion: T('Fashion', 'אופנה'), games: T('Games', 'משחקים'), bowling: T('Bowling', 'באולינג'),
  movies: T('Movies', 'סרטים'), nature: T('Nature', 'טבע'), pets: T('Pets', 'חיות מחמד'), art: T('Art', 'אמנות'), sports: T('Sports', 'ספורט'), shopping: T('Shopping', 'קניות'),
};
export const PERSONAS = {
  cheerful: T('Cheerful', 'עליזה/עליז'), chill: T('Chill', 'רגוע/ה'), sporty: T('Sporty', 'ספורטיבי/ת'), artsy: T('Creative', 'יצירתי/ת'), foodie: T('Foodie', 'אוהב/ת אוכל'),
  bookworm: T('Bookworm', 'תולעת ספרים'), party: T('Party lover', 'חיית מסיבות'), shy: T('A bit shy', 'קצת ביישן/ית'), explorer: T('Explorer', 'הרפתקן/ית'), gamer: T('Gamer', 'גיימר/ית'),
};
const B = (u, he, en, home, hobbies, persona, owl = false, lvl = 3) => ({ id: u, username: u, name: T(en, he), home, hobbies, persona, owl, lvl });
export const BOT_DEFS = [
  B('noa.sunny', 'נועה', 'Noa', 'beach', ['swim', 'photo', 'music'], 'cheerful', false, 8),
  B('itai_k', 'איתי', 'Itai', 'urban', ['games', 'bowling', 'food'], 'gamer', true, 6),
  B('MayaLev', 'מאיה', 'Maya', 'family', ['books', 'coffee', 'art'], 'bookworm', false, 11),
  B('danny.rides', 'דני', 'Danny', 'luxury', ['sports', 'swim', 'nature'], 'sporty', false, 9),
  B('shir_on', 'שיר', 'Shir', 'urban', ['dance', 'music', 'fashion'], 'party', true, 7),
  B('yael.art', 'יעל', 'Yael', 'family', ['art', 'photo', 'nature'], 'artsy', false, 5),
  B('omer_bb', 'עומר', 'Omer', 'beach', ['swim', 'sports', 'food'], 'chill', false, 4),
  B('LiaGlow', 'ליה', 'Lia', 'luxury', ['fashion', 'shopping', 'coffee'], 'cheerful', false, 12),
  B('tom.tinker', 'תום', 'Tom', 'urban', ['games', 'movies', 'books'], 'shy', true, 3),
  B('roni_m', 'רוני', 'Roni', 'family', ['pets', 'nature', 'swim'], 'explorer', false, 6),
  B('ella.moon', 'אלה', 'Ella', 'beach', ['music', 'dance', 'photo'], 'party', true, 10),
  B('ben_z', 'בן', 'Ben', 'luxury', ['bowling', 'movies', 'food'], 'chill', false, 5),
  B('michal.c', 'מיכל', 'Michal', 'urban', ['coffee', 'books', 'shopping'], 'shy', false, 4),
  B('ariGo', 'ארי', 'Ari', 'family', ['sports', 'games', 'swim'], 'sporty', false, 7),
  B('tamar.bloom', 'תמר', 'Tamar', 'luxury', ['nature', 'art', 'pets'], 'artsy', false, 9),
  B('nadavvv', 'נדב', 'Nadav', 'beach', ['food', 'movies', 'music'], 'foodie', true, 5),
  B('Gali_star', 'גלי', 'Gali', 'urban', ['fashion', 'dance', 'shopping'], 'cheerful', false, 8),
  B('yoni.trail', 'יוני', 'Yoni', 'family', ['nature', 'photo', 'sports'], 'explorer', false, 6),
  B('dana_pop', 'דנה', 'Dana', 'beach', ['swim', 'coffee', 'pets'], 'chill', false, 7),
  B('eden.k', 'עדן', 'Eden', 'luxury', ['books', 'movies', 'art'], 'bookworm', true, 10),
];
const BIO = {
  cheerful: T('Always up for something fun. Say hi!', 'תמיד בעניין של משהו כיפי. תגידו היי!'), chill: T('Taking it easy, one sunset at a time.', 'לוקח/ת את החיים בקלות, שקיעה אחרי שקיעה.'),
  sporty: T('Morning swims, evening runs.', 'שחייה בבוקר, ריצה בערב.'), artsy: T('Sketching every corner of Lumora.', 'מציירת/מצייר כל פינה בלומורה.'),
  foodie: T('Rating every pizza in town.', 'מדרג/ת כל פיצה בעיר.'), bookworm: T('Library regular. Ask me for a book tip.', 'קבוע/ה בספרייה. תשאלו אותי על ספר.'),
  party: T('Find me wherever the music is.', 'תמצאו אותי איפה שיש מוזיקה.'), shy: T('Quiet, but happy to make new friends.', 'שקט/ה, אבל שמח/ה להכיר חברים חדשים.'),
  explorer: T('Looking for the hidden places of Lumora.', 'מחפש/ת את המקומות הנסתרים של לומורה.'), gamer: T('Arcade high score holder (for now).', 'מחזיק/ה בשיא בארקייד (בינתיים).'),
};

// ---------- activities ----------
const rr = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const around = (x, z, r) => { const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r; return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; };
const door = (id) => { const p = placeById[id]; const d = doorOf(p); return { x: d.x + Math.sin(d.rot) * 1.6, z: d.z + Math.cos(d.rot) * 1.6, place: id }; };
export const ACTS = {
  coffee: { label: T('Having coffee', 'שותה קפה'), at: () => door('cafe'), enter: 'cafe', dur: [50, 120], indoor: true, hob: ['coffee', 'books'] },
  shop: { label: T('Shopping at the mall', 'עושה קניות בקניון'), at: () => door('mall'), enter: 'mall', dur: [60, 150], indoor: true, hob: ['shopping', 'fashion'] },
  library: { label: T('Reading at the library', 'קורא/ת בספרייה'), at: () => door('library'), enter: 'library', dur: [80, 160], indoor: true, hob: ['books'] },
  community: { label: T('At a class in the community center', 'בחוג במתנ"ס'), at: () => door('community'), enter: 'community', dur: [60, 110], indoor: true, hob: ['music', 'art', 'dance', 'sports'] },
  bowling: { label: T('Bowling at Neon Strike', 'משחק/ת באולינג'), at: () => door('bowling'), enter: 'bowling', dur: [60, 120], indoor: true, hob: ['bowling', 'games'], hours: [11, 24] },
  movie: { label: T('At the cinema', 'בקולנוע'), at: () => door('cinema'), enter: 'cinema', dur: [90, 140], indoor: true, hob: ['movies'], hours: [12, 24] },
  pizza: { label: T('Eating pizza', 'אוכל/ת פיצה'), at: () => door('pizza'), enter: 'pizza', dur: [40, 80], indoor: true, hob: ['food'], hours: [11, 24] },
  burger: { label: T('Grabbing a burger', 'אוכל/ת המבורגר'), at: () => door('burger'), enter: 'burger', dur: [30, 70], indoor: true, hob: ['food'], hours: [10, 24] },
  gelato: { label: T('Getting gelato', 'קונה גלידה'), at: () => door('gelato'), enter: 'gelato', dur: [20, 40], indoor: true, hob: ['food'], hours: [10, 23], warm: true },
  plaza: { label: T('Hanging out at the plaza', 'מבלה בכיכר'), at: () => around(0, 0, 0).x !== undefined && ((p) => ({ x: Math.cos(p) * rr(10, 22), z: Math.sin(p) * rr(10, 22) }))(Math.random() * 6.28), dur: [40, 100], hob: ['music', 'photo', 'dance'] },
  park: { label: T('Relaxing in Rainbow Park', 'נח/ה בפארק הקשת'), at: () => around(-80, 80, 24), dur: [50, 120], hob: ['nature', 'pets', 'art'] },
  beach: { label: T('Swimming in the sea', 'שוחה בים'), at: () => ({ x: rr(-200, 200), z: rr(244, 268) }), swim: true, dur: [60, 130], hob: ['swim', 'sports'], warm: true },
  sunbathe: { label: T('Sunbathing on the beach', 'משתזף/ת בחוף'), towel: true, dur: [50, 110], hob: ['swim', 'photo'], warm: true, day: true },
  pool: { label: T('At Splash Lagoon', 'בלגונת ספלאש'), at: () => { const p = POOLS[0]; return { x: p.x + rr(-p.w / 2 + 2, p.w / 2 - 2), z: p.z + rr(-p.d / 2 + 1.5, p.d / 2 - 1.5) }; }, swim: true, dur: [50, 110], hob: ['swim', 'sports'], warm: true },
  fountain: { label: T('Splashing in the fountain', 'משתכשך/ת במזרקה'), at: () => { const a = Math.random() * 6.28, r = rr(2.6, 5.4); return { x: FOUNTAIN.x + Math.cos(a) * r, z: FOUNTAIN.z + Math.sin(a) * r }; }, swim: true, dur: [25, 50], hob: ['swim', 'music'], warm: true },
  lake: { label: T('By Crystal Lake', 'ליד אגם הקריסטל'), at: () => { const a = rr(0.5, 2.6); return { x: LAKE.x + Math.cos(a) * (LAKE.r + 4), z: LAKE.z + Math.sin(a) * (LAKE.r + 4) }; }, dur: [60, 120], hob: ['nature', 'photo'], day: true },
  stroll: { label: T('Taking a walk', 'יוצא/ת להליכה'), at: () => { const bx = pick(BLOCKS), bz = pick(BLOCKS.slice(0, 4)); return { x: bx + pick([-1, 1]) * (BLOCK_HALF - 1.4), z: bz + rr(-30, 30) }; }, dur: [10, 30], hob: [] },
  dance: { label: T('At the plaza show', 'במופע בכיכר'), at: () => ({ x: 18 - 9 + rr(-6, 6), z: 16 - 10 + rr(-5, 5) }), dance: true, dur: [60, 120], hob: ['dance', 'music'], event: 'concert' },
  fair: { label: T('At the plaza festival', 'בפסטיבל בכיכר'), at: () => { return stallSpot(pick(STALLS), 15.6 + Math.random()); }, dur: [40, 90], hob: ['food', 'games', 'shopping'], event: 'fair' },
  home: { label: T('At home', 'בבית'), home: true, dur: [120, 300], hob: [] },
};
// invitations a resident can send (and the place the player is guided to)
export const INVITES = {
  beach: { act: 'beach', place: 'beach', text: T('Want to go for a swim at the beach with me?', 'רוצה לבוא לשחות איתי בים?') },
  pool: { act: 'pool', place: 'pool', text: T('Pool party at Splash Lagoon, coming?', 'מסיבת בריכה בספלאש, באים?') },
  coffee: { act: 'coffee', place: 'cafe', text: T('Let\'s grab a coffee at Cloud Nine!', 'בוא/י נשתה קפה ב"ענן תשע"!') },
  bowling: { act: 'bowling', place: 'bowling', text: T('Bowling at Neon Strike? I\'ll beat you!', 'באולינג בניאון סטרייק? אני אנצח אותך!') },
  plaza: { act: 'plaza', place: 'plaza', text: T('Meet me at the plaza fountain?', 'ניפגש במזרקה בכיכר?') },
  park: { act: 'park', place: 'park', text: T('Picnic in Rainbow Park?', 'פיקניק בפארק הקשת?') },
  dance: { act: 'dance', place: 'plaza', text: T('The concert is on! Come dance with me!', 'ההופעה התחילה! בוא/י לרקוד איתי!') },
  fair: { act: 'fair', place: 'plaza', text: T('The fair is open, let\'s play the prize games!', 'היריד פתוח, בוא/י נשחק במשחקי הפרסים!') },
  movie: { act: 'movie', place: 'cinema', text: T('Movie night at Galaxy?', 'ערב סרט בגלקסי?') },
};
const GREET = [T('Hi {n}!', 'היי {n}!'), T('Hey {n}, nice outfit!', 'היי {n}, איזה לוק!'), T('Oh, hi {n}!', 'אה, היי {n}!'), T('Good to see you, {n}!', 'כיף לראות אותך, {n}!'), T('Hello neighbor!', 'שלום שכן/ה!')];
const SMALLTALK = {
  beach: [T('The water is perfect today!', 'המים מושלמים היום!'), T('Race you to the buoys!', 'תחרות עד המצופים!')], pool: [T('Cannonball!', 'פצצה!'), T('Did you try the diving board?', 'ניסית את המקפצה?')],
  fountain: [T('Splash!', 'ספלאש!'), T('Shh, don\'t tell the mayor.', 'ששש, לא לספר לראש העיר.')], coffee: [T('Best latte in Lumora.', 'הלאטה הכי טוב בלומורה.')], plaza: [T('Love this plaza.', 'אוהב/ת את הכיכר הזאת.'), T('Who is playing tonight?', 'מי מופיע הערב?')],
  park: [T('Such a nice day for the park.', 'איזה יום יפה לפארק.')], dance: [T('This song is amazing!', 'השיר הזה מדהים!'), T('Dance with me!', 'בוא/י לרקוד!')], fair: [T('I won a teddy bear!', 'זכיתי בדובי!')],
  sunbathe: [T('Five more minutes of sun...', 'עוד חמש דקות שמש...')], lake: [T('Look at the ducks!', 'תראו את הברווזים!')], rain: [T('Good thing I brought an umbrella.', 'טוב שלקחתי מטרייה.')],
};
const CHAT = {
  how: { q: T('How are you?', 'מה שלומך?'), a: { cheerful: T('Amazing, thanks for asking!', 'מעולה, תודה ששאלת!'), chill: T('All good, just vibing.', 'הכול טוב, זורם/ת.'), sporty: T('Pumped! Just finished a workout.', 'מלא אנרגיה! סיימתי אימון.'), artsy: T('Inspired! The light today is beautiful.', 'בהשראה! האור היום יפהפה.'), foodie: T('Hungry, as always.', 'רעב/ה, כרגיל.'), bookworm: T('Good! I\'m in the middle of a great book.', 'טוב! אני באמצע ספר מעולה.'), party: T('Ready for tonight!', 'מוכן/ה להערב!'), shy: T('Good... thanks for talking to me.', 'טוב... תודה שדיברת איתי.'), explorer: T('Great, I found a new trail!', 'מצוין, מצאתי שביל חדש!'), gamer: T('Good, I just beat my high score.', 'טוב, שברתי שיא.') } },
  doing: { q: T('What are you up to?', 'מה את/ה עושה?') },
  hobby: { q: T('What do you like to do?', 'מה את/ה אוהב/ת לעשות?') },
  tip: { q: T('Any tips for Lumora?', 'יש טיפים ללומורה?'), a: [T('You can swim in the sea, the pool and even the plaza fountain!', 'אפשר לשחות בים, בבריכה ואפילו במזרקה בכיכר!'), T('Buses show live arrival times at every stop.', 'בכל תחנה יש זמני הגעה חיים של האוטובוסים.'), T('Talk to Old Captain Rafi on the promenade...', 'דברו עם רב החובל רפי בטיילת...'), T('The Saturday Fair has great prizes.', 'ביריד של שבת יש פרסים מעולים.'), T('Hold C to dive under water, Space to come up.', 'החזיקו C כדי לצלול, ורווח כדי לעלות.'), T('Friday night there is a concert at the plaza stage.', 'ביום שישי בערב יש הופעה על במת הכיכר.')] },
};

// ---------- sprites: speech bubble + name tag ----------
export function canvasSprite(w, h, scaleX, scaleY) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(scaleX, scaleY, 1); sp.renderOrder = 10;
  return { c, g: c.getContext('2d'), tex, sp };
}
export function makeNameTag(name, color = '#7c5cff') {
  const s = canvasSprite(256, 56, 2.3, 0.5);
  const g = s.g; g.font = 'bold 30px Rubik, Arial';
  const w = Math.min(244, g.measureText(name).width + 40);
  g.fillStyle = 'rgba(30,24,58,.62)'; g.beginPath(); g.roundRect(128 - w / 2, 6, w, 44, 22); g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(128 - w / 2 + 20, 28, 6, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128 + 8, 29, w - 34);
  s.tex.needsUpdate = true; s.sp.position.y = 2.0; s.sp.scale.multiplyScalar(0.62);
  return s.sp;
}
export function drawBubble(b, text) {
  const g = b.g; g.clearRect(0, 0, 512, 160);
  g.font = 'bold 34px Rubik, Arial';
  const rtl = /[\u0590-\u05FF]/.test(text); g.direction = rtl ? 'rtl' : 'ltr';
  // wrap into max 2 lines
  const words = text.split(' '); const lines = ['']; for (const w of words) { const tryL = (lines.at(-1) + ' ' + w).trim(); if (g.measureText(tryL).width > 440 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = tryL; }
  const ls = lines.slice(0, 2); const w = Math.max(...ls.map((l) => g.measureText(l).width)) + 48, hgt = ls.length * 42 + 30;
  g.fillStyle = '#ffffff'; g.strokeStyle = '#d9d2ff'; g.lineWidth = 4;
  g.beginPath(); g.roundRect(256 - w / 2, 8, w, hgt, 26); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(240, 8 + hgt - 2); g.lineTo(256, 8 + hgt + 22); g.lineTo(272, 8 + hgt - 2); g.fill();
  g.fillStyle = '#2b2350'; g.textAlign = 'center'; g.textBaseline = 'middle';
  ls.forEach((l, i) => g.fillText(l, 256, 8 + 36 + i * 42));
  b.tex.needsUpdate = true;
}

// ---------- the system ----------
// everyone keeps a look that belongs to them: [a woman?, hairstyle, hair colour]
const LOOKS = {
  'noa.sunny': [true, 'longwavy', 0xd8b26a], itai_k: [false, 'spiky', 0x3b2516], MayaLev: [true, 'bobfringe', 0x3b2516], 'danny.rides': [false, 'quiff', 0x6b4226], shir_on: [true, 'spacebuns', 0xff7eb6],
  'yael.art': [true, 'twinbraids', 0xb8432a], omer_bb: [false, 'curly', 0x1c1410], LiaGlow: [true, 'curtain', 0xf1dca0], 'tom.tinker': [false, 'sidepart', 0x9a6a3a], roni_m: [true, 'pixie', 0xe36b2c],
  'ella.moon': [true, 'verylong', 0x9b7bff], ben_z: [false, 'undercut', 0x1c1410], 'michal.c': [true, 'lob', 0x6b4226], ariGo: [false, 'afro', 0x1c1410], 'tamar.bloom': [true, 'longcurly', 0x6b4226],
  nadavvv: [false, 'dreads', 0x3b2516], Gali_star: [true, 'ponyhigh', 0xd8b26a], 'yoni.trail': [false, 'short', 0x9a6a3a], dana_pop: [true, 'shoulderwavy', 0x3fb6ff], 'eden.k': [true, 'bun', 0x1c1410],
};
export function createResidents(scene, { transit, onInvite }) {
  const list = [];
  const s = st();
  s.social ||= { bots: {}, feed: [] };
  s.social.bots ||= {}; s.social.feed ||= [];
  let seed = 4242; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const umbrellaGeo = new THREE.ConeGeometry(1.1, 0.5, 10, 1, true);
  for (const def of BOT_DEFS) {
    const [fem, hair, hairColor] = LOOKS[def.id] || [], look = randomLook(rnd, { wild: true, fem, hair, hairColor });
    const c = buildCharacter(look); scene.add(c.root);
    const tag = makeNameTag(def.username, ['#ff5c8a', '#3fb6ff', '#21b573', '#ff9f1c', '#7c5cff'][list.length % 5]); c.root.add(tag);
    const bubble = canvasSprite(512, 160, 2.6, 0.81); bubble.sp.position.y = 2.55; bubble.sp.visible = false; c.root.add(bubble.sp);
    const umb = new THREE.Group(); umb.add(new THREE.Mesh(umbrellaGeo, toon([0xff5c8a, 0x3fb6ff, 0xffd34e, 0x7c5cff][list.length % 4], { side: THREE.DoubleSide }))); umb.children[0].position.y = 1.3;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), toon(0x444444)); stick.position.y = 0.6; umb.add(stick); umb.position.set(0, -0.2, 0.1); umb.visible = false; c.parts.held.add(umb);
    const homeBlock = { beach: [[-160, 160], [-80, 160], [0, 160], [80, 160]], urban: [[-160, -160], [-80, -160], [-160, -80], [-80, -80]], luxury: [[80, -160], [160, -160], [160, -80]], family: [[-160, 0], [-160, 80], [-80, 80]] }[def.home];
    const hb = homeBlock[list.length % homeBlock.length];
    const homeSpot = { x: hb[0] + (rnd() < 0.5 ? -1 : 1) * (BLOCK_HALF - 1.5), z: hb[1] + (rnd() - 0.5) * 40 };
    const b = { ...def, look, c, tag, bubble, umb, homeSpot, pos: new THREE.Vector3(homeSpot.x, 0, homeSpot.z), rot: 0, path: [], act: null, actT: 0, state: 'idle', speed: 1.6 + rnd() * 0.45, greetCD: 0, bubbleT: 0, hidden: false, mode: 'ground', stuckT: 0, lastD: 0, inviteCD: 60 + rnd() * 200, idx: list.length, t: rnd() * 100 };
    // spread residents across the city at start
    const startAct = pick(['plaza', 'park', 'stroll', 'stroll', 'coffee', 'beach', 'plaza', 'shop']);
    const sp = ACTS[startAct].at?.() || homeSpot; b.pos.set(sp.x + rr(-6, 6), 0, sp.z + rr(-6, 6));
    list.push(b);
  }
  const rel = (b) => (s.social.bots[b.id] ||= { rel: 0, met: false, friend: false });

  // ---- planning ----
  function chooseAct(b, c, weather) {
    const night = c.hour < 7 || c.hour >= 23;
    const bad = weather === 'rain' || weather === 'storm' || weather === 'snow';
    const warm = (c.season === 1 || (c.season !== 3 && weather === 'sunny')) && !bad && c.hour >= 8 && c.hour < 20;
    const F = festNow(c), concert = !!F.show, fair = !!F.market;
    if (night && !b.owl) return 'home';
    const w = {};
    for (const [k, a] of Object.entries(ACTS)) {
      if (k === 'home') { w[k] = c.hour >= 21 || c.hour < 8 ? 2 : 0.3; continue; }
      let v = 1;
      if (a.event === 'concert') v = concert ? (b.hobbies.includes('music') || b.hobbies.includes('dance') || b.persona === 'party' ? 14 : 6) : 0;
      if (a.event === 'fair') v = fair ? 6 : 0;
      if (a.hours && (c.hour < a.hours[0] || c.hour >= a.hours[1])) v = 0;
      if (a.day && (c.hour < 8 || c.hour >= 19)) v = 0;
      if (a.warm && !warm) v *= 0.05;
      if (a.warm && warm) v *= 2.2;
      if (bad && !a.indoor && !a.home) v *= 0.25;
      if (bad && a.indoor) v *= 2.5;
      if (a.hob.some((hh) => b.hobbies.includes(hh))) v *= 3;
      if (night && b.owl && !['plaza', 'bowling', 'movie', 'pizza', 'burger', 'dance', 'stroll'].includes(k)) v *= 0.1;
      if (k === b.lastAct) v *= 0.2;
      w[k] = v;
    }
    let sum = 0; for (const v of Object.values(w)) sum += v;
    let r = Math.random() * sum; for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) return k; }
    return 'stroll';
  }
  const towels = () => (window.__lumora?.city?.zones || []).filter((z) => z.kind === 'towel');
  function startAct(b, key, forced = false) {
    const a = ACTS[key]; b.act = key; b.lastAct = key; b.actT = rr(a.dur[0], a.dur[1]); b.forced = forced;
    let tgt;
    if (a.home) tgt = b.homeSpot;
    else if (a.towel) { const tw = towels().filter((z) => !list.some((o) => o.towel === z)); const z = tw.length ? pick(tw) : null; b.towel = z; tgt = z ? { x: z.x, z: z.z } : ACTS.beach.at(); }
    else tgt = a.at();
    b.target = tgt; b.state = 'walk'; b.hidden = false; b.c.root.visible = true;
    planRoute(b, tgt);
  }
  function planRoute(b, tgt) {
    const dist = Math.hypot(tgt.x - b.pos.x, tgt.z - b.pos.z);
    b.busPlan = null;
    if (dist > 230 && transit) {
      const near = (p) => BUS_STOPS.reduce((a, c) => (Math.hypot(c.pos[0] - p.x, c.pos[1] - p.z) < Math.hypot(a.pos[0] - p.x, a.pos[1] - p.z) ? c : a));
      const s1 = near(b.pos), s2 = near(tgt);
      const line = s1.id !== s2.id && linesAt(s1.id).find((l) => l.stops.includes(s2.id));
      if (line) { b.busPlan = { from: s1.id, to: s2.id, line: line.id }; b.path = sidewalk(findPath(b.pos, { x: s1.pos[0], z: s1.pos[1] })); return; }
    }
    b.path = sidewalk(findPath(b.pos, tgt));
  }
  // shift road-center waypoints onto the sidewalk
  function sidewalk(pts) { return pts.map((p, i) => (i === 0 || i === pts.length - 1 || p.z < -203 ? { x: p.x, z: p.z } : { x: p.x + 7.4, z: p.z + 7.4 })).slice(1); }

  // ---- talking ----
  function say(b, text, sec = 4) { drawBubble(b.bubble, typeof text === 'string' ? text : L(text)); b.bubble.sp.visible = true; b.bubbleT = sec; }
  const fill = (txt, n) => L(txt).replace('{n}', n);

  // ---- update ----
  // residents rarely start talking to the player: one greeting a minute at most, mostly friends; invitations every 5-8 minutes
  let invCD = 240, postT = 30, chatT = 8, greetAll = 20;
  const tmp = new THREE.Vector3();
  function update(dt, player, ctx) {
    const c = clock(), weather = weatherFor(c.day), bad = weather === 'rain' || weather === 'storm';
    const pname = st().profile.charName || st().profile.username;
    invCD -= dt; postT -= dt; chatT -= dt; greetAll -= dt;
    for (const b of list) {
      b.t += dt;
      if (b.bubbleT > 0) { b.bubbleT -= dt; if (b.bubbleT <= 0) b.bubble.sp.visible = false; }
      b.greetCD -= dt;
      if (b.guest) continue;   // spending time with the player (hangout.js moves them)
      const dp = Math.hypot(player.x - b.pos.x, player.z - b.pos.z);
      const near = dp < charRange() && !ctx.indoor;
      // --- state machine ---
      if (!b.act) startAct(b, chooseAct(b, c, weather));
      if (b.state === 'riding') { /* moved by the bus */ }
      else if (b.state === 'waitBus') {
        const bs = transit.busAtStop(b.busPlan.from, b.busPlan.line);
        b.waitT = (b.waitT || 0) + dt;
        if (bs) { b.state = 'riding'; b.hidden = true; bs.passengers.push({ id: b.id, dest: b.busPlan.to, char: b.c, onAlight: (stopId) => { const sp2 = stopById[stopId]; b.pos.set(sp2.pos[0], 0, sp2.pos[1]); b.hidden = false; b.state = 'walk'; b.busPlan = null; b.path = sidewalk(findPath(b.pos, b.target)); } }); }
        else if (b.waitT > 240) { b.busPlan = null; b.state = 'walk'; b.path = sidewalk(findPath(b.pos, b.target)); }
      } else if (b.state === 'walk' || b.state === 'approach') {
        if (b.state === 'approach') { b.path = [{ x: player.x, z: player.z }]; if (dp < 2.6) { b.state = 'inviting'; b.inviteT = 18; b.rot = Math.atan2(player.x - b.pos.x, player.z - b.pos.z); onInvite?.(b, b.pendingInvite); say(b, INVITES[b.pendingInvite].text, 6); } }
        const wp = b.path[0];
        if (!wp) {
          if (b.busPlan) { b.state = 'waitBus'; b.waitT = 0; }
          else arrive(b);
        } else {
          const dx = wp.x - b.pos.x, dz = wp.z - b.pos.z, d = Math.hypot(dx, dz);
          const sp = (b.state === 'approach' ? 2.3 : b.speed) * (b.mode === 'swim' ? 0.55 : b.mode === 'wade' ? 0.6 : 1);
          if (d < 0.6) b.path.shift();
          else { const st2 = Math.min(d, sp * dt); b.pos.x += (dx / d) * st2; b.pos.z += (dz / d) * st2; b.rot = lerpAngle(b.rot, Math.atan2(dx, dz), dt * 8); b.moving = true; }
          if (near && dp < 60) { tmp.copy(b.pos); resolveCollisions(tmp, 0.45, ctx.colliders); b.pos.x = tmp.x; b.pos.z = tmp.z; }
          // stuck detection
          b.stuckT = d > b.lastD - 0.02 && d > 0.6 ? b.stuckT + dt : 0; b.lastD = d;
          if (b.stuckT > 2.5) { b.stuckT = 0; if (b.path.length > 1) b.path.shift(); else { b.pos.x = wp.x; b.pos.z = wp.z; } }
        }
      } else if (b.state === 'activity') {
        b.actT -= dt * (b.forced ? 0.5 : 1);
        const a = ACTS[b.act];
        if (a.swim) { // drift between swim spots
          b.swimT = (b.swimT || 0) - dt;
          if (b.swimT <= 0) { b.swimT = rr(6, 14); const p = a.at(); b.swimTo = p; }
          if (b.swimTo) { const dx = b.swimTo.x - b.pos.x, dz = b.swimTo.z - b.pos.z, d = Math.hypot(dx, dz); if (d > 0.5) { b.pos.x += (dx / d) * 1.6 * dt; b.pos.z += (dz / d) * 1.6 * dt; b.rot = lerpAngle(b.rot, Math.atan2(dx, dz), dt * 4); b.moving = true; } }
        }
        if (b.act === 'plaza' || b.act === 'park') { // occasionally chat with a resident nearby
          if (chatT <= 0 && near && dp < 50) {
            const o = list.find((x) => x !== b && !x.guest && x.state === 'activity' && (x.act === 'plaza' || x.act === 'park') && Math.hypot(x.pos.x - b.pos.x, x.pos.z - b.pos.z) < 12);
            if (o) { chatT = rr(6, 12); b.rot = Math.atan2(o.pos.x - b.pos.x, o.pos.z - b.pos.z); o.rot = Math.atan2(b.pos.x - o.pos.x, b.pos.z - o.pos.z); say(b, pick(GREET).en.includes('{n}') ? fill(pick(GREET), L(o.name)) : pick(SMALLTALK.plaza)); setTimeout(() => say(o, pick([...SMALLTALK.plaza, ...SMALLTALK.park])), 1800); b.c.wave = 1; }
          }
        }
        if (b.actT <= 0) { if (b.hidden) exitPlace(b); b.act = null; b.towel = null; b.forced = false; }
      } else if (b.state === 'inviting') {
        b.inviteT -= dt; b.rot = lerpAngle(b.rot, Math.atan2(player.x - b.pos.x, player.z - b.pos.z), dt * 6);
        if (b.inviteT <= 0 || dp > 12) { b.state = 'walk'; b.act = null; }
      }
      // greet the player
      if (near && dp < 4 && b.greetCD <= 0 && greetAll <= 0 && !b.hidden && (b.state === 'activity' || b.state === 'walk')) {
        const r2 = rel(b), friend = r2.rel >= 30;
        b.greetCD = 900;                                   // each resident greets at most once every 15 minutes
        if (friend || Math.random() < 0.15) { greetAll = 60; r2.met = true; b.c.wave = 1.2; say(b, fill(pick(GREET), pname)); }
      }
      // --- render ---
      if (b.state === 'riding') { b.moving = false; b.tag.visible = false; continue; } // seated inside a bus (drawn by transit)
      const vis = !b.hidden && near;
      b.c.root.visible = vis;
      if (!vis) { b.moving = false; continue; }
      const g = groundAt(b.pos.x, b.pos.z), w = waterAt(b.pos.x, b.pos.z, ctx.t || 0), depth = w != null ? w - g : 0;
      b.mode = w != null && depth > 1.25 ? 'swim' : w != null && depth > 0.3 ? 'wade' : 'ground';
      const y = b.mode === 'swim' ? w - 1.04 : g;
      b.c.root.position.set(b.pos.x, y, b.pos.z); b.c.root.rotation.y = b.rot;
      const outdoorsRain = bad && b.mode === 'ground';
      b.umb.visible = outdoorsRain;
      let mode = b.mode === 'swim' ? 'swim' : b.mode === 'wade' ? 'wade' : 'ground';
      if (b.state === 'activity' && !b.moving && b.act) {
        if (ACTS[b.act].dance) mode = 'dance';
        else if (b.act === 'sunbathe' && b.towel) { mode = 'lie'; b.c.root.position.y = b.towel.y ?? 0.05; }
        else if (b.mode === 'swim') mode = 'tread';
      }
      if (b.danceT > 0) { b.danceT -= dt; if (!b.moving && b.mode === 'ground') mode = 'dance'; }
      b.c.animate(dt, b.moving ? (b.state === 'approach' ? 0.55 : b.speed / 4.3) : 0, mode, { hold: outdoorsRain });
      b.c.setShadow(dp < 35);
      b.tag.visible = dp < 30;
      b.moving = false;
    }
    // invitations: one resident at a time walks up to the player
    if (invCD <= 0 && !ctx.indoor && !ctx.busy) {
      invCD = rr(300, 480);
      const cands = list.filter((b) => !b.guest && !b.hidden && b.state === 'activity' && !b.forced && Math.hypot(player.x - b.pos.x, player.z - b.pos.z) < 45);
      if (cands.length) {
        const b = pick(cands);
        const options = Object.entries(INVITES).filter(([k, v]) => { const a = ACTS[v.act]; if (a.event === 'concert') return !!festNow(c).show; if (a.event === 'fair') return !!festNow(c).market; if (a.hours && (c.hour < a.hours[0] || c.hour >= a.hours[1])) return false; if (a.warm && (bad || c.hour < 9 || c.hour > 19)) return false; return true; });
        const fav = options.filter(([, v]) => ACTS[v.act].hob.some((hh) => b.hobbies.includes(hh)));
        const ch = (fav.length ? fav : options); if (ch.length) { b.pendingInvite = pick(ch)[0]; b.state = 'approach'; }
      }
    }
    // Lumigram posts
    if (postT <= 0) { postT = rr(150, 320); const b = pick(list.filter((x) => x.act && x.act !== 'home')); if (b) post(b); }
  }
  function arrive(b) {
    const a = ACTS[b.act];
    b.state = 'activity'; b.swimTo = null;
    if (a.enter || a.home) { b.hidden = true; b.c.root.visible = false; }
    if (!b.hidden && Math.random() < 0.35) { const k = (weatherFor(clock().day) === 'rain' && !a.swim) ? 'rain' : b.act; if (SMALLTALK[k]) say(b, pick(SMALLTALK[k])); }
    if (b.towel) { b.pos.set(b.towel.x, 0, b.towel.z); b.rot = b.towel.rot; }
  }
  function exitPlace(b) { b.hidden = false; }
  function post(b) {
    const a = ACTS[b.act];
    const lines = { beach: T('Beach day!', 'יום חוף!'), pool: T('Pool time with the crew', 'זמן בריכה עם החבר׳ה'), coffee: T('Coffee + good book = perfect', 'קפה + ספר טוב = מושלם'), shop: T('New outfit unlocked', 'לוק חדש נפתח'), plaza: T('Sunset at the plaza', 'שקיעה בכיכר'), park: T('Picnic vibes', 'וייב של פיקניק'), dance: T('Best concert ever!!', 'ההופעה הכי טובה אי פעם!!'), fair: T('Look what I won at the fair', 'תראו מה זכיתי ביריד'), bowling: T('Strike!', 'סטרייק!'), movie: T('Movie night', 'ערב סרט'), lake: T('So calm by the lake', 'כל כך רגוע ליד האגם'), sunbathe: T('Golden hour on the sand', 'שעת זהב על החול'), fountain: T('Fountain splash!', 'משתכשכים במזרקה!'), pizza: T('Pizza Piazza never misses', 'פיצה פיאצה אף פעם לא מאכזבת'), gelato: T('Gelato o\'clock', 'שעת גלידה'), stroll: T('Walking around Lumora', 'מסתובב/ת בלומורה'), library: T('Quiet afternoon at the library', 'צהריים שקטים בספרייה'), burger: T('Burger break', 'הפסקת המבורגר') };
    const text = lines[b.act] || a.label;
    s.social.feed.unshift({ id: 'b' + Date.now(), bot: b.id, text, place: b.act, t: s.time.minutes, likes: 2 + Math.floor(Math.random() * 30), liked: false });
    s.social.feed.length = Math.min(s.social.feed.length, 30); markDirty();
    bus.emit('botPost', b);
  }
  // ---- API for the UI ----
  const byId = Object.fromEntries(list.map((b) => [b.id, b]));
  const portraits = {};
  function portraitOf(b) { if (!portraits[b.id]) portraits[b.id] = portrait(b.look, ['#c9b8ff', '#ffd6e0', '#bfe9ff', '#d6ffd9', '#fff1b5'][b.idx % 5]); return portraits[b.id]; }
  function nearest(p, maxD = 2.8) { let best = null, bd = maxD; for (const b of list) { if (b.guest || b.hidden || !b.c.root.visible) continue; const d = Math.hypot(p.x - b.pos.x, p.z - b.pos.z); if (d < bd) { bd = d; best = b; } } return best; }
  function acceptInvite(b) {
    const inv = INVITES[b.pendingInvite]; b.pendingInvite = null;
    startAct(b, inv.act, true); b.actT = Math.max(b.actT, 120);
    const r2 = rel(b); r2.rel = Math.min(100, r2.rel + 10); r2.met = true; markDirty();
    say(b, T('Yay! See you there!', 'יש! נתראה שם!'));
    return inv;
  }
  function declineInvite(b) { b.pendingInvite = null; say(b, T('No worries, maybe next time!', 'אין בעיה, אולי בפעם הבאה!')); b.state = 'walk'; b.act = null; }
  function talkTo(b) { b.greetCD = 120; b.talkT = 8; b.rot = Math.atan2(window.__lumora.player.pos.x - b.pos.x, window.__lumora.player.pos.z - b.pos.z); const r2 = rel(b); r2.met = true; r2.rel = Math.min(100, r2.rel + 2); markDirty(); }
  function answer(b, topic) {
    if (topic === 'how') return CHAT.how.a[b.persona];
    if (topic === 'doing') { const a = ACTS[b.act] || ACTS.stroll; return { en: `I'm ${a.label.en.toLowerCase()} right now.`, he: `אני ${a.label.he} עכשיו.` }; }
    if (topic === 'hobby') { const hs = b.hobbies.map((hh) => HOBBIES[hh]); return { en: `I love ${hs.map((x) => x.en.toLowerCase()).join(', ')}.`, he: `אני אוהב/ת ${hs.map((x) => x.he).join(', ')}.` }; }
    if (topic === 'tip') return pick(CHAT.tip.a);
    return T('...', '...');
  }
  function inviteFromPlayer(b, key) { // the player invites a resident
    const r2 = rel(b); const yes = Math.random() < 0.55 + r2.rel / 200 + (ACTS[INVITES[key].act].hob.some((hh) => b.hobbies.includes(hh)) ? 0.25 : 0);
    if (yes) { startAct(b, INVITES[key].act, true); b.actT = Math.max(b.actT, 120); r2.rel = Math.min(100, r2.rel + 6); markDirty(); return true; }
    return false;
  }
  function together(p) { // residents doing an invited activity next to the player
    return list.filter((b) => b.forced && b.state === 'activity' && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < 25);
  }
  function locationOf(b) { if (b.guest) return T('With you', 'איתך'); if (b.state === 'riding') return T('On a bus', 'באוטובוס'); const a = ACTS[b.act]; return a ? a.label : T('Around town', 'בעיר'); }
  function setVisible(v) { list.forEach((b) => { if (!b.guest) b.c.root.visible = v && !b.hidden; }); }
  bus.on('hour', () => { for (const b of list) if (b.state === 'activity' && !b.forced && Math.random() < 0.3) b.actT = Math.min(b.actT, 5); });
  return { list, byId, update, nearest, say, acceptInvite, declineInvite, talkTo, answer, inviteFromPlayer, together, portraitOf, locationOf, rel, setVisible, CHAT, BIO };
}
function lerpAngle(a, b, k) { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); }
export const bioOf = (b) => BIO[b.persona];
