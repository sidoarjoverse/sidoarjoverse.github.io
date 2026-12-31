// Cak Darjo, awak anyar v2. Rai, warna, lan batik tetep jupuk teko makeCakDarjo() (siji sumber); awake organik kabeh.
import * as THREE from 'three';
import { makeCakDarjo } from '/sidoarjoverse.github.io/js/world.js';
import { gaweRai } from './rai.js';
import { smin, kapsul, lonjong, jaring } from './lempung.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep;
export const UK = { paha: .45, betis: .43, lengen: .315, ngisor: .295, ngadeg: 1.017 };
const kunci = (k, f) => { for (let i = 1; i < k.length; i++) if (f <= k[i][0]) { const [a, x] = k[i - 1], [b, y] = k[i], t = clamp((f - a) / (b - a), 0, 1); return x + (y - x) * t * t * (3 - 2 * t); } return k[k.length - 1][1]; };
const mat = (c, r = .8, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, ...o });
// kulit: anget nang wates bayangan (cahya nembus kulit)
const kulitMat = c => { const m = mat(c, .52, { sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color('#ffb898') }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
 { float w = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += directionalLights[0].color * vec3(.05,.014,.005) * smoothstep(-.35,.08,w) * smoothstep(.55,.08,w) * diffuseColor.rgb; }
#endif`); }; return m; };
export function sendi(A, C, a, b, pole) { const d = C.clone().sub(A), L = Math.min(d.length(), (a + b) * .999), n = d.normalize(), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); return { B: A.clone().addScaledVector(n, x).addScaledVector(p, h), C: A.clone().addScaledVector(n, L) }; }
export class Ruas {   // tabung lentur ngetutno garis patah (pojoke dialusno)
  constructor(m, jari, { nR = 28, nL = 56, uu = 1, vv = 1.6, lipat = null } = {}) { Object.assign(this, { nR, nL, jari, lipat });
    const g = this.g = new THREE.BufferGeometry(), uv = [], ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((nR + 1) * (nL + 1) * 3), 3));
    for (let i = 0; i <= nL; i++) for (let j = 0; j <= nR; j++) uv.push(j / nR * uu, i / nL * vv);
    for (let i = 0; i < nL; i++) for (let j = 0; j < nR; j++) { const a = i * (nR + 1) + j, b = a + nR + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.m = new THREE.Mesh(g, m); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; }
  atur(T, sisih, bunder = .4) { const { nR, nL } = this, kur = new THREE.CurvePath(); let p0 = T[0];
    for (let i = 1; i < T.length - 1; i++) { const u = T[i].clone().sub(T[i - 1]), w = T[i + 1].clone().sub(T[i]), r = Math.min(u.length(), w.length()) * bunder, a = T[i].clone().addScaledVector(u.normalize(), -r), b = T[i].clone().addScaledVector(w.normalize(), r); kur.add(new THREE.LineCurve3(p0, a)); kur.add(new THREE.QuadraticBezierCurve3(a, T[i], b)); p0 = b; }
    kur.add(new THREE.LineCurve3(p0, T[T.length - 1]));
    const P = [], pos = this.g.attributes.position; for (let i = 0; i <= nL; i++) P.push(kur.getPointAt(i / nL));
    let x = null; for (let i = 0; i <= nL; i++) { const s = i / nL, t = P[Math.min(nL, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(); x = (x || sisih).clone(); x.addScaledVector(t, -x.dot(t)).normalize(); const y = t.clone().cross(x), R = this.jari(s);
      const lk = i > 0 && i < nL ? P[i + 1].clone().add(P[i - 1]).addScaledVector(P[i], -2) : V(0, 0, 0), kl = lk.length() * nL * .5; if (kl > 1e-5) lk.normalize();   // sisih njero tekukan
      for (let j = 0; j <= nR; j++) { const a = j / nR * PI * 2, n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); let r = R; if (this.lipat) r += this.lipat(s, a, Math.max(0, n.dot(lk)) * Math.min(1, kl * 3)); pos.setXYZ(i * (nR + 1) + j, P[i].x + n.x * r, P[i].y + n.y * r, P[i].z + n.z * r); } }
    pos.needsUpdate = true; this.g.computeVertexNormals(); const N = this.g.attributes.normal; for (let i = 0; i <= nL; i++) { const a = i * (nR + 1), b = a + nR, q = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, q.x, q.y, q.z); N.setXYZ(b, q.x, q.y, q.z); } return this; }
}
const pasang = (g, m, o) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
// ---------------- TANGAN: telapak, 4 driji 3 ruas, jempol. Rangka: epek nang -Y, driji nang +Z, pergelangan nang (0,0,-.15)
const POLA = {   // tekukan driji per ruas (radian) + mbukake + garis jempol
  gegem: { t: [.6, 1.25, 1.05], b: 0, j: [[-.03, -.008, -.1], [-.066, -.03, -.055], [-.056, -.064, -.008]] },
  leren: { t: [.3, .4, .3], b: .03, j: [[-.028, -.004, -.105], [-.07, -.018, -.066], [-.074, -.04, -.012]] },
  mbukak: { t: [.03, .08, .07], b: .17, j: [[-.028, -.002, -.105], [-.08, -.008, -.07], [-.116, -.01, -.018]] },
};
export const TG = .9;   // ukuran tangan dicocokno karo awak
const alur = (P, n) => new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y, p.z]);
const selang = (x, y, z, P, r0, r1) => { let m = 9, n = P.length - 1; for (let i = 0; i < n; i++) m = Math.min(m, kapsul(x, y, z, P[i], P[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n)); return m; };   // driji siji garis alus, tanpa benjolan ruas
const simpenTangan = {};
export function geoTangan(pola, s) { const kc = pola + s; if (simpenTangan[kc]) return simpenTangan[kc]; const { t, b, j } = POLA[pola];
  const X = [-.053, -.018, .017, .05], Z = [-.004, .002, -.002, -.014], P = [.93, 1, .95, .8], R = [.0205, .021, .0205, .0185];
  const D = X.map((x, i) => { let a = 0, p = [x, 0, Z[i]]; const y = (x + .002) / .05 * b, r = [[x * .8, .002, Z[i] - .04], p]; [.043, .029, .024].forEach((l, k) => { a += t[k]; const L = l * P[i]; p = [p[0] + Math.sin(y) * Math.cos(a) * L, p[1] - Math.sin(a) * L, p[2] + Math.cos(a) * Math.cos(y) * L]; r.push(p); }); return alur(r, 16); }), J = alur(j, 12);
  const f = (x0, y, z) => { const x = x0 * -s; let d = lonjong(x, y, z, [0, -.002, -.056], [.071, .034, .07]); d = smin(d, kapsul(x, y, z, [0, 0, -.172], [0, 0, -.1], .042, .044), .07);
    let dr = 9; for (let i = 0; i < 4; i++) dr = smin(dr, selang(x, y, z, D[i], R[i], R[i] * .88), .007); d = smin(d, dr, .026); return smin(d, selang(x, y, z, J, .0275, .0205), .03); };
  return simpenTangan[kc] = jaring(f, [-.17, -.14, -.26], [.17, .07, .15], .0045); }
// ---------------- SEPATU (tungkak = 0,0,0; lemah = y -.125)
let gSep; function sepatu(M) { const g = new THREE.Group(); gSep ||= (() => {
    const at = (x, y, z) => { let d = lonjong(x, y, z, [0, -.05, -.02], [.083, .075, .1]); d = smin(d, lonjong(x, y, z, [0, -.075, .13], [.09, .058, .105]), .06); d = smin(d, lonjong(x, y, z, [0, -.045, .055], [.07, .062, .11]), .05); d = smin(d, kapsul(x, y, z, [0, -.03, -.01], [0, .035, -.018], .066, .062), .04); return Math.max(d, -.103 - y, y - .035); };
    const so = (x, y, z) => { const k = .084 + .012 * ss(z, -.06, .16), q = Math.max(0, Math.abs(z - .055) - .098), w = k - .0; const h = Math.hypot(Math.abs(x) > 0 ? x : 0, q) - w; return Math.max(h, Math.abs(y + .108) - .017) - .005; };
    return [jaring(at, [-.12, -.13, -.15], [.12, .06, .27], .007), jaring(so, [-.13, -.15, -.17], [.13, -.07, .28], .007)]; })();
  pasang(gSep[0], M.sepatu, g); pasang(gSep[1], M.sol, g);
  for (let i = 0; i < 4; i++) { const z = .045 + i * .027, y = .012 - i * .0125; new Ruas(M.tali, () => .0065, { nR: 8, nL: 14 }).atur([V(-.042, y - .02, z), V(-.02, y + .004, z + .004), V(.02, y + .004, z + .004), V(.042, y - .02, z)], V(0, 0, 1)).m && g.add(new Ruas(M.tali, () => .0065, { nR: 8, nL: 14 }).atur([V(-.045, y - .018, z), V(0, y + .012, z + .006), V(.045, y - .018, z)], V(0, 0, 1), .8).m); }
  const kr = new THREE.TorusGeometry(.058, .012, 10, 32); const q = pasang(kr, M.sepatu, g); q.rotation.x = PI / 2 - .06; q.position.set(0, .034, -.018); return g; }
// ---------------- BADAN: penampang lonjong, pundak mudhun alus
const LB = [[-.075, .272, .182], [.05, .262, .178], [.2, .252, .176], [.36, .268, .184], [.48, .278, .182], [.57, .262, .168], [.635, .205, .142], [.68, .138, .115], [.715, .1, .1]];
const amb = (y, k) => { let i = 1; while (i < LB.length - 1 && y > LB[i][0]) i++; const p = [LB[Math.max(0, i - 2)], LB[i - 1], LB[i], LB[Math.min(LB.length - 1, i + 1)]], t = clamp((y - p[1][0]) / (p[2][0] - p[1][0]), 0, 1), m1 = (p[2][k] - p[0][k]) / (p[2][0] - p[0][0] || 1) * (p[2][0] - p[1][0]), m2 = (p[3][k] - p[1][k]) / (p[3][0] - p[1][0] || 1) * (p[2][0] - p[1][0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[1][k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p[2][k] + (t3 - t2) * m2; };
const titikB = (y, a, off = 0) => { const e = 2 / 2.35, c = Math.cos(a), s = Math.sin(a), w = amb(y, 1) + off, d = amb(y, 2) + off; return V(Math.sign(s) * Math.abs(s) ** e * w, y, Math.sign(c) * Math.abs(c) ** e * d - .012 * ss(y, .1, .5)); };   // a=0 ngarep
function lembar(nu, nv, f, uv) { const P = [], U = [], ix = []; for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) { const p = f(j / nu, i / nv); P.push(p.x, p.y, p.z); U.push(...uv(j / nu, i / nv)); } for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
const bukak = y => kunci([[-.08, .4], [.3, .34], [.55, .42], [.66, .62], [.72, .95]], y);   // bukaan kemeja (sudut)
const kerut = (y, a) => Math.sin(a * 5 + y * 9) * .0025 + Math.sin(a * 3.1 - y * 17 + 1) * .002 + Math.sin(a * 9 + 2) * .0035 * ss(-y, -.12, .08);
function gaweBadan(M) { const g = new THREE.Group();
  pasang(lembar(80, 40, (u, v) => { const y = -.06 + v * .785; return titikB(y, u * 2 * PI, -.016); }, (u, v) => [u, v]), M.kaos, g);   // kaos
  const yh = v => -.075 + v * .775, badanK = off => (u, v) => { const y = yh(v), b = bukak(y), a = b + u * (2 * PI - 2 * b), p = titikB(y, a, .012 + off + kerut(y, a) + .012 * ss(-y, -.02, .08)); return p; }, uvK = (u, v) => [u * 3, v * 1.35];
  pasang(lembar(110, 50, badanK(0), uvK), M.kain, g); const dj = lembar(110, 50, badanK(-.012), uvK); pasang(dj, M.kainJero, g);
  const garisT = (u, off) => Array.from({ length: 26 }, (_, i) => badanK(off)(u, i / 25));   // pinggiran + kelim ditekuk (kandhel)
  for (const u of [0, 1]) { const L = garisT(u, -.004), r = new Ruas(M.kain, () => .0095, { nR: 10, nL: 60, uu: .1, vv: 1.4 }); r.atur(L, V(0, 0, 1), .3); g.add(r.m); }
  { const L = Array.from({ length: 60 }, (_, i) => badanK(-.005)(i / 59, 0)); g.add(new Ruas(M.kain, () => .0095, { nR: 10, nL: 160, uu: .1, vv: 3 }).atur(L, V(0, 1, 0), .3).m); }
  for (let i = 0; i < 5; i++) { const y = .52 - i * .125, b = bukak(y) + .085, p = titikB(y, 2 * PI - b, .018), q = pasang(new THREE.CylinderGeometry(.0135, .0135, .007, 20), M.kancing, g); q.position.copy(p); q.quaternion.setFromUnitVectors(V(0, 1, 0), titikB(y, -b, .2).sub(titikB(y, -b, 0)).normalize()); }
  // kerah: ngubengi gulu, mlipat metu, lancip nang ngarep
  const krh = off => (u, v) => { const a = .62 + u * (2 * PI - 1.24), dpn = ss(Math.cos(a), .1, .82), w = v, yA = .722 - dpn * .035, tinggi = .05 * Math.sin(Math.min(1, w * 2.2) * PI / 2) , mudhun = Math.max(0, w - .35) / .65 * (.085 + dpn * .075), r = .112 + (w < .35 ? w * .03 : .0105 + (w - .35) * (.075 + dpn * .055)) + off; return V(Math.sin(a) * r * 1.06 + Math.sign(Math.sin(a)) * dpn * (w > .35 ? (w - .35) * .02 : 0), yA + tinggi - mudhun, Math.cos(a) * r * .98 - .005 + dpn * .008); };
  pasang(lembar(70, 16, krh(0), (u, v) => [u * 1.6, v * .3]), M.kain2, g); pasang(lembar(70, 16, krh(-.008), (u, v) => [u * 1.6, v * .3]), M.kain2, g);
  { const L = Array.from({ length: 70 }, (_, i) => krh(-.004)(i / 69, 1)); g.add(new Ruas(M.kain, () => .007, { nR: 8, nL: 140, uu: .1, vv: 2 }).atur(L, V(0, 1, 0), .3).m); for (const u of [0, 1]) g.add(new Ruas(M.kain, () => .007, { nR: 8, nL: 30, uu: .1, vv: .4 }).atur(Array.from({ length: 12 }, (_, i) => krh(-.004)(u, i / 11)), V(0, 1, 0), .3).m); }
  const kk = pasang(new THREE.TorusGeometry(.098, .011, 10, 48), M.kaos, g); kk.position.set(0, .7, .006); kk.rotation.x = PI / 2 + .22;   // kerah kaos
  g.add(new Ruas(M.kulit, f => kunci([[0, .092], [.5, .083], [1, .095]], f), { nR: 32, nL: 16 }).atur([V(0, .64, 0), V(0, .9, .01)], V(1, 0, 0)).m);
  pasang(jaring((x, y, z) => lonjong(x, y, z, [0, -.02, -.01], [.232, .15, .168]), [-.26, -.2, -.2], [.26, .15, .2], .016), M.clana, g); return g; }
// ---------------- SIRAH: rai asli dilungguhno nang wujud lonjong
const K = .455;
export const WUJUD = { x: .765, z: .8, m: .86, jw: .1, jp: 2.6, pipi: 0, uk: .93 };   // lebar, jero, mburi, janggut, ukuran sirah
export const bentuk = p => { const W = WUJUD, y = p.y / .46, j = Math.max(0, -y), a = Math.max(0, y), f = 1 - W.jw * j ** W.jp - W.pipi * ss(j, .1, .75) - .02 * a; return V(p.x * W.x * f, p.y * (y < 0 ? .86 : .84), (p.z * (p.z > 0 ? W.z - .1 * j * j : W.m - .16 * j ** 1.3))); };
const lengkung = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = bentuk(V(p.getX(i), p.getY(i), p.getZ(i))); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); return g; };
export const bal = (az, el, r = 1) => V(Math.sin(az) * Math.cos(el) * .44 * r, Math.sin(el) * .46 * r, Math.cos(az) * Math.cos(el) * .43 * r);
export const GAYA = { gawe: null };
function rambut(M) { if (GAYA.gawe) return GAYA.gawe(M, { lembar, pasang, Ruas, bentuk, bal }); const g = new THREE.Group(), rnd = (a => () => (a = a * 16807 % 2147483647) / 2147483647)(91);
  const wates = az => { const d = Math.abs(az) * 57.3; return kunci([[0, .52], [38, .5], [58, .42], [68, .06], [76, -.12], [83, -.06], [88, .2], [104, .2], [116, -.2], [150, -.5], [180, -.55]], d); };
  const kp = (u, v) => { const az = (u - .5) * 2 * PI, lo = wates(az), el = PI / 2 + (lo - PI / 2) * v; return bentuk(bal(az, el, 1.004 + .05 * (1 - v ** 3) + .012 * (1 - v))); };
  pasang(lembar(200, 50, kp, (u, v) => [u, v]), M.rambutC, g);
  const helai = (T, r, gp = .5) => { const q = new Ruas(M.rambut, f => r * Math.sin(Math.min(1, f * 1.6 + .12) * PI / 2) * (1 - ss(f, .5, 1) * .96), { nR: 10, nL: 18 }).atur(T, V(1, 0, 0), .5); g.add(q.m); };
  const N = 190; for (let i = 0; i < N; i++) { const bar = i / N, x = (rnd() * 2 - 1), az0 = x * 2.3, el0 = 1.45 - bar * .55 - Math.abs(x) * .12;   // dhuwur: nyisir ngarep, bertekstur
    const z0 = .28 - bar * -.0 - rnd() * .68, X = x * .3, yy = Math.sqrt(Math.max(0, 1 - (X / .44) ** 2 - (z0 / .43) ** 2)) * .46, p = V(X, yy, z0), q = V(X + (rnd() - .5) * .07, 0, z0 + .2 + rnd() * .06); if (z0 > .15 || Math.hypot(X / .44, z0 / .43) > .97) continue;
    q.y = Math.sqrt(Math.max(.02, 1 - (q.x / .44) ** 2 - (q.z / .43) ** 2)) * .46; const up = 1.05 + rnd() * .03; helai([bentuk(p.multiplyScalar(1.02)), bentuk(p.clone().lerp(q, .5).multiplyScalar(up + .04)), bentuk(q.multiplyScalar(up + .01))], .03 + rnd() * .012); }
  for (let b = 0; b < 2; b++) for (let i = 0; i < 13; i++) { const x = (i / 12 * 2 - 1) + (rnd() - .5) * .08, az = x * (.92 - b * .1), sw = .1 + rnd() * .09;   // poni
    const e1 = .53 - b * -.1 + rnd() * .07 + Math.abs(x) * .0; helai([bentuk(bal(az * .82, 1.12, 1.05)), bentuk(bal(az * .95, .84, 1.115 - b * .02)), bentuk(bal(az + sw * .5, e1 + .14, 1.09)), bentuk(bal(az + sw, e1 - .06, 1.035))], .04); }
  for (let i = 0; i < 90; i++) { const az = PI + (rnd() * 2 - 1) * 1.2, e = 1.25 - rnd() * 1.0; helai([bentuk(bal(az, e, 1.03)), bentuk(bal(az + (rnd() - .5) * .1, e - .2, 1.085 - (1.25 - e) * .02)), bentuk(bal(az + (rnd() - .5) * .16, e - .42, 1.045))], .036); }   // mburi
  return g; }
function kuping(M, s) { const f = (x, y, z) => { const d = lonjong(x, y, z, [0, 0, 0], [.026, .068, .046]), l = lonjong(x, y, z, [.026, .004, .004], [.02, .042, .026]); return -smin(-d, l, .014); }; const q = pasang(jaring(f, [-.05, -.09, -.07], [.05, .09, .07], .0055), M.kulit, new THREE.Group()); const p = bentuk(bal(s * 1.66, -.04, 1.0)); q.position.copy(p); q.scale.x = s; q.rotation.set(.12, s * -.28, 0); return q; }
export function gaweSirah(M, eks, mulut, gaya = 'A') { const src = makeCakDarjo({ tongkat: false }), h = src.userData.anim.head; src.userData.ekspresi(eks); if (mulut) src.userData.ekspresi(mulut); h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.updateMatrixWorld(true); h.parent.remove(h); h.updateMatrixWorld(true);
  const o = new THREE.Group(), muka = h.children.find(c => c.isGroup && c.children.length > 10);
  const kulit = lengkung(new THREE.SphereGeometry(.5, 240, 180).scale(.88, .92, .86)); { const p = kulit.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot((Math.abs(x) - .2) / .085, (y + .085) / .062), k = z > 0 ? Math.exp(-d * d * .8) * .55 : 0; c.push(1, 1 - k * .36, 1 - k * .42); } kulit.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); if (gaya !== 'A') { const n = kulit.attributes.normal, d = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let t = 0; if (z > 0) { const w = .037, a = Math.hypot(x / w, (y + .066) / .031); t = .047 * Math.exp(-(a ** 2.2) * .5) + .012 * Math.exp(-((x / .02) ** 2 + ((y - .0) / .045) ** 2)) + .01 * [-1, 1].reduce((q, s) => q + Math.exp(-(((x - s * .155) / .08) ** 2 + ((y + .1) / .05) ** 2)), 0) * (eks === 'senang' ? 1.5 : .8); } d.push(t); } for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * d[i] * .3, p.getY(i) + n.getY(i) * d[i] * .3, p.getZ(i) + d[i]); kulit.computeVertexNormals(); } }
  pasang(kulit, M.rai, o);
  if (gaya === 'A') muka.traverse(m => { if (!m.isMesh) return; for (let q = m; q && q !== muka; q = q.parent) if (!q.visible) return; if (m.material.color?.getHexString() === 'f1958f') return;   // merona diganti gradasi alus nang kulit
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld); lengkung(g); const lensa = m.material.transparent, hd = m.position.x === 0 && Math.abs(m.position.y + .07) < .005 && m.scale.x > .055 && m.scale.x < .065; if (hd) return; let mt = m.material; if (lensa) return; const q = pasang(g, mt, o); if (lensa || !m.material.isMeshStandardMaterial) q.castShadow = false; if (lensa) q.renderOrder = 5; });
  if (gaya !== 'A') { gaweRai(o, { M, bentuk, Ruas, lembar, pasang, mat }, gaya, eks, mulut); for (const s of [-1, 1]) o.add(kuping(M, s)); o.add(rambut(M)); return o; }
  const hd = pasang(new THREE.SphereGeometry(.5, 32, 24), M.kulit, o); hd.scale.set(.074, .062, .066); hd.position.copy(bentuk(bal(0, -.16, 1.035)));   // irung
  for (const s of [-1, 1]) { o.add(kuping(M, s)); const T = [bentuk(V(s * .243, .035, .385)), bentuk(V(s * .36, .042, .3)), bentuk(V(s * .452, .045, .12)), bentuk(V(s * .462, .04, -.02)), bentuk(V(s * .455, -.03, -.06))]; o.add(new Ruas(M.bingkai, () => .0068, { nR: 8, nL: 30 }).atur(T, V(0, 1, 0), .45).m); }
  o.add(rambut(M)); return o; }
// ---------------- RAKIT
export function gaweDarjo() {
  const asli = document.createElement.bind(document), SK = 4;   // batik cetha: kanvas pola digambar 4× luwih rinci
  document.createElement = (t, ...a) => { const e = asli(t, ...a); if (t !== 'canvas') return e; const P = HTMLCanvasElement.prototype, w = Object.getOwnPropertyDescriptor(P, 'width'), h = Object.getOwnPropertyDescriptor(P, 'height'); Object.defineProperty(e, 'width', { get: () => w.get.call(e) / SK, set: v => w.set.call(e, v * SK), configurable: true }); Object.defineProperty(e, 'height', { get: () => h.get.call(e) / SK, set: v => h.set.call(e, v * SK), configurable: true }); const gc = e.getContext.bind(e); let c; e.getContext = (...z) => { if (!c) { c = gc(...z); c.scale(SK, SK); } return c; }; return e; };
  const src = makeCakDarjo({ tongkat: false }); document.createElement = asli; const kain0 = src.userData.anim.arms[0].children[0].material, peta = () => { const t = kain0.map.clone(); delete t.source.data.width; delete t.source.data.height; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const kn = { roughness: .88, sheen: .25, sheenRoughness: .8, sheenColor: new THREE.Color('#8fa3c8') };
  const M = { kain: new THREE.MeshPhysicalMaterial({ map: peta(), ...kn, side: 2 }), kain2: new THREE.MeshPhysicalMaterial({ map: peta(), ...kn, side: 2 }), kainJero: mat('#26334b', .9, { side: THREE.BackSide }), kaos: mat('#f3f0e8', .92, { side: 2 }), clana: mat('#2e3440', .86, { sheen: .3, sheenRoughness: .7, sheenColor: new THREE.Color('#7f8aa0') }), kulit: kulitMat('#ecbb90'), kancing: mat('#f4ecd8', .35), sepatu: mat('#f4f2ec', .62), sol: mat('#ddd7ca', .8), tali: mat('#cdd5df', .8), rambut: mat('#2a1e17', .55, { sheen: .18, sheenRoughness: .45, sheenColor: new THREE.Color('#8a6548') }), rambutC: mat('#2a1e17', .7, { side: 2 }), bingkai: mat('#241f1b', .3), manset: mat('#202c44', .85, { side: 2 }), emas: mat('#d9a81e', .25, { metalness: .9 }), kulitJam: mat('#5a3a22', .6), kc: mat('#fffaf0', .15), kaki: mat('#f7f5f0', .9) };
  M.rai = kulitMat('#ecbb90'); M.rai.vertexColors = true;
  const akar = new THREE.Group(), badan = new THREE.Group(), head = new THREE.Group(); akar.add(badan); badan.add(gaweBadan(M)); badan.add(head); head.position.set(0, .84, .005);
  const isi = new THREE.Group(); const uk = () => { isi.position.set(0, .3956 * WUJUD.uk - .056, .018); isi.scale.setScalar(WUJUD.uk); }; uk(); head.add(isi); const eks = {}, E = (n, m) => eks[n + (m || '')] ||= (() => { const o = gaweSirah(M, n, m, 'B'); isi.add(o); return o; })();
  const lp = (s, a, d) => d * (.0 - .012 * Math.abs(Math.sin(s * 58))) - d * .006 + Math.sin(a * 3 + s * 21) * .0022 + Math.sin(a * 2 - s * 34 + 1) * .0018;
  const L = [-1, 1].map(s => {
    const kaki = new Ruas(M.clana, f => kunci([[0, .08], [.12, .118], [.3, .116], [.54, .092], [.68, .093], [.86, .081], [.97, .08], [1, .07]], f), { nR: 32, nL: 64, lipat: (q, a, d) => lp(q, a, d) + (q > .84 ? Math.sin(q * 95) * .0035 : 0) });
    const lengen = new Ruas(M.kain, f => kunci([[0, .07], [.12, .092], [.24, .094], [.4, .082], [.62, .072], [.85, .06], [1, .053]], f), { nR: 32, nL: 72, uu: 1, vv: 1.55, lipat: lp });
    const manset = new Ruas(M.manset, f => .0605 - (f < .06 || f > .94 ? .005 : 0), { nR: 32, nL: 14 }), kaosk = new Ruas(M.kaki, () => .058, { nR: 20, nL: 6 }), sp = sepatu(M), tg = pasang(geoTangan('gegem', s), M.kulit, akar), jam = new THREE.Group(), pgl = new Ruas(M.kulit, () => .0385, { nR: 24, nL: 10 }); akar.add(pgl.m);
    if (s < 0) { const t = pasang(new THREE.TorusGeometry(.046, .011, 10, 36), M.kulitJam, jam); t.rotation.x = PI / 2; t.scale.z = 1.7; const k = pasang(new THREE.CylinderGeometry(.036, .036, .018, 32), M.emas, jam), q = pasang(new THREE.CylinderGeometry(.029, .029, .021, 32), M.kc, jam); for (const w of [k, q]) { w.rotation.x = PI / 2; w.position.z = .055; } akar.add(jam); }
    akar.add(kaki.m, lengen.m, manset.m, kaosk.m, sp); return { s, kaki, lengen, manset, kaosk, sp, tg, jam, pgl }; });
  const X = V(1, 0, 0), up = V(0, 1, 0);
  return { akar, badan, head, sirah: isi, M, L, uk,
    rai(n, m) { const k = E(n, m); for (const o of Object.values(eks)) o.visible = o === k; },
    // kaki: {p: tungkak, pitch, yaw}; tangan: {w: pergelangan, q: quaternion tangan, pola, pole}
    atur({ kaki, tangan }) { badan.updateMatrix(); return L.map((l, i) => { const s = l.s, k = kaki[i], J = (x, y, z) => V(x, y, z).applyMatrix4(badan.matrix);
      const H0 = J(s * .085, .03, 0), H = J(s * .118, -.02, 0), Q = sendi(H, k.p, UK.paha, UK.betis, k.pole || V(s * .12, .2, 1)); l.kaki.atur([H0, H, Q.B, Q.C.clone().addScaledVector(Q.C.clone().sub(Q.B).normalize(), .012)], X, .42);
      l.sp.position.copy(k.p); l.sp.rotation.set(k.pitch, k.yaw ?? s * .1, 0, 'YXZ'); const dk = Q.B.clone().sub(Q.C).normalize(); l.kaosk.atur([Q.C.clone().addScaledVector(dk, .06), Q.C.clone().addScaledVector(dk, -.02)], X);
      const t = tangan[i], S = J(s * .232, .553, -.012), C0 = J(s * .11, .585, -.012), A = sendi(S, t.w, UK.lengen, UK.ngisor, t.pole || V(s * .7, -1, -.4)), d = A.C.clone().sub(A.B).normalize(), ujung = A.C.clone().addScaledVector(d, -.05);
      l.lengen.atur([C0, S.clone().addScaledVector(up, .0), A.B, ujung], X, .42); l.manset.atur([A.C.clone().addScaledVector(d, -.075), A.C.clone().addScaledVector(d, -.022)], X);
      l.pgl.atur([A.C.clone().addScaledVector(d, -.16), A.C.clone().addScaledVector(d, -.01)], X); l.tg.geometry = geoTangan(t.pola, s); l.tg.quaternion.copy(t.q); l.tg.position.copy(A.C).sub(V(0, 0, -.165 * TG).applyQuaternion(t.q)); l.tg.scale.setScalar(TG); 
      if (s < 0) { l.jam.position.copy(A.C).addScaledVector(d, -.004); l.jam.quaternion.setFromUnitVectors(up, d.clone().negate()); const lu = V(0, 1, 0).applyQuaternion(t.q), z = V(0, 0, 1).applyQuaternion(l.jam.quaternion), sb = d.clone().negate(); lu.addScaledVector(sb, -lu.dot(sb)).normalize(); l.jam.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(z, lu)); }
      return { sikilKurang: H.distanceTo(k.p) - UK.paha - UK.betis, tanganKurang: S.distanceTo(t.w) - UK.lengen - UK.ngisor, dengkul: Math.round(180 - Q.B.clone().sub(H).angleTo(Q.C.clone().sub(Q.B)) * 57.3) }; }); } };
}
