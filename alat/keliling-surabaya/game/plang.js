// Tiang lampu estetik (ukir + lentera + bandeng emas) lan plang jeneng dalan ing saben prapatan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { P, isi, TEMBOK, jarakDalan, dalamGedung, IKLAN } from './kutha.js';
import { ingUmum } from './umum.js';
import { catetBagean } from './cahya.js';
import { R } from './mutu.js';

const IJO = '#17382f', EMAS = '#d6a53a', bWarna = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
export const wr = (g, w) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(w), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const sil = (a, b, h, x, y, z = 0, s = R ? 5 : 8) => new THREE.CylinderGeometry(a, b, h, s, 1, h > 1 || (R && h > .3)).translate(x, y + h / 2, z), bal = (r, x, y, z = 0) => (R ? new THREE.OctahedronGeometry(r * 1.15, 0) : new THREE.SphereGeometry(r, 7, 5)).translate(x, y, z);
const pipa = (l, n, r, s = 4) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(([x, y]) => new THREE.Vector3(x, y, 0))), n, r, s);
const ulir = (x, y, r0, a0, put, arah = 1) => Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = a0 + arah * t * put * Math.PI * 2, r = r0 * (1 - t * .8); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
// bandeng emas: siluet gepeng, sirah ngadhep dalan
export const bandeng = (x, y, k) => { const s = new THREE.Shape(), N = R ? 24 : 48; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = .10 + .40 * Math.pow(Math.abs(Math.sin(a * 2)), .55) * (1 - .18 * Math.pow(Math.abs(Math.sin(a * 2)), 14)); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } const g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }); return g.translate(0, 0, -.035).scale(k, k, k).translate(x, y, 0); };   // godhong semanggi papat
export const PUCUK = { x: 2.15, y: 6.42 };   // panggonan bolam saka cagak
export function geoLampu() {
  const inti = [wr(sil(.25, .29, .22, 0, 0), IJO), wr(sil(.12, .22, .75, 0, .22), IJO), wr(sil(.15, .15, .07, 0, .97), EMAS), wr(sil(.055, .085, 6.1, 0, 1.0), IJO), wr(pipa([[0, 6.35], [.35, 7.05], [1.15, 7.42], [1.85, 7.3], [PUCUK.x, 6.95]], R ? 6 : 9, .042, R ? 3 : 5), IJO), wr(sil(.05, .36, .26, PUCUK.x, 6.64, 0, 6), IJO), wr(sil(.17, .05, .10, PUCUK.x, 6.06, 0, 6), IJO)];
  const ukir = [wr(sil(.10, .10, .06, 0, 2.6), EMAS), wr(sil(.105, .105, .09, 0, 6.28), EMAS), wr(sil(.03, .05, .3, 0, 7.05, 0, 6), IJO), wr(bal(.085, 0, 7.4), EMAS), wr(bandeng(.02, 7.66, .72), EMAS), wr(bal(.055, PUCUK.x, 6.95), EMAS), wr(bal(.05, PUCUK.x, 6.02), EMAS),
    wr(pipa([[.06, 5.35], [.35, 5.55], [.72, 6.0], ...ulir(.92, 6.42, .34, -1.9, 1.25)], R ? 10 : 26, .024, 3), EMAS), wr(pipa([[.3, 6.95], [.46, 6.7], ...ulir(.44, 6.52, .16, 1.4, 1, -1)], R ? 7 : 12, .02, 3), EMAS)];
  // gantungan kembang ing sisih trotoar
  ukir.push(wr(pipa([[0, 3.75], [-.28, 3.95], [-.56, 3.8]], R ? 3 : 6, .022, 3), IJO), wr(sil(.21, .10, .20, -.56, 3.18, 0, 7), '#7a4a2a'), wr(sil(.008, .008, .42, -.56, 3.38, 0, 3), IJO)); [['#3f7f3a', 0, 3.42, 0, .22], ['#ef5f8c', -.13, 3.47, .10, .11], ['#ffd45c', .12, 3.50, .08, .10], ['#ffffff', .02, 3.46, -.15, .10], ['#ef5f8c', .10, 3.36, -.12, .10], ['#ff8a4a', -.12, 3.38, -.10, .10]].forEach(([c, x, y, z, r]) => ukir.push(wr(new THREE.IcosahedronGeometry(r, 0).translate(-.56 + x, y, z), c)));
  // jeruji lentera
  if (!R) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6, g = new THREE.BoxGeometry(.022, .5, .022).rotateZ(-.2).translate(.225, 6.4, 0).rotateY(a); ukir.push(wr(g.translate(PUCUK.x, 0, 0), IJO)); }
  return { inti: mergeGeometries(inti), ukir: mergeGeometries(ukir), bolam: sil(.27, .17, .48, PUCUK.x, 6.16, 0, 6).toNonIndexed(), bahan: bWarna };
}
// lampu taman alun-alun: cagak cendhek, lentera ing pucuk, ulir kiwa-tengen
export function geoLampuTaman() {
  const l = [wr(sil(.19, .23, .16, 0, 0), IJO), wr(sil(.08, .17, .45, 0, .16), IJO), wr(sil(.11, .11, .05, 0, .60), EMAS), wr(sil(.04, .06, 2.05, 0, .62), IJO), wr(sil(.09, .09, .06, 0, 2.45), EMAS), wr(sil(.15, .05, .16, 0, 2.62, 0, 6), IJO), wr(sil(.03, .27, .18, 0, 3.24, 0, 6), IJO), wr(bal(.055, 0, 3.46), EMAS)];
  for (const s of [1, -1]) l.push(wr(pipa([[0, 2.0], [.16 * s, 2.12], ...ulir(.27 * s, 2.36, .15, s > 0 ? -1.6 : -1.54, 1.1, s)], R ? 7 : 14, .016, 3), EMAS)); return { cagak: mergeGeometries(l), bolam: sil(.20, .13, .46, 0, 2.78, 0, 6), bahan: bWarna };
}

// ---------- plang jeneng dalan
export const PLANG = [];
const cekak = n => n.replace(/^Jalan /, 'Jl. ').replace('Dokter ', 'dr. ').replace('Mayor Jenderal ', 'Mayjen. ').replace(/Komisaris Besar Polisi|Kombes Pol\./, 'Kombes Pol.').replace('Kyai Haji ', 'KH. ').replace('Jaksa Agung ', 'Jaksa Agung ');
export function gawePlang(sc) {
  const J = isi.jalan.filter(j => j.n && j.w >= 4.5), S = [], G = new Map(), kn = (x, y) => Math.floor(x / 12) + ',' + Math.floor(y / 12);
  for (const j of J) for (let i = 1; i < j.p.length; i++) S.push({ a: j.p[i - 1], b: j.p[i], n: j.n, w: j.w, j });
  // prapatan = pucuk dalan sing cedhak dalan liya sing jenenge beda
  const adoh = (p, s) => { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - s.a[0] - dx * t, p[1] - s.a[1] - dy * t); };
  const kisi = new Map(); for (const s of S) { const n = Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 20) || 1, wis = new Set(); for (let i = 0; i <= n; i++) { const X = Math.floor((s.a[0] + (s.b[0] - s.a[0]) * i / n) / 40), Y = Math.floor((s.a[1] + (s.b[1] - s.a[1]) * i / n) / 40); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const k = (X + u) + ',' + (Y + v); if (wis.has(k)) continue; wis.add(k); if (!kisi.has(k)) kisi.set(k, []); kisi.get(k).push(s); } } }
  const calon = []; for (const j of J) for (const p of j.p) { const m = new Map(); for (const s of kisi.get(Math.floor(p[0] / 40) + ',' + Math.floor(p[1] / 40)) || []) { const d = adoh(p, s); if (d > (s.n === j.n ? .5 : s.w / 2 + 1)) continue; const q = m.get(s.n); if (!q || s.w > q.w) m.set(s.n, { n: s.n, w: s.w, a: Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) }); } if (m.size > 1) calon.push([p, [...m.values()].sort((a, b) => b.w - a.w).slice(0, 2)]); }
  calon.sort((a, b) => b[1][0].w + b[1][1].w - a[1][0].w - a[1][1].w); const cedhak = (x, y, r, f) => PLANG.some(q => Math.abs(q.x - x) < r && Math.hypot(q.x - x, q.y - y) < r && f(q)), bebas = (x, y) => jarakDalan(x, y) > .75 && !dalamGedung(x, -y) && !ingUmum(x, y, 1) && !TEMBOK.some(t => Math.abs(t[0] - x) < 8 && Math.hypot(t[0] - x, t[1] - y) < t[2] + 1.3);
  const golek = (p, r0) => { for (let r = r0; r < r0 + 11; r += .8) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 + .3, x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r; if (jarakDalan(x, y) < 2.6 && bebas(x, y)) return [x, y]; } };
  const taruh = (q, l) => { PLANG.push({ x: q[0], y: q[1], l }); TEMBOK.push([q[0], q[1], .12]); };
  for (const [p, l] of calon) { const k = l.map(q => q.n).sort().join(); if (cedhak(p[0], p[1], 45, q => q.l.map(e => e.n).sort().join() === k) || cedhak(p[0], p[1], 16, () => true)) continue; const q = golek(p, 3); if (q) taruh(q, l); }
  // dalan dawa: plang siji saben +-240 m ben tansah ngerti lagi ning endi
  for (const j of J) { if (j.w < 6) continue; let s0 = 30; for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; for (; s0 < L; s0 += 24) for (const s of [1, -1]) { const o = j.w / 2 + 1.0, x = a[0] + ux * s0 - uy * s * o, y = a[1] + uy * s0 + ux * s * o; if (cedhak(x, y, 220, q => q.l.some(e => e.n === j.n)) || !bebas(x, y)) continue; taruh([x, y], [{ n: j.n, w: j.w, a: Math.atan2(uy, ux) }]); break; } s0 -= L; } }
  // atlas tulisan
  const nm = [...new Set(PLANG.flatMap(q => q.l.map(e => e.n)))], KL = 4, BR = Math.ceil(nm.length / KL), W = R ? 256 : 512, H = W * .22, c = document.createElement('canvas'); c.width = KL * W; c.height = BR * H; const g = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const gambar = () => { nm.forEach((n, i) => { const x = i % KL * W, y = (i / KL | 0) * H, k = W / 512; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#0f5a41'; g.fillRect(0, 0, 512, 113); g.strokeStyle = '#ffd98a'; g.lineWidth = 5; g.strokeRect(8, 8, 496, 97); g.fillStyle = '#d6a53a'; for (const s of [-1, 1]) for (const [dx, r] of [[0, 9], [0, 4]]) { g.beginPath(); g.ellipse(256 + s * 228, 56, r, r * 2.2, 0, 0, 7); g.fill(); g.fillStyle = r === 9 ? '#0f5a41' : '#d6a53a'; }
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = cekak(n); let f = 54; do g.font = `800 ${f}px Jakarta, system-ui`; while (g.measureText(t).width > 412 && (f -= 2) > 20); g.fillText(t, 256, 60); g.restore(); }); tx.needsUpdate = true; };
  gambar(); document.fonts?.load('800 40px Jakarta').then(gambar).catch(() => {});
  // geometri: cagak di-instance, papan digabung per petak
  const cg = mergeGeometries([wr(sil(.13, .16, .14, 0, 0), IJO), wr(sil(.05, .11, .32, 0, .14), IJO), wr(sil(.075, .075, .05, 0, .46), EMAS), wr(sil(.038, .045, 2.75, 0, .48, 0, 7), IJO), wr(sil(.065, .065, .06, 0, 2.42), EMAS), wr(bal(.07, 0, 3.27), EMAS), wr(bandeng(0, 3.46, .42), EMAS)]);
  for (const q of PLANG) { const k = Math.floor(q.x / 160) + ',' + Math.floor(q.y / 160); if (!G.has(k)) G.set(k, []); G.get(k).push(q); }
  const d = new THREE.Object3D(), v = new THREE.Vector3(), bt = new THREE.MeshBasicMaterial({ map: tx }); bt.color.setScalar(.86); const bp = bWarna, PW = 2.0, PH = .44;
  for (const l of G.values()) { const im = new THREE.InstancedMesh(cg, bWarna, l.length), p = [], u = [], rg = []; l.forEach((q, i) => { d.position.copy(P(q.x, q.y)); d.rotation.set(0, q.l[0].a, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      q.l.forEach((e, n) => { const y = 2.96 - n * .5, m = new THREE.Matrix4().makeRotationY(e.a).setPosition(P(q.x, q.y, y)), ix = nm.indexOf(e.n), x0 = (ix % KL) / KL, x1 = x0 + 1 / KL, y1 = 1 - (ix / KL | 0) / BR, y0 = y1 - 1 / BR; for (const s of [1, -1]) { const K = [[-PW / 2, -PH / 2, x0, y0], [PW / 2, -PH / 2, x1, y0], [PW / 2, PH / 2, x1, y1], [-PW / 2, PH / 2, x0, y1]]; for (const z of [0, 1, 2, 0, 2, 3]) { const o = K[z]; v.set(o[0] * s, o[1], .066 * s).applyMatrix4(m); p.push(v.x, v.y, v.z); u.push(o[2], o[3]); } }
        rg.push(wr(new THREE.BoxGeometry(PW + .07, PH + .07, .116), EMAS).applyMatrix4(m)); }); }); im.computeBoundingSphere(); im.userData.cilik = true; sc.add(im); catetBagean(im);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); for (const o of [new THREE.Mesh(tg, bt), new THREE.Mesh(mergeGeometries(rg), bp)]) { o.updateMatrixWorld(true); o.userData.cilik = true; sc.add(o); catetBagean(o); } }
  return { plang: PLANG.length, jeneng: nm.length };
}
