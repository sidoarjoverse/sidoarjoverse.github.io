// Avatar: Cak Suro + 6 warga. Balung kabeh Rocketbox padha, dadi gerakane kanggo bareng.
import * as THREE from 'three';
import { clone as cloneSkin } from 'three/addons/utils/SkeletonUtils.js';
import { posePenumpak, gaweHelm } from './wong.js';
import { pasangCoba, ANI } from './mutu.js';

export const AVATAR = [
  { id: 'suro', n: 'Cak Suro', k: 'Arek asli Suroboyo', tetep: true },
  { id: 'sari', n: 'Sari', k: 'Pegawai kantor di Tunjungan', cewek: true, L: .616, w: ['asli', '#e7b7b7', '#9cc3c9', '#e6d3a3', '#b9a5d0', '#d9dee2'] },
  { id: 'nabila', n: 'Nabila', k: 'Mahasiswi dari Keputih', cewek: true, L: .284, Ls: .856, kr: '#efe3c8', w: ['asli', '#5b2333', '#27435f', '#3f5d3a', '#6a4a7c', '#2c2f36'] },
  { id: 'rio', n: 'Rio', k: 'Kurir paling ngebut se-Wonokromo', L: .153, w: ['asli', '#a52a2a', '#1f6f64', '#d07a1e', '#5a3d8a', '#23272c'] },
  { id: 'amin', n: 'Cak Amin', k: 'Takmir masjid, juragan sarung', L: .77, w: ['asli', '#f4f1e8', '#bcd3c4', '#c9d6e8', '#d8cbb0', '#8c9aa5'] },
  { id: 'tia', n: 'Tia', k: 'Penari dari Ketabang', cewek: true, L: .284, w: ['asli', '#b3345a', '#1f7a84', '#d38a1c', '#3f5fa8', '#40704a'] },
  { id: 'arif', n: 'Arif', k: 'Tukang foto keliling', L: .553, w: ['asli', '#e9e4d6', '#7fa68b', '#d8a08a', '#6f8fb8', '#55585e'] }];
export const avatarNe = id => AVATAR.find(a => a.id === id) || AVATAR[0];
export const EMOTE = [['nglambai', 'Lambai', '👋'], ['joget', 'Joget', '🕺'], ['sorak', 'Sorak', '🙌'], ['foto', 'Foto', '📸']];

const saring = (c, k) => { const q = c.clone(); q.tracks = q.tracks.filter(t => /quaternion$/.test(t.name) || /(Bip01|Bip01_Pelvis)\.position$/.test(t.name)); if (k && k !== 1) q.tracks.forEach(t => { if (/^Bip01\.position$|\.Bip01\.position$/.test(t.name)) { t.values = t.values.slice(); for (let i = 1; i < t.values.length; i += 3) t.values[i] *= k; } }); return q; };
let gerak = null; const simpen = new Map();
// klambi: warna = padhang asli * warna pilihan (topeng ana ing alpha tekstur)
function bahan(map, seragam, rambut) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: rambut ? .62 : .8, metalness: 0, envMapIntensity: .55 });
  if (rambut) { m.alphaTest = .38; m.side = THREE.DoubleSide; m.alphaToCoverage = true; m.shadowSide = THREE.DoubleSide; return m; }
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, seragam); sh.fragmentShader = 'uniform vec3 uKlambi; uniform float uL;\n' + sh.fragmentShader.replace('#include <map_fragment>', `vec4 tk = texture2D(map, vMapUv); diffuseColor.rgb *= tk.rgb;
    if (uL > 0.0) { float l = sqrt(max(dot(tk.rgb, vec3(.2126, .7152, .0722)), 0.0)) / uL, w = smoothstep(.35, .65, tk.a); diffuseColor.rgb = mix(diffuseColor.rgb, uKlambi * min(l * l, 2.2), w); }`); };
  return m;
}
export async function muatAvatar(L, id, orang) {
  if (simpen.has(id)) return simpen.get(id);
  const janji = (async () => {
    const a = avatarNe(id), B = 'data/avatar/' + id, TL = pasangCoba(new THREE.TextureLoader()), t = async n => { const x = await TL.loadAsync(`${B}_${n}.webp`); x.flipY = false; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = ANI; return x; };
    const punya = id !== 'rio' && id !== 'amin'; gerak ||= L.loadAsync('data/avatar/gerak.glb');
    const [g, ge, tw, ts, tr] = await Promise.all([L.loadAsync(B + '.glb'), gerak, t('awak'), t('sirah'), punya ? t('rambut') : null]);
    g.id = id; g.klambi = { uKlambi: { value: new THREE.Color() }, uL: { value: 0 } }; g.kerudung = { uKlambi: { value: new THREE.Color() }, uL: { value: 0 } };
    g.scene.traverse(m => { if (!m.isMesh) return; const n = m.material.name; m.material = n === 'rambut' && tr ? bahan(tr, null, true) : bahan(n === 'sirah' ? ts : tw, n === 'sirah' ? g.kerudung : g.klambi); m.material.name = n; if (n === 'rambut') g.rambut = (g.rambut || []).concat(m); });
    const s = orang[a.cewek ? 1 : 0], tg = a.cewek ? .923 / .895 : 1;
    g.animations = [...['diam', 'jalan', 'lari', 'duduk'].map(n => THREE.AnimationClip.findByName(s.animations, n)).filter(Boolean).map(c => saring(c, 1)), ...['nglambai', 'sorak', 'foto'].map(n => saring(THREE.AnimationClip.findByName(ge.animations, n), tg)), (() => { const c = saring(THREE.AnimationClip.findByName(ge.animations, a.cewek ? 'jogetW' : 'joget'), a.cewek ? 1 : 1); c.name = 'joget'; return c; })()];
    { const ono = new Set(); g.scene.traverse(o => ono.add(o.name)); for (const c of g.animations) c.tracks = c.tracks.filter(t => ono.has(t.name.split('.')[0])); } g.animations.push(posePenumpak(g)); g.langkah = { jalan: 1.32 * 1.233, lari: 3.09 * .767 }; g.helm = gaweHelm(g, '#efe5cf', '#8a3b22'); if (id === 'suro') gaweUdeng(g); return g;
  })();
  simpen.set(id, janji); janji.catch(() => simpen.delete(id)); return janji;
}
// udeng batik: lilitan kain + simpul, nempel ing balung sirah
function gaweUdeng(g) {
  g.scene.updateMatrixWorld(true); const h = g.scene.getObjectByName('Bip01_Head'), iv = h.matrixWorld.clone().invert(), v = new THREE.Vector3(), q = new THREE.Vector3(); let y1 = -9; const T = [];
  g.scene.traverse(m => { if (!m.isSkinnedMesh) return; m.skeleton.update(); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); T.push(v.x, v.y, v.z); y1 = Math.max(y1, v.y); } });
  const N = 40, A = [], yb = z => y1 - .098 + z * .16; let cz = 0, n = 0; for (let i = 0; i < T.length; i += 3) if (T[i + 1] > y1 - .13) { cz += T[i + 2]; n++; } cz /= n;
  const r = a => { const ux = Math.sin(a), uz = Math.cos(a); let m = .07; for (let i = 0; i < T.length; i += 3) { const z = T[i + 2] - cz; if (Math.abs(T[i + 1] - yb(z)) > .03) continue; const d = T[i] * ux + z * uz; if (d > m && Math.abs(T[i] * uz - z * ux) < .035) m = d; } return m + .007; }, rr = Array.from({ length: N }, (_, i) => r(i / N * Math.PI * 2)), hl = rr.map((_, i) => (rr[(i + N - 1) % N] + rr[i] * 2 + rr[(i + 1) % N]) / 4);
  const pr = [[-.027, -.004], [-.030, .004], [-.012, .010], [.008, .010], [.026, .006], [.034, -.004], [.030, -.016]], ps = [], uv = [], ix = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, e = hl[i % N], ux = Math.sin(a), uz = Math.cos(a), pc = Math.exp(-Math.pow(Math.atan2(ux, uz) / .30, 2)) * .030; pr.forEach(([y, o], j) => { const k = e + o, z = uz * k; ps.push(ux * k, yb(z) + y + (j > 2 ? pc * (j - 2) / 4 : 0), cz + z); uv.push(i / N * 6, j / (pr.length - 1)); }); } const J = pr.length; for (let i = 0; i < N; i++) for (let j = 0; j < J - 1; j++) ix.push(i * J + j, (i + 1) * J + j, (i + 1) * J + j + 1, i * J + j, (i + 1) * J + j + 1, i * J + j + 1);
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(ix); b.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#6d1f1a'; k.fillRect(0, 0, 256, 128); k.strokeStyle = '#e6bd6a'; k.fillStyle = '#e6bd6a'; k.lineWidth = 4; k.fillRect(0, 4, 256, 7); k.fillRect(0, 117, 256, 7); for (const x of [0, 128, 256]) { k.beginPath(); k.ellipse(x, 64, 46, 34, 0, 0, 7); k.stroke(); k.beginPath(); k.ellipse(x, 64, 20, 14, 0, 0, 7); k.fill(); } for (const x of [64, 192]) for (const y of [34, 64, 94]) { k.beginPath(); k.arc(x, y, 6, 0, 7); k.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .8, side: THREE.DoubleSide }); const grp = new THREE.Group(); grp.name = 'udeng';
  const zm = cz - hl[N / 2], sp = [[0, 0, 0, .026], [.034, .012, -.014, .019], [-.034, .012, -.014, .019], [.026, -.045, -.022, .015], [-.030, -.050, -.022, .015]].map(([x, y, z, u], i) => { const s = new THREE.SphereGeometry(u, 10, 8); s.scale(i ? 1.25 : 1, i > 2 ? 2.1 : .8, .6); return s.translate(x, yb(zm - cz) + y, zm - .016 + z); }); for (const s of [b, ...sp]) { const o = new THREE.Mesh(s.applyMatrix4(iv), m); o.castShadow = true; grp.add(o); } h.add(grp); g.udeng = grp; void q;
}
export function warnaiAvatar(g, w) {
  if (!g.klambi) return; const a = avatarNe(g.id), k = g.klambi; if (!w || w === 'asli') { k.uL.value = 0; g.kerudung.uL.value = 0; return; }
  k.uKlambi.value.set(w); k.uL.value = Math.sqrt(linier(a.L)); g.kerudung.uL.value = 0;
}
const linier = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);

// avatar sing ora dianggo dibuwak saka memori (yen perlu maneh dijupuk saka cache HP)
export function resikAvatar(isihDianggo) { for (const [id, j] of simpen) { if (isihDianggo.has(id)) continue; simpen.delete(id); j.then(g => g.scene.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } })).catch(() => {}); } }
// salinan awak kanggo kanca (balung + warna dhewe)
export function klonAvatar(g, w) {
  const q = { id: g.id, animations: g.animations, langkah: g.langkah, scene: cloneSkin(g.scene) }; q.scene.position.set(0, 0, 0); if (g.klambi) { q.klambi = { uKlambi: { value: new THREE.Color() }, uL: { value: 0 } }; q.kerudung = { uKlambi: { value: new THREE.Color() }, uL: { value: 0 } }; }
  q.scene.traverse(o => { if (o.name === 'helm_av') { q.helm = o; o.visible = false; } if (!o.isMesh || !g.klambi) return; const n = o.material.name; if (n === 'rambut') { (q.rambut ||= []).push(o); o.visible = true; } else if (o.isSkinnedMesh) { o.material = bahan(o.material.map, n === 'sirah' ? q.kerudung : q.klambi); o.material.name = n; } }); warnaiAvatar(q, w); return q;
}
