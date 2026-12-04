# Archive status — retired from active reference path (2026-12-04)

**Disposition:** PRESERVED FOR PROVENANCE; NOT an active ADES reference, recommendation or supported-resource list. The source supplied names only: no canonical URLs, descriptions, rights/licences, versions or live verification. Do not load this index during a normal project. Promote an individual resource only when a real project need exists and its exact source, maintenance, version, price and licence have been independently checked.

**Why archived:** this 80-in / 20-out name list duplicates discovery territory already covered by ADES's curated tooling index, while providing no pattern-level evidence. Its entries are leads, not validated recommendations.

---

# Archive — Unverified designer resource-name index (2026-12-02)

**Source:** TikTok post by @ux_dose (UX Dose), "Top 100 Websites for UX/UI Designers" — https://www.tiktok.com/@ux_dose/photo/7712665239891840277 (short link https://vt.tiktok.com/ZSsxeSNAw/, posted "4d ago" as shown 2026-12-02, 577 likes / 751 favourites / 119 shares / 2 comments). The post is a 12-slide photo carousel, not a video. Slide 1 is the cover; slides 2–11 are the 10 lists of 10; slide 12 is a promo for the creator's 510-page UX/UI playbook (link in bio).

**How this appendix was built:** read signed-out in the TikTok web view on 2026-12-02. No login. The comments (2) could not be read — the panel showed only placeholders and "Log in to comment".

**Status — read this before using it:** this appendix is a *name index only*, and it is NOT held to the same bar as the 20 entries above.
- The source gives names only — no URLs, no descriptions, no prices, no licences. **No URL is given here, and none was invented.** The builder must resolve each name to its canonical domain at build time and record it in the brief/contract.
- None of the 100 was opened live for this appendix. No STEAL / AVOID / BAN per resource — those judgments require opening the site, which has not been done.
- The 10th item on several slides sits at the very bottom edge of the web player and is partly clipped, though its name was legible in every case.
- One duplicate in the source: Spline appears in both Animation & Motion (slide 10) and 3D Design Resources (slide 11). It is counted once below. The source therefore has 100 names but 99 unique resources.

**Relevance rule (owner instruction 2026-12-02: "masukin yang relevan"):** a resource is IN if the ADES builder can use it directly as an input to a build — inspiration, type, colour, imagery, icons, motion, or presentation mockups. A resource is OUT if it is a design-workflow tool or heavy 3D production work, i.e. not something a finished small-business site consumes. Result: **80 in, 20 out.**

## IN — 80 resources, 8 categories

### Design Inspiration — use to break the default cluster, never to copy a layout wholesale
Behance, Dribbble, Awwwards, SiteInspire, Land-book, Mobbin, UI Movement, Godly, Collect UI, Lapa Ninja.

ADES use: check hero, section rhythm and palette on real sites *before* writing the contract. A reference that only confirms the cream/Georgia/price-ledger cluster is not a reference — find the one that breaks it.

### Fonts & Typography — v2.2 CDN rule applies
Google Fonts, Fontshare, DaFont, Typewolf, Fontpair, Pangram Pangram, Velvetyne, Adobe Fonts, WhatFont, Fontjoy.

ADES use: Google Fonts / Fontshare are CDN fonts — declare in `external.dependencies` with a `system-font` fallback and prove the site survives with externals blocked (v2.2 blocked-external run). Typewolf / Fontpair for pairing decisions; record the pairing in the contract, not just in the CSS.

### Colour Palette Tools — palette is a contract decision, not a CSS afterthought
Coolors, Color Hunt, Khroma, Happy Hues, Muzli Colors, Colormind, BrandColors, Eva Colors, UI Colors, ColorSpace.

ADES use: generate the palette, then run it through QA — contrast is judged on *unrounded* ratios against WCAG AA (4.5:1), and the rendered QA checks computed styles, not the token table.

### Mockups & Devices — for presenting the work, not for the site itself
Mockup World, LS Graphics, Angle.sh, Artboard Studio, Previewed, Shots.so, Smartmockups, Rotato, Mockuuups Studio, Screely.

ADES use: handover / portfolio presentation only. A mockup never ships inside a client site as if it were a real photo of the business.

### Free Illustrations — the illustration-led route that won the owner's verdicts
Storyset, unDraw, DrawKit, ManyPixels, Icons8 Ouch, IRA Design, Humaaans, Open Doodles, Blush, Lukasz Adam.

ADES use: Laundry Ceria build 1 won on imagery + uncrowded hero. Use illustrations where real photos do not exist, download them local, and label them as illustrations — never present them as the business's own photos.

### Icons & Assets — inline SVG, local, no icon-font CDN without fallback
Flaticon, Icons8, Phosphor Icons, Heroicons, Feather Icons, Remix Icon, Lucide, SVG Repo, Noun Project, Iconoir.

ADES use: Lucide is already proven in the Arunika build. Prefer a small set of inline SVGs over an icon font; any CDN icon source must be declared in `external` with a fallback under v2.2.

### Stock Images & Videos — real photography (Fase 1), licence-checked, local
Pexels, Unsplash, Pixabay, Mixkit, Coverr, Freepik, Videvo, Life of Vids, Burst, Mazwai.

ADES use: the source of real photos for fictional briefs (Unsplash / Pexels already used for Roda Pagi and Sela). Download local, check the licence per photo, never hotlink, never claim a stock photo is the business's premises / staff / product.

### Animation & Motion — motion budget applies; hero + form must survive CDN-off
LottieFiles, Rive, Jitter, Haiku Animator, Spline, Principle, Motionity, Animista, Loading.io, Keyshape.

ADES use: motion is a budget in the contract, not decoration added at the end. GSAP / Lottie must have a local fallback file (v2.2 `local-file`) and the blocked-external run must still show a usable hero + form.

## OUT — 20 resources, excluded with reason (not deleted from history)

### UI/UX Design Tools — 10, excluded
Figma, Framer, Adobe XD, Sketch, Penpot, Webflow, Lunacy, InVision, Axure RP, Balsamiq.

Reason: workflow tools, not build inputs. ADES builds a static site from a brief + contract; it does not consume a Figma / XD / Axure file. Framer / Webflow may be consulted as inspiration (see Design Inspiration above), but they add nothing as a named resource for the builder.

### 3D Design Resources — 10, excluded (except Spline, already IN above)
Spline, Blender, Sketchfab, Vectary, Poly Pizza, CGTrader, Clara.io, Adobe Substance 3D, Thangs, Dimensions.

Reason: heavy 3D production, out of scope for a small-business site that must load fast, survive CDN-off, and pass the motion budget. Spline is the single exception and is already counted under Animation & Motion — it is not double-counted here.

## Counts
- Source: 100 names across 10 slides (10 per slide).
- Unique: 99 (Spline duplicated).
- IN: 80 (8 categories x 10). OUT: 20 names listed (2 categories x 10), 19 unique — Spline is already counted under Animation & Motion and is not double-counted here. Overlap with the 20 live entries above: 0 — none of these 99 names appears in the main library.
- Next step for any resource the builder actually uses: open it live, record its canonical URL + licence / cost, and only then promote it to a full STEAL / AVOID / BAN entry. Until then it stays a name in this index.
