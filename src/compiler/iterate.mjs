/**
 * iterate.mjs — Fase 12: variant generation + critique-driven revision.
 *
 * Pure functions, no I/O, no browser. The loop runner
 * (scripts/iterate-loop.mjs) calls these, builds each variant with the
 * real compiler, critiques the real render (scripts/critique-render.mjs),
 * and feeds the critique back here for the next round.
 *
 * Honesty boundary: these revisions only ever REORDER sections, switch
 * the scaffold, or adjust the hero handoff/framing — all contract-level
 * moves that keep every gate intact. They cannot fix a palette contrast
 * problem, an overflow, or "the hero does not feel luxurious": those
 * findings are reported as unfixable-by-loop and left for a human (or a
 * vision model outside this repo). See docs/loop-iteration.md.
 */
import { scaffoldFor } from './compile.mjs';

export const SCAFFOLDS = ['monument', 'proof-first', 'narrative'];

/**
 * Section order per scaffold, by section name (Pilot 1's 14 sections
 * since Fase 13: Testimoni + Studi Kasus joined the page).
 * Hero stays first and Footer stays last in every scaffold; the
 * closing CTA band stays the last content section (L1). Orders are
 * written to satisfy the hard constraints in isOrderSafe() below:
 * no adjacent duplicate layoutPattern, jolt section ("Contoh Nyata")
 * inside the middle third (indices 4..9 of 14).
 */
export const SCAFFOLD_ORDERS = {
  // v6 order + Fase 13 trust cluster: hero → proof → why → voices →
  // process → cases → wall → price → 3D → gallery → FAQ → hours → CTA → footer.
  monument: ['Hero', 'Bukti Angka', 'Kenapa ADES', 'Testimoni', 'Cara Kerja', 'Studi Kasus',
    'Dibangun Dengan', 'Layanan & Harga', 'Adegan 3D', 'Contoh Nyata', 'FAQ', 'Jam & Lokasi', 'Siap Pesan?', 'Footer'],
  // Proof is the shape: compact hero, proof strip dominant, price pulled
  // up one slot (behind the process section, so no two card-grids touch).
  'proof-first': ['Hero', 'Bukti Angka', 'Kenapa ADES', 'Testimoni', 'Cara Kerja', 'Layanan & Harga',
    'Studi Kasus', 'Dibangun Dengan', 'Adegan 3D', 'Contoh Nyata', 'FAQ', 'Jam & Lokasi', 'Siap Pesan?', 'Footer'],
  // Story first: process moves to position 2, proof is demoted to 4
  // (M1 warns — honestly: narrative trades early proof for story),
  // gallery stays the middle-third jolt at index 9.
  narrative: ['Hero', 'Cara Kerja', 'Kenapa ADES', 'Testimoni', 'Bukti Angka', 'Studi Kasus',
    'Dibangun Dengan', 'Layanan & Harga', 'Adegan 3D', 'Contoh Nyata', 'FAQ', 'Jam & Lokasi', 'Siap Pesan?', 'Footer'],
};

/** Jolt section name (rhythm.jolt.section) — must stay mid-page. */
export const JOLT_SECTION = 'Contoh Nyata';

/** Order the sections of `contract` by the scaffold template. Unknown
 *  names keep their relative order and land just before the Footer. */
export function orderSectionsFor(sections, scaffold) {
  const template = SCAFFOLD_ORDERS[scaffold] ?? SCAFFOLD_ORDERS.monument;
  const rank = new Map(template.map((name, i) => [name, i]));
  const hero = sections.filter((s) => (s.layoutPattern ?? '') === 'hero');
  const footer = sections.filter((s) => (s.layoutPattern ?? '') === 'single-column' && /footer/i.test(s.name ?? ''));
  const middle = sections.filter((s) => !hero.includes(s) && !footer.includes(s));
  middle.sort((a, b) => {
    const ra = rank.has(a.name) ? rank.get(a.name) : 900 + sections.indexOf(a);
    const rb = rank.has(b.name) ? rank.get(b.name) : 900 + sections.indexOf(b);
    return ra - rb;
  });
  return [...hero, ...middle, ...footer];
}

/**
 * Hard order constraints the loop must never break (mirror of the
 * compiler warnings L1/L8 + the structural validator's adjacent-pattern
 * check + the v2.3 jolt middle-third check — all of which FAIL the
 * build when broken, so a variant that breaks them is rejected anyway;
 * checking here first keeps the log honest about WHY it was skipped).
 */
export function isOrderSafe(sections) {
  if (sections.length === 0) return false;
  if ((sections[0]?.layoutPattern ?? '') !== 'hero') return false;
  const last = sections[sections.length - 1];
  if (!((last?.layoutPattern ?? '') === 'single-column' && /footer/i.test(last?.name ?? ''))) return false;
  const ctaIdx = sections.map((s) => s.layoutPattern).lastIndexOf('cta-band');
  if (ctaIdx >= 0 && ctaIdx !== sections.length - 2) return false;
  for (let i = 1; i < sections.length; i++) {
    if (sections[i].layoutPattern === sections[i - 1].layoutPattern) return false;
  }
  const names = sections.map((s) => s.name);
  const joltIdx = names.indexOf(JOLT_SECTION);
  if (joltIdx >= 0) {
    const lo = Math.floor(names.length / 3);
    const hi = Math.ceil((2 * names.length) / 3) - 1;
    if (joltIdx < lo || joltIdx > hi) return false;
  }
  return true;
}

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

function setPattern(contract, slug, present, source) {
  const patterns = Array.isArray(contract.patterns) ? contract.patterns : [];
  const idx = patterns.findIndex((p) => (p?.pattern ?? p) === slug);
  if (present && idx < 0) patterns.push({ pattern: slug, source });
  if (!present && idx >= 0) patterns.splice(idx, 1);
  contract.patterns = patterns;
}

/**
 * Keep the contract's CURRENT-description fields truthful when the
 * hero shape changes. The compiler renders the wordmark from the
 * PATTERN, not from these strings — so without this, a monument
 * proposal would describe a readable H1 while rendering a wordmark
 * (found by the iteration-1 analysis, 12 Des 2026: the proposed
 * contract's desktopComposition still said "H1 teks TERLIHAT" while
 * the pattern list already carried monument-wordmark-hero). Only the
 * three fields that describe the page as it renders NOW are updated
 * (hero.desktopComposition, hero.mobileComposition, signatureElement);
 * majorDecisions / version / operatorApproval / precommitment are
 * audit history and are left alone. Wording is generic ("kata brand")
 * on purpose: the wordmark word itself comes from content.json, which
 * applyScaffold does not receive.
 */
function describeWordmark(contract, on) {
  const hero = contract.hero ?? {};
  const swap = (text, pattern, replacement, note) => {
    if (typeof text !== 'string') return text;
    if (pattern.test(text)) return text.replace(pattern, replacement);
    return note ? `${text} ${note}` : text;
  };
  if (on) {
    hero.desktopComposition = swap(hero.desktopComposition,
      /^H1 teks TERLIHAT[^;]*;/,
      'Wordmark monument: kata brand outline raksasa memenuhi lebar hero (H1 teks dua baris tetap di DOM tapi visually-hidden);',
      '(Wordmark monument: H1 teks tetap di DOM, visually-hidden; yang terlihat adalah wordmark brand raksasa.)');
    hero.mobileComposition = swap(hero.mobileComposition,
      /H1 dua baris di bawah foto/,
      'wordmark brand di bawah foto',
      '(Hero mobile memakai wordmark brand.)');
    if (typeof contract.signatureElement === 'string') {
      contract.signatureElement = swap(contract.signatureElement,
        /H1 dua baris yang terbaca[^+]*\+/,
        'wordmark brand outline raksasa di hero (H1 teks tetap di DOM, visually-hidden) +',
        '(Signature: wordmark brand raksasa di hero.)');
    }
  } else {
    hero.desktopComposition = swap(hero.desktopComposition,
      /^Wordmark monument:[^;]*;/,
      'H1 teks TERLIHAT (bukan wordmark monument): dua baris di panel ink — baris 1 putih, baris 2 sebagai action;',
      '(Hero memakai H1 teks yang terbaca, bukan wordmark.)');
    hero.mobileComposition = swap(hero.mobileComposition,
      /wordmark brand di bawah foto/,
      'H1 dua baris di bawah foto',
      '(Hero mobile memakai H1 teks dua baris.)');
    if (typeof contract.signatureElement === 'string') {
      contract.signatureElement = swap(contract.signatureElement,
        /wordmark brand outline raksasa di hero \(H1 teks tetap di DOM, visually-hidden\) \+/,
        'H1 dua baris yang terbaca (baris terakhir sebagai action, skala fluid) +',
        '');
    }
  }
  contract.hero = hero;
}

/**
 * Apply a scaffold to a contract (deep clone; the input is untouched).
 * Besides the order, each scaffold adjusts the hero so the SHAPE is
 * different, not just the section sequence:
 * - monument: wordmark hero + marquee handoff (the v4/Senja shape).
 * - proof-first: no wordmark, static-proof handoff (no marquee band),
 *   compact hero rendered by the scaffold CSS.
 * - narrative: no wordmark, static-proof handoff, text-led framing —
 *   the photo becomes a band below the headline (scaffold CSS).
 * A static-proof handoff must not declare a marquee persistentMotion:
 * declaring motion that does not render is a lie in the contract, so
 * the field is deleted for the two non-marquee scaffolds.
 */
export function applyScaffold(baseContract, scaffold) {
  if (!SCAFFOLDS.includes(scaffold)) throw new Error(`unknown scaffold "${scaffold}" (monument | proof-first | narrative)`);
  const contract = clone(baseContract);
  contract.scaffold = scaffold;
  contract.sections = orderSectionsFor(contract.sections ?? [], scaffold);
  const hero = contract.hero ?? {};
  const hadWordmark = (contract.patterns ?? []).some((p) => (p?.pattern ?? p) === 'monument-wordmark-hero');
  if (scaffold === 'monument') {
    setPattern(contract, 'monument-wordmark-hero', true, 'Fase 12: Pangkas Senja');
    if (!hadWordmark) describeWordmark(contract, true);
    hero.handoff = { kind: 'marquee' };
    if (contract.motion && contract.motion.persistentMotion === undefined) {
      contract.motion.persistentMotion = { kind: 'marquee' };
    }
    hero.framing = 'full-bleed-photo';
  } else if (scaffold === 'proof-first') {
    setPattern(contract, 'monument-wordmark-hero', false);
    if (hadWordmark) describeWordmark(contract, false);
    hero.handoff = { kind: 'static-proof' };
    if (contract.motion) delete contract.motion.persistentMotion;
    hero.framing = 'full-bleed-photo';
  } else {
    setPattern(contract, 'monument-wordmark-hero', false);
    if (hadWordmark) describeWordmark(contract, false);
    hero.handoff = { kind: 'static-proof' };
    if (contract.motion) delete contract.motion.persistentMotion;
    hero.framing = 'text-led';
  }
  contract.hero = hero;
  return contract;
}

/**
 * Revision rules: one critique finding -> one contract edit (or a
 * recorded skip). Returns { contract, applied: [], skipped: [] }.
 * Every edit is re-checked with isOrderSafe(); an unsafe edit is
 * skipped, never applied. Findings the loop cannot fix by contract
 * edits (contrast, overflow, taste) are reported as skipped with a
 * human-action reason — they are NOT silently dropped.
 */
export function reviseFromCritique(baseContract, critique) {
  const contract = clone(baseContract);
  const applied = [];
  const skipped = [];
  const findings = Array.isArray(critique?.findings) ? critique.findings : [];
  // NB: contract.sections is REPLACED by move()/scaffold switches, so
  // always re-read it — never capture the array once.
  const secs = () => contract.sections ?? [];
  const idxOf = (name) => secs().findIndex((s) => s.name === name);
  const move = (from, to, label) => {
    const next = secs().slice();
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    if (!isOrderSafe(next)) {
      skipped.push(`${label}: skipped — would break order safety (hero first / CTA last / adjacent patterns / jolt mid-page)`);
      return false;
    }
    contract.sections = next;
    applied.push(label);
    return true;
  };

  for (const f of findings) {
    const cur = scaffoldFor(contract);
    if (f.code === 'hero-cta-below-fold' || f.code === 'hero-too-tall') {
      if (cur !== 'proof-first') {
        const next = applyScaffold(contract, 'proof-first');
        if (isOrderSafe(next.sections)) {
          contract.scaffold = 'proof-first';
          contract.sections = next.sections;
          contract.hero = next.hero;
          contract.patterns = next.patterns;
          contract.motion = next.motion;
          applied.push(`${f.code}: scaffold ${cur} → proof-first (compact hero)`);
        } else skipped.push(`${f.code}: scaffold switch to proof-first skipped — unsafe order`);
      } else {
        skipped.push(`${f.code}: already proof-first (compact hero) — needs a human CSS/hero decision`);
      }
    } else if (f.code === 'proof-late') {
      const i = idxOf('Bukti Angka');
      if (i > 1) move(i, 1, 'proof-late: "Bukti Angka" moved to position 2 (directly below hero)');
      else skipped.push('proof-late: proof already at position 2 — finding is stale');
    } else if (f.code === 'section-too-tall') {
      const i = idxOf(f.section);
      if (i >= 0 && i < secs().length - 3) {
        move(i, i + 1, `section-too-tall: "${f.section}" demoted one slot (was ${f.metric ?? ''})`);
      } else {
        skipped.push(`section-too-tall "${f.section ?? '?'}": cannot demote (near CTA/footer) — needs a human content cut`);
      }
    } else if (f.code === 'repeated-layout') {
      const names = String(f.sections ?? '').split(' + ').map((s) => s.trim()).filter(Boolean);
      const i = names.length > 1 ? idxOf(names[1]) : -1;
      if (i > 0 && i < secs().length - 2) {
        move(i, i + 1, `repeated-layout: "${names[1]}" moved one slot later to break the repeat`);
      } else {
        skipped.push(`repeated-layout (${f.sections ?? '?'}): cannot separate by reorder — needs a layoutPattern change by a human`);
      }
    } else if (f.code === 'whitespace-gap') {
      const i = idxOf(f.after);
      if (i >= 0 && i < secs().length - 3) {
        move(i + 1, i, `whitespace-gap: section after "${f.after}" pulled one slot earlier`);
      } else {
        skipped.push(`whitespace-gap after "${f.after ?? '?'}": cannot reorder around it — needs a human spacing decision`);
      }
    } else if (f.code === 'low-contrast' || f.code === 'overflow-x') {
      skipped.push(`${f.code} (${f.area ?? '?'}): NOT fixable by loop — needs a human palette/CSS decision (see docs/loop-iteration.md)`);
    } else if (f.code === 'column-imbalance') {
      skipped.push(`${f.code} (${f.area ?? '?'}): NOT fixable by loop — one card's content is much longer than its siblings; needs a human content cut or CSS equal-height decision`);
    } else if (f.code === 'unloaded-images') {
      skipped.push(`${f.code}: informational only — below-fold lazy images load on scroll; no contract edit applies`);
    } else if (f.code === 'jolt-out-of-middle-third') {
      const i = idxOf(JOLT_SECTION);
      if (i >= 0) move(i, Math.min(7, secs().length - 5), `jolt-out-of-middle-third: "${JOLT_SECTION}" moved back into the middle third`);
      else skipped.push('jolt-out-of-middle-third: jolt section not found in contract');
    }
    // Unknown codes are ignored deliberately: the loop only acts on
    // findings it understands; anything else stays in the critique log.
  }
  return { contract, applied, skipped };
}

/** Critique penalty: lower is better. A gate failure is not a score —
 *  the runner rejects that variant outright (score Infinity). */
export function scoreCritique(critique) {
  const weights = { critical: 10, major: 3, minor: 1 };
  let score = 0;
  for (const f of critique?.findings ?? []) score += weights[f.severity] ?? 1;
  return score;
}

/** One-line shape fingerprint, for the loop log: scaffold + order. */
export function shapeFingerprint(contract) {
  const names = (contract.sections ?? []).map((s) => s.name).join(' > ');
  return `${scaffoldFor(contract)} :: ${names}`;
}

// ------------------------------------------------------------------
// Fase 12 (koreksi arah 12 Des ~06:43) — stepwise loop: the plan for ONE
// iteration, in the operator's five explicit categories. Pure function:
// diff the base contract against the proposed contract and sort every
// change into DIHAPUS / DIPERTAHANKAN / DITAMBAH / DIEDIT / DIKURANGI.
// Revisions the loop could NOT apply (reviseFromCritique `skipped`)
// land in DITUNDA — they need a human, not a silent drop.
// ------------------------------------------------------------------
// Fase 12 (12 Des 2026) — mode EKSPLORASI. Berbeda dengan mode
// bertahap (analyze --step → MENUNGGU ACC → execute --acc), mode
// eksplorasi menjalankan iterasi BERULANG tanpa ACC per iterasi,
// khusus untuk fase membangun pengalaman / mengeksplorasi bentuk.
// Batasnya eksplisit dan ditegakkan runner (bukan janji):
//   - maks iterasi wajib diisi (1–5), tanpa itu runner menolak jalan;
//   - hanya scaffold yang BELUM dicoba yang jadi kandidat — dari 3
//     scaffold, maksimal 2 bentuk baru per run;
//   - iterasi yang skor kritiknya NAIK vs base (regresi) tetap
//     di-deploy sekali (supaya operator MELIHAT kenapa ia buruk),
//     lalu run BERHENTI;
//   - kandidat yang gagal gate membatalkan iterasi dan menghentikan run.
// Kembali ke mode bertahap: jalankan analyze --step pada kontrak live
// — iterasi berikutnya berhenti di MENUNGGU ACC seperti biasa.
/** Pick the next scaffold to explore: lowest critique score among
 *  gate-passing candidates whose scaffold differs from the current
 *  one; ties break by SCAFFOLDS order. Returns null when there is
 *  nothing new to try. */
export function explorePick(currentScaffold, evaluated) {
  const fresh = (evaluated ?? [])
    .filter((c) => c?.gate?.ok && Number.isFinite(c?.score) && c.scaffold !== currentScaffold);
  if (fresh.length === 0) return null;
  fresh.sort((a, b) => (a.score - b.score) || (SCAFFOLDS.indexOf(a.scaffold) - SCAFFOLDS.indexOf(b.scaffold)));
  return fresh[0];
}

/** Stop conditions for an explore run. Returns { stop, reason } —
 *  reason is null while the run may continue. */
export function exploreStop({ done, max, triedCount, regressionDeployed, noCandidate }) {
  if (done >= max) return { stop: true, reason: `batas maks ${max} iterasi tercapai` };
  if (regressionDeployed) return { stop: true, reason: 'iterasi regresi sudah di-deploy (skor kritik naik) — berhenti agar tidak makin jauh' };
  if (triedCount >= SCAFFOLDS.length) return { stop: true, reason: 'semua scaffold sudah dicoba' };
  if (noCandidate) return { stop: true, reason: 'tidak ada kandidat baru yang lolos gate' };
  return { stop: false, reason: null };
}

/** Structural diff between two contracts (scaffold, patterns, hero, order). */
export function diffContracts(base, proposed) {
  const basePatterns = new Set((base.patterns ?? []).map((p) => p.pattern ?? p));
  const proposedPatterns = new Set((proposed.patterns ?? []).map((p) => p.pattern ?? p));
  const patternsAdded = [...proposedPatterns].filter((p) => !basePatterns.has(p));
  const patternsRemoved = [...basePatterns].filter((p) => !proposedPatterns.has(p));
  const baseOrder = (base.sections ?? []).map((s) => s.name);
  const proposedOrder = (proposed.sections ?? []).map((s) => s.name);
  const sectionMoves = proposedOrder
    .map((name, to) => ({ name, from: baseOrder.indexOf(name), to }))
    .filter((m) => m.from >= 0 && m.from !== m.to);
  return {
    scaffoldChanged: scaffoldFor(base) !== scaffoldFor(proposed),
    fromScaffold: scaffoldFor(base),
    toScaffold: scaffoldFor(proposed),
    patternsAdded,
    patternsRemoved,
    handoffChanged: (base.hero?.handoff?.kind ?? null) !== (proposed.hero?.handoff?.kind ?? null),
    fromHandoff: base.hero?.handoff?.kind ?? null,
    toHandoff: proposed.hero?.handoff?.kind ?? null,
    framingChanged: (base.hero?.framing ?? null) !== (proposed.hero?.framing ?? null),
    fromFraming: base.hero?.framing ?? null,
    toFraming: proposed.hero?.framing ?? null,
    sectionMoves,
    sectionsKeptInPlace: proposedOrder.filter((name, i) => baseOrder[i] === name),
  };
}

/**
 * Sort a proposed iteration into the operator's five categories.
 * `revision` is the reviseFromCritique result ({applied, skipped}).
 * Content (copy, numbers, proof) is never touched by the loop, so it is
 * always listed under DIPERTAHANKAN — explicitly, not by omission.
 */
export function categorizePlan(base, proposed, revision = { applied: [], skipped: [] }) {
  const d = diffContracts(base, proposed);
  const dihapus = [];
  const dipertahankan = [];
  const ditambah = [];
  const diedit = [];
  const dikurangi = [];
  const ditunda = [...(revision.skipped ?? [])];

  for (const p of d.patternsRemoved) dihapus.push(`pola "${p}" (tidak lagi dipakai)`);
  if (d.handoffChanged && d.fromHandoff === 'marquee') dihapus.push('marquee band di bawah hero (handoff jadi static-proof)');
  for (const p of d.patternsAdded) ditambah.push(`pola "${p}"`);
  // A wordmark pattern add/remove IS a hero edit, not just a pattern
  // line: the visible H1 changes shape. Say so in DIEDIT too, so the
  // operator sees the hero change in the category where it belongs.
  if (d.patternsAdded.includes('monument-wordmark-hero')) diedit.push('hero: H1 dua baris yang terbaca → wordmark brand outline raksasa (H1 teks tetap di DOM, visually-hidden)');
  if (d.patternsRemoved.includes('monument-wordmark-hero')) diedit.push('hero: wordmark brand outline raksasa → H1 dua baris yang terbaca');
  if (d.scaffoldChanged) {
    diedit.push(`scaffold "${d.fromScaffold}" → "${d.toScaffold}" (bentuk halaman berubah)`);
    if (d.toScaffold === 'proof-first') dikurangi.push('tinggi hero (hero ringkas: foto 30%, H1 lebih kecil, padding rapat)');
    if (d.toScaffold === 'narrative') dikurangi.push('dominasi foto hero (foto jadi band di bawah headline, bukan panel samping)');
    if (d.toScaffold === 'monument') ditambah.push('wordmark ADES outline raksasa sebagai hero');
  }
  if (d.handoffChanged && d.fromHandoff !== 'marquee') diedit.push(`hero handoff "${d.fromHandoff ?? '—'}" → "${d.toHandoff ?? '—'}"`);
  if (d.framingChanged) diedit.push(`hero framing "${d.fromFraming ?? '—'}" → "${d.toFraming ?? '—'}"`);
  for (const m of d.sectionMoves) diedit.push(`"${m.name}" pindah posisi ${m.from + 1} → ${m.to + 1}`);
  for (const name of d.sectionsKeptInPlace) dipertahankan.push(`section "${name}" (posisi tetap)`);
  dipertahankan.push('semua copy, angka, proof, FAQ, dan harga (loop tidak menyentuh content pack)');
  return { dihapus, dipertahankan, ditambah, diedit, dikurangi, ditunda, diff: d };
}
