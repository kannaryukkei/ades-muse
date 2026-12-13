/** Fixture bersama untuk test QA Fase 15 Bagian C (Pekerja 3). */
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const CLEAN_HTML = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<title>Kopi Ceria — Kopi Susu Gula Aren Asli Bandung Sejak 2019</title>
<meta name="description" content="Kopi Ceria menyeduh kopi susu gula aren asli Bandung setiap pagi. Biji arabika pilihan, gula aren asli, diantar hangat ke mejamu tiap hari. Buka setiap hari.">
<link rel="canonical" href="https://kopi-ceria.example/">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"CafeOrCoffeeShop","name":"Kopi Ceria"}</script>
<style>
body{font-family:system-ui,sans-serif} h1{font-size:clamp(2rem, 9vw, 3.5rem)}
a:focus-visible,button:focus-visible{outline:3px solid currentColor}
button:disabled{opacity:.5;pointer-events:none}
.marquee{animation:scroll 20s linear infinite}
@media (prefers-reduced-motion: reduce){.marquee{animation:none}}
</style></head><body>
<header><nav><a href="#hero">Lewati ke konten</a></nav></header>
<section id="hero"><p class="eyebrow">Kopi susu · Bandung</p>
<h1>Kopi Ceria: Kopi Susu Gula Aren Asli Bandung</h1>
<p>Kopi Ceria menyeduh kopi susu gula aren asli setiap pagi untuk pelanggan Bandung.</p>
<a class="btn" href="https://wa.me/6281234567890">Pesan Sekarang</a>
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>
<img src="kopi-susu-gula-aren.jpg" alt="Segelas kopi susu gula aren Kopi Ceria"></section>
<section id="stats"><h2>Angka Kami</h2><p>1200 cangkir diseduh tiap minggu.</p></section>
<section id="features"><h2>Kenapa Kopi Ceria</h2><p>Biji arabika pilihan dari petani Bandung.</p></section>
<section id="pricing"><h2>Harga</h2><p>Mulai Rp18.000 per cangkir.</p></section>
<section id="faq"><h2>Pertanyaan</h2><details><summary aria-expanded="false">Apakah buka hari Minggu?</summary><p>Ya, buka setiap hari.</p></details></section>
<section id="gallery"><h2>Galeri</h2><a href="kopi.jpg">Lihat foto</a></section>
<footer><a href="mailto:halo@kopi-ceria.example">halo@kopi-ceria.example</a></footer>
<script>
gsap.to(".hero", {duration: 0.55, ease: "power3.out"});
gsap.to(".card", {y: 24, scale: 1.0, duration: 0.6, ease: "power2.out", scrollTrigger: {trigger: ".card", start: "top 88%", pin: true, scrub: true, end: "+=60%"}});
const lenis = new Lenis({ duration: 1.2, lerp: 0.1 });
import("./vendor/photoswipe-lightbox.esm.min.js");
</script></body></html>`;

export const SLOPPY_HTML = `<!doctype html><html><head><meta charset="utf-8">
<title>Ceria</title>
<style>body{font-family:"Inter", "Space Grotesk", "Fraunces", serif} h1{font-size:48px}
.btn{color:#111}</style></head><body>
<p class="eyebrow">Satu</p><p class="eyebrow">Dua</p><p class="eyebrow">Tiga</p>
<h1>Say goodbye to kopi biasa — terbaik di dunia!</h1>
<h1>H1 kedua yang tidak boleh ada</h1>
<p>In today's fast-paced world, kopi kami adalah best-in-class. Hasilnya? 3x lebih cepat!</p>
<p>Kami dipercaya banyak orang dan tanpa setup, tanpa template, tanpa menunggu.</p>
<a class="btn" href="#">Learn More</a>
<button onclick="go()">Submit</button>
<p>Emoji sebagai ikon 🚀🔥 dan klaim tanpa bukti.</p>
<svg viewBox="0 0 16 16"><path d="M0 0h16"/></svg>
<img src="IMG_1234.jpg"><img src="foto.jpg">
<a href="#tidak-ada">Tautan rusak</a>
<h3>Lompat level heading</h3>
<script>
const api_key = "sk-abcdefgh12345678";
document.body.innerHTML = location.hash;
gsap.to(".x", {scrollTrigger: {pin: true}});
const lenis = new Lenis({ syncTouch: true, duration: 2.5 });
const knot = new THREE.TorusKnotGeometry(1, 0.3, 100, 16);
document.querySelector(".marquee").animate([{transform: "translateX(0)"}], {});
</script></body></html>`;

export async function stageSite(html, extra = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'ades-w3-'));
  await writeFile(join(dir, 'index.html'), html, 'utf8');
  for (const [name, content] of Object.entries(extra)) {
    await writeFile(join(dir, name), content, 'utf8');
  }
  return dir;
}

export async function readReport(dir, name) {
  const { readFile } = await import('node:fs/promises');
  return JSON.parse(await readFile(join(dir, 'qa', `${name}.json`), 'utf8'));
}
