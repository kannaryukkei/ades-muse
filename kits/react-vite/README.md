# ADES React + Vite Implementation Kit

A runnable, optional frontend foundation for ADES projects that benefit from reusable React components and code from the public UI ecosystem. This is an implementation starter, not a visual template and not a requirement for every website.

## Included
- React 19 + TypeScript + Vite 8.
- Tailwind CSS 4 through the official Vite plugin.
- Optional reusable primitives: responsive site header, reduced-motion-aware reveal wrapper, native accessible accordion and responsive media frame.
- MediaFrame loading controls for lazy/eager loading, fetch priority, responsive `sizes` and intrinsic dimensions.
- An intentionally neutral default route, plus an opt-in component playground at `/__kit-playground` for testing the reusable primitives.
- Typecheck, production build, browser evidence and output verifier.

The default route contains no preselected brand, palette, hero, section order or layout recipe. The playground is a test surface only—not a starting design or a client deliverable. Build the actual website from the approved PRD, frozen Research Pack and R2 direction; copy no playground composition into production unless independently justified and approved.

### Use media deliberately

`MediaFrame` reserves a responsive frame and exposes browser image-loading controls:

```tsx
<MediaFrame
  src="/assets/project-detail.webp"
  alt="Close view of the joinery detail on the oak cabinet"
  aspectRatio="4 / 3"
  srcSet="/assets/project-detail-640.webp 640w, /assets/project-detail-1280.webp 1280w"
  sizes="(min-width: 1100px) 42vw, 92vw"
  sources={[
    {
      srcSet: "/assets/project-detail-mobile.webp",
      media: "(max-width: 600px)",
      type: "image/webp",
    },
  ]}
  loading="lazy"
  width={1200}
  height={900}
/>
```

Use `srcSet` + `sizes` to let the browser choose an appropriate resolution. Use `sources` for art direction or format alternatives; each source accepts `srcSet`, optional `media`, `type` and `sizes`, and renders inside a native `<picture>`. Keep the `src` prop as the reliable fallback. For the single image that is genuinely the page's likely Largest Contentful Paint (usually a meaningful hero image), use `loading="eager"` and `fetchPriority="high"`; do not apply high priority to every image. Keep below-the-fold media lazy-loaded. Supply accurate intrinsic dimensions when known, or reserve geometry with the frame's `aspectRatio`. Browser QA should verify `currentSrc` at representative narrow and wide viewports, successful loading, alternative text and reserved layout space.

## Run it

Node.js 22.12 or newer is required. Windows PowerShell:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run check
npm.cmd run verify
npm.cmd run test:unit
npm.cmd run test:visual
npm.cmd run test:e2e
npm.cmd run test:starter
npm.cmd run qa
npm.cmd run inspect:repo -- shadcn-ui/ui
npm.cmd run preview
```

Other shells can use npm instead of npm.cmd. The production build is written to dist/.

**Browser suites run against isolated servers and explicit test matches:**
- `test:e2e` tests only the React/Vite implementation kit (`experience.spec.ts`) on port **4178**.
- `test:starter` tests only the NARA Starter reference site (`starter-nara.spec.js`) on port **4179**.
- `qa` runs both suites sequentially after the build and unit checks.
- Both Playwright configs set `reuseExistingServer: false`. They always start the intended app and fail clearly if their dedicated port is occupied; they never silently attach to the SELA/candidate server on port 4173 or another unrelated project.

The React/Vite suite checks desktop/tablet/mobile/compact layouts, horizontal overflow, navigation keyboard behavior, accordion state, console/runtime errors and WCAG accessibility with axe-core. The NARA suite checks its own independent reference implementation and interactions.

### Rendered visual evidence

Run `npm.cmd run test:visual` to inspect the opt-in component playground at `/__kit-playground` in the live production preview at 1440, 768, 390 and 320px. The default `/` route is separately tested as a neutral, accessible implementation canvas. The test waits for fonts and image decoding, checks viewport overflow and top-level section geometry, verifies that images have natural dimensions, and records browser/runtime/network errors. It writes full-page screenshots (`ades-kit-1440.png`, `ades-kit-768.png`, `ades-kit-390.png`, `ades-kit-320.png`) and a `visual-evidence.json` manifest to `test-results/evidence/`. The manifest records the Git commit when available, browser/version, OS/Node runtime, route, viewport dimensions, section bounds, heading count, font readiness, selected image sources and browser errors. This is reproducible rendered evidence—not a subjective design score or proof of production behavior.

The no-token GitHub inspector reads public repository metadata, exact commit, framework, lockfile, license metadata and likely component source paths; it never installs or executes the inspected repository.

## Readability baseline

The starter kit uses a measurable typography floor rather than relying on visual judgment alone:

- Essential body copy: at least **14px**, with approximately 16px as the normal starting point.
- Interactive controls: at least **13px** in the browser regression test.
- Secondary labels and metadata: at least **11px** in the browser regression test.
- Body-copy line-height: at least **1.4**.

The Playwright suite checks these roles at 1440, 768, 390 and 320px, alongside the existing responsive, navigation, accessibility and runtime tests. These are legibility floors—not a prescribed visual identity. Any exception must be deliberate, non-essential and reviewed in its rendered context.

## Creative-contract gate (not a design score)

The site auditor's technical result and creative acceptance are different controls. For production candidates, create a project-specific `creative-contract.json` from the approved PRD and R2 direction. It maps material R2 decisions to actual rendered selectors/assets, records approved deviations, project-specific content minimums, computed reading-time rules, key media provenance/dimensions, primary CTA destinations, viewport render evidence and a human/Lead creative review.

Run from the repository containing the candidate website and contract:

```powershell
npm.cmd run qa:creative -- --url http://127.0.0.1:4173 --contract creative-contract.json --output test-results/creative/report.json --capture-only true
```

This first pass captures full-page screenshots under the candidate repository's `evidence/creative-review/` directory at the contract's large, medium and small viewports. It is intentionally a capture step, not a readiness check: the report may remain `NOT_VERIFIED` while the six critical gates and human review are unfinished. A successful capture-only run writes screenshots/report without claiming acceptance; measurable defects or an explicit hard blocker still fail the command. It checks actual served HTML, R2 selectors, actual asset source/dimensions/crop per viewport, project-specific copy minimums, computed reading-time claims and primary CTA destinations. Raster assets can declare `minimumIntrinsicScale` (for example, `1.5`) to compare their natural pixel dimensions against the actual rendered CSS box at every viewport; this catches low-resolution images being enlarged beyond the agreed source-pixel budget. Omit that field for scalable vector assets such as SVG. Inspect each capture beside the frozen R2 reference. Complete `visualReview` in the contract with the actual reviewer, time, counterfactual verdict, screenshot paths (relative to the contract file), evidence paths and per-dimension dispositions; do not mark PASS before inspecting the render. When the default evidence folder is locked or inaccessible on Windows, pass `--screenshot-dir evidence/creative-review-v1.1` (or another writable folder inside the candidate repository). The report output directory is created automatically. Then rerun the same command without `--capture-only true`. The gate returns `READY_FOR_OPERATOR_REVIEW` only when measurable contracts and the Lead's evidence record are complete. Operator G4 acceptance remains separate.

The runner deliberately does not score visual taste or combine unlike dimensions into a number. It blocks measurable defects and requires rendered review for first impression, direction fidelity, hierarchy, content credibility, imagery, section rhythm, visitor task and responsive art direction. Project-specific word-count floors come from the approved PRD; displayed reading time is checked against actual rendered word count. Key asset changes need an explicit approved deviation.

### Schema v2 — six critical hard gates

Schema version **2** requires exactly six non-compensatory gates in `criticalGates`:

Existing schema-version-1 contracts must be upgraded before running the validator: set `schemaVersion` to `2` and add all six gate records. Never bulk-convert legacy values to PASS; use `NOT_VERIFIED` until an actual reviewer has checked the applicable evidence and can support a real disposition.

- `truth_and_claims`: truthful content and proof.
- `primary_task`: the promised visitor task works end to end.
- `responsive`: no critical responsive defect.
- `accessibility`: no critical accessibility blocker.
- `security_privacy`: applicable security/privacy constraints are satisfied.
- `rights`: asset and code rights have a verified disposition.

Each gate records its Guide status, rationale and project-relative evidence file paths. `NOT_APPLICABLE` needs an outside-scope reason and evidence; `WAIVED` needs an exact operator approval reference, residual risk and evidence. The example contract starts with every gate `NOT_VERIFIED` and empty evidence—never treat placeholders as PASS.

The runner checks that referenced evidence paths resolve to regular files inside the project root. It does **not** verify the meaning, truth, legal sufficiency, provenance or human inspection of those files. The reviewer must inspect their contents and candidate linkage. A missing evidence file or unresolved hard gate prevents a readiness claim. `FAIL/BLOCKED` overrides all positives; `WAIVED` remains an exception, not PASS.

The report keeps `creativeDisposition` and `criticalGateDisposition` separate, then derives one overall disposition. The human creative review remains mandatory: the six hard gates do not score beauty, distinction, hierarchy or persuasive craft, and a visual pass cannot compensate for a hard-gate failure. There is no weighted aggregate design score.


A sample structure is available at `creative-contract.example.json`. Its placeholder values are intentionally NOT_VERIFIED and must not be used as a production approval.

## Add shadcn/ui components

This project is configured for Vite + React + TypeScript + Tailwind CSS v4. Add only components that solve an identified visitor task:

```powershell
npx.cmd shadcn@latest init -t vite
npx.cmd shadcn@latest add button accordion dialog sheet tabs tooltip
```

The official shadcn/ui docs support Vite scaffolding and adding individual components. Review generated source, dependencies, accessibility behavior and license before committing it. Preserve the site's semantic tokens and restyle components to the approved art direction; default shadcn styling is not a design direction.

Implementation sources:
- shadcn/ui: https://github.com/shadcn-ui/ui
- Motion: https://github.com/motiondivision/motion
- Lucide: https://github.com/lucide-icons/lucide
- Tailwind CSS: https://github.com/tailwindlabs/tailwindcss
- Vite: https://github.com/vitejs/vite

Check the actual release's license and notices before reuse. A public repository or demo does not grant blanket rights to copy its code or assets.

## Bring in components from other GitHub repositories

React + Vite does not run every GitHub repository. A source repository may use Next.js, Astro, Vue, Svelte, server functions or a different build system.

1. Inspect its canonical URL, exact commit, license/NOTICE, framework, package scripts, Node engine, lockfile, dependencies and selected source files before installing or executing it.
2. Classify it as a same-stack component, package, framework-specific app or visual-only reference. A screenshot or live demo is not proof of source quality or reuse rights.
3. For a compatible component, bring in only the required source and dependencies. Adapt imports, tokens, semantics, responsive behavior and interactions. Preserve notices.
4. For another framework, inspect it in an isolated native workspace or port only an independently reusable pattern. Do not migrate a healthy project to Vite just to use one component.
5. Never execute unreviewed third-party code in a client workspace. Inspect install scripts and dependencies in an isolated sandbox without production secrets.
6. Re-run the target project's build and browser QA. Record source URL, commit, file paths, license disposition, modifications and verification in the active ADES Brief.

Use ADES dispositions: REUSE, ADAPT, LEARN-ONLY or REJECT. Missing/unclear licenses mean no source-code copying.

## Guardrails
- Preserve an existing healthy stack.
- Do not add React to use one small CSS snippet, icon or animation.
- Do not combine unrelated templates or libraries into a fragmented visual system.
- Use Motion only when it strengthens hierarchy, feedback or comprehension; respect reduced motion.
- A media frame is not a media asset. Supply a real, rights-cleared image with deliberate crop and mobile treatment.
- Keep visible controls functional. No fake form, booking, payment or submission success.
- Replace demo copy and synthetic visual studies before client delivery.

Direct dependency versions are pinned in package.json. The baseline was checked on 28 November 2026; update deliberately and verify clean install, typecheck, build and rendered browser behavior.


## QA an actual generated website

The kit's own Playwright suite protects the demo scaffold. To inspect a real ADES project, run its site locally or use an authorized staging URL, then point the reusable browser auditor at that origin:

```powershell
npm.cmd run qa:site -- --url http://127.0.0.1:4173 --routes /,/about/,/contact/
```

Optional flags:
- `--viewports 1440x900,768x1024,390x844,320x740` (default shown).
- `--output test-results/site-qa/report.json` (default shown).

The auditor captures full-page screenshots per route and viewport, records navigation/runtime/network errors, checks horizontal overflow, image loading and alternative text, main landmarks, unnamed visible controls, internal links and axe-core WCAG A/AA findings. It does not submit forms or perform destructive actions. Review the JSON report and screenshots alongside the Guide's consolidated Experience quality gate and rendered creative review; this is a technical baseline, not an aesthetic score, proof of business correctness or release approval. Only test staging/production environments you are authorized to inspect.
