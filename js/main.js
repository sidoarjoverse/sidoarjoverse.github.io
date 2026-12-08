import { createWorld, potretWarga } from './world.js';
import * as D from './data.js';
import { CONFIG } from './config.js';
import { KENDARAAN, kendaraanRumah, slotMenaraKomplek } from './tipe.js';
import { lookFor, drawPortrait } from './avatar.js';
import { bukaMancing } from './mancing.js';
import { bukaPenalti } from './penalti.js';
import { bukaSekolah, PERAN_SEKOLAH } from './sekolah.js';
import { bukaMuseum, bukaBukuPuisi } from './museum.js';
import { bukaKarakter } from './karakter.js';
import { mulaiRamai, KALIMAT, EMOTE, teksChat } from './ramai.js';
import { bukaRumah, tutupRumah } from './rumah.js';
import { pasangPeta } from './peta2d.js';
import { pasangMusik } from './musik.js';
let penghuniMap = null;
// ---------- cuaca: hujan ikut cuaca asli Sidoarjo (Open-Meteo, gratis tanpa key); admin bisa paksa cerah/hujan
const KODE_HUJAN = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);
let hujanAsli = 0;
async function cekCuaca() {
  terapkanCuaca();
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-7.45&longitude=112.72&current=precipitation,rain,weather_code&timezone=Asia%2FJakarta', { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    const c = (await r.json()).current || {};
    const mm = Math.max(+c.rain || 0, +c.precipitation || 0);
    hujanAsli = KODE_HUJAN.has(+c.weather_code) || mm > 0 ? Math.min(1, 0.35 + mm / 3) : 0;
  } catch (_) { /* gagal cek cuaca: biarkan */ }
  terapkanCuaca();
}
function terapkanCuaca() {
  if (!world) return;
  const uji = new URLSearchParams(location.search).get('hujan');
  const mode = (kota && kota.cuaca) || 'asli';
  const k = uji != null ? (+uji || 1) : mode === 'hujan' ? 0.8 : mode === 'cerah' ? 0 : hujanAsli;
  if (Math.abs(world.hujan() - k) > 0.01) world.setHujan(k);
  jamWIB();
}   // null = fitur rumah belum dipasang di database
let ramai = null;

const $ = id => document.getElementById(id);
pasangMusik($('btnMusik'));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const angka = n => new Intl.NumberFormat('id-ID').format(+n || 0);
const rupiah = n => 'Rp' + angka(n);
const KEY_KTP = 'sv_ktpku_' + CONFIG.KOTA_ID;
const KEY_PIN = 'sv_pinku_' + CONFIG.KOTA_ID;

let kota = null, world = null, wargaList = [], saya = null;
let kodeSaya = localStorage.getItem(KEY_KTP) || '';
let pinSaya = localStorage.getItem(KEY_PIN) || '';
let jabatanMap = {};   // kode KTP -> jabatan
let pemiluList = [];

// ---------------------------------------------------------------- tab
function buka(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
  if (view === 'info') { localStorage.setItem('sv_info_seen', infoTerbaru()); document.querySelector('.tab[data-view=info]').classList.remove('dot'); }
  if (view === 'klasemen') renderKlasemen();
  if (view === 'pemilu') renderPemilu();
  if (view !== 'peta') tutupCard();
}
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => buka(t.dataset.view)));

// ---------------------------------------------------------------- header & jam
function jamWIB() {
  const now = new Date();
  const tgl = now.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const jam = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
  $('clock').textContent = `${tgl} · ${jam} WIB`;
  const h = +now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hour12: false }) % 24;
  $('phase').textContent = (h >= 4 && h < 10 ? 'PAGI' : h < 15 && h >= 10 ? 'SIANG' : h >= 15 && h < 18 ? 'SORE' : 'MALAM') + (world && world.hujan && world.hujan() > 0 ? ' · 🌧️ HUJAN' : '');
}

function renderHeader() {
  $('dayBadge').textContent = 'DAY ' + (kota.day ?? 0);
  $('warga').textContent = angka(kota.follower);
  $('wargaUpd').textContent = kota.diperbarui ? 'diperbarui ' + kota.diperbarui : '';
  const items = (kota.berita || []).map(b => `<span>📣 ${esc(b)}</span>`).join('');
  $('ticker').innerHTML = items + items;
  document.title = `${kota.nama || 'SidoarjoVerse'} — ${kota.tagline || ''}`;
}

// ---------------------------------------------------------------- kartu info di peta
function tutupCard() { $('card').hidden = true; world && world.ikuti(null); }
$('cardX').addEventListener('click', tutupCard);

function statusChip(b) {
  const s = b.status || 'selesai';
  const t = s === 'selesai' ? 'Selesai' : s === 'dibangun' ? 'Sedang dibangun' : 'Lahan disiapkan';
  return `<span class="chip ${s}">${t}</span>`;
}

function kartuRumah(b) {
  const p = b.penghuni, mine = p && saya && p.kode === saya.kode;
  const rumahku = saya && penghuniMap && Object.entries(penghuniMap).find(([, x]) => x.kode === saya.kode);
  let tombol = '<button class="btn" id="btnMasuk">🚪 Masuk rumah</button>';
  if (!p && penghuniMap) tombol += saya ? `<button class="btn oren" id="btnTempati">🔑 ${rumahku ? 'Pindah ke rumah ini' : 'Tempati rumah ini'}</button>` : '<button class="btn oren" id="btnBikinKtp">🪪 Bikin KTP dulu</button>';
  return `<div class="lab" style="color:var(--teal2);font-weight:800;font-size:12px">🏘️ RUMAH WARGA</div><h3>${esc(b.nama)}</h3>
    ${p ? `<div class="meta" id="metaPenghuni">${mine ? '⭐ Rumahmu' : `Penghuni: <b>${esc(p.nama)}</b>`}${p.pekerjaan ? ` · ${esc(p.pekerjaan)} · Kec. ${esc(p.kecamatan)}` : ''}</div>` : `<div class="meta">${penghuniMap ? 'Kosong, siap ditempati 🔑' : 'Segera bisa ditempati warga'}</div>`}
    ${b.kawasan ? `<div class="meta">Paket rumah: 2 lantai + ${KENDARAAN[kendaraanRumah(b.id)].label}</div>` : ''}
    <div class="ktp-acts" style="justify-content:flex-start">${tombol}</div><p class="err" id="rumahErr"></p>`;
}
async function tempati(b, tombol) {
  const err = $('rumahErr') || { textContent: '' };
  if (!pinSaya) { err.textContent = 'Rumah hanya bisa ditempati dari HP tempat KTP-mu dibuat.'; if (tombol) tombol.textContent = '⚠️ Buka dari HP pembuat KTP'; return false; }
  try {
    if (tombol) { tombol.disabled = true; tombol.textContent = '⏳ Pindahan…'; }
    await D.tempatiRumah(kodeSaya, pinSaya, b.id);
    await muatPenghuni(true);
    return true;
  } catch (e) { err.textContent = e.message; if (tombol) { tombol.disabled = false; tombol.textContent = '⚠️ ' + e.message; } return false; }
}
async function masukRumah(b) {
  let p = (penghuniMap || {})[b.id] || null;
  if (p && !p.pekerjaan) { try { const d = await D.detailPenghuni(b.id); if (d) p = Object.assign(p, d); } catch (_) {} }
  const mine = p && saya && p.kode === saya.kode;
  const aksi = [];
  if (!p && saya && penghuniMap) aksi.push({ label: '🔑 Tempati rumah ini', kelas: 'oren', onClick: async t => { if (await tempati(b, t)) { tutupRumah(); masukRumah(b); } } });
  if (mine) aksi.push({ label: 'Pindah / tinggalkan', kelas: 'ghost', onClick: async t => {
    if (!confirm('Tinggalkan rumah ini? Rumahnya jadi kosong dan bisa ditempati warga lain.')) return;
    try { t.disabled = true; await D.tinggalkanRumah(kodeSaya, pinSaya); await muatPenghuni(true); tutupRumah(); } catch (e) { t.textContent = '⚠️ ' + e.message; }
  } });
  bukaRumah({ rumah: b, p, aksi });
}
// ---------- APARTEMEN: 1 menara = b.lantai × b.unit unit, unit "apt-A-12-05"; data penghuni diambil saat kartu dibuka
const ukuranApt = b => [Math.max(5, Math.min(40, +b.lantai || 25)), Math.max(1, Math.min(40, +b.unit || 20))];
const nomorUnit = id => { const m = /-(\d{2})-(\d{2})$/.exec(id || ''); return m ? `Lantai ${+m[1]} · Unit ${m[2]}` : id; };
function kartuKomplek(b) {
  const slot = slotMenaraKomplek(b), menara = (kota.bangunan || []).filter(x => x.tipe === 'apartemen' && slot.some(q => Math.hypot(q.x - x.x, q.z - x.z) < 3)).sort((p, q) => String(p.id).localeCompare(q.id));
  const siap = menara.filter(x => x.status === 'selesai');
  return `<div class="lab" style="color:#0fa3b5;font-weight:800;font-size:12px">🏙️ KOMPLEK APARTEMEN</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Komplek mewah gawe warga sing durung oleh omah: gerbang + <b>pos satpam 24 jam</b>, palang otomatis, lan fasum lengkap 🏥 Puskesmas · 🏋️ Gym · 🌳 Taman · 🏛️ Balai Warga · 🏀 Basket · 🏊 Kolam renang.</p>
    <div class="meta">${siap.length} menara siap · ${siap.reduce((a, x) => a + (+x.lantai || 25) * (+x.unit || 20), 0)} unit${menara.length > siap.length ? ` · ${menara.length - siap.length} menara sik dibangun 🚧` : ''}</div>
    <div class="ktp-acts" style="justify-content:flex-start;flex-wrap:wrap">${siap.map(x => `<button class="btn" data-menara="${esc(x.id)}">🏢 ${esc(x.nama)}</button>`).join('')}</div>`;
}
function kartuApartemen(b) {
  const [LT, UN] = ukuranApt(b);
  return `<div class="lab" style="color:#2f6f91;font-weight:800;font-size:12px">🏢 APARTEMEN WARGA</div><h3>${esc(b.nama)}</h3>
    <div class="meta">${LT} lantai × ${UN} unit = <b>${LT * UN} unit</b> · gratis gawe warga sing durung oleh omah 🔑</div>
    <div id="aptIsi"><div class="meta">⏳ Ngecek unit kosong…</div></div><p class="err" id="rumahErr"></p>`;
}
async function isiApartemen(b, lantaiPilih) {
  const box = $('aptIsi'); if (!box) return;
  const [LT, UN] = ukuranApt(b);
  let isi; try { isi = await D.unitApartemen(b.id); } catch (e) { box.innerHTML = `<div class="meta">⚠️ ${esc(e.message)}</div>`; return; }
  if (!$('aptIsi') || $('aptIsi') !== box) return;
  if (!isi) { box.innerHTML = '<div class="meta">🚧 Apartemen sik disiapno, sedhela maneh iso ditempati.</div>'; return; }
  const kodeKu = saya && saya.kode;
  const unitku = kodeKu && Object.entries(penghuniMap || {}).find(([id, x]) => x.kode === kodeKu && id.startsWith(b.id + '-'));
  const omahLiyane = kodeKu && !unitku && Object.entries(penghuniMap || {}).find(([, x]) => x.kode === kodeKu);
  if (unitku) isi[unitku[0]] = Object.assign({}, isi[unitku[0]], unitku[1]);
  const terisi = Object.keys(isi).length, pct = Math.round(terisi / (LT * UN) * 100);
  const kosongLt = lt => { let n = 0; for (let u = 1; u <= UN; u++) if (!isi[D.idUnit(b.id, lt, u)]) n++; return n; };
  if (!lantaiPilih) { lantaiPilih = unitku ? +unitku[0].split('-').slice(-2)[0] : 0; if (!lantaiPilih) for (let lt = 1; lt <= LT && !lantaiPilih; lt++) if (kosongLt(lt)) lantaiPilih = lt; lantaiPilih ||= 1; }
  let h = `<div class="bar"><i style="width:${pct}%"></i></div><div class="meta">Terisi <b>${terisi}</b> / ${LT * UN} unit (${pct}%)</div>`;
  if (unitku) h += `<div class="meta" style="margin-top:6px">⭐ Unitmu: <b>${nomorUnit(unitku[0])}</b></div><div class="ktp-acts" style="justify-content:flex-start"><button class="btn oren" data-unit="${unitku[0]}">🚪 Masuk unitku</button></div>`;
  else if (!saya) h += '<div class="ktp-acts" style="justify-content:flex-start"><button class="btn oren" id="btnBikinKtp">🪪 Bikin KTP dulu, terus pilih unit</button></div>';
  else h += `<div class="meta" style="margin-top:6px">👇 Pilih lantai, terus klik unit sing <b>🔑 kosong</b>${omahLiyane ? ' (rumahmu sing lawas otomatis ditinggal)' : ''}</div>`;
  h += '<div style="display:flex;gap:4px;overflow-x:auto;padding:6px 0 4px">';
  for (let lt = 1; lt <= LT; lt++) { const k = kosongLt(lt); h += `<button type="button" data-lt="${lt}" style="flex:0 0 auto;min-width:44px;padding:4px 6px;border-radius:10px;border:2px solid ${lt === lantaiPilih ? '#2f6f91' : '#0001'};background:${lt === lantaiPilih ? '#2f6f91' : k ? '#fff' : '#eee'};color:${lt === lantaiPilih ? '#fff' : '#223'};font:700 12px system-ui;line-height:1.15">Lt ${lt}<br><small style="font-weight:600;opacity:.8">${k ? k + ' 🔑' : 'penuh'}</small></button>`; }
  h += `</div><div class="meta"><b>Lantai ${lantaiPilih}</b></div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:4px">`;
  for (let u = 1; u <= UN; u++) {
    const id = D.idUnit(b.id, lantaiPilih, u), x = isi[id], mine = unitku && unitku[0] === id;
    h += `<button type="button" data-unit="${id}" title="${x ? esc(x.nama) : 'Unit kosong'}" style="padding:5px 2px;border-radius:9px;border:1px solid #0002;background:${mine ? '#ffd166' : x ? '#dfe9f1' : '#e8f6ec'};font:600 11px system-ui;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:pointer">${String(u).padStart(2, '0')}<br>${mine ? '⭐ Unitmu' : x ? '👤 ' + esc(String(x.nama).split(' ')[0]) : '🔑 kosong'}</button>`;
  }
  box.innerHTML = h + '</div>';
  box.querySelectorAll('[data-lt]').forEach(el => el.onclick = () => isiApartemen(b, +el.dataset.lt));
  { const sel = box.querySelector(`[data-lt="${lantaiPilih}"]`); if (sel) sel.parentElement.scrollLeft = sel.offsetLeft - sel.parentElement.offsetLeft - 60; }
  const bk = $('btnBikinKtp'); if (bk) bk.onclick = () => buka('ktp');
  box.querySelectorAll('[data-unit]').forEach(el => el.onclick = async () => {
    const id = el.dataset.unit, x = isi[id];
    if (x) return masukUnit(b, id, x);
    if (!saya) return buka('ktp');
    if (!confirm(`Tempati ${nomorUnit(id)} nang ${b.nama}?${omahLiyane ? '\nRumahmu sing lawas bakal ditinggal.' : ''}`)) return;
    const err = $('rumahErr') || { textContent: '' };
    if (!pinSaya) { err.textContent = 'Unit hanya bisa ditempati dari HP tempat KTP-mu dibuat.'; return; }
    try { el.disabled = true; el.textContent = '⏳'; await D.tempatiUnit(kodeSaya, pinSaya, id); await muatPenghuni(true); isiApartemen(b, lantaiPilih); }
    catch (e) { err.textContent = '⚠️ ' + e.message; el.disabled = false; isiApartemen(b, lantaiPilih); }
  });
}
async function masukUnit(b, id, x) {
  let p = Object.assign({}, x);
  if (!p.pekerjaan) { try { const d = await D.detailPenghuni(id); if (d) Object.assign(p, d); } catch (_) {} }
  p.pekerjaan ||= 'Warga'; p.kecamatan ||= '-';
  const mine = saya && p.kode === saya.kode, aksi = [];
  if (mine) aksi.push({ label: 'Tinggalkan unit', kelas: 'ghost', onClick: async t => {
    if (!confirm('Tinggalkan unit iki? Unite dadi kosong lan iso ditempati warga liyane.')) return;
    try { t.disabled = true; await D.tinggalkanRumah(kodeSaya, pinSaya); await muatPenghuni(true); tutupRumah(); isiApartemen(b); } catch (e) { t.textContent = '⚠️ ' + e.message; }
  } });
  bukaRumah({ rumah: { id, nama: `${b.nama} · ${nomorUnit(id)}` }, p, aksi });
}
async function muatPenghuni(paksa) {
  if (!world || !(kota.bangunan || []).some(b => b.huni || b.tipe === 'apartemen')) return;
  try { const m = await D.penghuni(kodeSaya, paksa); const sk = JSON.stringify(m); if (paksa || sk !== muatPenghuni.sidik) { muatPenghuni.sidik = sk; penghuniMap = m; world.setPenghuni(m || {}, kodeSaya); } } catch (e) { console.warn('penghuni', e); }
}
// toko mitra: tombol Google Maps toko asli + chat WhatsApp (data ikut kota JSON, tanpa kuota Supabase tambahan)
const linkMaps = u => /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)\//i.test(String(u || '').trim()) ? String(u).trim() : '';
const linkWa = (n, nama) => { let d = String(n || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); return d.length >= 9 ? `https://wa.me/${d}?text=${encodeURIComponent(`Halo ${nama}, aku ndelok tokomu nang SidoarjoVerse 👋`)}` : ''; };
function kartuToko(b) {
  const m = linkMaps(b.maps), w = linkWa(b.wa, b.nama);
  return `${b.mitra ? '<div class="lab" style="color:var(--teal2);font-weight:800;font-size:12px">🤝 MITRA SIDOARJOVERSE</div>' : ''}<h3>🏪 ${esc(b.nama)}</h3>
    ${b.ket ? `<p style="white-space:pre-line;font-size:15px;line-height:1.5">${esc(b.ket)}</p>` : ''}
    <div class="ktp-acts" style="justify-content:flex-start;flex-wrap:wrap">
      ${m ? `<a class="btn" href="${esc(m)}" target="_blank" rel="noopener">📍 Lokasi asli (Google Maps)</a>` : ''}
      ${w ? `<a class="btn oren" href="${esc(w)}" target="_blank" rel="noopener">💬 Chat WhatsApp</a>` : ''}
    </div>`;
}
function kartuBangunan(b) {
  if (b.tipe === 'toko' && b.status === 'selesai') return kartuToko(b);
  if (/^sekolah/.test(b.tipe) && b.status === 'selesai') {
    const peran = saya && PERAN_SEKOLAH[saya.pekerjaan];
    return `<div class="lab" style="color:var(--teal2);font-weight:800;font-size:12px">🏫 SEKOLAH</div><h3>${esc(b.nama)}</h3>
    ${b.ket ? `<p style="white-space:pre-line;font-size:15px;line-height:1.5">${esc(b.ket)}</p>` : ''}
    <div class="meta">👩‍🏫 Guru mlebu dadi guru · 🎒 Pelajar, Mahasiswa, Santri mlebu dadi murid</div>
    <div class="ktp-acts" style="justify-content:flex-start">${peran ? `<button class="btn oren" id="btnSekolah">🏫 Mlebu sekolah (${peran})</button>` : saya ? '<span class="meta">🔒 Khusus guru & pelajar (pekerjaan nang KTP-mu)</span>' : '<button class="btn oren" id="btnBikinKtp">🪪 Bikin KTP dulu</button>'}</div>`;
  }
  if (b.tipe === 'museum' && b.status === 'selesai') return `<div class="lab" style="color:#c8321f;font-weight:800;font-size:12px">🧶 MITRA PERTAMA SIDOARJOVERSE</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5"><b>Penerbit Benang Merah</b> · teman perjalanan naskahmu ✍️ Nang njero onok galeri: puisi, surat lan tulisan eksklusif para penyawer 🖋️</p>
    <div class="meta">📖 Nang ngarep onok tugu <b>Buku Puisi Netizen</b>: sopo ae sing duwe KTP oleh nulis puisi!</div>
    <div class="ktp-acts" style="justify-content:flex-start"><button class="btn oren" id="btnMuseum">🖋️ Mlebu galeri</button><button class="btn" id="btnBukuPuisi">📖 Buku Puisi Netizen</button></div>`;
  if (b.tipe === 'stadion' && b.status === 'selesai') return `<div class="lab" style="color:#1f6fb2;font-weight:800;font-size:12px">⚽ GOR · PIALA DELTA</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Stadion kebanggaan Kota Delta! Kene panggonane <b>Piala Delta</b>: lomba adu penalti antar kecamatan 🏆</p>
    ${b.ket ? `<div class="meta">${esc(b.ket)}</div>` : ''}
    <div class="ktp-acts" style="justify-content:flex-start"><button class="btn oren" id="btnPenalti">⚽ Adu Penalti</button></div>`;
  if (b.tipe === 'tamanpenghargaan' && b.status === 'selesai') return `<div class="lab" style="color:#2f7d5b;font-weight:800;font-size:12px">🙏 TAMAN PENGHARGAAN</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Panggonan tugu lan wit gawe <b>warga baik sing nyawer</b>. Saben sawer, jenengmu ngadeg nang kene selawase 💛</p>
    <div class="meta">💸 saweria.co/sidoarjoverse</div>`;
  if (b.tipe === 'baliho' && b.status === 'selesai') return `<div class="lab" style="color:#c8321f;font-weight:800;font-size:12px">🪧 BALIHO · MITRA SIDOARJOVERSE</div><h3>${esc(b.nama)}</h3>
    ${b.gambar ? `<img src="${esc(b.gambar)}" alt="${esc(b.nama)}" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px;margin:6px 0">` : ''}
    ${b.ket ? `<p style="white-space:pre-line;font-size:15px;line-height:1.5">${esc(b.ket)}</p>` : ''}
    ${/^https:\/\//.test(b.link || '') ? `<div class="ktp-acts" style="justify-content:flex-start"><a class="btn oren" href="${esc(b.link)}" target="_blank" rel="noopener sponsored">${esc(b.tombol || '📲 Kunjungi')}</a></div>` : ''}`;
  if (b.tipe === 'festivalmitra' && b.status === 'selesai') return `<div class="lab" style="color:#f28c28;font-weight:800;font-size:12px">🎪 FESTIVAL MITRA</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Lahan festival gawe toko-toko mitra SidoarjoVerse: <b>18 kios</b> + panggung. Tokomu iso mejeng nang kene, warga sak kota iso mampir 🛍️</p>
    <div class="meta">📩 Pengen buka kios? DM Instagram <b>@sidoarjoverse</b></div>`;
  if (b.tipe === 'alunalunsda' && b.status === 'selesai') return `<div class="lab" style="color:#c44536;font-weight:800;font-size:12px">🏛️ ALUN-ALUN SIDOARJO</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Jantunge kota! Nang tengah ngadeg <b>Monumen Jayandaru</b> 🦐🐟 (udang karo bandeng, lambang Kota Delta), diubengi Masjid Agung, Pendopo Delta Wibawa, beringin kembar, air mancur, lan PKL sing rame.</p>
    <div class="meta">❓ Dibangun teko sumbangan <b>Rp1.000.000.000</b> teko akun misterius. Sopo yo sing nyumbang?</div>
    ${b.ket ? `<p style="white-space:pre-line">${esc(b.ket)}</p>` : ''}`;
  if (b.tipe === 'pembangun' && b.status === 'selesai') return `<div class="lab" style="color:#f28c28;font-weight:800;font-size:12px">🏗️ KANTOR PEMBANGUN KOTA</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Kenalno, iki <b>Cak Deny</b> 👷, wong sing mbangun SidoarjoVerse teko nol: saben komen, saben usulan, saben bata nang kota iki digarap teko kene 🧱</p>
    <div class="meta">👀 Bocoran fitur anyar, voting bangunan sak teruse, lan behind the scenes mbangun kota: kabeh nang Instagram-e Cak Deny.</div>
    <div class="ktp-acts" style="justify-content:flex-start"><a class="btn oren" href="https://www.instagram.com/denypm.id/" target="_blank" rel="noopener">📸 Kenalan karo @denypm.id</a></div>`;
  if (b.tipe === 'pemancingan' && b.status === 'selesai') return `<div class="lab" style="color:var(--teal2);font-weight:800;font-size:12px">🎣 PEMANCINGAN PUSAT · RESMI</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Pemancingan resmi SidoarjoVerse! Kolam utama, kolam harian, dermaga, saung, lan warung iwak bakar. Oleh iwak reno-reno: bandeng, lele, gurami, koi emas... sopo ngerti oleh <b>hiu</b> 😱</p>
    <div class="ktp-acts" style="justify-content:flex-start"><button class="btn oren" id="btnMancing">🎣 Mancing saiki</button></div>`;
  if (b.tipe === 'kolampancing' && b.status === 'selesai') return `<div class="lab" style="color:var(--teal2);font-weight:800;font-size:12px">🎣 KOLAM PANCING</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5">Mancing gratis! Oleh iwak reno-reno: bandeng, lele, gurami, koi emas... sopo ngerti oleh <b>hiu</b> 😱</p>
    <div class="ktp-acts" style="justify-content:flex-start"><button class="btn oren" id="btnMancing">🎣 Mancing saiki</button></div>`;
  if (b.tipe === 'apartemen' && b.status === 'selesai') return kartuApartemen(b);
  if (b.tipe === 'komplekapt' && b.status === 'selesai') return kartuKomplek(b);
  if (b.tipe === 'tugudarjo' && b.status === 'selesai') return `<div class="lab" style="color:#b8860b;font-weight:800;font-size:12px">🗿 TUGU CAK DARJO</div><h3>${esc(b.nama)}</h3>
    <p style="font-size:15px;line-height:1.5"><b>Cak Darjo</b> · ${esc(b.ket || 'Pencipta Sidoarjo Digital No. 1')} 👋 Wong sing pertama kali nyambut warga anyar nang SidoarjoVerse. Kutha iki dibangun teko komen-komen kalian, rek!</p>
    <div class="meta">📸 Foto nang ngarep tugu, upload, terus tag <b>@sidoarjoverse</b></div>`;
  if (b.huni && b.status === 'selesai') return kartuRumah(b);
  if (b.papan) return `<div class="lab" style="color:var(--teal2);font-weight:800;font-size:12px">📌 PAPAN PENGUMUMAN</div><h3>${esc(b.nama)}</h3><p style="white-space:pre-line;font-size:15px;line-height:1.5">${esc(b.ket)}</p>`;
  const p = b.status === 'selesai' ? 100 : (+b.progres || 0);
  return `<h3>${esc(b.nama)}</h3>${statusChip(b)}
    ${b.status !== 'lahan' ? `<div class="bar"><i style="width:${p}%"></i></div><div class="meta">Progres ${p}%</div>` : ''}
    ${b.day ? `<div class="meta">📅 Dibangun DAY ${esc(b.day)}</div>` : ''}
    ${b.usulan ? `<div class="meta">💬 ${esc(b.usulan)}</div>` : ''}
    ${b.ket ? `<p>${esc(b.ket)}</p>` : ''}
    ${b.status === 'lahan' ? '<p class="meta">Mau dibangun apa di sini? Komen usulanmu di postingan terbaru!</p>' : ''}`;
}

function bicaraMaskot() {
  const m = kota.maskot || {};
  const mk = world.maskot();
  const slot = mk && mk.slot;
  if (slot && slot.ket && Math.random() < 0.5) return slot.ket;
  const k = m.kalimat || ['Halo!'];
  return k[Math.floor(Math.random() * k.length)];
}

function onPick(p, obj) {
  if (!p) { tutupCard(); return; }
  let html = '';
  if (p.jenis === 'bangunan') html = kartuBangunan(p.data);
  else if (p.jenis === 'maskot') {
    const m = p.data;
    html = `<h3>★ ${esc(m.nama)}</h3><div class="meta">${esc(m.jabatan || 'Kepala Kota')} SidoarjoVerse</div>
      <div class="bubble">“${esc(bicaraMaskot())}”</div>
      <div class="ktp-acts" style="justify-content:flex-start"><button class="btn ghost" id="btnIkuti">🎥 Ikuti</button></div>`;
  } else if (p.jenis === 'naga') {
    html = `<div class="lab" style="color:#1f8a5b;font-weight:800;font-size:12px">🐉 EASTER EGG · LEGENDA SEGORO WETAN</div><h3>Nogo Segoro</h3>
      <p style="font-size:15px;line-height:1.5">Jarene wong tambak, saben bengi onok sing <b>ngelangi nang segoro wetan</b>… gedhene ngalahno kapal. Selamat, kowe nemokno! 🎉</p>
      <div class="meta">🤫 Ojok kandha-kandha. Screenshot, upload, terus tag <b>@sidoarjoverse</b> + tulis <b>#NogoSegoro</b></div>`;
  } else if (p.jenis === 'warga') {
    const w = p.data;
    const mine = w.kode && w.kode === kodeSaya;
    html = `<div style="display:flex;gap:12px;align-items:center"><canvas id="fotoMini" width="96" height="96" style="width:56px;height:56px;border-radius:10px"></canvas>
      <div><h3>${mine ? '⭐ ' : ''}${esc(w.nama)}</h3>${w.jabatan ? `<span class="chip jab">🎖 ${esc(w.jabatan)}</span>` : ''}<div class="meta">${esc(w.pekerjaan)} · Kec. ${esc(w.kecamatan)}</div></div></div>
      <div class="ktp-acts" style="justify-content:flex-start"><button class="btn ghost" id="btnIkuti">🎥 Ikuti</button>${mine ? '<button class="btn oren" id="btnKtpku">Lihat KTP-ku</button>' : ''}</div>`;
  }
  $('cardBody').innerHTML = html;
  $('card').hidden = false;
  const fm = $('fotoMini');
  if (fm) { try { fm.getContext('2d').drawImage(potretWarga(p.data, 96, '#cfe8ef'), 0, 0, 96, 96); } catch (_) { drawPortrait(fm.getContext('2d'), 0, 0, 96, 96, lookFor(p.data)); } }
  const bi = $('btnIkuti'); if (bi) bi.onclick = () => { world.ikuti(obj); bi.textContent = '🎥 Mengikuti…'; };
  const bk = $('btnKtpku'); if (bk) bk.onclick = () => buka('ktp');
  { const bs = $('btnSekolah'); if (bs) bs.onclick = () => { tutupCard(); bukaSekolah({ sekolah: p.data, saya }); }; const bk2 = $('btnBikinKtp'); if (bk2 && p.data.tipe === 'sekolah') bk2.onclick = () => buka('ktp'); }
  { const bmu = $('btnMuseum'); if (bmu) bmu.onclick = () => { tutupCard(); bukaMuseum({ museum: p.data, saya, pin: pinSaya }); }; const bbp = $('btnBukuPuisi'); if (bbp) bbp.onclick = () => { tutupCard(); bukaBukuPuisi({ saya, pin: pinSaya }); }; }
  { const bmc = $('btnMancing'); if (bmc) bmc.onclick = () => { tutupCard(); bukaMancing({ nama: saya && saya.nama }); }; }
  { const bpn = $('btnPenalti'); if (bpn) bpn.onclick = () => { tutupCard(); bukaPenalti({ saya, pin: pinSaya }); }; }
  if (p.jenis === 'bangunan' && p.data.tipe === 'apartemen' && p.data.status === 'selesai') isiApartemen(p.data);
  document.querySelectorAll('#cardBody [data-menara]').forEach(el => el.onclick = () => { const m = (kota.bangunan || []).find(x => x.id === el.dataset.menara); if (m) { world.fokusBangunan(m.id); onPick({ jenis: 'bangunan', data: m }); } });
  if (p.jenis === 'bangunan' && p.data.huni) {
    const bm = $('btnMasuk'); if (bm) bm.onclick = () => masukRumah(p.data);
    const ph = p.data.penghuni;   // detail penghuni diambil saat kartu dibuka (hemat kuota)
    if (ph && !ph.pekerjaan) D.detailPenghuni(p.data.id).then(d => { if (!d) return; Object.assign(ph, d); const el = $('metaPenghuni'); if (el) el.innerHTML += ` · ${esc(d.pekerjaan)} · Kec. ${esc(d.kecamatan)}`; }).catch(() => {});
    const bt = $('btnTempati'); if (bt) bt.onclick = async () => { if (await tempati(p.data, bt)) onPick({ jenis: 'bangunan', data: p.data }); };
    const bb = $('btnBikinKtp'); if (bb) bb.onclick = () => buka('ktp');
  }
}

// ---------------------------------------------------------------- info & riwayat
function infoTerbaru() { return (kota.info || []).map(i => i.tanggal + i.id).sort().pop() || ''; }

function renderInfo() {
  const list = [...(kota.info || [])].sort((a, b) => (b.pin - a.pin) || String(b.tanggal).localeCompare(a.tanggal));
  $('infoList').innerHTML = list.map(i => `<div class="item ${i.pin ? 'pin' : ''}">
      <div class="lab">${i.pin ? '📌 ' : ''}${esc(i.label || 'Info')}</div><h4>${esc(i.judul)}</h4><p>${esc(i.isi)}</p>
      <div class="tgl">${esc(i.tanggal || '')}</div></div>`).join('') || '<p class="sub">Belum ada pengumuman.</p>';
  const dayN = d => parseFloat(String(d).replace(/[^\d.]/g, '')) || 0;
  const riw = (kota.bangunan || []).filter(b => b.status !== 'lahan' && b.tampil !== false).sort((a, b) => dayN(b.day) - dayN(a.day));
  $('riwayat').innerHTML = riw.map(b => `<div class="riw"><span class="d">${b.day ? 'DAY ' + esc(b.day) : '—'}</span>
      <span class="n">${esc(b.nama)}<small>${b.status === 'dibangun' ? 'Sedang dibangun ' + (+b.progres || 0) + '%' : 'Selesai'}${b.usulan ? ' · ' + esc(b.usulan) : ''}</small></span>
      <button data-id="${esc(b.id)}">Lihat</button></div>`).join('');
  $('riwayat').querySelectorAll('button').forEach(btn => btn.onclick = () => {
    buka('peta');
    world.fokusBangunan(btn.dataset.id);
    const b = kota.bangunan.find(x => x.id === btn.dataset.id);
    if (b) onPick({ jenis: 'bangunan', data: b });
  });
  const seen = localStorage.getItem('sv_info_seen');
  if (infoTerbaru() && seen !== infoTerbaru()) document.querySelector('.tab[data-view=info]').classList.add('dot');
}

// ---------------------------------------------------------------- KTP
function gambarKTP(cv, w) {
  const W = 960, H = 600;
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#e9f6f4'); g.addColorStop(1, '#fdf3e1');
  c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, W, H, 34); c.fill();
  // motif ombak delta
  c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 34); c.clip();
  c.strokeStyle = 'rgba(15,76,92,.07)'; c.lineWidth = 6;
  for (let y = 150; y < H + 40; y += 34) { c.beginPath(); for (let x = -20; x <= W + 20; x += 20) c.lineTo(x, y + Math.sin(x / 40) * 8); c.stroke(); }
  c.fillStyle = '#0f4c5c'; c.fillRect(0, 0, W, 112);
  c.fillStyle = '#f28c28'; c.fillRect(0, 112, W, 10);
  c.restore();
  c.fillStyle = '#ffd166'; c.font = '900 40px system-ui, sans-serif'; c.textBaseline = 'middle';
  c.fillText('KARTU TANDA WARGA', 40, 44);
  c.fillStyle = '#fff'; c.font = '700 24px system-ui, sans-serif';
  c.fillText('SIDOARJOVERSE · KOTA DELTA', 40, 84);
  c.textAlign = 'right'; c.fillStyle = '#ffd166'; c.font = '900 30px system-ui, sans-serif'; c.fillText('★', W - 40, 56); c.textAlign = 'left';
  // foto
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(668, 158, 252, 300, 18); c.fill();
  c.save(); c.beginPath(); c.roundRect(680, 170, 228, 276, 12); c.clip();
  try { const pt = potretWarga(w, 228, '#cfe8ef'); c.drawImage(pt, 680, 170, 228, 276); }
  catch (_) { drawPortrait(c, 680, 170, 228, 276, lookFor(w)); }   // cadangan bila WebGL tidak tersedia
  c.restore();
  // isi
  const baris = [['NO. WARGA', w.kode], ['NAMA', w.nama], ['PEKERJAAN', w.pekerjaan], ['KECAMATAN', w.kecamatan], ['TERDAFTAR', new Date(w.created_at || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })], ['BERLAKU', 'SELAMA FOLLOW']];
  let y = 180;
  for (const [k, v] of baris) {
    c.fillStyle = '#5b7083'; c.font = '700 20px system-ui, sans-serif'; c.fillText(k, 40, y);
    c.fillStyle = '#16324f'; c.font = (k === 'NO. WARGA' ? '900 34px ui-monospace, monospace' : '800 32px system-ui, sans-serif');
    let t = String(v || '-'); while (c.measureText(t).width > 590 && t.length > 3) t = t.slice(0, -2) + '…';
    c.fillText(t, 40, y + 32); y += 68;
  }
  // identitas pemilik di bawah foto
  c.textAlign = 'center'; c.fillStyle = '#16324f';
  let fsN = 34; c.font = `900 ${fsN}px system-ui, sans-serif`;
  while (c.measureText(w.nama).width > 240 && fsN > 18) { fsN -= 2; c.font = `900 ${fsN}px system-ui, sans-serif`; }
  c.fillText(w.nama, 794, 500);
  c.font = '600 18px system-ui, sans-serif'; c.fillStyle = '#5b7083'; c.fillText(`Warga Kec. ${w.kecamatan}`, 794, 534);
  c.textAlign = 'left'; c.font = '600 15px system-ui, sans-serif'; c.fillStyle = '#8796a5';
  c.fillText('Kartu fiksi komunitas SidoarjoVerse · bukan dokumen resmi', 40, H - 28);
}

function renderKTP() {
  const v = $('ktpView');
  if (saya) {
    v.innerHTML = `<h2>KTP-ku</h2><p class="sub">Karaktermu sekarang ikut jalan-jalan di peta ⭐</p>
      <div class="ktp-wrap"><canvas id="ktpCv"></canvas></div>
      <div class="ktp-acts">
        <button class="btn oren" id="kKarakter">🎨 Ubah karakter</button>
        <button class="btn" id="kLihat">📍 Lihat aku di peta</button>
        <button class="btn" id="kSimpan">⬇️ Simpan gambar</button>
        <button class="btn ghost" id="kShare">🔗 Bagikan</button>
      </div>
      ${jabatanMap[saya.kode] ? `<p class="warn">🎖 Kamu menjabat sebagai <b>${esc(jabatanMap[saya.kode])}</b>!</p>` : ''}
      <p class="mini">Nomor wargamu: <b>${esc(saya.kode)}</b> (untuk membuka KTP ini di HP lain).</p>
      <button class="lnk" id="kLupa">Bukan KTP saya / ganti KTP</button>`;
    gambarKTP($('ktpCv'), saya);
    $('kKarakter').onclick = () => bukaKarakter({ saya, pin: pinSaya, onSimpan: ({ gender, look }) => { saya = Object.assign({}, saya, { gender, look }); renderKTP(); sidikWarga = ''; refreshWarga(); } });
    $('kSimpan').onclick = () => { const a = document.createElement('a'); a.download = `KTP-SidoarjoVerse-${saya.nama}.png`; a.href = $('ktpCv').toDataURL('image/png'); a.click(); };
    $('kLihat').onclick = () => {
      buka('peta');
      const c = world.cariWarga(saya.kode);
      if (c) { world.ikuti(c.g); onPick(c.g.userData.pick, c.g); }
    };
    $('kShare').onclick = async () => {
      const teks = `Aku resmi jadi warga SidoarjoVerse dari Kec. ${saya.kecamatan}! 🏙️ Bikin KTP-mu juga:`;
      const url = location.origin + location.pathname;
      try {
        if (navigator.share) await navigator.share({ title: 'SidoarjoVerse', text: teks, url });
        else { await navigator.clipboard.writeText(teks + ' ' + url); $('kShare').textContent = '✅ Link disalin'; }
      } catch (_) {}
    };
    $('kLupa').onclick = () => { if (confirm('Lepas KTP ini dari HP ini? (Data warga tetap ada, buka lagi pakai nomor warga.)')) { localStorage.removeItem(KEY_KTP); localStorage.removeItem(KEY_PIN); kodeSaya = ''; pinSaya = ''; saya = null; renderKTP(); refreshWarga(); } };
    $('ctaKtp').hidden = true;
    $('btnMain').hidden = !world;
    return;
  }
  $('ctaKtp').hidden = false;
  $('btnMain').hidden = true;
  if (world && world.sedangMain()) berhentiMain();
  const pk = (kota.pekerjaan || []).map(p => `<option>${esc(p)}</option>`).join('');
  const kc = (kota.kecamatan || []).map(k => `<option>${esc(k)}</option>`).join('');
  v.innerHTML = `<h2>Bikin KTP Warga</h2><p class="sub">Gratis. Karaktermu akan ikut keliling kota bersama warga lain.</p>
    <form id="fKtp" autocomplete="off">
      <div class="fld"><label for="fNama">Nama panggilan</label><input id="fNama" class="inp" maxlength="20" required placeholder="misal: Rizky"><small>Tampil di peta untuk umum. Jangan pakai nama lengkap.</small></div>
      <div class="fld"><label for="fPek">Pekerjaan versi kota</label><select id="fPek" class="inp">${pk}</select></div>
      <div class="fld"><label>Jenis kelamin</label><div class="seg">
        <label><input type="radio" name="g" value="L" checked><span>Laki-laki</span></label>
        <label><input type="radio" name="g" value="P"><span>Perempuan</span></label>
        <label><input type="radio" name="g" value="-"><span>Rahasia</span></label></div>
        <small>Hanya untuk gambar karaktermu.</small></div>
      <div class="fld"><label for="fKec">Kecamatan</label><select id="fKec" class="inp">${kc}</select><small>Bantu kecamatanmu naik klasemen!</small></div>
      <div class="err" id="fErr"></div>
      <button class="btn oren full" id="fKirim">🪪 Terbitkan KTP</button>
    </form>
    <h3 class="sec">Sudah punya KTP?</h3>
    <div style="display:flex;gap:8px"><input id="fKode" class="inp" placeholder="Nomor warga, mis. SDA-XXXXXX" autocapitalize="characters"><button class="btn" id="fBuka">Buka</button></div>
    <div class="err" id="fErr2"></div>`;
  $('fKtp').onsubmit = async e => {
    e.preventDefault();
    const btn = $('fKirim'); btn.disabled = true; $('fErr').textContent = '';
    try {
      const w = await D.daftarWarga({ nama: $('fNama').value, pekerjaan: $('fPek').value, gender: document.querySelector('input[name=g]:checked').value, kecamatan: $('fKec').value });
      setSaya(w);
    } catch (err) { $('fErr').textContent = err.message; }
    btn.disabled = false;
  };
  $('fBuka').onclick = async () => {
    $('fErr2').textContent = '';
    try {
      const w = await D.cariKode($('fKode').value);
      if (!w) { $('fErr2').textContent = 'Nomor warga tidak ditemukan.'; return; }
      setSaya(w);
    }
    catch (err) { $('fErr2').textContent = err.message; }
  };
}

function setSaya(w) {
  const { pin, ...pub } = w;
  const ganti = kodeSaya !== w.kode;
  saya = pub; kodeSaya = w.kode;
  localStorage.setItem(KEY_KTP, w.kode);
  if (pin) { pinSaya = pin; localStorage.setItem(KEY_PIN, pin); }
  else if (ganti) { pinSaya = ''; localStorage.removeItem(KEY_PIN); }
  renderKTP();
  refreshWarga();
}

let sidikWarga = '';
async function refreshWarga() {
  try { wargaList = await D.wargaTerbaru(CONFIG.MAKS_WARGA_DI_PETA); } catch (e) { console.warn(e); wargaList = []; }
  // pejabat aktif selalu tampil di peta walau bukan KTP terbaru
  let pj = [];
  try { pj = await D.pejabat(); } catch (e) { console.warn(e); }
  jabatanMap = {};
  for (const x of pj) if (x.kode) jabatanMap[x.kode] = x.jabatan;
  const list = [...wargaList];
  const kurang = pj.filter(x => x.warga_id && !list.some(w => w.id === x.warga_id)).map(x => x.warga_id);
  if (kurang.length) { try { list.push(...await D.wargaById(kurang)); } catch (e) { console.warn(e); } }
  if (saya) { const i = list.findIndex(w => w.kode === saya.kode); if (i >= 0) list[i] = Object.assign({}, list[i], saya); else list.unshift(saya); }
  const sidik = JSON.stringify([list.map(w => w.kode + (w.gender || '') + (w.look ? JSON.stringify(w.look) : '')), jabatanMap, kodeSaya]);
  if (sidik !== sidikWarga) { sidikWarga = sidik; world.setWarga(list, kodeSaya, jabatanMap); }
}

// Muat ulang data otomatis tiap 2 menit (hanya saat tab terlihat), tanpa perlu refresh halaman.
let sidikKota = '';
async function segarkan() {
  if (document.hidden || !kota || Date.now() - (segarkan.t || 0) < 90000) return;
  segarkan.t = Date.now();
  try {
    const k = await D.ambilKota();
    const sk = JSON.stringify(k);
    if (sk !== sidikKota) {
      sidikKota = sk; kota = k;
      renderHeader(); renderInfo(); renderDonasi(); renderAkun();
      if (world) { world.setKota(kota); sidikWarga = ''; muatPenghuni.sidik = null; terapkanCuaca(); }
    }
    if (world && Date.now() - (segarkan.tw ??= Date.now()) > 20 * 60e3) { segarkan.tw = Date.now(); await refreshWarga(); await muatPenghuni(); }
    if (document.querySelector('#view-pemilu.active')) renderPemilu();
  } catch (e) { console.warn('segarkan', e); }
}

// ---------------------------------------------------------------- pemilu
const STATUS_PEMILU = { daftar: ['📝 Pendaftaran calon', 'dibangun'], voting: ['🗳️ Voting dibuka', 'selesai'], selesai: ['✅ Selesai', 'lahan'] };
const tglWIB = t => t ? new Date(t).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' WIB' : '';
function sisaWaktu(t) {
  const ms = Date.parse(t) - Date.now();
  if (!(ms > 0)) return '';
  const h = Math.floor(ms / 864e5), j = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
  return h ? `${h} hari ${j} jam` : j ? `${j} jam ${m} menit` : `${m} menit`;
}

async function renderPemilu() {
  const box = $('pemiluList');
  try { pemiluList = await D.daftarPemilu(); }
  catch (e) { console.warn(e); box.innerHTML = '<div class="item"><h4>Pemilu segera hadir</h4><p>Pantau Instagram SidoarjoVerse untuk jadwal pemilihan pertama.</p></div>'; $('pejabatList').innerHTML = ''; return; }
  const aktif = pemiluList.filter(p => p.status !== 'selesai');
  const lalu = pemiluList.filter(p => p.status === 'selesai').slice(0, 10);
  const pilihan = {};
  if (saya && pinSaya) await Promise.all(aktif.filter(p => p.status === 'voting').map(async p => { try { pilihan[p.id] = await D.pilihanku(kodeSaya, pinSaya, p.id); } catch (_) {} }));
  const kartu = (p) => {
    const total = p.kandidat.reduce((a, k) => a + (k.suara || 0), 0);
    const [lbl, cls] = STATUS_PEMILU[p.status] || ['', ''];
    const dipilih = pilihan[p.id];
    const bolehVote = p.status === 'voting' && !dipilih;
    const info = p.status === 'voting'
      ? (p.selesai ? `⏳ Ditutup ${tglWIB(p.selesai)}${sisaWaktu(p.selesai) ? ` (sisa ${sisaWaktu(p.selesai)})` : ''}` : '')
      : p.status === 'daftar' ? (p.mulai ? `🗳️ Voting dibuka ${tglWIB(p.mulai)}` : 'Daftar dengan komen visi-misi di postingan Instagram terbaru!') : '';
    return `<div class="item pemilu ${p.status}">
      <div class="lab"><span class="chip ${cls}">${lbl}</span>${p.kecamatan ? ` · khusus warga Kec. ${esc(p.kecamatan)}` : ''}</div>
      <h4>${esc(p.judul)}</h4>${p.ket ? `<p>${esc(p.ket)}</p>` : ''}${info ? `<div class="meta">${info}</div>` : ''}
      ${p.kandidat.length ? p.kandidat.map(k => {
        const pct = total ? Math.round((k.suara || 0) / total * 100) : 0;
        const menang = p.status === 'selesai' && p.pemenang === k.id;
        return `<div class="kand ${menang ? 'menang' : ''} ${dipilih === k.id ? 'pilihanku' : ''}">
          <canvas width="96" height="96" data-k="${esc(k.id)}"></canvas>
          <div class="kd"><b>${k.nomor}. ${esc(k.nama)}${menang ? ' 🎖' : ''}</b>${k.akun ? `<small>${esc(k.akun)}</small>` : ''}
            ${k.visi ? `<p class="visi">“${esc(k.visi)}”</p>` : ''}
            ${p.status !== 'daftar' ? `<div class="bar"><i style="width:${pct}%"></i></div><small>${angka(k.suara)} suara · ${pct}%</small>` : ''}</div>
          ${bolehVote ? `<button class="btn oren kecilv" data-vote="${esc(k.id)}">Pilih</button>` : dipilih === k.id ? '<span class="chip selesai">✓ Pilihanmu</span>' : ''}
        </div>`;
      }).join('') : '<p class="meta">Kandidat belum diumumkan.</p>'}
      ${p.status === 'voting' && !saya ? '<p class="warn">Bikin KTP dulu untuk ikut memilih (tab KTP). KTP harus dibuat sebelum voting dibuka.</p>' : ''}
      ${p.status === 'voting' && saya && !pinSaya ? '<p class="warn">Voting hanya bisa dari HP tempat KTP-mu dibuat.</p>' : ''}
      <div class="err" data-err="${esc(p.id)}"></div>
    </div>`;
  };
  box.innerHTML = (aktif.length ? aktif.map(kartu).join('') : `<div class="item"><h4>Belum ada pemilihan</h4><p>Pantau Instagram SidoarjoVerse. Pemilihan Ketua RT dibuka saat kota mencapai 1.000 warga!</p></div>`)
    + (lalu.length ? `<h3 class="sec">Riwayat Pemilihan</h3>${lalu.map(kartu).join('')}` : '');
  const semuaK = new Map(pemiluList.flatMap(p => p.kandidat.map(k => [k.id, k])));
  const ws = await D.wargaById([...semuaK.values()].map(k => k.warga_id)).catch(() => []);
  box.querySelectorAll('canvas[data-k]').forEach(cv => {
    const k = semuaK.get(cv.dataset.k); const w = ws.find(x => x.id === k.warga_id);
    drawPortrait(cv.getContext('2d'), 0, 0, 96, 96, lookFor(w || { kode: k.id, nama: k.nama }));
  });
  box.querySelectorAll('[data-vote]').forEach(b => b.onclick = async () => {
    const k = semuaK.get(b.dataset.vote);
    const p = pemiluList.find(x => x.id === k.pemilu_id);
    const err = box.querySelector(`[data-err="${CSS.escape(p.id)}"]`);
    if (!saya) { buka('ktp'); return; }
    if (!pinSaya) { err.textContent = 'Voting hanya bisa dari HP tempat KTP-mu dibuat.'; return; }
    if (!confirm(`Pilih ${k.nomor}. ${k.nama} sebagai ${p.jabatan}? Pilihan tidak bisa diubah.`)) return;
    b.disabled = true;
    try { await D.vote(kodeSaya, pinSaya, k.id); renderPemilu(); }
    catch (e) { err.textContent = e.message; b.disabled = false; }
  });
  // pejabat aktif
  try {
    const pj = await D.pejabat();
    $('pejabatList').innerHTML = pj.length ? pj.map(x => `<div class="hasil"><span style="font-size:22px">🎖</span><div style="flex:1"><b>${esc(x.jabatan)}</b><small>${esc(x.nama)}${x.akun ? ' · ' + esc(x.akun) : ''}</small></div>
      ${x.kode && world && world.cariWarga(x.kode) ? `<button class="btn ghost" style="padding:6px 10px" data-pj="${esc(x.kode)}">Lihat</button>` : ''}</div>`).join('')
      : '<p class="sub">Belum ada pejabat terpilih. Jadilah yang pertama!</p>';
    $('pejabatList').querySelectorAll('[data-pj]').forEach(b => b.onclick = () => { const c = world.cariWarga(b.dataset.pj); if (c) { buka('peta'); world.ikuti(c.g); onPick(c.g.userData.pick, c.g); } });
  } catch (_) {}
  const adaVoting = pemiluList.some(p => p.status === 'voting');
  document.querySelector('.tab[data-view=pemilu]').classList.toggle('dot', adaVoting && !Object.keys(pilihan).length);
}

// ---------------------------------------------------------------- klasemen & cari
async function renderKlasemen() {
  const box = $('klasemen');
  try {
    const rows = await D.klasemen(kota.kecamatan);
    const max = Math.max(1, ...rows.map(r => r.total));
    box.innerHTML = rows.map((r, i) => `<div class="klas ${i === 0 && r.total ? 'top1' : ''} ${saya && saya.kecamatan === r.kecamatan ? 'saya' : ''}">
        <span class="no">${i === 0 && r.total ? '🏆' : i + 1}</span>
        <span class="nm"><b>Kec. ${esc(r.kecamatan)}</b><small>${angka(r.total)} warga · +${angka(r.minggu_ini)} minggu ini</small>
        <div class="bar"><i style="width:${(r.total / max) * 100}%"></i></div></span></div>`).join('');
  } catch (e) { box.innerHTML = `<p class="err">Gagal memuat klasemen: ${esc(e.message)}</p>`; }
}

let tCari;
$('cariNama').addEventListener('input', () => {
  clearTimeout(tCari);
  tCari = setTimeout(async () => {
    const q = $('cariNama').value;
    const box = $('hasilCari');
    if (q.trim().length < 2) { box.innerHTML = ''; return; }
    try {
      const rows = await D.cariNama(q);
      box.innerHTML = rows.length ? rows.map((w, i) => `<div class="hasil"><canvas width="76" height="76" data-i="${i}"></canvas>
        <div style="flex:1"><b>${esc(w.nama)}</b><small>${esc(w.pekerjaan)} · Kec. ${esc(w.kecamatan)}</small></div>
        ${world.cariWarga(w.kode) ? `<button class="btn ghost" data-k="${esc(w.kode)}" style="padding:6px 10px">Lihat</button>` : ''}</div>`).join('') : '<p class="sub">Tidak ada warga dengan nama itu.</p>';
      box.querySelectorAll('canvas').forEach(cv => drawPortrait(cv.getContext('2d'), 0, 0, 76, 76, lookFor(rows[+cv.dataset.i])));
      box.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => { const c = world.cariWarga(b.dataset.k); if (c) { buka('peta'); world.ikuti(c.g); onPick(c.g.userData.pick, c.g); } });
    } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  }, 300);
});

// ---------------------------------------------------------------- donasi & akun
function renderDonasi() {
  $('donasi').innerHTML = (kota.donasi || []).map(d => {
    const p = Math.min(100, Math.round((+d.terkumpul || 0) / Math.max(1, +d.target || 1) * 100));
    return `<div class="item don"><div class="lab">💝 Donasi</div><h4>${esc(d.judul)}</h4><p>${esc(d.ket)}</p>
      <div class="bar"><i style="width:${p}%"></i></div>
      <div class="angka"><span>Terkumpul <b>${rupiah(d.terkumpul)}</b></span><span>${p}% dari ${rupiah(d.target)}</span></div>
      ${d.link ? `<a class="btn oren full" href="${esc(d.link)}" target="_blank" rel="noopener">${esc(d.tombol || 'Donasi')}</a>` : ''}</div>`;
  }).join('') || '<p class="sub">Belum ada program donasi.</p>';
}

function renderAkun() {
  const ik = { instagram: ['📸', 'Instagram'], tiktok: ['🎵', 'TikTok'], youtube: ['▶️', 'YouTube'], facebook: ['👍', 'Facebook'] };
  $('akun').innerHTML = Object.entries(kota.akun || {}).filter(([, u]) => u).map(([k, u]) =>
    `<a href="${esc(u)}" target="_blank" rel="noopener"><span>${(ik[k] || ['🔗'])[0]}</span>${esc((ik[k] || [k, k])[1])}</a>`).join('');
  $('modeInfo').textContent = D.DEMO ? 'Mode demo: data KTP hanya tersimpan di browser ini. Sambungkan Supabase agar online.' : '';
}

// ---------------------------------------------------------------- peta controls
$('zin').onclick = () => world.zoom(0.75);
$('zout').onclick = () => world.zoom(1.33);
$('cariCak').onclick = () => { const m = world.maskot(); if (m) { world.ikuti(m.g); onPick(m.g.userData.pick, m.g); } };
$('ctaKtp').onclick = () => buka('ktp');
$('map').addEventListener('pointerdown', () => { if (!world || world.sedangMain()) return; world.ikuti(null); const b = $('btnIkuti'); if (b) b.textContent = '🎥 Ikuti'; });

// ---------------------------------------------------------------- mode jalan-jalan
let dekatB = null;
function onDekat(b) {
  dekatB = b;
  const el = $('dekat');
  if (!b) { el.hidden = true; return; }
  el.innerHTML = /^sekolah/.test(b.tipe) && saya && PERAN_SEKOLAH[saya.pekerjaan] ? `🏫 Mlebu ${esc(b.nama)}<small>Ketuk gawe mlebu kelas</small>` : b.tipe === 'museum' ? `🧶 Mlebu ${esc(b.nama)}<small>Ketuk gawe ndelok galeri karya</small>`: b.tipe === 'pembangun' ? `🏗️ ${esc(b.nama)}<small>Ketuk gawe kenalan karo sing mbangun kota</small>` : (b.tipe === 'kolampancing' || b.tipe === 'pemancingan') ? `🎣 Mancing nang ${esc(b.nama)}<small>Ketuk gawe mancing!</small>` : b.tipe === 'stadion' ? `⚽ Adu Penalti nang ${esc(b.nama)}<small>Ketuk gawe nendang!</small>` : `📍 ${esc(b.nama)}<small>Ketuk untuk lihat info</small>`;
  el.hidden = false;
}
$('dekat').onclick = () => { if (!dekatB) return; if (dekatB.tipe === 'museum') bukaMuseum({ museum: dekatB, saya, pin: pinSaya }); else if (dekatB.tipe === 'kolampancing' || dekatB.tipe === 'pemancingan') bukaMancing({ nama: saya && saya.nama }); else if (dekatB.tipe === 'stadion') bukaPenalti({ saya, pin: pinSaya }); else if (/^sekolah/.test(dekatB.tipe) && saya && PERAN_SEKOLAH[saya.pekerjaan]) bukaSekolah({ sekolah: dekatB, saya }); else onPick({ jenis: 'bangunan', data: dekatB }); };

// PERINGATAN HUTAN LARANGAN: muncul pas karaktermu nyedhaki makhluk nang pinggir hutan
const MAKHLUK_INFO = {
  pocong: ['👻', 'POCONG', 'Lompat-lompat nang mburi grumbul…'],
  kuntilanak: ['👻', 'KUNTILANAK', 'Hihihihi… krungu ora?'],
  tengkorak: ['💀', 'TENGKORAK', 'Balunge kluthak-kluthuk mlaku dhewe!'],
  macan: ['🐅', 'MACAN', 'Grrrr… ojok cedhak-cedhak!'],
  serigala: ['🐺', 'SERIGALA', 'Auuuu… dheweke luwe!'],
  ula: ['🐍', 'ULA GEDHE', 'Sssss… awas dicokot!'],
};
function peringatanMakhluk(jenis) {
  const [ikon, jeneng, kalimat] = MAKHLUK_INFO[jenis] || ['⚠️', 'MAKHLUK ANEH', 'Onok sing ngintip…'];
  let el = $('awasHutan');
  if (!el) { el = document.createElement('div'); el.id = 'awasHutan'; el.className = 'awas-hutan'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
  el.innerHTML = `<div class="ah-ikon">${ikon}</div><div><b>⚠️ AWAS! Onok ${jeneng}!</b><span>${kalimat}</span><small>Kowe wis nang pinggir HUTAN LARANGAN. Ojok mlebu, rek! 🏃</small></div>`;
  el.classList.remove('metu'); void el.offsetWidth; el.classList.add('metu');
  if (navigator.vibrate) try { navigator.vibrate([120, 60, 120]); } catch (_) {}
  clearTimeout(peringatanMakhluk.t); peringatanMakhluk.t = setTimeout(() => el.classList.remove('metu'), 4200);
}
async function mulaiMain() {
  if (!saya || !world) { buka('ktp'); return; }
  const KEY_MUDUN = 'sv_wismudun_' + CONFIG.KOTA_ID, pertama = !localStorage.getItem(KEY_MUDUN);   // Plaza Kedatangan mung pertama kali
  let ok = world.mulaiMain(saya.kode, pertama);
  if (!ok) { sidikWarga = ''; await refreshWarga(); ok = world.mulaiMain(saya.kode, pertama); }
  if (ok) localStorage.setItem(KEY_MUDUN, '1');
  if (!ok) { alert('Karaktermu belum muncul di peta. Coba lagi sebentar.'); return; }
  tutupCard();
  document.body.classList.add('bermain');
  $('mainUI').hidden = false;
  $('mainHint').classList.remove('hide');
  setTimeout(() => $('mainHint').classList.add('hide'), 5000);
}
function berhentiMain() {
  if (ramai) ramai.pamit();
  $('chatPal').hidden = true;
  world.selesaiMain();
  { const b = $('motorBtn'); b.classList.remove('aktif'); b.textContent = '🛵'; }
  document.body.classList.remove('bermain');
  $('mainUI').hidden = true;
  onDekat(null);
  lepasJoy();
}
$('btnMain').onclick = mulaiMain;
// sapa warga lain: kalimat template & emote (tanpa chat bebas, aman untuk semua umur)
$('chatBtn').onclick = () => {
  const p = $('chatPal');
  if (p.hidden) p.innerHTML = '<small>Sapa warga yang online:</small>' + KALIMAT.map((_, i) => `<button type="button" data-i="${i}">${esc(teksChat(i, saya))}</button>`).join('')
    + EMOTE.map((e, k) => `<button type="button" class="emo" data-i="${100 + k}">${e}</button>`).join('');
  p.hidden = !p.hidden;
};
$('chatPal').onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; if (ramai) ramai.chat(+b.dataset.i); else world.gelembung(null, teksChat(+b.dataset.i, saya)); $('chatPal').hidden = true; };
$('mainStop').onclick = berhentiMain;
// numpak motor (mode Jalan-jalan): tombol 🛵 ganti numpak / mudun
$('motorBtn').onclick = () => {
  const on = !world.sedangNumpak(); world.numpakMotor(on);
  const b = $('motorBtn'); b.classList.toggle('aktif', world.sedangNumpak()); b.textContent = world.sedangNumpak() ? '🚶' : '🛵';
  b.setAttribute('aria-label', world.sedangNumpak() ? 'Mudun teko motor' : 'Numpak motor');
};

// joystick layar sentuh
const joy = $('joy'), knob = $('knob');
let joyId = null;
function aturJoy(e) {
  const r = joy.getBoundingClientRect(), R = r.width / 2;
  let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
  const l = Math.hypot(dx, dy), max = R - 10;
  if (l > max) { dx = dx / l * max; dy = dy / l * max; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  world.gerak(dx / max, dy / max);
}
function lepasJoy() { joyId = null; knob.style.transform = ''; world && world.gerak(0, 0); }
joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); aturJoy(e); e.preventDefault(); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) aturJoy(e); });
joy.addEventListener('pointerup', lepasJoy);
joy.addEventListener('pointercancel', lepasJoy);

// keyboard (laptop): WASD / panah
const tekan = new Set();
const ARAH = { w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] };
function aturKey() {
  let x = 0, y = 0;
  for (const k of tekan) { x += ARAH[k][0]; y += ARAH[k][1]; }
  const l = Math.hypot(x, y) || 1;
  world.gerak(x / l, y / l);
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!world || !world.sedangMain() || !ARAH[k] || /input|textarea|select/i.test(document.activeElement.tagName)) return;
  e.preventDefault(); tekan.add(k); aturKey();
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (tekan.delete(k) && world) aturKey(); });
addEventListener('blur', () => { tekan.clear(); world && world.gerak(0, 0); });
setTimeout(() => $('hint').classList.add('hide'), 7000);

// ---------------------------------------------------------------- mulai
// petunjuk arah ke toko mitra terdekat (muncul saat sudah dekat), ketuk = terbang ke toko
function pasangArah() {
  const el = document.createElement('button'); el.type = 'button'; el.className = 'arah-toko'; el.hidden = true;
  (document.getElementById('view-peta') || document.body).appendChild(el);
  let tujuan = null;
  el.onclick = () => { if (!tujuan) return; world.fokusKe(+tujuan.x, +tujuan.z); const b = tujuan; setTimeout(() => onPick({ jenis: 'bangunan', data: b }), 900); };
  setInterval(() => {
    if (!world || !kota) return;
    const toko = (kota.bangunan || []).filter(b => b.tipe === 'toko' && b.tampil !== false && b.status === 'selesai');
    const p = world.posisiSaya(); let best = null, bd = 1e9;
    for (const b of toko) { const d = Math.hypot(+b.x - p.x, +b.z - p.z); if (d < bd) { bd = d; best = b; } }
    if (!best || bd > 120 || bd < 6) { el.hidden = true; tujuan = null; return; }
    tujuan = best;
    const rel = Math.atan2(+best.x - p.x, +best.z - p.z) - p.ry, m = bd * 20;
    el.innerHTML = `<i style="transform:rotate(${(-rel * 180 / Math.PI).toFixed(0)}deg)">⬆</i><span>🏪 ${esc(best.nama)}<small>${m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m / 10) * 10 + ' m'}</small></span>`;
    el.hidden = false;
  }, 400);
}

async function mulai() {
  jamWIB(); setInterval(jamWIB, 15000);
  try {
    kota = await D.ambilKota();
  } catch (e) {
    $('loading').innerHTML = `Gagal memuat data kota.<br><small>${esc(e.message)}</small>`;
    return;
  }
  if (D.OFFLINE.kota) kota.berita = ['⚠️ Server lagi perbaikan: gawe KTP & tempati omah sementara durung iso. Peta tetap iso dijelajahi, rek!', ...(kota.berita || [])];
  renderHeader();
  try {
    world = createWorld($('map'), { onPick, onDekat, onMakhluk: peringatanMakhluk });
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.svWorld = world; // untuk pengujian lokal
    world.setKota(kota);
    pasangPeta({ world, rumahSaya: () => { const r = saya && penghuniMap && Object.entries(penghuniMap).find(([, x]) => x.kode === saya.kode); return r ? world.posisiBangunan(r[0]) : null; } });
  } catch (e) {
    console.error(e);
    $('loading').innerHTML = 'Browser ini belum mendukung peta 3D (WebGL).<br><small>Menu lain tetap bisa dipakai.</small>';
  }
  sidikKota = JSON.stringify(kota);
  if (kodeSaya) { let cekOk = false; try { saya = await D.cariKode(kodeSaya); cekOk = true; } catch (_) {} if (!saya && cekOk) {   // KTP hanya dihapus dari HP kalau server JELAS bilang tidak ada (bukan karena server mati)
    localStorage.removeItem(KEY_KTP); localStorage.removeItem(KEY_PIN); kodeSaya = ''; pinSaya = ''; } }
  if (world) { await refreshWarga(); $('loading').classList.add('done'); }
  // KTP lama (dibuat sebelum ada PIN): ambil PIN-nya sekali dari HP ini
  if (saya && !pinSaya) { const pin = await D.klaimPin(kodeSaya); if (pin) { pinSaya = pin; localStorage.setItem(KEY_PIN, pin); } }
  await muatPenghuni(true);
  cekCuaca(); setInterval(cekCuaca, 15 * 60 * 1000);
  // Mode Ramai (warga online lewat Supabase Realtime) DIMATIKAN: penyedot kuota terbesar. Sapa 💬 tetap jalan (hanya di HP sendiri).
  if (false && world && !D.DEMO) ramai = mulaiRamai({ world, saya: () => saya, onJumlah: n => { const el = $('online'); el.hidden = n < 1; el.textContent = `🟢 ${n} warga online`; } });
  renderInfo(); renderKTP(); renderDonasi(); renderAkun();
  renderPemilu();
  if (world) pasangArah();
  setInterval(segarkan, 300000);   // 5 menit (hemat kuota Supabase)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) segarkan(); });
}
mulai();
