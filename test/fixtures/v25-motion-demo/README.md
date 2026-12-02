# ADES-Muse v2.5 — motion demo fixture

A single local page that demonstrates the 8 v2.5 motion patterns, so the
pattern records in `data/patterns/` are mined from something actually
rendered and driven — not invented. Open it over HTTP (ES modules need
HTTP(S); see below) or from disk (the Three.js section degrades to its
static fallback by design).

- Page: `index.html`
- Measurement: `node scripts/measure-motion-patterns.mjs` (repo root) —
  serves this fixture over http://127.0.0.1, drives scroll in Playwright
  Chromium at 1440 + 390, records the interaction numbers, and writes the
  start-state stills to `data/patterns/renders/<slug>-1440.png` /
  `-390.png`. Also runs the file://, reduced-motion, and WebGL-disabled
  passes. Full report lands in `/tmp/v25-motion-measurements.json`.

## Vendor inventory (all local, zero network at runtime)

| File | Version | Size | md5 | Source |
|---|---|---|---|---|
| `vendor/gsap.min.js` | GSAP 3.13.0 | 72,435 | 5e6e6cba1d2eabb40740bdc12f736a3c | jsDelivr `gsap@3.13.0/dist/gsap.min.js` |
| `vendor/ScrollTrigger.min.js` | 3.13.0 | 44,157 | 00a3e5c78a5bfc5e47677f5c8cdb9030 | jsDelivr `gsap@3.13.0/dist/ScrollTrigger.min.js` |
| `vendor/SplitText.min.js` | 3.13.0 | 7,247 | 253d65596b33a46683005584f91daf39 | jsDelivr `gsap@3.13.0/dist/SplitText.min.js` |
| `vendor/lenis.min.js` | Lenis 1.3.30 (MIT) | 22,311 | 3c768f84a0da13fffa34076e2efe1499 | jsDelivr `lenis@1/dist/lenis.min.js` |
| `vendor/ogl.umd.js` | OGL 1.0.11 (Unlicense) | 280,796 | e775bf923aba65a998bb3c6da4785517 | jsDelivr `ogl/dist/ogl.umd.js` (latest at fetch) |
| `vendor/three.module.js` | Three.js 0.187.0 (MIT) | 658,900 | ae4c053a1933941f597ee608c348e358 | jsDelivr `three@0.187.0/build/three.module.js` |
| `vendor/three.core.js` | Three.js 0.187.0 (MIT) | 1,474,799 | 811340fb3cff993a2da58dfba5f0e526 | jsDelivr `three@0.187.0/build/three.core.js` |

Fetched 2026-12-03 with curl from jsDelivr — all seven succeeded, no CDN
fallback was needed at build time. (This VM's network is host-dependent;
the Chromium tunnel cannot reach the web, but curl to jsDelivr worked.)

## Gotchas found while building (recorded so the next build does not re-find them)

1. **GSAP 3.13, not 3.12.5.** The repo's vendored GSAP is 3.12.5, where
   SplitText is a Club-only plugin. SplitText became free in GSAP 3.13,
   so the demo vendors 3.13.0 (gsap + ScrollTrigger + SplitText). Do not
   mix 3.12.5 core with the 3.13 SplitText.
2. **OGL UMD exposes `window.ogl` (lowercase).** The bundle sets
   `global.ogl = {}`. Using `OGL.Renderer` throws `OGL is not defined`;
   the demo aliases `var OGL = window.ogl`.
3. **Three.js 0.187.0 `three.module.js` is a barrel.** It re-exports
   everything from `./three.core.js` — vendoring the module file alone
   fails at runtime with a 404 for `three.core.js`. Both files must be
   vendored (three.core.js is self-contained, zero imports).
4. **Three.js needs HTTP(S).** ES modules do not load from `file://` in
   Chromium, so the demo imports Three.js with dynamic `import()` +
   `.catch()` and shows the static `<img>` underneath on failure. The
   file:// fallback is the designed behaviour, verified by measurement.

## Fallback design (no CDN is declared — everything is local)

- Lenis fails / reduced motion / touch → native scroll, page still works
  (measured: `lenisActive false` under reduced motion).
- OGL / WebGL fails → the real `<img>` underneath the canvas shows
  (measured in the WebGL-disabled run: canvas `display:none`, image
  visible, naturalWidth 1440).
- Three.js import fails (file://) or WebGL fails → the static `<img>`
  underneath shows (measured in the file://, WebGL-disabled, and
  reduced-motion runs).
- CSS scroll-driven progress unsupported → `@supports` guard: no bar,
  never a broken bar.
