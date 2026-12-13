# Font — Pangkas Kalimas (proof-barbershop)

## File

- `manrope-latin.woff2` (24.532 byte) — Manrope variable font, subset latin,
  bobot 200–800, format woff2. Dipakai sebagai satu-satunya webfont halaman
  (`type.fonts` di kontrak → `@font-face` + `<link rel="preload">` oleh
  compiler).
- `OFL.txt` — teks lisensi SIL Open Font License 1.1 (salinan).

## Sumber (terverifikasi 13 Des 2026)

- Unduh dari Google Fonts API (`fonts.googleapis.com/css2?family=Manrope:wght@200..800`),
  file latin `fonts.gstatic.com/s/manrope/v23/xn7gYHE41ni1AdIRggexSg.woff2`.
- Lisensi: SIL OFL 1.1 — `METADATA.pb` di repo google/fonts
  (`ofl/manrope/METADATA.pb`): `license: "OFL"`, desainer Mikhail Sharanda,
  `Copyright 2018 The Manrope Project Authors`. OFL.txt di atas adalah
  salinan dari `google/fonts/main/ofl/manrope/OFL.txt`.
- Verifikasi file: `fontTools` membaca `fvar` wght 200–800, upm 2000,
  nama keluarga "Manrope".

## Metrik fallback (M14)

`size-adjust 103.27% / ascent 103.23% / descent 29.05%` — dihitung
fontTools dengan metode yang sama seperti Space Grotesk/Inter
(rata-rata advance ASCII 32–126 vs Liberation Sans sebagai proxy Arial),
pada wght 400 (bobot teks terbanyak). Tercatat di
`src/compiler/compile.mjs` (`FONT_FALLBACK_METRICS`).

## Upload

File `.woff2` adalah biner — TIDAK bisa di-push via connector. Bila situs
ini di-deploy ke `examples/proof-barbershop/`, upload file ini via GitHub
web ke `examples/proof-barbershop/assets/fonts/manrope-latin.woff2`
(beserta 8 foto `.jpg` di `assets/`). Sampai file ini ada di repo, halaman
live jatuh ke fallback system-ui — jangan klaim font sudah live sebelum
upload terverifikasi.
