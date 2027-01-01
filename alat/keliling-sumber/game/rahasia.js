// Spanduk matur nuwun @denypm.id + rahasia kota (easter egg). Ojok ditulis ing menu panggonane, mung petunjuk.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { P, TEMBOK, IKLAN, LAYARE } from './kutha.js';
import { bandeng, wr } from './plang.js';
import { R } from './mutu.js';

export const TT = 'https://www.tiktok.com/@denypm.id';
export const bukaTT = () => { const a = document.createElement('a'); a.href = TT; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); };
const SP = [-58.5, 1, -1.2], PATUNG = [-121, 172], bV = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
export const RAHASIA = [['udan', 'Ada yang senang kalau kamu loncat-loncat di dekatnya.'], ['salam', 'Sudah bilang terima kasih? Sapa yang memimpikan kota ini.'], ['patung', 'Ada yang berkilau di tempat yang jarang dilewati orang.']];
export const spanduk = [];
export function gaweSpanduk(sc) {
  const [x, y, a] = SP, g = new THREE.Group(), q = { id: 'denypm', judul: 'TERIMA KASIH,\n@DENYPM.ID', sub: 'Satu mimpi kecil, jadi kota untuk kita semua', akun: 'TikTok @denypm.id', bg: ['#0f5a41', '#08382a'], fg: '#ffd98a', label: 'DARI WARGA SIDOARJOVERSE', link: TT, langsung: true };
  const o = { x, y, a, q, m: [], dhewe: true }, k = [], t = (r, h, X, Y, w, s = 8) => k.push(wr(new THREE.CylinderGeometry(r, r, h, s).translate(X, Y + h / 2, 0), w));
  for (const s of [-1, 1]) { t(.09, 4.5, s * 2.85, 0, '#17382f'); t(.17, .3, s * 2.85, 0, '#17382f'); t(.13, .08, s * 2.85, 4.2, '#d6a53a'); k.push(wr(new THREE.SphereGeometry(.14, 8, 6).translate(s * 2.85, 4.6, 0), '#d6a53a')); }
  k.push(wr(new THREE.BoxGeometry(5.5, 2.78, .1).translate(0, 2.85, 0), '#d6a53a'), wr(new THREE.BoxGeometry(5.7, .09, .09).translate(0, 4.27, 0), '#17382f'), wr(bandeng(0, 4.62, .95), '#d6a53a'));
  const rk = new THREE.Mesh(mergeGeometries(k), bV); rk.castShadow = true; g.add(rk);
  for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.28, 2.64), new THREE.MeshBasicMaterial({ color: '#0f5a41' })); m.position.set(0, 2.85, .06 * s); if (s < 0) m.rotation.y = Math.PI; g.add(m); o.m.push(m); spanduk.push(m); }
  g.position.copy(P(x, y)); g.rotation.y = a; sc.add(g); IKLAN.push(o); LAYARE.push(o); for (const s of [-1, 1]) TEMBOK.push([x + Math.cos(a) * 2.85 * s, y + Math.sin(a) * 2.85 * s, .2]);
}
const sinar = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
export function kenaSpanduk(px, py, w, h, cam) { sinar.setFromCamera(v2.set(px / w * 2 - 1, 1 - py / h * 2), cam); sinar.far = 30; return sinar.intersectObjects(spanduk, false).length > 0; }

export class Rahasia {
  constructor(c) { this.c = c; c.misi.rahasia ||= []; this.l = 0; this.tl = -9; this.s = 0; this.ts = -9; this.t = 0; this.hujan = null;
    const g = new THREE.Group(), e = [wr(new THREE.CylinderGeometry(.42, .5, .5, 10).translate(0, .25, 0), '#3c4a50'), wr(new THREE.CylinderGeometry(.34, .34, .05, 10).translate(0, .52, 0), '#d6a53a')]; g.add(new THREE.Mesh(mergeGeometries(e), bV));
    this.iwak = new THREE.Mesh(bandeng(0, 0, 1.5), new THREE.MeshStandardMaterial({ color: '#ffc43d', metalness: .55, roughness: .3, emissive: '#a86a00', emissiveIntensity: .6 })); this.iwak.position.y = 1.2; g.add(this.iwak); g.position.copy(P(...PATUNG)); g.visible = false; c.sc.add(g); this.patung = g; TEMBOK.push([...PATUNG, .5]);
  }
  ketemu(id, t, xp = 40) { const m = this.c.misi, anyar = !m.rahasia.includes(id); if (anyar) { m.rahasia.push(id); this.c.bayar(25000); this.c.nada('munggah'); this.c.xp(xp); } else this.c.nada('oleh'); const n = m.rahasia.length; this.c.kabar(anyar ? `${t} Rahasia ${n}/${RAHASIA.length}, +Rp 25.000` : t, 'bintang'); if (anyar && n === RAHASIA.length) setTimeout(() => { this.c.bayar(100000); this.c.nada('menang'); this.c.kabar('Semua rahasia kota ketemu! Kamu Sesepuh Sidoarjo. +Rp 100.000', 'bintang'); this.tibakno(true); }, 3200); this.c.simpan(); }
  loncat(x, y) { if (Math.hypot(x + 28, y) > 21) { this.l = 0; return; } this.l = this.t - this.tl < 4 ? this.l + 1 : 1; this.tl = this.t; if (this.l === 7) { this.l = 0; this.ketemu('udan', 'Hujan bandeng!'); this.tibakno(false); } }
  sapa(x, y) { if (Math.hypot(x - SP[0], y - SP[1]) > 9) return false; this.s = this.t - this.ts < 12 ? this.s + 1 : 1; this.ts = this.t; if (this.s === 3) { this.s = 0; this.ketemu('salam', 'Salammu sampai ke Cak Deny!'); this.tibakno(true); } return true; }
  tibakno(kertas) { this.resik(); const n = R ? 70 : 130, W = ['#ffc94d', '#e4472e', '#2aa7b8', '#ffffff', '#3f9f5a'], im = new THREE.InstancedMesh(kertas ? new THREE.PlaneGeometry(.14, .2) : bandeng(0, 0, .8), new THREE.MeshLambertMaterial({ color: kertas ? '#fff' : '#a9c3cf', side: THREE.DoubleSide, emissive: kertas ? '#333' : '#26343b' }), n), c = new THREE.Color(), q = [], [x, y] = this.c.pos();
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, r = 1.3 + Math.sqrt(Math.random()) * (kertas ? 9 : 6.5); q.push({ x: x + Math.cos(a) * r, z: -y + Math.sin(a) * r, y: 7 + Math.random() * (kertas ? 9 : 26), v: 0, a: Math.random() * 6.3, b: Math.random() * 6.3, p: 2 + Math.random() * 4, n: 0 }); im.setColorAt(i, c.set(kertas ? W[i % 5] : i % 9 ? '#fff' : '#ffc94d')); } im.frustumCulled = false; this.c.sc.add(im); this.hujan = { im, q, t: 0, kertas }; }
  resik() { const h = this.hujan; if (!h) return; h.im.removeFromParent(); h.im.geometry.dispose(); h.im.material.dispose(); h.im.dispose(); this.hujan = null; }
  step(dt) { this.t += dt; const [x, y] = this.c.pos(), d = Math.hypot(x - PATUNG[0], y - PATUNG[1]); this.patung.visible = d < 55; if (d < 55) { this.iwak.rotation.y = this.t * 1.1; this.iwak.position.y = 1.25 + Math.sin(this.t * 2) * .07; if (d < 2.6 && !this.c.misi.rahasia.includes('patung') && this.c.mlaku()) this.ketemu('patung', 'Bandeng Emas ketemu!'); }
    const h = this.hujan; if (!h) return; h.t += dt; const o = this.o ||= new THREE.Object3D(), k = h.t > 9 ? Math.max(0, 1 - (h.t - 9) / 1.5) : 1; if (!k) { this.resik(); return; }
    h.q.forEach((q, i) => { const l = h.kertas ? .03 : .12; if (h.kertas) q.v = -2.1; else q.v -= 9.8 * dt; q.y += q.v * dt; if (q.y < l) { q.y = l; if (h.kertas || ++q.n > 3) q.v = q.p = 0; else { q.v = Math.abs(q.v) * .32; q.p *= .6; } } q.a += q.p * dt; if (h.kertas && q.p) q.x += Math.sin(q.a) * dt * .8; o.position.set(q.x, q.y, q.z); if (q.p) o.rotation.set(h.kertas ? q.a : 0, q.b, h.kertas ? 0 : Math.sin(q.a * 3) * .9); else o.rotation.set(Math.PI / 2, 0, q.b); o.scale.setScalar(o.position.distanceToSquared(this.c.cam.position) < 7 ? 0 : k); o.updateMatrix(); h.im.setMatrixAt(i, o.matrix); }); h.im.instanceMatrix.needsUpdate = true; }
}
