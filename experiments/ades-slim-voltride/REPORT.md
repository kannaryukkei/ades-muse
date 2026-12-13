# VoltRide — ADES Slim design report

## Diagnosis

Orang datang karena ingin menekan biaya perjalanan di tengah bensin dan macet Surabaya, dan takut jarak pakai sepeda listrik tidak sesuai klaim atau tidak ada bengkel saat unit bermasalah. Karena itu halaman menjawab dua hal lebih dulu: ongkos perjalanan dan dukungan setelah pembelian.

## Tiga arah yang dipertimbangkan

Skala 1–5 per dimensi; skor membandingkan konsep arah sebelum implementasi, bukan nilai akhir website.

| Dimensi | A. Route Cost Lab | B. Surabaya Street Utility | C. Workshop Engineering |
|---|---:|---:|---:|
| Kesan pertama | 5 | 4 | 4 |
| Identitas | 5 | 4 | 4 |
| Warna | 5 | 5 | 4 |
| Tipografi | 4 | 5 | 4 |
| Layout / ritme | 5 | 3 | 4 |
| Copy | 5 | 4 | 4 |
| Foto / visual | 4 | 4 | 3 |
| Rasa premium | 4 | 3 | 4 |
| **Total / 40** | **37** | **32** | **31** |

- **A — Route Cost Lab (pemenang):** komposisi editorial dua kolom, palet deep evergreen + lime, tipografi Space Grotesk/DM Sans, hero ilustrasi teknis, dan kalkulator jarak/ongkos sebagai mekanisme utama.
- **B — Surabaya Street Utility:** poster urban dengan headline besar, warna cobalt/oranye, layout editorial asimetris, dan katalog berbasis skenario komuter. Lebih ekspresif, tetapi hitungan biaya kurang dominan.
- **C — Workshop Engineering:** bahasa blueprint abu-batu dan kuning safety, diagram komponen, spesifikasi padat, dan alur servis. Lebih teknis, tetapi berisiko terasa seperti katalog bengkel.

## Arah pemenang dan signature move

**Route Cost Lab** dipilih karena paling langsung menerjemahkan janji bisnis menjadi alat keputusan. Signature move-nya adalah kalkulator rute yang mengubah pilihan model dan jarak harian menjadi rentang biaya listrik per perjalanan, biaya per kilometer, serta porsi jarak pakai. Bahasa visual grid teknis dan penanda lime dibawa dari hero ke bagian simulasi dan detail produk.

Visual sepeda di hero adalah ilustrasi SVG konseptual, bukan foto produk aktual. Foto stok tidak digunakan agar tidak menyiratkan model/unit VoltRide yang tidak dibuktikan oleh PRD. Tidak ada testimoni, rating, jumlah pelanggan, atau klaim performa buatan.

## Hasil cek pagar

| Pemeriksaan | Status | Catatan |
|---|---|---|
| Label bisnis contoh / testimoni | Lulus | Tidak ada klaim klien atau testimoni; tidak ada label bisnis contoh karena halaman ini merepresentasikan bisnis dalam PRD, bukan contoh klien yang dikarang. |
| Fakta dan harga | Lulus | Lima model, tiga layanan, harga, garansi, jam, alamat, dan kontak mengikuti PRD. |
| CTA WhatsApp | Lulus | CTA header, test ride, tiap model, servis, dan CTA mobile menuju nomor PRD; tidak ada form booking. |
| Kalkulator | Lulus dengan batasan transparan | Rentang biaya dihitung dari biaya cas penuh Rp3.000–5.000 dibagi jarak pakai 80–90% dari jarak katalog. Hasil ditandai sebagai estimasi, bukan pengukuran per model. |
| Kontras ≥4,5:1 | Lulus pada sampel representatif | Pasangan teks/permukaan utama diukur; rasio terendah pada sampel 4,59:1. Ini bukan sertifikasi otomatis seluruh kombinasi warna. |
| Body ≥16px di HP | Lulus | Ukuran dasar body 16px. Label, angka pendukung, dan microcopy sekunder lebih kecil dan tidak menggantikan paragraf utama. |
| Satu H1 dan urutan heading | Lulus | Satu H1; section memakai H2; item memakai H3. |
| Alt text / artwork | Lulus | Ilustrasi SVG inline memiliki title dan description; tidak ada foto stok atau elemen `<img>`. |
| Target sentuh | Lulus untuk kontrol utama | CTA utama 46–48px, kontrol menu 44px, tombol katalog mobile dinaikkan menjadi 44px; input simulasi memiliki area sentuh yang lebih besar dari track visualnya. |
| Overflow horizontal | Lulus | Playwright memeriksa 360, 390, 768, dan 1440px; `scrollWidth` sama dengan lebar viewport di semua ukuran. |
| Skip link | Lulus | Skip link menuju `#main`. |
| Ukuran gambar | N/A | Tidak menggunakan elemen `<img>`; ilustrasi SVG inline. |
| Kata terlihat ≤450 | Lulus | `body.innerText` menghitung 399–400 kata saat FAQ tertutup, dan 447–448 kata saat seluruh FAQ dibuka di semua ukuran uji. |
| Interaksi | Lulus | Kalkulator berubah saat model/jarak diganti; navigasi mobile dapat dibuka; tidak ditemukan error JavaScript pada pengujian browser. |
| Render 390px + 1440px | Terverifikasi lokal | Screenshot dibuat dengan Chromium/Playwright dan diperiksa secara visual. Tidak ada GitHub Actions artifact yang digunakan untuk render ini. |

## Keterbatasan

- PRD tidak memberikan foto produk VoltRide, foto toko/bengkel, atau spesifikasi konsumsi energi per model. Halaman menggunakan ilustrasi konseptual dan estimasi transparan dari angka FAQ, bukan menyamarkannya sebagai hasil pengujian per model.
- Biaya per kilometer memakai asumsi proporsional antara biaya cas penuh dan jarak pakai; bukan pengukuran watt-hour per kilometer. Nilai rupiah dibulatkan untuk tampilan.
- Render screenshot lokal menggunakan system font fallback karena lingkungan render tidak memuat Google Fonts dari jaringan. HTML tetap memuat font eksternal dengan fallback yang ditentukan.
- Screenshot yang diverifikasi berasal dari render lokal Playwright, bukan GitHub Actions artifact. Hasil Actions untuk branch ini belum diklaim.
- Stok, varian warna, tenor cicilan selain yang disebutkan, dan rincian garansi yang tidak ada di PRD tidak ditambahkan.