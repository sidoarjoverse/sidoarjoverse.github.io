// Kendaraan: model gawean dhewe (Blender), bahan siji kanggo kabeh, lalu lintas nuruti dalan + lampu abang.
import * as THREE from 'three';
import { P, dalamGedung, jarakDalan, siji, SIMPANG, teks, bahanTiang, TEMBOK } from './kutha.js?v=2adf7ed5';
import { U } from './suasana.js?v=2adf7ed5';
import { bahanHalo } from './cahya.js?v=2adf7ed5';

// lawang kiwa angkot mbukak: bodi lan kaca ing kono dibuwak
const LAWANG = 'if (vPl.x > .60 && vPl.z > -.075 && vPl.z < .675 && vPl.y > .40 && vPl.y < 1.80) discard;\n';
// kaca angkot: tint + pantulan (dirender Blender) + fresnel; saben jendela oleh gambar dhewe
let tKaca; const kacaBening = () => {
  tKaca ||= new THREE.TextureLoader().load('data/baru/kaca_angkot.webp', t => { t.colorSpace = THREE.SRGBColorSpace; }); const m = new THREE.MeshStandardMaterial({ color: '#0d1a20', roughness: .04, metalness: .15, transparent: true, opacity: .5, depthWrite: false, envMapIntensity: 1.6 });
  m.onBeforeCompile = sh => { sh.uniforms.tKaca = { value: tKaca }; sh.vertexShader = 'varying vec3 vPl, vNl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPl = position; vNl = normal;'); sh.fragmentShader = 'uniform sampler2D tKaca; varying vec3 vPl, vNl; vec4 kc;\n' + sh.fragmentShader.replace('#include <color_fragment>', LAWANG + `
    float sis = step(.6, abs(vNl.x)), z = vPl.z, a0 = z < -1.02 ? -1.86 : z < -.12 ? -.98 : z < .72 ? -.07 : .76, a1 = z < -1.02 ? -1.06 : z < -.12 ? -.16 : z < .72 ? .68 : 1.40;
    vec2 uk = vec2(mix(vPl.x / 1.5 + .5, (z - a0) / (a1 - a0), sis), (vPl.y - 1.05) / .75); uk.x = mix(uk.x, 1.0 - uk.x, step(0.0, vPl.x) * sis); uk = clamp(uk + vec2(dot(normalize(vViewPosition), vec3(1.0, 0.0, 0.0)) * .10, 0.0), .02, .98); kc = texture2D(tKaca, uk);
    float pt = dot(kc.rgb, vec3(.4)); diffuseColor.a = mix(.46, .40, sis) + pt * 1.1;`).replace('#include <opaque_fragment>', `outgoingLight += kc.rgb * 1.25; float fr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0); diffuseColor.a = clamp(diffuseColor.a + fr * .45 + dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.45)), 0.0, .94);
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'kacaL2'; return m; };
import { bahanTruk, zonaMacet } from './macet.js?v=2adf7ed5';
// ---------- bahan kendaraan: warna/metal/kasar disimpen nang titik, dadi siji draw call
export function bahanKendaraan(instan, w1 = '#c62828', w2 = '#22262b', lawang = false) {
  const m = new THREE.MeshStandardMaterial({ envMapIntensity: .85 }); m.userData = { u1: { value: new THREE.Color(w1) }, u2: { value: new THREE.Color(w2) }, rem: { value: 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uW1: m.userData.u1, uW2: m.userData.u2, uRem: m.userData.rem, uBengi: U.bengi });
    sh.vertexShader = `attribute vec3 aWarna; attribute vec4 aSifat; ${instan ? 'attribute vec3 iW1; attribute vec3 iW2;' : 'uniform vec3 uW1, uW2;'} varying vec3 vWr; varying vec4 vSf; varying vec3 vPl; varying float vRm;\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vPl = position; vRm = ${instan ? 'step(1.5, iW1.r)' : '0.0'}; vSf = aSifat; vWr = aSifat.x > 1.5 ? ${instan ? 'iW2' : 'uW2'} : aSifat.x > .5 ? ${instan ? '(iW1 - vec3(vRm * 2.0, 0.0, 0.0))' : 'uW1'} : aWarna;`);
    sh.fragmentShader = 'varying vec3 vWr; varying vec4 vSf; uniform float uRem, uBengi; varying vec3 vPl; varying float vRm;\n' + sh.fragmentShader.replace('#include <color_fragment>', (lawang ? LAWANG : '') + 'diffuseColor.rgb = vWr;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSf.z;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSf.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vWr * vSf.w * (vWr.r > vWr.g * 4.0 ? 1.0 + uBengi * 1.5 + max(uRem, vRm) * 3.0 : 1.0 + uBengi * 4.0);'); };
  if (lawang) m.side = THREE.DoubleSide; m.customProgramCacheKey = () => 'kend' + (instan ? 1 : 0) + (lawang ? 'L' : ''); return m;
}
const EMI = { lampu: 1.0, abang: .55, sein: .35 };
// gabung kabeh mesh nang sangisore 'akar' (kejaba cabang pivot) dadi siji geometri ing kerangka 'akar'
function gabung(akar, pivot, khusus) {
  const inv = new THREE.Matrix4().copy(akar.matrixWorld).invert(), ps = [], ns = [], ws = [], ss = [], ix = [], pl = {}, m4 = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  (function jln(o) { if (o !== akar && pivot.has(o.name)) return; if (o.isMesh) {
    m4.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4); const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, b = o.material.name;
    if (khusus.includes(b)) { const q = pl[b] ||= { p: [], n: [], u: [], i: [] }, d = q.p.length / 3; for (let i = 0; i < p.count; i++) { q.p.push(...v.fromBufferAttribute(p, i).applyMatrix4(m4).toArray()); q.n.push(...v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray()); q.u.push(g.attributes.uv?.getX(i) ?? 0, 1 - (g.attributes.uv?.getY(i) ?? 0)); } for (let i = 0; i < g.index.count; i++) q.i.push(g.index.getX(i) + d); }
    else { const d = ps.length / 3, c = o.material.color, sf = [b === 'cat' ? 1 : b === 'cat2' ? 2 : 0, o.material.metalness, o.material.roughness, EMI[b] || 0]; for (let i = 0; i < p.count; i++) { ps.push(...v.fromBufferAttribute(p, i).applyMatrix4(m4).toArray()); ns.push(...v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray()); ws.push(c.r, c.g, c.b); ss.push(...sf); } for (let i = 0; i < g.index.count; i++) ix.push(g.index.getX(i) + d); }
  } for (const c of o.children) jln(c); })(akar);
  const mk = (a, l) => { const g = new THREE.BufferGeometry(); for (const [k, [d, s]] of Object.entries(a)) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); g.setIndex(l); return g; };
  return { awak: ps.length ? mk({ position: [ps, 3], normal: [ns, 3], aWarna: [ws, 3], aSifat: [ss, 4] }, ix) : null, khusus: Object.fromEntries(Object.entries(pl).map(([k, q]) => [k, mk({ position: [q.p, 3], normal: [q.n, 3], uv: [q.u, 2] }, q.i)])) };
}
const PLAT = {}; function texPlat(t, bg = '#f1f1ea', fg = '#16181a') { return PLAT[t] ||= (() => { const m = teks(t, bg, fg, 4, 1.15).material; m.side = THREE.FrontSide; m.polygonOffset = true; m.polygonOffsetFactor = -1; return m; })(); }
const TANDA = { lyn: () => texPlat('LYN · ALUN-ALUN', '#123a63', '#ffffff'), boks: () => texPlat('KERUPUK\nMBAK YU', '#f0e2c0', '#8f2a2a'), becak: () => lukisan() };
// lukisan sawah + gunung nang bokong becak (digambar dhewe)
let lk; function lukisan() { return lk ||= (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, '#2f86b8'); gr.addColorStop(1, '#ffd79a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); g.fillStyle = '#ffb347'; g.beginPath(); g.arc(256, 112, 26, 0, 7); g.fill();
  for (const [x, w, h, k] of [[130, 190, 92, '#2c5f86'], [385, 210, 104, '#234f73']]) { g.fillStyle = k; g.beginPath(); g.moveTo(x - w, 150); g.quadraticCurveTo(x - 20, 140 - h, x, 142 - h); g.quadraticCurveTo(x + 20, 140 - h, x + w, 150); g.fill(); } g.fillStyle = '#4f9d3f'; g.fillRect(0, 148, 512, 108); for (let i = 0; i < 7; i++) { g.strokeStyle = i % 2 ? '#8ccf5a' : '#2f7a35'; g.lineWidth = 7; g.beginPath(); g.moveTo(-10, 166 + i * 14); g.quadraticCurveTo(256, 150 + i * 17, 522, 168 + i * 14); g.stroke(); }
  g.fillStyle = '#9fd6ea'; g.beginPath(); g.moveTo(250, 150); g.lineTo(262, 150); g.lineTo(330, 256); g.lineTo(210, 256); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 12; g.strokeRect(6, 6, 500, 244); g.strokeStyle = '#c62828'; g.lineWidth = 4; g.strokeRect(15, 15, 482, 226); g.font = '400 54px Lilita, system-ui'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = '#7d1717'; g.strokeText('ALON-ALON', 256, 216); g.fillStyle = '#ffe9a8'; g.fillText('ALON-ALON', 256, 216);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }); })(); }
export const MOTORE = ['skuter', 'bebek', 'astri', 'maxi'], kanMotor = k => MOTORE.includes(k), RODA = { skuter: .245, bebek: .285, astri: .285, maxi: .265, becak: .335 };
export const MODEL = {};
export async function muatKendaraan(L, maju) {
  const N = ['skuter', 'mobil', 'lyn', 'heli', 'bebek_adoh', 'astri_adoh', 'maxi_adoh', 'becak_adoh', 'skuter_adoh', 'mobil_adoh', 'mpv_adoh', 'lyn_adoh', 'boks_adoh'];
  await Promise.all(N.map(async n => { const g = (await L.loadAsync(`data/kend/${n}.glb`)).scene; g.updateMatrixWorld(true); MODEL[n] = g; maju(); }));
}
// model wutuh liyane dijupuk pas dibutuhake
const antri = {}; export const muatSiji = (L, n) => MODEL[n] ? Promise.resolve() : antri[n] ||= L.loadAsync(`data/kend/${n}.glb`).then(g => { g.scene.updateMatrixWorld(true); MODEL[n] = g.scene; }).catch(e => { delete antri[n]; throw e; });
// kendaraan sing ditumpaki: roda muter, stang belok, baling-baling
export function gaweWahana(n, w1, w2, plat) {
  const src = MODEL[n], nama = new Set(); src.traverse(o => { if (/^(setang|roda[NB]\d?|baling|balingB|engkol)$/.test(o.name)) nama.add(o.name); });
  const ang = n === 'lyn', bahan = bahanKendaraan(false, w1, w2, ang), out = new THREE.Group(), bag = { roda: [], bahan };
  const bangun = (akar, induk) => { const { awak, khusus } = gabung(akar, nama, ang ? ['plat', 'tanda', 'kaca'] : ['plat', 'tanda']); if (awak) { const m = new THREE.Mesh(awak, bahan); m.castShadow = true; induk.add(m); } for (const [k, g] of Object.entries(khusus)) induk.add(new THREE.Mesh(g, k === 'kaca' ? kacaBening() : k === 'plat' ? texPlat(plat || 'W 2026 SV') : (TANDA[n] || TANDA.lyn)()));
    const anak = []; (function cari(o) { for (const c of o.children) nama.has(c.name) ? anak.push(c) : cari(c); })(akar);
    for (const c of anak) { const g = new THREE.Group(), m = new THREE.Matrix4().copy(akar.matrixWorld).invert().multiply(c.matrixWorld); m.decompose(g.position, g.quaternion, g.scale); g.name = c.name; const t = new THREE.Group(); g.add(t); induk.add(g); bangun(c, t); if (c.name.startsWith('roda')) bag.roda.push(t); else bag[c.name] = t; if (/^rodaN\d/.test(c.name)) (bag.belok ||= []).push(g); } };
  bangun(src, out); out.userData = bag; return out;
}

// ---------- jaringan dalan
const NODE = new Map(), RUAS = []; let TITIK = null;
const kunci = p => p[0] + ',' + p[1];
export function gaweJaringan(isi) {
  const hit = new Map(), J = isi.jalan.filter(j => j.w >= 4.5); for (const j of J) for (const p of j.p) hit.set(kunci(p), (hit.get(kunci(p)) || 0) + 1);
  for (const j of J) { let mulai = 0; const s = siji(j); for (let i = 1; i < j.p.length; i++) if (i === j.p.length - 1 || hit.get(kunci(j.p[i])) > 1) { const p = j.p.slice(mulai, i + 1); mulai = i; tambah(p, j, s); if (!s) tambah(p.slice().reverse(), j, s); } }
  function tambah(p, j, satu) { const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const r = { id: RUAS.length, p, c, L: c[c.length - 1], w: j.w, n: j.n, satu, metu: [], jalur: satu ? (j.w >= 11 ? [-j.w / 3, 0, j.w / 3] : [-j.w / 4.5, j.w / 4.5]) : j.loro && j.w >= 12 ? [j.w * .125, j.w * .36] : [j.w / 4.2] }; if (r.L < .5) return; RUAS.push(r); const k = kunci(p[0]); if (!NODE.has(k)) NODE.set(k, []); NODE.get(k).push(r); }
  for (const r of RUAS) r.metu = (NODE.get(kunci(r.p[r.p.length - 1])) || []).filter(q => kunci(q.p[q.p.length - 1]) !== kunci(r.p[0]) || q.L > 60);
  // simpang lampu abang: papat pojok alun-alun
  for (const [x, y, r] of [[77, -108, 23], [110, 82, 20], [-139, -80, 17], [-98, 122, 17]]) { const s = { x, y, r, mlebu: [] }; for (const e of RUAS) { if (e.w < 8) continue; for (let i = 1; i < e.p.length; i++) { const a = e.p[i - 1], b = e.p[i], da = Math.hypot(a[0] - x, a[1] - y), db = Math.hypot(b[0] - x, b[1] - y); if (da > r && db <= r) { let lo = 0, hi = 1; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; Math.hypot(a[0] + (b[0] - a[0]) * m - x, a[1] + (b[1] - a[1]) * m - y) > r ? lo = m : hi = m; } const S = e.c[i - 1] + (e.c[i] - e.c[i - 1]) * lo, an = Math.atan2(b[1] - a[1], b[0] - a[0]), off = e.satu ? 0 : e.w / 4;
      const m = { ruas: e, s: S - 5, a: an, w: e.satu ? e.w : e.w / 2, fase: Math.abs(Math.sin(an)) > .7 ? 0 : 1, x: a[0] + (b[0] - a[0]) * lo - Math.sin(an) * off - Math.cos(an) * 5, y: a[1] + (b[1] - a[1]) * lo + Math.cos(an) * off - Math.sin(an) * 5 }; if (S > 6) { s.mlebu.push(m); (e.lampu ||= []).push(m); } } } } SIMPANG.push(s); }
}
// titik ing ruas: s meter saka pangkal, o meter nang kiwa (setir tengen, mlaku kiwa)
export function titikRuas(r, s, o, out) { s = Math.max(0, Math.min(r.L, s)); let i = 1; while (i < r.c.length - 1 && r.c[i] < s) i++; const a = r.p[i - 1], b = r.p[i], l = r.c[i] - r.c[i - 1] || 1, t = (s - r.c[i - 1]) / l, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; out.x = a[0] + ux * l * t - uy * o; out.y = a[1] + uy * l * t + ux * o; out.ux = ux; out.uy = uy; return out; }

// ---------- lampu abang + hitung mundur
const SIKLUS = 30; export const faseLampu = (f, t) => { const q = (t + f * SIKLUS / 2) % SIKLUS; return q < 12 ? ['ijo', 12 - q] : q < 14 ? ['kuning', 14 - q] : ['abang', SIKLUS - q]; };
let papanLampu = [];
export function gaweLampu(sc) {
  const L = []; for (const s of SIMPANG) for (const m of s.mlebu) L.push(m); if (!L.length) return;
  const d = new THREE.Object3D(), im = (geo, mat, f) => { const o = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((m, i) => { d.scale.setScalar(1); f(m); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.computeBoundingSphere(); sc.add(o); return o; };
  const k = (w, h, t, x, y, z) => new THREE.BoxGeometry(w, h, t).translate(x, y, z), sis = m => m.w / 2 + .9, pas = m => { d.position.copy(P(m.x - Math.sin(m.a) * sis(m), m.y + Math.cos(m.a) * sis(m))); d.rotation.set(0, m.a - Math.PI / 2, 0); };   // cagak nang kiwa dalan; lokal -z = arah maju... madhep sing teka
  const tiang = new THREE.CylinderGeometry(.09, .12, 6.2, 8).translate(0, 3.1, 0), geo = [tiang, k(4.6, .1, .1, 2.2, 6.0, 0), k(.42, 1.15, .22, 4.1, 5.75, 0), k(.36, .95, .2, .0, 3.1, .12), k(.62, .5, .16, 3.35, 5.85, 0)];
  const p = [], n = []; for (let g of geo) { g = g.toNonIndexed(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); im(g, bahanTiang('#24282c'), pas); for (const m of L) TEMBOK.push([m.x - Math.sin(m.a) * sis(m), m.y + Math.cos(m.a) * sis(m), .15]);
  // lampu + angka: siji tekstur saben fase
  for (const f of [0, 1]) { const l = L.filter(m => m.fase === f), c = document.createElement('canvas'); c.width = 128; c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const mt = new THREE.MeshBasicMaterial({ map: t }), gg = []; const bid = (w, h, x, y, z, u0, v0, u1, v1) => { const q = new THREE.PlaneGeometry(w, h).translate(x, y, z), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); return q.toNonIndexed(); };
    gg.push(bid(.36, 1.08, 4.1, 5.75, .115, 0, 0, .33, 1), bid(.30, .88, 0, 3.1, .225, 0, 0, .33, 1), bid(.56, .44, 3.35, 5.85, .085, .36, .2, 1, .8)); const pp = [], uu = []; for (const q of gg) { pp.push(...q.attributes.position.array); uu.push(...q.attributes.uv.array); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(uu, 2));
    const o = new THREE.InstancedMesh(h, mt, l.length); l.forEach((m, i) => { pas(m); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.computeBoundingSphere(); sc.add(o); papanLampu.push({ f, c, t, akhir: '' }); }
}
export function gambarLampu(w) { for (const q of papanLampu) { const [s, n] = faseLampu(q.f, w), k = s + Math.ceil(n); if (k === q.akhir) continue; q.akhir = k; const g = q.c.getContext('2d'); g.fillStyle = '#101214'; g.fillRect(0, 0, 128, 128); [['abang', '#ff3b2f', 22], ['kuning', '#ffc02e', 64], ['ijo', '#35e07a', 106]].forEach(([j, c, y]) => { g.beginPath(); g.arc(21, y, 17, 0, 7); g.fillStyle = j === s ? c : '#2b2d2f'; g.fill(); }); g.fillStyle = s === 'ijo' ? '#35e07a' : s === 'kuning' ? '#ffc02e' : '#ff4a3a'; g.font = '800 58px Jakarta, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.ceil(n), 87, 66); q.t.needsUpdate = true; } }

// ---------- lalu lintas
const WARNA = { bebek: [['#b3262c', '#1b1d20'], ['#1b1d20', '#8d2226'], ['#1f4f8f', '#1b1d20'], ['#d9dad6', '#1b1d20']], astri: [['#20242a', '#ece7da'], ['#7a1f24', '#ece7da'], ['#2c5a4a', '#ece7da']], maxi: [['#8d9297', '#22262b'], ['#1d1f22', '#2a2d31'], ['#e4e2da', '#30343a'], ['#6b1f26', '#1f2226']], becak: [['#1d6b8f', '#e0a11f'], ['#a5262b', '#f0c33c'], ['#2c7a4b', '#e0a11f']], skuter: [['#a5262b', '#1f2226'], ['#1f4f74', '#1f2226'], ['#1d1f22', '#2a2d31'], ['#d5d3cb', '#30343a'], ['#3f6d57', '#1f2226'], ['#b8862a', '#1f2226']], mobil: [['#a7abb0', '#222222'], ['#7d1f22', '#222222'], ['#e2e0d8', '#222222'], ['#24415c', '#222222'], ['#b06a2a', '#222222']], mpv: [['#1d2024', '#222222'], ['#d9d8d2', '#222222'], ['#6c7278', '#222222'], ['#4d3a30', '#222222']], lyn: [['#d9a313', '#1d4f86'], ['#d9a313', '#7d2222']], boks: [['#2f5f49', '#dad6c9'], ['#27446a', '#dad6c9']] };
const SIFAT = { skuter: { v: 10.5, r: .75, pj: 1.9, porsi: .24 }, bebek: { v: 10, r: .75, pj: 1.9, porsi: .15 }, maxi: { v: 11, r: .8, pj: 1.95, porsi: .10 }, astri: { v: 8, r: .75, pj: 1.85, porsi: .06 }, becak: { v: 3.4, r: .95, pj: 2.5, porsi: .06 }, mobil: { v: 9.5, r: 1.3, pj: 4, porsi: .13 }, mpv: { v: 9, r: 1.35, pj: 4.4, porsi: .11 }, lyn: { v: 7.5, r: 1.3, pj: 4, porsi: .09 }, boks: { v: 7, r: 1.5, pj: 5, porsi: .11 } };
// instan diurutno saka sing cedhak; mung sing cedhak melu gawe ayang-ayang
function ayangCedhak(m) { m.castShadow = true; m.userData.cedhak = 0; m.onBeforeShadow = () => { m.userData.n = m.count; m.count = m.userData.cedhak; }; m.onAfterShadow = () => { m.count = m.userData.n; }; }
// versi entheng gawe sing adoh: titik sing cedhak (kothak u meter) didadekno siji
function enthengno(g, u = .075) {
  const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, w = new Map(), rep = new Uint32Array(P.count), o = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v / u)).join(); if (!w.has(k)) w.set(k, i); rep[i] = w.get(k); }
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map(j => rep[I ? I.getX(i + j) : i + j]); if (a !== b && b !== c && a !== c) o.push(a, b, c); }
  const h = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) h.setAttribute(k, v); h.setIndex(o); return h; }
const acak = l => l[Math.random() * l.length | 0];
export class LaluLintas {
  constructor(sc, penumpak, parkir, truk, maks = 54) {
    for (const p of parkir) { p.k = MOTORE[[0, 1, 0, 3, 1, 2][p[3] % 6]]; p.w = WARNA[p.k][p[3] % WARNA[p.k].length]; } this.sc = sc; this.l = []; this.im = {}; this.parkir = parkir; this.maks = maks; this.jumlah = 18; this.o = new THREE.Object3D(); this.t = { x: 0, y: 0 }; this.numpak = penumpak; this.tP = 0;
    for (const k of Object.keys(SIFAT)) { const n = kanMotor(k) ? maks : 20, { awak, khusus } = gabung(MODEL[k + '_adoh'], new Set(), ['plat', 'tanda']); const b = this.im[k] = { n, l: [] }; for (const a of ['iW1', 'iW2']) awak.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); b.awak = new THREE.InstancedMesh(awak, bahanKendaraan(true), n); b.l.push(b.awak); for (const [q, g] of Object.entries(khusus)) b.l.push(new THREE.InstancedMesh(g, q === 'plat' ? texPlat(k === 'lyn' ? 'W 1859 UD' : 'W 3107 SV', k === 'lyn' ? '#e0b01c' : '#f1f1ea') : TANDA[k](), n)); for (const m of b.l) { m.frustumCulled = false; m.count = 0; sc.add(m); } ayangCedhak(b.awak); b.awak.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    { const g = new THREE.PlaneGeometry(1.80, 1.35).rotateY(Math.PI).translate(0, 1.72, -2.605), b = this.im.boks, m = this.trukM = new THREE.InstancedMesh(g, bahanTruk(truk), b.n); g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(b.n), 1)); m.frustumCulled = false; m.count = 0; sc.add(m); b.l.push(m); } this.zona = zonaMacet(); { const g = this.hg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(maks * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(maks * 6), 3)); g.setAttribute('uk', new THREE.BufferAttribute(new Float32Array(maks * 2), 1)); const o = new THREE.Points(g, bahanHalo()); o.frustumCulled = false; o.renderOrder = 4; sc.add(o); }
    this.im.wong = penumpak.map(p => p.map(({ g, m }) => { const q = new THREE.InstancedMesh(g, m, maks); q.count = 0; q.frustumCulled = false; ayangCedhak(q); sc.add(q); const f = q.userData.adoh = new THREE.InstancedMesh(enthengno(g), m, maks); f.count = 0; f.frustumCulled = false; sc.add(f); return q; }));
  }
  atur(n) { this.jumlah = n; while (this.l.length > n) this.l.pop(); }
  // antrian macet: panggonan kosong paling ngarep ing mburine garis lampu
  antri(c, px, py) {
    const S = SIFAT[c.k], mt = kanMotor(c.k); if (c.k === 'becak') return false; for (const z of this.dk || []) { const J = z.r.jalur, L = mt ? [...J.slice(1).map((v, i) => (v + J[i]) / 2), z.m.w / 2 - .7, ...(J.length > 2 ? [] : [])] : J, o = L[Math.random() * L.length | 0];
      for (let s = z.s - S.pj / 2 - .8 - Math.random(); s > z.s - z.dawa; s -= .8) { titikRuas(z.r, s, o, this.t); if (Math.hypot(this.t.x - px, this.t.y - py) < (this.siapZ ? 62 : 7) || this.l.some(q => q !== c && q.r === z.r && Math.abs(q.s - s) < (SIFAT[q.k].pj + S.pj) / 2 + 1.1 && Math.abs(q.o - o) < (SIFAT[q.k].r + S.r) * .6 + .2)) continue; c.r = z.r; c.s = s; c.o = o; c.x = this.t.x; c.y = this.t.y; c.a = Math.atan2(this.t.uy, this.t.ux); c.v = 0; c.macet = 0; c.terus = this.pilih(z.r); return true; } } return false;
  }
  lahir(c, px, py, adoh) { if (this.dk?.length && Math.random() < .85 && this.antri(c, px, py)) return true; if (!TITIK) { TITIK = []; for (const r of RUAS) if (r.w >= 5.5) for (let s = 6; s < r.L; s += 24) { titikRuas(r, s, 0, this.t); TITIK.push([this.t.x, this.t.y, r, s]); } }
    if (!this.ck || Math.hypot(px - this.ckx, py - this.cky) > 20) { this.ckx = px; this.cky = py; this.ck = TITIK.filter(q => Math.abs(q[0] - px) < 200 && Math.abs(q[1] - py) < 200); } if (!this.ck.length) return false;
    for (let i = 0; i < 40; i++) { const [, , r, s0] = acak(this.ck); if (r.w < 8 && Math.random() < .55) continue; const s = Math.min(r.L, s0 + Math.random() * 20 - 10); titikRuas(r, s, 0, this.t); const d = Math.hypot(this.t.x - px, this.t.y - py); if (d < adoh || d > (this.siap ? 180 : 130)) continue; if (this.l.some(q => q !== c && Math.hypot(q.x - this.t.x, q.y - this.t.y) < 9)) continue; c.r = r; c.s = s; c.o = r.jalur[Math.random() * r.jalur.length | 0]; titikRuas(r, s, c.o, this.t); c.x = this.t.x; c.y = this.t.y; c.a = Math.atan2(this.t.uy, this.t.ux); c.v = 5; c.terus = this.pilih(r); return true; } return false; }
  pilih(r) { const m = r.metu; if (!m.length) return null; const a = Math.atan2(r.p[r.p.length - 1][1] - r.p[r.p.length - 2][1], r.p[r.p.length - 1][0] - r.p[r.p.length - 2][0]); let b = null, bb = -9; for (const q of m) { const l = q.p[1], f = Math.atan2(l[1] - q.p[0][1], l[0] - q.p[0][0]), k = Math.cos(f - a) * .9 + Math.random() * 1.5 + (q.w >= 8 ? .7 : q.w < 5.5 ? -1.2 : 0); if (k > bb) { bb = k; b = q; } } return b; }
  update(dt, waktu, px, py, pv, tampil) {
    if ((this.tZ = (this.tZ || 0) - dt) < 0) { this.tZ = 1; this.dk = this.zona.filter(z => { titikRuas(z.r, z.s - z.dawa / 2, 0, this.t); return Math.hypot(this.t.x - px, this.t.y - py) < z.dawa / 2 + 75; }).sort((a, b) => b.m.w - a.m.w); const n = this.dk.length ? (this.irit ? 8 : tampil.macet ?? 30) : 0; if (n > (this.tambah || 0)) this.siapZ = false; this.tambah = n; if (this.l.length > this.jumlah + n) this.l = this.l.filter((c, i) => i < this.jumlah + n || c.d < 90); this.isiZ = 4; } if (!this.siapZ && this.dk?.length && (this.isiZ -= dt) < 3) this.siapZ = this.l.length >= this.jumlah + this.tambah;
    while (this.l.length < Math.min(this.maks, this.jumlah + (this.tambah || 0))) { let k = 'skuter', u = Math.random(); for (const [n, s] of Object.entries(SIFAT)) { if ((u -= s.porsi) < 0) { k = n; break; } } const c = { k, w: acak(WARNA[k]), wong: k === 'becak' ? this.numpak.length - 1 : Math.random() * (this.numpak.length - 1) | 0, kc: .85 + Math.random() * .35, mir: 0, tk: Math.random() * 8 | 0 }; if (!this.lahir(c, px, py, this.siap ? 85 : 12)) break; this.l.push(c); } this.siap = true;
    for (const c of this.l) {
      const S = SIFAT[c.k], d = Math.hypot(c.x - px, c.y - py); if (d > 195 || !c.terus) { this.lahir(c, px, py, 95); continue; }
      if (c.disilih) { c.v = 0; continue; }
      let target = S.v * c.kc * (c.r.w < 8 ? .7 : 1); const ux = Math.cos(c.a), uy = Math.sin(c.a);
      if (this.dk) for (const z of this.dk) if (z.r === c.r && c.s < z.s && c.s > z.s - z.dawa) target = Math.min(target, (kanMotor(c.k) ? 4.4 : 2.8) * c.kc);
      for (const m of c.r.lampu || []) { const jr = m.s - S.pj / 2 - c.s; if (jr > -1.2 && jr < 26 && faseLampu(m.fase, waktu)[0] !== 'ijo') target = Math.min(target, Math.max(0, jr - .4) * .8); }
      if (c.cegat > 0) { c.cegat -= dt; target = 0; }
      const mandheg = (qx, qy, rr, qv, lt) => { const ex = qx - c.x, ey = qy - c.y, mj = ex * ux + ey * uy; if (mj <= 0 || mj > 16) return; if (Math.abs(ex * uy - ey * ux) < (lt ?? S.r * .8 + rr)) { const sl = mj - S.pj / 2 - rr - 1.6; target = Math.min(target, sl < .3 ? 0 : Math.max(qv, 0) + sl * .7); } };
      for (const q of this.l) if (q !== c && Math.cos(q.a - c.a) > -.3) { const cs = Math.cos(q.a - c.a), Q = SIFAT[q.k]; mandheg(q.x, q.y, Q.pj / 2 * .8, q.v * Math.max(0, cs), cs > .94 ? (S.r + Q.r) * .6 + .12 : undefined); } mandheg(px, py, 1.1, pv);
      c.rm = target < c.v - .25 || c.v < .15; c.v += THREE.MathUtils.clamp(target - c.v, -9 * dt, 3.2 * dt); if (c.v < .03) c.v = 0; c.macet = c.v < .1 ? (c.macet || 0) + dt : 0; if (c.macet > 24 && d > 45) { this.lahir(c, px, py, 95); c.macet = 0; continue; }
      c.s += c.v * dt; if (c.s >= c.r.L) { const n = c.terus; c.s -= c.r.L; c.o = n.jalur.length === c.r.jalur.length ? c.o : n.jalur.reduce((a, b) => Math.abs(b - c.o) < Math.abs(a - c.o) ? b : a); c.r = n; c.terus = this.pilih(n); if (!c.terus) continue; }
      const L = 3.4 + c.v * .35; let r = c.r, s = c.s + L; if (s > r.L && c.terus) { s -= r.L; r = c.terus; } titikRuas(r, s, c.o, this.t);
      const tuju = Math.atan2(this.t.y - c.y, this.t.x - c.x), bd = Math.atan2(Math.sin(tuju - c.a), Math.cos(tuju - c.a)), bl = THREE.MathUtils.clamp(bd * 2.6, -1.7, 1.7) * Math.min(1, c.v / 3); c.a += bl * dt; c.x += Math.cos(c.a) * c.v * dt; c.y += Math.sin(c.a) * c.v * dt; c.mir += (-bl * c.v * .035 - c.mir) * Math.min(1, dt * 6);
      titikRuas(c.r, c.s, c.o, this.t); const sl = Math.hypot(this.t.x - c.x, this.t.y - c.y); if (sl > 9) { this.lahir(c, px, py, 80); }
    }
    if ((this.tP -= dt) < 0) { this.tP = .6; this.pk = this.parkir.map(p => [Math.hypot(p[0] - px, p[1] - py), p]).filter(e => e[0] < 110).sort((a, b) => a[0] - b[0]).slice(0, tampil.parkir); }
    this.gambar(px, py);
  }
  gambar(px, py) {
    for (const c of this.l) c.d = Math.hypot(c.x - px, c.y - py); this.l.sort((a, b) => a.d - b.d); const ck = {}, cw = this.im.wong.map(() => 0); for (const k of Object.keys(SIFAT)) ck[k] = 0;
    const o = this.o, hit = {}, wg = this.im.wong.map(() => 0); for (const k of Object.keys(SIFAT)) hit[k] = 0; const c1 = new THREE.Color(), c2 = new THREE.Color();
    const taruh = (k, x, y, a, mir, w, rm, tk) => { const b = this.im[k], i = hit[k]; if (i >= b.n) return; hit[k]++; o.position.set(x, k === 'skuter' ? .09 : .09, -y); o.rotation.set(0, a + Math.PI / 2, mir, 'YXZ'); o.updateMatrix(); for (const m of b.l) m.setMatrixAt(i, o.matrix); const g = b.awak.geometry.attributes; c1.set(w[0]).toArray(g.iW1.array, i * 3); if (rm) g.iW1.array[i * 3] += 2; if (k === 'boks') this.trukM.geometry.attributes.iT.array[i] = tk || 0; c2.set(w[1]).toArray(g.iW2.array, i * 3); };
    for (const c of this.l) { if (c.d < 26) ck[c.k]++; taruh(c.k, c.x, c.y, c.a, c.mir, c.w, c.rm, c.tk); if (kanMotor(c.k) || c.k === 'becak') { const q = this.im.wong[c.wong], i = wg[c.wong]++; if (c.d < 26) cw[c.wong]++; for (const m of q) c.d < 26 ? m.setMatrixAt(i, o.matrix) : m.userData.adoh.setMatrixAt(i - cw[c.wong], o.matrix); } }
    for (const [, p] of this.pk || []) taruh(p.k, p[0], p[1], p[2], .12, p.w);
    for (const k of Object.keys(SIFAT)) { const b = this.im[k]; b.awak.userData.cedhak = ck[k]; for (const m of b.l) { m.count = hit[k]; m.instanceMatrix.needsUpdate = true; } b.awak.geometry.attributes.iW1.needsUpdate = b.awak.geometry.attributes.iW2.needsUpdate = true; }
    this.trukM.geometry.attributes.iT.needsUpdate = true;
    if (U.bengi.value > .02) { const g = this.hg, p = g.attributes.position, w = g.attributes.color, s = g.attributes.uk; let n = 0; for (const c of this.l) { if (c.d > 170 || c.k === 'becak') continue; const f = SIFAT[c.k].pj / 2 + .12, u = Math.cos(c.a), v = Math.sin(c.a), h = kanMotor(c.k) ? .85 : .75; p.setXYZ(n, c.x + u * f, h, -(c.y + v * f)); w.setXYZ(n, .75, .68, .52); s.setX(n++, 2.4); p.setXYZ(n, c.x - u * f, h - .05, -(c.y - v * f)); const m = c.rm ? 1 : .5; w.setXYZ(n, .85 * m, .07 * m, .04 * m); s.setX(n++, 1.5); } g.setDrawRange(0, n); p.needsUpdate = w.needsUpdate = s.needsUpdate = true; }
    this.im.wong.forEach((q, j) => q.forEach(m => { m.count = m.userData.cedhak = cw[j]; m.instanceMatrix.needsUpdate = true; const f = m.userData.adoh; f.count = wg[j] - cw[j]; f.instanceMatrix.needsUpdate = true; }));
  }
  tabrak(x, y, r) { for (const c of this.l) { const dx = x - c.x, dy = y - c.y, u = Math.cos(c.a), v = Math.sin(c.a), mj = dx * u + dy * v, sm = dx * v - dy * u, S = SIFAT[c.k]; if (Math.abs(mj) < S.pj / 2 + r * .6 && Math.abs(sm) < S.r * .62 + r * .6) return c; } for (const [d, p] of this.pk || []) if (d < 12 && Math.hypot(x - p[0], y - p[1]) < .55 + r * .5) return { v: 0, k: p.k, parkir: p }; return null; }
  // kendaraan sing iso disilih: mandheg/alon utawa parkir, paling cedhak
  cedhak(x, y) { let m = 1e9, o = null; for (const c of this.l) { const dx = x - c.x, dy = y - c.y, u = Math.cos(c.a), v = Math.sin(c.a), S = SIFAT[c.k], d = Math.hypot(Math.max(0, Math.abs(dx * u + dy * v) - S.pj / 2), Math.max(0, Math.abs(dx * v - dy * u) - S.r * .6)); if (d < 1.9 && c.v < 1.6 && d < m) { m = d; o = c; } } for (const [d, p] of this.pk || []) if (d < 8) { const q = Math.hypot(x - p[0], y - p[1]) - .5; if (q < 1.5 && q < m) { m = q; o = { k: p.k, w: p.w, x: p[0], y: p[1], a: p[2], v: 0, parkir: p }; } } return o; }
  jupuk(c) { if (c.parkir) { const i = this.parkir.indexOf(c.parkir); if (i >= 0) this.parkir.splice(i, 1); this.pk = (this.pk || []).filter(e => e[1] !== c.parkir); } else { const i = this.l.indexOf(c); if (i >= 0) this.l.splice(i, 1); } return c; }
}
// motor parkir ing ngarep ruko
export function gaweParkir(ruko) { const o = []; ruko.forEach((r, i) => { for (let k = 0; k < 4; k++) { const a = r[k], b = r[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, m = [(a[0] + b[0]) / 2 + nx * 3.4, (a[1] + b[1]) / 2 + ny * 3.4]; if (jarakDalan(...m) > .8) continue; const n = (i * 7 + 3) % 4; for (let j = 0; j < n; j++) { const t = 1.2 + j * .85, x = a[0] + (b[0] - a[0]) / l * t + nx * 1.25, y = a[1] + (b[1] - a[1]) / l * t + ny * 1.25; if (jarakDalan(x, y) < .8 || dalamGedung(x, -y)) continue; o.push([x, y, Math.atan2(-ny, -nx) + .35, i * 5 + j * 3]); } break; } }); return o; }

// ---------- panah dalan nang tujuan (Dijkstra, ora mreduli siji arah)
let G; export function cariDalan(x0, y0, x1, y1) {
  if (!G) { G = new Map(); for (const r of RUAS) { const a = kunci(r.p[0]), b = kunci(r.p[r.p.length - 1]); for (const [p, q, t] of [[a, b, r.p], [b, a, r.p.slice().reverse()]]) { if (!G.has(p)) G.set(p, { p: t[0], e: [] }); G.get(p).e.push([q, r.L, t]); } } }
  const cd = (x, y) => { let k, m = 1e9; for (const [q, n] of G) { const d = Math.hypot(n.p[0] - x, n.p[1] - y); if (d < m) { m = d; k = q; } } return k; }, A = cd(x0, y0), B = cd(x1, y1), D = new Map([[A, 0]]), Q = new Map(), buka = new Set([A]), bar = new Set();
  while (buka.size) { let k, m = 1e9; for (const q of buka) { const d = D.get(q), n = G.get(q).p, h = d + Math.hypot(n[0] - x1, n[1] - y1); if (h < m) { m = h; k = q; } } if (k === B) break; buka.delete(k); bar.add(k); for (const [q, l, t] of G.get(k).e) { if (bar.has(q)) continue; const d = D.get(k) + l; if (d < (D.get(q) ?? 1e9)) { D.set(q, d); Q.set(q, [k, t]); buka.add(q); } } }
  if (!Q.has(B) && A !== B) return [[x0, y0], [x1, y1]]; const o = [[x1, y1]]; let k = B; while (k !== A) { const [p, t] = Q.get(k); for (let i = t.length - 1; i >= 0; i--) o.push(t[i]); k = p; } o.push([x0, y0]); return o.reverse();
}
