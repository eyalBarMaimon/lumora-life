// What the player really acted on the shooting days goes into the film: every pose that was chosen becomes a short scene before the closing
// titles, with the words of the director under the picture, and one mistake a day when there was one.
import { roleOf } from './people.js';
const tx = (en, he) => ({ en, he });
// where it is filmed on each of the two days: the set, where the star stands, and who stands next to them
const ON = {
  agent: [['roofs', 0, 0.2, 'sock'], ['party', 0, 0.4, 'sock']],
  ducks: [['street', 0.6, 1.8, 'baby'], ['fountain', 0.6, 2, 'baby']],
  summer: [['beach', 0, -5, null], ['street', -0.9, -1.8, 'noam']],
};
const WITH = { shock: 'shock', sad: 'sad', dance: 'dance', cheer: 'cheer', wave: 'wave', hug: 'hug' };
export function withTakes(def) {
  const takes = roleOf(def.id)?.clips, on = ON[def.id]; if (!on || !takes?.length) return def;
  const shots = def.shots.slice(), end = shots.pop(), scenes = takes.map((q, i) => {
    const [set, x, z, pal] = on[q.part] || on[0], s = i % 2 ? 1 : -1, near = q.ok ? 0 : 0.5;
    return { set, d: q.ok ? 3.2 : 2.6, in: i ? 0.12 : 0.6, mood: q.ok ? 'joy' : 'calm', sfx: [[0.05, 'pop']], cam: [[x + s * 1.5, 1.65, z + 4.5 - near], [x + 0.45, 1.15, z], [x + s * 0.7, 1.55, z + 3.5 - near], [x + 0.35, 1.2, z], 40],
      act: { hero: { p: [x, z], r: s * 0.2, m: q.k }, ...(pal ? { [pal]: { p: [x + 1.55, z - 0.3], r: -0.5, m: q.ok ? WITH[q.k] || 'idle' : 'shock' } } : {}) }, say: [[0.25, 'dir', q.en, q.he]] };
  });
  return { ...def, names: Object.defineProperties({ dir: tx('The director', 'הבמאית') }, Object.getOwnPropertyDescriptors(def.names)), shots: [...shots, ...scenes, { ...end, set: end.set || shots.findLast((q) => q.set).set }] };
}
