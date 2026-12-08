// Lapisan data: otomatis pakai Supabase bila dikonfigurasi, kalau tidak pakai MODE DEMO (localStorage).
import { CONFIG } from './config.js';

// ?demo di localhost memaksa mode demo (untuk uji coba tanpa menyentuh database asli).
const PAKSA_DEMO = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('demo');
export const DEMO = PAKSA_DEMO || !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY;
// Kolom warga yang boleh dibaca publik (PIN sengaja tidak).
const KOLOM = 'id,kode,nama,pekerjaan,gender,kecamatan,created_at,look';   // look = pilihan karakter (05-karakter.sql)
const KEY_PEMILU = 'sv_pemilu_' + CONFIG.KOTA_ID;
const KEY_KOTA = 'sv_kota_' + CONFIG.KOTA_ID;
const KEY_WARGA = 'sv_warga_' + CONFIG.KOTA_ID;
const KEY_SESI = 'sv_admin_sesi';

export const NAMA_OK = /^[A-Za-z0-9 ._-]{2,20}$/;

// ---------- util ----------
function acakPin() {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint32Array(6); crypto.getRandomValues(buf);
  return [...buf].map(n => huruf[n % huruf.length]).join('');
}

function acakKode() {
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  const buf = new Uint32Array(6);
  crypto.getRandomValues(buf);
  for (const n of buf) s += huruf[n % huruf.length];
  return 'SDA-' + s;
}

async function rest(path, opt = {}, token) {
  // apikey saja sudah cukup untuk pengunjung (berlaku untuk key lama "anon" maupun baru "sb_publishable_").
  // Authorization hanya dikirim untuk admin yang sudah login.
  const headers = Object.assign({ apikey: CONFIG.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    token && token !== 'demo' ? { Authorization: 'Bearer ' + token } : {}, opt.headers || {});
  const r = await fetch(CONFIG.SUPABASE_URL.replace(/\/$/, '') + path, Object.assign({}, opt, { headers, cache: 'no-store' }));
  if (!r.ok) {
    let msg = r.status + '';
    try { const j = await r.json(); msg = j.message || j.error_description || j.msg || msg; } catch (_) {}
    if (/look/i.test(msg) && /[,=]look/.test(path)) return rest(path.replace(/,look/g, ''), opt, token);   // database durung dijalanke 05-karakter.sql: tanpa kolom look
    if (r.status === 402 || /restricted|quota|exceed_/i.test(msg)) msg = 'Server kota lagi perbaikan sebentar, rek. Coba maneh mengko yo 🙏';   // jangan tampilkan pesan teknis berbahasa Inggris
    throw new Error(msg);
  }
  if (r.status === 204) return null;
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function kotaBawaan() {
  const r = await fetch('data/kota.json?v=' + Date.now(), { cache: 'no-store' });
  return r.json();
}

// ---------- data kota ----------
// DAY otomatis: jika "day_mulai" (tanggal DAY 1, YYYY-MM-DD) diisi, DAY = jumlah hari sejak tanggal itu + 1 (pergantian 00.00 WIB)
export function tanggalWIB(d = new Date()) { return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }); }
export function hitungDay(k) {
  if (!k || !/^\d{4}-\d{2}-\d{2}$/.test(k.day_mulai || '')) return k ? k.day : 0;
  const hari = Math.round((Date.parse(tanggalWIB()) - Date.parse(k.day_mulai)) / 864e5);
  return Math.max(0, hari + 1);
}
const denganDay = k => { if (k && k.day_mulai) k.day = hitungDay(k); return k; };
export async function ambilKota() { return denganDay(lebarkanRumah(await ambilKotaMentah())); }
// Hemat kuota: 1000 rumah perumahan standar tidak disimpan satu per satu, cukup {blok: jumlah} di kota.rumahMassal.
const KUNCI_STD = new Set(['id', 'no', 'blok', 'huni', 'nama', 'tipe', 'status', 'kawasan', 'progres', 'tampil']);
const rumahStd = b => b && b.tipe === 'rumah' && b.kawasan === 'perumahan' && b.huni === true && b.status === 'selesai' && +b.progres === 100
  && b.tampil !== false && b.id === `rmh-${b.blok}${b.no}` && b.nama === `Rumah Blok ${b.blok} No. ${b.no}` && Object.keys(b).every(k => KUNCI_STD.has(k));
const buatRumah = (blok, no) => ({ id: `rmh-${blok}${no}`, no, blok, huni: true, nama: `Rumah Blok ${blok} No. ${no}`, tipe: 'rumah', status: 'selesai', kawasan: 'perumahan', progres: 100 });
export function lebarkanRumah(k) {
  if (!k || !k.rumahMassal) return k;
  const ada = new Set((k.bangunan || []).map(b => b.id)), tambah = [];
  for (const [blok, n] of Object.entries(k.rumahMassal)) for (let no = 1; no <= n; no++) if (!ada.has(`rmh-${blok}${no}`)) tambah.push(buatRumah(blok, no));
  k.bangunan = [...(k.bangunan || []), ...tambah]; delete k.rumahMassal; return k;
}
export function ringkasRumah(k) {
  const out = Object.assign({}, k), per = {}, sisa = [];
  for (const b of k.bangunan || []) { if (rumahStd(b)) (per[b.blok] = per[b.blok] || []).push(+b.no); else sisa.push(b); }
  const massal = {};
  for (const [blok, nos] of Object.entries(per)) {   // hanya diringkas kalau nomornya lengkap 1..n
    const n = Math.max(...nos);
    if (nos.length === n && new Set(nos).size === n) massal[blok] = n; else sisa.push(...nos.map(no => buatRumah(blok, no)));
  }
  out.bangunan = sisa; if (Object.keys(massal).length) out.rumahMassal = massal; return out;
}
async function ambilKotaMentah() {
  if (DEMO) {
    const s = localStorage.getItem(KEY_KOTA);
    if (s) { try { return JSON.parse(s); } catch (_) {} }
    return kotaBawaan();
  }
  // Hemat kuota Supabase: cek dulu jam perubahan terakhir (kecil). Data penuh hanya diunduh kalau berubah;
  // kalau sama dengan yang sudah dipegang / salinan di GitHub (data/kota-cadangan.json), pakai itu.
  // Kalau Supabase sedang mati / kuota habis, situs tetap jalan pakai salinan.
  const id = encodeURIComponent(CONFIG.KOTA_ID);
  try {
    const jam = await rest(`/rest/v1/kota?id=eq.${id}&select=updated_at`, { signal: AbortSignal.timeout(8000) });
    const j = jam && jam[0] && jam[0].updated_at;
    if (j && SIMPAN.jam === j && SIMPAN.data) { OFFLINE.kota = false; return structuredClone(SIMPAN.data); }
    const cad = SIMPAN.cadangan || await ambilCadangan();
    if (j && cad && cad._updated_at && Date.parse(j) <= Date.parse(cad._updated_at)) { SIMPAN.jam = j; SIMPAN.data = cad; OFFLINE.kota = false; return structuredClone(cad); }
    const rows = await rest(`/rest/v1/kota?id=eq.${id}&select=data`, { signal: AbortSignal.timeout(15000) });
    OFFLINE.kota = false;
    if (rows && rows[0] && rows[0].data && Object.keys(rows[0].data).length) { SIMPAN.jam = j; SIMPAN.data = rows[0].data; return structuredClone(rows[0].data); }
    return kotaBawaan(); // tabel masih kosong: tampilkan data bawaan
  } catch (e) {
    if (SIMPAN.data) { OFFLINE.kota = true; return structuredClone(SIMPAN.data); }
    const cad = SIMPAN.cadangan || await ambilCadangan();
    if (cad) { console.warn('Supabase gagal, pakai salinan kota:', e.message); OFFLINE.kota = true; SIMPAN.data = cad; return structuredClone(cad); }
    throw e;
  }
}
const SIMPAN = { jam: null, data: null, cadangan: null };
async function ambilCadangan() {
  try { const r = await fetch('data/kota-cadangan.json?v=' + Math.floor(Date.now() / 6e5)); if (r.ok) return (SIMPAN.cadangan = await r.json()); } catch (_) {}
  return null;
}
// penanda: data sedang dari salinan (Supabase tidak bisa dihubungi)
export const OFFLINE = { kota: false };

export async function simpanKota(data) {
  data.diperbarui = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 16);
  if (DEMO) { localStorage.setItem(KEY_KOTA, JSON.stringify(data)); return; }
  if (OFFLINE.kota) throw new Error('Data kota yang terbuka adalah SALINAN (server sempat mati). Muat ulang halaman admin dulu sebelum menyimpan.');
  const sesi = sesiAdmin();
  if (!sesi) throw new Error('Belum login');
  const rows = await rest('/rest/v1/kota', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({ id: CONFIG.KOTA_ID, data: ringkasRumah(data), updated_at: new Date().toISOString() }),
  }, sesi.token);
  if (!rows || !rows.length) throw new Error('Tidak diizinkan. Pastikan email kamu ada di tabel admins.');
}

export function resetDemo() {
  localStorage.removeItem(KEY_KOTA);
  localStorage.removeItem(KEY_WARGA);
  localStorage.removeItem(KEY_PEMILU);
}

// ---------- warga / KTP ----------

function wargaDemo() {
  const s = localStorage.getItem(KEY_WARGA);
  if (s) { try { return JSON.parse(s); } catch (_) {} }
  // Mulai kosong: belum ada warga selain kamu (maskot).
  const list = [];
  localStorage.setItem(KEY_WARGA, JSON.stringify(list));
  return list;
}

export async function daftarWarga({ nama, pekerjaan, gender, kecamatan }) {
  nama = (nama || '').trim().replace(/\s+/g, ' ');
  if (!NAMA_OK.test(nama)) throw new Error('Nama 2–20 karakter: huruf, angka, spasi, titik, - atau _');
  const row = { nama, pekerjaan, gender, kecamatan };
  if (DEMO) {
    const list = wargaDemo();
    const w = Object.assign({ id: crypto.randomUUID(), kode: acakKode(), pin: acakPin(), created_at: new Date().toISOString() }, row);
    list.unshift(w);
    localStorage.setItem(KEY_WARGA, JSON.stringify(list));
    return w;
  }
  try {
    return await rest('/rest/v1/rpc/daftar_warga', { method: 'POST', body: JSON.stringify({ p_nama: nama, p_pekerjaan: pekerjaan, p_gender: gender, p_kecamatan: kecamatan }) });
  } catch (e) {
    // Database belum diperbarui dengan 02-pemilu.sql: pakai cara lama (tanpa PIN).
    if (!/daftar_warga|function|404|PGRST202/i.test(e.message)) throw e;
    const rows = await rest(`/rest/v1/warga?select=${KOLOM}`, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
    return rows[0];
  }
}

export async function cariKode(kode) {
  kode = (kode || '').trim().toUpperCase();
  if (!kode) return null;
  if (DEMO) return wargaDemo().find(w => w.kode === kode) || null;
  const rows = await rest(`/rest/v1/warga?kode=eq.${encodeURIComponent(kode)}&select=${KOLOM}`);
  return rows[0] || null;
}

export async function cariNama(q) {
  q = (q || '').trim();
  if (q.length < 2) return [];
  if (DEMO) return wargaDemo().filter(w => w.nama.toLowerCase().includes(q.toLowerCase())).slice(0, 20);
  const pola = encodeURIComponent('*' + q.replace(/[*,()]/g, '') + '*');
  return rest(`/rest/v1/warga?nama=ilike.${pola}&select=${KOLOM}&order=created_at.desc&limit=20`);
}

export async function wargaTerbaru(limit = 30) {
  if (DEMO) return wargaDemo().slice(0, limit);
  try { return await rest(`/rest/v1/warga?select=${KOLOM}&order=created_at.desc&limit=${limit}`); }
  catch (e) {   // server mati: warga tetap jalan-jalan di peta pakai salinan di GitHub
    const r = await fetch('data/warga-cadangan.json').catch(() => null);
    if (r && r.ok) return (await r.json()).slice(0, limit);
    throw e;
  }
}

export async function wargaById(ids) {
  ids = [...new Set(ids.filter(Boolean))];
  if (!ids.length) return [];
  if (DEMO) return wargaDemo().filter(w => ids.includes(w.id));
  return rest(`/rest/v1/warga?id=in.(${ids.map(encodeURIComponent).join(',')})&select=${KOLOM}`);
}

export async function cekPin(kode, pin) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (DEMO) return wargaDemo().some(w => w.kode === kode && w.pin === pin);
  return rest('/rest/v1/rpc/cek_pin', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin }) });
}

export async function hitungWarga() {
  if (DEMO) return wargaDemo().length;
  const r = await fetch(CONFIG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/warga?select=id', {
    method: 'HEAD', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Prefer: 'count=exact', Range: '0-0' }, cache: 'no-store' });
  const m = (r.headers.get('content-range') || '').match(/\/(\d+)/);
  return m ? +m[1] : 0;
}

export async function klasemen(daftarKecamatan) {
  let rows;
  if (DEMO) {
    const seminggu = Date.now() - 7 * 864e5;
    const m = {};
    for (const w of wargaDemo()) {
      const k = m[w.kecamatan] || (m[w.kecamatan] = { kecamatan: w.kecamatan, total: 0, minggu_ini: 0 });
      k.total++;
      if (new Date(w.created_at).getTime() > seminggu) k.minggu_ini++;
    }
    rows = Object.values(m);
  } else {
    rows = await rest('/rest/v1/klasemen_kecamatan?select=*');
  }
  const ada = new Map(rows.map(r => [r.kecamatan, r]));
  for (const k of daftarKecamatan || []) if (!ada.has(k)) rows.push({ kecamatan: k, total: 0, minggu_ini: 0 });
  return rows.sort((a, b) => b.total - a.total || a.kecamatan.localeCompare(b.kecamatan));
}

export async function hapusWarga(id) {
  if (DEMO) {
    simpanPemiluDemo(pemiluDemo().map(p => Object.assign(p, { suara: (p.suara || []).filter(s => s.warga_id !== id) })));
    localStorage.setItem(KEY_WARGA, JSON.stringify(wargaDemo().filter(w => w.id !== id)));
    return;
  }
  const sesi = sesiAdmin();
  await rest(`/rest/v1/warga?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }, sesi && sesi.token);
}

// ---------- admin ----------
export function sesiAdmin() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY_SESI) || 'null');
    if (s && s.kadaluarsa > Date.now()) return s;
  } catch (_) {}
  return null;
}

export async function loginAdmin(email, password) {
  if (DEMO) {
    if (password !== CONFIG.DEMO_ADMIN_PASSWORD) throw new Error('Password salah');
    sessionStorage.setItem(KEY_SESI, JSON.stringify({ token: 'demo', email: 'demo', kadaluarsa: Date.now() + 8 * 3600e3 }));
    return;
  }
  const j = await rest('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
  sessionStorage.setItem(KEY_SESI, JSON.stringify({ token: j.access_token, email, kadaluarsa: Date.now() + (j.expires_in - 60) * 1000 }));
}

export function logoutAdmin() { sessionStorage.removeItem(KEY_SESI); }

// ---------- pemilu ----------
// Bentuk data: { id, judul, jabatan, kecamatan, status, mulai, selesai, ket, pemenang, created_at, kandidat: [{id, nomor, nama, akun, visi, warga_id}] }
function pemiluDemo() { try { return JSON.parse(localStorage.getItem(KEY_PEMILU) || '[]'); } catch (_) { return []; } }
function simpanPemiluDemo(l) { localStorage.setItem(KEY_PEMILU, JSON.stringify(l)); }
const tanpaSuara = p => { const { suara, ...x } = p; return x; };

// Daftar pemilu (publik: tanpa draft; admin: semua). Sertakan jumlah suara per kandidat.
export async function daftarPemilu({ admin = false } = {}) {
  let list;
  if (DEMO) {
    list = pemiluDemo().filter(p => admin || p.status !== 'draft').map(p => {
      const x = tanpaSuara(p);
      x.kandidat = (x.kandidat || []).map(k => Object.assign({}, k, { suara: (p.suara || []).filter(s => s.kandidat_id === k.id).length }));
      return x;
    });
  } else {
    const sesi = admin ? sesiAdmin() : null;
    list = await rest('/rest/v1/pemilu?select=*,kandidat(*)&order=created_at.desc', {}, sesi && sesi.token);
    const hasil = await rest('/rest/v1/hasil_pemilu?select=*');
    const m = new Map(hasil.map(h => [h.kandidat_id, h.suara]));
    for (const p of list) for (const k of p.kandidat || []) k.suara = m.get(k.id) || 0;
  }
  for (const p of list) (p.kandidat || []).sort((a, b) => a.nomor - b.nomor);
  return list;
}

export async function vote(kode, pin, kandidatId) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (!DEMO) return rest('/rest/v1/rpc/vote', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin, p_kandidat: kandidatId }) });
  const w = wargaDemo().find(x => x.kode === kode);
  if (!w || w.pin !== pin) throw new Error('Nomor KTP atau PIN salah.');
  const list = pemiluDemo();
  const p = list.find(x => (x.kandidat || []).some(k => k.id === kandidatId));
  if (!p) throw new Error('Kandidat tidak ditemukan.');
  const now = Date.now();
  if (p.status !== 'voting' || (p.mulai && now < Date.parse(p.mulai)) || (p.selesai && now > Date.parse(p.selesai))) throw new Error('Voting belum dibuka atau sudah ditutup.');
  if (p.kecamatan && p.kecamatan !== w.kecamatan) throw new Error(`Pemilihan ini khusus warga Kec. ${p.kecamatan}.`);
  if (p.mulai && Date.parse(w.created_at) > Date.parse(p.mulai)) throw new Error('KTP-mu dibuat setelah voting dibuka. Ikut pemilihan berikutnya, ya!');
  p.suara = p.suara || [];
  if (p.suara.some(s => s.warga_id === w.id)) throw new Error('Kamu sudah memilih di pemilihan ini.');
  p.suara.push({ warga_id: w.id, kandidat_id: kandidatId });
  simpanPemiluDemo(list);
  return { ok: true };
}

export async function pilihanku(kode, pin, pemiluId) {
  if (!kode || !pin) return null;
  if (!DEMO) return rest('/rest/v1/rpc/pilihanku', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin, p_pemilu: pemiluId }) });
  const w = wargaDemo().find(x => x.kode === kode && x.pin === pin);
  const p = pemiluDemo().find(x => x.id === pemiluId);
  const s = w && p && (p.suara || []).find(x => x.warga_id === w.id);
  return s ? s.kandidat_id : null;
}

// Pejabat aktif: pemenang pemilu terakhir per jabatan.
export async function pejabat() {
  if (!DEMO) return rest('/rest/v1/pejabat?select=*');
  const terbaru = new Map();
  for (const p of pemiluDemo().filter(p => p.status === 'selesai' && p.pemenang)) {
    const t = Date.parse(p.selesai || p.created_at);
    if (!terbaru.has(p.jabatan) || t > terbaru.get(p.jabatan).t) terbaru.set(p.jabatan, { p, t });
  }
  const ws = wargaDemo();
  return [...terbaru.values()].map(({ p }) => {
    const k = (p.kandidat || []).find(k => k.id === p.pemenang) || {};
    const w = ws.find(w => w.id === k.warga_id);
    return { jabatan: p.jabatan, pemilu_id: p.id, nama: k.nama, akun: k.akun, warga_id: k.warga_id || null, kode: w ? w.kode : null, selesai: p.selesai };
  });
}

// ----- admin pemilu
export async function simpanPemilu(p) {
  const row = { judul: p.judul, jabatan: p.jabatan, kecamatan: p.kecamatan || null, status: p.status, mulai: p.mulai || null, selesai: p.selesai || null, ket: p.ket || '', pemenang: p.pemenang || null };
  if (DEMO) {
    const list = pemiluDemo();
    let x = p.id && list.find(q => q.id === p.id);
    if (!x) { x = { id: crypto.randomUUID(), created_at: new Date().toISOString(), kandidat: [], suara: [] }; list.unshift(x); }
    Object.assign(x, row);
    simpanPemiluDemo(list);
    return x;
  }
  const sesi = sesiAdmin();
  const body = p.id ? Object.assign({ id: p.id }, row) : row;
  const rows = await rest('/rest/v1/pemilu', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(body) }, sesi && sesi.token);
  if (!rows || !rows.length) throw new Error('Tidak diizinkan. Sudah menjalankan 02-pemilu.sql dan login sebagai admin?');
  return rows[0];
}

export async function hapusPemilu(id) {
  if (DEMO) { simpanPemiluDemo(pemiluDemo().filter(p => p.id !== id)); return; }
  const sesi = sesiAdmin();
  await rest(`/rest/v1/pemilu?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }, sesi && sesi.token);
}

export async function simpanKandidat(k) {
  const row = { pemilu_id: k.pemilu_id, warga_id: k.warga_id || null, nomor: +k.nomor || 1, nama: k.nama, akun: k.akun || '', visi: k.visi || '' };
  if (DEMO) {
    const list = pemiluDemo();
    const p = list.find(q => q.id === k.pemilu_id);
    if (!p) throw new Error('Pemilu tidak ditemukan');
    let x = k.id && p.kandidat.find(q => q.id === k.id);
    if (!x) { x = { id: crypto.randomUUID() }; p.kandidat.push(x); }
    Object.assign(x, row);
    simpanPemiluDemo(list);
    return x;
  }
  const sesi = sesiAdmin();
  const body = k.id ? Object.assign({ id: k.id }, row) : row;
  const rows = await rest('/rest/v1/kandidat', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(body) }, sesi && sesi.token);
  if (!rows || !rows.length) throw new Error('Tidak diizinkan.');
  return rows[0];
}

export async function hapusKandidat(id) {
  if (DEMO) { simpanPemiluDemo(pemiluDemo().map(p => Object.assign(p, { kandidat: p.kandidat.filter(k => k.id !== id), suara: (p.suara || []).filter(s => s.kandidat_id !== id) }))); return; }
  const sesi = sesiAdmin();
  await rest(`/rest/v1/kandidat?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }, sesi && sesi.token);
}

// ---------- RUMAHKU (03-rumah.sql) ----------
const KEY_RUMAH = 'sv_rumah_' + CONFIG.KOTA_ID;
const rumahDemo = () => { try { return JSON.parse(localStorage.getItem(KEY_RUMAH) || '{}'); } catch (_) { return {}; } };
// { [rumah_id]: { kode, nama, gender, kecamatan, pekerjaan, sejak } } — null bila fitur belum dipasang di database
// Hemat kuota: daftar penghuni untuk papan nama di peta cukup {rumah_id, nama} (±35 KB, bukan 140 KB),
// disimpan di HP 15 menit. Detail (pekerjaan, kecamatan) diambil per rumah saat kartunya dibuka.
const KEY_PENGHUNI = 'sv_penghuni_' + CONFIG.KOTA_ID;
export async function penghuni(kodeSaya, paksa) {
  if (DEMO) { const r = rumahDemo(), ws = wargaDemo(), out = {}; for (const [id, x] of Object.entries(r)) { const w = ws.find(w => w.kode === x.kode); if (w) out[id] = Object.assign({ sejak: x.sejak }, w); } return out; }
  try {
    let rows = null;
    if (!paksa) { try { const c = JSON.parse(localStorage.getItem(KEY_PENGHUNI) || 'null'); if (c && Date.now() - c.t < 15 * 60e3) rows = c.rows; } catch (_) {} }
    if (!rows) {
      rows = (await rest('/rest/v1/penghuni?rumah_id=like.rmh-*&select=rumah_id,nama')).map(r => [r.rumah_id, r.nama]);
      try { localStorage.setItem(KEY_PENGHUNI, JSON.stringify({ t: Date.now(), rows })); } catch (_) {}
    }
    const out = Object.fromEntries(rows.map(([id, nama]) => [id, { nama }]));
    if (kodeSaya) {   // rumahku: data lengkap (termasuk kode) hanya untuk diriku sendiri
      const mine = await rest(`/rest/v1/penghuni?kode=eq.${encodeURIComponent(kodeSaya)}&select=*`);
      for (const [id, x] of Object.entries(out)) if (x.kode) delete out[id];
      for (const r of mine || []) out[r.rumah_id] = r;
    }
    return out;
  } catch (e) { if (/penghuni|404|PGRST/i.test(e.message)) return null; throw e; }
}
export async function detailPenghuni(rumahId) {
  if (DEMO) return null;
  const rows = await rest(`/rest/v1/penghuni?rumah_id=eq.${encodeURIComponent(rumahId)}&select=*`);
  return (rows && rows[0]) || null;
}
export async function tempatiRumah(kode, pin, rumahId) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (!DEMO) return rest('/rest/v1/rpc/tempati_rumah', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin, p_rumah: rumahId }) });
  const w = wargaDemo().find(x => x.kode === kode);
  if (!w || w.pin !== pin) throw new Error('KTP tidak dikenali. Tempati rumah dari HP tempat KTP-mu dibuat.');
  const r = rumahDemo();
  if (r[rumahId] && r[rumahId].kode !== kode) throw new Error('Rumah ini sudah ditempati warga lain.');
  for (const id of Object.keys(r)) if (r[id].kode === kode) delete r[id];
  r[rumahId] = { kode, sejak: new Date().toISOString() };
  localStorage.setItem(KEY_RUMAH, JSON.stringify(r));
  return { ok: true, rumah: rumahId };
}
export async function tinggalkanRumah(kode, pin) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (!DEMO) return rest('/rest/v1/rpc/tinggalkan_rumah', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin }) });
  const r = rumahDemo(); for (const id of Object.keys(r)) if (r[id].kode === kode) delete r[id];
  localStorage.setItem(KEY_RUMAH, JSON.stringify(r)); return { ok: true };
}
// ---------- APARTEMEN (07-apartemen.sql) ----------
// unit: "apt-A-12-05" (menara apt-A, lantai 12, unit 5). Penghuni per menara diambil saat kartunya dibuka (maks 500 baris).
export const idUnit = (menara, lt, no) => `${menara}-${String(lt).padStart(2, '0')}-${String(no).padStart(2, '0')}`;
export async function unitApartemen(menaraId) {
  if (DEMO) { const r = rumahDemo(), ws = wargaDemo(), out = {}; for (const [id, x] of Object.entries(r)) if (id.startsWith(menaraId + '-')) { const w = ws.find(w => w.kode === x.kode); out[id] = { nama: w ? w.nama : 'Warga' }; } return out; }
  try {
    const rows = await rest(`/rest/v1/penghuni?rumah_id=like.${encodeURIComponent(menaraId)}-*&select=rumah_id,nama&limit=1000`);
    return Object.fromEntries((rows || []).map(r => [r.rumah_id, { nama: r.nama }]));
  } catch (e) { if (/penghuni|404|PGRST/i.test(e.message)) return null; throw e; }
}
export async function tempatiUnit(kode, pin, unitId) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (!DEMO) return rest('/rest/v1/rpc/tempati_unit', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin, p_unit: unitId }) });
  const w = wargaDemo().find(x => x.kode === kode);
  if (!w || w.pin !== pin) throw new Error('KTP tidak dikenali. Tempati unit dari HP tempat KTP-mu dibuat.');
  const r = rumahDemo();
  if (r[unitId] && r[unitId].kode !== kode) throw new Error('Unit ini sudah ditempati warga lain.');
  for (const id of Object.keys(r)) if (r[id].kode === kode) delete r[id];
  r[unitId] = { kode, sejak: new Date().toISOString() };
  localStorage.setItem(KEY_RUMAH, JSON.stringify(r));
  return { ok: true, rumah: unitId };
}
// KTP lama (sebelum ada PIN): ambil PIN satu kali dari HP pemiliknya
export async function klaimPin(kode) {
  if (DEMO) return null;
  try { return await rest('/rest/v1/rpc/klaim_pin', { method: 'POST', body: JSON.stringify({ p_kode: kode }) }); } catch (_) { return null; }
}
// admin: keluarkan penghuni
export async function kosongkanRumah(rumahId) {
  if (DEMO) { const r = rumahDemo(); delete r[rumahId]; localStorage.setItem(KEY_RUMAH, JSON.stringify(r)); return; }
  return rest(`/rest/v1/rumah_warga?rumah_id=eq.${encodeURIComponent(rumahId)}`, { method: 'DELETE' }, (sesiAdmin() || {}).token);
}

// ---------- Museum Benang Merah ----------
// Karya eksklusif (penyawer Saweria 15k) disimpan di GitHub (data/museum-benang-merah.json): tanpa kuota Supabase.
let _karya = null;
export async function karyaMuseum() {
  if (_karya) return _karya;
  try { _karya = await (await fetch('data/museum-benang-merah.json', { cache: 'no-cache' })).json(); } catch (_) { _karya = { karya: [] }; }
  return _karya;
}
// Buku Puisi Netizen: semua warga ber-KTP boleh menulis (lewat fungsi tulis_puisi, cek KTP + PIN).
const KEY_PUISI_DEMO = 'sv_puisi_' + CONFIG.KOTA_ID;
export async function puisiNetizen(limit = 30) {
  if (DEMO) return JSON.parse(localStorage.getItem(KEY_PUISI_DEMO) || '[]').slice(0, limit);
  return rest(`/rest/v1/puisi?select=id,nama,kecamatan,judul,isi,created_at&order=created_at.desc&limit=${limit}`);
}
export async function tulisPuisi(kode, pin, judul, isi) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (!DEMO) return rest('/rest/v1/rpc/tulis_puisi', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin, p_judul: judul, p_isi: isi }) });
  const w = wargaDemo().find(x => x.kode === kode);
  if (!w) throw new Error('KTP tidak dikenali.');
  const l = JSON.parse(localStorage.getItem(KEY_PUISI_DEMO) || '[]');
  if (l.some(p => p.kode === kode)) throw new Error('Siji KTP mung oleh nulis siji puisi, rek.');
  if (l.length >= 40) throw new Error('Buku Puisi Netizen wis kebak (40 puisi).');
  l.unshift({ id: String(Date.now()), kode, nama: w.nama, kecamatan: w.kecamatan, judul, isi, created_at: new Date().toISOString() });
  localStorage.setItem(KEY_PUISI_DEMO, JSON.stringify(l)); return { ok: true };
}

// ---------- Ubah karakter (gender, kulit, rambut, pakaian, aksesoris) ----------
export async function ubahKarakter(kode, pin, gender, look) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (!DEMO) return rest('/rest/v1/rpc/ubah_karakter', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin, p_gender: gender, p_look: look }) });
  const l = wargaDemo(), w = l.find(x => x.kode === kode);
  if (!w) throw new Error('KTP tidak dikenali.');
  w.look = look; w.gender = gender; localStorage.setItem(KEY_WARGA, JSON.stringify(l)); return { ok: true };
}

// ---------- Piala Delta (adu penalti antar kecamatan, supabase/06-piala.sql)
export async function pialaBagan() {
  if (DEMO) return [];
  return rest('/rest/v1/piala_bagan?select=*&order=id');
}
export async function pialaNendang(kode, pin, arah) {
  kode = (kode || '').trim().toUpperCase(); pin = (pin || '').trim().toUpperCase();
  if (DEMO) throw new Error('Mode demo: latihan wae yo.');
  return rest('/rest/v1/rpc/piala_nendang', { method: 'POST', body: JSON.stringify({ p_kode: kode, p_pin: pin, p_arah: arah }) });
}
