// Viaduk sepur Surabaya: tembok bata lengkung, jembatan wesi ing dhuwur dalan, lan sepur komuter sing wira-wiri.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bahanPanggang } from './suasana.js';
import { catetBagean } from './cahya.js';
import { R } from './mutu.js';

const H = 5.5, LB = 2.5, NAIK = [300, 400], MUDHUN = [930, 1060];   // dhuwur, separo ambane, meter wiwit/rampung tanjakan
let G = null;   // {p, c, L}
const dhuwur = s => H * Math.max(0, Math.min(1, (s - NAIK[0]) / (NAIK[1] - NAIK[0]), (MUDHUN[1] - s) / (MUDHUN[1] - MUDHUN[0])));
function di(s, o) { const { p, c } = G; s = Math.max(0, Math.min(G.L - .01, s)); let i = 1; while (i < c.length - 1 && c[i] < s) i++; const a = p[i - 1], b = p[i], l = c[i] - c[i - 1], t = (s - c[i - 1]) / l, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; return { x: a[0] + ux * l * t, y: a[1] + uy * l * t, ux, uy, h: dhuwur(s), ...o }; }
// gambar jalur + potong tembok ing dalan; asile poligon tabrakan
export function siapViaduk(isi, jarakDalan) {
  const A = isi.rel.find(r => r[0][0] === -591.1 && r[0][1] === 55.9 && r[r.length - 1][0] === -301.1), B = isi.rel.find(r => r[0][0] === -301.1 && r[r.length - 1][0] > 400); if (!A || !B) return []; isi.rel = isi.rel.filter(r => r !== A && r !== B);
  // sudut dialusi (Chaikin) ben sepure ora patah
  let p = A.concat(B.slice(1)); for (let k = 0; k < 2; k++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; }
  const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); G = { p, c, L: c[c.length - 1], t: [] };
  const buka = s => [-LB, 0, LB].some(o => { const q = di(s); return jarakDalan(q.x - q.uy * o, q.y + q.ux * o) < 1.1; }); let a = null; for (let s = NAIK[0]; s <= MUDHUN[1]; s += 1) { const b = buka(s); if (!b && a === null) a = s; if ((b || s + 1 > MUDHUN[1]) && a !== null) { if (s - a > 2) G.t.push([a, s]); a = null; } }
  const K = []; for (const [s0, s1] of G.t) for (let s = s0; s < s1; s += 12) { const q = di(s), w = di(Math.min(s1, s + 12)); if (Math.max(q.h, w.h) < .5) continue; K.push([[q.x - q.uy * LB, q.y + q.ux * LB], [w.x - w.uy * LB, w.y + w.ux * LB], [w.x + w.uy * LB, w.y - w.ux * LB], [q.x + q.uy * LB, q.y - q.ux * LB]]); } return K;
}
function bata() {   // siji ruas 6 m: pilar, lengkung buta, lis
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#8d5a42'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 14) for (let x = -(y / 14 % 2) * 17; x < 512; x += 34) { const v = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1; g.fillStyle = `rgb(${138 + v * 42 | 0},${82 + v * 28 | 0},${60 + v * 22 | 0})`; g.fillRect(x + 1, y + 1, 32, 12); }
  const lk = (r, w) => { g.fillStyle = w; g.beginPath(); g.moveTo(256 - r, 512); g.lineTo(256 - r, 250); g.arc(256, 250, r, Math.PI, 0); g.lineTo(256 + r, 512); g.closePath(); g.fill(); }; lk(186, '#d8c8ab'); lk(160, '#5b3c2f');
  g.save(); g.beginPath(); g.moveTo(96, 512); g.lineTo(96, 250); g.arc(256, 250, 160, Math.PI, 0); g.lineTo(416, 512); g.clip(); for (let y = 0; y < 512; y += 14) for (let x = -(y / 14 % 2) * 17; x < 512; x += 34) { const v = Math.abs(Math.sin(x * 7.3 + y * 31.7) * 43758.5) % 1; g.fillStyle = `rgba(${104 + v * 30 | 0},${66 + v * 20 | 0},${50 + v * 16 | 0},.92)`; g.fillRect(x + 1, y + 1, 32, 12); } const q = g.createLinearGradient(96, 0, 190, 0); q.addColorStop(0, 'rgba(20,10,6,.55)'); q.addColorStop(1, 'rgba(20,10,6,0)'); g.fillStyle = q; g.fillRect(96, 0, 320, 512); g.restore();
  g.fillStyle = '#d8c8ab'; g.fillRect(0, 0, 512, 34); g.fillStyle = 'rgba(40,24,16,.35)'; g.fillRect(0, 34, 512, 9); const d = g.createLinearGradient(0, 400, 0, 512); d.addColorStop(0, 'rgba(30,30,22,0)'); d.addColorStop(1, 'rgba(30,32,22,.5)'); g.fillStyle = d; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const warna = (g, w) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(w), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const kothak = (w, h, d, x, y, z, c) => warna(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
let sepur = [], tS = 0;
export function gaweViaduk(sc, pecah) {
  if (!G) return; const p = [], u = [], w = [], q4 = (a, b, c, d, t, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...[a, b, c, d][i]); u.push(...t[i]); w.push(k, k, k); } }, V = (q, o, h) => [q.x - q.uy * o, h, -(q.y + q.ux * o)];
  for (const [s0, s1] of G.t) { const n = Math.max(1, Math.round((s1 - s0) / 6)); for (let i = 0; i < n; i++) { const a = di(s0 + (s1 - s0) * i / n), b = di(s0 + (s1 - s0) * (i + 1) / n); if (a.h + b.h < .3) continue; const va = Math.min(1, a.h / H), vb = Math.min(1, b.h / H);
    for (const o of [LB, -LB]) { const k = (o > 0 ? [-a.uy, a.ux] : [a.uy, -a.ux]), t = .62 + .42 * Math.max(0, k[0] * -.905 + k[1] * -.1); q4(V(a, o, 0), V(b, o, 0), V(b, o, b.h), V(a, o, a.h), [[0, 1 - va], [1, 1 - vb], [1, 1], [0, 1]].map(e => [e[0], e[1]]), t); } }
    for (const s of [s0, s1]) { const a = di(s); if (a.h > .3) q4(V(a, LB, 0), V(a, -LB, 0), V(a, -LB, a.h), V(a, LB, a.h), [[0, 0], [.16, 0], [.16, 1], [0, 1]], .7); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(w, 3)); pecah(sc, new THREE.Mesh(g, bahanPanggang({ map: bata(), vertexColors: true, side: THREE.DoubleSide }, null)), 120);
  // dhek, jembatan wesi, pager, rel
  const L = [], mx = new THREE.Matrix4(), ta = (s, o) => { const q = di(s); mx.makeRotationY(Math.atan2(q.uy, q.ux)); mx.setPosition(q.x, q.h, -q.y); L.push(...o.map(e => e.applyMatrix4(mx))); };
  for (let s = 2; s < G.L - 2; s += 4) { const h = dhuwur(s), d = h > .5, jb = d && !G.t.some(([a, b]) => s > a + .5 && s < b - .5), o = [kothak(4.12, .12, 2.9, 0, .03, 0, '#7b746b'), kothak(4.12, .16, .09, 0, .19, .53, '#a9adb0'), kothak(4.12, .16, .09, 0, .19, -.53, '#a9adb0')]; for (let i = -3; i < 4; i++) o.push(kothak(.24, .1, 2.1, i * .58, .1, 0, '#4b3d33'));
    if (d) { o.push(kothak(4.12, .3, 5.5, 0, -.16, 0, jb ? '#3e4b50' : '#cbbd9f')); for (const e of [-2.62, 2.62]) if (jb) { o.push(kothak(4.14, 1.5, .16, 0, .25, e, '#47575d'), kothak(4.14, .1, .36, 0, 1.02, e, '#5b6d74'), kothak(.1, 1.4, .3, 0, .25, e, '#5b6d74')); } else o.push(kothak(.1, .95, .1, 0, .45, e, '#2f3a3f'), kothak(4.1, .06, .06, 0, .9, e, '#2f3a3f'), kothak(4.1, .05, .05, 0, .5, e, '#2f3a3f')); } ta(s, o); }
  pecah(sc, new THREE.Mesh(mergeGeometries(L), new THREE.MeshLambertMaterial({ vertexColors: true })), 120);
  // sepur: 4 gerbong
  const bG = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .15 }), bJ = new THREE.MeshStandardMaterial({ color: '#1a252c', roughness: .15, metalness: .4, emissive: '#ffdf9e', emissiveIntensity: .12 });
  for (let i = 0; i < 4; i++) { const o = new THREE.Group(), e = [kothak(17.6, 2.5, 2.7, 0, 2.05, 0, '#eef1f2'), kothak(17.64, .5, 2.74, 0, 1.25, 0, '#c8202f'), kothak(17.64, .14, 2.74, 0, 1.62, 0, '#1f4f8f'), kothak(17, .3, 2.2, 0, 3.4, 0, '#c3c9cc'), kothak(4, .55, 2.1, -5.6, .55, 0, '#22272b'), kothak(4, .55, 2.1, 5.6, .55, 0, '#22272b')]; for (const x of [-4.6, 0, 4.6]) e.push(kothak(1.3, 2, 2.78, x, 1.95, 0, '#d3d9dc')); const m = new THREE.Mesh(mergeGeometries(e), bG); m.castShadow = !R; o.add(m);
    const j = [-6.7, -2.3, 2.3, 6.7].map(x => new THREE.BoxGeometry(2.3, .95, 2.76).translate(x, 2.5, 0)); if (i === 0 || i === 3) j.push(new THREE.BoxGeometry(.1, 1.1, 2.3).translate(i ? -8.8 : 8.8, 2.5, 0)); o.add(new THREE.Mesh(mergeGeometries(j), bJ)); sc.add(o); sepur.push(o); }
}
// wira-wiri; kae posisi gerbong ing jalur
export function gerakViaduk(dt, ax, ay) {
  if (!G || !sepur.length) return; tS += dt; const A = 60, B = G.L - 60, D = (B - A) / 13, T = D + 14, k = tS % (2 * T), maju = k < T, f = Math.min(1, (maju ? k : k - T) / D), e = f * f * (3 - 2 * f), s0 = maju ? A + (B - A) * e : B - (B - A) * e;
  sepur.forEach((o, i) => { const s = s0 - (i - 1.5) * 18.2, a = di(s - 5.6), b = di(s + 5.6), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; o.visible = Math.hypot(x - ax, y - ay) < 520; if (!o.visible) return; o.position.set(x, (a.h + b.h) / 2 + .2, -y); o.rotation.set(0, Math.atan2(b.y - a.y, b.x - a.x), Math.atan2(b.h - a.h, 11.2)); });
}
