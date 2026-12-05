# "The Detail Visit" — Homepage Art Direction (zacks-detailing)

**Source:** `kannaryukkei/zacks-detailing` @
`d51102f7408552b0e6b4c0fa3e6f63eea71ce875` (2026-11-30, "fix: resolve hero
overlay and harden checks") — `Frontend/src/site/pages/Home.jsx`
(6,938 B, blob `bcc170b8`), `Frontend/src/site/pages/home-art-direction.css`
(6,086 B, blob `521fd791`), `BACKEND-AUDIT-V1.md` (10,300 B, blob
`a9506c7c`, audit date 2026-11-07). Direction introduced in PR #2
("Experiment: The Detail Visit homepage art direction", merged
2026-11-30, head `c3dd3df0…`, +197/−11, scope exactly `Home.jsx` +
`home-art-direction.css`). Re-verified via GitHub MCP 2026-12-05
(Phase 4, ranks 9–10); HEAD and all three blob SHAs unchanged since
Phase 2.

**Status: VISUAL QUALITY NOT VERIFIED.** PR #2's own words: "Local
`npm run check` and rendered desktop/mobile browser QA are still
required; visual quality and commercial acceptance are NOT VERIFIED.
Draft only; do not merge or deploy without operator authorization."
(It was nevertheless merged.) No render was done in this task either.
Everything below is source-level: tokens, rules, and copy read from
files — not a judged render. Do not present this direction as visually
approved.

## The direction

**"The Detail Visit — Real Work, Clear Service."** Preserve the
charcoal–teal identity and the dual car+motorcycle offer; recompose the
hero with stronger editorial hierarchy and image-led composition, with
separate desktop/mobile framing; keep vehicle selection and dynamic
package-price logic; retain transparent WhatsApp consultation + the
price-approval journey. Asset honesty: no customer/workshop photos were
supplied; existing images are retained as illustrations, labelled as
illustrations; no fabricated testimonials, ratings, results, or
operational claims.

This is a **different direction from ades-zacks-test's "Workshop
Fieldnotes"** (see `docs/qa/creative-contract/whole-site-sweep.md`).
Same business, two different directions in two different repos. Do not
merge them, and do not attribute v2.7 to this repo — **there is no
"v2.7" anywhere in zacks-detailing**; the site's own versioning is
V3.1.1–V3.2.4.

## Tokens and hero (source-level)

Base tokens (`Frontend/src/site/site.css` `:root`): charcoal `#1C1F22`,
teal `#2FB9A9`, `--font-display: 'Barlow Condensed', 'Arial Narrow',
Impact`, `--font: 'DM Sans', system-ui, …`. The file states all
text/background pairs are calculated ≥ 4.5:1 (text) or ≥ 3:1 (control
borders) — a claim, not a measured render result.

Hero (`.hero--detail-visit`): `isolation: isolate`; dark gradient
`linear-gradient(125deg, #171b1e 0%, #1c2225 56%, #111719 100%)` + teal
radial glow `rgba(47,185,169,.13)`; giant ghost "Z" (`::before`,
`font: 800 clamp(24rem,53vw,54rem)/1 var(--font-display)`,
`rgba(255,255,255,.025)`, `z-index: -1`); split grid `.88fr / 1.12fr`,
gap `clamp(28px,5vw,72px)`; eyebrow teal `#7be0d4` with a 30px rule and
`.14em` tracking; H1 `clamp(3.35rem,6.1vw,6.15rem)`,
`line-height: .91`, `letter-spacing: -.045em`, max 9.5ch, second line
`<em>` block, teal `#65d4c7`, non-italic; lead `#c3cccf`, max 43ch;
hero facts row with a top border `rgba(255,255,255,.15)`.

Hero media: `aspect-ratio: 1.02/1`, `border-radius: 3px`, teal offset
shadow `24px 24px 0 rgba(47,185,169,.10)` + `0 28px 80px
rgba(0,0,0,.38)`; image `/images/hero-detailing.webp` (1800×1013,
`object-position: 58% center`, `filter: saturate(.82) contrast(1.08)`);
badge `::before` "THE DETAIL VISIT" (`rgba(13,20,22,.82)`, `#d7fffa`,
`.68rem`, `.16em` tracking, top/left 18px); figcaption bottom-left
prefixed "VISUAL ILUSTRASI / " (teal `#73ded2`). Reduced-motion rule
zeroes the hero image transform.

Copy (from `Home.jsx`): H1 "Detailing kendaraan. *Kami yang datang.*"
(em = "Kami yang datang."); eyebrow "The Detail Visit · Home service";
lead (ID): "Perawatan mobil dan motor di lokasi Anda. Pilih kendaraan,
lihat harga acuan per kelas ukuran, lalu konsultasikan kebutuhan dan
jadwal lewat WhatsApp. Harga final disepakati sebelum pengerjaan." CTAs:
WhatsApp consultation + "Lihat layanan & harga".

Below the hero: `.pick-band` (`#111719`) — "Mulai dari kendaraan
Anda." — a vehicle picker (Mobil/Motor cards with price-from + class
range S–XL), separated from the hero; then "Jelas sebelum mulai"
process steps, area section, FAQ, CTA band.

## The hero-overlay fix (HEAD commit `d51102f7`)

The only difference between the PR #2 merge and HEAD in
`home-art-direction.css` (blob `0f4db905` → `521fd791`) is in
`.hero--detail-visit .hero-media::before` (the "THE DETAIL VISIT"
badge): HEAD adds three declarations — `inset: auto;`,
`border-radius: 0;`, `box-shadow: none;`.

Mechanism: the generic rule `.hero-media::before` in `site.css` is a
**full-bleed overlay** (`content: ''; position: absolute; inset: 0;
z-index: 1; border-radius: inherit; pointer-events: none; box-shadow:
inset 0 0 0 1px rgba(255,255,255,.04), inset 0 -80px 90px -60px
rgba(0,0,0,.55);`). The Detail Visit badge reuses the same `::before`
pseudo-element; at the PR #2 merge it set content/top/left/padding/
background/border/color/font but did **not** reset
`inset`/`border-radius`/`box-shadow`, so the badge inherited the
full-bleed geometry and inset shadow — the badge element stretched over
the whole hero image as an overlay instead of sitting as a small
top-left label. The HEAD fix neutralises the inherited overlay geometry
so the badge is content-sized at top:18px/left:18px. (The `::after`
gradient overlay was already overridden by the direction CSS at the
merge and is unchanged by the fix.)

**Lesson for Muse builds:** when a named direction reuses a generic
pseudo-element for a label, reset the generic geometry (`inset`,
`border-radius`, `box-shadow`) explicitly. A label that inherits a
full-bleed overlay is invisible as a defect in source review — it only
shows in the render. This is the same class of defect as the
fixed-overlay-banner removal in ades-test-tanah-sore (`dc70a87`) the
same day: overlay geometry inherited where it was not wanted.

**"Harden checks": file-level scope UNVERIFIED.** `site.test.mjs`
(14 tests), `Home.jsx`, `site.css`, and `tests/area-visuals.test.mjs`
are byte-identical between the PR #2 merge ref and HEAD, so the
"harden checks" change is not in any of those four files; it lies in
some other file not compared, or is the CSS reset itself described as
hardening. Do not claim a specific test was added. Note also: no test
in `site.test.mjs` names the hero overlay.

## Backend audit (context, not direction)

`BACKEND-AUDIT-V1.md` (2026-11-07, scope "Frontend V3.2.4 and Laravel
13 foundation"): React 18.3 / Vite 5.4 public site with static catalog
fallback (7 packages, 9 add-ons, 12 FAQs, 8 vehicle classes) +
Supabase-backed CMS/admin; Laravel is a clean scaffold with Sanctum
installed but unconfigured (`bootstrap/app.php` empty middleware
callback; no `statefulApi()`; localhost:5173 not in stateful domains);
demo seeder `test@example.com` / `password` must be replaced; no
committed npm lockfile in the audited tree. Recommended V1:
Laravel-backed CMS + first-party Sanctum session auth, roles
owner/admin/technician, `GET /api/v1/catalog`,
`php artisan zacks:create-owner`, no CRM/booking/payments.
Implementation checkpoint: models/migrations/public catalog
endpoint/login-logout/owner-admin CRUD/validation/activity logs/feature
tests committed on branch `backend-v1-foundation`; "PHP/Laravel tests
have not been executed … no runtime success is claimed yet"; "React
still imports Supabase … Frontend cutover is deliberately pending".
The backend audit is recorded here as provenance for the fixture, not
as art direction — Muse imports the direction, not the backend.

## What Muse takes from this

- The direction's **composition moves**: editorial split hero with a
  ghost display glyph, a facts row with a top rule, the vehicle picker
  separated from the hero into its own band (`.pick-band`), and the
  "VISUAL ILUSTRASI /" caption prefix as an honest-disclosure device
  (cf. `docs/creative-governance/` honest-disclosure patterns).
- The **overlay-reset lesson** above, as a build-time check: any
  pseudo-element label must reset inherited overlay geometry.
- The **room-first headline device** in the H1 ("Detailing kendaraan.
  *Kami yang datang.*") — statement + emphatic italic resolution, the
  same device recorded in the pattern library from NARA/Sela/AMW.
- Nothing here is a template. The direction is a React/Vite site's art
  direction, recorded source-level, **visual quality NOT VERIFIED**.
  Before any Muse build leans on it, render it at desktop + mobile and
  let the operator judge it — the same bar PR #2 set for itself and did
  not meet before merging.
