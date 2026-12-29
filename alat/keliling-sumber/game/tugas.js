// Kerjaan (paket, balap, foto, lyn, cincin langit), misi harian, level. Kabeh duit mainan.
import * as THREE from 'three';

export const TUGAS = {
  terno: { n: 'Antar Penumpang', ik: 'penumpang', d: 'Jemput orang di pinggir jalan, antar sampai tujuan.', up: 'Mulai Rp 12.000', v: 'motor' },
  paket: { n: 'Kurir Paket Delta', ik: 'paket', d: 'Ambil 3 paket di PKL, antar semua sebelum waktu habis.', up: 'Rp 45.000', v: 'motor' },
  balap: { n: 'Balap Keliling Alun-alun', ik: 'balap', d: 'Lewati semua gerbang. Yang kencang dapat piala emas.', up: 'Rp 40.000', v: 'motor' },
  foto: { n: 'Juru Foto Kota', ik: 'kamera', d: 'Foto 5 tempat bagus. Hasilnya masuk album.', up: 'Rp 6.000 tiap foto', v: 'mlaku' },
  lyn: { n: 'Sopir Angkot', ik: 'lyn', d: 'Bareng kernet: jemput penumpang di pinggir jalan, turunkan saat minta kiri.', up: 'Rp 5.000 tiap orang', v: 'lyn', urip: true },
  langit: { n: 'Cincin Langit', ik: 'heli', d: 'Terbang naik heli, masuki 8 cincin emas.', up: 'Rp 50.000', v: 'heli' },
  sandera: { n: 'Selamatkan Sandera', ik: 'pelampung', d: 'Ada orang disekap. Kalahkan 3 penjaga, bebaskan, antar ke Pos Polisi.', up: 'Rp 75.000', v: 'mlaku', urip: true },
  resik: { n: 'Petugas Kebersihan', ik: 'sapu', d: 'Kerja publik: ambil 10 sampah di Alun-alun, buang ke TPS.', up: 'Rp 30.000', v: 'mlaku', urip: true },
  tambal: { n: 'Tukang Tambal Jalan', ik: 'kerucut', d: 'Kerja publik: tambal 4 lubang supaya tidak ada yang jatuh.', up: 'Rp 45.000', v: 'mlaku', urip: true } };
export const SPOT = [['Monumen Jayandaru', -28, -26, -28, 0], ['Pendopo', -13, 64, -13, 86], ['Masjid Agung', -140, 34, -170, 41], ['Warkop Cak Darjo', -60, -50, -60, -60], ['Alun-alun dari Barat', -78, 2, -28, 0]];
export const PANGKAT = [[0, 'Warga Baru'], [80, 'Anak Kampung'], [200, 'Tukang Ojek'], [400, 'Kurir Delta'], [700, 'Juragan Kupang'], [1100, 'Ketua RT'], [1700, 'Lurah Verse'], [2600, 'Camat Verse'], [4000, 'Legenda Delta']];
export const pangkat = xp => { let i = 0; while (i < PANGKAT.length - 1 && xp >= PANGKAT[i + 1][0]) i++; const a = PANGKAT[i][0], b = PANGKAT[i + 1]?.[0]; return { i: i + 1, n: PANGKAT[i][1], f: b ? (xp - a) / (b - a) : 1, sisa: b ? b - xp : 0 }; };
const HARIAN = [['terno', 3, 'Antar 3 penumpang', 'penumpang'], ['paket', 3, 'Antar 3 paket', 'paket'], ['foto', 2, 'Foto 2 tempat', 'kamera'], ['jajan', 2, 'Jajan 2 kali', 'kupang'], ['mlaku', 400, 'Jalan kaki 400 meter', 'sepatu'], ['joget', 1, 'Joget di Alun-alun', 'monumen'], ['balap', 1, 'Selesaikan balap', 'balap'], ['cincin', 5, 'Masuki 5 cincin langit', 'heli'], ['lyn', 6, 'Angkut 6 penumpang angkot', 'lyn'], ['resik', 1, 'Bersihkan Alun-alun', 'sapu'], ['tambal', 1, 'Tambal jalan berlubang', 'kerucut'], ['sandera', 1, 'Selamatkan sandera', 'pelampung']];
const dinoIki = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');

export class Tugas {
  constructor(c) { this.c = c; this.j = null; const m = c.misi; m.xp = +m.xp || 0; m.album = m.album || {}; if (m.album['Alun-alun teko kulon']) { m.album['Alun-alun dari Barat'] = m.album['Alun-alun teko kulon']; delete m.album['Alun-alun teko kulon']; } m.rekor = m.rekor || {}; m.mari = m.mari || {}; this.harian(); this.gerbang = []; }
  // ---------- harian: telung misi ganti saben dina (padha gawe kabeh pemain)
  harian() { const m = this.c.misi, t = dinoIki(); if (m.dina?.tgl !== t) { let s = [...t].reduce((a, q) => (a * 31 + q.charCodeAt(0)) >>> 0, 7); const l = HARIAN.map((_, i) => i), p = []; while (p.length < 3) { s = (s * 1103515245 + 12345) >>> 0; p.push(l.splice((s >>> 8) % l.length, 1)[0]); } m.dina = { tgl: t, p, n: {}, ok: [] }; } return m.dina.p.map(i => { const [k, n, t2, ik] = HARIAN[i]; return { k, n, t: t2, ik, a: Math.min(n, Math.floor(m.dina.n[k] || 0)), ok: m.dina.ok.includes(k) }; }); }
  catat(k, n = 1) { const m = this.c.misi, l = this.harian(); m.dina.n[k] = (m.dina.n[k] || 0) + n; const h = l.find(q => q.k === k); if (h && !h.ok && m.dina.n[k] >= h.n) { m.dina.ok.push(k); setTimeout(() => { this.c.kabar(`Misi harian beres: ${h.t}. +Rp 15.000`, h.ik); this.c.bayar(15000); this.xp(40); }, 1800); } }
  xp(n) { const m = this.c.misi, a = pangkat(m.xp).i; m.xp += n; const b = pangkat(m.xp); if (b.i > a) setTimeout(() => { this.c.kabar(`Naik pangkat: ${b.n}! +Rp 10.000`, 'bintang'); this.c.bayar(10000); this.c.swara('munggah'); }, 2600); this.c.simpan(); this.c.hud(); }
  // ---------- wiwit
  mulai(j) {
    const c = this.c; this.batal(true); if (j === 'terno') { c.kendaraan('motor'); c.kabar('Tunggu sebentar, penumpang sedang memesan', 'penumpang'); return; }
    if (!c.kendaraan(TUGAS[j].v)) return; const [x, y] = c.pos(); this.j = j; this.t = 0; this.i = 0; this.n = 0; this.sisa = null; this.tunggu = 0; this.titik = [];
    if (j === 'paket') { const [a, b] = c.pkl; this.titik = [{ x: a, y: b, n: 'PKL Alun-alun', jupuk: true }]; let p = [a, b]; for (let i = 0; i < 3; i++) { const t = c.titikDalan(p[0], p[1], 90, 260) || c.titikDalan(p[0], p[1], 40, 420); if (!t) break; this.titik.push({ x: t.p[0], y: t.p[1], pg: t.pg, n: t.n }); p = t.p; } c.kabar('Berangkat ke PKL, ambil 3 paket', 'paket'); }
    if (j === 'balap') { const r = c.rutBalap(); this.titik = r.titik; this.dawa = r.L; this.batas = [r.L / 14, r.L / 11, r.L / 8]; c.selehno(...r.awal, r.arah); this.hitung = 3.6; this.gawe(); c.kabar('Siap-siap…', 'balap'); }
    if (j === 'foto') { this.titik = SPOT.map(([n, a, b, lx, ly]) => ({ n, x: a, y: b, lx, ly })).filter(s => !c.misi.album[s.n]); if (!this.titik.length) this.titik = SPOT.map(([n, a, b, lx, ly]) => ({ n, x: a, y: b, lx, ly })); this.titik.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); c.kabar('Cari tempat foto, lalu tekan JEPRET', 'kamera'); }
    if (j === 'langit') { for (let i = 0; i < 8; i++) { const a = -.6 + i * .78, R = 95 + (i % 3) * 30; this.titik.push({ x: -28 + Math.cos(a) * R, y: Math.sin(a) * R, h: 32 + (i * 7 % 5) * 6, n: `Cincin ${i + 1}` }); } this.sisa = 200; this.gawe(); c.kabar('Tahan NAIK, lalu stik untuk maju', 'heli'); }
    if (TUGAS[j].urip) { c.urip().mulai(j, this); if (!this.j) return; }
    c.swara('mulai'); c.hud();
  }
  batal(meneng) { const a = this.j; this.gerbang.forEach(g => this.c.sc.remove(g)); this.gerbang = []; this.j = null; this.titik = []; if (TUGAS[a]?.urip) this.c.urip().batal(); this.c.wongTunggu(null); if (a && !meneng) this.c.kabar(`${TUGAS[a].n} dibatalkan`, TUGAS[a].ik); this.c.hud(); }
  // gerbang balap / cincin langit
  gawe() {
    const e = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.35, .32) }), l = new THREE.MeshBasicMaterial({ color: '#17364a' });
    this.titik.forEach((q, i) => { const g = new THREE.Group(), n = this.titik[i + 1] || this.titik[i - 1], a = Math.atan2(n.x - q.x, -(n.y - q.y));
      if (this.j === 'langit') { g.add(new THREE.Mesh(new THREE.TorusGeometry(7, .38, 14, 64), e)); g.add(new THREE.Mesh(new THREE.TorusGeometry(6.2, .1, 8, 64), e)); g.position.copy(this.c.P(q.x, q.y, q.h)); g.rotation.y = a; }
      else { for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 5.2, 14).translate(s * 5, 2.6, 0), l), b = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .5, 14).translate(s * 5, 4.4, 0), e); g.add(t, b); } g.add(this.c.teks(q.akhir ? 'FINISH' : `GERBANG ${i + 1}`, q.akhir ? '#ffc94d' : '#12324a', q.akhir ? '#12324a' : '#ffd166', 10, 1.05, 4.75)); g.position.copy(this.c.P(q.x, q.y, .08)); g.rotation.y = (q.a ?? a) + Math.PI; }
      this.c.sc.add(g); this.gerbang.push(g); }); this.tuduh();
  }
  tuduh() { this.gerbang.forEach((g, i) => { g.visible = i >= this.i && i < this.i + (this.j === 'langit' ? 3 : 2); g.scale.setScalar(1); }); }
  tujuan() { const q = this.j && this.titik[this.i]; return q ? [q.x, q.y] : null; }
  info() {
    if (!this.j) return null; const q = this.titik[this.i], [x, y] = this.c.pos(), d = q ? Math.hypot(q.x - x, q.y - y) : 0, T = TUGAS[this.j], a = this.titik.length;
    const s = TUGAS[this.j].urip ? this.c.urip().info(this.j).s : { paket: q?.jupuk ? 'Ambil paket' : `Paket ${this.i}/${a - 1}`, balap: this.hitung > 0 ? 'Siap-siap' : `Gerbang ${this.i + 1}/${a}`, foto: `Foto ${this.i + 1}/${a}`, langit: `Cincin ${this.i + 1}/${a}` }[this.j];
    return { ik: T.ik, s, n: this.j === 'balap' ? 'Keliling Alun-alun' : q?.n || '', d, w: this.sisa !== null ? this.sisa : this.j === 'balap' ? this.t : null, mepet: this.sisa !== null && this.sisa < 15 };
  }
  rampung(judul, bintang, duit, xp, ket) { const j = this.j, m = this.c.misi; m.mari[j] = (m.mari[j] || 0) + 1; this.batal(true); this.c.bayar(duit); this.xp(xp); this.c.swara(bintang ? 'menang' : 'kalah'); this.c.asil({ j, judul, bintang, duit, xp, ket }); }
  update(dt, x, y, h, laju, jenis, uTeles) {
    if (!this.j) return; if (TUGAS[this.j].urip) { this.t += dt; if (this.sisa !== null) this.sisa -= dt; this.c.urip().update(this.j, dt, x, y, h, laju, jenis); return; } const c = this.c, j = this.j, q = this.titik[this.i], d = Math.hypot(q.x - x, q.y - y), cocok = jenis === TUGAS[j].v || j === 'foto' || (j === 'paket' && jenis !== 'heli');
    if (!cocok) { if ((this.tunggu -= dt) <= 0) { this.tunggu = 6; c.kabar(`Naik ${TUGAS[j].v} dulu supaya bisa lanjut`, TUGAS[j].ik); } return; }
    if (this.hitung > 0) { const a = Math.ceil(this.hitung); this.hitung -= dt; const b = Math.ceil(this.hitung); c.rem(true); if (b !== a) { c.angka(b > 0 && b < 4 ? b : b <= 0 ? 'GAS!' : ''); c.swara(b > 0 ? 'tik' : 'mulai'); } if (this.hitung <= 0) c.rem(false); return; }
    this.t += dt; if (this.sisa !== null && (this.sisa -= dt) <= 0) { if (j === 'paket') this.rampung('Waktu habis', 0, this.n * 10000, 10 + this.n * 8, `${this.n} paket sudah sampai`); else this.rampung('Waktu habis', 0, this.i * 3000, 10, `${this.i} cincin sudah dilewati`); return; }
    if (j === 'paket') {
      if (d < 8 && Math.abs(laju) < 3.2) { if (q.jupuk) { let L = 0, p = [q.x, q.y]; for (const t of this.titik.slice(1)) { L += Math.hypot(t.x - p[0], t.y - p[1]) * 1.45; p = [t.x, t.y]; } this.sisa = Math.round(35 + L / 7.5); c.kabar('Paket sudah dimuat. Berangkat!', 'paket'); } else { this.n++; this.catat('paket'); c.kabar(`Paket ${this.n} sampai tujuan`, 'paket'); }
        c.swara('oleh'); this.i++; if (this.i >= this.titik.length) { const s = this.sisa; this.rampung('Semua paket sampai!', s > 40 ? 3 : s > 15 ? 2 : 1, 30000 + Math.min(20000, Math.round(s) * 250), 60, `Sisa waktu ${Math.round(s)} detik`); } else { c.wongTunggu(this.titik[this.i]); c.hud(); } }
    } else if (j === 'balap') {
      if (d < 8.5) { this.i++; c.swara('oleh'); this.tuduh(); if (this.i >= this.titik.length) { const t = this.t, b = t < this.batas[0] ? 3 : t < this.batas[1] ? 2 : t < this.batas[2] ? 1 : 0, l = c.misi.rekor.balap, anyar = !l || t < l; if (anyar) c.misi.rekor.balap = +t.toFixed(2); this.catat('balap'); this.rampung(['Finish!', 'Piala perunggu', 'Piala perak', 'Piala emas!'][b], b, [5000, 12000, 22000, 40000][b], 30 + b * 15, `Waktu ${t.toFixed(1).replace('.', ',')} detik${anyar ? ' · rekor barumu' : ` · rekormu ${l.toFixed(1).replace('.', ',')}`}`); } }
    } else if (j === 'langit') { const g = this.gerbang[this.i]; g.rotation.z += dt * .5; if (d < 8 && Math.abs(h + 1.3 - q.h) < 8) { this.i++; this.catat('cincin'); c.swara('oleh'); this.tuduh(); if (this.i >= 8) this.rampung('Semua cincin terlewati!', this.sisa > 90 ? 3 : this.sisa > 45 ? 2 : 1, 50000, 70, `Sisa waktu ${Math.round(this.sisa)} detik`); } }
  }
  // foto: oleh dijepret nek cedhak titike
  isoFoto(x, y) { const q = this.j === 'foto' && this.titik[this.i]; return q && Math.hypot(q.x - x, q.y - y) < 9 ? q : null; }
  mariFoto(img) { const q = this.titik[this.i], m = this.c.misi; m.album[q.n] = img; this.catat('foto'); this.c.bayar(6000); this.xp(15); this.i++; if (this.i >= this.titik.length) this.rampung('Album lengkap!', 3, 20000, 40, 'Lihat di menu Misi'); else { this.c.kabar(`Bagus! ${q.n} masuk album. +${rp(6000)}`, 'kamera'); this.c.hud(); } }
}
