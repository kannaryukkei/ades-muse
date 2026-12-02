# The sellable bar (v1, draft for owner approval)

A website is **sellable** when a stranger would trust it with money. Technical checks (contrast, overflow, forms) are necessary but not sufficient — a site can pass all of them and still be unsellable. This document is the bar every ADES-Muse build must clear before release. It replaces "the demo scored 8.21" as the standard: 8.21 was measured against other AI builds, not against a paying customer.

## The five checks (all five must pass)

**1. The 5-second test.** Show the render to a stranger for 5 seconds, then hide it. They must be able to say (a) what the business sells, and (b) what to do next. If they can only answer (a), the hero has failed.

**2. The task test.** Give 3–5 strangers the primary task from the brief (find a price, book a service, check hours) and watch them do it unaided. At least 4 out of 5 must succeed, and none may get stuck on a contradiction (the hero says one thing, the form says another).

**3. Trust.** Every commercial fact is true and sourced. Real photos with recorded rights — or original illustration labelled as illustration. No invented testimonials, ratings, phone numbers, pickup windows, tax claims, or scarcity claims. No demo strip on a real site.

**4. Specificity.** The site feels like *this* business, not a template that would work for any business in the category. Test: swap the business name for a competitor's — if nothing else on the page would need to change, it is not specific.

**5. The owner verdict (binding).** The owner looks at the render and scores it out of 10 against one question: "would I show this to a paying client?" **Release requires 7 or higher.** No other score can overrule this.

## The cap rule

The system's weighted rubric score is **capped at the owner verdict + 1**. If the owner scores a build 3/10, the system may not report more than 4/10 for it — however clean the technical checks are. This is the rule that stops a technically perfect, commercially dead site from scoring 8.21 again. The gap between the rubric and the verdict is itself a finding: it means the rubric is measuring hygiene, not selling.

## The 5/10 lesson (Pangkas Senja, 2026-12-02)

Pangkas Senja passed every v2.2 gate — contract 260/260, commercial 13/13, form 5/5, contrast 92/92, axe 0, zero overflow, blocked-external clean — and the owner scored it **5/10** against Arunika Barbershop's 8/10: "AI slop", no aspect won (verdict #11, `data/verdicts.md`). The gates measured absence of defects; the owner measured presence of quality — hero punch, section rhythm, typography, micro-interaction — and the build had none of it in the render. Following the system faithfully produced slop, which means the system itself was the slacking, not just the execution.

The bar now includes the **v2.3 presence-of-quality gates**: the contract must declare benefit-led H1 lines with a highlight and a live status, an action colour distinct from the accent, a handoff below the hero, kickers and subs on every section, a three-gear type system, honest proof (named people, captioned gallery, FAQ, process section), a micro-interaction budget counted from the CSS, and a jolt in the middle of the page — and the render QA must measure each of those in the render, not take them on trust. A green v2.3 suite is necessary, not sufficient: the cap rule below still applies, the owner verdict is still binding, and a build that passes all 322 contract checks can still be refused at release.

## What "done" means

A build is done when: the five checks are recorded with evidence (who was tested, what they said, what the owner scored), the contract QA and rendered QA pass — including the v2.3 presence-of-quality gates where the contract is v2.3 — and the owner verdict is 7 or higher. Anything less is a draft, and the handover packet says so.
