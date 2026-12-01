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

## What "done" means

A build is done when: the five checks are recorded with evidence (who was tested, what they said, what the owner scored), the contract QA and rendered QA pass, and the owner verdict is 7 or higher. Anything less is a draft, and the handover packet says so.
