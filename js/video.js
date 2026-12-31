// Perender video vertikal 9:16 SidoarjoVerse, frame demi frame (dipanggil dari Playwright).
// Semua adegan dibaca dari naskah.json (kamera, pose, stiker, efek suara per baris).
// Pakai: video.html?dir=video/<nama>&skala=1.5
import * as THREE from 'three';
import { VB, signMesh, createWorld, OPSI_DUNIA, WISATA_LUMPUR, makeCakDarjo, makeAyam, buatAkuarium, makeCharUmum, rng, REL, haluskan, gaweMotor, gaweMoge } from './world.js';
import { adeganRumah } from './rumah.js';
import { adeganSekolah } from './sekolah.js';
import { adeganMuseum } from './museum.js';
import { lebarkanRumah } from './data.js';
import { lookFor } from './avatar.js';
import { pasangBokeh } from './bokeh.js';

const W = 720, H = 1280;
const q = new URLSearchParams(location.search);
const SKALA = +(q.get('skala') || 1);
const DIR = q.get('dir') || 'video/kenalan';
const ambil = async f => (await fetch(`${DIR}/${f}`, { cache: 'no-store' })).json();
const NASKAH = await ambil('naskah.json');
const TL = await ambil('timeline.json');
const FPS = TL.fps, N = Math.round(TL.durasi * FPS);
// Subtitle = persis yang diucapkan (ejaan mesin suara dirapikan); kata kunci dikapital agar disorot.
const SOROT = ['warga', 'ktp', 'follow', 'komen', 'like'];
function rapikan(tts) {
  return tts.replace(/Sidoarjo Vers titik GitHub titik io/gi, 'sidoarjoverse.github.io').replace(/Sidoarjo Vers/g, 'SidoarjoVerse').replace(/P\. O\. V\./g, 'POV').replace(/\.\.\./g, '…')
    .split(' ').map(k => SOROT.includes(k.replace(/[^A-Za-z]/g, '').toLowerCase()) ? k.toUpperCase() : k).join(' ');
}
// gambar untuk stiker "layar" (tangkapan layar website) dimuat dulu
const GAMBAR = {};
await Promise.all(NASKAH.baris.flatMap(b => (b.stiker || []).filter(x => x.jenis === 'layar')).map(x => new Promise(ok => {
  const im = new Image(); im.onload = () => { GAMBAR[x.gambar] = im; ok(); }; im.onerror = ok; im.src = `${DIR}/${x.gambar}`;
})));
const SEG = TL.segmen.map((s, i) => {
  const b = NASKAH.baris[i];
  return Object.assign({}, s, b, { cap: b.subtitle_khusus ? s.cap : rapikan(b.tts.replace(/\[[a-z ]+\]\s*/gi, "")) });
});
const n = SEG.length;
const mulai = i => (i === 0 ? 0 : SEG[i - 1].start + SEG[i - 1].dur);          // adegan i mulai saat baris sebelumnya selesai
const selesai = i => (i === n - 1 ? TL.durasi : mulai(i + 1));
const segPada = t => { for (let i = n - 1; i >= 0; i--) if (t >= mulai(i)) return i; return 0; };

// ------------------------------------------------------------ dunia
const kota = await (await fetch('data/kota.json', { cache: 'no-store' })).json();
Object.assign(kota, { day: 0, jalan: false, ayam: 0 }, NASKAH.kota || {});
lebarkanRumah(kota);   // data kota ringkas (rumahMassal) → 1000 rumah perumahan tampil
if (!NASKAH.kota || !NASKAH.kota.bangunan) kota.bangunan = [{ id: 'lahan1', nama: '???', tipe: 'lapangan', x: -8, z: -8, rot: 0, status: 'lahan', progres: 0 }];
const gl = document.getElementById('gl');
OPSI_DUNIA.lumpurBuka = !!NASKAH.lumpurBuka;
const world = createWorld(gl, { manual: true });
// gelembung lumpur "mbleduk-mbleduk" (naskah "lumpurBuka": true) — gelembung membesar lalu pecah
const BLEDUK = [];
if (NASKAH.lumpurBuka && WISATA_LUMPUR) { const L = WISATA_LUMPUR, r = rng('bleduk'), m = new THREE.MeshStandardMaterial({ color: '#6e655a', roughness: 0.35 });
  for (let k = 0; k < 40; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.8, b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10, 0, 6.29, 0, Math.PI / 2), m);
    b.position.set(L.x + Math.cos(a) * L.w / 2 * d, 0.16, L.z + Math.sin(a) * L.d / 2 * d); b.userData = { ph: r() * 3, per: 1.6 + r() * 2.2, uk: 0.4 + r() * 1.1 }; world.scene.add(b); BLEDUK.push(b); } }
function aturBleduk(t) { for (const b of BLEDUK) { const d = b.userData, u = ((t + d.ph) % d.per) / d.per, s = u < 0.85 ? d.uk * u / 0.85 : 0.001; b.scale.set(s, s * 0.7, s); } }
world.setKota(kota);
world.setWarga(NASKAH.warga || [], NASKAH.kamu || '');
world.maskot().g.visible = false;
world.setJam(NASKAH.jam ?? 9.3);
if (NASKAH.kabut) world.setKabut(NASKAH.kabut);
const { scene, camera, renderer } = world;
renderer.setPixelRatio(SKALA);
renderer.setSize(W, H, false);
camera.fov = 40; camera.aspect = W / H; camera.updateProjectionMatrix();

// ---- BOKEH & WIPE: baris "bokeh": 0..1 (kuat blur, NASKAH.bokeh = default kabeh baris), "fokus": jarak meter (default: Cak Darjo / titik sing didelok kamera)
//      "wipe": "cagak"|"wit"|"tembok"|"godhong" → transisi MLEBU baris iki: kamera lewat nang mburi obyek blur (kayak film), "wipeArah": 1|-1
const BOKEH = pasangBokeh(renderer, scene, camera);
let LIHAT = new THREE.Vector3();
{ const la = camera.lookAt.bind(camera); camera.lookAt = (x, y, z) => { if (x && x.isVector3) LIHAT.copy(x); else LIHAT.set(x, y, z); la(x, y, z); }; }
const WIPE_D = 0.38;
const wipeD = w => (w === 'godhongTibo' || w === 'manuk') ? 0.65 : WIPE_D;   // godhong/manuk luwih suwe ben ketok
function wipePada(t, i) {
  if (SEG[i].wipe && t - mulai(i) < wipeD(SEG[i].wipe)) return { u: (t - mulai(i)) / wipeD(SEG[i].wipe), s: SEG[i] };
  if (i + 1 < n && SEG[i + 1].wipe && mulai(i + 1) - t < wipeD(SEG[i + 1].wipe)) return { u: -(mulai(i + 1) - t) / wipeD(SEG[i + 1].wipe), s: SEG[i + 1] };
  return null;
}
const _pf = new THREE.Vector3();
function jarakFokus(s) {
  if (s.fokus != null) return s.fokus;
  if (darjo.parent === scene && darjo.visible && s.darjo !== 'tidak') {
    darjo.getWorldPosition(_pf); _pf.y += 1.3; const d = _pf.distanceTo(camera.position); _pf.project(camera);
    if (_pf.z < 1 && Math.abs(_pf.x) < 1.05 && Math.abs(_pf.y) < 1.05 && d < 60) return d;
  }
  return Math.max(1, LIHAT.distanceTo(camera.position));
}
const darjo = makeCakDarjo(NASKAH.darjoOpt || {});   // mis. {"helm": "#ffd166"} → Cak Darjo jadi mandor
const senter = new THREE.SpotLight('#fff3d0', 0, 16, 0.32, 0.5, 1.2); senter.position.set(0.35, 1.25, 0.3); darjo.add(senter); darjo.add(senter.target); senter.target.position.set(0.2, 0.2, 6);
const lampuDarjo = new THREE.PointLight('#ffe7c2', 0, 9, 1.4); lampuDarjo.position.set(0.9, 2.7, 3.4); scene.add(lampuDarjo);   // lampu muka Cak Darjo saat malam
darjo.position.set(0, 0, 0.6);
scene.add(darjo);
const tangan = darjo.children.find(c => c.isGroup && c.position.x > 0.3 && c.position.y > 1.1);
const tanganAwal = tangan.rotation.clone();
const gunting = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: '#d9d9d9', metalness: 0.8, roughness: 0.25 }), h = new THREE.MeshStandardMaterial({ color: '#e63946' });
  for (const s of [-1, 1]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.012), m); bl.position.set(s * 0.03, -0.25, 0); bl.rotation.z = s * 0.28; gunting.add(bl); const og = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 12), h); og.position.set(s * 0.06, 0, 0); gunting.add(og); }
  gunting.position.set(0, -0.55, 0.05); gunting.visible = false; tangan.add(gunting); }
// ikan di sungai (naskah "iwak": [{x, z, arah, n, sebar, panjang}]) — berenang di permukaan & sesekali melompat
const IWAK = [];
for (const k of NASKAH.iwak || []) {
  const r = rng('iwak' + k.x + k.z);
  for (let j = 0; j < (k.n || 20); j++) {
    const g = new THREE.Group(), warna = k.warna ? k.warna[Math.floor(r() * k.warna.length)] : ['#8a8f96', '#c97b3a', '#6f7f6a', '#b5b9be', '#d4a03a'][Math.floor(r() * 5)], m = new THREE.MeshStandardMaterial({ color: warna, roughness: 0.4, metalness: 0.3 });
    const badan = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), m); badan.scale.set(0.55, 0.5, 1.5); g.add(badan);
    const ekor = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.35, 4), m); ekor.rotation.x = -Math.PI / 2; ekor.scale.set(1, 1, 0.3); ekor.position.z = -0.42; g.add(ekor);
    const sirip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 3), m); sirip.position.set(0, 0.12, 0.02); g.add(sirip);
    const sk = (k.besar ?? 2) * (0.8 + r() * 0.7); g.scale.setScalar(sk); scene.add(g);
    IWAK.push({ g, k, ph: r() * 6.28, sp: 0.25 + r() * 0.35, off: (r() - 0.5) * 2 * (k.sebar ?? 7), span: (k.panjang ?? 14) * (0.4 + r() * 0.6), lompat: r() < 0.35, tl: 2 + r() * 5, ekor });
  }
}
// warga mancing (naskah "pemancing": [{x, y, z, ry}]), joran + senar + pelampung; baris "pemancingToleh": true → menoleh ke kamera
const PEMANCING = (NASKAH.pemancing || []).map((d, k) => {
  const ch = makeCharUmum({ kulit: '#b9805a', baju: ['#4f772d', '#3a5a8c'][k % 2], celana: '#3d405b', rambut: '#1a1a1a' }, { topi: '#d9c38a' });
  ch.position.set(d.x, d.y || 0, d.z); ch.rotation.y = (d.ry || 0) + (d.balik ? Math.PI : 0); scene.add(ch);
  const m = new THREE.MeshStandardMaterial({ color: '#5a3e24', roughness: 0.6 });
  const joran = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 3.2, 6), m); joran.position.set(0.3, 1.9, 1.3); joran.rotation.x = 1.0; ch.add(joran);
  const ujung = new THREE.Vector3(0.3, 2.75, 2.65), ap = (d.y || 0) - (d.air ?? 0.12);
  const senar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 4), new THREE.MeshBasicMaterial({ color: '#eeeeee' })); ch.add(senar);
  const pelampung = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: '#e63946' })); ch.add(pelampung);
  return { ch, d, ujung, ap, senar, pelampung, joran };
});
// ---- PEMAIN bal-balan karo papan jeneng nang dhuwur sirah (baris "pemain": [...])
//  {"pos": [x,z], "jeneng": "@rizalfahmi_", "kec": "Balongbendo", "kaos": "#e63946", "hadap": [x,z] | derajat,
//   "nendang": fraksi (sikil tengen nendang), "kiper": true (tangan munggah), "loncat": fraksi, "arah": 1|-1 (kiper ndlosor)}
//  bal opsional per baris: "bal": {"dari": [x,z], "ke": [x,y,z], "mulai": fraksi, "suwe": detik}
const PEMAIN = new Map(), BAL = new Map(), SC_JENENG = new THREE.Scene();   // papan jeneng dirender sakwise bokeh (ben ora burem)
function papanJenengPemain(teks, warna) {
  const dpr = 3, fs = 30, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const font = `800 ${fs}px system-ui, sans-serif, "Noto Color Emoji"`; ctx.font = font;
  const W = Math.ceil(ctx.measureText(teks).width) + 36, H = fs + 22, T = 10;
  cv.width = W * dpr; cv.height = (H + T) * dpr; ctx.scale(dpr, dpr); ctx.font = font;
  ctx.fillStyle = warna; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(2, 2, W - 4, H - 4, H / 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2 - 9, H - 3); ctx.lineTo(W / 2, H + T - 2); ctx.lineTo(W / 2 + 9, H - 3); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(teks, W / 2, H / 2 + 1);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, depthTest: false, fog: false, toneMapped: false, sizeAttenuation: false }));
  const h = 0.028; /* ukuran tetep nang layar */ sp.center.set(0.5, 0); sp.scale.set(h * W / H, h * (H + T) / H, 1); sp.renderOrder = 20; return sp;
}
function gawePemain(i) {
  if (PEMAIN.has(i)) return PEMAIN.get(i);
  const L = (SEG[i].pemain || []).map((d, k) => {
    const ch = makeCharUmum(lookFor({ kode: 'PM' + i + '_' + k + (d.jeneng || ''), gender: d.wedok ? 'P' : 'L' }),
      { baju: d.kaos || (d.kiper ? '#ffd166' : '#e63946'), celana: d.celana || '#16324f' });
    ch.position.set(d.pos[0], d.y || 0, d.pos[1]);
    ch.rotation.y = Array.isArray(d.hadap) ? Math.atan2(d.hadap[0] - d.pos[0], d.hadap[1] - d.pos[1]) : ((d.hadap || 0) * Math.PI / 180);
    let lb = null;
    if (d.jeneng || d.kec) { lb = papanJenengPemain([d.jeneng, d.kec].filter(Boolean).join(' · '), d.warnaJeneng || d.kaos || (d.kiper ? '#16324f' : '#e63946')); lb.visible = false; SC_JENENG.add(lb); }
    ch.visible = false; scene.add(ch); return { ch, d, lb, ry: ch.rotation.y };
  });
  PEMAIN.set(i, L); return L;
}
function aturPemain(t, i) {
  for (const [k, L] of PEMAIN) if (k !== i) for (const p of L) { p.ch.visible = false; if (p.lb) p.lb.visible = false; }
  for (const [k, b] of BAL) if (k !== i) b.visible = false;
  const s = SEG[i]; if (!s.pemain && !s.bal) return;
  const T0 = mulai(i), T1 = selesai(i), fr = (t - T0) / Math.max(0.01, T1 - T0), dt = t - T0;
  for (const p of gawePemain(i)) {
    const { ch, d } = p, A = ch.userData.anim || {}; ch.visible = true;
    if (A.legs) A.legs.forEach(l => { l.rotation.x = 0; }); if (A.arms) A.arms.forEach((a, j) => { a.rotation.x = 0; a.rotation.z = 0; });
    ch.position.y = (d.y || 0) + Math.abs(Math.sin(t * 2.4 + d.pos[0])) * 0.015; ch.rotation.z = 0;
    if (d.sorak && A.arms) { A.arms.forEach((a, j) => { a.rotation.z = (j ? -1 : 1) * 2.7 + Math.sin(t * 9 + j) * 0.25; }); ch.position.y = (d.y || 0) + Math.abs(Math.sin(t * 7)) * 0.35; }   // sorak: tangan munggah + lompat
    if (d.kiper && A.arms) A.arms.forEach((a, j) => { a.rotation.z = (j ? -1 : 1) * 2.3 + Math.sin(t * 6) * 0.1; });
    if (d.nendang != null && A.legs) {
      const tk = dt - d.nendang * (T1 - T0);                      // detik wiwit nendang
      if (tk > -0.45 && tk < 0.5) { const u = (tk + 0.45) / 0.95; A.legs[1].rotation.x = u < 0.45 ? (u / 0.45) * 0.9 : 0.9 - (u - 0.45) / 0.55 * 2.1; if (A.arms) A.arms[0].rotation.x = -0.6 * Math.sin(u * Math.PI); }
    }
    if (d.loncat != null) {
      const tk = dt - d.loncat * (T1 - T0);
      if (tk > 0) { const u = Math.min(1, tk / 0.45), a = d.arah || 1; ch.rotation.z = -a * u * 1.25; ch.position.y = (d.y || 0) + Math.sin(u * Math.PI) * 0.6;
        ch.position.x = d.pos[0] + Math.cos(p.ry) * a * u * 1.4; ch.position.z = d.pos[1] - Math.sin(p.ry) * a * u * 1.4; }
      else ch.position.set(d.pos[0], ch.position.y, d.pos[1]);
    }
    if (p.lb) { const dk = ch.position.distanceTo(camera.position); p.lb.visible = dk > 1.6 && dk < (d.jarakJeneng ?? 60); p.lb.position.set(ch.position.x, ch.position.y + (d.dhuwurJeneng ?? 2.75), ch.position.z); }
  }
  if (s.bal) {
    let b = BAL.get(i);
    if (!b) { b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, flatShading: true })); b.castShadow = true; scene.add(b); BAL.set(i, b); }
    const B = s.bal, t0 = (B.mulai ?? 0) * (T1 - T0), u = Math.min(1, Math.max(0, (dt - t0) / (B.suwe ?? 0.55))), ke = B.ke;
    b.visible = true; b.position.set(B.dari[0] + (ke[0] - B.dari[0]) * u, 0.17 + (ke[1] - 0.17) * u + Math.sin(u * Math.PI) * (B.lengkung ?? 0.6), B.dari[1] + (ke[2] - B.dari[1]) * u);
    b.position.y += B.y0 || 0; b.rotation.x = u * 14;   // "y0": dhuwur lemah (GOR = 0.4)
  }
}
function aturPemancing(t, s) {
  for (const p of PEMANCING) {
    const goy = Math.sin(t * 1.3 + p.d.x) * 0.04; p.joran.rotation.x = 1.0 + goy;
    const tip = p.ujung.clone(); tip.y += goy * 1.5; const bawah = new THREE.Vector3(tip.x, -p.ap + Math.sin(t * 2.1) * 0.03, tip.z + 0.6);
    p.senar.position.copy(tip).add(bawah).multiplyScalar(0.5); p.senar.scale.y = tip.distanceTo(bawah); p.senar.lookAt(p.ch.localToWorld(bawah.clone())); p.senar.rotateX(Math.PI / 2);
    p.pelampung.position.copy(bawah);
    const head = p.ch.userData.anim && p.ch.userData.anim.head;
    if (head) head.rotation.y = s.pemancingToleh ? Math.min(1.2, (t - s.start) * 3) * (p.d.tolehArah ?? 1) : 0;
  }
}
// penonton (naskah "penonton": {n, cx, cz, r0, r1, a0, a1}) — warga berdiri melingkar menghadap pusat, sebagian bersorak
const PENONTON = [];
for (const P of [].concat(NASKAH.penonton || [])) {
  const r = rng('penonton' + P.a0), KULIT = ['#f1c6a0', '#e0ac85', '#c98d5a', '#a8714a', '#8d5a3a'], BAJU = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#9b5de5', '#ffd166', '#06d6a0', '#ef476f', '#3d405b', '#ffffff'], RAMBUT = ['#1a1a1a', '#2b1d14', '#3b2a1e'];
  for (let k = 0; k < (P.n || 120); k++) {
    const a = (P.a0 ?? -1.2) + r() * ((P.a1 ?? 1.2) - (P.a0 ?? -1.2)), rr = (P.r0 ?? 6) + Math.sqrt(r()) * ((P.r1 ?? 16) - (P.r0 ?? 6));
    const x = P.cx + Math.sin(a) * rr, z = P.cz + Math.cos(a) * rr;
    const ch = P.variasi   // "variasi": true → warga nganggo karakter pilihan (fitur Ubah Karakter): peci, helm, batik, kemeja, kacamata, Gen-Z
      ? makeCharUmum(lookFor({ kode: 'V' + k + P.cx, gender: r() < 0.5 ? 'P' : 'L', look: { k: Math.floor(r() * 6), g: ['pendek', 'genz', 'panjang', 'kerudung'][Math.floor(r() * 4)], rw: Math.floor(r() * 6), kw: Math.floor(r() * 8), b: Math.floor(r() * 12), c: Math.floor(r() * 7),
          a: ['polos', 'kemeja', 'batik'][Math.floor(r() * 3)], bp: ['sage', 'lilac', 'biru', 'navy', 'teal', 'kepsek'][Math.floor(r() * 6)], t: ['', '', 'peci', 'helm'][Math.floor(r() * 4)], kc: r() < 0.3, ku: r() < 0.15, j: r() < 0.3 } }))
      : makeCharUmum({ kulit: KULIT[Math.floor(r() * 5)], baju: BAJU[Math.floor(r() * 10)], celana: ['#3d405b', '#1d3557', '#5c4033'][Math.floor(r() * 3)], rambut: RAMBUT[Math.floor(r() * 3)], ...(r() < 0.4 ? { kerudung: BAJU[Math.floor(r() * 10)] } : {}) });
    ch.position.set(x, 0, z); ch.rotation.y = Math.atan2(P.cx - x, P.cz - z) + (r() - 0.5) * 0.5; ch.scale.setScalar(0.92 + r() * 0.16); scene.add(ch);
    const lengan = (ch.userData.anim && ch.userData.anim.arms) || [];
    PENONTON.push({ ch, lengan, sorak: r() < 0.55, ph: r() * 6.28 });
  }
}
function aturPenonton(t, s) {
  const tampil = !NASKAH.peresmianPerBaris || !!(s && s.peresmian);
  if (PITA) PITA.visible = tampil;
  for (const p of PENONTON) {
    p.ch.visible = tampil; if (!tampil) continue;
    p.ch.position.y = p.sorak ? Math.abs(Math.sin(t * 6 + p.ph)) * 0.12 : 0;
    if (p.sorak) p.lengan.forEach(l => l.rotation.set(0, 0, Math.sign(l.position.x || 1) * (2.5 + Math.sin(t * 9 + p.ph) * 0.3)));
  }
}
// pita peresmian (naskah "pita": {x, z, lebar, putus}) + gunting di tangan Cak Darjo (pose "gunting")
let PITA = null;
if (NASKAH.pita) {
  const P = NASKAH.pita, g = new THREE.Group(); g.position.set(P.x, 0, P.z);
  const tiang = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.6, roughness: 0.3 }), merah = new THREE.MeshStandardMaterial({ color: '#d62828', roughness: 0.5 });
  for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.35, 10), tiang); t.position.set(sx * P.lebar / 2, 0.675, 0); g.add(t); const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), tiang); b.position.set(sx * P.lebar / 2, 1.38, 0); g.add(b); }
  const sisi = (sx) => { const L = P.lebar / 2 - (P.putus ? 0.25 : 0), m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.16, 0.03), merah); m.position.set(sx * (P.lebar / 2 - L / 2), P.putus ? 1.05 : 1.25, 0); if (P.putus) m.rotation.z = sx * 0.35; g.add(m); };
  sisi(-1); sisi(1);
  if (!P.putus) { const pita = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 8, 16), merah); pita.position.set(0, 1.25, 0.02); g.add(pita); }
  scene.add(g); PITA = g;
}
// hiu (naskah "hiu": [{x, z, r, y, muncul}]) — berputar di kolam, sirip punggung menyembul; "muncul": detik mulai terlihat
const HIU = (NASKAH.hiu || []).map(k => {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#6b7b8c', roughness: 0.5 }), pt = new THREE.MeshStandardMaterial({ color: '#e8edf2', roughness: 0.6 });
  const badan = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), m); badan.scale.set(0.7, 0.55, 2.6); g.add(badan);
  const perut = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), pt); perut.scale.set(0.62, 0.4, 2.3); perut.position.y = -0.1; g.add(perut);
  const sirip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.0, 4), m); sirip.scale.set(0.35, 1, 1); sirip.position.set(0, 0.62, 0.1); sirip.rotation.x = -0.35; g.add(sirip);
  const ekor = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 4), m); ekor.rotation.x = Math.PI / 2; ekor.scale.set(0.25, 1, 1.4); ekor.position.z = -1.5; g.add(ekor);
  g.scale.setScalar(k.besar || 1.3); g.visible = false; scene.add(g); return { g, k, ekor };
});
function aturHiu(t) {
  for (const h of HIU) {
    const { k } = h, a = t * (k.laju || 0.5), x = k.x + Math.cos(a) * (k.r || 4), z = k.z + Math.sin(a) * (k.r || 4) * 0.7;
    h.g.visible = t >= (k.muncul || 0); h.g.position.set(x, (k.y ?? 0.05) + Math.sin(t * 2) * 0.03, z);
    h.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.7) ; h.ekor.rotation.y = Math.sin(t * 6) * 0.4;
  }
}
function aturIwak(t) {
  for (const f of IWAK) {
    const { k } = f, a = k.arah || 0, dx = Math.sin(a), dz = Math.cos(a), u = Math.sin(t * f.sp + f.ph), du = Math.cos(t * f.sp + f.ph);
    const x = k.x + dx * u * f.span + dz * f.off, z = k.z + dz * u * f.span - dx * f.off;
    let y = (k.y ?? 0.1), rx = 0;
    if (f.lompat) { const per = f.tl + 3, w = ((t + f.ph * 3) % per); if (w < 0.9) { const q = w / 0.9; y += Math.sin(q * Math.PI) * 1.3; rx = (q - 0.5) * 2.2; } }
    f.g.position.set(x, y, z); f.g.rotation.set(rx, Math.atan2(dx * du, dz * du), 0);
    f.ekor.rotation.y = Math.sin(t * 9 + f.ph) * 0.5;
  }
}
const ayam = makeAyam(() => 0.2);
ayam.position.set(1.35, 0, 1.9); ayam.rotation.y = -0.7;
scene.add(ayam);
// akuarium sesaat (baris dengan "prop": "akuarium")
const akua = buatAkuarium(); akua.group.scale.setScalar(0.85); akua.group.visible = false; darjo.add(akua.group);
akua.group.position.set(0, 1.12, 0.58);
const tanganKiri = darjo.children.find(c => c.isGroup && c.position.x < -0.3 && c.position.y > 1.1);
// HP di tangan Cak Darjo (pose "hp": melihat layar HP)
const hp = new THREE.Group(); hp.visible = false; darjo.add(hp);
{
  const badan = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.66, 0.05), new THREE.MeshStandardMaterial({ color: '#1d2228', roughness: 0.4 })); hp.add(badan);
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 300; const g = cv.getContext('2d');
  g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 160, 300);
  g.fillStyle = '#0f4c5c'; g.fillRect(0, 0, 160, 34);
  for (let k = 0; k < 5; k++) { g.fillStyle = ['#f4a261', '#2a9d8f', '#e76f51', '#8d5a97', '#e9c46a'][k]; g.beginPath(); g.arc(22, 58 + k * 50, 12, 0, 7); g.fill(); g.fillStyle = '#c9d1d9'; g.fillRect(42, 50 + k * 50, 100, 8); g.fillRect(42, 64 + k * 50, 70, 8); g.fillStyle = '#e63946'; g.fillRect(124, 64 + k * 50, 18, 8); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const layar = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.6), new THREE.MeshBasicMaterial({ map: tx })); layar.position.z = 0.027; hp.add(layar);
  hp.position.set(-0.32, 1.42, 0.62); hp.rotation.set(-0.55, 0.35, 0.05);
}
const kiriAwal = tanganKiri ? tanganKiri.rotation.clone() : null;
const tongkat = tanganKiri ? tanganKiri.children.find(c => c.isGroup) : null;   // tongkat komando di tangan kiri
// tukang bangunan (naskah: "tukang": "<id bangunan>")
let tukang = null;
if (NASKAH.tukang) {
  const bt = kota.bangunan.find(b => b.id === NASKAH.tukang);
  if (bt) {
    tukang = makeCharUmum({ kulit: '#c98d5a', baju: '#f28c28', celana: '#3d405b', rambut: '#1a1a1a' }, { helm: '#ffd166' });
    tukang.position.set(+bt.x - 5.6, 0, +bt.z + 2.2); tukang.rotation.y = 1.4; scene.add(tukang);
  }
}
const lahanB = kota.bangunan.find(b => b.status === 'lahan') || { x: -8, z: -8 };
const sorot = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.5, 7.2), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.5, depthWrite: false }));
sorot.position.set(+lahanB.x, 0.25, +lahanB.z); sorot.visible = false; scene.add(sorot);
sorot.add(new THREE.LineSegments(new THREE.EdgesGeometry(sorot.geometry), new THREE.LineBasicMaterial({ color: '#f28c28' })));

// Cak Darjo "pojok": dirender terpisah (latar transparan) lalu ditempel di pojok kanan bawah saat shot udara
const PW = 300, PH = 430;
const rPojok = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
rPojok.outputColorSpace = THREE.SRGBColorSpace; rPojok.toneMapping = THREE.ACESFilmicToneMapping; rPojok.toneMappingExposure = 1.12;
rPojok.setPixelRatio(SKALA); rPojok.setSize(PW, PH, false); rPojok.setClearColor(0x000000, 0);
const scPojok = new THREE.Scene();
scPojok.add(new THREE.HemisphereLight('#e4eef2', '#9a9070', 1.7));
{ const sun = new THREE.DirectionalLight('#ffe3bd', 2.3); sun.position.set(2, 4, 5); scPojok.add(sun); }
const camPojok = new THREE.PerspectiveCamera(30, PW / PH, 0.1, 50);
camPojok.position.set(0.2, 1.75, 4.1); camPojok.lookAt(0, 1.6, 0);

// papan yang diangkat Cak Darjo (pose "angkat-papan", naskah "papan": "BARIS1|BARIS2")
const papanAngkat = new THREE.Group(); papanAngkat.visible = false; darjo.add(papanAngkat);
{
  const baris = (NASKAH.baris.find(b => b.papan) || {}).papan || '';
  const [a1, a2] = baris.split('|');
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 360; const g = cv.getContext('2d');
  g.fillStyle = '#fff8ea'; g.beginPath(); g.roundRect(8, 8, 624, 344, 40); g.fill();
  g.lineWidth = 14; g.strokeStyle = '#f28c28'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#0f4c5c'; g.font = '900 170px "DejaVu Sans", sans-serif'; g.fillText(a1 || '', 320, 150);
  g.fillStyle = '#f28c28'; g.font = '800 54px "DejaVu Sans", sans-serif'; g.fillText(a2 || '', 320, 285);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.96), new THREE.MeshBasicMaterial({ map: tx }));
  pl.position.set(0, 3.0, 0.25); papanAngkat.add(pl);
  for (const x of [-0.62, 0.62]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9), new THREE.MeshStandardMaterial({ color: '#8d6e4a' })); k.position.set(x, 2.55, 0.2); papanAngkat.add(k); }
}

// warga "@kamu" + beberapa tetangga dipasang diam di satu titik untuk kamera "warga"
const TITIK_W = new THREE.Vector3(-5, 0, 2);
const kodeDari = ch => ch.g.userData.pick && ch.g.userData.pick.data && ch.g.userData.pick.data.kode;
const semua = world.karakter().filter(ch => ch !== world.maskot());
const kamu = semua.find(ch => kodeDari(ch) === NASKAH.kamu);
const tetangga = semua.filter(ch => ch !== kamu).slice(0, 4);
const pasang = (ch, x, z, ry) => { ch.dikontrol = true; ch.g.position.set(x, 0, z); ch.g.rotation.y = ry; };
if (kamu) { pasang(kamu, TITIK_W.x, TITIK_W.z, 0.35); kamu._s = kamu.g.scale.x; kamu._lbl = kamu.g.children.find(o => o.isSprite); kamu._ls = kamu._lbl && kamu._lbl.scale.clone(); }
[[-7.3, 0.4, 0.6], [-2.9, 0.1, -0.4], [-8.1, 3.1, 0.9], [-1.9, 2.6, -0.7]].forEach(([x, z, r], k) => tetangga[k] && pasang(tetangga[k], x, z, r));

// label bangunan (bukan label warga) disembunyikan bila terlalu dekat kamera
const labelBangunan = [];
const kumpulLabel = () => { labelBangunan.length = 0; scene.traverse(o => { if (o.isSprite && !o.userData.dudukLabel && o.material.blending !== THREE.AdditiveBlending && !world.karakter().some(ch => ch.g === o.parent)) labelBangunan.push(o); }); };
kumpulLabel();

// ---------- proyek perumahan (video): rumah tumbuh per baris, ganti model lama → baru, mobil gratis muncul
let grupRumah = [], grupMobil = [], modelKini = kota.modelRumah === 'lama' ? 'lama' : 'baru';
function kumpulRumah() { grupRumah = []; grupMobil = []; scene.traverse(o => { if (o.userData.barisKawasan != null) grupRumah.push(o); if (o.userData.mobilKawasan != null) grupMobil.push(o); }); }
kumpulRumah();
function aturRumah(t, i) {
  const s = SEG[i], u = (t - mulai(i)) / (selesai(i) - mulai(i));
  const mdl = s.modelRumah || NASKAH.modelRumah || 'baru';
  if (mdl !== modelKini) { modelKini = mdl; kota.modelRumah = mdl === 'lama' ? 'lama' : ''; world.setKota(kota); kumpulLabel(); kumpulRumah(); penghuniKini = ''; }
  if (NASKAH.bangunRumah) {      // naskah baris "naik": [[baris 0–4, mulai 0–1, selesai 0–1], ...]
    for (const g of grupRumah) {
      const b = g.userData.barisKawasan; let p = 0;
      for (let k = 0; k <= i; k++) for (const [bb, a, z] of SEG[k].naik || []) if (bb === b || bb === 'semua') p = k < i ? 1 : Math.max(p, ease((u - a) / Math.max(0.01, z - a)));
      g.scale.y = Math.max(0.001, p); g.visible = p > 0.003;
      if (!NASKAH.mobilNanti) for (const m of grupMobil) if (m.userData.mobilKawasan === b) { m.scale.y = g.scale.y; m.visible = g.visible; }   // kendaraan ikut rumahnya
    }
  }
  if (NASKAH.mobilNanti) {       // naskah baris "mobil": [mulai, selesai] → mobil muncul (baris demi baris)
    let pm = 0;
    for (let k = 0; k <= i; k++) { const m = SEG[k].mobil; if (m) pm = k < i ? 1 : Math.min(1, Math.max(0, (u - m[0]) / Math.max(0.01, (m[1] ?? m[0] + 0.3) - m[0]))); }
    for (const g of grupMobil) { const q = Math.min(1, Math.max(0, pm * 1.5 - g.userData.mobilKawasan * 0.12)); g.scale.y = Math.max(0.001, q < 1 ? easeOut(q) * (1 + Math.sin(q * Math.PI) * 0.25) : 1); g.visible = q > 0.003; }
  }
}
// kerumunan tukang (ratusan, ringan): naskah "kerumunan": {n, area: [x0, z0, x1, z1]}; baris "kerumunan": true untuk menampilkan
const KER = (() => {
  const K = NASKAH.kerumunan; if (!K) return null;
  const n = K.n || 300, r = rng(11), [x0, z0, x1, z1] = K.area, g = new THREE.Group(); scene.add(g);
  const bagian = [
    [new THREE.BoxGeometry(0.4, 0.6, 0.25).translate(0, 0.86, 0), '#3a5a8c'],     // baju kerja
    [new THREE.BoxGeometry(0.46, 0.5, 0.29).translate(0, 0.9, 0), '#ff7a00'],     // rompi oranye
    [new THREE.BoxGeometry(0.47, 0.05, 0.3).translate(0, 0.8, 0), '#e8eef2'],     // garis reflektif bawah
    [new THREE.BoxGeometry(0.47, 0.05, 0.3).translate(0, 1.0, 0), '#e8eef2'],     // garis reflektif atas
    [new THREE.BoxGeometry(0.38, 0.56, 0.24).translate(0, 0.28, 0), '#3d405b'],   // celana
    [new THREE.SphereGeometry(0.2, 10, 8).translate(0, 1.36, 0), '#c98d5a'],      // kepala
    [new THREE.SphereGeometry(0.235, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.42, 0), '#ffd000'],   // helm proyek
    [new THREE.CylinderGeometry(0.29, 0.29, 0.03, 14).translate(0, 1.43, 0.03), '#ffd000'],                      // pinggiran helm
    [new THREE.BoxGeometry(0.1, 0.5, 0.1).translate(0, -0.22, 0), '#3a5a8c'],     // lengan palu (diputar)
  ];
  const ims = bagian.map(([geo, c]) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), n); m.castShadow = true; g.add(m); return m; });
  const orang = [];
  for (let k = 0; k < n; k++) orang.push({ x: x0 + r() * (x1 - x0), z: z0 + r() * (z1 - z0), ry: r() * 6.28, f: r() * 6.28, v: 5 + r() * 4, s: 0.85 + r() * 0.3 });
  const o = new THREE.Object3D(), lg = new THREE.Object3D();
  return { g, update(t) {
    orang.forEach((p, k) => {
      const ayun = Math.sin(t * p.v + p.f);
      o.position.set(p.x, Math.max(0, ayun) * 0.06, p.z); o.rotation.set(0, p.ry, Math.sin(t * 1.3 + p.f) * 0.05); o.scale.setScalar(p.s); o.updateMatrix();
      for (let j = 0; j < ims.length - 1; j++) ims[j].setMatrixAt(k, o.matrix);
      lg.position.set(0.28, 1.15, 0.05); lg.rotation.set(-1.0 - Math.max(0, ayun) * 1.2, 0, 0); lg.updateMatrix();
      ims[ims.length - 1].setMatrixAt(k, o.matrix.clone().multiply(lg.matrix));
    });
    ims.forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  } };
})();
// tukang dekat kamera (detail): naskah "tukangDekat": [[x, z, ry], ...]
const TUKANG_DEKAT = (NASKAH.tukangDekat || []).map(([x, z, ry], k) => {
  const c = makeCharUmum({ kulit: ['#c98d5a', '#a8714a', '#e0b08a'][k % 3], baju: ['#3a5a8c', '#5b6770', '#2f4f4f'][k % 3], celana: '#3d405b', rambut: '#1a1a1a' }, { helm: '#ffd000', rompi: ['#ff7a00', '#c6ff00', '#ff7a00'][k % 3] });
  c.scale.setScalar(0.62); c.position.set(x, 0, z); c.rotation.y = ry || 0; scene.add(c); return c;
});
// warga tidur di jalan / rumput (naskah "gelandangan": {n, area}; baris "gelandangan": true)
const GEL = (() => {
  const K = NASKAH.gelandangan; if (!K) return null;
  const n = K.n || 400, r = rng(23), [x0, z0, x1, z1] = K.area, g = new THREE.Group(); scene.add(g);
  const part = [
    [new THREE.BoxGeometry(0.5, 0.26, 1.15).translate(0, 0.13, 0.05), null],       // sarung / selimut (warna per orang)
    [new THREE.SphereGeometry(0.2, 10, 8).translate(0, 0.2, -0.68), '#c98d5a'],     // kepala
    [new THREE.BoxGeometry(0.42, 0.08, 0.3).translate(0, 0.04, -0.72), '#e9e2d0'],  // bantal kardus
  ];
  const SARUNG = ['#2a6f97', '#8d5a97', '#b5523b', '#3d6b3f', '#c9a227', '#5b4636', '#7f8c8d'];
  const ims = part.map(([geo, c]) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: c || '#ffffff', roughness: 0.9 }), n); m.castShadow = true; g.add(m); return m; });
  const o = new THREE.Object3D(), cl = new THREE.Color(), daftar = [];
  for (let k = 0; k < n; k++) {
    o.position.set(x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0)); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(0.9 + r() * 0.25); o.updateMatrix();
    ims.forEach(m => m.setMatrixAt(k, o.matrix)); ims[0].setColorAt(k, cl.set(SARUNG[Math.floor(r() * SARUNG.length)]));
    daftar.push(o.matrix.clone());
  }
  ims.forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); });
  return { g, ims, daftar };
})();
// monumen raksasa berisi nama warga (naskah "monumen": {x, z, nama: [...]}; baris "monumen": true)
const MON = (() => {
  const K = NASKAH.monumen; if (!K) return null;
  const g = new THREE.Group(); g.position.set(K.x, 0, K.z); scene.add(g);
  const emas = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.6, roughness: 0.35, emissive: '#5a4300', emissiveIntensity: 0.25 });
  const batu = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.7 });
  const kotak = (w, h, d, y, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.y = y + h / 2; b.castShadow = true; g.add(b); return b; };
  kotak(16, 0.6, 16, 0, batu); kotak(12.5, 0.6, 12.5, 0.6, batu); kotak(9, 0.6, 9, 1.2, batu);
  kotak(5.2, 12, 5.2, 1.8, batu); kotak(4.2, 8, 4.2, 13.8, batu); kotak(3, 5, 3, 21.8, batu);
  const puncak = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5, 4), emas); puncak.position.y = 29.3; puncak.rotation.y = Math.PI / 4; g.add(puncak);
  const bintang = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), emas); bintang.position.y = 32.6; g.add(bintang);
  // prasasti nama warga di 4 sisi
  const nama = K.nama || [];
  for (let sisi = 0; sisi < 4; sisi++) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1180; const c2 = cv.getContext('2d');
    c2.fillStyle = '#20304a'; c2.fillRect(0, 0, 512, 1180); c2.strokeStyle = '#d4af37'; c2.lineWidth = 14; c2.strokeRect(10, 10, 492, 1160);
    c2.fillStyle = '#ffd166'; c2.font = '900 38px sans-serif'; c2.textAlign = 'center'; c2.fillText('WARGA SIDOARJOVERSE', 256, 70);
    c2.font = '700 25px sans-serif'; c2.fillStyle = '#f4ecd8';
    for (let k = 0; k < 66; k++) { const nm = nama[(k * 4 + sisi) % Math.max(1, nama.length)] || ''; c2.fillText(nm, 128 + (k % 2) * 256, 120 + Math.floor(k / 2) * 32); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 10.6), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: 0.25 }));
    const a = sisi * Math.PI / 2; pl.position.set(Math.sin(a) * 2.62, 7.8, Math.cos(a) * 2.62); pl.rotation.y = a; g.add(pl);
  }
  g.visible = false; return g;
})();
function aturKerumunan(t, s) {
  if (GEL) GEL.g.visible = !!s.gelandangan;
  if (MON && MON.userData.rencana !== !!s.monumenRencana) {   // monumen rencana: tembus pandang (belum dibangun / tertunda)
    MON.userData.rencana = !!s.monumenRencana;
    MON.traverse(o => { if (o.isMesh) { if (!o.userData.mAsli) { o.userData.mAsli = o.material; o.userData.mTembus = o.material.clone(); o.userData.mTembus.transparent = true; o.userData.mTembus.opacity = 0.32; o.userData.mTembus.depthWrite = false; } o.material = MON.userData.rencana ? o.userData.mTembus : o.userData.mAsli; } });
  }
  if (MON) { MON.visible = !!s.monumen; if (s.monumen) { const u = Math.min(1, (t - mulai(segPada(t))) / 1.2); MON.scale.y = s.monumenNaik ? Math.max(0.01, easeOut(u)) : 1; MON.children.at(-6) && 0; } }
  if (KER) { KER.g.visible = !!s.kerumunan; if (s.kerumunan) KER.update(t); }
  TUKANG_DEKAT.forEach((c, k) => { c.visible = !!s.kerumunan; const a = c.userData.anim; a.arms[1].rotation.x = -1.2 + Math.abs(Math.sin(t * 7 + k)) * -1.1; a.arms[0].rotation.x = -0.4; });
}
// jalan tanah → aspal di tengah kalimat (naskah baris "aspal": fraksi)
const jalanAwal = !!kota.jalan;
function aturJalan(t) {
  let on = jalanAwal;
  SEG.forEach((sg, k) => { if (sg.aspal != null && t >= sg.start + sg.dur * sg.aspal) on = true; });
  if (on !== !!kota.jalan) { kota.jalan = on; world.setKota(kota); kumpulLabel(); }
}
// warga online (naskah "tamu": [{kode, nama, gender, kecamatan, pekerjaan, baris, tunda, dari:[x,z], ke:[x,z]}]) + gelembung chat (baris "chat": [[tunda, kode, teks]])
const TAMU = (NASKAH.tamu || []).map(d => Object.assign({ w: { kode: d.kode, nama: d.nama, gender: d.gender || 'L', kecamatan: d.kecamatan || 'Sidoarjo', pekerjaan: d.pekerjaan || 'Warga' } }, d));
const chatTerkirim = new Set();
// hantu sarung putih (naskah "hantu": {x, z}; baris "hantu": {dari: fraksi, ke: [x, z] (opsional), skala, kedip})
const hantu = new THREE.Group(); hantu.visible = false; scene.add(hantu);
{
  const putih = new THREE.MeshStandardMaterial({ color: '#f4f6f8', emissive: '#c9d6e3', emissiveIntensity: 0.55, roughness: 0.9, transparent: true, opacity: 0.93 });
  const badan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 1.7, 18, 1, true), putih); badan.position.y = 1.05; hantu.add(badan);
  const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.47, 20, 16), putih); kepala.position.y = 1.95; hantu.add(kepala);
  for (let k = 0; k < 6; k++) { const ek = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 8), putih); const a = k / 6 * Math.PI * 2; ek.position.set(Math.cos(a) * 0.68, 0.12, Math.sin(a) * 0.68); ek.rotation.x = Math.PI; hantu.add(ek); }
  const hitam = new THREE.MeshBasicMaterial({ color: '#16181d' });
  for (const x of [-0.16, 0.16]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), hitam); m.position.set(x, 2.02, 0.43); m.scale.set(1, 1.5, 0.5); hantu.add(m); }
  const sinar = new THREE.PointLight('#cfe3ff', 3, 7, 1.6); sinar.position.set(0, 1.6, 0.6); hantu.add(sinar);
}
const HANTU0 = NASKAH.hantu || { x: -17.7, z: 13.6 };
// cahaya senter misterius (naskah baris "cahaya": {dari: [x, z], ke: [x, z], mulai: 0–1, lama: 0–1})
const cahaya = new THREE.Group(); cahaya.visible = false; scene.add(cahaya);
{ const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); cahaya.add(b);
  const l = new THREE.PointLight('#ffe9a8', 60, 18, 1.4); cahaya.add(l);
  const g = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff1b0', transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); cahaya.add(g); }
function aturCahaya(t, s) {
  const h = s.cahaya; cahaya.visible = !!h; if (!h) return;
  const u = (t - s.start) / s.dur, m = h.mulai ?? 0, k = Math.min(1, Math.max(0, (u - m) / (h.lama ?? (1 - m))));
  cahaya.position.set(h.dari[0] + (h.ke[0] - h.dari[0]) * k, (h.y ?? 1.9) + Math.sin(t * 7) * 0.08, h.dari[1] + (h.ke[1] - h.dari[1]) * k);
  cahaya.children[1].intensity = 60 * (0.75 + 0.25 * Math.sin(t * 23) * Math.sin(t * 7.3));
  const w = h.warna || null; if (cahaya.userData.w !== w) { cahaya.userData.w = w; cahaya.children[0].material.color.set(w || '#fff6c8'); cahaya.children[1].color.set(w || '#ffe9a8'); cahaya.children[2].material.color.set(w || '#fff1b0'); }   // warna: mis. '#ff3b30' (benang abang)
}
// SEPUR nang rel (naskah "sepur": {di: [x, z], awal: d}) — baris "sepur": {dari: d0, ke: d1} → sepur mlaku teko jarak d0 nang d1 (meter teko titik "di" urut rel)
let SEPUR = null;
if (NASKAH.sepur) {
  const D0 = NASKAH.sepur.di; let best = null;
  for (const p of REL) { const h = haluskan(p); for (let k = 0; k < h.length; k++) { const d = Math.hypot(h[k][0] - D0[0], h[k][1] - D0[1]); if (!best || d < best.d) best = { d, h, k }; } }
  const h = best.h, cum = [0]; for (let k = 1; k < h.length; k++) cum.push(cum[k - 1] + Math.hypot(h[k][0] - h[k - 1][0], h[k][1] - h[k - 1][1]));
  const s0 = cum[best.k];
  const titik = s => { s = Math.max(0, Math.min(cum[cum.length - 1] - 0.01, s0 + s)); let k = 1; while (k < cum.length - 1 && cum[k] < s) k++; const u = (s - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1), a = h[k - 1], b = h[k];
    return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, ry: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.15 });
  const gerbong = (loko) => {
    const g = new THREE.Group(), L = 9;
    const kotak = (w, hh, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    kotak(2.6, 2.6, L, loko ? '#f28c28' : '#f4f1ea', 0, 1.9, 0);
    kotak(2.62, 0.5, L, '#0f4c5c', 0, 1.0, 0);
    kotak(2.3, 0.25, L - 0.4, '#8a96a3', 0, 3.3, 0);
    for (let z = -L / 2 + 1; z < L / 2 - 0.6; z += 1.6) for (const sx of [-1.315, 1.315]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.8, 1.1), new THREE.MeshStandardMaterial({ color: '#9fd8ee', emissive: '#2a5a6a', emissiveIntensity: 0.4 })); w.position.set(sx, 2.4, z); g.add(w); }
    for (const z of [-L / 2 + 1.4, L / 2 - 1.4]) for (const sx of [-0.75, 0.75]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 14), M('#222')); r.rotation.z = Math.PI / 2; r.position.set(sx, 0.62, z); g.add(r); }
    kotak(2.2, 0.35, L - 1, '#333', 0, 0.62, 0);
    if (loko) { kotak(2.4, 1.0, 0.1, '#16324f', 0, 2.6, L / 2 + 0.01); const lp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); lp.position.set(0, 1.6, L / 2 + 0.05); g.add(lp);
      const sg = signMesh('🦐 SIDOARJOVERSE 🐟', 7, 0.7, '#f28c28', '#ffffff'); for (const sx of [-1, 1]) { const m = sg.clone(); m.position.set(sx * 1.33, 1.85, 0); m.rotation.y = sx * Math.PI / 2; g.add(m); } }
    scene.add(g); return g;
  };
  const cars = [gerbong(true), gerbong(false), gerbong(false), gerbong(false)];
  SEPUR = { titik, cars, posisi: NASKAH.sepur.awal ?? 0, arah: NASKAH.sepur.arah || 1 };
}
function aturSepur(t, s) {
  if (!SEPUR) return;
  if (s.sepur) { const u = Math.min(1, Math.max(0, (t - s.start) / s.dur)), e = s.sepur.alus === false ? u : u * u * (3 - 2 * u) * 0.35 + u * 0.65; SEPUR.posisi = s.sepur.dari + (s.sepur.ke - s.sepur.dari) * e; SEPUR.arah = Math.sign(s.sepur.ke - s.sepur.dari) || 1; }
  const arah = SEPUR.arah || 1;
  SEPUR.cars.forEach((g, i) => { const p = SEPUR.titik(SEPUR.posisi - arah * i * 9.6); g.position.set(p.x, 0.25, p.z); g.rotation.y = p.ry + (arah < 0 ? Math.PI : 0); });
}
// Mbah Paijo, penjaga hutan (naskah "mbah": {x, z, ry}) — rambut & kumis putih, peci, sarung, senter. Baris "mbah": true → tampil;
// "mbahJalan": [[x, z], [x, z]] → berjalan; "mbahSenter": false → senter mati; "mbahTawa": true → bahu terguncang tertawa
let MBAH = null;
if (NASKAH.mbah) {
  const ch = makeCharUmum({ kulit: '#a8714a', baju: '#6b4f3a', celana: '#3a5a40', rambut: '#e8e8e8', kumis: true }, { peci: true });
  ch.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '2a1a10') { o.material = o.material.clone(); o.material.color.set('#eeeeee'); } });
  const senter = new THREE.Group();
  senter.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.36, 10), new THREE.MeshStandardMaterial({ color: '#222', metalness: 0.4 })));
  const kaca = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), new THREE.MeshBasicMaterial({ color: '#fff6c8' })); kaca.position.y = 0.181; kaca.rotation.x = -Math.PI / 2; senter.add(kaca);
  const sorot = new THREE.SpotLight('#ffe9a8', 80, 22, 0.42, 0.5, 1.3); sorot.position.y = 0.2; senter.add(sorot);
  const tgt = new THREE.Object3D(); tgt.position.set(0, 6, 0); senter.add(tgt); sorot.target = tgt;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff1b0', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.2; senter.add(glow);
  const muka = new THREE.PointLight('#ffd9a8', 7, 5, 1.6); muka.position.set(0, 2.2, 1.6); ch.add(muka);   // lampu muka (malam)
  senter.position.set(0.42, 1.05, 0.38); senter.rotation.x = 1.25; ch.add(senter);
  ch.position.set(NASKAH.mbah.x, 0, NASKAH.mbah.z); ch.rotation.y = NASKAH.mbah.ry || 0; ch.visible = false; scene.add(ch);
  MBAH = { ch, senter, sorot, glow, kaca };
}
function aturMbah(t, s) {
  if (!MBAH) return; MBAH.ch.visible = !!s.mbah; if (!s.mbah) return;
  const u = Math.min(1, Math.max(0, (t - s.start) / s.dur)), J = s.mbahJalan;
  if (J) { const k = Math.min(1, u / (s.mbahJalanLama ?? 1)); MBAH.ch.position.set(J[0][0] + (J[1][0] - J[0][0]) * k, Math.abs(Math.sin(t * 7)) * 0.05 * (k < 1), J[0][1] + (J[1][1] - J[0][1]) * k);
    if (k < 1) MBAH.ch.rotation.y = Math.atan2(J[1][0] - J[0][0], J[1][1] - J[0][1]); }
  if (s.mbahRy !== undefined) MBAH.ch.rotation.y = s.mbahRy;
  const nyala = s.mbahSenter !== false; MBAH.sorot.visible = nyala; MBAH.glow.visible = nyala; MBAH.kaca.material.color.set(nyala ? '#fff6c8' : '#555');
  MBAH.sorot.intensity = 80 * (0.85 + 0.15 * Math.sin(t * 19) * Math.sin(t * 5.3));
  MBAH.senter.rotation.x = (s.mbahSorot ?? 1.25) + Math.sin(t * 1.7) * 0.06;
  const anim = MBAH.ch.userData.anim; if (anim && anim.head) anim.head.rotation.x = s.mbahTawa ? Math.sin(t * 16) * 0.06 : Math.sin(t * 1.3) * 0.03;
  if (s.mbahTawa) MBAH.ch.position.y = Math.abs(Math.sin(t * 16)) * 0.03;
  if (MBAH.ch.userData.ekspresi) MBAH.ch.userData.ekspresi(s.mbahEkspresi || 'senang');
}
// kampus sekolah megah (naskah "sekolahMegah": {x, z, ry, nama}) — gedung 3 lantai, menara jam berkubah emas, pilar putih, gapura, air mancur
if (NASKAH.sekolahMegah) {
  const K = NASKAH.sekolahMegah, v = new VB(), g = new THREE.Group(); g.position.set(K.x, 0, K.z); g.rotation.y = K.ry || 0;
  const KRIM = '#f6f1e7', NAVY = '#1f3b73', EMAS = '#d9aa2b', PUTIH = '#ffffff';
  v.box(0, 0, -2, 72, 0.1, 54, '#e7e1d2');                                   // pelataran
  for (let z = 6; z < 26; z += 2) v.box(0, 0.1, z, 6, 0.04, 1.8, '#cfc6b2');   // jalan masuk
  // gedung utama 3 lantai
  v.box(0, 0, -16, 46, 1.2, 11, '#c9b99a').box(0, 1.2, -16, 44, 11, 10, KRIM);
  for (const y of [4.6, 8.4, 12.2]) v.box(0, y, -16, 44.6, 0.45, 10.6, NAVY);
  v.box(0, 12.6, -16, 45.4, 0.8, 11.4, EMAS);
  for (const fy of [1.9, 5.6, 9.4]) for (let x = -20; x <= 20; x += 2.6) if (Math.abs(x) > 8) v.box(x, fy, -10.94, 1.5, 2.2, 0.12, 'win');
  // sayap kiri-kanan
  for (const sx of [-1, 1]) {
    v.box(sx * 27, 0, -6, 11, 1, 24, '#c9b99a').box(sx * 27, 1, -6, 10, 8.4, 23, KRIM);
    for (const y of [4.6, 8.4]) v.box(sx * 27, y, -6, 10.6, 0.4, 23.6, NAVY);
    v.box(sx * 27, 9.4, -6, 10.8, 0.6, 23.8, EMAS);
    for (const fy of [1.9, 5.6]) for (let z = -15; z <= 4; z += 2.6) v.box(sx * (27 - 5.06), fy, z, 0.12, 2.2, 1.5, 'win');
    for (const fy of [1.9, 5.6]) for (let x = -3; x <= 3; x += 2.6) v.box(sx * 27 + x, fy, 5.56, 1.5, 2.2, 0.12, 'win');
  }
  // portiko berpilar + tangga
  for (let k = 0; k < 4; k++) v.box(0, k * 0.3, -8.6 + 1.4 - k * 0.35, 18 - k * 0.6, 0.3, 2.2, '#e9e2d2');
  for (let x = -7.5; x <= 7.5; x += 3) v.box(x, 1.2, -9.4, 1, 9.2, 1, PUTIH).box(x, 1.2, -9.4, 1.3, 0.5, 1.3, '#e9e2d2').box(x, 9.9, -9.4, 1.3, 0.5, 1.3, '#e9e2d2');
  v.box(0, 10.4, -10.4, 19, 1.4, 3.6, PUTIH).box(0, 11.8, -10.4, 15, 0.9, 3.2, PUTIH).box(0, 12.7, -10.4, 10, 0.7, 2.8, PUTIH).box(0, 10.4, -8.56, 19.2, 0.25, 0.1, EMAS);
  // menara jam berkubah emas
  v.box(0, 12.6, -16, 8, 9, 8, KRIM).box(0, 21.6, -16, 8.8, 0.6, 8.8, EMAS).box(0, 22.2, -16, 6, 2.6, 6, KRIM);
  v.bola(0, 24.4, -16, 6.4, 6, 6.4, EMAS).box(0, 29.8, -16, 0.25, 3.2, 0.25, EMAS).bola(0, 32.8, -16, 0.7, 0.7, 0.7, EMAS);
  // gapura + pagar
  for (const sx of [-1, 1]) {
    v.box(sx * 5, 0, 25, 2.2, 7.5, 2.2, NAVY).box(sx * 5, 7.5, 25, 2.8, 0.6, 2.8, EMAS).bola(sx * 5, 8.1, 25, 1.4, 1.4, 1.4, EMAS);
    v.box(sx * 20.5, 0, 25.6, 29, 1.3, 0.6, PUTIH); for (let x = 7; x <= 34; x += 3) v.box(sx * x, 0, 25.6, 0.5, 2.3, 0.7, EMAS);
  }
  v.box(0, 7.0, 25, 12.4, 1.6, 1.4, NAVY).box(0, 8.6, 25, 9, 0.4, 1.2, EMAS);
  // air mancur
  v.bola(0, 0.1, 14, 7, 1.2, 7, '#e9e2d2').bola(0, 0.6, 14, 6, 0.5, 6, '#5fb6d9').box(0, 0.6, 14, 1, 2.2, 1, PUTIH).bola(0, 2.8, 14, 2.4, 0.8, 2.4, '#e9e2d2').bola(0, 3.3, 14, 1.4, 1.6, 1.4, '#9fd8ee');
  // pohon palem sepanjang jalan + tiang bendera
  for (const sx of [-1, 1]) for (let z = 4; z <= 22; z += 4.5) { v.box(sx * 5, 0.1, z, 0.45, 6.5, 0.45, '#8a6a46'); v.bola(sx * 5, 6.2, z, 3.6, 1.4, 3.6, '#2f7a3a').bola(sx * 5, 6.8, z, 2.2, 1.3, 2.2, '#3f8f45'); }
  v.box(10, 0.1, 14, 0.25, 13, 0.25, '#dddddd').box(11.2, 11.6, 14, 2.2, 0.7, 0.06, '#e63946').box(11.2, 10.9, 14, 2.2, 0.7, 0.06, PUTIH);
  for (const sx of [-1, 1]) for (let z = 2; z <= 22; z += 6.5) v.box(sx * 9, 0.1, z, 0.2, 4, 0.2, '#333').box(sx * 9, 4.1, z, 0.6, 0.4, 0.6, 'lamp');
  const m = v.build(); g.add(m);
  const nama = (K.nama || 'SEKOLAH BEBAZ').toUpperCase();
  const s1 = signMesh(nama, 14, 1.6, NAVY, '#f5c518'); s1.position.set(0, 11.1, -8.5); g.add(s1);
  const s2 = signMesh(nama, 10.8, 1.25, NAVY, '#f5c518'); s2.position.set(0, 7.8, 25.75); g.add(s2);
  const s3 = signMesh(nama, 10.8, 1.25, NAVY, '#f5c518'); s3.position.set(0, 7.8, 24.25); s3.rotation.y = Math.PI; g.add(s3);
  const jam = signMesh('🕒', 3.4, 3.4, '#fffaf0', NAVY); jam.position.set(0, 18.2, -11.95); g.add(jam);
  world.scene.add(g);
}
// tumpeng selametan (naskah "tumpeng": {x, z}) — tumpeng kuning nang tampah + lauk, tikar, kembang
if (NASKAH.tumpeng) {
  const T = NASKAH.tumpeng, g = new THREE.Group(); g.position.set(T.x, 0, T.z); const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const rumput = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 0.04, 48), M('#7fb069')); rumput.position.y = 0.12; g.add(rumput);
  const tikar = new THREE.Mesh(new THREE.BoxGeometry(7, 0.06, 7), M('#c9a86a')); tikar.position.y = 0.16; g.add(tikar);
  for (let i = -3; i <= 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(7, 0.065, 0.08), M('#a8864a')); l.position.set(0, 0.035, i); g.add(l); }
  const meja = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.6, 24), M('#7a5230')); meja.position.y = 0.36; g.add(meja);
  const tampah = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.15, 0.14, 32), M('#d9b26a')); tampah.position.y = 0.73; g.add(tampah);
  const daun = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.02, 24), M('#3f7d34')); daun.position.y = 0.81; g.add(daun);
  const nasi = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 28), M('#f2c230')); nasi.position.y = 1.57; g.add(nasi);
  const pucuk = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 12), M('#c8321f')); pucuk.position.y = 2.42; g.add(pucuk);
  const lauk = [['#f6efe0', 0.13], ['#8a4b1f', 0.12], ['#c97b3a', 0.12], ['#2f6b2f', 0.11], ['#e63946', 0.08], ['#f4a261', 0.12]];
  for (let k = 0; k < 18; k++) { const [c, r] = lauk[k % lauk.length], a = k / 18 * Math.PI * 2; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), M(c)); m.position.set(Math.cos(a) * 0.95, 0.88, Math.sin(a) * 0.95); m.scale.y = 0.7; g.add(m); }
  scene.add(g);
}
// Kepala Sekolah Bebaz (collab resmi): peci, rambut samping abu-abu, kacamata emas, kumis tebal, batik biru-kuning, lanyard KEPSEK.
// baris "kepsekDi": [x, z, ry] → berdiri di kota; "kepsekKelas": [x, z, ry] → di ruang kelas; "kepsekLambai": true → melambai
function buatKepsek() {
  const ch = makeCharUmum({ kulit: '#e9a46b', baju: '#3a4a8f', celana: '#2f3550', rambut: '#9a9a9a', kacamata: true, bingkai: '#e0b323', kumis: true, kumisTebal: true }, { peci: true, batik: 'kepsek', jam: true });
  const tali = new THREE.MeshStandardMaterial({ color: '#d62828' });
  for (const sx of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.02), tali); t.position.set(sx * 0.09, 1.5, 0.245); t.rotation.z = -sx * 0.32; ch.add(t); }
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 150; const g = cv.getContext('2d');
  g.fillStyle = '#111'; g.fillRect(0, 0, 128, 150); g.fillStyle = '#f5b700'; g.fillRect(6, 6, 116, 138);
  g.fillStyle = '#d98a2b'; g.beginPath(); g.arc(64, 58, 30, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = '900 22px system-ui'; g.textAlign = 'center'; g.fillText('KEPSEK', 64, 126);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const kartu = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.235), new THREE.MeshBasicMaterial({ map: tx })); kartu.position.set(0, 1.2, 0.27); ch.add(kartu);
  ch.userData.ekspresi && ch.userData.ekspresi('normal'); ch.visible = false; return ch;
}
let KEPSEK = null, KEPSEK2 = null;
function aturKepsek(t, s) {
  for (const [k, pos] of [[KEPSEK, s.kepsekDi], [KEPSEK2, s.kepsekKelas]]) {
    if (!k) continue; k.visible = !!pos; if (!pos) continue;
    k.position.set(pos[0], Math.abs(Math.sin(t * 2)) * 0.01, pos[1]); k.rotation.y = pos[2] || 0;
    const a = k.userData.anim; if (a && a.arms && a.arms[1]) a.arms[1].rotation.z = s.kepsekLambai ? -(2.5 + Math.sin(t * 8) * 0.35) : 0;
    if (a && a.head) a.head.rotation.y = Math.sin(t * 0.9) * 0.08;
    k.userData.ekspresi && k.userData.ekspresi(s.kepsekEkspresi || 'senang');
  }
}
// kunang-kunang (naskah "kunang": [{x, z, r, n, y}]); baris "kunang": true → tampil, berkelip & melayang
const KUNANG = [];
{ const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.25, 'rgba(220,255,120,0.9)'); gr.addColorStop(1, 'rgba(160,255,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  for (const K of NASKAH.kunang || []) { const r = rng('kunang' + K.x + K.z);
    for (let j = 0; j < (K.n || 60); j++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#d8ff7a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const a = r() * 6.28, rr = Math.sqrt(r()) * (K.r || 10); sp.userData = { x: K.x + Math.cos(a) * rr, z: K.z + Math.sin(a) * rr, y: (K.y ?? 0.6) + r() * 2.6, ph: r() * 6.28, sp: 0.4 + r() * 0.8, uk: 0.18 + r() * 0.16 };
      sp.visible = false; scene.add(sp); KUNANG.push(sp); } } }
const LAMPU_KUNANG = (NASKAH.kunang || []).map(K => { const l = new THREE.PointLight('#f3e9b0', 0, (K.r || 10) * 2.2, 1.2); l.position.set(K.x, 2.2, K.z); scene.add(l); return l; });
function aturKunang(t, s) {
  LAMPU_KUNANG.forEach((l, i) => l.intensity = s.kunang ? 9 * (0.85 + 0.15 * Math.sin(t * 2 + i)) : 0);
  for (const k of KUNANG) { k.visible = !!s.kunang; if (!k.visible) continue; const d = k.userData;
    k.position.set(d.x + Math.sin(t * d.sp + d.ph) * 0.8, d.y + Math.sin(t * d.sp * 1.3 + d.ph * 2) * 0.35, d.z + Math.cos(t * d.sp * 0.8 + d.ph) * 0.8);
    const kedip = Math.max(0, Math.sin(t * (1.5 + d.sp) + d.ph)); k.material.opacity = 0.15 + 0.85 * kedip; k.scale.setScalar(d.uk * (0.6 + 0.6 * kedip)); }
}
function aturHantu(t, s) {
  const h = s.hantu; if (!h) { hantu.visible = false; return; }
  const u = (t - s.start) / s.dur; if (u < (h.dari || 0)) { hantu.visible = false; return; }
  const k = ease(Math.min(1, (u - (h.dari || 0)) / Math.max(0.05, (h.lama || 0.6)))), ke = h.ke || [HANTU0.x, HANTU0.z];
  hantu.visible = !h.kedip || Math.sin(t * 37) + Math.sin(t * 23) > -0.6;
  hantu.position.set(HANTU0.x + (ke[0] - HANTU0.x) * k, 0.35 + Math.sin(t * 2.6) * 0.18, HANTU0.z + (ke[1] - HANTU0.z) * k);
  hantu.scale.setScalar(h.skala || 1); hantu.rotation.y = Math.atan2(camera.position.x - hantu.position.x, camera.position.z - hantu.position.z) + Math.sin(t * 1.7) * 0.15;
}
// penghuni rumah (naskah baris "isi": [[tunda, idRumah, {nama, kode, gender}]] → papan nama di depan rumah, kumulatif)
let penghuniKini = '';
function aturPenghuni(t) {
  const map = {};
  SEG.forEach(sg => (sg.isi || []).forEach(([tunda, id, p]) => { if (t >= sg.start + tunda) map[id] = Object.assign({ gender: 'L', kecamatan: 'Sidoarjo', pekerjaan: 'Warga' }, p); }));
  const kunci = JSON.stringify(map);
  if (kunci !== penghuniKini) {
    penghuniKini = kunci; world.setPenghuni(map, NASKAH.kodeSaya || '');
    // papan nama rumah dibuat untuk layar HP; di video dikecilkan supaya tidak saling tumpuk
    scene.traverse(o => { const sp = o.userData && o.userData.papanRumah; if (sp && !sp.userData.kecil) { sp.scale.multiplyScalar(NASKAH.skalaPapan || 0.72); sp.userData.kecil = true; } });
    kumpulLabel();
  }
  return Object.keys(map).length;
}
// bagian dalam rumah (naskah "dalam": {rumah: id, p: {...}}; kamera "dalam")
let DALAM = null;
if (NASKAH.dalam) {
  const rmh = kota.bangunan.find(b => b.id === NASKAH.dalam.rumah) || { id: 'rumah', nama: 'Rumah' };
  DALAM = adeganRumah(rmh, NASKAH.dalam.p || null);
  DALAM.cam = new THREE.PerspectiveCamera(58, W / H, 0.1, 60);
  if (DALAM.ch) { DALAM.ch.position.set(1.0, 0, 1.7); DALAM.ch.rotation.y = -0.3; }
}
// ruang kelas sekolah (naskah "kelas": {sekolah: {nama}, saya: {nama, gender}, peran: 'guru'|'murid'}); baris "kelas": true + "kam" → kamera di dalam kelas
// baris "angkatTangan": true → murid-murid angkat tangan bergantian; "darjoKelas": [x, z, ry] → Cak Darjo ikut di kelas
if (NASKAH.kelas && !DALAM) {
  const K = NASKAH.kelas; DALAM = adeganSekolah(K.sekolah, Object.assign({ pekerjaan: K.peran === 'guru' ? 'Guru' : 'Pelajar', kode: 'SDA-GURU01' }, K.saya), K.peran || 'guru');
  DALAM.cam = new THREE.PerspectiveCamera(58, W / H, 0.1, 60); DALAM.kelas = true;
}
KEPSEK = NASKAH.kepsek ? buatKepsek() : null; KEPSEK2 = NASKAH.kepsek && DALAM && DALAM.kelas ? buatKepsek() : null;
if (KEPSEK) scene.add(KEPSEK); if (KEPSEK2) DALAM.scene.add(KEPSEK2);
// galeri Museum Benang Merah (naskah "museumDalam": {nama, karya: [{nama, judul, isi}]}); baris "museumDalam": true + "kam" → kamera di dalam galeri
if (NASKAH.museumDalam && !DALAM) {
  const M = NASKAH.museumDalam, a = adeganMuseum({ nama: M.nama }, M.karya || []);
  DALAM = { scene: a.scene, cam: new THREE.PerspectiveCamera(58, W / H, 0.1, 80), knot: a.knot };
}
function aturKelas(t, s) {
  if (!DALAM || !DALAM.kelas) return;
  for (const m of DALAM.murid) { m.ch.position.y = Math.abs(Math.sin(t * 1.7 + m.ph)) * 0.015;
    if (m.tangan) m.tangan.rotation.z = s.angkatTangan && Math.sin(t * 1.3 + m.ph) > 0.1 ? Math.sign(m.tangan.position.x || 1) * (2.6 + Math.sin(t * 9 + m.ph) * 0.2) : 0; }
}
function aturTamu(t) {
  for (const d of TAMU) {
    const sg = SEG[d.baris]; if (!sg) continue;
    const t0 = mulai(d.baris) + (d.tunda || 0); if (t < t0) continue;
    const u = Math.min(1, (t - t0) / (d.lama || 2.6)), e = ease(u);
    const x = d.dari[0] + (d.ke[0] - d.dari[0]) * e, z = d.dari[1] + (d.ke[1] - d.dari[1]) * e;
    const ry = u < 1 ? Math.atan2(d.ke[0] - d.dari[0], d.ke[1] - d.dari[1]) : (d.ry ?? 0.4);
    world.tamu(d.kode, { w: d.w, x, z, ry, j: u < 1 });
    if (!d._kecil) {   // label 🟢 dibuat untuk layar HP; di video dikecilkan supaya seukuran label warga lain
      const ch = world.karakter().find(c => c.g.userData.pick && c.g.userData.pick.data && c.g.userData.pick.data.kode === d.kode);
      const lb = ch && ch.g.children.find(o => o.isSprite);
      if (lb) { lb.scale.multiplyScalar(d.skalaLabel || 0.5); d._kecil = true; }
    }
  }
  SEG.forEach((sg, k) => (sg.chat || []).forEach(([tunda, kode, teks], j) => {
    const id = k + ':' + j; if (!chatTerkirim.has(id) && t >= sg.start + tunda) { chatTerkirim.add(id); world.gelembung(kode, teks); }
  }));
}
const _wp = new THREE.Vector3();
// ------------------------------------------------------------ util
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const easeOut = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const popS = (t, t0, d = 0.28) => { const x = (t - t0) / d; if (x <= 0) return 0; if (x >= 1) return 1; const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------ kamera: setiap jenis = titik awal → akhir
const LIHAT_D = V(0, 1.95, 0.6);   // tinggi wajah Cak Darjo (gaya figur premium)
// PANGGUNG (naskah "panggung": [x, z, ry]): Cak Darjo + kamera closeup/medium/papan/mundur/udara dipindah nang lokasi iki (mis. alun-alun)
const PG = NASKAH.panggung ? { x: NASKAH.panggung[0], z: NASKAH.panggung[1], ry: NASKAH.panggung[2] || 0 } : null;
function keP(v) { if (!PG) return v; const c = Math.cos(PG.ry), sn = Math.sin(PG.ry); return V(PG.x + v.x * c + v.z * sn, v.y, PG.z - v.x * sn + v.z * c); }
function bidikan(jenis, sebelum) {
  const hs = bidikanAsli(jenis, sebelum), j0 = String(jenis || 'closeup').split(':')[0];
  if (!PG || !['closeup', 'medium', 'papan', 'mundur', 'udara', 'warga'].includes(j0)) return hs;
  const geser = q => ({ ...q, pos: keP(q.pos), look: keP(q.look) });
  return { ...hs, a: j0 === 'mundur' ? hs.a : geser(hs.a), b: geser(hs.b) };   // mundur: titik awal = kamera sakdurunge (wis nang panggung)
}
function bidikanAsli(jenis, sebelum) {
  const sb = sebelum || { pos: V(0, 2.1, 4.6), look: LIHAT_D.clone() };
  const [j, arg] = String(jenis || 'closeup').split(':');
  switch (j) {
    case 'medium': return { a: { pos: V(0.4, 1.95, 6.6), look: V(0, 1.6, 0.6) }, b: { pos: V(0.9, 1.95, 6.1), look: V(0, 1.6, 0.6) }, e: ease };
    case 'mundur': return { a: sb, b: { pos: V(9, 13, 21), look: V(0, 0.4, -5) }, e: easeOut };
    case 'udara': return { a: { pos: V(9, 13, 21), look: V(0, 0.4, -5) }, b: { pos: V(-5, 15, 21), look: V(-2, 0, -7) }, e: ease };
    case 'atas': return { a: { pos: V(lahanB.x + 4, 9, lahanB.z + 12), look: V(lahanB.x + 2, 0, lahanB.z + 3) }, b: { pos: V(+lahanB.x, 25, lahanB.z + 11), look: V(+lahanB.x, 0, +lahanB.z) }, e: easeOut };
    case 'papan': return { a: { pos: V(0.3, 2.35, 7.9), look: V(0, 2.05, 0.6) }, b: { pos: V(0.6, 2.35, 7.3), look: V(0, 2.05, 0.6) }, e: ease };
    case 'warga': return { a: { pos: V(-2.6, 3.1, 9.6), look: V(-5, 1.25, 2) }, b: { pos: V(-3.4, 2.7, 8.4), look: V(-5, 1.3, 2) }, e: ease };
    case 'cctv': {     // kamera pengawas di pojok: cctv:<id rumah>
      const b = kota.bangunan.find(x => x.id === arg) || { x: -17.7, z: 11.2 }, bx = +b.x, bz = +b.z;
      return { a: { pos: V(bx - 5.5, 8.5, bz + 9.5), look: V(bx - 0.2, 0.6, bz + 4.6) }, b: { pos: V(bx - 5.5, 8.5, bz + 9.5), look: V(bx, 0.6, bz + 4.8) }, e: ease, cctv: true };
    }
    case 'sinema': {   // shot sinematik kota: sinema:drone | sinema:jalan | sinema:putar:<id> | sinema:pintu:<id>
      const [, jenisS, id] = String(jenis).split(':');
      const b = kota.bangunan.find(x => x.id === id) || { x: 0, z: 0 }, bx = +b.x, bz = +b.z;
      if (jenisS === 'drone') return { a: { pos: V(42, 34, 44), look: V(0, 0, 2) }, b: { pos: V(-18, 27, 46), look: V(-10, 0, 4) }, e: ease };
      if (jenisS === 'jalan') return { a: { pos: V(6, 1.7, 22), look: V(-8, 1.4, 12) }, b: { pos: V(-4, 1.7, 18.5), look: V(bx || -17.7, 1.6, bz || 11.2) }, e: ease };
      if (jenisS === 'putar') { const R = 15, h = 6, a0 = 0.15, a1 = 1.05;
        return { a: { pos: V(bx + Math.sin(a0) * R, h, bz + Math.cos(a0) * R), look: V(bx, 1.4, bz) }, b: { pos: V(bx + Math.sin(a1) * R, h - 1.5, bz + Math.cos(a1) * R), look: V(bx, 1.4, bz) }, e: ease, putar: { bx, bz, R, h, a0, a1 } }; }
      if (jenisS === 'pintu') return { a: { pos: V(bx + 3.5, 2.6, bz + 14), look: V(bx, 1.5, bz + 1) }, b: { pos: V(bx + 0.8, 1.9, bz + 7.2), look: V(bx, 1.5, bz + 1) }, e: ease };
      return { a: { pos: V(30, 25, 35), look: V(0, 0, 0) }, b: { pos: V(20, 20, 30), look: V(0, 0, 0) }, e: ease };
    }
    case 'rumah': {   // review deretan rumah satu blok (mis. rumah:blokA)
      const bl = (arg || 'blokA').replace(/^blok/i, ''), rs = kota.bangunan.filter(b => b.blok === bl);
      const cx = rs.length ? rs.reduce((a, b) => a + +b.x, 0) / rs.length : -22, cz = rs.length ? rs.reduce((a, b) => a + +b.z, 0) / rs.length : 8;
      return { a: { pos: V(cx - 5, 21, cz + 35), look: V(cx - 0.5, 1.5, cz) }, b: { pos: V(cx + 5, 19, cz + 33), look: V(cx - 0.5, 1.5, cz) }, e: ease };
    }
    case 'dalam': return { a: { pos: V(0.5, 3.1, 12.5), look: V(-0.3, 1.3, -0.6) }, b: { pos: V(0, 2.7, 10.2), look: V(-0.3, 1.25, -0.6) }, e: easeOut, dalam: true };
    case 'ramai': return { a: { pos: V(3.0, 5.2, 17.0), look: V(0, 0.9, 3.4) }, b: { pos: V(1.9, 4.7, 15.4), look: V(0, 0.9, 3.4) }, e: ease };   // warga online di alun-alun
    case 'ayam': return { a: { pos: V(2.6, 1.3, 5.2), look: V(0.9, 0.7, 1.3) }, b: { pos: V(2.2, 1.05, 4.4), look: V(0.9, 0.7, 1.3) }, e: ease };
    case 'bangunan': {
      const b = kota.bangunan.find(x => x.id === arg) || lahanB;
      return { a: { pos: V(+b.x - 4, 15, +b.z + 24), look: V(+b.x, 0.8, +b.z) }, b: { pos: V(+b.x - 2, 12, +b.z + 19), look: V(+b.x, 1.0, +b.z) }, e: ease };
    }
    default: return { a: { pos: V(0, 2.2, 5.6), look: LIHAT_D.clone() }, b: { pos: V(0, 2.18, 4.9), look: LIHAT_D.clone() }, e: ease }; // closeup
  }
}
// kamera bebas dari naskah: "kam": [[posA], [lihatA], [posB], [lihatB]] atau {"putar": [x, z, R, tinggi, sudut0, sudut1], "lihat": [x, y, z]}
function kamBebas(k) {
  if (Array.isArray(k)) return { a: { pos: V(...k[0]), look: V(...k[1]) }, b: { pos: V(...k[2]), look: V(...k[3]) }, e: ease };
  const [bx, bz, R, h, a0, a1] = k.putar, L = V(...(k.lihat || [bx, 1.4, bz]));
  return { a: { pos: V(bx, h, bz + R), look: L }, b: { pos: V(bx, h, bz + R), look: L.clone() }, e: ease, putar: { bx, bz, R, h, a0, a1 } };
}
const SHOT = []; { let prev = null; for (const s of SEG) { if (s.kamSeq) { const q = s.kamSeq.map(kamBebas); SHOT.push(Object.assign({}, q[0], { seq: q })); prev = q[q.length - 1].b; continue; } const b = s.jalur ? { jalur: buatJalur(s.jalur), a: { pos: V(0, 2, 0), look: V(0, 2, 1) }, b: { pos: V(0, 2, 0), look: V(0, 2, 1) }, e: ease } : s.kam ? Object.assign(kamBebas(s.kam), { cctv: /^cctv/.test(String(s.kamera)), dalam: !!(s.kelas || s.museumDalam) }) : bidikan(s.kamera, prev); SHOT.push(b); prev = b.b; } }
// ---- kamera jalan kaki orang pertama (found footage): "jalur": [[x,z],...], "tinggi", "lihat": [x,y,z], "lihatDari": fraksi, "toleh": [[fraksi, derajat]...], "jalanSampai": fraksi, "goyang", "fov"
function buatJalur(pts) { const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return { pts, cum, total: cum[cum.length - 1] || 0.001 }; }
function titikJalur(J, d) {
  const { pts, cum } = J; d = Math.max(0, d);
  for (let k = 1; k < pts.length; k++) if (d <= cum[k] || k === pts.length - 1) { const u = (d - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1); return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * u, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * u]; }
  return pts[0];
}
let fovSkr = 40;
function aturFov(f) { if (Math.abs(f - fovSkr) > 0.01) { fovSkr = f; camera.fov = f; camera.updateProjectionMatrix(); } }
function kameraJalur(t, i, sh) {
  const s = SEG[i], J = sh.jalur, T0 = mulai(i), T1 = selesai(i), fr = (t - T0) / Math.max(0.01, T1 - T0);
  aturFov(s.fov ?? 62);
  const u = Math.min(1, fr / (s.jalanSampai ?? 1)), d = J.total * (s.halus === false ? u : ease(u)), [px, pz] = titikJalur(J, d);
  let [fx, fz] = titikJalur(J, d + 5); if (Math.hypot(fx - px, fz - pz) < 1) { const n = J.pts.length, a = J.pts[n - 2] || J.pts[0], b = J.pts[n - 1]; fx = px + (b[0] - a[0]); fz = pz + (b[1] - a[1]); }
  const g = s.goyang ?? 1, gerak = u < 1;
  const y = (s.tinggi ?? 1.65) + (gerak ? Math.abs(Math.sin(d * 1.7)) * 0.07 * g : 0) + Math.sin(t * 1.3) * 0.012 * g;
  const ayun = gerak ? Math.sin(d * 0.85) * 0.05 * g : 0;
  camera.position.set(px + ayun, y, pz);
  const L = new THREE.Vector3(fx, y - 0.1, fz);
  if (s.lihat) { const k = ease((fr - (s.lihatDari ?? 0)) / 0.18); L.lerp(V(...s.lihat), k); }
  if (s.toleh) { const kf = s.toleh; let deg = kf[0][1]; for (let k = 1; k < kf.length; k++) if (fr >= kf[k - 1][0]) deg = kf[k - 1][1] + (kf[k][1] - kf[k - 1][1]) * ease((fr - kf[k - 1][0]) / ((kf[k][0] - kf[k - 1][0]) || 1));
    const a = deg * Math.PI / 180, dx = L.x - px, dz = L.z - pz; L.x = px + dx * Math.cos(a) + dz * Math.sin(a); L.z = pz - dx * Math.sin(a) + dz * Math.cos(a); }
  L.x += (Math.sin(t * 2.3) * 0.05 + Math.sin(t * 5.7) * 0.02) * g; L.y += (Math.sin(t * 3.1) * 0.04 + Math.sin(t * 7.3) * 0.015) * g;
  if (i !== jalurSeg.i) { jalurSeg.awal = (jalurSeg.L && !s.glitch && SHOT[i - 1] && SHOT[i - 1].jalur) ? jalurSeg.L.clone() : null; jalurSeg.i = i; }
  if (jalurSeg.awal) { const k = ease((t - T0) / 0.9); if (k < 1) L.lerp(jalurSeg.awal, 1 - k); }   // tanpa lompatan arah pandang antar adegan
  jalurSeg.L = L.clone();
  camera.lookAt(L); camera.rotateZ(Math.sin(t * 1.1) * 0.015 * g);
  if (NASKAH.kabutIkut) world.ikutKamera(px, pz);
}
const jalurSeg = { i: -1, L: null, awal: null };
function kamera(t) {
  const i = segPada(t), sh = SHOT[i];
  if (SEG[i].vlog) { kameraVlog(t, i); return; }
  if (sh.seq) {   // montase: baris "kamSeq": [[posA, lihatA, posB, lihatB], ...] → potongan kamera sama panjang dalam satu kalimat
    const n = sh.seq.length, u = Math.min(0.9999, Math.max(0, (t - mulai(i)) / Math.max(0.01, selesai(i) - mulai(i))));
    let k = Math.floor(u * n), lu = u * n - k;
    const bagi = SEG[i].kamBagi;   // "kamBagi": [0, 0.4, 0.7] → wektu mulai saben shot (fraksi), gerak alus (ease)
    if (bagi) { k = 0; bagi.forEach((b, j) => { if (u >= b) k = j; }); const b1 = bagi[k + 1] ?? 1; lu = ease((u - bagi[k]) / Math.max(0.01, b1 - bagi[k])); }
    const q = sh.seq[k];
    aturFov((SEG[i].kamFov && SEG[i].kamFov[k]) ?? SEG[i].fov ?? 46); camera.position.copy(q.a.pos).lerp(q.b.pos, lu);
    const L = q.a.look.clone().lerp(q.b.look, lu); if (SEG[i].goyang) { const gy = goyangTangan(t, SEG[i].goyang); camera.position.x += gy.px; camera.position.y += gy.py; L.x += gy.lx; L.y += gy.ly; } camera.lookAt(L); if (SEG[i].goyang) camera.rotateZ(goyangTangan(t, SEG[i].goyang).roll); if (NASKAH.kabutIkut) world.ikutKamera(L.x, L.z); return;
  }
  if (sh.jalur) { kameraJalur(t, i, sh); return; }
  aturFov(SEG[i].fov ?? 40);
  const d = Math.max(0.3, Math.min(selesai(i) - mulai(i), sh.e === easeOut ? 1.6 : 99));
  const k = sh.e((t - mulai(i)) / d);
  const cam = sh.dalam && DALAM ? DALAM.cam : camera;
  cam.position.copy(sh.a.pos).lerp(sh.b.pos, k);
  if (sh.putar) { const o = sh.putar, a = o.a0 + (o.a1 - o.a0) * k; cam.position.set(o.bx + Math.sin(a) * o.R, o.h - 1.5 * k, o.bz + Math.cos(a) * o.R); }
  const L = sh.a.look.clone().lerp(sh.b.look, k);
  if (NASKAH.handycam) { L.x += Math.sin(t * 2.3) * 0.03 + Math.sin(t * 5.7) * 0.012; L.y += Math.sin(t * 3.1) * 0.025; }
  if (SEG[i].goyang) { const gy = goyangTangan(t, SEG[i].goyang); cam.position.x += gy.px; cam.position.y += gy.py; cam.position.z += gy.pz; L.x += gy.lx; L.y += gy.ly; }
  cam.lookAt(L); if (NASKAH.handycam) cam.rotateZ(Math.sin(t * 1.1) * 0.012);
  if (SEG[i].goyang) cam.rotateZ(goyangTangan(t, SEG[i].goyang).roll);
  if (NASKAH.kabutIkut && !sh.dalam) world.ikutKamera(L.x, L.z);
}

// ------------------------------------------------------------ VLOG (Cak Darjo + Cak Deny ngevlog, kamera dicekel tangan)
// naskah "deny": true → Cak Deny (helm oren) melu. Baris:
//  "aktor": {"darjo": [[x,z],...], "deny": [[x,z],...] | jarak-jejer (angka, + = tengen), "sampai": fraksi mandheg, "hadap": [x,z] | sudut,
//            "y": dhuwur lemah, "mudun": dhuwur awal (mudun teko kapsul), "tunjuk": fraksi (Darjo nunjuk), "jingkrak": true, "sepur": {"gerbong": k, "darjo": [lx,lz,ry], "deny": [lx,lz,ry]}}
//  "vlog": {"mode": "selfie|ngarep|samping|pov|sepur|jendela|ikutSepur", "jarak", "dhuwur", "sisi", "lihat": [x,y,z], "flip": fraksi, "toleh": derajat, "lihatDarjo": true, "fov", "goyang"}
//  "goyang": angka → kamera kam/kamSeq goyang alus kayak dicekel tangan (drone: 0.3)
const DENY = NASKAH.deny ? makeCharUmum({ kulit: '#e0ac69', baju: '#0f4c5c', celana: '#2b2d42', rambut: '#1a1a1a' }, { helm: '#f28c28', kaos: '#f6f4ef' }) : null;
const lampuVlog = new THREE.PointLight('#ffe7c2', 0, 10, 1.3); scene.add(lampuVlog);
function goyangTangan(t, g, langkah) {   // goyang alus: pirang gelombang sinus campur (gak periodik), plus ayunan langkah
  const n = (a, b, c) => Math.sin(t * a + b) * c;
  return {
    px: (n(1.7, 0.3, 0.035) + n(4.3, 1.1, 0.012)) * g, py: (n(2.1, 2.0, 0.03) + n(5.9, 0.4, 0.01)) * g + (langkah != null ? Math.abs(Math.sin(langkah * 2.2)) * 0.07 * g : 0), pz: n(1.3, 4.0, 0.03) * g,
    lx: (n(2.3, 0.7, 0.05) + n(6.1, 2.2, 0.016)) * g, ly: (n(3.1, 1.3, 0.04) + n(7.7, 0.2, 0.013)) * g + (langkah != null ? Math.sin(langkah * 2.2) * 0.03 * g : 0),
    roll: (n(1.1, 0.5, 0.02) + n(3.7, 1.0, 0.007)) * g + (langkah != null ? Math.sin(langkah * 1.1) * 0.012 * g : 0),
  };
}
const jalurCache = new Map();
const jalurDari = pts => { const k = JSON.stringify(pts); if (!jalurCache.has(k)) jalurCache.set(k, buatJalur(pts.length > 1 ? pts : [pts[0], [pts[0][0], pts[0][1] + 0.001]])); return jalurCache.get(k); };
// posisi aktor (Darjo/Deny) nang wektu t: {x, z, y, ry, gerak, langkah}
function aktorPada(t, i, siapa) {
  const s = SEG[i], A = s.aktor; if (!A) return null;
  const T0 = mulai(i), T1 = selesai(i), fr = Math.min(1, Math.max(0, (t - T0) / Math.max(0.01, T1 - T0)));
  const sampai = A.sampai ?? 1, u = Math.min(1, fr / sampai), e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
  let pts = A[siapa], jejer = 0;
  if (siapa === 'deny' && typeof pts === 'number') { jejer = pts; pts = A.darjo; }
  if (!pts) return null;
  const J = jalurDari(pts), d = J.total * e, gerak = u < 1 && J.total > 0.2;
  let [x, z] = titikJalur(J, d), [fx, fz] = titikJalur(J, Math.min(J.total, d + 0.6)), [bx, bz] = titikJalur(J, Math.max(0, d - 0.6));
  let ry = Math.atan2(fx - bx, fz - bz); if (J.total < 0.2) ry = A.ry ?? 0;
  if (jejer) { x += Math.cos(ry) * -jejer; z += Math.sin(ry) * jejer; }
  if (A.hadap != null && (!gerak || J.total < 0.2)) {
    const ryH = typeof A.hadap === 'number' ? A.hadap : Math.atan2(A.hadap[0] - x, A.hadap[1] - z);
    const k = J.total < 0.2 ? 1 : ease((fr - sampai) / 0.12); let df = ryH - ry; df = Math.atan2(Math.sin(df), Math.cos(df)); ry += df * k;
  }
  let y = A.y || 0; if (A.mudun) y += A.mudun * (1 - easeOut(fr / 0.35));
  if (A.jingkrak) y += Math.abs(Math.sin(t * 7.5 + (siapa === 'deny' ? 1.2 : 0))) * 0.45;
  return { x, z, y, ry, gerak, langkah: d, fr };
}
// interior gerbong sepur (gawe shot njero sepur): dinding nduwur/ngisor, pilar antar jendela, lantai, plafon, kursi
let KABIN = null;
function gaweKabin(k) {
  if (KABIN || !SEPUR) return KABIN; const car = SEPUR.cars[k] || SEPUR.cars[1], g = new THREE.Group(), L = 9;
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide });
  const kotak = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
  kotak(2.5, 0.05, L - 0.2, '#8a7f6e', 0, 0.78, 0); kotak(2.5, 0.05, L - 0.2, '#f4f1ea', 0, 3.15, 0);
  for (const sx of [-1.24, 1.24]) { kotak(0.04, 0.95, L - 0.2, '#e9e3d6', sx, 1.27, 0); kotak(0.04, 0.6, L - 0.2, '#e9e3d6', sx, 2.87, 0);
    for (let z = -L / 2 + 0.4; z <= L / 2 - 0.3; z += 1.6) kotak(0.05, 0.85, 0.42, '#d8d0bf', sx, 2.15, z); }
  for (const z of [-L / 2 + 0.12, L / 2 - 0.12]) kotak(2.5, 2.4, 0.05, '#e9e3d6', 0, 1.97, z);
  for (let z = -L / 2 + 1.2; z < L / 2 - 1; z += 1.6) for (const sx of [-0.78, 0.78]) { kotak(0.8, 0.45, 0.5, '#1f6fb2', sx, 1.05, z); kotak(0.8, 0.7, 0.12, '#1f6fb2', sx, 1.5, z - 0.22); }
  for (let z = -L / 2 + 1; z < L / 2; z += 2) { const lp = kotak(0.9, 0.04, 0.25, '#fffbe8', 0, 3.11, z); lp.material = new THREE.MeshBasicMaterial({ color: '#fffbe8' }); }
  const lampu = new THREE.PointLight('#fff2d8', 6, 8, 1.2); lampu.position.set(0, 2.8, 0); g.add(lampu);
  car.add(g); KABIN = { g, car };
  car.traverse(o => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 0.02) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.12; } });
  return KABIN;
}
// bal-balan bengi nang GOR (naskah "balbalan": {"x", "z"}): 10 pemain, bal, kiper, penonton tribun, lampu sorot
const BB = (() => {
  const P = NASKAH.balbalan; if (!P) return null;
  const X = P.x, Z = P.z, Y = 0.4, r = rng('balbalan'), pemain = [];
  for (let k = 0; k < (P.pemain === false ? 0 : 12); k++) {   // "pemain": false → mung stadion + penonton (tanpa 12 pemain acak)
    const tim = k % 2, kiper = k >= 10;
    const ch = makeCharUmum({ kulit: ['#f1c6a0', '#e0ac85', '#c98d5a', '#a8714a'][Math.floor(r() * 4)], baju: kiper ? (tim ? '#06d6a0' : '#9b5de5') : tim ? '#1f6fb2' : '#ffd166', celana: tim ? '#ffffff' : '#16324f', rambut: '#1a1a1a' });
    ch.scale.setScalar(0.72); scene.add(ch);
    pemain.push({ ch, tim, kiper, hx: (tim ? 1 : -1) * (3 + r() * 9), hz: (r() - 0.5) * 14, ox: (r() - 0.5) * 6, oz: (r() - 0.5) * 5, ph: r() * 6.28, k: 0.35 + r() * 0.35 });
  }
  const bal = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.25 })); bal.castShadow = true; if (P.pemain !== false) scene.add(bal);
  // penonton tribun (instanced, entheng)
  const posP = [];
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) for (let x = -21; x <= 21; x += 0.95) if (r() < 0.8 && !(P.kosong || []).some(([kx, kz, kr]) => Math.hypot(X + x - kx, Z + s * (15 + k * 0.9) - kz) < kr)) posP.push([X + x + (r() - 0.5) * 0.3, 0.3 + 0.8 + k * 0.8 + 0.2, Z + s * (15 + k * 0.9), s]);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) for (let z = -11; z <= 11; z += 0.95) if (r() < 0.8) posP.push([X + s * (22.5 + k * 0.9), 0.3 + 0.6 + k * 0.6 + 0.18, Z + z + (r() - 0.5) * 0.3, 2 * s]);
  const nP = posP.length, gBadan = new THREE.BoxGeometry(0.42, 0.6, 0.3).translate(0, 0.3, 0), gSirah = new THREE.SphereGeometry(0.19, 8, 6).translate(0, 0.78, 0);
  const iB = new THREE.InstancedMesh(gBadan, new THREE.MeshStandardMaterial({ roughness: 0.8 }), nP), iS = new THREE.InstancedMesh(gSirah, new THREE.MeshStandardMaterial({ roughness: 0.8 }), nP);
  const WARNA = ['#ffd166', '#ffd166', '#1f6fb2', '#1f6fb2', '#e63946', '#ffffff', '#2a9d8f', '#f28c28'], KULIT = ['#f1c6a0', '#e0ac85', '#c98d5a', '#a8714a'], col = new THREE.Color();
  posP.forEach((p, k) => { iB.setColorAt(k, col.set(WARNA[Math.floor(r() * WARNA.length)])); iS.setColorAt(k, col.set(KULIT[Math.floor(r() * 4)])); p.push(r() * 6.28, r() < 0.6); });
  scene.add(iB, iS);
  // tangan munggah (V) gawe baris "lompatGor": true — penonton loncat-loncat kegirangan
  const gTgn = s => new THREE.BoxGeometry(0.11, 0.5, 0.11).translate(0, 0.25, 0).rotateZ(s * 0.45).translate(s * 0.19, 0.55, 0);
  const matT = new THREE.MeshStandardMaterial({ roughness: 0.8 }), iT = [gTgn(1), gTgn(-1)].map(g => { const m = new THREE.InstancedMesh(g, matT, nP); m.visible = false; scene.add(m); return m; });
  posP.forEach((p, k) => iT.forEach(m => m.setColorAt(k, col.set(KULIT[k % 4]))));
  // lampu sorot: SpotLight 4 pojok + cahya glow
  const sorot = [], glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,246,200,0.8)'); g.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const L = new THREE.SpotLight('#fff4d6', 0, 90, 0.75, 0.6, 1.1); L.position.set(X + sx * 28, 19.5, Z + sz * 18.5); L.target.position.set(X - sx * 4, 0, Z - sz * 3); scene.add(L, L.target); sorot.push(L);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#fff6c8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(X + sx * 28, 19.6, Z + sz * 18.2); sp.scale.set(9, 6, 1); scene.add(sp); sorot.push(sp);
  }
  const o = new THREE.Object3D();
  function balPada(t, s, i) {
    let bx = X + Math.sin(t * 0.37) * 11 + Math.sin(t * 1.31 + 1) * 3, bz = Z + Math.sin(t * 0.53 + 1) * 6 + Math.sin(t * 1.7) * 1.5, by = Y + Math.abs(Math.sin(t * 2.6)) * 0.5;
    let gol = null;
    if (s && s.gol != null) {
      const tg = mulai(i) + (selesai(i) - mulai(i)) * s.gol, u = (t - tg) / 0.55, sisi = s.golSisi || 1;
      if (t >= tg - 1.2) { const k = ease((t - (tg - 1.2)) / 1.2); bx += (X + sisi * 12 - bx) * k; bz += (Z + 0.5 - bz) * k; }   // nggiring nang gawang
      if (u > 0) { const kk = Math.min(1, u); bx = X + sisi * (12 + 5.6 * kk); bz = Z + 0.5 + 0.6 * kk; by = Y + Math.sin(Math.min(1, u) * Math.PI) * 1.6 + (u >= 1 ? 0.6 : 0); gol = { sisi, u }; }
    }
    return { bx, bz, by, gol };
  }
  return { update(t, s, i, aktif) {
    const malam = aktif || P.lampu; for (const L of sorot) { if (L.isSpotLight) L.intensity = malam ? 200 : 0; else L.material.opacity = malam ? 0.85 : 0; }
    const { bx, bz, by, gol } = balPada(t, s, i); bal.position.set(bx, by, bz); bal.rotation.x = t * 6; bal.rotation.z = t * 3;
    for (const p of pemain) {
      const a = p.ch.userData.anim; let x, z, lari = true, jingkrak = false;
      if (p.kiper) { const gx = X + (p.tim ? 1 : -1) * 16.6; x = gx; z = Z + Math.max(-2, Math.min(2, (bz - Z) * 0.4)); lari = false;
        if (gol && (p.tim ? 1 : -1) === gol.sisi) { z = Z + 0.5 + Math.min(1, gol.u * 2) * 2.2; } }
      else { const kk = p.k + Math.sin(t * 0.7 + p.ph) * 0.1; x = p.hx * (1 - kk) + (bx + p.ox) * kk + X * (1 - kk) * 0; z = Z + (p.hz) * (1 - kk) + (bz - Z + p.oz) * kk; x = X + (x - X) * 1;
        x = Math.max(X - 16.5, Math.min(X + 16.5, (X + p.hx) * (1 - kk) + (bx + p.ox) * kk)); z = Math.max(Z - 9.5, Math.min(Z + 9.5, z));
        if (gol && gol.u > 0.6) jingkrak = (p.tim ? -1 : 1) === -gol.sisi ? false : true; }
      p.ch.position.set(x, Y + (jingkrak ? Math.abs(Math.sin(t * 8 + p.ph)) * 0.5 : lari ? Math.abs(Math.cos(t * 11 + p.ph)) * 0.05 : 0), z);
      p.ch.rotation.y = jingkrak ? Math.atan2(camera.position.x - x, camera.position.z - z) : Math.atan2(bx - x, bz - z);
      const sw = lari && !jingkrak ? Math.sin(t * 11 + p.ph) * 0.8 : 0; a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw;
      if (jingkrak) { a.arms[0].rotation.x = a.arms[1].rotation.x = -2.8; } else { a.arms[0].rotation.x = -sw; a.arms[1].rotation.x = sw; }
    }
    const sorak = (gol && gol.u > 0.3) || (s && s.sorakGor) ? 1 : 0, lompat = !!(s && s.lompatGor);
    iT.forEach(m => { m.visible = lompat; });
    posP.forEach((p, k) => { const [x, y, z, sisi, ph, aktifS] = p, h = lompat ? Math.abs(Math.sin(t * 8.5 + ph)) * 0.6 : (aktifS || sorak || P.rame) ? Math.abs(Math.sin(t * (6 + sorak * 4) + ph)) * (0.12 + sorak * 0.25) : 0;
      o.position.set(x, y + h, z); o.rotation.set(0, Math.abs(sisi) === 2 ? -Math.sign(sisi) * Math.PI / 2 : sisi > 0 ? Math.PI : 0, Math.sin(t * 5 + ph) * (lompat ? 0.12 : 0)); o.updateMatrix(); iB.setMatrixAt(k, o.matrix); iS.setMatrixAt(k, o.matrix);
      if (lompat) { iT[0].setMatrixAt(k, o.matrix); iT[1].setMatrixAt(k, o.matrix); } });
    iB.instanceMatrix.needsUpdate = iS.instanceMatrix.needsUpdate = true; if (lompat) iT.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }, balPada };
})();
// ---- PERAYAAN JUARA (naskah "podiumJuara": {"x", "z", "ry", "judul", "sub"}): panggung bunder nang tengah lapangan + podium 1-2-3 + gapura banner
//  baris "piala": [[fraksi, x, y, z] | [fraksi, "darjo"] | [fraksi, "pemain", k], ...] → piala emas pindah alus antar titik (darjo = nang tangane, pemain k = diangkat nang dhuwur sirah)
//  baris "serah": [f0, f1] → tangan Cak Darjo maju (nyerahno piala); pemain "angkat": true → tangan munggah nyekel piala
//  baris "kembangApi": true | {"pusat": [x,y,z], "r": radius, "tiap": detik, "y": [min,max]} → kembang api mbledhos terus nang langit
const JUARA = (() => {
  const P = NASKAH.podiumJuara;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o));
  const emas = M('#ffc93c', { roughness: 0.28, metalness: 0.55, emissive: '#7a5200', emissiveIntensity: 0.35 });
  const tekstur = (teks, sub, w, h, bg, fg) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffd166'; c.lineWidth = h * 0.05; c.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${h * (sub ? 0.36 : 0.5)}px system-ui, sans-serif, "Noto Color Emoji"`; c.fillText(teks, w / 2, h * (sub ? 0.4 : 0.52));
    if (sub) { c.font = `800 ${h * 0.2}px system-ui, sans-serif`; c.fillStyle = '#ffd166'; c.fillText(sub, w / 2, h * 0.76); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  let g = null, tinggi = {};
  if (P) {
    g = new THREE.Group(); g.position.set(P.x, 0.4, P.z); g.rotation.y = P.ry || 0; scene.add(g);
    const mesh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.7, 40), M('#16324f'), 0, 0.35, 0);              // panggung
    mesh(new THREE.CylinderGeometry(5.25, 5.25, 0.1, 40), emas, 0, 0.72, 0);
    mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.06, 40), M('#b8202f'), 0, 0.78, 0);             // karpet abang
    for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(2.6, 0.23, 0.5), M('#e9e3d6'), 0, 0.115 + k * 0.23, 5.55 + (2 - k) * 0.45 - 0.45);   // undhak-undhakan ngarep
    const karpet = mesh(new THREE.BoxGeometry(1.6, 0.03, 9), M('#b8202f'), 0, 0.02, 10.4);       // karpet abang nang lapangan
    // podium 1-2-3
    const POD = [[0, 1.3, '1'], [-2.3, 0.85, '2'], [2.3, 0.55, '3']];
    for (const [x, h, n] of POD) { tinggi[n] = 0.81 + h;
      mesh(new THREE.BoxGeometry(2.1, h, 1.7), M('#f6f3ec'), x, 0.81 + h / 2, -0.6);
      mesh(new THREE.BoxGeometry(2.14, 0.08, 1.74), emas, x, 0.81 + h, -0.6);
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: tekstur(n, '', 128, 128, ['#ffd166', '#f4a300'], '#16324f') })); nm.position.set(x, 0.81 + h * 0.5, 0.26); g.add(nm); }
    // gapura banner nang mburi
    for (const x of [-4.6, 4.6]) { mesh(new THREE.BoxGeometry(0.5, 6.4, 0.5), emas, x, 0.8 + 3.2, -2.4); mesh(new THREE.SphereGeometry(0.42, 16, 12), emas, x, 7.4, -2.4); }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 2.1), new THREE.MeshBasicMaterial({ map: tekstur(P.judul || '🏆 JUARA PIALA DELTA', P.sub || 'SIDOARJOVERSE · 2026', 1740, 420, ['#16324f', '#0b1d33'], '#ffffff'), side: THREE.DoubleSide }));
    ban.position.set(0, 6.1, -2.4); g.add(ban);
    for (const x of [-3.9, 3.9]) { const pl = mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.5, 12), M('#2b2b2b'), x, 1.05, 3.6);   // pancuran kembang api cilik
      pl.userData.pancur = true; }
    g.userData.pod = POD;
  }
  // piala emas
  const piala = new THREE.Group();
  { const add = (geo, y, mat = emas) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; piala.add(m); return m; };
    add(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 20), 0.06, M('#2b2b2b', { roughness: 0.4 }));
    add(new THREE.CylinderGeometry(0.05, 0.08, 0.22, 14), 0.23); add(new THREE.SphereGeometry(0.09, 14, 10), 0.36);
    const cup = add(new THREE.SphereGeometry(0.22, 22, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), 0.6); cup.rotation.x = Math.PI; cup.scale.set(1, 1.25, 1);
    for (const sx of [-1, 1]) { const k = add(new THREE.TorusGeometry(0.1, 0.022, 8, 18, Math.PI * 1.3), 0.58); k.position.x = sx * 0.21; k.rotation.z = sx > 0 ? -Math.PI * 0.65 : Math.PI * 0.35; }
    add(new THREE.SphereGeometry(0.05, 10, 8), 0.84);
    piala.scale.setScalar(1.35); piala.visible = false; scene.add(piala); }
  // kembang api: pool Points, mbledhos deterministik (gumantung t)
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const NP = 160, NB = 16, WARNA = ['#ffd166', '#ff4d6d', '#4cc9f0', '#80ffdb', '#f72585', '#ffffff', '#ffb703', '#9b5de5'];
  const pool = [...Array(NB)].map(() => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glow, size: 1.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, sizeAttenuation: true }));
    m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
  const arahP = [...Array(NP)].map((_, k) => { const y = 1 - 2 * (k + 0.5) / NP, rr = Math.sqrt(1 - y * y), a = k * 2.39996; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; });
  const acak = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function update(t, s, i) {
    // piala
    const kf = s.piala; piala.visible = !!kf;
    if (kf) {
      const fr = (t - mulai(i)) / Math.max(0.01, selesai(i) - mulai(i)), L = gawePemain(i);
      const titik = e => { if (e[1] === 'darjo') { const q = V(0.0, 1.32, 0.55).applyAxisAngle(V(0, 1, 0), darjo.rotation.y); return darjo.position.clone().add(q); }
        if (e[1] === 'pemain') { const p = L[e[2]]; if (!p) return V(0, -99, 0); return p.ch.position.clone().add(V(0, 2.25, 0)); }
        return V(e[1], e[2], e[3]); };
      let k = 0; while (k + 1 < kf.length && fr >= kf[k + 1][0]) k++;
      let pos;
      if (k + 1 < kf.length) { const a = kf[k], b = kf[k + 1], u = ease(Math.min(1, (fr - a[0]) / Math.max(0.01, (b[0] - a[0]) * 0.35))); pos = titik(a).lerp(titik(b), u); } else pos = titik(kf[k]);
      piala.position.copy(pos); piala.rotation.y = t * 0.6;
    }
    // Cak Darjo nyerahno piala
    if (s.serah) { const fr = (t - mulai(i)) / Math.max(0.01, selesai(i) - mulai(i)); if (fr >= s.serah[0] && fr <= s.serah[1]) { tangan.rotation.set(-1.25, 0, -0.25); if (tanganKiri) tanganKiri.rotation.set(-1.25, 0, 0.25); } }
    // pemain ngangkat piala
    if (g) g.visible = !!s.podium;
    const frA = (t - mulai(i)) / Math.max(0.01, selesai(i) - mulai(i));
    for (const p of PEMAIN.get(i) || []) if (p.d.angkat != null && p.d.angkat !== false && (p.d.angkat === true || frA >= p.d.angkat) && p.ch.visible) { const A = p.ch.userData.anim; if (A && A.arms) A.arms.forEach((a, j) => { a.rotation.set(0, 0, (j ? -1 : 1) * 2.85); }); }
    // pancuran kembang api cilik nang panggung + kembang api langit
    const ka = s.kembangApi;
    pool.forEach(m => { m.visible = false; });
    if (!ka) return;
    const o = typeof ka === 'object' ? ka : {}, c = o.pusat || (P ? [P.x, 0, P.z] : [0, 0, 0]), R = o.r ?? 26, iv = o.tiap ?? 0.32, Y = o.y || [22, 34], umur = 2.3;
    const dt = t - mulai(i) + 1.6;                                             // +1.6: wis onok sing mbledhos pas baris mulai
    const b1 = Math.floor(dt / iv); let slot = 0;
    for (let b = Math.max(0, b1 - Math.ceil(umur / iv)); b <= b1 && slot < NB; b++) {
      const age = dt - b * iv; if (age < 0 || age > umur) continue;
      const sd = b * 7.13 + (i + 1) * 101, m = pool[slot++];
      const cx = c[0] + (acak(sd) - 0.5) * 2 * R, cz = c[2] + (acak(sd + 1) - 0.5) * 2 * R * 0.7, cy = Y[0] + acak(sd + 2) * (Y[1] - Y[0]), sp = 7 + acak(sd + 3) * 5;
      const ar = m.geometry.attributes.position.array, rad = sp * (1 - Math.exp(-age * 2.6)) / 2.6 * 2.6, jt = age * age * 1.1;
      for (let k = 0; k < NP; k++) { const d = arahP[k], wob = 0.85 + acak(sd + k) * 0.3; ar[k * 3] = cx + d[0] * rad * wob; ar[k * 3 + 1] = cy + d[1] * rad * wob - jt; ar[k * 3 + 2] = cz + d[2] * rad * wob; }
      m.geometry.attributes.position.needsUpdate = true;
      m.material.color.set(WARNA[Math.floor(acak(sd + 4) * WARNA.length)]); m.material.opacity = Math.pow(1 - age / umur, 1.6) * (age < 0.08 ? age / 0.08 : 1); m.material.size = (o.ukuran ?? 3.2) * (1 - age * 0.22); m.visible = true;
    }
  }
  return { update, tinggi, piala };
})();
// ---- Cak Deny keturon nang meja (naskah "denyTuru": [x, z, ry]; baris "turu": true → katon)
const TURU = (() => {
  const P = NASKAH.denyTuru; if (!P) return null;
  const g = new THREE.Group(); g.position.set(P[0], 0, P[1]); g.rotation.y = P[2] || 0; g.visible = false; scene.add(g);
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const kotak = (w, h, d, c, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c) : c); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  kotak(2.6, 0.08, 1.2, '#8a5a3c', 0, 1.2, 1.05); for (const [x, z] of [[-1.2, 0.55], [1.2, 0.55], [-1.2, 1.55], [1.2, 1.55]]) kotak(0.08, 1.2, 0.08, '#5a3a26', x, 0, z);
  kotak(0.9, 0.04, 0.6, '#c9ccd2', -0.8, 1.28, 1.15, 0.4);
  const lap = kotak(0.9, 0.6, 0.03, '#1b1f27', -0.93, 1.3, 1.45, 0.4); lap.rotation.x = 0.2;
  const layar = kotak(0.82, 0.5, 0.01, new THREE.MeshBasicMaterial({ color: '#2f6fe0' }), -0.92, 1.34, 1.43, 0.4); layar.rotation.x = 0.2;
  [[0.9, 0.9, '#f4f1ea', 0], [0.65, 1.3, '#e05a47', 0], [1.05, 1.25, '#5b8def', 1], [0.2, 1.4, '#f2c14e', 0], [0.4, 0.75, '#f4f1ea', 1]].forEach(([x, z, c, ambruk]) => {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.22, 14), M(c)); gl.castShadow = true; gl.position.set(x, ambruk ? 1.37 : 1.39, z); if (ambruk) gl.rotation.set(0, x, Math.PI / 2); g.add(gl); });
  for (const [x, z, r] of [[0.75, 1.45, 0.4], [-0.25, 1.4, -0.3]]) { kotak(0.4, 0.05, 0.3, '#e8d7b0', x, 1.28, z, r); kotak(0.34, 0.01, 0.24, '#f1ece0', x + 0.03, 1.33, z, r + 0.4); }
  kotak(0.8, 0.08, 0.75, '#2b2f38', 0, 0.72, -0.1); kotak(0.8, 1.0, 0.08, '#2b2f38', 0, 0.8, -0.5); kotak(0.09, 0.72, 0.09, '#555', 0, 0, -0.1);
  const deny = makeCharUmum({ kulit: '#e0ac69', baju: '#0f4c5c', celana: '#2b2d42', rambut: '#1a1a1a' }, { kaos: '#f6f4ef' });
  deny.position.set(0, -0.08, -0.05); deny.rotation.x = 0.45; g.add(deny);
  const A = deny.userData.anim; A.legs.forEach(l => l.rotation.set(-1.9, 0, 0)); A.arms[0].rotation.set(-1.75, 0, 0.5); A.arms[1].rotation.set(-1.75, 0, -0.5);
  A.head.rotation.set(0.35, 0, 0.55); deny.userData.ekspresi('tidur');
  const zz = [0, 1, 2].map(k => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
    c.font = '900 110px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#16324f'; c.strokeText('Z', 64, 68); c.fillStyle = '#ffffff'; c.fillText('Z', 64, 68);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); sp.userData.dudukLabel = true; g.add(sp); return sp; });
  return { g, update(t) { zz.forEach((sp, k) => { const u = ((t * 0.45 + k / 3) % 1); sp.position.set(0.3 - u * 0.5 + Math.sin(u * 6 + k) * 0.12, 2.3 + u * 1.5, 0.6); sp.scale.setScalar(0.5 + u * 0.5); sp.material.opacity = Math.min(1, u * 4) * (1 - u); }); } };
})();
// ---- Cak Darjo numpak motor (baris "motor": true | "#warna", karo "aktor": {"darjo": [[x,z],...]})
let MOTOR_V = null;
function aturMotor(t, s, pd) {
  if ((s.motor || s.moge) && pd && !pd.inCar) {
    const jenis = s.moge ? 'moge' : 'motor';   // baris "moge": true | "#warna" → Cak Darjo numpak motor gedhe
    if (!MOTOR_V || MOTOR_V.userData.jenis !== jenis) { if (MOTOR_V && MOTOR_V.parent) MOTOR_V.parent.remove(MOTOR_V);
      MOTOR_V = s.moge ? gaweMoge(typeof s.moge === 'string' ? s.moge : '#111318') : gaweMotor(typeof s.motor === 'string' ? s.motor : '#e63946'); MOTOR_V.userData.jenis = jenis; MOTOR_V.scale.setScalar(1.6); }
    scene.add(MOTOR_V); const ry = pd.ry;
    MOTOR_V.position.set(pd.x + Math.sin(ry) * 0.48, pd.y, pd.z + Math.cos(ry) * 0.48); MOTOR_V.rotation.set(0, ry, 0);
    for (const r of MOTOR_V.userData.roda) r.rotation.x = pd.langkah / 0.58;
    darjo.position.y = pd.y + 0.2 + (pd.gerak ? Math.sin(t * 30) * 0.012 : 0);
    const a = darjo.userData.anim; a.legs.forEach(l => l.rotation.set(-1.15, 0, 0));
    a.arms.forEach(l => l.rotation.set(-1.25, 0, (l.position.x > 0 ? 1 : -1) * 0.12));
  } else if (MOTOR_V && MOTOR_V.parent) {
    MOTOR_V.parent.remove(MOTOR_V); const a = darjo.userData.anim; a.legs.forEach(l => l.rotation.set(0, 0, 0));
  }
}
// pasang Darjo/Deny miturut "aktor" (dipanggil sakwise posisi Darjo standar)
function aturVlog(t, s, i) {
  if (BB) BB.update(t, s, i, !!s.malamGor);
  if (TURU) { TURU.g.visible = !!s.turu; if (s.turu) TURU.update(t); }
  lampuVlog.intensity = 0;
  if (!s.aktor) aturMotor(t, s, null);
  if (DENY && DENY.parent && !s.aktor) DENY.parent.remove(DENY);
  if (!s.aktor) return;
  const V2 = s.vlog || {}, modeKam = V2.mode, A = s.aktor;
  const pasang = (ch, siapa) => {
    if (A.sepur && SEPUR) {   // njero gerbong
      const kb = gaweKabin(A.sepur.gerbong ?? 1), q = A.sepur[siapa]; if (!q) { if (ch.parent) ch.parent.remove(ch); return null; }
      kb.car.add(ch); ch.position.set(q[0], 0.55 + (A.jingkrak ? Math.abs(Math.sin(t * 7.5)) * 0.2 : 0), q[1]); ch.rotation.y = q[2] || 0; ch.scale.setScalar(0.86);
      const a = ch.userData.anim; if (a) { a.legs[0].rotation.x = a.legs[1].rotation.x = 0; } return { inCar: true };
    }
    const p = aktorPada(t, i, siapa); if (!p) { if (ch.parent) ch.parent.remove(ch); return null; }
    scene.add(ch); ch.scale.setScalar(1); ch.position.set(p.x, p.y + (p.gerak ? Math.abs(Math.cos(p.langkah * 2.2)) * 0.06 : 0), p.z); ch.rotation.y = p.ry;
    const a = ch.userData.anim, sw = p.gerak ? Math.sin(p.langkah * 2.2) * 0.6 : 0;
    if (a) { a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw; }
    return p;
  };
  const pd = pasang(darjo, 'darjo');
  aturMotor(t, s, pd);
  if (pd && !pd.inCar && !s.motor && !s.moge) {
    if (pd.gerak && s.pose == null) { tangan.rotation.set(-Math.sin(pd.langkah * 2.2) * 0.4, tanganAwal.y, tanganAwal.z); if (tanganKiri) tanganKiri.rotation.x = Math.sin(pd.langkah * 2.2) * 0.4; }
    if (A.tunjuk != null && pd.fr >= A.tunjuk) tangan.rotation.set(-1.45, 0, -0.35);
    if (A.jingkrak) { tangan.rotation.set(0, 0, 2.7 + Math.sin(t * 10) * 0.2); if (tanganKiri) tanganKiri.rotation.set(0, 0, -2.7 - Math.sin(t * 10) * 0.2); }
  }
  if (DENY) {
    const sembunyi = modeKam === 'pov' || modeKam === 'ngarep' || modeKam === 'jendela' || (modeKam === 'selfie' && V2.flip != null && (t - mulai(i)) / (selesai(i) - mulai(i)) > V2.flip + 0.08);
    const pn = sembunyi ? null : pasang(DENY, 'deny'); if (sembunyi && DENY.parent) DENY.parent.remove(DENY);
    if (pn) { const a = DENY.userData.anim; if (a) { if (modeKam === 'selfie' || modeKam === 'sepur') { a.arms[0].rotation.set(-1.3, 0, -0.5); a.arms[1].rotation.set(pn.gerak ? Math.sin(pn.langkah * 2.2) * 0.4 : 0, 0, 0); }
      else if (A.jingkrak) { a.arms[0].rotation.x = a.arms[1].rotation.x = -2.9; } else { const sw = pn.gerak ? Math.sin(pn.langkah * 2.2) * 0.5 : 0; a.arms[0].rotation.x = -sw; a.arms[1].rotation.x = sw; } } }
  }
  if (s.lampuWajah && pd && !pd.inCar) { lampuVlog.intensity = s.lampuWajah === true ? 4 : s.lampuWajah; lampuVlog.position.copy(camera.position).lerp(darjo.position.clone().add(V(0, 1.8, 0)), 0.4); }
}
const ARAH = ry => V(Math.sin(ry), 0, Math.cos(ry));
// "potong": [{"mulai": fraksi, ...setelan vlog}, ...] → siji baris dipecah dadi pirang shot (ganti sudut tanpa ganti baris)
// mode tambahan: "rendah" (kamera ngisor ngarep, ndangak), "mburi" (ngetutno teko mburi), "orbit" (muter alon: "dari"/"ke" derajat)
function vlogPada(K, fr) {
  if (!K.potong) return { K, sub: fr };
  let k = -1; K.potong.forEach((p, j) => { if (fr >= p.mulai) k = j; });
  const m0 = k < 0 ? 0 : K.potong[k].mulai, m1 = k + 1 < K.potong.length ? K.potong[k + 1].mulai : 1;
  return { K: k < 0 ? K : Object.assign({}, K, K.potong[k]), sub: (fr - m0) / Math.max(0.01, m1 - m0) };
}
function kameraVlog(t, i) {
  const s = SEG[i], T0 = mulai(i), T1 = selesai(i), fr = Math.min(1, Math.max(0, (t - T0) / Math.max(0.01, T1 - T0)));
  const { K, sub } = vlogPada(s.vlog, fr);
  const g = K.goyang ?? 1;
  let pos, look, fov = K.fov ?? 50, langkah = null;
  const pd = aktorPada(t, i, 'darjo'), pn = aktorPada(t, i, 'deny');
  const P = p => V(p.x, p.y, p.z);
  if (K.mode === 'selfie' && pd) {
    const M = pn ? P(pd).lerp(P(pn), 0.5) : P(pd), f = ARAH(pn ? (pd.ry + pn.ry) / 2 : pd.ry), r = V(f.z, 0, -f.x);
    pos = M.clone().add(f.clone().multiplyScalar(K.jarak ?? 2.9)).add(V(0, K.dhuwur ?? 2.4, 0)).add(r.multiplyScalar(K.sisi ?? -0.15));
    look = M.clone().add(V(0, 1.85, 0)); fov = K.fov ?? 60; if (pd.gerak) langkah = pd.langkah;
    if (K.flip != null && K.lihat) {   // HP diwalik: whip nang obyek
      const k = ease((fr - K.flip) / 0.09);
      if (k > 0) { const src = pn ? P(pn) : P(pd), eye = src.clone().add(V(0, 2.05, 0)).add(f.clone().multiplyScalar(-0.2));
        pos.lerp(eye, k); look.lerp(V(...K.lihat), k); fov = 50 + (K.fovLihat ?? 50 - 50) * k; }
    }
  } else if (K.mode === 'ngarep' && pd) {
    const f = ARAH(pd.ry); pos = P(pd).add(f.clone().multiplyScalar(K.jarak ?? 3.6)).add(V(0, K.dhuwur ?? 2.15, 0)); look = P(pd).add(V(0, 1.7, 0)); fov = K.fov ?? 46; if (pd.gerak) langkah = pd.langkah;
  } else if (K.mode === 'samping' && pd) {
    const f = ARAH(pd.ry), r = V(f.z, 0, -f.x).multiplyScalar(K.sisi ?? 1);
    pos = P(pd).add(r.multiplyScalar(K.jarak ?? 3.4)).add(f.clone().multiplyScalar(0.9)).add(V(0, K.dhuwur ?? 2.0, 0)); look = P(pd).add(f.multiplyScalar(1.1)).add(V(0, 1.6, 0)); fov = K.fov ?? 46; if (pd.gerak) langkah = pd.langkah;
  } else if (K.mode === 'rendah' && pd) {
    const f = ARAH(pd.ry), r = V(f.z, 0, -f.x).multiplyScalar(K.sisi ?? 1.2);
    pos = P(pd).add(f.clone().multiplyScalar((K.jarak ?? 4.2) - sub * (K.maju ?? 0.8))).add(r).add(V(0, K.dhuwur ?? 0.45, 0)); look = P(pd).add(V(0, K.lihatY ?? 1.9, 0)); fov = K.fov ?? 56; if (pd.gerak) langkah = pd.langkah;
  } else if (K.mode === 'mburi' && pd) {
    const f = ARAH(pd.ry); pos = P(pd).add(f.clone().multiplyScalar(-(K.jarak ?? 5))).add(V(K.sisi ?? 0.6, K.dhuwur ?? 2.3, 0)); look = P(pd).add(f.multiplyScalar(K.maju ?? 8)).add(V(0, 1.3, 0)); fov = K.fov ?? 50; if (pd.gerak) langkah = pd.langkah;
  } else if (K.mode === 'orbit' && pd) {
    const a = (pd.ry + ((K.dari ?? 40) + ((K.ke ?? 110) - (K.dari ?? 40)) * ease(sub)) * Math.PI / 180), R = K.jarak ?? 6;
    pos = P(pd).add(V(Math.sin(a) * R, K.dhuwur ?? 2.2, Math.cos(a) * R)); look = P(pd).add(V(0, K.lihatY ?? 1.5, 0)); fov = K.fov ?? 44; if (pd.gerak) langkah = pd.langkah;
  } else if (K.mode === 'pov') {
    const src = pn || pd, f = ARAH(src.ry); pos = P(src).add(V(0, K.dhuwur ?? 2.05, 0)); look = pos.clone().add(f.multiplyScalar(10)).add(V(0, -0.5, 0)); fov = K.fov ?? 58;
    if (K.toleh) { const a = K.toleh * Math.PI / 180, dx = look.x - pos.x, dz = look.z - pos.z; look.x = pos.x + dx * Math.cos(a) + dz * Math.sin(a); look.z = pos.z - dx * Math.sin(a) + dz * Math.cos(a); }
    if (K.lihatDarjo && pd) look.lerp(P(pd).add(V(0, 1.6, 0)), typeof K.lihatDarjo === 'number' ? K.lihatDarjo : 0.65);
    if (K.lihat) look.lerp(V(...K.lihat), ease((fr - (K.lihatDari ?? 0.5)) / 0.25));
    if (src.gerak) langkah = src.langkah;
  } else if ((K.mode === 'sepur' || K.mode === 'jendela') && SEPUR) {
    aturSepur(t, s);
    const kb = gaweKabin((s.aktor && s.aktor.sepur && s.aktor.sepur.gerbong) ?? 1), car = kb.car; car.updateMatrixWorld(true);
    if (K.mode === 'sepur') { pos = car.localToWorld(V(K.sisi ?? 0.1, 2.35, K.jarak ?? 0.4)); look = car.localToWorld(V(0, 1.75, -3.4)); fov = K.fov ?? 64; }
    else { pos = car.localToWorld(V(-0.4, 2.0, 0.3)); look = car.localToWorld(V(-6, 1.4, 2.5)); fov = K.fov ?? 55; }
    langkah = t * 3.5;   // getaran sepur
  } else if (K.mode === 'ikutSepur' && SEPUR) {
    aturSepur(t, s);
    const lok = SEPUR.cars[0], f = ARAH(lok.rotation.y), r = V(f.z, 0, -f.x).multiplyScalar(K.sisi ?? 1);
    pos = lok.position.clone().add(r.multiplyScalar(K.jarak ?? 22)).add(f.clone().multiplyScalar(K.maju ?? -6)).add(V(0, K.dhuwur ?? 9, 0)); look = lok.position.clone().add(f.multiplyScalar(-10)).add(V(0, 1.5, 0)); fov = K.fov ?? 45;
  } else { pos = V(0, 3, 10); look = V(0, 1.5, 0); }
  const gy = goyangTangan(t, g, langkah);
  pos.x += gy.px; pos.y += gy.py; pos.z += gy.pz; look.x += gy.lx; look.y += gy.ly;
  aturFov(fov); camera.position.copy(pos); camera.lookAt(look); camera.rotateZ(gy.roll);
  if (NASKAH.kabutIkut) world.ikutKamera(look.x, look.z);
}

// ------------------------------------------------------------ Cak Darjo
function animDarjo(t, f) {
  const amp = TL.amp[Math.min(f, TL.amp.length - 1)] || 0;
  const i = segPada(t), s = SEG[i];
  const bicara = t >= s.start && t <= s.start + s.dur;
  // ekspresi dasar per baris (naskah: "ekspresi"), mulut ikut suara saat bicara
  darjo.userData.ekspresi(s.ekspresi || (s.pose === 'senyum' ? 'senang' : 'normal'));
  if (bicara && amp > 0.1) darjo.userData.ekspresi(amp > 0.28 ? 'buka' : 'diam');
  const head = darjo.userData.anim.head;
  head.rotation.z = Math.sin(t * 2.1) * 0.04 + (bicara ? Math.sin(t * 7) * amp * 0.05 : 0);
  head.rotation.x = bicara ? -amp * 0.06 : 0;
  head.rotation.y = s.pose === 'menoleh' ? Math.sin((t - mulai(i)) * 2.4) * 0.55 : 0;
  darjo.position.y = Math.abs(Math.sin(t * 2.2)) * 0.02;
  const frL = (t - mulai(i)) / Math.max(0.01, selesai(i) - mulai(i));
  const lambai = s.pose === 'melambai' && (s.lambai ? frL >= s.lambai[0] && frL <= s.lambai[1] : t >= mulai(i) && t < s.start + Math.min(2.2, s.dur));   // "lambai": [f0, f1] = wektu melambai
  if (lambai) tangan.rotation.set(0, 0, 2.4 + Math.sin(t * 14) * 0.35); else tangan.rotation.copy(tanganAwal);
  const pakaiAkua = s.prop === 'akuarium';
  akua.group.visible = pakaiAkua; if (tongkat) tongkat.visible = !pakaiAkua;
  if (pakaiAkua) {     // dua tangan memegang akuarium; bandeng & udang "gelut"
    tangan.rotation.set(-0.8, 0, -0.42); if (tanganKiri) tanganKiri.rotation.set(-0.8, 0, 0.42);
    akua.tick(t * 4.5);
  } else if (s.pose === 'hp' || s.pose === 'geleng') {   // tangan kiri memegang HP, kepala menunduk (geleng: sambil geleng-geleng)
    if (tanganKiri) tanganKiri.rotation.set(-1.25, 0, 0.55);
    head.rotation.x = 0.22 + (bicara ? -amp * 0.06 : 0);
    if (s.pose === 'geleng') head.rotation.y = Math.sin(t * 9) * 0.32;
  } else if (s.pose === 'gunting') {   // dua tangan ke depan memegang gunting pita
    tangan.rotation.set(-1.25, 0, -0.25); if (tanganKiri) tanganKiri.rotation.set(-1.1, 0, 0.35);
  } else if (s.pose === 'angkat-papan') {   // dua tangan ke atas memegang papan
    tangan.rotation.set(0, 0, 2.75); if (tanganKiri) tanganKiri.rotation.set(0, 0, -2.75);
  } else if (tanganKiri) tanganKiri.rotation.copy(kiriAwal);
  papanAngkat.visible = s.pose === 'angkat-papan'; gunting.visible = s.pose === 'gunting';
  hp.visible = s.pose === 'hp' || s.pose === 'geleng';
  if (tongkat) tongkat.visible = !pakaiAkua && !papanAngkat.visible;
  if (papanAngkat.visible) papanAngkat.position.y = Math.sin(t * 3) * 0.03;
  if (tukang) { const a = tukang.userData.anim; a.arms[1].rotation.x = -1.2 + Math.abs(Math.sin(t * 7)) * -1.1; a.arms[0].rotation.x = -0.4; }
  ayam.rotation.x = Math.max(0, Math.sin(t * 6)) * 0.35;
}

// ------------------------------------------------------------ overlay 2D
const out = document.getElementById('out');
out.width = W * SKALA; out.height = H * SKALA;
const c = out.getContext('2d');
const FONT = '"DejaVu Sans", system-ui, sans-serif', EMO = '"Noto Color Emoji"';
const TEAL = '#0f4c5c', OREN = '#f28c28', KUNING = '#ffd166', KREM = '#fff8ec';
const WARNA = { kuning: [KUNING, '#3b2a00', '#b8861f'], oren: [OREN, '#fff', '#b8611a'], putih: ['#fff', '#16324f', '#c9c2b4'], teal: [TEAL, '#fff', '#082d36'], merah: ['#e63946', '#fff', '#9b1d27'] };

function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function teks(str, x, y, { size = 40, warna = '#fff', bobot = 800, align = 'center', garis = 0, warnaGaris = TEAL } = {}) {
  c.font = `${bobot} ${size}px ${FONT}, ${EMO}`; c.textAlign = align; c.textBaseline = 'middle';
  if (garis) { c.lineJoin = 'round'; c.lineWidth = garis; c.strokeStyle = warnaGaris; c.strokeText(str, x, y); }
  c.fillStyle = warna; c.fillText(str, x, y);
}
function ukur(str, size, bobot = 800) { c.font = `${bobot} ${size}px ${FONT}, ${EMO}`; return c.measureText(str).width; }
function pas(str, size, maks, bobot) { while (ukur(str, size, bobot) > maks && size > 18) size -= 2; return size; }
function denganSkala(cx, cy, s, fn) { if (s <= 0.001) return; c.save(); c.translate(cx, cy); c.scale(s, s); c.translate(-cx, -cy); fn(); c.restore(); }
function pil(str, cx, cy, s, warna = 'kuning', size = 40, pad = 26) {
  const [bg, fg, bayang] = WARNA[warna] || WARNA.kuning;
  size = pas(str, size, W - 80 - pad * 2);
  denganSkala(cx, cy, s, () => {
    const w = ukur(str, size) + pad * 2, h = size + 30;
    c.fillStyle = bayang; rr(cx - w / 2, cy - h / 2 + 6, w, h, h / 2); c.fill();
    c.fillStyle = bg; rr(cx - w / 2, cy - h / 2, w, h, h / 2); c.fill();
    teks(str, cx, cy + 1, { size, warna: fg });
  });
}
function kartu(cx, cy, w, h, s, isi, { bg = '#ffffff', tepi = TEAL } = {}) {
  denganSkala(cx, cy, s, () => {
    c.fillStyle = 'rgba(0,0,0,.18)'; rr(cx - w / 2, cy - h / 2 + 8, w, h, 26); c.fill();
    c.fillStyle = bg; rr(cx - w / 2, cy - h / 2, w, h, 26); c.fill();
    c.lineWidth = 5; c.strokeStyle = tepi; c.stroke();
    isi(cx - w / 2, cy - h / 2);
  });
}
function proyeksi(p) { const v = p.clone().project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }

// subtitle per 3–5 kata. Waktunya hanya berjalan saat suara terdengar (jeda dilewati), sesuai panjang huruf.
function bagianBersuara(sg) {
  const f0 = Math.floor(sg.start * FPS), f1 = Math.ceil((sg.start + sg.dur) * FPS);
  const iv = []; let a = null, diam = 0;
  for (let f = f0; f <= f1; f++) {
    const on = (TL.amp[f] || 0) > 0.06;
    if (on) { if (a === null) a = f; diam = 0; }
    else if (a !== null && ++diam > 6) { iv.push([a / FPS, (f - diam + 1) / FPS]); a = null; diam = 0; }
  }
  if (a !== null) iv.push([a / FPS, f1 / FPS]);
  return iv.length ? iv : [[sg.start, sg.start + sg.dur]];
}
const potongan = SEG.map(sg => {
  if (sg.potong) return sg.potong.map(([t0, t1, x]) => ({ t0, t1, x }));   // dari alat/rekaman.py (waktu kata asli)
  const kata = sg.cap.split(' '); const chunk = []; let cur = [];
  for (const k of kata) {
    if (cur.length && (cur.join(' ') + ' ' + k).length > 22) { chunk.push(cur.join(' ')); cur = []; }
    cur.push(k);
    if (/[.!?]$/.test(k) || (/[…,:—]$/.test(k) && cur.join(' ').length >= 8)) { chunk.push(cur.join(' ')); cur = []; }
  }
  if (cur.length) chunk.push(cur.join(' '));
  const iv = bagianBersuara(sg), total = iv.reduce((x, [a, b]) => x + b - a, 0);
  const waktu = frac => { let sisa = frac * total; for (const [a, b] of iv) { if (sisa <= b - a) return a + sisa; sisa -= b - a; } return iv[iv.length - 1][1]; };
  // waktu dibagi menurut suku kata di bagian yang benar-benar bersuara; potongan setelah tanda baca
  // ditempelkan ke awal frasa terdekat (sesudah jeda napas) supaya tidak tertinggal
  const suku = x => Math.max(1, (x.toLowerCase().replace(/ktp/g, 'katepe').match(/[aiueo]+/g) || []).length);
  {
    const tot = chunk.reduce((a, x) => a + suku(x), 0); let acc = 0;
    const r = chunk.map((x, k) => {
      let t0 = waktu(acc / tot); acc += suku(x);
      if (k > 0 && /[.!?,…:]$/.test(chunk[k - 1])) {
        const dekat = iv.map(v => v[0]).filter(a => Math.abs(a - t0) < 0.7).sort((p, q) => Math.abs(p - t0) - Math.abs(q - t0))[0];
        if (dekat != null) t0 = dekat;
      }
      return { t0: t0 - 0.1, x };
    });
    for (let k = 1; k < r.length; k++) r[k].t0 = Math.max(r[k].t0, r[k - 1].t0 + 0.35);
    r.forEach((c, k) => { c.t1 = k < r.length - 1 ? r[k + 1].t0 - 0.12 : iv[iv.length - 1][1]; });
    return r;
  }
  const tot = chunk.reduce((a, x) => a + x.length, 0); let acc = 0;
  return chunk.map(x => { const r = { t0: waktu(acc / tot), t1: waktu((acc + x.length) / tot), x }; acc += x.length; return r; });
}).flat();
function subtitle(t) {
  const p = potongan.findLast(p => t >= p.t0 - 0.05 && t < p.t1 + 0.12);
  if (!p) return;
  const s = popS(t, p.t0 - 0.05, 0.18) * 0.12 + 0.88;
  const pj = SEG[segPada(t)].darjo === 'pojok';
  const size = pas(p.x, 44, pj ? 400 : 600), w = ukur(p.x, size) + 60, h = 86, cx = pj ? 40 + w / 2 : W / 2, cy = pj ? 1150 : 1050;
  denganSkala(cx, cy, s, () => {
    c.fillStyle = 'rgba(15,76,92,.93)'; rr(cx - w / 2, cy - h / 2, w, h, 22); c.fill();
    let x = cx - ukur(p.x, size) / 2;
    for (const k of p.x.split(' ')) {
      const huruf = k.replace(/[^A-Za-z]/g, '');
      const sorot = huruf.length >= 3 && huruf === huruf.toUpperCase();
      teks(k, x, cy + 2, { size, warna: sorot ? KUNING : '#fff', align: 'left' });
      x += ukur(k + ' ', size);
    }
  });
}

// ------------------------------------------------------------ stiker
const KONFETI = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97) % W, v: 280 + (i * 53) % 260, r: (i * 31) % 360, w: 10 + (i % 4) * 4, col: ['#f28c28', '#ffd166', '#2a9d8f', '#e63946', '#8338ec'][i % 5], d: (i % 7) * 0.05 }));
const POS_IDE = [[150, 330], [560, 290], [175, 470], [565, 440], [360, 220]];
const sfx = [];
const catat = (t, j) => sfx.push([+t.toFixed(3), j]);

// waktu munculnya setiap stiker
SEG.forEach((s, i) => {
  (s.stiker || []).forEach((st, k) => { const td = st.tunda ?? (k === 0 ? 0.15 : 0.45 + k * 0.3); st._s0 = s.start + td; st._t0 = (st.lanjut ? mulai(i) : s.start) + td; });   // lanjut: tampil sejak adegan dimulai (tanpa kedip); stempel tetap ikut suara
  (s.isi || []).forEach(([td]) => catat(s.start + td, 'pop'));
  if (s.kilat != null) catat(s.start + s.dur * s.kilat, 'petir');
  const durAdegan = () => +(selesai(i) - mulai(i)).toFixed(2);
  for (const a of [].concat(s.suasana || [])) catat(mulai(i), `amb:${a}:${durAdegan()}`);
  if (s.jalur && (s.langkah ?? true)) catat(mulai(i), `langkah:${(durAdegan() * (s.jalanSampai ?? 1)).toFixed(2)}`);
  if (s.glitch) catat(mulai(i), 'glitch');
  for (const [td, j] of s.efek || []) catat(mulai(i) + td, j);
  if (s.hantu) catat(s.start + s.dur * (s.hantu.dari || 0), 'seram');
  if (s.sfx === 'krik') catat(s.start + s.dur + 0.1, 'krik');
  else if (s.sfx === 'whoosh') catat(mulai(i) + 0.02, 'whoosh');
  else if (s.sfx === 'stempel') catat(s.start + s.dur * 0.8, 'stempel');
  else if (s.sfx === 'tada') catat(s.start + 0.3, 'tada');
  for (const st of s.stiker || []) {
    if (['pil', 'papan', 'kartu_teks', 'judul', 'url', 'follow', 'aturan', 'klasemen', 'layar'].includes(st.jenis)) catat(st._t0, 'pop');
    if (['headline', 'langkah', 'voting'].includes(st.jenis)) catat(st._t0, 'pop');
    if (st.jenis === 'chip') st.items.forEach((_, k) => { if (!(st.lanjut && k === 0)) catat(st._t0 + (st.lanjut ? k - 1 : k) * 0.45, 'pop'); });
    if (st.jenis === 'tangga') st.items.forEach((_, k) => catat(st._t0 + k * 0.35, 'pop'));
    if (st.jenis === 'ide') st.items.forEach((_, k) => catat(s.start + 0.2 + k * s.dur * 0.18, 'pop'));
    if (st.jenis === 'komen') st.items.forEach((_, k) => catat(st._t0 + 0.3 + k * 0.5, 'pop'));
    if (st.jenis === 'protes') { if (!st.lanjut) catat(st._t0, 'pop'); if (st.stempel != null) catat(st._s0 + st.stempel, 'stempel'); }
    if (st.jenis === 'hitung' && !st.lanjut) catat(st._t0, 'pop');
    if (st.jenis === 'kertas' && !st.lanjut) catat(st._t0, 'pop');
    if (st.jenis === 'petunjuk') st.items.forEach((_, k) => { if (!(st.lanjut && k < (st.sudah || 0))) catat(st._t0 + k * (st.jeda || 0.9), 'pop'); });
    if (st.jenis === 'tumpuk') st.items.forEach((_, k) => catat(st._t0 + k * 0.22 + 0.4, 'pop'));
  }
});

// kartu komentar ala media sosial, pusat (cx, cy)
const WARNA_AV = ['#e76f51', '#2a9d8f', '#8338ec', '#f4a261', '#3a86ff', '#e63946'];
function bungkus(str, size, maks) {
  const out = [[]]; let lw = 0;
  for (const k of str.split(' ')) { const w = ukur(k + ' ', size, 600); if (lw + w > maks && out[out.length - 1].length) { out.push([]); lw = 0; } out[out.length - 1].push(k); lw += w; }
  return out.map(b => b.join(' '));
}
function gambarKartuKomen(akun, isi, like, cx, cy, kLike = 1, kabur = 0) {
  const w = 640, size = 27, br = bungkus(isi, size, w - 130), h = 104 + br.length * 36;
  const x = cx - w / 2, y = cy - h / 2;
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(x, y + 7, w, h, 26); c.fill();
  c.fillStyle = '#fff'; rr(x, y, w, h, 26); c.fill();
  let hs = 0; for (const ch of akun) hs = (hs * 31 + ch.charCodeAt(0)) % 997;
  c.fillStyle = WARNA_AV[hs % WARNA_AV.length]; c.beginPath(); c.arc(x + 52, y + 50, 29, 0, Math.PI * 2); c.fill();
  teks((akun.replace('@', '')[0] || '?').toUpperCase(), x + 52, y + 52, { size: 30, warna: '#fff', bobot: 900 });
  if (kabur) c.filter = `blur(${9 * SKALA * kabur}px)`;
  teks(akun, x + 96, y + 38, { size: 23, warna: '#16181d', bobot: 800, align: 'left' });
  br.forEach((b, k) => teks(b, x + 96, y + 74 + k * 36, { size, warna: '#2b2f36', bobot: 600, align: 'left' }));
  c.filter = 'none';
  const n = Math.round(like * kLike).toLocaleString('id-ID');
  teks(`❤️ ${n}`, x + 96, y + h - 26, { size: 22, warna: '#e63946', bobot: 800, align: 'left' });
  teks('Balas', x + 96 + ukur(`❤️ ${n}`, 22) + 30, y + h - 26, { size: 21, warna: '#8a8f98', bobot: 700, align: 'left' });
  return h;
}
function kartuProtes(st, t, t0, ps) {
  const cy = st.y || 470, naik = st.naik ? 1 + Math.max(0, t - (st._naikT0 ?? t0)) * 0.06 : st.lanjut ? 1 : Math.min(1, 0.55 + (t - t0) / 1.2 * 0.45);
  let h = 0;
  denganSkala(W / 2, cy, ps, () => {
    const kb = !st.kabur ? 0 : st.buka == null ? 1 : 1 - Math.min(1, Math.max(0, (t - t0 - st.buka) / 0.6));
    h = gambarKartuKomen(st.akun, st.teks, st.like, W / 2, cy, naik, kb);
    if (st.kabur) {
      c.globalAlpha = kb;
      teks('???', W / 2, cy + 6, { size: 80, warna: KUNING, bobot: 900, garis: 16, warnaGaris: TEAL });
      c.globalAlpha = 1;
      pil(kb < 1 ? '🔓 KOMEN MISTERIUS' : '❤️ LIKE TERBANYAK', W / 2, cy - h / 2 - 26, 1, 'merah', 24);
    } else pil('💬 KOMEN WARGA', W / 2 - 195, cy - h / 2 - 6, 1, 'oren', 19, 18);
  });
  if (st.stempel != null) {          // stempel ✅ DIBANGUN mendarat di kartu
    const ts = st._s0 + st.stempel, u = (t - ts) / 0.3; if (u <= 0) return;
    const sk = u >= 1 ? 1 : 2.4 - 1.4 * easeOut(u);
    c.save(); c.globalAlpha = Math.min(1, u * 2); c.translate(W / 2 + 150, cy + 8); c.rotate(-0.16); c.scale(sk, sk);
    c.lineWidth = 7; c.strokeStyle = '#1f9d55'; c.fillStyle = 'rgba(255,255,255,.88)';
    const lb = st.teksStempel || '✅ DIBANGUN', w = ukur(lb, 40, 900) + 40;
    rr(-w / 2, -38, w, 76, 14); c.fill(); c.stroke();
    teks(lb, 0, 2, { size: 40, warna: '#1f9d55', bobot: 900 });
    c.restore();
  }
}
// kartu komen lanjutan yang like-nya terus naik: lanjutkan hitungan dari kartu yang sama di baris sebelumnya
SEG.forEach((s, i) => (s.stiker || []).forEach(st => {
  if (st.jenis !== 'protes' || !st.lanjut || !st.naik || i === 0) return;
  const lama = (SEG[i - 1].stiker || []).find(x => x.jenis === 'protes' && x.akun === st.akun);
  if (lama) { st._naikT0 = lama._naikT0 ?? lama._t0; st.like = lama.like; }
}));
function gambarStiker(st, s, i, t, slot) {
  const t0 = st._t0, ps = popS(t, t0);
  const y = 170 + slot * 110;
  switch (st.jenis) {
    case 'pil': return pil(st.teks, W / 2, st.y || y, ps, st.warna || 'kuning');
    case 'protes': return kartuProtes(st, t, t0, st.lanjut ? 1 : ps);
    case 'kertas': {          // kertas misterius bertulisan tangan, sebagian kabur
      const cx = W / 2, cy = st.y || 560;
      return denganSkala(cx, cy, st.lanjut ? 1 : ps, () => {
        c.save(); c.translate(cx, cy); c.rotate(-0.07);
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-250 + 8, -130 + 10, 500, 260);
        c.fillStyle = '#f3ead2'; c.fillRect(-250, -130, 500, 260);
        c.strokeStyle = 'rgba(120,150,200,.35)'; c.lineWidth = 2; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-230, -70 + k * 46); c.lineTo(230, -70 + k * 46); c.stroke(); }
        teks('📝 PETUNJUK', -230, -102, { size: 24, warna: '#b5541b', align: 'left' });
        const br = (st.teks || '').split('|');
        br.forEach((b, k) => { if (st.kabur && k === br.length - 1) c.filter = `blur(${4 * SKALA}px)`; teks(b, -220, -40 + k * 50, { size: 40, warna: '#20304a', bobot: 700, align: 'left' }); c.filter = 'none'; });
        c.restore();
      });
    }
    case 'petunjuk': {        // kartu petunjuk bernomor, muncul satu per satu
      return st.items.forEach(([ik, lb], k) => {
        const tk = t0 + k * (st.jeda || 0.9), sk = (st.lanjut && k < (st.sudah || 0)) ? 1 : popS(t, tk); if (sk <= 0) return;
        const y = (st.y || 170) + k * 112;
        kartu(W / 2, y, 560, 92, sk, (x, yy) => {
          c.fillStyle = '#16324f'; c.beginPath(); c.arc(x + 50, yy + 46, 30, 0, Math.PI * 2); c.fill();
          teks(String(k + 1), x + 50, yy + 48, { size: 30, warna: KUNING });
          teks(ik, x + 118, yy + 48, { size: 42 });
          teks(lb, x + 165, yy + 48, { size: 30, warna: '#16324f', align: 'left' });
        }, { bg: KREM, tepi: OREN });
      });
    }   // lanjut = kartu dari baris sebelumnya, tidak muncul ulang
    case 'nota': {            // nota pengeluaran: baris muncul satu per satu, lalu TOTAL + cap
      const cx = W / 2, cy = st.y || 520, n = st.items.length, hh = 150 + n * 54;
      return denganSkala(cx, cy, st.lanjut ? 1 : ps, () => {
        c.save(); c.translate(cx, cy); c.rotate(-0.035);
        c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-270 + 8, -hh / 2 + 10, 540, hh);
        c.fillStyle = '#fdfbf4'; c.fillRect(-270, -hh / 2, 540, hh);
        for (let x = -270; x < 270; x += 20) { c.beginPath(); c.moveTo(x, hh / 2); c.lineTo(x + 10, hh / 2 + 10); c.lineTo(x + 20, hh / 2); c.fillStyle = '#fdfbf4'; c.fill(); }
        teks(st.judul || '🧾 NOTA PEMBANGUNAN', 0, -hh / 2 + 36, { size: 30, warna: '#16324f' });
        c.strokeStyle = '#9aa5b1'; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(-240, -hh / 2 + 62); c.lineTo(240, -hh / 2 + 62); c.stroke(); c.setLineDash([]);
        st.items.forEach(([lb, rp], k) => {
          const tk = t0 + 0.2 + k * (st.jeda || 0.45); if (!st.lanjut && t < tk) return;
          const y = -hh / 2 + 96 + k * 54;
          teks(lb, -240, y, { size: 28, warna: '#20304a', bobot: 700, align: 'left' });
          teks(rp, 240, y, { size: 28, warna: '#20304a', bobot: 700, align: 'right' });
        });
        const tt = t0 + 0.2 + n * (st.jeda || 0.45) + 0.3;
        if (st.lanjut || t >= tt) {
          c.strokeStyle = '#20304a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-240, hh / 2 - 58); c.lineTo(240, hh / 2 - 58); c.stroke();
          teks('TOTAL', -240, hh / 2 - 30, { size: 32, warna: '#d62828', align: 'left' });
          teks(st.total || '', 240, hh / 2 - 30, { size: 32, warna: '#d62828', align: 'right' });
        }
        if (st.cap && (st.lanjut || t >= tt + 0.5)) {
          const sc = st.lanjut ? 1 : popS(t, tt + 0.5, 0.22);
          c.save(); c.translate(110, -10); c.rotate(-0.25);
          denganSkala(0, 0, sc, () => { const w = ukur(st.cap, 40) + 40; c.lineWidth = 7; c.strokeStyle = '#d62828'; rr(-w / 2, -40, w, 80, 14); c.stroke(); teks(st.cap, 0, 2, { size: 40, warna: '#d62828' }); });
          c.restore();
        }
        c.restore();
      });
    }
    case 'angka': {           // penghitung bebas: {pre, post, dari, ke, lama}
      const u = Math.min(1, Math.max(0, (t - t0 - 0.2) / (st.lama || 2))), v = Math.round((st.dari || 0) + ((st.ke || 0) - (st.dari || 0)) * ease(u));
      return pil((st.pre || '') + v.toLocaleString('id-ID') + (st.post || ''), W / 2, st.y || 640, (st.lanjut ? 1 : ps) * (1 + 0.05 * Math.max(0, Math.sin(t * 9)) * (u < 1 ? 1 : 0)), st.warna || 'oren', st.size || 46);
    }
    case 'kas': {             // penghitung KAS KOTA yang naik dari "dari" ke "ke"
      const u = Math.min(1, Math.max(0, (t - t0 - 0.3) / (st.lama || 1.6))), v = Math.round(((st.dari || 0) + ((st.ke || 0) - (st.dari || 0)) * ease(u)) / 1000) * 1000;
      const lbl = '💰 KAS KOTA: Rp' + v.toLocaleString('id-ID');
      return pil(lbl, W / 2, st.y || 640, (st.lanjut ? 1 : ps) * (1 + 0.06 * Math.max(0, Math.sin(t * 9)) * (u < 1 ? 1 : 0)), st.warna || 'kuning', st.size || 46);
    }
    case 'hitung': {          // penghitung rumah terisi, mis. "🏠 3/6 TERISI"
      const n = window._nIsi || 0, tot = st.total || 6, kd = (st.lanjut ? 1 : popS(t, t0)) * (1 + 0.08 * Math.max(0, Math.sin(t * 8)));
      return pil(`🏠 ${n}/${tot} TERISI${n >= tot ? ' · PENUH!' : ''}`, W / 2, st.y || 600, kd, n >= tot - 1 ? 'merah' : 'kuning', 40);
    }
    case 'tumpuk': {          // kartu komen protes berjatuhan menumpuk
      st.items.forEach((it, k) => {
        const tk = t0 + k * 0.22, u = (t - tk) / 0.45; if (u <= 0) return;
        const e = easeOut(Math.min(1, u)), x0 = [230, 470, 330, 520, 190, 420][k % 6], y1 = 1150 + (k % 3) * 45 - Math.floor(k / 3) * 30;
        const rot = [-0.12, 0.09, -0.05, 0.14, 0.04, -0.1][k % 6] * e;
        c.save(); c.translate(x0, -200 + (y1 + 200) * e); c.rotate(rot); c.scale(0.62, 0.62);
        gambarKartuKomen(it[0], it[1], it[2], 0, 0, 1, false); c.restore();
      });
      return;
    }
    case 'papan': return pil(st.teks, W / 2, y, ps, 'oren', 34);
    case 'url': return pil(st.teks, W / 2, st.y || 230, ps, 'teal', 34);
    case 'kartu_teks': {
      const size = pas(st.teks, 84, 520);
      return kartu(W / 2, 300, Math.max(360, ukur(st.teks, size) + 100), 170, ps, (x, yy) => teks(st.teks, W / 2, yy + 88, { size, warna: TEAL }), { bg: KREM });
    }
    case 'judul': {
      const s2 = popS(t, t0 + 0.55, 0.35), ts = pas(st.teks, 80, 640);
      if (st.atas) denganSkala(W / 2, 290, ps, () => teks(st.atas, W / 2, 290, { size: 44, warna: '#fff', garis: 12 }));
      denganSkala(W / 2, 370, st.atas ? s2 : ps, () => teks(st.teks, W / 2, 370, { size: ts, warna: KUNING, garis: 18 }));
      if (st.sub) denganSkala(W / 2, 450, popS(t, t0 + 1.0, 0.3), () => pil(st.sub, W / 2, 450, 1, 'putih', 30, 22));
      return;
    }
    case 'kenalan':           // template perkenalan: "iki SidoarjoVerse, kota impian sing dibangun teko komen kalian"
      return kartu(W / 2, st.y || 250, 620, 150, ps, (x, yy) => {
        c.fillStyle = TEAL; rr(x, yy, 620, 52, [24, 24, 0, 0]); c.fill();
        teks('🏙️ KENALAN SIK, REK!', x + 310, yy + 28, { size: 26, warna: KUNING });
        teks(st.judul || 'SidoarjoVerse', x + 310, yy + 82, { size: 36, warna: '#16324f', bobot: 900 });
        teks(st.sub || 'kota impian sing dibangun teko komen kalian 💬', x + 310, yy + 124, { size: 22, warna: '#5b7083', bobot: 700 });
      }, { bg: KREM });
    case 'follow':
      return kartu(W / 2, 282, 600, 104, ps, (x, yy) => {
        c.fillStyle = TEAL; c.beginPath(); c.arc(x + 58, yy + 52, 34, 0, Math.PI * 2); c.fill();
        teks('🐟', x + 58, yy + 54, { size: 34 });
        teks('@sidoarjoverse', x + 106, yy + 38, { size: 27, warna: '#16324f', align: 'left' });
        teks('Kota Delta dari komen kamu', x + 106, yy + 72, { size: 19, warna: '#5b7083', bobot: 500, align: 'left' });
        const ikut = t > t0 + 1.0;
        c.fillStyle = ikut ? '#e8eef1' : '#3a86ff'; rr(x + 420, yy + 30, 160, 46, 14); c.fill();
        teks(ikut ? 'Mengikuti ✓' : 'Ikuti', x + 500, yy + 54, { size: 21, warna: ikut ? '#16324f' : '#fff' });
      });
    case 'aturan':
      return kartu(W / 2, 300, 600, 250, ps, (x, yy) => {
        c.fillStyle = TEAL; rr(x, yy, 600, 66, [26, 26, 0, 0]); c.fill();
        teks(st.judul || '📜 ATURAN KOTA No. 1', x + 300, yy + 35, { size: 32, warna: KUNING });
        teks(st.baris1 || 'Komen ❤️ like terbanyak', x + 300, yy + 118, { size: pas(st.baris1 || 'Komen ❤️ like terbanyak', 38, 560), warna: '#16324f' });
        const t2 = s.start + s.dur * 0.45;
        if (t >= t2) denganSkala(x + 300, yy + 190, popS(t, t2), () => teks(st.baris2 || '→ BESOK DIBANGUN 🏗️', x + 300, yy + 190, { size: pas(st.baris2 || '→ BESOK DIBANGUN 🏗️', 40, 560), warna: OREN }));
      }, { bg: KREM });
    case 'stempel': {
      const t2 = s.start + s.dur * 0.8; if (t < t2) return;
      const sc = popS(t, t2, 0.22) * (1 + Math.max(0, 0.6 - (t - t2)) * 0.6);
      c.save(); c.translate(W / 2 + 110, 470); c.rotate(-0.16);
      denganSkala(0, 0, sc, () => { const sz = pas(st.teks, 38, 380); const w = ukur(st.teks, sz) + 40; c.lineWidth = 7; c.strokeStyle = '#d62828'; rr(-w / 2, -40, w, 80, 14); c.stroke(); teks(st.teks, 0, 2, { size: sz, warna: '#d62828' }); });
      c.restore(); return;
    }
    case 'ide':
      return st.items.forEach((str, k) => { const [x, yy] = POS_IDE[k % POS_IDE.length]; pil(str, x, yy, popS(t, s.start + 0.2 + k * s.dur * 0.18), 'putih', 30, 20); });
    case 'komen':
      return st.items.forEach(([u, kk], k) => {
        const tk = t0 + 0.3 + k * 0.5, kiri = k % 2 === 0;
        const w = Math.max(ukur(kk, 26, 600), ukur(u, 21)) + 110, cx = kiri ? 40 + w / 2 : W - 40 - w / 2, cy = (st.y || 290) + k * 100;
        kartu(cx, cy, w, 80, popS(t, tk), (x, yy) => {
          c.fillStyle = ['#f4a261', '#2a9d8f', '#8d5a97', '#e9c46a'][k % 4]; c.beginPath(); c.arc(x + 40, yy + 40, 22, 0, Math.PI * 2); c.fill();
          teks(u, x + 74, yy + 26, { size: 21, warna: '#5b7083', align: 'left' });
          teks(kk, x + 74, yy + 55, { size: 26, warna: '#16324f', bobot: 600, align: 'left' });
        }, { tepi: '#e7dcc8' });
      });
    case 'konfeti':
      for (const k of KONFETI) {
        const u = t - t0 - k.d; if (u < 0 || u > 2.4) continue;
        const yy = -30 + u * k.v, x = k.x + Math.sin(u * 3 + k.r) * 30;
        c.save(); c.translate(x, yy); c.rotate((k.r + u * 240) * Math.PI / 180); c.fillStyle = k.col; c.fillRect(-k.w / 2, -k.w / 4, k.w, k.w / 2); c.restore();
      }
      return;
    case 'klasemen': {
      const rows = st.rows || [];
      return kartu(W / 2, 330, 560, 120 + rows.length * 74, ps, (x, yy) => {
        c.fillStyle = TEAL; rr(x, yy, 560, 70, [26, 26, 0, 0]); c.fill();
        teks(st.judul || '🏆 KLASEMEN KECAMATAN', x + 280, yy + 37, { size: 30, warna: KUNING });
        const maks = Math.max(1, ...rows.map(r => r[1]));
        rows.forEach(([nm, n], k) => {
          const y0 = yy + 92 + k * 74, muncul = popS(t, t0 + 0.25 + k * 0.18);
          if (muncul <= 0) return;
          c.globalAlpha = Math.min(1, muncul);
          teks(k === 0 ? '🥇' : `${k + 1}.`, x + 46, y0 + 22, { size: 30, warna: '#16324f' });
          teks(nm, x + 86, y0 + 10, { size: 28, warna: '#16324f', align: 'left' });
          c.fillStyle = '#eadfcb'; rr(x + 86, y0 + 32, 330, 14, 7); c.fill();
          c.fillStyle = k === 0 ? OREN : '#2a9d8f'; rr(x + 86, y0 + 32, 330 * (n / maks) * Math.min(1, (t - t0) / 0.8), 14, 7); c.fill();
          teks(`${n} warga`, x + 520, y0 + 24, { size: 24, warna: '#5b7083', align: 'right', bobot: 700 });
          c.globalAlpha = 1;
        });
      }, { bg: KREM });
    }
    case 'layar': {
      const img = GAMBAR[st.gambar]; if (!img) return;
      const w = 400, h = w * img.height / img.width, cx = W / 2, cy = st.y || 560;
      denganSkala(cx, cy, ps, () => {
        c.save(); c.translate(cx, cy); c.rotate((st.miring || -0.03));
        c.fillStyle = 'rgba(0,0,0,.28)'; rr(-w / 2 - 14 + 10, -h / 2 - 56 + 16, w + 28, h + 84, 46); c.fill();
        c.fillStyle = '#16181d'; rr(-w / 2 - 14, -h / 2 - 56, w + 28, h + 84, 46); c.fill();
        c.fillStyle = '#f1f3f4'; rr(-w / 2, -h / 2 - 44, w, 40, [14, 14, 0, 0]); c.fill();
        teks('🔒 sidoarjoverse.github.io', 0, -h / 2 - 24, { size: 17, warna: '#3c4043', bobot: 600 });
        c.save(); rr(-w / 2, -h / 2 - 4, w, h, [0, 0, 14, 14]); c.clip(); c.drawImage(img, -w / 2, -h / 2 - 4, w, h); c.restore();
        if (st.ketuk) {          // lingkaran "ketuk" di posisi tombol (0..1 relatif gambar)
          const [fx, fy] = st.ketuk, px = -w / 2 + fx * w, py = -h / 2 - 4 + fy * h, u = ((t - t0) % 1.2) / 1.2;
          c.strokeStyle = `rgba(242,140,40,${1 - u})`; c.lineWidth = 6; c.beginPath(); c.arc(px, py, 18 + u * 30, 0, Math.PI * 2); c.stroke();
          c.fillStyle = 'rgba(242,140,40,.85)'; c.beginPath(); c.arc(px, py, 14, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      });
      if (st.label) pil(st.label, W / 2, 170, popS(t, t0 + 0.2), 'teal', 34);
      return;
    }
    case 'headline': {          // teks besar kiri atas; kata *bintang* kuning, muncul kata demi kata
      const kata = st.teks.split(' '), size = st.size || 56, maks = 620, lh = size * 1.18;
      const baris = [[]]; let lw = 0;
      for (const k of kata) { const w = ukur(k.replace(/\*/g, '') + ' ', size, 900); if (lw + w > maks && baris[baris.length - 1].length) { baris.push([]); lw = 0; } baris[baris.length - 1].push(k); lw += w; }
      let idx = 0;
      baris.forEach((br, bi) => {
        let x = 44; const yy = (st.y || 150) + bi * lh;
        for (const k of br) {
          const tk = t0 + idx * 0.07; idx++;
          const a = Math.min(1, Math.max(0, (t - tk) / 0.15)); if (a <= 0) continue;
          const bersih = k.replace(/\*/g, ''), sorot = k.includes('*');
          c.globalAlpha = a;
          teks(bersih, x, yy + (1 - a) * 18, { size, warna: sorot ? KUNING : '#fff', bobot: 900, align: 'left', garis: 12, warnaGaris: 'rgba(10,40,55,.85)' });
          c.globalAlpha = 1;
          x += ukur(bersih + ' ', size, 900);
        }
      });
      return;
    }
    case 'langkah': {           // kartu langkah bernomor; langkah sebelumnya tampil redup + ✓
      for (let k = 1; k <= st.no; k++) {
        const ini = k === st.no, cy = (st.y || 800) + (k - 1) * 122;
        const label = ini ? st.teks : (NASKAH.baris.flatMap(b => b.stiker || []).find(x => x.jenis === 'langkah' && x.no === k) || {}).teks || '';
        const sc = ini ? ps : 1;
        c.globalAlpha = ini ? 1 : 0.72;
        kartu(W / 2, cy, 620, 108, sc, (x, yy) => {
          c.fillStyle = ini ? OREN : '#2a9d8f'; c.beginPath(); c.arc(x + 62, yy + 54, 36, 0, Math.PI * 2); c.fill();
          teks(ini ? String(k) : '✓', x + 62, yy + 56, { size: 38, warna: '#fff', bobot: 900 });
          const sz = pas(label, 34, ini && st.follow ? 330 : 470, 800);
          teks(label, x + 118, yy + 56, { size: sz, warna: '#16324f', align: 'left' });
          if (ini && st.follow) { const ikut = t > t0 + 1.1; c.fillStyle = ikut ? '#e8eef1' : '#3a86ff'; rr(x + 456, yy + 31, 144, 46, 14); c.fill(); teks(ikut ? 'Mengikuti ✓' : 'Ikuti', x + 528, yy + 55, { size: 20, warna: ikut ? '#16324f' : '#fff' }); }
          if (ini && st.ktp) teks('🪪', x + 560, yy + 56, { size: 50 });
        }, { bg: KREM });
        c.globalAlpha = 1;
      }
      return;
    }
    case 'chip':                // daftar fitur kiri, muncul satu per satu
      return st.items.forEach((str, k) => {
        const tk = st.lanjut && k === 0 ? -99 : t0 + (st.lanjut ? k - 1 : k) * 0.45;
        const sc = popS(t, tk); if (sc <= 0) return;
        const size = 32, w = ukur(str, size) + 52, cy = (st.y || 330) + k * 84;
        denganSkala(44 + w / 2, cy, sc, () => { c.fillStyle = 'rgba(15,76,92,.92)'; rr(44, cy - 34, w, 68, 34); c.fill(); teks(str, 44 + w / 2, cy + 2, { size, warna: '#fff' }); });
      });
    case 'tangga': {            // tangga jabatan: penanda "kamu" naik dari bawah ke atas
      const nItem = st.items.length, y0 = st.y || 820, dy = 120;
      st.items.forEach((str, k) => {
        const cy = y0 - k * dy, cx = 210 + k * 70, tk = t0 + k * 0.35, sc = popS(t, tk); if (sc <= 0) return;
        const w = ukur(str, 32) + 56, puncak = k === nItem - 1;
        denganSkala(cx, cy, sc, () => { c.fillStyle = puncak ? KUNING : '#ffffff'; rr(cx - w / 2, cy - 36, w, 72, 20); c.fill(); c.lineWidth = 4; c.strokeStyle = TEAL; c.stroke(); teks(str, cx, cy + 2, { size: 32, warna: TEAL }); });
        if (k > 0 && sc > 0.9) teks('▲', 210 + (k - 0.5) * 70, y0 - (k - 0.5) * dy, { size: 26, warna: '#fff', garis: 6, warnaGaris: TEAL });
      });
      const u = Math.min(nItem - 1, Math.max(0, (t - t0 - 0.6) / ((s.dur - 0.8) / (nItem - 1))));
      const k0 = Math.floor(u), f2 = ease(u - k0), k1 = Math.min(nItem - 1, k0 + 1), kk = k0 + (k1 - k0) * f2;
      const cx = 210 + kk * 70, cy = y0 - kk * dy, w = ukur(st.items[Math.round(kk)], 32) + 56;
      if (t > t0 + 0.4) pil('⬅ kamu', cx + w / 2 + 90, cy, popS(t, t0 + 0.4), 'oren', 28, 18);
      return;
    }
    case 'voting': {            // kartu LIVE: bar suara bertambah, pemenang dapat mahkota
      const it = st.items, maks = Math.max(...it.map(x => x[1])), cy = st.y || 560, hh = 100 + it.length * 92;
      const prog = Math.min(1, Math.max(0, (t - t0 - 0.3) / 2.2)), menang = prog >= 1;
      return kartu(W / 2, cy, 600, hh, ps, (x, yy) => {
        c.fillStyle = TEAL; rr(x, yy, 600, 70, [26, 26, 0, 0]); c.fill();
        c.fillStyle = (Math.floor(t * 2) % 2) ? '#e63946' : '#ff6b6b'; c.beginPath(); c.arc(x + 40, yy + 35, 11, 0, Math.PI * 2); c.fill();
        teks('LIVE · KOMEN = SUARA', x + 300, yy + 37, { size: 28, warna: KUNING });
        it.forEach(([nm, n], k) => {
          const y0 = yy + 92 + k * 92, juara = menang && n === maks, nn = Math.round(n * ease(prog));
          if (juara) { c.fillStyle = 'rgba(255,209,102,.35)'; rr(x + 14, y0 - 12, 572, 84, 18); c.fill(); }
          teks(nm + (juara ? '  👑' : ''), x + 34, y0 + 14, { size: 30, warna: '#16324f', align: 'left' });
          c.fillStyle = '#eadfcb'; rr(x + 34, y0 + 42, 430, 18, 9); c.fill();
          c.fillStyle = juara ? OREN : '#2a9d8f'; rr(x + 34, y0 + 42, Math.max(18, 430 * (n / maks) * ease(prog)), 18, 9); c.fill();
          teks(`❤️ ${nn}`, x + 566, y0 + 50, { size: 26, warna: '#5b7083', align: 'right', bobot: 700 });
        });
      }, { bg: KREM });
    }
    case 'lahan': {
      if (t < s.start + s.dur * 0.4) return;
      const [px, py] = proyeksi(V(+lahanB.x, 0.5, +lahanB.z));
      return denganSkala(px, py, popS(t, s.start + s.dur * 0.4, 0.35), () => teks('???', px, py, { size: 120, warna: '#fff', garis: 16, warnaGaris: OREN }));
    }
  }
}

function overlay(t) {
  c.save(); c.scale(SKALA, SKALA);
  if (NASKAH.day != null) {   // lencana DAY di kiri atas, akun di kanan atas
    const lb = `DAY ${NASKAH.day}`; const lw = ukur(lb, 30) + 36;
    c.fillStyle = '#16181d'; rr(36, 40, lw, 52, 14); c.fill(); teks(lb, 36 + lw / 2, 67, { size: 30, warna: KUNING });
    if (NASKAH.episode != null) {   // lencana EPS kecil di samping DAY, selama video
      const le = `EPS ${NASKAH.episode}`, ew = ukur(le, 26) + 30;
      c.fillStyle = OREN; rr(36 + lw + 12, 43, ew, 46, 13); c.fill(); teks(le, 36 + lw + 12 + ew / 2, 67, { size: 26, warna: '#fff' });
    }
    teks('@sidoarjoverse', W - 40, 66, { size: 24, warna: 'rgba(255,255,255,.92)', align: 'right', garis: 6, warnaGaris: 'rgba(15,76,92,.6)' });
  } else teks('@sidoarjoverse', 40, 64, { size: 26, warna: 'rgba(255,255,255,.92)', align: 'left', garis: 6, warnaGaris: 'rgba(15,76,92,.6)' });
  if (NASKAH.episode != null && t < 2.6) {   // aturan: setiap video dibuka dengan keterangan episode
    const k = popS(t, 0.05, 0.4), keluar = t > 2.2 ? Math.max(0, 1 - (t - 2.2) / 0.4) : 1;
    c.save(); c.globalAlpha = keluar;
    denganSkala(W / 2, 395, k, () => {
      const lb = `EPISODE ${NASKAH.episode}`, w = ukur(lb, 64, 900) + 90;
      c.fillStyle = 'rgba(15,76,92,.94)'; rr(W / 2 - w / 2, 340, w, 110, 30); c.fill();
      c.strokeStyle = KUNING; c.lineWidth = 6; c.stroke();
      teks(lb, W / 2, 398, { size: 64, warna: KUNING, bobot: 900 });
      if (NASKAH.seri) teks(NASKAH.seri, W / 2, 482, { size: 32, warna: '#fff', garis: 8, warnaGaris: 'rgba(15,76,92,.8)' });
    });
    c.restore();
  }
  const i = segPada(t), s = SEG[i];
  let slot = 0;
  for (const st of s.stiker || []) { if (t >= st._t0 && !(st.sampai != null && t > s.start + st.sampai)) gambarStiker(st, s, i, t, slot); if (['pil', 'papan'].includes(st.jenis)) slot++; }
  // krik-krik di jeda setelah baris
  if (i > 0 && SEG[i - 1].sfx === 'krik' && t < s.start) {
    const u = t - (SEG[i - 1].start + SEG[i - 1].dur);
    c.globalAlpha = Math.min(1, u / 0.3);
    teks('krik… krik… 🦗', W / 2 + Math.sin(t * 9) * 4, 640, { size: 46, warna: '#fff', bobot: 700, garis: 10, warnaGaris: 'rgba(0,0,0,.35)' });
    c.globalAlpha = 1;
  }
  subtitle(t);
  c.restore();
}

// ------------------------------------------------------------ API untuk perekam
let tPrev = 0;
let kabutSkr = null;
// tampilan rekaman handycam (found footage): REC, waktu rekam, tanggal, baterai, bingkai, bintik film, glitch saat ganti adegan
const BINTIK = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), im = g.createImageData(256, 256), r = rng('bintik');
  for (let k = 0; k < im.data.length; k += 4) { const v = Math.floor(r() * 255); im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); return cv; })();
function handycam(t, s, i) {
  c.save(); c.globalAlpha = 0.07; c.globalCompositeOperation = 'overlay';
  const ox = (t * 977) % 256, oy = (t * 613) % 256; for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) c.drawImage(BINTIK, x, y);
  c.restore();
  const m = 46, pj = 54; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4;
  for (const [x, y, sx, sy] of [[m, m + 60, 1, 1], [W - m, m + 60, -1, 1], [m, H - m - 60, 1, -1], [W - m, H - m - 60, -1, -1]]) { c.beginPath(); c.moveTo(x, y + sy * pj); c.lineTo(x, y); c.lineTo(x + sx * pj, y); c.stroke(); }
  const bayang = (f) => { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 6; f(); c.restore(); };
  bayang(() => {
    if (Math.floor(t * 1.4) % 2 === 0) { c.fillStyle = '#ff2b2b'; c.beginPath(); c.arc(m + 34, m + 104, 13, 0, 7); c.fill(); }
    teks('REC', m + 58, m + 104, { size: 34, warna: '#fff', align: 'left', bobot: 800 });
    const dtk = Math.floor(t), tc = `00:${String(Math.floor(dtk / 60)).padStart(2, '0')}:${String(dtk % 60).padStart(2, '0')}`;
    teks(tc, W - m - 14, m + 104, { size: 30, warna: '#fff', align: 'right', bobot: 700 });
    teks(NASKAH.tanggalRekam || '16 NOV 2026', m + 18, H - m - 92, { size: 26, warna: '#fff', align: 'left', bobot: 700 });
    teks(s.jamRekam || '', W - m - 14, H - m - 92, { size: 26, warna: '#fff', align: 'right', bobot: 700 });
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(W - m - 70, m + 128, 50, 22); c.fillStyle = '#fff'; c.fillRect(W - m - 20, m + 134, 5, 10);
    const bat = Math.max(1, 4 - Math.floor(t / (TL.durasi / 4))); for (let k = 0; k < bat; k++) c.fillRect(W - m - 66 + k * 11.5, m + 132, 9, 14);
  });
  const g0 = s.glitch ? (t - mulai(i)) : 9;
  if (g0 >= 0 && g0 < 0.4) {   // glitch ganti adegan
    const r = rng('g' + Math.floor(t * 30));
    for (let k = 0; k < 9; k++) { const y = r() * H, hh = 8 + r() * 60, dx = (r() - 0.5) * 120; c.drawImage(out, 0, y * SKALA, out.width, hh * SKALA, dx, y, W, hh); }
    c.fillStyle = `rgba(255,255,255,${0.25 * (1 - g0 / 0.4)})`; c.fillRect(0, 0, W, H);
  }
}
// Baris perkenalan (stiker "kenalan"): montase dunia Keliling Sidoarjo (alat/intro-keliling/montase.mp4 → video/_intro/). Matikan: "montase": false
const MONTASE = [['alun2', 0, 0.24], ['stadion', 0.24, 0.37], ['stasiun', 0.37, 0.50], ['alun', 0.50, 0.69], ['gajah', 0.69, 1]], montaseImg = new Map();
function montase(i, t) {
  const s = SEG[i]; if (s.montase === false || !(s.stiker || []).some(x => x.jenis === 'kenalan')) return null;
  const akhir = SEG[i + 1] ? SEG[i + 1].start : TL.durasi, u = Math.max(0, Math.min(0.9999, (t - s.start) / (akhir - s.start)));
  const [n, a] = MONTASE.find(m => u < m[2]), k = Math.floor((u - a) * (akhir - s.start) * FPS + 1e-3); return `${n}/${k}`;
}
async function siapMontase(f) {
  const t = f / FPS, k = montase(segPada(t), t); if (!k || montaseImg.has(k)) return; montaseImg.clear();
  const [n, d] = k.split('/'), PJG = { alun2: 64, stadion: 36, stasiun: 36, alun: 50, gajah: 82 };
  const g = new Image(); g.src = `video/_intro/${n}/${String(Math.min(PJG[n] - 1, +d)).padStart(4, '0')}.jpg`;
  try { await g.decode(); montaseImg.set(k, g); } catch { throw new Error('Montase perkenalan belum ada: jalankan bash alat/intro-keliling/siap.sh'); }
}
window.video = {
  siap: siapMontase,
  N, FPS, durasi: TL.durasi, sfx,
  render(f, mutu = 0.9) {
    const t = f / FPS, dt = Math.max(0, t - tPrev); tPrev = t;
    animDarjo(t, f);
    const i = segPada(t), s = SEG[i];
    const ada = (s.stiker || []).some(x => x.jenis === 'lahan');
    const ks = (t - s.start - 0.3) / 0.5;
    sorot.visible = ada && ks > 0;
    sorot.material.opacity = Math.min(1, Math.max(0, ks)) * (0.42 + Math.sin(t * 6) * 0.14);
    { const kb = s.kabut ?? NASKAH.kabut ?? 1; if (kb !== kabutSkr) { kabutSkr = kb; world.setKabut(kb); } }   // kabut per baris (shot sinematik jernih)
    kamera(t);
    if (s.getar != null) {           // layar bergetar (kaget)
      const u = t - (s.start + s.dur * s.getar);
      if (u > 0 && u < 1.1) { const a = 0.35 * (1 - u / 1.1); camera.position.x += Math.sin(t * 91) * a; camera.position.y += Math.sin(t * 73) * a * 0.7; }
    }
    aturHantu(t, s); aturCahaya(t, s); aturSepur(t, s); aturMbah(t, s); aturKunang(t, s); aturKepsek(t, s); aturRumah(t, i); aturKerumunan(t, s);
    { const jm = NASKAH.jam ?? 9.3, gelap = (jm > 18.5 || jm < 5.5) && s.darjo !== 'pojok'; lampuDarjo.intensity = gelap && !s.footage ? 16 : 0; lampuDarjo.position.set(0.9, 2.7, 3.4); }
    senter.intensity = s.footage ? 40 : 0;
    if (!s.footage) { const a = darjo.userData.anim; a.legs[0].rotation.x = a.legs[1].rotation.x = 0; }
    const pj = s.darjo === 'pojok';
    if (s.darjo === 'tidak') { if (darjo.parent) darjo.parent.remove(darjo); }
    const diDalam = DALAM && SHOT[i].dalam;
    if (s.darjo === 'tidak') { /* tanpa Cak Darjo (shot sinematik murni) */ }
    else if (pj) { scPojok.add(darjo); darjo.position.set(0, darjo.position.y, 0); darjo.rotation.y = -0.35; }
    else if (s.footage) {          // Cak Darjo ronda di lokasi (adegan rekaman CCTV)
      const f = s.footage, u = (t - mulai(i)) / (selesai(i) - mulai(i));
      scene.add(darjo);
      let x = f.dari[0], z = f.dari[1], ry = f.ry ?? Math.PI, lompat = 0, lari = 0;
      const jalanK = Math.min(1, u / (f.jalan ?? 0.6)); x += (f.ke[0] - f.dari[0]) * ease(jalanK); z += (f.ke[1] - f.dari[1]) * ease(jalanK);
      const melangkah = f.jalan != null && u < f.jalan;
      if (f.kaget != null && u >= f.kaget) {
        const v = u - f.kaget; lompat = Math.max(0, Math.sin(Math.min(1, v * 6) * Math.PI)) * 0.9;
        if (v > (f.diam ?? 0.3)) { lari = (v - (f.diam ?? 0.3)) * (selesai(i) - mulai(i)) * (f.cepat || 4.5); ry = 0.15; }
      }
      darjo.position.set(x + lari * 0.35, lompat + (melangkah || lari ? Math.abs(Math.sin(t * 11)) * 0.06 : 0), z + lari);
      darjo.rotation.y = ry;
      const a = darjo.userData.anim, sw = lari ? Math.sin(t * 22) * 1.1 : melangkah ? Math.sin(t * 9) * 0.5 : 0;
      a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw;
      if (lari) { tangan.rotation.set(-sw, 0, 0.3); if (tanganKiri) tanganKiri.rotation.set(sw, 0, -0.3); }
    }
    else if (s.darjoDi) { scene.add(darjo); const [dx, dz, dry, dy] = s.darjoDi; darjo.position.set(dx, (dy || 0) + darjo.position.y, dz); darjo.rotation.y = dry || 0; const c = Math.cos(dry || 0), sn = Math.sin(dry || 0); lampuDarjo.position.set(dx + 0.5 * c + 2.4 * sn, (dy || 0) + 2.7, dz - 0.5 * sn + 2.4 * c); }   // Cak Darjo berdiri di lokasi mana pun (mis. vlog selfie)
    else if (diDalam && s.darjoKelas) { DALAM.scene.add(darjo); const [dx, dz, dry] = s.darjoKelas; darjo.position.set(dx, darjo.position.y, dz); darjo.rotation.y = dry || 0; }
    else if (diDalam) { DALAM.scene.add(darjo); darjo.position.set(-1.75, darjo.position.y, 2.9); darjo.rotation.y = 0.3; }
    else { scene.add(darjo); const dp = keP(V(0, 0, 0.6)); darjo.position.set(dp.x, darjo.position.y, dp.z); darjo.rotation.y = PG ? PG.ry : 0; if (PG) { const lp = keP(V(0.9, 2.7, 3.4)); lampuDarjo.position.copy(lp); } }
    aturVlog(t, s, i);
    // siang → malam (naskah "malam": true)
    // jam per baris (naskah "jam": [[fraksi, jam], ...]) → siang/malam berganti di tengah kalimat
    if (s.jam) {
      const u = (t - s.start) / s.dur, kf = s.jam; let h = kf[0][1];
      for (let k = 1; k < kf.length; k++) if (u >= kf[k - 1][0]) h = kf[k - 1][1] + (kf[k][1] - kf[k - 1][1]) * ease((u - kf[k - 1][0]) / (kf[k][0] - kf[k - 1][0]));
      world.setJam(h);
    } else if (i > 0 && SEG[i - 1].jam) world.setJam(NASKAH.jam ?? 9.3);
    // avatar "@kamu" muncul, lalu label namanya muncul
    if (kamu) {
      const muncul = s.muncul === 'avatar' ? popS(t, s.start + 1.6, 0.4) : 1;
      kamu.g.scale.setScalar(kamu._s * Math.max(0.0001, muncul));
      if (kamu._lbl) {
        const ls = s.muncul === 'avatar' ? 0 : s.muncul === 'label' ? popS(t, s.start + 0.6, 0.35) : 1;
        kamu._lbl.scale.copy(kamu._ls).multiplyScalar(Math.max(0.0001, ls));
      }
    }
    // saat kamera dekat, sembunyikan warga yang lewat di antara kamera dan Cak Darjo
    const dekat = /^(closeup|medium|ayam)/.test(String(s.kamera || 'closeup'));
    for (const ch of world.karakter()) {
      if (ch.g === world.maskot().g) continue;
      const p = ch.g.position;
      ch.g.visible = !(dekat && p.z > 0.0 && Math.abs(p.x) < 4.5) && !s.footage;
      const label = ch.g.children.find(o => o.isSprite);          // label nama terlalu dekat → terlalu besar di layar
      if (label) label.visible = !(dekat && Math.hypot(p.x, p.z - 0.6) < 7) && ch.g.position.distanceTo(camera.position) > 9 && !String(s.kamera).startsWith('cctv');
    }
    for (const l of labelBangunan) { l.getWorldPosition(_wp); l.visible = /^(warga|sinema|cctv)/.test(String(s.kamera)) ? false : _wp.distanceTo(camera.position) > 13; }
    aturJalan(t); aturTamu(t);
    { const u = (t - s.start) / s.dur, kh = s.hujan != null ? Math.min(1, Math.max(0, (u - s.hujan) / 0.08)) * (s.hujanKuat ?? 1) : 0; if (Math.abs(world.hujan() - kh) > 0.01) world.setHujan(kh); }
    world.setLampuMati(!!s.lampuMati || (s.kedip && (Math.sin(t * 29) + Math.sin(t * 13.7) > 0.4 || (t * 7) % 3 < 0.5)));
    const nIsi = aturPenghuni(t); window._nIsi = nIsi;
    if (NASKAH.tanpaPapan && !s.papanRumah) scene.traverse(o => { if (o.userData && o.userData.papanRumah) o.userData.papanRumah.visible = false; });
    aturIwak(t); aturBleduk(t); aturKelas(t, s); aturPemancing(t, s); aturPemain(t, i); JUARA.update(t, s, i); aturPenonton(t, s); aturHiu(t);
    const wp = wipePada(t, i); BOKEH.wipe(wp && !SHOT[i].dalam ? wp.u : null, wp && (wp.s.wipe === true ? 'cagak' : wp.s.wipe), wp ? (wp.s.wipeArah ?? 1) : 1);
    world.frame(Math.min(dt, 0.05) || 1 / FPS, t);
    { const kb = Math.max(s.bokeh ?? NASKAH.bokeh ?? 0, wp ? 0.6 : 0);
      if (kb > 0.01 && !(DALAM && SHOT[i].dalam)) BOKEH.terap(kb, jarakFokus(s)); }
    if (SC_JENENG.children.some(o => o.visible) && !(DALAM && SHOT[i].dalam)) { const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(SC_JENENG, camera); renderer.autoClear = ac; }
    if (diDalam) {
      if (DALAM.knot) DALAM.knot.rotation.y = t * 0.4;
      if (DALAM.ch) { DALAM.ch.position.y = Math.abs(Math.sin(t * 2.2)) * 0.02; if (DALAM.tangan) DALAM.tangan.rotation.z = t % 5 < 1.8 ? 2.4 + Math.sin(t * 12) * 0.35 : 0; }
      renderer.render(DALAM.scene, DALAM.cam);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const cctv = SHOT[i].cctv;
    if (cctv) c.filter = `grayscale(0.75) contrast(1.25) brightness(${NASKAH.cctvTerang || 1.7}) sepia(0.25) hue-rotate(60deg)`;
    const mt = montase(i, t), fm = mt && montaseImg.get(mt);
    if (fm) { c.drawImage(fm, 0, 0, out.width, out.height); c.font = `600 ${11 * SKALA}px sans-serif`; c.fillStyle = 'rgba(255,255,255,.85)'; c.textAlign = 'left'; c.fillText('© OpenStreetMap contributors', 18 * SKALA, (H - 14) * SKALA); } else c.drawImage(gl, 0, 0, out.width, out.height);
    c.filter = 'none';
    if (cctv) {                       // tampilan rekaman kamera pengawas
      c.save(); c.scale(SKALA, SKALA);
      c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = (t * 60) % 4; y < H; y += 4) c.fillRect(0, y, W, 1.4);
      for (let k = 0; k < 220; k++) { const h = Math.sin(k * 12.9898 + Math.floor(t * 30) * 78.233) * 43758.5453; const r = h - Math.floor(h); c.fillStyle = `rgba(255,255,255,${0.05 + r * 0.08})`; c.fillRect((r * 9973) % W, (r * 7919 * 3) % H, 2, 2); }
      const yb = 128;
      if (Math.floor(t * 2) % 2 === 0) { c.fillStyle = '#ff2b2b'; c.beginPath(); c.arc(56, yb, 11, 0, Math.PI * 2); c.fill(); }
      teks('REC', 76, yb + 1, { size: 26, warna: '#fff', bobot: 800, align: 'left', garis: 5, warnaGaris: 'rgba(0,0,0,.6)' });
      teks(NASKAH.cctvLabel || 'CAM 03 · BLOK A', W - 40, yb + 1, { size: 24, warna: '#fff', bobot: 700, align: 'right', garis: 5, warnaGaris: 'rgba(0,0,0,.6)' });
      const i0 = SHOT.findIndex(x => x.cctv), dtk = Math.floor(t - mulai(i0)) + (NASKAH.cctvDetik || 13);
      const kotak = (obj, h, lb, warna) => {            // kotak pelacak ala CCTV
        const [x1, y1] = proyeksi(obj.position.clone().add(V(0, h, 0))), [x2, y2] = proyeksi(obj.position.clone());
        const tinggi = Math.max(60, y2 - y1), lebar = tinggi * 0.7;
        c.strokeStyle = warna; c.lineWidth = 3; c.strokeRect(x1 - lebar / 2, y1 - 8, lebar, tinggi + 16);
        teks(lb, x1 - lebar / 2, y1 - 24, { size: 20, warna, bobot: 800, align: 'left', garis: 5, warnaGaris: 'rgba(0,0,0,.7)' });
      };
      if (s.footage) kotak(darjo, 2.4, 'CAK DARJO', '#ffd166');
      if (s.cahaya && cahaya.visible) kotak(cahaya, 0.8, s.cahaya.label || '??? 🔦', '#ff4d4d');
      if (hantu.visible) kotak(hantu, 2.6, '??? ' + (Math.floor(t * 3) % 2 ? '⚠️' : ''), '#ff4d4d');
      teks(`00:00:${String(dtk % 60).padStart(2, '0')}  ${NASKAH.cctvTanggal || '13/11/2026'}`, W - 40, H - 150, { size: 24, warna: '#fff', bobot: 700, align: 'right', garis: 5, warnaGaris: 'rgba(0,0,0,.6)' });
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3;
      for (const [x, y, dx, dy] of [[30, 100, 1, 1], [W - 30, 100, -1, 1], [30, H - 120, 1, -1], [W - 30, H - 120, -1, -1]]) { c.beginPath(); c.moveTo(x, y + dy * 40); c.lineTo(x, y); c.lineTo(x + dx * 40, y); c.stroke(); }
      c.restore();
    }
    if (s.hujan != null) {            // hujan: langit meredup + garis air jatuh
      const u = (t - s.start) / s.dur, k = Math.min(1, Math.max(0, (u - s.hujan) / 0.06));
      if (k > 0) {
        c.save(); c.scale(SKALA, SKALA);
        c.fillStyle = `rgba(40,60,85,${0.26 * k})`; c.fillRect(0, 0, W, H);
        c.strokeStyle = `rgba(210,225,240,${0.7 * k})`; c.lineWidth = 2; c.beginPath();
        for (let r = 0; r < 160; r++) { const x = (r * 97.3 + t * 120) % (W + 100) - 50, y = (r * 211.7 + t * 1500) % (H + 60) - 30; c.moveTo(x, y); c.lineTo(x - 7, y + 30); }
        c.stroke(); c.restore();
      }
    }
    c.save(); c.scale(SKALA, SKALA);
    if (NASKAH.vinyet || s.vinyet) {   // tepi layar gelap (suasana misteri)
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(5,8,20,${NASKAH.vinyet || 0.55})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    if (s.kilat != null) {             // kilat putih
      const u = t - (s.start + s.dur * s.kilat), a = u < 0 ? 0 : u < 0.12 ? 0.9 : u < 0.3 ? 0.9 * (1 - (u - 0.12) / 0.18) : u > 0.42 && u < 0.5 ? 0.6 : 0;
      if (a > 0) { c.fillStyle = `rgba(235,242,255,${a})`; c.fillRect(0, 0, W, H); }
    }
    if (s.fadeOut) { const a = 1 - (selesai(i) - t) / s.fadeOut; if (a > 0) { c.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; c.fillRect(0, 0, W, H); } }   // transisi: tenggelam ke gelap
    if (s.fade) { const a = 1 - (t - mulai(i)) / s.fade; if (a > 0) { c.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; c.fillRect(0, 0, W, H); } }   // transisi: muncul dari gelap
    if (NASKAH.handycam) handycam(t, s, i);
    if (NASKAH.bioskop || s.bioskop) { c.fillStyle = '#000'; c.fillRect(0, 0, W, 96); c.fillRect(0, H - 96, W, 96); }   // garis hitam ala film
    c.restore();
    if (pj) {
      rPojok.render(scPojok, camPojok);
      const masuk = i > 0 && SEG[i - 1].darjo === 'pojok' ? 1 : easeOut((t - mulai(i)) / 0.45);
      c.drawImage(rPojok.domElement, (W - PW + 10 + (1 - masuk) * PW) * SKALA, (H - PH) * SKALA, PW * SKALA, PH * SKALA);
    }
    overlay(t);
    return out.toDataURL('image/jpeg', mutu);
  },
};
window.videoSiap = true;
