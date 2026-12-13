/**
 * brief-to-contract.mjs — structured brief (brief.json) -> draft Visual Contract v2.7 + content pack.
 *
 * The output contract is a DRAFT, never a passing contract:
 * - operatorApproval.by is "DRAFT — not operator-approved";
 * - copy the brief does not supply is a literal "TODO: ..." string, never invented;
 * - hero.copy.promisesAttested is FALSE in a draft, and hero.copy.kind is
 *   NOT declared: a draft cannot attest that the H1 lines are customer
 *   promises, and cannot declare them a mood line either. The operator must
 *   declare the kind (promise → attest true; mood → attest false + write a
 *   moodNote) before the contract can pass the repo validator (Fase 3C).
 * - Palette, motion and sections are NOT defaulted: a brief that does
 *   not declare them produces an EMPTY palette / EMPTY section list /
 *   motion mode "none", each with an explicit TODO warning, and the
 *   draft fails the build until the operator chooses them (Fase 14
 *   B-01/B-02/B-04). There is no neutral default that is secretly one
 *   site's shape.
 *
 * Usage: briefToContract(brief) -> { contract, content, warnings }
 * Node stdlib only, zero dependencies.
 */
import { contrastRatio } from './contrast.mjs';

/**
 * B-01 — there is NO starter palette. The Roda Pagi token set
 * (ink/slate/paper/orange/steel/white) used to be the silent default
 * for every brief without a palette; it is gone. buildPalette() below
 * only uses tokens the brief itself declares; a brief without a
 * palette gets an EMPTY token list plus an explicit TODO warning,
 * and the draft fails the build until a palette is chosen.
 */

function idr(n) {
  return `Rp${new Intl.NumberFormat('id-ID').format(n)}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function buildPalette(brief, warnings) {
  // B-01: tokens come ONLY from the brief. No palette in the brief →
  // empty tokens + an explicit TODO (the draft must fail the build
  // until the operator chooses a palette).
  const declared = brief.palette?.tokens;
  if (!Array.isArray(declared) || declared.length === 0) {
    warnings.push('TODO: palet belum dipilih — brief tidak mendeklarasikan palette.tokens; build gagal sampai palet dipilih (Fase 14 B-01)');
    return { tokens: [], contrast: [] };
  }
  const tokens = declared.map((t) => ({
    name: t.name, hex: t.hex, role: t.roleText ?? t.role ?? '',
  }));
  // Contrast pairs are derived from token ROLES (short `role`, not
  // the prose roleText) + lightness — never from hardcoded Roda token
  // names, so a brief with its own token names still gets its pairs
  // checked. Text candidates: `text`-role tokens, plus light
  // background/brand tokens (a light field is also usable as text on
  // a dark field — e.g. paper on ink). Background candidates:
  // background/brand/signal-role tokens.
  const shortRole = new Map(declared.map((t) => [t.name, t.role ?? '']));
  const isLight = (hex) => {
    const r = contrastRatio(hex, '#000000');
    return r !== null && r > 4.5;
  };
  const contrast = [];
  const texts = tokens.filter((t) => {
    const role = shortRole.get(t.name) ?? '';
    return /text/i.test(role) || (/background|brand/i.test(role) && isLight(t.hex));
  });
  const bgs = tokens.filter((t) => /background|brand|signal/i.test(shortRole.get(t.name) ?? ''));
  for (const text of texts) {
    for (const bg of bgs) {
      if (text.name === bg.name) continue;
      const ratio = contrastRatio(text.hex, bg.hex);
      if (ratio === null) continue;
      const size = 'normal';
      const pass = ratio >= 4.5;
      if (!pass) warnings.push(`contrast pair ${text.name} on ${bg.name} fails (${ratio.toFixed(2)}:1, ${size}) — palette needs review`);
      contrast.push({
        text: `${text.name} ${text.hex}`,
        background: `${bg.name} ${bg.hex}`,
        backgroundAsRendered: `${bg.hex} solid`,
        ratio: Math.round(ratio * 100) / 100,
        size,
        pass,
      });
    }
  }
  return { tokens, contrast };
}

/**
 * B-02 — there is NO 7-section workshop template. The old
 * buildSections() hard-coded Hero / Layanan & Harga / Cara Booking /
 * Di Dalam Bengkel / Jam & Lokasi / Booking (form) / Footer with Roda
 * layoutPatterns and copy; it is gone. Sections come ONLY from the
 * brief: `brief.sections` is an array of { name, role, purpose?,
 * layoutPattern?, kicker?, sub?, visualIdea? } — the business kind
 * maps to section ROLES, never to Roda names. A brief without
 * sections gets an EMPTY list + an explicit TODO warning; the draft
 * fails the build until sections are declared. A section without a
 * role is rejected honestly (the iterate loop needs roles, Fase 14
 * I-01) instead of being silently placed.
 */
function buildSections(brief, warnings) {
  const declared = brief.sections;
  if (!Array.isArray(declared) || declared.length === 0) {
    warnings.push('TODO: section belum dipilih — brief tidak mendeklarasikan sections; build gagal sampai section (dengan role) dipilih (Fase 14 B-02)');
    return [];
  }
  return declared.map((s) => {
    if (!s?.name) throw new Error('brief.sections entry without a name — every section needs a name');
    if (!s?.role) throw new Error(`brief section "${s.name}" declares no role — every section needs sections[].role (Fase 14 B-02/I-01)`);
    return {
      name: s.name,
      role: s.role,
      purpose: s.purpose ?? `TODO: purpose section "${s.name}" — isi dari brief/operator, jangan dikarang.`,
      visualIdea: s.visualIdea ?? `TODO: visual idea section "${s.name}" — isi dari brief/operator, jangan dikarang.`,
      layoutPattern: s.layoutPattern ?? 'single-column',
      kicker: s.kicker ?? '',
      sub: s.sub ?? '',
      maxEmptyFieldRatio: s.maxEmptyFieldRatio ?? 0.3,
      minComponents: s.minComponents ?? 3,
      minColumnBalance: s.minColumnBalance ?? 0.45,
    };
  });
}

/**
 * Fase 14 B-05 — brief intent -> patterns + resources, read from
 * DECLARED NEEDS, not from vocabulary. The old table scanned the
 * direction prose for single words, so "babak"/"chapter" in a
 * sentence about the business's story installed the Senja pin-scale
 * hero, and "marquee" anywhere installed a price ticker. That is
 * gone: intents are read ONLY from `brief.needs` — an explicit array
 * of need statements the operator writes, e.g.
 * ["hero ditahan (pinned) saat scroll", "scroll halus",
 *  "harga berjalan di bawah hero"]. Direction prose (thesis,
 *  feeling, stance, ...) is NEVER scanned: a word in a story is not
 *  a request for a form. A need that names no known form adds no
 *  pattern and is reported as unrecognised, not silently mapped.
 *
 * Each hit adds the pattern AND lets the build resolve the resource
 * it needs (via the pattern's requiresResources — this map never
 * names a CDN URL or a version).
 */
const INTENT_RULES = [
  {
    re: /scrollytelling|cerita (yang )?mengikuti scroll|proses (yang )?diceritakan sambil scroll/i,
    patterns: [{ pattern: 'sticky-scrollytelling-process', source: 'brief need: scrollytelling' }],
    motionPatterns: [],
    resources: [],
    note: 'scrollytelling → sticky-scrollytelling-process (runtime vanilla — no GSAP/Lenis forced)',
  },
  {
    re: /scroll halus|smooth scroll|\blenis\b/i,
    patterns: [],
    motionPatterns: [{ pattern: 'lenis-smooth-scroll', source: 'brief need: smooth scroll' }],
    resources: [{ resource: 'lenis', use: 'Smooth scroll (brief need: scroll halus).' }],
    lenis: true,
    note: 'smooth scroll → lenis-smooth-scroll + motion.lenis.enabled + resource lenis',
  },
  {
    re: /ditahan( \(pinned\))? saat scroll|pin (hero|chapter|section)|hero (harus )?di-pin/i,
    patterns: [],
    motionPatterns: [{ pattern: 'pinned-hero-chapter', source: 'brief need: pinned hero' }],
    resources: [],
    note: 'pinned hero → pinned-hero-chapter (gsap + scrolltrigger via the pattern binding). NOTE: the words "babak"/"chapter" alone NEVER trigger this — only an explicit need to pin something while scrolling does.',
  },
  {
    re: /parallax|gerak latar (yang )?berbeda kecepatan/i,
    patterns: [],
    motionPatterns: [{ pattern: 'scrub-parallax-multi-speed', source: 'brief need: parallax' }],
    resources: [],
    note: 'parallax → scrub-parallax-multi-speed (gsap + scrolltrigger via the pattern binding)',
  },
  {
    re: /marquee|ticker|teks berjalan|harga berjalan/i,
    patterns: [{ pattern: 'price-marquee-handoff', source: 'brief need: marquee' }],
    motionPatterns: [],
    resources: [],
    marquee: true,
    note: 'marquee → price-marquee-handoff + hero.handoff marquee + persistentMotion + items dari layanan brief',
  },
  {
    re: /\bikon\b|\bicon\b|lucide/i,
    patterns: [],
    motionPatterns: [],
    resources: [{ resource: 'lucide', use: 'Satu-satunya set ikon — seluruh ikon SVG halaman ini (brief need: ikon).' }],
    note: 'ikon → lucide declared (compiler tidak meng-emit ikon Lucide — gap Fase 7A)',
  },
];

function applyIntentResources(brief, contract, contentPack, warnings) {
  // B-05: needs only. `brief.needs` is an explicit array of need
  // statements; direction prose is not scanned for keywords.
  const needs = brief.needs;
  if (needs === undefined) {
    warnings.push('brief declares no needs — no intent patterns applied; declare brief.needs to request a form (pin, parallax, marquee, smooth scroll, scrollytelling, icons)');
    return;
  }
  if (!Array.isArray(needs)) throw new Error('brief.needs must be an array of need statements');
  const services = Array.isArray(brief.services) ? brief.services : [];
  const addPattern = (entry) => {
    if (!contract.patterns.some((p) => p.pattern === entry.pattern)) contract.patterns.push(entry);
  };
  const addMotionPattern = (entry) => {
    if (!contract.motion.patterns.some((p) => p.pattern === entry.pattern)) contract.motion.patterns.push(entry);
  };
  const addResource = (entry) => {
    contract.resources = Array.isArray(contract.resources) ? contract.resources : [];
    if (!contract.resources.some((r) => r.resource === entry.resource)) contract.resources.push(entry);
  };
  for (const need of needs) {
    if (typeof need !== 'string') continue;
    let matched = false;
    for (const rule of INTENT_RULES) {
      if (!rule.re.test(need)) continue;
      matched = true;
      for (const p of rule.patterns) addPattern(p);
      for (const p of rule.motionPatterns) addMotionPattern(p);
      for (const r of rule.resources) addResource(r);
      if (rule.lenis) contract.motion.lenis = { ...contract.motion.lenis, enabled: true };
      if (rule.marquee) {
        contract.hero.handoff = { kind: 'marquee' };
        contract.motion.persistentMotion = { kind: 'marquee' };
        if (services.length > 0) contentPack.marquee = services.map((s) => `${s.name} · ${idr(s.priceIdr ?? 0)}`);
      }
      warnings.push(`brief need: ${rule.note}`);
    }
    if (!matched) warnings.push(`brief need not recognised (no pattern applied): "${need}" — declare the form explicitly or leave it unpatterned`);
  }
}

export function briefToContract(brief) {
  const warnings = [];
  if (!brief || typeof brief !== 'object') throw new Error('brief must be an object');
  const b = brief.business ?? {};
  const h = brief.hours ?? {};
  const content = brief.content ?? {};
  const direction = brief.direction ?? {};
  const services = Array.isArray(brief.services) ? brief.services : [];
  const imagery = Array.isArray(brief.imagery) ? brief.imagery : [];
  if (services.length === 0) warnings.push('brief has no services — price section will be a TODO placeholder');
  if (imagery.length === 0) warnings.push('brief has no imagery — hero photo will be a TODO placeholder');
  if (!content.h1Lines || content.h1Lines.length < 2) warnings.push('brief.content.h1Lines needs >= 2 lines — hero H1 will be a TODO placeholder');

  const palette = buildPalette(brief, warnings);
  // B-01: no fallback palette. Tokens are the brief's own, or none.
  const paletteTokens = Array.isArray(brief.palette?.tokens) ? brief.palette.tokens : [];
  const signalToken = paletteTokens.find((t) => t.role === 'signal');
  const highlightToken = paletteTokens.find((t) => t.role === 'text');
  const heroImage = imagery.find((im) => im.role === 'hero') ?? imagery[0] ?? {};
  const faq = Array.isArray(content.faq) ? content.faq : [];
  const staff = Array.isArray(brief.staff) ? brief.staff : [];
  const todo = (field) => `TODO: ${field} — isi dari brief/operator, jangan dikarang.`;
  // Sections are built first: proof/rhythm below derive from them
  // (B-02), never from hardcoded Roda names.
  const sections = buildSections(brief, warnings);
  // Kalibrasi per jenis situs (13 Des 2026, docs/qa/site-kind-calibration.md):
  // draft contract mendeklarasikan siteKind dari brief — ada section form
  // (layoutPattern 'form') atau fitur booking/form → 'functional',
  // selebihnya 'landing' (gate lama). Tanpa deklarasi ini checker
  // memperlakukan situs sebagai landing.
  const siteKind = sections.some((s) => s.layoutPattern === 'form')
    || brief.features?.hasForm === true || brief.features?.booking === true
    ? 'functional' : 'landing';
  const processSection = sections.find((s) => s.role === 'process');
  const joltSection = sections.find((s) => s.role === 'jolt');
  // B-03: hero framing comes from the brief only (brief.heroFraming
  // or brief.direction.heroFraming). No framing declared → empty +
  // TODO warning; the draft fails until the operator chooses one.
  const heroFraming = brief.heroFraming ?? brief.direction?.heroFraming ?? null;
  if (!heroFraming) warnings.push('TODO: hero framing belum dipilih — brief tidak mendeklarasikan heroFraming; build gagal sampai framing dipilih (Fase 14 B-03)');
  if (!Array.isArray(brief.decisions)) warnings.push('TODO: major decisions belum ditulis — brief tidak mendeklarasikan decisions; draft tidak boleh memutuskan bentuk atas nama operator');

  // Fase 24 (C-10): skala tipografi draft TIDAK BOLEH nilai Roda
  // (H1 84px, display 120px, bobot 900). Bila brief mendeklarasikan
  // sistem tipe (brief.type — dari deal turunan referensi TY-1/2/3:
  // H1 = H2 = clamp(34px, 5.5vw, 54px), displayWeight 500, h2Weight
  // 400), pakai itu; bila tidak, skala KOSONG + TODO — draft gagal
  // build sampai operator memilih sistem tipe (pola B-01). Bobot
  // default 500/400 adalah cap deal TY (bukan 900 Roda): tanpanya,
  // fallback compiler (displayWeight 900) akan mengembalikan bobot
  // Roda lewat pintu belakang.
  const declaredType = brief.type ?? {};
  if (!declaredType.scale || typeof declaredType.scale !== 'object') {
    warnings.push('TODO: sistem tipe belum dipilih — brief tidak mendeklarasikan type.scale (deal TY-1/2/3); build gagal sampai sistem tipe dipilih (Fase 24 C-10)');
  }
  const contract = {
    schemaVersion: 2.7,
    siteKind,
    project: `${b.name ?? 'Untitled'} — ADES v2.7 draft (brief → contract, NOT operator-approved)`,
    brief: `${b.kind ?? 'Business'}, ${b.city ?? ''}. ${b.address ?? ''} ${h.openDays ?? ''} ${h.openTime ?? ''}–${h.closeTime ?? ''}, ${h.closedDay ?? ''} tutup. Services: ${services.map((s) => `${s.name} ${idr(s.priceIdr ?? 0)}`).join('; ') || 'TODO: services'}.`,
    thesis: direction.thesis ?? todo('thesis — satu kalimat arah'),
    feeling: direction.feeling ?? todo('feeling'),
    visitorJob: direction.visitorJob ?? 'See services and prices, check hours and location, and book a service.',
    primaryAction: direction.primaryAction ?? 'Book a service (demo form).',
    mustNotDo: direction.mustNotDo ?? 'Never invent testimonials, ratings, a contact number, or extra services; never hide that this is a demo.',
    hardestConstraint: direction.hardestConstraint ?? todo('hardest constraint'),
    palette,
    type: {
      families: declaredType.families ?? ['system-ui'],
      scale: (declaredType.scale && typeof declaredType.scale === 'object') ? declaredType.scale : {},
      bodyMinPx: declaredType.bodyMinPx ?? 16, labelMinPx: declaredType.labelMinPx ?? 12,
      displayWeight: declaredType.displayWeight ?? 500, h2Weight: declaredType.h2Weight ?? 400,
      label: declaredType.label ?? { uppercase: true, letterSpacingEm: 0.12 },
    },
    hero: {
      // B-03: hero draft = empty fields + the framing chosen from
      // the brief. No 48% photo field, no two-tone description, no
      // claim about a composition nobody designed yet.
      framing: heroFraming,
      desktopComposition: todo('hero desktop composition — tulis dari framing yang dipilih + render aktual'),
      mobileComposition: todo('hero mobile composition — tulis dari framing yang dipilih + render aktual'),
      evidence: `${h.openDays ?? ''} ${h.openTime ?? ''}–${h.closeTime ?? ''}, ${h.closedDay ?? ''} tutup`,
      visualSubject: heroImage.subject ?? todo('hero visual subject'),
      maxElements: 15,
      visualAssetPath: heroImage.localFile ?? 'assets/hero.jpg',
      visualAssetType: heroImage.assetType ?? 'licensed photograph',
      visualAssetPurpose: heroImage.purpose ?? todo('hero visual asset purpose'),
      primaryCTA: {
        label: content.primaryCtaLabel ?? todo('label CTA utama'),
        destination: content.primaryCtaDestination ?? todo('destinasi CTA utama — anchor section dari brief'),
        expectedResult: content.primaryCtaExpectedResult ?? todo('hasil yang diharapkan dari CTA utama'),
        placement: 'Hero, in the CTA row directly under the evidence line',
      },
      secondaryCTA: { label: content.secondaryCtaLabel ?? todo('label CTA sekunder'), destination: content.secondaryCtaDestination ?? todo('destinasi CTA sekunder — anchor section dari brief') },
      h1Lines: content.h1Lines ?? ['TODO: baris H1 pertama', 'TODO: baris H1 kedua'],
      highlightedLine: 0,
      highlightColor: highlightToken?.hex ?? null,
      liveStatus: `${h.openTime ?? ''} WIB · buka ${h.openDays ?? ''}`,
      actionColor: signalToken?.hex ?? null,
      handoff: { kind: 'none' },
      copy: { maxWordsPerLine: 3, promisesAttested: false },
      focalPoint: { loudElement: 'h1', maxLoudElements: 1 },
      photo: {
        photoType: heroImage.photoType ?? 'interior',
        evidence: heroImage.subject ? `${heroImage.subject}. ${heroImage.source ?? ''} ${heroImage.rights ?? ''}` : todo('hero photo evidence (source + rights)'),
      },
    },
    text: { maxWordsPerSection: 160 },
    sections,
    spacing: { minSideGutterPx: 20, maxLineLengthChars: 68 },
    imagery: imagery.map((im) => ({
      source: im.source ?? todo('image source'),
      rights: im.rights ?? todo('image rights'),
      kind: im.kind ?? 'photo',
      crop: im.crop ?? '',
      localFile: im.localFile ?? '',
      loadEvidence: im.loadEvidence ?? 'NOT VERIFIED — load not checked yet',
      role: im.role ?? 'supporting',
      assetType: im.assetType ?? 'licensed photograph',
      subject: im.subject ?? todo('image subject'),
      purpose: im.purpose ?? todo('image purpose'),
    })),
    // B-08 (interactions): only the generic skip-link interaction is
    // baked in. The old booking-form interaction (service select,
    // closed-day rejection, drop-off rules) was Roda's form, not a
    // generic interaction — a form interaction only belongs here when
    // the brief declares a form section, which is the operator's job.
    interactions: [
      {
        name: 'Skip link + anchor navigation',
        purpose: 'Keyboard access to the main content and sections.',
        expectedBehaviour: 'Skip link "Lewati ke konten utama" moves keyboard focus to <main id="utama" tabindex="-1">. Visible double-ring focus indicator on all focusable elements. No trap; tab order follows the visual order.',
        reducedMotion: 'Anchor jumps are instant (scroll-behavior: auto under reduced motion).',
      },
    ],
    banList: [
      // B-07 — rewritten without Roda as the positive pole. The old
      // list banned shapes (cream paper, Georgia, 50/50 hero, card
      // grids, dotted ledger, rust) precisely because they were not
      // Roda; a well-executed 50/50 hero or card grid is a legitimate
      // shape. The ban is now: do not imitate ANY example site, and
      // do not invent facts. Shape-specific bans belong in the
      // brief, not in the generator.
      'Meniru situs contoh mana pun — termasuk Roda Pagi, Pangkas Senja, dan Arunika (bentuk, urutan, palet, maupun copy)',
      'Generic AI-default fingerprints: all-caps eyebrow + middle-dot meta line, numbered 01/02/03 markers on non-sequences, fade-and-slide on every section, italic accent word in the headline',
      'Any invented commercial fact (testimonials, ratings, contact number, extra services, scarcity claims without a source)',
      'Presenting a licensed photo as a photo of this business — every photo is captioned as illustrative',
      'Long paragraphs: no section over 160 visible words',
    ],
    antiDefault: {
      genericDefault: 'Meniru situs contoh atau template generik tanpa keputusan desain sendiri: bentuk, urutan, dan palet yang sama dengan situs yang sudah ada.',
      whatChanged: todo('apa yang membuat situs ini berbeda — tulis dari brief, jangan meniru situs contoh mana pun (termasuk Roda Pagi, Pangkas Senja, Arunika)'),
    },
    aestheticRisk: direction.aestheticRisk ?? todo('aesthetic risk + justification'),
    signatureElement: direction.signatureElement ?? todo('signature element'),
    operatorApproval: { by: 'DRAFT — not operator-approved', date: todayIso(), version: '2.7 draft (brief → contract)' },
    motion: {
      // B-04 — motion draft = mode "none" + TODO. The old draft
      // shipped Roda's motion numbers (GSAP, 900ms load-in, 21
      // reveals, 6% parallax) as if they were the brief's choice. A
      // calm site is the default, not an active refusal — the
      // operator picks a motion language, or none, explicitly.
      library: 'none',
      files: [],
      heroLoadInMs: 0, revealCount: 0, parallaxPct: 0, parallaxCentred: false, parallaxOversizePct: 0,
      reducedMotion: true, springEasing: [],
      patterns: [],
      budget: { maxPinnedSections: 0, maxWebGL: 0, maxHorizontalSections: 0, maxInteractionsPerSection: 0, maxSignatureElements: 0 },
      lenis: { enabled: false, disabledOnTouch: true, disabledOnReducedMotion: true },
      webgl: { library: 'none', fallback: 'none' },
      cssScrollDriven: false, vocabulary: [], interactions: [], signature: null,
      rejected: [
        'Pinning — no sequential story needs a pinned section.',
        'WebGL — no 3D scene declared.',
        'Persistent ticker — prices and hours should be read at the visitor’s pace.',
      ],
      mode: 'none',
      rationale: 'TODO: pilih bahasa gerak — situs tenang adalah default; gerak hanya ditambahkan bila brief/needs memintanya (Fase 14 B-04).',
    },
    stance: {
      sourceTruth: direction.sourceTruth ?? todo('source truth — what the visitor should believe, with evidence'),
      sourceTruthEvidence: direction.sourceTruthEvidence ?? 'INFERRED',
      for: direction.stanceFor ?? todo('what this build stands for'),
      against: direction.stanceAgainst ?? todo('what this build stands against'),
    },
    loadBearingIdea: direction.loadBearingIdea ?? todo('load-bearing idea — the one thing that, removed, collapses the site'),
    // Major decisions come from the brief only (brief.decisions).
    // The old draft baked in five Roda decisions (48% photo hero,
    // price board, dark slate, GSAP motion, FAQ-in-gallery) for every
    // business; a draft must not decide the shape before the operator
    // does. No decisions in the brief → none here, plus a TODO.
    majorDecisions: Array.isArray(brief.decisions) ? brief.decisions : [],
    precommitmentPredictions: [
      { dimension: 'perception', claim: `A first-time visitor at 1440px can state the offer — ${b.kind ?? 'this business'} that opens at ${h.openTime ?? ''} — within 5 seconds of the hero, without scrolling.`, viewport: '1440px desktop hero, first viewport', passSignal: 'Stranger 5-second test: the visitor names the business kind and the opening time. STATUS: NOT VERIFIED — stranger tests have not run; the prediction stands untested.' },
      { dimension: 'responsive', claim: 'At 390px the hero re-composes with zero horizontal overflow and the evidence line plus CTA inside the first viewport.', viewport: '390x844 mobile hero', passSignal: 'qa-site 390px sweep: scrollWidth equals innerWidth and evidence + CTA are above the fold. STATUS: NOT VERIFIED — not run on this draft yet.' },
      { dimension: 'comprehension', claim: `A visitor can find the ${services[0]?.name ?? 'first service'} price (${services[0] ? idr(services[0].priceIdr ?? 0) : 'TODO'}) in the price section without touching any form.`, viewport: '1440px price section', passSignal: 'Stranger task test: the visitor reads the price from the price section. STATUS: NOT VERIFIED — stranger tests have not run; the prediction stands untested.' },
    ],
    external: { dependencies: [] },
    proof: staff.length > 0
      ? { namedPeople: staff.map((s) => ({ name: s.name, specialty: s.specialty })), galleryMin: 4, faqMin: Math.max(4, faq.length), processSection: processSection?.name ?? todo('process section — nama section dengan role "process"') }
      : {
          namedPeople: [],
          namedPeopleForbiddenByBrief: true,
          namedPeopleOmissionReason: 'Brief names no staff; naming people would invent them — forbidden by mustNotDo.',
          galleryMin: 4, faqMin: Math.max(4, faq.length), processSection: processSection?.name ?? todo('process section — nama section dengan role "process"'),
        },
    rhythm: { jolt: joltSection ? { kind: joltSection.layoutPattern ?? 'gallery', section: joltSection.name } : null },
    // B-06 — no default patterns. The old five (all Arunika-sourced)
    // made every draft "Arunika-patterned" before any design decision.
    // Patterns come from brief.needs via applyIntentResources below,
    // or from the operator — never from a default list.
    patterns: [],
    colorRoles: {
      roles: Object.fromEntries(paletteTokens.map((t) => [t.name, t.role])),
      signalHex: signalToken?.hex ?? null,
      // Fase 24 (C-11): anggaran signal TIDAK punya default 6 di draft.
      // Bila brief mendeklarasikan signalMaxElements (+ signalPlacements
      // di brief.colorRoles), pakai itu; bila tidak, kunci dihilangkan +
      // TODO — draft gagal build sampai operator mendeal anggaran signal.
      ...(Number.isInteger(brief.colorRoles?.signalMaxElements) ? { signalMaxElements: brief.colorRoles.signalMaxElements } : {}),
      ...(Array.isArray(brief.colorRoles?.signalPlacements) && brief.colorRoles.signalPlacements.length > 0 ? { signalPlacements: brief.colorRoles.signalPlacements } : {}),
    },
  };

  // --- content pack: the copy the contract does not specify ---
  const groups = [];
  for (const s of services) {
    const g = groups.find((x) => x.title === (s.group ?? 'Layanan'));
    const item = { name: s.name, desc: s.desc ?? '', price: idr(s.priceIdr ?? 0), note: s.note ?? '', priceSuffix: s.priceSuffix ?? '' };
    if (g) g.items.push(item);
    else groups.push({ title: s.group ?? 'Layanan', items: [item] });
  }
  const contentPack = {
    _meta: 'Content pack v1 — copy for the compiler, generated from brief.json by `ades brief`. Facts only from the brief; nothing invented. If a field is missing here, the compiler renders a visible TODO placeholder.',
    business: { name: b.name ?? '', shortName: b.shortName ?? b.name ?? '', kind: b.kind ?? '', city: b.city ?? '', address: b.address ?? '' },
    title: `${b.name ?? ''} — ${b.kind ?? ''}, ${b.city ?? ''}`,
    metaDescription: content.metaDescription ?? `${b.name ?? ''} — ${b.kind ?? ''} di ${b.address ?? ''}, ${b.city ?? ''}. Buka ${h.openDays ?? ''} ${h.openTime ?? ''}–${h.closeTime ?? ''}, ${h.closedDay ?? ''} tutup.`,
    // B-08: nav comes from the brief only (brief.content.nav as
    // [{label, href}]). The old 4-link Roda nav ("Layanan, Cara
    // Booking, Bengkel, Jam & Lokasi") is gone — a site without a
    // workshop must not get a "Bengkel" link. No nav in the brief →
    // empty nav + TODO warning (added below, after the pack is built).
    nav: Array.isArray(content.nav) ? content.nav : [],
    heroSub: content.heroSub ?? '',
    heroFacts: content.heroFacts ?? [],
    heroAlt: heroImage.alt ?? heroImage.subject ?? '',
    heroPhotoCaption: `Foto ilustrasi berlisensi — bukan foto ${b.name ?? 'bisnis ini'}.`,
    statusPillInitial: 'Memeriksa jam buka…',
    headlines: content.headlines ?? {},
    services: { groups, flat: services.map((s) => ({ name: s.name, price: idr(s.priceIdr ?? 0), priceSuffix: s.priceSuffix ?? '' })) },
    steps: {
      photoAlt: (imagery.find((im) => im.role === 'offer') ?? {}).alt ?? (imagery.find((im) => im.role === 'offer') ?? {}).subject ?? '',
      photoCaption: content.stepsPhotoCaption ?? todo('steps photo caption'),
      items: content.steps ?? [],
    },
    gallery: {
      intro: content.galleryIntro ?? '',
      title: content.galleryTitle ?? todo('gallery title'),
      lede: content.galleryLede ?? todo('gallery lede'),
      figures: imagery.filter((im) => im.role === 'proof' || im.role === 'supporting').map((im) => im.localFile),
      captions: Object.fromEntries(imagery.map((im) => [im.localFile, { alt: im.alt ?? im.subject ?? '', caption: im.caption ?? `Foto: ${im.subject ?? ''}` }])),
    },
    faq: faq.map((f) => ({ q: f.q, a: f.a })),
    hours: {
      openHour: h.openHour ?? 8,
      closeHour: h.closeHour ?? 17,
      closedDayIndex: h.closedDayIndex ?? 0,
      // B-08: hours rows come from the brief only. The old fallback
      // invented a closed-day row from openDays/closedDay; no rows in
      // the brief → empty rows, not an invented timetable.
      rows: Array.isArray(h.rows) ? h.rows : [],
      address: { label: content.addressLabel ?? todo('address label'), big: `${b.address ?? ''}, ${b.city ?? ''}`, note: content.addressNote ?? '' },
    },
    // B-08: the form pack carries only rules the brief declares. The
    // old miniHours (hours inside the form) and dateHint (closed-day
    // + 10.00 cutoff) were Roda's form defaults and are gone.
    form: {
      rules: content.rules ?? [],
    },
    footer: {
      // B-08: footer columns come from the brief only
      // (brief.content.footerCols). No columns declared → empty +
      // TODO warning; the old 3-column Roda footer is gone.
      cols: Array.isArray(content.footerCols) ? content.footerCols : [],
      credits: content.credits ?? null,
    },
    timezone: brief.timezone ?? 'Asia/Jakarta',
  };

  // B-08 TODOs for content the brief did not supply.
  if (!Array.isArray(content.nav)) warnings.push('TODO: nav belum dipilih — brief tidak mendeklarasikan content.nav; nav kosong sampai operator memilih link (Fase 14 B-08)');
  if (!Array.isArray(content.footerCols)) warnings.push('TODO: footer belum dipilih — brief tidak mendeklarasikan content.footerCols; footer kosong sampai operator memilih kolom (Fase 14 B-08)');
  // Fase 24 (C-11): anggaran signal belum di-deal di draft.
  if (!Number.isInteger(brief.colorRoles?.signalMaxElements) || !Array.isArray(brief.colorRoles?.signalPlacements)) warnings.push('TODO: anggaran signal belum dipilih — brief tidak mendeklarasikan colorRoles.signalPlacements + signalMaxElements; build gagal sampai anggaran signal di-deal (Fase 24 C-11)');

  // Fase 7A (Fase 14 B-05): brief needs -> patterns + resources (never a CDN URL here).
  applyIntentResources(brief, contract, contentPack, warnings);

  return { contract, content: contentPack, warnings };
}
