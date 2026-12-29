// Reklame akeh: papan gantung pinggir dalan, baliho dhuwur ruko, videotron ing dalan macet. Kabeh iklan dadi siji atlas supaya entheng.
import * as THREE from 'three';
import { P, isi, IKLAN, TEMBOK, SIMPANG, jarakDalan, dalamGedung, gambarIklan, pecah } from './kutha.js';
import { BLOK } from './dawa.js';
import { ingUmum } from './umum.js';
import { R, HEMAT_SEDHENG } from './mutu.js';
import { titikRuas, RUAS } from './kendaraan.js';

const K = 5, TW = R ? 256 : HEMAT_SEDHENG ? 384 : 512, TH = TW / 2, ac = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
export const ATLAS = { n: 1, l: [], tx: null };
const aktif = q => q.aktif !== false && (!q.nganti || q.nganti >= new Date().toISOString().slice(0, 10));
export function siapAtlas(d) {
  const l = ATLAS.l = [...(d.papan || []), ...(d.gedhe || []), ...(d.jpo || []), ...(d.tambahan || [])].filter(aktif).sort((a, b) => (b.mitra ? 1 : 0) - (a.mitra ? 1 : 0)).slice(0, K * K); ATLAS.n = Math.max(1, l.length);
  const c = document.createElement('canvas'); c.width = K * TW; c.height = K * TH; const g = c.getContext('2d'); g.fillStyle = '#d9d4c8'; g.fillRect(0, 0, c.width, c.height); const t = ATLAS.tx = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  (document.fonts?.load('400 40px Lilita') || Promise.resolve()).catch(() => {}).then(async () => { for (let i = 0; i < l.length; i++) { g.drawImage(await gambarIklan(l[i]), i % K * TW, (i / K | 0) * TH, TW, TH); if (i % 4 === 3) await new Promise(q => setTimeout(q)); } t.needsUpdate = true; }); return t;
}
const uvKothak = i => { const e = .004, x = i % K, y = i / K | 0; return [(x + e) / K, (x + 1 - e) / K, 1 - (y + 1 - e) / K, 1 - (y + e) / K]; };
// sisi bak truk: saben truk milih siji iklan saka atlas
export function bahanSisiTruk() { const m = new THREE.MeshLambertMaterial({ map: ATLAS.tx }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float iS;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = vec2((uv.x * .984 + .008 + mod(iS, ${K}.0)) / ${K}.0, 1.0 - (floor(iS / ${K}.0 + .001) + 1.0 - (uv.y * .984 + .008)) / ${K}.0);`); }; m.customProgramCacheKey = () => 'sisiTruk'; return m; }

// ---------- dalan sing tansah macet: [jeneng, x, y, dawa]
const TETEP = [['Jalan Jendral Achmad Yani', 52, -235, 150], ['Jalan Jendral Achmad Yani', 140, 215, 130], ['Jalan Gajah Mada', -48, -752, 150], ['Jalan Jenggolo', 206, 520, 140], ['Jalan Diponegoro', -330, -730, 130], ['Jalan Raya Candi', -440, -1235, 140], ['Jalan Raya Buduran', 452, 1945, 150], ['Jalan Raya Buduran', 880, 3560, 150], ['Jalan Raya Suko', -1839, -172, 140]];
let zt = null;
export function zonaTetep() {
  if (zt) return zt; zt = []; const t = {}; for (const [n, x, y, dawa] of TETEP) { const c = []; for (const r of RUAS) { if (r.n !== n || r.L < 70) continue; let m = 1e9, sm = 0; for (let s = 0; s <= r.L; s += 6) { titikRuas(r, s, 0, t); const d = Math.hypot(t.x - x, t.y - y); if (d < m) { m = d; sm = s; } } if (m < 45) c.push([m, r, sm]); }
    c.sort((a, b) => a[0] - b[0]); if (!c.length) continue; const l = c[0][1].satu ? [c[0]] : c.filter(q => q[0] < c[0][0] + 4).slice(0, 2); for (const [, r, sm] of l) { const s = Math.min(r.L - 4, sm + dawa / 2); zt.push({ m: { w: r.w }, r, s, dawa: Math.min(s - 4, dawa), tetep: true, fas: zt.length * 2.3, n }); } }
  return zt;
}
export const sumbatan = (z, w) => (w + z.fas) % 9 > 3.8;   // gerbang seret: mbukak sedhela, nutup suwe

export function gaweReklame(sc) {
  const sP = [], sN = [], tP = [], tU = [], lP = [], v = new THREE.Vector3(); let no = 0; const pas = [];
  const kothak = (A, w, h, d, x, y, z, m, N) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed().applyMatrix4(m); A.push(...g.attributes.position.array); N?.push(...g.attributes.normal.array); };
  const layar = (w, h, x, y, z, m, i, walik) => { const [a, b, c, d] = uvKothak(i), q = walik ? [[w / 2, -h / 2], [-w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]] : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], U = [[a, c], [b, c], [b, d], [a, d]]; for (const k of [0, 1, 2, 0, 2, 3]) { v.set(x + q[k][0], y + q[k][1], z).applyMatrix4(m); tP.push(v.x, v.y, v.z); tU.push(...U[k]); } };
  const milih = () => { const i = (no * 7 + 3) % ATLAS.n; no++; return i; }, bebas = (x, y, r) => !TEMBOK.some(t => Math.abs(t[0] - x) < 9 && Math.hypot(t[0] - x, t[1] - y) < r + t[2]), kisi = new Map(), cedhak = (x, y, r) => { const a = Math.floor(x / 40), b = Math.floor(y / 40); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of kisi.get((a + i) + ',' + (b + j)) || []) if (Math.hypot(q[0] - x, q[1] - y) < r) return true; return false; }, catet = (x, y) => { const k = Math.floor(x / 40) + ',' + Math.floor(y / 40); if (!kisi.has(k)) kisi.set(k, []); kisi.get(k).push([x, y]); };
  for (const q of IKLAN) catet(q.x, q.y); this_videotron();
  // 1. papan gantung: cagak siji ing trotoar, papane mlebu dhuwur dalan
  for (const j of isi.jalan) { if (j.w < 10) continue; const sela = j.n === 'Jalan Lingkar Timur' ? 130 : 52; let s0 = 20, sis = 1; for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    while (s0 < l) { let oke = false; for (const s of [sis, -sis]) { const nx = -uy * s, ny = ux * s, o = j.w / 2 + 1.25, x = a[0] + ux * s0 + nx * o, y = a[1] + uy * s0 + ny * o; if (jarakDalan(x, y) < .9 || dalamGedung(x, -y) || ingUmum(x, y, 2) || cedhak(x, y, 30) || !bebas(x, y, 1.1) || SIMPANG.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 12)) continue;
        const m = new THREE.Matrix4().makeRotationY(Math.atan2(ux, -uy)).setPosition(P(x, y, 0)), sg = Math.sign(-nx * Math.cos(Math.atan2(ux, -uy)) - ny * Math.sin(Math.atan2(ux, -uy))) || 1, w = 5.4, h = 2.7, cx = sg * (w / 2 - .9), i1 = milih(), i2 = milih();
        kothak(sP, .26, 8.9, .26, 0, 4.45, 0, m, sN); kothak(sP, .6, .3, .6, 0, .15, 0, m, sN); kothak(sP, w + .2, h + .2, .26, cx, 7.05, 0, m, sN); layar(w, h, cx, 7.05, .14, m, i1); layar(w, h, cx, 7.05, -.14, m, i2, true); for (const k of [-1.6, 1.6]) for (const z of [-.62, .62]) { kothak(sP, .05, .05, .6, cx + k, 8.62, z * .55, m, sN); kothak(lP, .5, .08, .18, cx + k, 8.58, z, m); }
        TEMBOK.push([x, y, .16]); catet(x, y); IKLAN.push({ x, y, a: 0, q: ATLAS.l[i1], akeh: true }); pas.push([x, y]); sis = -s; oke = true; break; }
      s0 += oke ? sela : 7; } s0 -= l; } }
  // 2. baliho ing dhuwur ruko
  let atap = 0; for (const o of BLOK) { if (o.k !== 'ruko' || o.pjg < 7.5 || ac(o.r, 201) > .5) continue; const H = 3.6 + (o.lt - 1) * 3.4 + .7, w = Math.min(o.pjg - .8, 9), h = w / 2, x = o.x + o.ux * o.pjg / 2 + o.nx * 1.1, y = o.y + o.uy * o.pjg / 2 + o.ny * 1.1, m = new THREE.Matrix4().makeRotationY(Math.atan2(-o.nx, o.ny)).setPosition(P(x, y, 0)); kothak(sP, w + .24, h + .24, .2, 0, H + .9 + h / 2, -.12, m, sN); for (const k of [-w * .36, 0, w * .36]) { kothak(sP, .14, 1.1, .14, k, H + .45, -.12, m, sN); kothak(sP, .1, .1, 1.5, k, H + .8, -.8, m, sN); kothak(lP, .5, .08, .18, k, H + .72, .62, m); kothak(sP, .05, .05, .75, k, H + .72, .3, m, sN); } layar(w, h, 0, H + .9 + h / 2, 0, m, milih()); atap++; }
  const bm = new THREE.MeshStandardMaterial({ color: '#343b41', roughness: .55, metalness: .45 }), geo = (p, n, u) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g; };
  const ml = new THREE.MeshBasicMaterial({ map: ATLAS.tx }); ml.color.setScalar(.92); if (sP.length) { pecah(sc, new THREE.Mesh(geo(sP, sN), bm), 150); pecah(sc, new THREE.Mesh(geo(tP, null, tU), ml), 150); pecah(sc, new THREE.Mesh(geo(lP), new THREE.MeshBasicMaterial({ color: '#fff1cf' })), 150); }
  // 3. videotron: layar gedhe ing ngarep antrian macet, iklane gonta-ganti
  function this_videotron() {
    const t = {}; let k = 0; for (const z of zonaTetep()) { let ap = null; for (let s = z.s + 4; s > z.s - 60 && !ap; s -= 4) { titikRuas(z.r, s, 0, t); for (const e of z.r.satu ? [1, -1] : [1]) { const o = z.r.w / 2 + 1.5, x = t.x - t.uy * o * e, y = t.y + t.ux * o * e; if (jarakDalan(x, y) < .9 || dalamGedung(x, -y) || cedhak(x, y, 24) || !bebas(x, y, 1.2)) continue; ap = { x, y, e, ux: t.ux, uy: t.uy }; break; } } if (!ap) continue;
      const a = Math.atan2(-ap.ux, ap.uy), m = new THREE.Matrix4().makeRotationY(a).setPosition(P(ap.x, ap.y, 0)), nx = ap.uy * ap.e, ny = -ap.ux * ap.e, sg = Math.sign(nx * Math.cos(a) + ny * Math.sin(a)) || 1, w = 8.4, h = 4.2, cx = sg * (w / 2 - 1.5), Y = 8.1; kothak(sP, .46, 10.4, .46, 0, 5.2, -.3, m, sN); kothak(sP, 1.1, .4, 1.1, 0, .2, -.3, m, sN); kothak(sP, w + .4, h + .4, .4, cx, Y, -.2, m, sN); kothak(sP, w + .2, .1, .9, cx, Y - h / 2 - .3, .3, m, sN);
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bahanVideo(k)); o.applyMatrix4(new THREE.Matrix4().makeTranslation(cx, Y, .03).premultiply(m)); sc.add(o); VIDEO.push({ o, k, x: ap.x, y: ap.y }); TEMBOK.push([ap.x, ap.y, .3]); catet(ap.x, ap.y); IKLAN.push({ x: ap.x, y: ap.y, a, q: ATLAS.l[0], akeh: true, video: k }); k++; } }
  return { gantung: pas.length, atap, video: VIDEO.length };
}
// videotron: rong iklan digeser alus, garis LED tipis
const VIDEO = [], uV = { value: 0 };
function bahanVideo(k) { const m = new THREE.MeshBasicMaterial({ map: ATLAS.tx }); m.onBeforeCompile = s => { s.uniforms.uV = uV; s.uniforms.uN = { value: ATLAS.n }; s.uniforms.uK = { value: k }; s.fragmentShader = 'uniform float uV, uN, uK;\n' + s.fragmentShader.replace('#include <map_fragment>', `{ float w = uV / 4.0 + uK * .37, i0 = floor(w), g = smoothstep(.88, 1.0, fract(w)), x = vMapUv.x + g, i = mod((i0 + step(1.0, x)) * 3.0 + uK * 5.0, uN); vec2 q = vec2(fract(x) * .984 + .008, vMapUv.y * .984 + .008); vec2 a = vec2((q.x + mod(i, ${K}.0)) / ${K}.0, 1.0 - (floor(i / ${K}.0 + .001) + 1.0 - q.y) / ${K}.0); vec4 c = textureGrad(map, a, dFdx(vMapUv) / ${K}.0, dFdy(vMapUv) / ${K}.0); diffuseColor.rgb *= c.rgb * (1.12 + .05 * sin(vMapUv.y * 420.0)); }`); }; m.customProgramCacheKey = () => 'videotron'; return m; }
export function updateReklame(waktu, ax, ay, jr) { uV.value = waktu % 4000; for (const q of VIDEO) q.o.visible = Math.hypot(q.x - ax, q.y - ay) < jr; }
export const iklanVideo = o => ATLAS.l[((Math.floor(uV.value / 4 + o.video * .37)) * 3 + o.video * 5) % ATLAS.n];
