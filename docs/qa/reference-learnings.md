# Pembelajaran Referensi sebagai Penentu Arah (Fase 22)

> Prinsip "gelas kosong" (putusan user, 13 Des 2026): arah desain TIDAK boleh
> ditentukan verdict user — user bukan orang desain; verdictnya keruh ("kerasa
> jelek" tanpa bisa menunjuk keputusan mana yang bikin jelek). Arah harus
> datang dari **pembelajaran referensi** (air bersih): keputusan desain yang
> terbukti di pasar. Peran user = **VETO** di akhir (lolos/tidak), bukan
> menyetir arah.

## Sumber

- Repo: `VoltAgent/awesome-design-md` (MIT), komit
  `f263c872e7ca1d41581cfee762df0017ce9018cc`.
- **134 file DESIGN.md dibaca penuh, 0 tidak terbaca** (ekstraksi Fase 22,
  13 Des 2026). Total repo 81.344 baris (terukur saat clone).
- Hasil ekstraksi (mesin, bukan prosa): `data/reference-learnings/`
  - `brands.json` (~881 KB) — 134 record brand: palet, tipografi, spacing,
    pola layout, Do/Don't, prinsip abstrak, known gaps, komponen.
  - `index.json` (~174 KB) — indeks ringan untuk seleksi arah: kategori,
    konteks bisnis, audiens, prinsip, guardrail (hitung), tradeDressRisk.
  - `contradictions.json` — 6 kandidat kontradiksi antar-brand (status
    `candidate`, 0 confirmed).
  - `principles.json` — 379 prinsip mentah → 14 tema (10 dengan dukungan
    ≥2 brand).
- Angka: **944 doRules, 892 dontRules, 379 prinsip, 954 komponen,
  231 known gaps**.

## Caveat yang tercatat (jangan dihilangkan)

- `totalLines` null di 115 dari 134 record — subagent ekstraksi tidak bisa
  menghitung baris tanpa exec di dalam clone (batas baca-only). Total repo
  tetap terukur: 81.344 baris.
- **7 file adalah "inspired interpretations", bukan analisis langsung**
  (nama disamarkan di dalam file): chase, sentry ("Sentri"), shopify
  ("Shopifi"), slack ("Slacc"), stripe ("Stripi"), supabase ("Supabaze"),
  superhuman ("Superhumon"). Diperlakukan sama dengan analisis langsung
  di indeks — putusan apakah menyamakannya masih terbuka; catatan ada di
  tiap record (`palette.notes`) dan di `index.json`.
- Slack tidak punya entri di katalog README — dikategorikan inferensi ke
  Productivity & SaaS.
- README menjanjikan `preview.html`/`preview-dark.html` per brand; repo
  berisi **0 file preview** — tidak ada bukti visual per brand di sumber.
- 124 file format "alpha" (YAML frontmatter); 10 format prosa lama tanpa
  frontmatter.

## Aturan seleksi (deterministik, fungsi dari brief)

`scripts/reference-learnings.mjs` — modul murni, tanpa penilaian agen:

1. **Kategori → kind.** Kategori README dipetakan ke kind ADES
   (`categoryToKinds` di `index.json`): cocok = +3. Kategori **Retro Web
   dikecualikan** (arsip nostalgia 1990-an, bukan arah untuk klien kini).
2. **Kata kunci konteks bisnis.** `businessContext` brand yang muncul di
   teks kind brief = **+4 per kata kunci** — lebih besar dari kecocokan
   kategori (+3), karena konteks bisnis adalah sinyal spesifik (bisnis
   brand itu sendiri) sementara kind adalah keranjang kasar (31 brand
   berbagi kind "service"). Tanpa bobot ini, framer/webflow
   (website-builder) selalu kalah dari brand service apa pun yang urut
   abjad lebih dulu.
3. **Sinonim tercatat** (`CONTEXT_SYNONYMS` di
   `scripts/reference-learnings.mjs`): "landing page" → website-builder,
   web-builder; "pembuatan website/situs" → website-builder, web-builder;
   "toko online" → e-commerce, ecommerce-platform; "jasa keuangan" →
   fintech, financial-services. Deterministik dan tercatat — bukan
   penilaian agen.
4. **Kata kunci bisnis umum → konteks indeks** (`BUSINESS_KEYWORDS`,
   Fase 27 bagian 3, 13 Des 2026): kata jenis usaha/kata kunci dari brief
   (Indonesia + Inggris) diterjemahkan ke slug `businessContext` indeks —
   BUKAN ke nama brand. Contoh: "kopi/coffee/cafe/barista/espresso/latte"
   → `coffee-retail, food-beverage`; "barbershop/barber/pangkas/cukur/
   salon" → `coffee-retail, hospitality, retail` (sama dengan sinonim
   barbershop di atas — paritas Kalimas tercatat, diuji);
   "resto/restoran/restaurant/kuliner" → `food-beverage, hospitality,
   retail`; "hotel/penginapan/homestay/villa/wisata/travel" →
   `hospitality, travel-marketplace`; "toko" → `retail`;
   "pembayaran" → `payments, fintech`; "bank/perbankan" →
   `consumer-banking, financial-services`. Aturan peta: kunci = kata
   bisnis UMUM; target = slug konteks yang ADA di indeks; kata yang sudah
   menjadi slug ("retail", "payments", "ai") tidak dipetakan — pencocokan
   langsung menangkapnya. Bila indeks tidak punya konteks sepadan yang
   jujur (klinik, kursus, laundry — tidak ada brand sejenis di korpus
   134), kata itu SENGAJA tidak dipetakan: seleksi jatuh ke skor
   kategori, bukan ke konteks terdekat yang menyesatkan.
   **Parameter baru `selectReferences` (opsional, perilaku lama
   dipertahankan):** `brief` (objek brief-confirmed.json — kosakata
   bisnisnya dibaca via `briefContextText`: `business.kind/name/
   shortName`, `direction.thesis/feeling/colorNotes/stanceFor/
   stanceAgainst/loadBearingIdea`, `services[].name/group`, `audience`,
   `content.h1Lines`) dan `context` (teks mentah tambahan). Tanpa
   keduanya, seleksi jalan dari `kindText` saja seperti sebelumnya.
   **Penjaga putaran perluasan:** kedua perluasan (sinonim + kata kunci)
   diuji terhadap TEKS MENTAH brief, bukan terhadap teks yang sedang
   ditambah slug — karena word-boundary menganggap "-" sebagai batas,
   kata kunci "coffee" akan cocok DI DALAM slug "coffee-retail" yang baru
   ditambahkan dan menaikkan skor starbucks secara palsu (temuan saat
   verifikasi: Kalimas 7 → 11; sudah diperbaiki, diuji paritas).
   **Bukti live (indeks 134 brand, kind `place`):**

   | Brief | Sebelum (Fase 26) | Sesudah (Fase 27-3) |
   |-------|-------------------|---------------------|
   | Kopi Kertajaya ("Kedai kopi specialty" + brief) | airbnb 3, meta 3, mydealz 3 — starbucks seri 3, kalah abjad | **starbucks 11**, apple 4, hp 4 — mydealz keluar |
   | Pangkas Kalimas ("Barbershop", ± brief) | airbnb 7, starbucks 7, apple 4 | **tidak berubah**: airbnb 7, starbucks 7, apple 4 |
   | Hotel ("Hotel melati di Bandung") | — | airbnb 11 (hospitality + travel-marketplace) |

   **Caveat yang tersisa (jujur, bukan ditutupi):** pencocokan konteks
   memakai word-boundary, dan "-" dihitung sebagai batas — jadi token
   konteks "retail" cocok sebagai KOMPONEN slug "coffee-retail".
   Akibatnya apple/hp (konteks `retail`) ikut skor 4 untuk Kopi dan
   menempati posisi 2–3, padahal bukan peer kedai kopi. Ini perilaku
   LAMA modul (Kalimas apple 4 juga bergantung padanya via sinonim
   barbershop — jadi tidak diubah di sini demi paritas Kalimas).
   Pengetatan (konteks hanya cocok sebagai token utuh, bukan komponen
   slug) diprediksi mengubah Kopi menjadi starbucks 11, airbnb 3,
   meta 3 — tanpa mengubah Kalimas — tapi itu perubahan semantik
   matcher, diserahkan sebagai putusan lanjutan, bukan diselipkan di
   perbaikan ini.
5. **Top 3** (skor turun, lalu nama brand naik). Deterministik.
   Contoh live (Pilot 1, kind service, "Jasa pembuatan landing page"):
   framer (4, website-builder), webflow (4, web-builder), arc (3, kategori)
   — sebelum sinonim + bobot, pilihannya adalah arc, basecamp, binance
   (murni urut abjad di antara 31 brand service). Kelemahan yang tersisa:
   brief tanpa kata kunci konteks yang membedakan tetap jatuh ke urut
   abjad di dalam kategori — seleksi sebagus konteks yang dibawa brief.
6. Prinsip dikumpulkan dari referensi terpilih (`principlesFor`, dedup,
   sumber tercatat). Postur satu kalimat (`postureFor`) — template, bukan
   penilaian agen.

## Kontradiksi antar-brand + aturan penyelesaian

Brand yang berbeda memberi instruksi yang **bertentangan**. Itu bukan bug
— itu data. Aturan penyelesaian: **per-brand + per konteks, BUKAN aturan
universal**. Pembelajaran disimpan per brand + jenis bisnis/audiens; arah
mencatat sisi mana yang dipakai dan dari brand apa — jangan digabung jadi
satu aturan yang saling meniadakan.

| ID | Dimensi | Sisi A | Sisi B | Both | Status |
|----|---------|--------|--------|------|--------|
| CX-001 | cta-radius | pill — 76 brand | square — 50 brand | 24 | candidate |
| CX-002 | cta-radius | pill — 76 brand | small-radius (6–8px) — 29 brand | 14 | candidate |
| CX-003 | gradient-use | pro-gradient — 2 brand (openai, stripe) | anti-gradient — 47 brand | 1 (stripe) | candidate |
| CX-004 | display-weight | light (300) — 6 brand | heavy (700–900) — 7 brand | 0 | candidate |
| CX-005 | depth-shadow | no-shadow — 74 brand | heavy-shadow — 1 brand (spotify) | 1 | candidate |
| CX-006 | canvas-black | true-black-ok — 4 brand | near-black-only — 14 brand | 1 (resend) | candidate |

**Arti hitungan (penting):** counts = brand dengan ≥1 aturan yang cocok
frasa posisi itu (phrase-match, polarity-aware). Bukan sensus desain brand.

- **Verifikasi sampel (13 Des 2026, dibaca langsung):** Notion, Linear,
  Stripe kini benar di sisi square saja untuk CX-001 (aturan mereka:
  "rectangles, not pills" / "Don't pill-round CTAs"); Vercel dan Supabase
  benar di kedua sisi (pill marketing + radius kecil nav — konteks
  berbeda di dalam satu brand); Apple pill saja; Snowflake pill saja.
  CX-005 sisi heavy-shadow kini tepat 1 brand (Spotify: "Use heavy shadows
  (0.3–0.5 opacity) for elevated elements on dark backgrounds").
- **Detektor polarity-aware:** aturan don't TIDAK PERNAH dihitung sebagai
  penegasan posisi yang ia sebut ("Don't use pill" ≠ pro-pill — jebakan
  yang dulu menghitung 109 brand pro-pill), dan negasi di dalam aturan do
  ("avoid heavy shadows") dikecualikan. Tanpa ini, 1win/mercury/meta yang
  *melarang* heavy shadow ikut terhitung pro-heavy-shadow.
- **CX-003 paling tidak andal:** sisi pro undercount — gradien banyak
  dipakai tapi jarang dimandatkan dalam aturan do (biasanya hanya
  dideskripsikan). Jangan pakai 2-vs-47 sebagai bukti "gradien dilarang
  pasar".
- **Status `candidate` sampai manusia membaca contoh aturan** kedua sisi.
  `conflictsFor` hanya mencatat kontradiksi yang menyentuh referensi
  terpilih; ia tidak memutuskan sisi mana yang dipakai — keputusan arah
  tetap per konteks brief.

## Penyambungan ke direction (Fase 21)

- `scripts/direction.mjs` (`dealDirection`): bila
  `data/reference-learnings/index.json` ada, direction menghitung
  `referenceLearnings` (selected + principles + conflicts + posture +
  tradeDressNotes) dari kind + kindText brief. **Deal TIDAK berubah**
  (tuple palet/hero/momen sama persis dengan dan tanpa indeks — diuji di
  `test/reference-learnings.test.mjs`); yang berubah: `plan.referencePosture`
  dan `plan.avoid` (ditambah guardrail trade-dress per brand terpilih).
  Bila indeks tidak ada, direction tetap jalan dengan
  `referenceLearnings: null` — tanpa fallback karangan.
- Fase 27 bagian 3 (13 Des 2026): `selectReferences` kini menerima
  param opsional `brief` + `context` (aturan 4 di atas). **Call-site di
  `scripts/direction.mjs:459` BELUM diubah** — masih memanggil tanpa
  brief, sehingga di pipeline saat ini perbaikan bekerja lewat
  `kindText` saja (terbukti di test: Kopi kindText-only sudah starbucks
  11). Perubahan satu baris yang dibutuhkan (diterapkan koordinator
  bersama pekerja 1, bukan di sini):

  ```js
  // Lama (scripts/direction.mjs:459):
  const selected = selectReferences({ kind, kindText, index: opts.referenceIndex });
  // Baru:
  const selected = selectReferences({ kind, kindText, index: opts.referenceIndex, brief: isContract ? null : input });
  ```

  Alasan `isContract ? null : input`: untuk brief, `input` adalah objek
  brief-confirmed.json yang dibaca `briefContextText`; untuk kontrak,
  `input` tidak punya field brief (`business`/`direction`/`services`)
  sehingga `briefContextText` mengembalikan '' — `null` eksplisit lebih
  jujur. Setelah baris ini diterapkan, seleksi Kalimas diprediksi tetap
  airbnb 7 / starbucks 7 / apple 4 (diuji di
  `test/reference-learnings.test.mjs` lewat pemanggilan langsung dengan
  brief asli), dan seleksi Kopi tetap starbucks 11 / apple 4 / hp 4.
- `scripts/apply-direction.mjs`: `directionApplied.referenceLearnings`
  diteruskan apa adanya ke kontrak (traceability ikut ke build).
- `scripts/run-pipeline.mjs` langkah 4: step report mencatat referensi
  terpilih (brand + file sumber + alasan cocok) sebagai decisions, dan
  postur sebagai note. Reuse path juga mencatatnya dari file direction
  yang dipakai lagi.
- `scripts/qa-reference-guard.mjs`: CLI advisory (exit 0 selalu) —
  menulis `qa/reference-guard.json`; radius tidak dicek (radius hidup di
  CSS terkompilasi, bukan token kontrak).

## Batas trade dress (Fase 20, dipertahankan)

- Pembelajaran yang diekstrak adalah **KEPUTUSAN (prinsip + alasan)**,
  bukan bentuk/identitas visual brand.
- **Jangan pernah** menyalin identitas visual satu brand utuh (jangan
  kirim halaman yang tampak seperti Stripe/Linear).
- Jangan pakai font proprietary tanpa lisensi — pakai pengganti
  open-source yang tercatat.
- Hex adalah token brand "as is" tanpa garansi.
- `tradeDressGuard` (`scripts/reference-learnings.mjs`): peringatan bila
  ≥2 hex distintif cocok persis dengan SATU brand (di luar #FFFFFF /
  #000000); putusan akhir di tangan operator. Guard ini advisory — belum
  menjadi tahap review wajib (pekerjaan lanjutan).

## Hubungan dengan korpus lain

- `docs/reference-intelligence/` (20 situs bisnis live, Fase 4) adalah
  korpus **terpisah**: situs yang menjual beneran, dinilai dari hasil.
  awesome-design-md adalah sistem desain **brand** (bank token/keputusan).
  Keduanya dipakai sebagai referensi; jangan dicampur datanya.

## Yang masih kurang

- 6 kontradiksi masih `candidate` — butuh verifikasi manusia per entri.
- 7 "inspired interpretations" — putusan penyamaan masih terbuka.
- Trade-dress guard advisory saja; belum ada tahap review wajib yang
  memakainya.
- Reference learnings menentukan guardrail + postur, BUKAN deal
  (palet/hero/momen masih dari katalog ADES) — apakah deal itu sendiri
  kelak harus dipilih dari referensi adalah keputusan desain berikutnya,
  bukan bagian Fase 22.
