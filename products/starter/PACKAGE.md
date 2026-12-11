# Paket Starter — ADES Landing Page (satu halaman)

> **STATUS: ANGKA FINAL DITETAPKAN 11 DES 2026 — DOKUMEN PAKET SIAP PAKAI UNTUK PENAWARAN, BUKAN PENAWARAN YANG SUDAH DIKIRIM.**
> Harga di §4, jumlah revisi di §5, dan timeline di §6 adalah **angka final yang ditetapkan Muse atas delegasi wewenang putusan owner (11 Des 2026)** — bukan lagi usulan awal. Perubahan atas angka-angka ini setelah tanggal ini butuh penetapan baru yang dicatat di dokumen ini.
>
> Dokumen ini adalah paket komersial untuk tier **starter** — satu-satunya tier
> ADES yang berstatus **CURRENT PROVEN PRODUCTION BASELINE**
> (`products/starter/PRODUCT_PROFILE.md` v0.1.0). Tier **business** (0/11 syarat §9 terpenuhi) dan tier
> **custom** (placeholder, belum dikembangkan) **tidak dijual** lewat paket
> ini — lihat §8.
>
> Sumber status tier: `products/README.md` (repo `kannaryukkei/ades-muse`,
> head `e5ce73ec`).

## 1. Apa itu paket starter

Satu landing page statis (satu halaman publik / satu rute utama) untuk satu
bisnis, satu audiens utama, dan satu tujuan konversi utama — dibangun dengan
compiler ADES (`ades build`) dari kontrak JSON yang disetujui, dan lolos QA
gate validator v2.7 sebelum diserahkan. Ini layanan desain + pengembangan,
bukan konsultasi bisnis, bukan strategi pemasaran penuh, dan bukan aplikasi
web kustom (profil starter §1).

Contoh yang sudah terbukti dengan pipeline ini: **Roda Pagi** — bengkel
sepeda, satu halaman, di-generate ulang dari kontrak lalu di-diff dengan
HTML emas (Fase 2–3). Roda Pagi adalah contoh internal; paket ini **tidak**
mengklaim Roda Pagi sebagai klien berbayar, testimoni, atau portofolio
klien — tidak ada testimoni atau daftar klien dalam dokumen ini, karena
tidak ada yang terbukti.

## 2. Yang termasuk

- **Brief → kontrak → build.** Intake brief klien, kontrak JSON ADES, dan
  satu halaman hasil `ades build` (HTML/CSS/JS statis; Vite atau framework
  hanya bila kebutuhan nyata membenarkannya — profil §3).
- **Desain.** Hierarki konten yang disetujui, arah visual, dan satu perjalanan
  pengunjung utama (primary visitor journey), dieksplorasi lewat siklus
  R1–R3 ADES.
- **QA gate v2.7.** Validator kontrak v2.7 dan QA situs (termasuk rendered
  QA bila berlaku) dijalankan atas build yang diserahkan; bukti QA diserahkan
  bersama handover. Lihat §7 untuk yang terjadi bila gate tidak lolos.
- **Aset.** Gambar/aset dengan hak pakai dan provenance yang terdokumentasi;
  alt text bila diperlukan.
- **Deploy.** Deploy ke GitHub Pages (atau hosting statis yang disetujui
  klien/operator) **hanya setelah otorisasi eksplisit** dari operator/klien
  dan setelah verifikasi. Domain kustom dan TLS **bila tersedia** —
  maksudnya: domain disediakan/disetujui klien, dan TLS/redirect/DNS/header
  diverifikasi hanya setelah deploy yang diotorisasi; bila belum ada deploy
  yang diotorisasi, statusnya dicatat **NOT_VERIFIED** (profil §6 butir 8).
  Paket ini tidak menjanjikan domain gratis atau sertifikat di luar yang
  disediakan platform hosting yang dipakai.
- **Handover.** Instruksi run lokal dari checkout bersih, repo/commit
  penyerahan, batasan yang diketahui, kepemilikan, status hosting/domain,
  dan biaya berulang bila ada (profil §6 butir 7).
- **Kriteria penerimaan** (profil §6, 8 butir): halaman mengimplementasikan
  PRD dan tugas utama pengunjung; fakta/harga/klaim akurat atau secara
  eksplisit ditandai belum terselesaikan/dihilangkan; desain koheren di
  mobile, tablet, dan desktop; semua link/tombol/CTA/interaksi dalam scope
  berfungsi atau secara eksplisit ditandai tidak tersedia/disimulasikan;
  gambar termuat dengan hak pakai terdokumentasi; tidak ada overflow
  responsif material, runtime error yang memblokir, atau isu aksesibilitas
  kritis tanpa pengecualian tercatat; kontrol Security Standard yang
  berlaku diterapkan secara proporsional.

## 3. Yang TIDAK termasuk

Sesuai profil starter §4 (bukan daftar tambahan dari paket ini):

- Riset pasar mendalam atau strategi kompetitor di luar baseline riset umum
  ADES; positioning bisnis atau redesign penawaran.
- Copywriting strategis penuh dari brief bisnis yang tidak lengkap.
- Pembuatan identitas merek (brand identity) atau strategi merek penuh.
- Fotografi yang dipesan khusus, produksi aset skala besar, atau paid media.
- Backend, database, CMS, akun pengguna, atau workflow aplikasi kustom.
- Pengelolaan konten berkelanjutan, operasi hosting, atau retainer
  pemeliharaan.
- Halaman kedua atau lebih, arsitektur multi-rute, dan navigasi antar-halaman
  (itu wilayah tier business — **belum production-approved, tidak dijual**).
- Perilaku aplikasi apa pun: data persisten, autentikasi, peran/izin,
  dashboard, workflow bisnis, booking engine, pemrosesan pembayaran, API
  privat, atau integrasi kompleks (itu wilayah tier custom — **placeholder,
  belum dikembangkan, tidak dijual**).
- Form, booking, pembayaran, atau aksi eksternal lain hanya direpresentasikan
  sebagai fungsional bila terhubung ke layanan nyata yang sudah terverifikasi
  dan diotorisasi. Simulasi lokal **tidak pernah** disajikan sebagai
  pengiriman langsung (profil §3).

Bila kebutuhan klien ternyata melewati batas satu halaman, scope dinilai
ulang di bawah penawaran Custom Website dan profil delivery yang sesuai
(`business` atau `custom`) — dan **tidak** dengan cara mempertahankan harga
landing page sambil menyerap scope tambahan secara diam-diam (profil §7–§8;
`products/README.md` §4.3).

## 4. Harga final

- **IDR 1.500.000** — harga final untuk paket starter satu halaman,
  sesuai profil starter §8 ("Current Landing Page base offer reference:
  IDR 1,500,000"), ditetapkan sebagai harga final **11 Des 2026**.
- **Harga final** berarti: harga ini yang dipakai untuk penawaran — bukan
  lagi referensi yang masih bisa direvisi owner secara sepihak. Perubahan
  harga setelah tanggal penetapan butuh penetapan baru yang dicatat di
  dokumen ini. Harga ini **bukan** kriteria penerimaan teknis dan **bukan**
  harga publik yang dijamin. Sebelum setiap komitmen klien, konfirmasi
  kapasitas, scope, syarat komersial, dan penawaran tertulis (profil §8).
- Harga dihitung dari scope lengkap yang disetujui dan asesmen
  effort/risiko — bukan pengali tetap atau rumus jumlah halaman
  (`products/README.md` §4.3 butir 5). Tidak ada harga lain yang tercantum
  di dokumen ini, dan tidak ada harga untuk tier business/custom, karena
  tidak ada yang ditetapkan.
- Yang tidak tercantum di sini (dan karenanya tidak termasuk harga):
  biaya domain, biaya hosting berbayar bila ada, dan biaya layanan pihak
  ketiga — dicatat di handover bila berlaku.

## 5. Jumlah revisi

**Angka final — ditetapkan 11 Des 2026.**

- Termasuk **2 (dua) putaran revisi desain** setelah build pertama
  diserahkan untuk ditinjau: tiap putaran adalah satu batch koreksi
  terkumpul dari klien atas build yang sama (bukan satu koreksi per pesan).
- Revisi dihitung terhadap scope yang sudah disetujui di brief/PRD.
  Perubahan material atas batas satu halaman, tujuan pengunjung, audiens,
  integrasi, penanganan data, risiko keamanan/privasi, atau tanggung jawab
  pemeliharaan **bukan** revisi — itu perubahan scope yang butuh asesmen
  dampak + penawaran/approval revisi sebelum pekerjaan lanjut (profil §7).
- Putaran revisi tambahan di luar yang termasuk, bila disetujui, dinilai
  dan dikutip terpisah sebelum dikerjakan. Tidak ada katalog add-on publik
  (profil §4).

## 6. Timeline

**Angka final — ditetapkan 11 Des 2026. Tidak ada tenggat tetap lain yang ditetapkan profil mana pun.**

- Timeline indikatif: **± 7–14 hari kerja** sejak **brief lengkap +
  aset/foto nyata klien diterima** (lihat §7) sampai build siap handover —
  dengan asumsi 2 putaran revisi di §5 dan tanpa perubahan scope di tengah
  jalan.
- Waktu tunggu klien (menjawab pertanyaan, memberi aset, meninjau build)
  tidak dihitung dalam timeline ini. Bila brief/aset tidak lengkap,
  timeline belum berjalan — ADES bertanya, memakai pengganti yang disetujui
  secara eksplisit, atau menghilangkan klaim yang tidak didukung; informasi
  yang hilang tidak mengizinkan ADES mengarang fakta bisnis (profil §4).
- Deploy dilakukan setelah otorisasi eksplisit dan verifikasi; deploy
  GitHub Pages dapat mengalami lag beberapa menit — itu bukan bagian dari
  timeline pengerjaan.

## 7. Syarat mulai

Pekerjaan tidak dimulai sebelum semua ini ada:

1. **Brief yang disetujui** — identitas bisnis, produk/layanan, harga,
   fakta operasional, audiens target, dan hasil bisnis yang diinginkan,
   sejauh diketahui klien (profil §4).
2. **Foto/aset nyata dari klien** (atau persetujuan eksplisit atas
   alternatif berlisensi/digenerate yang tepat). Tanpa foto/aset nyata,
   halaman tidak boleh mengklaim menampilkan bisnis klien yang sebenarnya.
   Klaim, testimoni, dan bukti hanya dipakai dengan izin publikasi.
3. **Detail kontak, kebijakan, dan batasan legal/privasi/merek** dari klien.
4. **Persetujuan tertulis atas scope satu halaman** (dan harga final di §4)
   sebelum build dimulai.

Bila fakta atau aset kritis hilang: ADES bertanya, memakai pengganti yang
disetujui, atau menghilangkan klaim yang tidak didukung — tidak mengarang
(profil §4).

## 8. Bila gate tidak lolos — perbaiki desain, bukan longgarkan gate

- Build yang gagal validator v2.7 atau QA situs **tidak diserahkan** dan
  **tidak di-deploy sebagai \"lolos\"**. Yang diperbaiki adalah **desain
  dan/atau kontraknya** sampai patuh pada gate — gate tidak dilonggarkan,
  ambang tidak diturunkan, dan peserta/check tidak dikecualikan supaya
  lolos.
- Preseden yang mengikat: di Fase 3, situs emas Roda Pagi sendiri **tidak
  lolos** gate saat itu (suite keseluruhan FAIL untuk generated maupun
  golden) — dan gate tetap tidak dilonggarkan; yang dicatat adalah
  kegagalannya secara jujur. Keputusan `promisesAttested` Fase 3
  (Opsi B) juga bukan pelonggaran: gate baru menuntut lebih banyak
  informasi (3 check menggantikan 1), bukan lebih sedikit.
- Kegagalan gate dicatat apa adanya di handover/QA evidence, termasuk
  check mana yang gagal dan mengapa. Klaim \"lolos QA\" hanya boleh merujuk
  pada run validator/QA yang benar-benar dijalankan atas build yang
  diserahkan, dengan skornya.
- Aturan yang sama berlaku untuk owner-test (`docs/owner-test-protocol.md`):
  hasil owner-test adalah sinyal internal, bukan bukti stranger test, dan
  tidak boleh dipakai untuk menyatakan gate stranger test lolos.

## 9. Yang sengaja tidak ada di paket ini

- **Tier business:** tidak dijual. 11 syarat production-readiness §9
  profil business belum satu pun terverifikasi terpenuhi
  (`products/README.md`). Tidak ada janji multi-page, batas halaman tetap,
  waktu delivery, atau harga business di dokumen ini.
- **Tier custom:** tidak dijual. Profilnya `0.2.0-placeholder`; 8 area
  kapabilitasnya dinyatakan \"Not yet defined or approved\".
- **Testimoni, daftar klien, dan portofolio klien:** tidak ada — tidak ada
  yang terbukti. Satu-satunya contoh yang dirujuk adalah Roda Pagi,
  contoh internal dari pipeline ADES, bukan klien berbayar.
- **Jaminan hasil bisnis** (mis. jumlah pengunjung, penjualan, atau
  peringkat pencarian): tidak ada. Paket ini menjual satu halaman yang
  lolos gate, bukan hasil bisnis.

## 10. Rujukan

- `products/starter/PRODUCT_PROFILE.md` v0.1.0 (kontrak produk starter)
- `products/README.md` (status split tier; 11 syarat business §9)
- `docs/sellable-bar.md` (check 1–5, termasuk owner verdict)
- `docs/stranger-test-protocol.md` + `docs/stranger-test-record.md`
  (protokol stranger test Fase 3 — **terpisah** dari owner-test)
- `docs/owner-test-protocol.md` + `docs/owner-test-record.md`
  (protokol owner-test — sinyal internal, bukan stranger test)
- `~/workspace/ades-phase3/PHASE3_REPORT.md` (status Fase 3; head
  `bcb8587e`)
