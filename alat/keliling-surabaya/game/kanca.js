// Dolanan bareng: saben pemain ngirim kahanane dhewe (posisi, tunggangan, laku). Ora ana sing disimpen.
// Jalur: room (artifact Claude), Supabase Realtime (website), BroadcastChannel (uji rong tab).
import { LW, LH } from './lebar.js';
import * as THREE from 'three';
import { jedaAcak } from './mutu.js';
import { P } from './kutha.js';
import { Darjo, mulaiAksi } from './wong.js';
import { avatarNe, muatAvatar, klonAvatar } from './avatar.js';
import { gaweWahana, muatSiji, MODEL, RODA, MOTORE } from './kendaraan.js';

export const KANDHA = ['Halo semua! 👋', 'Ayo balapan! 🏁', 'Ikut aku, yuk!', 'Tunggu dulu!', 'Wkwkwk 😂', 'Ngopi di warkop yuk ☕'];
const KEND = ['skuter', 'bebek', 'astri', 'maxi', 'mobil', 'mpv', 'lyn', 'boks', 'becak', 'heli'], LAKU = ['pukul', 'tendang', 'sapa', 'tiba', 'kandha', 'oleng'], MAKS = 12;
const teksBersih = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, '').trim().slice(0, n), angka = (v, a, b) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : 0, warna = s => /^#[0-9a-f]{6}$/i.test(s) ? s : null;
// jeneng sing saru, nomer telpon utawa link ora ditampilno nang layare wong liya
const SARU = /(ko?nto?l|me?me?k(?!ar)|jem?bu?t|nge?nto?t|pe?ler|to?lol|go?blo?[kg]|a?njing|ba?ngsat|ja?nco?[kx]|cu?k(?:i)|lo?nte|pe?pek|itil|bo?kep|porno|fuck|shit|bitch|pussy|nigg|seks|judi|slot)/i;
export const jenengAman = s => { const n = teksBersih(s, 16), p = n.toLowerCase().replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/5/g, 's').replace(/[^a-z]/g, ''); return !n || SARU.test(p) || /\d[\d\s.-]{6,}\d/.test(n) || /https?:|www\.|\.(com|id|net|me|xyz)\b/i.test(n) ? 'Teman' : n; };
export const kodeBersih = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);

export class Kanca {
  constructor(c) { this.c = c; this.id = [...crypto.getRandomValues(new Uint8Array(6))].map(v => v.toString(16).padStart(2, '0')).join(''); this.m = new Map(); this.st = 'nyoba'; this.kamar = ''; this.ev = [0, '', '']; this.tK = 0; this.l = []; this.lj = new Map(); this.nM = 0; this.tM0 = 0; document.addEventListener('visibilitychange', () => { clearTimeout(this.tT); if (document.hidden) this.tT = setTimeout(() => { if (this.st === 'ora' || !this.tutup) return; this.turu = true; this.pedhot(); this.st = 'nyoba'; }, 45000); else if (this.turu) { this.turu = false; this.sambung(this.kamar); } }); }
  async sambung(kamar = '') {
    this.turu = false; this.pedhot(); const ke = this.ke = (this.ke || 0) + 1; this.kamar = kodeBersih(kamar); this.st = 'nyoba'; this.c.owah(); const q = new URLSearchParams(location.search).get('kanca');
    try {
      if (q === 'tab') this.jalurTab(); else if (window.claude?.use) await this.jalurRoom(ke); else if (/\.github\.io$/.test(location.hostname) || q === 'uji') this.jalurSupabase(q === 'uji' || /-uji\//.test(location.pathname) ? '-uji' : ''); else this.st = 'ora';
    } catch (e) { console.warn('kanca', e); if (ke === this.ke) this.st = 'ora'; } this.c.owah();
  }
  pedhot() { try { this.tutup?.(); } catch {} this.tutup = this.kirim = null; for (const k of this.l.slice()) this.metu(k.id); }
  async jalurRoom(ke) {
    const u = await claude.use('room'); if (ke !== this.ke) return; if (!u) { this.st = 'ora'; return; } const r = this.kamar ? await u.join('kamar-' + this.kamar) : u; if (ke !== this.ke) { r.leave?.(); return; } let mati = false; this.kirim = d => { const p = r.presence({ g: d }); p?.catch?.(() => {}); };
    const lepas = r.onPeers(({ peers }) => { if (mati) return; const ono = new Set(); for (const p of peers) { const d = p.presence?.g; if (p.sameTab || !d || d.i === this.id) continue; const id = String(p.peer ?? d.i).slice(0, 80); ono.add(id); this.tampa(id, d); } for (const k of this.l.slice()) if (!ono.has(k.id)) this.metu(k.id); }); this.st = 'nyambung'; this.tutup = () => { mati = true; if (typeof lepas === 'function') lepas(); if (this.kamar) r.leave?.(); else { const p = r.presence({ g: null }); p?.catch?.(() => {}); } };
  }
  jalurTab() { const b = new BroadcastChannel('sb-keliling-' + this.kamar); b.onmessage = e => { const d = e.data; if (d?.metu) this.metu(d.metu); else if (d?.i) this.tampa(d.i, d); }; this.kirim = d => b.postMessage(d); this.tutup = () => { b.postMessage({ metu: this.id }); b.close(); }; this.st = 'nyambung'; }
  // broadcast tok, tanpa tabel. Kamar umum dipecah: ruang 1, 2, 3… isine paling akeh 12 wong, ben sewu pemain ora padha ngirim nang siji ruang.
  jalurSupabase(uji) {
    const U = 'https://oskaiwpaipoexybrbmuw.supabase.co', K = 'sb_publishable_TA1gz4gbJa040D-QDcETMA_rkrHls2p', D = 'realtime:keliling-sby-' + (this.kamar || 'umum'), umum = !this.kamar; let ws, ref = 0, mati = false, nyoba = 0, detak, T = '', ruang = 1, tCek, tSambung;
    const krm = (event, payload, topic = T) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref) })); }, jeneng = n => D + (n > 1 ? '-r' + n : '') + uji;
    const mlebu = n => { ruang = n; T = jeneng(n); this.wongRuang = new Map(); krm('phx_join', { config: { broadcast: { self: false } } }); };
    // ngrungokake 1,6 detik disik; yen kebak pindhah nang ruang acak sing luwih akeh pilihane (1, 2-3, 4-7, …)
    const pindhah = () => { this.kirim = null; krm('phx_leave', {}); for (const k of this.l.slice()) this.metu(k.id); const lo = 2 ** (Math.floor(Math.log2(ruang)) + 1); mlebu(lo + Math.random() * lo | 0); }, cek = tk => { if (mati || T !== tk) return; if (umum && this.wongRuang.size >= MAKS && ruang < 512) return pindhah(); this.ruang = ruang; this.kirim = d => krm('broadcast', { type: 'broadcast', event: 'g', payload: d }); if (this.st !== 'nyambung') { this.st = 'nyambung'; this.c.owah(); } };
    const buka = () => { try { ws = new WebSocket(U.replace(/^http/, 'ws') + `/realtime/v1/websocket?apikey=${K}&vsn=1.0.0`); } catch { gagal(); return; } ws.onopen = () => mlebu(ruang); ws.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 4000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m?.topic !== T) return; if (m.event === 'phx_reply' && m.payload?.status === 'ok' && !this.kirim) { nyoba = 0; const tk = T; clearTimeout(tCek); tCek = setTimeout(() => cek(tk), umum ? 1600 : 0); } if (m.event === 'broadcast') { const d = m.payload?.payload; if (!d || typeof d !== 'object') return; if (d.metu) this.metu(String(d.metu)); else if (d.i && this.wates(String(d.i))) { const id = String(d.i).slice(0, 80); if (this.wongRuang.size < 64 || this.wongRuang.has(id)) this.wongRuang.set(id, performance.now()); if (this.kirim) this.tampa(id, d); } } }; ws.onclose = gagal; };
    const gagal = () => { if (mati) return; clearTimeout(tCek); this.kirim = null; this.st = 'nyoba'; this.c.owah(); clearTimeout(tSambung); tSambung = setTimeout(() => mati || buka(), jedaAcak(nyoba++, 1500, 120000)); };   // jeda acak sing saya dawa: server mati ora diserbu bareng
    buka(); detak = setInterval(() => krm('heartbeat', {}, 'phoenix'), 25000);
    // ruang kadhung kebak: sing urutane keri dhewe (padha ing kabeh HP) pindhah
    const urut = umum && setInterval(() => { if (!this.kirim) return; const t = performance.now(); for (const [k, v] of this.wongRuang) if (t - v > 15000) this.wongRuang.delete(k); const l = [...this.wongRuang.keys(), this.id].sort(); if (l.length > MAKS + 1 && l.indexOf(this.id) > MAKS && ruang < 512) pindhah(); }, 10000 + Math.random() * 4000);
    this.pelan = true; this.tutup = () => { krm('broadcast', { type: 'broadcast', event: 'g', payload: { metu: this.id } }); mati = true; clearInterval(detak); clearInterval(urut); clearTimeout(tCek); clearTimeout(tSambung); if (ws) { ws.onclose = null; ws.close(); } };
  }
  // kiriman kakehan (palsu utawa rusak) dibuwak: 8 / detik saben wong, 120 / detik kabeh
  wates(id) { const t = performance.now(); if (t - this.tM0 > 1000) { this.tM0 = t; this.nM = 0; this.lj.clear(); } if (++this.nM > 120) return false; const n = (this.lj.get(id) || 0) + 1; this.lj.set(id, n); return n <= 8; }
  laku(j, tuju = '', n = 0) { this.ev = [this.ev[0] + 1, j, tuju, n]; this.tK = 0; }
  // ---------- tampa kahanan kanca
  tampa(id, d) {
    if (typeof d !== 'object' || !d || id === this.id || d.i === this.id) return; let k = this.m.get(id); const x = angka(d.x, -3380, 2330), y = angka(d.y, -3930, 4400), now = performance.now();
    if (!k) { if (this.l.length >= MAKS) return; k = { id, kanca: true, x, y, h: 0, a: angka(d.a, -1e6, 1e6), v: 0, tx: x, ty: y, ta: 0, th: 0, tv: 0, evN: null, o: new THREE.Group(), m: null, aksi: null }; k.o.visible = false; this.m.set(id, k); this.l.push(k); k.anyar = true; }
    if (!k.terakhir) { this.tM = 0; this.tK = Math.min(this.tK, now + Math.random() * 500); }   // pendatang anyar langsung dibales
    k.terakhir = now; k.pi = String(d.i || '').slice(0, 20); k.tx = x; k.ty = y; k.th = angka(d.h, 0, 140); k.ta = angka(d.a, -1e6, 1e6); k.tv = angka(d.v, -10, 50); const n = d.n === k.nA ? k.n : jenengAman(d.n); k.nA = d.n; if (n !== k.n) { k.n = n; if (k.lb) k.lb.textContent = n; this.c.owah(); }
    const av = avatarNe(d.av).id, aw = warna(d.w) || 'asli'; if (av !== k.av || aw !== k.aw) { k.av = av; k.aw = aw; this.gaweAwak(k); } const j = KEND.includes(d.m) ? d.m : '', w = [warna(d.c?.[0]) || '#b3262c', warna(d.c?.[1]) || '#22262b']; if (j !== k.jt || (j && w.join() !== k.wt)) { k.jt = j; k.wt = w.join(); this.gaweKend(k, j, w); }
    if (Math.hypot(k.tx - k.x, k.ty - k.y) > 25) { k.x = k.tx; k.y = k.ty; k.a = k.ta; }
    const e = Array.isArray(d.e) ? d.e : [0]; if (k.evN === null) k.evN = +e[0] || 0; else if (+e[0] !== k.evN) { k.evN = +e[0] || 0; if (LAKU.includes(e[1])) this.lakon(k, e[1], String(e[2] || ''), e[3] | 0); }
  }
  lakon(k, j, tuju, n) {
    if (j === 'kandha') { if (KANDHA[n]) this.c.omong(k.o, KANDHA[n]); return; } if (k.d && ['pukul', 'tendang', 'sapa', 'tiba', 'oleng'].includes(j)) mulaiAksi(k.d, j); if (j === 'sapa' && k.d) this.c.omong(k.o, 'Halo semua! 👋');
    if ((j === 'pukul' || j === 'tendang') && tuju && this.akuIki(tuju)) setTimeout(() => this.c.kenaAku(k, j), 120);
  }
  akuIki(t) { return t === this.id; }
  async gaweAwak(k) { const av = k.av, aw = k.aw; try { const g = await muatAvatar(this.c.L, av, this.c.orang()); if (k.av !== av || k.aw !== aw || !this.m.has(k.id)) return; const q = klonAvatar(g, aw === 'asli' ? null : aw), d = new Darjo(q); if (k.d) k.o.remove(k.d.o); k.d = d; k.badan = d.badan; k.miring = d.miring; d.o.add(this.c.bayang(1, 1)); k.o.add(d.o); if (!k.lb) { k.lb = document.createElement('div'); k.lb.className = 'jng'; k.lb.textContent = k.n; document.getElementById('omongan').append(k.lb); } if (!k.o.parent) this.c.sc.add(k.o); if (k.anyar) { k.anyar = false; this.c.teko(k); } } catch (e) { console.warn('avatar kanca', e); } }
  async gaweKend(k, j, w) { if (!j) { if (k.w) k.o.remove(k.w); k.w = null; k.j = ''; return; } try { await muatSiji(this.c.L, j); if (k.jt !== j || !this.m.has(k.id)) return; if (k.w) k.o.remove(k.w); k.w = gaweWahana(j, ...w, 'L 2026 SB'); if (j !== 'heli') k.w.add(this.c.bayang(MOTORE.includes(j) ? .9 : 2.4, MOTORE.includes(j) ? 2.3 : 5)); k.o.add(k.w); k.j = j; } catch (e) { console.warn(e); } }
  metu(id) { const k = this.m.get(id); if (!k) return; this.m.delete(id); this.l.splice(this.l.indexOf(k), 1); this.c.sc.remove(k.o); k.lb?.remove(); this.c.lunga(k); this.c.owah(); }
  // ---------- saben gambar
  update(dt, saya) {
    const now = performance.now(); if ((this.tJ = (this.tJ || 0) - dt) < 0) { this.tJ = .5; this.jr = this.l.length && saya ? Math.min(...this.l.map(k => Math.hypot(k.tx - saya.x, k.ty - saya.y))) : 1e9; }   // ora ana kanca = cukup sepisan 3 detik; adoh = arang
    const jd = !this.pelan ? .1 : !this.l.length ? 3 : this.jr > 260 ? 1.6 : .28 + this.l.length * .035; if (now >= this.tK && this.kirim && saya) { const s = JSON.stringify(saya) + this.ev[0], podho = s === this.sL; if (!podho || now - (this.tM || 0) > 2900) { this.tM = now; this.sL = s; try { this.kirim({ i: this.id, ...saya, e: this.ev, t: this.nT = (this.nT || 0) + 1 }); } catch {} } this.tK = now + jd * 1000; } else if (this.tK - now > jd * 1000) this.tK = now + jd * 1000;
    for (const k of this.l.slice()) {
      if (now - k.terakhir > 20000) { this.metu(k.id); continue; } const f = 1 - Math.exp(-dt * (this.pelan ? 5 : 9)); k.tx += Math.sin(k.ta) * k.tv * dt; k.ty -= Math.cos(k.ta) * k.tv * dt; k.x += (k.tx - k.x) * f; k.y += (k.ty - k.y) * f; k.h += (k.th - k.h) * f; k.v += (k.tv - k.v) * f; const da = Math.atan2(Math.sin(k.ta - k.a), Math.cos(k.ta - k.a)); k.a += da * f; const bl = da * f / Math.max(dt, .001);
      k.o.position.copy(P(k.x, k.y, k.h)); k.o.rotation.y = k.a; k.o.visible = !!k.d; if (!k.d) continue; const mot = MOTORE.includes(k.j) || k.j === 'becak', d = k.d; if (k.aksi) { d.aksi = k.aksi; k.aksi = null; } d.tunggang = k.j || 'skuter'; d.mumbul = !k.j && k.h > .35 ? 1 : Math.max(0, d.mumbul - dt * 6);
      if (mot && k.w) { d.engkol += k.v * dt / .335 * .45; if (k.w.userData.engkol) k.w.userData.engkol.rotation.x = d.engkol; } d.update(dt, k.j ? 0 : Math.abs(k.v), bl, mot ? 'motor' : k.j === 'lyn' ? 'lungguh' : 'mlaku'); if (k.j === 'lyn') d.miring.position.set(-.40, .28, .52); else d.miring.position.x = d.miring.position.z = 0; d.o.visible = !k.j || mot || k.j === 'lyn'; const mr = THREE.MathUtils.clamp(-bl * Math.min(Math.abs(k.v), 16) * .03, -.5, .5); k.mr = (k.mr || 0) + (mr - (k.mr || 0)) * Math.min(1, dt * 6);
      if (k.w) { for (const q of k.w.userData.roda) q.rotation.x += k.v * dt / (RODA[k.j] || .3); const m = MOTORE.includes(k.j) ? k.mr : 0; k.w.rotation.z = d.o.rotation.z = m; if (k.w.userData.baling) k.w.userData.baling.rotation.y += dt * 26; } else d.o.rotation.z = 0;
    }
  }
  gambar(cam) { const v = this.v ||= new THREE.Vector3(); for (const k of this.l) { if (!k.lb) continue; v.copy(k.o.position); v.y += k.j ? k.j === 'heli' ? 3.6 : 2.25 : 2.05; const d = v.distanceTo(cam.position); v.project(cam); const on = v.z < 1 && d < 90 && Math.abs(v.x) < 1.05; k.lb.style.opacity = on ? 1 : 0; if (on) k.lb.style.transform = `translate(${((v.x + 1) * LW() / 2).toFixed(1)}px,${((1 - v.y) * LH() / 2).toFixed(1)}px) translate(-50%,-100%)`; } }
}
