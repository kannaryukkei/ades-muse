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
 * - Palette, motion and the 7-section starter template are documented defaults
 *   the operator must review, not claims about the business.
 *
 * Usage: briefToContract(brief) -> { contract, content, warnings }
 * Node stdlib only, zero dependencies.
 */
import { contrastRatio } from './contrast.mjs';

export const STARTER_PALETTE = [
  { name: 'ink', hex: '#1E2A2E', role: 'brand', roleText: 'Brand field — the dark slate the visitor remembers; hero scrim, dark bands, footer.' },
  { name: 'slate', hex: '#2A3A3F', role: 'background', roleText: 'Secondary dark field — hours band, form side column.' },
  { name: 'paper', hex: '#F7F3EC', role: 'background', roleText: 'Light field — services and form bands; text on dark fields.' },
  { name: 'orange', hex: '#FF7A2F', role: 'signal', roleText: 'Safety-orange action accent — CTA + submit background (ink text on it), status pill background, H1 last line. Never paper text on orange; never orange as small text on paper.' },
  { name: 'steel', hex: '#5C6B70', role: 'text', roleText: 'Secondary text on paper only (notes, captions).' },
  { name: 'white', hex: '#FFFFFF', role: 'text', roleText: 'Light field — booking form and field backgrounds; ink text on white.' },
];

/** Standard contrast pairs the compiler checks, as (text token, background token, size). */
const STANDARD_PAIRS = [
  ['paper', 'ink', 'normal'],
  ['orange', 'ink', 'large'],
  ['white', 'ink', 'large'],
  ['orange', 'slate', 'normal'],
  ['paper', 'slate', 'normal'],
  ['ink', 'paper', 'normal'],
  ['steel', 'paper', 'normal'],
  ['ink', 'orange', 'normal'],
  ['ink', 'white', 'normal'],
];

function idr(n) {
  return `Rp${new Intl.NumberFormat('id-ID').format(n)}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function buildPalette(brief, warnings) {
  const tokens = (brief.palette?.tokens ?? STARTER_PALETTE).map((t) => ({
    name: t.name, hex: t.hex, role: t.roleText ?? t.role ?? '',
  }));
  const byName = new Map(tokens.map((t) => [t.name, t]));
  const contrast = [];
  for (const [textName, bgName, size] of STANDARD_PAIRS) {
    const text = byName.get(textName);
    const bg = byName.get(bgName);
    if (!text || !bg) continue;
    const ratio = contrastRatio(text.hex, bg.hex);
    if (ratio === null) continue;
    const pass = size === 'large' ? ratio >= 3 : ratio >= 4.5;
    if (!pass) warnings.push(`contrast pair ${textName} on ${bgName} fails (${ratio.toFixed(2)}:1, ${size}) — palette needs review`);
    contrast.push({
      text: `${textName} ${text.hex}`,
      background: `${bgName} ${bg.hex}`,
      backgroundAsRendered: `${bg.hex} solid`,
      ratio: Math.round(ratio * 100) / 100,
      size,
      pass,
    });
  }
  return { tokens, contrast };
}

function buildSections(brief) {
  const b = brief.business ?? {};
  const h = brief.hours ?? {};
  const svcCount = (brief.services ?? []).length;
  return [
    {
      name: 'Hero', purpose: 'State the offer in one glance: what this is, when it opens, where booking starts.',
      visualIdea: 'Photo-field hero with an overlapping ink panel: the workshop photo is the hero, the H1 breaks across the photo/panel seam (two-tone: highlight lead line, action-colour last line — Fase 6B: only the highlighted line and the last line are coloured), small paper time numeral as the time marker.',
      layoutPattern: 'hero', kicker: `${String(b.kind ?? '').toUpperCase()} — ${b.area ? `${String(b.area).toUpperCase()}, ` : ''}${String(b.city ?? '').toUpperCase()}`,
      sub: `${b.name ?? ''} — buka ${h.openTime ?? ''}, ${h.closedDay ?? ''} tutup.`,
      maxEmptyFieldRatio: 0.3, minComponents: 5, minColumnBalance: 0.45,
    },
    {
      name: 'Layanan & Harga', purpose: 'Every price scannable at a glance; the visitor’s first job is price.',
      visualIdea: 'Price board on a paper band — full-width rows under a 2px ink rule: service name in bold left, one short line, price as a large bold ink numeral right.',
      layoutPattern: 'price-board', kicker: 'LAYANAN & HARGA',
      sub: `${svcCount} layanan, harga tetap. Kalau ada tambahan, kami bilang dulu sebelum dikerjakan.`,
      maxEmptyFieldRatio: 0.4, minComponents: 4, minColumnBalance: 0.45,
    },
    {
      name: 'Cara Booking', purpose: 'Explain the same-day rule and drop-off in three steps, without a card grid.',
      visualIdea: 'Photo-led steps: the tools photo is the section’s left column (tall, full-height); the three steps run down the right as a numbered rule-strip joined by one continuous paper rule.',
      layoutPattern: 'steps', kicker: 'CARA BOOKING',
      sub: 'Pilih layanan, pesan sebelum 10.00, drop-off di toko.',
      maxEmptyFieldRatio: 0.3, minComponents: 4, minColumnBalance: 0.45,
    },
    {
      name: 'Di Dalam Bengkel', purpose: 'Show the place: different corners of the workshop, honestly captioned.',
      visualIdea: 'Two captioned figures side by side on paper, with short captions and one honest line in the section intro (licensed photos, used as illustration, not photos of this business).',
      layoutPattern: 'gallery', kicker: 'DI DALAM BENGKEL', sub: 'Tempat kerja yang kelihatan.',
      maxEmptyFieldRatio: 0.3, minComponents: 3, minColumnBalance: 0.45,
    },
    {
      name: 'Jam & Lokasi', purpose: 'Answer "are you open now, where are you" with the same directness as the hero; the closed day is visible, not footnoted.',
      visualIdea: 'Timetable on slate: days in paper, hours as large tabular numerals; the closed row reads the day in the signal colour with "Tutup" struck through. Address as a large address block, not a card.',
      layoutPattern: 'timetable', kicker: 'JAM & LOKASI',
      sub: `${h.openDays ?? ''} ${h.openTime ?? ''}–${h.closeTime ?? ''}, ${h.closedDay ?? ''} tutup.`,
      maxEmptyFieldRatio: 0.4, minComponents: 4, minColumnBalance: 0.45,
    },
    {
      name: 'Booking (form)', purpose: 'The primary conversion action: book one service for a day, with the closed-day rule enforced.',
      visualIdea: 'Editorial two-column form on a paper band: left column is the rules in plain language (demo-only, no data sent, before 10.00 for same-day, drop-off only, pay at the shop) plus a compact hours timetable; right column is the booking — service select with a live price, name, date, and a submit button.',
      layoutPattern: 'form', kicker: 'BOOKING SERVIS', sub: 'Pilih layanan — harga langsung terlihat.',
      maxEmptyFieldRatio: 0.3, minComponents: 5, minColumnBalance: 0.45,
    },
    {
      name: 'Footer', purpose: 'Close with the photo credits and the demo-only status, plainly stated.',
      visualIdea: 'Dark ink footer; three short columns (identity, hours, short services) in paper; the photo credits and demo disclaimer in full.',
      layoutPattern: 'single-column', kicker: String(b.name ?? '').toUpperCase(),
      sub: 'Foto berlisensi, status demo — ditulis terang-terangan.',
      maxEmptyFieldRatio: 0.2, minComponents: 3, minColumnBalance: 0.45,
    },
  ];
}

/**
 * Fase 7A — brief intent -> patterns + resources. The brief has no
 * structured motion field, so intents are read from the DIRECTION text
 * only (thesis, feeling, sourceTruth, stance, aestheticRisk, signature
 * element, load-bearing idea) — never from the address or other fact
 * fields, so "pin lokasi" cannot trigger the pin effect. Each hit adds
 * the pattern AND lets the build resolve the resource it needs (via the
 * pattern's requiresResources — this map never names a CDN URL or a
 * version). The table is documented in docs/resource-registry.md:
 *
 *   scrollytelling     -> sticky-scrollytelling-process (runtime: vanilla
 *                         IntersectionObserver — NO GSAP/Lenis forced; the
 *                         pin/scrub libs only arrive when the brief also
 *                         asks for pin/parallax/smooth scroll)
 *   smooth scroll      -> lenis-smooth-scroll + motion.lenis.enabled
 *                         (lenis; gsap + scrolltrigger arrive via
 *                         motion.library, already gsap in the draft)
 *   pinned chapter     -> pinned-hero-chapter (gsap + scrolltrigger)
 *   parallax           -> scrub-parallax-multi-speed (gsap + scrolltrigger)
 *   marquee            -> price-marquee-handoff + hero.handoff marquee +
 *                         motion.persistentMotion + items derived from the
 *                         brief's own services (name + price — facts, not
 *                         invention). No services -> marquee skipped.
 *   ikon               -> lucide declared (the compiler does not emit
 *                         Lucide icons yet — gap, see docs)
 */
const INTENT_RULES = [
  {
    re: /scrollytelling|scroll[\s-]?telling|cerita scroll/i,
    patterns: [{ pattern: 'sticky-scrollytelling-process', source: 'brief intent: scrollytelling' }],
    motionPatterns: [],
    resources: [],
    note: 'scrollytelling → sticky-scrollytelling-process (runtime vanilla — no GSAP/Lenis forced)',
  },
  {
    re: /smooth scroll|scroll halus|\blenis\b/i,
    patterns: [],
    motionPatterns: [{ pattern: 'lenis-smooth-scroll', source: 'brief intent: smooth scroll' }],
    resources: [{ resource: 'lenis', use: 'Smooth scroll (brief intent: scroll halus).' }],
    lenis: true,
    note: 'smooth scroll → lenis-smooth-scroll + motion.lenis.enabled + resource lenis',
  },
  {
    re: /pinned|pin (hero|chapter|section|babak)|babak|chapter/i,
    patterns: [],
    motionPatterns: [{ pattern: 'pinned-hero-chapter', source: 'brief intent: pinned chapter' }],
    resources: [],
    note: 'pinned chapter → pinned-hero-chapter (gsap + scrolltrigger via the pattern binding)',
  },
  {
    re: /parallax/i,
    patterns: [],
    motionPatterns: [{ pattern: 'scrub-parallax-multi-speed', source: 'brief intent: parallax' }],
    resources: [],
    note: 'parallax → scrub-parallax-multi-speed (gsap + scrolltrigger via the pattern binding)',
  },
  {
    re: /marquee|ticker|teks berjalan|harga berjalan/i,
    patterns: [{ pattern: 'price-marquee-handoff', source: 'brief intent: marquee' }],
    motionPatterns: [],
    resources: [],
    marquee: true,
    note: 'marquee → price-marquee-handoff + hero.handoff marquee + persistentMotion + items dari layanan brief',
  },
  {
    re: /\bikon\b|\bicon\b|lucide/i,
    patterns: [],
    motionPatterns: [],
    resources: [{ resource: 'lucide', use: 'Satu-satunya set ikon — seluruh ikon SVG halaman ini (brief intent: ikon).' }],
    note: 'ikon → lucide declared (compiler tidak meng-emit ikon Lucide — gap Fase 7A)',
  },
];

function applyIntentResources(brief, contract, contentPack, warnings) {
  const direction = brief.direction ?? {};
  const text = [direction.thesis, direction.feeling, direction.sourceTruth, direction.stanceFor,
    direction.stanceAgainst, direction.aestheticRisk, direction.signatureElement,
    direction.loadBearingIdea].filter((v) => typeof v === 'string').join('\n');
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
  for (const rule of INTENT_RULES) {
    if (!rule.re.test(text)) continue;
    for (const p of rule.patterns) addPattern(p);
    for (const p of rule.motionPatterns) addMotionPattern(p);
    for (const r of rule.resources) addResource(r);
    if (rule.lenis) contract.motion.lenis = { ...contract.motion.lenis, enabled: true };
    if (rule.marquee) {
      contract.hero.handoff = { kind: 'marquee' };
      contract.motion.persistentMotion = { kind: 'marquee' };
      if (services.length > 0) contentPack.marquee = services.map((s) => `${s.name} · ${idr(s.priceIdr ?? 0)}`);
    }
    warnings.push(`brief intent: ${rule.note}`);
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
  if (services.length === 0) warnings.push('brief has no services — price board will be a TODO placeholder');
  if (imagery.length === 0) warnings.push('brief has no imagery — hero photo will be a TODO placeholder');
  if (!content.h1Lines || content.h1Lines.length < 2) warnings.push('brief.content.h1Lines needs >= 2 lines — hero H1 will be a TODO placeholder');

  const palette = buildPalette(brief, warnings);
  const paletteTokens = (brief.palette?.tokens ?? STARTER_PALETTE);
  const signalToken = paletteTokens.find((t) => t.role === 'signal') ?? paletteTokens[3];
  const whiteToken = paletteTokens.find((t) => t.name === 'white') ?? paletteTokens[5];
  const heroImage = imagery.find((im) => im.role === 'hero') ?? imagery[0] ?? {};
  const faq = Array.isArray(content.faq) ? content.faq : [];
  const staff = Array.isArray(brief.staff) ? brief.staff : [];
  const todo = (field) => `TODO: ${field} — isi dari brief/operator, jangan dikarang.`;

  const contract = {
    schemaVersion: 2.7,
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
      families: ['system-ui'],
      scale: { basePx: 17, ratio: 1.25, h1: 'clamp(40px, 7vw, 84px)', h2: 'clamp(28px, 4vw, 40px)', display: 'clamp(56px, 10vw, 120px)' },
      bodyMinPx: 17, labelMinPx: 12, displayWeight: 900,
      label: { uppercase: true, letterSpacingEm: 0.12 },
    },
    hero: {
      framing: 'full-bleed-photo',
      desktopComposition: 'Full-bleed photo field: the workshop photo covers the right 48% of the hero edge to edge (under the 0.5 dominance cap for a non-humanMoment interior photo); a dark ink panel overlaps the photo’s left edge by design. H1 breaks across the seam, two-tone: lead line in the highlight colour, last line in the signal colour. Small paper time numeral as the time marker, not a loud element. Evidence line, one CTA row, price anchor.',
      mobileComposition: 'Independent composition: photo as a top band (18vh, full-bleed, no text over it); ink panel below with H1, small paper numeral, evidence line, and CTA stacked. The evidence line and CTA must sit inside the first viewport at 390x844. Gutter 20px at 390px.',
      evidence: `${h.openDays ?? ''} ${h.openTime ?? ''}–${h.closeTime ?? ''}, ${h.closedDay ?? ''} tutup`,
      visualSubject: heroImage.subject ?? todo('hero visual subject'),
      maxElements: 15,
      visualAssetPath: heroImage.localFile ?? 'assets/hero.jpg',
      visualAssetType: heroImage.assetType ?? 'licensed photograph',
      visualAssetPurpose: 'The hero’s proof: the photo IS the hero — a full-bleed field on the right 48%, with the H1 breaking across the photo/panel seam.',
      primaryCTA: {
        label: content.primaryCtaLabel ?? 'Booking servis',
        destination: '#pesan',
        expectedResult: 'Jumps to the booking form (#pesan); the visitor picks a service and sees its live price before committing.',
        placement: 'Hero, in the CTA row directly under the evidence line',
      },
      secondaryCTA: { label: content.secondaryCtaLabel ?? 'Lihat layanan & harga', destination: '#layanan-harga' },
      h1Lines: content.h1Lines ?? ['TODO: baris H1 pertama', 'TODO: baris H1 kedua'],
      highlightedLine: 0,
      highlightColor: whiteToken.hex,
      liveStatus: `${h.openTime ?? ''} WIB · buka ${h.openDays ?? ''}`,
      actionColor: signalToken.hex,
      handoff: { kind: 'none' },
      copy: { maxWordsPerLine: 3, promisesAttested: false },
      focalPoint: { loudElement: 'h1', maxLoudElements: 1 },
      photo: {
        photoType: heroImage.photoType ?? 'interior',
        evidence: heroImage.subject ? `${heroImage.subject}. ${heroImage.source ?? ''} ${heroImage.rights ?? ''}` : todo('hero photo evidence (source + rights)'),
      },
    },
    text: { maxWordsPerSection: 160 },
    sections: buildSections(brief),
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
    interactions: [
      {
        name: 'Booking form',
        purpose: 'Primary conversion: book one service for a day and show its price before the visitor commits.',
        expectedBehaviour: `Service select (${services.length} services, prices as briefed) shows a live price. Name and date are required. A ${h.closedDay ?? 'closed-day'} date is rejected with a visible message and the hero’s open/closed pill must agree with the form’s decision. Empty submit shows a visible error panel listing every missing field. Valid submit shows a demo-only confirmation stating plainly that no data is sent or stored.`,
        reducedMotion: 'No motion in the form. Focus moves to the error panel on failed submit; focus moves to the confirmation on success.',
      },
      {
        name: 'Skip link + anchor navigation',
        purpose: 'Keyboard access to the main content and sections.',
        expectedBehaviour: 'Skip link "Lewati ke konten utama" moves keyboard focus to <main id="utama" tabindex="-1">. Visible double-ring focus indicator on all focusable elements. No trap; tab order follows the visual order.',
        reducedMotion: 'Anchor jumps are instant (scroll-behavior: auto under reduced motion).',
      },
    ],
    banList: [
      'Cream-paper dominant page field',
      'Georgia or any serif display type',
      'Symmetric 50/50 two-column hero (text left / photo card right)',
      'Card grids for services, steps, or hours',
      'Dotted-leader price ledger',
      'Terracotta / rust as the dominant accent',
      'Generic AI-default fingerprints: all-caps eyebrow + middle-dot meta line, numbered 01/02/03 markers on non-sequences, fade-and-slide on every section, italic accent word in the headline',
      'Any invented commercial fact (testimonials, ratings, contact number, extra services, scarcity claims without a source)',
      'Presenting a licensed photo as a photo of this business — every photo is captioned as illustrative',
      'Long paragraphs: no section over 160 visible words',
    ],
    antiDefault: {
      genericDefault: 'Cream paper page, Georgia serif headline with an italic accent word, two-column hero with text on the left and a small photo in a rounded card on the right, services in a card grid with icons, rust/terracotta accents, numbered 01–04 steps.',
      whatChanged: 'Dark slate is the dominant field (paper is only a secondary band); display type is system-ui 800/900 uppercase with no serif anywhere; the hero is a full-bleed photo field with an overlapping ink panel, not a 50/50 split; the services are a price board with giant numerals, not cards; the accent is the signal colour on dark slate, not rust on cream; the photos are real licensed photos, not SVG illustrations.',
    },
    aestheticRisk: direction.aestheticRisk ?? todo('aesthetic risk + justification'),
    signatureElement: direction.signatureElement ?? todo('signature element'),
    operatorApproval: { by: 'DRAFT — not operator-approved', date: todayIso(), version: '2.7 draft (brief → contract)' },
    motion: {
      library: 'gsap',
      files: ['vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js'],
      heroLoadInMs: 900, revealCount: 21, parallaxPct: 6, parallaxCentred: true, parallaxOversizePct: 18,
      reducedMotion: true, springEasing: [],
      patterns: [{ pattern: 'scrub-parallax-multi-speed', source: b.name ?? 'ADES starter' }],
      budget: { maxPinnedSections: 0, maxWebGL: 0, maxHorizontalSections: 0, maxInteractionsPerSection: 0, maxSignatureElements: 0 },
      lenis: { enabled: false, disabledOnTouch: true, disabledOnReducedMotion: true },
      webgl: { library: 'none', fallback: 'none' },
      cssScrollDriven: false, vocabulary: [], interactions: [], signature: null,
      rejected: [
        'Pinning — no sequential story needs a pinned section.',
        'WebGL — no 3D scene; the photo is the proof.',
        'Persistent ticker — prices and hours should be read at the visitor’s pace.',
      ],
      mode: 'selective',
      rationale: 'GSAP reveals and centred parallax make the workshop feel alive without delaying prices, hours, or the booking form.',
    },
    stance: {
      sourceTruth: direction.sourceTruth ?? todo('source truth — what the visitor should believe, with evidence'),
      sourceTruthEvidence: direction.sourceTruthEvidence ?? 'INFERRED',
      for: direction.stanceFor ?? todo('what this build stands for'),
      against: direction.stanceAgainst ?? todo('what this build stands against'),
    },
    loadBearingIdea: direction.loadBearingIdea ?? todo('load-bearing idea — the one thing that, removed, collapses the site'),
    majorDecisions: [
      { decision: 'Hero is a full-bleed real photo (right 48%) with an overlapping ink panel, not a 50/50 text/photo split.', rejectedAlternative: 'Two-column hero: headline left, photo in a rounded card right (the AI default).', reasonClass: 'original', reason: 'The photo is the proof the thesis promises.', cost: 'The whole first impression depends on one licensed photo.', mitigation: 'Honest captioning; the ink panel carries the text so the hero still reads if the photo fails to load.' },
      { decision: 'Services are a price board with giant numerals on a paper band, not service cards.', rejectedAlternative: 'Card grid with icons, one card per service.', reasonClass: 'original', reason: 'The visitor’s first job is price; a board makes every price scannable in one glance.', cost: 'Less room per service — no space for a paragraph of description.', mitigation: 'One short line per service; “plus” notes as small steel text under the row, never hidden.' },
      { decision: 'Dark slate is the dominant field with the signal colour as the accent; no cream paper, no serif, no rust.', rejectedAlternative: 'Cream paper page, Georgia serif headline, rust/terracotta accents.', reasonClass: 'trend', reason: 'The default is what every AI build does; a workshop that “does not talk much” reads as dark, direct and industrial.', cost: 'Dark fields demand perfect contrast.', mitigation: 'All contrast pairs pre-computed from hex; signal colour is never small text on paper.' },
      { decision: 'GSAP + ScrollTrigger motion with centred parallax, 21 scroll reveals, 900ms hero load-in.', rejectedAlternative: 'Static page, or CSS-only fade-and-slide on every section.', reasonClass: 'trend', reason: 'A static site does not feel alive; motion is the deciding gap in the owner’s verdicts.', cost: 'Motion can break layout (parallax scale shipped a bright-strip defect at 1920px before the fix in the Roda Pagi build).', mitigation: 'Parallax rules in the motion budget (centred drift, oversize >= drift, 1200ms load-in cap) plus a prefers-reduced-motion guard; reveal count checked against the render.' },
      { decision: 'FAQ accordion inside the gallery section (v2.7 proof.faqMin) — answers strictly from the brief.', rejectedAlternative: 'No FAQ; proof by gallery only.', reasonClass: 'original', reason: 'v2.7 requires at least 4 FAQ entries as anticipated objections.', cost: 'One more block inside the gallery section.', mitigation: 'Native <details> accordion, no JS; every answer is a brief fact.' },
    ],
    precommitmentPredictions: [
      { dimension: 'perception', claim: `A first-time visitor at 1440px can state the offer — ${b.kind ?? 'this business'} that opens at ${h.openTime ?? ''} — within 5 seconds of the hero, without scrolling.`, viewport: '1440px desktop hero, first viewport', passSignal: 'Stranger 5-second test: the visitor names the business kind and the opening time. STATUS: NOT VERIFIED — stranger tests have not run; the prediction stands untested.' },
      { dimension: 'responsive', claim: 'At 390px the hero re-composes (photo top band, ink panel below) with zero horizontal overflow and the evidence line plus CTA inside the first viewport.', viewport: '390x844 mobile hero', passSignal: 'qa-site 390px sweep: scrollWidth equals innerWidth and evidence + CTA are above the fold. STATUS: NOT VERIFIED — not run on this draft yet.' },
      { dimension: 'comprehension', claim: `A visitor can find the ${services[0]?.name ?? 'first service'} price (${services[0] ? idr(services[0].priceIdr ?? 0) : 'TODO'}) in the price board without touching the form.`, viewport: '1440px Layanan & Harga section', passSignal: 'Stranger task test: the visitor reads the price from the price board. STATUS: NOT VERIFIED — stranger tests have not run; the prediction stands untested.' },
    ],
    external: { dependencies: [] },
    proof: staff.length > 0
      ? { namedPeople: staff.map((s) => ({ name: s.name, specialty: s.specialty })), galleryMin: 4, faqMin: Math.max(4, faq.length), processSection: 'Cara Booking' }
      : {
          namedPeople: [],
          namedPeopleForbiddenByBrief: true,
          namedPeopleOmissionReason: 'Brief names no staff; naming people would invent them — forbidden by mustNotDo.',
          galleryMin: 4, faqMin: Math.max(4, faq.length), processSection: 'Cara Booking',
        },
    rhythm: { jolt: { kind: 'gallery', section: 'Di Dalam Bengkel' } },
    patterns: [
      { pattern: 'hero-promise-h1', source: 'Arunika Barbershop' },
      { pattern: 'licensed-photo-hero', source: b.name ?? 'ADES starter' },
      { pattern: 'section-head-h2-plus-sub', source: 'Arunika Barbershop' },
      { pattern: 'no-two-sections-share-layout', source: 'Arunika Barbershop' },
      { pattern: 'faq-accordion-objections', source: 'Arunika Barbershop + Pangkas Senja v41' },
    ],
    colorRoles: {
      roles: Object.fromEntries(paletteTokens.map((t) => [t.name, t.role])),
      signalHex: signalToken.hex,
      signalMaxElements: 6,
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
    nav: [
      { label: 'Layanan', href: '#layanan-harga' },
      { label: 'Cara Booking', href: '#cara-booking' },
      { label: 'Bengkel', href: '#di-dalam-bengkel' },
      { label: 'Jam & Lokasi', href: '#jam-lokasi' },
    ],
    heroSub: content.heroSub ?? '',
    heroFacts: content.heroFacts ?? [],
    heroAlt: heroImage.alt ?? heroImage.subject ?? '',
    heroPhotoCaption: `Foto ilustrasi berlisensi — bukan foto ${b.name ?? 'bisnis ini'}.`,
    statusPillInitial: 'Memeriksa jam buka…',
    headlines: content.headlines ?? {},
    services: { groups, flat: services.map((s) => ({ name: s.name, price: idr(s.priceIdr ?? 0), priceSuffix: s.priceSuffix ?? '' })) },
    steps: {
      photoAlt: (imagery.find((im) => im.role === 'offer') ?? {}).alt ?? (imagery.find((im) => im.role === 'offer') ?? {}).subject ?? '',
      photoCaption: 'Foto ilustrasi berlisensi — dinding perkakas bengkel.',
      items: content.steps ?? [],
    },
    gallery: {
      intro: content.galleryIntro ?? '',
      title: 'Yang perlu kamu tahu.',
      lede: 'Jawaban singkat tentang jam buka, harga, aturan booking, dan status demo.',
      figures: imagery.filter((im) => im.role === 'proof' || im.role === 'supporting').map((im) => im.localFile),
      captions: Object.fromEntries(imagery.map((im) => [im.localFile, { alt: im.alt ?? im.subject ?? '', caption: im.caption ?? `Foto: ${im.subject ?? ''}` }])),
    },
    faq: faq.map((f) => ({ q: f.q, a: f.a })),
    hours: {
      openHour: h.openHour ?? 8,
      closeHour: h.closeHour ?? 17,
      closedDayIndex: h.closedDayIndex ?? 0,
      rows: Array.isArray(h.rows) && h.rows.length > 0 ? h.rows : [
        { day: h.openDays ?? '', time: `${h.openTime ?? ''} – ${h.closeTime ?? ''}` },
        { day: h.closedDay ?? '', time: 'Tutup', closed: true },
      ],
      address: { label: 'Alamat bengkel', big: `${b.address ?? ''}, ${b.city ?? ''}`, note: content.addressNote ?? '' },
    },
    form: {
      rules: content.rules ?? [],
      miniHours: [
        { label: (h.openDays ?? '').replace('–', ' – '), value: `${h.openTime ?? ''} – ${h.closeTime ?? ''}` },
        { label: h.closedDay ?? '', value: 'Tutup', closed: true },
      ],
      dateHint: `${h.closedDay ?? ''} tutup — pilih hari ${h.openDays ?? ''}. Pesan sebelum 10.00 untuk hari yang sama.`,
    },
    footer: {
      cols: [
        { title: b.name ?? '', html: `<p>${content.footerIntro ?? `${b.kind ?? ''} di ${b.address ?? ''}, ${b.city ?? ''}.`}</p>` },
        { title: 'Jam buka', items: [`${(h.openDays ?? '').replace('–', ' – ')}: ${h.openTime ?? ''} – ${h.closeTime ?? ''}`, `${h.closedDay ?? ''}: Tutup`] },
        { title: 'Layanan', items: (content.footerServices ?? services.slice(0, 3).map((s) => s.name)).map((name) => { const s = services.find((x) => x.name === name); return s ? `${s.name} — ${idr(s.priceIdr ?? 0)}` : name; }) },
      ],
      credits: content.credits ?? null,
    },
    timezone: brief.timezone ?? 'Asia/Jakarta',
  };

  // Fase 7A: brief intents -> patterns + resources (never a CDN URL here).
  applyIntentResources(brief, contract, contentPack, warnings);

  return { contract, content: contentPack, warnings };
}
