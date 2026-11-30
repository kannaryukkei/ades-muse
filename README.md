# ADES-Muse

**ADES-Muse is a lightweight, single-agent system for producing distinctive, truthful, functional websites and verifying what the rendered result actually proves.**

Its operating principle is simple: **one AI, one approved brief, one direction, one build**. A machine-checkable Visual Contract connects the approved direction to implementation; browser-based QA checks the rendered site rather than trusting source code or claims.

## What belongs in this repository

This repository contains the ADES system only:

- The operator workflow and project brief template.
- The chat-ready ADES-Muse prompt.
- The Visual Contract schema and executable validator.
- Browser tooling for live reference inspection and rendered website QA.
- Small synthetic fixtures used only to test the tooling.

It does **not** contain client websites, portfolio pieces, benchmark deliverables, demo reports, or project-specific business rules. A fixture under tests/fixtures/ is test input, not a design template or client deliverable.

## The system

| Component | Purpose | Location |
|---|---|---|
| Operator workflow | Seven steps from brief to handover | ADES.md |
| Project brief | Single project source of truth | PROJECT_BRIEF.md |
| Chat prompt | Portable instructions for a chat-based AI | gpt/ADES-MUSE-GPT.md |
| Visual Contract | Approved design direction and machine-checkable constraints | schemas/visual-contract.schema.json |
| Contract QA | Validates direction structure, type rules, and computed WCAG contrast | scripts/qa-creative-contract.mjs |
| Reference inspection | Captures live reference pages, screenshots, and DOM observations | scripts/reference-inspector.mjs |
| Rendered QA | Checks the actual site in Chromium at six viewport widths | scripts/qa-site.mjs |

The default workflow has one builder and one direction. Divergent concepts, backend stack spikes, or external specialist review are optional tracks only when the brief justifies them.

## Quick start

Requirements: Node.js 20+ (Node 24 recommended).

~~~sh
git clone https://github.com/kannaryukkei/ades-muse.git
cd ades-muse
npm ci
npx playwright install chromium
~~~

1. Copy PROJECT_BRIEF.md into the website project's repository, fill it with sourced facts, and obtain operator approval.
2. Inspect at least three relevant live references:

   ~~~sh
   npm run refs -- https://reference-one.example https://reference-two.example https://reference-three.example
   ~~~

3. Write the project's visual-contract.json from the approved brief and inspected evidence. Obtain operator approval before building.
4. Validate that contract and render-QA the actual website repository:

   ~~~sh
   npm run qa:contract -- ../website-project/visual-contract.json
   npm run qa:site -- ../website-project
   ~~~

5. Correct only evidenced defects, take one fresh-context critique pass, and obtain the operator's release decision.

The reference inspector writes to reference-intelligence/ in the current working directory. Rendered QA writes qa/ inside the site directory passed to it. These are generated project evidence, not ADES source files.

## Local system smoke test

~~~sh
npm test
npm run qa
~~~

npm test checks the contract validator against valid and deliberately invalid fixtures. npm run qa runs the browser QA tool against a neutral synthetic fixture so maintainers can check the tool itself. It does **not** evaluate a client website; use qa:site with the actual website directory for that.

GitHub Actions is manual-on-demand (workflow_dispatch) so routine commits and pull requests do not consume hosted runner minutes.

## Evidence rules

- **VERIFIED** — observed in a live render, browser, or tool run with evidence.
- **USER-PROVIDED** — supplied by the operator or client.
- **INFERRED** — a reasoned conclusion, explicitly labelled.
- **NOT VERIFIED** — not checked or inconclusive; the limitation is stated.

A successful build is not proof that a website is good. A passing automated test is not a release approval. Never claim rendered QA passed without a real render, and never treat an unavailable check as a pass.

## Approvals and limits

The operator approves the brief, the Visual Contract, and the release as separate decisions. Spending, credentials, deployment, DNS changes, third-party contact, and public release always require explicit, scoped authorization.

ADES-Muse does not provide an automated taste judge. Automated checks can identify measurable defects; creative distinction and emotional impact still require a human to review the render.

## Repository map

~~~text
README.md
ADES.md
PROJECT_BRIEF.md
gpt/ADES-MUSE-GPT.md
schemas/visual-contract.schema.json
scripts/
  qa-creative-contract.mjs
  qa-site.mjs
  reference-inspector.mjs
tests/
  qa-creative-contract.test.mjs
  fixtures/
    valid-visual-contract.json
    invalid-visual-contract.json
    qa-site/index.html
.github/workflows/ades-quality.yml
~~~

No client project or finished website is stored here.
