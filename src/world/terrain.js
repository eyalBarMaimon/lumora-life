// Terrain heights and water bodies. Single source of truth for walking, swimming, cameras, NPCs and the map.
import { BLOCKS, BLOCK_HALF, WORLD } from './data.js';

export const SEA_LEVEL = 0;
export const SHORE_Z = 232;                    // sand is flat up to here, then slopes into the sea
export const LAKE = { x: 0, z: -272, r: 28, level: -0.1 };
// pools: rectangle (center, size), floor slopes from shallow to deep along +axis
export const POOLS = [
  { id: 'pool', x: 80, z: 99, w: 22, d: 12, level: 0.12, shallow: -0.85, deep: -2.4, axis: 'x' },
  { id: 'villa', x: 184, z: -150, w: 8, d: 12, level: 0.12, shallow: -0.95, deep: -1.9, axis: 'z' },
];
// diving boards: walkable planks over the deep end
export const BOARDS = [{ minX: 86.8, maxX: 93.6, minZ: 98.45, maxZ: 99.55, top: 1.05 }];
export const FOUNTAIN = { x: 0, z: 0, r: 6.4, rim: 7.0, level: 0.6, rimTop: 0.85, floorEdge: -0.3, floorMid: -1.25, column: 1.0 };
export const PIER = { minX: 117, maxX: 123, minZ: 228, maxZ: 294, top: 1.1, built: false };
export const BLOCK_TOP = 0.25, PLAZA_TOP = 0.39;
// the eastern blocks between the city and the neighborhoods: [x1, x2, z1, z2]
export const EAST_BLOCKS = [[207.5, 263, -198, -110], [207.5, 263, 121, 199]];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function seabed(z) { return z <= SHORE_Z ? 0.02 : Math.max(-6, 0.02 - (z - SHORE_Z) * 0.1 - Math.max(0, z - 250) * 0.05); }
// the bed of the sea all around: south of the beach, and round the eastern side of the city (the neighborhoods)
const st = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export function cityBed(x, z) {
  const b = seabed(z); if (x < 266) return b;
  const k = Math.max(st(266, 290, x) * st(186, 204, z), st(690, 706, x)); return b + (Math.min(b, -3.7) - b) * k;
}
const wetSide = (x, z) => z > SHORE_Z - 1 || (x > 266 && z > 200) || x > 690;
export function lakeBed(d) { return 0.02 - 3.6 * Math.pow(Math.max(0, 1 - (d / LAKE.r) ** 2), 0.85); }
export function poolAt(x, z) { for (const p of POOLS) if (Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2) return p; return null; }
export function poolFloor(p, x, z) {
  const u = p.axis === 'x' ? (x - (p.x - p.w / 2)) / p.w : (z - (p.z - p.d / 2)) / p.d;
  const f = clamp((u - 0.35) / 0.4, 0, 1);
  return p.shallow + (p.deep - p.shallow) * f * f * (3 - 2 * f);
}
const inBlock = (v) => BLOCKS.some((c) => Math.abs(v - c) <= BLOCK_HALF);

// height of the walkable floor (not the water surface)
// interiors may register a floor function (multi-storey places such as the mall): f(x, z, y) -> floor height under y
let interiorGround = null, interiorWater = null;   // an indoor pool registers its water: f(x, z) -> level or null
export function setInteriorWater(f) { interiorWater = f; }
export function setInteriorGround(f) { interiorGround = f; }
// a region outside the city (see game/regions.js) answers for everything far to the west
let region = null;
export function setRegionTerrain(r) { region = r; }
// areas of the city that were made with the world kit (see game/embeds.js): each answers inside its own circle
let embeds = [];
export function setEmbeds(l) { embeds = l; }
const embedAt = (x, z) => { for (const e of embeds) if (e.in(x, z) && e.on) return e; return null; };
export function groundAt(x, z, y = 0) {
  if (x < -1000) return region ? region.ground(x, z, y) : 0;
  if (x > 1000) return interiorGround ? interiorGround(x, z, y) : 0;   // interiors
  const em = embedAt(x, z); if (em) return em.ground(x, z, y);
  const fd = Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z);
  if (fd < FOUNTAIN.rim) {
    if (fd >= FOUNTAIN.r) return FOUNTAIN.rimTop;
    if (fd < FOUNTAIN.column) return 2;                            // central column (also a collider)
    return FOUNTAIN.floorMid + (FOUNTAIN.floorEdge - FOUNTAIN.floorMid) * clamp((fd - 2.5) / 3.5, 0, 1);
  }
  if (fd < 30) return PLAZA_TOP;
  if (x > 207 && x < 264) for (const b of EAST_BLOCKS) if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) return BLOCK_TOP;
  for (const b of BOARDS) if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return b.top;
  const p = poolAt(x, z); if (p) return poolFloor(p, x, z);
  if (PIER.built && x > PIER.minX && x < PIER.maxX && z > PIER.minZ && z < PIER.maxZ) return PIER.top;
  if (z > -200 && z < 200 && inBlock(x) && inBlock(z)) return BLOCK_TOP;
  const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
  if (ld < LAKE.r) return lakeBed(ld);
  if (wetSide(x, z)) return cityBed(x, z);
  return 0.02;
}
// water surface height, or null when dry. t = time for waves
export function waterAt(x, z, t = 0, y = 0) {
  if (x < -1000) return region ? region.water(x, z, t, y) : null;
  if (x > 1000) return interiorWater ? interiorWater(x, z) : null;
  const em = embedAt(x, z); if (em) { const w = em.water(x, z, t, y); if (w != null || !em.sea) return w; const s = SEA_LEVEL + seaWave(x, z, t); return em.ground(x, z, y) < s - 0.12 ? s : null; }
  const fd = Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z);
  if (fd < FOUNTAIN.r && fd >= FOUNTAIN.column) return FOUNTAIN.level;
  const p = poolAt(x, z); if (p) return p.level;
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r) return LAKE.level;
  if (wetSide(x, z)) { const w = SEA_LEVEL + seaWave(x, z, t); return cityBed(x, z) < w ? w : null; }
  return null;
}
export const seaWave = (x, z, t) => Math.sin(x * 0.08 + t * 1.2) * 0.12 + Math.cos(z * 0.1 + t) * 0.1;
export const waterKind = (x, z) => (x > 1000 ? 'pool' : x < -1000 ? region?.waterKind(x, z) || 'sea' : embedAt(x, z) ? embedAt(x, z).kind(x, z) : Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < FOUNTAIN.r ? 'fountain' : poolAt(x, z) ? 'pool' : Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r ? 'lake' : 'sea');
export const inWorld = (x, z) => x >= WORLD.minX && x <= WORLD.maxX && z >= WORLD.minZ && z <= WORLD.maxZ;
