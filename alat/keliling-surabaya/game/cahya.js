// Cahya bengi: lampu dalan, halo, papan neon (jeneng karangan dhewe), lampu gantung, peta sorot kanggo lemah + tembok.
import * as THREE from 'three';
import { R } from './mutu.js';
import { U } from './suasana.js';
import { P, dalamGedung, jarakDalan, bahanTiang } from './kutha.js';
import { ingUmum } from './umum.js';

export const SUMBER = [];   // [x, y, r, g, b, radius] sumber cahya kanggo peta sorot
export const BAGEAN = [];   // bagean kutha sing dipateni yen adoh: {o, x, z, r}
export const catetBagean = o => { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); const s = o.isInstancedMesh ? (o.computeBoundingSphere(), o.boundingSphere) : o.geometry.boundingSphere, c = s.center.clone(); if (!o.isInstancedMesh) c.applyMatrix4(o.matrixWorld); BAGEAN.push({ o, x: c.x, z: c.z, r: s.radius }); return o; };
export function delikAdoh(x, z, jr) { for (const b of BAGEAN) b.o.visible = Math.hypot(b.x - x, b.z - z) - b.r < (b.o.userData.cilik ? Math.min(jr, 130) : jr); }
// pantulan: sing adoh utawa cilik ora perlu digambar kaping pindho
export function tanpaCilik(x, z, f) { const l = []; for (const b of BAGEAN) if (b.o.visible && (b.o.userData.cilik || Math.hypot(b.x - x, b.z - z) - b.r > 120)) { b.o.visible = false; l.push(b.o); } f(); for (const o of l) o.visible = true; }
const ac = (a, b = 0) => { const s = Math.sin(a * 41.3 + b * 289.1) * 43758.5; return s - Math.floor(s); };

// ---------- peta sorot: kanvas 512 ngubengi pemain, digambar maneh yen pindhah adoh
let kv, gx, spr = {}, pusat = [1e9, 1e9]; const SK = 384, N = 512;
const sprite = k => spr[k] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); const w = k.split(',').map(v => Math.round(v * 255)); for (let i = 0; i <= 8; i++) { const t = i / 8, a = Math.pow(1 - t, 1.5); gr.addColorStop(t, `rgba(${w},${a.toFixed(3)})`); } g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();
export function aturSorot(x, y) {
  if (Math.hypot(x - pusat[0], y - pusat[1]) < 48) return; pusat = [x, y];
  if (!kv) { kv = document.createElement('canvas'); kv.width = kv.height = N; gx = kv.getContext('2d'); const t = new THREE.CanvasTexture(kv); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; U.sorotT.value = t; }
  gx.globalCompositeOperation = 'source-over'; gx.fillStyle = '#000'; gx.fillRect(0, 0, N, N); gx.globalCompositeOperation = 'lighter'; const k = N / SK;
  for (const [a, b, r1, g1, b1, rd] of SUMBER) { const dx = (a - x) * k + N / 2, dy = -(b - y) * k + N / 2, q = rd * k; if (dx < -q || dy < -q || dx > N + q || dy > N + q) continue; gx.drawImage(sprite([r1, g1, b1].map(v => v.toFixed(2)).join()), dx - q, dy - q, q * 2, q * 2); }
  U.sorotT.value.needsUpdate = true; U.sorotP.value.set(x, -y, SK, 0);
}
// padhange lampu ing siji titik (kanggo wong lan kendaraan)
export function padhangE(x, y) { let s = 0; for (const [a, b, r, g, bl, rd] of SUMBER) { if (Math.abs(a - x) > rd || Math.abs(b - y) > rd) continue; const d = Math.hypot(a - x, b - y); if (d < rd) s += Math.pow(1 - d / rd, 1.5) * (r + g + bl) / 3; } return Math.min(1, s); }

// ---------- halo: titik cahya mbleber (siji draw call)
const HALO = []; export const halo = (x, h, y, w, uk) => HALO.push([x, h, -y, w, uk]);
export function gaweHalo(sc) {
  const n = HALO.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), w = new THREE.Color(); HALO.forEach(([x, y, z, k, u], i) => { p.set([x, y, z], i * 3); w.set(k).toArray(c, i * 3); s[i] = u; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uk', new THREE.BufferAttribute(s, 1));
  const o = new THREE.Points(g, bahanHalo()); o.frustumCulled = false; o.renderOrder = 4; o.name = 'halo'; sc.add(o); return o;
}
export const bahanHalo = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { b: U.bengi, u: U.udan, tg: { value: 900 } },
  vertexShader: 'attribute vec3 color; attribute float uk; uniform float b, u, tg; varying vec3 vC; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); float d = -q.z; vC = color * b * exp(-d / 190.0) * smoothstep(.6, 3.0, d); gl_PointSize = b < .02 ? 0.0 : min(uk * (1.0 + u * .35) * projectionMatrix[1][1] * tg * .5 / max(d, .1), 420.0); gl_Position = projectionMatrix * q; }',
  fragmentShader: 'varying vec3 vC; void main() { float r = length(gl_PointCoord - .5) * 2.0; float a = pow(max(1.0 - r, 0.0), 3.0) * .55 + pow(max(1.0 - r * 3.4, 0.0), 2.0) * 1.4; gl_FragColor = vec4(vC * a, 1.0); }' });

// ---------- papan neon: kabeh tulisan karangan umum, dudu merek
const TULIS = [['KOPI', '#ff3d6e', '#ffe08a'], ['BAKSO', '#29e0ff', '#ffffff'], ['SOTO', '#ffc02e', '#ff5a3c'], ['SATE', '#ff4b3a', '#ffe08a'], ['SEMANGGI', '#33f0b8', '#d8fff3'], ['BATIK', '#c46bff', '#ffe0ff'], ['JAMU', '#7dff5a', '#eaffd8'], ['RUJAK', '#ff8a2a', '#fff0b8'], ['KAOS', '#3f8cff', '#ffffff'], ['TAHU TEK', '#ffd23a', '#ff4b6a'], ['APOTEK', '#35ff7a', '#ffffff'], ['PANGKAS', '#ff4060', '#bfe6ff'], ['ES DEGAN', '#3fffd0', '#ffffff'], ['WARNET', '#5a7bff', '#8affff'], ['TERANG BULAN', '#ffb02e', '#fff3c4'], ['RAWON', '#ff6ad5', '#fff0fb'], ['24 JAM', '#ff3333', '#ffffff'], ['BUKA', '#ff2e88', '#7af7ff'], ['PENYETAN', '#ff5a2a', '#ffe9a0'], ['KERUPUK', '#ffe14a', '#ff7ab8'], ['SERVIS HP', '#2ed0ff', '#eaffff'], ['WEDANG', '#ff9a4a', '#ffeccc'], ['TAS KULIT', '#b8ff4a', '#ffffff'], ['LAUNDRY', '#6fd0ff', '#ffffff']];
const KOL = 12, BAR = 2;
function atlasNeon() {
  const W = 160, H = 512, c = document.createElement('canvas'); const kc = R ? .5 : 1; c.width = W * KOL * kc; c.height = H * BAR * kc; const g = c.getContext('2d'); g.scale(kc, kc);
  TULIS.forEach(([t, a, b], i) => { const x = (i % KOL) * W, y = (i / KOL | 0) * H; g.save(); g.translate(x, y); g.fillStyle = i % 3 === 1 ? '#0b0d18' : i % 3 === 2 ? '#1a0d16' : '#101410'; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round';
    const tabung = (f, w, l) => { g.shadowColor = w; g.shadowBlur = 22 * kc; g.strokeStyle = w; g.lineWidth = l; f(); g.shadowBlur = 8 * kc; f(); g.shadowBlur = 0; g.strokeStyle = '#ffffffb0'; g.lineWidth = l * .35; f(); };
    tabung(() => { g.beginPath(); g.roundRect(15, 15, W - 30, H - 30, 22); g.stroke(); }, a, 7); if (i % 2) tabung(() => { g.beginPath(); g.roundRect(30, 30, W - 60, H - 60, 12); g.stroke(); }, b, 3);
    const hr = [...t], n = hr.length, ruang = H - 88, tg = Math.min(104, ruang / n), f = Math.min(98, tg * 1.02); g.font = `400 ${f}px Lilita, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
    hr.forEach((q, k) => { if (q === ' ') return; const yy = H / 2 + (k - (n - 1) / 2) * tg; g.shadowColor = b; g.shadowBlur = 20 * kc; g.fillStyle = b; g.fillText(q, W / 2, yy); g.shadowBlur = 5 * kc; g.fillText(q, W / 2, yy); g.shadowBlur = 0; }); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}
export async function gaweNeon(sc, isi, kepadatan = 1) {
  try { await document.fonts?.load('400 40px Lilita'); } catch {}
  const l = [], cek = new Map(), kn = (x, y) => (x / 7 | 0) + ',' + (y / 7 | 0);
  for (const j of isi.jalan) { if (j.w < 5.5) continue; const lang = j.w >= 8 ? 7.5 : 13; let sisa = 4;
    for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      for (; sisa < L; sisa += lang) for (const s of [1, -1]) { const x = a[0] + ux * sisa, y = a[1] + uy * sisa, r = ac(x, y + s); if (r > .92 * kepadatan) continue; const nx = -uy * s, ny = ux * s; let o = 0; for (let q = j.w / 2 + 1; q < j.w / 2 + 10; q += .5) if (dalamGedung(x + nx * q, -(y + ny * q))) { o = q; break; } if (!o) continue;
        const px = x + nx * (o - .85), py = y + ny * (o - .85); if (jarakDalan(px, py) < .4 || ingUmum(px, py, 2)) continue; const k = kn(px, py); if (cek.has(k)) continue; cek.set(k, 1);
        const i2 = ac(y, x) * TULIS.length | 0, t = 2.3 + ac(x + 3, y) * 1.6; l.push([px, py, Math.atan2(ny, nx), i2, t, 2.5 + ac(y, x + 5) * .7]); } sisa -= L; } }
  const mt = new THREE.MeshBasicMaterial({ map: atlasNeon(), side: THREE.DoubleSide }); mt.onBeforeCompile = sh => { sh.uniforms.uBengi = U.bengi; sh.uniforms.uW = U.waktu;
    sh.vertexShader = 'attribute vec2 iU; varying float vK; varying float vS; uniform float uW;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n vS = abs(normal.x) + abs(normal.y); vMapUv = vS > .5 ? iU + vec2(.004, .004) : iU + vec2(uv.x, 1.0 - uv.y) * vec2(${(1 / KOL).toFixed(5)}, ${(1 / BAR).toFixed(5)}); float r = fract(iU.x * 7.3 + instanceMatrix[3].x * .137); vK = r > .93 ? step(.25, fract(sin(floor(uW * 9.0) * 12.9 + r * 50.0) * 437.5)) : r > .80 ? .55 + .45 * step(.5, fract(uW * .7 + r * 9.0)) : 1.0;`);
    sh.fragmentShader = 'uniform float uBengi; varying float vK, vS;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'if (vS < .5 && !gl_FrontFacing) outgoingLight *= 1.0; float lm = dot(outgoingLight, vec3(.3, .5, .2)); outgoingLight = mix(outgoingLight * .62, outgoingLight * (1.25 + 3.4 * vK * smoothstep(.08, .4, lm + max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) * .5)) * mix(.45, 1.0, vK), uBengi);\n#include <opaque_fragment>'); };
  mt.customProgramCacheKey = () => 'neon'; const geo = new THREE.BoxGeometry(1, 1, .13), dasar = geo.index, G = new Map(); for (const e of l) { const k = Math.floor(e[0] / 150) + ',' + Math.floor(e[1] / 150); if (!G.has(k)) G.set(k, []); G.get(k).push(e); }
  const d = new THREE.Object3D(), w = new THREE.Color(), br = new THREE.BoxGeometry(1, .05, .05);
  for (const q of G.values()) { const g = geo.clone(), u = new Float32Array(q.length * 2), im = new THREE.InstancedMesh(g, mt, q.length), ib = new THREE.InstancedMesh(br, bahanTiang('#22262a'), q.length);
    q.forEach(([x, y, a, i, t, h], n) => { u.set([(i % KOL) / KOL, (i / KOL | 0) / BAR], n * 2); d.position.copy(P(x, y, h + t / 2)); d.rotation.set(0, a, 0); d.scale.set(t * .37, t, 1); d.updateMatrix(); im.setMatrixAt(n, d.matrix); d.position.copy(P(x + Math.cos(a) * .45, y + Math.sin(a) * .45, h + t - .12)); d.scale.set(.9, 1, 1); d.updateMatrix(); ib.setMatrixAt(n, d.matrix);
      w.set(TULIS[i][1]); SUMBER.push([x - Math.cos(a) * 1.2, y - Math.sin(a) * 1.2, w.r * .85, w.g * .85, w.b * .85, 8.5]); halo(x - Math.cos(a) * .1, h + t / 2, y - Math.sin(a) * .1, '#' + w.clone().multiplyScalar(.30).getHexString(), 3.6); });
    g.setAttribute('iU', new THREE.InstancedBufferAttribute(u, 2)); for (const o of [im, ib]) { sc.add(o); catetBagean(o); } }
  return l.length;
}

// ---------- lampu gantung nyabrang dalan cilik (kutha tengah)
export function gaweGantung(sc, isi) {
  const g = [], W = ['#ffcf7a', '#ffcf7a', '#ff7a5c', '#ffcf7a', '#7fd8ff', '#ffcf7a', '#ff8fd0'], pt = [], wn = [], c = new THREE.Color(); let n = 0;
  for (const j of isi.jalan) { if (j.w < 5.5 || j.w > 9.5 || j.dawa) continue; for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 8 || Math.hypot(a[0] + 28, a[1]) > 330) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    for (let s = 5; s < L - 3; s += 13) { const o = j.w / 2 + 1.9, q = k => [a[0] + ux * s - uy * o * k, a[1] + uy * s + ux * o * k], A = q(-1), B = q(1); if (jarakDalan(...A) < .6 || jarakDalan(...B) < .6) continue; n++; let l0 = null;
      for (let t = 0; t <= 12; t++) { const f = t / 12, x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, h = 5.7 - Math.sin(f * Math.PI) * .75; if (l0) g.push(...l0, x, h, -y); l0 = [x, h, -y]; if (t && t < 12) { pt.push([x, h - .12, -y]); c.set(W[(t + n) % 7]); wn.push([c.r, c.g, c.b]); if (t % 2) halo(x, h - .12, y, W[(t + n) % 7], .55); } }
      for (const e of [A, B]) { g.push(e[0], .1, -e[1], e[0], 5.75, -e[1]); } SUMBER.push([a[0] + ux * s, a[1] + uy * s, .62, .44, .24, 7]); } } }
  const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); sc.add(new THREE.LineSegments(kg, new THREE.LineBasicMaterial({ color: '#1c1e22' })));
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff' }), im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.085), m, pt.length), d = new THREE.Object3D(); pt.forEach((p, i) => { d.position.set(...p); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.setRGB(...wn[i])); }); im.computeBoundingSphere(); sc.add(im); return m;
}
