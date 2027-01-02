# SidoarjoVerse: panduan proyek untuk Claude

Kota virtual Sidoarjo bergaya 3D bulat menggemaskan yang **dibangun dari komentar netizen**.
Akun: @sidoarjoverse · Website: https://sidoarjoverse.github.io · Admin: /admin.html
Bahasa komunikasi dengan pemilik: **Bahasa Indonesia**, santai dan jelas (pemilik bukan programmer).

## Konsep media sosial (jangan diubah tanpa persetujuan pemilik)
- Follow = jadi warga. Komen dengan like terbanyak, besok dibangun. Seri harian "DAY X".
- DAY otomatis: Admin → Umum → "Tanggal DAY 1" (`kota.day_mulai`); `hitungDay()` di `js/data.js` (ganti 00.00 WIB).
- Mode Ramai (`js/ramai.js`): warga online saling terlihat + sapa pakai kalimat template/emote (tanpa chat bebas), via Supabase Realtime broadcast (tanpa SQL). Uji: `?ramai=uji`.
- Website: peta 3D, KTP warga (tanpa PIN), klasemen 18 kecamatan, Pemilu (1 KTP = 1 suara), donasi, mode jalan-jalan.
- Event bertahap sesuai follower: 1.000 = Pemilihan Ketua RT, 3.000 = Camat Verse, 5.000 = sponsor/ruko mitra, 10.000 = Wakil Kepala Kota.
- Tetap fiktif & sopan: tanpa politik nyata, SARA, nama pejabat/merek asli. Jangan meniru karakter/nama/kalimat akun lain: hanya format yang boleh mirip. Pengecualian: **@sekolahbebaz resmi collab** (Nov 2026; sumbangan 100 juta di cerita = fiktif) — nama/sekolahnya boleh tampil sesuai kesepakatan pemilik.

## Cak Darjo (WAJIB konsisten), desain Gen Z (sejak 7 Nov 2026)
Dibuat oleh `makeCakDarjo()` di `js/world.js` (satu sumber untuk website, video, gambar). Jangan buat versi lain.
Gaya "figur premium": kepala bulat, tubuh proporsional & ramping, material matte. Rambut textured crop berponi, **kacamata bulat**,
kulit terang (`#ecc39b`), **kaos putih + kemeja batik udang-bandeng terbuka berkancing** (warna `navy`; pilihan lain: sage/lilac/biru di `PALET_BATIK`),
celana gelap, **sneakers putih**, **jam tangan emas** (kiri), **tongkat komando** (tangan kiri). Tanpa peci, tanpa kumis, tanpa selempang, tanpa akuarium.
Ekspresi (`EKSPRESI`): normal, senang (tertawa + gigi), nyengir, skeptis, marah, sedih, kaget, bosan, panik, tidur. Dipakai per baris naskah: `"ekspresi": "senang"`.
Sifat ramah, lucu, sedikit ngenes. Bicara Indonesia + Suroboyoan ringan ("rek", "sampeyan", "sesuk tak bangun").

**Loro versi (keputusan pemilik, 31 Des 2026):**
- **Game Keliling = REALIS**: avatar `darjo` nang `keliling/` (Microsoft Rocketbox, MIT; rambut side part, kacamata bunder, batik udang-bandeng, jam emas). Model lawas `darjo.glb` wis dibuwak.
- **Konten/video = "rai B + tangan alus"**: `alat/darjo-konten/awak.js` (proporsi anatomi, rambut poni textured, tangan alus). Durung disambung nang alur `js/video.js`; sadurunge kuwi video isih nganggo `makeCakDarjo()`.

## Gaya visual (premium)
Tone mapping ACES, cahaya hangat + bayangan lembut, langit bergradasi + kabut, palet pastel; rumput/bunga/batu instanced, pohon & awan low-poly bersegi.
Mode ringan otomatis untuk HP (`RINGAN` di `createWorld`). Papan pengumuman di peta (`kota.papan`, diatur Admin → Umum).

## Membuat video (alur standar)
1. Pemilik mengirim tabel script (dari ChatGPT) atau ide → ubah ke `video/<nama>/naskah.json`
   (format: lihat contoh di bawah; kamera: closeup | medium | mundur | udara | atas | ayam | bangunan:<id>;
   pose: bicara | senyum | melambai | menoleh; ekspresi: lihat daftar di atas; stiker: pil, papan, judul, kartu_teks, ide, lahan, aturan, stempel, follow, url, komen, konfeti;
   sfx: pop | whoosh | krik | tada | stempel).
2. `bash alat/buat-video.sh video/<nama>` → suara ElevenLabs + render 1080×1920 + audio + `SidoarjoVerse-<nama>.mp4` + `cover.jpg`.
   Rekaman suara dari pemilik: potong per baris jadi `vo01.wav…`, lalu `SUARA_OPSI=--rekaman bash alat/buat-video.sh video/<nama>`.
3. Uji cepat beberapa frame dulu: `node alat/render.js video/<nama> 30,300,600` (server: `python3 -m http.server 8080` di root repo).
4. Kirim MP4 ke pemilik. Folder `video/` tidak di-commit (gitignore).
- **Subtitle = persis kata yang diucapkan** (kolom Subtitle ChatGPT diabaikan; `subtitle_khusus: true` untuk pengecualian).
- Suara: ElevenLabs (key tersimpan di environment, header `xi-api-key: proxy-injected`), model `eleven_multilingual_v2`.
  Suara resmi: **Bagas** (minta Voice ID ke pemilik jika belum ada di `naskah.json` → `"suara"`). Cadangan: Adam `pNInz6obpgDQGcFmaJgB`.

Contoh satu baris naskah:
```json
{"tts": "Komen dengan like terbanyak, sesuk tak bangun!", "kamera": "closeup", "pose": "bicara",
 "stiker": [{"jenis": "aturan"}], "sfx": "stempel"}
```

## Teknis singkat
- Situs statis (GitHub Pages, repo `sidoarjoverse/sidoarjoverse.github.io`, branch `main`) + Supabase (`js/config.js`, key publishable boleh publik).
- SQL: `supabase/schema.sql` (sudah), lalu `02-pemilu.sql` dan `03-rumah.sql` (pemilik perlu menjalankan berurutan di SQL Editor bila belum).
- Rumahku: admin → Bangunan → "Buat 1 blok perumahan" (6 rumah `huni: true`); warga klik rumah → Tempati / Masuk rumah (`js/rumah.js`, interior 3D).
- Game Keliling 3D: `keliling/` (three.js, multiplayer Supabase Realtime `keliling-<kamar>`). Papan iklan/endorse: isi `keliling/data/iklan.json`. Kabeh bahan `bahanLemah` kudu duwe `customProgramCacheKey`.
- Uji di localhost dengan `?demo` agar tidak menyentuh database asli.
- Folder rencana `konten-30-hari/` dan `roadmap-fitur/` sengaja tidak di-commit (repo publik).

## Aturan video: musik latar
Setiap video memakai musik latar `video/_musik/latar.mp3` (ambient piano, dari pemilik; folder video/ tidak di-commit), otomatis dicampur oleh `alat/audio.py`:
pelan ±22% dan turun ke ±11% saat ada suara VO, supaya tidak mengganggu VO/sfx. Matikan dengan `"musik": false` di naskah.json.

## Aturan video: cover/thumbnail
Setiap video diberi cover 1080×1920 gaya "episode" (label kuning miring di kiri atas, chip tag, judul besar putih+kuning di bawah, latar adegan 3D dari video):
`node alat/sampul.js video/<nama> '{"bg":"frame.jpg","badgeAtas":"SIDOARJOVERSE","badge":"EPISODE 14","chips":["…"],"judul":"Baris<br><span>KUNING</span>"}'` → `video/<nama>/sampul.jpg`.
**Otomatis:** isi `"sampul": {"t": <detik latar>, "badge": "EPISODE N", "chips": [...], "judul": "..."}` di `naskah.json`; `buat-video.sh` lalu membuat `sampul.jpg`, `SidoarjoVerse-<nama>-shorts.mp4` (cover 1 detik di awal) dan `-kecil.mp4` (720p).
Saat unggah lewat Tebar (WAJIB tiap video): IG & TikTok → video biasa + `cover_media_id` = sampul.jpg; YouTube Shorts → file `-shorts.mp4`.

## Aturan video: keterangan episode
Setiap video WAJIB dibuka dengan keterangan episode. Isi `"episode": N` (dan opsional `"seri": "..."`) di `naskah.json`: video.js menampilkan kartu "EPISODE N" di 2,6 detik pertama + lencana "EPS N" di samping DAY. Baris kedua naskah menyebut "Sidoarjo Vers, episode …". Video peluncuran = Episode 4.

## Aturan video: nama akun di kartu komen
Nama akun pada kartu komen/protes di video (stiker `protes`, `tumpuk`, `komen`) memakai **username acak yang terlihat normal** (mis. `@dindaayu.07`, `@rizalfahmi_`, `@bagus_wicak`), **jangan** dibuat sesuai isi komentarnya (mis. `@offroad.waru99` untuk komen jalan) karena terlihat dikarang. Jangan pakai username yang sama berulang-ulang antar episode.

## Aturan video: kalimat perkenalan (template tiap video)
Setiap video (episode maupun spesial) memuat kalimat perkenalan setelah hook / setelah menyebut episode, supaya penonton baru langsung paham:
> "Gawe sampeyan sing durung ngerti: iki Sidoarjo Vers, kota impian sing dibangun teko komen-komen kalian!"
Visual baris ini **selalu montase dunia Keliling Sidoarjo** (ing ngisor), tanpa Cak Darjo, **tidak mengikuti suasana video** (mis. walau adegan lain malam/lampu mati).
Di naskah, baris itu diberi stiker `{"jenis": "kenalan"}` (kartu "🏙️ KENALAN SIK, REK! · SidoarjoVerse · kota impian sing dibangun teko komen kalian").

**Visual kalimat perkenalan = MONTASE DUNIA KELILING SIDOARJO (wajib sejak 31 Des 2026, perintah pemilik):** rekaman teko game Keliling, `alat/intro-keliling/montase.mp4`. Urutan: monumen Jayandaru teko ngisor → stadion → stasiun → **alun-alun teko dhuwur** → bengi neon karo papan "Komen sekarang, besok dibangun" (pas kata "dibangun teko komen"). Alun-alun WAJIB ono.
Otomatis: baris sing nganggo stiker `kenalan` langsung diganti montase iki (`montase()` nang `js/video.js`; frame dibongkar `alat/intro-keliling/siap.sh`). Ora usah `kamSeq` maneh; montase lawas (`alat/intro-montase.json`) ora dienggo. Video kompositor (Keliling): jupuk frame teko `video/_intro/`. Ganti sudut: `shots.js` + `rek.js` nang folder kuwi.

**Latar Cak Darjo = ALUN-ALUN (wajib sejak Alun-alun dibukak, EP26):** naskah `"panggung": [-50, -78, 1.5708]` → closeup/medium/papan/mundur/udara + posisi Cak Darjo dipindah nang alun-alun (mburine monumen Jayandaru).



## Tata kota anyar (Des 2026)
Peta ora nurut OSM maneh: `js/sidoarjo-data.js` digawe `alat/tata-anyar.py` (input: data asli lawas, cek git history). Dalan kotak-kotak (protokol x=0 & z=0, kisi 240, dalan kota ±120 njero ring ±240, tol x=360), rel x=-180 + cabang Krian z=-180, mung kali gedhe (lebar ≥14). Kota lama mung prapatan protokol (LINES=[0], ora onok kali). Bangunan khusus: alun-alun (-70,-80), Festival Mitra (76,80), Benang Merah (180,80), Kantor Pembangun (-76,76), GOR (180,-180), Stasiun (-167,-150, rot 90), gapura nyabrang dalan (rot 90 = dalan kulon-wetan).

## Aturan video: sinematik (WAJIB sejak EP32, Des 2026)
Supaya video urip & ora monoton (referensi: shot cendhak, sudut gonta-ganti, bokeh, transisi lewat obyek):
- **Bokeh alus** (`js/bokeh.js`): saben baris `"bokeh"` **0.2–0.35** (closeup 0.3, motor/aktor 0.35, drone 0.2). Ojok luwih teko 0.35. Fokus otomatis nang Cak Darjo / titik sing didelok; `"fokus": meter` gawe ngatur dhewe.
- **Variasi kamera**: saben kalimat **2–3 sudut** (±1,5–3 detik per shot), ojok siji shot dowo.
  - Shot `kam`: pakai `"kamSeq": [[pos,lihat,pos2,lihat2], ...]` + `"kamBagi": [0, 0.34, 0.67]` (gerak alus) + `"kamFov": [52, 42, 34]`.
    Urutan apik: low angle teko ngisor → muter/geser sisih → closeup detail.
  - Shot aktor (`vlog`): `"potong": [{"mulai": 0.36, "mode": "rendah", ...}, {"mulai": 0.68, "mode": "mburi", ...}]`.
    Mode: samping, ngarep, selfie, pov, **rendah** (ngisor ngarep, ndangak), **mburi** (ngetutno), **orbit** (`"dari"`/`"ke"` derajat).
- **Transisi lewat obyek** (`"wipe": "cagak" | "wit" | "tembok" | "godhong" | "godhongTibo" (siji godhong gedhe tibo) | "manuk" (siji manuk mabur)`, `"wipeArah": 1|-1`) nang 3–4 pergantian adegan per video. Baris sing nganggo wipe ora usah `fade`.
- Variasi ukuran shot sak video: wide/drone, medium, closeup, low angle, ngetutno mburi, detail.
- Uji disik 10 detik (`node alat/render.js video/<nama> <daftar frame>`), lagek render full.

## Aturan video: jeneng pemain (WAJIB nang video bal-balan / Piala Delta, sejak EP34)
Saben pemain sing ketok nang video kudu ono papan jeneng nang dhuwur sirahe: `"pemain": [{"pos": [x,z], "hadap": [x,z], "jeneng": "@username", "kec": "Balongbendo", "kaos": "#e63946", "nendang": 0.5}, {"pos": [...], "jeneng": "Kiper", "kec": "Tarik", "kiper": true, "loncat": 0.55, "arah": -1}]` + bal opsional `"bal": {"dari": [x,z], "ke": [x,y,z], "mulai": 0.5}`.
Papan jeneng ukurane tetep nang layar lan dirender sakwise bokeh (tetep cetha). Pemain jupuk teko penendang asli (username acak normal yen ora onok). GOR: gawang x=180±17.4, z=-180; titik penalti ±11 m teko gawang. Conto: `video/uji-pemain/`.

## Aturan video: opening Cak Darjo MLAKU (sejak EP35, Des 2026; moge wis ora wajib, pemilik: "elek")
Baris pertama (hook) saben video: Cak Darjo **mlaku alon** (±1,5 m/detik, ±9 m sak baris) karo shot sinematik, ORA numpak moge/motor:
`"aktor": {"darjo": [[x1,z1],[x2,z2]], "y": <dhuwur lemah>}, "bokeh": 0.35, "vlog": {"mode": "samping", "jarak": 7.5, ..., "potong": [{"mulai": 0.3, "mode": "rendah", ...}, {"mulai": 0.62, "mode": "orbit", "dari": 60, "ke": -30, ...}]}` + judul EPISODE nang kono. Conto: `video/ep35-16-besar/gen.py` (mlaku nang track GOR, `"y": 0.34`).

## Aturan video: bal-balan / GOR (sejak EP35)
- Suasana **sore** (`jam` ±16.8), **ora bengi**. Lampu stadion **murup** lan tribun **kebak suporter**: naskah `"balbalan": {"x": 180, "z": -180, "pemain": false, "lampu": true, "rame": true}`; baris gol: `"sorakGor": true`.
- Cak Darjo oleh nganggo **klambi bal** mung nek pemilik njaluk (video iku tok): naskah `"darjoOpt": {"batik": null, "kaos": null, "jersey": {"warna": "#1f6fb2", "garis": "#ffd166", "nomer": "10", "jeneng": "DARJO"}}`.

## Aturan video: perayaan juara (sejak EP37)
Naskah `"podiumJuara": {"x":180,"z":-180,"judul":"🏆 JUARA PIALA DELTA","sub":"SIDOARJOVERSE · 2026"}` → panggung bunder + podium 1-2-3 + gapura banner (katon mung nang baris `"podium": true`; lantai panggung y=1.21, podium 1/2/3 = 2.55/2.1/1.8).
Baris: `"kembangApi": {"r":24,"tiap":0.3,"pusat":[x,y,z]}`, `"lompatGor": true` (tribun loncat + tangan munggah), `"piala": [[0,"darjo"],[0.3,"darjo"],[0.42,"pemain",0]]`, `"serah": [0,0.42]` (Cak Darjo nyerahno), pemain `"angkat": 0.42`.
Stiker oleh `"sampai": detik` (ilang). Bal nang GOR: `"bal": {..., "y0": 0.4}`. Melambai: `"lambai": [f0,f1]`. Conto: `video/ep37-juara/gen.py`.

## Game Keliling: versi entheng + cara mbalekno (Des 2026)
- `keliling/` = asil bangunan (`a/<jeneng>.<hash>`), ojok diedit langsung. Sumber: `alat/keliling-sumber/` (game/ + bangun/). Mung `keliling/data/iklan.json` sing oleh diedit langsung (lan sumbere dipadhakno).
- **Yen pemilik ngomong "kembalikan" (versi sadurunge): WAJIB langsung dilakoni, ora usah takon maneh:** `bash alat/keliling-sumber/kembali.sh` (mbalekno `keliling/` nang commit `778df35`), banjur commit + push + cek situs urip.

## Keliling Surabaya (SurabayaVerse, wiwit Jan 2027)
- Game kembaran: `keliling-surabaya-uji/` (asil bangunan, ojok diedit langsung), sumber `alat/keliling-surabaya/` (waca BACA.md). Tahap 1 = Tugu Pahlawan; sabanjure Jembatan Merah, Tunjungan, Balai Pemuda.
- Tokoh utama: **Cak Suro** (udeng batik, jaket ireng lis emas "SUROBOYO"), jeneng durung disetujoni pemilik. Cak Darjo mung ing Sidoarjo. Lambang: semanggi emas (dudu bandeng). Patung Suro & Boyo = rancangan dhewe.
- Simpenan `sb_keliling`, kanal `keliling-sby-*`: kapisah saka Sidoarjo.
