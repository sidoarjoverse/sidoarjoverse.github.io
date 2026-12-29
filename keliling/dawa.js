// Dalan raya dawa: ruko, omah, sawah, wit ing pinggir dalan sing metu saka kutha tengah. Dalane saka data OSM kabupaten.
import * as THREE from 'three';
import { bahanLemah, bahanPanggang, SRENGENGE } from './suasana.js?v=13137a9a';
import { P, jarakDalan } from './kutha.js?v=13137a9a';
import { ingUmum } from './umum.js?v=13137a9a';

const ac = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
export const BLOK = [];   // {k, pjg, w, a, x, y, ux, uy, nx, ny, d, lt}
const WARNA = ['#f2ead8', '#e8c9a0', '#d9e4dc', '#f0d2c0', '#cfdbe6', '#f5efe2', '#e6d6e0', '#d6dcc0', '#f3dfb0', '#c9d6cf', '#e9b9a0', '#b9cbd8'];

// panggonan gedung ing pinggir dalan anyar; polygone melu tabrakan
export function siapDawa(isi, dalamLawas) {
  const kisi = new Map(), kn = (x, y) => Math.floor(x / 60) + ',' + Math.floor(y / 60);
  for (const j of isi.jalan) { if (!j.dawa || j.w < 10) continue; for (const s of [1, -1]) { let jl = 0, lanjut = 8 + ac(j.p[0][0], s) * 10;
    for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy * s, ny = ux * s;
      while (lanjut < jl + L) { const t = lanjut - jl, r = ac(Math.round(a[0] + ux * t), Math.round(a[1] + uy * t) + s), rame = .5 + .5 * Math.sin(lanjut / 210 + j.p[0][0] * .01 + s) ; const x0 = a[0] + ux * t, y0 = a[1] + uy * t;
        if (r > .42 + rame * .52) { lanjut += 16 + r * 26; continue; }
        const ruko = ac(r, 3) < .45 + rame * .35, u = ruko ? 4.2 : 3.6, n = ruko ? 2 + (ac(r, 5) * 5 | 0) : 2 + (ac(r, 6) * 3 | 0), pjg = u * n, d = ruko ? 9 + ac(r, 7) * 4 : 7 + ac(r, 8) * 3, mundur = j.w / 2 + (ruko ? 5.4 : 8 + ac(r, 9) * 4), x = x0 + nx * mundur, y = y0 + ny * mundur;
        const pj = [[0, 0], [pjg, 0], [pjg, d], [0, d]].map(([p, q]) => [x + ux * p + nx * q, y + uy * p + ny * q]), tg = [x + ux * pjg / 2 + nx * d / 2, y + uy * pjg / 2 + ny * d / 2], rd = Math.hypot(pjg, d) / 2;
        let ok = [...pj, tg, [x + ux * pjg / 2, y + uy * pjg / 2]].every(q => jarakDalan(...q) > 4.4 && !ingUmum(q[0], q[1], 3) && !dalamLawas(q[0], -q[1])); const [kx, ky] = kn(...tg).split(',').map(Number); for (let e = -1; ok && e <= 1; e++) for (let f = -1; f <= 1; f++) for (const q of kisi.get((kx + e) + ',' + (ky + f)) || []) if (Math.hypot(q.tg[0] - tg[0], q.tg[1] - tg[1]) < q.rd + rd + .5 - Math.min(q.rd, rd) * .5) ok = false;
        if (ok) { const o = { k: ruko ? 'ruko' : 'omah', n, u, pjg, x, y, ux, uy, nx, ny, d, lt: ruko ? 2 + (ac(r, 11) * 2.4 | 0) : 1 + (ac(r, 12) < .35 ? 1 : 0), r, tg, rd, s }; BLOK.push(o); isi.gedung.push(pj); const k = kn(...tg); if (!kisi.has(k)) kisi.set(k, []); kisi.get(k).push(o); }
        lanjut += pjg + (ruko && ac(r, 13) < .6 ? .6 : 5 + ac(r, 14) * 14); }
      jl += L; } } }
}

export const padhangSisi = (a, b, c = 0) => .62 + .48 * Math.max(0, a * SRENGENGE.x - b * SRENGENGE.z + c * SRENGENGE.y);
export class Bangun { constructor() { this.p = []; this.u = []; this.c = []; }
  q(a, b, c, d, uv, w) { for (const e of [a, b, c, a, c, d]) this.p.push(e[0], e[2], -e[1]); for (const i of [0, 1, 2, 0, 2, 3]) { this.u.push(uv[i][0], uv[i][1]); this.c.push(w.r, w.g, w.b); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; } }
export const ub = (r, c, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => { const e = .012, f = (a, k) => (k + e + a * (1 - 2 * e)) / 5; return [[f(u0, c), f(1 - v0, r)], [f(u1, c), f(1 - v0, r)], [f(u1, c), f(1 - v1, r)], [f(u0, c), f(1 - v1, r)]]; };   // urut: ngisor-kiwa, ngisor-tengen, dhuwur-tengen, dhuwur-kiwa

export function gaweDawa(sc, { atlas, kaca, genteng, suket, lm, pecah, batas }) {
  const B = new Bangun(), G = new Bangun(), w0 = new THREE.Color(), srg = [SRENGENGE.x, -SRENGENGE.z, SRENGENGE.y];
  for (const o of BLOK) {
    const { x, y, ux, uy, nx, ny, pjg, d, u, n, r, lt } = o, W = new THREE.Color(WARNA[ac(r, 21) * WARNA.length | 0]), T = (p, q, h) => [x + ux * p + nx * q, y + uy * p + ny * q, h], sr = (a, b, c = 0) => .62 + .48 * Math.max(0, a * srg[0] + b * srg[1] + c * srg[2]);
    const cf = sr(-nx, -ny), cs0 = sr(-ux, -uy), cs1 = sr(ux, uy), cb = sr(nx, ny), tint = (w, k) => w0.copy(w).multiplyScalar(k), putih = new THREE.Color('#ffffff'), H = o.k === 'ruko' ? 3.6 + (lt - 1) * 3.4 : lt * 3.3, bal = o.s > 0;
    // sisi kanggo sing nyawang saka dalan: kiwa-tengen dibalik gumantung sisih
    const ngarep = (p0, p1, q, h0, h1, uv, w) => bal ? B.q(T(p0, q, h0), T(p1, q, h0), T(p1, q, h1), T(p0, q, h1), uv, w) : B.q(T(p1, q, h0), T(p0, q, h0), T(p0, q, h1), T(p1, q, h1), uv, w);
    for (let i = 0; i < n; i++) { const p0 = i * u, p1 = p0 + u, ri = ac(r * 97, i);
      if (o.k === 'ruko') { const Wi = ac(r, i + 40) < .5 ? W : new THREE.Color(WARNA[ac(r, i + 60) * WARNA.length | 0]); ngarep(p0, p1, 0, .1, 3.3, ub(...(ri < .62 ? [0, ri * 6.4 | 0] : ri < .8 ? [0, 4] : [1, 0])), tint(putih, cf)); const jd = ac(r * 31, i) * 12 | 0; ngarep(p0 + .08, p1 - .08, -.16, 3.1, 4.05, ub(jd < 4 ? 3 : 4, jd < 4 ? 4 : (jd / 4 | 0) - 1, 0, 1, 1 - (jd % 4 + 1) * .25, 1 - (jd % 4) * .25), tint(putih, cf));
        if (ri < .62 && ac(r, i + 80) < .6) { const s = 1 + (ac(r, i + 90) * 3 | 0), uv = ub(3, s), c = tint(putih, .95), a = T(p0 + .05, 0, 3.05), b = T(p1 - .05, 0, 3.05), e = T(p1 - .05, -1.35, 2.6), f = T(p0 + .05, -1.35, 2.6); B.q(f, e, b, a, uv, c); }
        const jn = 1 + (ac(r, i + 100) * 4 | 0); for (let l = 1; l < lt; l++) { const h = 3.6 + (l - 1) * 3.4; ngarep(p0, p1, 0, h, h + 3.4, ub(...[[1, 2], [1, 3], [1, 4], [2, 0], [2, 1], [4, 2]][(jn + (i % 2 ? 0 : l)) % 6]), tint(Wi, cf)); } ngarep(p0, p1, -.02, H, H + .7, ub(2, 4), tint(Wi, cf * .9)); }
      else for (let l = 0; l < lt; l++) ngarep(p0, p1, 0, l * 3.3, l * 3.3 + 3.3, ub(...(l === 0 && i === (n >> 1) ? [1, 1] : [[1, 2], [1, 3], [2, 0], [2, 1]][ac(r, 30) * 4 | 0])), tint(W, cf)); }
    const Ht = o.k === 'ruko' ? H + .7 : H, pl = ub(2, 4); for (const [p, k] of [[0, cs0], [pjg, cs1]]) for (let l = 0; l * 3.4 < Ht; l++) { const h0 = l * 3.4, h1 = Math.min(Ht, h0 + 3.4), jd = o.k === 'omah' || (l > 0 && ac(r, l + 7) < .5) ? ub(...(l || o.k === 'omah' ? [2, 0] : [2, 4])) : pl; for (const [q0, q1, uv] of [[0, d / 2, h1 - h0 > 3 ? jd : pl], [d / 2, d, pl]]) B.q(T(p, q0, h0), T(p, q1, h0), T(p, q1, h1), T(p, q0, h1), uv, tint(W, k)); }
    B.q(T(0, d, 0), T(pjg, d, 0), T(pjg, d, Ht), T(0, d, Ht), ub(2, 4), tint(W, cb));
    if (o.k === 'ruko') B.q(T(0, 0, H), T(pjg, 0, H), T(pjg, d, H), T(0, d, H), ub(4, 4), tint(new THREE.Color('#b8b2a6'), sr(0, 0, 1)));
    else { const tt = d * .28, ov = .7, c1 = tint(putih, sr(-nx * .5, -ny * .5, .87)).clone(), c2 = tint(putih, sr(nx * .5, ny * .5, .87)).clone(), ug = [[0, 0], [pjg / 3, 0], [pjg / 3, d / 5], [0, d / 5]]; G.q(T(-ov, -ov, H - .25), T(pjg + ov, -ov, H - .25), T(pjg + ov, d / 2, H + tt), T(-ov, d / 2, H + tt), ug, c1); G.q(T(-ov, d + ov, H - .25), T(pjg + ov, d + ov, H - .25), T(pjg + ov, d / 2, H + tt), T(-ov, d / 2, H + tt), ug, c2); for (const [p, k] of [[0, cs0], [pjg, cs1]]) B.q(T(p, 0, H - .1), T(p, d, H - .1), T(p, d / 2, H + tt - .1), T(p, d / 2, H + tt - .1), ub(2, 4), tint(W, k)); }
  }
  const mB = bahanPanggang({ map: atlas, vertexColors: true, side: THREE.DoubleSide }, kaca), mG = bahanPanggang({ map: genteng, vertexColors: true, side: THREE.DoubleSide, color: '#d9c6bb' }); for (const [b, m] of [[B, mB], [G, mG]]) if (b.p.length) pecah(sc, new THREE.Mesh(b.geo(), m), 150);
  // lemah sawah ing sanjabane kutha
  const [x0, y0, x1, y1] = batas, R = 7000, L = [], U2 = []; for (const [a, b, c, d] of [[-R, -R, R, y0], [-R, y1, R, R], [-R, y0, x0, y1], [x1, y0, R, y1]]) { const nx = Math.ceil((c - a) / 1400), ny = Math.ceil((d - b) / 1400); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const p = a + (c - a) * i / nx, q = a + (c - a) * (i + 1) / nx, s = b + (d - b) * j / ny, t = b + (d - b) * (j + 1) / ny; for (const [e, f] of [[p, s], [q, s], [q, t], [p, s], [q, t], [p, t]]) { L.push(e, .02, -f); U2.push(e / 5, f / 5); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(new Float32Array(L.length / 3 * 2).fill(-1), 2)); const o = new THREE.Mesh(g, bahanLemah(lm, { map: suket, color: '#9dbb74' }, { kilap: .05, genang: .3, sawah: 1 })); o.frustumCulled = false; sc.add(o);
}
