// Peta 3D SidoarjoVerse (Three.js): kota low-poly + karakter bulat. Semua model dibuat di kode ini, tanpa aset luar.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { lookFor } from './avatar.js';
import { KAV_W, KAV_D, KAVLING_PERUMAHAN, tataRumahBlok, kendaraanRumah, ukuranKomplek, slotMenaraKomplek } from './tipe.js';
import { SDA } from './sidoarjo-data.js';

// ---------------------------------------------------------------- material & builder
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const MATS = new Map();
const winMat = new THREE.MeshStandardMaterial({ color: '#c9e2ea', roughness: 0.35 });
const kacaMenara = new THREE.MeshStandardMaterial({ color: '#79aecb', roughness: 0.12, metalness: 0.45 });   // kaca apartemen futuristik (murub bengi kaya winMat)
const lampMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', roughness: 0.5 });
const waterMat = new THREE.MeshStandardMaterial({ color: '#7fb6c6', roughness: 0.18, transparent: true, opacity: 0.9 });
const tambakMat = new THREE.MeshStandardMaterial({ color: '#86ada3', roughness: 0.25, transparent: true, opacity: 0.92 });

// ---------- tekstur prosedural (dibuat di kanvas, tanpa aset luar) dipetakan memakai posisi dunia (x,z) → tidak melar di kotak besar
function kanvasTekstur(jenis) {
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), r = rng(jenis.length * 97 + 13);
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, N, N);
  const titik = (n, ukur, lo, hi, a = 1) => { for (let i = 0; i < n; i++) { const v = lo + r() * (hi - lo); g.fillStyle = `rgba(${v},${v},${v},${a})`; const x = r() * N, y = r() * N, w = ukur * (0.5 + r()); g.fillRect(x, y, w, w); if (x + w > N) g.fillRect(x - N, y, w, w); if (y + w > N) g.fillRect(x, y - N, w, w); } };
  if (jenis === 'rumput') {
    titik(900, 10, 105, 150, 0.35); titik(5000, 2, 80, 175, 0.9);
    for (let i = 0; i < 2600; i++) { const v = 90 + r() * 90, x = r() * N, y = r() * N, h = 3 + r() * 5; g.strokeStyle = `rgba(${v},${v},${v},0.9)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y - h); g.stroke(); }
  } else if (jenis === 'padi') {
    for (let y = 0; y < N; y += 8) { g.fillStyle = 'rgba(92,92,92,0.55)'; g.fillRect(0, y, N, 3); }
    for (let i = 0; i < 7000; i++) { const v = 100 + r() * 110, x = r() * N, y = Math.floor(r() * 32) * 8 + 3 + r() * 5; g.fillStyle = `rgba(${v},${v},${v},0.95)`; g.fillRect(x, y - 2, 1.4, 3); }
  } else if (jenis === 'tanah') {
    titik(700, 14, 100, 150, 0.35); titik(4000, 2.5, 70, 170, 0.8); titik(160, 4, 60, 90, 0.9);
  } else if (jenis === 'pasir') {
    titik(600, 12, 115, 145, 0.3); titik(6000, 1.5, 95, 165, 0.8);
  } else if (jenis === 'aspal') {
    titik(9000, 1.3, 70, 190, 0.6); titik(80, 18, 105, 125, 0.25);
  } else if (jenis === 'daun') {
    titik(1200, 7, 70, 190, 0.7); titik(3000, 2, 60, 200, 0.8);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const TEKSTUR = {};
const JENIS_TEKSTUR = {   // warna (kunci material) → [jenis tekstur, skala per satuan, kekuatan]
  '#a3b868': ['rumput', 0.12, 1], '#9fb466': ['rumput', 0.12, 1], '#a2b867': ['rumput', 0.12, 1], '#a7bc6b': ['rumput', 0.12, 1], '#9fb464': ['rumput', 0.12, 1],
  '#8fb35a': ['rumput', 0.14, 1], '#8fb352': ['rumput', 0.12, 1], '#5f7a3a': ['rumput', 0.1, 1], '#a9b56a': ['rumput', 0.1, 1], '~#a3ad74': ['rumput', 0.05, 0.8],
  '#9cc95a': ['padi', 0.25, 1], '#8fbf4f': ['padi', 0.25, 1], '#6fa53a': ['padi', 0.25, 1], '#b8c95a': ['padi', 0.25, 1], '#d6c25a': ['padi', 0.25, 1],
  '#c2a172': ['tanah', 0.15, 1], '#b08a5a': ['tanah', 0.15, 1], '#d7c49c': ['tanah', 0.18, 1], '#b8a77a': ['tanah', 0.15, 1], '#9c8461': ['tanah', 0.18, 1], '#8a6d47': ['tanah', 0.2, 1], '#6f5a3c': ['tanah', 0.15, 1], '#bdb5a6': ['tanah', 0.3, 0.6],
  '#e8d9a8': ['pasir', 0.15, 1], '#6e6b67': ['aspal', 0.35, 1], '#8d8a84': ['aspal', 0.35, 0.8],
};
function pasangTekstur(m, k) {
  const j = JENIS_TEKSTUR[k]; if (!j) return;
  const [jenis, skala, kuat] = j; TEKSTUR[jenis] = TEKSTUR[jenis] || kanvasTekstur(jenis);
  const tex = TEKSTUR[jenis];
  m.onBeforeCompile = sh => {
    sh.uniforms.tTekstur = { value: tex };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wp = instanceMatrix * wp;\n#endif\n vWPos = (modelMatrix * wp).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform sampler2D tTekstur;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      { float t1 = texture2D(tTekstur, vWPos.xz * ${skala.toFixed(3)}).r; float t2 = texture2D(tTekstur, vWPos.xz * ${(skala * 0.17).toFixed(4)} + 0.37).r;
        float t3 = texture2D(tTekstur, vWPos.xz * 0.004 + 0.71).r;   // belang besar (petak warna alami)
        float d = clamp((t1 - 0.5) * 2.2 + (t2 - 0.5) * 0.9 + 0.5, 0.0, 1.0);
        float v = mix(1.0, (0.62 + d * 0.76) * (0.86 + t3 * 0.28), ${kuat.toFixed(2)}); diffuseColor.rgb *= v; }`);
  };
  m.customProgramCacheKey = () => 'tekstur-' + jenis + skala + kuat;
}
function mat(k) {
  if (k === 'win') return winMat;
  if (k === 'lamp') return lampMat;
  if (k === 'water') return waterMat;
  if (k === 'tambak') return tambakMat;
  let m = MATS.get(k);
  if (!m) { const datar = k[0] === '~'; m = new THREE.MeshStandardMaterial({ color: datar ? k.slice(1) : k, roughness: 0.92, metalness: 0, flatShading: datar }); pasangTekstur(m, k); MATS.set(k, m); }
  return m;
}

// Voxel Builder: kumpulkan kotak per warna lalu gabung jadi sedikit mesh (ringan di HP).
const MAT_AWAN = new THREE.MeshStandardMaterial({ color: '#fbf8f2', emissive: '#f2ede4', emissiveIntensity: 0.45, roughness: 1, flatShading: true });
// cahaya lembut lampu saat malam: pendar di kepala lampu + lingkaran sinar hangat di tanah (tanpa PointLight, ringan untuk HP)
const TEX_PENDAR = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const MAT_PENDAR = new THREE.SpriteMaterial({ map: TEX_PENDAR, color: '#ffcf7a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, visible: false });
const MAT_SINAR = new THREE.MeshBasicMaterial({ map: TEX_PENDAR, color: '#ffb85c', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, visible: false, polygonOffset: true, polygonOffsetFactor: -2 });
const GEO_SINAR = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const BOLA_LP = new THREE.IcosahedronGeometry(0.5, 1); // bola low-poly bersegi (pohon, semak, awan)
class VB {
  constructor() { this.parts = new Map(); this.lampu = []; this.padat = []; }
  // tabrakan: kotak sing dhuwure sak awak (ngalangi wong mlaku), kejaba cagak/wit cilik
  _padat(x, y, z, w, h, d) { if (y + h > 1.2 && y < 1.3 && (w >= 0.6 || d >= 0.6)) this.padat.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); }
  _add(c, m, geo) { let l = this.parts.get(c); if (!l) { l = []; this.parts.set(c, l); } l.push([m, geo]); return this; }
  // x,z = pusat, y = dasar kotak
  box(x, y, z, w, h, d, c) {
    if (c === 'lamp') this.lampu.push([x, y + h / 2, z]);
    this._padat(x, y, z, w, h, d);
    return this._add(c, new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y + h / 2, z), UNIT);
  }
  // kotak diputer nang sumbu y (ry radian)
  boxR(x, y, z, w, h, d, c, ry) {
    { const cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)); this._padat(x, y, z, w * cs + d * sn, h, w * sn + d * cs); }
    return this._add(c, new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeScale(w, h, d)).setPosition(x, y + h / 2, z), UNIT);
  }
  // bola low-poly: x,z = pusat, y = dasar
  bola(x, y, z, w, h, d, c) {
    return this._add(c, new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y + h / 2, z), BOLA_LP);
  }
  build({ shadow = true } = {}) {
    const g = new THREE.Group(); if (this.padat.length) g.userData.padat = this.padat;
    for (const [c, list] of this.parts) {
      const campur = list.some(([, geo]) => geo !== UNIT);
      const geos = list.map(([m, geo]) => { const x = geo.clone().applyMatrix4(m); return campur && x.index ? x.toNonIndexed() : x; });
      const geo = mergeGeometries(geos, false);
      geos.forEach(x => x.dispose());
      const mesh = new THREE.Mesh(geo, mat(c));
      mesh.castShadow = shadow && c !== 'water' && c !== 'tambak';
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    for (const [x, y, z] of this.lampu) {
      const p = new THREE.Sprite(MAT_PENDAR); p.position.set(x, y, z); p.scale.setScalar(2.8); g.add(p);
      const r = Math.min(6.5, 2.6 + y * 1.4), k = new THREE.Mesh(GEO_SINAR, MAT_SINAR); k.position.set(x, 0.07, z); k.scale.set(r, 1, r); k.renderOrder = 2; g.add(k);
    }
    return g;
  }
}

export function rng(seed) {
  let a = typeof seed === 'number' ? seed : [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function canvasTex(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Label teks melayang (nama warga, status bangunan)
// gelembung chat (Mode Ramai): kotak putih + ekor kecil
function gelembungSprite(text) {
  const dpr = 3, fs = 26, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  ctx.font = `700 ${fs}px system-ui, sans-serif, "Noto Color Emoji"`;
  const W = Math.ceil(ctx.measureText(text).width) + 34, H = fs + 22, T = 12;
  cv.width = W * dpr; cv.height = (H + T) * dpr; ctx.scale(dpr, dpr);
  ctx.font = `700 ${fs}px system-ui, sans-serif, "Noto Color Emoji"`;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0f4c5c'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(1.5, 1.5, W - 3, H - 3, 16); ctx.moveTo(W / 2 - 9, H - 2); ctx.lineTo(W / 2, H + T - 2); ctx.lineTo(W / 2 + 9, H - 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 8, H - 5, 16, 4);
  ctx.fillStyle = '#16324f'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, W / 2, H / 2 + 1);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(cv), depthWrite: false, depthTest: false }));
  sp.center.set(0.5, 0); sp.scale.set(0.7 * W / H, 0.7 * (H + T) / H, 1); sp.renderOrder = 12;
  return sp;
}
function textSprite(text, { bg = 'rgba(255,255,255,.94)', fg = '#123', size = 0.62, border = null } = {}) {
  const dpr = 3, fs = 26;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  ctx.font = `700 ${fs}px system-ui, sans-serif`;
  const tw = Math.ceil(ctx.measureText(text).width);
  const W = tw + 28, H = fs + 18;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.scale(dpr, dpr);
  ctx.font = `700 ${fs}px system-ui, sans-serif`;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(1, 1, W - 2, H - 2, 10); ctx.fill();
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H / 2 + 1);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(cv), depthWrite: false }));
  sp.center.set(0.5, 0);
  sp.scale.set(size * W / H, size, 1);
  sp.renderOrder = 10;
  return sp;
}

// Papan nama datar (gapura, pasar, dll)
function signMesh(text, w, h, bg = '#0f4c5c', fg = '#ffd166') {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = Math.round(512 * h / w);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = fg; ctx.lineWidth = 8; ctx.strokeRect(10, 10, cv.width - 20, cv.height - 20);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = cv.height * 0.55;
  ctx.font = `900 ${fs}px system-ui, sans-serif`;
  while (ctx.measureText(text).width > cv.width - 50 && fs > 10) { fs -= 2; ctx.font = `900 ${fs}px system-ui, sans-serif`; }
  ctx.fillText(text, cv.width / 2, cv.height / 2 + 2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: canvasTex(cv) }));
  return m;
}

// ---------------------------------------------------------------- tata kota
const LINES = [0];            // tata anyar: mung prapatan protokol nang tengah (x untuk jalan vertikal, z untuk horizontal)
const EDGE = 32;              // ujung jalan = pinggir kota lama, nyambung karo protokol
const RIVER = [9998, 9999];   // kali kota lama dibusak (tata anyar)
const ROAD_W = 3;

// Graf jalan untuk karakter berjalan
function buildGraph() {
  const nodes = new Map();
  const key = (x, z) => x + ',' + z;
  const add = (x, z) => { const k = key(x, z); if (!nodes.has(k)) nodes.set(k, { k, x, z, n: new Set() }); return nodes.get(k); };
  const link = (a, b) => { a.n.add(b.k); b.n.add(a.k); };
  const xs = [-26, -16, 0, 16, 26];
  for (const z of LINES) { let prev = null; for (const x of xs) { const n = add(x, z); if (prev) link(prev, n); prev = n; } }
  for (const x of LINES) {
    const zs = [-26, -16, 0, 16, 28];
    let prev = null; for (const z of zs) { const n = add(x, z); if (prev) link(prev, n); prev = n; }
  }
  grafKawasan(add, link);
  return nodes;
}

function bfs(nodes, from, to) {
  if (from === to) return [];
  const prev = new Map([[from, null]]);
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c === to) break;
    for (const nb of nodes.get(c).n) if (!prev.has(nb)) { prev.set(nb, c); q.push(nb); }
  }
  if (!prev.has(to)) return [];
  const path = [];
  for (let c = to; c !== from; c = prev.get(c)) path.unshift(c);
  return path;
}

// ---------------------------------------------------------------- model bangunan
const PALET_RUMAH = ['#f6e7c1', '#cde7d8', '#f9d5c5', '#d7e3fc', '#fbe0a6', '#e8d6f0', '#ffffff'];

function pohon(vb, x, z, r, tipe) {
  if (tipe === 'kelapa') {
    const h = 3.2 + r() * 1.5;
    for (let i = 0; i < h; i += 0.6) vb.box(x + Math.sin(i) * 0.12, i, z, 0.28, 0.6, 0.28, '#8a6e4f');
    vb.box(x, h, z, 2.6, 0.18, 0.5, '~#6f9447').box(x, h, z, 0.5, 0.18, 2.6, '~#6f9447').bola(x, h + 0.05, z, 0.8, 0.45, 0.8, '~#7da152');
    vb.box(x + 0.25, h - 0.3, z, 0.25, 0.3, 0.25, '#6b4a2a');
    return;
  }
  const h = 1 + r() * 0.8, s = 1.6 + r() * 0.9;
  const hijau = ['~#7a9a4a', '~#86a552', '~#6f8f45', '~#90ab5a'][Math.floor(r() * 4)];
  vb.box(x, 0, z, 0.3, h + 0.3, 0.3, '#7d5a3c');
  vb.bola(x, h - 0.1, z, s, s * 0.95, s, hijau);
  vb.bola(x + s * 0.18, h + s * 0.45, z - s * 0.1, s * 0.7, s * 0.65, s * 0.7, hijau);
}

function rumah(vb, x, z, c, r, rot = 0) {
  const w = 2.6, d = 2.4, h = 1.9;
  vb.box(x, 0, z, w + 0.3, 0.2, d + 0.3, '#bdb5a6');
  vb.box(x, 0.2, z, w, h, d, c);
  // atap genteng bertingkat
  const atap = r() < 0.5 ? '#b5523b' : '#8e3b2e';
  vb.box(x, 0.2 + h, z, w + 0.5, 0.35, d + 0.5, atap);
  vb.box(x, 0.55 + h, z, w - 0.2, 0.35, d - 0.4, atap);
  vb.box(x, 0.9 + h, z, w - 0.9, 0.35, d - 1.2, atap);
  // pintu & jendela (depan = +z)
  vb.box(x - 0.5, 0.2, z + d / 2 + 0.01, 0.6, 1.15, 0.06, '#6d4527');
  vb.box(x + 0.55, 0.9, z + d / 2 + 0.01, 0.7, 0.55, 0.06, 'win');
  vb.box(x + w / 2 + 0.01, 0.9, z, 0.06, 0.55, 0.7, 'win');
  vb.box(x - w / 2 - 0.01, 0.9, z, 0.06, 0.55, 0.7, 'win');
}

function pagarKeliling(vb, w, d, warna = '#e9e2d0') {
  const step = 1;
  for (let x = -w / 2; x <= w / 2 + 0.01; x += step) { vb.box(x, 0, -d / 2, 0.15, 0.7, 0.15, warna); vb.box(x, 0, d / 2, 0.15, 0.7, 0.15, warna); }
  for (let z = -d / 2; z <= d / 2 + 0.01; z += step) { vb.box(-w / 2, 0, z, 0.15, 0.7, 0.15, warna); vb.box(w / 2, 0, z, 0.15, 0.7, 0.15, warna); }
  vb.box(0, 0.45, -d / 2, w, 0.1, 0.08, warna).box(0, 0.45, d / 2, w, 0.1, 0.08, warna);
  vb.box(-w / 2, 0.45, 0, 0.08, 0.1, d, warna).box(w / 2, 0.45, 0, 0.08, 0.1, d, warna);
}

// ---------------------------------------------------------------- kawasan baru (perluasan kota)
// Barat: Kawasan Perumahan (padang luas, kavling 40 rumah per blok). Timur: Pusat Kota (lahan monumen & mal, perempatan bangjo).
// peta = gabungan 2 persegi: kota + pusat kota (A) dan kawasan perumahan ke utara (B)
// SKALA: 1 satuan peta = 2 meter. Kota (A) + kawasan perumahan (B) di tengah daerah luas (C: sawah, tambak, pantai, lahan rencana)
// ---------------------------------------------------------------- PETA SIDOARJO ASLI (data OpenStreetMap, 1 satuan = 20 m, pusat = alun-alun)
// Kota lama (alun-alun, Balai Kota) & pusat kota tetap di tengah; perumahan, sungai, jalan, rel, bandara mengikuti letak aslinya.
const PETA_KOTA = [{ x0: -32, x1: 32, z0: -32, z1: 34 }, { x0: 32, x1: 140, z0: -86, z1: 19 }];   // kota lama + pusat kota
const POLY = SDA.batas;
export const BATAS = (() => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of POLY) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { x0, x1, z0, z1 }; })();
export const DAERAH = BATAS;
const diPoly = (x, z) => { let d = false; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, zi] = POLY[i], [xj, zj] = POLY[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d; } return d; };
const diKota = (x, z, m = 0) => PETA_KOTA.some(p => x > p.x0 + m && x < p.x1 - m && z > p.z0 + m && z < p.z1 - m);
// garis pantai: titik paling timur batas di tiap ketinggian z (sebelah timurnya laut)
const PANTAI = (() => { const t = new Map(); for (let z = Math.floor(BATAS.z0); z <= BATAS.z1; z += 4) { let mx = -1e9; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, zi] = POLY[i], [xj, zj] = POLY[j]; if ((zi > z) !== (zj > z)) mx = Math.max(mx, (xj - xi) * (z - zi) / (zj - zi) + xi); } t.set(z, mx); } let akhir = null; for (const [z, v] of t) { if (v > -1e8) akhir = v; else if (akhir !== null) t.set(z, akhir); } akhir = null; for (const z of [...t.keys()].reverse()) { const v = t.get(z); if (v > -1e8) akhir = v; else if (akhir !== null) t.set(z, akhir); } return z => (z < BATAS.z0 || z > BATAS.z1) ? BATAS.x1 + 40 : (t.get(Math.max(Math.floor(BATAS.z0), Math.min(BATAS.z1, Math.round(z / 4) * 4))) ?? BATAS.x1 + 40); })();
const diLaut = (x, z) => !diPoly(x, z) && x > PANTAI(z) - 1 && PANTAI(z) > -1e8 || (x > BATAS.x1 - 2);
export const diPeta = (x, z, m = 0) => diKota(x, z, m) || (diPoly(x, z) && diPoly(x + m, z) && diPoly(x - m, z) && diPoly(x, z + m) && diPoly(x, z - m));

// ---------- raster penanda (sel 4×4 satuan): 1 jalan, 2 sungai, 4 rel, 8 kavling/lahan  → cepat untuk mengisi sawah & tabrakan
const RS = 4, RX0 = BATAS.x0 - 40, RZ0 = BATAS.z0 - 40, RW = Math.ceil((BATAS.x1 - BATAS.x0 + 80) / RS), RH = Math.ceil((BATAS.z1 - BATAS.z0 + 80) / RS);
const RASTER = new Uint8Array(RW * RH);
const rIdx = (x, z) => { const i = Math.floor((x - RX0) / RS), k = Math.floor((z - RZ0) / RS); return i < 0 || k < 0 || i >= RW || k >= RH ? -1 : k * RW + i; };
const tanda = (x, z, b) => { const i = rIdx(x, z); if (i >= 0) RASTER[i] |= b; };
const kena = (x, z, b) => { const i = rIdx(x, z); return i >= 0 && (RASTER[i] & b); };
function tandaGaris(p, lebar, b) { for (let k = 0; k + 1 < p.length; k++) { const [ax, az] = p[k], [bx, bz] = p[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 2); for (let s = 0; s <= n; s++) { const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n; for (let u = -lebar / 2; u <= lebar / 2; u += 2) for (let v = -lebar / 2; v <= lebar / 2; v += 2) tanda(x + u, z + v, b); } } }
// kotak (pusat x,z, ukuran w×d) bebas dari penanda b?
const kotakBebas = (x, z, w, d, b) => { for (let u = -w / 2; u <= w / 2 + 0.01; u += RS) for (let v = -d / 2; v <= d / 2 + 0.01; v += RS) if (kena(x + u, z + v, b)) return false; return true; };
// titik bebas untuk pohon/gubuk: bukan jalan, sungai, rel, kavling, kota
const titikBebas = (x, z) => !kena(x, z, 15) && !kena(x + 2, z, 3) && !kena(x - 2, z, 3) && !kena(x, z + 2, 3) && !kena(x, z - 2, 3) && !diKota(x, z, -4) && diPoly(x, z);
const tandaKotak = (x, z, w, d, b) => { for (let u = -w / 2; u <= w / 2; u += 2) for (let v = -d / 2; v <= d / 2; v += 2) tanda(x + u, z + v, b); };

// jalan asli (di luar kota) + penyambung dari ujung jalan kota ke jaringan asli
const LEBAR_JALAN = { tol: 7, raya: 5, kabupaten: 3.6, akses: 3 };
const potongKota = p => { const out = []; let cur = []; for (const q of p) { if (diKota(q[0], q[1], -6)) { if (cur.length > 1) out.push(cur); cur = []; } else cur.push(q); } if (cur.length > 1) out.push(cur); return out; };
// jalan luar sudah dihentikan tepat di "pintu" kota oleh alat/rapikan-peta.py → tidak dipotong lagi di sini
export const JALAN_ASLI = SDA.jalan.map(j => ({ ...j }));
function titikTerdekat(x, z, daftar) { let best = null, bd = 1e18; for (const j of daftar) for (let k = 0; k + 1 < j.p.length; k++) { const [ax, az] = j.p[k], [bx, bz] = j.p[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), px = ax + dx * t, pz = az + dz * t, d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; best = [px, pz]; } } return best; }
for (const p of SDA.penyambung || []) JALAN_ASLI.push({ k: 'raya', n: 'penyambung', p });
for (const p of SDA.akses || []) JALAN_ASLI.push({ k: 'akses', n: 'akses', p });
for (const j of JALAN_ASLI) tandaGaris(j.p, LEBAR_JALAN[j.k] + 2, 1);
// sungai asli + kali kota disambung ke sungai terdekat
export const SUNGAI = SDA.sungai.flatMap(s => potongKota(s.p).map(p => ({ ...s, p })));
{
  const besar = SUNGAI.filter(s => s.lebar >= 5);
  // kali kota disambung ke titik sungai terdekat yang jalurnya TIDAK menembus perumahan/lahan (rapi, tidak menabrak)
  const kotakData = [...SDA.kavling.map(k => [k.x, k.z, 37 / 2 + 8, 54 / 2 + 8]), ...SDA.lahan.map(l => [l.x, l.z, l.w / 2 + 8, l.d / 2 + 8])];
  const tabrak = pts => { for (let k = 0; k + 1 < pts.length; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 3);
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (kotakData.some(([cx, cz, hw, hd]) => Math.abs(x - cx) < hw && Math.abs(z - cz) < hd)) return true; } } return false; };
  for (const [x, arah] of [[-32, -1], [32, 1]]) {
    const calon = [];
    for (const s of besar) for (let k = 0; k < s.p.length; k++) calon.push([Math.hypot(s.p[k][0] - x, s.p[k][1] - 23), s.p[k]]);
    calon.sort((a, b) => a[0] - b[0]);
    for (const [d, t] of calon) {
      if (d > 260) break;
      const mx = (x + t[0]) / 2, mz = (23 + t[1]) / 2 + 10 * arah, jalur = [[x, 23], [x + arah * 12, 23], [mx, mz], t];
      if (!tabrak(jalur)) { SUNGAI.push({ n: 'Kali Pucang', lebar: 4, p: jalur }); break; }
    }
  }
}
for (const s of SUNGAI) tandaGaris(s.p, s.lebar + 9, 2);
export const REL = SDA.rel.flatMap(p => potongKota(p));
for (const p of REL) tandaGaris(p, 22, 4);
for (const K of KAVLING_PERUMAHAN) tandaKotak(K.x, K.z, KAV_W + 6, KAV_D + 8, 8);
export const LAHAN_RENCANA = SDA.lahan.filter(l => l.jenis !== 'lumpur');
for (const L of LAHAN_RENCANA) tandaKotak(L.x, L.z, L.w + 4, L.d + 4, 8);
// Wisata Lumpur Sidoarjo: danau lumpur bertanggul di dekat Porong (lahan 'lumpur' dari data peta)
export const WISATA_LUMPUR = SDA.lahan.find(l => l.jenis === 'lumpur') || null;
if (WISATA_LUMPUR) tandaKotak(WISATA_LUMPUR.x, WISATA_LUMPUR.z, WISATA_LUMPUR.w + 12, WISATA_LUMPUR.d + 20, 8);
const BANDARA = SDA.bandara;
const diBandara = (x, z) => { if (!BANDARA) return false; const P = BANDARA.p; let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d; } return d; };

const PEREMPATAN = [[120, 0]];   // perempatan dengan bangjo (pusat kota)
const JALAN_BARU = [   // jalan lurus pusat kota [x1, z1, x2, z2, garis tengah?, lampu tiap … m]
  [28, 0, 140, 0, true, 12], [120, -92, 120, 26, true, 12],   // nyambung karo grid kota anyar (dalan x=120 & protokol z=0)
];
const SIMPANG = [];
for (const h of JALAN_BARU.filter(j => j[1] === j[3])) for (const v of JALAN_BARU.filter(j => j[0] === j[2])) {
  const x = v[0], z = h[1];
  if (x >= Math.min(h[0], h[2]) - 2 && x <= Math.max(h[0], h[2]) + 2 && z >= Math.min(v[1], v[3]) - 2 && z <= Math.max(v[1], v[3]) + 2) SIMPANG.push([x, z]);
}
// DALAN AKSES: saben bangunan/lahan sing nang tengah sawah oleh dalan cilik teko lawang ngarep (+z sakwise diputer) lurus nganti dalan paling cedak
const AKSES_DINAMIS = [];
const AKSES_LEWATI = ['apartemen', 'komplekapt', 'tugudarjo', 'pemancingan', 'baliho', 'tuguemas', 'rumah', 'gapura', 'gapuramegah', 'pohonbesar', 'tuguplakat', 'tugu', 'warung', 'posronda', 'perumahan'];
function gaweAkses(footprints) {
  AKSES_DINAMIS.length = 0;
  const seg = [...JALAN_ASLI.flatMap(j => j.p.slice(1).map((q, k) => [j.p[k], q])), ...JALAN_BARU.map(j => [[j[0], j[1]], [j[2], j[3]]])];
  const target = [...footprints.filter(f => f.b && !f.b.kawasan && !f.b.huni && !f.b.papan && !f.b.blok && !AKSES_LEWATI.includes(f.b.tipe)).map(f => ({ x: f.x, z: f.z, w: f.w, d: f.d, rot: +f.b.rot || 0 })),
    ...LAHAN_RENCANA.map(L => ({ x: L.x, z: L.z, w: L.w, d: L.d, rot: 0 })), ...(WISATA_LUMPUR ? [{ x: WISATA_LUMPUR.x, z: WISATA_LUMPUR.z, w: WISATA_LUMPUR.w + 12, d: WISATA_LUMPUR.d + 20, rot: 0 }] : [])];
  const alangan = [...footprints, ...KAVLING_PERUMAHAN.map(K => ({ x: K.x, z: K.z, w: KAV_W + 2, d: KAV_D + 2 })), ...target];   // ojok nembus perumahan / lahan / bangunan liyane
  for (const T of target) {
    if (footprints.some(f => f.w * f.d > T.w * T.d && Math.abs(T.x - f.x) < f.w / 2 && Math.abs(T.z - f.z) < f.d / 2)) continue;   // nang njero bangunan liyane (mis. tugu nang taman)
    const a = T.rot * Math.PI / 180, f0 = [Math.round(Math.sin(a)), Math.round(Math.cos(a))];
    const arah = [f0, [-f0[1], f0[0]], [f0[1], -f0[0]], [-f0[0], -f0[1]]];   // ngarep disik, terus kiwa/tengen, terus mburi
    const nabrak = (x1, z1, x2, z2) => { const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 2); for (let i = 1; i < n; i++) { const x = x1 + (x2 - x1) * i / n, z = z1 + (z2 - z1) * i / n;
      if (alangan.some(f => !(Math.abs(f.x - T.x) < 0.5 && Math.abs(f.z - T.z) < 0.5) && Math.abs(x - f.x) < f.w / 2 + 1 && Math.abs(z - f.z) < f.d / 2 + 1)) return true; } return false; };
    let pilih = null;
    for (const [dx, dz] of arah) {
      const ext = dx ? T.w / 2 : T.d / 2, px = T.x + dx * ext, pz = T.z + dz * ext;
      let best = null;
      for (const [[ax, az], [bx, bz]] of seg) {
        if (Math.abs(az - bz) < 0.5 && dz) { const t = (az - pz) / dz; if (t > 0.5 && px >= Math.min(ax, bx) - 0.5 && px <= Math.max(ax, bx) + 0.5 && (!best || t < best)) best = t; }
        if (Math.abs(ax - bx) < 0.5 && dx) { const t = (ax - px) / dx; if (t > 0.5 && pz >= Math.min(az, bz) - 0.5 && pz <= Math.max(az, bz) + 0.5 && (!best || t < best)) best = t; }
      }
      if (!best || best > 230 || nabrak(px, pz, px + dx * best, pz + dz * best)) continue;
      if (!pilih || best < pilih.best * 0.6) pilih = { best, p: [[px, pz], [px + dx * best, pz + dz * best]] };   // ngarep diutamakno
      if (dx === f0[0] && dz === f0[1]) break;
    }
    if (pilih) { AKSES_DINAMIS.push({ k: 'akses', n: 'akses', p: pilih.p }); tandaGaris(pilih.p, LEBAR_JALAN.akses + 2, 1); }
  }
}
export const LAHAN_KOTA = [];   // lahan kosong pusat kota dibusak (dadi taman wit)
// data ringkas untuk peta 2D (menu Peta di website)
export function dataPeta(kota) {
  const pr = (kota && kota.perumahan) || [];
  return {
    batas: POLY, bbox: BATAS, kota: PETA_KOTA, pantai: PANTAI,
    jalan: [...JALAN_ASLI.map(j => ({ k: j.k, p: j.p })), ...AKSES_DINAMIS.map(j => ({ k: 'akses', p: j.p })), ...JALAN_BARU.map(j => ({ k: 'kota', p: [[j[0], j[1]], [j[2], j[3]]] })), ...LINES.map(z => ({ k: 'kota', p: [[-EDGE, z], [EDGE, z]] })), ...LINES.map(x => ({ k: 'kota', p: [[x, -EDGE], [x, x === 0 ? 31 : 16]] }))],
    sungai: SUNGAI, rel: REL, bandara: BANDARA, kecamatan: SDA.kecamatan,
    kavling: KAVLING_PERUMAHAN.map((K, i) => { const p = pr.find(q => q.kavling === i); return { x: K.x, z: K.z, w: KAV_W, d: KAV_D, nama: p ? p.nama : K.n, blok: p ? p.blok : null, ada: !!p }; }),
    lahan: [...LAHAN_RENCANA, ...(WISATA_LUMPUR ? [{ ...WISATA_LUMPUR, nama: 'WISATA LUMPUR', sub: '' }] : []), ...LAHAN_KOTA.map(L => ({ ...L, sub: '' }))],
    jembatan: JEMBATAN,
  };
}
export function grafKawasan(add, link) {
  const rantai = pts => { let p = null; for (const [x, z] of pts) { const n = add(x, z); if (p) link(p, n); p = n; } };
  rantai([[26, 0], [45, 0], [62, 0], [81, 0], [100, 0], [120, 0], [136, 0]]);
  rantai([[120, -90], [120, -60], [120, -30], [120, 0], [120, 24]]);
}
function dalamJalanBaru(x, z, m = 0) {
  for (const [x1, z1, x2, z2] of JALAN_BARU) {
    const lw = ROAD_W / 2 + m;
    if (z1 === z2 && Math.abs(z - z1) < lw && x > Math.min(x1, x2) - m && x < Math.max(x1, x2) + m) return true;
    if (x1 === x2 && Math.abs(x - x1) < lw && z > Math.min(z1, z2) - m && z < Math.max(z1, z2) + m) return true;
  }
  return false;
}
// garis dihaluskan (kurva Catmull-Rom) supaya belokan sungai & jalan melengkung, bukan patah
export function haluskan(p) {
  if (p.length < 3) { const out = []; for (let k = 0; k + 1 < p.length; k++) { const [ax, az] = p[k], [bx, bz] = p[k + 1], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6)); for (let s = 0; s < m; s++) out.push([ax + (bx - ax) * s / m, az + (bz - az) * s / m]); } out.push(p[p.length - 1]); return out; }
  const kv = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  let L = 0; for (let k = 0; k + 1 < p.length; k++) L += Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]);
  return kv.getSpacedPoints(Math.max(2, Math.ceil(L / 4))).map(v => [v.x, v.z]);
}
// pita mengikuti garis (jalan, sungai): lebar tetap, y tetap
function pita(p, lebar, y) {
  const pos = [], idx = []; let n = 0;
  const titik = haluskan(p);
  for (let k = 0; k < titik.length; k++) {
    const a = titik[Math.max(0, k - 1)], b = titik[Math.min(titik.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, [x, z] = titik[k];
    pos.push(x + nx * lebar / 2, y, z + nz * lebar / 2, x - nx * lebar / 2, y, z - nz * lebar / 2);
    if (n) idx.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1); n++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const gabungPita = (daftar, m) => { if (!daftar.length) return new THREE.Group(); const g = mergeGeometries(daftar); daftar.forEach(x => x.dispose()); const me = new THREE.Mesh(g, m); me.receiveShadow = true; return me; };
const MAT_SUNGAI = new THREE.MeshStandardMaterial({ color: '#4f8f9c', roughness: 0.12, metalness: 0.15 });
const MAT_LAUT = new THREE.MeshStandardMaterial({ color: '#4e8fa8', roughness: 0.15, metalness: 0.1 });
// titik-titik jembatan: jalan (bukan akses) memotong sungai
const JEMBATAN = (() => {
  const out = [];
  const potong = (a, b, c, d) => { const r = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(r) < 1e-9) return null; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / r, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / r; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : null; };
  const urut = [...SUNGAI].sort((p, q) => q.lebar - p.lebar);   // sungai besar didahulukan (jembatan besar menang)
  for (const s of urut) for (const j of JALAN_ASLI) { for (let a = 0; a + 1 < j.p.length; a++) for (let b = 0; b + 1 < s.p.length; b++) {
    const t = potong(j.p[a], j.p[a + 1], s.p[b], s.p[b + 1]); if (!t) continue;
    const ry = Math.atan2(j.p[a + 1][0] - j.p[a][0], j.p[a + 1][1] - j.p[a][1]);
    if (!out.some(o => Math.hypot(o.x - t[0], o.z - t[1]) < (s.lebar >= 14 ? 8 : 14))) out.push({ x: t[0], z: t[1], ry, lebar: s.lebar, jalan: j.k, besar: s.lebar >= 14 && j.k !== 'kabupaten' });
  } }
  return out;
})();
// jembatan besar berlengkung (tied-arch)
function jembatanBesar(statik, x, z, panjang, ry = 0, lebarJalan = 7.5) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const L = panjang / 2, H = 3.2, LEBAR = lebarJalan;
  const dek = new VB();
  const yDek = u => H * (1 - u * u) + 0.15;
  for (let i = -20; i < 20; i++) {
    const u0 = i / 20, u1 = (i + 1) / 20, y0 = yDek(u0), y1 = yDek(u1), zz = (u0 + u1) / 2 * L, ln = (u1 - u0) * L;
    dek.box(0, (y0 + y1) / 2 - 0.35, zz, LEBAR, 0.5, ln + 0.05, '#c9c3b6');
    dek.box(0, (y0 + y1) / 2 + 0.15, zz, LEBAR - 1.4, 0.02, ln + 0.05, '#6e6b67');
    for (const s of [-1, 1]) dek.box(s * (LEBAR / 2 - 0.35), (y0 + y1) / 2 + 0.15, zz, 0.4, 0.25, ln + 0.05, '#e9e2d0');
    if (i % 2 === 0) dek.box(0, (y0 + y1) / 2 + 0.18, zz, 0.15, 0.01, ln * 0.5, '#f4f4f4');
  }
  for (const u of [-0.55, 0, 0.55]) dek.box(0, -1.2, u * L, 5, yDek(u) + 0.6, 2.6, '#bdb5a6');
  for (const s of [-1, 1]) dek.box(0, -0.2, s * (L + 3), LEBAR + 2, 0.7, 6, '#bdb5a6');
  g.add(dek.build());
  const merah = new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.45, metalness: 0.35 });
  const putih = new THREE.MeshStandardMaterial({ color: '#f1f1f1', roughness: 0.5, metalness: 0.2 });
  const tinggi = Math.min(16, 6 + panjang * 0.18);
  for (const s of [-1, 1]) {
    const xa = s * (LEBAR / 2 - 0.1);
    const kurva = new THREE.CatmullRomCurve3([...Array(21)].map((_, k) => { const u = k / 10 - 1; return new THREE.Vector3(xa - s * 0.9 * (1 - u * u), yDek(u) + 0.3 + tinggi * (1 - u * u), u * L * 0.97); }));
    const busur = new THREE.Mesh(new THREE.TubeGeometry(kurva, 80, 0.45, 8), merah); busur.castShadow = true; g.add(busur);
    for (let k = -8; k <= 8; k++) {
      const u = k / 9, p = kurva.getPoint((u + 1) / 2), yb = yDek(u) + 0.3, tt = p.y - yb;
      const kb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, tt, 5), putih); kb.position.set(p.x, yb + tt / 2, p.z); g.add(kb);
    }
  }
  for (let k = -4; k <= 4; k++) { const u = k / 5, y = yDek(u) + 0.3 + tinggi * (1 - u * u) - 0.4; const b = new THREE.Mesh(new THREE.BoxGeometry(LEBAR - 2.2, 0.35, 0.35), merah); b.position.set(0, y, u * L * 0.97); g.add(b); }
  statik.add(g);
}
// jembatan kecil (beton datar berpagar) untuk jalan biasa di atas sungai kecil
function jembatanKecil(vb, x, z, ry, panjang, lebar) {
  const B = (lx, y, lz, w, h, d, c) => { const cs = Math.cos(ry), sn = Math.sin(ry); const wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs; const q = Math.abs(Math.round(sn)) === 1; vb.box(wx, y, wz, q ? d : w, h, q ? w : d, c); };
  B(0, 0.1, 0, lebar + 1, 0.35, panjang, '#c9c3b6'); B(0, 0.45, 0, lebar - 0.6, 0.02, panjang, '#6e6b67');
  for (const s of [-1, 1]) { B(s * (lebar / 2 + 0.3), 0.45, 0, 0.25, 0.7, panjang, '#e9e2d0'); }
}

// tanah daerah + laut + jalan pusat kota + bangjo + lahan kota + kavling perumahan
function bangunKawasan(statik, kota, footprints, r) {
  // tanah Sidoarjo (bentuk batas asli) dengan lubang di kota lama (kota lama punya petak tanah & kali sendiri)
  const shp = new THREE.Shape(POLY.map(([x, z]) => new THREE.Vector2(x, -z)));
  const h1 = new THREE.Path(); h1.moveTo(-32, 32); h1.lineTo(32, 32); h1.lineTo(32, -34); h1.lineTo(-32, -34); h1.closePath(); shp.holes.push(h1);
  const geoT = new THREE.ShapeGeometry(shp, 2); geoT.rotateX(-Math.PI / 2);   // (x, -z) → (x, 0, z), menghadap ke atas
  const tanahM = new THREE.Mesh(geoT, mat('#8fb352')); tanahM.position.y = -0.03; tanahM.receiveShadow = true;
  statik.add(tanahM);
  // pusat kota: tanah rata (di atas tanah daerah) + kali kota lurus
  const g = new VB();
  g.box(86, -0.62, (-86 + 19) / 2, 108, 0.6, 105, '#a3b868');
  const gt = g.build({ shadow: false }); gt.children.forEach(m => { m.castShadow = false; }); statik.add(gt);
  // laut timur: bentuk dari garis pantai
  const laut = new THREE.Shape(); const zA = BATAS.z0 - 400, zB = BATAS.z1 + 400;
  laut.moveTo(PANTAI(BATAS.z0) + 1, -zA);
  for (let z = BATAS.z0; z <= BATAS.z1; z += 8) laut.lineTo(PANTAI(z) + 1, -z);
  laut.lineTo(PANTAI(BATAS.z1) + 1, -zB); laut.lineTo(BATAS.x1 + 3000, -zB); laut.lineTo(BATAS.x1 + 3000, -zA); laut.closePath();
  const geoL = new THREE.ShapeGeometry(laut, 1); geoL.rotateX(-Math.PI / 2);
  const mL = new THREE.Mesh(geoL, MAT_LAUT); mL.position.y = -0.25; statik.add(mL);
  // pantai berpasir (pita sepanjang garis pantai)
  const pp = []; for (let z = BATAS.z0; z <= BATAS.z1; z += 8) pp.push([PANTAI(z) - 3, z]);
  statik.add(gabungPita([pita(pp, 10, -0.02)], mat('#e8d9a8')));

  // jalan lurus pusat kota (bermarka, trotoar, lampu) + zebra cross + bangjo
  const j = new VB();
  // lampu PJU ora oleh ngadeg nang dalan mlebu komplek apartemen
  const bebasLampu = (kota.bangunan || []).filter(b => b.tipe === 'komplekapt' && b.status !== 'lahan' && b.tampil !== false).map(b => {
    const AP = Math.max(0, Math.min(40, b.apron ?? 6)), L = ukuranKomplek(b).D / 2 + AP / 2, a = (+b.rot || 0) * Math.PI / 180;
    return { x: +b.x - L * Math.sin(a), z: +b.z + L * Math.cos(a), r: 10 + AP / 2 };
  });
  for (const [ax, az, bx, bz, garis, tiap] of JALAN_BARU) {
    const hor = az === bz, len = Math.abs(hor ? bx - ax : bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2;
    j.box(cx, 0, cz, hor ? len : ROAD_W, 0.06, hor ? ROAD_W : len, '#6e6b67');
    const lo = hor ? Math.min(ax, bx) : Math.min(az, bz), hi = hor ? Math.max(ax, bx) : Math.max(az, bz);
    const potong = SIMPANG.filter(([px, pz]) => hor ? pz === az && px > lo - 2 && px < hi + 2 : px === ax && pz > lo - 2 && pz < hi + 2).map(([px, pz]) => [hor ? px : pz, ROAD_W / 2 + 0.5]);
    if (hor && az === 0) potong.push([28, ROAD_W / 2 + 0.5]);
    const titik = [lo, ...potong.sort((p, q) => p[0] - q[0]).flatMap(([c, w]) => [c - w, c + w]), hi];
    for (let k = 0; k + 1 < titik.length; k += 2) {
      const u0 = Math.max(lo, titik[k]), u1 = Math.min(hi, titik[k + 1]); if (u1 - u0 < 0.3) continue;
      const m = (u0 + u1) / 2;
      for (const s of [-1, 1]) j.box(hor ? m : cx + s * (ROAD_W / 2 + 0.25), 0, hor ? cz + s * (ROAD_W / 2 + 0.25) : m, hor ? u1 - u0 : 0.5, 0.12, hor ? 0.5 : u1 - u0, '#d8d0bf');
    }
    const dekatSimpang = (x, z) => SIMPANG.some(([px, pz]) => Math.abs(px - x) < 4.5 && Math.abs(pz - z) < 4.5) || (Math.abs(x) < 30 && Math.abs(z) < 30);
    for (let t = 1; t < len; t += 2.2) { const x = hor ? Math.min(ax, bx) + t : ax, z = hor ? az : Math.min(az, bz) + t; if (garis && !dekatSimpang(x, z)) j.box(x, 0.061, z, hor ? 1.1 : 0.14, 0.01, hor ? 0.14 : 1.1, '#f1f1f1'); }
    for (let t = 6; t < len; t += tiap || 12) { const x = hor ? Math.min(ax, bx) + t : ax + ROAD_W / 2 + 0.6, z = hor ? az - ROAD_W / 2 - 0.6 : Math.min(az, bz) + t; if (dekatSimpang(x, z) || (Math.abs(x) < 33 && Math.abs(z) < 33) || bebasLampu.some(q => Math.hypot(x - q.x, z - q.z) < q.r)) continue; j.box(x, 0, z, 0.15, 2.8, 0.15, '#3a3a3a').box(x, 2.65, z, 0.4, 0.18, 0.4, 'lamp'); }
  }
  for (const [px, pz] of PEREMPATAN) {
    j.box(px, 0.005, pz, ROAD_W + 0.4, 0.062, ROAD_W + 0.4, '#6e6b67');
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k += 0.5) { if (dalamJalanBaru(px + s * 2.6, pz)) j.box(px + s * 2.6, 0.062, pz + k, 1.0, 0.01, 0.28, '#f4f4f4'); if (dalamJalanBaru(px, pz + s * 2.6)) j.box(px + k, 0.062, pz + s * 2.6, 0.28, 0.01, 1.0, '#f4f4f4'); }
  }
  statik.add(j.build());
  for (const [px, pz] of PEREMPATAN) for (const [sx, sz, arah] of [[1, 1, 'z'], [-1, -1, 'z'], [1, -1, 'x'], [-1, 1, 'x']]) {
    const x = px + sx * (ROAD_W / 2 + 0.7), z = pz + sz * (ROAD_W / 2 + 0.7);
    if (!dalamJalanBaru(arah === 'z' ? px : x + sx * 1.5, arah === 'z' ? z + sz * 1.5 : pz)) continue;
    const tiang = new THREE.Mesh(UNIT, mat('#2d3436')); tiang.scale.set(0.16, 3.2, 0.16); tiang.position.set(x, 1.6, z); tiang.castShadow = true; statik.add(tiang);
    const kepala = new THREE.Group(); kepala.position.set(x, 3.0, z); kepala.rotation.y = arah === 'z' ? (sz > 0 ? 0 : Math.PI) : (sx > 0 ? Math.PI / 2 : -Math.PI / 2);
    const kotak = new THREE.Mesh(UNIT, mat('#1e2326')); kotak.scale.set(0.42, 1.2, 0.3); kepala.add(kotak);
    ['m', 'k', 'h'].forEach((w, i) => { const l = new THREE.Mesh(GEO_BANGJO, MAT_BANGJO[arah][w]); l.position.set(0, 0.36 - i * 0.36, 0.16); kepala.add(l); });
    statik.add(kepala);
  }
  // lahan kosong pusat kota
  const lh = new VB();
  for (const L of LAHAN_KOTA) {
    if (footprints.some(f => Math.abs(f.x - L.x) < L.w / 2 && Math.abs(f.z - L.z) < L.d / 2)) continue;
    lh.box(L.x, 0, L.z, L.w - 1, 0.08, L.d - 1, '#c2a172');
    for (let i = 0; i < 10; i++) lh.box(L.x + (r() - 0.5) * (L.w - 4), 0.08, L.z + (r() - 0.5) * (L.d - 4), 0.6 + r(), 0.25, 0.6 + r(), '#9a7548');
    for (let x = -L.w / 2 + 0.5; x <= L.w / 2 - 0.5; x += 1.5) for (const s of [-1, 1]) lh.box(L.x + x, 0, L.z + s * (L.d / 2 - 0.5), 0.14, 0.8, 0.14, '#d9c7a3');
    for (let z = -L.d / 2 + 0.5; z <= L.d / 2 - 0.5; z += 1.5) for (const s of [-1, 1]) lh.box(L.x + s * (L.w / 2 - 0.5), 0, L.z + z, 0.14, 0.8, 0.14, '#d9c7a3');
    lh.box(L.x - 2, 0, L.z + L.d / 2 - 1.2, 0.2, 2.6, 0.2, '#6b4a2a').box(L.x + 2, 0, L.z + L.d / 2 - 1.2, 0.2, 2.6, 0.2, '#6b4a2a');
    const sg = signMesh(L.nama, 4.6, 1.0, '#f4ecd8', '#5c4033'); sg.position.set(L.x, 2.4, L.z + L.d / 2 - 1.08); statik.add(sg);
    const sg2 = signMesh('komen like terbanyak 👇', 4.6, 0.6, '#ffd166', '#3d2a00'); sg2.position.set(L.x, 1.6, L.z + L.d / 2 - 1.08); statik.add(sg2);
  }
  statik.add(lh.build());

  // kavling perumahan (letak asli)
  const pr = new VB(), daftar = (kota && kota.perumahan) || [];
  KAVLING_PERUMAHAN.forEach((K, i) => {
    const p = daftar.find(d => d.kavling === i);
    const depan = K.z + KAV_D / 2;
    pr.box(K.x, -0.02, K.z, KAV_W + 2, 0.06, KAV_D + 2, '#a3b868');   // halaman kavling rata
    if (!p) {
      for (let x = -KAV_W / 2; x <= KAV_W / 2; x += 2) for (const s of [-1, 1]) pr.box(K.x + x, 0, K.z + s * KAV_D / 2, 0.14, 0.7, 0.14, '#e9e2d0');
      for (let z = -KAV_D / 2; z <= KAV_D / 2; z += 2) for (const s of [-1, 1]) pr.box(K.x + s * KAV_W / 2, 0, K.z + z, 0.14, 0.7, 0.14, '#e9e2d0');
      pr.box(K.x, 0, depan - 1.2, 0.2, 2.4, 0.2, '#6b4a2a');
      const sg = signMesh('KAVLING ' + K.n.toUpperCase(), 5.4, 0.9, '#f4ecd8', '#2a6f4f'); sg.position.set(K.x, 2.1, depan - 1.08); statik.add(sg);
      return;
    }
    const PV = '#8d8a84', TP = '#cfc8b8', P = (x, z, w, d) => pr.box(K.x + x, 0, K.z + z, w, 0.07, d, PV);
    for (const x of [-10, 10]) { P(x, -2.5, 4, KAV_D - 5); for (const s of [-1, 1]) pr.box(K.x + x + s * 2.15, 0, K.z - 2.5, 0.3, 0.12, KAV_D - 5, TP); }
    P(0, KAV_D / 2 - 4, 24, 4); P(0, KAV_D / 2 + 2.5, 6, 8);
    for (const x of [-10, 10]) for (let z = -20; z <= 14; z += 11.5) pr.box(K.x + x + 2.4, 0, K.z + z, 0.12, 2.4, 0.12, '#3a3a3a').box(K.x + x + 2.4, 2.3, K.z + z, 0.32, 0.16, 0.32, 'win');
    pr.box(K.x, 0, K.z - 2.5, 3.2, 0.06, KAV_D - 12, '#8fb35a');
    for (let z = -22; z <= 16; z += 5.5) pr.bola(K.x + (r() - 0.5) * 1.2, 0, K.z + z, 1.1, 0.8, 1.1, '~#6f9a45');
    const T = '#e3d6bd';
    pr.box(K.x, 0, K.z - KAV_D / 2, KAV_W, 1.1, 0.25, T);
    for (const s of [-1, 1]) { pr.box(K.x + s * KAV_W / 2, 0, K.z, 0.25, 1.1, KAV_D, T); pr.box(K.x + s * (3.4 + (KAV_W / 2 - 3.4) / 2), 0, depan, KAV_W / 2 - 3.4, 1.1, 0.25, T); }
    for (const s of [-1, 1]) { pr.box(K.x + s * 3.1, 0, depan, 0.6, 4.4, 0.6, '#f1e6cf'); pr.box(K.x + s * 3.1, 4.4, depan, 0.8, 0.3, 0.8, '#b5523b'); }
    pr.box(K.x, 3.5, depan, 5.6, 0.95, 0.4, '#2a6f4f');
    const sg = signMesh('PERUMAHAN ' + (p.nama || '').toUpperCase(), 5.5, 0.66, '#2a6f4f', '#ffd166'); sg.position.set(K.x, 3.98, depan + 0.32); statik.add(sg);
    const sb = signMesh('BLOK ' + p.blok, 2.4, 0.5, '#ffd166', '#2a6f4f'); sb.position.set(K.x, 3.1, depan + 0.32); sb.scale.setScalar(0.9); statik.add(sb);
    pohon(pr, K.x - 7, depan - 1.5, r); pohon(pr, K.x + 7, depan - 1.5, r);
  });
  statik.add(pr.build());
  // pohon di pusat kota
  const ph = new VB(); const pos = [];
  for (let i = 0, n = 0; i < 6000 && n < 300; i++) {
    const x = 34 + r() * 104, z = -84 + r() * 101;
    if (dalamJalanBaru(x, z, 1.6) || kena(x, z, 3) || LAHAN_KOTA.some(L => Math.abs(x - L.x) < L.w / 2 + 1 && Math.abs(z - L.z) < L.d / 2 + 1)) continue;
    if (footprints.some(f => Math.abs(x - f.x) < f.w / 2 + 1.5 && Math.abs(z - f.z) < f.d / 2 + 1.5)) continue;
    pohon(ph, x, z, r, r() < 0.3 ? 'kelapa' : 'biasa'); pos.push([x, z]); n++;
  }
  statik.add(ph.build());
  return pos;
}
// ---------------------------------------------------------------- EASTER EGG: NOGO SEGORO (siji, nang segoro wetan)
// awak = InstancedMesh bola (1 draw call) sing obah ombak; sirah = grup cilik. Iso diklik (pick jenis 'naga').
function gaweNaga() {
  // NOGO SEGORO v2: gedhe, lemu, peteng, bulu abang ngebak, rai galak, mripat murub abang (easter egg)
  const z0 = 40, x0 = PANTAI(z0) + 120, N = 92, JARAK = 1.6, L = N * JARAK, GULU = 24;
  const g = new THREE.Group(); g.position.set(x0, 0, z0); g.name = 'nagaSegoro';
  g.userData.pick = { jenis: 'naga', data: { nama: 'Nogo Segoro' } };
  const sisik = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.35, flatShading: true });
  const bulu = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, flatShading: true });
  const balung = new THREE.MeshStandardMaterial({ color: '#d8c79a', roughness: 0.6, flatShading: true });
  const weteng = new THREE.MeshStandardMaterial({ color: '#9c7f45', roughness: 0.6, metalness: 0.2, flatShading: true });
  const PER = 5, NB = N * PER;
  const geoBulu = new THREE.ConeGeometry(0.5, 1, 4); geoBulu.translate(0, 0.5, 0);
  const geoEri = new THREE.ConeGeometry(0.45, 1, 5); geoEri.translate(0, 0.5, 0);
  const awak = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), sisik, N);
  const wet = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), weteng, N);
  const bl = new THREE.InstancedMesh(geoBulu, bulu, NB);
  const eri = new THREE.InstancedMesh(geoEri, balung, N);
  const cl = new THREE.Color(), WA = ['#0f2b26', '#143630', '#0b221e', '#183b2f'], WB = ['#7a0c10', '#a3121a', '#4d0a0c', '#c21b22', '#5e0b12'];
  for (let i = 0; i < N; i++) awak.setColorAt(i, cl.set(WA[i % 4]));
  for (let i = 0; i < NB; i++) bl.setColorAt(i, cl.set(WB[(i * 7) % 5]));
  for (const m of [awak, wet, bl, eri]) { m.castShadow = true; m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 10, L / 2), L); g.add(m); }
  const M = (c, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, flatShading: true, ...x });
  const IJO = M('#163b30', { metalness: 0.3 }), IJO2 = M('#0c2520'), ABANG = M('#8f0f14', { roughness: 0.85 });
  const MURUB = new THREE.MeshBasicMaterial({ color: '#ff3b2f' });
  const MANGAP = M('#5a0000', { emissive: '#ff2a10', emissiveIntensity: 1.1 });
  const SUMUNAR = new THREE.SpriteMaterial({ map: TEX_PENDAR, color: '#ff3020', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const UP = new THREE.Vector3(0, 1, 0), tv = new THREE.Vector3();
  const tambah = (par, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; par.add(o); return o; };
  const ruas = (par, p, q, r1, r2, m) => { tv.subVectors(q, p); const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, tv.length(), 6), m); o.position.copy(p).addScaledVector(tv, 0.5); o.quaternion.setFromUnitVectors(UP, tv.normalize()); o.castShadow = true; par.add(o); return o; };
  const rantai = (par, pts, r0, r1, m) => { for (let k = 0; k < pts.length - 1; k++) ruas(par, pts[k], pts[k + 1], r0 + (r1 - r0) * k / (pts.length - 1), r0 + (r1 - r0) * (k + 1) / (pts.length - 1), m); const ujung = pts[pts.length - 1], sak = pts[pts.length - 2]; tv.subVectors(ujung, sak).normalize(); const c = new THREE.Mesh(new THREE.ConeGeometry(r1, r1 * 4, 6), m); c.position.copy(ujung).addScaledVector(tv, r1 * 2); c.quaternion.setFromUnitVectors(UP, tv); par.add(c); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let sd = 7; const acak = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // ---------- SIRAH (ngadhep +z lokal), diskala 2.4
  const sirah = new THREE.Group(); sirah.name = 'sirahNaga'; sirah.scale.setScalar(2.4); g.add(sirah);
  tambah(sirah, new THREE.SphereGeometry(2.3, 12, 9).scale(1.05, 0.8, 1.15), IJO, 0, 0, 0);
  tambah(sirah, new THREE.BoxGeometry(2.7, 1.2, 4.2), IJO, 0, -0.05, 2.9);                     // moncong
  tambah(sirah, new THREE.BoxGeometry(1.6, 0.7, 1.4), IJO2, 0, 0.6, 4.4, 0.25);                   // irung
  for (const sx of [-1, 1]) {
    tambah(sirah, new THREE.BoxGeometry(1.7, 0.5, 1.1), IJO2, sx * 1.4, 1.3, 1.75, 0.25, 0, sx * -0.42);   // alis galak
    tambah(sirah, new THREE.SphereGeometry(0.55, 10, 8), MURUB, sx * 1.5, 0.72, 1.95);                     // mripat
    tambah(sirah, new THREE.BoxGeometry(0.1, 0.55, 0.1), new THREE.MeshBasicMaterial({ color: '#000' }), sx * 1.78, 0.72, 2.3);   // pupil sipit
    const sp = new THREE.Sprite(SUMUNAR); sp.position.set(sx * 1.75, 0.75, 2.2); sp.scale.setScalar(3.2); sirah.add(sp);
    tambah(sirah, new THREE.SphereGeometry(0.2, 6, 5), new THREE.MeshBasicMaterial({ color: '#1a0000' }), sx * 0.5, 0.85, 5.0);   // bolongan irung
    for (let k = 0; k < 7; k++) tambah(sirah, new THREE.ConeGeometry(0.13, 0.6, 4), balung, sx * 1.15, -0.78, 1.4 + k * 0.5, Math.PI);   // untu nduwur
    tambah(sirah, new THREE.ConeGeometry(0.22, 1.5, 5), balung, sx * 0.85, -1.15, 4.5, Math.PI);   // siung
    // sungu: melengkung mburi, ono cabange
    rantai(sirah, [V(sx * 1.0, 1.5, 0.2), V(sx * 1.5, 2.8, -0.8), V(sx * 1.9, 3.6, -2.4), V(sx * 1.7, 4.0, -4.3)], 0.42, 0.14, balung);
    rantai(sirah, [V(sx * 1.5, 2.8, -0.8), V(sx * 2.5, 3.5, -0.6), V(sx * 3.1, 4.3, -1.2)], 0.2, 0.08, balung);
    // eri pipi
    for (let k = 0; k < 4; k++) tambah(sirah, new THREE.ConeGeometry(0.3, 2.2 - k * 0.3, 4), ABANG, sx * (2.0 + k * 0.1), -0.2 - k * 0.35, -0.3 - k * 0.5, -0.9, 0, sx * -1.1);
  }
  // rahang ngisor mangap (pivot)
  const rahang = new THREE.Group(); rahang.position.set(0, -0.75, 0.9); sirah.add(rahang);
  tambah(rahang, new THREE.BoxGeometry(2.4, 0.55, 4.0), IJO2, 0, -0.3, 2.0);
  tambah(rahang, new THREE.BoxGeometry(2.0, 0.15, 3.6), MANGAP, 0, 0.0, 2.0);
  tambah(rahang, new THREE.BoxGeometry(0.5, 0.12, 2.8), M('#c0303a'), 0, 0.12, 2.4, 0.12);             // ilat
  for (const sx of [-1, 1]) { for (let k = 0; k < 6; k++) tambah(rahang, new THREE.ConeGeometry(0.12, 0.55, 4), balung, sx * 1.0, 0.2, 0.8 + k * 0.55); tambah(rahang, new THREE.ConeGeometry(0.2, 1.2, 5), balung, sx * 0.75, 0.5, 3.8); }
  tambah(sirah, new THREE.BoxGeometry(2.2, 0.15, 3.4), MANGAP, 0, -0.68, 2.7);                        // langit-langit murub
  // jenggot + surai sirah ngebak
  for (let k = 0; k < 9; k++) { const c = tambah(rahang, new THREE.ConeGeometry(0.22, 1.6 + acak() * 1.2, 4), ABANG, (k - 4) * 0.25, -0.9, 0.6 + acak() * 1.2, Math.PI - 0.3, 0, (k - 4) * 0.08); }
  const surai = [];
  for (let k = 0; k < 46; k++) {
    const a = (acak() - 0.5) * 2.6, el = 0.2 + acak() * 1.2, pj = 2.4 + acak() * 3;
    const o = new THREE.Mesh(geoBulu, M(WB[k % 5], { roughness: 0.85 })); o.scale.set(0.9, pj, 0.9);
    o.position.set(Math.sin(a) * 1.9, Math.cos(a) * 1.3 + 0.2, -0.8 - acak() * 1.4); o.rotation.set(-1.9 + el * 0.4, 0, -a * 0.9); o.castShadow = true; sirah.add(o); surai.push([o, o.rotation.x, acak() * 6]);
  }
  // kumis dowo obah
  const kumis = [];
  for (const sx of [-1, 1]) { const km = new THREE.Group(); km.position.set(sx * 1.3, -0.2, 4.6); sirah.add(km); kumis.push([km, sx]); rantai(km, [V(0, 0, 0), V(sx * 1.6, 0.2, 0.6), V(sx * 3.2, -0.6, 0), V(sx * 4.4, -1.8, -1.4), V(sx * 5.0, -3.2, -2.8)], 0.12, 0.04, balung); }
  // ---------- TANGAN cakar (nang gulu)
  const tangan = [];
  for (const sx of [-1, 1]) {
    const tg = new THREE.Group(); g.add(tg); tangan.push([tg, sx]);
    ruas(tg, V(0, 0, 0), V(sx * 3.5, -3, -2), 1.3, 1.0, IJO); ruas(tg, V(sx * 3.5, -3, -2), V(sx * 4.5, -6.5, -5), 1.0, 0.8, IJO);
    tambah(tg, new THREE.SphereGeometry(1.1, 8, 6), IJO2, sx * 4.5, -6.8, -5.2);
    for (let k = 0; k < 4; k++) rantai(tg, [V(sx * (4.0 + k * 0.35), -7.2, -5.6), V(sx * (3.9 + k * 0.45), -8.4, -6.8), V(sx * (3.8 + k * 0.5), -9.6, -6.6)], 0.28, 0.1, balung);
    for (let k = 0; k < 5; k++) { const c = tambah(tg, geoBulu, ABANG, sx * (1.5 + k * 0.6), -1.2 - k * 1.0, -0.6 - k * 0.8, 0.5, 0, sx * 1.6); c.scale.set(0.8, 2.2, 0.8); }
  }
  // ---------- pusaran segoro peteng + cipratan
  const pus = new THREE.Mesh(new THREE.CircleGeometry(95, 40), new THREE.MeshBasicMaterial({ color: '#06222b', transparent: true, opacity: 0.5, depthWrite: false }));
  pus.rotation.x = -Math.PI / 2; pus.position.set(0, 0.12, L * 0.45); g.add(pus);
  const cincin = [];
  for (let k = 0; k < 3; k++) { const rg = new THREE.Mesh(new THREE.RingGeometry(20 + k * 22, 20.8 + k * 22, 48, 1, 0, Math.PI * 1.4), new THREE.MeshBasicMaterial({ color: '#d8f0f5', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); rg.rotation.x = -Math.PI / 2; rg.position.set(0, 0.18 + k * 0.01, L * 0.45); g.add(rg); cincin.push(rg); }
  const NC = 48, ciprat = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: '#e8f7ff', roughness: 0.2, transparent: true, opacity: 0.85 }), NC);
  ciprat.frustumCulled = false; g.add(ciprat);
  const o = new THREE.Object3D();
  // dalan awak: s = 0 (gulu/sirah) … L (buntut)
  const posisi = (s, t, out) => {
    let y;
    if (s < GULU) y = 2 + 24 * Math.cos(s / GULU * Math.PI / 2) + Math.sin(t * 0.9) * 1.2;       // gulu ngadeg dhuwur
    else y = 5.5 * Math.sin((s - GULU) * 0.1 - t * 1.1) - 1.4;                                      // punuk-punuk gedhe
    out.set(Math.sin(s * 0.045 + t * 0.3) * 7, y, s);
    return out;
  };
  const jari = s => s < GULU ? 2.9 + 1.0 * s / GULU : Math.max(0.8, 3.9 * Math.pow(1 - (s - GULU) / (L - GULU), 0.75));
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const SISI = [[0, 0.95, 1.35], [-0.45, 0.85, 1.1], [0.45, 0.85, 1.1], [-0.95, 0.5, 0.8], [0.95, 0.5, 0.8]];
  g.userData.obah = t => {
    for (let i = 0; i < N; i++) {
      const s = i * JARAK, r = jari(s);
      posisi(s, t, a); posisi(s + 0.6, t, b);
      o.position.copy(a); o.scale.set(r, r * 0.92, r * 1.05); o.lookAt(b); o.updateMatrix(); awak.setMatrixAt(i, o.matrix);
      const q = o.quaternion.clone();
      o.translateY(-r * 0.42); o.scale.set(r * 0.78, r * 0.55, r * 0.95); o.updateMatrix(); wet.setMatrixAt(i, o.matrix);
      for (let k = 0; k < PER; k++) {
        const [sx, sy, pj] = SISI[k];
        o.position.copy(a); o.quaternion.copy(q); o.translateX(sx * r * 0.75); o.translateY(sy * r * 0.85);
        o.rotateZ(-sx * 0.9); o.rotateX(0.95 + 0.3 * Math.sin(t * 2.2 - i * 0.35 + k));
        const pl = r * pj * (s < GULU ? 1.5 : 1.15); o.scale.set(r * 0.32, pl, r * 0.32); o.updateMatrix(); bl.setMatrixAt(i * PER + k, o.matrix);
      }
      o.position.copy(a); o.quaternion.copy(q); o.translateY(r * 0.9); o.rotateX(0.5); const e = i % 2 ? 0.001 : r * 0.55; o.scale.set(e, e * 3.2, e); o.updateMatrix(); eri.setMatrixAt(i, o.matrix);
    }
    for (const m of [awak, wet, bl, eri]) m.instanceMatrix.needsUpdate = true;
    posisi(0, t, a); sirah.position.set(a.x, a.y + 3.2, a.z - 2.4);
    sirah.rotation.set(0.32 + Math.sin(t * 0.9) * 0.08, Math.PI + Math.sin(t * 0.45) * 0.3, Math.sin(t * 0.7) * 0.06);
    const ngamuk = Math.max(0, Math.sin(t * 0.6)); rahang.rotation.x = 0.25 + ngamuk * ngamuk * 0.45;
    for (const [m, x0, ph] of surai) m.rotation.x = x0 + Math.sin(t * 2.4 + ph) * 0.12;
    for (const [km, sx] of kumis) { km.rotation.z = sx * Math.sin(t * 1.6) * 0.18; km.rotation.x = Math.sin(t * 1.3 + sx) * 0.15; }
    for (const [tg, sx] of tangan) { posisi(9, t, a); tg.position.set(a.x + sx * 2.6, a.y - 1, a.z); tg.rotation.set(Math.sin(t * 1.2 + sx) * 0.25, 0, sx * Math.sin(t * 0.9) * 0.1); }
    cincin.forEach((rg, k) => { rg.rotation.z = t * (0.25 + k * 0.1) * (k % 2 ? -1 : 1); });
    for (let k = 0; k < NC; k++) {
      const s = GULU + (k / NC) * (L - GULU - 2); posisi(s, t, a); const cedhak = Math.abs(a.y) < jari(s) + 0.5;
      o.position.set(a.x + Math.sin(k * 7.3) * (jari(s) + 1), 0.3 + Math.abs(Math.sin(t * 3 + k)) * 1.6, a.z + Math.cos(k * 3.1) * 1.5);
      o.quaternion.identity(); o.rotation.set(t + k, k, 0); o.scale.setScalar(cedhak ? 0.6 + Math.abs(Math.sin(t * 5 + k)) * 0.7 : 0.001); o.updateMatrix(); ciprat.setMatrixAt(k, o.matrix);
    }
    ciprat.instanceMatrix.needsUpdate = true;
  };
  g.rotation.y = Math.PI / 2 - 0.3;   // sirah ngadhep pantai, buntut nang tengah segoro
  g.userData.obah(0);
  return g;
}
// ---------------------------------------------------------------- MAKHLUK HUTAN LARANGAN (fiktif & lucu): pocong, kuntilanak, tengkorak, macan, serigala, ula
// saben makhluk = VB (sithik draw call), animasi mung obah grup (lompat, ngambang, mondar-mandir). Ngarep = +z.
const JENIS_MAKHLUK = ['pocong', 'kuntilanak', 'tengkorak', 'macan', 'serigala', 'ula'];
function gaweMakhluk(jenis, r) {
  const v = new VB(), PUTIH = '#f3f1ea', MATA = '#ff3030';
  if (jenis === 'pocong') {
    v.bola(0, 0, 0, 0.95, 1.75, 0.85, PUTIH).bola(0, 1.45, 0, 0.78, 0.8, 0.74, PUTIH)
      .bola(0, 1.62, 0.2, 0.46, 0.5, 0.42, '#3b3b40')                                   // rai peteng
      .bola(-0.1, 1.86, 0.38, 0.09, 0.09, 0.05, MATA).bola(0.1, 1.86, 0.38, 0.09, 0.09, 0.05, MATA)
      .box(0, 2.18, 0, 0.16, 0.22, 0.16, PUTIH).box(0, 1.38, 0, 0.82, 0.08, 0.78, '#d8d2c4').box(0, 0.5, 0, 0.9, 0.08, 0.82, '#d8d2c4');   // tali pocong
  } else if (jenis === 'kuntilanak') {
    for (let k = 0; k < 5; k++) v.box(0, k * 0.36, 0, 1.15 - k * 0.12, 0.38, 0.8 - k * 0.07, k % 2 ? PUTIH : '#ece8dc');   // klambi dowo
    v.box(-0.55, 1.2, 0.1, 0.18, 0.7, 0.18, PUTIH).box(0.55, 1.2, 0.1, 0.18, 0.7, 0.18, PUTIH)
      .bola(0, 1.85, 0, 0.6, 0.66, 0.56, '#efe4da')                                       // sirah pucet
      .box(0, 1.2, -0.22, 0.78, 1.2, 0.3, '#151515').box(0, 2.08, -0.02, 0.72, 0.3, 0.62, '#151515')   // rambut dowo ireng
      .box(-0.3, 1.3, 0.1, 0.14, 0.9, 0.3, '#151515').box(0.3, 1.3, 0.1, 0.14, 0.9, 0.3, '#151515')
      .bola(-0.12, 1.88, 0.27, 0.09, 0.09, 0.04, MATA).bola(0.12, 1.88, 0.27, 0.09, 0.09, 0.04, MATA);
  } else if (jenis === 'tengkorak') {
    const B = '#efe9d8';
    v.bola(0, 1.7, 0, 0.62, 0.6, 0.58, B).box(0, 1.42, 0.08, 0.36, 0.16, 0.3, B)
      .bola(-0.13, 1.74, 0.26, 0.14, 0.14, 0.06, '#202020').bola(0.13, 1.74, 0.26, 0.14, 0.14, 0.06, '#202020')
      .box(0, 0.85, 0, 0.1, 0.55, 0.1, B);                                                  // balung geger
    for (let k = 0; k < 4; k++) v.box(0, 0.92 + k * 0.12, 0.02, 0.56 - k * 0.04, 0.05, 0.3, B);   // iga
    v.box(0, 0.78, 0, 0.42, 0.1, 0.22, B).box(-0.14, 0, 0, 0.08, 0.78, 0.08, B).box(0.14, 0, 0, 0.08, 0.78, 0.08, B)
      .box(-0.36, 0.72, 0.14, 0.07, 0.6, 0.07, B).box(0.36, 0.72, 0.14, 0.07, 0.6, 0.07, B)
      .box(-0.14, 0, 0.08, 0.14, 0.05, 0.22, B).box(0.14, 0, 0.08, 0.14, 0.05, 0.22, B);
  } else if (jenis === 'macan') {
    const O = '#e0822b', I = '#1c1c1c';
    v.box(0, 0.55, 0, 0.62, 0.55, 1.5, O).box(0, 0.75, 0.86, 0.56, 0.5, 0.5, O).box(0, 0.68, 1.15, 0.3, 0.22, 0.2, '#f3e3c7')
      .box(-0.2, 1.02, 0.8, 0.14, 0.14, 0.08, O).box(0.2, 1.02, 0.8, 0.14, 0.14, 0.08, O)
      .box(-0.14, 0.86, 1.11, 0.07, 0.07, 0.04, '#f2d43b').box(0.14, 0.86, 1.11, 0.07, 0.07, 0.04, '#f2d43b');
    for (const z of [-0.5, -0.15, 0.2, 0.5]) v.box(0, 0.82, z, 0.64, 0.3, 0.09, I);           // loreng
    for (const [x, z] of [[-0.22, 0.55], [0.22, 0.55], [-0.22, -0.55], [0.22, -0.55]]) v.box(x, 0, z, 0.16, 0.58, 0.16, O);
    v.box(0, 0.75, -0.95, 0.1, 0.1, 0.6, O).box(0, 0.75, -1.2, 0.11, 0.11, 0.14, I);
  } else if (jenis === 'serigala') {
    const G = '#7d7f86', G2 = '#5c5e64';
    v.box(0, 0.5, 0, 0.5, 0.48, 1.2, G).box(0, 0.62, 0.64, 0.46, 0.44, 0.4, G).box(0, 0.55, 0.95, 0.22, 0.2, 0.32, G2)
      .box(-0.15, 0.92, 0.62, 0.11, 0.2, 0.08, G2).box(0.15, 0.92, 0.62, 0.11, 0.2, 0.08, G2)
      .box(-0.12, 0.74, 0.85, 0.07, 0.06, 0.04, '#ffd23d').box(0.12, 0.74, 0.85, 0.07, 0.06, 0.04, '#ffd23d');
    for (const [x, z] of [[-0.18, 0.42], [0.18, 0.42], [-0.18, -0.42], [0.18, -0.42]]) v.box(x, 0, z, 0.13, 0.52, 0.13, G2);
    v.boxR(0, 0.6, -0.8, 0.14, 0.14, 0.6, G2, 0);
  } else {   // ula gedhe: awak melingkar + sirah ngadeg
    const U = '#3f8f3a', U2 = '#2c6a29';
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, rr = 0.75 - k * 0.012; v.bola(Math.sin(a) * rr, 0, Math.cos(a) * rr, 0.42, 0.34, 0.42, k % 2 ? U : U2); }
    for (let k = 0; k < 5; k++) v.bola(0, 0.25 + k * 0.24, 0.62 + k * 0.03, 0.34 - k * 0.02, 0.3, 0.34 - k * 0.02, k % 2 ? U : U2);
    v.box(0, 1.42, 0.78, 0.36, 0.22, 0.5, U).box(-0.1, 1.58, 0.94, 0.06, 0.06, 0.04, '#ffd23d').box(0.1, 1.58, 0.94, 0.06, 0.06, 0.04, '#ffd23d').box(0, 1.42, 1.1, 0.05, 0.03, 0.24, '#d62828');
  }
  const g = new THREE.Group(), inti = v.build(); g.add(inti);
  inti.userData.lewat = true;   // ora mlebu tabrakan
  const fase = r() * 10, ry0 = 0;
  g.userData.obah = (t, dasar) => {
    const u = t + fase;
    if (jenis === 'pocong') { const l = Math.abs(Math.sin(u * 3.2)); inti.position.y = l * 0.65; inti.scale.set(1 + (1 - l) * 0.06, 1 - (1 - l) * 0.08, 1); g.position.x = dasar.x + Math.sin(u * 0.4) * 2.2 * dasar.sx; g.position.z = dasar.z + Math.sin(u * 0.4) * 2.2 * dasar.sz; }
    else if (jenis === 'kuntilanak') { inti.position.y = 0.9 + Math.sin(u * 1.4) * 0.35; inti.rotation.z = Math.sin(u * 0.9) * 0.12; g.position.x = dasar.x + Math.sin(u * 0.25) * 4 * dasar.sx; g.position.z = dasar.z + Math.sin(u * 0.25) * 4 * dasar.sz; }
    else if (jenis === 'ula') { inti.rotation.y = Math.sin(u * 0.8) * 0.5; inti.position.y = Math.abs(Math.sin(u * 2)) * 0.04; }
    else { const s = Math.sin(u * 0.35); g.position.x = dasar.x + s * 3 * dasar.sx; g.position.z = dasar.z + s * 3 * dasar.sz; inti.rotation.y = Math.cos(u * 0.35) > 0 ? -Math.PI / 2 : Math.PI / 2; inti.position.y = Math.abs(Math.sin(u * (jenis === 'tengkorak' ? 6 : 8))) * 0.06; }
  };
  return g;
}
// ---------------------------------------------------------------- hutan & pegunungan di luar batas kabupaten
const TEBAL_HUTAN = 30;
const MAT_GUNUNG = [];
const GEO_BUKIT = (() => { const g = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, Math.pow(y, 1.6)); } g.computeVertexNormals(); return g; })();
export const PAPAN_HUTAN = [];
export const MAKHLUK_HUTAN = [];   // { g, jenis }: gawe peringatan pas pemain cedhak   // posisi papan "HUTAN LARANGAN" (dipakai video)
function bangunHutan(statik, r, ringan, anim = []) {
  const { x0, x1, z0, z1 } = BATAS, T = TEBAL_HUTAN;
  // lantai hutan (di bawah tanah kabupaten)
  const lantai = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 900, z1 - z0 + 900).rotateX(-Math.PI / 2), mat('#5f7a3a'));
  lantai.position.set((x0 + x1) / 2 - 300, -0.4, (z0 + z1) / 2); lantai.receiveShadow = true; statik.add(lantai);
  // arah keluar tiap sisi batas
  let luas = 0; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) luas += (POLY[j][0] - POLY[i][0]) * (POLY[j][1] + POLY[i][1]);
  const ccw = luas > 0;
  const geoBatang = new THREE.CylinderGeometry(0.16, 0.24, 1, 5); geoBatang.translate(0, 0.5, 0);
  const geoBulat = new THREE.IcosahedronGeometry(1, 0);
  const geoCemara = new THREE.ConeGeometry(1, 1, 6); geoCemara.translate(0, 0.5, 0);
  const GEO = { batang: geoBatang, bulat: geoBulat, cemara: geoCemara, semak: geoBulat }, kumpul = new Map(), CH = 80;
  const HIJAU = ['#3f6b2e', '#4a7a34', '#36602a', '#55843a', '#2f5426'], CEMARA = ['#2c5130', '#34603a', '#27482b', '#3d6b3f'];
  const taruh = (jenis, x, y, z, sx, sy, sz, c) => { const k = jenis + '|' + Math.floor(x / CH) + '|' + Math.floor(z / CH); if (!kumpul.has(k)) kumpul.set(k, []); kumpul.get(k).push([x, y, z, sx, sy, sz, c, r() * 6.28]); };
  const papan = [];
  const rapat = ringan ? 0.28 : 0.55;   // pohon per satuan panjang tepi per lapis
  for (let i = 0; i < POLY.length; i++) {
    const [ax, az] = POLY[i], [bx, bz] = POLY[(i + 1) % POLY.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
    let nx = (bz - az) / L, nz = -(bx - ax) / L; if (!ccw) { nx = -nx; nz = -nz; }
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (diPoly(mx + nx * 3, mz + nz * 3)) { nx = -nx; nz = -nz; }
    if (diLaut(mx + nx * 6, mz + nz * 6) || mx > PANTAI(mz) - 25) continue;   // sisi laut: tanpa hutan
    const n = Math.ceil(L * T * rapat / 6);
    for (let k = 0; k < n; k++) {
      const t = r(), d = 1 + Math.pow(r(), 0.8) * T, x = ax + (bx - ax) * t + nx * d, z = az + (bz - az) * t + nz * d;
      if (diPoly(x, z) || kena(x, z, 3) || kena(x + 3, z, 3) || kena(x - 3, z, 3) || kena(x, z + 3, 3) || kena(x, z - 3, 3)) continue;
      const h = 3.5 + Math.min(1, d / T) * 5 + r() * 3;
      taruh('batang', x, 0, z, 1, h * 0.55, 1, '#5a4029');
      if (r() < 0.45) { const w = 1.4 + r() * 1.1; taruh('cemara', x, h * 0.3, z, w, h * 0.85, w, CEMARA[Math.floor(r() * 4)]); taruh('cemara', x, h * 0.62, z, w * 0.7, h * 0.6, w * 0.7, CEMARA[Math.floor(r() * 4)]); }
      else { const w = 1.6 + r() * 1.4; taruh('bulat', x, h * 0.62, z, w, w * 0.9, w, HIJAU[Math.floor(r() * 5)]); taruh('bulat', x + (r() - 0.5) * 1.2, h * 0.62 + w * 0.55, z + (r() - 0.5) * 1.2, w * 0.7, w * 0.65, w * 0.7, HIJAU[Math.floor(r() * 5)]); }
    }
    for (let s = 0; s < L; s += 2) { const t = s / L; if (kena(ax + (bx - ax) * t + nx, az + (bz - az) * t + nz, 3)) continue; taruh('semak', ax + (bx - ax) * t + nx * (0.6 + r()), 0.3, az + (bz - az) * t + nz * (0.6 + r()), 0.9 + r() * 0.8, 0.7 + r() * 0.5, 0.9 + r() * 0.8, HIJAU[Math.floor(r() * 5)]); }
    for (let s = 20; s < L; s += 90) { const t = s / L; papan.push([ax + (bx - ax) * t - nx * 2, az + (bz - az) * t - nz * 2, Math.atan2(-nx, -nz)]); }
  }
  const matPohon = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), o = new THREE.Object3D(), cl = new THREE.Color();
  for (const [k, list] of kumpul) {
    const im = new THREE.InstancedMesh(GEO[k.split('|')[0]], matPohon, list.length); im.receiveShadow = true;
    list.forEach(([x, y, z, sx, sy, sz, c, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(sx, sy, sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, cl.set(c)); });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); statik.add(im);
  }
  const makhluk = new THREE.Group(); makhluk.name = 'makhlukHutan'; statik.add(makhluk); let jml = 0; MAKHLUK_HUTAN.length = 0;
  for (const [x, z, ry] of papan) {
    if (kena(x, z, 1 | 2)) continue;
    PAPAN_HUTAN.push([x, z, ry]);
    // makhluk hutan larangan nang mburine papan (pas pinggir hutan, ketok teko njero kabupaten)
    if (jml < (ringan ? 18 : 44)) {
      const ox = -Math.sin(ry), oz = -Math.cos(ry), sx = Math.cos(ry), sz = -Math.sin(ry), sisi = r() < 0.5 ? -1 : 1;
      const mxk = x + ox * 1.6 + sx * sisi * 4.6, mzk = z + oz * 1.6 + sz * sisi * 4.6;
      const jenis = JENIS_MAKHLUK[(jml + Math.floor(r() * 2)) % JENIS_MAKHLUK.length], gm = gaweMakhluk(jenis, r); gm.name = jenis;
      gm.position.set(mxk, 0, mzk); gm.rotation.y = ry; gm.scale.setScalar(1.45); makhluk.add(gm); jml++; MAKHLUK_HUTAN.push({ g: gm, jenis });
      const dasar = { x: mxk, z: mzk, sx, sz };
      anim.push(tt => gm.userData.obah(tt, dasar));
    }
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const v = new VB(); v.box(-1.3, 0, 0, 0.18, 2.6, 0.18, '#4a3420').box(1.3, 0, 0, 0.18, 2.6, 0.18, '#4a3420'); g.add(v.build());
    const s1 = signMesh('⛔ BATAS KABUPATEN', 3.0, 0.75, '#c1121f', '#ffffff'); s1.position.set(0, 2.15, 0.1); g.add(s1);
    const s2 = signMesh('HUTAN LARANGAN', 3.0, 0.6, '#1b1b1b', '#ffd166'); s2.position.set(0, 1.5, 0.1); g.add(s2);
    statik.add(g);
  }
  // pegunungan di kejauhan (barat, utara, selatan)
  MAT_GUNUNG.length = 0;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let lapis = 0; lapis < 2; lapis++) {
    const n = lapis ? 34 : 46, rx = (x1 - x0) / 2 + T + 260 + lapis * 300, rz = (z1 - z0) / 2 + T + 260 + lapis * 300;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.12;
      if (Math.cos(a) > 0.4) continue;
      const tinggi = ((lapis ? 70 : 38) + r() * (lapis ? 55 : 30)) * 3.2, lebar = tinggi * (0.75 + r() * 0.35);
      const m = new THREE.MeshLambertMaterial({ fog: false });
      m.userData.dasar = new THREE.Color(lapis ? '#7c9196' : ['#5d7b4c', '#668553', '#557346'][i % 3]); m.userData.kabut = lapis ? 0.5 : 0.28; MAT_GUNUNG.push(m);
      const g = new THREE.Mesh(GEO_BUKIT, m); const lb = lebar * (1.6 + r() * 0.8);
      g.position.set(cx + Math.cos(a) * rx * (0.95 + r() * 0.1), -6, cz + Math.sin(a) * rz * (0.95 + r() * 0.1)); g.rotation.y = r() * 3;
      const jarak = Math.max(BATAS.x0 - g.position.x, g.position.x - BATAS.x1, BATAS.z0 - g.position.z, g.position.z - BATAS.z1) - T - 20;   // jangan sampai masuk ke peta
      if (jarak < 60) continue;
      const rb = Math.min(lb, jarak * 0.95);
      g.scale.set(rb, tinggi * 0.75 * Math.min(1, rb / lb * 1.3), rb * 0.8);
      statik.add(g);
    }
  }
}
function warnaGunung(kabut, malam) {
  for (const m of MAT_GUNUNG) { m.color.copy(m.userData.dasar).lerp(kabut, m.userData.kabut); if (malam) m.color.multiplyScalar(0.32); }
}
// ---------------------------------------------------------------- daerah: sawah, tambak, sungai, jalan asli, jembatan, rel rencana, bandara rencana, lahan rencana
function kenaRencana(x, z, m = 0) { return LAHAN_RENCANA.some(L => Math.abs(x - L.x) < L.w / 2 + m && Math.abs(z - L.z) < L.d / 2 + m); }
const PETAK_SAWAH = [];
export const OPSI_DUNIA = { lumpurBuka: false };   // diubah video sebelum createWorld (mis. wisata lumpur sudah dibuka)
function bangunLumpur(statik, L, r, papanRencana) {
  const { x: cx, z: cz, w: W, d: D } = L, g = new THREE.Group(); g.position.set(cx, 0, cz);
  // danau lumpur: bentuk lonjong tak beraturan, abu-abu kecoklatan, bagian tengah lebih basah
  const blob = (sk, y, warna, rough) => {
    const sh = new THREE.Shape();
    for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, n = 1 + Math.sin(t * 3 + 1) * 0.05 + Math.sin(t * 5) * 0.03;
      const px = Math.cos(t) * W / 2 * sk * n, pz = Math.sin(t) * D / 2 * sk * n; i ? sh.lineTo(px, -pz) : sh.moveTo(px, -pz); }
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: warna, roughness: rough, metalness: 0 }));
    m.position.y = y; m.receiveShadow = true; g.add(m);
  };
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a39885', roughness: 1 })); m.position.y = 0.09; m.receiveShadow = true; g.add(m); }   // dasar lumpur kering
  blob(0.92, 0.12, '#8b8276', 1); blob(0.7, 0.15, '#776e63', 0.85); blob(0.42, 0.18, '#5f574d', 0.55);
  const v = new VB();
  // tanggul keliling (jalan setapak di atasnya)
  const tg = 3.2, H = 1.6;
  v.box(0, 0, -D / 2 - tg / 2, W + tg * 2, H, tg, '#9a8566').box(0, 0, D / 2 + tg / 2, W + tg * 2, H, tg, '#9a8566');
  v.box(-W / 2 - tg / 2, 0, 0, tg, H, D, '#9a8566').box(W / 2 + tg / 2, 0, 0, tg, H, D, '#9a8566');
  v.box(0, H, -D / 2 - tg / 2, W + tg * 2, 0.06, 1.6, '#d9cfb8').box(0, H, D / 2 + tg / 2, W + tg * 2, 0.06, 1.6, '#d9cfb8');
  v.box(-W / 2 - tg / 2, H, 0, 1.6, 0.06, D, '#d9cfb8').box(W / 2 + tg / 2, H, 0, 1.6, 0.06, D, '#d9cfb8');
  for (let u = -W / 2; u <= W / 2; u += 4) for (const sz of [-1, 1]) v.box(u, H, sz * (D / 2 + tg - 0.3), 0.15, 1.0, 0.15, '#f2efe6');   // pagar
  // gelembung lumpur
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.75, s = 0.6 + r() * 1.4;
    v.bola(Math.cos(a) * W / 2 * d, 0.05, Math.sin(a) * D / 2 * d, s, s * 0.45, s, '#6b6359'); }
  // tangga naik tanggul + gapura di sisi selatan
  const gz = D / 2 + tg + 4;
  v.box(0, 0, D / 2 + tg + 1.2, 5, 0.8, 2.4, '#b9ad94');
  for (const sx of [-4.2, 4.2]) v.box(sx, 0, gz, 1.2, 6.2, 1.2, '#7a5a3a').box(sx, 6.2, gz, 1.6, 0.5, 1.6, '#5a3e24');
  v.box(0, 5.4, gz, 9.6, 0.5, 0.9, '#5a3e24');
  // menara pandang di pojok timur laut
  const mx = W / 2 - 4, mz = -D / 2 + 4;
  for (const [ax, az] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) v.box(mx + ax, H, mz + az, 0.35, 8, 0.35, '#7a5a3a');
  v.box(mx, H + 8, mz, 4.2, 0.35, 4.2, '#8b6a46').box(mx, H + 8.35, mz - 2, 4.2, 1.0, 0.15, '#7a5a3a').box(mx, H + 9.6, mz, 4.8, 0.3, 4.8, '#b8452f');
  // gazebo di tanggul barat & area parkir di depan gapura
  for (const gzb of [[-W / 2 - tg / 2, -8], [-W / 2 - tg / 2, 10]]) {
    for (const [ax, az] of [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]]) v.box(gzb[0] + ax, H, gzb[1] + az, 0.2, 2.4, 0.2, '#7a5a3a');
    v.box(gzb[0], H + 2.4, gzb[1], 3.2, 0.5, 3.2, '#b8452f');
  }
  v.box(0, 0, gz + 6, 22, 0.05, 8, '#9d9d98');
  for (let i = -3; i <= 3; i++) v.box(i * 3, 0.05, gz + 6, 0.15, 0.02, 7, '#f2efe6');
  g.add(v.build());
  const s = signMesh('WISATA LUMPUR SIDOARJO', 9.4, 1.3, '#5a3e24', '#ffd166'); s.position.set(0, 4.6, gz + 0.5); g.add(s);
  const s2 = OPSI_DUNIA.lumpurBuka ? signMesh('🎉 RESMI DIBUKA', 5, 0.8, '#2a9d8f', '#ffffff') : signMesh('🚧 SEGERA DIBUKA', 5, 0.8, '#ffd166', '#3d2a00'); s2.position.set(0, 3.5, gz + 0.5); g.add(s2);
  statik.add(g);
  if (!OPSI_DUNIA.lumpurBuka) papanRencana(cx + 15, cz + gz + 3, 0, 'WISATA LUMPUR', 'rencana wisata · tanggul lumpur Porong', 7);
}

function bangunDaerah(statik, r, footprints, ringan) {
  PETAK_SAWAH.length = 0;
  const C = BATAS, CH = 240, petak = new Map();
  const vb = (x, z) => { const k = Math.floor(x / CH) + '|' + Math.floor(z / CH); if (!petak.has(k)) petak.set(k, new VB()); return petak.get(k); };
  // sungai (rumput tepi, lumpur, air)
  const tepiR = [], lumpur = [], air = [];
  for (const s of SUNGAI) { tepiR.push(pita(s.p, s.lebar + 9, 0.03)); lumpur.push(pita(s.p, s.lebar + 3.5, 0.07)); air.push(pita(s.p, s.lebar, 0.11)); }
  // lapisan sungai: urutan gambar & offset kedalaman tetap → tidak belang/sobek di tikungan
  const lapis = (g, m, urut, off) => { const mm = m.clone(); mm.polygonOffset = true; mm.polygonOffsetFactor = off; mm.polygonOffsetUnits = off * 4; mm.side = THREE.DoubleSide; if (g.material) g.material = mm; g.renderOrder = urut; return g; };
  statik.add(lapis(gabungPita(tepiR, mat('#7d9a4a')), mat('#7d9a4a'), 1, -1)); statik.add(lapis(gabungPita(lumpur, mat('#6f5a3c')), mat('#6f5a3c'), 2, -2)); statik.add(lapis(gabungPita(air, MAT_SUNGAI), MAT_SUNGAI, 3, -3));
  // jalan asli: aspal + tepi + marka putus-putus (tol & raya)
  const tepiJ = [], aspal = [], marka = new VB();
  for (const jl of [...JALAN_ASLI, ...AKSES_DINAMIS]) {
    const w = LEBAR_JALAN[jl.k];
    tepiJ.push(pita(jl.p, w + 1.2, 0.075)); aspal.push(pita(jl.p, w, 0.09));
    if (jl.k === 'tol' || jl.k === 'raya') for (let k = 0; k + 1 < jl.p.length; k++) {
      const [ax, az] = jl.p[k], [bx, bz] = jl.p[k + 1], L = Math.hypot(bx - ax, bz - az);
      for (let s = 2; s < L; s += 6) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; marka.box(x, 0.1, z, 0.5, 0.01, 0.5, '#f1f1f1'); }
    }
  }
  statik.add(gabungPita(tepiJ, mat('#cfc8b8'))); statik.add(gabungPita(aspal, mat('#6e6b67'))); statik.add(marka.build({ shadow: false }));
  // jembatan
  const jk = new VB();
  for (const J of JEMBATAN) {
    const panjang = J.lebar + 14;
    if (J.besar) jembatanBesar(statik, J.x, J.z, panjang, J.ry, LEBAR_JALAN[J.jalan] + 2);
    else {
      const m = new THREE.Group(); m.position.set(J.x, 0, J.z); m.rotation.y = J.ry; const w = LEBAR_JALAN[J.jalan] + 1;
      const v = new VB(); v.box(0, 0.05, 0, w + 0.8, 0.4, panjang, '#c9c3b6').box(0, 0.45, 0, w - 0.4, 0.02, panjang, '#6e6b67');
      for (const s of [-1, 1]) v.box(s * (w / 2 + 0.25), 0.45, 0, 0.25, 0.8, panjang, '#e9e2d0');
      m.add(v.build()); statik.add(m);
    }
  }
  // sawah & tambak berpetak di seluruh daerah
  const SAWAH = ['#9cc95a', '#8fbf4f', '#6fa53a', '#b8c95a', '#d6c25a', '#7fa6a0'], PEMATANG = '#8a6d47';
  const kenaBangunan = (x, z, w, d) => footprints.some(f => Math.abs(x - f.x) < (w + f.w) / 2 && Math.abs(z - f.z) < (d + f.d) / 2);   // sawah ora digambar nang ngisor bangunan
  const bebas = (x, z) => diPoly(x - 12, z - 8) && diPoly(x + 12, z + 8) && diPoly(x - 12, z + 8) && diPoly(x + 12, z - 8) && !diKota(x, z, -14) && kotakBebas(x, z, 24, 16, 15) && !diBandara(x, z) && !kenaBangunan(x, z, 24, 16);
  for (let x = C.x0 + 4; x < C.x1; x += 24) for (let z = C.z0 + 4; z < C.z1; z += 16) {
    const cx = x + 12, cz = z + 8;
    if (!bebas(cx, cz)) {   // petak penuh tidak muat (dekat jalan/sungai): isi petak kecil di sela-sela
      for (const [ox, oz] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) {
        const sx = cx + ox, sz = cz + oz;
        if (!diPoly(sx, sz) || diKota(sx, sz, -8) || !kotakBebas(sx, sz, 12, 8, 15) || diBandara(sx, sz) || kenaBangunan(sx, sz, 12, 8)) continue;
        const v = vb(sx, sz), c = PANTAI(sz) - sx < 200 ? null : SAWAH[Math.floor(r() * 5)];
        if (!c) { tandaKotak(sx, sz, 12, 8, 16); v.box(sx, -0.05, sz, 11, 0.25, 7, '#9c8461'); v.box(sx, 0.05, sz, 9.6, 0.22, 5.6, 'water'); continue; }
        tandaKotak(sx, sz, 12, 8, 16); PETAK_SAWAH.push([sx, sz, c, 0.5]);
        v.box(sx, -0.06, sz, 11.4, 0.1, 7.4, c); v.box(sx, -0.04, sz + 3.8, 12, 0.22, 0.5, PEMATANG); v.box(sx + 5.8, -0.04, sz, 0.5, 0.22, 8, PEMATANG);
      }
      continue;
    }
    const v = vb(cx, cz);
    if (PANTAI(cz) - cx < 200) {   // dekat pantai: tambak bandeng & udang
      tandaKotak(cx, cz, 24, 16, 16); v.box(cx, -0.05, cz, 23, 0.25, 15, '#9c8461'); v.box(cx, 0.05, cz, 20.6, 0.22, 12.6, 'water');
      if (r() < 0.25) { v.box(cx + 7, 0.27, cz - 4, 1.4, 0.12, 0.25, '#e9e2d0'); v.box(cx + 7, 0.27, cz - 4, 0.25, 0.12, 1.4, '#e9e2d0'); }
      if (r() < 0.04) { v.box(cx - 9, 0.2, cz + 5, 2.2, 1.6, 2, '#a07a4f').box(cx - 9, 1.8, cz + 5, 2.8, 0.25, 2.6, '#6b4a2a'); }
      continue;
    }
    const c = r() < 0.12 ? '#a9b56a' : SAWAH[Math.floor(r() * SAWAH.length)];
    tandaKotak(cx, cz, 24, 16, 16);
    if (c !== '#7fa6a0' && c !== '#a9b56a') PETAK_SAWAH.push([cx, cz, c]);
    v.box(cx, -0.06, cz, 23.4, 0.1, 15.4, c);
    v.box(cx, -0.04, cz + 7.8, 24, 0.22, 0.6, PEMATANG); v.box(cx + 11.8, -0.04, cz, 0.6, 0.22, 16, PEMATANG);
    if (r() < 0.012) { v.box(cx, 0.04, cz, 2.4, 1.4, 2.2, '#b08a5a').box(cx, 1.44, cz, 3, 0.25, 2.8, '#7a5a3a'); }
    if (r() < 0.03 && titikBebas(cx + 11.6, cz + 7.6)) pohon(v, cx + 11.6, cz + 7.6, r, 'kelapa');
  }
  for (const v of petak.values()) statik.add(v.build({ shadow: false }));
  // pohon & bambu di tepi sungai, pohon di tepi jalan
  const tp = new VB();
  for (const s of SUNGAI) for (let k = 0; k + 1 < s.p.length; k++) {
    const [ax, az] = s.p[k], [bx, bz] = s.p[k + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / (L || 1), nz = (bx - ax) / (L || 1);
    for (let d = 0; d < L; d += 10 + r() * 10) { const t = d / L, sd = r() < 0.5 ? 1 : -1, off = s.lebar / 2 + 3 + r() * 3, x = ax + (bx - ax) * t + nx * off * sd, z = az + (bz - az) * t + nz * off * sd; if (!titikBebas(x, z)) continue; if (r() < 0.5) pohon(tp, x, z, r, r() < 0.5 ? 'kelapa' : 'biasa'); else tp.bola(x, 0, z, 2.2, 1.5, 2.2, '~#5f8a3a'); }
  }
  statik.add(tp.build());
  // rencana jalur kereta (koridor rel asli): tanah diratakan + patok + papan
  const pk = new Map(), pv = (x, z) => { const k = Math.floor(x / CH) + '|' + Math.floor(z / CH); if (!pk.has(k)) pk.set(k, new VB()); return pk.get(k); };
  const koridor = [];
  for (const p of REL) {
    koridor.push(pita(p, 20, 0.02));
    for (let k = 0; k + 1 < p.length; k++) {
      const [ax, az] = p[k], [bx, bz] = p[k + 1], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / (L || 1), nz = (bx - ax) / (L || 1);
      for (let d = 0; d < L; d += 10) { const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L; if (kena(x, z, 3)) continue; for (const s of [-1, 1]) pv(x, z).box(x + nx * 11 * s, 0, z + nz * 11 * s, 0.3, 1.0, 0.3, '#e9e2d0').box(x + nx * 11 * s, 0.8, z + nz * 11 * s, 0.32, 0.22, 0.32, '#d62828'); }
    }
  }
  statik.add(gabungPita(koridor, mat('#b8a77a')));
  // rel sepur temenan nang tengah koridor: kricak, bantalan, rong batang besi (dienggo sepur nang video)
  { const kricak = [], besi = [];
    for (const p of REL) {
      kricak.push(pita(p, 3.2, 0.05));
      const h = haluskan(p), geser = d => h.map((q, k) => { const a = h[Math.max(0, k - 1)], b = h[Math.min(h.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [q[0] - dz / L * d, q[1] + dx / L * d]; });
      for (const d of [-0.72, 0.72]) besi.push(pita(geser(d), 0.14, 0.2));
      for (let k = 0; k + 1 < h.length; k++) { const [ax, az] = h[k], [bx, bz] = h[k + 1], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az);
        for (let d = 0; d < L; d += 2) { const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L; pv(x, z).boxR(x, 0.08, z, 2.3, 0.1, 0.35, '#5c4a3a', ry); } }
    }
    statik.add(gabungPita(kricak, mat('#8a8379'))); statik.add(gabungPita(besi, mat('#c3cbd2')));
  }
  const papanRencana = (x, z, ry, judul, sub, lebar = 7) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const v = new VB(); v.box(-lebar / 2 + 0.4, 0, 0, 0.25, 3.6, 0.25, '#4a3420').box(lebar / 2 - 0.4, 0, 0, 0.25, 3.6, 0.25, '#4a3420'); g.add(v.build());
    const s1 = signMesh(judul, lebar, 1.3, '#0f4c5c', '#ffd166'); s1.position.set(0, 3.1, 0.15); g.add(s1);
    const s2 = signMesh(sub, lebar, 0.8, '#f4ecd8', '#16324f'); s2.position.set(0, 2.05, 0.15); g.add(s2);
    const s3 = signMesh('💬 komen like terbanyak = dibangun', lebar, 0.6, '#ffd166', '#3d2a00'); s3.position.set(0, 1.35, 0.15); g.add(s3);
    statik.add(g);
  };
  for (const p of REL) { let jarak = 0; for (let k = 0; k + 1 < p.length; k++) { const [ax, az] = p[k], [bx, bz] = p[k + 1], L = Math.hypot(bx - ax, bz - az); jarak += L; if (jarak > 260) { jarak = 0; const nx = -(bz - az) / (L || 1), nz = (bx - ax) / (L || 1); if (titikBebas(ax + nx * 14, az + nz * 14)) papanRencana(ax + nx * 14, az + nz * 14, Math.atan2(nx, nz), 'RENCANA JALUR KERETA API', 'Surabaya – Sidoarjo – Malang'); } } }
  // bandara rencana (lahan Juanda asli)
  if (BANDARA) {
    const P = BANDARA.p, shp = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
    const gb = new THREE.ShapeGeometry(shp, 1); gb.rotateX(-Math.PI / 2);
    const mb = new THREE.Mesh(gb, mat('#c2a172')); mb.position.y = 0.01; statik.add(mb);
    const v = new VB();
    for (let k = 0; k < P.length; k++) { const [ax, az] = P[k], [bx, bz] = P[(k + 1) % P.length], L = Math.hypot(bx - ax, bz - az); for (let d = 0; d < L; d += 8) v.box(ax + (bx - ax) * d / L, 0, az + (bz - az) * d / L, 0.25, 1.1, 0.25, '#e9e2d0'); }
    for (const lnd of BANDARA.landasan || []) for (let k = 0; k + 1 < lnd.length; k++) { const [ax, az] = lnd[k], [bx, bz] = lnd[k + 1], L = Math.hypot(bx - ax, bz - az); for (let d = 0; d < L; d += 20) v.box(ax + (bx - ax) * d / L, 0.04, az + (bz - az) * d / L, 4, 0.03, 4, '#f4f4f4'); }
    statik.add(v.build({ shadow: false }));
    let sx = 0, sz = 0; for (const [x, z] of P) { sx += x; sz += z; }
    if (!footprints.some(f => Math.abs(f.x - sx / P.length) < f.w / 2 + 6 && Math.abs(f.z - sz / P.length) < f.d / 2 + 6)) papanRencana(sx / P.length, sz / P.length, 0, 'LAHAN BANDARA', 'rencana bandar udara · Juanda', 10);
  }
  // lahan-lahan rencana lain
  for (const L of LAHAN_RENCANA) {
    if (footprints.some(f => Math.abs(f.x - L.x) < L.w / 2 && Math.abs(f.z - L.z) < L.d / 2)) continue;
    const v = pv(L.x, L.z); v.box(L.x, -0.02, L.z, L.w, 0.08, L.d, '#c2a172');
    for (let x = -L.w / 2; x <= L.w / 2; x += 3) for (const sz of [-1, 1]) v.box(L.x + x, 0, L.z + sz * L.d / 2, 0.2, 1.0, 0.2, '#e9e2d0');
    for (let z = -L.d / 2; z <= L.d / 2; z += 3) for (const sx of [-1, 1]) v.box(L.x + sx * L.w / 2, 0, L.z + z, 0.2, 1.0, 0.2, '#e9e2d0');
    papanRencana(L.x, L.z + L.d / 2 + 2, 0, L.nama, L.sub, 7);
  }
  if (WISATA_LUMPUR) bangunLumpur(statik, WISATA_LUMPUR, r, papanRencana);
  for (const v of pk.values()) statik.add(v.build({ shadow: false }));
  // papan nama kecamatan
  for (const [n, x0k, z0k] of SDA.kecamatan) { let x = x0k, z = z0k; for (let k = 0; k < 40 && !titikBebas(x, z); k++) { x = x0k + Math.cos(k) * k * 3; z = z0k + Math.sin(k) * k * 3; } if (!titikBebas(x, z)) continue; const g = new THREE.Group(); g.position.set(x, 0, z); const v = new VB(); v.box(-2.4, 0, 0, 0.3, 3.4, 0.3, '#3a3a3a').box(2.4, 0, 0, 0.3, 3.4, 0.3, '#3a3a3a'); g.add(v.build()); const s = signMesh('KEC. ' + n.toUpperCase(), 5.4, 1.1, '#2a6f4f', '#ffffff'); s.position.set(0, 2.9, 0.18); g.add(s); statik.add(g); }
}

// bangjo: lampu merah/kuning/hijau yang bergantian (arah x dan arah z)
const GEO_BANGJO = new THREE.SphereGeometry(0.13, 10, 8);
const MAT_BANGJO = {};
for (const a of ['x', 'z']) MAT_BANGJO[a] = {
  m: new THREE.MeshStandardMaterial({ color: '#5a1414', emissive: '#ff2a2a', emissiveIntensity: 0 }),
  k: new THREE.MeshStandardMaterial({ color: '#5a4a14', emissive: '#ffc21a', emissiveIntensity: 0 }),
  h: new THREE.MeshStandardMaterial({ color: '#14451f', emissive: '#22e06b', emissiveIntensity: 0 }),
};
function stepBangjo(t) {
  const c = t % 16;   // 0–6.5 hijau arah x, 6.5–8 kuning x, 8–14.5 hijau z, 14.5–16 kuning z
  const st = { x: c < 6.5 ? 'h' : c < 8 ? 'k' : 'm', z: c < 8 ? 'm' : c < 14.5 ? 'h' : 'k' };
  for (const a of ['x', 'z']) for (const w of ['m', 'k', 'h']) MAT_BANGJO[a][w].emissiveIntensity = st[a] === w ? 2.4 : 0;
}

// rumah warga perumahan: berteras, tiang, kanopi, lampu teras, pagar tanaman. (x, z) = pusat badan rumah, rot = derajat (sama dengan holder: depan menghadap +z diputar -rot)
function rumahTeras(vb, x, z, rot, c, r, vbMobil = vb, jenis = 'mobil') {
  const th = -rot * Math.PI / 180, cs = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th)), putar = Math.abs(sn) === 1;
  const B = (lx, y, lz, w, h, d, col, bola) => {
    const wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs;
    vb[bola ? 'bola' : 'box'](wx, y, wz, putar ? d : w, h, putar ? w : d, col);
  };
  // rumah modern 2 lantai: lantai atas mundur + balkon, atap datar, aksen batu & kayu, carport + mobil, pagar minimalis, lampu taman
  const tembok = ['#f4f1ea', '#e8e2d6', '#efe6d4', '#dfe5e8', '#e9dccb', '#f6efe3'][Math.floor(r() * 6)];
  const atas = r() < 0.5 ? '#f7f5f0' : ['#4a4f55', '#5b4636', '#3f5866'][Math.floor(r() * 3)];
  const GELAP = '#2b2f33', KAYU = '#8a5a3a', BATU = '#8c8578';
  B(0, 0, 0.45, 3.6, 0.15, 4.4, '#d9d2c3');                                   // pondasi halaman
  B(0, 0.15, 0, 3.0, 1.9, 2.6, tembok);                                      // lantai 1
  B(0, 0.15, 1.31, 3.0, 0.42, 0.05, BATU);                                   // aksen batu alam
  B(0.75, 0.15, 1.32, 0.72, 1.5, 0.05, '#5a3a22');                           // pintu kayu
  B(-0.6, 0.62, 1.32, 1.25, 1.0, 0.05, 'win');                               // jendela besar lantai 1
  for (const s of [-1, 1]) B(s * 1.51, 0.75, -0.2, 0.05, 0.8, 1.0, 'win');
  B(0, 2.05, 0.35, 3.3, 0.12, 3.3, '#ece7de');                               // plat lantai 2 + kanopi teras
  B(0.15, 2.17, -0.25, 2.6, 1.6, 2.1, atas);                                 // lantai 2 (mundur)
  B(-0.75, 2.25, 0.81, 0.9, 1.35, 0.05, KAYU);                               // panel kayu
  for (let k = -1; k <= 1; k++) B(-0.75 + k * 0.28, 2.25, 0.84, 0.06, 1.35, 0.03, '#6b4428');
  B(0.6, 2.4, 0.81, 1.15, 1.0, 0.05, 'win');                                 // jendela kaca lantai 2
  B(0.15, 3.77, -0.2, 3.1, 0.14, 2.65, '#3b3f45');                           // atap datar
  B(0.15, 3.91, -0.2, 2.6, 0.1, 2.2, '#4a4f55');
  B(0.2, 2.17, 1.95, 2.9, 0.08, 0.05, GELAP); B(0.2, 2.6, 1.95, 2.9, 0.06, 0.05, GELAP);   // pagar balkon
  for (let k = -3; k <= 3; k++) B(0.2 + k * 0.45, 2.17, 1.95, 0.04, 0.45, 0.04, GELAP);
  B(1.35, 0.15, 1.95, 0.12, 1.9, 0.12, '#ece7de');                           // tiang teras
  B(0.75, 0.15, 2.0, 0.9, 0.05, 1.3, '#cfc8b8');                             // jalan setapak
  B(-0.6, 0, 2.2, 1.7, 0.17, 1.85, '#b3ada3');                               // carport
  {                                                                          // kendaraan sepaket rumah: mobil / motor / pikap / becak / gerobak / sepeda
    const M = (lx, y, lz, w, h, d, col) => { const wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs; vbMobil.box(wx, y, wz, putar ? d : w, h, putar ? w : d, col); };
    const warna = ['#c0392b', '#2c3e50', '#ecf0f1', '#7f8c8d', '#2f6db5', '#1b1b1b', '#e67e22', '#27ae60'][Math.floor(r() * 8)];
    const X = -0.6, Z = 2.2, Y = 0.17, RODA = '#1d1f22', KACA = '#9fb3c1';
    const roda = (lx, lz, tebal = 0.1, besar = 0.26) => M(lx, Y, lz, tebal, besar, besar + 0.04, RODA);
    if (jenis === 'mobil' || jenis === 'pikap' || jenis === 'pickup') {
      M(X, Y + 0.13, Z, 0.95, 0.38, 1.75, warna);
      if (jenis === 'mobil') M(X, Y + 0.51, Z - 0.08, 0.86, 0.32, 1.0, KACA);
      else { M(X, Y + 0.51, Z + 0.45, 0.86, 0.34, 0.7, KACA); M(X - 0.44, Y + 0.51, Z - 0.42, 0.06, 0.2, 0.9, warna); M(X + 0.44, Y + 0.51, Z - 0.42, 0.06, 0.2, 0.9, warna); M(X, Y + 0.51, Z - 0.86, 0.9, 0.2, 0.05, warna); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) roda(X + sx * 0.46, Z + sz * 0.55);
    } else if (jenis === 'motor') {
      roda(X, Z + 0.45, 0.08, 0.3); roda(X, Z - 0.45, 0.08, 0.3);
      M(X, Y + 0.18, Z, 0.2, 0.22, 0.85, warna); M(X, Y + 0.4, Z - 0.12, 0.22, 0.09, 0.45, '#1b1b1b');
      M(X, Y + 0.3, Z + 0.42, 0.16, 0.38, 0.1, warna); M(X, Y + 0.66, Z + 0.4, 0.52, 0.05, 0.05, '#2b2f33');
    } else if (jenis === 'sepeda') {
      roda(X, Z + 0.4, 0.05, 0.36); roda(X, Z - 0.4, 0.05, 0.36);
      M(X, Y + 0.3, Z, 0.05, 0.05, 0.8, warna); M(X, Y + 0.18, Z - 0.1, 0.05, 0.32, 0.05, warna);
      M(X, Y + 0.5, Z - 0.12, 0.14, 0.05, 0.2, '#1b1b1b'); M(X, Y + 0.56, Z + 0.36, 0.42, 0.04, 0.04, '#2b2f33'); M(X, Y + 0.3, Z + 0.36, 0.04, 0.28, 0.04, warna);
    } else if (jenis === 'becak') {
      roda(X - 0.38, Z + 0.4, 0.06, 0.34); roda(X + 0.38, Z + 0.4, 0.06, 0.34); roda(X, Z - 0.55, 0.06, 0.34);
      M(X, Y + 0.25, Z + 0.35, 0.78, 0.3, 0.55, warna);             // kursi penumpang di depan
      M(X, Y + 0.55, Z + 0.15, 0.78, 0.35, 0.12, warna);
      M(X, Y + 0.9, Z + 0.3, 0.84, 0.06, 0.6, '#f2c94c');           // tenda
      M(X - 0.4, Y + 0.55, Z + 0.3, 0.04, 0.36, 0.5, '#f2c94c'); M(X + 0.4, Y + 0.55, Z + 0.3, 0.04, 0.36, 0.5, '#f2c94c');
      M(X, Y + 0.3, Z - 0.3, 0.06, 0.06, 0.6, '#2b2f33'); M(X, Y + 0.55, Z - 0.55, 0.22, 0.06, 0.24, '#1b1b1b');   // rangka & sadel pengayuh
    } else {                                                                 // gerobak kayu
      roda(X - 0.42, Z, 0.06, 0.4); roda(X + 0.42, Z, 0.06, 0.4);
      M(X, Y + 0.32, Z, 0.78, 0.36, 1.1, '#8a5a3a'); M(X, Y + 0.68, Z, 0.82, 0.04, 1.14, '#6b4428');
      M(X - 0.3, Y + 0.45, Z - 0.85, 0.05, 0.05, 0.7, '#6b4428'); M(X + 0.3, Y + 0.45, Z - 0.85, 0.05, 0.05, 0.7, '#6b4428');
      M(X, Y + 0.72, Z + 0.15, 0.5, 0.18, 0.4, ['#e67e22', '#27ae60', '#f2c94c'][Math.floor(r() * 3)]);   // muatan
    }
  }
  B(1.5, 0, 3.05, 1.4, 0.55, 0.08, GELAP); B(2.2, 0, 3.05, 0.2, 0.75, 0.2, '#ece7de'); B(0.75, 0, 3.05, 0.2, 0.75, 0.2, '#ece7de');   // pagar minimalis
  B(1.95, 0.15, 2.85, 0.07, 0.55, 0.07, GELAP); B(1.95, 0.7, 2.85, 0.14, 0.12, 0.14, 'win');   // lampu taman
  B(1.75, 0.15, 2.35, 0.5, 0.42, 0.5, '#5f8a3a'); B(-1.1, 0.15, -1.75, 0.4, 0.9, 0.4, '#4f7a35');   // tanaman
  B(2.3, 0, 0.6, 0.3, 0.55, 4.0, '~#5f8a3a');                                // pagar tanaman pembatas
}
// model rumah lama (1 lantai berteras), dipakai video "sebelum–sesudah" (kota.modelRumah = "lama")
function rumahTerasLama(vb, x, z, rot, c, r) {
  const th = -rot * Math.PI / 180, cs = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th)), putar = Math.abs(sn) === 1;
  const B = (lx, y, lz, w, h, d, col, bola) => {
    const wx = x + lx * cs + lz * sn, wz = z - lx * sn + lz * cs;
    vb[bola ? 'bola' : 'box'](wx, y, wz, putar ? d : w, h, putar ? w : d, col);
  };
  const atap = ['#b5523b', '#8e3b2e', '#9c4a2f', '#6f4a3a', '#3f5866'][Math.floor(r() * 5)];
  B(0, 0, 0.6, 3.4, 0.18, 4.4, '#bdb5a6');                     // pondasi + lantai teras
  B(0, 0.18, 0, 3.0, 2.0, 2.6, c);                            // badan rumah
  B(0, 2.18, 0, 3.5, 0.28, 3.1, atap); B(0, 2.46, 0, 2.9, 0.28, 2.3, atap); B(0, 2.74, 0, 2.1, 0.28, 1.4, atap); B(0, 3.02, 0, 1.1, 0.2, 0.6, atap);
  B(0, 0.18, 2.0, 3.0, 0.06, 1.4, '#e3d5bb');                 // lantai teras (keramik)
  for (const s of [-1, 1]) B(s * 1.38, 0.24, 2.58, 0.14, 1.86, 0.14, '#f4efe6');   // tiang teras
  B(0, 2.08, 2.05, 3.3, 0.12, 1.6, atap);                     // kanopi teras
  B(-0.55, 0.24, 1.31, 0.62, 1.28, 0.05, '#6d4527');          // pintu
  B(0.7, 0.95, 1.31, 0.8, 0.62, 0.05, 'win');                 // jendela depan
  for (const s of [-1, 1]) B(s * 1.51, 0.95, 0, 0.05, 0.6, 0.8, 'win');
  B(0, 1.9, 1.33, 0.18, 0.1, 0.06, 'win');                    // lampu teras
  B(0.95, 0.24, 2.35, 0.32, 0.3, 0.32, '#a0522d'); B(0.95, 0.5, 2.35, 0.5, 0.45, 0.5, '~#6f9a45', true);   // pot bunga
  B(2.3, 0, 0.7, 0.32, 0.55, 3.9, '~#5f8a3a');                // pagar tanaman pembatas dengan tetangga
  B(-0.55, 0, 3.05, 0.8, 0.06, 0.8, '#cfc8b8');               // jalan setapak ke teras
}
export const TIPE = {
  gapura: { label: 'Gapura', w: 8, d: 2, build(vb, b, ex) {
    for (const s of [-3.3, 3.3]) {
      vb.box(s, 0, 0, 1.4, 0.5, 1.4, '#e8dcc6');
      vb.box(s, 0.5, 0, 1.1, 4.6, 1.1, '#b5523b');
      for (let y = 1; y < 5; y += 1) vb.box(s, y, 0, 1.16, 0.12, 1.16, '#8e3b2e');
      vb.box(s, 5.1, 0, 1.4, 0.4, 1.4, '#e8dcc6');
      vb.box(s, 5.5, 0, 0.8, 0.6, 0.8, '#b5523b').box(s, 6.1, 0, 0.4, 0.4, 0.4, '#e6b422');
    }
    vb.box(0, 4.3, 0, 7.6, 0.8, 0.9, '#8e3b2e');
    const sg = signMesh('SIDOARJOVERSE', 5.4, 1.0); sg.position.set(0, 3.75, 0.47); ex.push(sg);
    const sg2 = sg.clone(); sg2.rotation.y = Math.PI; sg2.position.z = -0.47; ex.push(sg2);
  } },
  gapuramegah: { label: 'Gapura Megah', w: 24, d: 10, build(v, b, ex) {   // gapura paduraksa megah (bata merah + emas) + papan nama penyumbang (b.ket) nang ngarep; depan = +z
    const BATA = '#a8442e', BATA2 = '#8e3b2e', KRIM = '#efe4cf', EMAS = '#d9aa2b', BATU = '#cfc6b4';
    v.box(0, 0, 0, 24, 0.15, 10, '#ddd3c0');
    for (const s of [-1, 1]) {
      const x = s * 6.2;
      v.box(x, 0.15, 0, 5, 1.2, 5, BATU);
      let y = 1.35, w = 4.2;
      for (const [h, c] of [[5.5, BATA], [0.4, KRIM], [2.6, BATA2], [0.4, KRIM], [1.8, BATA], [0.35, EMAS]]) { v.box(x, y, 0, w, h, w, c); y += h; w = Math.max(1.4, w - 0.55); }
      for (let k = 0; k < 4; k++) v.box(x, y + k * 0.7, 0, 2.6 - k * 0.55, 0.7, 2.6 - k * 0.55, k % 2 ? EMAS : BATA2);   // pucuk bertingkat
      v.bola(x, y + 2.8, 0, 0.8, 0.9, 0.8, EMAS);
      for (const z of [-2.12, 2.12]) v.box(x, 2.4, z, 2.4, 3.2, 0.08, BATA2).box(x, 2.6, z * 1.01, 1.4, 2.4, 0.06, EMAS);   // relief emas
      v.box(s * 10.2, 0.15, 0, 4, 2, 1.2, BATA).box(s * 10.2, 2.15, 0, 4.2, 0.3, 1.4, KRIM);   // tembok sayap
      v.box(s * 12, 0.15, 0, 0.9, 3.2, 0.9, BATA2).bola(s * 12, 3.35, 0, 0.9, 0.9, 0.9, EMAS);
      v.box(s * 3.2, 0.15, 4, 0.2, 3.6, 0.2, '#2b2b2b').box(s * 3.2, 3.75, 4, 0.7, 0.6, 0.7, 'lamp');
    }
    v.box(0, 8.4, 0, 9, 1.6, 2.6, BATA2).box(0, 10, 0, 10, 0.5, 3, EMAS).box(0, 10.5, 0, 7, 0.9, 2.2, BATA).box(0, 11.4, 0, 3, 1.2, 1.6, EMAS);   // balok gapura
    v.box(0, 0.15, 6.5, 4.6, 0.3, 1.4, BATU).box(-1.6, 0.45, 6.5, 0.25, 1.5, 0.25, '#4a3420').box(1.6, 0.45, 6.5, 0.25, 1.5, 0.25, '#4a3420');   // papan nama
    const sg = signMesh((b.nama || 'GAPURA').toUpperCase(), 8.6, 1.3, '#6e1e14', '#f5c518'); sg.position.set(0, 9.2, 1.32); ex.push(sg);
    const sg2 = sg.clone(); sg2.rotation.y = Math.PI; sg2.position.z = -1.32; ex.push(sg2);
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
    g.fillStyle = '#3b2414'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#d9aa2b'; g.lineWidth = 14; g.strokeRect(14, 14, 996, 484);
    g.textAlign = 'center'; const baris = String(b.ket || '').split('\n').slice(0, 5);
    baris.forEach((t, i) => { g.fillStyle = i === 0 ? '#f5c518' : '#f6efe2'; g.font = `${i === 0 ? 900 : 700} ${i === 0 ? 64 : 48}px Georgia, serif`; g.fillText(t, 512, 110 + i * 90); });
    const papan = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshLambertMaterial({ map: canvasTex(cv) })); papan.position.set(0, 1.55, 6.66); ex.push(papan);
  } },
  pohonbesar: { label: 'Pohon Besar', w: 14, d: 14, build(v, b, ex) {   // pohon trembesi raksasa + papan nama penyumbang (b.ket) nang ngarep; depan = +z
    v.bola(0, 0, 0, 13, 0.5, 13, '#5f8a45');
    v.box(0, 0.1, 0, 2.4, 7, 2.4, '#6b4a2e').box(0, 0.1, 0, 3.2, 1.2, 3.2, '#5a3e24');
    for (const [x, z, ry] of [[1.6, 0, 0], [-1.6, 0, 0], [0, 1.6, 0], [0, -1.6, 0]]) v.box(x * 0.8, 0.1, z * 0.8, 1, 0.9, 1, '#5a3e24');   // akar
    for (const [dx, dz, h] of [[2.6, 0.5, 6.2], [-2.4, -0.6, 6.5], [0.4, 2.5, 6.8], [-0.4, -2.4, 6.0]]) v.box(dx * 0.6, 5.2, dz * 0.6, 0.9, h * 0.5, 0.9, '#6b4a2e');
    const DAUN = ['#2f6b2f', '#3b7d37', '#4a8f3f', '#356f33'];
    [[0, 9.6, 0, 11, 6, 11], [3.6, 9, 1.5, 7, 4.6, 7], [-3.8, 9.2, -1, 7.5, 4.8, 7.5], [1, 9.4, -3.6, 7, 4.5, 7], [-1.2, 9.3, 3.8, 7, 4.4, 7], [0.5, 12.6, 0.4, 7.6, 4.2, 7.6]].forEach(([x, y, z, w, h, d], i) => v.bola(x, y, z, w, h, d, DAUN[i % 4]));
    v.box(0, 0.15, 5.4, 3.8, 0.3, 1.2, '#cfc6b4').box(-1.4, 0.45, 5.4, 0.22, 1.4, 0.22, '#4a3420').box(1.4, 0.45, 5.4, 0.22, 1.4, 0.22, '#4a3420');
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
    g.fillStyle = '#244a2a'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = '#d9aa2b'; g.lineWidth = 14; g.strokeRect(14, 14, 996, 484);
    g.textAlign = 'center'; String(b.ket || b.nama || '').split('\n').slice(0, 5).forEach((t, i) => { g.fillStyle = i === 0 ? '#f5c518' : '#f1f6ea'; g.font = `${i === 0 ? 900 : 700} ${i === 0 ? 64 : 48}px Georgia, serif`; g.fillText(t, 512, 110 + i * 90); });
    const papan = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshLambertMaterial({ map: canvasTex(cv) })); papan.position.set(0, 1.45, 5.56); ex.push(papan);
  } },
  tuguemas: { label: 'Tugu Emas (hadiah juara)', w: 12, d: 12, build(v, b, ex) {   // tugu emas kecamatan juara: podium marmer, obelisk emas mengkilap, bal emas nang pucuk, plakat jeneng (b.nama) + sponsor (b.ket) + logo (b.gambar); depan = +z
    const MARMER = '#ece7de', MARMER2 = '#d8d1c4';
    v.box(0, 0, 0, 12, 0.3, 12, MARMER2).box(0, 0.3, 0, 9, 0.6, 9, MARMER).box(0, 0.9, 0, 6.6, 0.8, 6.6, MARMER2);
    for (const [x, z] of [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]]) v.box(x, 0.3, z, 0.25, 2.4, 0.25, '#2b2b2b').bola(x, 2.7, z, 0.55, 0.55, 0.55, 'lamp');
    const emas = new THREE.MeshStandardMaterial({ color: '#ffc93c', roughness: 0.3, metalness: 0.35, emissive: '#7a5200', emissiveIntensity: 0.45 });
    const tambah = (geo, y) => { const m = new THREE.Mesh(geo, emas); m.position.y = y; m.castShadow = true; ex.push(m); return m; };
    tambah(new THREE.BoxGeometry(4.6, 1, 4.6), 2.2);
    tambah(new THREE.CylinderGeometry(0.9, 1.7, 8, 4, 1).rotateY(Math.PI / 4), 6.7);
    tambah(new THREE.ConeGeometry(0.95, 1.6, 4).rotateY(Math.PI / 4), 11.5);
    tambah(new THREE.SphereGeometry(0.9, 20, 14), 12.9);
    const nm = signMesh('🏆 ' + (b.nama || 'KECAMATAN JUARA').toUpperCase(), 5.6, 1.1, '#16324f', '#ffd166'); nm.position.set(0, 1.3, 3.32); ex.push(nm);
    const sp = signMesh(b.ket || 'TUGU EMAS PIALA DELTA', 5.6, 0.7, '#e7b53c', '#16324f'); sp.position.set(0, 0.55, 4.52); ex.push(sp);
    if (b.gambar) { const t = new THREE.TextureLoader().load(String(b.gambar)); t.colorSpace = THREE.SRGBColorSpace; const lg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: t })); lg.position.set(0, 2.2, 2.32); ex.push(lg); }
  } },
  baliho: { label: 'Baliho Iklan (endorse)', w: 18, d: 4, build(v, b, ex) {   // baliho gedhe: 2 cagak, panel 16×8; b.gambar = gambar iklan (ngarep +z), b.link = link brand
    const BESI = '#5b6168', W = 16, H = 8, Y0 = 7;
    v.box(0, 0, 0, 18, 0.25, 4, '#cfc6b4');
    for (const sx of [-5, 5]) v.box(sx, 0.25, 0, 0.7, Y0, 0.7, BESI).box(sx, 0.25, 0, 1.4, 0.6, 1.4, '#9a9488');
    v.box(0, Y0, -0.35, W + 0.8, H + 0.8, 0.5, '#2b2f33');                  // rangka
    v.box(0, Y0 - 0.9, 0.6, W, 0.15, 1.2, BESI);                            // pijakan
    for (const sx of [-6, 0, 6]) v.box(sx, Y0 + H + 0.4, 0.4, 0.2, 0.2, 1.4, BESI).bola(sx, Y0 + H + 0.35, 1.05, 0.5, 0.3, 0.5, 'lamp');
    const src = b.gambar ? String(b.gambar) : '';
    let mat;
    if (src) { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mat = new THREE.MeshBasicMaterial({ map: t }); }
    for (const [z, ry] of [[-0.08, 0], [-0.62, Math.PI]]) {
      const m = src ? new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat) : signMesh((b.nama || 'BALIHO').toUpperCase(), W, H, '#16324f', '#ffd166');
      m.position.set(0, Y0 + 0.4 + H / 2 - 0.4, z); m.rotation.y = ry; ex.push(m);
    }
  } },
  apartemen: { label: 'Apartemen futuristik (menara)', w: 26, d: 26, build(v, b, ex) {   // menara futuristik gaya tabung: podium kaca + b.lantai (25) lantai × b.unit (20) unit; werna aksen per huruf menara; depan = +z
    const LT = Math.max(5, Math.min(40, +b.lantai || 25)), TL = 2.6, Y0 = 5.2, H = LT * TL, huruf = String(b.id || 'apt-A').slice(4, 5).toUpperCase();
    const PAL = { A: '#19c3d6', B: '#a66bff', C: '#2fd08a', D: '#ff8a3d', E: '#ff5c8a', F: '#ffd23d' };
    const AKS = PAL[huruf] || '#19c3d6', PUTIH = '#f3f5f7', KACA = kacaMenara;
    const neon = new THREE.MeshStandardMaterial({ color: AKS, emissive: AKS, emissiveIntensity: 0.6, roughness: 0.4 });
    const putih = new THREE.MeshStandardMaterial({ color: PUTIH, roughness: 0.45 });
    const kacaGelap = new THREE.MeshStandardMaterial({ color: '#4d7c93', roughness: 0.12, metalness: 0.55 });
    const tambah = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; ex.push(o); return o; };
    // pelataran + podium lobi kaca karo kanopi kantilever
    v.box(0, 0, 0, 26, 0.25, 26, '#d7dbe0').box(0, 0.25, 0, 22, 0.4, 22, '#c4cad1');
    tambah(new THREE.BoxGeometry(20, 4.4, 20), kacaGelap, 0, 2.85, 0);
    v.box(0, 0.65, 10.05, 6, 3.4, 0.1, 'win').box(0, 4.6, 0, 22.5, 0.5, 22.5, PUTIH).box(0, 4.0, 12.4, 12, 0.35, 5, PUTIH);
    for (const sx of [-5.6, 5.6]) v.box(sx, 0.65, 14.4, 0.25, 3.4, 0.25, '#2b2f36');
    tambah(new THREE.BoxGeometry(12.2, 0.12, 5.2), neon, 0, 3.95, 12.4);
    const dummy = new THREE.Object3D();
    {
      // gaya TABUNG (model resmi siji-sijine)
      const R = 8.6;
      tambah(new THREE.CylinderGeometry(R - 0.5, R - 0.5, H, 28, 1), KACA, 0, Y0 + H / 2, 0);
      const cincin = new THREE.InstancedMesh(new THREE.CylinderGeometry(R + 0.35, R + 0.35, 0.3, 28), putih, LT + 1);
      for (let k = 0; k <= LT; k++) { dummy.position.set(0, Y0 + k * TL, 0); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); cincin.setMatrixAt(k, dummy.matrix); }
      cincin.castShadow = cincin.receiveShadow = true; ex.push(cincin);
      const sirip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, H, 1.2), putih, 12);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; dummy.position.set(Math.sin(a) * (R + 0.2), Y0 + H / 2, Math.cos(a) * (R + 0.2)); dummy.rotation.set(0, a, 0); dummy.updateMatrix(); sirip.setMatrixAt(k, dummy.matrix); }
      sirip.castShadow = true; ex.push(sirip);
      const pucuk = Y0 + H + 0.15;
      tambah(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 0.6, 28), putih, 0, pucuk + 0.3, 0);
      tambah(new THREE.CylinderGeometry(R - 1, R - 1, 0.5, 24), new THREE.MeshStandardMaterial({ color: '#6fbf5a', roughness: 0.9 }), 0, pucuk + 0.8, 0);
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; tambah(new THREE.IcosahedronGeometry(1.1, 0), new THREE.MeshStandardMaterial({ color: '#3f8f4a', roughness: 0.9, flatShading: true }), Math.sin(a) * 5, pucuk + 2, Math.cos(a) * 5); }
      const mahkota = tambah(new THREE.CylinderGeometry(R + 0.4, R + 0.4, 0.4, 28, 1, true, -1.2, 2.4), neon, 0, pucuk + 4.5, 0); mahkota.material = neon.clone(); mahkota.material.side = THREE.DoubleSide;
      for (const a of [-1.15, 1.15]) tambah(new THREE.BoxGeometry(0.3, 4.4, 0.3), putih, Math.sin(a) * (R + 0.4), pucuk + 2.4, Math.cos(a) * (R + 0.4));
    }
    const nama = (b.nama || 'APARTEMEN').toUpperCase();
    const s1 = signMesh(nama, 11, 1.3, '#10161d', AKS); s1.position.set(0, 3.45, 10.32); ex.push(s1);
    const s3 = signMesh('🏢 ' + LT * (+b.unit || 20) + ' UNIT', 4.6, 0.9, AKS, '#10161d'); s3.position.set(0, 4.42, 14.92); ex.push(s3);
  } },
  komplekapt: { label: 'Komplek Apartemen (aspal + gerbang + fasum)', w: 100, d: 210, ukur: b => { const u = ukuranKomplek(b); return { w: u.W, d: u.D }; }, build(v, b, ex) {   // lahan aspal ireng kabeh: boulevard tengah, b.baris baris menara (kiwa-tengen), gerbang + pos satpam + 2 palang otomatis (depan = +z), fasum nang mburi
    const { W, D, n } = ukuranKomplek(b), AS = '#3b3f46', TROT = '#c9ced6', PUTIH = '#f3f5f7', AKS = '#19c3d6';
    const neon = new THREE.MeshStandardMaterial({ color: AKS, emissive: AKS, emissiveIntensity: 0.7, roughness: 0.4 });
    const putih = new THREE.MeshStandardMaterial({ color: PUTIH, roughness: 0.45 });
    const tambah = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; ex.push(o); return o; };
    const zFas = D / 2 - 18 - n * 32;                                                            // wates zona fasum
    v.box(0, 0, 0, W, 0.14, D, AS);                                                              // aspal full
    for (const sx of [-W / 2 + 1, W / 2 - 1]) v.box(sx, 0.14, 0, 2, 0.12, D, TROT);              // trotoar pinggir
    v.box(0, 0.14, -D / 2 + 1, W, 0.12, 2, TROT);
    // dalan mlebu: aspal teko gerbang nganti dalan gedhe (b.apron meter, default 6)
    const AP = Math.max(0, Math.min(40, b.apron ?? 6));
    if (AP) { v.box(0, 0, D / 2 + AP / 2, 17, 0.15, AP, AS); for (const sx of [-8.75, 8.75]) v.box(sx, 0, D / 2 + AP / 2, 0.5, 0.2, AP, TROT); for (let z = D / 2 + 1; z < D / 2 + AP - 0.5; z += 2.2) v.box(0, 0.152, z, 0.14, 0.01, 1.1, '#f1f1f1'); }
    const zB0 = D / 2 - 6, zB1 = zFas - 4;                                                       // boulevard
    for (const sx of [-7, 7]) v.box(sx, 0.14, (zB0 + zB1) / 2, 0.5, 0.14, zB0 - zB1, TROT);
    for (let z = zB0; z > zB1; z -= 5) v.box(0, 0.145, z, 0.22, 0.02, 2.4, '#f2f2f2');
    for (let z = zB0 - 4; z > zB1; z -= 12) for (const sx of [-7.6, 7.6]) v.box(sx, 0.26, z, 0.2, 5.2, 0.2, '#2b2f36').bola(sx, 5.4, z, 0.6, 0.3, 0.6, 'lamp');
    // pager futuristik: tembok putih cendhek + kaca, bolong nang gerbang
    const pager = (x, z, w, d) => { v.box(x, 0.14, z, w, 0.9, d, PUTIH).box(x, 1.04, z, w, 0.9, d, 'win'); };
    pager(-W / 2 + 0.2, 0, 0.3, D); pager(W / 2 - 0.2, 0, 0.3, D); pager(0, -D / 2 + 0.2, W, 0.3);
    pager(-(W / 2 + 10) / 2, D / 2 - 0.2, W / 2 - 10, 0.3); pager((W / 2 + 10) / 2, D / 2 - 0.2, W / 2 - 10, 0.3);
    // GERBANG: 2 pilar + balok + papan neon
    const gz = D / 2 - 1;
    for (const sx of [-1, 1]) { const pl = tambah(new THREE.BoxGeometry(1.4, 10, 2.4), putih, sx * 9.2, 4.9, gz); pl.rotation.z = sx * 0.12; tambah(new THREE.BoxGeometry(0.25, 9, 0.25), neon, sx * 8.5, 4.9, gz + 1.25).rotation.z = sx * 0.12; }
    tambah(new THREE.BoxGeometry(21.5, 2.4, 3.2), putih, 0, 9.6, gz); tambah(new THREE.BoxGeometry(24, 0.35, 5), putih, 0, 11.0, gz - 0.4);
    const sg = signMesh('✦ ' + (b.nama || 'DELTA RESIDENCE').toUpperCase() + ' ✦', 15, 1.6, '#10161d', AKS); sg.position.set(0, 9.6, gz + 1.62); ex.push(sg);
    tambah(new THREE.BoxGeometry(17, 0.18, 0.18), neon, 0, 8.6, gz + 1.62);
    v.box(0, 0.14, gz - 4.5, 1.6, 0.5, 8, '#d7dbe0');                                             // pulau tengah
    // POS SATPAM
    v.box(0, 0.64, gz - 6, 2.6, 2.6, 3.2, 'win').box(0, 3.24, gz - 5.6, 3.6, 0.3, 4.8, PUTIH).box(0, 0.64, gz - 6, 2.7, 0.9, 3.3, '#e9ecef');
    const pos = signMesh('POS SATPAM', 2.4, 0.45, '#10161d', AKS); pos.position.set(0, 2.85, gz - 4.33); ex.push(pos);
    const satpam = makeChar({ kulit: '#d9a273', baju: '#24324f', celana: '#1b1f2a', rambut: '#141414' }, {});
    satpam.position.set(1.9, 0.64, gz - 3.2); satpam.scale.setScalar(0.95); ex.push(satpam);
    // PALANG OTOMATIS (ora ngalangi tabrakan): munggah-mudun gantian
    for (const [sx, fase] of [[-1, 0], [1, 4]]) {
      v.box(sx * 1.4, 0.14, gz - 1.2, 0.7, 1.2, 0.7, '#ffd23d').box(sx * 1.4, 1.34, gz - 1.2, 0.5, 0.12, 0.5, '#2b2f36');
      const piv = new THREE.Group(); piv.userData.lewat = true; piv.position.set(sx * 1.4, 1.1, gz - 1.2);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.18, 0.14), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); bar.position.x = sx * 2.9; bar.castShadow = true; piv.add(bar);
      for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.19, 0.15), new THREE.MeshStandardMaterial({ color: '#e63946' })); st.position.x = sx * (1.3 + k * 1.5); piv.add(st); }
      const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff3b3b' }));
      const tiang = new THREE.Group(); tiang.userData.lewat = true; tiang.position.set(sx * 1.4, 1.6, gz - 1.2); tiang.add(lmp); ex.push(tiang);
      piv.userData.tick = t => { const c = (t + fase) % 8, u = c < 1 ? c : c < 4 ? 1 : c < 5 ? 5 - c : 0, e = u * u * (3 - 2 * u); piv.rotation.z = sx * e * 1.45; lmp.material.color.set(u > 0.02 ? '#3bff6a' : '#ff3b3b'); };
      ex.push(piv);
    }
    // papan nomer menara nang pinggir boulevard
    for (const sl of slotMenaraKomplek({ x: 0, z: 0, rot: 0, baris: n })) { const sx = Math.sign(sl.lx); const s = signMesh('TOWER ' + sl.huruf + (sx < 0 ? ' ←' : ' →'), 3.2, 0.7, '#10161d', AKS); s.position.set(sx * 3.5, 2.2, sl.lz + 9); ex.push(s); }
    // ZONA FASUM (mburi)
    const tz = zFas - 16;
    tambah(new THREE.CylinderGeometry(11, 11, 0.3, 40), new THREE.MeshStandardMaterial({ color: '#7cc46a', roughness: 0.95 }), 0, 0.29, tz);
    tambah(new THREE.TorusGeometry(11, 0.35, 6, 40).rotateX(Math.PI / 2), putih, 0, 0.45, tz);
    tambah(new THREE.CylinderGeometry(4.2, 4.6, 0.8, 32), putih, 0, 0.6, tz);
    tambah(new THREE.CylinderGeometry(3.8, 3.8, 0.2, 32), new THREE.MeshStandardMaterial({ color: '#4fc3e8', roughness: 0.1, metalness: 0.2 }), 0, 0.95, tz);
    tambah(new THREE.TorusKnotGeometry(1.1, 0.28, 64, 8, 2, 3), neon, 0, 3.4, tz);
    tambah(new THREE.CylinderGeometry(0.25, 0.5, 2, 8), putih, 0, 1.6, tz);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.4; tambah(new THREE.IcosahedronGeometry(1.4, 0), new THREE.MeshStandardMaterial({ color: k % 2 ? '#3f8f4a' : '#5aa84f', roughness: 0.9, flatShading: true }), Math.sin(a) * 8, 2.4, tz + Math.cos(a) * 8); v.box(Math.sin(a) * 8, 0.4, tz + Math.cos(a) * 8, 0.3, 1.6, 0.3, '#6b4a2e'); }
    const gedung = (x, z, w, d, h, warna, judul, ikon) => {
      tambah(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: '#4d7c93', roughness: 0.12, metalness: 0.5 }), x, 0.14 + h / 2, z);
      v.box(x, 0.14 + h, z, w + 1.2, 0.45, d + 1.2, PUTIH).box(x, 0.14, z + d / 2 + 0.05, w * 0.6, h * 0.7, 0.1, 'win');
      tambah(new THREE.BoxGeometry(w + 1.25, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: warna, emissive: warna, emissiveIntensity: 0.6 }), x, 0.14 + h + 0.5, z + d / 2 + 0.62);
      const s = signMesh(ikon + ' ' + judul, Math.min(w - 1, 9), 1.1, '#10161d', warna); s.position.set(x, 0.14 + h - 0.9, z + d / 2 + 0.12); ex.push(s);
    };
    gedung(-30, tz, 24, 16, 6, '#ff5c8a', 'GYM & FITNESS', '🏋️');
    gedung(30, tz, 24, 16, 6, '#2fd08a', 'PUSKESMAS', '🏥');
    v.box(30, 6.6, tz + 6, 1.6, 0.5, 0.3, '#e63946').box(30, 6.6, tz + 6, 0.5, 1.6, 0.3, '#e63946');
    const zb = zFas - 44;
    gedung(0, zb, 28, 10, 5, '#ffd23d', 'BALAI WARGA', '🏛️');
    v.box(-31, 0.14, zb, 20, 0.06, 12, '#3a7bd5').box(-31, 0.2, zb, 0.12, 0.02, 12, '#ffffff');
    for (const sx of [-40, -22]) v.box(sx, 0.2, zb, 0.2, 3.4, 0.2, '#2b2f36').box(sx + (sx < -31 ? 0.4 : -0.4), 3.3, zb, 0.1, 1.0, 1.6, '#ffffff');
    v.box(31, 0.14, zb, 20, 0.35, 12, PUTIH);
    tambah(new THREE.BoxGeometry(18, 0.1, 10), new THREE.MeshStandardMaterial({ color: '#35c4f0', roughness: 0.05, metalness: 0.2, emissive: '#0a4a66', emissiveIntensity: 0.3 }), 31, 0.46, zb);
    for (let k = 0; k < 4; k++) v.box(23 + k * 5, 0.5, zb - 7.2, 1.2, 0.3, 2.2, '#ffffff');
  } },
  tugudarjo: { label: 'Tugu Cak Darjo', w: 18, d: 18, build(v, b, ex) {   // patung Cak Darjo (makeCakDarjo, ukuran ×3,4) nang dhuwur umpak granit + plakat emas; depan = +z
    const MARMER = '#f2eee6', GRANIT = '#16324f', EMAS = '#d9aa2b', U = 4.6, UH = 4.2;
    v.bola(0, 0, 0, 18, 0.2, 18, '#e3dccd').bola(0, 0.2, 0, 16, 0.3, 16, '#6fb35a');                  // plataran + taman bunder
    for (const [w, y] of [[10.4, 0.2], [8.8, 0.55], [7.2, 0.9]]) v.box(0, y, 0, w, 0.35, w, MARMER);   // undak-undakan
    v.box(0, 1.25, 0, U + 0.6, 0.4, U + 0.6, EMAS).box(0, 1.65, 0, U, UH, U, GRANIT).box(0, 1.65 + UH, 0, U + 0.5, 0.35, U + 0.5, EMAS).box(0, 2.0 + UH, 0, U, 0.25, U, MARMER);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * U / 2, 1.65, sz * U / 2, 0.22, UH, 0.22, EMAS);
    for (const [x, z] of [[-6.5, 6.5], [6.5, 6.5], [-6.5, -6.5], [6.5, -6.5]]) v.box(x, 0.2, z, 0.5, 0.5, 0.5, '#2b2f36').bola(x, 0.7, z, 0.55, 0.4, 0.55, 'lamp');
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; v.bola(Math.sin(a) * 7.2, 0.5, Math.cos(a) * 7.2, 1, 0.75, 1, k % 2 ? '#e76f8a' : '#ffd166'); }
    // PATUNG: Cak Darjo resmi (satu sumber), ngadeg nang umpak, tangan tengen melambai
    const ch = makeCakDarjo(); ch.scale.setScalar(3.4); ch.position.set(0, 2.25 + UH, 0);
    ch.userData.ekspresi && ch.userData.ekspresi('senang');
    const tangan = (ch.userData.anim && ch.userData.anim.arms || []).find(a => a.position.x > 0); if (tangan) tangan.rotation.z = 2.5;
    ch.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    ex.push(ch);
    // lampu sorot patung (ora nggawe bayangan ben entheng)
    const sorot = new THREE.SpotLight('#fff1d6', 160, 30, 0.42, 0.6, 1.6); sorot.position.set(0, 1.2, 9); sorot.target.position.set(0, 9.5, 0); ex.push(sorot, sorot.target);
    // PLAKAT (ngarep) + jeneng nang sisih liyane
    const zf = U / 2 + 0.03;
    const p1 = signMesh(b.judulPlakat || 'CAK DARJO', 4.0, 1.0, GRANIT, '#ffd166'); p1.position.set(0, 4.75, zf); ex.push(p1);
    const p2 = signMesh(b.ket || 'Pencipta Sidoarjo Digital No. 1', 4.0, 0.62, EMAS, GRANIT); p2.position.set(0, 3.85, zf); ex.push(p2);
    const p3 = signMesh('🏙️ SIDOARJOVERSE', 3.2, 0.45, GRANIT, '#ffffff'); p3.position.set(0, 2.4, zf); ex.push(p3);
    for (const ry of [Math.PI / 2, -Math.PI / 2, Math.PI]) { const ps = signMesh('CAK DARJO', 4.0, 1.0, GRANIT, '#ffd166'); ps.position.set(Math.sin(ry) * zf, 4.75, Math.cos(ry) * zf); ps.rotation.y = ry; ex.push(ps); }
  } },
  tuguplakat: { label: 'Tugu Cilik + Plakat', w: 10, d: 10, build(v, b, ex) {   // tugu cilik putih-ijo + pucuk emas + plakat penyumbang (b.ket) nang ngarep; depan = +z
    const PUTIH = '#f4efe4', IJO = '#2f7d5b', EMAS = '#d9aa2b';
    v.box(0, 0, 0, 10, 0.3, 10, '#ddd3c0').bola(0, 0.3, 0, 9, 0.3, 9, '#6fb35a');
    v.box(0, 0.3, 0, 4.4, 0.5, 4.4, '#cfc6b4').box(0, 0.8, 0, 3.6, 0.5, 3.6, PUTIH).box(0, 1.3, 0, 2.6, 0.9, 2.6, IJO);
    for (let k = 0; k < 4; k++) v.box(0, 2.2 + k * 1.3, 0, 1.5 - k * 0.2, 1.3, 1.5 - k * 0.2, k % 2 ? '#ebe5d7' : PUTIH);
    v.box(0, 7.4, 0, 1.1, 0.3, 1.1, EMAS).bola(0, 7.7, 0, 0.9, 1.1, 0.9, EMAS);
    for (const [x, z] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) v.box(x, 0.3, z, 0.6, 0.8, 0.6, '#cfc6b4').bola(x, 1.1, z, 0.9, 0.8, 0.9, '#4a8f3f');
    v.box(0, 0.3, 3.4, 3.6, 0.3, 1.1, '#cfc6b4').box(-1.3, 0.6, 3.4, 0.22, 1.3, 0.22, '#4a3420').box(1.3, 0.6, 3.4, 0.22, 1.3, 0.22, '#4a3420');
    const nm = signMesh((b.nama || 'TUGU').toUpperCase(), 2.4, 0.5, IJO, '#ffffff'); nm.position.set(0, 1.75, 1.32); ex.push(nm);
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
    g.fillStyle = '#1f3d2e'; g.fillRect(0, 0, 1024, 512); g.strokeStyle = EMAS; g.lineWidth = 14; g.strokeRect(14, 14, 996, 484);
    g.textAlign = 'center'; String(b.ket || b.nama || '').split('\n').slice(0, 5).forEach((t, i) => { g.fillStyle = i === 0 ? '#f5c518' : '#f1f6ea'; g.font = `${i === 0 ? 900 : 700} ${i === 0 ? 64 : 48}px Georgia, serif`; g.fillText(t, 512, 110 + i * 90); });
    const papan = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshLambertMaterial({ map: canvasTex(cv) })); papan.position.set(0, 1.45, 3.56); ex.push(papan);
  } },
  alunalun: { label: 'Alun-alun', w: 12, d: 12, build(vb, b, ex, r) {
    vb.box(0, 0, 0, 12, 0.12, 12, '#d9cbb0');
    vb.box(0, 0.12, 0, 10, 0.08, 10, '#7cc46a');
    vb.box(0, 0.12, 0, 10, 0.09, 1.2, '#d9cbb0').box(0, 0.12, 0, 1.2, 0.09, 10, '#d9cbb0');
    // beringin kembar
    for (const sx of [-2.8, 2.8]) {
      vb.box(sx, 0.2, -2.8, 0.9, 2.6, 0.9, '#6b4a2a');
      vb.box(sx, 2.6, -2.8, 4.2, 1.8, 4.2, '#2f7d32').box(sx, 4.4, -2.8, 3.2, 1.2, 3.2, '#3a8f3d').box(sx, 5.6, -2.8, 1.8, 0.8, 1.8, '#46a049');
      for (const a of [-1.2, 1.2]) vb.box(sx + a, 1.2, -2.8 + a * 0.4, 0.15, 1.5, 0.15, '#6b4a2a');
    }
    // kolam air mancur tengah
    vb.box(0, 0.2, 0, 2.6, 0.45, 2.6, '#e8dcc6').box(0, 0.25, 0, 2.1, 0.42, 2.1, 'water').box(0, 0.6, 0, 0.5, 1.2, 0.5, '#e8dcc6').box(0, 1.8, 0, 1.0, 0.2, 1.0, '#e8dcc6');
    // bangku & lampu
    for (const [x, z] of [[-3, 3], [3, 3], [-3, 4.4], [3, 4.4]]) { vb.box(x, 0.2, z, 1.6, 0.35, 0.5, '#8a5a32'); vb.box(x, 0.55, z - 0.2, 1.6, 0.35, 0.1, '#8a5a32'); }
    for (const [x, z] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5], [-0.8, 4.8], [0.8, 4.8]]) { vb.box(x, 0, z, 0.18, 2.6, 0.18, '#333'); vb.box(x, 2.6, z, 0.45, 0.4, 0.45, 'lamp'); }
    for (let i = 0; i < 10; i++) { const x = (r() - 0.5) * 9, z = 1.5 + r() * 3.2; if (Math.abs(x) > 1.2) vb.box(x, 0.2, z, 0.5, 0.35, 0.5, ['#ff7aa2', '#ffd166', '#f4f1de'][i % 3]); }
  } },
  pendopo: { label: 'Pendopo', w: 10, d: 8, build(vb) {
    vb.box(0, 0, 0, 9.6, 0.6, 7.6, '#c9b79c');
    vb.box(0, 0, 4.1, 3, 0.3, 0.8, '#c9b79c');
    vb.box(0, 0.6, 0, 9, 0.06, 7, '#a7825a');
    for (const x of [-4, -1.4, 1.4, 4]) for (const z of [-3, 3]) vb.box(x, 0.6, z, 0.4, 3, 0.4, '#7a4a2a');
    for (const x of [-1.4, 1.4]) for (const z of [-1, 1]) vb.box(x, 0.6, z, 0.5, 3.6, 0.5, '#6a3d22');
    vb.box(0, 3.6, 0, 10.4, 0.45, 8.4, '#8e3b2e');
    vb.box(0, 4.05, 0, 8, 0.6, 6, '#a0452e');
    vb.box(0, 4.65, 0, 5.4, 0.7, 3.8, '#8e3b2e');
    vb.box(0, 5.35, 0, 3.0, 0.9, 1.8, '#a0452e');
    vb.box(0, 6.25, 0, 1.6, 0.35, 0.6, '#e6b422');
    vb.box(0, 0.66, 0, 4, 0.05, 3, '#b23a48');
    for (const x of [-4.6, 4.6]) { vb.box(x, 0, 4.4, 0.6, 0.9, 0.6, '#e8dcc6'); vb.box(x, 0.9, 4.4, 0.4, 0.6, 0.4, '#3f8f3a'); }
  } },
  masjid: { label: 'Masjid', w: 9, d: 9, build(vb) {
    vb.box(0, 0, 0, 8.4, 0.4, 8.4, '#d8d2c4');
    vb.box(0, 0.4, 0, 7, 3.4, 7, '#f6f2e8');
    vb.box(0, 3.8, 0, 7.4, 0.3, 7.4, '#1f7a4d');
    for (const s of [-1, 1]) for (const p of [-2.2, 0, 2.2]) {
      vb.box(p, 1.4, s * 3.51, 0.9, 1.5, 0.06, 'win'); vb.box(s * 3.51, 1.4, p, 0.06, 1.5, 0.9, 'win');
    }
    vb.box(0, 0.4, 3.52, 1.4, 2.2, 0.08, '#1f7a4d');
    // kubah bertingkat
    vb.box(0, 4.1, 0, 5, 0.9, 5, '#2e8b57').box(0, 5.0, 0, 4.2, 0.8, 4.2, '#2e8b57').box(0, 5.8, 0, 3.2, 0.7, 3.2, '#2e8b57').box(0, 6.5, 0, 2, 0.6, 2, '#2e8b57').box(0, 7.1, 0, 0.9, 0.4, 0.9, '#2e8b57');
    vb.box(0, 7.5, 0, 0.25, 1, 0.25, '#e6b422').box(0, 8.3, 0, 0.6, 0.15, 0.15, '#e6b422');
    // menara
    vb.box(3.6, 0, 3.6, 1.3, 9, 1.3, '#f6f2e8');
    for (const y of [3, 6]) vb.box(3.6, y, 3.6, 1.5, 0.3, 1.5, '#1f7a4d');
    vb.box(3.6, 9, 3.6, 1.6, 0.3, 1.6, '#1f7a4d').box(3.6, 9.3, 3.6, 1, 0.7, 1, '#2e8b57').box(3.6, 10, 3.6, 0.2, 0.7, 0.2, '#e6b422');
    vb.box(3.6, 7.2, 3.6, 1.36, 0.6, 1.36, 'win');
  } },
  posronda: { label: 'Pos Ronda', w: 3, d: 3, build(vb) {
    vb.box(0, 0, 0, 2.6, 0.6, 2.2, '#9c6b3c');
    for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) vb.box(x, 0, z, 0.2, 2.3, 0.2, '#6b4a2a');
    vb.box(0, 2.3, 0, 3.1, 0.3, 2.7, '#8a6d3b').box(0, 2.6, 0, 2.2, 0.3, 1.8, '#9b7b45').box(0, 2.9, 0, 1.2, 0.3, 0.9, '#8a6d3b');
    vb.box(1.2, 1.2, 1.15, 0.22, 0.8, 0.22, '#c47a2c');
    vb.box(-0.6, 0.6, 0.3, 0.6, 0.1, 0.6, '#3d7ea6');
    vb.box(0, 2.0, 0, 0.3, 0.3, 0.3, 'lamp');
  } },
  warung: { label: 'Warung', w: 3, d: 3, build(vb, b, ex) {
    vb.box(0, 0, -0.3, 2.6, 2.1, 1.8, '#c9935b');
    vb.box(0, 0, 0.75, 2.6, 0.9, 0.5, '#8a5a32');
    for (let i = 0; i < 6; i++) vb.box(-1.1 + i * 0.44, 2.1, 0.5, 0.44, 0.12, 1.6, i % 2 ? '#ffffff' : '#e63946');
    vb.box(0, 2.1, -0.3, 2.9, 0.3, 2, '#8e3b2e');
    vb.box(0, 0, 1.6, 2.2, 0.45, 0.45, '#6b4a2a');
    for (let i = 0; i < 4; i++) vb.box(-0.9 + i * 0.6, 0.9, 0.75, 0.25, 0.3, 0.25, ['#ffd166', '#06d6a0', '#ef476f', '#118ab2'][i]);
    vb.box(0, 1.6, 0.62, 0.3, 0.3, 0.3, 'lamp');
    const sg = signMesh('KOPI', 1.4, 0.45, '#3d2a1e', '#ffd166'); sg.position.set(0, 2.55, 0.61); ex.push(sg);
  } },
  pemancingan: { label: 'Pemancingan Pusat (gedhe)', w: 90, d: 80, build(v, b, ex, r) {   // PEMANCINGAN PUSAT SIDOARJOVERSE: kolam gedhe + kolam harian, 3 dermaga + pemancing NPC, saung, warung iwak bakar, papan juara, parkir; gerbang = +z
    const W = 90, D = 80, KAYU = '#8b6a46', KAYU2 = '#6b4a2a', TEAL = '#0f4c5c';
    v.box(0, 0, 0, W, 0.18, D, '#7fae5c');                                                         // suket
    v.box(0, 0.18, D / 2 - 6, W - 4, 0.06, 9, '#6e6b67');                                          // parkir
    for (let x = -36; x <= 36; x += 4.5) v.box(x, 0.25, D / 2 - 6, 0.12, 0.01, 5, '#f1f1f1');
    v.box(0, 0.18, D / 2 - 14, 8, 0.07, 8, '#d6cdb9');                                             // dalan setapak
    // pager kayu keliling (bolong nang gerbang)
    const pager = (x, z, w, d) => v.box(x, 0.18, z, w, 1.3, d, '#a07a52');
    pager(-W / 2 + 0.2, 0, 0.25, D); pager(W / 2 - 0.2, 0, 0.25, D); pager(0, -D / 2 + 0.2, W, 0.25);
    pager(-(W / 2 + 7) / 2, D / 2 - 0.2, W / 2 - 7, 0.25); pager((W / 2 + 7) / 2, D / 2 - 0.2, W / 2 - 7, 0.25);
    // GERBANG kayu + papan resmi
    for (const sx of [-7.4, 7.4]) v.box(sx, 0.18, D / 2, 0.9, 7.2, 0.9, KAYU2);
    v.box(0, 7.0, D / 2, 16.6, 0.8, 1.2, KAYU2).box(0, 7.8, D / 2, 18, 0.4, 2.0, '#2f6f4f');
    const s1 = signMesh('🎣 PEMANCINGAN PUSAT', 13.4, 1.6, TEAL, '#ffd166'); s1.position.set(0, 5.6, D / 2 + 0.47); ex.push(s1);
    const s2 = signMesh('SIDOARJOVERSE · RESMI', 9, 0.9, '#ffd166', TEAL); s2.position.set(0, 4.35, D / 2 + 0.47); ex.push(s2);
    const s1b = s1.clone(); s1b.position.z = D / 2 - 0.47; s1b.rotation.y = Math.PI; ex.push(s1b);
    // KOLAM GEDHE (bunder-kotak) + kolam harian
    const kolam = (cx, cz, w, d, rad, judul) => {
      const sh = new THREE.Shape(), hw = w / 2, hd = d / 2;
      sh.moveTo(-hw + rad, -hd); sh.lineTo(hw - rad, -hd); sh.quadraticCurveTo(hw, -hd, hw, -hd + rad); sh.lineTo(hw, hd - rad); sh.quadraticCurveTo(hw, hd, hw - rad, hd); sh.lineTo(-hw + rad, hd); sh.quadraticCurveTo(-hw, hd, -hw, hd - rad); sh.lineTo(-hw, -hd + rad); sh.quadraticCurveTo(-hw, -hd, -hw + rad, -hd);
      const pinggir = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9ad94', roughness: 0.9 }));
      pinggir.scale.set((w + 2.4) / w, 1, (d + 2.4) / d); pinggir.position.set(cx, 0.1, cz); pinggir.receiveShadow = true; ex.push(pinggir);
      const air = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f9bb5', roughness: 0.12, metalness: 0.15, emissive: '#0b3d4f', emissiveIntensity: 0.25 }));
      air.position.set(cx, 0.52, cz); air.receiveShadow = true; ex.push(air);
      v.padat.push([cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]);                           // banyu: ora iso dilewati
      for (let i = 0; i < w * d / 22; i++) v.bola(cx + (r() - 0.5) * (w - 4), 0.48, cz + (r() - 0.5) * (d - 4), 0.7, 0.16, 0.34, ['#ff8c42', '#ffd166', '#f2f2f2', '#e63946', '#8ecae6'][i % 5]);
      if (judul) { const s = signMesh(judul, 6, 0.8, TEAL, '#ffffff'); s.position.set(cx, 1.6, cz + d / 2 + 1.6); ex.push(s); v.box(cx - 2.6, 0.18, cz + d / 2 + 1.6, 0.18, 2, 0.18, KAYU2).box(cx + 2.6, 0.18, cz + d / 2 + 1.6, 0.18, 2, 0.18, KAYU2); }
    };
    const KX = -10, KZ = -6, KW = 56, KD = 38;
    kolam(KX, KZ, KW, KD, 9, '🐟 KOLAM UTAMA');
    kolam(31, -8, 18, 30, 5, '🎏 KOLAM HARIAN');
    // 3 DERMAGA nang kolam utama + pemancing NPC
    const pemancing = [];
    for (const dx of [-24, -10, 4]) {
      const zd = KZ + KD / 2 - 5;
      v.box(KX + dx, 0.45, zd, 2.4, 0.25, 11, KAYU);
      for (const sz of [-4.5, 0, 4.5]) for (const sx of [-1.1, 1.1]) v.box(KX + dx + sx, 0, zd + sz, 0.2, 0.7, 0.2, KAYU2);
      for (const [sx, sz, ry] of [[-0.6, -4.2, Math.PI], [0.6, -1.5, Math.PI]]) {
        const ch = makeChar({ kulit: ['#d9a273', '#c68b59', '#e0ac69'][Math.floor(r() * 3)], baju: ['#2a9d8f', '#e76f51', '#264653', '#e9c46a'][Math.floor(r() * 4)], celana: '#2b2d42', rambut: '#141414' }, { helm: r() < 0.5 ? '#f4f1de' : undefined });
        ch.position.set(KX + dx + sx, 0.7, zd + sz); ch.rotation.y = ry; ch.scale.setScalar(0.9);
        const a = ch.userData.anim; if (a) { a.legs.forEach(l => l.rotation.x = -1.3); a.arms.forEach(l => l.rotation.x = -0.9); }
        const joran = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 4.2, 5), new THREE.MeshStandardMaterial({ color: '#3a2a1a' })); joran.position.set(0, 2.6, 1.9); joran.rotation.x = 1.05; ch.add(joran);
        ex.push(ch); pemancing.push(joran);
        v.box(KX + dx + sx, 0.7, zd + sz + 0.05, 0.6, 0.35, 0.5, '#2b6cb0');                   // ember
      }
    }
    // iwak mlumpat (animasi)
    const matIwak = new THREE.MeshStandardMaterial({ color: '#ffb627', roughness: 0.4 });
    const iwak = [];
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 6).scale(1, 0.6, 1.8), matIwak); f.userData.lewat = true; ex.push(f); iwak.push([f, KX + (r() - 0.5) * 40, KZ + (r() - 0.5) * 24, r() * 6]); }
    const pivot = new THREE.Group(); pivot.userData.lewat = true;
    pivot.userData.tick = t => {
      for (const [f, x, z, ph] of iwak) { const c = (t + ph) % 6, u = Math.min(1, c / 0.9); f.visible = c < 0.9; f.position.set(x + u * 2.4, 0.5 + Math.sin(u * Math.PI) * 1.6, z); f.rotation.z = 0; f.rotation.x = -Math.cos(u * Math.PI) * 0.9; }
      pemancing.forEach((j, i) => { j.rotation.x = 1.05 + Math.sin(t * 1.3 + i) * 0.06; });
    };
    ex.push(pivot);
    // SAUNG nang mburi
    for (const x of [-34, -20, -6, 8]) {
      const z = -D / 2 + 6;
      for (const [ax, az] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) v.box(x + ax, 0.18, z + az, 0.25, 2.6, 0.25, KAYU2);
      v.box(x, 0.6, z, 4.6, 0.2, 4.6, KAYU).box(x, 2.8, z, 5.6, 0.3, 5.6, '#7a4a2a').box(x, 3.1, z, 4, 0.5, 4, '#8a5a32').box(x, 3.6, z, 2.2, 0.5, 2.2, '#9a6a3a');
    }
    // WARUNG IWAK BAKAR + papan JUARA
    v.box(34, 0.18, 22, 10, 3, 6, '#f4ecd8').box(34, 3.18, 22, 11, 0.35, 7, '#c0392b').box(34, 0.18, 25.1, 8, 1.1, 0.4, KAYU);
    const sw = signMesh('🔥 WARUNG IWAK BAKAR', 9, 0.9, '#c0392b', '#ffffff'); sw.position.set(34, 2.55, 25.05); ex.push(sw);
    for (let k = 0; k < 4; k++) v.box(28 + k * 4, 0.18, 29, 1.6, 0.75, 1.6, KAYU).box(28 + k * 4, 0.95, 29, 0.12, 1.6, 0.12, '#555').bola(28 + k * 4, 2.5, 29, 2.4, 0.5, 2.4, ['#ffd166', '#06d6a0', '#ef476f', '#118ab2'][k]);
    v.box(-34, 0.18, 22, 0.25, 3.6, 0.25, KAYU2).box(-28, 0.18, 22, 0.25, 3.6, 0.25, KAYU2);
    const pj = signMesh('🏆 JUARA MANCING SAK MINGGU', 6.4, 0.8, TEAL, '#ffd166'); pj.position.set(-31, 3.2, 22.15); ex.push(pj);
    const pj2 = signMesh(b.ket || 'Hiu Kolam 35 kg · sopo sing oleh?', 6.4, 1.1, '#f4ecd8', TEAL); pj2.position.set(-31, 2.2, 22.15); ex.push(pj2);
    // lampu taman
    for (const [x, z] of [[-40, 16], [-20, 16], [0, 16], [20, 16], [40, 10], [-40, -30], [40, -30]]) v.box(x, 0.18, z, 0.18, 3.6, 0.18, '#2b2b2b').bola(x, 3.7, z, 0.6, 0.6, 0.6, 'lamp');
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * (W - 6), z = -D / 2 + 2 + r() * 8; if (Math.abs(x) < 40) v.bola(x, 0.18, z, 1.6, 1.2, 1.6, ['#4a7a34', '#55843a'][i % 2]); }
  } },
  kolampancing: { label: 'Kolam Pancing', w: 24, d: 18, build(vb, b, ex, r) {
    vb.box(0, 0, 0, 24, 0.2, 18, '#b9ad94');                                  // pelataran
    vb.box(0, 0.05, 0, 19, 0.2, 13, '#2f6f86');                               // dasar kolam (gelap)
    const air = new THREE.Mesh(new THREE.PlaneGeometry(19, 13).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3f9bb5', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88 }));
    air.position.y = 0.32; ex.push(air);
    for (const sz of [-1, 1]) vb.box(0, 0.2, sz * 7, 20.4, 0.35, 1.4, '#8b6a46');   // dermaga kayu keliling
    for (const sx of [-1, 1]) vb.box(sx * 10.2, 0.2, 0, 1.4, 0.35, 15.4, '#8b6a46');
    for (const x of [-6, 0, 6]) { vb.box(x, 0.2, -4.6, 1.2, 0.3, 3.6, '#9b7b52'); vb.box(x, 0.5, -3.2, 0.7, 0.45, 0.5, '#5a3e24'); }   // lapak mancing + bangku
    for (let x = -11.5; x <= 11.5; x += 2.3) for (const sz of [-1, 1]) vb.box(x, 0.2, sz * 8.6, 0.15, 0.9, 0.15, '#f2efe6');   // pagar
    // gazebo + payung warna-warni
    for (const [ax, az] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) vb.box(9.6 + ax, 0.2, 6.6 + az, 0.2, 2.6, 0.2, '#6b4a2a');
    vb.box(9.6, 2.8, 6.6, 3.8, 0.5, 3.8, '#c0392b');
    for (const [x, c] of [[-8, '#ffd166'], [-2, '#06d6a0'], [4, '#ef476f']]) { vb.box(x, 0.2, 7.6, 0.12, 2.4, 0.12, '#555'); vb.bola(x, 2.4, 7.6, 2.6, 0.6, 2.6, c); }
    // ikan warna-warni di permukaan
    for (let i = 0; i < 26; i++) vb.bola((r() - 0.5) * 17, 0.28, (r() - 0.5) * 11, 0.7, 0.18, 0.35, ['#ff8c42', '#ffd166', '#f2f2f2', '#e63946', '#8ecae6'][i % 5]);
    const sg = signMesh('🎣 KOLAM PANCING WARGA', 10, 1.4, '#0f4c5c', '#ffd166'); sg.position.set(0, 3.8, 9.2); ex.push(sg);
    for (const sx of [-5.2, 5.2]) vb.box(sx, 0.2, 9.2, 0.35, 4.6, 0.35, '#5a3e24');
  } },
  toko: { label: 'Toko Mitra', w: 7, d: 6, build(vb, b, ex) {
    const warna = ['#e76f51', '#2a9d8f', '#f4a261', '#457b9d', '#9b5de5'][Math.abs([...(b.id || b.nama || 'x')].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 5];
    vb.box(0, 0, 0, 6.6, 0.25, 5.6, '#d8d2c4');                       // teras
    vb.box(0, 0.25, -0.6, 6.0, 3.6, 4.0, '#f4efe6');                  // bangunan
    vb.box(0, 3.85, -0.6, 6.3, 0.35, 4.3, '#3b3b3b');                 // atap
    vb.box(-1.5, 0.25, 1.42, 2.4, 2.4, 0.1, '#8fc3d8').box(1.5, 0.25, 1.42, 2.4, 2.4, 0.1, '#8fc3d8');   // kaca etalase
    vb.box(0, 0.25, 1.43, 0.25, 2.6, 0.12, '#3b3b3b');
    for (let i = 0; i < 8; i++) vb.box(-2.8 + i * 0.8, 2.75, 1.85, 0.8, 0.14, 1.0, i % 2 ? '#ffffff' : warna);   // kanopi belang
    for (const x of [-2.9, 2.9]) vb.box(x, 0.25, 2.5, 0.15, 2.6, 0.15, '#3b3b3b');
    vb.box(0, 2.4, 1.5, 0.3, 0.3, 0.3, 'lamp');
    vb.box(2.6, 0.25, 2.3, 0.7, 0.9, 0.7, '#6b4a2a');                 // pot
    vb.bola(2.6, 1.1, 2.3, 0.9, 0.9, 0.9, '#5a9e4b');
    const sg = signMesh((b.nama || 'TOKO').toUpperCase(), 5.6, 0.9, warna, '#ffffff'); sg.position.set(0, 3.25, 1.47); ex.push(sg);
    // penanda lokasi melayang (kelihatan dari jauh)
    const pin = new THREE.Group(); pin.position.set(0, 7.2, -0.6);
    const kp = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 12).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: warna, emissive: warna, emissiveIntensity: 0.35 }));
    const bp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), kp.material); bp.position.y = 0.9;
    pin.add(kp, bp); pin.userData.pinToko = true; ex.push(pin);
  } },
  perumahan: { label: 'Perumahan', w: 10, d: 12, build(vb, b, ex, r) {
    const pos = [[-2.6, -4], [2.6, -4], [-2.6, 0], [2.6, 0], [-2.6, 4], [2.6, 4]];
    const n = Math.max(1, Math.min(6, b.jumlah || 6));
    for (let i = 0; i < n; i++) rumah(vb, pos[i][0], pos[i][1], PALET_RUMAH[Math.floor(r() * PALET_RUMAH.length)], r);
    vb.box(0, 0, 0, 0.9, 0.05, 11.5, '#cfc6b4');
    for (const [x, z] of [[-4.6, 5.6], [4.6, -5.6]]) pohon(vb, x, z, r);
  } },
  pasar: { label: 'Pasar', w: 12, d: 10, build(vb, b, ex, r) {
    vb.box(0, 0, 0, 12, 0.15, 10, '#cfc6b4');
    vb.box(0, 0.15, -2.5, 11, 3.2, 4, '#f2e6cf');
    vb.box(0, 3.35, -2.5, 11.6, 0.4, 4.6, '#2f6f91').box(0, 3.75, -2.5, 10, 0.5, 3, '#3a86b0').box(0, 4.25, -2.5, 7, 0.5, 1.2, '#2f6f91');
    for (const x of [-4, -2, 0, 2, 4]) vb.box(x, 0.15, -0.49, 1.3, 2.2, 0.06, '#4a3426');
    const sg = signMesh('PASAR KOTA', 4.2, 0.8, '#ffffff', '#2f6f91'); sg.position.set(0, 2.75, -0.45); ex.push(sg);
    const atap = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#8d5a97'];
    for (let i = 0; i < 4; i++) {
      const x = -4.2 + i * 2.8, z = 2.6;
      for (const sx of [-1, 1]) for (const sz of [-0.8, 0.8]) vb.box(x + sx * 1.05, 0.15, z + sz, 0.12, 1.9, 0.12, '#6b4a2a');
      vb.box(x, 0.15, z + 0.3, 2.2, 0.8, 1, '#a0703f');
      for (let k = 0; k < 6; k++) vb.box(x - 0.9 + (k % 3) * 0.9, 1.0 + Math.floor(k / 3) * 0.05, z + 0.05 + Math.floor(k / 3) * 0.4, 0.6, 0.22, 0.35, ['#d62828', '#f77f00', '#90be6d', '#ffd166', '#c0c0c0'][Math.floor(r() * 5)]);
      for (let k = 0; k < 4; k++) vb.box(x - 0.825 + k * 0.55, 2.05, z, 0.55, 0.18, 2, k % 2 ? '#ffffff' : atap[i]);
    }
  } },
  tambak: { label: 'Tambak', w: 14, d: 6, build(vb, b, ex, r) {
    vb.box(0, 0, 0, 14, 0.35, 6, '#8b6b4a');
    for (const x of [-4.6, 0, 4.6]) vb.box(x, 0.05, 0, 4.1, 0.25, 5.2, 'tambak');
    // kincir air
    for (const x of [-4.6, 4.6]) { vb.box(x, 0.3, 0.8, 0.3, 0.3, 0.9, '#e9c46a'); vb.box(x, 0.2, 0.8, 1.0, 0.3, 0.12, '#ffd166'); }
    // gubuk jaga
    vb.box(2, 0.35, -1.6, 0.15, 1.4, 0.15, '#6b4a2a').box(3, 0.35, -1.6, 0.15, 1.4, 0.15, '#6b4a2a');
    vb.box(2.5, 1.2, -1.6, 1.4, 0.15, 1.1, '#a0703f').box(2.5, 1.9, -1.6, 1.7, 0.25, 1.4, '#8a6d3b').box(2.5, 2.15, -1.6, 0.9, 0.25, 0.8, '#9b7b45');
    // ikan bandeng muncul
    for (let i = 0; i < 6; i++) vb.box(-6 + r() * 12, 0.31, -2 + r() * 4, 0.35, 0.06, 0.12, '#cfd8dc');
  } },
  sawah: { label: 'Sawah', w: 10, d: 12, build(vb, b, ex, r) {
    vb.box(0, 0, 0, 10, 0.18, 12, '#7a5a34');
    for (let x = -4.4; x <= 4.4; x += 0.8) for (let z = -5.4; z <= 5.4; z += 0.8) {
      if (Math.abs(z) < 0.5) continue;
      vb.box(x, 0.18, z, 0.32, 0.35 + r() * 0.3, 0.32, r() < 0.5 ? '#9acd32' : '#7cb342');
    }
    vb.box(0, 0.18, 0, 10, 0.06, 0.7, '#a1855c');
    // orang-orangan sawah
    vb.box(-3, 0.2, 3, 0.15, 1.6, 0.15, '#6b4a2a').box(-3, 1.2, 3, 1.2, 0.12, 0.12, '#6b4a2a').box(-3, 1.0, 3, 0.5, 0.6, 0.3, '#e63946').box(-3, 1.6, 3, 0.4, 0.4, 0.4, '#f1c27d').box(-3, 2.0, 3, 0.9, 0.12, 0.9, '#d4a64a');
    // saung
    for (const x of [2.6, 4]) for (const z of [-4.2, -3]) vb.box(x, 0.18, z, 0.15, 1.3, 0.15, '#6b4a2a');
    vb.box(3.3, 0.7, -3.6, 1.6, 0.12, 1.4, '#a0703f').box(3.3, 1.45, -3.6, 1.9, 0.25, 1.7, '#8a6d3b').box(3.3, 1.7, -3.6, 1.0, 0.25, 0.9, '#9b7b45');
  } },
  candi: { label: 'Candi', w: 8, d: 8, build(vb) {
    const bata = '#a4462f', gelap = '#7f3424';
    vb.box(0, 0, 0, 7.4, 0.8, 7.4, bata).box(0, 0.8, 0, 6.2, 1.0, 6.2, gelap).box(0, 1.8, 0, 4.6, 2.6, 4.6, bata);
    vb.box(0, 0, 3.9, 1.6, 0.8, 1.2, gelap).box(0, 0.8, 3.4, 1.4, 1.0, 1.0, bata).box(0, 1.8, 2.31, 1.1, 1.6, 0.08, '#3b1a12');
    vb.box(0, 4.4, 0, 5.0, 0.5, 5.0, gelap).box(0, 4.9, 0, 4.0, 0.8, 4.0, bata).box(0, 5.7, 0, 3.0, 0.8, 3.0, gelap).box(0, 6.5, 0, 2.0, 0.8, 2.0, bata).box(0, 7.3, 0, 1.0, 0.7, 1.0, gelap).box(0, 8.0, 0, 0.45, 0.8, 0.45, bata);
    for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) vb.box(x, 4.9, z, 0.6, 1, 0.6, bata);
    for (const [x, z] of [[-3.4, -3.4], [3.4, 3.4], [-3.4, 3.4], [3.4, -3.4]]) vb.box(x, 0, z, 0.6, 0.9, 0.6, '#5c6b52');
  } },
  sekolah: { label: 'Sekolah', w: 10, d: 7, build(vb, b, ex) {
    vb.box(0, 0, 0, 10, 0.12, 7, '#cfc6b4');
    vb.box(0, 0.12, -1.6, 9.4, 3, 3.4, '#f4ecd8');
    vb.box(0, 0.12, -1.6, 9.6, 0.5, 3.6, '#c44536');
    vb.box(0, 3.12, -1.6, 10, 0.4, 4.2, '#c44536').box(0, 3.52, -1.6, 8.6, 0.45, 2.8, '#a63a2e').box(0, 3.97, -1.6, 6.8, 0.4, 1.4, '#c44536');
    for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) vb.box(x, 1.3, 0.11, 1.1, 1.0, 0.06, 'win');
    vb.box(0, 0.12, 0.12, 1, 1.9, 0.08, '#6d4527');
    vb.box(0, 0.12, 2.4, 0.12, 4.2, 0.12, '#dddddd').box(0.55, 3.7, 2.4, 0.9, 0.3, 0.04, '#e63946').box(0.55, 3.4, 2.4, 0.9, 0.3, 0.04, '#ffffff');
    const sg = signMesh((b.nama || 'SD SIDOARJOVERSE').toUpperCase(), 4.6, 0.55, '#ffffff', '#c44536'); sg.position.set(0, 2.6, 0.13); ex.push(sg);
  } },
  sekolahelite: { label: 'Sekolah Elite', w: 72, d: 56, build(v, b, ex) {   // kampus megah: gedung 3 lantai, menara jam berkubah emas, pilar, gapura, air mancur (depan = +z)
    const KRIM = '#f6f1e7', NAVY = '#1f3b73', EMAS = '#d9aa2b', PUTIH = '#ffffff', o = -2;
    v.box(0, 0, 0, 72, 0.1, 56, '#e7e1d2');
    for (let z = 6; z < 26; z += 2) v.box(0, 0.1, z + o, 6, 0.04, 1.8, '#cfc6b2');
    v.box(0, 0, -16 + o, 46, 1.2, 11, '#c9b99a').box(0, 1.2, -16 + o, 44, 11, 10, KRIM);
    for (const y of [4.6, 8.4, 12.2]) v.box(0, y, -16 + o, 44.6, 0.45, 10.6, NAVY);
    v.box(0, 12.6, -16 + o, 45.4, 0.8, 11.4, EMAS);
    for (const fy of [1.9, 5.6, 9.4]) for (let x = -20; x <= 20; x += 2.6) if (Math.abs(x) > 8) v.box(x, fy, -10.94 + o, 1.5, 2.2, 0.12, 'win');
    for (const sx of [-1, 1]) {
      v.box(sx * 27, 0, -6 + o, 11, 1, 24, '#c9b99a').box(sx * 27, 1, -6 + o, 10, 8.4, 23, KRIM);
      for (const y of [4.6, 8.4]) v.box(sx * 27, y, -6 + o, 10.6, 0.4, 23.6, NAVY);
      v.box(sx * 27, 9.4, -6 + o, 10.8, 0.6, 23.8, EMAS);
      for (const fy of [1.9, 5.6]) for (let z = -15; z <= 4; z += 2.6) v.box(sx * 21.94, fy, z + o, 0.12, 2.2, 1.5, 'win');
      for (const fy of [1.9, 5.6]) for (let x = -3; x <= 3; x += 2.6) v.box(sx * 27 + x, fy, 5.56 + o, 1.5, 2.2, 0.12, 'win');
    }
    for (let k = 0; k < 4; k++) v.box(0, k * 0.3, -7.2 - k * 0.35 + o, 18 - k * 0.6, 0.3, 2.2, '#e9e2d2');
    for (let x = -7.5; x <= 7.5; x += 3) v.box(x, 1.2, -9.4 + o, 1, 9.2, 1, PUTIH).box(x, 1.2, -9.4 + o, 1.3, 0.5, 1.3, '#e9e2d2').box(x, 9.9, -9.4 + o, 1.3, 0.5, 1.3, '#e9e2d2');
    v.box(0, 10.4, -10.4 + o, 19, 1.4, 3.6, PUTIH).box(0, 11.8, -10.4 + o, 15, 0.9, 3.2, PUTIH).box(0, 12.7, -10.4 + o, 10, 0.7, 2.8, PUTIH).box(0, 10.4, -8.56 + o, 19.2, 0.25, 0.1, EMAS);
    v.box(0, 12.6, -16 + o, 8, 9, 8, KRIM).box(0, 21.6, -16 + o, 8.8, 0.6, 8.8, EMAS).box(0, 22.2, -16 + o, 6, 2.6, 6, KRIM);
    v.bola(0, 24.4, -16 + o, 6.4, 6, 6.4, EMAS).box(0, 29.8, -16 + o, 0.25, 3.2, 0.25, EMAS).bola(0, 32.8, -16 + o, 0.7, 0.7, 0.7, EMAS);
    for (const sx of [-1, 1]) {
      v.box(sx * 5, 0, 25 + o, 2.2, 7.5, 2.2, NAVY).box(sx * 5, 7.5, 25 + o, 2.8, 0.6, 2.8, EMAS).bola(sx * 5, 8.1, 25 + o, 1.4, 1.4, 1.4, EMAS);
      v.box(sx * 20.5, 0, 25.6 + o, 29, 1.3, 0.6, PUTIH); for (let x = 7; x <= 34; x += 3) v.box(sx * x, 0, 25.6 + o, 0.5, 2.3, 0.7, EMAS);
    }
    v.box(0, 7.0, 25 + o, 12.4, 1.6, 1.4, NAVY).box(0, 8.6, 25 + o, 9, 0.4, 1.2, EMAS);
    v.box(0, 0.1, 0 + o, 16, 0.06, 10, '#5d9e4a').box(0, 0.12, 0 + o, 0.15, 0.03, 10, '#ffffff');   // lapangan upacara
    v.bola(0, 0.1, 14 + o, 7, 1.2, 7, '#e9e2d2').bola(0, 0.6, 14 + o, 6, 0.5, 6, '#5fb6d9').box(0, 0.6, 14 + o, 1, 2.2, 1, PUTIH).bola(0, 2.8, 14 + o, 2.4, 0.8, 2.4, '#e9e2d2').bola(0, 3.3, 14 + o, 1.4, 1.6, 1.4, '#9fd8ee');
    for (const sx of [-1, 1]) for (let z = 4; z <= 22; z += 4.5) { v.box(sx * 5, 0.1, z + o, 0.45, 6.5, 0.45, '#8a6a46'); v.bola(sx * 5, 6.2, z + o, 3.6, 1.4, 3.6, '#2f7a3a').bola(sx * 5, 6.8, z + o, 2.2, 1.3, 2.2, '#3f8f45'); }
    v.box(10, 0.1, 14 + o, 0.25, 13, 0.25, '#dddddd').box(11.2, 11.6, 14 + o, 2.2, 0.7, 0.06, '#e63946').box(11.2, 10.9, 14 + o, 2.2, 0.7, 0.06, PUTIH);
    for (const sx of [-1, 1]) for (let z = 2; z <= 22; z += 6.5) v.box(sx * 9, 0.1, z + o, 0.2, 4, 0.2, '#333').box(sx * 9, 4.1, z + o, 0.6, 0.4, 0.6, 'lamp');
    const nama = (b.nama || 'SEKOLAH ELITE').toUpperCase();
    const s1 = signMesh(nama, 14, 1.6, NAVY, '#f5c518'); s1.position.set(0, 11.1, -8.5 + o); ex.push(s1);
    const s2 = signMesh(nama, 10.8, 1.25, NAVY, '#f5c518'); s2.position.set(0, 7.8, 25.75 + o); ex.push(s2);
    const s3 = signMesh(nama, 10.8, 1.25, NAVY, '#f5c518'); s3.position.set(0, 7.8, 24.25 + o); s3.rotation.y = Math.PI; ex.push(s3);
    const jam = signMesh('🕒', 3.4, 3.4, '#fffaf0', NAVY); jam.position.set(0, 18.2, -11.95 + o); ex.push(jam);
  } },
  museum: { label: 'Penerbit Benang Merah', w: 60, d: 50, build(v, b, ex) {   // Gedung Penerbit Benang Merah (mitra pertama): tumpukan buku raksasa + gulungan benang merah, galeri karya, tugu Buku Puisi Netizen (depan = +z)
    const KRIM = '#efe6d6', HITAM = '#1d1d1d', MERAH = '#c8321f', MUSTARD = '#e8b84a', SAGE = '#8a9e7e', TEAL = '#1f5a4e';
    v.box(0, 0, 0, 60, 0.1, 50, '#e6dccb');
    v.box(0, 0.1, 12, 4.2, 0.04, 24, '#d8cbb4');                                        // jalan setapak
    // gedung = tumpukan buku raksasa (sampul + halaman krem bergaris)
    const buku = [[TEAL, 34, 18, 0, 0], [KRIM, 32, 17, 0.8, -0.4], [MUSTARD, 33, 17.4, -0.6, 0.2], [MERAH, 31, 16.4, 0.5, -0.3]];
    let y = 0.1;
    for (const [c, w, d, dx, dz] of buku) {
      const h = 3.6;
      v.box(dx, y, -13 + dz, w, h, d, c);                                                  // sampul buku
      v.box(dx - 0.6, y + 0.35, -13 + dz + 0.3, w - 0.4, h - 0.7, d, '#f7f0e2');          // halaman (sisi depan)
      for (let k = 1; k < 4; k++) v.box(dx - 0.6, y + 0.35 + k * 0.72, -13 + dz + d / 2 + 0.31, w - 0.6, 0.05, 0.03, '#cbbfa8');
      y += h;
    }
    for (const x of [-11, -3.5, 3.5, 11]) v.box(x, 0.1 + 3.6 * 1 + 1.2, -4.6, 2.2, 1.4, 0.12, 'win');
    v.box(0, 0.1, -4.2, 4.4, 3.2, 0.3, HITAM).box(0, 3.3, -3.8, 6.4, 0.35, 1.4, MUSTARD);   // pintu + kanopi
    v.box(0, 0.1, -3.2, 7, 0.3, 1.8, '#d8cbb4');
    // gulungan benang merah raksasa nang puncak
    v.bola(0, y, -13, 11, 10, 11, MERAH);
    // sayap sage (buku sing diselehno)
    for (const sx of [-1, 1]) v.box(sx * 24, 0.1, -14, 11, 5, 17, SAGE).box(sx * 24, 0.6, -5.4, 10.4, 3.8, 0.12, '#f7f0e2').box(sx * 24, 5.1, -14, 11.4, 0.5, 17.4, TEAL);
    // tugu Buku Puisi Netizen
    v.box(-13, 0.1, 17, 3.4, 0.7, 3.4, '#d8cbb4').box(-13, 0.8, 17, 1.6, 4.6, 1.6, KRIM).box(-13, 5.4, 17, 2.4, 0.4, 2.4, MUSTARD);
    for (const sx of [-1, 1]) for (let z = 6; z <= 22; z += 5.3) v.box(sx * 4.2, 0.1, z, 0.2, 4.2, 0.2, HITAM).box(sx * 4.2, 4.3, z, 0.7, 0.5, 0.7, 'lamp');
    for (let x = -28; x <= 28; x += 3.5) if (Math.abs(x) > 4) v.bola(x, 0.1, 24, 2.6, 1.3, 1.4, '#6f8a5e');
    for (const sx of [-1, 1]) v.box(sx * 13, 0.1, 9, 3, 0.5, 0.9, '#7a5a3a').box(sx * 13, 0.6, 8.7, 3, 0.7, 0.15, '#7a5a3a');
    // garis gulungan benang + benang sing njuntai teko gulungan nganti plaza (melewati tugu)
    const mBenang = new THREE.MeshStandardMaterial({ color: '#a82614', roughness: 0.6 });
    for (let k = 0; k < 7; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(5.45, 0.08, 6, 48), mBenang); t.position.set(0, y + 5, -13); t.rotation.set(k * 0.45, k * 0.8, k * 0.3); t.scale.set(1, 0.92, 1); ex.push(t); }
    const jalur = new THREE.CatmullRomCurve3([[5, y + 4, -9], [9, y - 2, -5], [12, 6, -3.6], [14, 1.2, 2], [11, 0.25, 9], [3, 0.25, 13], [-6, 0.25, 15], [-11, 0.25, 19], [-14.5, 0.25, 21], [-16, 0.25, 18]].map(p => new THREE.Vector3(...p)));
    const tali = new THREE.Mesh(new THREE.TubeGeometry(jalur, 120, 0.14, 8, false), new THREE.MeshStandardMaterial({ color: MERAH, roughness: 0.55 })); ex.push(tali);
    // buku terbuka nang puncak tugu
    const putihM = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.8 }), sampul = new THREE.MeshStandardMaterial({ color: MERAH, roughness: 0.6 });
    for (const s of [-1, 1]) { const hal = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 2.1), putihM); hal.position.set(-13 + s * 0.78, 6.05, 17); hal.rotation.z = -s * 0.22; ex.push(hal);
      const cv = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 2.2), sampul); cv.position.set(-13 + s * 0.8, 5.98, 17); cv.rotation.z = -s * 0.22; ex.push(cv); }
    // papan logo asli (bingkai hitam) nang ngarep gedung + papan jeneng
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(12, 8.53), new THREE.MeshBasicMaterial({ map: (() => { const t = new THREE.TextureLoader().load('aset/benang-merah/logo-papan.jpg'); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
    logo.position.set(13.5, 6.4, 15.06); ex.push(logo);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(12.6, 9.1, 0.3), new THREE.MeshStandardMaterial({ color: HITAM })); fr.position.set(13.5, 6.4, 14.85); ex.push(fr);
    for (const x of [9, 18]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2, 0.35), new THREE.MeshStandardMaterial({ color: HITAM })); k.position.set(x, 1, 14.8); ex.push(k); }
    const s1 = signMesh((b.nama || 'PENERBIT BENANG MERAH').toUpperCase(), 14, 1.5, KRIM, HITAM); s1.position.set(0, 4.4, -3.06); ex.push(s1);
    const s2 = signMesh('MITRA PERTAMA SIDOARJOVERSE', 9, 0.8, MERAH, KRIM); s2.position.set(0, 0.6 + 3.6 * 3 + 1.8, -13 + 8.4 + 0.02); ex.push(s2);
    const s3 = signMesh('📖 BUKU PUISI NETIZEN', 3.4, 0.6, HITAM, MUSTARD); s3.position.set(-13, 0.45, 18.72); ex.push(s3);
    // maskot Utas & Sulam nyambut nang ngarep lawang
    const u = makeUtas(); u.position.set(-2.6, 0.1, -1.2); u.rotation.y = 0.15; u.scale.setScalar(1.15); ex.push(u);
    const sl = makeSulam(); sl.position.set(2.6, 0.1, -1.2); sl.rotation.y = -0.15; sl.scale.setScalar(1.15); ex.push(sl);
  } },
  pembangun: { label: 'Kantor Pembangun Kota', w: 30, d: 26, build(v, b, ex) {   // studio sing mbangun SidoarjoVerse: gedung kaca 2 lantai, crane proyek, perancah, papan cetak biru, NPC Cak Deny (depan = +z)
    const PUTIH = '#f4f6f8', ABU = '#2f3a44', TEAL = '#0f4c5c', OREN = '#f28c28', KUNING = '#ffc93c', BIRU = '#1d4e89';
    v.box(0, 0, 0, 30, 0.3, 26, '#dcd8cf');   // lemah diangkat ben pematang sawah ora nembus
    v.box(0, 0.3, 9, 5, 0.04, 8, '#c9c3b6');                                             // jalan masuk
    // gedung utama 2 lantai: kaca ngarep + pigura putih
    v.box(-2, 0.3, -5, 18, 8, 10, PUTIH).box(-2, 8.1, -5, 18.6, 0.5, 10.6, ABU).box(-2, 4.05, -5, 18.4, 0.3, 10.4, TEAL);
    for (const y of [0.6, 4.6]) for (let x = -9.4; x <= 5.4; x += 2.1) v.box(x, y, 0.02, 1.8, 3.1, 0.1, 'win');
    v.box(-2, 0.3, 0.1, 2.4, 3.2, 0.12, ABU).box(-2, 3.4, 0.9, 5, 0.25, 1.8, OREN);   // lawang + kanopi oren
    // sayap sing sik dibangun (perancah) = kota terus dibangun
    v.box(10, 0.3, -6, 7, 5, 8, '#c9c3b6');
    for (const x of [6.6, 10, 13.4]) for (const z of [-1.6, -10.4]) v.box(x, 0.3, z, 0.18, 9, 0.18, KUNING);
    for (const y of [3, 6, 9]) { v.box(10, y, -1.6, 7, 0.14, 0.14, KUNING).box(10, y, -10.4, 7, 0.14, 0.14, KUNING); v.box(10, y - 0.1, -1.4, 7, 0.08, 0.9, '#a07a4a'); }
    for (let k = 0; k < 4; k++) v.box(8.4 + k * 1.1, 5.1 + (k % 2) * 0.5, -6, 1, 0.5, 2, '#b5553a');   // tumpukan bata
    // crane proyek
    const cx = 13, cz = -12;
    v.box(cx, 0.3, cz, 2.2, 0.6, 2.2, ABU);
    for (let y = 0.7; y < 20; y += 1.6) v.box(cx, y, cz, 1.1, 1.5, 1.1, KUNING).box(cx, y + 1.5, cz, 1.2, 0.1, 1.2, '#d9a520');
    v.box(cx, 20.4, cz, 1.6, 1.6, 1.6, KUNING).box(cx - 8, 21.6, cz, 22, 0.7, 0.8, KUNING).box(cx + 4.5, 20.6, cz, 2.6, 1.2, 1.4, ABU);
    v.box(cx, 22.2, cz, 0.3, 2.4, 0.3, KUNING);
    v.box(cx - 15, 12.4, cz, 0.06, 9, 0.06, '#333').box(cx - 15, 11.2, cz, 2.4, 1.2, 1.2, '#b5553a');   // tali + bata sing digantung
    // papan cetak biru (blueprint) kota
    v.box(-12.5, 0.3, 6, 0.25, 3, 0.25, ABU).box(-6.5, 0.3, 6, 0.25, 3, 0.25, ABU);
    const bp = document.createElement('canvas'); bp.width = 512; bp.height = 300; const g = bp.getContext('2d');
    g.fillStyle = BIRU; g.fillRect(0, 0, 512, 300); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1;
    for (let i = 0; i < 512; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 300); g.stroke(); } for (let i = 0; i < 300; i += 24) { g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(40, 60, 120, 80); g.strokeRect(200, 40, 90, 140); g.strokeRect(330, 90, 140, 70); g.beginPath(); g.moveTo(20, 220); g.lineTo(490, 220); g.moveTo(250, 200); g.lineTo(250, 290); g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('RENCANA KOTA SIDOARJOVERSE', 256, 268);
    const tx = new THREE.CanvasTexture(bp); tx.colorSpace = THREE.SRGBColorSpace;
    const papan = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.9), new THREE.MeshBasicMaterial({ map: tx })); papan.position.set(-9.5, 4.4, 6.14); ex.push(papan);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(7, 4.3, 0.2), new THREE.MeshStandardMaterial({ color: ABU })); fr.position.set(-9.5, 4.4, 6); ex.push(fr);
    // lampu taman + tanduran
    for (const sx of [-1, 1]) for (const z of [4, 11]) v.box(sx * 3.4, 0.3, z, 0.18, 3.4, 0.18, ABU).box(sx * 3.4, 3.5, z, 0.5, 0.4, 0.5, 'lamp');
    for (let x = -14; x <= 14; x += 3) if (Math.abs(x) > 4) v.bola(x, 0.3, 12, 2.2, 1.2, 1.2, '#5f8f4a');
    // papan jeneng
    const s1 = signMesh((b.nama || 'KANTOR PEMBANGUN KOTA').toUpperCase(), 14, 1.5, TEAL, '#ffffff'); s1.position.set(-2, 6.4, 0.14); ex.push(s1);
    const s2 = signMesh('🏗️ DIBANGUN DENING @denypm.id', 9, 1.1, OREN, '#ffffff'); s2.position.set(-2, 9.1, -0.1); ex.push(s2);
    // NPC Cak Deny (sing mbangun kota) nyambut nang ngarep lawang
    const deny = makeChar({ kulit: '#e0ac69', baju: '#0f4c5c', celana: '#2b2d42', rambut: '#1a1a1a' }, { helm: OREN, kaos: '#f6f4ef' });
    deny.position.set(1.6, 0.3, 4.6); deny.rotation.y = -0.25; deny.scale.setScalar(1.4); ex.push(deny);
    const lb = textSprite('👷 Cak Deny · @denypm.id', { bg: 'rgba(242,140,40,.95)', fg: '#fff', size: 1.0 }); lb.position.set(1.6, 3.9, 4.6); ex.push(lb);
  } },
  alunalunsda: { label: 'Alun-alun Sidoarjo (megah)', w: 70, d: 60, build(v, b, ex, r) {   // alun-alun megah: Monumen Jayandaru (udang + bandeng), Masjid Agung, Pendopo, beringin kembar, air mancur, PKL, huruf landmark (depan = +z)
    const PAV = '#ddd5c4', PUTIH = '#f6f2e8', EMAS = '#d9aa2b', IJO = '#2f8a4a', KAYU = '#7a4f2a', Y = 0.3;
    v.box(0, 0, 0, 70, Y, 60, PAV);
    // lapangan tengah + jogging track + pagar besi cendhek
    const LX = 4, LZ = 2, LW = 40, LD = 30;
    v.box(LX, Y, LZ, LW + 5, 0.04, LD + 5, '#c0533a');                                     // jogging track abang
    v.box(LX, Y + 0.04, LZ, LW, 0.06, LD, '#6fb35a');                                       // suket
    for (let x = -LW / 2 + 2; x < LW / 2; x += 4) for (let z = -LD / 2 + 2; z < LD / 2; z += 4) if ((x + z) % 8 === 0) v.box(LX + x, Y + 0.1, LZ + z, 3.6, 0.005, 3.6, '#79bd63');   // belang suket dipotong
    v.box(LX, Y + 0.1, LZ, 2.4, 0.02, LD, PAV).box(LX, Y + 0.1, LZ, LW, 0.02, 2.4, PAV);   // dalan salib
    for (const [sx, sz, w, d] of [[0, -1, LW, 0.12], [0, 1, LW, 0.12], [-1, 0, 0.12, LD], [1, 0, 0.12, LD]]) {
      const px = LX + sx * LW / 2, pz = LZ + sz * LD / 2;
      if (w > 1) { v.box(px - LW / 4 - 0.8, Y + 0.55, pz, LW / 2 - 2.6, 0.08, 0.08, '#2b2b2b').box(px + LW / 4 + 0.8, Y + 0.55, pz, LW / 2 - 2.6, 0.08, 0.08, '#2b2b2b'); for (let x = -LW / 2; x <= LW / 2; x += 2) if (Math.abs(x) > 1.6) v.box(LX + x, Y, pz, 0.08, 0.6, 0.08, '#2b2b2b'); }
      else { v.box(px, Y + 0.55, pz - LD / 4 - 0.8, 0.08, 0.08, LD / 2 - 2.6, '#2b2b2b').box(px, Y + 0.55, pz + LD / 4 + 0.8, 0.08, 0.08, LD / 2 - 2.6, '#2b2b2b'); for (let z = -LD / 2; z <= LD / 2; z += 2) if (Math.abs(z) > 1.6) v.box(px, Y, LZ + z, 0.08, 0.6, 0.08, '#2b2b2b'); }
    }
    // MONUMEN JAYANDARU: undhak-undhakan, kolam, tugu putih dhuwur, patung udang + bandeng nang pucuk
    const MX = LX, MZ = LZ - 3;
    v.bola(MX, Y, MZ, 11, 0.5, 11, '#e9e2d2').bola(MX, Y + 0.3, MZ, 10, 0.32, 10, 'water');
    v.box(MX, Y, MZ, 7, 0.8, 7, '#e9e2d2').box(MX, Y + 0.8, MZ, 5.4, 0.8, 5.4, PUTIH).box(MX, Y + 1.6, MZ, 4, 0.8, 4, '#e9e2d2');
    v.box(MX, Y + 2.4, MZ, 2.4, 1.6, 2.4, PUTIH).box(MX, Y + 4, MZ, 2.7, 0.3, 2.7, EMAS);
    for (let k = 0; k < 6; k++) v.box(MX, Y + 4.3 + k * 2, MZ, 1.7 - k * 0.12, 2, 1.7 - k * 0.12, k % 2 ? '#efe9dc' : PUTIH);
    v.box(MX, Y + 16.3, MZ, 1.6, 0.35, 1.6, EMAS);
    const pucuk = Y + 16.6;
    const mPerak = new THREE.MeshStandardMaterial({ color: '#c7d3de', metalness: 0.55, roughness: 0.3 }), mSirip = new THREE.MeshStandardMaterial({ color: '#8fa3b5', metalness: 0.5, roughness: 0.35 });
    const mUdang = new THREE.MeshStandardMaterial({ color: '#ef7d3c', roughness: 0.45 }), mUdang2 = new THREE.MeshStandardMaterial({ color: '#d9622a', roughness: 0.45 });
    // bandeng: awak dawa ngadeg miring, buntut cabang
    const bd = new THREE.Group(); bd.position.set(MX - 0.5, pucuk + 2.6, MZ); bd.rotation.z = 0.35; ex.push(bd);
    const awak = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mPerak); awak.scale.set(0.75, 2.9, 0.45); bd.add(awak);
    const ndas = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 16), mPerak); ndas.position.y = 3.1; ndas.scale.z = 0.7; bd.add(ndas);
    for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 4), mSirip); t.position.set(s * 0.45, -3.1, 0); t.rotation.z = Math.PI + s * 0.5; t.scale.z = 0.25; bd.add(t);
      const sr = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1, 4), mSirip); sr.position.set(s * 0.7, 0.6, 0); sr.rotation.z = -s * 1.9; sr.scale.z = 0.2; bd.add(sr); }
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: '#111' })); m.position.set(0.15, 2.9, s * 0.38); bd.add(m); }
    // udang: ruas-ruas mlengkung ngubengi bandeng, buntut kipas, sungut dawa
    const ud = new THREE.Group(); ud.position.set(MX + 0.6, pucuk + 2.4, MZ); ex.push(ud);
    for (let k = 0; k < 10; k++) {
      const a = -1.2 + k * 0.3, rr = 1.9, sc = 0.78 - k * 0.045;
      const seg = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), k % 2 ? mUdang : mUdang2);
      seg.position.set(Math.cos(a) * rr * 0.7, Math.sin(a) * rr * 1.3, 0.5); seg.scale.set(sc, sc * 0.75, sc * 0.9); ud.add(seg);
      if (k === 9) { for (const s of [-1, 0, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 3), mUdang); f.position.set(seg.position.x - 0.2 + s * 0.25, seg.position.y + 0.6, 0.5); f.rotation.z = s * 0.4; f.scale.z = 0.3; ud.add(f); } }
      if (k < 7 && k % 2 === 0) for (const s of [-1, 1]) { const kk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.8), mUdang2); kk.position.set(seg.position.x - 0.4, seg.position.y - 0.2, 0.5 + s * 0.35); kk.rotation.z = 0.9; ud.add(kk); }
    }
    { const ndasU = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 12), mUdang); ndasU.position.set(Math.cos(-1.2) * 1.33 + 0.3, Math.sin(-1.2) * 2.47 - 0.5, 0.5); ndasU.rotation.z = 2.4; ud.add(ndasU);
      for (const s of [-1, 1]) { const sg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 4.2), mUdang2); sg.position.set(ndasU.position.x + 1.2, ndasU.position.y - 0.6, 0.5 + s * 0.3); sg.rotation.z = 1.9 + s * 0.15; ud.add(sg); } }
    // prasasti nang ngarep monumen
    v.box(MX, Y, MZ + 6.2, 3.4, 1.3, 0.6, '#5a5550');
    const pr = signMesh('MONUMEN JAYANDARU', 3.1, 0.55, '#5a5550', '#f5d76e'); pr.position.set(MX, Y + 0.95, MZ + 6.51); ex.push(pr);
    const pr2 = signMesh('Udang & Bandeng · Kota Delta', 3.1, 0.4, '#5a5550', '#ffffff'); pr2.position.set(MX, Y + 0.45, MZ + 6.51); ex.push(pr2);
    // beringin kembar + air mancur nang ngarep
    for (const sx of [-1, 1]) {
      const bx = LX + sx * 9, bz = LZ + 9;
      v.bola(bx, Y, bz, 3, 0.4, 3, '#cfc6b2').box(bx, Y, bz, 1.3, 4.5, 1.3, '#5d4128');
      for (let k = 0; k < 7; k++) { const a = k * 0.9; v.box(bx + Math.cos(a) * 2.6, Y, bz + Math.sin(a) * 2.6, 0.12, 4.2, 0.12, '#6b4a2a'); }
      v.bola(bx, Y + 4, bz, 9, 3.2, 9, '#256b2e').bola(bx, Y + 5.8, bz, 7, 2.8, 7, '#2f7d36').bola(bx, Y + 7.6, bz, 4.6, 2.2, 4.6, '#3a8f3d');
    }
    v.bola(LX, Y + 0.1, LZ + 12, 6, 0.6, 6, '#e9e2d2').bola(LX, Y + 0.5, LZ + 12, 5, 0.3, 5, 'water').box(LX, Y + 0.5, LZ + 12, 0.6, 1.6, 0.6, PUTIH).bola(LX, Y + 2.1, LZ + 12, 2, 0.5, 2, '#e9e2d2').bola(LX, Y + 2.5, LZ + 12, 1.1, 1.4, 1.1, '#bfe6f5');
    // MASJID AGUNG (sisih kulon): bangunan putih, kubah ijo-emas, menara
    const QX = -27, QZ = 0;
    v.box(QX, Y, QZ, 13, 0.6, 18, '#e9e2d2').box(QX, Y + 0.6, QZ, 11, 6, 15, PUTIH).box(QX, Y + 6.6, QZ, 11.6, 0.5, 15.6, IJO);
    for (const z of [-5, -1.7, 1.7, 5]) for (const sx of [-1, 1]) v.box(QX + sx * 5.53, Y + 2, QZ + z, 0.1, 2.8, 1.6, 'win');
    for (const x of [-3, 0, 3]) v.box(QX + x, Y + 0.6, QZ + 7.53, 1.8, 3.6, 0.1, x ? 'win' : '#4a3a22');
    v.box(QX, Y + 7.1, QZ, 6, 1, 6, PUTIH).bola(QX, Y + 8.1, QZ, 6.2, 6.4, 6.2, IJO).box(QX, Y + 11.2, QZ, 0.18, 1.6, 0.18, EMAS).bola(QX, Y + 12.8, QZ, 0.6, 0.6, 0.6, EMAS);
    for (const [x, z] of [[-4.5, -6.2], [4.5, -6.2], [-4.5, 6.2], [4.5, 6.2]]) v.bola(QX + x, Y + 7.1, QZ + z, 2, 2.2, 2, IJO);
    v.box(QX + 3, Y, QZ - 11, 2.4, 2, 2.4, '#e9e2d2');
    for (let k = 0; k < 5; k++) v.box(QX + 3, Y + 2 + k * 3.6, QZ - 11, 1.8 - k * 0.1, 3.4, 1.8 - k * 0.1, k % 2 ? '#efe9dc' : PUTIH).box(QX + 3, Y + 5.4 + k * 3.6, QZ - 11, 2.2 - k * 0.1, 0.2, 2.2 - k * 0.1, IJO);
    v.bola(QX + 3, Y + 20, QZ - 11, 1.8, 2.2, 1.8, IJO).box(QX + 3, Y + 22, QZ - 11, 0.12, 1.4, 0.12, EMAS);
    const sm = signMesh('MASJID AGUNG', 6, 0.8, IJO, '#ffffff'); sm.position.set(QX, Y + 4.8, QZ + 7.6); ex.push(sm);
    // PENDOPO DELTA WIBAWA (sisih lor): saka kayu + atap joglo susun
    const PX = LX, PZ = -23;
    v.box(PX, Y, PZ, 20, 0.8, 10, '#d8cbb4');
    for (let x = -8.4; x <= 8.4; x += 2.8) for (const z of [-3.6, 3.6]) v.box(PX + x, Y + 0.8, PZ + z, 0.45, 4, 0.45, KAYU);
    for (const x of [-1.6, 1.6]) for (const z of [-1.4, 1.4]) v.box(PX + x, Y + 0.8, PZ + z, 0.6, 6, 0.6, KAYU);
    v.box(PX, Y + 4.8, PZ, 21, 0.4, 11, '#6e3b20').box(PX, Y + 5.2, PZ, 17, 0.9, 8.6, '#8a4a2a').box(PX, Y + 6.1, PZ, 12, 1, 6.4, '#9a5530').box(PX, Y + 7.1, PZ, 7, 1.3, 4.4, '#8a4a2a').box(PX, Y + 8.4, PZ, 3, 0.4, 2, '#6e3b20');
    const sp = signMesh('PENDOPO DELTA WIBAWA', 7, 0.8, '#6e3b20', '#f5d76e'); sp.position.set(PX, Y + 4.4, PZ + 5.56); ex.push(sp);
    // dolanan bocah (sisih wetan)
    const DX = 30, DZ = 0;
    v.box(DX, Y, DZ, 8, 0.05, 12, '#e8c26a');
    v.box(DX - 1.5, Y, DZ - 3, 0.15, 3, 0.15, '#e63946').box(DX + 1.5, Y, DZ - 3, 0.15, 3, 0.15, '#e63946').box(DX, Y + 3, DZ - 3, 3.3, 0.15, 0.15, '#e63946');
    for (const x of [-0.7, 0.7]) v.box(DX + x, Y + 0.7, DZ - 3, 0.6, 0.08, 0.4, '#2a9d8f');
    v.box(DX, Y, DZ + 2.5, 1.6, 2.4, 1.6, '#3a86ff').box(DX, Y + 0.9, DZ + 4.3, 1, 0.15, 2.8, '#ffd166');
    // PKL: gerobak + payung warna-warni nang ngarep
    const PAYUNG = ['#e63946', '#2a9d8f', '#f4a261', '#3a86ff', '#ffd166', '#8338ec'];
    for (let k = 0; k < 7; k++) { const x = -12 + k * 5.2, z = 25;
      v.box(x, Y, z, 2.2, 1.1, 1.1, ['#f4ecd8', '#ffd166', '#a8dadc'][k % 3]).box(x, Y + 1.1, z, 2.3, 0.08, 1.2, '#6b4a2a');
      for (const s of [-1, 1]) v.bola(x + s * 0.8, Y, z + 0.6, 0.5, 0.5, 0.15, '#333');
      v.box(x + 1.3, Y, z - 0.9, 0.08, 2.6, 0.08, '#555').bola(x + 1.3, Y + 2.5, z - 0.9, 3, 0.7, 3, PAYUNG[k % 6]);
      for (const s of [-1, 1]) v.box(x + s * 1.6, Y, z + 1.9, 0.6, 0.5, 0.6, '#c44536'); }
    // huruf landmark "ALUN-ALUN SIDOARJO"
    v.box(LX, Y, 20.5, 20, 0.6, 1.6, '#4a4a4a');
    const hr = signMesh('ALUN-ALUN SIDOARJO', 19, 2.2, '#ffffff', '#e63946'); hr.position.set(LX, Y + 1.9, 21.1); ex.push(hr);
    const hr2 = signMesh('ALUN-ALUN SIDOARJO', 19, 2.2, '#ffffff', '#e63946'); hr2.position.set(LX, Y + 1.9, 19.9); hr2.rotation.y = Math.PI; ex.push(hr2);
    // prasasti donatur misterius
    v.box(LX + 15, Y, 20.5, 4.4, 2.4, 0.5, '#2b2b2b');
    const dn = signMesh('❓ Rp1.000.000.000 · AKUN MISTERIUS', 4.1, 0.9, '#2b2b2b', '#f5d76e'); dn.position.set(LX + 15, Y + 1.6, 20.77); ex.push(dn);
    const dn2 = signMesh('Matur nuwun, sopo ae sampeyan 🙏', 4.1, 0.6, '#2b2b2b', '#ffffff'); dn2.position.set(LX + 15, Y + 0.7, 20.77); ex.push(dn2);
    // lampu hias, bangku, wit peneduh nang pinggir
    for (let x = -18; x <= 26; x += 6) for (const z of [LZ - LD / 2 - 3.5, LZ + LD / 2 + 3.5]) v.box(LX + x - 4, Y, z, 0.16, 3.6, 0.16, '#2b2b2b').bola(LX + x - 4, Y + 3.7, z, 0.6, 0.6, 0.6, 'lamp');
    for (let z = -12; z <= 16; z += 7) for (const x of [LX - LW / 2 - 3.5, LX + LW / 2 + 3.5]) v.box(x, Y, z, 0.16, 3.6, 0.16, '#2b2b2b').bola(x, Y + 3.7, z, 0.6, 0.6, 0.6, 'lamp');
    for (let x = -10; x <= 18; x += 7) for (const z of [LZ + LD / 2 + 4.8]) v.box(LX + x - 4, Y, z, 2, 0.45, 0.6, '#8a5a32').box(LX + x - 4, Y + 0.45, z + 0.25, 2, 0.5, 0.1, '#8a5a32');
    for (let x = -33; x <= 33; x += 5.5) for (const z of [-28.5, 28.5]) if (!(z > 0 && Math.abs(x - LX) < 6)) { v.box(x, Y, z, 0.35, 2.4, 0.35, '#6b4a2a'); v.bola(x, Y + 2.2, z, 2.6, 2.4, 2.6, r() < 0.5 ? '#3f8f45' : '#2f7a3a'); }
    for (let z = -22; z <= 22; z += 5.5) { v.box(33.5, Y, z, 0.35, 2.4, 0.35, '#6b4a2a'); v.bola(33.5, Y + 2.2, z, 2.6, 2.4, 2.6, '#3f8f45'); }
  } },
  stadion: { label: 'Stadion / GOR Delta', w: 60, d: 40, build(v, b, ex) {   // stadion: lapangan bal, track abang, tribun 4 sisi (kursi biru-ijo), atap tribun lor, lampu sorot 4 pojok (depan = +z)
    const Y = 0.3, BETON = '#d9d2c3', BIRU = '#1f6fb2', IJO = '#2a9d5c';
    v.box(0, 0, 0, 60, Y, 40, '#cfc6b4');
    v.box(0, Y, 0, 42, 0.04, 27, '#c0533a');                                                   // track
    v.box(0, Y + 0.04, 0, 34, 0.05, 20, '#4f9e3f');
    for (let k = 0; k < 8; k++) v.box(-14.875 + k * 4.25, Y + 0.095, 0, 2.125, 0.005, 20, '#5aae49');   // belang suket
    const L = (x, z, w, d) => v.box(x, Y + 0.1, z, w, 0.01, d, '#ffffff');
    L(0, -10, 34, 0.15); L(0, 10, 34, 0.15); L(-17, 0, 0.15, 20); L(17, 0, 0.15, 20); L(0, 0, 0.15, 20);
    for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; L(Math.cos(t) * 3, Math.sin(t) * 3, 0.5, 0.5); }
    for (const s of [-1, 1]) { L(s * 14.5, 0, 0.15, 10); L(s * 15.75, -5, 2.5, 0.15); L(s * 15.75, 5, 2.5, 0.15);
      v.box(s * 17.4, Y, 0, 0.12, 2.2, 0.12, '#fff').box(s * 17.4, Y, -2.4, 0.12, 2.2, 0.12, '#fff').box(s * 17.4, Y, 2.4, 0.12, 2.2, 0.12, '#fff').box(s * 17.4, Y + 2.2, 0, 0.12, 0.12, 4.9, '#fff').box(s * 18, Y, 0, 1.2, 0.02, 4.8, '#dddddd'); }
    // tribun dawa (lor & kidul) + tribun pojok (kulon & wetan): undhak-undhakan
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
      v.box(0, Y, s * (15 + k * 0.9), 44 - k * 0.2, 0.8 + k * 0.8, 0.9, BETON).box(0, Y + 0.8 + k * 0.8, s * (15 + k * 0.9), 43 - k * 0.2, 0.2, 0.6, k % 2 ? BIRU : IJO);
      v.box(s * (22.5 + k * 0.9), Y, 0, 0.9, 0.6 + k * 0.6, 24 - k * 0.4, BETON).box(s * (22.5 + k * 0.9), Y + 0.6 + k * 0.6, 0, 0.6, 0.18, 23 - k * 0.4, k % 2 ? IJO : BIRU);
    }
    v.box(0, Y, -20, 46, 6.2, 0.6, BETON).box(0, Y, 20, 46, 1.4, 0.6, BETON);
    // atap tribun lor (kantilever) + tiang
    v.box(0, Y + 9, -17.4, 46, 0.35, 7.2, '#e9eef2').box(0, Y + 9.35, -17.4, 46, 0.12, 7.4, '#1f6fb2');
    for (let x = -21; x <= 21; x += 7) v.box(x, Y, -20.3, 0.5, 9.3, 0.5, '#8a96a3');
    // lampu sorot 4 pojok
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 28, z = sz * 18.5;
      v.box(x, Y, z, 0.8, 18, 0.8, '#8a96a3').box(x, Y + 18, z, 3.6, 2.2, 0.5, '#555d66');
      for (const dx of [-1.1, 0, 1.1]) for (const dy of [0.5, 1.5]) v.box(x + dx, Y + 18 + dy, z - sz * 0.27, 0.8, 0.7, 0.05, 'lamp'); }
    // papan skor + gapura ngarep
    v.box(-24, Y, -17, 0.4, 7, 0.4, '#333').box(-24, Y + 7, -17, 7, 3.2, 0.5, '#1d1d1d');
    const sk = signMesh('DELTA 3 - 1 VERSE', 6.4, 1.6, '#1d1d1d', '#ffd166'); sk.position.set(-24, Y + 8.6, -16.73); ex.push(sk);
    v.box(-8, Y, 20.6, 1.4, 6, 1.4, BIRU).box(8, Y, 20.6, 1.4, 6, 1.4, BIRU).box(0, Y + 6, 20.6, 18, 1.8, 1.4, IJO);
    const nm = signMesh((b.nama || 'GELORA DELTA').toUpperCase(), 16, 1.5, IJO, '#ffffff'); nm.position.set(0, Y + 6.9, 21.32); ex.push(nm);
  } },
  stasiun: { label: 'Stasiun Kereta', w: 44, d: 18, build(v, b, ex) {   // stasiun: peron dawa nang pinggir rel (sisih -z), kanopi, gedung loket, menara jam, papan jeneng + udang & bandeng (depan = +z)
    const Y = 0.3, KRIM = '#f3ead8', IJO = '#2f7d5b', ABANG = '#b5483a', ABU = '#6b7480';
    v.box(0, 0, 0, 44, Y, 18, '#d8d1c2');
    v.box(0, Y, -7, 42, 0.7, 4, '#cfc8b8').box(0, Y + 0.7, -8.85, 42, 0.04, 0.3, '#ffd166');                 // peron + garis kuning
    for (let x = -18; x <= 18; x += 6) v.box(x, Y + 0.7, -6.4, 0.3, 4, 0.3, ABU);
    v.box(0, Y + 4.7, -7, 42.6, 0.25, 5, IJO).box(0, Y + 4.95, -7, 40, 0.5, 3.6, '#276b4d');               // kanopi
    for (let x = -16; x <= 16; x += 8) v.box(x, Y + 0.7, -6, 2, 0.45, 0.6, '#8a5a32');                     // bangku
    // gedung loket
    v.box(0, Y, 1, 26, 6, 9, KRIM).box(0, Y + 6, 1, 27, 0.5, 10, ABANG).box(0, Y + 6.5, 1, 22, 1.4, 7, '#c25a48').box(0, Y + 7.9, 1, 14, 0.9, 4, ABANG);
    for (let x = -10.5; x <= 10.5; x += 3) if (Math.abs(x) > 2.5) v.box(x, Y + 1.2, 5.53, 2, 3, 0.1, 'win');
    v.box(0, Y, 5.6, 3.4, 4, 0.2, '#4a3a22').box(0, Y + 4.2, 6.2, 8, 0.25, 2.4, IJO);                       // lawang + kanopi ngarep
    // menara jam
    v.box(-15, Y, 2, 4, 11, 4, KRIM).box(-15, Y + 11, 2, 4.6, 0.4, 4.6, ABANG).box(-15, Y + 11.4, 2, 3, 2.2, 3, ABANG).box(-15, Y + 13.6, 2, 0.2, 1.4, 0.2, '#333');
    const jam = signMesh('🕒', 2.6, 2.6, '#fffaf0', '#2b2b2b'); jam.position.set(-15, Y + 8.6, 4.02); ex.push(jam);
    // papan jeneng (ngarep & sisih peron)
    const nm = (b.nama || 'STASIUN').toUpperCase();
    const s1 = signMesh(nm, 14, 1.4, IJO, '#ffffff'); s1.position.set(0, Y + 7.2, 4.55); ex.push(s1);
    const s2 = signMesh('🦐 ' + nm + ' 🐟', 12, 1.1, '#ffffff', IJO); s2.position.set(6, Y + 3.6, -8.6); s2.rotation.y = Math.PI; ex.push(s2);
    for (const x of [-12, 12]) v.box(x, Y + 0.7, -8.3, 0.2, 3.4, 0.2, '#333');
    const s3 = signMesh(nm, 4.6, 0.7, IJO, '#ffffff'); s3.position.set(-12, Y + 3.6, -8.18); s3.rotation.y = Math.PI; ex.push(s3);
    // tugu udang + bandeng cilik nang ngarep
    v.box(9, Y, 7.5, 2.2, 1, 2.2, '#e9e2d2');
    const mU = new THREE.MeshStandardMaterial({ color: '#ef7d3c' }), mB = new THREE.MeshStandardMaterial({ color: '#c7d3de', metalness: 0.4, roughness: 0.4 });
    const bd = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mB); bd.scale.set(0.35, 1.2, 0.22); bd.position.set(8.7, Y + 2.3, 7.5); bd.rotation.z = 0.3; ex.push(bd);
    for (let k = 0; k < 6; k++) { const sg = new THREE.Mesh(new THREE.SphereGeometry(0.32 - k * 0.03, 10, 8), mU); const a = -1 + k * 0.4; sg.position.set(9.4 + Math.cos(a) * 0.5, Y + 1.8 + Math.sin(a) * 0.9 + 0.8, 7.6); ex.push(sg); }
    // parkiran + lampu
    for (let x = -20; x <= 20; x += 2.8) if (Math.abs(x) > 14) v.box(x, Y, 7, 0.08, 0.01, 3, '#ffffff');
    for (const x of [-19, -6, 6, 19]) v.box(x, Y, 8.4, 0.16, 3.6, 0.16, '#2b2b2b').box(x, Y + 3.6, 8.4, 0.5, 0.4, 0.5, 'lamp');
  } },
  festivalmitra: { label: 'Festival Mitra (18 kios)', w: 76, d: 66, build(v, b, ex, r) {   // lahan festival UMKM mitra: 18 kios, panggung, umbul-umbul, lampu tali, gapura (depan = +z)
    const Y = 0.3, KIOS = ['#e63946', '#2a9d8f', '#3a86ff', '#8338ec', '#f28c28', '#06a77d'];
    v.box(0, 0, 0, 76, Y, 66, '#e2d8c4');
    for (let x = -36; x <= 36; x += 6) v.box(x, Y, 0, 0.12, 0.01, 64, '#d3c8b2');
    // 3 baris × 6 kios
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const x = -27.5 + i * 11, z = -14 + j * 13, c = KIOS[(i + j) % 6];
      v.box(x, Y, z, 7, 2.6, 4.4, '#f4efe4').box(x, Y + 0.9, z + 2.25, 6.4, 1, 0.1, '#7a5a3a');                 // kios + meja
      v.box(x, Y + 2.6, z + 0.6, 7.6, 0.25, 5.6, c).box(x, Y + 2.85, z + 0.6, 6.6, 0.5, 4.6, c);              // atap / tenda
      for (const sx of [-3.4, 3.4]) v.box(x + sx, Y, z + 2.9, 0.15, 2.7, 0.15, '#555');
    }
    // panggung nang mburi
    v.box(0, Y, -27, 30, 1.6, 9, '#7a4a24').box(0, Y + 1.6, -30.8, 30, 6, 0.4, '#16324f').box(0, Y + 7.6, -27, 31, 0.4, 9.6, '#f28c28');
    for (const sx of [-14.6, 14.6]) v.box(sx, Y + 1.6, -23, 0.3, 6, 0.3, '#333').box(sx, Y + 1.6, -30.6, 0.3, 6, 0.3, '#333');
    for (const sx of [-12, 12]) v.box(sx, Y + 1.6, -29, 2, 3, 1.6, '#222');                                           // sound system
    const bn = signMesh('🎪 FESTIVAL MITRA SIDOARJOVERSE', 20, 2.4, '#16324f', '#ffd166'); bn.position.set(0, Y + 5.2, -30.55); ex.push(bn);
    // umbul-umbul + lampu tali
    for (let x = -36; x <= 36; x += 8) for (const z of [-32, 32]) v.box(x, Y, z, 0.15, 6, 0.15, '#ddd').box(x + 0.5, Y + 3, z, 0.9, 3, 0.05, KIOS[(x / 8 + 9) % 6 | 0]);
    for (let j = 0; j < 4; j++) for (let x = -34; x <= 34; x += 4) v.bola(x, Y + 4.2 + Math.sin(x / 7) * 0.3, -20 + j * 13, 0.35, 0.35, 0.35, 'lamp');
    // gapura ngarep
    for (const sx of [-6, 6]) v.box(sx, Y, 31, 1.4, 6, 1.4, '#f28c28');
    v.box(0, Y + 6, 31, 14, 1.8, 1.4, '#e63946');
    const gp = signMesh('FESTIVAL MITRA', 12, 1.4, '#e63946', '#ffffff'); gp.position.set(0, Y + 6.9, 31.72); ex.push(gp);
    const ps = signMesh('📩 Pengen buka kios? DM @sidoarjoverse', 9, 1, '#ffd166', '#16324f'); ps.position.set(16, Y + 1.6, 32.6); ex.push(ps);
    v.box(16, Y, 32.5, 0.2, 1.6, 0.2, '#555');
  } },
  tamanpenghargaan: { label: 'Taman Penghargaan (penyawer)', w: 80, d: 90, build(v, b, ex) {   // taman gawe tugu/wit penghargaan penyawer: suket, dalan paving, 9 kapling (3×3), gapura + papan (depan = +z)
    const Y = 0.3, PAV = '#e3dccb', SUKET = '#7cbf63';
    v.box(0, 0, 0, 80, Y, 90, PAV).box(0, Y, 0, 74, 0.05, 84, SUKET);
    v.box(0, Y + 0.05, 0, 4, 0.03, 84, PAV); for (const z of [-28, 0, 28]) v.box(0, Y + 0.05, z + 14, 74, 0.03, 3, PAV);   // dalan paving
    for (const x of [-24, 0, 24]) for (const z of [-28, 0, 28]) v.bola(x, Y + 0.05, z, 16, 0.12, 16, '#8fcd74');            // kapling (bunderan suket)
    // pager cendhek + wit pinggir
    for (const [x, z, w, d] of [[0, -45, 80, 0.4], [-40, 0, 0.4, 90], [40, 0, 0.4, 90]]) v.box(x, Y, z, w, 0.8, d, '#c9b99a');
    for (const sx of [-1, 1]) v.box(sx * 22, Y, 45, 36, 0.8, 0.4, '#c9b99a');
    for (let z = -40; z <= 40; z += 10) for (const sx of [-37, 37]) v.box(sx, Y, z, 0.4, 2.2, 0.4, '#6b4a2a').bola(sx, Y + 2, z, 3, 2.4, 3, '#3f8f45');
    for (let z = -36; z <= 36; z += 18) for (const sx of [-3, 3]) v.box(sx, Y, z, 0.16, 3.4, 0.16, '#2b2b2b').bola(sx, Y + 3.5, z, 0.6, 0.6, 0.6, 'lamp');
    // gapura ngarep + papan jeneng
    for (const sx of [-4.5, 4.5]) v.box(sx, Y, 44, 1.2, 5, 1.2, '#2f7d5b').bola(sx, Y + 5, 44, 1.2, 1, 1.2, '#d9aa2b');
    v.box(0, Y + 5, 44, 11, 1.4, 1.2, '#2f7d5b');
    const nm = signMesh('🙏 ' + (b.nama || 'TAMAN PENGHARGAAN').toUpperCase(), 10.6, 1.2, '#2f7d5b', '#ffd166'); nm.position.set(0, Y + 5.7, 44.62); ex.push(nm);
    v.box(9, Y, 46.5, 0.2, 2.2, 0.2, '#4a3420').box(15, Y, 46.5, 0.2, 2.2, 0.2, '#4a3420');
    const ps = signMesh('Sawer nang saweria.co/sidoarjoverse → jenengmu ngadeg nang kene! 💛', 7, 1.2, '#fffaf0', '#2f7d5b'); ps.position.set(12, Y + 1.7, 46.62); ex.push(ps);
  } },
  puskesmas: { label: 'Puskesmas', w: 8, d: 6, build(vb) {
    vb.box(0, 0, 0, 8, 0.12, 6, '#cfc6b4');
    vb.box(0, 0.12, -0.8, 7.2, 2.8, 3.6, '#fbfbfb');
    vb.box(0, 2.92, -0.8, 7.6, 0.35, 4, '#2a9d8f').box(0, 3.27, -0.8, 6, 0.35, 2.6, '#268c80');
    for (const x of [-2.6, -1.3, 1.3, 2.6]) vb.box(x, 1.2, 1.01, 0.9, 0.9, 0.06, 'win');
    vb.box(0, 0.12, 1.02, 1.2, 1.9, 0.06, '#9fd3c7');
    vb.box(0, 2.15, 1.04, 0.9, 0.6, 0.06, '#ffffff').box(0, 2.3, 1.08, 0.6, 0.18, 0.04, '#e63946').box(0, 2.15, 1.08, 0.18, 0.5, 0.04, '#e63946');
    vb.box(0, 0.12, 1.9, 2.8, 0.06, 1.6, '#e0dbd0');
    vb.box(-2.6, 0.12, 2.1, 2.2, 1.0, 1.1, '#ffffff').box(-2.0, 1.12, 2.1, 1.0, 0.5, 1.0, '#ffffff').box(-3.0, 0.7, 2.66, 0.5, 0.2, 0.02, '#e63946');
  } },
  tugu: { label: 'Tugu', w: 6, d: 6, build(vb) {
    vb.box(0, 0, 0, 6, 0.15, 6, '#d9cbb0').box(0, 0.15, 0, 4, 0.5, 4, '#e8e2d4').box(0, 0.65, 0, 2.8, 0.6, 2.8, '#d6cfbf').box(0, 1.25, 0, 1.6, 1.4, 1.6, '#e8e2d4');
    vb.box(0, 2.65, 0, 1.0, 6.5, 1.0, '#f5f1e6').box(0, 5.0, 0, 1.16, 0.4, 1.16, '#2a9d8f').box(0, 9.15, 0, 1.3, 0.3, 1.3, '#e6b422').box(0, 9.45, 0, 0.6, 1, 0.6, '#e6b422');
    for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) vb.box(x, 0.15, z, 0.6, 0.5, 0.6, '#5aa65a');
  } },
  lapangan: { label: 'Lapangan', w: 12, d: 8, build(vb) {
    vb.box(0, 0, 0, 12, 0.1, 8, '#5fae4f');
    vb.box(0, 0.1, 0, 11, 0.02, 0.08, '#fff').box(0, 0.1, 3.5, 11, 0.02, 0.08, '#fff').box(0, 0.1, -3.5, 11, 0.02, 0.08, '#fff');
    vb.box(-5.5, 0.1, 0, 0.08, 0.02, 7, '#fff').box(5.5, 0.1, 0, 0.08, 0.02, 7, '#fff').box(0, 0.1, 0, 0.08, 0.02, 7, '#fff');
    for (const s of [-1, 1]) { vb.box(s * 5.5, 0.1, -1, 0.12, 1.2, 0.12, '#fff').box(s * 5.5, 0.1, 1, 0.12, 1.2, 0.12, '#fff').box(s * 5.5, 1.3, 0, 0.12, 0.12, 2.12, '#fff'); }
  } },
  rumah: { label: 'Rumah', w: 4, d: 4, build(vb, b, ex, r) { rumah(vb, 0, 0, PALET_RUMAH[Math.floor(r() * PALET_RUMAH.length)], r); } },
  kantor: { label: 'Gedung', w: 8, d: 6, build(vb) {
    vb.box(0, 0, 0, 8, 0.12, 6, '#cfc6b4');
    vb.box(0, 0.12, -0.5, 6.4, 6, 4, '#e9edf2');
    for (let y = 1; y < 6; y += 1.2) for (const x of [-2.2, -0.75, 0.75, 2.2]) vb.box(x, y, 1.51, 1, 0.7, 0.06, 'win');
    vb.box(0, 6.12, -0.5, 6.8, 0.4, 4.4, '#0f4c5c');
    vb.box(0, 0.12, 1.55, 1.4, 1.6, 0.06, '#0f4c5c');
  } },
};

// ---------------------------------------------------------------- papan pengumuman
export const PAPAN_BAWAAN = {
  tampil: true, judul: 'PENGUMUMAN', x: 2.9, z: -2.9, rot: 45,
  isi: 'Selamat datang di SidoarjoVerse!\nFollow = jadi warga\nKomen like terbanyak = besok dibangun\nBikin KTP-mu di tab KTP',
};
function bungkus(ctx, teks, maks) {   // pecah teks jadi baris yang muat
  const hasil = [];
  for (const par of String(teks || '').split('\n')) {
    let baris = '';
    for (const k of par.split(' ')) { const coba = baris ? baris + ' ' + k : k; if (ctx.measureText(coba).width > maks && baris) { hasil.push(baris); baris = k; } else baris = coba; }
    hasil.push(baris);
  }
  return hasil;
}
function buatPapan(pp) {
  const g = new THREE.Group();
  const kayu = mat('#8a6440'), kayuGelap = mat('#6e4e31');
  for (const x of [-1.15, 1.15]) { const t = new THREE.Mesh(UNIT, kayuGelap); t.scale.set(0.16, 2.7, 0.16); t.position.set(x, 1.35, 0); t.castShadow = true; g.add(t); }
  const bingkai = new THREE.Mesh(UNIT, kayu); bingkai.scale.set(2.5, 1.7, 0.14); bingkai.position.set(0, 1.75, 0); bingkai.castShadow = true; g.add(bingkai);
  const atap = new THREE.Mesh(UNIT, kayuGelap); atap.scale.set(2.8, 0.14, 0.42); atap.position.set(0, 2.68, 0.04); atap.castShadow = true; g.add(atap);
  // kertas pengumuman (tekstur dari teks admin)
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 680;
  const c = cv.getContext('2d');
  c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, 1024, 680);
  c.fillStyle = '#0f4c5c'; c.fillRect(0, 0, 1024, 150);
  c.fillStyle = '#ffd166'; c.font = '900 76px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let j = String(pp.judul || 'PENGUMUMAN').toUpperCase(), fs = 76;
  while (c.measureText(j).width > 940 && fs > 30) { fs -= 4; c.font = `900 ${fs}px system-ui, sans-serif`; }
  c.fillText(j, 512, 80);
  c.fillStyle = '#16324f'; c.textAlign = 'left';
  let isi = 48; c.font = `700 ${isi}px system-ui, sans-serif`;
  let baris = bungkus(c, pp.isi, 920);
  while (baris.length * isi * 1.3 > 480 && isi > 22) { isi -= 2; c.font = `700 ${isi}px system-ui, sans-serif`; baris = bungkus(c, pp.isi, 920); }
  baris.forEach((t, i) => c.fillText(t, 52, 210 + i * isi * 1.3));
  for (const [x, y] of [[40, 175], [984, 175]]) { c.fillStyle = '#e63946'; c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fill(); }
  const kertas = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.53), new THREE.MeshStandardMaterial({ map: canvasTex(cv), roughness: 0.9 }));
  kertas.position.set(0, 1.75, 0.075); g.add(kertas);
  const belakang = kertas.clone(); belakang.rotation.y = Math.PI; belakang.position.z = -0.075; g.add(belakang);
  return g;
}

// ---------------------------------------------------------------- karakter
// ---- gaya "figur premium": kepala bulat, badan tegap bersudut bulat, kaki jenjang, wajah minimalis ekspresif, material matte
const GEO = {
  bola: new THREE.SphereGeometry(0.5, 32, 24),
  bolaKecil: new THREE.SphereGeometry(0.5, 16, 12),
  kapsul: new THREE.CapsuleGeometry(0.5, 1, 8, 16),
  tabung: new THREE.CylinderGeometry(0.5, 0.5, 1, 28),
  badan: new RoundedBoxGeometry(1, 1, 1, 5, 0.18),
};
const MATS_HALUS = new Map();
function matHalus(c) { // material matte (doff) untuk karakter
  let m = MATS_HALUS.get(c);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0 }); MATS_HALUS.set(c, m); }
  return m;
}
// Ekspresi: mata, alis, mulut (+ keringat). Nama yang hanya mengubah mulut: diam, buka, senyum, o.
export const EKSPRESI = {
  normal:  { mata: 'normal', alis: [0, 0], mulut: 'senyum' },
  senang:  { mata: 'tutup',  alis: [0.045, 0.045], mulut: 'tawa', merona: true },
  nyengir: { mata: 'normal', alis: [0.03, 0.03], mulut: 'nyengir' },
  skeptis: { mata: 'lirik',  alis: [0.08, -0.03], mulut: 'datar', miring: 0.35 },
  marah:   { mata: 'normal', alis: [-0.045, -0.045], mulut: 'cemberut', alisSudut: -0.6 },
  sedih:   { mata: 'normal', alis: [0.03, 0.03], mulut: 'cemberut', alisSudut: 0.5 },
  kaget:   { mata: 'besar',  alis: [0.085, 0.085], mulut: 'o' },
  bosan:   { mata: 'garis',  alis: [-0.01, -0.01], mulut: 'datar' },
  panik:   { mata: 'besar',  alis: [0.05, 0.05], mulut: 'buka', alisSudut: 0.45, keringat: true },
  tidur:   { mata: 'garis',  alis: [-0.015, -0.015], mulut: 'o' },
};
const HANYA_MULUT = new Set(['diam', 'buka', 'senyum', 'o']);   // untuk gerak bibir saat bicara
// ---- bentuk mulut ekspresif (bidang datar ditempel ke wajah)
const _matMulut = {};
const mm = c => _matMulut[c] || (_matMulut[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
function mulutTawa(r) {          // tertawa: rongga mulut + gigi atas + lidah
  const g = new THREE.Group();
  const rongga = new THREE.Mesh(new THREE.CircleGeometry(r, 28, Math.PI, Math.PI), mm('#3a1212')); g.add(rongga);
  const gigi = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.62, r * 0.36), mm('#fbfaf6')); gigi.position.set(0, -r * 0.2, 0.002); g.add(gigi);
  const lidah = new THREE.Mesh(new THREE.CircleGeometry(r * 0.48, 20, 0, Math.PI), mm('#e36f78')); lidah.position.set(0, -r * 0.98, 0.003); g.add(lidah);
  const atas = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.04, r * 0.08), mm('#3a1212')); atas.position.set(0, 0, 0.004); g.add(atas);
  return g;
}
function mulutNyengir() {        // nyengir: senyum lebar memperlihatkan gigi
  const g = new THREE.Group(), w = 0.21, h = 0.085;
  const luar = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mm('#3a1212')); luar.scale.set(w / 2, h / 2, 1); g.add(luar);
  const gigi = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mm('#fbfaf6')); gigi.scale.set(w / 2 - 0.008, h / 2 - 0.009, 1); gigi.position.z = 0.002; g.add(gigi);
  const garis = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, 0.005), mm('#c9c4ba')); garis.position.z = 0.004; g.add(garis);
  return g;
}
function mulutBuka() {           // bicara: mulut terbuka + gigi atas + lidah
  const g = new THREE.Group();
  const r = new THREE.Mesh(new THREE.CircleGeometry(1, 24), mm('#3a1212')); r.scale.set(0.05, 0.04, 1); g.add(r);
  const gigi = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.014), mm('#fbfaf6')); gigi.position.set(0, 0.024, 0.002); g.add(gigi);
  const lidah = new THREE.Mesh(new THREE.CircleGeometry(0.024, 16, 0, Math.PI), mm('#e36f78')); lidah.position.set(0, -0.036, 0.003); g.add(lidah);
  return g;
}
function makeChar(look, opt = {}) {
  if (look && look.opt) opt = Object.assign({}, look.opt, opt);   // pilihan karakter warga (peci, helm, batik, kemeja, jam, gaya rambut)
  const g = new THREE.Group();
  const M = matHalus;
  const mesh = (geo, c, sx, sy, sz, x, y, z, parent = g) => {
    const m = new THREE.Mesh(geo, typeof c === 'string' ? M(c) : c); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const baju = opt.baju || look.baju, celana = opt.celana || look.celana;
  const jer = opt.jersey;   // klambi bal: {warna, garis, nomer, jeneng} (mung video khusus)
  const kain = jer ? M(jer.warna || '#1f6fb2') : opt.batik ? matBatik(opt.batik) : baju;
  const legs = [], arms = [];
  // kaki jenjang + sepatu sneakers
  for (const s of [-0.14, 0.14]) {
    const p = new THREE.Group(); p.position.set(s, 0.92, 0); g.add(p);
    mesh(GEO.kapsul, celana, 0.23, 0.35, 0.24, 0, -0.42, 0, p);
    mesh(GEO.bolaKecil, '#f3f1ec', 0.21, 0.13, 0.32, 0, -0.86, 0.05, p);
    mesh(GEO.bolaKecil, '#cfcac0', 0.215, 0.04, 0.325, 0, -0.91, 0.05, p);
    legs.push(p);
  }
  // badan tegap bersudut bulat
  mesh(GEO.badan, kain, 0.62, 0.82, 0.38, 0, 1.3, 0);
  if (opt.kaos) {   // kemeja terbuka: kaos di dalam terlihat, kerah + kancing di tepi kemeja
    const kaos = mesh(GEO.badan, opt.kaos, 0.24, 0.8, 0.06, 0, 1.3, 0.172);
    mesh(GEO.tabung, opt.kaos, 0.2, 0.02, 0.1, 0, 1.69, 0.13).rotation.x = Math.PI / 2 - 0.3;      // leher kaos
    const tepi = (kain.userData && kain.userData.manset) || gelap(baju);
    for (const sx of [-1, 1]) {
      mesh(GEO.badan, kain, 0.05, 0.8, 0.05, sx * 0.135, 1.3, 0.19);                              // tepi kemeja (plaket)
      const kr = mesh(GEO.badan, kain, 0.17, 0.13, 0.04, sx * 0.13, 1.64, 0.2); kr.rotation.set(-0.25, 0, sx * 0.55);  // kerah
      mesh(GEO.badan, tepi, 0.012, 0.8, 0.052, sx * 0.112, 1.3, 0.192);                             // garis jahitan
    }
    for (const y of [1.5, 1.32, 1.14, 0.97]) mesh(GEO.bolaKecil, '#f4ecd8', 0.028, 0.028, 0.015, -0.135, y, 0.217);   // kancing
  }
  if (jer) {   // klambi bal: kerah V, garis sisih, nomer + jeneng nang mburi, nomer cilik nang dhadha
    const gr = jer.garis || '#ffd166';
    mesh(GEO.tabung, gr, 0.2, 0.025, 0.1, 0, 1.69, 0.13).rotation.x = Math.PI / 2 - 0.3;
    for (const sx of [-1, 1]) mesh(GEO.badan, gr, 0.035, 0.78, 0.39, sx * 0.29, 1.3, 0);
    const tulis = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: tx, transparent: true }); };
    const mb = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.5), tulis(256, 280, x => { x.fillStyle = gr; x.textAlign = 'center'; x.font = '800 52px sans-serif'; x.fillText(jer.jeneng || '', 128, 58); x.font = '900 190px sans-serif'; x.fillText(jer.nomer || '10', 128, 255); }));
    mb.position.set(0, 1.36, -0.197); mb.rotation.y = Math.PI; g.add(mb);
    const md = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), tulis(128, 128, x => { x.fillStyle = gr; x.textAlign = 'center'; x.font = '900 100px sans-serif'; x.fillText(jer.nomer || '10', 64, 102); }));
    md.position.set(0.14, 1.5, 0.198); g.add(md);
  }
  if (opt.rompi) {   // rompi proyek: warna terang + 2 garis reflektif, bagian depan terbuka
    for (const sx of [-1, 1]) mesh(GEO.badan, opt.rompi, 0.27, 0.66, 0.41, sx * 0.175, 1.33, 0);
    mesh(GEO.badan, opt.rompi, 0.62, 0.66, 0.2, 0, 1.33, -0.105);
    for (const y of [1.18, 1.42]) for (const sx of [-1, 1]) mesh(GEO.badan, '#e8eef2', 0.275, 0.055, 0.415, sx * 0.175, y, 0);
  }
  if (opt.selempang) { // selempang diagonal menempel di badan
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 48), M(opt.selempang));
    t.rotation.order = 'ZYX'; t.rotation.set(0, Math.PI / 2, 0.9); t.scale.set(0.5, 1.0, 0.93); t.position.set(0, 1.32, 0); g.add(t);
  }
  if (!opt.akuarium && !opt.batik && !jer) for (const y of [1.45, 1.25, 1.05]) mesh(GEO.bolaKecil, '#ffffff', 0.04, 0.04, 0.02, 0, y, 0.225);
  mesh(GEO.tabung, look.kulit, 0.17, 0.12, 0.17, 0, 1.73, 0);                          // leher
  // lengan + tangan
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.38, 1.6, 0); g.add(p);
    if (jer) {   // lengen cendhak: lengen kulit + lengen klambi + garis
      mesh(GEO.kapsul, look.kulit, 0.13, 0.3, 0.13, 0, -0.36, 0, p);
      mesh(GEO.kapsul, kain, 0.165, 0.16, 0.165, 0, -0.14, 0, p);
      mesh(GEO.tabung, jer.garis || '#ffd166', 0.17, 0.025, 0.17, 0, -0.27, 0, p);
    } else mesh(GEO.kapsul, kain, 0.16, 0.3, 0.16, 0, -0.32, 0, p);
    mesh(GEO.bola, look.kulit, 0.15, 0.17, 0.15, 0, -0.7, 0, p);
    if (opt.batik) mesh(GEO.tabung, kain.userData.manset, 0.165, 0.04, 0.165, 0, -0.6, 0, p);   // manset lengan panjang
    if (opt.tongkat && s < 0) {   // tongkat komando di tangan kiri
      const tk = new THREE.Group(); tk.position.set(0, -0.72, 0.03); tk.rotation.set(1.15, 0, 0.12); p.add(tk);
      mesh(GEO.tabung, '#2a2320', 0.045, 0.62, 0.045, 0, 0.12, 0, tk);
      mesh(GEO.bola, '#d9a81e', 0.07, 0.07, 0.07, 0, 0.44, 0, tk);
      mesh(GEO.tabung, '#d9a81e', 0.05, 0.06, 0.05, 0, -0.2, 0, tk);
      mesh(GEO.tabung, '#d9a81e', 0.052, 0.02, 0.052, 0, 0.3, 0, tk);
    }
    if (opt.jam && s < 0) {
      mesh(GEO.tabung, '#5a3a22', 0.17, 0.05, 0.17, 0, -0.56, 0, p);
      const mk = mesh(GEO.tabung, '#d9a81e', 0.07, 0.03, 0.07, 0, -0.56, 0.085, p); mk.rotation.x = Math.PI / 2;
      mesh(GEO.tabung, '#fffaf0', 0.05, 0.032, 0.05, 0, -0.56, 0.088, p).rotation.x = Math.PI / 2;
    }
    arms.push(p);
  }
  // kepala bulat (sedikit lonjong)
  const RX = 0.44, RY = 0.46, RZ = 0.43;
  const head = new THREE.Group(); head.position.set(0, 2.16, 0); g.add(head);
  mesh(GEO.bola, look.kulit, RX * 2, RY * 2, RZ * 2, 0, 0, 0, head);
  for (const s of [-1, 1]) mesh(GEO.bolaKecil, look.kulit, 0.1, 0.16, 0.08, s * RX, -0.02, -0.01, head);   // telinga
  if (look.kerudung) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.84), M(look.kerudung));
    k.scale.set(RX * 2.1, RY * 2.08, RZ * 2.1); k.castShadow = true; head.add(k);
    mesh(GEO.bola, look.kerudung, 0.82, 0.5, 0.7, 0, -0.42, -0.04, head);
  } else {
    const r = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24, 0, Math.PI * 2, 0, opt.peci ? 1.2 : 1.12), M(look.rambut));
    r.rotation.x = -0.36; r.scale.set(RX * 2.06, RY * 2.04, RZ * 2.08); r.castShadow = true; head.add(r);
    if (opt.gaya === 'genz') {
      // potongan "textured crop": rambut menutup dahi atas, poni berlapis rapi, sisi tipis
      r.geometry = new THREE.SphereGeometry(0.5, 32, 24, 0, Math.PI * 2, 0, 1.32);
      r.rotation.x = -0.12; r.scale.set(RX * 2.1, RY * 2.12, RZ * 2.12); r.position.y = 0.02;
      const helai = [[-0.25, 0.27, 0.3, 0.5], [-0.12, 0.3, 0.36, 0.25], [0.02, 0.31, 0.38, 0.0], [0.15, 0.3, 0.36, -0.25], [0.27, 0.27, 0.3, -0.45]];
      for (const [x, y, z, rz] of helai) {
        const h = mesh(GEO.bola, look.rambut, 0.17, 0.2, 0.13, x, y, z, head); h.rotation.set(0.85, 0, rz);
      }
      mesh(GEO.bola, look.rambut, 0.62, 0.26, 0.56, 0.02, 0.36, 0.0, head);                   // volume atas
      for (const s of [-1, 1]) mesh(GEO.bolaKecil, look.rambut, 0.05, 0.13, 0.07, s * (RX - 0.02), 0.06, 0.13, head); // cambang tipis
    }
    if (look.rambutPanjang) mesh(GEO.bola, look.rambut, 0.84, 0.92, 0.55, 0, -0.14, -0.18, head);
  }
  if (opt.helm) {   // helm proyek (tukang)
    const hm = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(opt.helm));
    hm.scale.set(RX * 2.15, RY * 1.9, RZ * 2.15); hm.position.y = 0.06; hm.castShadow = true; head.add(hm);
    mesh(GEO.tabung, opt.helm, RX * 2.45, 0.03, RZ * 2.45, 0, 0.07, 0.0, head);              // pinggiran helm
    mesh(GEO.tabung, opt.helm, RX * 1.5, 0.028, RZ * 1.2, 0, 0.075, RZ * 1.05, head);        // lidah depan helm
    mesh(GEO.badan, opt.helm, 0.05, 0.06, RZ * 1.9, 0, RY * 0.93 + 0.06, 0, head);           // rusuk tengah helm
  }
  if (opt.peci) {
    const pc = mesh(GEO.tabung, '#151515', 0.6, 0.2, 0.52, 0, 0.42, -0.03, head); pc.rotation.x = -0.12;
    const pb = mesh(GEO.tabung, '#3a3a3a', 0.605, 0.025, 0.525, 0, 0.335, -0.02, head); pb.rotation.x = -0.12;
  }
  // wajah minimalis: setiap fitur ditempel di permukaan kepala
  const muka = new THREE.Group(); head.add(muka);
  const zs = (x, y, off = 0) => RZ * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (y / RY) ** 2)) + off;
  const HIT = '#1b1b1b';
  const Z = new THREE.Vector3(0, 0, 1);
  const tempel = (m, x, y, off) => { m.position.set(x, y, zs(x, y, off)); const n = new THREE.Vector3(x / RX ** 2, y / RY ** 2, zs(x, y) / RZ ** 2).normalize(); m.quaternion.setFromUnitVectors(Z, n); return m; };
  const mataSet = { normal: [], besar: [], tutup: [], garis: [], lirik: [] };
  const alis = [];
  for (const s of [-1, 1]) {
    const x = s * 0.14, y = 0.02;
    const n = tempel(mesh(GEO.bolaKecil, HIT, 0.085, 0.11, 0.04, 0, 0, 0, muka), x, y, -0.006);
    const kn = tempel(mesh(GEO.bolaKecil, '#ffffff', 0.028, 0.03, 0.015, 0, 0, 0, muka), x + 0.018, y + 0.025, 0.012);
    mataSet.normal.push(n, kn);
    mataSet.besar.push(tempel(mesh(GEO.bolaKecil, HIT, 0.12, 0.14, 0.045, 0, 0, 0, muka), x, y + 0.01, -0.006),
      tempel(mesh(GEO.bolaKecil, '#ffffff', 0.035, 0.038, 0.015, 0, 0, 0, muka), x + 0.025, y + 0.045, 0.014));
    const tt = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14, Math.PI), M(HIT)); muka.add(tempel(tt, x, y - 0.015, 0.004)); tt.rotateZ(0);
    mataSet.tutup.push(tt);
    const gr = tempel(mesh(GEO.kapsul, HIT, 0.022, 0.035, 0.02, 0, 0, 0, muka), x, y, 0.002); gr.rotateZ(Math.PI / 2); mataSet.garis.push(gr);
    mataSet.lirik.push(tempel(mesh(GEO.bolaKecil, HIT, 0.08, 0.075, 0.04, 0, 0, 0, muka), x + 0.035, y - 0.005, -0.006));
    const al = tempel(mesh(GEO.kapsul, opt.peci || !look.rambut ? '#1a1a1a' : look.rambut, 0.03, 0.055, 0.024, 0, 0, 0, muka), x, 0.16, 0.0);
    al.rotateZ(Math.PI / 2); al.userData.dasar = { x, y: 0.16, s }; alis.push(al);
  }
  tempel(mesh(GEO.bolaKecil, gelap(look.kulit), 0.06, 0.05, 0.05, 0, 0, 0, muka), 0, -0.07, -0.012);     // hidung
  const yM = (look.kumis || opt.kumis) ? -0.2 : -0.16;
  if (look.kumis || opt.kumis) { const tb = look.kumisTebal ? 1.7 : 1; for (const s of [-1, 1]) { const k = tempel(mesh(GEO.kapsul, '#2a1a10', 0.04 * tb, 0.05 * tb, 0.035 * tb, 0, 0, 0, muka), s * 0.065 * (look.kumisTebal ? 1.25 : 1), -0.135, -0.004); k.rotateZ(Math.PI / 2 + s * 0.3); } }
  if (look.kacamata) {
    const bingkai = M(look.bingkai || '#2b2622'), lensa = new THREE.MeshStandardMaterial({ color: '#dff1f7', roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false });
    for (const s of [-1, 1]) {
      muka.add(tempel(new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.012, 8, 28), bingkai), s * 0.145, 0.025, 0.03));
      muka.add(tempel(new THREE.Mesh(new THREE.CircleGeometry(0.094, 28), lensa), s * 0.145, 0.025, 0.026));
      const tg = mesh(GEO.kapsul, look.bingkai || '#2b2622', 0.016, 0.16, 0.016, s * (RX - 0.02), 0.03, 0.12, head); tg.rotation.x = Math.PI / 2;   // gagang
    }
    const jb = tempel(mesh(GEO.kapsul, look.bingkai || '#2b2622', 0.014, 0.022, 0.014, 0, 0, 0, muka), 0, 0.045, 0.034); jb.rotateZ(Math.PI / 2); // jembatan
  }
  const MR = '#5a1f1f';
  const mulut = {
    diam: tempel(mesh(GEO.kapsul, MR, 0.018, 0.03, 0.015, 0, 0, 0, muka), 0, yM, -0.002),
    datar: tempel(mesh(GEO.kapsul, MR, 0.016, 0.05, 0.014, 0, 0, 0, muka), 0.02, yM, -0.002),
    buka: tempel(mesh(GEO.bolaKecil, '#3d1212', 0.1, 0.08, 0.04, 0, 0, 0, muka), 0, yM - 0.01, -0.01),
    o: tempel(mesh(GEO.bolaKecil, '#3d1212', 0.05, 0.06, 0.03, 0, 0, 0, muka), 0, yM - 0.005, -0.008),
    senyum: tempel(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.013, 6, 18, Math.PI), M(MR)), 0, yM + 0.025, -0.006),
    cemberut: tempel(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 6, 18, Math.PI), M(MR)), 0, yM - 0.03, -0.006),
    tawa: tempel(mulutTawa(0.1), 0, yM + 0.015, 0.004),
    nyengir: tempel(mulutNyengir(), 0, yM + 0.005, 0.004),
  };
  // mulut bicara: diganti versi dengan gigi atas agar lebih hidup
  muka.remove(mulut.buka); mulut.buka = tempel(mulutBuka(), 0, yM - 0.005, 0.004);
  mulut.diam.rotateZ(Math.PI / 2); mulut.datar.rotateZ(Math.PI / 2 + 0.12);
  mulut.senyum.rotateZ(Math.PI); muka.add(mulut.senyum, mulut.cemberut, mulut.tawa, mulut.nyengir, mulut.buka);
  const merona = []; for (const s of [-1, 1]) merona.push(tempel(mesh(GEO.bolaKecil, '#f1958f', 0.1, 0.05, 0.02, 0, 0, 0, muka), s * 0.25, -0.1, -0.008));
  // keringat (panik)
  const keringat = new THREE.Group();
  const tetes = new THREE.Mesh(GEO.bolaKecil, new THREE.MeshStandardMaterial({ color: '#7fd0ff', roughness: 0.2, transparent: true, opacity: 0.9 }));
  tetes.scale.set(0.07, 0.09, 0.05); keringat.add(tetes);
  const ujung = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 10), tetes.material); ujung.position.y = 0.06; keringat.add(ujung);
  keringat.position.set(RX * 0.82, 0.22, RZ * 0.45); keringat.visible = false; head.add(keringat);
  let kini = opt.ekspresiAwal || 'normal';
  const setMulut = m => { for (const [k, x] of Object.entries(mulut)) x.visible = k === m; };
  function terapkan(nama) {
    const e = EKSPRESI[nama] || EKSPRESI.normal; kini = nama in EKSPRESI ? nama : 'normal';
    for (const [k, l] of Object.entries(mataSet)) for (const m of l) m.visible = k === e.mata;
    alis.forEach((al, i) => {
      const d = al.userData.dasar, naik = e.alis[i] || 0;
      tempel(al, d.x, d.y + naik, 0.0); al.rotateZ(Math.PI / 2 + (e.alisSudut || 0) * d.s * -1 + (e.miring && i === 0 ? e.miring : 0));
    });
    setMulut(e.mulut); keringat.visible = !!e.keringat; merona.forEach(m => { m.visible = !!e.merona; });
  }
  terapkan(kini);
  head.castShadow = true;
  g.userData.anim = { legs, arms, head };
  // ekspresi(nama): nama ekspresi penuh (EKSPRESI) atau hanya mulut (diam/buka/senyum/o) untuk gerak bibir
  g.userData.ekspresi = m => { if (HANYA_MULUT.has(m)) setMulut(m); else terapkan(m); };
  g.userData.ekspresiKini = () => kini;
  if (opt.akuarium) {
    arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.set(-0.78, 0, -s * 0.42); });
    g.userData.anim.arms = [new THREE.Object3D(), new THREE.Object3D()];
    const ak = buatAkuarium();
    ak.group.scale.setScalar(0.92);
    ak.group.position.set(0, 1.08, 0.6);
    g.add(ak.group);
    g.userData.tick = ak.tick;
  }
  return g;
}
// Batik khas SidoarjoVerse: motif udang & bandeng di atas teal (dibuat dari kode, tanpa gambar luar)
// Palet batik: dasar, garis, motif bandeng, motif udang, titik
export const PALET_BATIK = {
  sage:   ['#b7cdbf', 'rgba(70,100,85,.22)', '#fffaf0', '#d9825b', 'rgba(255,250,240,.8)'],
  lilac:  ['#c9bddb', 'rgba(90,70,120,.2)', '#fffaf0', '#d97b8f', 'rgba(255,250,240,.8)'],
  biru:   ['#a9c3d8', 'rgba(50,80,110,.2)', '#fffaf0', '#e08a5f', 'rgba(255,250,240,.8)'],
  navy:   ['#2f3f5c', 'rgba(255,255,255,.08)', '#f4ecd8', '#f2a65a', 'rgba(244,236,216,.6)'],
  teal:   ['#0f7c8c', 'rgba(8,70,80,.3)', '#f4ecd8', '#f28c28', 'rgba(244,236,216,.75)'],
  kepsek: ['#3a4a8f', 'rgba(255,255,255,.06)', '#f5c518', '#f5c518', 'rgba(245,197,24,.85)'],
};
const _batik = {};
function matBatik(nama = 'teal') {
  if (nama === true) nama = 'teal';
  if (_batik[nama]) return _batik[nama];
  const [DASAR, GARIS, BANDENG, UDANG, TITIK] = PALET_BATIK[nama] || PALET_BATIK.teal;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d');
  c.fillStyle = DASAR; c.fillRect(0, 0, N, N);
  // garis lereng tipis (latar)
  c.strokeStyle = GARIS; c.lineWidth = 2;
  for (let i = -N; i < N * 2; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i - N, N); c.stroke(); }
  const bandeng = (x, y, s, rot) => {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.fillStyle = BANDENG; c.beginPath(); c.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(-18, 0); c.lineTo(-32, -10); c.lineTo(-28, 0); c.lineTo(-32, 10); c.closePath(); c.fill();
    c.fillStyle = DASAR; c.beginPath(); c.arc(13, -2, 2.2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = DASAR; c.lineWidth = 1.6; for (const k of [-6, 0, 6]) { c.beginPath(); c.arc(k, 0, 5, -1.1, 1.1); c.stroke(); }
    c.restore();
  };
  const udang = (x, y, s, rot) => {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.strokeStyle = UDANG; c.lineCap = 'round';
    c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 13, Math.PI * 0.15, Math.PI * 1.25); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(12, 6); c.quadraticCurveTo(26, 8, 30, -6); c.stroke();
    c.beginPath(); c.moveTo(12, 6); c.quadraticCurveTo(24, 14, 32, 4); c.stroke();
    c.fillStyle = UDANG; c.beginPath(); c.moveTo(-10, -9); c.lineTo(-20, -16); c.lineTo(-16, -4); c.closePath(); c.fill();
    c.restore();
  };
  const sel = N / 3;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = sel * (i + 0.5) + (j % 2 ? sel / 2 : 0), y = sel * (j + 0.5);
    for (const dx of [0, -N]) { if ((i + j) % 2) udang(x + dx, y, 1.15, 0.4); else bandeng(x + dx, y, 1.15, -0.3); }
  }
  // isen-isen titik
  c.fillStyle = TITIK;
  for (let i = 0; i < 40; i++) { const x = (i * 71) % N, y = (i * 137 + 20) % N; c.beginPath(); c.arc(x, y, 2, 0, Math.PI * 2); c.fill(); }
  const tx = canvasTex(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 1.5);
  _batik[nama] = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85 });
  _batik[nama].userData.manset = gelap(DASAR);
  return _batik[nama];
}
function gelap(hex) { const c = new THREE.Color(hex); c.multiplyScalar(0.86); return '#' + c.getHexString(); }

// Ikon Cak Darjo: akuarium bundar berisi bandeng & udang (khas Kota Delta)
export function buatAkuarium() {
  const grp = new THREE.Group();
  const R = 0.4;
  const kaca = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 2),
    new THREE.MeshPhongMaterial({ color: '#dff6ff', transparent: true, opacity: 0.28, shininess: 120, specular: '#ffffff', depthWrite: false }));
  kaca.renderOrder = 3;
  const air = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 0.92, 2), new THREE.MeshLambertMaterial({ color: '#46b4e6', transparent: true, opacity: 0.42, depthWrite: false }));
  air.scale.y = 0.78; air.position.y = -0.05; air.renderOrder = 2;
  const bibir = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.035, 6, 16), new THREE.MeshLambertMaterial({ color: '#bfe9f7' }));
  bibir.rotation.x = Math.PI / 2; bibir.position.y = R * 0.83;
  const pasir = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.62, R * 0.5, 0.08, 10), new THREE.MeshLambertMaterial({ color: '#ead7a4' }));
  pasir.position.y = -R * 0.8;
  grp.add(pasir, air, bibir, kaca);
  // rumput air
  const hijau = mat('#3fa34d');
  for (const [x, z, h] of [[-0.14, -0.08, 0.22], [-0.09, -0.12, 0.16], [0.15, -0.1, 0.18]]) {
    const r = new THREE.Mesh(UNIT, hijau); r.scale.set(0.03, h, 0.03); r.position.set(x, -R * 0.75 + h / 2, z); grp.add(r);
  }
  // bandeng: badan perak memanjang, punggung kebiruan, ekor bercabang
  const bandeng = new THREE.Group();
  const kotak = (w, h, d, c, x, y, z, p = bandeng) => { const m = new THREE.Mesh(UNIT, mat(c)); m.scale.set(w, h, d); m.position.set(x, y, z); p.add(m); return m; };
  kotak(0.3, 0.085, 0.07, '#d9e2e8', 0, 0, 0);
  kotak(0.26, 0.03, 0.072, '#7f97a8', 0, 0.035, 0);
  kotak(0.06, 0.06, 0.074, '#c7d2da', 0.16, -0.005, 0);
  kotak(0.012, 0.016, 0.076, '#111', 0.175, 0.012, 0);
  const e1 = kotak(0.08, 0.025, 0.02, '#a9b8c3', -0.18, 0.025, 0); e1.rotation.z = 0.55;
  const e2 = kotak(0.08, 0.025, 0.02, '#a9b8c3', -0.18, -0.025, 0); e2.rotation.z = -0.55;
  kotak(0.06, 0.03, 0.01, '#a9b8c3', 0.0, 0.065, 0);
  bandeng.scale.setScalar(0.95);
  grp.add(bandeng);
  // udang kecil: ruas oranye melengkung + sungut
  const udang = new THREE.Group();
  const ruas = ['#ff8a5b', '#ff7a4a', '#ff8a5b', '#ff9b70'];
  ruas.forEach((c, i) => { const m = kotak(0.045, 0.04, 0.04, c, -i * 0.04, -i * i * 0.006, 0, udang); m.rotation.z = -i * 0.25; });
  kotak(0.03, 0.03, 0.05, '#ff7a4a', -0.17, -0.05, 0, udang);
  const s1 = kotak(0.1, 0.006, 0.006, '#ffb08f', 0.06, 0.03, 0.012, udang); s1.rotation.z = 0.5;
  const s2 = kotak(0.1, 0.006, 0.006, '#ffb08f', 0.06, 0.03, -0.012, udang); s2.rotation.z = 0.35;
  kotak(0.01, 0.01, 0.045, '#111', 0.02, 0.018, 0, udang);
  udang.position.set(0.06, -R * 0.62, 0.08);
  grp.add(udang);
  const tick = t => {
    const a = t * 0.9;   // bandeng berenang memutar
    bandeng.position.set(Math.cos(a) * 0.16, 0.02 + Math.sin(t * 1.7) * 0.03, Math.sin(a) * 0.16);
    bandeng.rotation.y = -a - Math.PI / 2;
    e1.rotation.y = e2.rotation.y = Math.sin(t * 9) * 0.5;
    udang.position.x = 0.06 + Math.sin(t * 0.6) * 0.1;           // udang merayap di pasir
    udang.rotation.y = Math.cos(t * 0.6) > 0 ? 0 : Math.PI;
    udang.position.y = -R * 0.62 + Math.abs(Math.sin(t * 3)) * 0.012;
  };
  tick(0);
  return { group: grp, tick };
}

// Profil tetap Cak Darjo (dipakai peta, studio video, dan gambar profil)
export const LOOK_DARJO = { kulit: '#ecc39b', baju: '#b7cdbf', celana: '#2e3440', rambut: '#2b211b', kacamata: true };
export const OPT_DARJO = { gaya: 'genz', batik: 'navy', kaos: '#f6f4ef', jam: true, tongkat: true };
// MOTOR MATIC sing iso ditumpaki pemain (mode Jalan-jalan). Ngarep = +z, sadel dhuwur 0,95.
export function gaweMotor(warna = '#e63946') {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: c === '#c9ced6' ? 0.6 : 0.05 });
  const tambah = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
  const ban = new THREE.CylinderGeometry(0.36, 0.36, 0.2, 18).rotateZ(Math.PI / 2), velg = new THREE.CylinderGeometry(0.2, 0.2, 0.22, 12).rotateZ(Math.PI / 2);
  const roda = [];
  for (const z of [0.82, -0.78]) { const r = new THREE.Group(); r.position.set(0, 0.36, z); r.add(new THREE.Mesh(ban, M('#1d1f22')), new THREE.Mesh(velg, M('#c9ced6'))); r.children.forEach(o => o.castShadow = true); g.add(r); roda.push(r); }
  const body = M(warna), ireng = M('#1b1b1f');
  tambah(new THREE.BoxGeometry(0.5, 0.42, 1.0), body, 0, 0.72, -0.42);                 // bodi mburi
  tambah(new THREE.BoxGeometry(0.46, 0.1, 0.78), ireng, 0, 0.98, -0.38);              // sadel
  tambah(new THREE.BoxGeometry(0.4, 0.1, 0.7), M('#2b2f36'), 0, 0.42, 0.18);           // pijakan sikil
  tambah(new THREE.BoxGeometry(0.42, 0.95, 0.24), body, 0, 0.85, 0.62, -0.32);         // tameng ngarep
  tambah(new THREE.BoxGeometry(0.1, 0.7, 0.1), M('#c9ced6'), 0, 1.15, 0.6, -0.32);     // setang (garpu)
  tambah(new THREE.BoxGeometry(0.86, 0.07, 0.07), ireng, 0, 1.5, 0.52);                 // stang
  tambah(new THREE.BoxGeometry(0.3, 0.2, 0.18), body, 0, 1.38, 0.62);                   // kepala lampu
  tambah(new THREE.BoxGeometry(0.4, 0.1, 0.9), body, 0, 0.62, 0.86);                    // spakbor ngarep
  const lampu = new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#fff4c2', emissiveIntensity: 1.2 });
  tambah(new THREE.BoxGeometry(0.2, 0.1, 0.04), lampu, 0, 1.38, 0.72);
  tambah(new THREE.BoxGeometry(0.28, 0.08, 0.04), new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 0.9 }), 0, 0.86, -0.93);
  tambah(new THREE.BoxGeometry(0.1, 0.1, 0.5), M('#c9ced6'), 0.2, 0.42, -0.85);         // knalpot
  g.userData.roda = roda;
  return g;
}
// MOGE (motor gedhe): tangki, mesin krom, ban gendut, knalpot kembar. Arah ngarep = +z, sadel ±y 1.0 (podo karo gaweMotor).
export function gaweMoge(warna = '#111318') {
  const g = new THREE.Group(), M = (c, met = 0.1, ro = 0.4) => new THREE.MeshStandardMaterial({ color: c, roughness: ro, metalness: met });
  const krom = M('#d7dbe0', 0.85, 0.22), ireng = M('#17181b', 0.2, 0.6), body = M(warna, 0.35, 0.28);
  const tambah = (geo, m, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; };
  const ban = new THREE.CylinderGeometry(0.44, 0.44, 0.32, 22).rotateZ(Math.PI / 2), velg = new THREE.CylinderGeometry(0.27, 0.27, 0.34, 14).rotateZ(Math.PI / 2);
  const roda = [];
  for (const z of [1.0, -0.92]) { const r = new THREE.Group(); r.position.set(0, 0.44, z); r.add(new THREE.Mesh(ban, M('#1a1b1e', 0, 0.8)), new THREE.Mesh(velg, krom)); r.children.forEach(o => o.castShadow = true); g.add(r); roda.push(r); }
  tambah(new THREE.BoxGeometry(0.5, 0.46, 0.66), krom, 0, 0.66, 0.08);                         // mesin
  tambah(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 12).rotateZ(Math.PI / 2), krom, 0, 0.9, 0.26);  // silinder V
  tambah(new THREE.SphereGeometry(0.3, 16, 10).scale(0.85, 0.55, 1.35), body, 0, 1.0, 0.5);    // tangki bunder
  tambah(new THREE.BoxGeometry(0.06, 0.02, 0.62), M('#ffd166', 0.6, 0.25), 0, 1.165, 0.5);       // garis emas nang dhuwur tangki
  tambah(new THREE.BoxGeometry(0.46, 0.12, 0.62), ireng, 0, 0.9, -0.36, 0.06);                   // sadel
  tambah(new THREE.BoxGeometry(0.48, 0.12, 0.7), body, 0, 0.98, -0.95, -0.25);                  // spakbor mburi
  tambah(new THREE.BoxGeometry(0.42, 0.08, 0.5), body, 0, 0.94, 1.05, 0.35);                    // spakbor ngarep
  for (const x of [-0.17, 0.17]) tambah(new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8), krom, x, 0.98, 0.84, -0.42); // garpu
  tambah(new THREE.BoxGeometry(1.05, 0.06, 0.06), ireng, 0, 1.46, 0.66);                        // stang
  tambah(new THREE.SphereGeometry(0.17, 14, 10), krom, 0, 1.3, 0.92);                          // rumah lampu
  tambah(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#fff4c2', emissiveIntensity: 1.3 }), 0, 1.3, 1.08);
  tambah(new THREE.BoxGeometry(0.24, 0.07, 0.04), new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 0.9 }), 0, 1.02, -1.3);
  for (const x of [-0.3, 0.3]) tambah(new THREE.CylinderGeometry(0.07, 0.08, 1.2, 10).rotateX(Math.PI / 2), krom, x, 0.5, -0.62, 0.08); // knalpot kembar
  g.userData.roda = roda;
  return g;
}
export function makeCharUmum(look, opt = {}) { return makeChar(look, opt); }
// Foto avatar 3D warga (kepala + bahu) untuk KTP & kartu info. Satu renderer kecil dipakai ulang.
let _potret = null;
export function potretWarga(w, ukuran = 256, latar = '#cfe8ef') {
  if (!_potret) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#e4eef2', '#9a9070', 1.7));
    const sun = new THREE.DirectionalLight('#ffe3bd', 2.3); sun.position.set(2, 4, 5); sc.add(sun);
    const cam = new THREE.PerspectiveCamera(26, 0.82, 0.1, 50);
    _potret = { r, sc, cam };
  }
  const { r, sc, cam } = _potret;
  const tinggi = Math.round(ukuran / 0.82);
  r.setPixelRatio(1); r.setSize(ukuran, tinggi, false); cam.aspect = ukuran / tinggi; cam.updateProjectionMatrix();
  sc.background = new THREE.Color(latar);
  const ch = makeChar(lookFor(w), {}); ch.userData.ekspresi('normal'); ch.rotation.y = -0.18; sc.add(ch);
  cam.position.set(0.45, 2.1, 2.9); cam.lookAt(0, 1.95, 0);
  r.render(sc, cam);
  const cv = document.createElement('canvas'); cv.width = ukuran; cv.height = tinggi;
  cv.getContext('2d').drawImage(r.domElement, 0, 0);
  sc.remove(ch);
  return cv;
}
// Maskot Penerbit Benang Merah (mitra pertama): Utas si penulis & Sulam si editor
const MB = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 });
export function makeUtas() {
  const g = makeChar({ kulit: '#f1c9a5', baju: '#7f9a6e', celana: '#a9c7dc', rambut: '#6b4a2e' }, {});
  const h = g.userData.anim.head;
  const pita = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), MB('#c8321f')); pita.position.set(0.18, 0.42, 0.1); h.add(pita);   // pita merah nang rambut
  const pensil = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), MB('#e8b84a')); pensil.position.set(0.44, 0.05, 0.05); pensil.rotation.z = 0.9; h.add(pensil);
  for (const [s, rr] of [[-1, 0], [1, 0]]) { const pipi = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), MB('#b8734f')); pipi.position.set(s * 0.2, -0.1, 0.4); pipi.scale.set(1, 0.6, 0.3); h.add(pipi); }
  const tumpuk = [['#1f5a4e', 0], ['#f3ead8', 0.075], ['#e8b84a', 0.15], ['#c8321f', 0.225]];   // tumpukan buku nang tangan
  for (const [c, y] of tumpuk) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.3), MB(c)); b.position.set(0, 1.08 + y, 0.3); g.add(b); }
  const tas = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.08), MB('#e7dcc6')); tas.position.set(0.46, 0.95, 0.05); g.add(tas);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.04), MB('#e7dcc6')); st.position.set(0.42, 1.3, 0.05); st.rotation.z = 0.25; g.add(st);
  for (const l of g.userData.anim.arms) l.rotation.x = -0.9;   // tangan nyekel buku
  g.userData.maskot = 'utas'; return g;
}
export function makeSulam() {
  const g = makeChar({ kulit: '#f3d2b5', baju: '#1f5a4e', celana: '#1b1b24', rambut: '#141414', rambutPanjang: true }, {});
  const h = g.userData.anim.head;
  const baret = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 12), MB('#c8321f')); baret.scale.set(1, 0.38, 1); baret.position.set(0.04, 0.38, -0.02); baret.rotation.z = -0.12; h.add(baret);
  const jarum = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 6), MB('#c9c9c9')); jarum.position.set(0.22, 0.6, 0); jarum.rotation.z = -0.8; h.add(jarum);
  const syal = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 10, 20), MB('#e8b84a')); syal.rotation.x = Math.PI / 2; syal.position.set(0, 1.72, 0); g.add(syal);
  const syal2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.06), MB('#e8b84a')); syal2.position.set(0.08, 1.42, 0.21); g.add(syal2);
  for (const y of [1.55, 1.35]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.065), MB('#c8321f')); r.position.set(0.08, y, 0.215); g.add(r); }
  const mantel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.6, 16), MB('#1f5a4e')); mantel.position.set(0, 0.62, 0); g.add(mantel);   // mantel dawa
  for (const s of [-0.14, 0.14]) { const bot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.3), MB('#a3402a')); bot.position.set(s, 0.13, 0.05); g.add(bot); }
  const tas = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.12), MB('#a3402a')); tas.position.set(-0.4, 0.95, 0.08); g.add(tas);
  const tali = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.9, 0.03), MB('#6e2a1a')); tali.position.set(-0.12, 1.4, 0.2); tali.rotation.z = -0.55; g.add(tali);
  g.userData.maskot = 'sulam'; return g;
}
export function makeCakDarjo(extra = {}) { return makeChar(LOOK_DARJO, Object.assign({}, OPT_DARJO, extra)); }

export function makeAyam(r) {
  const vb = new VB();
  const c = r() < 0.5 ? '#ffffff' : '#c8743c';
  vb.box(0, 0.2, 0, 0.42, 0.34, 0.55, c).box(0, 0.45, 0.25, 0.26, 0.28, 0.26, c).box(0, 0.73, 0.27, 0.08, 0.12, 0.18, '#e63946');
  vb.box(0, 0.5, 0.42, 0.1, 0.07, 0.1, '#f4a261').box(0, 0.35, -0.3, 0.3, 0.28, 0.12, c === '#ffffff' ? '#e0e0e0' : '#7a3e1d');
  vb.box(-0.1, 0, 0, 0.06, 0.2, 0.06, '#f4a261').box(0.1, 0, 0, 0.06, 0.2, 0.06, '#f4a261');
  return vb.build();
}

// ---------------------------------------------------------------- dunia
export function createWorld(canvas, { onPick, onDekat, onMakhluk, manual = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // mode ringan otomatis untuk HP / perangkat lambat
  const RINGAN = manual ? false : (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, RINGAN ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // bayangan lembut lewat shadow.radius (lebih ringan dari VSM)
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;   // warna lembut ala film
  renderer.toneMappingExposure = 1.12;
  renderer.localClippingEnabled = true;   // untuk bangunan yang sedang dibangun

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#dfe6e4', 60, 165);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 2600);
  camera.position.set(34, 38, 40);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0, 2);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = false;
  controls.minDistance = 12;
  controls.maxDistance = 220;
  controls.maxPolarAngle = Math.PI * 0.42;
  controls.minPolarAngle = Math.PI * 0.12;
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
  controls.addEventListener('change', () => {
    const t = controls.target;
    const cx = THREE.MathUtils.clamp(t.x, BATAS.x0 + 8, BATAS.x1 - 8), cz = THREE.MathUtils.clamp(t.z, BATAS.z0 + 6, BATAS.z1 - 6);
    if (cx !== t.x || cz !== t.z) { camera.position.x += cx - t.x; camera.position.z += cz - t.z; t.x = cx; t.z = cz; }
  });

  const hemi = new THREE.HemisphereLight('#e4eef2', '#8b845c', 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe3bd', 2.6);
  sun.position.set(30, 50, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(RINGAN ? 1024 : 2048, RINGAN ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 140 });
  sun.shadow.bias = -0.0006; sun.shadow.radius = RINGAN ? 2 : 4;
  scene.add(sun); scene.add(sun.target);
  const sunOff = new THREE.Vector3(30, 50, 20);

  const statik = new THREE.Group(); scene.add(statik);
  const bangunanG = new THREE.Group(); scene.add(bangunanG);
  const nagaG = gaweNaga(); scene.add(nagaG);   // easter egg nogo segoro
  const tickBangunan = [];   // bagean bangunan sing gerak (mis. palang otomatis): o.userData.tick(t)
  const charsG = new THREE.Group(); scene.add(charsG);
  const awanG = new THREE.Group(); scene.add(awanG);

  const graph = buildGraph();
  const nodeKeys = [...graph.keys()];
  const chars = [];
  const ayam = [];
  let kota = null, maskot = null;
  const bangunanPos = new Map();
  let rintangan = [];   // tapak bangunan (untuk tabrakan & deteksi bangunan terdekat)
  let pohonPos = [];    // posisi pohon (untuk tabrakan)
  const animStatik = [];   // animasi obyek statis (plaza kedatangan)

  // ---------- lingkungan statis
  function buildStatic(footprints) {
    statik.clear();
    const r = rng(7);
    const tanah = new VB();
    const hijau = ['#a2b867', '#a7bc6b', '#9fb464'];
    for (let x = -32; x < 32; x += 2) for (let z = -32; z < 34; z += 2) {
      const cz = z + 1;
      if (cz > RIVER[0] && cz < RIVER[1]) continue;
      tanah.box(x + 1, -0.6, cz, 2, 0.6, 2, hijau[Math.floor(r() * 3)]);
    }
    const gt = tanah.build({ shadow: false }); gt.children.forEach(m => { m.castShadow = false; }); statik.add(gt);

    // ---- PLAZA KEDATANGAN (kota lama): panggonan karakter mudun. Paving bunder, kapsul kaca, kotak tulisan muter.
    animStatik.length = 0;
    const plaza = new VB();
    plaza.bola(0, -0.02, 0, 54, 0.14, 54, '#e8e2d4');
    for (const [r, c] of [[24, '#d6cdb9'], [17, '#efe9dc'], [10, '#d6cdb9'], [6.5, '#2f7d5b']]) plaza.bola(0, 0.1, 0, r * 2, 0.06 + (24 - r) * 0.002, r * 2, c);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; plaza.boxR(Math.sin(a) * 13.5, 0.15, Math.cos(a) * 13.5, 0.5, 0.04, 6.5, '#c9bfa8', a); }
    // lampu & bangku ngubengi
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + 0.13, x = Math.sin(a) * 20, z = Math.cos(a) * 20;
      plaza.box(x, 0.1, z, 0.22, 4, 0.22, '#2b2b2b').bola(x, 4.1, z, 0.7, 0.7, 0.7, 'lamp');
      if (k % 3 === 1) plaza.boxR(Math.sin(a + 0.13) * 21.5, 0.1, Math.cos(a + 0.13) * 21.5, 2.2, 0.5, 0.7, '#8a5a32', a); }
    // 4 gapura mlebu nang pinggir plaza (nyambung karo dalan protokol)
    const PUTIH = '#f6f2e8', TEAL = '#0f4c5c', EMAS = '#d9aa2b';
    for (const [x, z, ry] of [[0, -25, 0], [0, 25, 0], [-25, 0, Math.PI / 2], [25, 0, Math.PI / 2]]) {
      for (const s of [-1, 1]) plaza.boxR(x + (ry ? 0 : s * 4), 0.1, z + (ry ? s * 4 : 0), 1, 6, 1, TEAL, ry);
      plaza.boxR(x, 6.1, z, ry ? 1.2 : 9.4, 1, ry ? 9.4 : 1.2, TEAL, 0).boxR(x, 7.1, z, ry ? 1.4 : 9.8, 0.3, ry ? 9.8 : 1.4, EMAS, 0);
      for (const s of [-1, 1]) { const sg = signMesh('SIDOARJOVERSE', 7.4, 0.8, TEAL, '#ffd166'); sg.position.set(x + (ry ? s * 0.62 : 0), 6.6, z + (ry ? 0 : s * 0.62)); sg.rotation.y = ry + (s < 0 ? Math.PI : 0); statik.add(sg); }
    }
    // kapsul kaca nang tengah
    plaza.bola(0, 0.1, 0, 9, 0.5, 9, '#d9d4c7').bola(0, 0.4, 0, 7.4, 0.3, 7.4, '#16324f');
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; plaza.box(Math.sin(a) * 3.3, 0.6, Math.cos(a) * 3.3, 0.25, 7.2, 0.25, '#c7d3de'); }
    plaza.bola(0, 7.6, 0, 7.4, 0.5, 7.4, '#c7d3de').bola(0, 8, 0, 2, 1.2, 2, EMAS);
    statik.add(plaza.build());
    const kaca = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 7, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: '#bfe9ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    kaca.position.set(0, 4.1, 0); statik.add(kaca);
    const kubah = new THREE.Mesh(new THREE.SphereGeometry(3.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), kaca.material); kubah.position.set(0, 7.6, 0); kubah.scale.y = 0.5; statik.add(kubah);
    const sorot = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 7, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#7ff0ff', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    sorot.position.set(0, 4.1, 0); statik.add(sorot);
    const cincin = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.12, 8, 48), new THREE.MeshBasicMaterial({ color: '#7ff0ff' })); cincin.rotation.x = Math.PI / 2; statik.add(cincin);
    // tulisan sambutan nang njero kapsul (muter)
    const sambut = new THREE.Group(); sambut.position.set(0, 4.2, 0); statik.add(sambut);
    for (const ry of [0, Math.PI]) { const m = signMesh('SELAMAT DATANG', 4.4, 0.9, TEAL, '#ffffff'); m.material.side = THREE.DoubleSide; m.position.set(0, 0.6, 0); m.rotation.y = ry; sambut.add(m);
      const m2 = signMesh('nang SidoarjoVerse ✨', 4.4, 0.7, '#ffd166', TEAL); m2.position.set(0, -0.3, 0); m2.rotation.y = ry; sambut.add(m2); }
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4), new THREE.MeshStandardMaterial({ color: '#c7d3de' })); t.position.set(x * 0.7, 9.9, z * 0.7); statik.add(t); }
    animStatik.push(t => { sambut.rotation.y = -t * 0.5; sorot.material.opacity = 0.14 + Math.sin(t * 2.2) * 0.06; cincin.position.y = 0.6 + (t * 1.6 % 7); cincin.material.opacity = 1; });

    // pepohonan, hindari jalan, sungai, bangunan
    const pohonVB = new VB();
    const bebas = (x, z, m = 1.5) => {
      if (Math.abs(x) > 31 || z < -31 || z > 32) return false;
      if (Math.hypot(x, z) < 28) return false;   // plaza kedatangan
      if (z > RIVER[0] - 1 && z < RIVER[1] + 1) return false;
      for (const l of LINES) { if (Math.abs(z - l) < ROAD_W / 2 + m && Math.abs(x) <= EDGE + 1) return false; if (Math.abs(x - l) < ROAD_W / 2 + m && z <= (l === 0 ? 32 : 17)) return false; }
      for (const f of footprints) if (Math.abs(x - f.x) < f.w / 2 + m && Math.abs(z - f.z) < f.d / 2 + m) return false;
      return true;
    };
    let ditanam = 0;
    pohonPos = [];
    for (let i = 0; i < 900 && ditanam < 70; i++) {
      const x = (r() - 0.5) * 64, z = (r() - 0.5) * 66;
      if (!bebas(x, z)) continue;
      pohon(pohonVB, x, z, r, (z > 17 || Math.abs(x) > 27) && r() < 0.6 ? 'kelapa' : 'biasa');
      pohonPos.push([x, z]);
      ditanam++;
    }
    statik.add(pohonVB.build());
    pohonPos.push(...bangunKawasan(statik, kota, footprints, r));
    gaweAkses(footprints);
    bangunDaerah(statik, r, footprints, RINGAN);   // Sidoarjo asli: sawah, tambak, sungai, jalan, jembatan, rel & bandara rencana   // sawah, tambak, pantai, lahan rencana (skala 1:2 m)

    // ---- detail tanah: ribuan helai rumput, bunga kecil, batu bersegi, bukit di kejauhan
    const diJalan = (x, z, m) => {
      const lebar = ROAD_W / 2 + 0.6 + m;
      for (const l of LINES) { if (Math.abs(z - l) < lebar && Math.abs(x) <= EDGE + 0.5) return true; if (Math.abs(x - l) < lebar && z <= (l === 0 ? 31.5 : 16.5) && z >= -EDGE - 0.5) return true; }
      return z > RIVER[0] - 0.6 && z < RIVER[1] + 0.6;
    };
    const diBangunan = (x, z, m = 0.2) => footprints.some(f => Math.abs(x - f.x) < f.w / 2 + m && Math.abs(z - f.z) < f.d / 2 + m);
    const tabur = (geo, mat, n, cek, skala, warna) => {
      const im = new THREE.InstancedMesh(geo, mat, n); const o = new THREE.Object3D(); const cl = new THREE.Color(); let k = 0;
      for (let t = 0; t < n * 3 && k < n; t++) {
        const x = (r() - 0.5) * 63, z = (r() - 0.5) * 65;
        if (!cek(x, z)) continue;
        const sc = skala(); o.position.set(x, 0, z); o.rotation.set(0, r() * 6.28, (r() - 0.5) * 0.4); o.scale.set(sc, sc * (0.7 + r() * 0.7), sc); o.updateMatrix();
        im.setMatrixAt(k, o.matrix); if (warna) im.setColorAt(k, cl.set(warna[Math.floor(r() * warna.length)])); k++;
      }
      im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; statik.add(im); return im;
    };
    // rumput & kembang cilik dihapus (abot)
    const geoBatu = new THREE.DodecahedronGeometry(0.3, 0); geoBatu.translate(0, 0.12, 0);
    const batu = tabur(geoBatu, new THREE.MeshStandardMaterial({ color: '#bdb5a5', roughness: 0.95, flatShading: true }), 45,
      (x, z) => !diJalan(x, z, 0.8) && !diBangunan(x, z, 1) && !pohonPos.some(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 < 2), () => 0.6 + r() * 1.3);
    batu.castShadow = true;
    bangunHutan(statik, r, RINGAN, animStatik);   // hutan & gunung di luar batas kabupaten   // hutan larangan + pegunungan di batas luar (ganti bukit lama)

    // awan
    awanG.clear();
    for (let i = 0; i < 34; i++) {
      const vb = new VB();
      const n = 3 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) vb.bola(k * 1.8 - n, r() * 0.6, (r() - 0.5) * 2, 2.8 + r() * 1.5, 1.6 + r(), 2.4 + r() * 1.2, '~#fbf7ef');
      const c = vb.build({ shadow: false });
      c.children.forEach(m => { m.material = MAT_AWAN; });
      c.position.set(BATAS.x0 + r() * (BATAS.x1 - BATAS.x0), 150 + r() * 40, BATAS.z0 + r() * (BATAS.z1 - BATAS.z0)); c.scale.setScalar(2.4);
      c.userData.v = 0.4 + r() * 0.6;
      awanG.add(c);
    }
  }

  // ---------- bangunan
  // ---------- rumah warga (Rumahku): papan nama penghuni di atas rumah
  const rumahHolder = new Map(); let penghuniTerakhir = {}, kodeRumahSaya = '';
  function papanUntuk(h) {   // buat / perbarui papan nama satu rumah (hanya kalau isinya berubah)
    const d = h.userData.pick.data, p = penghuniTerakhir[d.id], saya = p && kodeRumahSaya && p.kode === kodeRumahSaya;
    const kunci = p ? (saya ? 'S' : 'P') + p.nama : 'K';
    if (h.userData.papanKunci === kunci && h.userData.papanRumah) return h.userData.papanRumah;
    const lama = h.userData.papanRumah; if (lama) { h.remove(lama); lama.material.map.dispose(); lama.material.dispose(); }
    const sp = p ? textSprite((saya ? '⭐ Rumahku · ' : '🏠 ') + p.nama, saya ? { bg: 'rgba(15,76,92,.96)', fg: '#ffd166', size: 0.9 } : { bg: 'rgba(255,255,255,.95)', fg: '#16324f', size: 0.8, border: '#2a9d8f' })
      : textSprite(h.userData.kawasan ? '🔑 Kosong' : '🔑 Kosong · ketuk untuk menempati', { bg: 'rgba(255,248,236,.95)', fg: '#8a5a00', size: 0.7, border: '#f2a33a' });
    h.userData.jarakPapan = p ? 60 : h.userData.kawasan ? 24 : 1e4;
    sp.position.set(0, h.userData.kawasan ? 4.7 : 3.55, 0); h.add(sp); h.userData.papanRumah = sp; h.userData.papanKunci = kunci;
    return sp;
  }
  function pasangPapanRumah() {
    for (const [id, h] of rumahHolder) {
      const p = penghuniTerakhir[id];
      h.userData.pick.data.penghuni = p || null;
      if (!h.userData.kawasan || p) papanUntuk(h);   // rumah perumahan yang kosong: papan dibuat saat kamera mendekat
      else if (h.userData.papanRumah && h.userData.papanKunci !== 'K') { const l = h.userData.papanRumah; h.remove(l); l.material.map.dispose(); l.material.dispose(); h.userData.papanRumah = null; h.userData.papanKunci = null; }
    }
  }
  let lodHitung = 0;
  // rumpun padi 3D yang rapat, hanya di sawah sekitar kamera (dipasang ulang saat kamera berpindah jauh)
  const PADI_N = RINGAN ? 5000 : 14000;
  const geoRumpun = (() => {   // satu rumpun = 5 helai daun melengkung keluar
    const daun = [];
    for (let i = 0; i < 5; i++) { const d = new THREE.ConeGeometry(0.035, 0.7, 3, 1).translate(0, 0.35, 0); d.rotateZ(0.32 + (i % 2) * 0.12); d.rotateY(i / 5 * Math.PI * 2); daun.push(d.toNonIndexed()); }
    return mergeGeometries(daun);
  })();
  const padiIM = new THREE.InstancedMesh(geoRumpun,
    new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: true, side: THREE.DoubleSide }), PADI_N);
  padiIM.count = 0; padiIM.frustumCulled = false; padiIM.receiveShadow = true; scene.add(padiIM);
  let padiPusat = null; const _o = new THREE.Object3D(), _c = new THREE.Color(), _cam = new THREE.Vector3();
  function aturPadi() {
    camera.getWorldDirection(_cam); const tx = camera.position.x + _cam.x * 28, tz = camera.position.z + _cam.z * 28;
    if (camera.position.y > 70) { padiIM.visible = false; return; }
    padiIM.visible = true;
    if (padiPusat && (padiPusat[0] - tx) ** 2 + (padiPusat[1] - tz) ** 2 < 20 * 20) return;
    padiPusat = [tx, tz]; let k = 0; const R = RINGAN ? 40 : 58, rr = rng(Math.round(tx) * 31 + Math.round(tz));
    for (const [cx, cz, c, uk = 1] of PETAK_SAWAH) {
      if ((cx - tx) ** 2 + (cz - tz) ** 2 > R * R || k >= PADI_N) continue;
      if (rintangan && rintangan.some(f => Math.abs(cx - f.x) < f.w / 2 + 12 * uk && Math.abs(cz - f.z) < f.d / 2 + 8 * uk)) continue;   // petak tertutup bangunan
      const kuning = c === '#d6c25a' || c === '#b8c95a';
      for (let x = -10.9 * uk - (uk < 1 ? 0.2 : 0); x <= 10.9 * uk; x += 0.55) for (let z = -6.9 * uk; z <= 6.9 * uk; z += 0.6) {
        if (k >= PADI_N) break;
        _o.position.set(cx + x + (rr() - 0.5) * 0.2, -0.02, cz + z + (rr() - 0.5) * 0.2); _o.rotation.set((rr() - 0.5) * 0.25, rr() * 6.28, (rr() - 0.5) * 0.25);
        const sk = 0.8 + rr() * 0.45; _o.scale.set(sk, sk * (0.85 + rr() * 0.4), sk); _o.updateMatrix(); padiIM.setMatrixAt(k, _o.matrix);
        padiIM.setColorAt(k, _c.set(kuning ? (rr() < 0.5 ? '#c9b24a' : '#b5a03c') : (rr() < 0.5 ? '#5f9a32' : '#7bb043')).multiplyScalar(0.85 + rr() * 0.3)); k++;
      }
    }
    padiIM.count = k; padiIM.instanceMatrix.needsUpdate = true; if (padiIM.instanceColor) padiIM.instanceColor.needsUpdate = true;
  }
  // rumput 3D sekitar kamera dihapus ben ringan
  function papanLod(cam) {   // papan nama rumah hanya tampil kalau kamera cukup dekat (1000 rumah)
    if (lodHitung++ % 5) return;
    for (const h of rumahHolder.values()) {
      const d2 = (h.position.x - cam.x) ** 2 + (h.position.z - cam.z) ** 2;
      if (h.userData.kawasan && !penghuniTerakhir[h.userData.pick.data.id]) {
        if (d2 < 24 * 24) papanUntuk(h).visible = true; else if (h.userData.papanRumah) h.userData.papanRumah.visible = false;
        continue;
      }
      const p = h.userData.papanRumah; if (p) { const r = h.userData.jarakPapan || 1e4; p.visible = d2 < r * r; }
    }
  }
  function buildBangunan() {
    rumahHolder.clear();
    bangunanG.clear(); tickBangunan.length = 0;
    bangunanPos.clear();
    const fps = [];
    // rumah perumahan: posisi dihitung dari kavling + nomor rumah, digambar sekaligus per blok (ringan untuk 1000 rumah)
    const tata = tataRumahBlok(), perBlok = new Map();
    for (const b of kota.bangunan || []) {
      if (!b.kawasan || b.tampil === false) continue;
      const pr = (kota.perumahan || []).find(p => p.blok === b.blok), K = pr && KAVLING_PERUMAHAN[pr.kavling], h = tata[(+b.no || 1) - 1];
      if (!K || !h) continue;
      b.x = K.x + h.x; b.z = K.z + h.z; b.rot = h.rot;
      const baris = Math.floor(pr.kavling / 5);   // digabung per baris kavling (5 blok) → sedikit draw call
      if (!perBlok.has(baris)) perBlok.set(baris, []);
      perBlok.get(baris).push(b);
    }
    const geoKena = new THREE.BoxGeometry(3.4, 4.0, 3.4).translate(0, 2.0, 0), matKena = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    for (const [blok, rs] of perBlok) {
      const vb = new VB(), vbMobil = new VB(), kena = new THREE.InstancedMesh(geoKena, matKena, rs.length), m4 = new THREE.Matrix4(), daftar = [];
      rs.forEach((b, k) => {
        const r = rng(b.id);
        if (kota.modelRumah === 'lama') rumahTerasLama(vb, b.x, b.z, b.rot, PALET_RUMAH[Math.floor(r() * PALET_RUMAH.length)], r);
        else rumahTeras(vb, b.x, b.z, b.rot, PALET_RUMAH[Math.floor(r() * PALET_RUMAH.length)], r, vbMobil, kendaraanRumah(b.id));
        m4.makeTranslation(b.x, 0, b.z); kena.setMatrixAt(k, m4);
        const holder = new THREE.Group(); holder.position.set(b.x, 0, b.z);
        holder.userData.pick = { jenis: 'bangunan', data: b }; holder.userData.kawasan = true;
        bangunanG.add(holder); daftar.push(holder);
        if (b.status === 'selesai') rumahHolder.set(b.id, holder);
        bangunanPos.set(b.id, new THREE.Vector3(b.x, 0, b.z));
        fps.push({ x: b.x, z: b.z, w: 3.1, d: 3.1, b });
      });
      const gr = vb.build(); gr.userData.barisKawasan = blok; bangunanG.add(gr);   // ditandai: video bisa "membangun" per baris
      if (vbMobil.parts.size) { const gm = vbMobil.build(); gm.userData.mobilKawasan = blok; bangunanG.add(gm); }
      kena.userData.pickList = daftar; kena.instanceMatrix.needsUpdate = true; kena.computeBoundingSphere(); bangunanG.add(kena);
    }
    for (const b of kota.bangunan || []) {
      if (b.tampil === false || b.kawasan) continue;
      const T0 = TIPE[b.tipe] || TIPE.rumah, T = T0.ukur ? Object.assign({}, T0, T0.ukur(b)) : T0;
      const rot = ((+b.rot || 0) % 360) * Math.PI / 180;
      const quarter = Math.round((+b.rot || 0) / 90) % 2 !== 0;
      const w = quarter ? T.d : T.w, d = quarter ? T.w : T.d;
      fps.push({ x: +b.x, z: +b.z, w, d, b, lewat: b.status === 'lahan' || ['alunalun', 'alunalunsda', 'lapangan', 'gapura', 'gapuramegah', 'pohonbesar', 'tuguplakat', 'tamanpenghargaan', 'festivalmitra', 'tugu', 'baliho', 'tuguemas', 'komplekapt', 'tugudarjo', 'pemancingan'].includes(b.tipe) });
      const holder = new THREE.Group();
      holder.position.set(+b.x, 0, +b.z);
      holder.userData.pick = { jenis: 'bangunan', data: b };
      const r = rng(b.id || b.nama);
      let model;
      if (b.status === 'lahan') {
        const vb = new VB();
        vb.box(0, 0, 0, T.w - 0.4, 0.1, T.d - 0.4, '#b08a5a');
        for (let i = 0; i < 6; i++) vb.box((r() - 0.5) * (T.w - 2), 0.1, (r() - 0.5) * (T.d - 2), 0.5 + r() * 0.6, 0.25, 0.5 + r() * 0.6, '#9a7548');
        pagarKeliling(vb, T.w - 0.6, T.d - 0.6, '#d9c7a3');
        vb.box(0, 0, T.d / 2 - 0.2, 0.15, 1.5, 0.15, '#6b4a2a').box(0, 1.2, T.d / 2 - 0.2, 1.8, 0.8, 0.1, '#f4ecd8');
        model = vb.build();
        const lb = textSprite('Lahan: ' + b.nama, { bg: 'rgba(244,236,216,.95)', fg: '#5c4033', size: 0.8 });
        lb.position.set(0, 2.6, 0); holder.add(lb);
      } else {
        const vb = new VB(); const ex = [];
        T.build(vb, b, ex, r);
        model = vb.build();
        ex.forEach(e => { e.userData.exPadat = true; model.add(e); });
        model.traverse(o => { if (o.userData.tick) tickBangunan.push(o); });
        const p = b.status === 'dibangun' ? Math.max(0.15, Math.min(1, (+b.progres || 0) / 100)) : 1;
        if (p < 1) {
          const box = new THREE.Box3().setFromObject(model);
          const H = box.max.y;
          // tampilkan bangunan setinggi progres (dipotong bidang horizontal), bukan digepengkan
          const tinggiPotong = Math.max(0.25, H * p);
          const potong = [new THREE.Plane(new THREE.Vector3(0, -1, 0), tinggiPotong)];
          model.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = potong; o.material.clipShadows = true; } });
          const sv = new VB();
          const kaki = [[box.min.x - 0.3, box.min.z - 0.3], [box.max.x + 0.3, box.min.z - 0.3], [box.min.x - 0.3, box.max.z + 0.3], [box.max.x + 0.3, box.max.z + 0.3]];
          for (const [x, z] of kaki) sv.box(x, 0, z, 0.14, H + 0.4, 0.14, '#f2a33a');
          for (let y = 1.2; y < H + 0.4; y += 1.4) {
            sv.box((box.min.x + box.max.x) / 2, y, box.min.z - 0.3, box.max.x - box.min.x + 0.6, 0.1, 0.1, '#f2a33a');
            sv.box((box.min.x + box.max.x) / 2, y, box.max.z + 0.3, box.max.x - box.min.x + 0.6, 0.1, 0.1, '#f2a33a');
            sv.box(box.min.x - 0.3, y, (box.min.z + box.max.z) / 2, 0.1, 0.1, box.max.z - box.min.z + 0.6, '#f2a33a');
            sv.box(box.max.x + 0.3, y, (box.min.z + box.max.z) / 2, 0.1, 0.1, box.max.z - box.min.z + 0.6, '#f2a33a');
          }
          for (let i = 0; i < 4; i++) sv.box(box.max.x - 0.6 - i * 0.5, 0, box.max.z + 1.0, 0.45, 0.3, 0.9, '#9e9e9e');
          holder.add(sv.build());
          const lb = textSprite(`🚧 Dibangun ${Math.round(p * 100)}%`, { bg: 'rgba(255,209,102,.96)', fg: '#3d2a00', size: 0.85 });
          lb.position.set(0, H + 0.8, 0); holder.add(lb);
        }
      }
      holder.add(model);
      holder.rotation.y = -rot;
      bangunanG.add(holder);
      if (b.id) bangunanPos.set(b.id, new THREE.Vector3(+b.x, 0, +b.z));
      if (b.huni && b.id && b.status === 'selesai') rumahHolder.set(b.id, holder);
    }
    // papan pengumuman (isi diatur admin)
    const pp = Object.assign({}, PAPAN_BAWAAN, kota.papan || {});
    if (pp.tampil !== false) {
      const papan = buatPapan(pp);
      const px = +pp.x, pz = +pp.z;
      papan.position.set(px, 0, pz); papan.rotation.y = (+pp.rot || 45) * Math.PI / 180;
      const data = { id: 'papan', nama: pp.judul || 'Pengumuman', ket: pp.isi || '', status: 'selesai', papan: true };
      papan.userData.pick = { jenis: 'bangunan', data };
      bangunanG.add(papan);
      fps.push({ x: px, z: pz, w: 2.8, d: 1.4, b: data });
      bangunanPos.set('papan', new THREE.Vector3(px, 0, pz));
    }
    return fps;
  }

  // ---------- karakter
  function nearestNode(x, z) {
    let best = null, bd = 1e9;
    for (const n of graph.values()) { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = n.k; } }
    return best;
  }

  function spawn(look, opt, info, r) {
    const g = makeChar(look, opt);
    const s = opt.skala || 0.62;
    g.scale.setScalar(s);
    const lbl = textSprite(info.label, info.labelStyle);
    lbl.position.y = 2.95; lbl.scale.multiplyScalar(1 / s * 0.82);
    g.add(lbl);
    g.userData.pick = { jenis: info.jenis, data: info.data };
    const start = nodeKeys[Math.floor(r() * nodeKeys.length)];
    const n = graph.get(start);
    g.position.set(n.x, 0, n.z);
    const c = { g, from: start, to: null, t: 0, speed: 1.4 + r() * 0.9, wait: r() * 3, path: [], mode: 'jalan', tujuan: null, phase: r() * 10, r };
    charsG.add(g);
    chars.push(c);
    return c;
  }

  // jabatan: { [kode]: 'Ketua RT Blok A' }
  function setWarga(list, kodeSaya, jabatan = {}) {
    const lama = pemain ? { pos: pemain.g.position.clone(), rot: pemain.g.rotation.y } : null;
    pemain = null;
    for (const c of chars.splice(0)) charsG.remove(c.g);
    const r = rng(42);
    // maskot
    const m = (kota && kota.maskot) || { nama: 'Cak Darjo' };
    maskot = spawn(LOOK_DARJO, Object.assign({}, OPT_DARJO, { skala: 0.74 }),
      { label: '★ ' + m.nama, labelStyle: { bg: 'rgba(242,140,40,.97)', fg: '#fff', size: 0.95 }, jenis: 'maskot', data: m }, r);
    maskot.speed = 1.6;
    for (const w of list || []) {
      const saya = w.kode && w.kode === kodeSaya;
      const jab = w.kode && jabatan[w.kode];
      const label = (jab ? `🎖 ${jab} · ` : '') + (saya ? '⭐ ' : '') + w.nama;
      const style = jab ? { bg: 'rgba(230,180,34,.97)', fg: '#3b2a00', size: 0.88, border: '#8a6500' }
        : saya ? { bg: 'rgba(15,76,92,.96)', fg: '#ffd166', size: 0.9 } : { bg: 'rgba(255,255,255,.93)', fg: '#16324f', size: 0.75 };
      spawn(lookFor(w), jab ? { selempang: '#e6b422', skala: 0.68 } : {}, {
        label, labelStyle: style, jenis: 'warga', data: Object.assign({}, w, jab ? { jabatan: jab } : {}),
      }, r);
    }
    if (pemainKode) {
      const c = chars.find(x => x.g.userData.pick.data && x.g.userData.pick.data.kode === pemainKode);
      if (c) { pasangPemain(c); if (lama) { c.g.position.copy(lama.pos); c.g.rotation.y = lama.rot; } }
      else { pemainKode = null; ikuti = null; aturKontrolMain(false); }
    }
    // ayam berkeliaran
    for (const a of ayam.splice(0)) charsG.remove(a.g);
    const ra = rng(9);
    const pusat = [[16, -3], [3, 3], [-14, 19], [27, -12]];
    const nAyam = Math.max(0, Math.min(20, +(kota && kota.ayam) || 0));
    for (let i = 0; i < nAyam; i++) {
      const g = makeAyam(ra); g.scale.setScalar(0.8);
      const [cx, cz] = pusat[i % pusat.length];
      g.position.set(cx + (ra() - 0.5) * 3, 0, cz + (ra() - 0.5) * 3);
      charsG.add(g);
      ayam.push({ g, cx, cz, tx: g.position.x, tz: g.position.z, wait: ra() * 2, ra });
    }
    jadwalMaskot();
    for (const [kode, e] of [...tamu]) { tamu.delete(kode); if (e.w) pasangTamu(kode, { w: e.w, x: e.tx, z: e.tz, ry: e.ry, j: e.jalan }); }
  }

  function jadwalMaskot() {
    if (!maskot || !kota || !kota.maskot) return;
    const j = kota.maskot.jadwal || [];
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const menit = now.getHours() * 60 + now.getMinutes();
    const toM = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
    const slot = j.find(s => { const a = toM(s.mulai), b = toM(s.selesai); return a <= b ? (menit >= a && menit < b) : (menit >= a || menit < b); });
    maskot.slot = slot || null;
    maskot.path = [];
    if (slot && slot.lok !== 'keliling' && bangunanPos.has(slot.lok)) {
      const p = bangunanPos.get(slot.lok);
      maskot.mode = 'tuju';
      maskot.tujuan = nearestNode(p.x, p.z);
      maskot.hadap = p;
    } else { maskot.mode = 'jalan'; maskot.tujuan = null; }
  }
  setInterval(jadwalMaskot, 30000);

  function stepChar(c, dt, t) {
    if (c.dikontrol) return;
    const a = c.g.userData.anim;
    if (!c.to) {
      if (c.wait > 0) {
        c.wait -= dt;
        a.legs.forEach(l => { l.rotation.x *= 0.8; }); a.arms.forEach(l => { l.rotation.x *= 0.8; });
        if (c.mode === 'tuju' && c.from === c.tujuan && c.hadap) {
          const ang = Math.atan2(c.hadap.x - c.g.position.x, c.hadap.z - c.g.position.z);
          let df = ang - c.g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df));
          c.g.rotation.y += df * 0.1;
        }
        return;
      }
      const cur = graph.get(c.from);
      if (c.mode === 'tuju' && c.tujuan) {
        if (c.from === c.tujuan) { c.wait = 4; return; }
        if (!c.path.length) c.path = bfs(graph, c.from, c.tujuan);
        c.to = c.path.shift() || null;
      } else {
        const nb = [...cur.n];
        let pilih = nb.filter(k => k !== c.prev);
        if (!pilih.length) pilih = nb;
        c.to = pilih[Math.floor(c.r() * pilih.length)];
      }
      if (!c.to) { c.wait = 2; return; }
      c.t = 0;
      const A = graph.get(c.from), B = graph.get(c.to);
      c.len = Math.hypot(B.x - A.x, B.z - A.z);
    }
    const A = graph.get(c.from), B = graph.get(c.to);
    c.t += dt * c.speed / c.len;
    const dx = (B.x - A.x) / c.len, dz = (B.z - A.z) / c.len;
    const k = Math.min(1, c.t);
    const off = 0.85; // jalan di sisi kiri jalan
    c.g.position.set(A.x + (B.x - A.x) * k - dz * off, 0, A.z + (B.z - A.z) * k + dx * off);
    const ang = Math.atan2(dx, dz);
    let diff = ang - c.g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    c.g.rotation.y += diff * Math.min(1, dt * 10);
    const sw = Math.sin((t + c.phase) * c.speed * 5) * 0.6;
    a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw; a.arms[0].rotation.x = -sw; a.arms[1].rotation.x = sw;
    c.g.position.y = Math.abs(Math.cos((t + c.phase) * c.speed * 5)) * 0.04;
    if (c.t >= 1) {
      c.prev = c.from; c.from = c.to; c.to = null;
      if (c.mode === 'jalan' && c.r() < 0.25) c.wait = 1 + c.r() * 3;
      if (c.mode === 'tuju' && c.from === c.tujuan) { c.wait = 6; c.path = []; }
    }
  }

  function stepAyam(a, dt, t) {
    const p = a.g.position;
    if (a.wait > 0) { a.wait -= dt; p.y = 0; return; }
    const dx = a.tx - p.x, dz = a.tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.1) { a.wait = 0.5 + a.ra() * 2.5; a.tx = a.cx + (a.ra() - 0.5) * 4; a.tz = a.cz + (a.ra() - 0.5) * 4; return; }
    const v = Math.min(d, dt * 1.2);
    p.x += dx / d * v; p.z += dz / d * v;
    p.y = Math.abs(Math.sin(t * 14)) * 0.08;
    a.g.rotation.y = Math.atan2(dx, dz);
  }

  // ---------- hujan (ikut cuaca asli Sidoarjo; diatur dari main.js / video)
  let hujan = 0;
  const N_HUJAN = RINGAN ? 700 : 1600;
  const posHujan = new Float32Array(N_HUJAN * 6), velHujan = new Float32Array(N_HUJAN);
  const geoHujan = new THREE.BufferGeometry(); geoHujan.setAttribute('position', new THREE.BufferAttribute(posHujan, 3));
  const tetes = new THREE.LineSegments(geoHujan, new THREE.LineBasicMaterial({ color: '#cfe0f0', transparent: true, opacity: 0.55, fog: false }));
  tetes.frustumCulled = false; tetes.visible = false; scene.add(tetes);
  const rh = rng(77);
  for (let i = 0; i < N_HUJAN; i++) { posHujan[i * 6] = (rh() - 0.5) * 70; posHujan[i * 6 + 1] = rh() * 30; posHujan[i * 6 + 2] = (rh() - 0.5) * 70; velHujan[i] = 22 + rh() * 10; }
  function stepHujan(dt) {
    if (!hujan) return;
    const cx = controls.target.x, cz = controls.target.z, n = Math.floor(N_HUJAN * Math.min(1, 0.25 + hujan * 0.75));
    geoHujan.setDrawRange(0, n * 2);
    for (let i = 0; i < n; i++) {
      const j = i * 6; let y = posHujan[j + 1] - velHujan[i] * dt;
      if (y < 0) { y += 30; posHujan[j] = cx + (rh() - 0.5) * 70; posHujan[j + 2] = cz + (rh() - 0.5) * 70; }
      posHujan[j + 1] = y; posHujan[j + 3] = posHujan[j] - 0.12; posHujan[j + 4] = y + 0.9; posHujan[j + 5] = posHujan[j + 2];
    }
    geoHujan.attributes.position.needsUpdate = true;
  }
  function setHujan(k) { hujan = Math.max(0, Math.min(1, +k || 0)); tetes.visible = hujan > 0; updateLangit(); }

  // ---------- siang & malam (WIB)
  const LANGIT = [
    [0, '#1b2440', 0.3, 0.18], [4.5, '#263052', 0.35, 0.18], [5.5, '#f0c3a0', 0.9, 1.0], [7, '#d6e2e4', 1.4, 2.3],
    [15, '#d6e2e4', 1.5, 2.6], [17.2, '#f1bf93', 1.1, 1.6], [18.4, '#4a4a70', 0.55, 0.45], [19.5, '#1b2440', 0.32, 0.18], [24, '#1b2440', 0.3, 0.18],
  ];
  const cA = new THREE.Color(), cB = new THREE.Color();
  let malam = false, lampuMati = false;
  const cvLangit = document.createElement('canvas'); cvLangit.width = 4; cvLangit.height = 256;
  const texLangit = new THREE.CanvasTexture(cvLangit); texLangit.colorSpace = THREE.SRGBColorSpace;
  function langitGradasi(bawah, gelapMalam) {
    const x = cvLangit.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
    const atas = bawah.clone().lerp(new THREE.Color(gelapMalam ? '#0d1330' : '#8fb9d6'), gelapMalam ? 0.6 : 0.55);
    gr.addColorStop(0, '#' + atas.getHexString()); gr.addColorStop(0.62, '#' + bawah.getHexString()); gr.addColorStop(1, '#' + bawah.getHexString());
    x.fillStyle = gr; x.fillRect(0, 0, 4, 256); texLangit.needsUpdate = true; return texLangit;
  }
  let jamTetap = null; // dipakai mode video: jam langit tetap
  let kabutSkala = 1;   // mode video: kabut bisa dibuat lebih jauh untuk shot udara
  function updateLangit() {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
    const h = jamTetap ?? (now.getHours() + now.getMinutes() / 60);
    let i = 0; while (i < LANGIT.length - 2 && LANGIT[i + 1][0] <= h) i++;
    const [h0, c0, e0, s0] = LANGIT[i], [h1, c1, e1, s1] = LANGIT[i + 1];
    const k = (h - h0) / (h1 - h0 || 1);
    malam = h < 5.6 || h >= 18.2;
    cA.set(c0).lerp(cB.set(c1), k);
    scene.fog.color.copy(cA); scene.background = langitGradasi(cA, malam);
    hemi.intensity = (e0 + (e1 - e0) * k) * (1 - hujan * 0.25);
    sun.intensity = (s0 + (s1 - s0) * k) * (1 - hujan * 0.7);
    if (hujan) { cA.lerp(cB.set('#8f9ba4'), hujan * 0.3); scene.fog.color.copy(cA); scene.background = langitGradasi(cA, malam); }
    warnaGunung(scene.fog.color, malam);
    scene.fog.near = (60 - hujan * 12) * kabutSkala; scene.fog.far = (165 - hujan * 30) * kabutSkala;
    const ang = ((h - 6) / 12) * Math.PI;
    sunOff.set(Math.cos(ang) * 40, Math.max(12, Math.sin(ang) * 55), 22);
    sun.position.copy(sunOff).add(sun.target.position);
    sun.color.set(h < 6 || h > 18.5 ? '#9fb4ff' : h < 8 || h > 16.5 ? '#ffc98f' : '#ffe3bd');
    const glow = malam ? '#ffcf6b' : '#000000';
    winMat.emissive.set(glow); winMat.emissiveIntensity = malam ? 0.9 : 0; kacaMenara.emissive.set(glow); kacaMenara.emissiveIntensity = malam ? 0.55 : 0;
    const nyala = malam && !lampuMati;   // lampuMati: hanya untuk adegan video "sebelum ada lampu"
    lampMat.emissive.set(nyala ? '#ffe0a0' : '#000'); lampMat.emissiveIntensity = nyala ? 1.3 : 0;
    MAT_PENDAR.visible = MAT_SINAR.visible = nyala;
    return { jam: h, malam };
  }
  setInterval(updateLangit, 30000);

  // ---------- interaksi
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved > 8 || performance.now() - down.t > 500) { down = null; return; }
    down = null;
    const rc = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects([charsG, bangunanG, nagaG], true);
    for (const h of hits) {
      if (h.object.userData.pickList && h.instanceId != null) { const o = h.object.userData.pickList[h.instanceId]; onPick && onPick(o.userData.pick, o); return; }
      let o = h.object;
      while (o && !o.userData.pick) o = o.parent;
      if (o) { onPick && onPick(o.userData.pick, o); return; }
    }
    onPick && onPick(null);
  });

  let fokus = null;
  function fokusKe(x, z) { fokus = { x, z, t: 0, sx: controls.target.x, sz: controls.target.z, cx: camera.position.x, cz: camera.position.z }; }

  let sudahUkur = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!sudahUkur) {
      sudahUkur = true;
      const jarak = w / h < 0.8 ? 84 : 66; // HP potret butuh kamera lebih jauh
      camera.position.copy(controls.target).add(new THREE.Vector3(34, 38, 40).setLength(jarak));
    }
  }
  new ResizeObserver(resize).observe(canvas);

  let ikuti = null;
  // ---------- MODE JALAN-JALAN: pemilik KTP menggerakkan karakternya sendiri
  let pemain = null, pemainKode = null, dekatId = null;
  const masukan = { x: 0, y: 0 };
  const _f = new THREE.Vector3();
  // TABRAKAN: tembok, pager, gedung, omah asli (kotak VB sing dhuwure sak awak + mesh bangunan), disimpen nang kisi 8 m
  const SEL = 8; let kisiPadat = new Map();
  const _bx = new THREE.Box3(), _v3 = new THREE.Vector3();
  function susunPadat() {
    kisiPadat = new Map();
    const tambah = (x0, z0, x1, z1) => {
      if (x1 - x0 > 120 || z1 - z0 > 120) return;
      for (let i = Math.floor(x0 / SEL); i <= Math.floor(x1 / SEL); i++) for (let k = Math.floor(z0 / SEL); k <= Math.floor(z1 / SEL); k++) {
        const kunci = i * 100003 + k; let l = kisiPadat.get(kunci); if (!l) kisiPadat.set(kunci, l = []); l.push([x0, z0, x1, z1]);
      }
    };
    for (const root of [statik, bangunanG]) {
      root.updateMatrixWorld(true);
      root.traverse(o => {
        if (o.userData.lewat) return;
        if (o.userData.padat) {
          const m = o.matrixWorld.elements;
          for (const [a, b, c, d] of o.userData.padat) {
            let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
            for (const [px, pz] of [[a, b], [c, b], [a, d], [c, d]]) { const wx = m[0] * px + m[8] * pz + m[12], wz = m[2] * px + m[10] * pz + m[14]; x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz); }
            tambah(x0, z0, x1, z1);
          }
        } else if (o.userData.exPadat && o.isMesh && !o.isInstancedMesh) {
          let lewat = false; for (let q = o.parent; q; q = q.parent) if (q.userData.lewat) { lewat = true; break; }
          if (lewat) return;
          _bx.setFromObject(o);
          if (_bx.max.y > 1.2 && _bx.min.y < 1.3) tambah(_bx.min.x, _bx.min.z, _bx.max.x, _bx.max.z);
        }
      });
    }
  }
  function bisaDi(x, z, r = 0.3) {   // kabeh iso diliwati (dalan, kali, sawah, wit) kejaba tembok/gedung/pager & pinggir peta
    if (!diPeta(x, z, 2)) return false;
    const l = kisiPadat.get(Math.floor(x / SEL) * 100003 + Math.floor(z / SEL));
    if (l) for (const [x0, z0, x1, z1] of l) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return false;
    if (r > 0.3) for (const [dx, dz] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {   // kendaraan: cek pinggire (iso beda sel)
      const l2 = kisiPadat.get(Math.floor((x + dx) / SEL) * 100003 + Math.floor((z + dz) / SEL));
      if (l2 && l2 !== l) for (const [x0, z0, x1, z1] of l2) if (x + dx > x0 && x + dx < x1 && z + dz > z0 && z + dz < z1) return false;
    }
    return true;
  }
  // ---------- Mode Ramai: warga lain yang sedang online (data dari ramai.js)
  const tamu = new Map();   // kode -> { c, sendiri, tx, tz, ry, jalan, w }
  function cariChar(kode) { return chars.find(x => x.g.userData.pick.data && x.g.userData.pick.data.kode === kode); }
  function lepasChar(c) {
    c.dikontrol = false; c.to = null; c.path = []; c.wait = 1;
    c.from = nearestNode(c.g.position.x, c.g.position.z); c.g.position.y = 0;
  }
  function pasangTamu(kode, d) {
    let e = tamu.get(kode);
    if (e && !chars.includes(e.c)) { tamu.delete(kode); e = null; }   // peta baru saja dibangun ulang
    if (!e) {
      let c = cariChar(kode), sendiri = false;
      if (c && c === pemain) return;
      if (!c) {
        c = spawn(lookFor(d.w), {}, { label: '🟢 ' + d.w.nama, labelStyle: { bg: 'rgba(22,130,90,.96)', fg: '#fff', size: 0.85 }, jenis: 'warga', data: d.w }, rng(kode));
        sendiri = true;
      }
      c.dikontrol = true; c.to = null; c.path = [];
      c.g.position.set(d.x, 0, d.z); c.g.rotation.y = d.ry || 0;
      e = { c, sendiri }; tamu.set(kode, e);
    }
    Object.assign(e, { tx: d.x, tz: d.z, ry: d.ry || 0, jalan: !!d.j, w: d.w });
  }
  function hapusTamu(kode) {
    const e = tamu.get(kode); if (!e) return;
    tamu.delete(kode);
    if (e.sendiri) { const i = chars.indexOf(e.c); if (i >= 0) chars.splice(i, 1); charsG.remove(e.c.g); }
    else if (chars.includes(e.c)) lepasChar(e.c);
  }
  let waktuKini = 0;
  function stepTamu(dt, t) {
    for (const e of tamu.values()) {
      const p = e.c.g.position, a = e.c.g.userData.anim;
      const dx = e.tx - p.x, dz = e.tz - p.z, jarak = Math.hypot(dx, dz);
      if (jarak > 12) { p.x = e.tx; p.z = e.tz; } else { const k = Math.min(1, dt * 7); p.x += dx * k; p.z += dz * k; }
      let df = e.ry - e.c.g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); e.c.g.rotation.y += df * Math.min(1, dt * 10);
      const jalan = e.jalan || jarak > 0.08, sw = jalan ? Math.sin(t * 11) * 0.7 : 0;
      a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw; a.arms[0].rotation.x = -sw; a.arms[1].rotation.x = sw;
      const diJembatan = Math.abs(p.x) < 1.8 && p.z > 19.9 && p.z < 26.1;
      p.y = (diJembatan ? 0.3 : 0) + (jalan ? Math.abs(Math.cos(t * 11)) * 0.05 : 0);
    }
    // gelembung chat menghilang setelah 5 detik
    for (const c of chars) { const gb = c.g.userData.gelembung; if (gb && t > gb.userData.sampai) { c.g.remove(gb); gb.material.map.dispose(); gb.material.dispose(); c.g.userData.gelembung = null; } }
  }
  function gelembung(kode, teks) {
    const c = kode === null ? pemain : cariChar(kode); if (!c) return;
    const lama = c.g.userData.gelembung; if (lama) c.g.remove(lama);
    const sp = gelembungSprite(teks), s = c.g.scale.x || 0.62;
    sp.position.y = 3.6; sp.scale.multiplyScalar(1 / s * 0.82); sp.userData.sampai = waktuKini + 5;
    c.g.add(sp); c.g.userData.gelembung = sp;
  }

  let motor = null;   // { g, v, belok } nek pemain numpak motor
  function numpakMotor(on) {
    if (motor) { scene.remove(motor.g); motor.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); motor = null; }
    if (pemain) { const a = pemain.g.userData.anim; a.legs.forEach(l => l.rotation.set(0, 0, 0)); a.arms.forEach(l => l.rotation.set(0, 0, 0)); pemain.g.position.y = 0; pemain.g.rotation.z = 0; }
    if (!on || !pemain) return false;
    const warna = ['#e63946', '#1d4e89', '#f4a261', '#2a9d8f', '#1b1b1f', '#f1f1f1'][[...String(pemainKode || '')].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 6];
    motor = { g: gaweMotor(warna), v: 0, belok: 0 }; scene.add(motor.g);
    return true;
  }
  function stepMotor(dt, t) {
    const c = pemain, a = c.g.userData.anim, p = c.g.position, m = motor;
    const mag = Math.min(1, Math.hypot(masukan.x, masukan.y));
    let target = 0, belok = 0;
    if (mag > 0.08) {
      _f.subVectors(controls.target, camera.position); _f.y = 0; _f.normalize();
      const dx = _f.x * -masukan.y - _f.z * masukan.x, dz = _f.z * -masukan.y + _f.x * masukan.x;
      let df = Math.atan2(dx, dz) - c.g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df));
      const mundur = Math.abs(df) > 2.6 && m.v < 3;                       // joystick ngadhep mburi pas alon = mundur
      if (mundur) target = -4 * mag;
      else { target = 16 * mag * Math.max(0.35, Math.cos(df / 2)); belok = Math.max(-1, Math.min(1, df * 2)); }
    }
    const acc = target > m.v ? 6 : 12;
    m.v += Math.max(-acc * dt, Math.min(acc * dt, target - m.v));
    m.belok += (belok - m.belok) * Math.min(1, dt * 6);
    c.g.rotation.y += m.belok * dt * (1.2 + Math.min(1, Math.abs(m.v) / 8) * 1.6) * Math.sign(m.v || 1) * (Math.abs(m.v) > 0.3 ? 1 : 0);
    const ry = c.g.rotation.y, nx = p.x + Math.sin(ry) * m.v * dt, nz = p.z + Math.cos(ry) * m.v * dt;
    const R = 0.75; if (!bisaDi(p.x, p.z, R) || bisaDi(nx, nz, R)) { p.x = nx; p.z = nz; } else if (bisaDi(nx, p.z, R)) { p.x = nx; m.v *= 0.6; } else if (bisaDi(p.x, nz, R)) { p.z = nz; m.v *= 0.6; } else m.v = 0;
    const miring = -m.belok * Math.min(1, Math.abs(m.v) / 12) * 0.32;
    m.g.position.set(p.x + Math.sin(ry) * 0.3, 0, p.z + Math.cos(ry) * 0.3); m.g.rotation.set(0, ry, 0); m.g.rotateZ(miring);
    for (const r of m.g.userData.roda) r.rotation.x += m.v * dt / 0.36;
    // pose numpak: lungguh nang sadel, sikil nang pijakan, tangan nyekel stang
    p.y = 0.12 + (Math.abs(m.v) > 1 ? Math.sin(t * 30) * 0.008 : 0);
    c.g.rotation.z = miring;
    a.legs.forEach(l => l.rotation.set(-1.15, 0, 0)); a.arms.forEach((l, i) => l.rotation.set(-1.25, 0, (l.position.x > 0 ? 1 : -1) * 0.12));
  }
  function stepPemain(dt, t) {
    if (motor) { stepMotor(dt, t); return dekatBangunan(); }
    const c = pemain, a = c.g.userData.anim, p = c.g.position;
    const mag = Math.min(1, Math.hypot(masukan.x, masukan.y));
    let jalan = false;
    if (mag > 0.08) {
      _f.subVectors(controls.target, camera.position); _f.y = 0; _f.normalize();
      const dx = _f.x * -masukan.y - _f.z * masukan.x, dz = _f.z * -masukan.y + _f.x * masukan.x;
      const l = Math.hypot(dx, dz) || 1, v = 7 * mag * dt;
      const nx = p.x + dx / l * v, nz = p.z + dz / l * v;
      const terjebak = !bisaDi(p.x, p.z);
      if (terjebak || bisaDi(nx, nz)) { p.x = nx; p.z = nz; jalan = true; }
      else if (bisaDi(nx, p.z)) { p.x = nx; jalan = true; }
      else if (bisaDi(p.x, nz)) { p.z = nz; jalan = true; }
      let df = Math.atan2(dx, dz) - c.g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df));
      c.g.rotation.y += df * Math.min(1, dt * 12);
    }
    const sw = jalan ? Math.sin(t * 11) * 0.7 * mag : 0;
    a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw; a.arms[0].rotation.x = -sw; a.arms[1].rotation.x = sw;
    const diJembatan = Math.abs(p.x) < 1.8 && p.z > 19.9 && p.z < 26.1;
    p.y = (diJembatan ? 0.3 : 0) + (jalan ? Math.abs(Math.cos(t * 11)) * 0.05 : 0);
    dekatBangunan();
  }
  // peringatan makhluk hutan larangan: pemain cedhak (< 13 m) → onMakhluk(jenis, jarak); saben makhluk paling sering 20 detik sekali
  function cekMakhluk() {
    if (!onMakhluk) return;
    const p = pemain.g.position, now = performance.now();
    for (const m of MAKHLUK_HUTAN) {
      const d = Math.hypot(m.g.position.x - p.x, m.g.position.z - p.z);
      if (d < 13 && now - (m.akhir || 0) > 20000) { m.akhir = now; onMakhluk(m.jenis, d); break; }
    }
  }
  function dekatBangunan() {
    cekMakhluk();
    const p = pemain.g.position;
    // bangunan terdekat
    let best = null, bd = 2;
    for (const f of rintangan) {
      const d = Math.hypot(Math.max(0, Math.abs(p.x - f.x) - f.w / 2), Math.max(0, Math.abs(p.z - f.z) - f.d / 2));
      if (d < bd) { bd = d; best = f; }
    }
    const id = best ? (best.b.id || best.b.nama) : null;
    if (id !== dekatId) { dekatId = id; onDekat && onDekat(best ? best.b : null); }
  }
  function aturKontrolMain(aktif) {
    controls.enablePan = !aktif;
    controls.mouseButtons = aktif ? { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
      : { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    controls.touches = aktif ? { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE } : { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
  }
  function pasangPemain(c) {
    pemain = c; c.dikontrol = true; c.to = null; c.path = [];
    ikuti = c.g;
  }

  const timer = new THREE.Timer(); timer.connect(document);
  function langkah(dt, t, kameraManual) {
    for (const c of chars) { stepChar(c, dt, t); if (c.g.userData.tick) c.g.userData.tick(t); }
    for (const o of tickBangunan) o.userData.tick(t);
    nagaG.userData.obah(t);
    waktuKini = t;
    if (pemain) { stepPemain(dt, t); if (pemain.mudun > 0) { pemain.mudun = Math.max(0, pemain.mudun - dt * 5); pemain.g.position.y = pemain.mudun; } }
    stepTamu(dt, t);
    stepHujan(dt);
    for (const a of ayam) stepAyam(a, dt, t);
    for (const c of awanG.children) { c.position.x += c.userData.v * dt; if (c.position.x > BATAS.x1 + 100) c.position.x = BATAS.x0 - 100; }
    stepBangjo(t);
    for (const f of animStatik) f(t);
    aturPadi();
    if (!kameraManual) {   // matahari & bayangan ikut area yang sedang dilihat (peta sekarang luas)
      const tg = controls.target; sun.target.position.set(tg.x, 0, tg.z); sun.position.x = tg.x + sunOff.x; sun.position.z = tg.z + sunOff.z;
      sun.target.updateMatrixWorld();
      papanLod(camera.position);
      // kabut menyesuaikan jarak kamera: dekat = suasana berkabut, jauh = peta luas tetap terlihat
      const jk = Math.max(1, camera.position.distanceTo(tg) / 55) * kabutSkala;
      scene.fog.near = (60 - hujan * 12) * jk; scene.fog.far = (165 - hujan * 30) * jk;
    }
    if (fokus) {
      fokus.t = Math.min(1, fokus.t + dt * 1.8);
      const e = 1 - Math.pow(1 - fokus.t, 3);
      const nx = fokus.sx + (fokus.x - fokus.sx) * e, nz = fokus.sz + (fokus.z - fokus.sz) * e;
      camera.position.x += nx - controls.target.x; camera.position.z += nz - controls.target.z;
      controls.target.x = nx; controls.target.z = nz;
      if (fokus.t >= 1) fokus = null;
    }
    if (ikuti) {
      const p = ikuti.position;
      camera.position.x += (p.x - controls.target.x) * 0.08; camera.position.z += (p.z - controls.target.z) * 0.08;
      controls.target.x += (p.x - controls.target.x) * 0.08; controls.target.z += (p.z - controls.target.z) * 0.08;
    }
    if (!kameraManual) controls.update();
    renderer.render(scene, camera);
  }
  if (!manual) renderer.setAnimationLoop(() => {
    timer.update();
    langkah(Math.min(timer.getDelta(), 0.05), timer.getElapsed(), false);
  });
  resize();

  return {
    setKota(k) {
      kota = k;
      const fps = buildBangunan();
      pasangPapanRumah();
      rintangan = fps;
      buildStatic(fps);
      susunPadat();
      jadwalMaskot();
      return updateLangit();
    },
    setWarga,
    langit: updateLangit,
    zoom(f) {
      const off = camera.position.clone().sub(controls.target);
      const len = THREE.MathUtils.clamp(off.length() * f, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(off.setLength(len));
    },
    fokusBangunan(id) { const p = bangunanPos.get(id); if (p) fokusKe(p.x, p.z); },
    fokusKe(x, z) { ikuti = null; fokusKe(x, z); },
    // posisi "aku" untuk peta: karakter yang dijalankan, atau titik tengah layar
    posisiSaya: () => pemain ? { x: pemain.g.position.x, z: pemain.g.position.z, ry: pemain.g.rotation.y, jalan: true }
      : { x: controls.target.x, z: controls.target.z, ry: Math.atan2(controls.target.x - camera.position.x, controls.target.z - camera.position.z), jalan: false },
    posisiBangunan: id => bangunanPos.get(id) || null,
    dataPeta: () => dataPeta(kota),
    ikuti(obj) {
      ikuti = obj || (pemain ? pemain.g : null);
      if (obj) { // dekatkan kamera supaya label terbaca
        const off = camera.position.clone().sub(controls.target);
        if (off.length() > 34) camera.position.copy(controls.target).add(off.setLength(34));
      }
    },
    cariWarga(kode) { return chars.find(c => c.g.userData.pick.data && c.g.userData.pick.data.kode === kode); },
    maskot: () => maskot,
    mulaiMain(kode, pertama) {
      const c = chars.find(x => x.g.userData.pick.data && x.g.userData.pick.data.kode === kode);
      if (!c) return false;
      // panggon mudun: pertama kali = kapsul Plaza Kedatangan; sakteruse = panggon sing lagi didelok nang peta
      let mx = 0, mz = 1.2;
      if (!pertama) {
        const tx = controls.target.x, tz = controls.target.z; mx = tx; mz = tz;
        cari: for (let rr = 0; rr < 60; rr += 1.5) for (let a = 0; a < 6.28; a += rr ? 1.5 / rr : 7) {
          const x = tx + Math.cos(a) * rr, z = tz + Math.sin(a) * rr;
          if (bisaDi(x, z)) { mx = x; mz = z; break cari; }
        }
        if (!bisaDi(mx, mz)) { mx = 0; mz = 1.2; }
      }
      pemainKode = kode; pasangPemain(c); aturKontrolMain(true);
      c.g.position.set(mx, 9, mz); c.mudun = 9;
      fokus = null;
      const off = camera.position.clone().sub(controls.target);
      off.y = 0; off.setLength(24); off.y = 21; // agak tinggi supaya tidak terhalang pohon
      controls.target.set(c.g.position.x, 0, c.g.position.z);
      camera.position.copy(controls.target).add(off);
      dekatId = null;
      return true;
    },
    selesaiMain() {
      numpakMotor(false);
      if (pemain) {
        const k = nearestNode(pemain.g.position.x, pemain.g.position.z);
        Object.assign(pemain, { dikontrol: false, from: k, to: null, path: [], wait: 1.5 });
        pemain.g.position.y = 0;
      }
      pemain = null; pemainKode = null; ikuti = null; masukan.x = masukan.y = 0;
      aturKontrolMain(false);
      if (dekatId !== null) { dekatId = null; onDekat && onDekat(null); }
    },
    gerak(x, y) { masukan.x = x; masukan.y = y; },
    numpakMotor(on) { return numpakMotor(on); },
    sedangNumpak: () => !!motor,
    sedangMain: () => !!pemain,
    setHujan, hujan: () => hujan,
    setLampuMati(v) { if (lampuMati !== !!v) { lampuMati = !!v; updateLangit(); } },
    setPenghuni(map, kodeSaya) { penghuniTerakhir = map || {}; kodeRumahSaya = kodeSaya || ''; pasangPapanRumah(); },
    // Mode Ramai
    tamu: pasangTamu, tamuPergi: hapusTamu, gelembung,
    jumlahTamu: () => tamu.size,
    statusPemain: () => pemain ? { x: pemain.g.position.x, z: pemain.g.position.z, ry: pemain.g.rotation.y, j: Math.hypot(masukan.x, masukan.y) > 0.08 } : null,
    karakter: () => chars,
    // ----- untuk mode video (manual)
    frame(dt, t) { langkah(dt, t, true); },
    setJam(h) { jamTetap = h; updateLangit(); },
    setKabut(k) { kabutSkala = k || 1; updateLangit(); },
    // mode video: matahari, bayangan & kabut ikut titik yang sedang dibidik kamera (shot udara jauh dari alun-alun)
    ikutKamera(tx, tz) {
      sun.target.position.set(tx, 0, tz); sun.position.x = tx + sunOff.x; sun.position.z = tz + sunOff.z; sun.target.updateMatrixWorld();
      const jk = Math.max(1, Math.hypot(camera.position.x - tx, camera.position.y, camera.position.z - tz) / 55) * kabutSkala;
      scene.fog.near = (60 - hujan * 12) * jk; scene.fog.far = (165 - hujan * 30) * jk;
    },
    scene, camera, renderer, controls,
    posisiPemain: () => pemain ? [pemain.g.position.x, pemain.g.position.z] : null,
    bisaDi,
  };
}
export { VB, mat, signMesh };
