// Interaksi: pukul, tendang, sapa, tubrukan, wong tiba + omongan. Kartun, ora ana getih.
import { LW, LH } from './lebar.js';
import * as THREE from 'three';
import { mulaiAksi, lagiTiba } from './wong.js';

const T = { tiba: { l: [['Aduh! Kakiku!', 0], ['Aduh, pinggangku!', 3]], p: [['Aduh! Sakit, tahu!', 0], ['Aduh, belanjaanku!', 3]] }, tabrak: { l: [['Woi! Hati-hati, dong!', 1], ['Jangan ngawur, dong!', 8]], p: [['Astaga! Hati-hati, dong!', 1]] }, oleng: { l: [['Lho, lho! Salahku apa?', 2], ['Jangan ngawur, dong!', 8]], p: [['Heh! Jangan begitu, ya!', 2]] }, males: { l: [['Heh! Awas kamu, ya!', 4]], p: [['Heh! Jangan begitu, ya!', 2]] },
  sapa: { l: [['Halo! Apa kabar?', 5]], p: [['Halo! Lagi jalan-jalan, ya?', 4]] }, polisi: { l: [['Lain kali lebih hati-hati, ya.', 2, 'pol']] }, titip: { l: [['Titip, ya! Jangan sampai lecet!', 6]], p: [['Heh! Jangan begitu, ya!', 2]] }, suwun: { l: [['Makasih, ya!', 7]], p: [['Makasih, ya!', 5]] },
  permisi: { l: [['Permisi, ya.', 9]], p: [['Halo! Lagi jalan-jalan, ya?', 4]] },
  aku: [['Aduh! Kakiku!', 0], ['Aduh, pinggangku!', 3]] };
const acak = l => l[Math.random() * l.length | 0];
export class Interaksi {
  constructor(c) { this.c = c; this.b = []; this.kasus = []; const w = document.getElementById('omongan'); for (let i = 0; i < 9; i++) { const e = document.createElement('div'); e.className = 'omong'; w.append(e); this.b.push({ e, t: 0 }); } }
  // ---------- omongan
  omong(o, teks, sw = null, i = null, h = 1.98, dur = 0) { let q = this.b.find(b => b.o === o) || this.b.reduce((a, b) => b.t < a.t ? b : a); q.o = o; q.h = h; q.t = dur || 2.2 + teks.length * .035; q.e.textContent = teks; if (sw && i !== null) this.c.swara(sw, i, o.position, o.id & 1); }
  kandha(w, k) { const l = (w.polisi && T[k === 'sapa' ? 'polisi' : k] || T[k])[w.sw], [t, i, sw] = acak(l); this.omong(w.o, t, sw || w.sw, i); }
  gambar(dt, cam) { const v = this.v ||= new THREE.Vector3(), r = LW(), s = LH(); for (const b of this.b) { if (b.t <= 0) { if (b.k !== 0) { b.k = 0; b.e.style.opacity = 0; b.o = null; } continue; } b.t -= dt; v.copy(b.o.position); v.y += b.o.userData.lungguh ?? (b.o.children[0]?.rotation.x && Math.abs(b.o.children[0].rotation.x) > .6 ? .9 : b.h); const d = v.distanceTo(cam.position); v.project(cam); const on = v.z < 1 && d < 42 && Math.abs(v.x) < 1.1 ? 1 : 0, op = on * Math.min(1, b.t * 4); if (op !== b.k) b.e.style.opacity = b.k = op; const w = b.e.offsetWidth / 2 + 6; b.e.style.transform = `translate(${THREE.MathUtils.clamp((v.x + 1) * r / 2, w, r - w).toFixed(1)}px,${Math.max(s > 520 ? 205 : 90, (1 - v.y) * s / 2).toFixed(1)}px) translate(-50%,-100%) scale(${THREE.MathUtils.clamp(9 / d, .72, 1).toFixed(2)})`; } }
  // ---------- sing ana ing ngarepe awak
  ngarep(jr, sudut = .3) { const { x, y, a } = this.c.aku(), ux = Math.sin(a), uy = -Math.cos(a); let m = jr, o = null; for (const w of [...this.c.warga.l, ...this.c.kanca()]) { if (w.kanca2 || !w.o.visible || lagiTiba(w)) continue; const dx = w.x - x, dy = w.y - y, d = Math.hypot(dx, dy); if (d < m && (d < .5 || (dx * ux + dy * uy) / d > sudut)) { m = d; o = w; } } return o; }
  madhep(w) { const { x, y } = this.c.aku(); w.hadap = Math.atan2(x - w.x, -(y - w.y)); return Math.atan2(w.x - x, -(w.y - y)); }
  // tenaga: 0 oleng, 1 tiba
  kena(w, abot, kuat, ux, uy) {
    if (w.kanca) { mulaiAksi(w, abot ? 'tiba' : 'oleng'); this.c.gebug(abot ? 1 : .6); return; }
    if (w.sandera || w.kanca2) return;
    if (w.musuh) { if (w.kalah) return; this.madhep(w); w.vx += ux * kuat; w.vy += uy * kuat; w.males = 0; const k = this.c.urip().kalah(w, abot ? 1.5 : 1); mulaiAksi(w, k ? 'tiba' : 'oleng'); if (!k) this.kandha(w, 'males'); this.c.gebug(abot ? 1 : .6); return; }
    this.madhep(w); const maju = false; w.vx += ux * kuat; w.vy += uy * kuat; w.loro = (w.loro || 0) + (abot ? 2 : 1); w.tLoro = this.t; w.males = 0;
    if (w.loro >= 2) { w.loro = 0; mulaiAksi(w, 'tiba', { maju }); this.kandha(w, 'tiba'); w.dendam = Math.random() < .4 && w.L > 0 && !w.polisi; } else { mulaiAksi(w, 'oleng'); this.kandha(w, 'oleng'); }
    this.c.gebug(abot ? 1 : .6); this.kasus.push(this.t); this.kasus = this.kasus.filter(t => this.t - t < 45); if (this.kasus.length >= 6 || w.polisi) { this.kasus = []; this.c.denda(w.polisi); }
  }
  laku(j) {   // tombol Pukul / Tendang
    const A = this.c.darjo(); if (A.aksi && A.aksi.j !== 'sapa') return; const w = this.ngarep(1.9); if (w) this.c.noleh(this.madhep(w)); mulaiAksi(A, j); const k = this.ngarep(1.6); this.c.kirim(j, k?.kanca ? k.pi : ''); this.antri = { j, t: j === 'pukul' ? .15 : .24 };
  }
  sapa() { const A = this.c.darjo(); if (A.aksi) return; const w = this.ngarep(5, -.4); mulaiAksi(A, 'sapa'); this.c.kirim('sapa', w?.pi || ''); if (w && !w.kanca) { this.c.noleh(this.madhep(w)); w.meneng = Math.max(w.meneng || 0, 3.2); setTimeout(() => { if (lagiTiba(w)) return; mulaiAksi(w, 'sapa'); this.madhep(w); this.kandha(w, 'sapa'); }, 650); return true; } if (w) this.c.noleh(this.madhep(w)); return !!w; }
  // aku sing tiba (dibales / nabrak / dikerjani kanca)
  akuTiba(maju = false, kuat = 2) { const A = this.c.darjo(); if (lagiTiba(A) || this.kebal > 0) return; mulaiAksi(A, 'tiba', { maju }); this.kebal = 4.2; this.c.mlorot(kuat * (maju ? 1 : -1)); const [t, i] = acak(T.aku); this.omong(A.o, t, this.c.cewek() ? 'p' : 'l', this.c.cewek() ? 0 : i, 2.0); this.c.gebug(1); this.c.kirim('tiba', ''); }
  update(dt, t) {
    this.t = t; this.kebal = Math.max(0, (this.kebal || 0) - dt); const { x, y, a, laju, naik, h, r, ngambang } = this.c.aku(), ux = Math.sin(a) * Math.sign(laju || 1), uy = -Math.cos(a) * Math.sign(laju || 1), v = Math.abs(laju), A = this.c.darjo();
    if (this.antri && (this.antri.t -= dt) <= 0) { const { j } = this.antri; this.antri = null; const w = this.ngarep(j === 'pukul' ? 1.35 : 1.5); if (w && !naik) this.kena(w, j === 'tendang', j === 'pukul' ? 1.6 : 5.5, ux, uy); else this.c.gebug(0); }
    for (const w of this.c.warga.l) {
      if (!w.o.visible || w.sandera || w.kanca2) continue; if (w.loro && t - w.tLoro > 7) w.loro = 0;
      if (h < 2.2 && !lagiTiba(w) && !w.tongkrong) { const dx = w.x - x, dy = w.y - y, mj = dx * ux + dy * uy, sm = Math.abs(dx * uy - dy * ux);
        if (naik ? v > 2.2 && mj > -.3 && mj < r + 1.15 && sm < r + .22 : v > 2.7 && mj > -.1 && mj < .62 && sm < .42 && !ngambang) {
          this.madhep(w); w.loro = 0; w.vx += ux * (naik ? Math.min(13, 3 + v * .7) : 3.2); w.vy += uy * (naik ? Math.min(13, 3 + v * .7) : 3.2); mulaiAksi(w, 'tiba'); this.kandha(w, naik ? 'tabrak' : 'tiba'); w.dendam = !naik && Math.random() < .3 && w.L > 0 && !w.polisi; this.c.gebug(1); this.c.nubruk(naik, w); if (!naik) mulaiAksi(A, 'oleng'); }
        else if (!naik && v > .6 && v <= 2.7 && Math.hypot(dx, dy) < .5 && !(w.meneng > 0)) { w.meneng = 1.2; this.madhep(w); this.kandha(w, 'permisi'); } }
      // males: nututi terus mukul
      if (w.dendam && !w.aksi) { w.dendam = false; w.males = 5.5; w.wis = false; this.kandha(w, 'males'); }
      if (w.males > 0) { w.males -= dt; const dx = x - w.x, dy = y - w.y, d = Math.hypot(dx, dy); w.hadap = Math.atan2(dx, -dy); if (naik || d > 14 || lagiTiba(A)) w.males = 0; else if (d > .95) { const k = Math.min(2.7 * dt, d - .9); w.ox += dx / d * k; w.oy += dy / d * k; } else if (!w.wis && !w.aksi) { w.wis = true; mulaiAksi(w, 'pukul'); setTimeout(() => { const q = this.c.aku(); if (Math.hypot(q.x - w.x, q.y - w.y) < 1.5 && !q.naik) { this.c.noleh(Math.atan2(w.x - q.x, -(w.y - q.y))); this.akuTiba(false, 2.4); } w.males = 0; w.meneng = Math.max(w.meneng || 0, 1); }, 170); } }
    }
  }
}
