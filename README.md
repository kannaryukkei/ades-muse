# ADES-Muse

**ADES-Muse is a single-agent website production system led by one AI Lead Agent.** The Lead guides the operator from project discovery to handover, makes the workflow understandable, and uses evidence to verify the rendered website.

Its operating principle: **one Lead, one project brief, one approved direction, one build**.

## Start here

You do not need to study the full workflow or fill every field yourself. Start the Lead Agent; it will guide the work one decision at a time.

### 1. Set up the local tools

Requirements: Node.js 20+ (Node 24 recommended).

~~~sh
git clone https://github.com/kannaryukkei/ades-muse.git
cd ades-muse
npm ci
npx playwright install chromium
~~~

### 2. Start an ADES-Muse chat

Attach these two files to your AI chat:

- **gpt/ADES-MUSE-GPT.md** — the Lead Agent's operating instructions.
- **PROJECT_BRIEF.md** — copy this template into the target website repository. The Lead will help complete and maintain it.

Then send:

> Start ADES-Muse. Act as my Lead Agent and guide this project from discovery to handover. Read the attached instructions and project brief. Do not dump the whole workflow or ask me to complete the template. Start from the current project state, ask only the next necessary question, and keep the project brief updated as our single source of truth.

If you already have a project brief, attach that instead of the blank template.

### 3. Follow the Lead

The Lead owns the sequence: discovery, brief, reference research, creative direction, build, rendered QA, and handover. It should do work directly whenever its available tools allow. It asks you only for business facts, decisions, approvals, or actions that genuinely require your local environment or authority.

You remain in control of three explicit gates: **brief approval, Visual Contract approval, and release approval**. Spending, credentials, deployment, DNS changes, third-party contact, and public release always need separate, explicit authorization.

## What belongs in this repository

| Component | Purpose |
|---|---|
| Lead Agent workflow | End-to-end operating contract in ADES.md |
| Project brief template | One canonical project-state record in PROJECT_BRIEF.md |
| Chat instructions | Portable Lead Agent prompt in gpt/ADES-MUSE-GPT.md |
| Visual Contract schema | Approved direction and machine-checkable constraints |
| Contract QA | Validates structure, type rules, and computed WCAG contrast |
| Reference inspection | Captures live reference pages, screenshots, and DOM observations |
| Rendered QA | Checks the actual site in Chromium at six viewport widths |

This repository contains the ADES system and neutral test fixtures only. Client websites, portfolio pieces, benchmark deliverables, and project-specific business rules belong in their own project repositories.

## Local commands

Run these only when the Lead asks for local evidence or when you want to verify the tools yourself.

~~~sh
npm test
npm run qa
~~~

These are system smoke tests. They do not evaluate a client website.

For a real project, run the reference inspector from the client project directory:

~~~sh
node /path/to/ades-muse/scripts/reference-inspector.mjs https://reference-one.example https://reference-two.example https://reference-three.example
~~~

Validate the project's Visual Contract and rendered site:

~~~sh
npm run qa:contract -- /path/to/client-project/visual-contract.json
npm run qa:site -- /path/to/client-project
~~~

The reference inspector writes to reference-intelligence/ in the current directory. It distinguishes a successful screenshot write from a usable page: challenge screens (for example, Cloudflare “Just a moment…”) are recorded as blocked and make the command exit non-zero. Rendered QA writes qa/ inside the client project directory. Ask the Lead to give you commands with your actual paths; do not guess paths from these examples.

When local execution is needed, the Lead must inspect the command's actual `--help` output before composing arguments. After a local build, the Lead should guide a short, evidence-based QA handoff: run automated QA, then inspect readable 390px and 1440px viewport screenshots plus keyboard, reduced-motion, and project-specific interaction states. A narrow full-page image alone is not sufficient evidence for fine-detail review.

GitHub Actions is manual-on-demand (workflow_dispatch), so routine commits and pull requests do not consume hosted runner minutes.

## Evidence and quality rules

- **VERIFIED** — directly observed in a live render, browser, or tool run with evidence.
- **USER-PROVIDED** — supplied by the operator or client.
- **INFERRED** — a reasoned conclusion, explicitly labelled.
- **NOT VERIFIED** — not checked or inconclusive; the limitation is stated.

A successful build is not proof that a website is good. A passing automated test is not release approval. Never claim a check passed unless it actually ran. Automated checks can identify measurable defects; creative distinction and emotional impact still require human review.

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
  reference-page-status.mjs
tests/
  qa-creative-contract.test.mjs
  reference-page-status.test.mjs
  fixtures/
    valid-visual-contract.json
    invalid-visual-contract.json
    qa-site/index.html
.github/workflows/ades-quality.yml
~~~
