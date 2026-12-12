# Motion policy (D6 — emilkowalski)

Otoritas aturan gerak ADES: skill `motion` emilkowalski-skills.
Runtime executor tetap **gsap** — tidak ada yang diganti.

## Token kanonis (machine-readable: `data/motion-policy.json`)

| Token | Nilai |
|---|---|
| Hero load-in | 0.55 dtk, `power3.out` |
| Reveal | y:24, 0.6 dtk, `power2.out`, start `top 88%`, once |
| Lenis | `lagSmoothing(0)`, di-wire ke GSAP ticker |
| Ease-out (masuk) | `cubic-bezier(0.23, 1, 0.32, 1)` |
| Ease-in-out (bergerak) | `cubic-bezier(0.77, 0, 0.175, 1)` |
| Ease-drawer | `cubic-bezier(0.32, 0.72, 0, 1)` |
| Easing unslop (hover/mikro) | `cubic-bezier(0.22, 1, 0.36, 1)` |

> **Wiring compiler (Fase 15C merge):** `compile.mjs` MEMBACA
> `data/motion-policy.json` di module load dan memakai nilai kanonisnya
> (heroLoadInMs, heroLoadInEase, reveal y/durationMs/ease/start/once).
> File hilang/rusak = build gagal keras (throw), bukan fallback diam-diam
> ke angka hardcode. Token kanonis di atas sekarang dieksekusi compiler,
> bukan hanya didokumentasikan.

## Aturan (ringkas — detail penuh di `scripts/qa-motion.mjs`, M01–M15)

- **Gate frekuensi:** dipakai ≥100×/hari = tanpa animasi sama sekali.
- **Tujuan bernama:** tiap animasi punya tujuan dalam satu kalimat.
- **Easing:** ease-out saat masuk, ease-in-out saat bergerak, ease saat
  hover, linear hanya untuk yang konstan. **Tidak pernah ease-in pada UI.**
- **Anggaran durasi:** UI ≤300ms (press 100–160, tooltip 125–200,
  dropdown 150–250, modal/drawer 200–500); entrance hero/marketing
  0.5–0.6 dtk.
- **Properti:** hanya `transform`/`opacity` (+ `clip-path`, `height`
  untuk accordion).
- **Scale:** jangan pernah `scale(0)`; masuk dari `scale(0.9–0.97)` +
  `opacity: 0`; press feedback `scale(0.97)` @ ~160ms.
- **Koreografi:** satu entrance per container; stagger 30–80ms
  (total produk UI <~300ms), hero/marketing 100–150ms; exit serentak
  dan lebih pendek dari entrance.
- **Interupsi:** animasi harus bisa diinterupsi di tengah jalan.
- **Gesture:** dua fase — track 1:1 tanpa easing, release spring
  ber-velocity; dismiss 40–50% atau velocity >~0.11; rubber-band.
- **Mobile:** hero `100svh`, shell `100dvh`, font input ≥16px,
  `touch-action: manipulation`, hover di-gate
  `@media (hover: hover) and (pointer: fine)`.
- **Reduced-motion:** varian lebih lembut (opacity-only), **bukan nol**.
  Mematikan total dicatat sebagai `deviation` — pilihan yang bisa
  dipertahankan, bukan FAIL.
- **Layout shift:** `<img>` berdimensi, fallback font dengan
  `size-adjust` + preload, skeleton.

## Keputusan ADES beralasan

### Satu easing (unslop) vs keluarga easing (emilkowalski)

Unslop menuntut satu easing global; emilkowalski menuntut easing
per peran. Resolusi ADES: **satu easing per peran, bukan satu easing
global** — ease-out untuk entrance, ease-in-out untuk gerakan,
ease-drawer untuk drawer, easing unslop untuk hover/mikro-interaksi.
Alasan: tiap peran punya fisika berbeda (masuk vs bergerak vs drawer);
satu easing global memaksa salah satu peran terasa salah. Ini keputusan
ADES, bukan klaim dari repo mana pun.

### Reveal 0.6 dtk (emilkowalski) vs cap entrance unslop 300–500ms

**DIPUTUS (merge Fase 15C):** allowance marketing emilkowalski
(0.5–0.6 dtk) yang menang untuk entrance hero/marketing dan scroll
reveal konten marketing — reveal 0.6 dtk dipertahankan. Cap unslop
300–500ms berlaku untuk entrance UI (tooltip, dropdown, modal, press
feedback). Alasan: entrance marketing dibaca sekali saat halaman
dibuka/di-scroll, bukan dipakai berulang seperti kontrol UI; memotongnya
ke 300ms membuat halaman terasa terburu-buru. M04 tetap WARN bila ada
entrance UI yang melewati cap.

### Hero load-in disamakan di 550ms

**DIPUTUS (merge Fase 15C):** kontrak 900ms / kanon 550ms / build 0ms
disamakan ke **550ms** — kontrak v10 mendeklarasikan `heroLoadInMs: 550`
+ `motion.heroIntro` (duration 0.55, ease `power3.out`), dan compiler
memakai kanon dari `data/motion-policy.json` sebagai default. Build 0ms
(hilangnya hero intro di Fase 14 C-12) ditutup: D1 direction deal
mengembalikan SATU hero entrance sebagai elemen berani halaman, jadi
T08 (taste-pregate) terpenuhi tanpa waiver.

### Reduced-motion nol vs varian lebih lembut

**DIPUTUS (merge Fase 15C):** ADES mempertahankan **nol gerak** saat
`prefers-reduced-motion` (guard di motionScript + `transition:none` di
CSS) — dicatat `deviation` oleh M13, bukan FAIL. Alasan: nol gerak
adalah pilihan paling aman untuk gangguan vestibular; varian
opacity-only emilkowalski tetap bergerak dan berisiko bagi pengguna
yang secara eksplisit meminta tanpa gerak. Ini penyimpangan yang
disengaja dan didokumentasikan, bukan kelalaian.

### Tracking 0.12em (Fase 2) vs unslop U3 (tracking 0 di bawah 16px)

**DIPUTUS (merge Fase 15C):** ADES mempertahankan **tracking 0.12em**
untuk label/eyebrow uppercase — keputusan brand Fase 2, bukan
kecelakaan. U3-tracking akan FAIL pada label kecil; itu dicatat sebagai
penyimpangan yang disengaja di laporan review, bukan di-waive
diam-diam. Alasan: letterspacing adalah suara brand ADES (kicker,
label, tombol); menghilangkannya meratakan identitas visual halaman.

### Radius pill 999px vs unslop U4 (kontrol 8–10px)

**DIPUTUS (merge Fase 15C):** ADES mempertahankan **pill 999px** untuk
tombol (`.btn`/`.cta`/`.ghost`/submit) — house style yang disengaja.
U4-radius akan FAIL pada tombol; itu dicatat sebagai penyimpangan yang
disengaja di laporan review, bukan di-waive diam-diam. Alasan: pill
adalah bentuk tombol ADES sejak v2.2; radius 8–10px mengubah identitas
visual seluruh halaman demi satu aturan katalog.

### F01 + F14 butuh perubahan compiler

**DIKERJAKAN (merge Fase 15C):** `compile.mjs` kini menokenisasi
font-family + semua warna literal (shadow, gradien, panel) ke `:root`
(`--font-body`, `--ink-*`, `--paper-*`, `--grad-dark-*`,
`--wordmark-*`, `--panel-*-bg`) dan meng-emit stamp
`/* ADES · … · schema v2.7 */` sebagai baris pertama CSS.

### T08 (hero entrance + dealt moment) vs Fase 14 C-12

**DIPUTUS (merge Fase 15C):** konflik ditutup seperti di atas — v10
mendeklarasikan `motion.heroIntro` + dealt moment D1, dan T08
menerima bentuk `contract.moments` (array top-level dari
apply-direction) selain `motion.moment`. Tidak ada waiver.

## Konflik terbuka (jangan diselesaikan diam-diam)

Tidak ada — kedelapan butir Pekerja 2 diputuskan di atas pada merge
Fase 15C. Bila konflik baru muncul, tambahkan di sini dengan putusan
tertulis, jangan di-waive diam-diam.
