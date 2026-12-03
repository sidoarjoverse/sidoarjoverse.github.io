// Musik latar peta: muter sakwise ketukan/klik pertama (browser ora oleh autoplay), iso dipateni (diinget nang browser)
const KEY = 'sv_musik';
const VOL = 0.35;
let au = null, nyala = localStorage.getItem(KEY) !== '0', fade = null;
function aturVol(target, ms = 1200) {
  clearInterval(fade); if (!au) return;
  const awal = au.volume, t0 = performance.now();
  fade = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms); au.volume = awal + (target - awal) * k;
    if (k >= 1) { clearInterval(fade); if (target === 0) au.pause(); }
  }, 50);
}
function puter() {
  if (!nyala) return;
  if (!au) { au = new Audio('aset/audio/latar.mp3'); au.loop = true; au.volume = 0; au.preload = 'auto'; }
  au.play().then(() => aturVol(VOL)).catch(() => {});
}
function lirih() { if (au && !au.paused) aturVol(0, 400); }
export function pasangMusik(tombol) {
  const gambar = () => { tombol.textContent = nyala ? '🔊' : '🔇'; tombol.setAttribute('aria-label', nyala ? 'Pateni musik' : 'Uripno musik'); tombol.title = tombol.getAttribute('aria-label'); };
  gambar();
  tombol.onclick = e => { e.stopPropagation(); nyala = !nyala; localStorage.setItem(KEY, nyala ? '1' : '0'); gambar(); nyala ? puter() : lirih(); };
  const pertama = e => { if (e.target === tombol) return; puter(); ['pointerdown', 'keydown'].forEach(n => removeEventListener(n, pertama, true)); };
  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, pertama, true));
  document.addEventListener('visibilitychange', () => { document.hidden ? lirih() : puter(); });
}
export const musik = { lirih, puter };
