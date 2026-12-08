// Daftar model bangunan yang tersedia (harus sama dengan TIPE di world.js).
export const TIPE_LIST = [
  { id: 'rumah', label: 'Rumah' }, { id: 'perumahan', label: 'Perumahan (6 rumah)' }, { id: 'gapura', label: 'Gapura' },
  { id: 'alunalun', label: 'Alun-alun' }, { id: 'alunalunsda', label: 'Alun-alun Sidoarjo (megah: Monumen Udang Bandeng, Masjid, Pendopo)' }, { id: 'gapuramegah', label: 'Gapura Megah (+ papan nama penyumbang)' }, { id: 'pohonbesar', label: 'Pohon Besar (+ papan nama penyumbang)' }, { id: 'tuguemas', label: 'Tugu Emas (hadiah juara Piala Delta)' }, { id: 'baliho', label: 'Baliho Iklan (endorse: isi gambar + link)' }, { id: 'tuguplakat', label: 'Tugu Cilik (+ papan nama penyumbang)' }, { id: 'tamanpenghargaan', label: 'Taman Penghargaan Penyawer (9 kapling)' }, { id: 'pendopo', label: 'Pendopo / Balai' }, { id: 'masjid', label: 'Masjid' },
  { id: 'pasar', label: 'Pasar' }, { id: 'sekolah', label: 'Sekolah' }, { id: 'sekolahelite', label: 'Sekolah Elite (megah)' }, { id: 'puskesmas', label: 'Puskesmas' },
  { id: 'warung', label: 'Warung' }, { id: 'posronda', label: 'Pos Ronda' }, { id: 'tambak', label: 'Tambak' },
  { id: 'sawah', label: 'Sawah' }, { id: 'candi', label: 'Candi' }, { id: 'tugu', label: 'Tugu' },
  { id: 'lapangan', label: 'Lapangan Bola' }, { id: 'stadion', label: 'Stadion / GOR Delta (megah)' }, { id: 'stasiun', label: 'Stasiun Kereta' }, { id: 'kantor', label: 'Gedung / Kantor' }, { id: 'toko', label: 'Toko Mitra (Google Maps + WA)' }, { id: 'festivalmitra', label: 'Festival Mitra (18 kios + panggung)' }, { id: 'pemancingan', label: 'Pemancingan Pusat SidoarjoVerse (gedhe, resmi)' }, { id: 'kolampancing', label: 'Kolam Pancing' }, { id: 'museum', label: 'Penerbit Benang Merah (gedung + galeri)' }, { id: 'tugudarjo', label: 'Tugu Cak Darjo (patung + plakat)' }, { id: 'komplekapt', label: 'Komplek Apartemen (aspal, gerbang + satpam + palang, fasum)' }, { id: 'apartemen', label: 'Apartemen futuristik (menara 25 lantai × 20 unit, warga iso tempati unit)' }, { id: 'pembangun', label: 'Kantor Pembangun Kota (@denypm.id)' },
];

// Perumahan warga: 25 kavling (1 kavling = 1 blok = 40 rumah → 1000 rumah), masing-masing di letak asli perumahannya di Sidoarjo.
// Kavling 37 × 54 m, pintu masuk (gapura) di sisi +z menghadap jalan. Rumah berteras, jarak antar rumah 4,6 m.
import { SDA } from './sidoarjo-data.js';
export const KAV_W = 37, KAV_D = 54;
// 25 kavling di letak asli perumahannya di Sidoarjo (data OpenStreetMap; digeser sedikit bila bertabrakan dengan jalan/sungai/kavling lain)
export const KAVLING_PERUMAHAN = SDA.kavling.map(k => ({ x: k.x, z: k.z, n: k.n }));
export const NAMA_PERUMAHAN = SDA.kavling.map(k => k.n);
// tata letak 40 rumah di dalam kavling (koordinat lokal): 4 deret × 10 rumah menghadap 2 jalan paving (x = ±10)
export function tataRumahBlok() {
  const kolom = [[-15.3, 270], [-4.7, 90], [4.7, 270], [15.3, 90]], hasil = [];
  kolom.forEach(([x, rot]) => { for (let i = 0; i < 10; i++) hasil.push({ x, z: 18.5 - i * 4.6, rot }); });
  return hasil;
}

// kendaraan sepaket dengan rumah perumahan (tetap per rumah, dihitung dari id rumah)
export const KENDARAAN = {
  mobil: { label: '🚗 Mobil', bobot: 28 }, motor: { label: '🛵 Motor', bobot: 26 }, pickup: { label: '🛻 Pikap', bobot: 10 },
  becak: { label: '🛺 Becak', bobot: 12 }, gerobak: { label: '🛒 Gerobak', bobot: 12 }, sepeda: { label: '🚲 Sepeda', bobot: 12 },
};
export function kendaraanRumah(id) {
  let h = 2166136261; for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const tot = Object.values(KENDARAAN).reduce((a, k) => a + k.bobot, 0); let x = ((h >>> 0) % 1000) / 1000 * tot;
  for (const [j, k] of Object.entries(KENDARAAN)) { if ((x -= k.bobot) < 0) return j; }
  return 'mobil';
}

// KOMPLEK APARTEMEN: lebar 100 m, dowo gumantung jumlah baris menara (b.baris, default 4 → 8 menara: kiwa A,C,E,G · tengen B,D,F,H)
// tata lokal (ngarep/gerbang = +z): gerbang 18 m, saben baris 32 m, fasum 58 m nang mburi
export const KOMPLEK_W = 100;
export function ukuranKomplek(b) { const n = Math.max(1, Math.min(8, +b.baris || 4)); return { W: KOMPLEK_W, D: 18 + n * 32 + 58, n }; }
export function slotMenaraKomplek(b) {
  const { D, n } = ukuranKomplek(b), r = (+b.rot || 0) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), hasil = [];
  for (let k = 0; k < n; k++) for (const sisi of [-1, 1]) {
    const lx = sisi * 26, lz = D / 2 - 18 - 16 - k * 32, huruf = String.fromCharCode(65 + k * 2 + (sisi > 0 ? 1 : 0));
    hasil.push({ huruf, lx, lz, x: +b.x + lx * cs - lz * sn, z: +b.z + lx * sn + lz * cs, rot: ((+b.rot || 0) + (sisi < 0 ? 270 : 90)) % 360 });
  }
  return hasil;
}
