// Simpenan berkas game ing HP. Mung berkas mawa kode versi (a/<jeneng>.<kode>.<ext>) sing disimpen: isine ora tau owah.
// Kaca index lan iklan tansah njupuk sing anyar disik; yen ora ana internet nganggo simpenan pungkasan.
const C = 'keliling-sby-a', H = 'keliling-sby-kaca', KODE = /\/a\/[\w-]+\.[0-9a-f]{10}\.\w+$/, V = '3b34f9830f';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || q.headers.has('range')) return;
  if (KODE.test(u.pathname)) e.respondWith(caches.open(C).then(async c => { const k = u.origin + u.pathname, a = await c.match(k); if (a) return a; const r = await fetch(q); if (r.status === 200) e.waitUntil(c.put(k, r.clone()).catch(() => {})); return r; }));
  else if (q.mode === 'navigate' || u.pathname.endsWith('/data/iklan.json')) e.respondWith(caches.open(H).then(async c => { const k = u.origin + u.pathname; try { const r = await fetch(q); if (r.status === 200) e.waitUntil(c.put(k, r.clone()).catch(() => {})); return r; } catch (x) { const a = await c.match(k); if (a) return a; throw x; } }));
});
// kaca ngirim daftar berkas sing dianggo: sing durung kesimpen dilebokno (saka cache browser, ora ngundhuh maneh), sing lawas dibuwak
self.addEventListener('message', e => { if (e.data?.j !== 'simpen') return; e.waitUntil((async () => { const c = await caches.open(C), l = e.data.l.filter(u => KODE.test(new URL(u).pathname)), ana = new Set((await c.keys()).map(k => k.url)); for (const u of l) if (!ana.has(u)) try { const r = await fetch(u, { cache: 'force-cache' }); if (r.status === 200) await c.put(u, r); } catch {}
  const sah = new Set(e.data.peta); for (const k of ana) if (!sah.has(new URL(k).pathname.split('/').pop())) await c.delete(k);
  const h = await caches.open(H), kc = e.data.kaca; try { const r = await fetch(kc, { cache: 'force-cache' }); if (r.status === 200) await h.put(kc, r); } catch {} })()); });
