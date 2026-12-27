// TEMBUS DELTA · minigame balapan SidoarjoVerse (balap.html)
// Motor Cak Darjo nyalip macet teko Bundaran Aloha sampek Porong sakdurunge wektu entek.
// 3 jalur, lalu lintas acak, kombo nyalip mepet, 5 barang, 4 tahap + bonus "Malam Taun Baru", kartu skor 9:16.
import * as THREE from 'three';
import { gaweMotor, makeCakDarjo } from './world.js';

const $ = id => document.getElementById(id);
const JALUR = [-3.3, 0, 3.3], LEBAR_DALAN = 12;
// UMKM: banner nang ruko pinggir dalan (ganti / tambah nang kene; fiktif utawa mitra resmi SidoarjoVerse)
const BANNER = [
  { t: 'PASANG IKLAN UMKM-MU NANG KENE!', s: 'hubungi admin SidoarjoVerse', bg: '#ffd166', fg: '#16324f' },
  { t: 'KUPANG LONTONG CAK MAN', s: 'pedes · seger · murah', bg: '#e63946', fg: '#fff' },
  { t: 'TAS TANGGULANGIN', s: 'kulit asli · grosir eceran', bg: '#2a9d8f', fg: '#fff' },
  { t: 'BANDENG ASAP BU SRI', s: 'oleh-oleh khas Delta', bg: '#16324f', fg: '#ffd166' },
  { t: 'ES DEGAN MAS JOKO', s: 'pas gawe ngadem', bg: '#80b918', fg: '#fff' },
  { t: 'BENGKEL MOTOR REK', s: 'tambal ban 24 jam', bg: '#f28c28', fg: '#fff' },
  { t: 'PETIS UDANG MBAK RINI', s: 'kentel tenan', bg: '#6d597a', fg: '#fff' },
  { t: 'WARKOP CANGKRUK', s: 'kopi · gorengan · wifi', bg: '#3d405b', fg: '#ffd166' },
];
// tahap rute (meter)
const TAHAP = [
  { nama: 'Aloha – Gedangan', sub: 'JAM MULIH PABRIK', d0: 0, d1: 900, tema: 'pabrik', padat: 1.25, langit: ['#8ec5ff', '#ffe2b8'], lemah: '#8fbf6a', jenis: ['motor', 'motor', 'motor', 'mobil', 'lyn', 'truk'] },
  { nama: 'Buduran – Alun-alun', sub: 'TENGAH KOTA', d0: 900, d1: 1800, tema: 'kota', padat: 1.0, langit: ['#7fb8ff', '#fff1cf'], lemah: '#9ccc72', jenis: ['motor', 'mobil', 'lyn', 'lyn', 'becak', 'gerobak'] },
  { nama: 'Dalan Tambak Tanggulangin', sub: 'AWAS ROB!', d0: 1800, d1: 2700, tema: 'tambak', padat: 0.9, langit: ['#9fd3ff', '#fff6dc'], lemah: '#a7c97a', jenis: ['motor', 'becak', 'gerobak', 'truk', 'rob', 'rob'] },
  { nama: 'Tanggul Porong', sub: 'TRUK PASIR METU KABEH', d0: 2700, d1: 3600, tema: 'tanggul', padat: 1.05, langit: ['#ffb27a', '#ffe3b0'], lemah: '#b9b38a', jenis: ['truk', 'truk', 'motor', 'mobil', 'rob'] },
];
const BENGI = { nama: 'Malam Taun Baru', sub: 'KABEH BUDHAL NANG SUROBOYO', d0: 0, d1: 1500, tema: 'bengi', padat: 1.35, langit: ['#0b1433', '#2b2156'], lemah: '#2c3b2a', jenis: ['motor', 'motor', 'motor', 'mobil', 'lyn', 'truk'] };
const TITIK = [['Aloha', 0], ['Buduran', 900], ['Alun-alun', 1550], ['Tanggulangin', 2150], ['Porong', 3600]];
const TITIK_BENGI = [['Alun-alun', 0], ['Buduran', 700], ['Warkop', 1500]];
const GERBANG = [[900, 'BUDURAN'], [1800, 'TANGGULANGIN'], [2700, 'PORONG']];
const BARANG = {
  bandeng: { e: '🐟', poin: 150, teks: 'Nemu Bandeng +150' },
  kupang: { e: '🐚', poin: 100, teks: 'Nemu Kupang +100' },
  krupuk: { e: '🦐', poin: 75, teks: 'Krupuk Udang +75' },
  jam: { e: '⏱️', wektu: 5, teks: 'Jam Weker +5 dtk' },
  degan: { e: '🥥', ngebut: 4, teks: 'Es Degan! NGEBUT!' },
};

// ---------------------------------------------------------------- renderer + scene
const kanvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, preserveDrawingBuffer: true });
const RINGAN = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
renderer.setPixelRatio(Math.min(devicePixelRatio, RINGAN ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
function ukuran() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 70 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', ukuran); ukuran();
const hemi = new THREE.HemisphereLight('#ffffff', '#6b8f4e', 1.4); scene.add(hemi);
const srengenge = new THREE.DirectionalLight('#fff1d6', 2.2); srengenge.position.set(-30, 50, 20); scene.add(srengenge, srengenge.target);
scene.fog = new THREE.Fog('#cfe6ff', 60, 230);

const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, flatShading: true }, o));
const kotak = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); return m; };
function teksTex(t, s, bg, fg, w = 512, h = 160) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = s ? h * 0.36 : h * 0.5; g.font = `900 ${fs}px system-ui, sans-serif`;
  while (g.measureText(t).width > w - 40 && fs > 10) { fs -= 2; g.font = `900 ${fs}px system-ui, sans-serif`; }
  g.fillText(t, w / 2, s ? h * 0.4 : h / 2);
  if (s) { g.font = `700 ${h * 0.17}px system-ui, sans-serif`; g.globalAlpha = 0.9; g.fillText(s, w / 2, h * 0.76); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
const papan = (tex, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: true }));
function emojiTex(e) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '96px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------------------------------------------------------------- dalan + lemah (melu pemain, tekstur mlaku)
const texDalan = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#4a4f57'; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  g.fillStyle = '#f4f1ea'; g.fillRect(4, 0, 6, 256); g.fillRect(246, 0, 6, 256);            // garis pinggir
  for (const x of [256 * (1.65 + 3.3 * 0.5) / 12 - 3, 256 * (1.65 + 3.3 * 1.5) / 12 - 3]) g.fillRect(x, 0, 6, 120);   // garis putus-putus
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 50); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
})();
const PANJANG = 400;
const dalan = new THREE.Mesh(new THREE.PlaneGeometry(LEBAR_DALAN, PANJANG), new THREE.MeshStandardMaterial({ map: texDalan, roughness: 0.9 }));
dalan.rotation.x = -Math.PI / 2; scene.add(dalan);
const matLemah = M('#8fbf6a', { flatShading: false });
const lemah = new THREE.Mesh(new THREE.PlaneGeometry(600, PANJANG), matLemah); lemah.rotation.x = -Math.PI / 2; lemah.position.y = -0.02; scene.add(lemah);
const trotoar = [-1, 1].map(s => { const m = kotak(1.6, 0.18, PANJANG, M('#d9d2c3', { flatShading: false }), s * (LEBAR_DALAN / 2 + 0.8), 0, 0); scene.add(m); return m; });

// ---------------------------------------------------------------- motor pemain (Cak Darjo)
const pemain = new THREE.Group(); scene.add(pemain);
const motor = gaweMotor('#e63946'); pemain.add(motor);
const darjo = makeCakDarjo(); darjo.scale.setScalar(0.82); darjo.position.set(0, 0.42, -0.32); pemain.add(darjo);
{ const A = darjo.userData.anim; if (A) { A.legs.forEach(l => { l.rotation.x = -1.35; }); A.arms.forEach(a => { a.rotation.x = -1.15; }); } }
darjo.traverse(o => { if (o.isMesh && /tongkat/i.test(o.name || '')) o.visible = false; });
const bayang = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }));
bayang.rotation.x = -Math.PI / 2; bayang.scale.set(0.5, 1.3, 1); bayang.position.y = 0.02; pemain.add(bayang);
const lampuMotor = new THREE.SpotLight('#fff3cf', 0, 40, 0.5, 0.6, 1.2); lampuMotor.position.set(0, 1.4, 0.8); lampuMotor.target.position.set(0, 0, 14); pemain.add(lampuMotor, lampuMotor.target);

// ---------------------------------------------------------------- template kendaraan (clone ben entheng)
function wongCilik(baju) { const g = new THREE.Group(); g.add(kotak(0.42, 0.55, 0.3, M(baju), 0, 0.55, 0)); const s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), M('#e0ac85')); s.position.y = 1.32; g.add(s); return g; }
const KENDARAAN = {
  motor: () => { const g = new THREE.Group(); const m = gaweMotor(['#1f6fb2', '#2a9d8f', '#f28c28', '#111', '#ffffff', '#6d597a'][Math.floor(Math.random() * 6)]); g.add(m); const w = wongCilik(['#ffd166', '#1f6fb2', '#e63946', '#2b2d42'][Math.floor(Math.random() * 4)]); w.position.set(0, 0.35, -0.3); g.add(w); const h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), M(['#e63946', '#111', '#ffd166'][Math.floor(Math.random() * 3)])); h.position.set(0, 1.72, -0.3); g.add(h); return { g, w: 0.8, l: 2, v: [10, 13] }; },
  mobil: () => { const g = new THREE.Group(); const c = M(['#e9ecef', '#d62828', '#1d3557', '#adb5bd', '#2b2d42', '#ffb703'][Math.floor(Math.random() * 6)]); g.add(kotak(1.8, 0.75, 4.2, c, 0, 0.35, 0)); g.add(kotak(1.6, 0.6, 2.2, M('#9fc5e8', { metalness: 0.3, roughness: 0.2 }), 0, 1.1, -0.3)); g.add(kotak(1.62, 0.08, 2.24, c, 0, 1.7, -0.3)); for (const x of [-0.8, 0.8]) for (const z of [1.3, -1.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 12).rotateZ(Math.PI / 2), M('#1d1f22')); r.position.set(x, 0.34, z); g.add(r); } g.add(kotak(1.5, 0.12, 0.05, new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 0.8 }), 0, 0.85, -2.12)); return { g, w: 1.9, l: 4.3, v: [11, 15] }; },
  lyn: () => { const g = new THREE.Group(); const c = M(['#3a86ff', '#2ec27e', '#ff8fab', '#ffbe0b'][Math.floor(Math.random() * 4)]); g.add(kotak(1.8, 1.7, 4.2, c, 0, 0.35, 0)); g.add(kotak(1.82, 0.5, 2.6, M('#bde0fe', { metalness: 0.2, roughness: 0.2 }), 0, 1.35, -0.4)); g.add(kotak(1.84, 0.16, 4.22, M('#ffffff'), 0, 0.9, 0)); const p = papan(texLyn('ABCDGJLMPTV'[Math.floor(Math.random() * 11)]), 1.2, 0.45); p.position.set(0, 1.55, -2.13); p.rotation.y = Math.PI; g.add(p); for (const x of [-0.8, 0.8]) for (const z of [1.3, -1.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 12).rotateZ(Math.PI / 2), M('#1d1f22')); r.position.set(x, 0.34, z); g.add(r); } return { g, w: 1.9, l: 4.3, v: [7, 11] }; },
  truk: () => { const g = new THREE.Group(); const kab = M(['#ffb703', '#2a9d8f', '#e76f51', '#457b9d'][Math.floor(Math.random() * 4)]); g.add(kotak(2.3, 2.1, 2, kab, 0, 0.5, 2.1)); g.add(kotak(2.2, 0.7, 0.05, M('#bde0fe', { metalness: 0.2, roughness: 0.2 }), 0, 1.7, 3.11)); g.add(kotak(2.4, 1.3, 4.2, M('#6c584c'), 0, 0.6, -1.1)); const pasir = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.2, 6).scale(1, 1, 1.9), M('#e9c46a')); pasir.position.set(0, 2.4, -1.1); g.add(pasir); for (const x of [-1, 1]) for (const z of [2.2, -0.4, -2.4]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12).rotateZ(Math.PI / 2), M('#1d1f22')); r.position.set(x, 0.5, z); g.add(r); } const p = papan(teksTex('PASIR', 'awas muatan', '#ffd166', '#16324f', 256, 128), 1.6, 0.8); p.position.set(0, 1.4, -3.22); p.rotation.y = Math.PI; g.add(p); return { g, w: 2.4, l: 6.6, v: [7, 9] }; },
  becak: () => { const g = new THREE.Group(); const c = M(['#e63946', '#1f6fb2', '#2a9d8f'][Math.floor(Math.random() * 3)]); g.add(kotak(1.1, 0.6, 1.0, c, 0, 0.45, 0.4)); const kanopi = kotak(1.15, 0.08, 1.0, M('#ffd166'), 0, 1.75, 0.4); g.add(kanopi); for (const x of [-0.5, 0.5]) g.add(kotak(0.05, 0.75, 0.05, M('#333'), x, 1.0, 0.0)); for (const x of [-0.55, 0.55]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 14).rotateY(Math.PI / 2), M('#222')); r.position.set(x, 0.33, 0.4); g.add(r); } const w = wongCilik('#f4f1ea'); w.position.set(0, 0.1, -0.7); g.add(w); return { g, w: 1.2, l: 2.4, v: [3.5, 5] }; },
  gerobak: () => { const g = new THREE.Group(); g.add(kotak(1.0, 0.9, 1.4, M('#f4a261'), 0, 0.4, 0.2)); g.add(kotak(1.04, 0.08, 1.44, M('#e63946'), 0, 1.9, 0.2)); for (const x of [-0.45, 0.45]) g.add(kotak(0.05, 0.6, 0.05, M('#333'), x, 1.3, 0.2)); const p = papan(teksTex('BAKSO', '', '#fff', '#e63946', 256, 96), 0.9, 0.34); p.position.set(0, 1.0, -0.52); p.rotation.y = Math.PI; g.add(p); const w = wongCilik('#2b2d42'); w.position.set(0, 0, -0.9); g.add(w); return { g, w: 1.1, l: 2.2, v: [2.5, 3.5] }; },
  rob: () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: '#6aa9d6', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.8 })); m.rotation.x = -Math.PI / 2; m.scale.set(1.5, 2.4, 1); m.position.y = 0.03; g.add(m); return { g, w: 2.6, l: 4.4, v: [0, 0], rob: true }; },
};

// ---------------------------------------------------------------- pinggir dalan (tema per tahap)
const PINGGIR = {
  wit: () => { const g = new THREE.Group(); g.add(kotak(0.3, 1.6, 0.3, M('#7a5230'))); const d = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 + Math.random() * 0.6, 0), M(['#5a9e4b', '#4f8f43', '#6fb05a'][Math.floor(Math.random() * 3)])); d.position.y = 2.6; g.add(d); return g; },
  cemara: () => { const g = new THREE.Group(); g.add(kotak(0.25, 1, 0.25, M('#6b4a2b'))); const d = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 6), M('#3f7d3a')); d.position.y = 2.6; g.add(d); return g; },
  lampu: (bengi) => { const g = new THREE.Group(); g.add(kotak(0.14, 5, 0.14, M('#5b6168'))); g.add(kotak(1.2, 0.1, 0.14, M('#5b6168'), -0.55, 4.9, 0)); const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd98a', emissiveIntensity: bengi ? 3 : 0.6 })); l.position.set(-1.05, 4.8, 0); g.add(l); return g; },
  ruko: (bengi) => { const g = new THREE.Group(); const lantai = 2 + Math.floor(Math.random() * 2), w = 7 + Math.random() * 2; g.add(kotak(w, lantai * 3, 8, M(['#f6e7cb', '#e9d8a6', '#cde7e0', '#f2cfc1', '#dde5b6', '#e5e5e5'][Math.floor(Math.random() * 6)]), 0, 0, 0)); g.add(kotak(w - 1, 2.2, 0.1, M('#3b4651', { emissive: bengi ? '#ffcf73' : '#000', emissiveIntensity: bengi ? 0.6 : 0 }), 0, 0.2, 4.01)); for (let k = 1; k < lantai; k++) for (let j = -1; j <= 1; j++) g.add(kotak(1.3, 1.2, 0.1, M('#9fc5e8', { emissive: bengi && Math.random() < 0.6 ? '#ffd98a' : '#000', emissiveIntensity: 0.8 }), j * (w / 3.4), k * 3 + 0.6, 4.01)); const b = BANNER[Math.floor(Math.random() * BANNER.length)]; const p = papan(texBanner(b), w - 0.6, 1.3); p.position.set(0, 2.9, 4.1); g.add(p); return g; },
  pabrik: () => { const g = new THREE.Group(); g.add(kotak(16, 6, 12, M('#c9cfd6'))); for (let k = 0; k < 4; k++) { const a = new THREE.Mesh(new THREE.BoxGeometry(4, 1.6, 12), M('#8d99a6')); a.position.set(-6 + k * 4, 6.6, 0); a.rotation.z = 0.35; g.add(a); } g.add(kotak(1.2, 12, 1.2, M('#b0413e'), 5.5, 0, -3)); const p = papan(teksTex('PT. DELTA JAYA', 'jam mulih: 16.00', '#16324f', '#ffd166', 512, 140), 7, 1.9); p.position.set(0, 4.2, 6.05); g.add(p); return g; },
  tambak: () => { const g = new THREE.Group(); const banyu = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.MeshStandardMaterial({ color: '#5fa8c9', roughness: 0.1, metalness: 0.3 })); banyu.rotation.x = -Math.PI / 2; banyu.position.y = 0.05; g.add(banyu); for (const [w, d, x, z] of [[18.6, 0.6, 0, 7], [18.6, 0.6, 0, -7], [0.6, 14, 9, 0], [0.6, 14, -9, 0]]) g.add(kotak(w, 0.35, d, M('#9c8a64'), x, 0, z)); if (Math.random() < 0.5) { const s = new THREE.Group(); s.add(kotak(2.2, 1.6, 2.2, M('#a0703b'), 0, 0.3, 0)); const a = new THREE.Mesh(new THREE.ConeGeometry(2, 1.2, 4).rotateY(Math.PI / 4), M('#d9a441')); a.position.y = 2.5; s.add(a); s.position.set(4, 0, 2); g.add(s); } const kw = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), M('#ddd')); kw.position.set(-3, 0.6, -2); g.add(kw); return g; },
  tanggul: () => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.BoxGeometry(10, 4, 14.5), M('#9a8f6e')); t.position.set(0, 2, 0); g.add(t); const l = new THREE.Mesh(new THREE.PlaneGeometry(40, 14.5), M('#7d7a70', { flatShading: false })); l.rotation.x = -Math.PI / 2; l.position.set(-25, 3.6, 0); g.add(l); return g; },
  masjid: () => { const g = new THREE.Group(); g.add(kotak(12, 6, 12, M('#f1ece2'))); const k = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#2a9d8f')); k.position.y = 6; g.add(k); g.add(kotak(1.2, 16, 1.2, M('#f1ece2'), 7, 0, 5)); return g; },
  tugu: () => { const g = new THREE.Group(); g.add(kotak(4, 1, 4, M('#e8e2d4'))); g.add(kotak(1.2, 9, 1.2, M('#f6f1e6'), 0, 1, 0)); const p = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.6, 4), M('#ffc93c', { metalness: 0.4, roughness: 0.3 })); p.position.y = 10.8; g.add(p); return g; },
};
const cacheBanner = new Map(), cacheLyn = new Map();
const texLyn = h => { if (!cacheLyn.has(h)) { const t = teksTex('LYN ' + h, '', '#ffffff', '#16324f', 256, 96); t.userData.awet = true; cacheLyn.set(h, t); } return cacheLyn.get(h); };
const texBanner = b => { if (!cacheBanner.has(b.t)) { const t = teksTex(b.t, b.s, b.bg, b.fg, 640, 140); t.userData.awet = true; cacheBanner.set(b.t, t); } return cacheBanner.get(b.t); };
const TEMA = {
  pabrik: () => { const r = Math.random(); return r < 0.4 ? ['pabrik', 13] : r < 0.75 ? ['ruko', 9] : ['wit', 4]; },
  kota: () => { const r = Math.random(); return r < 0.6 ? ['ruko', 9] : r < 0.7 ? ['masjid', 14] : r < 0.78 ? ['tugu', 8] : ['wit', 4]; },
  tambak: () => { const r = Math.random(); return r < 0.65 ? ['tambak', 15] : r < 0.8 ? ['ruko', 9] : ['cemara', 4]; },
  tanggul: (sisi) => sisi < 0 ? ['tanggul', 14] : (Math.random() < 0.5 ? ['cemara', 4] : ['ruko', 9]),
  bengi: () => { const r = Math.random(); return r < 0.75 ? ['ruko', 9] : ['wit', 4]; },
};

// ---------------------------------------------------------------- kahanan game
let G = null;
const obj = [], pinggir = [], barang = [], gerbang = [];
let modeKam = 0;   // 0 = mburi, 1 = sudut pandang wong pertama
let swara = true;

const buang = g => { scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && !o.material.map.userData.awet) o.material.map.dispose(); o.material.dispose(); } }); };
function resik() {
  for (const a of [obj, pinggir, barang, gerbang]) { for (const o of a) buang(o.g); a.length = 0; }
}
function mulai(bengi = false) {
  resik();
  const R = bengi ? [BENGI] : TAHAP;
  G = { bengi, R, d: 0, v: 0, jalur: 1, x: 0, wektu: bengi ? 75 : 50, poin: 0, kombo: 0, komboMax: 0, komboT: 0, tabrak: 0, nyalip: 0, barang: 0,
    kebal: 0, ngebut: 0, tahap: -1, jalan: false, hitung: 3.2, spawnD: 0, pinggirD: [-40, -40], barangD: 60, gerbangIdx: 0, selesai: false, gantiJalurT: 9, kembang: 0, guncang: 0 };
  G.akhir = R[R.length - 1].d1;
  // gerbang tahap + finish
  const daftar = bengi ? [] : GERBANG.slice();
  for (const [d, nm] of daftar) tambahGerbang(d, nm, '', '#16324f', '#ffd166');
  if (bengi) tambahGerbang(G.akhir, 'KETEMU WARKOP!', 'arek Sidoarjo asli tetep cangkruk', '#3d405b', '#ffd166');
  else tambahGerbang(G.akhir, 'FINISH PORONG', 'disponsori sabare arek Sidoarjo', '#e63946', '#ffffff');
  tambahGerbang(0, bengi ? 'START · ALUN-ALUN' : 'START · BUNDARAN ALOHA', '', '#16324f', '#ffffff');
  terapTema(R[0], true);
  // ruteBar
  const T = bengi ? TITIK_BENGI : TITIK, el = $('rute');
  el.querySelectorAll('.tik,.lab').forEach(n => n.remove());
  for (const [nm, d] of T) { const p = d / G.akhir * 100; el.insertAdjacentHTML('beforeend', `<div class="tik" data-d="${d}" style="left:${p}%"></div><div class="lab" style="left:${Math.min(94, Math.max(6, p))}%">${nm}</div>`); }
  // isi awal pinggir dalan
  for (let k = 0; k < 30; k++) isiPinggir();
  for (let k = 0; k < 22; k++) spawnKendaraan(true);
  $('layarAwal').hidden = $('layarAkhir').hidden = true; $('atas').hidden = $('ngisor').hidden = false;
  $('hitung').hidden = false;
  audioMulai();
}
function tambahGerbang(d, teks, sub, bg, fg) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) g.add(kotak(0.6, 6.5, 0.6, M(bg), s * (LEBAR_DALAN / 2 + 0.6), 0, 0));
  const p = papan(teksTex(teks, sub, bg, fg, 1024, sub ? 200 : 150), LEBAR_DALAN + 1.8, sub ? 2.6 : 2); p.position.set(0, 6.0, 0); p.rotation.y = Math.PI; g.add(p);
  g.position.z = d; scene.add(g); gerbang.push({ g, d });
}
function terapTema(T, langsung) {
  const [a, b] = T.langit; scene.background = langitTex(a, b); scene.fog.color.set(b);
  matLemah.color.set(T.lemah);
  const bengi = T.tema === 'bengi';
  hemi.intensity = bengi ? 0.35 : 1.4; srengenge.intensity = bengi ? 0.15 : (T.tema === 'tanggul' ? 1.8 : 2.2);
  srengenge.color.set(T.tema === 'tanggul' ? '#ffc58a' : '#fff1d6'); lampuMotor.intensity = bengi ? 60 : 0;
  scene.fog.near = bengi ? 30 : 60; scene.fog.far = bengi ? 160 : 230;
  renderer.toneMappingExposure = bengi ? 1.2 : 1.0;
}
const cacheLangit = new Map();
function langitTex(a, b) { const k = a + b; if (!cacheLangit.has(k)) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; cacheLangit.set(k, t); } return cacheLangit.get(k); }
const tahapPada = d => { const R = G.R; for (let k = 0; k < R.length; k++) if (d < R[k].d1) return k; return R.length - 1; };

function isiPinggir() {
  for (const s of [-1, 1]) {
    const k = s < 0 ? 0 : 1; if (G.pinggirD[k] > G.d + 220) continue;
    const T = G.R[tahapPada(Math.max(0, G.pinggirD[k]))], [jenis, jarak] = TEMA[T.tema](s);
    const g = PINGGIR[jenis](T.tema === 'bengi'); const off = jenis === 'tambak' ? 16 : jenis === 'tanggul' ? 12 : jenis === 'pabrik' ? 15 : jenis === 'masjid' ? 15 : jenis === 'wit' || jenis === 'cemara' ? 9 + Math.random() * 3 : jenis === 'tugu' ? 11 : 11.5;
    g.position.set(s * off, 0, G.pinggirD[k] + jarak / 2); if (jenis === 'ruko' || jenis === 'pabrik' || jenis === 'masjid') g.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (jenis === 'tanggul') g.rotation.y = 0;
    scene.add(g); pinggir.push({ g, d: G.pinggirD[k] + jarak });
    if (Math.random() < 0.35 || T.tema === 'bengi') { const l = PINGGIR.lampu(T.tema === 'bengi'); l.position.set(s * (LEBAR_DALAN / 2 + 1.2), 0, G.pinggirD[k]); l.rotation.y = s > 0 ? 0 : Math.PI; scene.add(l); pinggir.push({ g: l, d: G.pinggirD[k] }); }
    G.pinggirD[k] += jarak;
  }
}
function spawnKendaraan(awal = false) {
  const T = G.R[tahapPada(G.d + 120)];
  const jenis = T.jenis[Math.floor(Math.random() * T.jenis.length)], K = KENDARAAN[jenis]();
  const j = Math.floor(Math.random() * 3), z = awal ? G.d + 30 + Math.random() * 140 : G.d + 110 + Math.random() * 50;
  if (obj.some(o => o.j === j && Math.abs(o.z - z) < (o.l + K.l) / 2 + 3)) return;
  // ojok nutup 3 jalur kabeh nang jarak sing podo
  const cedhak = new Set(obj.filter(o => Math.abs(o.z - z) < 9).map(o => o.j)); cedhak.add(j); if (cedhak.size >= 3) return;
  const v = K.v[0] + Math.random() * (K.v[1] - K.v[0]);
  K.g.position.set(JALUR[j] + (K.rob ? 0 : (Math.random() - 0.5) * 0.5), 0, z); scene.add(K.g);
  obj.push({ g: K.g, j, z, x: K.g.position.x, w: K.w, l: K.l, v, rob: K.rob, jenis, lewat: false, kena: false });
}
function spawnBarang() {
  const r = Math.random(), k = r < 0.3 ? 'bandeng' : r < 0.55 ? 'kupang' : r < 0.75 ? 'krupuk' : r < 0.9 ? 'jam' : 'degan';
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBarang[k], depthWrite: false })); sp.scale.set(1.4, 1.4, 1);
  const j = Math.floor(Math.random() * 3), z = G.d + 150;
  if (obj.some(o => o.j === j && Math.abs(o.z - z) < o.l / 2 + 4)) return;
  const g = new THREE.Group(); g.add(sp); const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.8, 24), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.7, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = -1.0; g.add(ring);
  g.position.set(JALUR[j], 1.3, z); scene.add(g); barang.push({ g, j, z, k });
}
const texBarang = Object.fromEntries(Object.entries(BARANG).map(([k, b]) => [k, emojiTex(b.e)]));

// ---------------------------------------------------------------- kembang api (bonus bengi + finish)
const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const KEMBANG = [], NP = 90;
function mbledhos(x, y, z) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(NP * 3), arah = [];
  for (let k = 0; k < NP; k++) { const yy = 1 - 2 * (k + 0.5) / NP, rr = Math.sqrt(1 - yy * yy), a = k * 2.39996; arah.push([Math.cos(a) * rr, yy, Math.sin(a) * rr]); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glow, size: 2.4, color: ['#ffd166', '#ff4d6d', '#4cc9f0', '#80ffdb', '#f72585', '#ffffff'][Math.floor(Math.random() * 6)], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.frustumCulled = false; scene.add(m); KEMBANG.push({ m, arah, c: [x, y, z], umur: 0, sp: 8 + Math.random() * 5 });
}
function aturKembang(dt) {
  for (let i = KEMBANG.length - 1; i >= 0; i--) {
    const K = KEMBANG[i]; K.umur += dt; const a = K.m.geometry.attributes.position.array, rad = K.sp * (1 - Math.exp(-K.umur * 2.6)) / 2.6 * 2.6, jt = K.umur * K.umur * 1.1;
    K.arah.forEach((d, k) => { a[k * 3] = K.c[0] + d[0] * rad; a[k * 3 + 1] = K.c[1] + d[1] * rad - jt; a[k * 3 + 2] = K.c[2] + d[2] * rad; });
    K.m.geometry.attributes.position.needsUpdate = true; K.m.material.opacity = Math.max(0, 1 - K.umur / 2.3);
    if (K.umur > 2.3) { scene.remove(K.m); K.m.geometry.dispose(); KEMBANG.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- HUD
const popEl = $('popups');
function pop(teks, kelas = '') { const d = document.createElement('div'); d.className = 'pop ' + kelas; d.textContent = teks; popEl.appendChild(d); setTimeout(() => d.remove(), 1100); while (popEl.children.length > 3) popEl.firstChild.remove(); }
let spT = 0;
function spanduk(a, b, c = '', suwe = 2.6) { $('spS1').textContent = a; $('spS2').textContent = b; $('spS3').textContent = c; $('spanduk').style.opacity = 1; spT = suwe; }
function hud() {
  $('wektuV').textContent = Math.max(0, G.wektu).toFixed(G.wektu < 10 ? 1 : 0); $('wektu').classList.toggle('kritis', G.wektu < 10);
  $('poinV').textContent = Math.floor(G.poin).toLocaleString('id');
  $('lajuV').textContent = Math.round(G.v * 3.6);
  $('kombo').style.opacity = G.kombo > 1 ? 1 : 0; $('komboV').textContent = '×' + G.kombo;
  const p = Math.min(1, G.d / G.akhir) * 100; $('ruteIsi').style.width = p + '%'; $('ruteMotor').style.left = p + '%';
  document.querySelectorAll('#rute .tik').forEach(t => t.classList.toggle('lewat', G.d >= +t.dataset.d));
}

// ---------------------------------------------------------------- kontrol
const tombol = { gas: false, rem: false };
function pindah(a) { if (!G || !G.jalan) return; const j = Math.max(0, Math.min(2, G.jalur + a)); if (j !== G.jalur) { G.jalur = j; G.gantiJalurT = 0; swaraWhoosh(); } }
addEventListener('keydown', e => {
  if (e.repeat && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
  if (e.key === 'ArrowLeft' || e.key === 'a') pindah(-1);
  else if (e.key === 'ArrowRight' || e.key === 'd') pindah(1);
  else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') { tombol.gas = true; e.preventDefault(); }
  else if (e.key === 'ArrowDown' || e.key === 's') tombol.rem = true;
  else if (e.key === 'c' || e.key === 'C') gantiKam();
});
addEventListener('keyup', e => { if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') tombol.gas = false; if (e.key === 'ArrowDown' || e.key === 's') tombol.rem = false; });
let sentuh = null;
kanvas.addEventListener('pointerdown', e => { sentuh = { x: e.clientX, id: e.pointerId }; tombol.gas = true; });
addEventListener('pointermove', e => { if (!sentuh || e.pointerId !== sentuh.id) return; const dx = e.clientX - sentuh.x; if (Math.abs(dx) > 36) { pindah(dx > 0 ? 1 : -1); sentuh.x = e.clientX; } });
const lepas = e => { if (sentuh && e.pointerId === sentuh.id) { sentuh = null; tombol.gas = false; } };
addEventListener('pointerup', lepas); addEventListener('pointercancel', lepas);
function gantiKam() { modeKam = 1 - modeKam; darjo.visible = modeKam === 0; }
$('fpv').onclick = e => { e.stopPropagation(); gantiKam(); };
$('swara').onclick = e => { e.stopPropagation(); swara = !swara; $('swara').textContent = swara ? '🔊' : '🔇'; if (!swara && mesin) mesin.gain.gain.value = 0; };

// ---------------------------------------------------------------- swara (WebAudio, digawe dhewe)
let ac = null, mesin = null;
function audioMulai() {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    if (!mesin) { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), gn = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700; gn.gain.value = 0; o.connect(f); o2.connect(f); f.connect(gn); gn.connect(ac.destination); o.start(); o2.start(); mesin = { o, o2, gain: gn }; }
  } catch (e) { ac = null; }
}
function bip(fr = 880, suwe = 0.12, tipe = 'square', vol = 0.08) { if (!ac || !swara) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = tipe; o.frequency.value = fr; g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + suwe); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + suwe); }
function swaraWhoosh() { bip(320, 0.08, 'triangle', 0.04); }
function swaraMesin() { if (!mesin || !ac) return; const f = 38 + G.v * 3.2; mesin.o.frequency.setTargetAtTime(f, ac.currentTime, 0.05); mesin.o2.frequency.setTargetAtTime(f * 0.5, ac.currentTime, 0.05); mesin.gain.gain.setTargetAtTime(swara && G.jalan ? 0.035 + G.v * 0.0015 : 0, ac.currentTime, 0.1); }

// ---------------------------------------------------------------- loop
let tLawas = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - tLawas) / 1000); tLawas = now;
  if (G) langkah(dt, now / 1000); else idle(now / 1000);
  aturKembang(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
function idle(t) {   // layar awal: kamera muter alon nang dhuwur dalan
  camera.position.set(Math.sin(t * 0.2) * 14, 9, -12 + Math.cos(t * 0.2) * 6); camera.lookAt(0, 1, 10);
}
function langkah(dt, t) {
  // hitung mundur: kamera udara mudhun nang mburi motor
  if (G.hitung > 0 && !G.selesai) {
    G.hitung -= dt; const n = Math.ceil(G.hitung - 0.2); $('hitung').textContent = n > 0 ? n : 'GAS!';
    if (G._n !== n) { G._n = n; bip(n > 0 ? 520 : 1040, 0.18); }
    if (G.hitung <= 0) { $('hitung').hidden = true; G.jalan = true; G.tahap = 0; const T = G.R[0]; spanduk(G.bengi ? '🎆 BONUS' : 'TAHAP 1', T.nama, T.sub); }
  }
  if (spT > 0) { spT -= dt; if (spT <= 0) $('spanduk').style.opacity = 0; }
  if (G.jalan && !G.selesai) {
    const vMax = G.ngebut > 0 ? 34 : 26;
    if (tombol.gas) G.v += (G.v < 10 ? 11 : 7) * dt; else if (tombol.rem) G.v -= 18 * dt; else G.v -= 4 * dt;
    G.v = Math.max(3, Math.min(vMax + (G.ngebut > 0 ? 0 : 0), G.v)); if (G.v > vMax) G.v -= 10 * dt;
    G.d += G.v * dt; G.wektu -= dt; G.kebal -= dt; G.ngebut -= dt; G.gantiJalurT += dt; G.komboT -= dt;
    if (G.komboT <= 0 && G.kombo) { G.kombo = 0; }
    G.poin += G.v * dt * 0.5;
    // tahap anyar
    const th = tahapPada(G.d);
    if (th !== G.tahap) { const lawas = G.tahap; G.tahap = th; const T = G.R[th]; terapTema(T); if (lawas >= 0) { G.wektu += 40; pop('CHECKPOINT +40 dtk', 'ijo'); bip(660, 0.1); setTimeout(() => bip(990, 0.15), 110); } spanduk('TAHAP ' + (th + 1), T.nama, T.sub); }
    if (G.wektu <= 0) { G.wektu = 0; rampung(false); }
    if (G.d >= G.akhir) rampung(true);
  }
  if (G.selesai) { G.v = Math.max(0, G.v - 9 * dt); G.d += G.v * dt; G.kembang -= dt; if (G.menang && G.kembang <= 0) { G.kembang = 0.35; mbledhos((Math.random() - 0.5) * 50, 25 + Math.random() * 12, G.d + 50 + Math.random() * 40); } }

  // pemain
  const xT = JALUR[G.jalur]; G.x += (xT - G.x) * Math.min(1, dt * 12);
  pemain.position.set(G.x, 0, G.d); pemain.rotation.z = -(xT - G.x) * 0.12; pemain.rotation.y = (xT - G.x) * 0.05;
  pemain.visible = !(G.kebal > 0 && Math.floor(t * 14) % 2);
  for (const r of motor.userData.roda || []) r.rotation.x += G.v * dt / 0.36;
  // dalan + lemah melu
  for (const m of [dalan, lemah]) m.position.z = G.d + 120; for (const m of trotoar) m.position.z = G.d + 120;
  texDalan.offset.y = (G.d + 120) / (PANJANG / 50);
  srengenge.position.set(-30, 50, G.d + 20); srengenge.target.position.set(0, 0, G.d + 40);

  // kendaraan
  if (G.d > G.spawnD) { const T = G.R[tahapPada(G.d)]; G.spawnD = G.d + (7 + Math.random() * 9) / T.padat; spawnKendaraan(); if (Math.random() < 0.45) spawnKendaraan(); }
  if (G.d > G.barangD) { G.barangD = G.d + 70 + Math.random() * 60; spawnBarang(); }
  isiPinggir();
  for (let i = obj.length - 1; i >= 0; i--) {
    const o = obj[i]; o.z += o.v * dt; o.g.position.z = o.z;
    // kendaraan ngarep alon → ngerem (ora tabrakan karo sesama)
    for (const p of obj) if (p !== o && p.j === o.j && p.z > o.z && p.z - o.z < (p.l + o.l) / 2 + 1.5 && !p.rob) o.v = Math.min(o.v, p.v);
    if (o.jenis === 'motor') o.g.position.x = o.x + Math.sin(t * 1.3 + o.z) * 0.25;
    if (G.jalan && !G.selesai) {
      const dz = Math.abs(o.z - G.d), dx = Math.abs(o.g.position.x - G.x);
      if (!o.kena && dz < (o.l / 2 + 0.95) && dx < (o.w / 2 + 0.42)) {
        o.kena = true;
        if (o.rob) { G.v *= 0.55; pop('Kecemplung rob! 💦', 'putih'); bip(200, 0.25, 'sine', 0.1); }
        else if (G.kebal <= 0) { G.wektu -= 3; G.v *= 0.25; G.kombo = 0; G.tabrak++; G.kebal = 1.4; G.guncang = 0.4; pop(nabrakTeks(o.jenis), 'abang'); bip(110, 0.35, 'sawtooth', 0.12); }
      }
      if (!o.lewat && !o.rob && o.z < G.d - o.l / 2 - 0.9) {
        o.lewat = true;
        if (!o.kena && dx > o.w / 2 + 0.3 && dx < 4.3 && G.v > 13) {
          G.kombo++; G.komboMax = Math.max(G.komboMax, G.kombo); G.komboT = 3; G.nyalip++;
          const mepet = G.gantiJalurT < 0.7, nilai = Math.round(50 * (mepet ? 2 : 1) * (1 + (G.kombo - 1) * 0.25));
          G.poin += nilai; pop((mepet ? 'Tipis, Rek! ' : 'Nyalip! ') + '+' + nilai + (G.kombo > 1 ? ' ×' + G.kombo : '')); bip(700 + Math.min(G.kombo, 10) * 60, 0.09);
        }
      }
    }
    if (o.z < G.d - 25) { buang(o.g); obj.splice(i, 1); }
  }
  for (let i = barang.length - 1; i >= 0; i--) {
    const b = barang[i]; b.g.children[0].material.rotation = Math.sin(t * 3) * 0.2; b.g.position.y = 1.3 + Math.sin(t * 4 + b.z) * 0.15;
    if (G.jalan && !G.selesai && Math.abs(b.z - G.d) < 1.3 && Math.abs(JALUR[b.j] - G.x) < 1.4) {
      const B = BARANG[b.k]; G.barang++;
      if (B.poin) G.poin += B.poin * (1 + G.kombo * 0.1); if (B.wektu) G.wektu += B.wektu; if (B.ngebut) { G.ngebut = B.ngebut; G.v = Math.max(G.v, 28); }
      pop(B.e + ' ' + B.teks, B.wektu || B.ngebut ? 'ijo' : ''); bip(1200, 0.08); setTimeout(() => bip(1600, 0.1), 80);
      scene.remove(b.g); barang.splice(i, 1); continue;
    }
    if (b.z < G.d - 10) { scene.remove(b.g); barang.splice(i, 1); }
  }
  for (let i = pinggir.length - 1; i >= 0; i--) if (pinggir[i].d < G.d - 40) { buang(pinggir[i].g); pinggir.splice(i, 1); }
  // bonus bengi: kembang api terus nang arah Suroboyo (ngarep)
  if (G.bengi && G.jalan) { G.kembang -= dt; if (G.kembang <= 0) { G.kembang = 0.6 + Math.random() * 0.6; mbledhos((Math.random() - 0.5) * 70, 28 + Math.random() * 15, G.d + 120 + Math.random() * 60); } }

  // kamera
  G.guncang = Math.max(0, G.guncang - dt);
  const gc = G.guncang * 0.6, gx = (Math.random() - 0.5) * gc, gy = (Math.random() - 0.5) * gc;
  if (G.hitung > 0) {   // udara → mburi
    const u = 1 - Math.max(0, G.hitung) / 3.2, e = u * u * (3 - 2 * u);
    camera.position.set(G.x * 0.8 + (1 - e) * 6, 3.7 + (1 - e) * 40, G.d - 7.4 + (1 - e) * 10); camera.lookAt(G.x * 0.9, 1.3, G.d + 12 + (1 - e) * 40);
  } else if (modeKam === 1) {
    camera.position.set(G.x + gx, 2.05 + gy, G.d + 0.15); camera.lookAt(G.x + (xT - G.x) * 0.6, 1.35, G.d + 20); camera.rotateZ(-(xT - G.x) * 0.06);
  } else {
    const fovN = G.ngebut > 0 ? 8 : 0;
    camera.position.set(G.x * 0.8 + gx, 3.7 + gy, G.d - 7.4 - G.v * 0.04); camera.lookAt(G.x * 0.9, 1.3, G.d + 12);
    camera.fov += ((camera.aspect < 0.8 ? 70 : 58) + fovN + G.v * 0.15 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
  }
  hud(); swaraMesin();
}
const nabrakTeks = j => ({ truk: 'Nabrak truk pasir! −3 dtk', lyn: 'Lyn ngerem dadakan! −3 dtk', becak: 'Ditabrak becak?! −3 dtk', gerobak: 'Bakso tumpah! −3 dtk', mobil: 'Nyerempet mobil! −3 dtk', motor: 'Senggolan! −3 dtk' })[j] || 'Waduh! −3 dtk';

// ---------------------------------------------------------------- rampung + kartu skor
function rampung(menang) {
  if (G.selesai) return; G.selesai = true; G.menang = menang; G.jalan = false;
  if (menang) { G.poin += Math.round(G.wektu * 20); bip(523, 0.15); setTimeout(() => bip(659, 0.15), 150); setTimeout(() => bip(784, 0.3), 300); }
  const kunci = G.bengi ? 'sv_balap_bengi' : 'sv_balap'; const lawas = +(localStorage.getItem(kunci) || 0), rekor = Math.floor(G.poin) > lawas; if (rekor) localStorage.setItem(kunci, Math.floor(G.poin));
  setTimeout(() => {
    $('atas').hidden = $('ngisor').hidden = true;
    $('akLencana').textContent = rekor ? '🏆 REKOR ANYAR!' : (menang ? 'TEMBUS!' : 'WEKTU ENTEK');
    $('akJudul').innerHTML = menang ? (G.bengi ? 'KETEMU <span>WARKOP!</span>' : 'FINISH <span>PORONG</span>') : 'WEKTU <span>ENTEK, REK!</span>';
    $('akSub').textContent = menang ? (G.bengi ? 'arek Sidoarjo asli tetep cangkruk ☕' : 'disponsori sabare arek Sidoarjo') : `Mandeg nang ${panggonPada(G.d)} · ${Math.round(G.d)} m`;
    $('akSkor').textContent = Math.floor(G.poin).toLocaleString('id');
    $('akStat').innerHTML = `<div><b>×${G.komboMax}</b>kombo paling dowo</div><div><b>${G.nyalip}</b>nyalip mepet</div><div><b>${G.barang}</b>barang dijupuk</div><div><b>${G.tabrak}</b>nabrak</div>`;
    $('layarAkhir').hidden = false;
  }, menang ? 2600 : 900);
}
const panggonPada = d => { const T = G.bengi ? TITIK_BENGI : TITIK; let n = T[0][0]; for (const [nm, x] of T) if (d >= x) n = nm; return n; };
function kartuSkor() {
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, G.bengi ? '#0b1433' : '#1d4a73'); gr.addColorStop(1, '#0b1d33'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // gambar adegan
  try { const sw = kanvas.width, sh = kanvas.height, r = Math.max(W / sw, 1000 / sh); g.save(); g.beginPath(); g.roundRect(60, 360, W - 120, 860, 40); g.clip(); g.drawImage(kanvas, (W - sw * r) / 2, 360 + (860 - sh * r) / 2, sw * r, sh * r); g.restore(); } catch (e) {}
  g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.roundRect(60, 360, W - 120, 860, 40); g.stroke();
  g.save(); g.translate(90, 120); g.rotate(-0.05); g.fillStyle = '#ffd166'; g.beginPath(); g.roundRect(0, 0, 470, 76, 16); g.fill(); g.fillStyle = '#16324f'; g.font = '900 40px system-ui, sans-serif'; g.fillText('SIDOARJOVERSE', 26, 53); g.restore();
  g.font = '900 120px system-ui, sans-serif'; { const w1 = g.measureText('TEMBUS ').width, w2 = g.measureText('DELTA').width, x0 = (W - w1 - w2) / 2; g.fillStyle = '#fff'; g.fillText('TEMBUS', x0, 320); g.fillStyle = '#ffd166'; g.fillText('DELTA', x0 + w1, 320); }
  const nm = ($('jeneng').value || 'Warga Delta').slice(0, 18);
  g.fillStyle = '#fff'; g.font = '800 54px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(G.menang ? (G.bengi ? '☕ KETEMU WARKOP!' : '🏁 FINISH PORONG') : '⏰ WEKTU ENTEK nang ' + panggonPada(G.d), W / 2, 1320);
  g.font = '700 44px system-ui, sans-serif'; g.globalAlpha = 0.85; g.fillText(nm, W / 2, 1390); g.globalAlpha = 1;
  g.fillStyle = '#ffd166'; g.font = '900 170px system-ui, sans-serif'; g.fillText(Math.floor(G.poin).toLocaleString('id'), W / 2, 1570);
  g.fillStyle = '#fff'; g.font = '800 40px system-ui, sans-serif'; g.fillText('POIN', W / 2, 1625);
  const st = [['×' + G.komboMax, 'kombo'], [G.nyalip, 'nyalip'], [G.barang, 'barang'], [G.tabrak, 'nabrak']];
  st.forEach(([v, l], k) => { const x = 165 + k * 250; g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x - 105, 1665, 210, 130, 22); g.fill(); g.fillStyle = '#fff'; g.font = '900 52px system-ui, sans-serif'; g.fillText(String(v), x, 1730); g.font = '700 28px system-ui, sans-serif'; g.fillText(l, x, 1772); });
  g.font = '700 32px system-ui, sans-serif'; g.globalAlpha = 0.8; g.fillText('Wani ngalahno? sidoarjoverse.github.io/balap.html', W / 2, 1870);
  return c;
}
$('akBagi').onclick = () => {
  const c = kartuSkor();
  c.toBlob(async b => {
    const f = new File([b], 'tembus-delta.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Tembus Delta', text: 'Skorku nang Tembus Delta SidoarjoVerse! Wani ngalahno?' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'tembus-delta.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
};
$('mulai').onclick = () => mulai(false);
$('mulaiBengi').onclick = () => mulai(true);
$('akManeh').onclick = () => mulai(G && G.bengi);
$('akBengi').onclick = () => mulai(true);
$('jeneng').value = localStorage.getItem('sv_balap_jeneng') || '';
$('jeneng').onchange = () => localStorage.setItem('sv_balap_jeneng', $('jeneng').value);
{ const r = +(localStorage.getItem('sv_balap') || 0); if (r) $('rekor').textContent = '🏆 Rekormu: ' + r.toLocaleString('id') + ' poin'; }
// layar awal: dalan + pinggir kosong ben ora ireng
G = null; { const gg = { R: TAHAP, d: 0, pinggirD: [-40, -40] }; G = gg; terapTema(TAHAP[0]); for (let k = 0; k < 25; k++) isiPinggir(); G = null; }
pemain.position.set(0, 0, 0);
requestAnimationFrame(loop);
// uji otomatis: balap.html?uji=<detik> → langsung mulai, gas terus (gawe screenshot)
const U = new URLSearchParams(location.search);
if (U.has('uji')) { mulai(U.get('mode') === 'bengi'); tombol.gas = true; if (U.get('kam') === 'fpv') gantiKam(); if (U.get('d')) setTimeout(() => { G.d = +U.get('d'); G.spawnD = G.d; G.barangD = G.d + 20; G.pinggirD = [G.d - 40, G.d - 40]; for (let k = 0; k < 30; k++) isiPinggir(); }, 3500); if (U.has('zigzag')) setInterval(() => pindah(Math.random() < 0.5 ? -1 : 1), 900); }
window.__balap = () => G;
window.__obj = () => obj.map(o => [o.jenis, o.j, Math.round(o.z - G.d)]);
window.__uji = { depan(jenis = 'truk', jarak = 18) { const K = KENDARAAN[jenis](); K.g.position.set(JALUR[G.jalur], 0, G.d + jarak); scene.add(K.g); obj.push({ g: K.g, j: G.jalur, z: G.d + jarak, x: JALUR[G.jalur], w: K.w, l: K.l, v: 4, rob: K.rob, jenis, lewat: false, kena: false }); }, finish() { G.d = G.akhir - 30; }, kartu() { return kartuSkor().toDataURL('image/jpeg', 0.8); } };
