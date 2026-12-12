# ADES Workflow — ujung-ke-ujung (Fase 21)

Satu perintah menjalankan seluruh alur ADES dari wawancara klien sampai
handover, dengan titik konfirmasi operator yang tidak bisa dilewati
diam-diam dan laporan 3 hal (INPUT / OUTPUT / PROSES) untuk setiap tahap.

```sh
ades run --interview <jawaban-wawancara> [--out <runs-dir>]
ades run --confirm <brief-yang-sudah-dikonfirmasi> [--interview <file>] [--contract <kontrak>] [--out <runs-dir>]
```

Implementasi: `scripts/run-pipeline.mjs` (runner), subcommand `run` di
`bin/ades.mjs` (hanya meneruskan). Test: `test/run-pipeline.test.mjs`.

## 1. Urutan tahap

| # | Tahap | Perintah / tool yang dipakai | Berhenti / gagal |
|---|-------|------------------------------|------------------|
| 1 | **intake** | Baca file jawaban wawancara; rujuk `data/interview-questions.json` | File tidak ada → BLOCKED |
| 2 | **parse** | `scripts/parse-interview.mjs <wawancara> --out <brief.json>` (Pekerja A) | **BERHENTI — menunggu konfirmasi operator** (exit 10) |
| 3 | **stack** | `scripts/stack-resolve.mjs <brief> --out <stack.json>` (Pekerja A) | Tool hilang → BLOCKED; format salah → FAIL |
| 4 | **direction** | `scripts/direction.mjs <brief> --out <dir> --seed <hash-brief>` (deal D1); **reuse** bila `--contract` membawa `directionApplied` + ada file direction di direktori kontrak | Deal gagal → FAIL; reuse hanya bila pin cocok dengan deal yang dipakai lagi |
| 5 | **contract** | `ades brief` → draft, lalu `scripts/apply-direction.mjs` | TODO belum dilengkapi → FAIL (lihat §4) |
| 6 | **build** | `ades build <kontrak> --content <content> -o <site> --validate` | Gagal → FAIL + eskalasi langsung |
| 7 | **judge** | `scripts/orchestrate.mjs <site> --round k` (orkestrator wajib Fase 18) | FAIL → loop ke build, maks 3 ronde, lalu **eskalasi** |
| 8 | **deploy** | Salin `site/` → `runs/<id>/deploy/` + `deploy-summary.json` | — |
| 9 | **handover** | Tulis `HANDOVER.md` + `handover.json` | — |

**Aturan keras:** tahap yang tidak jalan = NOT_VERIFIED = FAIL. Tidak ada
jalan pintas di sekitar orkestrator, validator, atau titik konfirmasi.
Build yang gagal `build --validate` tidak diulang 3 kali — mengulang input
yang sama tidak akan mengubah hasil; run langsung FAIL dengan pesan
"perbaiki brief/kontrak, jangan longgarkan gate". Loop 3 ronde hanya
berlaku untuk kegagalan judge (tahap 7).

## 2. Langkah 1 — intake: daftar pertanyaan wawancara baku

Wawancara **bukan teks bebas tanpa struktur**. ADES menyediakan daftar
pertanyaan baku di `data/interview-questions.json` (ditulis Pekerja A),
dengan format yang diasumsikan runner:

```json
{ "version": "1",
  "questions": [
    { "id": "q-business-name", "question": "…", "briefField": "business.name", "required": true }
  ] }
```

- `id` — pengenal stabil, mis. `q-business-name`.
- `question` — teks pertanyaan yang diajukan ke klien.
- `briefField` — field brief yang diisi jawaban ini.
- `required` — `true` bila wajib dijawab sebelum build.

File jawaban memakai id yang sama, satu baris per jawaban
(`q-business-name: Bengkel Maju`) atau JSON
(`{ "answers": { "q-business-name": "Bengkel Maju" } }`).

### Daftar pertanyaan (usulan runner — daftar kanonik final ditetapkan Pekerja A)

Dikembangkan dari field yang dibutuhkan brief → kontrak → build;
tiap pertanyaan memetakan ke satu `briefField`:

| id | Pertanyaan | briefField | Wajib |
|----|-----------|------------|-------|
| `q-business-name` | Nama bisnisnya apa? | `business.name` | Ya |
| `q-business-kind` | Bisnis ini bergerak di bidang apa? | `business.kind` | Ya |
| `q-city` | Di kota/alamat mana bisnis ini? | `business.city` / `business.address` | Tidak |
| `q-services` | Apa saja layanan/produk yang dijual, dan berapa harganya? | `services` | Ya |
| `q-hours` | Hari dan jam buka? Hari apa tutup? | `hours` | Tidak |
| `q-contact` | Kontak apa yang dipakai klien untuk dihubungi (WA/nomor)? | `contact` | Ya |
| `q-palette` | Apakah ada warna brand? (Bila tidak, direction D1 yang deal.) | `palette.tokens` | Tidak |
| `q-hero` | Bagaimana hero layar pertama seharusnya terlihat? | `heroFraming` | Tidak |
| `q-h1` | Kalimat utama apa yang harus dibaca pengunjung dalam 5 detik? (≥ 2 baris) | `content.h1Lines` | Tidak |
| `q-imagery` | Foto apa yang boleh dipakai untuk hero? | `imagery` | Tidak |

### Bila jawaban kosong / ambigu

- **Kosong:** dicatat di laporan intake (`output.unanswered`,
  `output.unansweredRequired`) dan diteruskan ke laporan parse
  (`input.unansweredQuestions`, `clarifying-questions.json` →
  `unansweredQuestionIds`). **Tidak pernah ditebak diam-diam.**
  Jawaban kosong untuk pertanyaan wajib (`required`) menjadi pertanyaan
  klarifikasi yang harus dijawab operator sebelum/saat konfirmasi.
- **Ambigu** (jawaban tidak bisa dipetakan ke field brief, mis. jawaban
  tidak memakai id pertanyaan): intake mencatatnya sebagai teks bebas
  tanpa pemetaan; parse wajib menurunkannya menjadi pertanyaan
  klarifikasi, bukan mengarang nilai field.
- **Daftar baku belum ada** (`data/interview-questions.json` belum
  ditulis Pekerja A): intake tetap jalan dan mencatat
  `mappingAvailable: false` — wawancara diterima sebagai teks bebas
  tanpa pemetaan, dan laporan menyatakan eksplisit bahwa pemetaan
  tidak bisa dilakukan. Ini dicatat, bukan dianggap lengkap.

## 3. Titik konfirmasi operator

Ada **dua** titik di mana operator harus bertindak — runner tidak pernah
melanjutkan sendiri melewatinya:

1. **Setelah parse (tahap 2).** Runner menulis `brief.json` +
   `clarifying-questions.json` ke `runs/<id>/`, lalu **keluar dengan
   exit 10 (AWAITING_CONFIRMATION)**. Lanjutkan dengan:
   ```sh
   ades run --confirm <brief-yang-sudah-dikonfirmasi> [--interview <file>] [--out <runs-dir>]
   ```
   `--confirm` berarti operator sudah menyetujui brief itu; parse
   dilewati (status SKIPPED di laporan), bukan diulang diam-diam.
2. **Kontrak draft (tahap 5).** Draft dari `ades brief` TIDAK PERNAH
   lolos validasi `apply-direction`: TODO yang belum dilengkapi
   operator — `hero.copy.kind` (promise/mood + `moodNote` bila mood),
   `sections`, destinasi CTA utama, aset foto — membuat tahap contract
   FAIL. Operator melengkapi kontrak, lalu jalankan lagi dengan:
   ```sh
   ades run --confirm <brief> --contract <visual-contract-yang-sudah-dilengkapi> …
   ```
   `--contract` menyalin kontrak + `content.json` + `assets/` +
   `vendor/` di sebelahnya apa adanya; runner tidak mengarang isinya.
   `apply-direction` tetap memvalidasi hasil merge — gagal validasi =
   gagal, tidak ada yang ditulis.

## 4. Titik eskalasi

- **Judge gagal 3 ronde (tahap 7):** run berhenti dengan status
  ESCALATED (exit 1). Tidak ada deploy, tidak ada handover. Operator
  membaca `site/qa/orchestration.json` + `step-7-judge.json` lalu
  memutuskan: perbaiki brief/kontrak/direction, atau hentikan. Runner
  tidak memilih sendiri.
- **Build `--validate` gagal (tahap 6):** FAIL langsung (bukan loop).
- **Tool wajib hilang** (parse/stack/orchestrate): BLOCKED (exit 11),
  tahap dicatat NOT_VERIFIED — bukan lolos.

## 5. Format laporan 3 hal per langkah

Setiap tahap menulis `runs/<id>/step-N-<nama>.json`:

```json
{
  "runId": "…", "step": 2, "name": "parse", "status": "WAITING",
  "startedAt": "…", "finishedAt": "…",
  "input":  { "interviewFile": "…", "tool": "…", "unansweredQuestions": ["q-city"] },
  "output": { "brief": "runs/<id>/brief.json", "questions": "…", "questionCount": 3 },
  "process": {
    "commands": ["node scripts/parse-interview.mjs … --out runs/<id>/brief.json"],
    "rules": ["run-pipeline §2: parse BERHENTI di titik konfirmasi …"],
    "decisions": [{ "decision": "…", "source": { "repo": "ades-muse", "rule": "…" } }],
    "notes": ["…"]
  }
}
```

- **INPUT** — apa yang masuk (file, tool, daftar pertanyaan).
- **OUTPUT** — apa yang dihasilkan (file, nilai, status).
- **PROSES** — apa yang dilakukan: perintah yang dijalankan, repo/aturan
  yang dipakai, keputusan yang diambil dan sumber aturannya.
- Satu ringkasan manusiawi per run: `runs/<id>/OPERATOR_SUMMARY.md`
  (status, tahap, apa yang harus dilakukan operator berikutnya).

Status tahap: `PASS` · `FAIL` · `NOT_VERIFIED` (tidak jalan — selalu
gagal) · `WAITING` (menunggu konfirmasi) · `SKIPPED` (dilewati karena
sudah dikonfirmasi).

## 6. Perintah `ades run`

```sh
ades run --interview <file> [--confirm <brief>] [--contract <kontrak>]
         [--out <dir>] [--run-id <id>] [--stop-after <tahap>]
         [--pin-palette <id>] [--pin-hero <id>] [--pin-type <id>] [--pin-moment <id>]
```

- `--out` — root direktori runs (default: `<repo>/runs`). **Harus
  berada di dalam tree repo** (atau di bawah direktori yang mengandung
  repo): validator kontrak menemukan `data/patterns` +
  `data/resources` dengan berjalan naik dari direktori kontrak; run di
  luar repo gagal validasi karena lokasi, bukan karena kontrak.
- `--stop-after <tahap>` — berhenti setelah tahap itu (exit 12,
  STOPPED_AT); untuk inspeksi/test, bukan jalan produksi.
- `--pin-*` — pin eksplisit untuk deal direction (fitur
  `scripts/direction.mjs`; axis yang di-pin brief menang atas deal).
- Exit: `0` PASS · `1` FAIL/ESCALATED · `2` usage · `10` menunggu
  konfirmasi · `11` BLOCKED · `12` STOPPED_AT.

## 7. Langkah MANUAL operator — 7 gap menjual

Tujuh hal ini **tidak punya modul di ADES**. Tahap handover
mencatatnya sebagai langkah manual — bukan fitur otomatis, bukan modul
palsu:

1. **CRM & pipeline** — catat lead di CRM/spreadsheet operator.
2. **Penawaran / paket** — susun penawaran & harga dari brief +
   `stack.json`; kirim manual; harga di situs harus sama.
3. **Portofolio / testimoni nyata** — pakai nama/logo/testimoni hanya
   dengan izin tertulis; tanpa izin, beri label
   "Contoh — ilustrasi, bukan klien nyata". Jangan karang testimoni.
4. **Komunikasi klien** — balas via kanal yang disepakati; simpan jejak
   persetujuan operator per tahap.
5. **Closing / kontrak / bayar** — kontrak + pembayaran di luar ADES;
   ADES tidak memproses pembayaran.
6. **Manajemen revisi** — hitung revisi terhadap paket (Starter: 2
   revisi); di luar paket = penawaran baru.
7. **Analitik konversi & purna jual** — pasang analitik setelah deploy;
   perawatan/update dicatat manual.

`liveUrl` dicatat `null` sampai deploy benar-benar terjadi (push ke
GitHub Pages oleh operator/koordinator — runner ini TIDAK push, dan
tidak mengarang URL).

## 8. Yang diasumsikan dari Pekerja A (belum ada saat Fase 21 ditulis)

Diverifikasi 13 Des 2026 di clone ini — ketiganya TIDAK ADA:

- `scripts/parse-interview.mjs`:
  `node scripts/parse-interview.mjs <interview.txt> --out <brief.json>`
- `scripts/stack-resolve.mjs`:
  `node scripts/stack-resolve.mjs <brief.json> --out <stack.json>`,
  `stack.json` = `{ core: [...], modules: [...], off: [...] }`
- `data/stack-decisions.json` (dibaca oleh stack-resolve)
- `data/interview-questions.json`:
  `{ version, questions: [{ id, question, briefField, required }] }`

Bila antarmuka asli berbeda, koordinator menyesuaikan pemanggilan di
tahap 1–3 saja. Untuk test, runner memakai stub lokal via
`ADES_TOOL_DIR` / `ADES_ORCHESTRATE` — stub selalu dicatat
(`stub: true` di laporan + peringatan STUBBED di
`OPERATOR_SUMMARY.md`) dan tidak pernah disajikan sebagai verifikasi.

## 9. Temuan selama Fase 21 (bukan tugas runner, dicatat untuk koordinator)

- **Katalog vs compiler:** hero `evidence-strip` ada di
  `data/direction-catalogs.json` tapi ditolak `src/compiler/compile.mjs`
  (Fase 14 C-03 allowlist). Deal yang memakai framing itu membuat build
  gagal. Perlu diputuskan: tambah ke allowlist compiler, atau keluarkan
  dari katalog.
- **Direction vs external dependencies:** `apply-direction.mjs`
  mengganti `type.families` sesuai deal, tapi `external.dependencies`
  (URL Google Fonts) tidak ikut diperbarui — deal `archivo-narrow`
  pada kontrak yang mendeklarasikan Fraunces membuat repo validator
  gagal (`page CSS has a generic fallback for that family`). Deal yang
  cocok dengan font yang dideklarasikan (atau pembaruan dependencies
  di apply-direction) diperlukan agar build `--validate` lolos.
