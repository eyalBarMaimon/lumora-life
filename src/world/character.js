// Stylized 3D character at real human scale (1.75 m), driven by a real bone skeleton (THREE.Bone + SkinnedMesh):
// smooth skinned joints (shoulders, elbows, hips, knees), sculpted face (eyelids, lashes, 3D nose and ears), ~35 hairstyles
// with highlights / ombre / strands, layered clothes with volume, folds, seams and woven fabric, and a full animation set.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fabricTexture, dropFabric, Q, flatGeo, joinGeos, gpuOnly, pack } from './mats.js';
import { hairGeometry, hairReach, hairSlab, hairTop } from './hair.js';
import { clothById, DRESSES } from './data.js';
import { glasses, hairPiece, OVER_HAIR, carry, beard, faceMark, SOCK_TOP, flower, starPath, heartPath, curveGeo } from './wear.js';

// ---------------- options ----------------
export const SKINS = [0xffe6d5, 0xf9d6bd, 0xf1c7a5, 0xe8b48a, 0xdba27a, 0xc68654, 0xa96e44, 0x8d5a3b, 0x6e4228, 0x4f2f1c, 0xfff0e6, 0xf6cbb0, 0xe3b18f, 0xb9794c, 0x3b2216];
export const HAIR_COLORS = [0x1c1410, 0x3b2516, 0x6b4226, 0x9a6a3a, 0xd8b26a, 0xf1dca0, 0xb8432a, 0xe36b2c, 0xd9d9e0, 0xff7eb6, 0x9b7bff, 0x3fb6ff, 0x2ec4b6, 0xff4d6d, 0x5a1f2e, 0x8a5a44, 0xc98a4b, 0xfff6e0, 0x6d7b8d, 0x3a4fb5, 0x2f8f57, 0xffb3c7];
export const EYE_COLORS = [0x3b2a1a, 0x6b4226, 0x2e6fd8, 0x5aa9e6, 0x2f9e57, 0x8fae4a, 0x7a4cc2, 0x9aa0ad, 0x222222, 0xc58a2b, 0x1fb5b0, 0xe85a8a, 0xd23b3b, 0xb8a1ff];
export const LIP_COLORS = [0xd9776f, 0xc0504d, 0xe8577a, 0xb03a5b, 0x9e5a4a, 0xff8fa3, 0x8a3a6a, 0xe8384f, 0xf2a08a, 0x5a2433];
export const MAKEUP_COLORS = [0xb69cff, 0xff8fb4, 0x7fd8ff, 0xffc46b, 0x9ae6b4, 0xc9a27a, 0x3a3a52, 0xff6f91, 0x2ec4b6, 0xe6c35c];
export const NAIL_COLORS = [0xff5c8a, 0xe63946, 0xffffff, 0xb69cff, 0x7fd8ff, 0x8fe3c4, 0xffd34e, 0x26262e];
export const BLUSH_COLORS = [0xff8f9a, 0xffa38a, 0xff7eb6, 0xe8735a];

export const OPTIONS = {
  build: ['slim', 'regular', 'sporty', 'full'],
  height: ['petite', 'average', 'tall'],
  faceShape: ['round', 'oval', 'heart', 'square', 'long', 'diamond', 'chubby'],
  eyeShape: ['round', 'almond', 'big', 'sleepy', 'cat', 'gentle', 'doe'],
  pupil: ['pround', 'pstar', 'pheart'],
  lashes: ['lnatural', 'llong', 'ldoll', 'lnone'],
  brows: ['natural', 'arched', 'straight', 'thick', 'thin', 'angled', 'worried', 'slit'],
  nose: ['button', 'small', 'round', 'pointy', 'wide', 'upturned'],
  lips: ['smile', 'grin', 'small', 'full', 'pout', 'calm', 'open', 'smirk', 'kitty', 'tongue'],
  makeup: ['none', 'soft', 'bold', 'glitter', 'liner', 'duo'],
  beard: ['none', 'stubble', 'mustache', 'curled', 'goatee', 'short_beard', 'full_beard'],
  mark: ['none', 'mole', 'star', 'heart', 'paint', 'bandaid', 'butterfly', 'flower', 'rainbow', 'whiskers', 'gems', 'stars', 'hearts'],
  freckles: [0, 1, 2],
};
export const OPTION_NAMES = {
  round: { en: 'Round', he: 'עגול' }, oval: { en: 'Oval', he: 'אובלי' }, heart: { en: 'Heart', he: 'לב' }, square: { en: 'Square', he: 'מרובע' }, long: { en: 'Long', he: 'מוארך' },
  almond: { en: 'Almond', he: 'שקד' }, big: { en: 'Big', he: 'גדולות' }, sleepy: { en: 'Sleepy', he: 'מנומנמות' }, cat: { en: 'Cat', he: 'חתוליות' },
  natural: { en: 'Natural', he: 'טבעיות' }, arched: { en: 'Arched', he: 'מקושתות' }, straight: { en: 'Straight', he: 'ישרות' }, thick: { en: 'Thick', he: 'עבות' }, thin: { en: 'Thin', he: 'דקות' }, angled: { en: 'Angled', he: 'זוויתיות' },
  button: { en: 'Button', he: 'כפתור' }, small: { en: 'Small', he: 'קטן' }, pointy: { en: 'Pointy', he: 'מחודד' }, wide: { en: 'Wide', he: 'רחב' },
  smile: { en: 'Smile', he: 'חיוך' }, grin: { en: 'Big grin', he: 'חיוך רחב' }, full: { en: 'Full', he: 'מלאות' }, pout: { en: 'Pout', he: 'נשיקה' }, calm: { en: 'Calm', he: 'רגוע' },
  none: { en: 'None', he: 'ללא' }, soft: { en: 'Soft', he: 'עדין' }, bold: { en: 'Bold', he: 'בולט' }, glitter: { en: 'Glitter', he: 'נצנצים' },
  mole: { en: 'Beauty mark', he: 'נקודת חן' }, star: { en: 'Star', he: 'כוכב' }, paint: { en: 'Face paint', he: 'ציור פנים' }, bandaid: { en: 'Band-aid', he: 'פלסטר' },
  slim: { en: 'Slim', he: 'דק' }, regular: { en: 'Regular', he: 'רגיל' }, sporty: { en: 'Sporty', he: 'ספורטיבי' }, petite: { en: 'Petite', he: 'נמוך' }, average: { en: 'Average', he: 'בינוני' }, tall: { en: 'Tall', he: 'גבוה' },
  diamond: { en: 'Diamond', he: 'יהלום' }, chubby: { en: 'Chubby cheeks', he: 'לחיים מלאות' }, gentle: { en: 'Gentle', he: 'עדינות' }, doe: { en: 'Doe eyes', he: 'עיני איילה' },
  pround: { en: 'Classic', he: 'רגיל' }, pstar: { en: 'Star sparkle', he: 'ניצוץ כוכב' }, pheart: { en: 'Heart sparkle', he: 'ניצוץ לב' },
  lnatural: { en: 'Natural', he: 'טבעיים' }, llong: { en: 'Long', he: 'ארוכים' }, ldoll: { en: 'Doll', he: 'בובה' }, lnone: { en: 'Subtle', he: 'עדינים' },
  worried: { en: 'Sweet', he: 'מתוקות' }, slit: { en: 'Slit', he: 'עם חריץ' }, upturned: { en: 'Upturned', he: 'סולד' }, open: { en: 'Laughing', he: 'צוחק' }, smirk: { en: 'Smirk', he: 'חצי חיוך' }, kitty: { en: 'Kitty', he: 'חתלתול' }, tongue: { en: 'Tongue out', he: 'לשון בחוץ' },
  liner: { en: 'Winged liner', he: 'אייליינר' }, duo: { en: 'Two-tone', he: 'שני גוונים' }, stubble: { en: 'Stubble', he: 'זיפים' }, mustache: { en: 'Mustache', he: 'שפם' }, curled: { en: 'Curled mustache', he: 'שפם מסולסל' }, goatee: { en: 'Goatee', he: 'זקן תיש' }, short_beard: { en: 'Short beard', he: 'זקן קצר' }, full_beard: { en: 'Full beard', he: 'זקן מלא' },
  butterfly: { en: 'Butterfly', he: 'פרפר' }, flower: { en: 'Flower', he: 'פרח' }, rainbow: { en: 'Rainbow', he: 'קשת' }, whiskers: { en: 'Kitten', he: 'חתול' }, gems: { en: 'Face gems', he: 'אבני חן' }, stars: { en: 'Stars', he: 'כוכבים' }, hearts: { en: 'Hearts', he: 'לבבות' },
  f0: { en: 'None', he: 'ללא' }, f1: { en: 'Light', he: 'מעט' }, f2: { en: 'Lots', he: 'הרבה' },
};

// hairstyle recipes: they are sculpted in hair.js
const HS = (id, cat, en, he) => ({ id, cat, name: { en, he } });
export const HAIRSTYLES = [
  HS('buzz', 'short', 'Buzz cut', 'קצוץ'),
  HS('short', 'short', 'Short', 'קצר'),
  HS('sidepart', 'short', 'Side part', 'שביל צד'),
  HS('quiff', 'short', 'Quiff', 'בלורית'),
  HS('spiky', 'short', 'Spiky', 'קוצים'),
  HS('pixie', 'short', 'Pixie', 'פיקסי'),
  HS('wavyshort', 'short', 'Short waves', 'גלים קצרים'),
  HS('undercut', 'short', 'Undercut', 'אנדרקאט'),
  HS('slickback', 'short', 'Slicked back', 'מסורק לאחור'),
  HS('middlepart', 'short', 'Middle part', 'שביל אמצע'),
  HS('mohawk', 'textured', 'Mohawk', 'מוהוק'),
  HS('curly', 'textured', 'Short curls', 'תלתלים קצרים'),
  HS('afro', 'textured', 'Afro', 'אפרו'),
  HS('afropuff', 'textured', 'Afro puff', 'פאף אפרו'),
  HS('dreads', 'textured', 'Locs', 'ראסטות'),
  HS('boxbraids', 'textured', 'Box braids', 'צמות דקות'),
  HS('puffs', 'textured', 'Two puffs', 'שני פאפים'),
  HS('mullet', 'medium', 'Mullet', 'מאלט'),
  HS('bob', 'medium', 'Bob', 'קארה'),
  HS('bobfringe', 'medium', 'Bob with bangs', 'קארה עם פוני'),
  HS('lob', 'medium', 'Shoulder length', 'עד הכתפיים'),
  HS('shoulderwavy', 'medium', 'Wavy shoulder', 'גלי עד הכתפיים'),
  HS('wolfcut', 'medium', 'Wolf cut', 'וולף קאט'),
  HS('long', 'long', 'Long', 'ארוך'),
  HS('longwavy', 'long', 'Long waves', 'גלי ארוך'),
  HS('longcurly', 'long', 'Long curls', 'תלתלים ארוכים'),
  HS('verylong', 'long', 'Very long', 'ארוך מאוד'),
  HS('longfringe', 'long', 'Long with bangs', 'ארוך עם פוני'),
  HS('curtain', 'long', 'Curtain bangs', 'פוני וילון'),
  HS('hime', 'long', 'Princess cut', 'תספורת נסיכה'),
  HS('longbuns', 'long', 'Long with buns', 'ארוך עם גולגולים'),
  HS('ponyhigh', 'tied', 'High ponytail', 'קוקו גבוה'),
  HS('ponylow', 'tied', 'Low ponytail', 'קוקו נמוך'),
  HS('sidepony', 'tied', 'Side ponytail', 'קוקו צד'),
  HS('pigtails', 'tied', 'Pigtails', 'שתי קוקיות'),
  HS('braid', 'tied', 'Braid', 'צמה'),
  HS('twinbraids', 'tied', 'Twin braids', 'שתי צמות'),
  HS('bun', 'tied', 'Top bun', 'גולגול עליון'),
  HS('lowbun', 'tied', 'Low bun', 'גולגול נמוך'),
  HS('spacebuns', 'tied', 'Space buns', 'שני גולגולים'),
  HS('bubblepony', 'tied', 'Bubble ponytail', 'קוקו בועות'),
  HS('sidebraid', 'tied', 'Side braid', 'צמה צדדית'),
  HS('crownbraid', 'tied', 'Crown braid', 'צמת כתר'),
  HS('halfup', 'tied', 'Half up', 'חצי אסוף'),
  HS('bald', 'short', 'Bald', 'קירח'),
];
export const HAIR_CATS = [['short', { en: 'Short', he: 'קצר' }], ['medium', { en: 'Medium', he: 'בינוני' }], ['long', { en: 'Long', he: 'ארוך' }], ['tied', { en: 'Tied & braids', he: 'אסוף וצמות' }], ['textured', { en: 'Curly & textured', he: 'מתולתל ומרקמי' }]];
const hairById = Object.fromEntries(HAIRSTYLES.map((x) => [x.id, x]));
// kept for older saves / callers
export const HAIRS = HAIRSTYLES.map((x) => x.id);
export const FACES = OPTIONS.lips;

export function normalizeLook(lk = {}) {
  const l = { ...lk };
  l.skin ??= 0xf1c7a5; l.hair ??= 'short'; if (!hairById[l.hair]) l.hair = { pony: 'ponyhigh', ponytail: 'ponyhigh' }[l.hair] || 'short';
  l.hairColor ??= 0x4a2f1b; l.hairHi ??= null; l.hairTip ??= null;
  l.eyeColor ??= 0x3b2a1a; l.faceShape ??= 'round'; l.eyeShape ??= 'round'; l.brows ??= 'natural'; l.browColor ??= null;
  l.nose ??= 'button'; l.lips ??= { grin: 'grin', calm: 'calm' }[l.face] || 'smile'; l.lipColor ??= 0xd9776f;
  l.freckles ??= 0; l.makeup ??= 'none'; l.makeupColor ??= 0xb69cff; l.blush ??= 0.5; l.blushColor ??= 0xff8f9a; l.mark ??= 'none';
  l.build ??= 'regular'; l.height ??= 'average'; l.beard ??= 'none'; l.pupil ??= 'pround'; l.lashes ??= 'lnatural'; l.eyeColor2 ??= null; l.nailColor ??= null;
  l.top ??= 'top_tee_coral'; l.bottom ??= 'bot_jeans'; l.shoes ??= 'shoes_white';
  for (const k of ['coat', 'hat', 'glasses', 'bag', 'necklace', 'earrings', 'acc', 'socks', 'hands']) l[k] ??= null;
  // older saves kept blazers in the top slot
  if (clothById[l.top]?.slot === 'coat') { l.coat = l.top; l.top = 'top_shirt_white'; }
  l.tint = { ...(l.tint || {}) };
  return l;
}


// ---------------- world scale ----------------
// 1 unit = 1 metre everywhere in the game. The character is 1.75 m tall (eyes at ~1.63 m), so doors (2.2 m),
// floors (3.2 m), benches (0.45 m), buses (3.2 m high) and cars all keep real proportions.
export const BODY = { height: 1.75, hip: 0.93, eye: 1.63, shoulder: 1.37 };
const HIP_Y = BODY.hip;
const SIZE = 0.88;                                   // overall character scale: short, chibi-cartoon proportions
const HEAD_S = 0.47;                                   // big chibi-anime head (cartoon style); head features are authored in "head units" (head radius 0.5)
const HEAD_C = new THREE.Vector3(0, 0.165, 0.014);  // head centre relative to the head joint
const UPPER = 0.275, FORE = 0.245, THIGH = 0.42, SHIN = 0.37, SH_X = 0.175, SH_Y = 0.415, HIP_X = 0.092;
const ZS = 0.66;                                   // torso depth / width

// ---------------- geometry cache ----------------
const gc = new Map();
const geo = (k, f) => { let g = gc.get(k); if (!g) { g = f(); gc.set(k, g); } return g; };
const SPH = () => geo('s', () => new THREE.SphereGeometry(1, 16, 12));
const SPHHI = () => geo('sh', () => new THREE.SphereGeometry(1, 24, 18));
const CAP = (r, l, rs = 12) => geo(`c${r}${l}${rs}`, () => new THREE.CapsuleGeometry(r, l, 4, rs));
const CYL = (rt, rb, hgt, seg = 14, open = false, ts = 0, tl = Math.PI * 2) => geo(`y${rt},${rb},${hgt},${seg},${open},${ts},${tl}`, () => new THREE.CylinderGeometry(rt, rb, hgt, seg, 1, open, ts, tl));
const BOX = () => geo('b', () => new THREE.BoxGeometry(1, 1, 1));
const RBOX = () => geo('rb', () => new RoundedBoxGeometry(1, 1, 1, 3, 0.25));
const TOR = (r, tube, arc = Math.PI * 2, rs = 8, ts = 20) => geo(`t${r},${tube},${arc},${rs},${ts}`, () => new THREE.TorusGeometry(r, tube, rs, ts, arc));
const CONE = (r, hgt, seg = 10) => geo(`k${r},${hgt},${seg}`, () => new THREE.ConeGeometry(r, hgt, seg));
const HEMI = () => geo('hemi', () => new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2));
const LID = () => geo('lid', () => new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.43));
function shapeGeo(key, draw, depth = 0.02) { return geo('sh' + key, () => { const s = new THREE.Shape(); draw(s); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); }); }
// lathe with optional cloth folds (rings of wrinkles in a y-window), knit ribs and an open front (coats)
function tube(key, pts, { seg = 22, folds = [], rib = 0, ps = 0, pl = Math.PI * 2 } = {}) {
  return geo(`tube${key}${seg}${ps}${pl}`, () => {
    // lathe faces point outward only for profiles that run bottom -> top
    const pp = pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts;
    const g = new THREE.LatheGeometry(pp.map(([r, y]) => new THREE.Vector2(r, y)), seg, ps, pl);
    if (folds.length || rib) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z); let k = 1;
        for (const f of folds) { const w = clamp01(1 - Math.abs(y - f.y) / f.h); if (w > 0) k += f.amp * w * Math.sin(y * f.freq + a * (f.twist ?? 2)) * (f.back ? 0.5 + 0.5 * Math.max(0, -Math.cos(a)) : 1); }
        if (rib) k += rib * Math.sin(a * 46);
        p.setX(i, x * k); p.setZ(i, z * k);
      }
      g.computeVertexNormals();
    }
    return g;
  });
}
// a profile cut between y0 and y1 (interpolated at the cut); closeTop adds the centre point at the top
function cut(pts, y0, y1, closeTop = false, grow = 0) {
  const at = (y) => { for (let i = 0; i < pts.length - 1; i++) { const [r0, a] = pts[i], [r1, b] = pts[i + 1]; if ((y >= a && y <= b) || (y <= a && y >= b)) return r0 + (r1 - r0) * ((y - a) / (b - a || 1)); } return pts[0][0]; };
  const up = pts[0][1] < pts[pts.length - 1][1];
  const inside = pts.filter(([r, y]) => r > 0 && (up ? y > y0 && y < y1 : y < y0 && y > y1));
  const out = [[at(y0), y0], ...inside, [at(y1), y1]].map(([r, y]) => [r + grow, y]);
  if (closeTop) out.push([0, y1 + (up ? 0.004 : -0.004)]);
  return out;
}
const rAt = (pts, y) => cut(pts, y, y)[0][0];

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
const mix = (a, b, t) => _c2.set(a).lerp(new THREE.Color(b), t).getHex();
const darker = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------- materials ----------------
let mats = null;
function weaveNormal() {
  const s = 64, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  const img = g.createImageData(s, s), hgt = (x, y) => 0.5 + 0.25 * Math.sin((x / s) * Math.PI * 16) * Math.sin((y / s) * Math.PI * 16) + 0.15 * Math.sin((y / s) * Math.PI * 32);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1); const i = (y * s + x) * 4;
    img.data[i] = 128 - dx * 90; img.data[i + 1] = 128 - dy * 90; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t;
}
function sharedMats() {
  if (mats?.q === Q.level) return mats;
  const hi = Q.level === 'high';
  const std = (o) => (hi ? new THREE.MeshStandardMaterial({ roughness: 0.72, ...o }) : new THREE.MeshLambertMaterial(o));
  const weave = hi ? weaveNormal() : null;
  mats = {
    q: Q.level,
    skin: std({ vertexColors: true, roughness: 0.62 }),
    ds: std({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }),
    cloth: std(hi ? { vertexColors: true, roughness: 0.9, normalMap: weave, normalScale: new THREE.Vector2(0.45, 0.45) } : { vertexColors: true }),
    clothDS: std(hi ? { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, normalMap: weave, normalScale: new THREE.Vector2(0.45, 0.45) } : { vertexColors: true, side: THREE.DoubleSide }),
    hair: std({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }),
    shiny: std({ vertexColors: true, roughness: 0.25, metalness: hi ? 0.35 : 0 }),
    dsShiny: std({ vertexColors: true, roughness: 0.22, metalness: hi ? 0.35 : 0, side: THREE.DoubleSide }),
    glass: std({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }),
  };
  return mats;
}
const fabricMats = new Map();
function fabricMat(color, pattern, ds) {
  const key = `${Q.level}${color}${pattern}${ds}`;
  let m = fabricMats.get(key);
  if (m) { fabricMats.delete(key); fabricMats.set(key, m); }   // the last one used is the last to go
  else {
    const o = { color: 0xffffff, map: fabricTexture(color, pattern), side: ds ? THREE.DoubleSide : THREE.FrontSide };
    m = Q.level === 'high' ? new THREE.MeshStandardMaterial({ ...o, roughness: 0.88 }) : new THREE.MeshLambertMaterial(o);
    m.userData.fabric = [color, pattern]; fabricMats.set(key, m);
    if (fabricMats.size > 160) { const [k, old] = fabricMats.entries().next().value; fabricMats.delete(k); dropFabric(...old.userData.fabric); old.dispose(); }
  }
  return m;
}

// ---------------- skeleton ----------------
const BONES = ['pose', 'pelvis', 'spine', 'neck', 'head', 'eyes', 'tails', 'sh0', 'el0', 'ha0', 'sh1', 'el1', 'ha1', 'hip0', 'kn0', 'ft0', 'hip1', 'kn1', 'ft1'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
const HU = new THREE.Matrix4().compose(HEAD_C, new THREE.Quaternion(), new THREE.Vector3(HEAD_S, HEAD_S, HEAD_S)); // head units -> head joint
const SU = new THREE.Matrix4().makeScale(HEAD_S, HEAD_S, HEAD_S);

// collects every part of a look as skinned geometry (character space) and merges it per material
// body builds: how wide the torso (at each height), the arms and the legs are; every garment grows with them
const BUILDS = { slim: [(y) => 0.92 - 0.02 * smooth(0.1, 0.35, y), 0.9, 0.91], sporty: [(y) => 1 + 0.1 * smooth(0.05, 0.36, y), 1.17, 1.06], full: [(y) => 1.15 - 0.06 * smooth(0.2, 0.42, y), 1.13, 1.13] };
const HEIGHTS = { petite: 0.94, average: 1, tall: 1.05 };
function builder(rest, build) {
  const bw = BUILDS[build];
  const lists = new Map();
  const put = (mat, g) => { let l = lists.get(mat); if (!l) lists.set(mat, (l = [])); l.push(g); };
  function add(bk, g0, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, o = {}) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    const g = flatGeo(g0).clone();
    g.applyMatrix4(_m);
    const pos = g.attributes.position, n = pos.count;
    if (!o.mat) {
      const arr = new Float32Array(n * 3);
      if (!o.fn) _c.set(color);
      for (let i = 0; i < n; i++) { if (o.fn) o.fn(pos.getX(i), pos.getY(i), pos.getZ(i), _c, i, g); arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    if (o.pre) g.applyMatrix4(o.pre);
    const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), base = BI[bk];
    for (let i = 0; i < n; i++) {
      const w = o.w ? o.w(pos.getX(i), pos.getY(i), pos.getZ(i)) : null;
      if (!w) { si[i * 4] = base; sw[i * 4] = 255; continue; }
      let tot = 0; for (let k = 0; k < w.length && k < 4; k++) { si[i * 4 + k] = BI[w[k][0]]; tot += w[k][1]; }
      let left = 255; for (let k = Math.min(w.length, 4) - 1; k > 0; k--) { const v = Math.round((w[k][1] / (tot || 1)) * 255); sw[i * 4 + k] = v; left -= v; }
      sw[i * 4] = Math.max(0, left);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    if (bw && !o.pre) { const limb = /^(sh|el)/.test(bk) ? bw[1] : /^(hip|kn)/.test(bk) ? bw[2] : 0; if (limb || /^(spine|pose|pelvis)$/.test(bk)) { for (let i = 0; i < n; i++) { const k = limb || lerpNeck(bw[0](pos.getY(i)), pos.getY(i)); pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k); } } }
    g.applyMatrix4(rest[bk]);
    const M = sharedMats();
    put(o.mat || (o.hair ? M.hair : o.cloth ? (o.ds ? M.clothDS : M.cloth) : o.glass ? M.glass : o.dsShiny ? M.dsShiny : o.shiny ? M.shiny : o.ds ? M.ds : M.skin), g);
  }
  return {
    add,
    // cloth: fabric texture for patterned items, woven vertex-coloured cloth otherwise
    cloth(bk, g0, item, color, x, y, z, rx, ry, rz, sx, sy, sz, o = {}) {
      if (item?.pattern && item.pattern !== 'solid') add(bk, g0, 0, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, mat: fabricMat(color, item.pattern, o.ds) });
      else if (o.sh) { const cc = new THREE.Color(color), sh = o.sh; add(bk, g0, color, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, cloth: true, fn: (a, b, c, out) => out.copy(cc).multiplyScalar(sh(a, b, c)) }); }
      else add(bk, g0, color, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, cloth: true });
    },
    build(skeleton, parent) {
      const out = [];
      for (const [mat, list] of lists) {
        const m = new THREE.SkinnedMesh(joinGeos(list), mat);
        list.forEach((g) => g.dispose());
        m.bind(skeleton, new THREE.Matrix4()); m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.4); gpuOnly(pack(m.geometry, true));
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.4);
        m.castShadow = true; m.receiveShadow = false;
        parent.add(m); out.push(m);
      }
      return out;
    },
  };
}

// the neck keeps its size on every build
const lerpNeck = (k, y) => 1 + (k - 1) * smooth(0.5, 0.43, y);
// skin weights
const wLimb = (a, b, joint, bl, top = null, topW = 0) => (x, y) => {
  const t = smooth(joint + bl, joint - bl, y);
  const tp = top ? smooth(-0.03, 0.05, y) * topW : 0;
  return top ? [[a, (1 - t) * (1 - tp)], [b, t * (1 - tp)], [top, tp]] : [[a, 1 - t], [b, t]];
};
const wTorso = (x, y) => { const t = smooth(0.1, -0.06, y); return [['spine', 1 - t], ['pose', t]]; };
const wNeck = (x, y) => { const t = smooth(0.47, 0.56, y); return [['spine', 1 - t], ['head', t]]; };
const wPelvis = (x, y) => { const t = smooth(-0.07, -0.15, y) * 0.6 * clamp01(Math.abs(x) / 0.05); return [['pose', 1 - t], [x < 0 ? 'hip0' : 'hip1', t]]; };
const wSkirt = (k) => (x, y) => { const t = smooth(-0.1, -0.6, y) * k * clamp01(Math.abs(x) / 0.06); return [['pose', 1 - t], [x < 0 ? 'hip0' : 'hip1', t]]; };

// ---------------- body profiles (metres) ----------------
const TORSO = [[0, -0.07], [0.142, -0.07], [0.148, 0], [0.139, 0.09], [0.135, 0.15], [0.146, 0.24], [0.159, 0.31], [0.163, 0.355], [0.157, 0.39], [0.135, 0.423], [0.1, 0.448], [0.07, 0.466], [0.052, 0.48], [0, 0.482]];
const WEAR_PELVIS = [[0, -0.135], [0.07, -0.13], [0.115, -0.105], [0.143, -0.065], [0.155, -0.01], [0.152, 0.04], [0.147, 0.056], [0, 0.057]];
const UNTUCKED = [[0.173, -0.1], [0.171, -0.06], [0.163, 0], [0.15, 0.07], [0.143, 0.13], ...TORSO.filter(([, y]) => y > 0.2)];
const SEAT = [[0, -0.168], [0.055, -0.163], [0.1, -0.142], [0.134, -0.098], [0.152, -0.04], [0.155, 0], [0.152, 0.04], [0.147, 0.056], [0, 0.057]];
const sleeveTop = (g) => [[0, 0.037], [0.024, 0.034], [0.042, 0.023], [0.053 + g * 0.6, 0.002], [0.054 + g, -0.028]];
const PELVIS = [[0, -0.15], [0.1, -0.15], [0.14, -0.11], [0.153, -0.05], [0.149, 0.02], [0.143, 0.055], [0, 0.056]];
const LEG = [[0, 0.06], [0.08, 0.045], [0.083, 0], [0.078, -0.12], [0.066, -0.3], [0.054, -0.4], [0.05, -0.44], [0.054, -0.52], [0.05, -0.6], [0.038, -0.72], [0.033, -0.79], [0, -0.8]];
const ARM = [[0, 0.03], [0.028, 0.026], [0.044, 0.012], [0.052, -0.012], [0.053, -0.03], [0.049, -0.1], [0.042, -0.22], [0.037, -0.275], [0.039, -0.32], [0.038, -0.4], [0.03, -0.5], [0.027, -0.52], [0, -0.525]];
// how far out the clothes are at (x, y) on the chest; g = thickness of what is worn
const surfZ = (x, y, g = 1.08) => { const q = rAt(TORSO, Math.max(-0.069, Math.min(0.47, y))) * g; return ZS * Math.sqrt(Math.max(0.0006, q * q - x * x * 0.92)); };
const frontZ = (y, grow = 1) => rAt(TORSO, y) * ZS * grow;

// ---------------- face shape (head units) ----------------
const SHAPES = { round: [1.04, 0.98, 0.9], oval: [0.95, 1.05, 0.8], heart: [1.0, 1.0, 0.66], square: [1.06, 0.96, 1.0], long: [0.92, 1.1, 0.84], diamond: [0.98, 1.04, 0.72], chubby: [1.09, 0.95, 1.02] };
const HEAD_R = 0.5;
function faceScale(shape, y) { const [sx, , chin] = SHAPES[shape] || SHAPES.round; return y < 0 ? sx * (1 + (chin - 1) * Math.pow(Math.min(1, -y / HEAD_R), 1.4)) : sx; }
function headGeo(shape) {
  return geo('head' + shape, () => {
    const g = new THREE.SphereGeometry(HEAD_R, 34, 26); const p = g.attributes.position; const sy = (SHAPES[shape] || SHAPES.round)[1];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let xx = x * faceScale(shape, y), zz = z * 0.95;
      // cheekbones, temples and a fuller back of the skull
      const cheek = Math.max(0, z) * Math.exp(-((y + 0.08) ** 2) / 0.012) * 0.07; xx *= 1 + cheek;
      if (z < 0) zz *= 1.04;
      if (y > 0.18 && z > 0) zz *= 1 - (y - 0.18) * 0.12;
      p.setXYZ(i, xx, y * sy, zz);
    }
    g.computeVertexNormals(); return g;
  });
}
function faceZ(shape, x, y) { const sy = (SHAPES[shape] || SHAPES.round)[1]; const yy = y / sy; const xx = x / faceScale(shape, y); return Math.sqrt(Math.max(0, HEAD_R * HEAD_R - xx * xx - yy * yy)) * 0.95; }

// ---------------- shoes, collars and emblems ----------------
// a last: [z, half width, height] from heel to toe over a flat bottom
const loft = (key, secs, y0 = 0, n = 12, pow = 0.72) => geo('loft' + key, () => {
  const p = [], ix = [], R = n + 1, cv = new THREE.CatmullRomCurve3(secs.map(([z, w, h]) => new THREE.Vector3(w, h, z))), m = 16;
  for (let j = 0; j <= m; j++) { const s = cv.getPoint(j / m), e = Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(j / m - 0.5) * 2 - 0.86) / 0.14 * 0.999)); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI, c = Math.cos(a), q = Math.sin(a); p.push(Math.sign(c) * Math.pow(Math.abs(c), pow) * s.x * e, y0 + Math.pow(q, 0.85) * s.y * e, s.z); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * R + i, b = a + R; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
});
const soleGeo = (key, hgt, k = 1) => geo('sole' + key, () => { const s = new THREE.Shape(), w = 0.05 * k; s.moveTo(-w * 0.8, -0.075); s.bezierCurveTo(-w * 0.7, -0.105, w * 0.7, -0.105, w * 0.8, -0.075); s.bezierCurveTo(w * 0.85, -0.02, w * 1.12, 0.06, w * 1.12, 0.12); s.bezierCurveTo(w * 1.05, 0.205, -w * 1.05, 0.205, -w * 1.12, 0.12); s.bezierCurveTo(-w * 1.12, 0.06, -w * 0.85, -0.02, -w * 0.8, -0.075); const g = new THREE.ExtrudeGeometry(s, { depth: hgt * 0.5, bevelEnabled: true, bevelThickness: hgt * 0.25, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8 }); g.rotateX(Math.PI / 2); return g; });
const SNEAK = [[-0.082, 0.034, 0.07], [-0.05, 0.043, 0.088], [0, 0.047, 0.086], [0.05, 0.05, 0.066], [0.12, 0.053, 0.045], [0.168, 0.046, 0.034], [0.19, 0.028, 0.02]];
const LOAF = [[-0.08, 0.033, 0.05], [-0.05, 0.041, 0.056], [0, 0.043, 0.04], [0.055, 0.047, 0.038], [0.12, 0.05, 0.036], [0.165, 0.042, 0.028], [0.188, 0.024, 0.016]];
const FOOT = [[-0.076, 0.026, 0.05], [-0.045, 0.034, 0.066], [0, 0.037, 0.066], [0.05, 0.041, 0.048], [0.105, 0.043, 0.03], [0.142, 0.038, 0.021], [0.156, 0.026, 0.015]];
// height of a shoe or foot at z, and its half width
const lastAt = (secs, z, k = 2) => { for (let i = 1; i < secs.length; i++) if (z <= secs[i][0]) { const a = secs[i - 1], b = secs[i], t = clamp01((z - a[0]) / (b[0] - a[0])); return a[k] + (b[k] - a[k]) * t; } return secs[secs.length - 1][k]; };
// a strap over the foot at z
const overFoot = (secs, y0, z0, z1, r = 0.0065, grow = 0.004) => curveGeo(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI, z = z0 + (z1 - z0) * Math.sin(a), w = lastAt(secs, z, 1) + grow, h = lastAt(secs, z) + grow, c = Math.cos(a); return new THREE.Vector3(Math.sign(c) * Math.abs(c) ** 0.72 * w, y0 + Math.sin(a) ** 0.85 * h, z); }), r, 22, false, 6);
// heels: the back of the shoe is lifted
const lifted = (key, g, up) => geo('lift' + key, () => { const q = g.clone(), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + up * smooth(0.085, -0.05, p.getZ(i))); q.computeVertexNormals(); return q; });
const collarWing = () => shapeGeo('collar', (s) => { s.moveTo(0, 0); s.lineTo(0.062, 0.012); s.quadraticCurveTo(0.064, -0.022, 0.036, -0.056); s.quadraticCurveTo(0.012, -0.03, 0, 0); }, 0.007);
const lapel = (notch) => shapeGeo('lapel' + notch, (s) => { s.moveTo(0, 0.12); s.lineTo(0.046, 0.1); if (notch) { s.lineTo(0.05, 0.062); s.lineTo(0.034, 0.066); s.lineTo(0.058, 0.044); } else s.lineTo(0.056, 0.05); s.quadraticCurveTo(0.036, -0.05, 0.004, -0.125); s.lineTo(-0.012, -0.1); s.lineTo(0, 0.12); }, 0.007);
function collar(C, item, color, zs, k = 1) {   // a stand round the back of the neck and two pointed wings
  C('spine', CYL(0.066, 0.082, 0.036, 20, true, 0.5, Math.PI * 2 - 1), item, color, 0, 0.468, 0.004, 0, 0, 0, k, 1, k * 0.96, { ds: true });
  for (const s of [-1, 1]) C('spine', collarWing(), item, color, s * 0.004 * k, 0.466, 0.07 * k + (k > 1 ? 0.012 : 0.006), -0.5, s > 0 ? 0.5 : Math.PI - 0.5, 0, k, k, 1, { ds: true });
}
const EMBLEMS = {
  star: (s) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.018 : 0.04; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } },
  heart: (s) => { s.moveTo(0, -0.036); s.bezierCurveTo(-0.065, 0.004, -0.03, 0.048, 0, 0.016); s.bezierCurveTo(0.03, 0.048, 0.065, 0.004, 0, -0.036); },
  bolt: (s) => { s.moveTo(0.012, 0.046); s.lineTo(-0.026, -0.006); s.lineTo(-0.003, -0.003); s.lineTo(-0.012, -0.046); s.lineTo(0.026, 0.01); s.lineTo(0.003, 0.006); },
  flower: (s) => { for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = 0.028 + 0.012 * Math.cos(a * 5); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } },
  peak: (s) => { s.moveTo(-0.045, -0.026); s.lineTo(-0.014, 0.024); s.lineTo(0.002, 0.002); s.lineTo(0.015, 0.018); s.lineTo(0.045, -0.026); },
};
// the peak of a cap: wide, curved down at the sides
const capBrim = () => geo('brim', () => { const p = [], ix = [], n = 18, m = 5; for (let lay = 0; lay < 2; lay++) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n * 2 - 1) * 1.02, k = j / m, r = 0.545 + k * 0.36 * Math.pow(Math.max(0, Math.cos(a * 1.5)), 0.6); p.push(Math.sin(a) * r, 0.235 - k * 0.05 - a * a * 0.1 - lay * 0.022, Math.cos(a) * r); } const R = n + 1, L = R * (m + 1); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * R + i, b = a + R; ix.push(a, b, a + 1, a + 1, b, b + 1, a + L, a + 1 + L, b + L, a + 1 + L, b + 1 + L, b + L); } for (let i = 0; i < n; i++) { const a = m * R + i; ix.push(a, a + L, a + 1, a + 1, a + L, a + 1 + L); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
const EMB = Object.keys(EMBLEMS), idHash = (id) => { let h = 7; for (const c of String(id).replace(/_v\d$/, '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const accentOf = (c) => { const k = new THREE.Color(c), h = {}; k.getHSL(h); return h.s < 0.18 ? (h.l > 0.5 ? 0xff6f91 : 0xffd34e) : h.l > 0.55 ? 0xffffff : new THREE.Color().setHSL((h.h + 0.12) % 1, 0.9, 0.72).getHex(); };
// soft shading painted on plain cloth
const bodyShade = (x, y, z) => { const a = Math.atan2(x, z); return (0.93 + 0.1 * smooth(0, 0.4, y)) * (1 - 0.08 * smooth(0.75, 1, Math.abs(Math.sin(a)))) * (1 + 0.055 * Math.sin(y * 62 + a * 3.2) * smooth(0.17, 0.0, y)); };
const sleeveShade = (x, y, z) => 0.97 + 0.05 * Math.sin(y * 95 + Math.atan2(x, z) * 2) * Math.exp(-(((y + UPPER) / 0.07) ** 2)) - 0.09 * smooth(-0.02, 0.05, -Math.abs(x)) * 0;

// ---------------- the character ----------------
// While the game is loading, people in the city are only planned; their bodies are dressed a few per frame afterwards, nearest first.
let deferring = false; const waiting = [];
export function deferCharacters(on) { deferring = on; }
const _wp = new THREE.Vector3();
export function dressWaiting(near, budget = 7) {
  if (!waiting.length) return 0;
  const t0 = performance.now(), dist = new Map(waiting.map((w) => [w, w.root.getWorldPosition(_wp).distanceToSquared(near)]));
  waiting.sort((a, b) => dist.get(b) - dist.get(a));
  do { const w = waiting.pop(); w.setLook(w.look); } while (waiting.length && performance.now() - t0 < budget);
  return waiting.length;
}
export function buildCharacter(look, opts = {}) {
  sharedMats();
  const root = new THREE.Group();
  const bone = (name, parent, x, y, z) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); parent.add(b); return b; };
  // everything hangs off a scaled rig: characters are a little shorter and cuter (~1.6 m) while keeping the authored proportions
  const rig = new THREE.Group(); rig.scale.setScalar(SIZE); root.add(rig);
  const pose = bone('hips', rig, 0, HIP_Y, 0);
  const pelvis = bone('pelvis', pose, 0, 0, 0);
  const spine = bone('spine', pose, 0, 0.02, 0);
  const neck = bone('neck', spine, 0, 0.44, 0);
  const head = bone('head', neck, 0, 0.052, 0);
  const eyes = bone('eyes', head, HEAD_C.x, HEAD_C.y + 0.03 * HEAD_S, HEAD_C.z);
  const tails = bone('tails', head, HEAD_C.x, HEAD_C.y, HEAD_C.z);
  const shoulder = [-1, 1].map((s) => bone('shoulder', spine, s * SH_X, SH_Y, -0.005));
  const elbow = shoulder.map((s) => bone('elbow', s, 0, -UPPER, 0));
  const hand = elbow.map((e) => bone('hand', e, 0, -FORE, 0));
  const hip = [-1, 1].map((s) => bone('thigh', pose, s * HIP_X, -0.07, 0));
  const knee = hip.map((h) => bone('knee', h, 0, -THIGH, 0));
  const foot = knee.map((k) => bone('foot', k, 0, -SHIN, 0));
  const list = [pose, pelvis, spine, neck, head, eyes, tails, shoulder[0], elbow[0], hand[0], shoulder[1], elbow[1], hand[1], hip[0], knee[0], foot[0], hip[1], knee[1], foot[1]];
  root.updateMatrixWorld(true);
  const rest = Object.fromEntries(BONES.map((k, i) => [k, list[i].matrixWorld.clone()]));
  const skeleton = new THREE.Skeleton(list, list.map((b) => b.matrixWorld.clone().invert()));
  const bones = { pose, pelvis, spine, neck, head, eyes, tails, shoulder, elbow, hand, hip, knee, foot, skeleton };
  const held = new THREE.Group(); held.scale.setScalar(0.65); held.position.y = -0.08; hand[1].add(held);
  const self = { root, body: pose, bones, parts: { head, legs: hip, arms: shoulder, held }, look: null, setLook, animate, wave: 0, phase: 0, mode: 'ground', blinkT: 2, t: Math.random() * 10, dance: 0 };
  let built = [];

  function setLook(lk0) {
    const lk = normalizeLook(lk0);
    self.look = lk; rig.scale.setScalar(SIZE * (HEIGHTS[lk.height] || 1));
    for (const m of built) { m.parent?.remove(m); m.geometry.dispose(); }
    const B = builder(rest, lk.build);
    const A = B.add, C = B.cloth;
    const H = (g, c, x, y, z, rx, ry, rz, sx, sy, sz, o = {}) => A('head', g, c, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, pre: HU });
    const HC = (g, item, c, x, y, z, rx, ry, rz, sx, sy, sz, o = {}) => C('head', g, item, c, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, pre: HU });
    const E = (g, c, x, y, z, rx, ry, rz, sx, sy, sz, o = {}) => A('eyes', g, c, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, pre: SU });
    const it = (slot) => clothById[lk[slot]] || null;
    const col = (slot) => lk.tint?.[slot] ?? it(slot)?.color;
    const top = it('top') || clothById.top_tee_white, bot = it('bottom') || clothById.bot_jeans, shoes = it('shoes') || clothById.shoes_white, coat = it('coat');
    const topC = col('top') ?? top.color, botC = col('bottom') ?? bot.color, shoeC = col('shoes') ?? shoes.color;
    const skin = lk.skin, skinD = darker(skin, 0.9);
    const ts = top.style, isDress = DRESSES.includes(ts);
    const seam = (c, k = 0.82) => (x, y, z, cc) => { cc.set(c); const a = Math.abs(Math.atan2(x, z)); if (Math.abs(a - Math.PI / 2) < 0.07) cc.multiplyScalar(k); };

    // ================= body (skin) =================
    const sockIt = it('socks'), sockC = col('socks') ?? sockIt?.color, handIt = it('hands'), handC = col('hands') ?? handIt?.color, palm = handIt?.style === 'gloves' ? handC : skin;
    const longSl = ['longsleeve', 'shirt', 'hoodie', 'sweater', 'jacket', 'turtleneck', 'raglan', 'sweatervest'].includes(ts), covers = !!coat && !['cape', 'puffvest'].includes(coat.style);
    const legsBare = isDress || ['skirt', 'pleated', 'mini', 'longskirt', 'tutu', 'tiered'].includes(bot.style);
    const fullPants = !legsBare && bot.style !== 'shorts', shorts = !legsBare && bot.style === 'shorts';
    A('spine', tube('torso', TORSO, { seg: 26 }), skin, 0, 0, 0, 0, 0, 0, 0.98, 1, ZS * 0.98, { w: wTorso });
    A('spine', CYL(0.055, 0.06, 0.11, 16), skin, 0, 0.49, 0.005, 0, 0, 0, 1, 1, 0.95, { w: wNeck });
    A('pelvis', tube('pelvis', WEAR_PELVIS), skin, 0, 0, 0, 0, 0, 0, 0.97, 0.94, 0.655, { w: wPelvis });
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, sh = 'sh' + i, el = 'el' + i, ha = 'ha' + i, hp = 'hip' + i, kn = 'kn' + i, ft = 'ft' + i;
      // only the skin that can be seen: nothing peeks through a sleeve or a trouser leg
      if (longSl || covers) A(sh, tube('armLow', cut(ARM, -0.43, -0.524), { seg: 16 }), skin, 0, 0, 0, 0, 0, 0, 1, 1, 0.92, { w: wLimb(sh, el, -UPPER, 0.045) });
      else {
        A(sh, tube('arm', ARM, { seg: 16 }), skin, 0, 0, 0, 0, 0, 0, 1, 1, 0.92, { w: wLimb(sh, el, -UPPER, 0.045, 'spine', 0.3) });
        if (['tank', 'offshoulder'].includes(ts) || (isDress && ts !== 'pinafore')) { A(sh, SPH(), skin, 0, -0.024, 0, 0, 0, 0, 0.0545, 0.054, 0.052); A('spine', SPH(), skin, s * 0.108, 0.408, -0.003, 0, 0, s * -0.42, 0.09, 0.04, 0.05); }   // rounded shoulders that run into the neck
      }
      A(hp, tube(fullPants ? 'legLow' : shorts ? 'legMid' : 'leg', fullPants ? cut(LEG, -0.7, -0.799) : shorts ? cut(LEG, -0.17, -0.799) : LEG, { seg: 18 }), skin, 0, 0, 0, 0, 0, 0, 1, 1, 0.94, { w: wLimb(hp, kn, -THIGH, 0.05, 'pose', 0.5) });
      // hand: palm, four fingers and a thumb
      A(ha, RBOX(), palm, 0, -0.045, 0.004, 0, 0, 0, 0.032, 0.09, 0.075);
      for (let f = 0; f < 4; f++) { const zf = 0.027 - f * 0.018, len = [0.05, 0.058, 0.055, 0.044][f]; A(ha, CAP(0.0092, len, 6), palm, -s * 0.004, -0.1 - len / 2, zf, 0, 0, s * 0.18); }
      A(ha, CAP(0.011, 0.045, 6), palm, -s * 0.012, -0.045, 0.045, 0.7, 0, -s * 0.35);
      if (palm === skin && (lk.nailColor != null || lk.makeup === 'bold' || lk.makeup === 'glitter')) for (let f = 0; f < 4; f++) A(ha, SPH(), lk.nailColor ?? lk.makeupColor, -s * 0.004, -0.13 - [0.05, 0.058, 0.055, 0.044][f] / 2 + 0.01, 0.027 - f * 0.018, 0, 0, 0, 0.008, 0.01, 0.008, { shiny: true });
    }

    // ================= tops =================
    const fullTop = !['tank', 'crop', 'offshoulder'].includes(ts) && (!isDress || ts === 'pinafore'), under = ts === 'pinafore' || ts === 'sweatervest', shirtC = under ? 0xfbf8f3 : topC, sleeveC = under ? shirtC : ts === 'raglan' ? accentOf(topC) : topC, sleeveItem = under || ts === 'raglan' ? null : top;
    const loose = !legsBare && !isDress && ts !== 'crop' && bot.style !== 'overalls' && coat?.style !== 'puffer';   // worn over the trousers, tucked into a skirt
    const knit = ts === 'sweater' ? 0.012 : 0;
    const topFolds = [{ y: 0.03, h: 0.13, amp: 0.02, freq: 62, twist: 3 }], tw = { w: wTorso, sh: bodyShade };
    const profile = (pts, y1) => (loose ? cut(UNTUCKED, -0.1, y1 ?? 0.478, y1 == null) : y1 == null ? TORSO.slice() : cut(TORSO, -0.07, y1));
    if (fullTop) C('spine', tube('top' + ts + loose, profile(), { seg: 28, folds: topFolds, rib: knit }), ts === 'pinafore' ? null : top, ts === 'pinafore' ? shirtC : topC, 0, 0, 0, 0, 0, 0, 1.04, 1, ZS * 1.08, { ...tw, ds: loose });
    else if (ts === 'crop') { C('spine', tube('crop', cut(TORSO, 0.17, 0.478, true, 0.003), { seg: 28 }), top, topC, 0, 0, 0, 0, 0, 0, 1.04, 1, ZS * 1.08, { ...tw, ds: true }); A('spine', TOR(rAt(TORSO, 0.17) * 1.04 + 0.003, 0.005, Math.PI * 2, 5, 30), darker(topC, 0.86), 0, 0.174, 0, Math.PI / 2, 0, 0, 1, ZS * 1.04, 1, { cloth: true, w: wTorso }); }
    else C('spine', tube('bodice' + ts + loose, profile(null, ts === 'gown' || ts === 'offshoulder' ? 0.355 : 0.375), { seg: 28, folds: topFolds }), top, topC, 0, 0, 0, 0, 0, 0, 1.04, 1, ZS * 1.08, { ...tw, ds: true });
    if (loose && !['hoodie', 'sweater', 'sweatervest'].includes(ts)) A('spine', TOR(0.173 * 1.04, 0.0048, Math.PI * 2, 5, 32), darker(topC, 0.84), 0, -0.098, 0, Math.PI / 2, 0, 0, 1, ZS * 1.04, 1, { cloth: true, w: wTorso });
    if (ts === 'tank' || (isDress && ts !== 'pinafore')) {
      const yT = ts === 'gown' ? 0.355 : 0.375, rT = rAt(TORSO, yT);
      A('spine', TOR(rT * 1.04, 0.0055, Math.PI * 2, 5, 32), darker(topC, 0.86), 0, yT, 0, Math.PI / 2, 0, 0, 1, ZS * 1.04, 1, { cloth: true, w: wTorso });
      // straps follow the shoulder from front to back
      const strap = geo('strap' + yT, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.088, yT - 0.012, 0.094], [0.09, 0.4, 0.078], [0.092, 0.43, 0.048], [0.093, 0.449, 0.0], [0.092, 0.43, -0.052], [0.09, 0.4, -0.08], [0.088, yT - 0.012, -0.096]].map((q) => new THREE.Vector3(...q))), 20, 0.0105, 6));
      for (const s of [-1, 1]) C('spine', strap, top, topC, s > 0 ? 0 : -0.002, 0, 0, 0, s > 0 ? 0 : Math.PI, 0, 1, 1, 1, { w: wTorso });
    }
    if (ts === 'gown') for (let k = 0; k < 11; k++) { const a = (k / 10 - 0.5) * 1.5, rr = rAt(TORSO, 0.355) * 1.06; A('spine', SPH(), 0xffffff, Math.sin(a) * rr, 0.357, Math.cos(a) * rr * ZS * 1.04, 0, 0, 0, 0.0075, 0.0075, 0.0075, { shiny: true }); }
    if (ts === 'offshoulder') {   // a soft frill round the chest and the arms
      const frill = geo('frill', () => { const p = [], ix = [], n = 60, m = 5, R = n + 1; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, k = j / m, wv = 1 + 0.035 * k * Math.sin(a * 13), sx = 0.205 + 0.045 * k, sz = 0.105 + 0.028 * k; p.push(Math.sin(a) * sx * wv, 0.392 - 0.095 * k - 0.012 * Math.cos(a * 2) * -1, Math.cos(a) * sz * wv); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * R + i, b = a + R; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(), uv = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) uv.push(i / n * 2, j / m * 0.4); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; });
      if (!covers) { C('spine', frill, top, mix(topC, 0xffffff, 0.12), 0, 0, 0, 0, 0, 0, 1, 1, 1, { ds: true, sh: (x, y, z) => 0.98 + 0.05 * Math.sin(Math.atan2(x, z) * 13) }); A('spine', TOR(1, 0.028, Math.PI * 2, 6, 48), darker(topC, 0.88), 0, 0.392, 0, Math.PI / 2, 0, 0, 0.206, 0.106, 0.2, { cloth: true }); }
      else A('spine', TOR(rAt(TORSO, 0.355) * 1.04, 0.0055, Math.PI * 2, 5, 32), darker(topC, 0.86), 0, 0.355, 0, Math.PI / 2, 0, 0, 1, ZS * 1.04, 1, { cloth: true, w: wTorso });
    }
    if (ts === 'jersey' && !covers) {   // the player's number, front and back
      const nu = [23, 10, 45, 88, 32, 99, 64][idHash(top.id) % 7], SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'], ink = accentOf(topC);
      for (const f of [1, -1]) String(nu).split('').forEach((d, q) => { const ox = (q - 0.5) * 0.062 * f, z = f * (frontZ(0.27, 1.1) + 0.001), S0 = [[0, 0.036, 1], [-0.019, 0.018, 0], [0.019, 0.018, 0], [0, 0, 1], [-0.019, -0.018, 0], [0.019, -0.018, 0], [0, -0.036, 1]]; S0.forEach(([x, y, hz], k) => { if (SEG[d][k] === '1') A('spine', RBOX(), ink, ox + x * f, 0.27 + y, f * (surfZ(ox + x * f, 0.27 + y, 1.1) + 0.003), 0, (ox + x * f) * 4 * f, 0, hz ? 0.046 : 0.011, hz ? 0.011 : 0.044, 0.012, { cloth: true }); }); });
      A('spine', TOR(0.068, 0.0085, Math.PI * 2, 6, 22), ink, 0, 0.456, 0.006, Math.PI / 2.15, 0, 0, 1.05, 0.92, 1, { cloth: true, w: wNeck });
    }
    if (ts === 'polo') { collar(C, top, darker(topC, 0.94), ZS * 1.08); C('spine', RBOX(), top, darker(topC, 0.95), 0, 0.385, frontZ(0.385, 1.1) - 0.004, -0.42, 0, 0, 0.028, 0.1, 0.01); for (let k = 0; k < 2; k++) A('spine', CYL(0.0062, 0.0062, 0.005, 10), 0xffffff, 0, 0.41 - k * 0.036, frontZ(0.41 - k * 0.036, 1.1) + 0.004, Math.PI / 2 - 0.42, 0, 0, 1, 1, 1, { shiny: true }); }
    if (ts === 'turtleneck') { for (const [y, rr] of [[0.462, 0.078], [0.486, 0.072], [0.508, 0.07]]) A('spine', TOR(rr, 0.0155, Math.PI * 2, 8, 24), darker(topC, 0.95), 0, y, 0.005, Math.PI / 2, 0, 0, 1, 0.96, 1, { cloth: true, w: wNeck }); }
    if (ts === 'raglan') A('spine', TOR(0.067, 0.0095, Math.PI * 2, 6, 22), sleeveC, 0, 0.458, 0.006, Math.PI / 2.15, 0, 0, 1.05, 0.92, 1, { cloth: true, w: wNeck });
    if (under) collar(C, null, shirtC, ZS * 1.08);
    if (ts === 'sweatervest') { const vz = frontZ(0.39, 1.1) - 0.008; A('spine', shapeGeo('vneck', (s) => { s.moveTo(-0.05, 0.06); s.lineTo(0.05, 0.06); s.lineTo(0, -0.05); }, 0.012), shirtC, 0, 0.395, vz, -0.36, 0, 0, 1, 1, 1, { cloth: true }); for (const s of [-1, 1]) A('spine', CAP(0.0065, 0.105, 6), darker(topC, 0.78), s * 0.026, 0.398, vz + 0.01, -0.36, 0, s * -0.43, 1, 1, 1, { cloth: true }); A('spine', CYL(loose ? 0.176 : 0.15, loose ? 0.168 : 0.146, 0.04, 28, true), darker(topC, 0.84), 0, loose ? -0.09 : -0.045, 0, 0, 0, 0, 1.045, 1, ZS * 1.08, { cloth: true, ds: true, w: wTorso }); }
    if (ts === 'pinafore') {   // the bib and the wide straps of the dress over a white shirt
      const g = 1.115; C('spine', tube('bib', cut(TORSO, 0.03, 0.29, false, 0.004), { seg: 20, ps: -0.95, pl: 1.9 }), top, topC, 0, 0, 0, 0, 0, 0, 1.06, 1, ZS * 1.12, { ds: true, w: wTorso }); C('spine', tube('bibBack', cut(TORSO, 0.03, 0.2, false, 0.004), { seg: 20, ps: Math.PI - 1.5, pl: 3 }), top, topC, 0, 0, 0, 0, 0, 0, 1.06, 1, ZS * 1.12, { ds: true, w: wTorso });
      for (const s of [-1, 1]) { const st = geo('pinS' + s, () => curveGeo([[0.075, 0.27], [0.084, 0.36], [0.09, 0.42]].map(([x, y]) => new THREE.Vector3(s * x, y, surfZ(x, y, g) + 0.004)).concat([new THREE.Vector3(s * 0.09, 0.458, 0)], [[0.082, 0.4], [0.05, 0.28], [0.03, 0.19]].map(([x, y]) => new THREE.Vector3(s * x, y, -surfZ(x, y, g) - 0.004))), 0.0125, 34, false, 6)); C('spine', st, top, darker(topC, 0.95), 0, 0, 0, 0, 0, 0, 1, 1, 1); A('spine', CYL(0.012, 0.012, 0.006, 14), 0xf4e3b0, s * 0.072, 0.272, surfZ(0.072, 0.272, g) + 0.012, Math.PI / 2, 0, 0, 1, 1, 1, { shiny: true }); }
      C('spine', RBOX(), top, darker(topC, 0.93), 0, 0.17, frontZ(0.17, 1.17), 0, 0, 0, 0.085, 0.07, 0.01);
    }
    if (ts === 'sailor') {
      const cc = accentOf(topC) === 0xffffff ? 0x24386b : topC === 0xffffff || new THREE.Color(topC).r > 0.7 ? 0x24386b : 0xffffff, line = cc === 0xffffff ? 0x24386b : 0xffffff, bow = 0xe8384f;
      A('spine', shapeGeo('sailB', (s) => { s.moveTo(-0.112, 0.075); s.lineTo(0.112, 0.075); s.lineTo(0.105, -0.075); s.quadraticCurveTo(0, -0.085, -0.105, -0.075); }, 0.008), cc, 0, 0.375, -frontZ(0.36, 1.12) - 0.01, 0.13, 0, 0, 1, 1, 1, { cloth: true, ds: true }); A('spine', RBOX(), line, 0, 0.312, -frontZ(0.32, 1.12) - 0.012, 0.13, 0, 0, 0.19, 0.006, 0.006, { cloth: true });
      for (const s of [-1, 1]) { const f = geo('sailF' + s, () => { const sh = new THREE.Shape(); sh.moveTo(0.004, -0.1); sh.lineTo(0.05, 0.052); sh.lineTo(0.112, 0.052); sh.quadraticCurveTo(0.09, -0.02, 0.004, -0.1); const g = new THREE.ShapeGeometry(sh, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, s * x, y, surfZ(x, y + 0.4, 1.12) + 0.006); } g.computeVertexNormals(); return g; }); A('spine', f, cc, 0, 0.4, 0, 0, 0, 0, 1, 1, 1, { cloth: true, ds: true }); C('spine', SPH(), null, bow, s * 0.034, 0.3, frontZ(0.3, 1.14) + 0.008, 0, 0, s * 0.25, 0.036, 0.021, 0.013); A('spine', RBOX(), darker(bow, 0.9), s * 0.017, 0.262, frontZ(0.262, 1.13) + 0.006, 0, 0, s * 0.3, 0.02, 0.07, 0.007, { cloth: true }); }
      A('spine', SPH(), darker(bow, 0.8), 0, 0.3, frontZ(0.3, 1.14) + 0.016, 0, 0, 0, 0.012, 0.014, 0.01, { cloth: true });
    }
    if (bot.style === 'overalls' && !isDress) {   // bib, straps and buckles
      const g = 1.115, back = darker(botC, 0.95); C('spine', tube('ovBib', cut(TORSO, 0.01, 0.275, false, 0.004), { seg: 18, ps: covers ? -0.34 : -0.82, pl: covers ? 0.68 : 1.64 }), bot, botC, 0, 0, 0, 0, 0, 0, 1.06, 1, ZS * 1.12, { ds: true, w: wTorso }); C('spine', tube('ovBack', cut(TORSO, 0.01, 0.13, false, 0.004), { seg: 28 }), bot, back, 0, 0, 0, 0, 0, 0, 1.06, 1, ZS * 1.12, { ds: true, w: wTorso });
      if (!covers) for (const s of [-1, 1]) { C('spine', geo('ovS' + s, () => curveGeo([[0.078, 0.262], [0.086, 0.36], [0.09, 0.42]].map(([x, y]) => new THREE.Vector3(s * x, y, surfZ(x, y, g) + 0.004)).concat([new THREE.Vector3(s * 0.09, 0.458, 0)], [[0.08, 0.4], [0.045, 0.27], [0.02, 0.12]].map(([x, y]) => new THREE.Vector3(s * x, y, -surfZ(x, y, g) - 0.004))), 0.0115, 34, false, 6)), bot, back, 0, 0, 0, 0, 0, 0, 1, 1, 1); A('spine', RBOX(), 0xe0b35a, s * 0.077, 0.262, surfZ(0.077, 0.262, g) + 0.013, 0, 0, 0, 0.03, 0.026, 0.007, { shiny: true }); }
      C('spine', RBOX(), bot, darker(botC, 0.9), 0, 0.17, frontZ(0.17, 1.17), 0, 0, 0, covers ? 0.055 : 0.09, 0.075, 0.01); A('spine', RBOX(), 0xe0a85a, 0, 0.2, frontZ(0.2, 1.17) + 0.005, 0, 0, 0, covers ? 0.05 : 0.082, 0.0035, 0.004, { cloth: true });
    }
    // little things that tell one shirt from the next: a chest print, an embroidered badge or a pocket
    if (['tee', 'longsleeve', 'crop', 'sweater', 'hoodie', 'tank'].includes(ts) && (!top.pattern || top.pattern === 'solid' || top.pattern === 'knit') && !covers && coat?.style !== 'puffvest' && bot.style !== 'overalls') {
      const h = idHash(top.id), kind = h % 3, em = shapeGeo('em' + EMB[h % 5], EMBLEMS[EMB[h % 5]], 0.012), ac = accentOf(topC);
      if (kind === 0 || ts === 'crop') A('spine', em, ac, 0, 0.285, frontZ(0.285, 1.1) - 0.009, 0.1, 0, 0, 1.45, 1.45, 1, { cloth: true });
      else if (kind === 1 || ts !== 'tee') A('spine', em, ac, 0.075, 0.325, frontZ(0.325, 1.1) - 0.024, 0.06, 0.42, 0, 0.58, 0.58, 1, { cloth: true });
      else { C('spine', RBOX(), top, darker(topC, 0.92), 0.075, 0.3, frontZ(0.3, 1.1) - 0.014, 0.08, 0.42, 0, 0.058, 0.064, 0.008); A('spine', BOX(), ac, 0.075, 0.326, frontZ(0.326, 1.1) - 0.0095, 0.08, 0.42, 0, 0.054, 0.007, 0.008, { cloth: true }); }
    }
    // necklines / collars
    if (['tee', 'longsleeve', 'crop', 'sweater', 'sailor'].includes(ts)) A('spine', TOR(0.066, ts === 'sweater' ? 0.016 : 0.009, Math.PI * 2, 6, 22), darker(topC, 0.9), 0, 0.458, 0.006, Math.PI / 2.15, 0, 0, 1.05, 0.92, 1, { cloth: true, w: wNeck });
    if (ts === 'shirt' || ts === 'jacket') {
      collar(C, top, darker(topC, 0.96), ZS * 1.08);
      A('spine', BOX(), darker(topC, 0.93), 0, 0.19, frontZ(0.19, 1.1) - 0.003, -0.04, 0, 0, 0.022, 0.48, 0.008, { cloth: true });
      for (let k = 0; k < 5; k++) { const y = -0.01 + k * 0.095; A('spine', CYL(0.0065, 0.0065, 0.004, 8), ts === 'jacket' ? 0xd9b36a : 0xf2f2f2, 0, y, Math.max(frontZ(y, 1.1), 0.095) + 0.004, Math.PI / 2, 0, 0, 1, 1, 1, { shiny: true }); }
      C('spine', BOX(), top, darker(topC, 0.95), 0.075, 0.3, frontZ(0.3, 1.1) - 0.014, 0.08, 0.42, 0, 0.056, 0.062, 0.008);
    }
    if (ts === 'jacket') C('spine', RBOX(), top, darker(topC, 0.95), -0.075, 0.3, frontZ(0.3, 1.1) - 0.014, 0.08, -0.42, 0, 0.056, 0.062, 0.008);
    if (ts === 'hoodie') {
      if (coat && coat.style !== 'cape') C('spine', TOR(0.076, 0.02, Math.PI * 2, 8, 22), top, topC, 0, 0.476, 0.002, Math.PI / 2.1, 0, 0, 1, 0.95, 1, { w: wNeck });   // the hood is tucked in, only its collar shows
      else C('spine', TOR(0.085, 0.034, Math.PI * 1.25, 8, 18), top, topC, 0, 0.465, -0.035, Math.PI / 2.4, 0, Math.PI * 1.875, 1, 1, 0.9);
      if (!covers) C('spine', RBOX(), top, darker(topC, 0.93), 0, 0.07, frontZ(0.09, 1.1) + 0.002, 0.03, 0, 0, 0.16, 0.1, 0.02);
      for (const s of [-1, 1]) A('spine', CYL(0.004, 0.004, 0.13, 5), 0xf2f2f2, s * 0.03, 0.39, frontZ(0.39, 1.1) + 0.004, -0.15, 0, 0);
      A('spine', CYL(loose ? 0.176 : 0.15, loose ? 0.168 : 0.146, 0.045, 28, true), darker(topC, 0.86), 0, loose ? -0.095 : -0.05, 0, 0, 0, 0, 1.045, 1, ZS * 1.08, { cloth: true, ds: true, w: wTorso });
    }
    if (ts === 'sweater') A('spine', CYL(loose ? 0.176 : 0.15, loose ? 0.168 : 0.146, 0.05, 28, true), darker(topC, 0.88), 0, loose ? -0.095 : -0.045, 0, 0, 0, 0, 1.04, 1, ZS * 1.08, { cloth: true, ds: true, w: wTorso });
    if (ts === 'blouse') A('spine', TOR(0.075, 0.014, Math.PI * 2, 6, 26), mix(topC, 0xffffff, 0.4), 0, 0.455, 0.008, Math.PI / 2.2, 0, 0, 1.08, 0.95, 1, { cloth: true, w: wNeck });
    // sleeves
    for (let i = 0; i < 2; i++) {
      const sh = 'sh' + i, el = 'el' + i;
      if (longSl) {
        const sl = cut(ARM, -0.05, -0.47, false, 0.012);
        C(sh, tube('sleeve', [...sleeveTop(0.011), ...sl], { seg: 18, folds: [{ y: -UPPER, h: 0.06, amp: 0.07, freq: 120, back: true }, { y: -0.43, h: 0.05, amp: 0.05, freq: 150 }], rib: knit }), sleeveItem, sleeveC, 0, 0, 0, 0, 0, 0, 1, 1, 0.98, { sh: sleeveShade, w: wLimb(sh, el, -UPPER, 0.045, 'spine', 0.3) });
        A(sh, CYL(0.0435, 0.041, 0.03, 16, true), darker(sleeveC, 0.88), 0, -0.462, 0, 0, 0, 0, 1, 1, 0.95, { cloth: true, ds: true, w: wLimb(sh, el, -UPPER, 0.045) });
      } else if (['tee', 'crop', 'polo', 'jersey', 'sailor', 'pinafore'].includes(ts) && !covers) {
        C(sh, tube('teeSleeve', [...sleeveTop(0.012), [0.068, -0.07], [0.071, -0.135]], { seg: 20 }), sleeveItem, sleeveC, 0, 0, 0, 0, 0, i ? 0.06 : -0.06, 1, 1, 0.95, { w: wLimb(sh, el, -UPPER, 0.04, 'spine', 0.3), ds: true });
        A(sh, TOR(0.0705, 0.0055, Math.PI * 2, 5, 20), under ? darker(sleeveC, 0.9) : ts === 'jersey' || idHash(top.id) % 4 === 1 ? accentOf(topC) : darker(topC, 0.86), i ? 0.008 : -0.008, -0.134, 0, Math.PI / 2, 0, 0, 1, 0.95, 1, { cloth: true });
      } else if (ts === 'blouse' && !covers) { C(sh, tube('puffSleeve', [[0, 0.046], [0.04, 0.041], [0.069, 0.02], [0.084, -0.015], [0.082, -0.055], [0.062, -0.092], [0.05, -0.1]], { seg: 24, folds: [{ y: -0.02, h: 0.09, amp: 0.035, freq: 6, twist: 9 }] }), top, topC, 0, 0, 0, 0, 0, 0, 1, 1, 0.95, { ds: true }); A(sh, TOR(0.054, 0.008, Math.PI * 2, 6, 20), darker(topC, 0.88), 0, -0.1, 0, Math.PI / 2, 0, 0, 1, 0.95, 1, { cloth: true }); }
    }

    // ================= bottoms =================
    const pelvisItem = isDress ? top : bot, pelvisC = isDress ? topC : botC;
    C('pelvis', legsBare ? tube('pelvisCloth', WEAR_PELVIS, { seg: 26 }) : geo('seatG', () => { const g = tube('seat', SEAT, { seg: 26 }).clone(), a = g.attributes.normal; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), l = Math.hypot(x, z) || 1; a.setXYZ(i, x / l * 0.97, a.getY(i) * 0.24, z / l * 0.97); } return g; }), pelvisItem, pelvisC, 0, 0, 0, 0, 0, 0, 1.03, 1, 0.7, { w: wPelvis });
    if (fullPants || shorts) {
      const room = { leggings: 0.006, pants: 0.014, joggers: 0.02, cargo: 0.022, wide: 0.022, flare: 0.009, overalls: 0.021 }[bot.style] ?? 0.018, denim = bot.pattern === 'denim' || /jean/.test(bot.id);
      const end = shorts ? -0.22 : -0.775;
      const folds = shorts ? [] : [{ y: -THIGH, h: 0.07, amp: bot.style === 'leggings' ? 0.02 : 0.06, freq: 110, back: true }, { y: -0.72, h: 0.06, amp: bot.style === 'joggers' ? 0.1 : 0.05, freq: 130 }];
      for (let i = 0; i < 2; i++) {
        const hp = 'hip' + i, kn = 'kn' + i;
        const prof = [[0.045, 0.1], [0.064, 0.065], [0.078, 0.025], [0.084 + room * 0.3, -0.03], ...cut(LEG, -0.07, end, false, room)];
        if (bot.style === 'joggers') prof[prof.length - 1][0] = 0.04;
        if (bot.style === 'wide' || bot.style === 'flare') { const wd = bot.style === 'wide'; for (let q = prof.length - 1; q >= 0; q--) if (prof[q][1] < -0.1) prof[q][0] = wd ? 0.1 - 0.006 * smooth(-0.7, -0.2, prof[q][1]) : Math.max(prof[q][0], 0.06 + 0.042 * smooth(-0.44, -0.775, prof[q][1])); }
        if (bot.pattern && bot.pattern !== 'solid') C(hp, tube('pant' + bot.style + shorts, prof, { seg: 20, folds }), bot, botC, 0, 0, 0, 0, 0, 0, 1, 1, 1.03, { w: wLimb(hp, kn, -THIGH, 0.05, 'pose', 0.5) });
        else A(hp, tube('pant' + bot.style + shorts, prof, { seg: 20, folds }), 0, 0, 0, 0, 0, 0, 0, 1, 1, 1.03, { cloth: true, fn: seam(botC), w: wLimb(hp, kn, -THIGH, 0.05, 'pose', 0.5) });
        const hemR = prof[prof.length - 1][0];
        A(hp, CYL(hemR + 0.002, hemR + 0.002, bot.style === 'joggers' ? 0.04 : 0.018, 16, true), darker(botC, bot.style === 'joggers' ? 0.82 : 0.9), 0, end + 0.008, 0, 0, 0, 0, 1, 1, 0.96, { cloth: true, ds: true, w: wLimb(hp, kn, -THIGH, 0.05) });
        if (bot.style === 'cargo') C(hp, RBOX(), bot, darker(botC, 0.9), (i ? 1 : -1) * 0.07, -0.25, 0, 0, 0, 0, 0.03, 0.11, 0.09);
        if (bot.style === 'pants' || bot.style === 'shorts' || bot.style === 'cargo' || bot.style === 'wide' || bot.style === 'flare' || bot.style === 'overalls') A(hp, BOX(), denim ? 0xe0a85a : darker(botC, 0.78), (i ? 1 : -1) * 0.036, -0.008, 0.077, 0.1, (i ? 1 : -1) * 0.42, (i ? -1 : 1) * 0.55, 0.058, 0.0035, 0.008, { cloth: true });
        if (['pants', 'shorts', 'flare', 'overalls'].includes(bot.style)) { const px = (i ? 1 : -1) * 0.004; C(hp, RBOX(), bot, darker(botC, 0.92), px, -0.035, -0.092, -0.12, 0, 0, 0.07, 0.075, 0.012); if (denim) A(hp, BOX(), 0xe0a85a, px, -0.012, -0.0975, -0.12, 0, 0, 0.062, 0.0035, 0.006, { cloth: true }); }
        if (denim && !shorts && bot.style !== 'flare' && bot.style !== 'wide') C(hp, tube('cuff' + bot.style, [[prof[prof.length - 1][0] + 0.004, -0.775], [prof[prof.length - 1][0] + 0.009, -0.765], [prof[prof.length - 1][0] + 0.009, -0.735], [prof[prof.length - 1][0] + 0.003, -0.73]], { seg: 18 }), null, mix(botC, 0xffffff, 0.45), 0, 0, 0, 0, 0, 0, 1, 1, 1.03, { ds: true, w: wLimb(hp, kn, -THIGH, 0.05) });
      }
      if (bot.style !== 'leggings' && bot.style !== 'overalls' && !loose) {
        A('pose', TOR(0.147, 0.011, Math.PI * 2, 5, 28), darker(botC, 0.7), 0, 0.045, 0, Math.PI / 2, 0, 0, 1.03, 0.75, 1);
        A('pose', RBOX(), 0xd9c27a, 0, 0.045, 0.15 * 0.75 + 0.012, 0, 0, 0, 0.03, 0.022, 0.008, { shiny: true });
      }
    }
    // skirts / dresses
    const flare = (key, len, r0, r1, waves = 9, amp = 0.05, sharp = false, open = 0) => geo('flare' + key, () => {
      const pts = []; for (let k = 0; k <= 7; k++) { const q = k / 7; pts.push(new THREE.Vector2(r0 + (r1 - r0) * (0.62 * q + 0.38 * Math.sin(q * Math.PI / 2)), 0.05 - len * q)); }
      const gg = new THREE.LatheGeometry(pts.reverse(), Math.min(84, waves * 6), open, Math.PI * 2 - open * 2), p = gg.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), d = clamp01((0.05 - p.getY(i)) / len), v = sharp ? 1 - 2 * Math.abs(((a * waves) / Math.PI / 2 % 1 + 1) % 1 - 0.5) * 2 : Math.sin(a * waves + Math.sin(a * 2) * 0.8), k = 1 + v * amp * Math.pow(d, 0.7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      gg.computeVertexNormals(); return gg;
    });
    // valleys between the folds are darker, and the hem has a stitched edge
    const foldShade = (len, waves, y0 = 0, sharp = false) => (x, y, z) => { const a = Math.atan2(x, z / 0.82), d = clamp01((0.05 + y0 - y) / len), v = sharp ? 1 - 2 * Math.abs(((a * waves) / Math.PI / 2 % 1 + 1) % 1 - 0.5) * 2 : Math.sin(a * waves + Math.sin(a * 2) * 0.8); return (1.02 + v * 0.1 * Math.min(1, d * 2.2)) * (d > 0.95 ? 0.86 : 1); };
    // stiff net petticoats, each layer a little lighter and wider
    const tutu = (item, c) => { for (let k = 0; k < 4; k++) C('pose', flare('tutu' + k, 0.13 + k * 0.026, 0.15, 0.315 - k * 0.026, 19, 0.07, true), k === 0 ? item : null, mix(c, 0xffffff, 0.1 + k * 0.16), 0, 0.0 - k * 0.012, 0, 0, k * 0.17, 0, 1, 1, 0.86, { ds: true, w: wSkirt(0.3), sh: foldShade(0.13 + k * 0.026, 19, -k * 0.012, true) }); };
    if (isDress) {
      const wrapped = coat?.style === 'trench' || coat?.style === 'parka', long = ts === 'gown' || ts === 'maxi', [len, r10, wv] = { dress: [0.5, 0.28, 9], gown: [0.88, 0.43, 11], minidress: [0.31, 0.215, 7], pinafore: [0.42, 0.262, 10], maxi: [0.84, 0.29, 8], tutudress: [0.16, 0.2, 8] }[ts], r1 = wrapped ? 0.155 + (r10 - 0.155) * (long ? 0.62 : 0.55) : r10, w = wSkirt(long ? 0.25 : 0.45), sash = darker(topC, 0.72);
      C('pose', flare(ts + wrapped, len, 0.15, r1, wv, ts === 'minidress' ? 0.03 : 0.055), top, topC, 0, 0, 0, 0, 0, 0, 1, 1, 0.8, { ds: true, w, sh: foldShade(len, wv) });
      if (ts === 'dress' && !wrapped) C('pose', flare('tier', len * 0.56, 0.152, 0.272, 12, 0.05), top, mix(topC, 0xffffff, 0.14), 0, 0.004, 0, 0, 0, 0, 1, 1, 0.82, { ds: true, w, sh: foldShade(len * 0.56, 12, 0.004) });
      if (ts === 'maxi') C('pose', flare('maxiruffle' + wrapped, 0.16, wrapped ? 0.2 : 0.248, wrapped ? 0.255 : 0.32, 13, 0.06), top, mix(topC, 0xffffff, 0.12), 0, -0.67, 0, 0, 0, 0, 1, 1, 0.8, { ds: true, w, sh: foldShade(0.16, 13, -0.67) });
      if (ts === 'tutudress') tutu(top, topC);
      if (ts === 'gown' && !wrapped) C('pose', flare('over', len * 0.62, 0.153, 0.392, 8, 0.05), top, mix(topC, 0xffffff, 0.2), 0, 0.004, -0.012, 0, 0, 0, 1, 1, 0.84, { ds: true, w, sh: foldShade(len * 0.62, 8, 0.004) });
      A('spine', CYL(0.151, 0.156, 0.042, 30, true), sash, 0, 0.045, 0, 0, 0, 0, 1.03, 1, 0.72, { cloth: true, ds: true, w: wTorso });
      if (covers || ts === 'pinafore') { /* no bow under a coat */ } else if (ts !== 'minidress') { for (const s of [-1, 1]) { A('spine', SPH(), sash, s * 0.045, 0.055, -0.122, 0, 0, s * 0.35, 0.045, 0.028, 0.018, { cloth: true, w: wTorso }); A('spine', BOX(), darker(sash, 0.94), s * 0.022, -0.03, -0.135, 0.12, 0, s * 0.2, 0.026, 0.13, 0.006, { cloth: true, w: wTorso }); } A('spine', SPH(), darker(sash, 0.85), 0, 0.053, -0.128, 0, 0, 0, 0.016, 0.018, 0.016, { cloth: true, w: wTorso }); }
      else A('spine', RBOX(), 0xe8c766, 0, 0.045, 0.114, 0, 0, 0, 0.034, 0.034, 0.008, { shiny: true, w: wTorso });
    } else if (legsBare) {
      const [len, r1, wv, amp] = { skirt: [0.42, 0.265, 8, 0.05], pleated: [0.38, 0.265, 16, 0.075], mini: [0.27, 0.195, 6, 0.012], longskirt: [0.8, 0.34, 10, 0.05], tutu: [0.14, 0.2, 8, 0.03], tiered: [0.2, 0.22, 11, 0.05] }[bot.style], pl = bot.style === 'pleated', wrapped = coat?.style === 'trench' || coat?.style === 'parka', rr = wrapped ? 0.155 + (r1 - 0.155) * 0.55 : r1;
      if (bot.style === 'tutu') tutu(bot, botC);
      if (bot.style === 'tiered') [[0.32, 0.2, 0.262, 13, -0.13], [0.45, 0.24, 0.3, 15, -0.27]].forEach(([, a, b, wv2, y0], k) => C('pose', flare('tierS' + k + wrapped, 0.21, wrapped ? a * 0.82 : a, wrapped ? b * 0.8 : b, wv2, 0.055), bot, mix(botC, 0xffffff, 0.1 + k * 0.1), 0, y0, 0, 0, 0, 0, 1, 1, 0.8, { ds: true, w: wSkirt(0.45), sh: foldShade(0.21, wv2, y0) }));
      C('pose', flare(bot.style + wrapped, len, 0.155, rr, wv, amp, pl), bot, botC, 0, 0, 0, 0, 0, 0, 1, 1, 0.8, { ds: true, w: wSkirt(bot.style === 'longskirt' ? 0.3 : 0.45), sh: foldShade(len, wv, 0, pl) });
      if (bot.style === 'longskirt') C('pose', flare('longruffle' + wrapped, 0.2, wrapped ? 0.228 : 0.3, wrapped ? 0.285 : 0.36, 14, 0.07), bot, mix(botC, 0xffffff, 0.12), 0, -0.6, 0, 0, 0, 0, 1, 1, 0.8, { ds: true, w: wSkirt(0.3), sh: foldShade(0.2, 14, -0.6) });
      A('pose', CYL(0.157, 0.16, 0.036, 30, true), darker(botC, 0.8), 0, 0.045, 0, 0, 0, 0, 1.02, 1, 0.75, { cloth: true, ds: true });
      if (bot.style === 'mini') { A('pose', CYL(0.009, 0.009, 0.006, 10), 0xe0a85a, 0, 0.045, 0.124, Math.PI / 2, 0, 0, 1, 1, 1, { shiny: true }); for (const s of [-1, 1]) A('pose', BOX(), 0xe0a85a, s * 0.095, 0.0, 0.105, 0, s * 0.6, s * -0.5, 0.05, 0.0035, 0.006, { cloth: true }); }
      if (bot.style === 'skirt' && !covers) for (let k = 0; k < 3; k++) A('pose', CYL(0.0085, 0.0085, 0.006, 10), 0xfff4dc, 0.055, 0.005 - k * 0.055, 0.122 + k * 0.013, Math.PI / 2, 0, 0, 1, 1, 1, { shiny: true });
    }

    // ================= shoes =================
    for (let i = 0; i < 2; i++) {
      const ft = 'ft' + i, kn = 'kn' + i, hp = 'hip' + i, s = shoes.style, footC = sockIt && sockIt.style !== 'legwarmer' ? sockC : skin, lw = { w: wLimb(hp, kn, -THIGH, 0.05, 'pose', 0.5) }, bare = !fullPants || bot.style === 'leggings';
      if (sockIt) {   // drawn right over the leg; under trousers only the ankle is left to see
        const y0 = SOCK_TOP[sockIt.style] ?? -0.62, y1 = fullPants ? -0.7 : shorts ? Math.min(y0, -0.17) : y0, warm = sockIt.style === 'legwarmer';
        if (warm) { if (bare) { C(hp, tube('legwarm', [[0.058, -0.775], [0.066, -0.76], [0.066, -0.7], [0.063, -0.6], [0.068, -0.52], [0.068, -0.46], [0.06, -0.45]], { seg: 24, folds: [{ y: -0.7, h: 0.09, amp: 0.06, freq: 90, twist: 1 }], rib: 0.02 }), sockIt, sockC, 0, 0, 0, 0, 0, 0, 1, 1, 0.98, { ds: true, ...lw }); for (const y of [-0.46, -0.768]) A(hp, TOR(0.064, 0.007, Math.PI * 2, 6, 22), darker(sockC, 0.85), 0, y, 0, Math.PI / 2, 0, 0, 1, 0.98, 1, { cloth: true, ...lw }); } }
        else {
          C(hp, tube('sock' + y1, cut(LEG, y1, -0.799, false, 0.0035), { seg: 20 }), sockIt, sockC, 0, 0, 0, 0, 0, 0, 1, 1, 0.95, { ds: true, ...lw });
          if (y0 === y1 && y0 < 0) { const q = rAt(LEG, y0) + 0.0045; A(hp, TOR(q, 0.0055, Math.PI * 2, 6, 24), darker(sockC, 0.88), 0, y0, 0, Math.PI / 2, 0, 0, 1, 0.95, 1, { cloth: true, ...lw }); if (!sockIt.pattern && y0 < -0.2 && y0 > -0.68) for (const k of [0.028, 0.048]) A(hp, CYL(rAt(LEG, y0 - k) + 0.0055, rAt(LEG, y0 - k) + 0.0055, 0.011, 22, true), accentOf(sockC), 0, y0 - k, 0, 0, 0, 0, 1, 1, 0.95, { cloth: true, ds: true, ...lw }); }
        }
      }
      const skinShade = ((cc) => (x, y, z, c) => c.copy(cc))(new THREE.Color(footC)), gold = 0xe8c766;
      if (s === 'sandal' || s === 'flip') {
        const y0 = -0.054, top = (z) => y0 + lastAt(FOOT, z);
        A(ft, soleGeo('sand', 0.018, 0.92), darker(shoeC, 0.72), 0, -0.052, -0.006);
        A(ft, loft('foot', FOOT, y0), footC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { fn: skinShade });
        if (footC === skin) for (let t = 0; t < 5; t++) { const k = i ? t : 4 - t, x = -0.03 + k * 0.0155; A(ft, SPH(), skin, x, y0 + 0.011, 0.15 - t * 0.0045 - (t ? 0 : 0.002), 0, 0, 0, t ? 0.0078 : 0.0105, 0.0105, 0.012); A(ft, SPH(), lk.nailColor ?? mix(skin, 0xffc9c9, 0.35), x, y0 + 0.019, 0.156 - t * 0.0045, 0, 0, 0, 0.0045, 0.003, 0.005, { shiny: true }); }
        if (s === 'sandal') { A(ft, overFoot(FOOT, y0, 0.095, 0.1, 0.0085), shoeC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { cloth: true }); A(ft, overFoot(FOOT, y0, 0.05, 0.06, 0.0085), shoeC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { cloth: true }); A(kn, TOR(0.041, 0.0065, Math.PI * 2, 6, 22), shoeC, 0, -SHIN + 0.012, -0.002, Math.PI / 2, 0, 0, 1, 0.96, 1, { cloth: true }); A(kn, SPH(), gold, (i ? 1 : -1) * 0.042, -SHIN + 0.012, 0.004, 0, 0, 0, 0.006, 0.008, 0.008, { shiny: true }); }
        else { const px = (i ? -1 : 1) * 0.014; for (const q of [-1, 1]) A(ft, geo('thong' + i + q, () => curveGeo([new THREE.Vector3(px, y0 + 0.024, 0.134), new THREE.Vector3(px + (q * 0.03 - px) * 0.5, top(0.095) + 0.006, 0.1), new THREE.Vector3(q * 0.038, y0 + 0.035, 0.055), new THREE.Vector3(q * 0.044, y0, 0.035)], 0.0062, 18)), shoeC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { shiny: true }); A(ft, SPH(), mix(shoeC, 0xffffff, 0.5), px, y0 + 0.032, 0.128, 0, 0, 0, 0.01, 0.007, 0.01, { shiny: true }); }
      } else if (s === 'heels' || s === 'maryjane' || s === 'ballet') {
        // low cut pumps: the foot shows above the shoe
        const up = s === 'heels' ? 0.03 : 0, y0 = -0.056, S2 = LOAF.map(([z, w, h2]) => [z, w * 0.98, z < -0.03 ? h2 * 0.95 : z < 0.1 ? h2 * 0.62 : h2 * 0.9]), F2 = FOOT.map(([z, w, h2]) => [z, w * 0.97, h2 * (up && z < 0.06 ? 0.86 : 0.98)]), li = (k, g) => (up ? lifted(k, g, up) : g);
        A(ft, li('hsole', soleGeo('pump', 0.008, 0.9)), darker(shoeC, 0.5), 0, y0 - 0.001, -0.004);
        A(ft, li('hfoot', loft('foot2' + up, F2, y0 + 0.002)), footC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { fn: skinShade });
        A(ft, li('hpump', loft('pump', S2, y0)), shoeC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { shiny: s !== 'ballet', cloth: s === 'ballet' });
        A(ft, li('hcap', loft('pcap', [[0.088, 0.0495, 0.04], [0.12, 0.05, 0.038], [0.16, 0.043, 0.03], [0.187, 0.026, 0.019]], y0)), s === 'maryjane' ? mix(shoeC, 0xffffff, 0.1) : shoeC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { shiny: s !== 'ballet', cloth: s === 'ballet' });
        if (s === 'heels') { A(ft, CYL(0.018, 0.0075, 0.046, 12), shoeC, 0, -0.046, -0.058, 0.06, 0, 0, 1, 1, 1, { shiny: true }); A(ft, SPH(), gold, 0, y0 + 0.041, 0.12, 0, 0, 0, 0.012, 0.007, 0.009, { shiny: true }); }
        else if (s === 'maryjane') { A(ft, RBOX(), darker(shoeC, 0.5), 0, -0.063, -0.05, 0, 0, 0, 0.066, 0.02, 0.06); A(ft, overFoot(FOOT, y0, 0.03, 0.038, 0.0075), shoeC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { shiny: true }); A(ft, SPH(), gold, (i ? 1 : -1) * 0.036, y0 + 0.045, 0.036, 0, 0, 0, 0.0075, 0.0085, 0.0085, { shiny: true }); }
        else { const rb = mix(shoeC, 0xffffff, 0.25); if (bare) for (const q of [-1, 1]) A(kn, geo('ribbon' + q, () => curveGeo(Array.from({ length: 22 }, (_, k) => { const t = k / 21, y = -SHIN + 0.005 + t * 0.15, a = q * (t * Math.PI * 2.5), rr = rAt(LEG, y - THIGH) + 0.004; return new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr * 0.96); }), 0.0042, 70)), rb, 0, 0, 0, 0, 0, 0, 1, 1, 1, { cloth: true }); for (const q of [-1, 1]) A(ft, SPH(), rb, q * 0.011, y0 + 0.041, 0.112, 0, 0, q * 0.3, 0.011, 0.007, 0.006, { cloth: true }); }
      } else if (s === 'slipper') {
        const lt = mix(shoeC, 0xffffff, 0.45); A(ft, soleGeo('slip', 0.022, 1.12), darker(shoeC, 0.7), 0, -0.05, -0.004); A(ft, loft('foot', FOOT, -0.054), footC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { fn: skinShade });
        A(ft, loft('slipper', [[0.02, 0.054, 0.066], [0.06, 0.06, 0.072], [0.12, 0.062, 0.066], [0.17, 0.052, 0.05], [0.2, 0.03, 0.03]], -0.053), shoeC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { cloth: true }); A(ft, overFoot([[0.0, 0.054, 0.066], [0.1, 0.06, 0.07]], -0.053, 0.028, 0.026, 0.0115), lt, 0, 0, 0, 0, 0, 0, 1, 1, 1, { cloth: true });
        for (const q of [-1, 1]) { A(ft, SPH(), shoeC, q * 0.026, 0.036, 0.088, -0.35, 0, q * -0.22, 0.013, 0.042, 0.009, { cloth: true }); A(ft, SPH(), 0xffb3cf, q * 0.026, 0.036, 0.0945, -0.35, 0, q * -0.22, 0.0075, 0.03, 0.006, { cloth: true }); A(ft, SPH(), 0x2a2036, q * 0.02, 0.001, 0.158, 0, 0, 0, 0.0055, 0.0065, 0.005, { shiny: true }); }
        A(ft, SPH(), 0xff8fb4, 0, -0.012, 0.178, 0, 0, 0, 0.007, 0.0055, 0.006); A(ft, SPH(), lt, 0, -0.01, -0.07, 0, 0, 0, 0.02, 0.02, 0.02, { cloth: true });
      } else {
        const low = s === 'loafer', y00 = low ? -0.062 : -0.052, lace = low ? LOAF : SNEAK, slope = Math.atan2(lastAt(lace, 0.015) - lastAt(lace, 0.085), 0.07), boot = s === 'boot' || s === 'tallboot', tallB = s === 'tallboot' && bare, plat = s === 'platform', high = s === 'hightop', soleC = low || boot ? darker(shoeC, 0.42) : 0xf8f6fc, trim = accentOf(shoeC);
        if (plat) A(ft, soleGeo('plat', 0.034, 1.06), soleC, 0, -0.033, 0);
        else A(ft, soleGeo(low ? 'low' : boot ? 'boot' : 'run', low ? 0.014 : boot ? 0.026 : 0.03, low ? 0.94 : 1.04), soleC, 0, low ? -0.058 : -0.046, 0);
        A(ft, loft(low ? 'loaf' : 'sneak', low ? LOAF : SNEAK, low ? -0.062 : -0.052), 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, { shiny: low, fn: ((cc) => (x, y, z, c) => c.copy(cc).multiplyScalar(0.9 + 0.12 * smooth(-0.05, 0.01, y)))(new THREE.Color(shoeC)) });
        if (low) { A(ft, RBOX(), darker(shoeC, 0.8), 0, -0.022, 0.062, 0.12, 0, 0, 0.084, 0.012, 0.03, { shiny: true }); A(ft, RBOX(), 0xe8c766, 0, -0.014, 0.064, 0.12, 0, 0, 0.034, 0.008, 0.014, { shiny: true }); A(ft, RBOX(), soleC, 0, -0.068, -0.06, 0, 0, 0, 0.066, 0.02, 0.05); }
        else {
          // toe cap, heel tab, tongue and laces
          if (!boot) A(ft, loft('cap', [[0.112, 0.0545, 0.046], [0.14, 0.053, 0.043], [0.168, 0.047, 0.036], [0.192, 0.029, 0.022]], -0.052), high ? 0xffffff : mix(shoeC, 0xffffff, 0.55), 0, 0, 0);
          A(ft, RBOX(), boot ? darker(shoeC, 0.8) : trim, 0, 0.004, -0.084, 0.1, 0, 0, 0.026, 0.05, 0.012);
          if (s !== 'tallboot') {   // the tongue lies on the instep and the laces lie on the tongue
            const onTop = (z) => y00 + lastAt(lace, z); A(ft, RBOX(), darker(shoeC, 0.9), 0, onTop(0.052) + 0.001, 0.052, slope, 0, 0, 0.046, 0.009, 0.1, { cloth: true }); if (!boot) A(ft, RBOX(), darker(shoeC, 0.9), 0, onTop(0.0) + 0.006, 0.03, -1.05, 0, 0, 0.044, 0.03, 0.01, { cloth: true });
            for (let k = 0; k < 4; k++) { const z = 0.03 + k * 0.02; A(ft, CAP(0.0036, 0.042, 5), boot ? 0xe9c98a : 0xffffff, 0, onTop(z) + 0.0065, z, 0, k % 2 ? 0.2 : -0.2, Math.PI / 2); }
          }
          if (s === 'sneaker' || plat) for (const q of [-1, 1]) A(ft, RBOX(), trim, q * 0.047, -0.022, 0.045, 0, q * -0.06, 0.0, 0.007, 0.014, 0.075, {});
          const under = !bare;   // trousers fall over the boot
          if (under && (boot || high)) A(kn, CYL(0.041, 0.043, 0.06, 16), shoeC, 0, -SHIN + 0.005, -0.004);
          else if (tallB) { A(kn, tube('shaftTall', [[0.05, -0.02], [0.052, 0.05], [0.061, 0.16], [0.066, 0.24], [0.066, 0.31], [0.06, 0.315]], { seg: 22, folds: [{ y: 0.04, h: 0.05, amp: 0.05, freq: 130 }] }), shoeC, 0, -SHIN, -0.004, 0, 0, 0, 1, 1, 1.04, { dsShiny: true }); A(kn, TOR(0.0655, 0.0055, Math.PI * 2, 6, 24), darker(shoeC, 0.7), 0, -SHIN + 0.31, -0.004, Math.PI / 2, 0, 0, 1, 1.04, 1); A(kn, TOR(0.054, 0.006, Math.PI * 2, 6, 22), darker(shoeC, 0.6), 0, -SHIN + 0.05, -0.004, Math.PI / 2, 0, 0, 1, 1.04, 1); A(kn, SPH(), 0xe8c766, (i ? 1 : -1) * 0.056, -SHIN + 0.05, 0, 0, 0, 0, 0.007, 0.012, 0.012, { shiny: true }); }
          else if (boot || high) { const top = boot ? 0.2 : 0.085; A(kn, tube('shaft' + s, boot ? [[0.05, -0.02], [0.053, 0.05], [0.058, 0.13], [0.062, 0.19], [0.055, 0.2]] : [[0.05, -0.02], [0.052, 0.03], [0.056, 0.08], [0.049, 0.085]], { seg: 20, folds: boot ? [{ y: 0.04, h: 0.05, amp: 0.05, freq: 130 }] : [] }), shoeC, 0, -SHIN, -0.004, 0, 0, 0, 1, 1, 1.05, { ds: true }); A(kn, TOR(boot ? 0.06 : 0.054, boot ? 0.009 : 0.006, Math.PI * 2, 6, 22), boot ? mix(shoeC, 0xfff0d8, 0.55) : 0xffffff, 0, -SHIN + top - 0.004, -0.004, Math.PI / 2, 0, 0, 1, 1.05, 1); }
          if (high && !under) for (const q of [-1, 1]) A(kn, CYL(0.018, 0.018, 0.006, 14), 0xffffff, q * 0.055, -SHIN + 0.035, 0, 0, 0, Math.PI / 2);
          if (boot) A(ft, RBOX(), soleC, 0, -0.066, -0.056, 0, 0, 0, 0.074, 0.026, 0.058);
        }
      }
    }

    // ================= coat (outer layer) =================
    if (coat) {
      const cC = col('coat') ?? coat.color, cs = coat.style;
      if (cs === 'cape') {   // hangs from the shoulders down the back
        const ps = 0.36 * Math.PI, cl = geo('cape', () => { const p = [], ix = [], n = 40, m = 14, R = n + 1; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const k = j / m, a = ps + (i / n) * (Math.PI * 2 - 2 * ps), dr = smooth(0, 0.16, k), y = 0.474 - 0.018 * dr * Math.abs(Math.sin(a)) - 0.93 * k ** 1.25, w = 1 + 0.07 * k * Math.sin(a * 11), rx = 0.07 + 0.185 * Math.sqrt(dr) + 0.06 * k, rz = 0.075 + 0.075 * Math.sqrt(dr) + 0.12 * k; p.push(Math.sin(a) * rx * w, y, Math.cos(a) * rz * w - 0.012 - 0.02 * k); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * R + i, b = a + R; ix.push(a, b, a + 1, a + 1, b, b + 1); } const uv = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) uv.push(i / n * 3, j / m * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; });
        C('spine', cl, coat, cC, 0, 0, 0, 0, 0, 0, 1, 1, 1, { ds: true, w: (x, y) => { const t = smooth(0.2, -0.35, y); return [['spine', 1 - t], ['pose', t]]; }, sh: (x, y, z) => 0.97 + 0.09 * Math.sin(Math.atan2(x, z + 0.012) * 11) * smooth(0.4, 0.1, y) });
        A('spine', TOR(0.074, 0.016, Math.PI * 2, 8, 24), mix(cC, 0xffffff, 0.35), 0, 0.466, 0.004, Math.PI / 2.1, 0, 0, 1.05, 0.94, 1, { cloth: true, w: wNeck }); A('spine', shapeGeo('capestar', starPath(0.024), 0.01), 0xffd34e, 0, 0.428, frontZ(0.428, 1.1) + 0.012, -0.3, 0, 0, 1, 1, 1, { shiny: true });
      } else if (cs === 'puffvest') {
        const quilt = []; for (let k = 0; k <= 48; k++) { const y = -0.1 + (k / 48) * 0.545, q = Math.abs(Math.sin(((y + 0.1) / 0.109) * Math.PI)); quilt.push([rAt(TORSO, Math.max(-0.069, y)) + 0.014 + 0.02 * Math.sqrt(q), y]); }
        C('spine', tube('puffv', quilt, { seg: 28, ps: 0.13, pl: Math.PI * 2 - 0.26 }), coat, cC, 0, 0, 0, 0, 0, 0, 1.05, 1, ZS * 1.13, { w: wTorso, ds: true, sh: (x, y) => 0.86 + 0.18 * Math.sqrt(Math.abs(Math.sin(((y + 0.1) / 0.109) * Math.PI))) });
        A('spine', TOR(0.078, 0.024, Math.PI * 1.8, 8, 24), cC, 0, 0.467, 0.004, Math.PI / 2, 0, Math.PI * 0.6, 1.05, 0.96, 1, { cloth: true, w: wNeck });
      } else if (cs === 'parka') {
        C('spine', tube('parka', [[0.186, -0.1], ...cut(TORSO, -0.069, 0.462, false, 0.024).slice(1)], { seg: 28, folds: [{ y: 0.05, h: 0.1, amp: 0.02, freq: 60 }] }), coat, cC, 0, 0, 0, 0, 0, 0, 1.05, 1, ZS * 1.16, { ds: true, w: wTorso }); C('pose', flare('parka' + legsBare, legsBare ? 0.36 : 0.27, 0.17, legsBare ? 0.262 : 0.215, 5, 0.012), coat, cC, 0, -0.012, 0, 0, 0, 0, 1, 1, 0.86, { ds: true, w: wSkirt(0.5) });
        A('spine', RBOX(), darker(cC, 0.86), 0, 0.18, frontZ(0.18, 1.3), 0, 0, 0, 0.034, 0.5, 0.01, { cloth: true }); for (let k = 0; k < 5; k++) A('spine', CYL(0.0085, 0.0085, 0.006, 12), 0xe8c766, 0, 0.38 - k * 0.095, frontZ(0.38 - k * 0.095, 1.3) + 0.007, Math.PI / 2, 0, 0, 1, 1, 1, { shiny: true }); for (const s of [-1, 1]) C('spine', RBOX(), coat, darker(cC, 0.92), s * 0.09, 0.03, surfZ(0.09, 0.03, 1.27) + 0.002, 0, s * 0.45, 0, 0.075, 0.08, 0.014);
        C('spine', TOR(0.088, 0.036, Math.PI * 2, 10, 26), coat, cC, 0, 0.462, -0.016, Math.PI / 2.3, 0, 0, 1.08, 1, 0.9); const fur = 0xf3e3cd; for (let k = 0; k < 26; k++) { const a = (k / 26) * Math.PI * 2; A('spine', geo('fur', () => new THREE.IcosahedronGeometry(1, 1)), k % 2 ? fur : 0xe6cfb0, Math.sin(a) * 0.115, 0.478 - Math.cos(a) * 0.042, Math.cos(a) * 0.095 - 0.012, a, a * 2, 0, 0.0215, 0.023, 0.0215, { cloth: true }); }
      } else if (cs === 'puffer') {
        const quilt = []; for (let k = 0; k <= 48; k++) { const y = -0.1 + (k / 48) * 0.555, q = Math.abs(Math.sin(((y + 0.1) / 0.0925) * Math.PI)); quilt.push([rAt(TORSO, Math.max(-0.069, y)) + 0.02 + 0.021 * Math.sqrt(q) + (legsBare ? 0.062 * smooth(0.09, -0.1, y) : 0), y]); }
        C('spine', tube('puff' + legsBare, quilt, { seg: 28 }), coat, cC, 0, 0, 0, 0, 0, 0, 1.06, 1, ZS * 1.14, { w: wTorso, ds: true, sh: (x, y) => 0.86 + 0.18 * Math.sqrt(Math.abs(Math.sin(((y + 0.1) / 0.0925) * Math.PI))) });
        A('spine', BOX(), 0xd0d0d0, 0, 0.2, frontZ(0.2, 1.24), 0, 0, 0, 0.006, 0.5, 0.006, { shiny: true });
        A('spine', TOR(0.075, 0.03, Math.PI * 2, 8, 22), cC, 0, 0.47, 0.005, Math.PI / 2, 0, 0, 1.05, 0.95, 1, { cloth: true, w: wNeck });
      } else {
        const openA = cs === 'cardigan' || cs === 'jacket' || cs === 'blazer' || cs === 'trench' || cs === 'leather' || cs === 'varsity' ? 0.3 : 0.05;
        const len = cs === 'trench' ? -0.07 : -0.17;
        const prof = [[rAt(TORSO, -0.07) + 0.016, len], ...cut(TORSO, -0.069, 0.462, false, 0.016).slice(1)];
        if (cs !== 'cardigan' && cs !== 'leather' && cs !== 'varsity') collar(C, coat, darker(cC, 0.92), ZS * 1.2, 1.12);
        C('spine', tube('coat' + cs, prof, { seg: 26, ps: openA, pl: Math.PI * 2 - openA * 2, rib: cs === 'cardigan' ? 0.01 : 0, folds: [{ y: 0.04, h: 0.1, amp: 0.02, freq: 60 }] }), coat, cC, 0, 0, 0, 0, 0, 0, 1.05, 1, ZS * 1.12, { ds: true, w: wTorso });
        if (cs === 'blazer' || cs === 'leather' || cs === 'trench' || cs === 'jacket') for (const s of [-1, 1]) { C('spine', lapel(cs !== 'jacket'), coat, darker(cC, 0.9), s * 0.05, 0.32, frontZ(0.32, 1.24) - 0.006, -0.1, s > 0 ? 0.3 : Math.PI - 0.3, 0, 1, 1, 1, { ds: true }); C('spine', RBOX(), coat, darker(cC, 0.9), s * 0.105, 0.02, 0.097, 0, s * 0.6, 0, 0.066, cs === 'leather' ? 0.008 : 0.03, 0.01, { w: wTorso }); }
        if (cs === 'varsity') {
          const st = accentOf(cC), y0 = -0.145; for (const [y, c2] of [[y0, darker(cC, 0.85)], [y0 + 0.013, st], [y0 + 0.026, darker(cC, 0.85)]]) A('spine', geo('vhem', () => new THREE.CylinderGeometry(0.168, 0.166, 0.0135, 28, 1, true, 0.3, Math.PI * 2 - 0.6)), c2, 0, y, 0, 0, 0, 0, 1.055, 1, ZS * 1.13, { cloth: true, ds: true, w: wTorso });
          A('spine', TOR(0.079, 0.0135, Math.PI * 1.62, 8, 26), darker(cC, 0.85), 0, 0.462, 0.0, Math.PI / 2.1, 0, Math.PI * 0.69, 1.06, 0.96, 1, { cloth: true, w: wNeck }); A('spine', TOR(0.08, 0.005, Math.PI * 1.62, 6, 26), st, 0, 0.476, 0.0, Math.PI / 2.1, 0, Math.PI * 0.69, 1.06, 0.96, 1, { cloth: true, w: wNeck });
          const L0 = geo('letterL', () => { const q = new THREE.Shape(); q.moveTo(-0.022, 0.032); q.lineTo(-0.004, 0.032); q.lineTo(-0.004, -0.014); q.lineTo(0.022, -0.014); q.lineTo(0.022, -0.032); q.lineTo(-0.022, -0.032); return new THREE.ExtrudeGeometry(q, { depth: 0.008, bevelEnabled: false }); }); A('spine', L0, st, 0.088, 0.32, surfZ(0.088, 0.32, 1.22) + 0.0, 0.05, 0.5, 0, 1, 1, 1, { cloth: true }); for (let k = 0; k < 4; k++) { const y = -0.05 + k * 0.1; A('spine', CYL(0.0075, 0.0075, 0.005, 10), 0xf4f4f8, 0.066, y, surfZ(0.066, y, 1.22) + 0.004, Math.PI / 2, 0, 0.3, 1, 1, 1, { shiny: true }); }
        }
        if (cs === 'blazer') A('spine', RBOX(), accentOf(cC), 0.09, 0.345, 0.106, 0.1, 0.5, 0.12, 0.03, 0.024, 0.008, { cloth: true });
        if (cs === 'cardigan') for (let k = 0; k < 4; k++) { const y = 0.05 + k * 0.08; A('spine', CYL(0.007, 0.007, 0.004, 8), darker(cC, 0.6), Math.sin(openA) * frontZ(y, 1.14) / ZS * 0.9, y, Math.cos(openA) * frontZ(y, 1.16), Math.PI / 2, 0, 0); }
        if (cs === 'leather') A('spine', BOX(), 0xcfcfcf, Math.sin(openA) * 0.12, 0.2, frontZ(0.2, 1.17), 0, 0, 0, 0.006, 0.45, 0.004, { shiny: true });
        if (cs === 'trench') { C('pose', flare('trench' + legsBare, 0.62, 0.168, legsBare ? 0.3 : 0.27, 7, 0.03, false, 0.2), coat, cC, 0, -0.02, 0, 0, 0, 0, 1, 1, 0.85, { ds: true, w: wSkirt(0.4) }); A('spine', CYL(0.15, 0.15, 0.035, 26, true), darker(cC, 0.75), 0, 0.03, 0, 0, 0, 0, 1.13, 1, ZS * 1.22, { cloth: true, ds: true, w: wTorso }); A('spine', RBOX(), 0xb98a4a, 0, 0.03, 0.15 * ZS * 1.22 + 0.004, 0, 0, 0, 0.042, 0.042, 0.01, { shiny: true }); }
      }
      if (covers) for (let i = 0; i < 2; i++) {
        const sh = 'sh' + i, el = 'el' + i, thick = cs === 'puffer' ? 0.03 : cs === 'parka' ? 0.024 : 0.018, slC = cs === 'varsity' ? 0xfaf5ea : cC;
        C(sh, tube('coatSleeve' + cs, [...sleeveTop(thick), ...(cs === 'puffer' ? Array.from({ length: 31 }, (_, k) => { const y = -0.05 - (k / 30) * 0.41; return [rAt(ARM, y) + 0.018 + 0.018 * Math.sqrt(Math.abs(Math.sin(((y + 0.05) / 0.082) * Math.PI))), y]; }) : cut(ARM, -0.05, -0.46, false, thick))], { seg: 18, folds: cs === 'puffer' ? [] : [{ y: -UPPER, h: 0.06, amp: 0.06, freq: 110, back: true }] }), cs === 'varsity' ? null : coat, slC, 0, 0, 0, 0, 0, 0, 1, 1, 0.98, { sh: cs === 'puffer' ? null : sleeveShade, w: wLimb(sh, el, -UPPER, 0.045, 'spine', 0.3) });
        A(sh, CYL(0.03 + thick, 0.03 + thick, 0.035, 14, true), darker(cC, 0.8), 0, -0.455, 0, 0, 0, 0, 1, 1, 0.95, { cloth: true, ds: true, w: wLimb(sh, el, -UPPER, 0.045) });
      }
    }

    // ================= head (head units) =================
    const shape = lk.faceShape;
    const fs = (y) => faceScale(shape, y);
    H(headGeo(shape), skin, 0, 0, 0);
    // ears: helix rim, inner bowl and lobe
    for (const s of [-1, 1]) {
      const ex = s * 0.5 * fs(0) * 0.965;
      H(TOR(0.075, 0.024, Math.PI * 1.55, 6, 16), skin, ex + s * 0.018, -0.02, -0.035, 0, Math.PI / 2, -Math.PI * 0.525, 1, 1.18, 1);
      H(SPH(), skinD, ex + s * 0.01, -0.03, -0.035, 0, 0, 0, 0.022, 0.06, 0.045);
      H(SPH(), skin, ex + s * 0.016, -0.115, -0.012, 0, 0, 0, 0.022, 0.03, 0.025);
    }
    // eyes: white, iris, pupil, highlight, eyelid and lashes
    const eS = { round: [1, 1.12, 0], almond: [1.05, 0.8, 0.12], big: [1.2, 1.38, 0], sleepy: [1.05, 0.95, 0], cat: [1.05, 0.85, 0.3], gentle: [1.05, 0.95, -0.2], doe: [1.12, 1.24, 0.06] }[lk.eyeShape] || [1, 1.1, 0];
    let eyeOut = 0;
    for (const s of [-1, 1]) {
      const ec = s > 0 && lk.eyeColor2 != null ? lk.eyeColor2 : lk.eyeColor, x = s * 0.19 * fs(0.03), z = faceZ(shape, x, 0.03) - 0.03, tilt = s * -eS[2];
      const r = 0.118 * eS[0], ey = eS[1] * 1.22;   // big anime eyes: tall glossy iris, dark top band, two sparkles
      const f = z + r * 0.55, L = (front, d = 0.012) => [front - d, d];   // layer fronts stacked clearly in front of the eyeball
      E(SPH(), 0xffffff, x, 0, z, 0, 0, tilt, r, r * ey, r * 0.55);
      let [zc, d] = L(f + 0.006); E(SPH(), darker(ec, 0.5), x + s * 0.004, 0.008, zc, 0, 0, 0, r * 0.8, r * 0.9 * ey, d);
      [zc, d] = L(f + 0.009); E(SPH(), ec, x + s * 0.004, -0.016, zc, 0, 0, 0, r * 0.7, r * 0.72 * ey, d);
      [zc, d] = L(f + 0.012); E(SPH(), mix(ec, 0xffffff, 0.5), x + s * 0.004, -0.05 * ey, zc, 0, 0, 0, r * 0.45, r * 0.24 * ey, d);
      [zc, d] = L(f + 0.015); E(SPH(), 0x140c22, x + s * 0.004, 0.006, zc, 0, 0, 0, r * 0.3, r * 0.42 * ey, d);
      [zc, d] = L(f + 0.019); if (lk.pupil === 'pstar') E(shapeGeo('eyestar', starPath(0.046), 0.008), 0xffffff, x + 0.02, 0.036 * ey, zc + d - 0.006, 0, 0, 0.2); else if (lk.pupil === 'pheart') E(shapeGeo('eyeheart', heartPath(0.036), 0.008), 0xffd9e8, x + 0.018, 0.034 * ey, zc + d - 0.006, 0, 0, 0.1); else E(SPH(), 0xffffff, x + 0.03, 0.042 * ey, zc, 0, 0, 0, 0.03, 0.026, d);
      eyeOut = Math.max(eyeOut, z + r * 0.66, f + 0.03);
      E(SPH(), 0xffffff, x - 0.026, -0.042 * ey, zc, 0, 0, 0, 0.013, 0.013, d);
      const lidOpen = lk.eyeShape === 'sleepy' ? 0.15 : -0.32;   // wide-open, bright eyes
      E(LID(), darker(skin, 0.96), x, 0, z + 0.004, lidOpen, 0, tilt, r * 1.1, r * ey * 1.1, r * 0.66);
      E(TOR(r * 1.02, lk.lashes === 'lnone' ? 0.0115 : lk.makeup !== 'none' || lk.eyeShape === 'cat' ? 0.02 : 0.016, Math.PI * 0.8, 4, 14), 0x241628, x, r * ey * 0.1, z + r * 0.42, 0, 0, Math.PI * 0.1 + tilt, 1, ey * 0.98, 1);
      const wing = lk.makeup === 'liner' ? 1.9 : 1;
      if (lk.lashes !== 'lnone' || wing > 1) E(CONE(0.018 * (wing > 1 ? 1.25 : 1), 0.06 * wing, 6), 0x241628, x + s * r * (0.98 + (wing - 1) * 0.1), r * ey * (0.55 + (wing - 1) * 0.08), z + r * 0.3, 0, 0, s * -1.1);   // little wing lash
      if (lk.lashes === 'llong' || lk.lashes === 'ldoll') { const n = lk.lashes === 'ldoll' ? 5 : 4; for (let k = 0; k < n; k++) { const a = (lk.lashes === 'ldoll' ? 0.5 + k * 0.42 : 0.28 + k * 0.3), lx = Math.cos(a) * s, ly = Math.sin(a), ln = lk.lashes === 'ldoll' ? 0.05 : 0.062 - k * 0.008; E(CONE(0.0095, ln, 5), 0x241628, x + lx * (r * 1.04 + ln * 0.38), r * ey * 0.1 + ly * ey * r * 1.02 + ln * 0.36 * ly, z + r * 0.46, 0.35, 0, -Math.atan2(lx, ly)); } if (lk.lashes === 'ldoll') for (let k = 0; k < 3; k++) E(CONE(0.007, 0.032, 5), 0x241628, x + s * (0.01 + k * 0.034), -r * ey * (1.0 - k * 0.07), z + r * 0.42, 0, 0, Math.PI + s * k * 0.3); }
      E(TOR(r * 0.98, 0.006, Math.PI * 0.5, 4, 12), darker(skin, 0.8), x, -r * 0.05, z + r * 0.35, 0, 0, Math.PI * 1.25 + tilt, 1, ey * 0.85, 1);
      if (lk.makeup !== 'none' && lk.makeup !== 'liner') {
        const mc = lk.makeup === 'soft' ? mix(skin, lk.makeupColor, 0.55) : lk.makeupColor;
        H(SPH(), mc, x, 0.075 * eS[1] + 0.03, z - 0.035, -0.4, 0, tilt, r * 1.15, r * 0.55, r * 0.5);
        if (lk.makeup === 'duo') H(SPH(), mix(lk.makeupColor, 0xfff0b8, 0.62), x - s * r * 0.3, 0.07 * eS[1] + 0.025, z - 0.027, -0.4, 0, tilt, r * 0.78, r * 0.5, r * 0.5);
        if (lk.makeup === 'glitter') for (let k = 0; k < 4; k++) H(SPH(), 0xffffff, x + (k - 1.5) * 0.025, 0.11 * eS[1] + 0.02, z + 0.01, 0, 0, 0, 0.008, 0.008, 0.008, { shiny: true });
      }
    }
    // brows: rounded, slightly arched strokes
    const browC = lk.browColor ?? darker(lk.hairColor, 0.8);
    if (lk.brows !== 'none') for (const s of [-1, 1]) {
      const th = { thick: 0.03, thin: 0.012, natural: 0.02, arched: 0.018, straight: 0.02, angled: 0.02, worried: 0.019, slit: 0.022 }[lk.brows];
      const x = s * 0.18 * fs(0.18), y = 0.175 + (lk.eyeShape === 'big' ? 0.025 : 0), z = faceZ(shape, x, y) - 0.004;
      const arc = lk.brows === 'arched' ? 1.0 : lk.brows === 'straight' ? 0.25 : 0.55, rot = { angled: s * -0.25, natural: s * 0.06, thick: s * 0.04, thin: s * 0.1, straight: 0, arched: 0, worried: s * 0.3, slit: s * 0.05 }[lk.brows];
      H(TOR(0.16 / arc, th, 0.15 * arc * 4.2, 5, 12), browC, x, y - 0.16 / arc + 0.012, z, -0.2, s * -0.18, Math.PI / 2 - 0.15 * arc * 2.1 + rot, 1, 1, 0.6);
      if (lk.brows === 'slit' && s > 0) H(BOX(), skin, x + 0.05, y + 0.012, z + 0.006, -0.2, -0.3, -0.35, 0.013, 0.06, 0.034);
    }
    // nose: bridge, tip, nostril wings
    const nz = faceZ(shape, 0, -0.07);
    const noseC = darker(skin, 0.95);
    if (lk.nose === 'pointy') H(CONE(0.026, 0.07, 12), noseC, 0, -0.08, nz + 0.012, Math.PI / 2 - 0.25, 0, 0, 1, 1, 0.9);
    else {
      const [tx, ty, tz, dy] = { button: [0.023, 0.017, 0.022, 0], small: [0.015, 0.012, 0.016, 0.006], round: [0.036, 0.031, 0.034, -0.002], wide: [0.045, 0.024, 0.027, -0.006], upturned: [0.022, 0.021, 0.034, 0.012] }[lk.nose] || [0.023, 0.017, 0.022, 0];
      H(SPH(), noseC, 0, -0.085 + dy, nz - 0.004, lk.nose === 'upturned' ? -0.5 : 0, 0, 0, tx, ty, tz); if (lk.nose === 'wide') for (const s of [-1, 1]) H(SPH(), noseC, s * 0.036, -0.094, nz - 0.008, 0, 0, 0, 0.018, 0.015, 0.018);
    }
    // mouth
    const my = -0.2, mz = faceZ(shape, 0, my) - 0.01;
    const lipC = lk.lipColor;
    if (lk.lips === 'grin') { H(SPH(), 0x5a1e26, 0, my + 0.005, mz, 0, 0, 0, 0.09, 0.055, 0.03); H(BOX(), 0xffffff, 0, my + 0.03, mz + 0.012, 0, 0, 0, 0.11, 0.022, 0.02); H(TOR(0.085, 0.016, Math.PI, 6, 14), lipC, 0, my + 0.03, mz + 0.004, 0, 0, Math.PI); H(SPH(), lipC, 0, my - 0.052, mz - 0.004, 0, 0, 0, 0.05, 0.016, 0.018); }
    else if (lk.lips === 'full') { H(SPH(), lipC, 0, my + 0.018, mz, 0, 0, 0, 0.07, 0.022, 0.03); H(SPH(), darker(lipC, 0.9), 0, my - 0.018, mz, 0, 0, 0, 0.065, 0.028, 0.032); H(BOX(), darker(lipC, 0.55), 0, my + 0.001, mz + 0.022, 0, 0, 0, 0.1, 0.004, 0.004); }
    else if (lk.lips === 'pout') { H(SPH(), lipC, 0, my, mz + 0.008, 0, 0, 0, 0.04, 0.034, 0.035); H(BOX(), darker(lipC, 0.7), 0, my, mz + 0.035, 0, 0, 0, 0.04, 0.006, 0.006); }
    else if (lk.lips === 'calm') { H(CAP(0.015, 0.06, 8), lipC, 0, my + 0.013, mz, 0, 0, Math.PI / 2); H(CAP(0.019, 0.045, 8), darker(lipC, 0.92), 0, my - 0.016, mz + 0.002, 0, 0, Math.PI / 2); H(BOX(), darker(lipC, 0.5), 0, my, mz + 0.016, 0, 0, 0, 0.085, 0.004, 0.004); }
    else if (lk.lips === 'open' || lk.lips === 'tongue') {   // a big happy open mouth
      const g = geo('laugh', () => { const q = new THREE.Shape(); q.moveTo(-0.088, 0.03); q.quadraticCurveTo(0, 0.012, 0.088, 0.03); q.bezierCurveTo(0.084, -0.05, 0.036, -0.072, 0, -0.072); q.bezierCurveTo(-0.036, -0.072, -0.084, -0.05, -0.088, 0.03); return new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false, curveSegments: 14 }); }), out = lk.lips === 'tongue';
      H(g, 0x5a1622, 0, my + 0.008, mz + 0.004); H(geo('teeth', () => { const q = new THREE.Shape(); q.moveTo(-0.074, 0.024); q.quadraticCurveTo(0, 0.008, 0.074, 0.024); q.lineTo(0.066, 0.004); q.quadraticCurveTo(0, -0.012, -0.066, 0.004); return new THREE.ExtrudeGeometry(q, { depth: 0.004, bevelEnabled: false }); }), 0xffffff, 0, my + 0.008, mz + 0.014);
      H(SPH(), 0xff7f92, 0, my - (out ? 0.062 : 0.045), mz + (out ? 0.016 : 0.01), 0, 0, 0, out ? 0.036 : 0.042, out ? 0.044 : 0.021, 0.013); if (out) H(BOX(), 0xe35f78, 0, my - 0.055, mz + 0.0285, 0, 0, 0, 0.004, 0.05, 0.003);
      H(geo('laughlip', () => curveGeo([[-0.09, 0.032], [0, 0.013], [0.09, 0.032], [0.07, -0.035], [0, -0.073], [-0.07, -0.035]].map(([x, y]) => new THREE.Vector3(x, y, 0)), 0.0085, 44, true)), lipC, 0, my + 0.008, mz + 0.014);
    }
    else if (lk.lips === 'smirk') H(geo('smirk', () => curveGeo([[-0.055, 0.004, -0.004], [-0.01, -0.012, 0.004], [0.04, 0.0, 0], [0.075, 0.032, -0.014]].map((q) => new THREE.Vector3(...q)), 0.0125, 20)), lipC, 0, my, mz + 0.008);
    else if (lk.lips === 'kitty') H(geo('kitty', () => curveGeo([[-0.072, 0.022, -0.012], [-0.05, -0.008, 0], [-0.02, -0.008, 0.004], [0, 0.018, 0.006], [0.02, -0.008, 0.004], [0.05, -0.008, 0], [0.072, 0.022, -0.012]].map((q) => new THREE.Vector3(...q)), 0.0105, 34)), lipC, 0, my, mz + 0.008);
    else { const r = lk.lips === 'small' ? 0.036 : 0.05; H(TOR(r, 0.017, Math.PI, 6, 14), lipC, 0, my + r * 0.45, mz, 0, 0, Math.PI); H(SPH(), darker(lipC, 0.94), 0, my + r * 0.45 - r - 0.012, mz - 0.006, 0, 0, 0, r * 0.55, 0.016, 0.018); }
    // blush / freckles / marks
    if (lk.blush > 0.05) for (const s of [-1, 1]) { const x = s * 0.27 * fs(-0.1); H(SPH(), mix(skin, lk.blushColor, 0.25 + lk.blush * 0.45), x, -0.1, faceZ(shape, x, -0.1) - 0.03, 0, s * 0.5, 0, 0.06, 0.035, 0.03); }
    if (lk.freckles) { const n = lk.freckles === 2 ? 9 : 5; const fc = darker(skin, 0.72); for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const x = s * (0.15 + (k % 3) * 0.05) * fs(-0.06), y = -0.04 - Math.floor(k / 3) * 0.04 + (k % 2) * 0.01; H(SPH(), fc, x, y, faceZ(shape, x, y) - 0.002, 0, 0, 0, 0.011, 0.011, 0.008); } }
    const markAt = (x, y) => [x * fs(y), y, faceZ(shape, x * fs(y), y)];
    if (lk.mark === 'mole') { const [x, y, z] = markAt(0.2, -0.23); H(SPH(), 0x3b2418, x, y, z - 0.002, 0, 0, 0, 0.014, 0.014, 0.01); }
    if (lk.mark === 'star') { const [x, y, z] = markAt(-0.28, -0.05); H(shapeGeo('star', (s) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.02 : 0.045; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, 0.01), 0xffd34e, x, y, z - 0.01, 0, -0.5); }
    if (lk.mark === 'heart') { const [x, y, z] = markAt(0.28, -0.06); H(shapeGeo('heart', (s) => { s.moveTo(0, -0.035); s.bezierCurveTo(-0.06, 0, -0.03, 0.04, 0, 0.015); s.bezierCurveTo(0.03, 0.04, 0.06, 0, 0, -0.035); }, 0.01), 0xff5c8a, x, y, z - 0.01, 0, 0.5); }
    if (lk.mark === 'paint') for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const [x, y, z] = markAt(s * 0.28, -0.04 - k * 0.05); H(BOX(), lk.makeupColor, x, y, z - 0.01, 0, s * 0.55, 0, 0.1, 0.018, 0.02); }
    if (lk.mark === 'bandaid') H(BOX(), 0xf2c78a, 0, -0.02, faceZ(shape, 0, -0.02) + 0.008, 0, 0, 0.35, 0.13, 0.04, 0.02);

    // ================= hair =================
    buildHair(lk, { add: (g, c, x, y, z, rx, ry, rz, sx, sy, sz, o) => A('head', g, c, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, pre: HU }) },
      { add: (g, c, x, y, z, rx, ry, rz, sx, sy, sz, o) => A('tails', g, c, x, y, z, rx, ry, rz, sx, sy, sz, { ...o, pre: SU }) }, shape, !!lk.hat && !OVER_HAIR.includes(it('hat')?.style));
    const flat = !!lk.hat && !OVER_HAIR.includes(it('hat')?.style), G0 = hairGeometry(lk.hair, SHAPES[shape] || SHAPES.round, flat);
    const K = { slab: (x, y, z) => hairSlab(G0, x, y, z, SHAPES[shape] || SHAPES.round), A, C, H, HC, geo, shapeGeo, mix, darker, accentOf, faceZ, fs, shape, sy: (SHAPES[shape] || SHAPES.round)[1], sf: surfZ, eye: { r: 0.118 * eS[0], h: 0.118 * eS[0] * eS[1] * 1.22, front: eyeOut }, reach: (d) => hairReach(G0, d, SHAPES[shape] || SHAPES.round), top: (x, z) => hairTop(G0, x, z, SHAPES[shape] || SHAPES.round), low: () => geo('slo', () => new THREE.SphereGeometry(1, 9, 7)), prim: { SPH, CYL, CONE, TOR, RBOX, HEMI, BOX } };
    beard(K, { short_beard: 'short', full_beard: 'full' }[lk.beard] || lk.beard, lk.browColor ?? lk.hairColor, skin); faceMark(K, lk.mark, lk.makeupColor);

    // ================= accessories =================
    const hat = it('hat');
    if (hat) {
      const hc = col('hat') ?? hat.color, st = hat.style;
      if (hairPiece(K, hat, hc)) { /* rests on the hair: wear.js */ }
      else if (st === 'cap') { HC(HEMI(), hat, hc, 0, 0.17, -0.01, -0.12, 0, 0, 0.565, 0.55, 0.565, { ds: true }); H(capBrim(), darker(hc, 0.84), 0, 0, 0, 0, 0, 0, 1, 1, 1, { ds: true }); H(SPH(), darker(hc, 0.8), 0, 0.71, -0.07, 0, 0, 0, 0.04, 0.025, 0.04);
        H(TOR(0.566, 0.02, Math.PI * 2, 6, 34), darker(hc, 0.82), 0, 0.175, -0.01, Math.PI / 2 - 0.12, 0, 0); for (const q of [0, 1, 2]) H(TOR(0.562, 0.006, Math.PI, 4, 26), darker(hc, 0.86), 0, 0.17, -0.01, -0.12, q * Math.PI / 3, 0); H(shapeGeo('emcap' + EMB[idHash(hat.id) % 5], EMBLEMS[EMB[idHash(hat.id) % 5]], 0.02), accentOf(hc), 0, 0.42, 0.475, -0.5, 0, 0, 2, 2, 1); }
      else if (st === 'beanie') { HC(HEMI(), hat, hc, 0, 0.18, -0.02, -0.2, 0, 0, 0.575, 0.62, 0.575); H(TOR(0.57, 0.05, Math.PI * 2, 8, 36), darker(hc, 0.86), 0, 0.2, -0.02, Math.PI / 2 - 0.2, 0, 0, 1, 1, 1.5, { cloth: true }); for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2; H(CAP(0.013, 0.06, 4), darker(hc, 0.76), Math.sin(a) * 0.612, 0.2 + Math.cos(a) * 0.122, Math.cos(a) * 0.6 - 0.02, -0.2, 0, 0); } for (let k = 0; k < 16; k++) { const y = 1 - (k + 0.5) / 8, q = Math.sqrt(1 - y * y), a = k * 2.4; H(SPH(), k % 3 ? 0xffffff : 0xece6fa, Math.cos(a) * q * 0.07, 0.82 + y * 0.07, Math.sin(a) * q * 0.07 - 0.13, 0, 0, 0, 0.055, 0.055, 0.055); } }
      else if (st === 'sunhat') { H(CYL(0.95, 0.98, 0.04, 28), hc, 0, 0.3, 0, -0.08); H(HEMI(), hc, 0, 0.28, 0, -0.08, 0, 0, 0.54, 0.42, 0.54); H(CYL(0.545, 0.545, 0.07, 24), 0xff8fb4, 0, 0.34, 0, -0.08); }
      else if (st === 'bucket') { H(CYL(0.52, 0.72, 0.16, 24, true), hc, 0, 0.27, 0, -0.08, 0, 0, 1, 1, 1, { ds: true }); H(HEMI(), hc, 0, 0.3, 0, -0.08, 0, 0, 0.55, 0.42, 0.55); }
      else if (st === 'beret') { HC(SPHHI(), hat, hc, -0.06, 0.4, -0.05, -0.3, 0, 0.25, 0.6, 0.22, 0.58); H(CYL(0.02, 0.02, 0.07, 6), hc, -0.06, 0.6, -0.1); }
      else if (st === 'tophat') { H(CYL(0.62, 0.62, 0.04, 28), hc, 0, 0.42, 0, -0.06); H(CYL(0.4, 0.36, 0.58, 28), hc, 0, 0.71, -0.02, -0.06, 0, 0, 1, 1, 1, { shiny: true }); H(CYL(0.375, 0.37, 0.11, 28), 0xe5383b, 0, 0.5, 0, -0.06); }
    }
    const gl = it('glasses');
    if (gl) glasses(K, gl, col('glasses') ?? gl.color);
    const ear = it('earrings');
    if (ear) {
      const ec = col('earrings') ?? ear.color;
      for (const s of [-1, 1]) {
        const x = s * 0.5 * fs(0) * 0.99 + s * 0.02, y = -0.14;
        if (ear.style === 'hoops') H(TOR(0.055, 0.01, Math.PI * 2, 5, 18), ec, x, y - 0.05, 0, 0, Math.PI / 2, 0, 1, 1, 1, { shiny: true });
        else if (ear.style === 'starear' || ear.style === 'heartear') { H(SPH(), 0xe8c766, x, y, 0.004, 0, 0, 0, 0.014, 0.014, 0.014, { shiny: true }); H(shapeGeo(ear.style, ear.style === 'starear' ? starPath(0.052) : heartPath(0.034), 0.014), ec, x + s * 0.004, y - 0.065, 0.004, 0, s * 0.7, 0, 1, 1, 1, { shiny: true }); }
        else if (ear.style === 'drops') { H(SPH(), 0xd9d9e3, x, y, 0, 0, 0, 0, 0.018, 0.018, 0.018, { shiny: true }); H(CONE(0.03, 0.09, 6), ec, x, y - 0.07, 0, Math.PI, 0, 0, 1, 1, 1, { shiny: true }); }
        else H(SPH(), ec, x, y, 0.01, 0, 0, 0, 0.026, 0.026, 0.026, { shiny: true });
      }
    }
    const neckIt = it('necklace');
    if (neckIt && neckIt.style === 'choker') { const nc = col('necklace') ?? neckIt.color; A('spine', CYL(0.0625, 0.064, 0.02, 24, true), nc, 0, 0.494, 0.005, 0, 0, 0, 1, 1, 0.96, { cloth: true, ds: true, w: wNeck }); A('spine', shapeGeo('chokeheart', heartPath(0.0115), 0.006), 0xe8c766, 0, 0.482, 0.066, 0, 0, 0, 1, 1, 1, { shiny: true, w: wNeck }); }
    else if (neckIt) {
      const nc = col('necklace') ?? neckIt.color;
      // the chain lies on the clothes: round the back of the neck and hanging down over the chest
      const drop = neckIt.style === 'pendant' ? 0.105 : 0.07, at = (a) => { const f = Math.max(0, Math.cos(a)), y = 0.462 - drop * f ** 1.3, r = rAt(TORSO, y) * 1.14, x = Math.sin(a) * (0.082 + 0.012 * f); return [x, y, Math.sign(Math.cos(a) || 1) * ZS * Math.sqrt(Math.max(0, r * r - x * x)) + (f > 0 ? 0.006 : 0)]; };
      const pearl = neckIt.id === 'neck_pearl' || neckIt.style === 'beads', rain = [nc, 0xffffff, accentOf(nc), mix(nc, 0xffffff, 0.45)], n = pearl ? 26 : 44, rr = pearl ? 0.0105 : neckIt.style === 'pendant' ? 0.0042 : 0.0072;
      for (let k = 0; k < n; k++) { const [x, y, z] = at((k / n) * Math.PI * 2); A('spine', SPH(), neckIt.style === 'beads' ? rain[k % 4] : nc, x, y, z, 0, 0, 0, rr, rr, rr, { shiny: true }); }
      const [, py, pz] = at(0);
      if (neckIt.style === 'pendant') {
        if (/star/.test(neckIt.id)) A('spine', shapeGeo('pendstar', starPath(0.022), 0.006), nc, 0, py - 0.022, pz, 0, 0, 0, 1, 1, 1, { shiny: true });
        else if (/gold/.test(neckIt.id)) { for (const s of [-1, 1]) A('spine', SPH(), nc, s * 0.0085, py - 0.017, pz + 0.004, 0, 0, s * 0.6, 0.0125, 0.0165, 0.007, { shiny: true }); A('spine', CONE(0.017, 0.022, 10), nc, 0, py - 0.032, pz + 0.004, Math.PI, 0, 0, 1, 1, 0.42, { shiny: true }); }
        else if (/shell/.test(neckIt.id)) for (let k = -2; k <= 2; k++) A('spine', SPH(), k % 2 ? darker(nc, 0.88) : nc, k * 0.0065, py - 0.02 + Math.abs(k) * 0.002, pz + 0.004, 0, 0, k * 0.28, 0.006, 0.018, 0.006, { shiny: true });
        else { A('spine', SPH(), nc, 0, py - 0.018, pz + 0.002, 0, 0, 0, 0.017, 0.021, 0.006, { shiny: true }); A('spine', SPH(), 0x7fdcff, 0, py - 0.018, pz + 0.006, 0, 0, 0, 0.0115, 0.0155, 0.006, { shiny: true }); }
      } else if (/emerald/.test(neckIt.id)) for (let k = -2; k <= 2; k++) { const [x, y, z] = at(k * 0.36); A('spine', SPH(), 0x18b58a, x, y - 0.012, z + 0.005, 0, 0, 0, 0.012 - Math.abs(k) * 0.0016, 0.014 - Math.abs(k) * 0.0018, 0.007, { shiny: true }); }
    }
    const acc = it('acc');
    if (acc) {
      const ac = col('acc') ?? acc.color;
      if (acc.style === 'scarf') { C('spine', TOR(0.098, 0.036, Math.PI * 2, 10, 26), acc, ac, 0, 0.445, 0.006, Math.PI / 2.15, 0, 0, 1.12, 1, 1); C('spine', SPH(), acc, ac, 0.05, 0.405, frontZ(0.4, 1.14) + 0.012, 0, 0, 0, 0.034, 0.03, 0.026); C('spine', RBOX(), acc, ac, 0.058, 0.29, frontZ(0.3, 1.16) + 0.006, 0.05, 0, 0.1, 0.066, 0.24, 0.018); C('spine', RBOX(), acc, darker(ac, 0.9), 0.02, 0.315, frontZ(0.31, 1.13), 0.05, 0, -0.12, 0.056, 0.18, 0.016); }
      else if (acc.style === 'tie') { const g = coat && covers ? 1.13 : 1.12, z = (y) => frontZ(y, g) + 0.006, blade = geo('tie' + g, () => { const p = [], ix = [], m = 12; for (let j = 0; j <= m; j++) { const k = j / m, y = 0.4 - 0.29 * k, w = k < 0.9 ? 0.011 + 0.02 * k : 0.0305 * (1 - (k - 0.9) / 0.1), zz = z(y); p.push(-w, y, zz, 0, y, zz + 0.006, w, y, zz); } for (let j = 0; j < m; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i, b = a + 3; ix.push(a, b, a + 1, a + 1, b, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 3 !== 2).map((v) => v * 4), 2)); q.setIndex(ix); q.computeVertexNormals(); return q; }); C('spine', blade, acc, ac, 0, 0, 0, 0, 0, 0, 1, 1, 1, { ds: true }); C('spine', CONE(0.022, 0.034, 6), acc, darker(ac, 0.88), 0, 0.41, z(0.41) + 0.006, Math.PI - 0.25, 0, 0, 1, 1, 0.65); }
      else if (acc.style === 'lei') { const n = 16; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, f = Math.max(0, Math.cos(a)), y = 0.452 - 0.13 * f ** 1.2, x = Math.sin(a) * (0.094 + 0.02 * f), z = (Math.cos(a) >= 0 ? 1 : -1) * surfZ(x, y, 1.18) + (f > 0 ? 0.012 : -0.004); flower(K, new THREE.Vector3(x, y, z), new THREE.Vector3(x * 1.6, 0.25, z), [ac, 0xffffff, accentOf(ac), 0xffd34e][k % 4], 0.52, (g, c2, ...q) => A('spine', g, c2, ...q)); } }
      else if (acc.style === 'neckerchief') { C('spine', TOR(0.076, 0.0165, Math.PI * 2, 8, 24), acc, ac, 0, 0.458, 0.006, Math.PI / 2.2, 0, 0, 1.08, 0.98, 1, { w: wNeck }); const tri = geo('kerch', () => { const sh = new THREE.Shape(); sh.moveTo(-0.092, 0.055); sh.lineTo(0.092, 0.055); sh.lineTo(0, -0.075); const g = new THREE.ShapeGeometry(sh), p = [], src = g.attributes.position; void src; const n = 10, ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = j / n, w = 0.092 * (1 - k) + 0.002, x = (i / n * 2 - 1) * w, y = 0.45 - 0.135 * k; p.push(x, y, surfZ(x, y, 1.14) + 0.008); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 3 !== 2).map((v) => v * 4), 2)); q.setIndex(ix); q.computeVertexNormals(); return q; }); C('spine', tri, acc, ac, 0, 0, 0, 0, 0, 0, 1, 1, 1, { ds: true }); }
      else if (acc.style === 'bowtie') { const bz = frontZ(0.42, 1.16) + 0.008; for (const s of [-1, 1]) C('spine', CONE(0.034, 0.066, 14), acc, ac, s * 0.034, 0.405, bz, 0, 0, s * Math.PI / 2, 1, 1, 0.42); A('spine', SPH(), darker(ac, 0.8), 0, 0.405, bz + 0.004, 0, 0, 0, 0.014, 0.017, 0.013); }
      else if (acc.style === 'watch') { A('el0', CYL(0.0365, 0.0365, 0.022, 20), ac, 0, -0.205, 0, 0, 0, 0, 1, 1, 0.95, { shiny: true }); A('el0', CYL(0.022, 0.022, 0.01, 18), ac, -0.036, -0.205, 0, 0, 0, Math.PI / 2, 1, 1, 1, { shiny: true }); A('el0', CYL(0.0175, 0.0175, 0.004, 18), 0xe9fbff, -0.043, -0.205, 0, 0, 0, Math.PI / 2, 1, 1, 1, { shiny: true }); A('el0', BOX(), 0x2b2350, -0.0455, -0.201, 0, 0, 0, 0, 0.001, 0.012, 0.002); A('el0', BOX(), 0x2b2350, -0.0455, -0.205, 0.004, 0, 0, 0, 0.001, 0.002, 0.009); }
    }
    const bag = it('bag');
    if (bag) carry(K, bag, col('bag') ?? bag.color, coat?.style === 'puffer' ? 1.42 : coat?.style === 'puffvest' ? 1.34 : coat?.style === 'parka' ? 1.3 : coat ? 1.24 : loose ? 1.13 : 1.1);
    if (handIt) {   // bracelets and gloves
      const hs = handIt.style, wr = -0.219;
      for (const i of hs === 'beads' || hs === 'bangles' ? [1] : [0, 1]) {
        const el = 'el' + i;
        if (hs === 'beads') { const c4 = [handC, 0xffffff, accentOf(handC), mix(handC, 0xffffff, 0.45)]; for (const [k, y] of [wr, wr + 0.017].entries()) for (let q = 0; q < 12; q++) { const a = (q / 12) * Math.PI * 2; A(el, K.low(), c4[(q + k) % 4], Math.sin(a) * 0.0345, y, Math.cos(a) * 0.0325, 0, 0, 0, 0.0082, 0.0082, 0.0082, { shiny: true }); } }
        else if (hs === 'bangles') for (let k = 0; k < 3; k++) A(el, TOR(0.0365, 0.004, Math.PI * 2, 6, 24), k === 1 ? mix(handC, 0xffffff, 0.5) : handC, 0, wr + k * 0.013, 0, Math.PI / 2 + (k - 1) * 0.12, 0, 0, 1, 0.95, 1, { shiny: true });
        else if (hs === 'sweatband') { C(el, CYL(0.0365, 0.0365, 0.045, 20), handIt, handC, 0, wr + 0.01, 0, 0, 0, 0, 1, 1, 0.95); A(el, CYL(0.0372, 0.0372, 0.009, 20, true), accentOf(handC), 0, wr + 0.01, 0, 0, 0, 0, 1, 1, 0.95, { cloth: true, ds: true }); }
        else { A(el, tube('gcuff', [[0.031, -0.03], [0.038, -0.02], [0.042, 0.03], [0.036, 0.034]], { seg: 20 }), handC, 0, wr, 0, 0, 0, 0, 1, 1, 0.95, { cloth: true, ds: true }); A(el, TOR(0.041, 0.006, Math.PI * 2, 6, 22), mix(handC, 0xffffff, 0.5), 0, wr + 0.03, 0, Math.PI / 2, 0, 0, 1, 0.95, 1, { cloth: true }); }
      }
    }

    built = B.build(skeleton, root);
    if (opts.noShadow || self._sh === false) built.forEach((m) => (m.castShadow = false));
  }

  // ---------------- animation ----------------
  // speed: 0 idle, ~1 walk, ~1.8 run. mode: ground | air | swim | tread | dive | wade | sit | lie | dance | drive
  function animate(dt, speed = 0, mode = 'ground', extra = {}) {
    self.t += dt;
    const t = self.t;
    const L = (o, k, v) => { o[k] += (v - o[k]) * Math.min(1, dt * 12); };
    const set = (thL, thR, knL, knR, shL, shR, elL, elR, sideL = 0, sideR = 0) => {
      L(hip[0].rotation, 'x', thL); L(hip[1].rotation, 'x', thR); L(knee[0].rotation, 'x', knL); L(knee[1].rotation, 'x', knR);
      L(shoulder[0].rotation, 'x', shL); L(shoulder[1].rotation, 'x', shR); L(elbow[0].rotation, 'x', elL); L(elbow[1].rotation, 'x', elR);
      L(shoulder[0].rotation, 'z', -0.06 - sideL); L(shoulder[1].rotation, 'z', 0.06 + sideR);
    };
    let poseX = 0, poseY = HIP_Y, spineX = 0, spineZ = 0, spineY = 0, headX = 0, headY = 0, footX = 0;
    if (mode === 'swim' || mode === 'dive') {
      self.phase += dt * 5.5;
      const p = self.phase;
      poseX = mode === 'dive' ? 1.75 : 1.35;
      shoulder[0].rotation.x = -p; shoulder[1].rotation.x = -p - Math.PI;
      L(shoulder[0].rotation, 'z', -0.15); L(shoulder[1].rotation, 'z', 0.15);
      L(elbow[0].rotation, 'x', -0.3); L(elbow[1].rotation, 'x', -0.3);
      L(hip[0].rotation, 'x', Math.sin(p * 2.2) * 0.35); L(hip[1].rotation, 'x', -Math.sin(p * 2.2) * 0.35);
      L(knee[0].rotation, 'x', 0.25 + Math.max(0, Math.sin(p * 2.2)) * 0.3); L(knee[1].rotation, 'x', 0.25 + Math.max(0, -Math.sin(p * 2.2)) * 0.3);
      headX = mode === 'dive' ? -0.3 : -0.7; headY = mode === 'swim' ? Math.sin(p) * 0.4 : 0; footX = 0.9; spineY = Math.sin(p) * 0.15;
    } else if (mode === 'tread') {
      self.phase += dt * 3;
      const p = self.phase;
      poseX = 0.15;
      set(Math.sin(p) * 0.5 - 0.2, -Math.sin(p) * 0.5 - 0.2, 0.6, 0.6, -0.4, -0.4, -0.6, -0.6, 0.9 + Math.sin(p * 2) * 0.35, 0.9 + Math.sin(p * 2) * 0.35);
      L(shoulder[0].rotation, 'y', Math.sin(p * 2) * 0.5); L(shoulder[1].rotation, 'y', -Math.sin(p * 2) * 0.5);
    } else if (mode === 'air') {
      const up = (extra.vy || 0) > 0;
      set(-0.75, -0.15, 1.25, 0.5, -0.5, 0.45, -0.6, -0.5, up ? 0.8 : 0.45, up ? 0.8 : 0.45);
      spineX = 0.12; footX = 0.3;
    } else if (mode === 'sit' || mode === 'drive') {
      const dr = mode === 'drive';
      set(-1.5, -1.5, 1.5, 1.5, dr ? -0.9 : -0.25, dr ? -0.9 : -0.25, dr ? -0.5 : -0.55, dr ? -0.5 : -0.55, 0.05, 0.05);
      poseY = (extra.seatY ?? 0.5) / rig.scale.x; spineX = dr ? 0.05 : -0.04; footX = -0.05;
      if (!dr) headY = Math.sin(t * 0.3) * 0.25;
      if (extra.kick) set(-1.5, -1.5, 1.5, 1.5 - extra.kick * 1.1, -0.25, -0.25, -0.55, -0.55, 0.05, 0.05);   // the doctor taps the knee
    } else if (mode === 'lie') {
      poseX = -1.5; poseY = 0.13;
      if (extra.asleep) { set(0.02, 0.02, 0.06, 0.06, -0.12, -0.12, -0.35, -0.35, 0.12, 0.12); footX = 0.3; headY = 0.22; spineX = Math.sin(t * 1.5) * 0.018; }   // asleep: arms by the sides, slow breathing
      else { set(0, 0, 0, 0, -2.6, -2.6, -0.8, -0.8, 0.3, 0.3); footX = 0.6; }
    } else if (mode === 'dance') {
      self.dance += dt * 7;
      const d = self.dance;
      const k = Math.floor(d / 12) % 3;
      if (k === 0) set(Math.sin(d) * 0.3, -Math.sin(d) * 0.3, 0.3 + Math.sin(d) * 0.2, 0.3 - Math.sin(d) * 0.2, -0.3, -0.3, -1.4, -1.4, 1.2 + Math.sin(d * 2) * 0.5, 1.2 - Math.sin(d * 2) * 0.5);
      else if (k === 1) set(-0.2, -0.2, 0.4 + Math.abs(Math.sin(d)) * 0.4, 0.4 + Math.abs(Math.sin(d)) * 0.4, -2.8 + Math.sin(d * 2) * 0.3, -2.8 - Math.sin(d * 2) * 0.3, -0.2, -0.2, 0.2, 0.2);
      else set(Math.sin(d) * 0.6, Math.sin(d + Math.PI) * 0.6, 0.6, 0.6, Math.sin(d) * 1.2, -Math.sin(d) * 1.2, -1.2, -1.2, 0.3, 0.3);
      spineZ = Math.sin(d) * 0.16; spineY = Math.sin(d * 0.5) * 0.3; poseY = HIP_Y + Math.abs(Math.sin(d)) * 0.06 - (k === 1 ? 0.05 : 0); headX = Math.sin(d * 2) * 0.1;
    } else if (mode === 'pose' && extra.pose) {
      // a held pose or a move taught in class: s = the ten limb angles, plus body offsets; bob = bounce to the beat
      const p = extra.pose; self.dance += dt * 7; const b = p.bob ? Math.sin(self.dance) * p.bob : Math.sin(t * 1.6) * 0.01;
      set(...p.s); poseY = HIP_Y + (p.y || 0) + Math.abs(b) * 0.3; poseX = p.lean || 0; spineX = p.sx || 0; spineZ = (p.sz || 0) + b * 0.5; spineY = p.sy || 0; headX = p.hx || 0; headY = p.hy || 0; footX = p.foot || 0;
    } else if (speed > 0.05) {
      const run = clamp01((speed - 1) / 0.8);
      self.phase += dt * (7 + speed * 4.6);
      const p = self.phase; const sw = Math.sin(p); const amp = Math.min(1, speed) * (0.62 + run * 0.3);
      const wade = mode === 'wade';
      set(-sw * amp, sw * amp, Math.max(0, Math.sin(p - 0.9)) * (0.75 + run * 0.8) + 0.05, Math.max(0, Math.sin(p + Math.PI - 0.9)) * (0.75 + run * 0.8) + 0.05,
        sw * amp * 0.85, -sw * amp * 0.85, -0.3 - run * 1.05, -0.3 - run * 1.05, wade ? 0.6 : 0, wade ? 0.6 : 0);
      spineX = 0.04 + run * 0.2; spineZ = sw * 0.03; spineY = -sw * (0.1 + run * 0.08);
      poseY = HIP_Y + Math.abs(Math.cos(p)) * (0.025 + run * 0.035) - run * 0.035;
      footX = sw * 0.25;
    } else {
      // idle: breathing, weight shift, looking around
      set(0.02, -0.02, 0.04, 0.04, 0.04, 0.04, -0.14, -0.14, 0.02 + Math.sin(t * 1.1) * 0.015, 0.02 + Math.sin(t * 1.1) * 0.015);
      spineX = Math.sin(t * 1.6) * 0.012; spineZ = Math.sin(t * 0.5) * 0.02; headY = Math.sin(t * 0.37) * 0.3 * (extra.look ? 0 : 1);
      poseY = HIP_Y + Math.sin(t * 1.6) * 0.004;
    }
    { const ls = (mode === 'pose' && extra.pose?.ls) || [0, 0]; L(hip[0].rotation, 'z', -ls[0]); L(hip[1].rotation, 'z', ls[1]); }   // legs to the side (yoga, dance)
    if (mode !== 'swim' && mode !== 'dive' && mode !== 'tread') { L(shoulder[0].rotation, 'y', 0); L(shoulder[1].rotation, 'y', 0); }
    if (self.wave > 0) { self.wave -= dt; shoulder[1].rotation.z = 2.7 + Math.sin(self.wave * 14) * 0.3; shoulder[1].rotation.x = 0; elbow[1].rotation.x = -0.2; }
    else if (extra.hold) { shoulder[1].rotation.x = -0.6; shoulder[1].rotation.z = 0.25; elbow[1].rotation.x = -1.2; }
    L(pose.rotation, 'x', poseX); L(pose.position, 'y', poseY);
    L(spine.rotation, 'x', spineX); L(spine.rotation, 'z', spineZ); L(spine.rotation, 'y', spineY);
    L(head.rotation, 'x', headX + (extra.headPitch || 0)); L(head.rotation, 'y', headY - spineY * 0.8);
    L(foot[0].rotation, 'x', footX); L(foot[1].rotation, 'x', -footX * (speed > 0.05 ? 1 : -1));
    // hands relax: slight curl
    L(hand[0].rotation, 'z', 0.08); L(hand[1].rotation, 'z', -0.08);
    tails.rotation.x = -Math.min(0.5, speed * 0.25) + Math.sin(t * (2 + speed * 4)) * 0.06 * (0.3 + speed);
    tails.rotation.z = Math.sin(t * 1.7) * 0.04;
    self.blinkT -= dt;
    eyes.scale.y = self.blinkT < 0.12 ? 0.12 : 1;
    if (extra.asleep) eyes.scale.y = 0.1;
    if (self.blinkT < 0) self.blinkT = 2 + Math.random() * 3.5;
    self.mode = mode;
  }

  self.setShadow = (v) => { if (self._sh === v) return; self._sh = v; built.forEach((m) => (m.castShadow = v)); };
  if (deferring && !opts.noShadow) { self.look = normalizeLook(look); waiting.push(self); } else setLook(look);
  return self;
}

// ---------------- hair ----------------
function buildHair(lk, B, T, shape, hat) {
  const sh = SHAPES[shape] || SHAPES.round, G = hairGeometry(lk.hair, sh, hat); if (!G) return;
  const base = new THREE.Color(lk.hairColor); { const l = base.r * 0.3 + base.g * 0.6 + base.b * 0.1; if (l < 0.045) base.lerp(new THREE.Color(0x6a5a78), 0.16 * (1 - l / 0.045)).multiplyScalar(1.25); }   // very dark hair still shows its strands
  const hi = lk.hairHi != null ? new THREE.Color(lk.hairHi) : null, tip = lk.hairTip != null ? new THREE.Color(lk.hairTip) : null;
  const lum = base.r * 0.3 + base.g * 0.6 + base.b * 0.1, gloss = base.clone().lerp(new THREE.Color(lum < 0.06 ? 0x9fb0e8 : 0xffffff), lum < 0.06 ? 0.42 : 0.42), root = base.clone().multiplyScalar(0.84);
  // uv.x runs root -> tip, uv.y is the tone of the strand; a soft ring of light circles the crown
  const fn = (x, y, z, c, i, g) => {
    const uv = g.attributes.uv, along = uv.getX(i), tone = uv.getY(i), a = Math.atan2(x, z);
    c.copy(root).lerp(base, smooth(0, 0.3, along + 0.12));
    if (hi) { const k = Math.sin(a * 9 + 0.6) + 0.35 * Math.sin(a * 23); if (k > 0.45) c.lerp(hi, 0.8 * smooth(0.45, 0.75, k)); }
    if (tip) c.lerp(tip, smooth(0.35, 0.95, along));
    const ring = Math.exp(-(((y - 0.335 - 0.022 * Math.sin(a * 13)) / 0.05) ** 2)); c.lerp(gloss, ring * 0.5 * clamp01(tone * 6 - 4.9));
    c.multiplyScalar(tone * tone * 1.12);
  };
  const o = { fn, hair: true };
  if (G.head.attributes.position) B.add(G.head, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, o);
  if (G.tails) T.add(G.tails, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, o);
  // hair ties pick up the colour of the outfit
  const band = lk.tieColor ?? clothById[lk.top]?.color ?? 0xff7eb6, up = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [bone, c, dir, rad] of G.ties) { e.setFromQuaternion(q.setFromUnitVectors(up, dir.clone().normalize())); (bone === 'tails' ? T : B).add(TOR(rad, rad * 0.36, Math.PI * 2, 7, 18), band, c.x, c.y, c.z, e.x, e.y, e.z, 1, 1, 1, { cloth: true }); }
}

// ---------------- random looks (NPCs and AI players) ----------------
// fem: true / false dresses the person in a matching wardrobe, left out = either one, free: everything goes together
const HIS_HAIR = ['buzz', 'short', 'short', 'sidepart', 'quiff', 'spiky', 'wavyshort', 'undercut', 'mohawk', 'curly', 'afro', 'dreads', 'mullet', 'slickback', 'middlepart', 'boxbraids'], HER_ONLY = ['blouse', 'crop', 'dress', 'gown', 'minidress', 'skirt', 'pleated', 'mini', 'longskirt', 'heels', 'bow', 'cateye', 'heart', 'headband', 'handbag', 'crown', 'offshoulder', 'sailor', 'pinafore', 'maxi', 'tutudress', 'tutu', 'tiered', 'maryjane', 'ballet', 'tallboot', 'slipper', 'catears', 'bunnyears', 'flowercrown', 'tiara', 'clips', 'wings', 'heartbag', 'choker', 'starear', 'heartear', 'star', 'bangles', 'thigh', 'legwarmer', 'cape'];
const RACKS = {};   // the clothes of a slot, sorted out once
export function randomLook(rng = Math.random, opts = {}) {
  const coin = rng() < 0.5, fem = opts.free ? null : opts.fem ?? coin, suits = (c) => fem !== false || !HER_ONLY.includes(c.style);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const starter = (slot) => { const k = slot + (fem === false); return (RACKS[k] ||= Object.values(clothById).filter((c) => c.slot === slot && (c.starter || c.shop) && !c.rare && suits(c))); };
  const hairs = fem == null ? HAIRS : fem ? HAIRS.filter((x) => !['bald', 'buzz', 'mohawk', 'undercut', 'quiff', 'spiky', 'short', 'mullet', 'slickback', 'middlepart'].includes(x)) : HIS_HAIR, hair = opts.hair || pick(hairs);
  const top = pick(starter('top'));
  const dress = DRESSES.includes(top.style);
  return normalizeLook({
    skin: pick(SKINS), faceShape: pick(OPTIONS.faceShape), eyeShape: pick(OPTIONS.eyeShape), eyeColor: pick(EYE_COLORS), brows: pick(OPTIONS.brows.slice(0, 5)),
    nose: pick(OPTIONS.nose), lips: pick(OPTIONS.lips), lipColor: pick(LIP_COLORS.slice(0, 5)), freckles: rng() < 0.25 ? 1 + Math.floor(rng() * 2) : 0,
    makeup: rng() < 0.25 && fem !== false ? pick(['soft', 'bold']) : 'none', makeupColor: pick(MAKEUP_COLORS), blush: rng() * 0.8, blushColor: pick(BLUSH_COLORS), mark: rng() < 0.1 ? pick(['mole', 'star', 'heart']) : 'none',
    hair, hairColor: opts.hairColor ?? pick(HAIR_COLORS.slice(0, opts.wild ? 14 : 9)), hairHi: rng() < 0.2 ? pick(HAIR_COLORS) : null, hairTip: rng() < 0.15 ? pick(HAIR_COLORS) : null,
    top: top.id, bottom: dress ? 'bot_leggings' : pick(starter('bottom')).id, shoes: pick(starter('shoes')).id,
    coat: rng() < 0.2 ? pick(starter('coat')).id : null, hat: rng() < 0.25 ? pick(starter('hat')).id : null, glasses: rng() < 0.2 ? pick(starter('glasses')).id : null,
    bag: rng() < 0.25 ? pick(starter('bag')).id : null, necklace: rng() < 0.15 ? pick(starter('necklace')).id : null, earrings: rng() < (fem === false ? 0.05 : 0.3) ? pick(starter('earrings')).id : null, acc: rng() < 0.15 ? pick(starter('acc')).id : null,
    build: rng() < 0.45 ? 'regular' : pick(OPTIONS.build), height: rng() < 0.6 ? 'average' : pick(OPTIONS.height), beard: (fem === false && rng() < 0.28) || (fem == null && rng() < 0.12) ? pick(OPTIONS.beard.slice(1)) : 'none', lashes: fem === false ? 'lnone' : pick(OPTIONS.lashes), socks: rng() < 0.3 ? pick(starter('socks')).id : null, hands: rng() < 0.12 ? pick(starter('hands')).id : null,
  });
}

// ---------------- portraits (profile pictures) ----------------
let pr = null;
export function portrait(look, bg = '#c9b8ff', size = 128) {
  if (!pr) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xbba8ff, 2.2));
    const dl = new THREE.DirectionalLight(0xffffff, 1.7); dl.position.set(2, 3, 4); scene.add(dl);
    const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 20);
    cam.position.set(0.16, 1.68, 1.3); cam.lookAt(0, 1.57, 0);
    pr = { renderer, scene, cam };
  }
  pr.renderer.setSize(size, size);
  const ch = buildCharacter(look, { noShadow: true });
  ch.root.rotation.y = 0.18; ch.animate(0.016, 0); ch.bones.pose.position.y = BODY.hip; ch.bones.pose.rotation.x = 0; ch.bones.head.rotation.set(0, 0, 0); ch.bones.eyes.scale.y = 1;
  ch.root.updateMatrixWorld(true);
  { const hp = ch.bones.head.getWorldPosition(new THREE.Vector3()), cy = hp.y + 0.13; pr.cam.position.set(0.16, cy + 0.1, 1.36); pr.cam.lookAt(0, cy, 0); }   // the whole head and the collar, for every body size
  pr.scene.add(ch.root);
  pr.scene.background = new THREE.Color(bg);
  pr.renderer.render(pr.scene, pr.cam);
  const url = pr.renderer.domElement.toDataURL('image/jpeg', 0.85);
  pr.scene.remove(ch.root);
  ch.root.traverse((o) => { o.geometry?.dispose(); o.skeleton?.dispose(); });
  return url;
}
