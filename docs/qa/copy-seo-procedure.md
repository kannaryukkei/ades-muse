# Prosedur Copy + SEO — Fase 15 Bagian C (Pekerja 3)

Sumber: **copywriting** dan **seo-audit** (`coreyhaines31/marketingskills`,
MIT; SKILL.md + referensi dibaca penuh di Bagian A/B). Bagian yang bisa
dieksekusi mesin hidup di `scripts/qa-copy-seo.mjs` (CP01–CP07, SE01–SE10);
dokumen ini memegang bagian proseduralnya — yang butuh penilai manusia.

## Step 3 — Protokol penulisan copy (copywriting)

### 1. Diagnose A/B/C sebelum menulis

- **A — blank/slop:** bangun argumen dari brief, jangan karang fakta.
- **B — ada voice asli:** pertahankan argumen + kosakata, perbaiki lead
  yang terkubur / AI tells / struktur.
- **C — point edit:** ubah hanya yang diminta + minimum sekitarnya.

### 2. Decompose-and-lock

Pecah halaman jadi unit bernama (headline, subhead, CTA, tiap section),
tiap unit 2–3 kandidat → simpan terbaik → perbaiki cacat terburuk →
kunci; rakit, baca sekali untuk flow.

### 3. Three-question gate — per baris (CP06, MANUAL, stranger test)

(a) Bisakah pembaca membayangkannya (gambar/spesifik, bukan abstraksi)?
(b) Bisa dibuktikan benar/salah (falsifiable — "best-in-class" gagal)?
(c) Swap test — bisakah kompetitor menulis kalimat persis ini? Jika ya,
gagal. **2 dari 3 = pertajam; ≤1 = tulis ulang dari fakta atau tandai
`[NEED: …]`.** Gate ini tidak bisa diputuskan statik; jalankan sebagai
stranger test pada H1/subhead/tiap heading section.

### 4. Klaim harus bisa didukung

Klaim yang ditolak harus menyebut unlock-nya (bukti apa yang membuka
klaim itu: ekspor ulasan, kebijakan garansi tertulis, sertifikasi, studi
yang bisa dikutip). 4 jalan klaim tak didukung menyelinap kembali
(cek CP04 + qa-taste-pregate T09):

1. Kondisi fakta dipotong ("Up to 40% off annual plans" → "Up to 40% off").
2. Implikasi dinyatakan sebagai fakta ("Syncs every hour" ≠ "always up to date").
3. Versi lebih lunak dari klaim yang ditolak ("trusted by many").
4. Kredensial yang tak dipasok ("licensed/certified/expert").

### 5. Formula headline (5 keluarga)

Lihat `data/patterns/copywriting-headline-formulas.json`. Isi slot dengan
spesifik — formula tanpa spesifik adalah template.

## Step 6 — Prosedur audit SEO (seo-audit)

- Urutan prioritas audit: crawlability & indexation → fondasi teknis →
  on-page → kualitas konten → otoritas/link.
- Ambang angka: `data/patterns/seo-audit-thresholds.json` (SE01–SE10).
- **Peringatan schema (SE09):** fetch statis / curl TIDAK bisa mendeteksi
  JSON-LD yang di-inject JS. "No schema found" dari HTML mentah adalah
  temuan palsu; cek schema harus dari DOM hasil render (qa-site,
  Playwright).
- Satu juara SEO per build: seo-audit adalah juara; ai-seo tetap ANTRE
  (cadangan — cek GEO `qa.geo-*` hanya setelah `qa.seo-*` mendarat).
- Penantang tercatat: `mykpono/ultimate-seo-geo` (71 rilis, MIT, scored
  audits + GitHub Action) boleh menggantikan juara lewat tanding per
  sub-tuas bila `qa.seo-*` butuh skor otomatis.

## Pengecualian tertulis user (12 Des ~16:45)

Contoh fiktif ber-label **"Contoh — ilustrasi, bukan klien nyata"**
DIIZINKAN. Bukti karangan tanpa label tetap FAIL (T09/F06 di W2).
Skrip ini tidak mem-FAIL-kan contoh berlabel.
