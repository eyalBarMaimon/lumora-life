// Tiny event bus connecting all game systems.
const handlers = new Map();
export const bus = {
  on(name, fn) { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(fn); return () => handlers.get(name).delete(fn); },
  emit(name, data) { handlers.get(name)?.forEach((fn) => { try { fn(data); } catch (e) { console.error(name, e); } }); },
};
