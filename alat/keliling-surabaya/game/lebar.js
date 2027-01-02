// Layar lebar (landscape): layar penuh + kunci orientasi; yen HP utawa browser ora ngidini, isine diputer dhewe.
export const layar = { miring: false, lebar: false };
export const LW = () => layar.miring ? innerHeight : innerWidth, LH = () => layar.miring ? innerWidth : innerHeight;
export const PX = e => layar.miring ? e.clientY : e.clientX, PY = e => layar.miring ? innerWidth - e.clientX : e.clientY;
const D = document, tegak = () => innerHeight > innerWidth, ngenteni = t => new Promise(q => setTimeout(q, t));
let aturan = null, asli = '', kabari = () => {}, nomer = 0;
const golekAturan = () => { if (aturan) return aturan; for (const s of D.styleSheets) { let l; try { l = s.cssRules; } catch { continue; } for (const q of l) if (q.media && /landscape/.test(q.media.mediaText)) { aturan = q; asli = q.media.mediaText; return q; } } };
function pasang() {
  const m = layar.lebar && tegak() && !layar.ngenteni, b = D.body; layar.miring = m; b.classList.toggle('miring', m); b.classList.toggle('lebar', layar.lebar);
  const a = golekAturan(); if (a) a.media.mediaText = m && innerWidth <= 520 ? 'all' : asli;
  b.style.width = m ? innerHeight + 'px' : ''; b.style.height = m ? innerWidth + 'px' : ''; b.style.transform = m ? `translateX(${innerWidth}px) rotate(90deg)` : ''; kabari();
}
export function siapLebar(f) { kabari = f; addEventListener('resize', pasang); D.addEventListener('fullscreenchange', () => { if (!D.fullscreenElement && layar.penuh) { layar.penuh = layar.lebar = false; pasang(); } }); }
export async function gantiLebar() {
  const n = ++nomer; layar.lebar = !layar.lebar;
  if (!layar.lebar) { layar.penuh = false; try { screen.orientation?.unlock?.(); } catch {} if (D.fullscreenElement) await D.exitFullscreen().catch(() => {}); pasang(); return false; }
  layar.ngenteni = true;
  const e = D.documentElement; try { if (e.requestFullscreen) { await Promise.race([e.requestFullscreen({ navigationUI: 'hide' }), ngenteni(900)]); layar.penuh = !!D.fullscreenElement; } } catch {}
  if (n === nomer) { try { if (screen.orientation?.lock) await Promise.race([screen.orientation.lock('landscape'), ngenteni(700)]); } catch {} }
  for (let i = 0; i < 5 && layar.penuh && tegak() && /^landscape/.test(screen.orientation?.type || ''); i++) await ngenteni(120);
  layar.ngenteni = false; pasang(); return layar.lebar;
}
