# BriefReady AI — Project Brief Intelligence Platform

**Tagline:** *From Vague Requests to Clear Project Plans.*

BriefReady AI is a local-first web application that transforms unstructured client project requests (emails, chat messages, or discovery notes) into structured, evidence-backed, editable project briefs. It separates **Confirmed** requirements from **Unclear** wording and **Missing** scope decisions without fabricating dates, budgets, payment gateways, or responsibilities.

---

## Problem Statement

Software agencies, product managers, and freelance engineers frequently receive vague, unstructured client inquiries (e.g., *"Build a modern e-commerce website with product listings, a shopping cart and a contact form. The website should be simple and delivered ASAP."*). Turning those messages into actionable project plans often introduces silent assumptions—leading to scope creep, missed expectations, and inaccurate estimates.

BriefReady AI solves this by enforcing **evidence-backed extraction**: every confirmed or unclear claim must map verbatim to a character-offset quotation in the source text, while missing decisions remain explicitly marked `To be confirmed`.

---

## Architecture

- **Frontend UI (`src/components/`)**:
  - `LandingPage.tsx`: Hero, live interactive deterministic preview, core capabilities, four-stage workflow, and privacy overview.
  - `SourceEvidencePanel.tsx`: Editable client request textarea, sample selector, untrusted-input sanitization notices, and interactive color-coded **Source Evidence Highlighter** (Green = Confirmed, Amber = Unclear, Red = Conflict/Missing).
  - `IntelligencePanel.tsx`: Real-time analytics bar, `Confirmed` / `Unclear` / `Missing` / `Conflicts` / `Clarify` tabs, dual-quote conflict inspection, and the **Interactive Clarification Loop** with mandatory human verification.
  - `BriefOutputsPanel.tsx`: 12-section inline-editable brief distinguishing client-confirmed evidence from human-edited sections and unresolved `To be confirmed` fields; transparent rule-based **Readiness Score** breakdown with configurable weights; **Deliverables Checklist** separating confirmed deliverables from suggested milestones; and **Smart Client Questionnaire** with client-ready email generation.
  - `ProjectHistoryModal.tsx`: LocalStorage project management (create, rename, duplicate, delete), chronological version history with per-version change diffs, and permanent local data purge.
  - `PrintableBrief.tsx`: Dedicated print-optimized layout for browser PDF export.

- **Deterministic NLP & Validation Engine (`src/engine/`)**:
  - `sanitizer.ts`: Strips unsafe HTML/scripts and neutralizes prompt-injection patterns so pasted requests are treated strictly as untrusted data.
  - `evidence.ts`: Builds and verifies exact `startOffset`/`endOffset` substrings (`sourceText.slice(start, end) === quote`). Rejects or flags unsupported quotations for human review and strips evidence from `Missing` items.
  - `analyzer.ts`: Extracts objectives, target audience, deliverables, features, dates, budgets, responsibilities, technical constraints, and acceptance criteria across the original request and human-verified clarifications.
  - `ambiguity.ts`: Flags subjective terms (`modern`, `simple`, `ASAP`, `user-friendly`, `affordable`, `professional`, `scalable`, `quickly`, `attractive`, etc.), explains why clarification is needed, and attaches targeted questions.
  - `conflicts.ts`: Detects contradicting deadlines, durations, offline-vs-cloud architecture, auth-vs-no-login, third-party integration policies, and platform exclusivity conflicts with dual verified quotes.
  - `scopeGaps.ts`: Project-type detection (`ecommerce`, `saas_web_app`, `marketing_website`, `mobile_app`, `internal_tool`, `api_integration`, `general`) with project-type-aware gap rules.
  - `scoring.ts`: Transparent weighted completeness calculator (`Confirmed` = full category weight; `Unclear` or `Missing` = 0 until clarified).
  - `aiAdapter.ts`: Extensible `RequirementProviderAdapter` interface defaulting to `DeterministicProviderAdapter` (zero API keys, zero network calls), with an opt-in `OptionalAIProviderAdapter` guarded by `enforceEvidenceIntegrity`.
  - `storage.ts`: LocalStorage persistence, version diffing, clipboard helper, Markdown exporter, and plain-text exporter.

---

## Installation & Local Development

### Prerequisites
- Node.js 18+ and npm

### Commands
```bash
# 1. Install dependencies
npm install

# 2. Start development server (port 3000)
npm run dev

# 3. Run typecheck / lint
npm run lint

# 4. Run automated test suite
npm test

# 5. Build production bundle
npm run build
```

---

## Deployment Instructions

BriefReady AI compiles to a static single-page application in `dist/` with no mandatory backend or environment secrets:
1. Run `npm run build`.
2. Deploy the contents of `dist/` to any static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages, or Cloud Run static container).

---

## Extraction Methodology & Known Limitations

- **Deterministic Pattern & Clause Extraction**: Uses domain-grounded regular expressions, lexicon-based ambiguity rules, and project-type-aware scope gap checks.
- **Zero-Fabrication Rule**: If a budget, deadline, payment provider, or responsibility is not explicitly stated, it is classified as `Missing` and marked `To be confirmed`.
- **Known Limitations**:
  - Highly idiomatic or implicit requirements that avoid standard phrasing may require manual clarification logging or editing inside the brief.
  - Deterministic matching is currently tuned for English-language client requests.
  - The Readiness Score is a rule-based completeness metric, not an estimate of project success probability or AI confidence.

---

## Testing Instructions

Automated tests are written with Vitest and jsdom in `src/engine/__tests__/briefready.test.ts` covering:
- Empty input handling
- Complete project requests (100% readiness verification)
- Mandatory e-commerce demo request verification
- Ambiguity detection
- Contradictory requirements (dual-quote verification)
- Unsupported evidence rejection / human review flagging
- Long input (>10,000 chars) & HTML/script sanitization
- Preservation of user-edited brief sections
- Clarification loop human verification gating
- Weighted readiness score calculations
- LocalStorage persistence & purge
- Clipboard copy behavior

Run all tests with:
```bash
npm test
```

---

## Privacy & Security

- **100% Local-First Execution**: All extraction, classification, scoring, and project storage run locally in the browser using `localStorage`.
- **No Automatic External Transmission**: Client text is never sent to external APIs or third-party LLMs automatically.
- **Untrusted Input Handling**: Pasted text is sanitized, escaped, and rendered as plain text (never `dangerouslySetInnerHTML`).
- **Full Data Control**: Users can delete individual projects or permanently wipe all stored local data via **Local Privacy → Clear All Local Project Data**.

---

## Future Roadmap

- Multi-language request parsing (Spanish, French, German).
- Side-by-side inline word-level diff viewer between project versions.
- Optional user-configured local/private LLM adapter with the same strict offset verification guard.
- Direct `.docx` export alongside Markdown, plain text, and print PDF.

---

## Libraries, Templates & AI Assistance Disclosure

- **Core Libraries**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Motion (`motion/react`), Vitest, jsdom.
- **External Services**: None required for core functionality.
- **AI Assistance**: Built with AI-assisted software engineering tooling for architecture scaffolding, deterministic rule authoring, UI implementation, and test generation; all logic is verified by automated tests and deterministic rules.

---

## Team Contribution Template

| Team Member | Role | Primary Modules & Contributions |
| :--- | :--- | :--- |
| _Member 1_ | _Architecture & NLP Engine_ | _Requirement extraction, ambiguity & conflict rules_ |
| _Member 2_ | _Frontend & UX Design_ | _Landing page, three-panel workspace, dark/light theme_ |
| _Member 3_ | _QA & Documentation_ | _Automated test suite, edge-case validation, README_ |
