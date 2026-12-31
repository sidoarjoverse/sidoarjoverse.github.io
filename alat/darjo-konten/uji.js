import * as THREE from 'three';
import { Cahya } from './cahya.js';
import { gaweDarjo, UK, TG } from './awak.js';
const W = 1080, H = 1920, FPS = 30, PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z);
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .05, 300);
const PH = '/video-siap/dunia-realis/polyhaven/', TL = new THREE.TextureLoader();
const P = new URLSearchParams(location.search), NS = +(P.get('n') || 10), A = new Cahya(c, 1080, 1920, S, cam); await A.langit();
const tex = async (n, u, v, normal) => { const t = await TL.loadAsync(PH + n + '.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); t.anisotropy = 8; if (!normal) t.colorSpace = THREE.SRGBColorSpace; return t; };
const M = (col, r = .7, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, metalness: m, ...o });
const add = (geo, mat, p, r, o = S, s) => { const q = new THREE.Mesh(geo, mat); q.position.set(...p); if (r) q.rotation.set(...r); if (s) q.scale.set(...s); q.castShadow = q.receiveShadow = true; o.add(q); return q; };
// ---- kampung (dalan nang sumbu Z)
const PJ = 90, rnd = (a => () => (a = a * 16807 % 2147483647) / 2147483647)(77);
add(new THREE.PlaneGeometry(6, PJ), M('#b9b4ab', .95, 0, { map: await tex('asphalt_02', 2, 30), normalMap: await tex('asphalt_02_n', 2, 30, 1) }), [-.4, 0, 20], [-PI / 2, 0, 0]);
add(new THREE.PlaneGeometry(60, PJ), M('#a9b58a', 1, 0, { map: await tex('leafy_grass', 24, 36) }), [0, -.02, 20], [-PI / 2, 0, 0]);
add(new THREE.BoxGeometry(.18, .14, PJ), M('#c9c5bb', .9), [-3.45, .05, 20]);
add(new THREE.BoxGeometry(1.5, .1, PJ), M('#d6cfc2', .9, 0, { map: await tex('brick_pavement_02', 1, 40) }), [-4.3, .04, 20]);
const plester = M('#efe4cc', .9, 0, { map: await tex('white_plaster_02', 20, 1), normalMap: await tex('worn_plaster_wall_n', 20, 1, 1) });
add(new THREE.BoxGeometry(.22, 1.0, PJ), plester, [-5.2, .5, 20]); add(new THREE.BoxGeometry(.34, .09, PJ), M('#2f7d74', .7), [-5.2, 1.04, 20]);
const gen = await tex('clay_roof_tiles_02', 5, 2), kayu = M('#6b4128', .7);
for (let i = 0; i < 9; i++) { const z = -18 + i * 9.4, w = 7.2, cat = ['#f0dfb8', '#cfe0d6', '#e9c9b4'][i % 3];
  add(new THREE.BoxGeometry(5, 3.1, w), M(cat, .9, 0, { normalMap: plester.normalMap }), [-10.2, 1.55, z]);
  const rg = new THREE.BufferGeometry(), a = -6.4, b = -14, m = -10.2, z0 = z - w / 2 - .6, z1 = z + w / 2 + .6, y0 = 2.85, y1 = 5.1;
  rg.setAttribute('position', new THREE.Float32BufferAttribute([a, y0, z0, a, y0, z1, m, y1, z1 - 1.8, m, y1, z0 + 1.8, a, y0, z1, b, y0, z1, m, y1, z1 - 1.8, b, y0, z0, a, y0, z0, m, y1, z0 + 1.8], 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .8, 1, .2, 1, 0, 0, .8, 0, .4, 1, 0, 0, .8, 0, .4, 1], 2)); rg.setIndex([0, 2, 1, 0, 3, 2, 4, 6, 5, 7, 9, 8]); rg.computeVertexNormals();
  add(rg, M('#e08a62', .8, 0, { map: gen, side: 2 }), [0, 0, 0]);
  add(new THREE.BoxGeometry(7.7, .1, w + 1.3), M('#e8dcc4', .9), [-10.2, 2.82, z]);
  add(new THREE.BoxGeometry(.1, 2.1, 1), kayu, [-7.68, 1.05, z]); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.1, 1.15, 1.35), kayu, [-7.68, 1.6, z + s * 2.1]); add(new THREE.BoxGeometry(.12, .95, 1.12), M('#33464f', .12, .1), [-7.67, 1.6, z + s * 2.1]); }
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.16, 2.8, .16), kayu, [-6.75, 1.4, z + s * 3.2]); }
// godhong: ewonan godhong temenan
const daunG = new THREE.BufferGeometry(); daunG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .035, .07, .012, 0, .17, 0, -.035, .07, .012], 3)); daunG.setIndex([0, 1, 2, 0, 2, 3]); daunG.computeVertexNormals();
const rimbun = (bal, n, w, sk) => { const im = new THREE.InstancedMesh(daunG, new THREE.MeshStandardMaterial({ roughness: .55, side: 2 }), n * bal.length), o = new THREE.Object3D(), col = new THREE.Color(); let k = 0;
  for (const [x, y, z, r, ry] of bal) for (let i = 0; i < n; i++) { const d = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), q = Math.cbrt(.45 + .55 * rnd()); o.position.set(x + d.x * r * q, y + d.y * ry * q, z + d.z * r * q); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.setScalar(sk * (.7 + rnd() * .7)); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k++, col.set(w[Math.floor(rnd() * w.length)]).multiplyScalar(.65 + .5 * (d.y * .5 + .5))); }
  im.receiveShadow = true; im.frustumCulled = false; S.add(im); };
const pot = [], pohon = []; for (let i = 0; i < 26; i++) { const z = -14 + i * 2.6; add(new THREE.CylinderGeometry(.27, .19, .4, 22), M('#b8623f', .85), [-4.72, .29, z]); pot.push([-4.72, .72, z, .36, .32]); }
rimbun(pot, 700, ['#5f9a3a', '#79b04a', '#4d8433'], .72);
for (let i = 0; i < 7; i++) { const z = -11 + i * 9.4; add(new THREE.CylinderGeometry(.11, .2, 3.4, 12), M('#6f5540', .95), [-6.1, 1.7, z], [0, 0, .06]); for (let k = 0; k < 5; k++) pohon.push([-6.2 + (rnd() - .5) * 1.7, 3.7 + rnd() * 1.4, z + (rnd() - .5) * 2.2, .95, .75]); }
rimbun(pohon, 1300, ['#6ba03c', '#86b84c', '#4f8a35'], 1.15);
// ---- sepeda onthel (poros engkol = 0,.43,0; maju = +Z)
const B = new THREE.Group(), GL = new THREE.Group(); S.add(GL); GL.add(B);   // GL: titik nang lemah (poros miring)
const ijo = M('#1f5a48', .3, .35), krom = M('#dfe3e6', .18, .95), karet = M('#1b1b1c', .85), kulitS = M('#5b3420', .55);
const pipa = (a, b, r, m, o = B) => { const A = V(...a), C = V(...b), q = add(new THREE.CylinderGeometry(r, r, A.distanceTo(C), 14), m, [0, 0, 0], null, o); q.position.copy(A).add(C).multiplyScalar(.5); q.quaternion.setFromUnitVectors(V(0, 1, 0), C.sub(A).normalize()); return q; };
const RR = .5, AD = [0, RR, .84], AB = [0, RR, -.62], BB = [0, .43, 0];
const roda = p => { const w = new THREE.Group(); w.position.set(...p); B.add(w); add(new THREE.TorusGeometry(RR - .026, .026, 12, 72), karet, [0, 0, 0], [0, PI / 2, 0], w); add(new THREE.TorusGeometry(RR - .062, .015, 8, 72), krom, [0, 0, 0], [0, PI / 2, 0], w); add(new THREE.CylinderGeometry(.032, .032, .1, 18), krom, [0, 0, 0], [0, 0, PI / 2], w);
  for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI, b = a + (i % 4 < 2 ? .9 : -.9), s = i % 2 ? .04 : -.04; pipa([s, Math.sin(b) * .03, Math.cos(b) * .03], [0, Math.sin(a) * .435, Math.cos(a) * .435], .0028, krom, w); }
  add(new THREE.BoxGeometry(.012, .02, .05), M('#ff9f1c', .4), [.0, .3, 0], null, w); return w; };
const wD = roda(AD), wB = roda(AB);
for (const [p, a0, a1] of [[AD, .25, 2.5], [AB, .5, 3.35]]) { const f = add(new THREE.TorusGeometry(RR + .03, .034, 8, 48, a1 - a0), ijo, p, [0, -PI / 2, 0], B, [1, 1, 1]); f.rotateZ(a0); f.scale.z = 1.25; }
const SD = [0, 1.02, -.24], HA = [0, 1.18, .5], HB = [0, .98, .56];
pipa(BB, HB, .026, ijo); pipa([0, .97, -.225], HA, .024, ijo); pipa(BB, SD, .024, ijo); pipa(HA, [0, .9, .585], .034, ijo);
for (const s of [-.055, .055]) { pipa([s, .43, -.03], [s, RR, -.62], .013, ijo); pipa([s * .6, .97, -.225], [s, RR, -.62], .012, ijo); pipa([s, .9, .585], [s, RR, .84], .016, ijo); }
pipa(HA, [0, 1.36, .45], .017, krom); pipa(SD, [0, 1.1, -.262], .016, krom);
const setang = new THREE.CatmullRomCurve3([[-.33, 1.4, .2], [-.33, 1.41, .3], [-.27, 1.42, .43], [-.1, 1.38, .47], [0, 1.36, .45], [.1, 1.38, .47], [.27, 1.42, .43], [.33, 1.41, .3], [.33, 1.4, .2]].map(a => V(...a))); add(new THREE.TubeGeometry(setang, 70, .015, 10), krom, [0, 0, 0], null, B);
for (const s of [-1, 1]) pipa([s * .33, 1.4, .17], [s * .33, 1.408, .32], .022, karet);
add(new THREE.SphereGeometry(.04, 18, 12), krom, [.17, 1.43, .46], null, B); add(new THREE.CylinderGeometry(.075, .05, .1, 24), krom, [0, 1.2, .64], [PI / 2, 0, 0], B); add(new THREE.CircleGeometry(.066, 24), M('#fff3c4', .2, 0, { emissive: '#ffe9a0', emissiveIntensity: .5 }), [0, 1.2, .692], null, B);
add(new THREE.SphereGeometry(.5, 24, 16), kulitS, [0, 1.12, -.3], [-.05, 0, 0], B, [.27, .085, .24]); add(new THREE.SphereGeometry(.5, 24, 16), kulitS, [0, 1.115, -.16], null, B, [.1, .07, .28]);
for (const s of [-.09, 0, .09]) pipa([s, 1.06, -.42], [s, 1.06, -1.0], .009, krom); for (const z of [-.45, -.72, -1]) pipa([-.1, 1.06, z], [.1, 1.06, z], .009, krom); for (const s of [-.1, .1]) pipa([s, 1.06, -.9], [s * .6, RR, -.62], .008, krom);
pipa([-.05, 1.09, -.42], [-.05, 1.09, -1.02], .02, M('#2a2320', .5)); add(new THREE.SphereGeometry(.035, 16, 12), M('#d9a81e', .25, .85), [-.05, 1.09, -1.04], null, B);  // tongkat komando ditaleni nang boncengan
{ const sh = new THREE.Shape(); sh.absarc(0, 0, .125, -PI / 2, PI / 2, false); sh.lineTo(-.6, .12); sh.absarc(-.6, .07, .05, PI / 2, 3 * PI / 2, false); sh.lineTo(0, -.125); const t = add(new THREE.ExtrudeGeometry(sh, { depth: .012, bevelSize: .008, bevelThickness: .006 }), ijo, [.062, .43, 0], [0, -PI / 2, 0], B); t.position.x = .075; }
const engkol = new THREE.Group(); engkol.position.set(...BB); B.add(engkol); const CR = .165, PX = .155;
add(new THREE.TorusGeometry(.09, .008, 8, 40), krom, [.09, 0, 0], [0, PI / 2, 0], engkol); add(new THREE.CylinderGeometry(.024, .024, .24, 14), krom, [0, 0, 0], [0, 0, PI / 2], engkol);
const pedal = [-1, 1].map(s => { pipa([s * .105, 0, 0], [s * .105, 0, s * CR], .013, krom, engkol); return add(new THREE.BoxGeometry(.11, .026, .09), karet, [0, 0, 0], null, B); });
const D = gaweDarjo(), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')); B.add(D.akar);
const GIR = 2.3, N = 186, C1 = 74, C2 = 112, ss = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp, th = [0]; for (let f = 1; f <= N + 2; f++) { const a = th[f - 1]; th.push(a + 2 * PI * .8 * (1 + .07 * Math.cos(2 * a)) / FPS); }
const sudut = f => { const i = Math.floor(f); return mix(th[i], th[i + 1], f - i); };
function ngayuh(f) { const a = sudut(f), jarak = a * GIR * RR, t = f / FPS; if (D.akar.parent !== B) { B.add(D.akar); D.akar.position.set(0, 0, 0); D.akar.rotation.set(0, 0, 0); }
  GL.position.set(-1.2, 0, jarak); wD.rotation.x = wB.rotation.x = jarak / RR; engkol.rotation.x = a; const g = Math.sin(a); GL.rotation.set(0, Math.sin(a - .6) * .008, g * .016); const gc = (Math.sin(jarak * 7.3) + Math.sin(jarak * 11.7 + 1)) * .002; B.position.y = gc;
  const kaki = [-1, 1].map((s, i) => { const y = BB[1] - g * CR * s, z = Math.cos(a) * CR * s, ph = a + (s < 0 ? PI : 0), pitch = .16 - .18 * Math.sin(ph - PI / 2 - .5); pedal[i].position.set(s * PX, y, z); pedal[i].rotation.x = pitch; return { p: V(s * PX, y + .013, z).sub(V(0, -.125, .12).applyEuler(new THREE.Euler(pitch, 0, 0))), pitch, yaw: s * .04 }; });
  D.badan.position.set(-g * .012, 1.262 + Math.cos(2 * a) * .004 - gc * .5, -.29); D.badan.rotation.set(.27 + Math.cos(2 * a) * .008, g * .035, -g * .022);
  D.head.rotation.set(-.2 - Math.cos(2 * a) * .006 + Math.sin(t * 1.3) * .02, -g * .03 + ss(t, 1.0, 1.8) * .3, g * .018 - GL.rotation.z);
  const tangan = [-1, 1].map(s => { const q = Q(.3, s * .1, -s * .08), h = V(s * .33, 1.405, .245).sub(V(0, -.036, .022).applyQuaternion(q)); return { w: h.add(V(0, 0, -.165 * TG).applyQuaternion(q)), q, pola: 'gegem', pole: V(s * .8, -1, -.5) }; }); return D.atur({ kaki, tangan }); }
const Z0 = 30.4, X0 = -2.0;
const kk = (k, f) => { for (let i = 1; i < k.length; i++) if (f <= k[i][0]) { const [a, ...x] = k[i - 1], [b, ...y] = k[i], t = THREE.MathUtils.clamp((f - a) / (b - a), 0, 1), e = t * t * t * (t * (6 * t - 15) + 10); return x.map((v, j) => v + (y[j] - v) * e); } return k[k.length - 1].slice(1); };
function ngomong(f0) { const f = f0 - C2, t = f / FPS; if (D.akar.parent !== S) S.add(D.akar); GL.position.set(-2.9, 0, Z0 - 1.5); GL.rotation.set(0, .12, .06); B.position.y = 0; D.akar.position.set(X0, 0, Z0); D.akar.rotation.y = .12;
  const sw = Math.sin(t * 1.9) * .018, nf = Math.sin(t * 2.6) * .004; D.badan.position.set(sw, UK.ngadeg - .006 - Math.abs(sw) * .25, 0); D.badan.rotation.set(.015 + nf, sw * 1.6, -sw * 1.4);
  // tangan kiwa: munggah, mbukak, nglambai alus
  const [x, y, z, rx, ry, rz] = kk([[0, .37, 1.02, .08, 1.4, 0, -1.3], [6, .37, 1.02, .08, 1.4, 0, -1.3], [21, .45, 1.55, .3, -1.25, .1, 2.95], [74, .46, 1.56, .3, -1.25, .1, 2.95]], f), w = ss(f, 19, 26), gy = Math.sin((f - 20) * .42) * w;
  const tangan = [{ w: V(-.355 + sw, 1.005, .04 + Math.sin(t * 1.9 + .5) * .012), q: Q(1.42, 0, 1.3), pola: 'leren' }, { w: V(x + gy * .045 + sw, y - Math.abs(gy) * .008, z), q: Q(rx, ry, rz).premultiply(Q(0, 0, -gy * .28)), pola: f < 11 ? 'leren' : 'mbukak', pole: V(.55, -1, -.35) }];
  D.head.rotation.set(-.02 + Math.sin(t * 5) * .018, .1 + Math.sin(t * 1.4) * .05, .04 * Math.sin(t * 2.2) + .03); return D.atur({ kaki: [-1, 1].map(s => ({ p: V(s * .14, .126, s < 0 ? .02 : -.02), pitch: 0, yaw: s * .2 })), tangan }); }
window.gambar = f => { let p, q, fv, l, pus; const z = f < C2 ? sudut(f + .25) * GIR * RR : Z0, g = Math.sin(f / FPS * 1.7) * .008;
  if (f < C1) { const k = f / C1; [p, q, fv] = [V(6.4 - k * .6, 1.3 + g, z + 1.5 - k * .5), V(-1.2, 1.42, z + .05), 29]; pus = V(-1.3, 1, z); }
  else if (f < C2) { const k = (f - C1) / (C2 - C1); [p, q, fv] = [V(2.4, .95 + g, z + 1.5 - k * .4), V(-1.2, .93, z + .06), 27]; pus = V(-1.3, 1, z); }
  else { const k = (f - C2) / (N - C2); [p, q, fv] = [V(X0 + 1.2 - k * .15, 1.74 + g, Z0 + 5 - k * .3), V(X0 + .12, 1.58, Z0), 27]; pus = V(X0, 1, Z0 - .4); }
  if (f < C2) D.rai(f < 30 ? 'normal' : 'senang'); else { const k = Math.floor((f - C2) / 3); D.rai(f > 172 ? 'senang' : 'normal', f > 172 ? undefined : ['buka', 'senyum', 'o', 'buka', 'senyum', 'buka', 'o', 'senyum'][k % 8]); }
  cam.position.copy(p); cam.fov = fv; A.fokus = p.distanceTo(f < C2 ? V(-1.05, q.y, z) : V(X0, 1.8, Z0 + .3)); A.gambar(q, pus, NS, k => { l = (f < C2 ? ngayuh : ngomong)(f + k * .5); return f < C2 ? (sudut(f + k * .5) - sudut(f + .25)) * GIR * RR : 0; }, f < C2 ? .022 : .03);
  return { l, url: c.toDataURL('image/jpeg', .94) }; };
window.D = D; window.siap = true;
