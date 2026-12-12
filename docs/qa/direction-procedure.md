# Prosedur Arah Desain (D1) — Operator

**Tahap:** D1 Arah desain (taste-skill + veto anti-default frontend-design).
**Sumber:** `~/workspace/ades-phase15/duels/D1-arah-desain.md`,
`~/workspace/ades-phase15/audit/taste-skill.md`,
`~/workspace/ades-phase15/audit/frontend-design.md`.
**Status:** wiring Fase 15 Bagian C, pekerja 1 (work-w1).

## Prinsip

Taste-skill memenangkan D1 bukan karena selera yang bagus, melainkan
karena **mekanisme penghasil perbedaan**: deal acak dari katalog +
histori JSON ("pages differ") + gate/vonis konkret. Mekanisme itu yang
di-wiring — bukan selera penulis katalog. Isi katalog adalah benih ADES
sendiri (dari kontrak dan pola di repo), bukan salinan palet taste-skill.

## Alur (4 langkah, berurutan)

### 1. Deal arah

```bash
node scripts/direction.mjs <brief.json|visual-contract.json> \
  [--seed <n>] [--pin-palette|--pin-hero|--pin-type|--pin-moment <id>] \
  [--out <dir>]
# file arah ditulis ke <dir>/<slug>-direction.json
```

- Deal: 1 palet + 1 pasangan tipografi + 1 hero + 1 momen, dari
  `data/direction-catalogs.json` (5 palet, 4 pasangan, 8 hero, 6 momen).
- **Sumbu yang dipatok brief/kontrak TIDAK di-deal ulang.** Bila brief
  mematok palet (mis. `palette.id`), hero, atau tipografi, sumbu itu
  dipertahankan dan hanya sumbu bebas yang di-deal. Ini keputusan ADES
  (duel D1 §2.2.7): brief pelanggan menang atas keacakan.
- **Histori:** `data/direction-history.json` mencatat tuple
  `palet|hero|momen` tiap halaman yang sudah dibuat. Bila deal pertama
  menabrak tuple yang sudah ada, di-deal ulang (maks 50 percobaan).
  Tambah entri baru dengan `--record` (atau `--history` untuk melihat).
- Seed: `hashSeed()` dari slug (nama direktori induk file input) bila
  `--seed` tidak diberikan — deal yang sama bisa diulang.
- Output: JSON dengan `deal`, `attempts`, `historyTuple`,
  `uniquenessReview` (vonis V1/V2 atas palet yang di-deal), dan
  `contractOverrides` (siap dipakai langkah 3).

### 2. Dua-pass (rencana sebelum build)

Deal bukan rencana. Sebelum build, operator menulis rencana dua-pass
untuk arah yang di-deal (lihat `data/anti-default-veto.json`,
bagian `twoPass`):

- **Pass 1 — token:** 4–6 token warna hex, pasangan tipografi,
  satu kalimat konsep layout + wireframe ASCII per hero.
- **Pass 2 — keunikan:** prinsip keunikan (apa yang membuat halaman
  ini tidak bisa ditukar dengan halaman lain), satu elemen berani
  (momen yang di-deal), dan review mekanis V1/V2 atas palet.
- Rencana ini dokumen kerja operator, bukan file yang digenerate.
  Simpan bersama brief bila ada (nama bebas, mis. `direction-plan.md`).

### 3. Terapkan ke kontrak

```bash
node scripts/apply-direction.mjs <contract.json> <direction.json> \
  [--out <contract-baru.json>] [--sections-order "a,b,c"]
```

- Mengubah: token palet (peran dinormalisasi ke
  brand|signal|background|text), `palette.contrast` **dihitung ulang**
  (pasangan yang gagal ambang TIDAK dideklarasikan — dicatat di
  `directionApplied.droppedContrastPairs`, bukan disembunyikan),
  `type.families`, `hero.framing`, dan menambah kunci top-level
  `moments` (momen yang di-deal).
- `--sections-order` hanya menerima urutan dari operator (harus
  menyebut setiap section tepat satu kali). D1 **tidak** me-deal
  urutan section — urutan adalah keputusan operator.
- Kontrak hasil merge divalidasi dengan `validateContract`; bila
  gagal, tidak ada file yang ditulis (exit 1).
- **Hutang jujur:** kunci `moments` dicatat di kontrak, tetapi belum
  ada renderer compiler yang membacanya. Momen memengaruhi arah
  (elemen berani, layout), bukan output build — sampai renderer
  ditulis, jangan klaim momen "tampil" di situs.

### 4. Veto anti-default (sesudah build)

```bash
node scripts/qa-anti-default.mjs <site-dir>
# menulis <site-dir>/qa/anti-default.json, exit 1 bila ada FAIL
```

Delapan veto (V1–V8) dari 5 klaster "default AI" frontend-design
(`data/anti-default-veto.json`):

| Veto | Isi | Vonis |
|---|---|---|
| V1 | cream-serif-terracotta | warn |
| V2 | near-black + satu aksen asam | warn |
| V3 | broadsheet (hairline + serif + kaps) | warn bila ≥2 sinyal, fail bila 3 |
| V4 | saas-card-kit (kartu identik + gradient wash) | **fail** |
| V5 | template-chrome (kaps + meta "A · B · C" + label "WORD —") | **fail** |
| V6 | numeral kepala section yang bukan urutan | **fail** |
| V7 | boldness di mana-mana | warn (pilih SATU yang dipertahankan) |
| V8 | scattered-motion (reveal di tiap section) | **fail** |

**Aturan vonis yang tidak boleh diubah sembarangan:** V1/V2 pada palet
yang **dipatok brief** adalah `warn`, bukan fail — kata-kata brief
sendiri selalu menang; vonisnya adalah diagnosis ("tebus keunikan di
layout/elemen berani, bukan ganti palet"). V4/V5/V6/V8 fail karena
itu keputusan build, bukan brief. V7 hanya warn: skill tidak berkata
elemen mana yang dipertahankan — itu penilaian operator.

## Hasil di v9 (12 Des 2026)

- Deal atas kontrak v9: kind=service, palet/hero/tipe dipatok brief,
  momen `lightbox-gallery` (deal pertama `live-demo-iframe` menabrak
  histori → deal ulang, attempts=2).
- Veto atas v9: **FAIL 4** (V4, V5, V6, V8), warn V1/V2/V7, pass V3.
  Ini cocok dengan temuan duel D1: 3 kartu testimoni identik + 3 kartu
  studi kasus identik, numeral kepala section 01/02/03 yang bukan
  urutan, 34 reveal tersebar, 22 selector eyebrow all-caps.

## File terkait

- `scripts/direction.mjs`, `scripts/apply-direction.mjs`,
  `scripts/qa-anti-default.mjs`, `scripts/qa-direction-shared.mjs`
- `data/direction-catalogs.json`, `data/direction-history.json`,
  `data/anti-default-veto.json`
- `test/direction.test.mjs`, `test/qa-anti-default.test.mjs`
- `docs/qa/fictional-examples-exception.md` (contoh fiktif ber-label)
