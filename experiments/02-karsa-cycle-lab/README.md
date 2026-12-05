# Karsa Cycle Lab — React/Vite Reference Implementation (Experiment 02)

**Source:** `kannaryukkei/web-studio-experiment-02-karsa-cycle-lab` —
HEAD `42404cfa2cbdc85d12fbc61e1e8de4bf2c4c3fc8` (2026-11-18, merge PR #1
"chore(repo): turn Experiment 02 into standalone Karsa website
repository"); **tested commit
`ffdf97e7bd58d3335207a8b43b13d38d754ee83d`** (GitHub Actions run #21).
Re-verified via GitHub MCP 2026-12-05 (Phase 4, ranks 9–10).

**Cite the tested commit, not HEAD.** HEAD is a docs/cleanup merge
(PR #1, "turn Experiment 02 into standalone repository"), not the
commit the tests ran against. Every claim below about test results
belongs to `ffdf97e7…`.

## HEAD vs tested commit — compared 2026-12-05 (new)

The comparison Phase 2 left open is now done, by blob-SHA comparison
of directory listings at both refs:

- `website/src/` — **identical**. All three files byte-identical:
  `App.jsx` (14,596 B, blob `413cace6`), `main.jsx` (240 B, blob
  `5124ee1f`), `styles.css` (26,136 B, blob `372d86a5`).
- `website/` (whole tree) — **identical**. All nine entries
  byte-identical: `.gitignore` (`9bbb2245`), `README.md` (2,925 B,
  `e3d0493b`), `index.html` (1,284 B, `c042790b`), `package.json`
  (463 B, `159869ab`), `playwright.config.js` (506 B, `58896d7b`),
  `public/` (`8769c381`), `src/` (`b1a1a194`), `tests/` (`7f0809cd`),
  `vite.config.js` (195 B, `9258dee6`).

So the docs/cleanup merge that produced HEAD changed nothing under
`website/` — the site HEAD serves is the site that was tested. (Any
difference between HEAD and the tested commit lies outside `website/`;
not established here, and not material to the reference.) The F7
caution still stands as a citation rule — cite `ffdf97e7…` for the test
results — but the content caveat behind it is now resolved for the
website tree.

## The site (source read, Phase 2)

- **Stack:** React 18.3 + Vite 6.4.6 + Playwright 1.52 (from
  `website/package.json`, read in Phase 2). Single-component React
  app: `App.jsx` imports only `react`; no components/ subdirectories.
- **Evidence at the tested commit:** Playwright browser tests **19/19
  PASS**, screenshots at 1440/768/390px; production build PASS
  (GitHub Actions run #21; workflow
  `.github/workflows/experiment-02-website-ci.yml`,
  `website/playwright.config.js`). **Not re-run in this task** — the
  claim rests on the CI record at `ffdf97e7…`, not on a fresh run here.
- **Design (source-level):** navy/orange tokens — navy `#102d42`,
  navy-deep `#0b2435`, navy-mid `#1d4055`, graphite `#202a31`, body
  `#354650`, muted `#52616a`, steel `#73818a`, alloy `#e7ecef`, paper
  `#f2f0e9`, white `#f8fafb`, orange `#f0643b`, orange-dark `#a73517`,
  line `#c5d0d6`; `--display: "Barlow Condensed", Impact,
  "Arial Narrow"` (same display family as Zacks);
  `--sans: "IBM Plex Sans", "Segoe UI", Arial`; `color-scheme: light`;
  `scroll-padding-top: 24px`. Breakpoints: max-width 1100 / 820 / 560 /
  360px.
- **Copy (from `App.jsx`):** H1 "Perawatan sepeda, tanpa
  tebak-tebakan." H2s: "Periksa dulu. Sepakati sebelum dikerjakan.",
  "Mulai dari pemeriksaan dasar hingga perawatan menyeluruh.",
  "Pekerjaan berjalan setelah semuanya disepakati.", "Suku cadang
  dibicarakan terpisah.", "Hal yang perlu diketahui." Sections (ids):
  `top, hero-title, services, services-title, process,
  process-title, notes, notes-title, faq, faq-title, main-content,
  mobile-navigation`. **No WhatsApp/`wa.me` in `App.jsx`** —
  contact/booking behaviour, if any, is elsewhere or absent; not
  established here.
- **Owner visual review: PENDING.** The tests passing is not an owner
  verdict. Do not present Karsa as visually approved.

## What Muse takes from this

- **The reference implementation for component-based ADES sites.**
  Karsa is the only React/Vite + Playwright reference in the ecosystem
  outside the (unread-when-audited, now scaffold-cleared) React/Vite
  kit in ai-design-exploration-synthesis — and unlike the kit, Karsa is
  a proven site with passing browser tests, not a scaffold. When a
  Muse brief genuinely needs a component-based build instead of the
  single-static-HTML default, Karsa's shape is the starting point:
  one `App.jsx`, token-driven `styles.css`, Playwright config +
  CI workflow as the QA template.
- **The CI pattern** (`.github/workflows/experiment-02-website-ci.yml`)
  as the template for browser-tested Muse outputs.
- **Scope discipline (E11 lesson, from this repo's own PR #1):** the
  repo once carried a whole copied Laravel platform clone + copied
  `blueprints/`/`docs/`/`skills/` trees; PR #1 removed them. "Keep
  experiment repos scoped to one website + its evidence." Muse fixture
  imports follow the same rule — website + evidence only, never a
  platform copy.

## Limits

- The 19/19 + build PASS is a CI record at the tested commit, not
  re-run here. A future phase that leans on Karsa as a build template
  should check out the fixture at `ffdf97e7…` and run the build +
  Playwright suite to confirm 19/19 on current tooling.
- Design specifics beyond the tokens, copy, and structure above are
  source-level only; no render was judged here, and owner visual
  review is pending.
- Karsa's stack (React 18.3 / Vite 6.4.6 / Playwright 1.52) is the
  tested combination. Newer major versions are not covered by this
  evidence.
