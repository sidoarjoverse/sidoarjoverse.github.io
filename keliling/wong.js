// Wong: Cak Darjo (model resmi, diwenehi balung), warga Rocketbox, lan penumpak motor.
import * as THREE from 'three';
import { clone as cloneSkin } from 'three/addons/utils/SkeletonUtils.js';
import { P, dalamGedung, jarakDalan } from './kutha.js?v=13137a9a';

// ---------- laku: pukul, tendang, sapa, loncat, oleng, tiba (IK, kanggo kabeh awak: pemain, kanca, warga)
const LAMA = { pukul: .42, tendang: .62, sapa: 1.8, oleng: .8, tiba: 2.9, nyambut: 1.0 }, ss = THREE.MathUtils.smoothstep, lp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const tlg = new WeakMap(); function tulang(s) { let b = tlg.get(s); if (!b) { b = {}; for (const n of ['Spine', 'Head', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot']) b[n] = s.getObjectByName('Bip01_' + n); tlg.set(s, b); } return b; }
const GER = ['Spine', 'L_UpperArm', 'L_Forearm', 'R_UpperArm', 'R_Forearm', 'L_Thigh', 'L_Calf', 'R_Thigh', 'R_Calf'], qS = GER.map(() => new THREE.Quaternion()), qT = new THREE.Quaternion(), vT = new THREE.Vector3(), vP = new THREE.Vector3(), eS = new THREE.Euler();
// pose sakdurunge IK disimpen, dibalekno sakdurunge mixer (mixer ora nulis maneh tulang sing ora owah)
const asli = new WeakMap(); export const pulih = s => { const a = asli.get(s); if (!a?.on) return; const b = tulang(s); GER.forEach((n, i) => b[n].quaternion.copy(a.q[i])); a.on = false; };
// q: {hL,hR,fL,fR} = panggonan tangan/sikil ing kerangka 'mir' (+z ngarep, +x kiwa), sp: [dhingkluk, muter, miring]
export function pasang(s, mir, q, w) {
  if (w <= .001) return; const b = tulang(s); if (!b.Spine) return; mir.updateWorldMatrix(true, true); GER.forEach((n, i) => qS[i].copy(b[n].quaternion)); { let a = asli.get(s); if (!a) asli.set(s, a = { q: GER.map(() => new THREE.Quaternion()), on: false }); if (!a.on) { a.on = true; a.q.forEach((q, i) => q.copy(qS[i])); } } mir.getWorldQuaternion(qT);
  if (q.sp) { const x = new THREE.Quaternion().setFromEuler(eS.set(...q.sp)); x.premultiply(qT).multiply(qT.clone().invert()); b.Spine.getWorldQuaternion(qb); qb.premultiply(x); b.Spine.parent.getWorldQuaternion(qa).invert(); b.Spine.quaternion.copy(qa.multiply(qb)); b.Spine.updateMatrixWorld(true); }
  const satu = (a, c, d, t, px, py, pz) => { mir.localToWorld(vT.set(...t)); ik(b[a], b[c], b[d], vT, vP.set(px, py, pz).applyQuaternion(qT)); };
  for (const [n, k] of [['L', 1], ['R', -1]]) { if (q['h' + n]) satu(n + '_UpperArm', n + '_Forearm', n + '_Hand', q['h' + n], .8 * k, -1, -.4); if (q['f' + n]) satu(n + '_Thigh', n + '_Calf', n + '_Foot', q['f' + n], .3 * k, .4, 1); }
  if (w < 1) GER.forEach((n, i) => { const x = b[n].quaternion.clone(); b[n].quaternion.copy(qS[i]).slerp(x, w); });
}
export const mulaiAksi = (A, j, o = {}) => { A.aksi = { j, t: 0, sisih: Math.random() < .5 ? 1 : -1, ...o }; };
const balik = (q, k) => k > 0 ? q : { sp: q.sp && [q.sp[0], -q.sp[1], -q.sp[2]], ...Object.fromEntries(['h', 'f'].flatMap(a => [['L', 'R'], ['R', 'L']].filter(([, c]) => q[a + c]).map(([n, c]) => [a + n, [-q[a + c][0], q[a + c][1], q[a + c][2]]]))) };
export function laku(A, dt) {   // A: {badan, miring, aksi, mumbul}
  if (A.mumbul > .02) pasang(A.badan, A.miring, { hL: [.42, 1.5, .18], hR: [-.42, 1.5, .18], fL: [.12, .24, .14], fR: [-.12, .17, -.16] }, Math.min(1, A.mumbul * 4));
  const a = A.aksi; if (!a) return; a.t += dt; const L = LAMA[a.j], t = a.t; if (t >= L) { A.aksi = null; A.miring.position.y = 0; A.miring.rotation.x = 0; return; }
  const w = ss(t, 0, .09) * (1 - ss(t, L - .16, L));
  if (a.j === 'pukul') { const k = ss(t, .08, .17) * (1 - ss(t, .24, .36)); pasang(A.badan, A.miring, balik({ sp: [.10, .15 + .5 * k, 0], hR: lp([-.17, 1.27, .24], [-.02, 1.40, .72], k), hL: [.15, 1.30, .28] }, a.sisih), w); }
  else if (a.j === 'tendang') { const k = ss(t, .13, .27) * (1 - ss(t, .36, .54)); pasang(A.badan, A.miring, balik({ sp: [-.30 * k, .2 * k, 0], fR: lp([-.10, .30, -.22], [-.04, .98, .84], k), hL: [.48, 1.15, .22], hR: [-.46, 1.10, -.16] }, a.sisih), w); }
  else if (a.j === 'sapa') pasang(A.badan, A.miring, { hR: [-.36 + Math.sin(t * 11) * .10, 1.74, .16] }, w);
  else if (a.j === 'oleng') { const k = Math.sin(Math.min(1, t / L) * Math.PI); A.miring.rotation.x = -.20 * k; pasang(A.badan, A.miring, { sp: [-.25 * k, .2 * a.sisih * k, .1 * k], hL: [.55, 1.32, .22], hR: [-.55, 1.26, .20], fL: [.14, .09, .20 * k], fR: [-.14, .09, -.22 * k] }, w); }
  else if (a.j === 'nyambut') { const k = Math.sin(t * 12.6) * .09; A.badan.position.y -= .22 * w; pasang(A.badan, A.miring, { sp: [.62, k * .6, 0], hL: [.16, .42 + k, .56], hR: [-.14, .42 - k, .58], fL: [.15, .09, .14], fR: [-.15, .09, -.14] }, w); }
  else if (a.j === 'tiba') {
    const m = a.maju ? 1 : -1, jt = Math.min(1, t / .38), kj = jt * jt, u = ss(t, 1.75, 2.8), k = kj * (1 - u), pt = Math.sin(Math.PI * ss(t, .38, .62)) * .10; A.miring.rotation.x = m * Math.PI / 2 * k; A.miring.position.y = .13 * k + pt + Math.sin(jt * Math.PI) * .18; A.badan.position.y -= Math.sin(u * Math.PI) * .40;
    const ob = Math.exp(-Math.max(0, t - .3) * 3.2) * Math.sin(t * 22) * .28, z = m > 0 ? .10 : .14;
    const tlt = { sp: [m * -.12 * k + .55 * Math.sin(u * Math.PI), .15 * a.sisih * k, 0], hL: [.62, 1.42 + ob * .4, z + ob], hR: [-.60, 1.16 - ob * .3, z - ob * .6], fL: [.24, .10, m > 0 ? -.02 : .05 + Math.max(0, ob)], fR: [-.14, .30, m > 0 ? -.05 : .10 - Math.min(0, ob)] };
    if (u > 0) { const n = ss(u, 0, .5); tlt.hL = lp(tlt.hL, [.32, .80, .34], n); tlt.hR = lp(tlt.hR, [-.30, .74, .32], n); tlt.fL = lp(tlt.fL, [.14, .09, .10], n); tlt.fR = lp(tlt.fR, [-.14, .09, -.06], n); } pasang(A.badan, A.miring, tlt, ss(t, 0, .15) * (1 - ss(u, .8, 1)));
  }
}
export const lagiTiba = A => A?.aksi?.j === 'tiba';
// titik nyekel saben tunggangan (skuter wis nduwe klip dhewe)
const DUDUK = { bebek: { p: [0, .83, -.24], h: [.30, 1.02, .13], f: [.13, .37, .10] }, astri: { p: [0, .83, -.24], h: [.30, 1.02, .13], f: [.13, .37, .10] }, maxi: { p: [0, .85, -.30], h: [.31, 1.02, .13], f: [.17, .37, .24] }, becak: { p: [0, 1.09, -.72], h: [.30, 1.15, -.17], f: [.125, .36, -.42] } };
function poseDuduk(k, ek, s = 1) { const d = DUDUK[k], kaki = n => k === 'becak' ? [n * .125, .36 + .09 + Math.cos(ek + (n > 0 ? Math.PI : 0)) * .16, -.42 - .05 + Math.sin(ek + (n > 0 ? Math.PI : 0)) * .16] : [d.f[0] * n, d.f[1], d.f[2]]; return { hL: [d.h[0], d.h[1], d.h[2]], hR: [-d.h[0], d.h[1], d.h[2]], fL: kaki(1), fR: kaki(-1) }; }

// ---------- Cak Darjo: diam/jalan/lari nyambung alus, langkah nurut laju (sikil ora mlorot), numpak/mudhun
const LANGKAH = { jalan: .786 * 1.233, lari: 1.839 * .767 };   // meter saben puteran klip (diukur pas gawe balung)
const POLAH = ['nglambai', 'joget', 'sorak', 'foto'];
export class Darjo {
  constructor(g) {
    this.g = g; this.langkah = g.langkah || LANGKAH; this.polah = null; this.wp = 0;
    this.o = new THREE.Group(); this.miring = new THREE.Group(); this.o.add(this.miring); this.miring.add(g.scene); this.badan = g.scene;
    g.scene.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; m.material.envMapIntensity = .55; if (m.material.vertexColors) m.material.roughness = .72; } });
    this.mx = new THREE.AnimationMixer(g.scene); this.a = {}; for (const n of ['diam', 'jalan', 'lari', 'duduk', 'motor', ...POLAH]) { const c = THREE.AnimationClip.findByName(g.animations, n); if (!c) continue; const a = this.a[n] = this.mx.clipAction(c); a.play(); a.setEffectiveWeight(n === 'diam' ? 1 : 0); if (n === 'jalan' || n === 'lari') a.timeScale = 0; }
    this.fase = 0; this.laju = 0; this.numpak = 0; this.tunggang = 'skuter'; this.engkol = 0; this.aksi = null; this.mumbul = 0; this.ps = 0; this.belok = 0; this.gas = 0;
    this.w = 1; this.asal = new THREE.Vector3(); this.lompat = true; this.sirah = g.scene.getObjectByName('Bip01_Head'); this.lirik = 0; this.sirahQ = new THREE.Quaternion(); this.sirahOn = false;
  }
  // ganti awak (avatar liya) tanpa ngowahi posisi
  salin(d) { this.o.position.copy(d.o.position); this.o.rotation.copy(d.o.rotation); this.numpak = d.numpak; this.w = 1; }
  gayane(n) { const a = this.a[n]; if (!a) return 0; for (const p of POLAH) if (p !== n) this.a[p]?.setEffectiveWeight(0); this.polah = n; a.reset(); a.time = 0; a.play(); this.sisa = n === 'joget' ? 11 : a.getClip().duration; return this.sisa; }
  // dipanggil pas ganti tunggangan: asal = posisi awak lawas ing kerangka anyar
  pindah(asal, lompat) { this.asal.copy(asal); this.w = 0; this.lompat = lompat; }
  // laju m/s, belok rad/s, mode: 'mlaku' | 'motor' | 'lungguh'
  update(dt, laju, belok, mode) {
    const l0 = this.laju; this.laju += (laju - this.laju) * Math.min(1, dt * 9); const v = this.laju, ac = (this.laju - l0) / Math.max(dt, .001);
    const tuju = mode === 'motor' ? 1 : 0; this.numpak += THREE.MathUtils.clamp(tuju - this.numpak, -dt / .55, dt / .55); const n = this.numpak * this.numpak * (3 - 2 * this.numpak);
    const duduk = mode === 'lungguh' ? 1 : 0; this.ps += (duduk - this.ps) * Math.min(1, dt * 6);
    const gerak = THREE.MathUtils.smoothstep(v, .05, .55), lr = THREE.MathUtils.smoothstep(v, 1.5, 2.7), kk = (1 - n) * (1 - this.ps); if (this.polah && ((this.sisa -= dt) < .3 || v > .25 || n > .1)) this.polahMari = true; this.wp = THREE.MathUtils.clamp(this.wp + (this.polah && !this.polahMari ? dt : -dt) / .28, 0, 1); if (this.polah) { this.a[this.polah].setEffectiveWeight(this.wp * kk); if (this.polahMari && this.wp <= 0) { this.polah = null; this.polahMari = false; } } const k = kk * (1 - this.wp), W = { diam: k * (1 - gerak), jalan: k * gerak * (1 - lr), lari: k * gerak * lr, motor: n, duduk: this.ps * (1 - n) };
    for (const [q, w] of Object.entries(W)) this.a[q]?.setEffectiveWeight(w);
    this.fase = (this.fase + v * dt / THREE.MathUtils.lerp(this.langkah.jalan, this.langkah.lari, lr)) % 1; for (const q of ['jalan', 'lari']) this.a[q].time = this.fase * this.a[q].getClip().duration;
    pulih(this.badan); if (this.sirahOn) { this.sirah.quaternion.copy(this.sirahQ); this.sirahOn = false; } this.mx.update(dt);   // sirah dibalekno dhisik, yen ora puterane numpuk
    this.belok += (belok - this.belok) * Math.min(1, dt * 7); this.gas += (THREE.MathUtils.clamp(ac, -6, 6) - this.gas) * Math.min(1, dt * 6);
    this.miring.rotation.z = -this.belok * Math.min(v, 4) * .028 * (1 - n); this.miring.rotation.x = this.gas * .012 * (1 - n);
    // munggah/mudhun: teko panggonan lawas (asal) nang jok/lemah, sithik munggah ing tengah
    this.w = Math.min(1, this.w + dt / .55); const w = this.w * this.w * (3 - 2 * this.w); this.badan.position.set(0, tuju ? .12 : 0, tuju ? -.22 : 0).lerp(this.asal, 1 - w); this.badan.position.y += Math.sin(w * Math.PI) * (this.lompat ? .16 : 0);
    this.miring.position.y = 0; if (n > .3 && DUDUK[this.tunggang]) { const D = DUDUK[this.tunggang], q = this.badan.position; q.z += (D.p[2] + .24) * n; q.y += (D.p[1] - .84) * n; pasang(this.badan, this.miring, poseDuduk(this.tunggang, this.engkol), ss(n, .3, 1)); } laku(this, dt);
    if (this.g.helm) { const h = n > .6 && this.tunggang !== 'becak'; if (this.g.helm.visible !== h) { this.g.helm.visible = h; this.g.scene.traverse(m => { const u = m.isSkinnedMesh && m.geometry.userData; if (u && (h ? u.helm : u.asli)) m.geometry = h ? u.helm : u.asli; }); } }
    if (this.sirah) {   // noleh alus menyang arah menggok, sumbune jejeg nurut awak
      this.lirik += ((n > .5 ? THREE.MathUtils.clamp(belok * .22, -.28, .28) : 0) - this.lirik) * Math.min(1, dt * 3.5);
      if (Math.abs(this.lirik) > .002) { this.sirahQ.copy(this.sirah.quaternion); this.sirahOn = true; this.miring.updateWorldMatrix(true, true); this.miring.getWorldQuaternion(qa); this.sirah.getWorldQuaternion(qb); qb.premultiply(qT.setFromAxisAngle(vT.set(0, 1, 0).applyQuaternion(qa), this.lirik)); this.sirah.parent.getWorldQuaternion(qa).invert(); this.sirah.quaternion.copy(qa.multiply(qb)); }
    }
  }
}

// ---------- IK rong balung ing kerangka donya (kanggo pose penumpak)
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
function putar(b, dari, ke) { qa.setFromUnitVectors(dari.normalize(), ke.normalize()); b.getWorldQuaternion(qb); qb.premultiply(qa); b.parent.getWorldQuaternion(qa).invert(); b.quaternion.copy(qa.multiply(qb)); b.updateMatrixWorld(true); }
function ik(a, b, c, tuju, pole) { const A = a.getWorldPosition(new THREE.Vector3()), B = b.getWorldPosition(new THREE.Vector3()), D = c.getWorldPosition(new THREE.Vector3()), p = A.distanceTo(B), q = B.distanceTo(D), r = tuju.clone().sub(A), d = Math.min(r.length(), (p + q) * .995); r.normalize(); const x = (p * p - q * q + d * d) / (2 * d), t = Math.sqrt(Math.max(0, p * p - x * x)), l = pole.clone().addScaledVector(r, -pole.dot(r)).normalize(), S = A.clone().addScaledVector(r, x).addScaledVector(l, t);
  putar(a, B.clone().sub(A), S.clone().sub(A)); const B2 = b.getWorldPosition(new THREE.Vector3()), D2 = c.getWorldPosition(new THREE.Vector3()); putar(b, D2.sub(B2), A.clone().addScaledVector(r, d).sub(B2)); }
function posekno(s, geserO) {
  const B = n => s.getObjectByName('Bip01_' + n), V = (x, y, z) => new THREE.Vector3(x, y, z), b = B('Spine'); b.getWorldQuaternion(qb); qb.premultiply(qa.setFromAxisAngle(V(1, 0, 0), .20)); b.parent.getWorldQuaternion(qa).invert(); b.quaternion.copy(qa.multiply(qb)); s.updateMatrixWorld(true);
  for (const [n, k] of [['L', 1], ['R', -1]]) { ik(B(n + '_UpperArm'), B(n + '_Forearm'), B(n + '_Hand'), V(.265 * k, 1.02, .135), V(.8 * k, -1, -.4)); ik(B(n + '_Thigh'), B(n + '_Calf'), B(n + '_Foot'), V(.12 * k, .40, .16), V(.35 * k, 1, 1)); }
}
// klip 'motor' kanggo avatar: awak dideleh nang (0, .12, -.22) padha karo Darjo.update
export function posePenumpak(g) {
  const s = cloneSkin(g.scene), mx = new THREE.AnimationMixer(s); mx.clipAction(THREE.AnimationClip.findByName(g.animations, 'duduk')).play(); mx.setTime(.2); s.position.set(0, .12, -.22); s.updateMatrixWorld(true);
  const p = s.getObjectByName('Bip01_Pelvis'), t = new THREE.Vector3(0, .84, -.24); p.position.copy(p.parent.worldToLocal(t)); s.updateMatrixWorld(true); posekno(s);
  const tr = []; s.traverse(o => { if (o.isBone || /^Bip01/.test(o.name)) tr.push(new THREE.QuaternionKeyframeTrack(o.name + '.quaternion', [0], o.quaternion.toArray())); if (/^Bip01(_Pelvis)?$/.test(o.name)) tr.push(new THREE.VectorKeyframeTrack(o.name + '.position', [0], o.position.toArray())); });
  return new THREE.AnimationClip('motor', 1, tr);
}
// helm bogo: digawe dhewe nang Blender (blender/helm.py); raine tetep ketok
const HELM = {}; export async function muatHelm(L) { await Promise.all(['helm', 'helm_adoh'].map(async n => { const g = (await L.loadAsync(`data/kend/${n}.glb`)).scene; g.updateMatrixWorld(true); const o = HELM[n] = {}; g.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position, q = m.geometry.attributes.normal, a = new Float32Array(p.count * 3), b = new Float32Array(p.count * 3), c = new Float32Array(p.count * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), cl = m.geometry.attributes.color || m.geometry.attributes.color_1; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(b, i * 3); const w = cl ? cl.getX(i) : .03; c.set([w, w, w * 1.05], i * 3); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(a, 3)); h.setAttribute('normal', new THREE.BufferAttribute(b, 3)); h.setAttribute('color', new THREE.BufferAttribute(c, 3)); h.setIndex(m.geometry.index); h.computeBoundingBox(); o[m.material.name] = h; }); })); }
// cet mengilap + garis racing; posisi asli helm disimpen ing atribut 'asli'
function bahanCet(w1, w2) { const m = new THREE.MeshStandardMaterial({ color: w1, roughness: .16, metalness: .06, envMapIntensity: 1.25 }); m.onBeforeCompile = sh => { sh.uniforms.uG = { value: new THREE.Color(w2) }; sh.vertexShader = 'attribute vec3 asli; varying vec3 vAs;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAs = asli;'); sh.fragmentShader = 'uniform vec3 uG; varying vec3 vAs;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float x = abs(vAs.x); diffuseColor.rgb = mix(diffuseColor.rgb, uG, max(smoothstep(.0305, .0295, x) * smoothstep(.0165, .0175, x), smoothstep(.0105, .0095, x)) * step(.02, vAs.y)); }`); }; m.customProgramCacheKey = () => 'helmBogo'; return m; }
const bKaca = new THREE.MeshStandardMaterial({ color: '#b9c9cf', roughness: .03, metalness: .1, envMapIntensity: 1.6, transparent: true, opacity: .17, depthWrite: false, side: THREE.DoubleSide }), bPeteng = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .1, side: THREE.DoubleSide });
function bagianHelm(n, x, y, z, w1, w2) { return ['cat', 'peteng', 'kaca'].map(k => { const g = HELM[n][k].clone(); if (k === 'cat') g.setAttribute('asli', g.attributes.position.clone()); g.translate(x, y + .092, z + .022); return { g, m: k === 'cat' ? bahanCet(w1, w2) : k === 'kaca' ? bKaca : bPeteng }; }); }
// pet topi / jambul sing nembus helm disingkirno: indeks segitiga tanpa pucuk ngarep-ndhuwur
const tanpaPet = (ix, n, f) => { const o = [], a = i => ix ? ix.getX(i) : i, N = ix ? ix.count : n; for (let i = 0; i < N; i += 3) { const t = [a(i), a(i + 1), a(i + 2)]; if (!t.some(f)) o.push(...t); } return o; };
// x,y,z saka balung sirah; true = metu saka batok (rambut) utawa pet topi sing metu lewat bukakan ngarep
const metuHelm = (x, y, z) => { y -= .092; z -= .010; const e = Math.hypot(x / .142, y / .156, z / .172), az = Math.abs(Math.atan2(x, z)) * 57.3; return e > .955 && (az > 74 ? y > -.112 : y > (az > 55 ? -.02 : .034)); };
function siapPet(g, p) { const v = new THREE.Vector3(); g.scene.traverse(m => { if (!m.isSkinnedMesh || !/^(sirah|rambut)$/.test(m.material.name)) return; m.skeleton.update(); const q = m.geometry.attributes.position, met = new Uint8Array(q.count); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).sub(p); met[i] = metuHelm(v.x, v.y, v.z) ? 1 : 0; } const h = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(m.geometry.attributes)) h.setAttribute(k, a); h.setIndex(tanpaPet(m.geometry.index, q.count, i => met[i])); h.boundingSphere = m.geometry.boundingSphere; h.boundingBox = m.geometry.boundingBox; m.geometry.userData.helm = h; h.userData.asli = m.geometry; }); }
export function gaweHelm(g, w1, w2 = '#b3262c') {
  g.scene.updateMatrixWorld(true); const h = g.scene.getObjectByName('Bip01_Head'), p = h.getWorldPosition(new THREE.Vector3()), o = new THREE.Group(), iv = h.matrixWorld.clone().invert();
  siapPet(g, p); for (const { g: q, m } of bagianHelm('helm', p.x, p.y, p.z, w1, w2)) { const e = new THREE.Mesh(q.applyMatrix4(iv), m); e.castShadow = m !== bKaca; e.renderOrder = m === bKaca ? 3 : 0; o.add(e); } o.visible = false; o.name = 'helm_av'; h.add(o); return o;
}
// wong numpak skuter dibekukno dadi mesh biasa (bisa di-instance)
export function bekuPenumpak(g, helm, becak) {
  const s = cloneSkin(g.scene), B = n => s.getObjectByName('Bip01_' + n), mx = new THREE.AnimationMixer(s), c = THREE.AnimationClip.findByName(g.animations, 'duduk'); mx.clipAction(c).play(); mx.setTime(.2); s.updateMatrixWorld(true);
  const pl = B('Pelvis').getWorldPosition(new THREE.Vector3()); { const D = becak ? DUDUK.becak.p : [0, .84, -.24]; s.position.set(-pl.x, D[1] - pl.y, D[2] - pl.z); } s.updateMatrixWorld(true);
  const V = (x, y, z) => new THREE.Vector3(x, y, z); { const b = B('Spine'); b.getWorldQuaternion(qb); qb.premultiply(qa.setFromAxisAngle(V(1, 0, 0), .20)); b.parent.getWorldQuaternion(qa).invert(); b.quaternion.copy(qa.multiply(qb)); s.updateMatrixWorld(true); }
  if (becak) { const o = new THREE.Group(); o.add(s); pasang(s, o, poseDuduk("becak", 0), 1); } else for (const [n, k] of [['L', 1], ['R', -1]]) { ik(B(n + '_UpperArm'), B(n + '_Forearm'), B(n + '_Hand'), V(.265 * k, 1.02, .135), V(.8 * k, -1, -.4)); ik(B(n + '_Thigh'), B(n + '_Calf'), B(n + '_Foot'), V(.12 * k, .40, .16), V(.35 * k, 1, 1)); }
  s.updateMatrixWorld(true); const out = []; s.traverse(m => { if (!m.isSkinnedMesh || /opacity/.test(m.material.name)) return; m.skeleton.update(); const p = m.geometry.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).toArray(a, i * 3); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(a, 3)); h.setAttribute('uv', m.geometry.attributes.uv); h.setIndex(m.geometry.index); h.computeVertexNormals(); const t = new THREE.MeshLambertMaterial({ map: m.material.map, color: '#dddddd' }); out.push({ g: h, m: t }); });
  // helm (tukang becak nganggo caping)
  if (becak) { const h = B('Head').getWorldPosition(new THREE.Vector3()), c = new THREE.ConeGeometry(.29, .17, 26, 1, true).translate(h.x, h.y + .23, h.z + .02); c.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.attributes.position.count * 2), 2)); out.push({ g: c, m: new THREE.MeshLambertMaterial({ color: '#cfae6a', side: THREE.DoubleSide }) }); return out; }
  const hd = B('Head').getWorldPosition(new THREE.Vector3()); for (const o of out) { const q = o.g.attributes.position; o.g.setIndex(tanpaPet(o.g.index, q.count, i => metuHelm(q.getX(i) - hd.x, q.getY(i) - hd.y, q.getZ(i) - hd.z))); } out.push(...bagianHelm('helm_adoh', hd.x, hd.y, hd.z, helm[0], helm[1]));
  return out;
}

// wong lungguh dibekukno (penumpang angkot): pinggul ing (0,0,0), madhep +z
export function bekuLungguh(g) {
  const s = cloneSkin(g.scene), mx = new THREE.AnimationMixer(s); mx.clipAction(THREE.AnimationClip.findByName(g.animations, 'duduk')).play(); mx.setTime(.2); s.updateMatrixWorld(true); const p = s.getObjectByName('Bip01_Pelvis').getWorldPosition(new THREE.Vector3()); s.position.set(-p.x, -p.y, -p.z); s.updateMatrixWorld(true);
  const o = new THREE.Group(); o.add(s); pasang(s, o, { fL: [.10, -.38, .36], fR: [-.10, -.38, .34], hL: [.12, .10, .30], hR: [-.12, .10, .30] }, 1); s.updateMatrixWorld(true);
  const out = []; s.traverse(m => { if (!m.isSkinnedMesh || /opacity/.test(m.material.name)) return; m.skeleton.update(); const q = m.geometry.attributes.position, a = new Float32Array(q.count * 3), v = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).toArray(a, i * 3); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(a, 3)); h.setAttribute('uv', m.geometry.attributes.uv); h.setIndex(m.geometry.index); h.computeVertexNormals(); out.push([h, m.material.map]); }); return out;
}

// ---------- warga mlaku / ngadeg / lungguh
export class Warga {
  constructor(sc, mdl, rute, bayang) { this.sc = sc; this.mdl = mdl; this.bayang = bayang; this.l = rute.map((r, i) => this.gawe(r, i % mdl.length, i)); }
  gawe(r, im, i = 0) { const g = this.mdl[im], s = cloneSkin(g.scene), o = new THREE.Group(), miring = new THREE.Group(); s.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; m.material.envMapIntensity = .5; m.material.roughness = Math.max(.7, m.material.roughness); m.material.metalness = 0; } }); miring.add(s); o.add(miring); o.scale.setScalar(.94 + (i * 37 % 10) / 80); const mx = new THREE.AnimationMixer(s), klip = r.klip || 'jalan', a = mx.clipAction(THREE.AnimationClip.findByName(g.animations, klip)); a.play(); mx.update(i * .37); if (this.bayang) o.add(this.bayang(1, 1)); this.sc.add(o); o.visible = false;
    const c = [0]; for (let k = 1; k < r.p.length; k++) c.push(c[k - 1] + Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1])); return { o, badan: s, miring, aksi: null, ox: 0, oy: 0, vx: 0, vy: 0, im, sw: im === 1 ? 'p' : 'l', polisi: im === 3, mx, a, r, c, L: c[c.length - 1], s: (i * 13) % Math.max(1, c[c.length - 1]), arah: 1, v: 1.18 + (i % 5) * .05, putar: r.a || 0 }; }
  // supir sing kendaraane disilih: mudhun terus mlaku-mlaku ngenteni
  mudhun(x, y, x2, y2, im) { const w = this.gawe({ p: [[x, y], [x2, y2]] }, im, 3); w.s = 0; w.mari = 70; this.l.push(w); const tua = this.l.filter(q => q.mari); if (tua.length > 3) tua[0].mari = 0; return w; }
  update(dt, px, py, maks) {
    for (let i = this.l.length - 1; i >= 0; i--) { const w = this.l[i]; if (w.mari !== undefined && ((w.mari -= dt) < 0 && w.d > 18 || w.mari < -60 || w.d > 100)) { this.sc.remove(w.o); this.l.splice(i, 1); } }
    const dk = []; for (const w of this.l) {
      const beku = w.aksi && w.aksi.j !== 'pukul' || w.meneng > 0 || w.males > 0 || w.lari > 0; if (w.meneng > 0) w.meneng -= dt;
      if (w.L > 0) { if (!beku) w.s += w.v * w.arah * dt; if (w.s > w.L) { w.s = w.L; w.arah = -1; } if (w.s < 0) { w.s = 0; w.arah = 1; } let k = 1; while (k < w.c.length - 1 && w.c[k] < w.s) k++; const a = w.r.p[k - 1], b = w.r.p[k], t = (w.s - w.c[k - 1]) / (w.c[k] - w.c[k - 1] || 1); w.x = a[0] + (b[0] - a[0]) * t; w.y = a[1] + (b[1] - a[1]) * t; w.tuju = Math.atan2((b[0] - a[0]) * w.arah, -(b[1] - a[1]) * w.arah); } else { w.x = w.r.p[0][0]; w.y = w.r.p[0][1]; w.tuju = w.r.a || 0; }
      // kesurung: mlorot, terus bali alon-alon nang dalane
      const nx = w.ox + w.vx * dt, ny = w.oy + w.vy * dt; if (!dalamGedung(w.x + nx, -(w.y + ny))) { w.ox = nx; w.oy = ny; } const rm = Math.exp(-dt * 4.5); w.vx *= rm; w.vy *= rm; const lo = Math.hypot(w.ox, w.oy); if (!beku && lo > .02) { const k = Math.max(0, 1 - .9 * dt / lo); w.ox *= k; w.oy *= k; } w.x += w.ox; w.y += w.oy;
      if (w.hadap !== undefined) { if (beku) w.tuju = w.hadap; else w.hadap = undefined; } w.beku = beku; w.d = Math.hypot(w.x - px, w.y - py); dk.push(w); }
    dk.sort((a, b) => a.d - b.d); dk.forEach((w, i) => { const on = i < maks && w.d < 85 && !w.ndhelik; w.o.visible = on; if (!on) { w.putar = w.tuju; w.aksi = null; w.miring.rotation.x = w.miring.position.y = 0; return; } w.putar += Math.atan2(Math.sin(w.tuju - w.putar), Math.cos(w.tuju - w.putar)) * Math.min(1, dt * (w.beku ? 9 : 5)); const minggir = w.d < 1.4 && w.L > 0; w.a.timeScale = w.L > 0 ? w.lari > 0 ? w.lari : w.males > 0 ? 1.7 : w.beku ? 0 : minggir ? .35 : w.v / 1.32 : 1; w.o.position.copy(P(w.x, w.y, w.r.h ?? .16)); w.o.rotation.y = w.putar; mxu(w, dt, i); });
    function mxu(w, dt, i) { w.sisa = (w.sisa || 0) + dt; if (w.d < 25 || w.aksi || (i + (w.n = (w.n || 0) + 1)) % 3 === 0) { w.badan.position.set(0, 0, 0); pulih(w.badan); w.mx.update(w.sisa); if (w.L > 0 && w.beku && !(w.males > 0) && !(w.lari > 0)) pasang(w.badan, w.miring, { fL: [.10, .09, .02], fR: [-.10, .09, -.02], hL: [.24, .82, .06], hR: [-.24, .82, .06] }, w.kaku = Math.min(1, (w.kaku || 0) + dt * 6)); else w.kaku = 0; if (w.pose && (!w.aksi || w.aksi.j === 'pukul')) pasang(w.badan, w.miring, w.pose(w.tp = (w.tp || 0) + w.sisa), 1); laku(w, w.sisa); w.sisa = 0; } }
  }
}
// rute mlaku nang trotoar dalan gedhe + sak njeron alun-alun
export function ruteWarga(isi, lok) {
  const R = []; for (const j of isi.jalan) { if (j.w < 8) continue; for (const s of [1, -1]) { let l = []; const pot = () => { if (l.length > 6) R.push({ p: l }); l = []; }; for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; for (let t = 0; t < L; t += 4) { const x = a[0] + ux * t - uy * s * (j.w / 2 + 2.0), y = a[1] + uy * t + ux * s * (j.w / 2 + 2.0); if (Math.hypot(x + 28, y) > 230 || jarakDalan(x, y) < 1.0 || dalamGedung(x, -y)) { pot(); continue; } l.push([x, y]); if (l.length > 14) pot(); } } pot(); } }
  const pilih = R.filter((_, i) => i % Math.ceil(R.length / 20) === 0), T = (a, b, c, d) => ({ p: [lok(a, b), lok(c, d)], h: .1 });
  return [T(-30, -10, 30, -9), T(1.5, -56, 1.5, -20), T(-1.6, 20, -1.6, 48), T(-52, -56, -12, -55), T(12, -57.5, 52, -56), { p: [[-58.5, -57.2]], a: Math.PI, klip: 'diam', h: .06 }, { p: [[-61.4, -57.6]], a: Math.PI - .3, klip: 'diam', h: .06 }, { p: [lok(-14, -55.5)], a: Math.PI, klip: 'diam', h: .1 }, { p: [lok(9, -55.6)], a: Math.PI + .3, klip: 'diam', h: .1 }, ...pilih];
}
