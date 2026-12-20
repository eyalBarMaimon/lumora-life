// localStorage that never throws: falls back to memory when storage is blocked (private mode, sandboxed frames).
const mem = new Map();
let ok = false;
try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); ok = true; } catch { ok = false; }
export const storageAvailable = ok;
export const store = {
  getItem(k) { try { return ok ? localStorage.getItem(k) : mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } },
  setItem(k, v) { mem.set(k, String(v)); try { if (ok) localStorage.setItem(k, v); } catch { /* quota / blocked */ } },
  removeItem(k) { mem.delete(k); try { if (ok) localStorage.removeItem(k); } catch { /* blocked */ } },
};
