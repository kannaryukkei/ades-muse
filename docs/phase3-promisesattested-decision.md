# DECISION — promisesAttested (Fase 3C, 11 Des 2026)

## Keputusan: OPSI B — ubah gate secara eksplisit

Gate `hero.copy` diubah supaya jenis H1 **dideklarasikan secara eksplisit**
(`kind: "promise" | "mood"`), bukan supaya H1 ditulis ulang jadi janji.
H1 Roda Pagi **tidak diubah** (tetap `"Sepeda kembali / jalan hari ini."`),
dan **tidak ada attestasi palsu**: `promisesAttested` tetap `false`,
sekarang sebagai deklarasi eksplisit bahwa H1 adalah mood line, ditambah
`moodNote` yang menjelaskan alasannya.

Keputusan ini diambil oleh Muse atas delegasi user (semua keputusan ADES
didelegasikan), dengan prinsip: jangan longgarkan gate demi lolos, jangan
mengarang/meng-attestasi fakta yang tidak ada.

## Fakta yang mendasari

- Validator v2.7 (`scripts/qa-creative-contract-v2.7.mjs`, gate v2.4):
  `hero.copy.promisesAttested` harus persis `true`. Baseline terverifikasi
  lokal di `main` @ `5217b037`: **391/392 PASS**, satu-satunya FAIL adalah
  gate ini.
- Kontrak emas (`examples/roda-pagi/visual-contract.json`): H1
  `"Sepeda kembali" / "jalan hari ini."` (2 + 3 kata, dalam
  `maxWordsPerLine: 3`), `promisesAttested: false`.
- H1 yang di-render (`examples/roda-pagi/index.html` baris 219–220) sama
  persis dengan kontrak.
- Brief Roda Pagi (`examples/roda-pagi/brief.json`):
  - `direction.thesis`: *"No promises, just the work."*
  - `direction.sourceTruth`: *"A workshop is judged by the work you can
    see — real photos, real prices, real hours — not by promises."*
  - `direction.stanceAgainst`: *"Generic promises, invented testimonials
    and ratings…"*
  - `direction.mustNotDo`: *"never invent testimonials, ratings, a
    WhatsApp number, or extra services"*.
- Render terverifikasi jujur terhadap moodNote: heroSub
  *"Pesan sebelum 10.00, bisa hari ini juga."* memang tampil di hero, dan
  tidak ada kata jaminan (`dijamin` / `pasti` / `garansi` / `terjamin`) di
  mana pun di `index.html`.
- Kode Fase 2 sendiri sudah mengantisipasi keputusan ini:
  `src/compiler/validate-contract.mjs` — *"if the H1 is a mood line, not a
  promise, this gate cannot honestly pass; rewrite the H1 as a promise or
  change the gate explicitly, do not attest falsely"* — dan
  `docs/compiler.md` — *"Resolving it is a schema/contract decision for
  Fase 3 (rewrite the H1 as a promise, or change the gate explicitly), not
  something the compiler may paper over."*

## Mengapa bukan OPSI A (tulis ulang H1 jadi janji)

Dua kandidat janji dari brief dipertimbangkan dan **keduanya ditolak**:

1. **Janji same-day** — mis. *"Pesan sebelum 10.00, / beres hari ini."*
   Klaim same-day hanya benar **dengan syarat** (booking sebelum 10.00,
   hari kerja). Sebagai H1 tanpa syarat yang terlihat sekilas, klaim itu
   **salah** untuk drop-off sore hari — meng-attestasi-nya `true` adalah
   attestasi palsu. Menyisipkan syarat ke dalam H1 (≤ 3 kata/baris) tidak
   mungkin tanpa merusak bentuknya.
2. **Janji transparansi harga** — mis. *"Harga jelas / sebelum disentuh."*
   (dari headline `Layanan & Harga`). Secara faktual bisa dibuktikan dari
   brief (*"Semua harga ada di papan layanan"*), tapi ini **menulis ulang
   tema hero**: dari mood same-day yang jadi load-bearing idea
   (*"the photo does the talking"* + H1 membelah seam foto/panel) menjadi
   hero tentang harga — bertentangan dengan thesis brief dan dengan desain
   yang sudah disetujui owner di Fase 1. Mengubah desain demi lolos gate
   adalah kebalikan dari prinsip proyek: gate melayani kejujuran desain,
   bukan sebaliknya.

Kesimpulan: tidak ada H1 janji yang **sekaligus** benar, bisa dibuktikan
dari brief, muat dalam bentuk (≤ 3 kata/baris), dan setia pada arah brief.
OPSI A hanya bisa dikerjakan dengan mengorbankan salah satu dari ketiganya.

## Mengapa OPSI B bukan "melonggarkan gate"

Gate lama mengandung universal yang salah: *"setiap H1 adalah janji"*.
Brief Roda Pagi secara eksplisit melarang janji — gate yang memaksa janji
ke dalam build seperti itu **memproduksi ketidakjujuran** (attestasi palsu
atau desain yang dibengkokkan). Gate baru **menuntut informasi lebih
banyak**, bukan lebih sedikit:

| Sebelum (v2.4) | Sesudah (v2.7, Fase 3C) |
|---|---|
| 1 check: `promisesAttested` harus `true` | 3 check: `kind` harus `"promise"`/`"mood"`; `promisesAttested` harus **cocok** dengan kind (`true` untuk promise, `false` untuk mood); `moodNote` ≥ 20 karakter wajib bila kind `"mood"` |
| Mood line hanya bisa FAIL | Mood line harus **dideklarasikan + dijelaskan**; `false` adalah deklarasi, bukan kegagalan |
| Kritik: cek attestasi dari render | Kritik: cek attestasi dari render, **plus** untuk mood line — tidak ada bahasa jaminan di sekitar H1, dan hasil apa pun yang tersirat baris itu harus dinyatakan **dengan syaratnya** di hero atau sebelahnya (heroSub / evidence / rules) |
| Bentuk (maxWordsPerLine, kata/baris) dicek | Tidak berubah — tetap dicek |

Kontrak yang tidak mendeklarasikan kind **gagal** (bukan default lolos).
Draft compiler tetap gagal di gate kind — operator harus memutuskan.

## Gate baru — spesifikasi

`hero.copy` pada kontrak v2.7:

```json
"copy": {
  "maxWordsPerLine": 3,
  "kind": "mood",
  "promisesAttested": false,
  "moodNote": "H1 adalah mood line, bukan janji: 'Sepeda kembali jalan hari ini.' membayangkan hasil yang diinginkan, bukan menjaminnya. Klaim yang bisa dicek — booking sebelum 10.00 dikerjakan hari itu juga — dinyatakan dengan syaratnya di heroSub ('Pesan sebelum 10.00, bisa hari ini juga') dan di rules, bukan di H1. Brief melarang janji generik (thesis 'No promises, just the work', stanceAgainst generic promises). Fase 3C: kind=mood dinyatakan eksplisit, bukan attestasi palsu."
}
```

- `kind: "promise"` → `promisesAttested` harus `true`, `moodNote` tidak
  wajib. `kind: "mood"` → `promisesAttested` harus `false`,
  `moodNote` (≥ 20 karakter) wajib.
- **Batas versi:** aturan baru hanya berlaku untuk `schemaVersion: 2.7`.
  Kontrak v2.4–v2.6 memakai aturan beku lama (`promisesAttested` persis
  `true`, tanpa `kind`) — versi lama disertifikasi terhadap versinya
  sendiri, tidak pernah dihakimi ulang oleh gate baru. Ini mengikuti
  konvensi yang sudah ada di validator (`c.schemaVersion === 2.7 ? … : …`).
- Skema (`schemas/visual-contract-v2.7.schema.json`): `copy` mendapat
  properti `kind` (enum) + `moodNote` (minLength 20);
  `promisesAttested` berubah dari `{const: true}` menjadi boolean yang
  maknanya bergantung pada kind; `required` menjadi
  `[maxWordsPerLine, kind, promisesAttested]`.
- Compiler (`src/compiler/validate-contract.mjs`, khusus v2.7): tiga check
  yang sama. `brief-to-contract.mjs` tetap **tidak** mengeluarkan kind
  pada draft — draft harus gagal di gate kind sampai operator memutuskan.

## File patch (di `patches/`, jalur relatif = jalur di repo)

| File repo | Perubahan |
|---|---|
| `scripts/qa-creative-contract-v2.7.mjs` | Gate copy v2.7: kind + attestation-cocok-kind + moodNote; aturan beku dipertahankan untuk v2.4–v2.6 |
| `schemas/visual-contract-v2.7.schema.json` | `copy`: tambah `kind`, `moodNote`; `promisesAttested` jadi boolean bergantung-kind |
| `examples/roda-pagi/visual-contract.json` | `hero.copy`: `kind: "mood"`, `promisesAttested: false`, `moodNote` (di atas); string `version` dicatat Fase 3C |
| `src/compiler/validate-contract.mjs` | Gate compiler yang sama (3 check ganti 1) |
| `src/compiler/brief-to-contract.mjs` | Komentar header saja — perilaku draft tidak berubah (tanpa kind, gagal jujur) |
| `test/compiler.test.mjs` | 3 test diperbarui + 4 test baru (mood tanpa note gagal; mood attest true gagal; promise attest false gagal; promise attest true lolos gate copy) |
| `test/fixtures/v27-static-site/visual-contract.json` | `copy` tambah `"kind": "promise"` (wajib — kalau tidak, test v2.7 gagal karena fixture itu harus PASS) |
| `docs/compiler.md` | Bullet "Known honest limits" + seksi re-verifikasi Fase 3C |
| `bin/ades.mjs` | Komentar header + pesan draft (`kind` belum dideklarasikan) |
| `README.md` | Kalimat known-limit diperbarui |
| `ADES.md` | Bullet `hero.copy` diperbarui |
| `gpt/ADES-MUSE-GPT.md` | Seksi HERO COPY diperbarui |
| `CHANGELOG.md` | **Sengaja tidak diubah** — catatan historis rilis; entri Fase 3C ditambahkan saat rilis, bukan dengan menulis ulang sejarah |

## Verifikasi — angka sebelum/sesudah (dijalankan lokal, 11 Des 2026)

Mirror lokal `main` @ `5217b037` (clone), patch diterapkan di salinan
scratch, prosedur sama di kedua sisi. Node v24.22.1.

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| Repo validator, kontrak emas | **391/392**, 1 FAIL (`promisesAttested`) | **394/394 PASS** |
| Repo validator, generated site (prosedur `--assets-manifest` yang sama) | 389/392 (2 `motion.files` + `promisesAttested`) | **392/394** (hanya 2 `motion.files`) |
| `ades build` struktural, kontrak emas | 138/140 (2 gagal) | **141/142** (1 gagal: `colorRoles.signalElements`) |
| `ades build --validate`, kontrak emas | Menolak, exit 1 | **Tetap menolak, exit 1**, tidak ada file dihasilkan |
| `node --test test/compiler.test.mjs` | 9/9 | **13/13** (+4 test Fase 3C) |
| `validate-v24..v27` + `v27-static-page` | — | **76/76** |
| `qa-creative-contract.test.mjs` | 46/48 | **46/48** (2 gagal pra-ada yang sama — lihat bawah) |
| Generated `index.html` vs build tanpa patch | — | **Byte-identik** — render tidak berubah sama sekali |

Catatan jujur:

- 2 FAIL tersisa pada generated site (`motion.files[0]/[1] exists on disk`)
  adalah artefak direktori output yang tidak berisi vendor JS (`ades build`
  tidak menyalin `vendor/`); identik sebelum dan sesudah patch, bukan
  disebabkan patch ini. (Dokumen Fase 2 menyebut 391/392 untuk generated
  site — dengan prosedur yang saya jalankan di sini, angka tanpa patch
  adalah 389/392 karena 2 gap `motion.files` tersebut; selisih prosedur,
  bukan selisih isi.)
- `qa-creative-contract.test.mjs` 46/48 di kedua sisi: 2 kegagalan pra-ada
  pada branch beku v2.2 yang menolak `schemaVersion` 2.7 pada kontrak emas
  yang sudah dimigrasi. Bukan regresi Fase 3C, dan tidak diperbaiki di sini
  (di luar lingkup — test v2.2 yang basi terhadap kontrak yang bermigrasi).
- Daftar FAIL fixture beku v2.4–v2.6 **identik byte-per-byte** sebelum dan
  sesudah patch (hanya path direktori temp yang berbeda di baris PASS).
- Rendered QA (`qa-site` / `qa-commercial`, Playwright) **TIDAK dijalankan**
  di lingkungan ini — sama seperti Fase 2; jalankan
  `npm run qa:roda-pagi` di checkout dengan Chromium sebelum mengandalkan
  render.

## Yang TIDAK dilakukan patch ini

- Tidak menulis ulang H1, tidak mengubah render, tidak mengubah foto,
  harga, jam, atau copy lain apa pun.
- Tidak mengubah validator beku v2.4–v2.6 (`scripts/qa-creative-contract-v2.4.mjs`
  dst. tidak disentuh) dan tidak mengubah skema v2.4–v2.6.
- Tidak menghapus satu-satunya kegagalan `--validate` yang tersisa:
  kontrak emas **tetap** gagal `--validate` (exit 1) karena kunci ekstra
  `colorRoles.signalElements` — itu soal kebersihan skema, sengaja dibiarkan
  supaya dokumen tetap menggambarkan kontrak apa adanya.
- **Tidak di-push.** Semua file di sini adalah patch siap terap; tidak ada
  perubahan apa pun yang ditulis ke repo.

## Cara menerapkan (oleh parent agent / operator)

```bash
# dari root checkout kannaryukkei/ades-muse @ main
cp -r ~/workspace/ades-phase3/promises/patches/* .
node scripts/qa-creative-contract-v2.7.mjs examples/roda-pagi/visual-contract.json
# ekspektasi: 394/394 checks passed, CONTRACT v2.7 PASS
node --test test/compiler.test.mjs test/validate-v27.test.mjs test/v27-static-page.test.mjs
# ekspektasi: semua lolos
```

## Tindak lanjut (bukan bagian keputusan ini)

1. Kunci ekstra `colorRoles.signalElements` — hapus dari kontrak emas
   (kebersihan skema) atau dokumentasikan sebagai pengecualian; sampai
   itu dilakukan, `--validate` tetap menolak.
2. 2 kegagalan pra-ada di `test/qa-creative-contract.test.mjs` (branch v2.2
   vs kontrak `schemaVersion` 2.7) — perlu keputusan terpisah.
3. Verdict owner tetap mengikat untuk rilis (sellable-bar check 5) —
   keputusan gate ini tidak menggantikan verdict owner, dan stranger test
   (lihat `../stranger/`) belum dieksekusi.
