// The tests live in a list of homes of their own: nobody's real home is taken or changed.
export async function ownTown(p) {
  const town = {}; let me = '';
  await p.route('**/api/homes**', async (r) => {
    const q = r.request(), who = async () => (me ||= (await (await p.context().request.get(new URL('/api/homes', q.url()).href, { headers: q.headers() })).json()).me || '');
    if (/claim/.test(q.url())) { const { id } = q.postDataJSON(); await who(); for (const k in town) if (town[k] === me) delete town[k]; town[id] = me; return r.fulfill({ json: { ok: true, homes: town } }); }
    await who(); return r.fulfill({ json: { homes: town, me } });
  });
}
