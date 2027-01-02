// Kutha: gedung panggangan, dalan, marka, trotoar, cagak + kabel, lampu, wit, tabrakan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bahanLemah, bahanPanggang, U, SOROT } from './suasana.js';
import { siapDawa, gaweDawa } from './dawa.js';
import { gaweUmum, gaweRel, ingUmum } from './umum.js';
import { SUMBER, halo, catetBagean } from './cahya.js';
import { geoLampu, geoLampuTaman, PUCUK } from './plang.js';
import { siapViaduk, gaweViaduk } from './viaduk.js';
import { R, ANI, jupuk, pasangCoba, cilikno } from './mutu.js';

export const P = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
export const TEMBOK = [];   // [x, y, radius] barang cilik sing nyegat
export const SUD = -8 * Math.PI / 180, PUSAT = [-28, 0];
export const lok = (lx, ly) => [-28 + lx * Math.cos(SUD) - ly * Math.sin(SUD), lx * Math.sin(SUD) + ly * Math.cos(SUD)];
export const SOROTAN = [];   // bahan patung sing disorot lampu yen bengi
export const SUROBOYO = lok(-31, -27);
const KOTAK = 40, petak = new Map(), ruasPetak = new Map();
export let isi, bake, padhang;   // padhang = piksel lampu panggang lemah (kanggo ngerti lagi ing ayang-ayang)

// ---------- tabrakan (poligon asli + ruko)
export function siapkanGedung(d, b, dawa = []) {
  isi = d; bake = b; for (const g of b.ruko || []) isi.gedung.push(g); isi.jalan.push(...dawa); const batas = isi.batas;
  isi.jalan.forEach((j, idj) => { for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], c = j.p[i], r = { a, b: c, w: j.w, n: j.n, idj }; for (let x = Math.floor(Math.min(a[0], c[0]) / KOTAK) - 1; x <= Math.floor(Math.max(a[0], c[0]) / KOTAK) + 1; x++) for (let y = Math.floor(Math.min(a[1], c[1]) / KOTAK) - 1; y <= Math.floor(Math.max(a[1], c[1]) / KOTAK) + 1; y++) { const k = x + ',' + y; if (!ruasPetak.has(k)) ruasPetak.set(k, []); ruasPetak.get(k).push(r); } } });
  // omah sing ngadeg pas ing tengah dalan dibuwak; sing pojoke mlebu dalan digeser nang pinggir
  isi.gedung = isi.gedung.filter((g, i) => { if (i >= isi.gedung.length - (b.ruko || []).length) return true; if (luas(g) > 480 || !isi.jalan.some(j => j.p.some((p, n) => { if (!n) return false; const a = j.p[n - 1], l = Math.hypot(p[0] - a[0], p[1] - a[1]); if (Math.hypot(a[0] - g[0][0], a[1] - g[0][1]) > l + 60) return false; for (let s = 1; s < l; s += 2) if (njero(g, a[0] + (p[0] - a[0]) * s / l, a[1] + (p[1] - a[1]) * s / l)) return true; return false; }))) return true; BUWAK.push(g); return false; });
  for (const g of isi.gedung) for (const q of g) { const m = minggir(q[0], q[1]); q[0] = m[0]; q[1] = m[1]; }
  const petakno = g => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of g) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } for (let i = Math.floor(x0 / KOTAK); i <= Math.floor(x1 / KOTAK); i++) for (let j = Math.floor(y0 / KOTAK); j <= Math.floor(y1 / KOTAK); j++) { const k = i + ',' + j; if (!petak.has(k)) petak.set(k, []); petak.get(k).push(g); } };
  isi.gedung.forEach(petakno); const n = isi.gedung.length; if (dawa.length) siapDawa(isi, dalamGedung); isi.gedung.slice(n).forEach(petakno); for (const q of (isi.kali || []).concat(b.tembok || [], siapViaduk(isi, jarakDalan))) petakno(q);
}
const BUWAK = [], luas = g => Math.abs(g.reduce((s, a, i) => { const q = g[(i + 1) % g.length]; return s + a[0] * q[1] - q[0] * a[1]; }, 0) / 2);
const njero = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
// titik sing mlebu dalan digeser metu nang pinggire (paling adoh 4 m); padha kanggo gambar lan tabrakan
export function minggir(x, y, sela = .7, maks = 4) {
  if (Math.hypot(x + 28, y) < 235) return [x, y]; let m = sela, s = null; for (const q of ruasCedhak(x, y)) { if (q.w < 4.5) continue; const d = keRuas(x, y, q) - q.w / 2; if (d < m) { m = d; s = q; } } if (!s) return [x, y];
  const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy || 1))); let ex = x - s.a[0] - dx * t, ey = y - s.a[1] - dy * t; const l = Math.hypot(ex, ey); if (l < .25) return [x, y]; const k = sela - m; if (k > maks) return [x, y]; return [x + ex / l * k, y + ey / l * k];
}
export function dalamGedung(x, z) { const y = -z; for (const p of petak.get(Math.floor(x / KOTAK) + ',' + Math.floor(y / KOTAK)) || []) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } if (c) return !dalanAman(x, y); } return false; }
// dalan sing iso diliwati ora tau katutup tembok
const dalanAman = (x, y) => { for (const s of ruasCedhak(x, y)) if (s.w >= 4.5 && keRuas(x, y, s) - s.w / 2 < .25) return true; return false; };
export const ruasCedhak = (x, y) => ruasPetak.get(Math.floor(x / KOTAK) + ',' + Math.floor(y / KOTAK)) || [];
const keRuas = (x, y, s) => { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - s.a[0] - dx * t, y - s.a[1] - dy * t); };
export function jarakDalan(x, y, kejaba = -1) { let m = 1e9; for (const s of ruasCedhak(x, y)) if (s.idj !== kejaba) m = Math.min(m, keRuas(x, y, s) - s.w / 2); return m; }
export function dalanCedhak(x, y, md = 14) { let n = null; for (const s of ruasCedhak(x, y)) if (s.n) { const d = keRuas(x, y, s); if (d < md) { md = d; n = s.n; } } return n; }
// 0 = ing ayang-ayang, 1 = kena srengenge
export function kenaSrengenge(x, y) { if (!padhang) return 1; const S = bake.setengah, u = (x - bake.pusat[0] + S) / (2 * S), v = 1 - (y - bake.pusat[1] + S) / (2 * S); if (u < 0 || u > 1 || v < 0 || v > 1) return 1; const n = padhang.width, i = (Math.min(n - 1, v * n | 0) * n + Math.min(n - 1, u * n | 0)) * 4; return Math.min(1, Math.max(0, (padhang.data[i] - 105) / 75)); }

function uvLemah(g, matrix) { const p = g.attributes.position, uv = new Float32Array(p.count * 2), v = new THREE.Vector3(), [cx, cy] = bake.pusat, S = bake.setengah; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (matrix) v.applyMatrix4(matrix); uv[i * 2] = (v.x - cx + S) / (2 * S); uv[i * 2 + 1] = (-v.z - cy + S) / (2 * S); } g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2)); }
function uvDunia(o, s) { const g = o.geometry, p = g.attributes.position, uv = new Float32Array(p.count * 2), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); uv[i * 2] = v.x / s; uv[i * 2 + 1] = v.z / s; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
// omah adoh (kothak OSM): jendela lan toko digambar shader
function omahAdoh(m, atlas) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uAtlas: { value: atlas }, uBengi: U.bengi, uSorotT: U.sorotT, uSorotP: U.sorotP, uSenter: U.senter, uSenterK: U.senterK });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed,1.0)).xyz; vN = normalize(mat3(modelMatrix) * objectNormal);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN; uniform sampler2D uAtlas; uniform float uBengi; float ac(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} vec3 nyala;' + SOROT).replace('#include <color_fragment>', `#include <color_fragment>
  nyala = vec3(0.0); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.33))), diffuseColor.rgb, .8) * .92;
  if (abs(vN.y) < 0.3) { vec3 t = normalize(cross(vec3(0.,1.,0.), vN)); vec2 uv = vec2(dot(vW, t) / 3.4, vW.y / 3.4), id = floor(uv), f = fract(uv); float r = ac(id + floor(vN.xz * 3.0)), r2 = ac(id * 3.1 + 7.0), kl = floor(ac(floor(vN.xz * 5.0) + floor(vW.xz / 30.0)) * 4.0);
    vec2 ub = id.y < .5 ? (r > .80 ? vec2(floor(r2 * 4.0), 0.0) : r > .62 ? (r2 > .5 ? vec2(4.0, 0.0) : vec2(0.0, 1.0)) : r > .44 ? vec2(1.0, 1.0) : r > .14 ? vec2(2.0 + min(kl, 2.0), 1.0) : vec2(4.0, 2.0)) : (r > .22 ? (kl > 2.5 ? vec2(0.0, 2.0) : vec2(2.0 + kl, 1.0)) : vec2(4.0, 2.0));
    vec2 q = (ub + .012 + vec2(f.x, 1.0 - f.y) * .976) / 5.0; vec3 a = textureGrad(uAtlas, q, dFdx(uv) * .2, dFdy(uv) * vec2(.2, -.2)).rgb; float toko = step(ub.y, .5) * step(ub.x, 3.5);
    float wd = step(.21, f.x) * step(f.x, .79) * step(.22, f.y) * step(f.y, .80) * step(.5, 1.0 - toko) * step(1.5, ub.x + ub.y * 5.0 - 5.0) * step(ub.x + ub.y * 5.0, 11.5);
    vec3 dasar = diffuseColor.rgb; diffuseColor.rgb = mix(dasar * a * 1.25, a, max(toko, step(3.5, ub.x) * step(ub.y, .5)));
    nyala = toko * a * vec3(1.5, 1.25, .95) + wd * step(.42, r2) * mix(vec3(1.25, .72, .30), vec3(.50, .78, 1.10), step(.84, r2)) * (.10 + 1.7 * dot(a, vec3(.4))) * (.55 + .45 * f.y);
    diffuseColor.rgb *= .70 + .30 * smoothstep(0.0, 1.8, vW.y); }`).replace('#include <opaque_fragment>', `if (uBengi > .01) { vec3 nb = diffuseColor.rgb * (PETENG * .9 + (sorot(vW.xz + vN.xz * 2.2) + sorot(vW.xz + vN.xz * 5.0) * .35) * exp(-max(vW.y - 2.0, 0.0) * .13) + senter(vW)); outgoingLight = mix(outgoingLight, nb + nyala, uBengi); }
    #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'omahAdoh2';
}

const TL = pasangCoba(new THREE.TextureLoader());
export const tx = async (f, rep = true, rgb = true) => { const t = await TL.loadAsync(f); if (rgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANI; return t; };

export let bolam = null, bTanah = null;
export async function gaweKutha(sc, L, maju) {
  const B = 'data/baru/';
  const [k, ka, aspal, atlas, genteng, rimbun, lmKota, lm, suket, paving, trot, beton, kaca, wk, wkTx, mn, mnTx, iklan, sb, sbTx, rfTx] = await Promise.all([
    L.loadAsync('data/kota.glb'), L.loadAsync(B + 'kota_alun.glb'), tx(B + 'aspal_alus.jpg'), tx(B + 'atlas.jpg', false), tx(B + 'genteng.jpg'), tx(B + 'rimbun.webp', false), tx(B + 'cahaya_kota.jpg', false), tx(B + 'cahaya_lemah.jpg', false), tx(B + 'suket.jpg'), tx(B + 'paving.jpg'), tx(B + 'trotoar.jpg'), tx('data/tekstur/beton.jpg'), tx(B + 'kaca.png', false, false), L.loadAsync(B + 'warkop.glb'), tx(B + 'warkop.jpg', false), L.loadAsync(B + 'monumen.glb'), tx(B + 'monumen.jpg', false), jupuk('data/iklan.json').then(q => q.json()), L.loadAsync(B + 'suroboyo.glb'), tx(B + 'suroboyo.jpg', false), tx(B + 'relief.webp', false)].map(p => p.then(v => (maju(), v))));
  for (const t of [atlas, genteng, rimbun, lmKota, kaca]) { t.flipY = false; t.needsUpdate = true; }
  lmKota.channel = 1; lm.channel = 1; aspal.anisotropy = R ? 4 : 16;
  { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(lm.image, 0, 0, 512, 512); padhang = g.getImageData(0, 0, 512, 512); const v = []; for (let i = 0; i < padhang.data.length; i += 64) v.push([0, 1, 2].map(k => padhang.data[i + k])); v.sort((a, b) => a[1] - b[1]); const q = v[v.length * .72 | 0]; U.lmRata.value.setRGB(...q.map(e => e / 255), THREE.SRGBColorSpace); }
  const lama = k.scene; sc.add(lama); lama.updateMatrixWorld(true);
  { const v = new THREE.Vector3(), iv = new THREE.Matrix4(); lama.traverse(o => { if (!o.isMesh || !/^bangunan/.test(o.name)) return; const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3); iv.copy(o.matrixWorld).invert(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const m = minggir(v.x, -v.z); v.x = m[0]; v.z = -m[1]; v.applyMatrix4(iv).toArray(a, i * 3); } o.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3)); }); }
  const kotak = bake.kotak.concat((bake.ruko || []).map(r => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))]));
  const bAspal = bahanLemah(lm, { map: aspal, color: new THREE.Color(1.95, 1.95, 1.98), polygonOffset: true, polygonOffsetFactor: -1 }, { kilap: .42, genang: 1 });
  const isine = []; lama.traverse(o => o.isMesh && isine.push(o)); isine.forEach(o => {
    const nama = o.name;
    if (/^bangunan/.test(nama)) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, simpan = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, i + 1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, i + 2).applyMatrix4(o.matrixWorld); const x = (a.x + b.x + c.x) / 3, y = -(a.z + b.z + c.z) / 3; if (!kotak.some(q => x > q[0] && x < q[2] && y > q[1] && y < q[3]) && !BUWAK.some(q => Math.abs(q[0][0] - x) < 40 && Math.abs(q[0][1] - y) < 40 && njero(q, x + (q[0][0] - x) * .02, y + (q[0][1] - y) * .02))) simpan.push(i, i + 1, i + 2); }
      g.setIndex(simpan); o.geometry = g; const c1 = g.attributes.color_1; if (c1) g.setAttribute('color', c1); o.material = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#ffffff' }); omahAdoh(o.material, atlas); pecah(sc, o, 160); return;
    }
    let m;
    if (/^jalan/.test(nama)) { uvDunia(o, 6.5); m = bAspal; }
    else if (nama === 'tanah') { uvDunia(o, 7); m = bahanLemah(lm, { map: beton, color: '#a9a596' }, { kilap: .1, genang: .5 }); }
    else if (nama === 'air') m = bahanLemah(lm, { color: '#3d5a58' }, { kilap: 1, genang: 1 });
    else if (/^lahan/.test(nama)) { uvDunia(o, 5); m = bahanLemah(lm, { map: suket, color: '#a9c088', polygonOffset: true, polygonOffsetFactor: -.5 }, { kilap: .05, genang: .15 }); }
    else if (nama === 'marka') { o.visible = false; return; }
    else return;
    uvLemah(o.geometry, o.matrixWorld); o.material = m; if (/^jalan/.test(nama)) o.name = 'dalan';
  });
  // gedung anyar
  const peta = { atlas, genteng, warna: null }, bahan = {}, pohon = [];
  ka.scene.updateMatrixWorld(true);
  ka.scene.traverse(o => {
    if (!o.isMesh) return; const n = o.material.name;
    if (n === 'daun') { let q = o; while (q && !/^pohon\d/.test(q.name)) q = q.parent; const g = o.geometry.clone(); rata(g, o.matrixWorld); pohon[+q.name[5]] = g; return; }
    o.material = bahan[n] ||= bahanPanggang({ map: peta[n], vertexColors: true, lightMap: lmKota, lightMapIntensity: Math.PI * 2.4, side: THREE.DoubleSide, color: n === 'genteng' ? '#d9c6bb' : '#ffffff' }, n === 'atlas' ? kaca : null);
  });
  // tanduran pot: ijo plastik dadi ijo godhong
  ka.scene.traverse(o => { const c = o.isMesh && o.material === bahan.warna && o.geometry.attributes.color; if (c) for (let i = 0; i < c.count; i++) { const a = c.getX(i), b = c.getY(i), d = c.getZ(i); if (b > a * 2 && b > d * 1.8) c.setXYZ(i, b * .52, b * .72, b * .20); } });
  const kg = ka.scene.getObjectByName('kota'); const lk = []; kg.traverse(o => o.isMesh && lk.push(o)); for (const o of lk) pecah(sc, o, 75);
  // ---------- wit
  const md = new THREE.MeshBasicMaterial({ map: rimbun, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, color: '#e9ecd2' }); md.alphaToCoverage = true;
  md.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uAngin: U.waktu, uTeles: U.teles, uBengi: U.bengi, uSorotT: U.sorotT, uSorotP: U.sorotP, uSenter: U.senter, uSenterK: U.senterK }); sh.vertexShader = 'uniform float uAngin; varying vec3 vWt; varying float vJr;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float goyang = smoothstep(2.0, 5.0, position.y); transformed.x += sin(uAngin * 1.6 + instanceMatrix[3].x + position.y) * 0.07 * goyang; transformed.z += cos(uAngin * 1.3 + instanceMatrix[3].z + position.x) * 0.06 * goyang; vWt = (instanceMatrix * vec4(transformed, 1.0)).xyz; vJr = distance(vWt, cameraPosition);`);
    sh.fragmentShader = 'uniform float uTeles, uBengi; varying vec3 vWt; varying float vJr;\n' + SOROT + sh.fragmentShader.replace('#include <map_fragment>', 'if (vJr < 3.2 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5) > (vJr - 1.6) / 1.6) discard;\nif (vMapUv.x < -1.5) { diffuseColor.a = 1.0; } else {\n#include <map_fragment>\n diffuseColor.rgb = diffuseColor.rgb * 1.45 + texture2D(map, vMapUv).rgb * vec3(.30, .36, .20); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.18)) * vec3(.90, 1.10, .62); }').replace('#include <opaque_fragment>', 'outgoingLight *= mix(vec3(1.0), vec3(.60, .70, .78), uTeles * (1.0 - uBengi)); outgoingLight = mix(outgoingLight, outgoingLight * (PETENG * 2.2 + sorot(vWt.xz) * 1.1 * exp(-max(vWt.y - 5.0, 0.0) * .22) + senter(vWt)), uBengi);\n#include <opaque_fragment>'); };
  pohon.forEach(kayu); pohon[2] = klapa(pohon[2]);
  const d = new THREE.Object3D(), tanam = (geo, daftar) => { if (!daftar.length || !geo) return; const G = new Map(); for (const w of daftar) { const q = Math.floor(w[0] / 90) + ',' + Math.floor(w[1] / 90); if (!G.has(q)) G.set(q, []); G.get(q).push(w); }
    for (const l of G.values()) { const im = new THREE.InstancedMesh(geo, md, l.length); l.forEach(([x, y, sk, a], i) => { d.position.copy(P(x, y)); d.scale.setScalar(sk); d.rotation.set(0, a, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.computeBoundingSphere(); im.userData.wit = true; sc.add(im); catetBagean(im); } };
  const jauh = isi.pohon.filter(([x, y]) => { const q = Math.hypot(x - bake.pusat[0], y - bake.pusat[1]); return q > 235; }).filter(([x, y]) => jarakDalan(x, y) > 1.1 && !ingUmum(x, y, 1) && ![[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(q => dalamGedung(x + q[0], -(y + q[1])))).map(([x, y], i) => [x, y, .9, i, i % 2]);
  for (const j of isi.jalan) { if (j.w < 10 || (!j.dawa && !/trunk|primary/.test(j.k))) continue; let s0 = 9, n = 0; for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (; s0 < l; s0 += 19) { n++; for (const s of [1, -1]) { const o = j.w / 2 + 3.6, x = a[0] + ux * s0 - uy * s * o, y = a[1] + uy * s0 + ux * s * o; if (Math.hypot(x + 28, y) < 262 || jarakDalan(x, y) < 3 || ingUmum(x, y, 4) || [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(q => dalamGedung(x + q[0], -(y + q[1])))) continue; jauh.push([x, y, .92 + (n % 5) * .05, n * 1.7 + s, n % 3 === 1 ? (n % 2) : 2]); } } s0 -= l; } }
  for (const t of [0, 1, 2]) tanam(pohon[t], bake.wit.concat(jauh).filter(w => w[4] === t));
  for (const w of bake.wit.concat(jauh)) TEMBOK.push([w[0], w[1], .28]);
  gaweDawa(sc, { atlas, kaca, genteng, suket, lm, pecah, batas: isi.batas }); gaweUmum(sc, { atlas, kaca, genteng, lm, paving, aspal, pecah, TEMBOK }); gaweRel(sc, isi.rel, lm, pecah); gaweViaduk(sc, pecah); if (bake.relief) { const l = bake.relief.map(([x, y, a, w], i) => { const g = new THREE.PlaneGeometry(w, 2.3), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (i % 2 + u.getX(k)) / 2, 1 - ((i >> 1) % 2 + 1 - u.getY(k)) / 2); g.rotateY(a); return g.translate(x, 1.85, -y); }); rfTx.wrapS = rfTx.wrapT = THREE.ClampToEdgeWrapping; rfTx.flipY = true; const o = new THREE.Mesh(mergeGeometries(l), new THREE.MeshLambertMaterial({ map: rfTx })); sc.add(o); catetBagean(o); } aspalDawa(sc, bAspal); trotoar(sc, lm, trot); marka(sc, lm); cagak(sc); baliho(sc, iklan); { mnTx.flipY = false; const o = mn.scene.getObjectByProperty('isMesh', true); o.material = bahanPanggang({ map: mnTx, color: new THREE.Color(1.5, 1.5, 1.5), side: THREE.DoubleSide }); o.castShadow = true; SOROTAN.push(o.material); mn.scene.position.copy(P(-28, 0, .1)); sc.add(mn.scene); } { sbTx.flipY = false; const o = sb.scene.getObjectByProperty('isMesh', true); o.material = bahanPanggang({ map: sbTx, color: new THREE.Color(1.5, 1.5, 1.5), side: THREE.DoubleSide }); o.castShadow = true; SOROTAN.push(o.material); sb.scene.position.copy(P(...SUROBOYO, .1)); sb.scene.rotation.y = 1.0; sc.add(sb.scene); catetBagean(o); TEMBOK.push([...SUROBOYO, 4.6]); } alunalun(sc, lm, paving, wk, wkTx);
  return { lm, aspal };
}
const rata = (g, m) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(a, i * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); };
// batang (UV 0,0 kabeh) diwenehi tandha uv.x = -2 ben ora njupuk tekstur godhong
function kayu(g) { const u = g.attributes.uv, a = new Float32Array(u.count * 2), ix = g.index.array; for (let i = 0; i < u.count; i++) { a[i * 2] = u.getX(i); a[i * 2 + 1] = u.getY(i); } for (let i = 0; i < ix.length; i += 3) { const [q, w, e] = [ix[i], ix[i + 1], ix[i + 2]]; if (Math.abs(a[q * 2] - a[w * 2]) + Math.abs(a[q * 2 + 1] - a[w * 2 + 1]) + Math.abs(a[e * 2] - a[w * 2]) + Math.abs(a[e * 2 + 1] - a[w * 2 + 1]) < .002) for (const v of [q, w, e]) a[v * 2] = -2; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
// wit klapa: batang saka model, blarak digawe ing kene (godhong cilik-cilik segitelu)
function klapa(g) {
  const p = g.attributes.position, c = g.attributes.color, u = g.attributes.uv, ix = g.index.array, P0 = [], C0 = [], pk = new THREE.Vector3(0, -9, 0); let n = 0, my = -9;
  for (let i = 0; i < ix.length; i += 3) if (u.getX(ix[i]) < -1.5 && u.getX(ix[i + 1]) < -1.5) for (let k = 0; k < 3; k++) { const v = ix[i + k]; P0.push(p.getX(v), p.getY(v), p.getZ(v)); C0.push(c.getX(v), c.getY(v), c.getZ(v)); my = Math.max(my, p.getY(v)); }
  pk.set(0, my, 0); for (let i = 0; i < P0.length; i += 3) if (P0[i + 1] > my - .35) { pk.x += P0[i]; pk.z += P0[i + 2]; n++; } pk.x /= n; pk.z /= n;
  for (let f = 0; f < 15; f++) { const a = f * 2.4, naik = .95 - (f / 15) * 1.25, L = 2.5 + (f * 7 % 5) * .12, ux = Math.cos(a), uz = Math.sin(a), T = t => [pk.x + ux * L * t * Math.cos(naik * (1 - t * .5)), my + Math.sin(naik) * L * t - 1.9 * t * t, pk.z + uz * L * t * Math.cos(naik * (1 - t * .5))], N = 12;
    for (let i = 0; i < N; i++) { const t0 = .06 + i / N * .92, q = T(t0), w = T(Math.min(1, t0 + .10)), l = .72 * Math.sin(Math.PI * Math.pow(t0, .6)) + .12; for (const s of [1, -1]) { const e = [q[0] - uz * l * s + ux * l * .55, q[1] - l * .42, q[2] + ux * l * s + uz * l * .55]; P0.push(...q, ...w, ...e); const k = .55 + .45 * (1 - f / 15) + (s > 0 ? .10 : -.06); C0.push(.10 * k, .15 * k, .035 * k, .13 * k, .19 * k, .045 * k, .21 * k, .27 * k, .08 * k); } } }
  const h = new THREE.BufferGeometry(), m = P0.length / 3; h.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(C0, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(m * 2).fill(-2), 2)); return h;
}
// mesh gedhe dipecah per petak ben sing ora ketok ora digambar
const LAMPU_BUNDER = Array.from({ length: 12 }, (_, i) => { const a = (15 + i * 30) * Math.PI / 180; return [-28 + Math.cos(a) * 16.51, Math.sin(a) * 16.51]; });
export function pecah(sc, o, uk) {
  o.updateMatrixWorld(true); const g = o.geometry, p = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.count, G = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) { const a = ix ? ix[i] : i, b = ix ? ix[i + 1] : i + 1, c = ix ? ix[i + 2] : i + 2; v.fromBufferAttribute(p, a).applyMatrix4(o.matrixWorld); if (Math.abs(v.x + 28) < 7.3 && Math.abs(v.z) < 7.3 && Math.hypot(v.x + 28, v.z) < 7.3 && v.y > .13) continue;   // monumen lawas diganti model anyar
    { const e = Math.hypot(v.x + 28, v.z); if (v.y > .1 && e > 15.7 && e < 17.4 && LAMPU_BUNDER.some(q => Math.hypot(q[0] - v.x, q[1] + v.z) < .5)) continue; }   // lampu polos lawas diganti sing ukir
    const k = Math.floor(v.x / uk) + ',' + Math.floor(v.z / uk); let l = G.get(k); if (!l) G.set(k, l = []); l.push(a, b, c); }
  for (const l of G.values()) { const h = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) h.setAttribute(k, a); h.setIndex(l); const b = new THREE.Box3(); for (let i = 0; i < l.length; i++) b.expandByPoint(v.fromBufferAttribute(p, l[i])); h.boundingBox = b; h.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(h, o.material); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.matrixWorld.copy(o.matrixWorld); m.matrixWorldNeedsUpdate = false; m.name = o.name; m.renderOrder = o.renderOrder; sc.add(m); if (l.length < 1e7) catetBagean(m); }
  o.removeFromParent();
}
class Tumpuk { constructor() { this.p = []; this.u = []; } kotak(a, b, c, d, h, uv) { for (const q of [a, b, c, a, c, d]) this.p.push(q[0], h, -q[1]); const t = uv || [a, b, c, d].map(q => [q[0] / 5, q[1] / 5]); for (const i of [0, 1, 2, 0, 2, 3]) this.u.push(...t[i]); }
  tegak(a, b, h0, h1, u0, u1) { for (const [q, h] of [[a, h0], [b, h0], [b, h1], [a, h0], [b, h1], [a, h1]]) this.p.push(q[0], h, -q[1]); for (const e of [[u0, 0], [u1, 0], [u1, 1], [u0, 0], [u1, 1], [u0, 1]]) this.u.push(...e); }
  mesh(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); uvLemah(g); return new THREE.Mesh(g, m); } }

// ---------- trotoar, kanstin ireng-putih, ubin kuning penuntun, bolard
function trotoar(sc, lm, trot) {
  const T = new Tumpuk(), K = new Tumpuk(), TA = new Tumpuk(), KA = new Tumpuk(), kan = [[], []], bol = [];
  isi.jalan.forEach((j, idj) => { if (j.w < 5.5) return; let jl = 0; for (let i = 1; i < j.p.length; i++) {
    const a = j.p[i - 1], b = j.p[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1) continue; if (Math.hypot(a[0] + 28, a[1]) > 330) { trotoarAdoh(TA, KA, j, a, b, l); continue; }
    const ux = dx / l, uy = dy / l, nx = -uy, ny = ux, n = Math.ceil(l / 1.2), p = l / n;
    for (const sisi of [1, -1]) for (let q = 0; q < n; q++) {
      const s0 = q * p, s1 = s0 + p, di = (s, o) => [a[0] + ux * s + nx * o * sisi, a[1] + uy * s + ny * o * sisi], tg = di(s0 + p / 2, j.w / 2 + 1.1); if (jarakDalan(...tg) < .95) continue;
      const lb = 2.9, z = [di(s0, j.w / 2 + .25), di(s1, j.w / 2 + .25), di(s1, j.w / 2 + lb), di(s0, j.w / 2 + lb)], v = sisi > 0 ? z : [z[1], z[0], z[3], z[2]];
      T.kotak(...v, .16, v.map(e => [e[0] / 1.6, e[1] / 1.6]));
      if (j.w >= 8) { const e = [di(s0, j.w / 2 + 2.2), di(s1, j.w / 2 + 2.2), di(s1, j.w / 2 + 2.5), di(s0, j.w / 2 + 2.5)]; K.kotak(...(sisi > 0 ? e : [e[1], e[0], e[3], e[2]]), .168); if ((q + 3) % 5 === 0) bol.push(di(s0, j.w / 2 + .55)); }
      kan[q % 2].push([...di(s0 + p / 2, j.w / 2 + .12), Math.atan2(uy, ux), p]);
    } } });
  sc.add(T.mesh(bahanLemah(lm, { map: trot, color: new THREE.Color(1.75, 1.7, 1.72) }, { kilap: .25, genang: .6 }))); sc.add(K.mesh(bahanLemah(lm, { color: '#c99a2e', polygonOffset: true, polygonOffsetFactor: -1 }, { kilap: .2, genang: .3 })));
  pecah(sc, TA.mesh(bahanLemah(lm, { map: trot, color: new THREE.Color(1.75, 1.7, 1.72), side: THREE.DoubleSide }, { kilap: .25, genang: .6 })), 160);
  { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const g = c.getContext('2d'); g.fillStyle = '#c9c4b6'; g.fillRect(0, 0, 64, 8); g.fillStyle = '#1d1e20'; g.fillRect(32, 0, 32, 8); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; pecah(sc, KA.mesh(bahanLemah(lm, { map: t, side: THREE.DoubleSide }, { kilap: .2, genang: .3 })), 160); }
  const d = new THREE.Object3D(), kb = (() => { const g = new THREE.BoxGeometry(1, .24, .22), a = [...g.index.array]; g.setIndex([...a.slice(12, 18), ...a.slice(24)]); return g; })(), im = (geo, m, l, f) => { const G = new Map(); for (const e of l) { const k = Math.floor(e[0] / 110) + ',' + Math.floor(e[1] / 110); if (!G.has(k)) G.set(k, []); G.get(k).push(e); } for (const b of G.values()) { const o = new THREE.InstancedMesh(geo, m, b.length); b.forEach((e, i) => { d.rotation.set(0, 0, 0); d.scale.setScalar(1); f(e); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); sc.add(o); catetBagean(o).userData.cilik = true; } };
  ['#c9c4b6', '#1d1e20'].forEach((w, n) => { const g = kb.clone(); im(g, bahanTiang(w), kan[n], ([x, y, a, p]) => { d.position.copy(P(x, y, .12)); d.rotation.y = a; d.scale.set(p, 1, 1); }); });
  // bolard ireng-kuning
  const bg = new THREE.CylinderGeometry(.075, .085, .8, 7); bg.translate(0, .55, 0); const sb = new THREE.CylinderGeometry(.079, .079, .16, 7, 1, true); sb.translate(0, .78, 0);
  const cedhak = bol.filter(([x, y]) => Math.hypot(x + 28, y) < 260); im(bg, bahanTiang('#22252a'), cedhak, ([x, y]) => d.position.copy(P(x, y))); im(sb, bahanTiang('#d9a520'), cedhak, ([x, y]) => d.position.copy(P(x, y)));
}
// trotoar + kanstin versi entheng kanggo sanjabane kutha tengah
function trotoarAdoh(T, K, j, a, b, l) {
  const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n = Math.ceil(l / 5), p = l / n, lb = j.w >= 8 ? 2.9 : 1.7;
  for (const s of [1, -1]) for (let q = 0; q < n; q++) { const s0 = q * p, s1 = s0 + p, di = (t, o) => [a[0] + ux * t - uy * o * s, a[1] + uy * t + ux * o * s]; if ([0.1, .5, .9].some(t => jarakDalan(...di(s0 + p * t, j.w / 2 + 1.1)) < .9)) continue;
    const z = [di(s0, j.w / 2 + .22), di(s1, j.w / 2 + .22), di(s1, j.w / 2 + lb), di(s0, j.w / 2 + lb)]; T.kotak(...z, .16, z.map(e => [e[0] / 1.6, e[1] / 1.6])); const k0 = di(s0, j.w / 2), k1 = di(s1, j.w / 2), u0 = s0 / 2.4, u1 = s1 / 2.4; K.kotak(k0, k1, z[1], z[0], .24, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]); K.tegak(k0, k1, .05, .24, u0, u1); T.tegak(z[3], z[2], 0, .16, u0, u1); }
}
// aspal dalan raya anyar: pita mulus, sambungane dimiter
function aspalDawa(sc, m) {
  const p = [], uv = []; for (const j of isi.jalan) { if (!j.dawa) continue; const l = [], r = [], n = j.p.length; for (let i = 0; i < n; i++) { const a = j.p[Math.max(0, i - 1)], c = j.p[Math.min(n - 1, i + 1)], q = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / q, ny = (c[0] - a[0]) / q, w = j.w / 2 + .15; l.push([j.p[i][0] + nx * w, j.p[i][1] + ny * w]); r.push([j.p[i][0] - nx * w, j.p[i][1] - ny * w]); }
    for (let i = 1; i < n; i++) for (const q of [r[i - 1], r[i], l[i], r[i - 1], l[i], l[i - 1]]) { p.push(q[0], .078, -q[1]); uv.push(q[0] / 6.5, -q[1] / 6.5); }
    for (const q of [j.p[0], j.p[n - 1]]) for (let i = 0; i < 16; i++) { const f = k => [q[0] + Math.cos(k * Math.PI / 8) * j.w / 2, q[1] + Math.sin(k * Math.PI / 8) * j.w / 2]; for (const e of [q, f(i), f(i + 1)]) { p.push(e[0], .074, -e[1]); uv.push(e[0] / 6.5, -e[1] / 6.5); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); uvLemah(g); const o = new THREE.Mesh(g, m); o.name = 'dalan'; pecah(sc, o, 200);
}
const bTiang = {}; export const bahanTiang = w => bTiang[w] ||= new THREE.MeshLambertMaterial({ color: w });

// ---------- marka dalan: garis putus, garis pinggir, panah, zebra, garis mandheg
export const SIMPANG = [];   // [{x, y, r}] lampu abang
function marka(sc, lm) {
  const M = new Tumpuk(), garis = (a, u, n, s0, s1, o, w) => { const f = (s, q) => [a[0] + u[0] * s + n[0] * q, a[1] + u[1] * s + n[1] * q]; M.kotak(f(s0, o - w / 2), f(s1, o - w / 2), f(s1, o + w / 2), f(s0, o + w / 2), .1); };
  isi.jalan.forEach((j, idj) => { if (j.w < 5.5) return; let jl = 0; const satu = siji(j);
    for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) { jl += l; continue; } const adoh = Math.hypot(a[0] + 28, a[1]) > 420, lk = adoh ? 9 : 3; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-u[1], u[0]];
      const jalur = j.loro && j.w >= 12 ? [-j.w / 4, j.w / 4] : satu ? (j.w >= 11 ? [-j.w / 6, j.w / 6] : [0]) : [0];
      if (j.loro && j.w >= 12) for (const o of [-.17, .17]) for (let s = 0; s < l; s += 9) { const s1 = Math.min(l, s + 9), m = (s + s1) / 2; if (jarakDalan(a[0] + u[0] * m, a[1] + u[1] * m, idj) > .3) garis(a, u, n, s, s1, o, .13); }
      for (let s = -(jl % 6); s < l; s += 6) for (const o of jalur) { const s0 = Math.max(0, s), s1 = Math.min(l, s + 2.8); if (s1 - s0 < .4) continue; const m = (s0 + s1) / 2, x = a[0] + u[0] * m + n[0] * o, y = a[1] + u[1] * m + n[1] * o; if (jarakDalan(x, y, idj) < .3 || SIMPANG.some(q => Math.hypot(x - q.x, y - q.y) < q.r)) continue; garis(a, u, n, s0, s1, o, .13); }
      if (j.w >= 8) for (const o of [-j.w / 2 + .4, j.w / 2 - .4]) for (let s = 0; s < l; s += lk) { const s1 = Math.min(l, s + lk), x = a[0] + u[0] * (s + s1) / 2 + n[0] * o, y = a[1] + u[1] * (s + s1) / 2 + n[1] * o; if (jarakDalan(x, y, idj) < .25) continue; garis(a, u, n, s, s1, o, .12); }
      jl += l; } });
  // garis mandheg + zebra + panah saben simpang lampu
  for (const q of SIMPANG) for (const m of q.mlebu) { const { x, y, a, w } = m, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], o = [x, y]; garis(o, u, n, -.2, .25, 0, w - .8); for (let k = -w / 2 + .8; k < w / 2 - .5; k += 1.05) garis(o, u, n, 1.4, 4.2, k, .55);
    for (const k of w >= 11 ? [-w / 3, 0, w / 3] : [0]) { garis(o, u, n, -9, -6.2, k, .16); const f = (s, t) => [x + u[0] * s + n[0] * (k + t), y + u[1] * s + n[1] * (k + t)]; M.kotak(f(-6.3, -.5), f(-4.8, 0), f(-4.8, 0), f(-6.3, .5), .1); } }
  const m = M.mesh(bahanLemah(lm, { color: '#fffdf4', transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, { kilap: .3, genang: 1, aus: 1 })); m.material.color.setRGB(.56, .56, .54); m.renderOrder = 1; pecah(sc, m, 160);
}
// dalan siji arah: protokol, utawa ana kembarane sing jejer lan walik arah
const arahJ = j => { const a = j.p[0], b = j.p[j.p.length - 1]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
export function siji(j) { if (j.loro) return false; if (j._s !== undefined) return j._s; if (j.w >= 11) return j._s = true; if (j.w < 8) return j._s = false; const m = j.p[j.p.length >> 1], a = arahJ(j); return j._s = isi.jalan.some(q => q !== j && q.n === j.n && q.w === j.w && Math.cos(arahJ(q) - a) < -.8 && q.p.some((p, i) => i && keRuas(m[0], m[1], { a: q.p[i - 1], b: p }) < 18)); }

// ---------- cagak listrik + kabel, lampu dalan
function cagak(sc) {
  const d = new THREE.Object3D(), im = (geo, m, l, f) => { const o = new THREE.InstancedMesh(geo, m, l.length); l.forEach((e, i) => { d.rotation.set(0, 0, 0); f(e); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.computeBoundingSphere(); sc.add(o); return o; };
  const gab = l => { const p = [], n = []; for (let g of l) { g = g.toNonIndexed(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };
  const kot = (w, h, t, x, y, z) => new THREE.BoxGeometry(w, h, t).translate(x, y, z), sil = (a, b, h, x, y, z, s = 8) => new THREE.CylinderGeometry(a, b, h, s).translate(x, y + h / 2, z);
  const C = bake.cagak || []; for (const [x, y] of C) TEMBOK.push([x, y, .15]);
  im(gab([sil(.10, .17, 9.6, 0, 0, 0), kot(.10, .10, 2.0, 0, 8.65, 0), kot(.10, .10, 1.5, 0, 7.75, 0), ...[-.9, -.45, .45, .9].map(z => sil(.04, .05, .18, 0, 8.7, z, 6)), kot(.45, .7, .4, .3, 6.2, 0)]), bahanTiang('#77736b'), C, ([x, y, a]) => { d.position.copy(P(x, y)); d.rotation.y = a; });
  const g = [], tamb = (p, q, sag) => { for (let i = 0; i < 9; i++) for (const t of [i / 9, (i + 1) / 9]) g.push(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - Math.sin(t * Math.PI) * sag, p[2] + (q[2] - p[2]) * t); };
  for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > 75 || l < 8 || Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0]) - a[2]) < .8) continue; for (const [z, h, s] of [[-.9, 8.85, .7], [-.45, 8.85, .75], [.45, 8.85, .7], [.9, 8.85, .72], [-.6, 7.9, .9], [.6, 7.9, 1.0], [0, 6.9, 1.2]]) { const f = c => [c[0] - Math.sin(c[2]) * -z, h, -(c[1] + Math.cos(c[2]) * -z)]; tamb(f(a), f(b), s * l / 35); } }
  const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(g, 3)); sc.add(new THREE.LineSegments(kg, new THREE.LineBasicMaterial({ color: '#17181b' })));
  // lampu dalan: data lawas digeser nang pinggir, dalan gedhe ditambahi ben padhang kabeh
  const Q = [], kis = new Map(), sela = (x, y, r) => { const a = Math.floor(x / 20), b = Math.floor(y / 20); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of kis.get((a + i) + ',' + (b + j)) || []) if (Math.hypot(q[0] - x, q[1] - y) < r) return false; return true; }, tambah = q => { Q.push(q); const k = Math.floor(q[0] / 20) + ',' + Math.floor(q[1] / 20); if (!kis.has(k)) kis.set(k, []); kis.get(k).push(q); };
  const arah = (x, y) => { let m = 1e9, r = 0; for (const s of ruasCedhak(x, y)) { const d = keRuas(x, y, s); if (d < m) { m = d; const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy || 1))); r = Math.atan2(s.a[1] + dy * t - y, s.a[0] + dx * t - x); } } return r; };
  for (const q of bake.lampu || []) tambah(q); for (const [x0, y0] of isi.lampu) { if (Math.hypot(x0 + 28, y0) <= 250) continue; const [x, y] = minggir(x0, y0, .55, 8); if (jarakDalan(x, y) < .4 || dalamGedung(x, -y) || !sela(x, y, 11)) continue; tambah([x, y, arah(x, y)]); }
  for (const j of isi.jalan) { if (j.w < 5.5) continue; const lang = j.w >= 12 ? 30 : j.w >= 8 ? 27 : 36; let s0 = 7, n = 0; for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (; s0 < l; s0 += lang) { n++; for (const s of j.loro && j.w >= 12 ? [1, -1] : [n % 2 ? 1 : -1]) { const o = j.w / 2 + .75, x = a[0] + ux * s0 - uy * s * o, y = a[1] + uy * s0 + ux * s * o; if (jarakDalan(x, y) < .5 || dalamGedung(x, -y) || !sela(x, y, 19)) continue; tambah([x, y, Math.atan2(-ux * s, uy * s)]); } } s0 -= l; } }
  const cil = Q.map(([x, y, a]) => [x, y, a]); for (const [x, y, a] of cil) { TEMBOK.push([x, y, .12]); const bx = x + Math.cos(a) * PUCUK.x, by = y + Math.sin(a) * PUCUK.x; SUMBER.push([bx, by, .92, .66, .36, 21]); halo(bx, PUCUK.y, by, '#c07a38', 4.6); }
  const gl = geoLampu(); bolam = new THREE.MeshBasicMaterial({ color: '#fff1cf' }); const GG = new Map(); for (const q of Q) { const k = Math.floor(q[0] / 160) + ',' + Math.floor(q[1] / 160); if (!GG.has(k)) GG.set(k, []); GG.get(k).push(q); }
  const pas = ([x, y, a]) => { d.position.copy(P(x, y)); d.rotation.y = a; }; for (const l of GG.values()) { catetBagean(im(gl.inti, gl.bahan, l, pas)); { const u = im(gl.ukir, gl.bahan, l, pas); u.userData.cilik = true; catetBagean(u); } const lp = im(gl.bolam, bolam, l, pas); lp.name = 'bolam'; catetBagean(lp); }
}

// papan baliho pinggir dalan: isine saka data/iklan.json (gampang diganti yen ana sing endorse)
export const IKLAN = [], LAYARE = [];
// gambar papan mung digawe yen pemain cedhak, dibuwak maneh yen wis adoh
let gaweL = false; export async function segerIklan(ax, ay) { if (gaweL) return; let m = 1e9, a = null; for (const o of LAYARE) { const d = Math.hypot(o.x - ax, o.y - ay); if (o.b && d > 420) { o.m.forEach(e => e.material = o.lw); o.b.map.dispose(); o.b.dispose(); o.b = null; } else if (!o.b && d < (R ? 170 : 300) && d < m) { m = d; a = o; } } if (!a) return; gaweL = true;
  try { const t = new THREE.CanvasTexture(cilikno(await gambarIklan(a.q))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANI; a.b = new THREE.MeshBasicMaterial({ map: t }); a.b.color.setScalar(.92); a.lw ||= a.m[0].material; a.m.forEach(e => e.material = a.b); } finally { gaweL = false; } }
export async function gambarIklan(q) {   // kanvas 1024x512
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 1024, 512); gr.addColorStop(0, q.bg[0]); gr.addColorStop(1, q.bg[1] || q.bg[0]); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  let gb = null; if (q.gambar) { gb = new Image(); gb.src = q.gambar; try { await gb.decode(); } catch { gb = null; } } if (gb && q.penuh) { const k = Math.max(1024 / gb.width, 512 / gb.height); g.drawImage(gb, 512 - gb.width * k / 2, 256 - gb.height * k / 2, gb.width * k, gb.height * k); return c; }
  g.save(); g.globalAlpha = .10; g.strokeStyle = q.fg; g.lineWidth = 5; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const x = i * 130 + (j % 2) * 65, y = j * 128; g.beginPath(); g.ellipse(x, y, 30, 60, 0, 0, 7); g.ellipse(x, y, 60, 30, 0, 0, 7); g.stroke(); } g.restore();
  const w = gb ? 590 : 924; if (gb) { const k = Math.min(400 / gb.width, 440 / gb.height); g.drawImage(gb, 800 - gb.width * k / 2, 262 - gb.height * k / 2, gb.width * k, gb.height * k); }
  g.textBaseline = 'middle'; g.textAlign = gb ? 'left' : 'center'; const X = gb ? 54 : 512, b = q.judul.split('\n'); let f = 150; const hr = () => g.font = `400 ${f}px Lilita, system-ui`; hr(); while (Math.max(...b.map(t => g.measureText(t).width)) > w || f * b.length > 270) { f -= 3; hr(); }
  g.fillStyle = q.fg; b.forEach((t, i) => g.fillText(t, X, 226 + (i - (b.length - 1) / 2) * f * 1.02)); g.font = '800 38px Jakarta, system-ui'; let s = 38; while (g.measureText(q.sub).width > w) g.font = `800 ${--s}px Jakarta, system-ui`; g.fillText(q.sub, X, 402);
  if (q.akun) { g.font = '800 34px Jakarta, system-ui'; const l = g.measureText(q.akun).width + 44, x = gb ? 54 : 512 - l / 2; g.fillStyle = q.fg; g.beginPath(); g.roundRect(x, 438, l, 52, 26); g.fill(); g.fillStyle = q.bg[0]; g.textAlign = 'left'; g.fillText(q.akun, x + 22, 465); }
  if (q.label) { g.font = '800 25px Jakarta, system-ui'; g.textAlign = 'left'; const l = g.measureText(q.label).width + 32; g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.roundRect(26, 24, l, 44, 10); g.fill(); g.fillStyle = '#fff'; g.fillText(q.label, 42, 47); } return c;
}
function baliho(sc, d) {
  const T = d.papan.filter(q => q.aktif !== false && (!q.nganti || q.nganti >= new Date().toISOString().slice(0, 10))), ana = [], hd = d.sela || 60;
  const calon = []; for (const j of isi.jalan) { if (j.w < 7) continue; for (let i = 1; i < j.p.length; i++) { const a = j.p[i - 1], b = j.p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 8) continue; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; for (let t = 4; t < l - 3; t += 7) for (const s of [1, -1]) { const x = a[0] + ux * t - uy * s * (j.w / 2 + 4.8), y = a[1] + uy * t + ux * s * (j.w / 2 + 4.8), r = Math.atan2(-ux * s, uy * s) + .35 * s, nx = Math.sin(r), ny = -Math.cos(r);
    if (Math.hypot(x + 28, y) > 235 || jarakDalan(x, y) < 3.6 || [[0, 0], [3.4, 0], [-3.4, 0], [0, 3.4], [0, -3.4]].some(q => dalamGedung(x + q[0], -(y + q[1])))) continue; let rg = 0; for (const w of bake.wit) for (const d of [0, 4, 8, 12, 16]) if (Math.hypot(w[0] - x - nx * d, w[1] - y - ny * d) < 5.2 - d * .06) rg += d ? 1 : 9; for (const d of [5, 9, 13, 17]) if (dalamGedung(x + nx * d, -(y + ny * d))) rg += 2; if (rg > 3) continue; calon.push([rg * 90 + Math.hypot(x + 28, y) + (dalanCedhak(x, y) ? 0 : 30), x, y, r]); } } }
  calon.sort((a, b) => a[0] - b[0]); for (const [, x, y, r] of calon) { if (ana.length >= T.length) break; if (!ana.some(q => Math.hypot(q[0] - x, q[1] - y) < hd)) ana.push([x, y, r]); }
  // sing paling cedhak alun-alun kanggo iklan urutan dhisik
  ana.sort((a, b) => Math.hypot(a[0] + 28, a[1]) - Math.hypot(b[0] + 28, b[1])); const wsi = bahanTiang('#43494d'), pg = bahanTiang('#24282c'), lp = new THREE.MeshBasicMaterial({ color: '#fff1cf' });
  const gb = new Map([[wsi, []], [pg, []], [lp, []]]);
  T.forEach((q, i) => { if (!ana[i]) return; const [x, y, a] = ana[i], g = new THREE.Group(); IKLAN.push({ x, y, a, q });
    for (const s of [-1, 1]) g.add(boks(.24, 7.6, .24, wsi, s * 2.4, 0, -.3)); g.add(boks(7.5, 4.0, .16, pg, 0, 4.0, -.09), boks(7.6, .08, .75, wsi, 0, 3.85, .32)); for (let k = -3.6; k <= 3.7; k += .9) g.add(boks(.03, .55, .03, wsi, k, 3.9, .66)); g.add(boks(7.3, .03, .03, wsi, 0, 4.44, .66)); for (const k of [-2.4, 0, 2.4]) g.add(boks(.05, .05, .9, wsi, k, 8.1, .3), boks(.5, .1, .2, lp, k, 8.02, .72));
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.6), new THREE.MeshBasicMaterial({ color: '#d9d4c8' })); m.position.set(0, 6.0, s > 0 ? .0 : -.18); if (s < 0) m.rotation.y = Math.PI; g.add(m); (IKLAN[IKLAN.length - 1].m ||= []).push(m); }
    g.position.copy(P(x, y)); g.rotation.y = a; sc.add(g); g.updateMatrixWorld(true); for (const c of [...g.children]) { const l = gb.get(c.material); if (l) { l.push(c.geometry.applyMatrix4(c.matrixWorld)); c.removeFromParent(); } else catetBagean(c); } for (const s of [-1, 1]) TEMBOK.push([x + Math.cos(a) * 2.4 * s, y + Math.sin(a) * 2.4 * s, .2]); });
  for (const [m, l] of gb) if (l.length) { const o = new THREE.Mesh(mergeGeometries(l), m); o.castShadow = m !== lp; sc.add(o); }
  (document.fonts?.load('400 40px Lilita') || Promise.resolve()).catch(() => {}).then(async () => { for (const o of IKLAN) if (o.m && !o.dhewe) LAYARE.push(o); });
}

// ---------- alun-alun, warkop
export function teks(t, bg, fg, w, h) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(9, 9, c.width - 18, c.height - 18); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const b = t.split('\n'); let f = c.height / b.length * .62; const hr = () => g.font = `800 ${f}px Jakarta, system-ui`; hr(); while (Math.max(...b.map(s => g.measureText(s).width)) > 465) { f -= 2; hr(); } b.forEach((s, i) => g.fillText(s, 256, c.height * (i + .5) / b.length)); const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace; tt.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: tt }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), q = new THREE.Mesh(o.geometry, m); q.rotation.y = Math.PI; q.position.z = -.012; o.add(q); return o; }
const boks = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = true; return o; };
function alunalun(sc, lm, paving, wk, wkTx) {
  const datar = (geo, warna, x, y, h, rz = 0) => { const m = new THREE.Mesh(geo, null); m.rotation.set(-Math.PI / 2, 0, rz); m.position.copy(P(x, y, h)); m.updateMatrixWorld(); uvLemah(geo, m.matrixWorld); const p = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); uv.setXY(i, v.x / 3.2, -v.z / 3.2); } m.material = bahanLemah(lm, { map: paving, color: warna }, { kilap: .3, genang: .8 }); sc.add(m); };
  datar(new THREE.CircleGeometry(17.5, 64), '#d9cdb8', -28, 0, .11); datar(new THREE.RingGeometry(14.6, 15.8, 64), '#a5523a', -28, 0, .12); datar(new THREE.RingGeometry(9, 9.5, 48), '#8f8270', -28, 0, .12);
  const jalur = (lx, ly, w, d, c, h) => datar(new THREE.PlaneGeometry(w, d, 8, 8), c, ...lok(lx, ly), h, SUD);
  jalur(0, -38, 6, 46, '#cfc0a8', .085); jalur(0, 20, 6, 8, '#cfc0a8', .09); jalur(-3, -76, 7, 30, '#cfc0a8', .09); jalur(-14, -27, 24, 3.4, '#cfc0a8', .09); datar(new THREE.CircleGeometry(7.4, 48), '#d9cdb8', ...SUROBOYO, .105); jalur(0, 0, 112, 5, '#cfc0a8', .095); jalur(0, -57, 112, 9, '#b9aa92', .1);
  TEMBOK.push([-28, 0, 6.3]);
  for (let i = 0; i < 14; i++) { const [x, y] = lok(-52 + i * 7.2, -58); if (jarakDalan(x, y) > 2.5 && Math.abs(-52 + i * 7.2) > 7 && Math.hypot(x + 60, y + 58) > 8.5) TEMBOK.push([x, y, 1.4]); }
  for (let i = 0; i < 8; i++) { const [x, y] = lok(53, -36 + i * 8); if (jarakDalan(x, y) > 2.5) TEMBOK.push([x, y, 1.4]); }
  { const o = wk.scene.getObjectByProperty('isMesh', true); wkTx.flipY = false; o.material = bahanPanggang({ map: wkTx, color: new THREE.Color(1.5, 1.5, 1.5), side: THREE.DoubleSide }); o.castShadow = true; const g = new THREE.Group(); g.position.copy(P(-60, -60, .06)); g.rotation.y = Math.PI; g.add(wk.scene); sc.add(g); TEMBOK.push([-60, -60.3, 2], [-58.4, -60.3, 1.4], [-61.6, -60.3, 1.4]); }
  { const L = []; for (const [a, b] of [[-5, -20], [5, -20], [-5, -34], [5, -34], [-5, -48], [5, -48], [-5, 20], [5, 20], [-5, 34], [5, 34], [-5, 47], [5, 47], [-22, 4], [-36, -4], [-50, 4], [22, -4], [36, 4], [50, -4], [-18, 0], [18, 0], [-30, 30], [30, 30], [-30, -30], [30, -30], [-48, 46], [46, 46], [-46, -46], [46, -44]]) { const [x, y] = lok(a, b); if (jarakDalan(x, y) > 1.5 && !dalamGedung(x, -y) && !TEMBOK.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + .6)) L.push([x, y]); } L.push(...LAMPU_BUNDER);
    const d = new THREE.Object3D(), gt = geoLampuTaman(), t = new THREE.InstancedMesh(gt.cagak, gt.bahan, L.length), b = new THREE.InstancedMesh(gt.bolam, bolam, L.length); L.forEach(([x, y], i) => { d.position.copy(P(x, y)); d.updateMatrix(); t.setMatrixAt(i, d.matrix); b.setMatrixAt(i, d.matrix); TEMBOK.push([x, y, .12]); SUMBER.push([x, y, .80, .58, .34, 12]); halo(x, 3.05, y, '#b07434', 3); }); for (const o of [t, b]) { o.computeBoundingSphere(); sc.add(o); } }
  const pp = teks('Mau ada apa di sini?\nTulis di kolom komentar', '#12324a', '#ffd166', 6, 2); pp.position.copy(P(-50, -42, 2.5)); pp.rotation.y = .4; sc.add(pp); for (const s of [-2.6, 2.6]) sc.add(boks(.12, 1.6, .12, bahanTiang('#444444'), -50 + s * Math.cos(.4), 0, 42 - s * Math.sin(.4)));
}
