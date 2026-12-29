// Mutu: Ringan (hemat), Sedang (apik), Bagus (dhuwur). Diputusno SADURUNGE aset diundhuh, saka memori, inti prosesor, lan kartu grafis.
import * as THREE from 'three';
import PETA from './peta.js';

const ls = k => { try { return localStorage.getItem(k); } catch { return null; } }, ss = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
const tulis = (o, k, v) => { try { v === null ? window[o].removeItem(k) : window[o].setItem(k, v); } catch {} };
export const URUT = ['hemat', 'apik', 'dhuwur'], JENENG = { hemat: 'Ringan', apik: 'Sedang', dhuwur: 'Bagus' };
export const DALAM_APP = /Instagram|FBAN|FBAV|musical_ly|BytedanceWebview|TikTok|trill/i.test(navigator.userAgent);

// kartu grafis -> 0 ringkih, 1 cukup, 2 kuat, -1 ora ngerti
export function pangkatGPU(g) {
  g = String(g || ''); let m; if (!g) return -1; if (/swiftshader|llvmpipe|software|basic render/i.test(g)) return 0;
  if (m = g.match(/Adreno[^\d]*(\d{3})/i)) { const n = +m[1]; return n >= 730 ? 2 : n >= 640 && n < 700 || n >= 710 ? 1 : n === 618 || n === 619 || n === 620 ? 1 : 0; }
  if (m = g.match(/Mali-?G(\d+)/i)) { const n = +m[1]; return n >= 710 || n === 78 || n === 77 ? 2 : n === 57 || n === 68 || n === 76 || n === 610 || n === 615 ? 1 : 0; }
  if (/Immortalis|Xclipse/i.test(g)) return 2; if (/Mali|PowerVR|Vivante|VideoCore|Tegra/i.test(g)) return 0;
  if (/Apple M\d/i.test(g)) return 2; if (/Apple/i.test(g)) return 1; if (/RTX|GTX|Radeon (RX|Pro)|Arc/i.test(g)) return 2; if (/Iris|UHD|Radeon|GeForce/i.test(g)) return 1; if (/Intel/i.test(g)) return 0; return -1;
}
export function pilihMutu({ gpu, mem, inti, hp, ua = '', app }) {
  const p = pangkatGPU(gpu); if (p === 0 || (mem && mem <= 3) || (inti && inti <= 3)) return 'hemat';
  if (/iPhone|iPad/.test(ua) || (/Apple GPU/.test(gpu) && hp)) { const v = +(ua.match(/OS (\d+)_/) || [])[1] || 0; return v >= 17 && !app ? 'apik' : 'hemat'; }   // iOS ora menehi angka memori
  if (p < 0 || (hp && (!mem || !inti))) return 'hemat';   // ragu = Ringan
  if (hp) return mem >= 8 && inti >= 8 && p === 2 && !app ? 'dhuwur' : mem >= 4 && inti >= 6 ? 'apik' : 'hemat';
  return p === 2 && (mem || 8) >= 8 && (inti || 8) >= 8 ? 'dhuwur' : 'apik';
}
function namaGPU() { try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('webgl2'); if (!g) return ''; const x = g.getExtension('WEBGL_debug_renderer_info'), n = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); return String(n); } catch { return ''; } }

const HARI = 864e5, pilihan = (() => { try { return JSON.parse(ls('sv_keliling') || '{}')?.setel?.gambar; } catch { return null; } })();
export const HPKU = matchMedia('(pointer: coarse)').matches, GPU = namaGPU();
export const alat = { gpu: GPU, mem: navigator.deviceMemory || 0, inti: navigator.hardwareConcurrency || 0, hp: HPKU, ua: navigator.userAgent, app: DALAM_APP };
const cendhek = (a, b) => URUT.indexOf(a) <= URUT.indexOf(b) ? a : b;
// tau mudhun utawa mati pas ngemot: sesi iki (lan 7 dina) miwiti saka mutu sing luwih entheng
let oto = pilihMutu(alat); { const s = ss('sv_mudhun'); if (URUT.includes(s)) oto = cendhek(oto, s); try { const q = JSON.parse(ls('sv_mutu_hp') || 'null'); if (q && URUT.includes(q.m) && Date.now() - q.t < 7 * HARI) oto = cendhek(oto, q.m); } catch {} }
const uji = new URLSearchParams(location.search).get('mutu'), manual = URUT.includes(uji) ? uji : URUT.includes(pilihan) ? pilihan : null;
let awal = manual || oto; if (ls('sv_ngemot') && +ls('sv_ngemot') > Date.now() - 9e5) { awal = 'hemat'; if (!manual) oto = 'hemat'; }   // kunjungan sadurunge mati pas ngemot
export const TIER = awal, R = TIER === 'hemat', OTO = { m: oto };
tulis('localStorage', 'sv_ngemot', String(Date.now())); export const rampungNgemot = () => tulis('localStorage', 'sv_ngemot', null); addEventListener('pagehide', rampungNgemot);
export function catetMudhun(m) { OTO.m = m; tulis('sessionStorage', 'sv_mudhun', m); tulis('localStorage', 'sv_mutu_hp', JSON.stringify({ m, t: Date.now() })); }

// ---------- alamat aset: jeneng asli -> berkas mawa kode versi; mutu Ringan njupuk sing separo
// Sedang ing HP: sing ora ketok bedane (ayang lemah, langit udan, warga) uga njupuk separo
export const HEMAT_SEDHENG = HPKU && TIER === 'apik', SEDHENG = /cahaya_lemah|langit_udan|orang\/(pria1|wanita1)/;
export const A = f => { const q = PETA[f]; return q ? ((R || (HEMAT_SEDHENG && SEDHENG.test(f))) && q[1]) || q[0] : f; };
THREE.DefaultLoadingManager.setURLModifier(A);
const turu = ms => new Promise(q => setTimeout(q, ms)); export const jedaAcak = (n, dasar = 1000, maks = 30000) => { const b = Math.min(maks, dasar * 2 ** n); return b / 2 + Math.random() * b / 2; };
export async function cobaManeh(f, n = 3) { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i >= n) throw e; await turu(jedaAcak(i, 700, 8000)); } }
export const jupuk = (f, opsi) => cobaManeh(async () => { const r = await fetch(A(f), opsi); if (!r.ok) throw new Error(f + ' ' + r.status); return r; });
export const pasangCoba = L => { const o = L.loadAsync.bind(L); L.loadAsync = (...a) => cobaManeh(() => o(...a)); return L; };
export const ANI = R ? 2 : 8;
// kanvas tulisan digedhekno separo ing mutu Ringan
export const cilikno = c => { if (!R) return c; const k = document.createElement('canvas'); k.width = c.width >> 1; k.height = c.height >> 1; const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, k.width, k.height); c.width = c.height = 0; return k; };
// swara dibukak ing 22 kHz supaya memorine separo
export async function bukakSwara(ac, f) { const b = await (await jupuk(f)).arrayBuffer(); if (R || HPKU) try { return await new OfflineAudioContext(1, 1, 22050).decodeAudioData(b.slice(0)); } catch {} return ac.decodeAudioData(b); }

// ---------- pangukur patah-patah: frame banget alon (> 0,25 detik) melu diitung; mung mudhun, ora tau munggah maneh ing sesi iki
export class Pangukur {
  constructor(mudhun) { this.f = mudhun; this.reset(1500); }
  reset(tunggu = 0) { this.t = this.n = this.l = 0; this.tg = tunggu; }
  frame(ms) {
    if (this.lompat) { this.lompat = false; return; } if (this.tg > 0) { this.tg -= Math.min(ms, 400); return; }
    this.t += ms; this.n++; if (ms > 250) this.l++; if (this.t < 2500 || (this.n < 8 && this.t < 4000)) return; const f = this.t / this.n, l = this.l; this.reset(700); this.f(f, l);
  }
}
