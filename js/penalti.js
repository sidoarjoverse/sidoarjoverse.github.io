// Minigame ADU PENALTI · Piala Delta SidoarjoVerse (nang GOR Delta).
// Warga milih arah tendangan (6 kotak gawang). Pas kecamatane tanding: hasil diundi nang server (supabase/06-piala.sql, 5 tendangan/dino).
// Lek ora tanding / durung duwe KTP: mode LATIHAN (ora dietung).
import * as D from './data.js';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ZONA = [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]];   // [kolom, baris]: baris -1 = dhuwur
const W = 640, H = 560, GX = 110, GY = 120, GW = 420, GH = 200;     // gawang
const titikZona = z => { const [c, r] = ZONA[z]; return [GX + GW / 2 + c * GW / 3, GY + GH / 2 + r * GH / 4]; };
const skorBal = (gol, tend) => tend ? Math.round(gol / tend * 5) : 0;
const pct = (gol, tend) => tend ? Math.round(gol / tend * 100) + '%' : '–';

export function bukaPenalti({ saya, pin } = {}) {
  let el = document.getElementById('penalti');
  if (!el) { el = document.createElement('div'); el.id = 'penalti'; el.className = 'mancing'; document.body.appendChild(el); }
  el.hidden = false;
  el.innerHTML = `<div class="mc-kotak"><div class="mc-atas"><b>⚽ Piala Delta · Adu Penalti</b><span id="pnSisa"></span><button type="button" class="mc-tutup" aria-label="Tutup">✕</button></div>
    <div class="pn-tanding" id="pnTanding">Ngecek jadwal…</div>
    <canvas class="mc-kanvas" width="${W}" height="${H}"></canvas>
    <div class="mc-pesan" id="pnPesan">Pilih arah: <b>ketuk</b> salah siji kotak nang gawang!</div>
    <div class="ktp-acts"><button type="button" class="btn ghost" id="pnBagan">📋 Bagan Piala Delta</button></div>
    <div class="pn-bagan" id="pnBaganIsi" hidden></div></div>`;
  const kv = el.querySelector('canvas'), g = kv.getContext('2d'), pesan = el.querySelector('#pnPesan'), sisaEl = el.querySelector('#pnSisa');
  let raf = 0, anim = null, latihan = true, sibuk = false, bagan = [], tandingKu = null, sisa = null;
  const tutup = () => { cancelAnimationFrame(raf); el.hidden = true; };
  el.querySelector('.mc-tutup').onclick = tutup;
  el.addEventListener('click', e => { if (e.target === el) tutup(); });

  function gambar(t) {
    g.fillStyle = '#6fb35a'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#78bd62' : '#69ad54'; g.fillRect(0, 330 + k * 30, W, 30); }
    g.fillStyle = '#1f6fb2'; g.fillRect(0, 0, W, 90); for (let x = 6; x < W; x += 14) for (let y = 8; y < 86; y += 13) { g.fillStyle = ['#e63946', '#ffd166', '#2a9d8f', '#ffffff', '#f28c28'][(x * 7 + y) % 5]; g.fillRect(x, y + Math.sin(t / 200 + x) * 1.5, 6, 7); }  // tribun penonton
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
    for (let x = GX; x <= GX + GW; x += 20) { g.beginPath(); g.moveTo(x, GY); g.lineTo(x + (x - W / 2) * 0.08, GY + GH + 10); g.stroke(); }
    for (let y = GY; y <= GY + GH; y += 20) { g.beginPath(); g.moveTo(GX, y); g.lineTo(GX + GW, y); g.stroke(); }
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(GX, GY + GH + 6); g.lineTo(GX, GY); g.lineTo(GX + GW, GY); g.lineTo(GX + GW, GY + GH + 6); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(20, GY + GH + 8); g.lineTo(W - 20, GY + GH + 8); g.stroke();
    g.beginPath(); g.arc(W / 2, 470, 4, 0, 7); g.fillStyle = '#fff'; g.fill();                       // titik penalti
    if (!anim) for (let z = 0; z < 6; z++) { const [x, y] = titikZona(z); g.strokeStyle = 'rgba(255,209,102,.9)'; g.lineWidth = 3; g.setLineDash([6, 5]); g.strokeRect(x - GW / 6 + 6, y - GH / 4 + 6, GW / 3 - 12, GH / 2 - 12); g.setLineDash([]); }
    // kiper
    let kx = W / 2, ky = GY + GH - 70, rot = 0;
    if (anim) { const u = Math.min(1, (t - anim.t0) / 520); const [tx, ty] = titikZona(anim.kiper); kx = W / 2 + (tx - W / 2) * u * 0.92; ky = (GY + GH - 70) + (ty - (GY + GH - 70)) * u * 0.8; rot = (tx < W / 2 ? -1 : tx > W / 2 ? 1 : 0) * u * 1.2; }
    g.save(); g.translate(kx, ky); g.rotate(rot);
    g.fillStyle = '#ffd166'; g.fillRect(-18, -30, 36, 50); g.fillStyle = '#16324f'; g.fillRect(-18, 20, 36, 22);
    g.fillStyle = '#e0ac69'; g.beginPath(); g.arc(0, -44, 15, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(-15, -60, 30, 9);
    g.strokeStyle = '#ffd166'; g.lineWidth = 9; g.beginPath(); g.moveTo(-18, -24); g.lineTo(-44, -54); g.moveTo(18, -24); g.lineTo(44, -54); g.stroke();
    g.fillStyle = '#2a9d8f'; g.beginPath(); g.arc(-46, -57, 8, 0, 7); g.arc(46, -57, 8, 0, 7); g.fill();
    g.restore();
    papanJeneng(kx, ky - 86, '🧤 ' + jenengKiper(), '#16324f');
    // penendang (didelok teko mburi) + jenenge
    const pu = anim ? Math.min(1, (t - anim.t0) / 260) : 0, px = W / 2 - 74 + pu * 40, py = 548;
    g.fillStyle = '#16324f'; g.fillRect(px - 12, py - 40, 10, 40); g.fillRect(px + 2, py - 40 + pu * 8, 10, 40 - pu * 8);   // sikil
    g.fillStyle = '#e63946'; g.fillRect(px - 18, py - 92, 36, 54);                                                        // kaos
    g.fillStyle = '#fff'; g.font = '900 22px system-ui'; g.textAlign = 'center'; g.fillText('10', px, py - 56);
    g.fillStyle = '#e0ac69'; g.beginPath(); g.arc(px, py - 106, 15, 0, 7); g.fill(); g.fillStyle = '#2b1d14'; g.beginPath(); g.arc(px, py - 110, 15, Math.PI, 0); g.fill();
    papanJeneng(px, py - 136, jenengPenendang(), '#e63946');
    // bal
    let bx = W / 2, by = 470, br = 18;
    if (anim) { const u = Math.min(1, (t - anim.t0) / 560); let [tx, ty] = titikZona(anim.arah); if (anim.meleset) { tx += (tx < W / 2 ? -90 : 90); ty -= 80; }
      bx = W / 2 + (tx - W / 2) * u; by = 470 + (ty - 470) * u - Math.sin(u * Math.PI) * 40; br = 18 - u * 8; }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); g.fillStyle = '#222';
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + (anim ? (t - anim.t0) / 60 : 0); g.beginPath(); g.arc(bx + Math.cos(a) * br * 0.55, by + Math.sin(a) * br * 0.55, br * 0.22, 0, 7); g.fill(); }
    if (anim && t - anim.t0 > 650) { const tx = anim.gol ? 'GOOOL!' : anim.meleset ? 'MELESET!' : 'DITEPIS!'; g.font = '900 72px system-ui'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = '#16324f'; g.strokeText(tx, W / 2, 300); g.fillStyle = anim.gol ? '#ffd166' : '#ff6b6b'; g.fillText(tx, W / 2, 300); }
    if (latihan) { g.font = '800 20px system-ui'; g.textAlign = 'left'; g.fillStyle = 'rgba(22,50,79,.85)'; g.fillRect(10, 98, 196, 30); g.fillStyle = '#fff'; g.fillText('🏃 LATIHAN · ora dietung', 18, 120); }
  }
  function papanJeneng(x, y, teks, warna) {
    g.font = '800 17px system-ui'; g.textAlign = 'center';
    const w = Math.min(300, g.measureText(teks).width + 22); x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
    g.fillStyle = warna; g.beginPath(); g.roundRect(x - w / 2, y - 14, w, 28, 14); g.fill();
    g.fillStyle = '#fff'; g.fillText(teks, x, y + 6, w - 14);
  }
  const potong = (s, n) => (s = String(s || '')).length > n ? s.slice(0, n - 1) + '…' : s;
  function jenengPenendang() {
    const nm = potong(saya && saya.nama ? saya.nama : 'Sampeyan', 16);
    return saya && saya.kecamatan ? `${nm} · ${potong(saya.kecamatan, 12)}` : nm;
  }
  function jenengKiper() {
    if (!tandingKu || !saya) return 'Kiper Latihan';
    const lawan = tandingKu.tim_a === saya.kecamatan ? tandingKu.tim_b : tandingKu.tim_a;
    return lawan ? `Kiper Kec. ${potong(lawan, 14)}` : 'Kiper';
  }
  const loop = t => { gambar(t); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);

  function tampilTanding() {
    const box = el.querySelector('#pnTanding');
    if (!tandingKu) { box.innerHTML = bagan.length ? `🗓️ Kec. <b>${esc(saya ? saya.kecamatan : '?')}</b> ora tanding dino iki. Latihan sik yo! <small>Piala Delta mulai 15 Des.</small>` : '🗓️ Piala Delta mulai <b>15 Des</b>. Saiki latihan sik!'; return; }
    const b = tandingKu;
    box.innerHTML = `<b>${esc(b.babak)}</b> · ${esc(b.tim_a)} <b>${skorBal(b.gol_a, b.tend_a)} – ${skorBal(b.gol_b, b.tend_b)}</b> ${esc(b.tim_b)}<small>${pct(b.gol_a, b.tend_a)} gol (${b.pen_a || 0} penendang) · ${pct(b.gol_b, b.tend_b)} gol (${b.pen_b || 0} penendang)</small>`;
  }
  function tampilBagan() {
    const box = el.querySelector('#pnBaganIsi'); box.hidden = !box.hidden; if (box.hidden) return;
    if (!bagan.length) { box.innerHTML = '<p class="meta">Bagan durung metu. Pantengno IG @sidoarjoverse!</p>'; return; }
    let babak = '', h = '';
    for (const b of bagan) { if (b.babak !== babak) { babak = b.babak; h += `<h4>${esc(babak)}</h4>`; }
      const mari = !!b.menang, ws = b => b ? esc(b) : '<i>?</i>';
      h += `<div class="pn-baris${mari ? ' mari' : ''}"><span class="${b.menang === b.tim_a ? 'menang' : ''}">${ws(b.tim_a)}</span><b>${b.tend_a || b.tend_b ? `${skorBal(b.gol_a, b.tend_a)} – ${skorBal(b.gol_b, b.tend_b)}` : 'vs'}</b><span class="${b.menang === b.tim_b && b.tim_b ? 'menang' : ''}">${ws(b.tim_b)}</span></div>`; }
    box.innerHTML = h;
  }
  el.querySelector('#pnBagan').onclick = tampilBagan;

  async function muat() {
    try { bagan = await D.pialaBagan(); } catch (_) { bagan = []; }
    const now = Date.now();
    tandingKu = saya ? bagan.find(b => Date.parse(b.mulai) <= now && now < Date.parse(b.selesai) && (b.tim_a === saya.kecamatan || b.tim_b === saya.kecamatan)) || null : null;
    latihan = !(tandingKu && pin);
    sisaEl.textContent = latihan ? '🏃 Latihan' : (sisa == null ? '⚽ 5 tendangan/dino' : `⚽ Sisa ${sisa}`);
    tampilTanding();
  }
  muat();

  kv.addEventListener('click', async e => {
    if (sibuk) return;
    const r = kv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    if (x < GX || x > GX + GW || y < GY || y > GY + GH) { pesan.innerHTML = 'Ketuk <b>njero gawang</b> yo!'; return; }
    const arah = (y < GY + GH / 2 ? 0 : 3) + Math.min(2, Math.floor((x - GX) / (GW / 3)));
    sibuk = true;
    let hasil;
    if (latihan) {
      const kiper = Math.random() < 0.7 ? 3 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 3);
      const meleset = (arah === 0 || arah === 2) ? Math.random() < 0.22 : arah === 1 ? Math.random() < 0.1 : false;
      hasil = { kiper, meleset, gol: !meleset && kiper !== arah };
    } else {
      try { hasil = await D.pialaNendang(saya.kode, pin, arah); sisa = hasil.sisa; }
      catch (err) { pesan.textContent = '⚠️ ' + (/piala_nendang|function|PGRST202/i.test(err.message) ? 'Piala Delta durung dibukak nang server.' : err.message); sibuk = false; return; }
    }
    anim = { t0: performance.now(), arah, ...hasil };
    setTimeout(() => {
      pesan.innerHTML = hasil.gol ? `⚽ <b>GOL!</b> ${latihan ? 'Latihan apik, rek!' : `+1 gawe Kec. ${esc(saya.kecamatan)}!`}` : hasil.meleset ? '😩 Meleset! Pojok dhuwur pancen angel.' : '🧤 Ditepis kiper! Coba arah liyane.';
      if (!latihan) { sisaEl.textContent = `⚽ Sisa ${sisa}`; muat(); }
    }, 700);
    setTimeout(() => { anim = null; sibuk = false; if (!latihan && sisa === 0) pesan.innerHTML = '✅ Jatahmu dino iki entek. Sesuk nendang maneh, ajak koncomu!'; }, 1900);
  });
}
