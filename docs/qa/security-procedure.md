# Prosedur Keamanan — Fase 15 Bagian C (Pekerja 3)

Sumber: **cloudflare-security-audit-skill** (MIT; SKILL.md dibaca dari
clone), **security-and-hardening** (MIT, verified), **trailofbits-skills**
(CC BY-SA 4.0 — lihat §4 atribusi). Bagian mesin: `scripts/qa-security.mjs`
(SC01–SC07) + `data/patterns/security-finding-contract.json`.

## 1. Kontrak temuan (cloudflare) — mengikat untuk SEMUA temuan keamanan

Kandidat **BUKAN** temuan terkonfirmasi tanpa keenam hal ini:

1. principal ber-trust-rendah,
2. input/aksi yang diterima,
3. kontrol yang dimaksud,
4. boundary yang dilanggar,
5. principal/sumber daya terdampak,
6. hasil konkret yang teramati.

Deviasi checklist, best-practice yang hilang, atau tebakan perilaku
deployment **TIDAK BOLEH** naik jadi temuan keamanan.

## 2. Verdict tiga-keadaan

- `confirmed` — terbukti dengan hasil konkret teramati. Severity
  HANYA untuk confirmed: critical = aktor tak-terautentikasi dapat
  eksekusi kode / akses penuh data-store / takeover akun; high =
  kontrol eksplisit dikalahkan penuh dengan konsekuensi nyata;
  medium/low/informational berjenjang.
- `needs_validation` — hipotesis boundary yang terblokir fakta spesifik.
  **BUKAN** temuan low-confidence, dan **TIDAK PUNYA** severity.
- `rejected` — terbukti bukan temuan.

Laporan `qa/security.json` mengikuti kontrak ini: tiap finding membawa
`verdict` + `evidence`. `needs_validation` tidak menggagalkan run, tapi
dicatat sebagai hutang verifikasi.

## 3. Diff-review mode (SC06)

Tiap revisi compiler/pola di-review dengan satu pass read-only terbatas
atas satu perubahan, dibaca terhadap baseline audit terakhir. Cacat yang
sudah ada di baseline **TIDAK** dilaporkan ulang.

## 4. Second check + varian search

Second check oleh verifier segar (1 agen per 10 temuan) untuk membunuh
false positive dan mengoreksi severity; varian search untuk tiap temuan
medium+ (tempat lain dengan root cause sama).

## 5. Dependency check OSV (SC07) — butuh persetujuan

Advisories dari OSV + satu keputusan reachability per paket terdampak
(hanya dependensi produksi, severity medium+). Ini satu-satunya langkah
yang mengirim data keluar (nama+versi paket publik) sehingga **WAJIB
minta persetujuan dulu**. Jalankan hanya bila ada perubahan dependensi
(package.json/lockfile/vendor).

## 6. Universal execution safety

Kode target hanya dieksekusi di sandbox OS-enforced: tanpa network
eksternal, environment kosong dari allowlist eksplisit, target read-only,
batas CPU/memori/waktu eksplisit. Bila satu kontrol tak bisa ditegakkan,
**JANGAN** eksekusi — laporkan sebagai blocker `needs_validation`.

## 7. Subset situs statis (security-and-hardening)

Yang berlaku untuk halaman statis satu halaman: **output encoding**
(escape konten pengguna/template — sejalan perbaikan `esc()` dari run
Cloudflare 2026-12-03) + **header keamanan saat deploy** (CSP/HSTS/
nosniff/X-Frame-Options via `_headers` / hosting, cek SC05) + **audit
dependensi**. Query terparameterisasi dan hashing password TIDAK berlaku
(tanpa backend) dan tidak boleh dipaksakan jadi cek. **STRIDE penuh
DITOLAK sebagai cek wajib halaman statis** — hanya bila proyek punya
form/backend.

## 8. Inventaris supply-chain (trailofbits-skills, SC01)

Cek QA dependensi = daftar CDN/npm yang dimuat halaman, versi ter-pin,
tanpa dependensi tak dikenal; temuan hanya bila proyek punya surface
yang layak diaudit. Pola static-analysis dipakai sebagai referensi.

### Atribusi (mengikat — CC BY-SA 4.0)

Trail of Bits Skills dilisensikan CC BY-SA 4.0. Adaptasi teks skill
butuh **atribusi + share-alike**. Rute aman yang dipakai ADES: pola/
referensi dengan atribusi tercatat di sini, **JANGAN salin verbatim**
tanpa catatan share-alike. Atribusi: "Supply-chain inventory pattern
adapted from Trail of Bits Skills (CC BY-SA 4.0)".

## 9. Yang TIDAK masuk

- `security-best-practices` (QiuShuiqaq): **DITOLAK sementara** — LICENSE.txt
  belum dibaca (SPDX ambigu), provenance ambigu vs `openai/skills`.
  Syarat masuk kembali: baca LICENSE.txt sampai SPDX jelas + tentukan
  sumber kanonis. Perannya pun duplikat Cloudflare + security-and-hardening.
- Identitas cloudflare-security-audit-skill sebagai "repo video" tetap
  **TIDAK TERVERIFIKASI** — jangan kutip sebagai repo video.
