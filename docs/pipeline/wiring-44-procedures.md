# Prosedur Pipeline Wiring-44 — Fase 15 Bagian C (Pekerja 3)

Prosedur tahap pipeline untuk repo LAYAK MASUK yang sifatnya prosedural
(bukan cek mesin). Yang bisa dieksekusi mesin hidup di skrip QA
(`scripts/qa-*.mjs`) dan `data/patterns/`; dokumen ini memegang sisanya
dan membedakan dengan jujur mana yang dieksekusi mesin vs prosedural.

Peta lengkap 44 repo: `WIRING_44.md` (root clone ini).

## Step 1 — Brief

### grill-me (mattpocock/skills, MIT, skor 4) — PROSEDURAL

Wawancara pra-brief, **BUKAN QA**. Aturan (dibaca penuh dari
`grill-me.md`):

- **Ronde = frontier:** tiap ronde menanyakan seluruh pertanyaan yang
  prasyaratnya sudah terjawab — tidak pernah menanyakan hal yang
  bergantung pada jawaban yang belum didengar. Sesi berakhir saat
  frontier kosong (tidak ada asumsi tak terucap yang tersisa).
- **"I don't know" adalah jawaban sah** — pertanyaan yang tak bisa
  dijawab adalah sinyal untuk prototipe, bukan untuk menebak.
- **Deteksi ungrillable:** pertanyaan seperti "satu form panjang atau
  tiga halaman?" tidak bisa dijawab dengan bicara — berhenti menggrill,
  bangun prototipe sekali pakai, kembali dan jawab satu baris.
- **Mode kegagalan bernama: pasif** — menjawab "setuju" 40× menghasilkan
  rencana yang ditulis agen dan diangguk user; sesi tanpa pushback adalah
  sesi yang tidak dibutuhkan.
- Stateless, dipanggil user (`/grill-me`), di percakapan fresh, tanpa
  file/workspace; hasil akhirnya adalah ide yang lebih jelas di kepala
  user, lalu diserahkan ke penulisan spek.
- Diskrepansi dicatat, bukan diratakan: registry menyebut "maks 3 ronde";
  dokumen sendiri tidak menulis angka 3 — aturannya "berakhir saat
  frontier kosong", sesi biasa ±46 pertanyaan / 4 ronde.
- Status jujur: pemakaian ADES masih planned — eksekusi pertama pada
  brief nyata adalah pembuktiannya.

### pdf (Anthropic skills/pdf, Apache-2.0) — UTILITAS PENDUKUNG pra-Step 1

Baca/ekstrak teks dan tabel PDF, gabung, pisah, putar halaman, watermark,
buat PDF baru, isi form, enkripsi/dekripsi, ekstrak gambar, OCR pada PDF
hasil scan. Satu-satunya relevansi ADES: **membaca brief klien berformat
PDF** → teks/tabel untuk Step 2. Bukan pola/cek/runtime halaman.

## Step 2 — Look at real websites

### firecrawl (AGPL-3.0) — METODE, bukan tool

Situs referensi dibaca sebagai **markdown bersih** sebelum arah desain
dipilih — konten bersih untuk analisis, bukan untuk disalin. Batas lisensi:
core AGPL-3.0 — yang dipakai METODE-nya (atau API/MCP resmi), **JANGAN
salin kode core** ke proyek klien. Repo pindah `mendableai/firecrawl` →
`firecrawl/firecrawl` — URL lama jangan dipakai. Yang dieksekusi di repo
ADES adalah `scripts/reference-inspector.mjs` (Playwright), bukan
Firecrawl — Firecrawl adalah optional aid.

### screenshot-to-code (MIT) — METODE bedah referensi

Bedah screenshot referensi menjadi struktur layout, hierarki, dan
komponen **SEBELUM coding** — memengaruhi keputusan layout, bukan
meng-emit layout. Butuh API key LLM (aplikasi full-stack + backend) —
sebagai pola proses, tidak dijalankan live di ADES. Binding copyright:
**jangan salin identitas referensi** (nama/brand/konten khas referensi)
— aturan QA anti-plagiarisme identitas.

## Step 3 — Write one direction

### penpot (MPL-2.0) — CHECKLIST handoff token

Token warna, spacing, dan layout **DISEPAKATI DULU** sebelum build —
kesepakatan token adalah gerbang Step 3 → Step 5. Platform desain
open-source (alternatif Figma, self-hosted) — dipakai sebagai ACUAN alur,
bukan dijalankan live di halaman. Tidak dieksekusi di repo — pola proses.

### copywriting — protokol Step 3

Lihat `docs/qa/copy-seo-procedure.md` (diagnose A/B/C,
decompose-and-lock, three-question gate, formula headline/CTA).

## Step 5 — Build (metodologi)

### superpowers (obra/superpowers, MIT, skor 5) — METODOLOGI, mengikat

Dibaca langsung dari clone (4 SKILL.md). Bukan subagent-driven execution
(tidak diadopsi apa adanya).

1. **TDD Iron Law** — "NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST".
   Tulis tes dulu, saksikan gagal, tulis kode minimal sampai lolos,
   refactor. "If you didn't watch the test fail, you don't know if it
   tests the right thing." Kode yang ditulis sebelum tes = hapus, mulai
   dari tes. Aturan ADES: tiap cek QA baru / perubahan compiler ditulis
   dulu sebagai tes yang gagal (cek baru harus gagal di output lama)
   sebelum implementasi — ditegakkan CR03.
2. **Verification-before-completion** — "Evidence before claims, always."
   Gate function: IDENTIFY (perintah apa yang membuktikan klaim ini?) →
   RUN (perintah penuh, segar) → READ (output + exit code + hitung
   kegagalan) → VERIFY → baru klaim. Klaim tanpa bukti verifikasi segar =
   pelanggaran proses, dicatat di laporan QA.
3. **Writing-plans** — rencana ditulis untuk executor yang belum pernah
   melihat codebase/spec: file + nama + signature + nilai exact dari
   spec + tes yang membuktikan tiap tugas; tiap tugas = unit terkecil
   yang punya siklus tes sendiri dan layak di-review terpisah; tiap
   langkah = satu aksi dengan hasil yang bisa dicek; header rencana
   wajib memuat Goal, Architecture, Tech Stack, Spec, Global
   Constraints, Review Focus.
4. **Systematic-debugging** — "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION
   FIRST": baca pesan error lengkap, reproduksi konsisten dulu, cek
   perubahan terakhir (git diff), instrumentasi di tiap batas komponen
   sebelum mengusulkan perbaikan; perbaikan gejala = kegagalan.

### ponytail (MIT, skor 3) — GATE LADDER sebelum kode/komponen baru

**Minimal-code ladder (7 rung):** sebelum menulis kode, menambah
dependensi, komponen, atau section baru, naiki ladder 7 rung dan
**BERHENTI di rung pertama yang bisa memikul beban**. Aturan ADES
(Fase 14): tiap pola/komponen/scaffold baru di compiler WAJIB melewati
ladder ini dan rung yang dipakai dicatat di project notes; komponen
existing diaudit dengan ladder yang sama. Ini penawar langsung untuk
temuan Fase 14 (23/67 pola mati, TorusKnot hardcode, scaffold lain cuma
11 baris override) — pola mati = pola yang tidak lolos ladder.
**Batasan kejujuran:** angka benchmark README ("-53% code" dst) adalah
klaim repo dari benchmark internalnya (39 tugas) — BUKAN fakta
terverifikasi; JANGAN dipakai sebagai target.

### security-and-hardening — checklist build Step 5

Lihat `docs/qa/security-procedure.md` §7 (subset situs statis).

## Step 6 — Render and verify (prosedur)

### webapp-testing (Anthropic, Apache-2.0) — PROSEDUR BAKU Step 6

Bukan tool baru: skill ini menyuruh agen menulis skrip Playwright
native — drivernya sama dengan juara (playwright). Aturan eksekusi
(dibaca penuh dari SKILL.md + scripts/ + examples/):

1. **Reconnaissance-then-action:** navigasi → tunggu `networkidle` →
   screenshot/inspect DOM → kenali selector dari state render → baru
   eksekusi aksi. Jangan menebak selector dari source.
2. **Pitfall bernama:** jangan inspect DOM sebelum `networkidle` pada app
   dinamis (JS belum jalan = bukti palsu).
3. **Jalur cepat HTML statis:** baca file HTML langsung untuk selector;
   hanya bila gagal, perlakukan sebagai dinamis.
4. **Helper sebagai black box:** `scripts/with_server.py` mengelola
   lifecycle server; jalankan `--help` dulu, jangan baca source-nya
   sebelum perlu.
5. Selalu `browser.close()`; selector deskriptif (`text=`/`role`/ID);
   tangkap log console saat automasi.
6. Pola cek QA: networkidle-gate + console-log capture.

Tidak menambah dependensi (Playwright sudah ada); yang masuk adalah
urutan kerjanya. Eksekusi pertama di Step 6 adalah pembuktiannya.

### Sudah masuk — dikonfirmasi, bukan di-wire ulang

- **axe-core** (MPL-2.0, juara `qa.a11y`): a11y sebagai **FLOOR, bukan
  verdict** — di-inject saat QA (`scripts/qa-site.mjs:2153`,
  `axe.min.js` dari node_modules), run gagal = MINOR + "a11y NOT fully
  verified", tidak pernah menggagalkan verdict sendirian. Batas lisensi:
  MPL-2.0 file-level copyleft — aman dipakai QA-only, **jangan bundle
  kodenya ke halaman tamu**.
- **playwright** (Apache-2.0, juara `qa.browser-review`): driver tunggal
  — `chromium.launch()` per viewport (`qa-site.mjs:1184`,
  `qa-commercial.mjs:378`), screenshot, console-error gate, cek overflow
  + kontras render, interaksi live. Prinsip: driver menguji render,
  **tidak mengubah render**.
- **web-vitals** (Apache-2.0): pengukur performa nyata (LCP/CLS/INP) —
  `scripts/measure-web-vitals.mjs` (Playwright + `web-vitals.iife.js`
  5.3.0 di-vendor di `scripts/vendor/`); angka dicatat di laporan.
  Alat QA-time, TIDAK ada `<script>` web-vitals yang di-emit ke halaman.
  Cek RT10 memverifikasi laporan terakhir tercatat.

## Step 7 — Handover

### storybook (MIT) — KATALOG KOMPONEN handover packet

Katalog komponen = tiap komponen didokumentasi dengan nama + fungsi +
**STATE**-nya: Button (default/hover/active/ready/success), Option
(unchecked/checked), Badge (live), Stat Pill (live), Accordion FAQ
(tertutup/terbuka), Meter (80%/100% penuh). Pattern-only — Storybook
sebagai toolchain berat (monorepo, install multi-MB) **JANGAN** jadi
dependensi runtime; yang dipakai polanya, bukan toolnya. Sudah dirujuk
`docs/ades-playbook.md` §6.

## Supporting — meta / operator (bukan langkah halaman)

### skill-creator (Anthropic, Apache-2.0) — EVAL LOOP untuk cek/pola baru

Dibaca langsung dari clone (`skills/skill-creator/SKILL.md`, 485 baris).

1. **Progressive disclosure 3 level** — metadata (nama + deskripsi,
   ~100 kata, selalu di konteks) → body SKILL.md (<500 baris ideal) →
   bundled resources (scripts/references/assets, dimuat sesuai
   kebutuhan). SKILL.md ADES yang mendekati 500 baris WAJIB dipecah
   dengan pointer jelas; deskripsi frontmatter adalah mekanisme trigger
   utama — tulis "pushy" (sebut kapan dipakai, termasuk konteks
   implisit).
2. **Eval loop dengan baseline** — draf → 2–3 test prompt realistis →
   jalankan paralel with-skill VS baseline (tanpa skill / versi lama,
   snapshot dulu) → tulis asersi kuantitatif yang objektif dan
   terverifikasi (field `text/passed/evidence`) → agregasi benchmark
   (pass_rate, time, tokens, mean ± stddev + delta) → analyst pass
   (asersi yang selalu lolos apapun = non-discriminating; eval varians
   tinggi = flaky; trade-off waktu/token) → review manusia via viewer
   SEBELUM revisi sendiri → iterasi sampai feedback kosong. Aturan:
   tiap cek QA / pola compiler baru di ADES dievaluasi dengan loop ini
   (with-check vs baseline), bukan dinilai dari kesan. Ini disiplin yang
   hilang saat QA "lolos 369/369 tapi verdict owner 5/10" — cek harus
   dibuktikan mendiskriminasi, bukan sekadar lolos.
3. **Description optimization** — 20 eval query trigger (8–10
   should-trigger + 8–10 should-not-trigger, utamakan near-miss yang
   tricky); split 60% train / 40% held-out test; iterasi ≤5; pilih
   `best_description` dari skor TEST, bukan train.
4. **Jangan overfit ke contoh uji** — generalisasi dari feedback; bila
   ada masalah membandel, coba metafora/pola berbeda, bukan MUST/NEVER
   yang makin kaku; jelaskan MENGAPA di balik tiap instruksi.
5. **Sinyal bundling script** — bila semua test case membuat helper
   script yang sama, tulis sekali di `scripts/` dan suruh skill
   memakainya.

### find-skills (Vercel, MIT) — PROSEDUR INTAKE registry

Prosedur intake skill baru — cek leaderboard `skills.sh`, lalu
`npx skills find/add`, dengan verifikasi kualitas SEBELUM
merekomendasikan. Aturan: tiap repo kandidat Fase 15+ masuk registry
hanya lewat jalur ini (cek leaderboard → instal → verifikasi) — bukan
dari klaim README saja. Batasan: bergantung pada ekosistem eksternal
`skills.sh` / Skills CLI di luar kendali ADES; tidak menyumbang desain,
QA, atau runtime ke situs.

## Cadangan yang terdokumentasi (bukan di-wire sebagai pemain)

- **tabler-icons** (MIT, 6.500+ ikon, ~1 KB/ikon): set ikon ALTERNATIF
  Lucide — cadangan bila Lucide tidak punya ikon yang dibutuhkan.
  JANGAN campur dua set dalam satu proyek (cek CM05).
- **radix-primitives / daisyui**: cadangan shadcn-ui (lihat pola di
  `data/patterns/`).
