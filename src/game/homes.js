// Home ownership: every house and apartment belongs to exactly ONE player.
// The owners list lives on the server (or in this browser when playing offline) and is refreshed every 30 s.
import { api } from '../core/api.js';
import { st, markDirty } from '../core/state.js';
import { bus } from '../core/events.js';
import { homesIn, homePlace, homeName, isUnit, NEIGHBORHOODS, HOODS, placeById } from '../world/data.js';
import { L } from '../core/i18n.js';

let owners = {};
const me = () => (api?.session?.username || st().profile?.username || '').toLowerCase();
export const ownerOf = (id) => owners[id] || null;
export const isMine = (id) => (owners[id] || '').toLowerCase() === me();
export const isFree = (id) => !owners[id];
export const homeOwners = () => owners;

function setOwners(o) {
  const before = JSON.stringify(owners);
  owners = o || {};
  if (JSON.stringify(owners) !== before) bus.emit('homesChanged', owners);
}
export async function refreshOwners() { try { setOwners(await api.homes()); } catch { /* offline for a moment */ } return owners; }

// claim a home (moving out of the previous one). Returns { ok, error }
export async function claimHome(id) {
  const r = await api.claimHome(id);
  if (r.ok) { setOwners(r.homes); const s = st(); s.profile.home = id; markDirty(); bus.emit('homeMoved', id); }
  else await refreshOwners();
  return r;
}
const hoodOf = (id) => homePlace(id)?.hood || homePlace(id)?.district || 'family';

// on start: make sure the saved home is really ours; if somebody else lives there, find a free one in the same neighbourhood
export async function ensureHome() {
  const s = st();
  await refreshOwners();
  let id = s.profile.home;
  const p = placeById[id];
  if (id && !isUnit(id) && p?.apts) id = null;               // old saves: the loft tower is now a building of apartments
  if (id && homePlace(id) && isMine(id)) return { id, moved: false };
  if (id && homePlace(id) && isFree(id)) { const r = await claimHome(id); if (r.ok) return { id, moved: false }; }
  const hood = s.profile.neighborhood || hoodOf(s.profile.home);
  const order = [hood, ...[...NEIGHBORHOODS, ...HOODS].map((n) => n.id).filter((x) => x !== hood)];
  for (const hd of order) for (const cand of homesIn(hd)) {
    if (!isFree(cand)) continue;
    const r = await claimHome(cand);
    if (r.ok) return { id: cand, moved: !!s.profile.home && s.profile.home !== cand, was: id };
  }
  return { id: s.profile.home, moved: false, full: true };
}

export const homeTitle = (id) => L(homeName(id));
let timer = null;
export function startOwnerSync() { clearInterval(timer); timer = setInterval(refreshOwners, 30000); }
