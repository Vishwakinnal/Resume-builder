# Resume Shapeshifter — Phase-Wise Implementation Plan

> **Based on:** [architecture.md](./architecture.md) · [Problem-Statement.md](../Problem-Statement.md)  
> **Edge cases (per phase):** [edge-case.md](./edge-case.md)  
> **LLM provider:** [Groq](https://groq.com/) (see [architecture §7.5](./architecture.md#75-groq-provider-integration))  
> **Strategy:** Working vertical slice first; mock → real LLM (Groq) → PDF → guardrails → polish.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Phase 0 — Project Foundation](#phase-0--project-foundation)
3. [Phase 1 — Static Prototype](#phase-1--static-prototype)
4. [Phase 2 — LLM Integration](#phase-2--llm-integration)
5. [Phase 3 — PDF Export](#phase-3--pdf-export)
6. [Phase 4 — Guardrails & Validation](#phase-4--guardrails--validation)
7. [Phase 5 — Polish & Demo Readiness](#phase-5--polish--demo-readiness)
8. [Cross-Phase Dependencies](#8-cross-phase-dependencies)
9. [Milestone Checklist](#9-milestone-checklist)
10. [Post-MVP Backlog](#10-post-mvp-backlog)

---

## 1. Overview

### 1.1 Phase Summary

| Phase | Name | Duration (est.) | Outcome |
|-------|------|-----------------|---------|
| **0** | Project foundation | 0.5–1 day | Runnable Next.js app, schemas, env, folder layout |
| **1** | Static prototype | 2–3 days | Full UI flow with mock `TailoringRun` data |
| **2** | LLM integration (Groq) | 4–6 days | Real parse, score, gap, tailor via Groq API |
| **3** | PDF export | 2–3 days | Tailored + comparison PDF downloads |
| **4** | Guardrails & validation | 2–3 days | Claim checker, export gates, schema hardening |
| **5** | Polish & demo | 2–3 days | Portfolio-ready demo with real JD + resume |

**Total MVP estimate:** ~2–3 weeks (solo developer, part-time adjust accordingly).

### 1.2 Guiding Principles

From [architecture.md §2](./architecture.md):

- Ship one end-to-end path before adding features.
- Every boundary uses **Zod-validated JSON**.
- Business logic lives in `lib/`; UI in `components/`; prompts in `prompts/`.
- `TailoringRun` is the **aggregate root** for all pipeline state.

### 1.3 Success Criteria (MVP)

The MVP is complete when a user can ([Problem Statement §12](../Problem-Statement.md)):

1. Paste a resume and a real job description.
2. Analyze and see original match score + JD requirements + gaps.
3. Generate a tailored resume with explained bullet changes.
4. See tailored match score (before vs after).
5. Export a **side-by-side comparison PDF** with disclaimer and gap summary.

---

## Phase 0 — Project Foundation

**Goal:** Establish repo structure, tooling, and shared types so later phases do not rework foundations.

**Architecture refs:** [§15.1 Repository layout](./architecture.md#151-recommended-repository-layout), [§5 Domain model](./architecture.md#5-core-domain-model), [§13 Config](./architecture.md#131-configuration)

### 0.1 Tasks

| # | Task | Output |
|---|------|--------|
| 0.1 | Initialize Next.js 14+ (App Router), TypeScript, Tailwind, ESLint | `package.json`, `tsconfig.json` |
| 0.2 | Add Shadcn UI (Button, Card, Textarea, Tabs, Badge, Skeleton, Alert) | `components/ui/*` |
| 0.3 | Create `.env.example` with `GROQ_API_KEY`, `LLM_MODEL`, `GROQ_BASE_URL`, limits | Documented env contract ([§7.5](./architecture.md#75-groq-provider-integration)) |
| 0.4 | Implement `lib/schemas.ts` — Zod schemas for all domain types | `ResumeProfile`, `JobDescriptionProfile`, `MatchScore`, `TailoredResume`, `GapAnalysis`, `TailoringRun` |
| 0.5 | Add `lib/types.ts` — inferred TypeScript types from Zod | Shared types for app + API |
| 0.6 | Create empty service stubs | `lib/orchestrator.ts`, `lib/scoring.ts`, `lib/guardrails.ts`, `lib/pdf.ts`, `lib/llm.ts` |
| 0.7 | Create `lib/run-store.ts` — in-memory Map keyed by `runId` (MVP storage) | `createRun`, `getRun`, `updateRun` |
| 0.8 | Add `public/samples/` placeholders | `resume-sample.txt`, `jd-sample.txt` (fill in Phase 5) |
| 0.9 | Root layout: Header, DisclaimerBanner shell | `app/layout.tsx` |

### 0.2 Directory Scaffold

```
app/
  page.tsx                    # landing
  build/page.tsx              # (stub)
  runs/[id]/page.tsx          # (stub)
  runs/[id]/review/page.tsx   # (stub)
  runs/[id]/export/page.tsx   # (stub)
  api/                        # (empty until Phase 1–2)
components/
  layout/Header.tsx
  layout/DisclaimerBanner.tsx
lib/
  schemas.ts
  types.ts
  run-store.ts
  orchestrator.ts
  scoring.ts
  guardrails.ts
  pdf.ts
  llm.ts
prompts/                      # (empty until Phase 2)
templates/                    # (empty until Phase 3)
```

### 0.3 Acceptance Criteria

- [ ] `npm run dev` starts without errors.
- [ ] All Zod schemas parse valid fixture JSON (write minimal unit test or script).
- [ ] `.env.local` documented; `GROQ_API_KEY` never referenced from client components.

### 0.4 Dependencies

None (greenfield).

---

## Phase 1 — Static Prototype

**Goal:** Complete UI/UX flow with **mock data** — no LLM, no PDF generation. Validates routes, components, and `TailoringRun` shape.

**Architecture refs:** [§10 Frontend](./architecture.md#10-frontend-architecture), [§9 API (stubs)](./architecture.md#9-api-design)

### 1.1 Tasks

#### 1.1.1 Mock data layer

| # | Task | File(s) |
|---|------|---------|
| 1.1 | Create `lib/mocks/tailoring-run.mock.ts` — full `TailoringRun` with realistic data | Includes original/tailored scores, gaps, bullet changes |
| 1.2 | `POST /api/runs` — accept `{ resumeText, jdText }`, return mock run with new `runId` | `app/api/runs/route.ts` |
| 1.3 | `GET /api/runs/[id]` — return stored mock or static fixture | `app/api/runs/[id]/route.ts` |
| 1.4 | `POST /api/runs/[id]/tailor` — attach mock `tailoredResume` + `tailoredMatchScore` | `app/api/runs/[id]/tailor/route.ts` |

#### 1.1.2 Frontend screens

| # | Task | Route | Component(s) |
|---|------|-------|----------------|
| 1.5 | Landing page — value prop, CTA | `/` | `app/page.tsx` |
| 1.6 | Input page — resume textarea + JD textarea, Analyze button | `/build` | `ResumeInput`, `JDInput` |
| 1.7 | Analysis results — JD summary, requirements, original score, gaps | `/runs/[id]` | `ScoreCard`, `GapAnalysis`, `JDRequirements` |
| 1.8 | “Generate tailored resume” → navigate to review | `/runs/[id]` | Button → `POST tailor` → redirect |
| 1.9 | Side-by-side review — original vs tailored bullets | `/runs/[id]/review` | `SideBySideDiff`, `BulletChangeCard` |
| 1.10 | Export page — stub buttons (alert: “PDF in Phase 3”) | `/runs/[id]/export` | `PDFExportButton` (disabled/mock) |

#### 1.1.3 UX (static)

| # | Task |
|---|------|
| 1.11 | Loading skeletons on analyze (fake 1.5s delay) |
| 1.12 | Show confidence badges (`high` / `medium` / `low`) on mock bullets |
| 1.13 | DisclaimerBanner on build + review pages |

### 1.2 User Flow (Phase 1)

```mermaid
flowchart LR
  A[Landing /] --> B[Build /build]
  B -->|POST /api/runs mock| C[Analysis /runs/id]
  C -->|POST tailor mock| D[Review /runs/id/review]
  D --> E[Export /runs/id/export stub]
```

### 1.3 Acceptance Criteria

- [ ] User can paste resume + JD and land on analysis page with mock score and gaps.
- [ ] User can trigger tailor and see side-by-side bullets with `changeReason` and keywords.
- [ ] All displayed data conforms to Zod schemas (validate mock on load).
- [ ] Navigation works: build → analysis → review → export.
- [ ] No Groq API calls; no `GROQ_API_KEY` required for demo UI.

### 1.4 Testing (Phase 1)

- Manual walkthrough of full flow.
- Optional: snapshot test for mock `TailoringRun` schema validation.

### 1.5 Exit Deliverable

**Demo-able UI** that product stakeholders can click through with realistic fake data.

---

## Phase 2 — LLM Integration (Groq)

**Goal:** Replace mocks with real parsing, scoring, gap analysis, and tailoring via orchestrated **Groq** LLM calls.

**Architecture refs:** [§6 Services](./architecture.md#6-service-layer-design), [§7 LLM pipeline](./architecture.md#7-llm-pipeline--prompting), [§7.5 Groq](./architecture.md#75-groq-provider-integration), [§6.2 Match engine](./architecture.md#62-match-engine-internals)

**Prerequisites:** Groq API key from [console.groq.com](https://console.groq.com/keys); add to `.env.local` as `GROQ_API_KEY`.

### 2.1 Tasks

#### 2.1.1 LLM infrastructure (Groq)

| # | Task | File(s) |
|---|------|---------|
| 2.0 | Install `groq-sdk`; extend `lib/config.ts` with `groqApiKey`, `groqBaseUrl`, default `llama-3.3-70b-versatile` | `package.json`, `lib/config.ts` |
| 2.1 | `lib/llm.ts` — Groq client + `callStructuredPrompt({ system, user, schema })` using `response_format: { type: "json_object" }` | Retry once on invalid JSON; map 429 → `RATE_LIMIT` |
| 2.2 | Repair prompt helper for schema failures | `lib/llm-repair.ts` or inline |
| 2.3 | Token/truncation helper — max chars for resume/JD with user-visible warning (Groq context limits) | `lib/truncate.ts` |

#### 2.1.2 Prompts (one file per prompt)

| # | Prompt | File | Output schema |
|---|--------|------|---------------|
| 2.4 | JD extraction | `prompts/jd-extraction.ts` | `JobDescriptionProfile` |
| 2.5 | Resume parse cleanup | `prompts/resume-parser.ts` | `ResumeProfile` |
| 2.6 | Match scoring | `prompts/match-scoring.ts` | `MatchScore` (LLM sub-scores + explanation) |
| 2.7 | Gap analysis | `prompts/gap-analysis.ts` | `GapAnalysis` |
| 2.8 | Bullet rewriter | `prompts/bullet-rewriter.ts` | `BulletChange[]` per experience entry |
| 2.9 | Final assembly | `prompts/final-assembly.ts` | `tailoredSummary`, `tailoredSkills` |

Each prompt module exports: `systemPrompt`, `buildUserPrompt(input)`, `responseSchema`, `version`.

#### 2.1.3 Services

| # | Task | File(s) |
|---|------|---------|
| 2.10 | `JDParserService` — LLM JD extraction | `lib/services/jd-parser.ts` |
| 2.11 | `ResumeParserService` — text only first; LLM structure | `lib/services/resume-parser.ts` |
| 2.12 | `MatchEngine` — deterministic skill coverage + LLM merge | `lib/scoring.ts` |
| 2.13 | `GapEngine` — gap prompt invocation | `lib/services/gap-engine.ts` |
| 2.14 | `TailoringEngine` — batch bullets per experience (concurrency 3) | `lib/services/tailoring-engine.ts` |
| 2.15 | `Orchestrator` — `startRun`, `tailorRun` pipelines | `lib/orchestrator.ts` |

#### 2.1.4 Orchestrator pipeline

**`startRun(resumeText, jdText)`:**

1. Parse resume → `ResumeProfile`
2. Parse JD → `JobDescriptionProfile`
3. Score original → `originalMatchScore`
4. Analyze gaps → `gapAnalysis`
5. Persist `TailoringRun` with `status: "analyzed"`

**`tailorRun(runId)`:**

1. Load run
2. Tailor bullets + summary + skills → `tailoredResume`
3. Build synthetic resume profile from tailored content for scoring
4. Score tailored → `tailoredMatchScore`
5. Update `status: "tailored"`

#### 2.1.5 API wiring

| # | Task |
|---|------|
| 2.16 | Replace mock in `POST /api/runs` with `orchestrator.startRun` |
| 2.17 | Replace mock in `POST /api/runs/[id]/tailor` with `orchestrator.tailorRun` |
| 2.18 | Add `POST /api/parse/resume` and `POST /api/parse/jd` (optional pre-parse on build page) |
| 2.19 | Standardize error responses per [§9.3](./architecture.md#93-error-contract) |

#### 2.1.6 Frontend updates

| # | Task |
|---|------|
| 2.20 | Real loading states with step labels: Parsing → Scoring → Gaps / Tailoring |
| 2.21 | Error Alert on API failure with retry |
| 2.22 | Display sub-scores on `ScoreCard` (skill, responsibility, keyword, seniority) |
| 2.23 | “Load sample” buttons on `/build` reading `public/samples/*` |

#### 2.1.7 Document parsing (stretch within Phase 2)

| # | Task | Priority |
|---|------|----------|
| 2.24 | PDF upload: `pdf-parse` → raw text → resume parser | P1 if time |
| 2.25 | DOCX upload: `mammoth` → text → resume parser | P2 |
| 2.26 | Parse quality warning in UI when `rawText` fallback used | P1 |

### 2.2 Implementation Order (recommended)

```
Day 0: groq-sdk + .env.local (GROQ_API_KEY) + smoke test one json_object completion
Day 1: lib/llm.ts (Groq) + jd-extraction + resume-parser + schemas validation
Day 2: match-scoring + scoring.ts deterministic layer
Day 3: gap-analysis + POST /api/runs orchestration
Day 4: bullet-rewriter (single role) → batch all roles (concurrency 3 for Groq RPM)
Day 5: final-assembly + tailor endpoint + UI loading/errors (429 messaging)
Day 6: PDF/DOCX parsing (optional) + samples + manual QA
```

### 2.3 Acceptance Criteria

- [ ] Pasted plain-text resume + real JD produce valid structured JSON (no manual fix).
- [ ] Original match score displays with explanation and sub-scores.
- [ ] Gap analysis lists ≥3 actionable gaps for a typical mismatch resume.
- [ ] Tailored bullets include `changeReason`, `keywordsAddressed`, `confidence`.
- [ ] Tailored match score ≥ original score for demo resume (not required algorithmically, but expected for demo case).
- [ ] Failed LLM JSON triggers retry; second failure shows user-friendly error.
- [ ] Groq 429 returns `RATE_LIMIT` with retry guidance.
- [ ] `TailoringRun.metadata.promptVersions` and `metadata.llmModel` (Groq model id) populated.

### 2.4 Testing (Phase 2)

| Test | Scope |
|------|-------|
| Unit | `scoring.ts` deterministic weights with fixed inputs |
| Contract | Golden JD + resume text → validate each prompt output against Zod |
| Integration | `POST /api/runs` with mocked `lib/llm` in test env (no live Groq in CI) |
| Manual | Run against 2–3 real job postings |

### 2.5 Exit Deliverable

**Fully functional intelligence pipeline** powered by Groq — analyze and tailor without PDF export.

---

## Phase 3 — PDF Export

**Goal:** Generate **tailored resume PDF** and **side-by-side comparison PDF** (primary proof artifact).

**Architecture refs:** [§11 PDF generation](./architecture.md#11-pdf-generation)

### 3.1 Tasks

#### 3.1.1 PDF stack decision

Pick one (document in `docs/adr/pdf-renderer.md` optional):

| Option | Action |
|--------|--------|
| **Playwright** (recommended in architecture) | `lib/pdf.ts` renders HTML templates → PDF buffer |
| **React PDF** | `@react-pdf/renderer` documents in `templates/` |

#### 3.1.2 Templates

| # | Task | File(s) |
|---|------|---------|
| 3.1 | `lib/pdf-models.ts` — `TailoredPdfModel`, `ComparisonPdfModel` mappers from `TailoringRun` | No business logic in templates |
| 3.2 | `templates/tailored-resume.html` — single-column ATS layout | Contact, summary, skills, experience |
| 3.3 | `templates/comparison-report.html` — two-column diff layout | Header, scores, JD summary, bullets, gaps, disclaimer |
| 3.4 | CSS for highlighted changed bullets | `.changed`, `.unchanged` classes |

#### 3.1.3 PDF service

| # | Task |
|---|------|
| 3.5 | `PDFService.generateTailoredPdf(run)` → `Buffer` |
| 3.6 | `PDFService.generateComparisonPdf(run)` → `Buffer` |
| 3.7 | Sanitize all user-derived text before HTML embed (XSS) |

#### 3.1.4 API & UI

| # | Task |
|---|------|
| 3.8 | `POST /api/runs/[id]/export` — body `{ type: "tailored" \| "comparison" }`, stream `application/pdf` |
| 3.9 | Enable `PDFExportButton` on export page — two download buttons |
| 3.10 | Optional: download from review page |
| 3.11 | Update `TailoringRun.status` to `"exported"` on success |

### 3.2 Comparison PDF Required Sections

Per [architecture §11.1](./architecture.md#111-outputs) and [Problem Statement §7.8](../Problem-Statement.md):

- [ ] Header: job title + company
- [ ] Original score vs tailored score
- [ ] JD requirements / keywords summary
- [ ] Two columns: original bullets | tailored bullets
- [ ] Visual highlight on changed bullets
- [ ] Gap analysis summary
- [ ] Truthfulness disclaimer footer

### 3.3 Acceptance Criteria

- [ ] Both PDFs download from `/runs/[id]/export`.
- [ ] Comparison PDF is readable and portfolio-presentable.
- [ ] PDF generation completes in &lt;15s for typical run.
- [ ] Export fails gracefully if run not in `tailored` status.

### 3.4 Testing (Phase 3)

- Manual: open PDFs, verify layout and content match UI.
- Optional: Playwright E2E — click export → file downloaded.

### 3.5 Exit Deliverable

**End-to-end MVP path:** paste → analyze → tailor → export comparison PDF.

---

## Phase 4 — Guardrails & Validation

**Goal:** Prevent fabricated content from reaching export; harden JSON and scoring honesty.

**Architecture refs:** [§8 Truthfulness & guardrails](./architecture.md#8-truthfulness--guardrails), [§16 Risks](./architecture.md#16-risks-edge-cases--mitigations)

### 4.1 Tasks

#### 4.1.1 Claim checker

| # | Check | File |
|---|-------|------|
| 4.1 | New entities — companies/schools not in original resume | `lib/guardrails.ts` |
| 4.2 | New tools — technologies not in skills/experience/bullets | |
| 4.3 | Metrics — numbers in tailored not found in original bullet | |
| 4.4 | Seniority inflation — flag leadership terms | |

| # | Task |
|---|------|
| 4.5 | Run `validateTailoredResume(resume, tailored)` after tailoring in orchestrator |
| 4.6 | Set `riskFlag` + `requiresUserConfirmation: true` on failing bullets |
| 4.7 | Block `POST /api/runs/[id]/export` with `GUARDRAIL_BLOCKED` if unconfirmed high-risk items |

#### 4.1.2 User confirmation UX

| # | Task |
|---|------|
| 4.8 | Risk badge + explanation on `BulletChangeCard` |
| 4.9 | Checkbox: “I have reviewed and confirm all tailored content is truthful” |
| 4.10 | Export buttons disabled until confirmed when any `requiresUserConfirmation` |
| 4.11 | Optional: `PATCH /api/runs/[id]/bullets` for manual bullet edits |

#### 4.1.3 Schema & prompt hardening

| # | Task |
|---|------|
| 4.12 | Stricter Zod — `.max()` on arrays, string lengths, score 0–100 |
| 4.13 | Audit all prompts include global constraints ([§7.4](./architecture.md#74-global-prompt-constraints)) |
| 4.14 | ScoreCard copy: “Estimates for alignment, not ATS guarantees” |
| 4.15 | Comparison PDF disclaimer mandatory (verify Phase 3 template) |

#### 4.1.4 Rate limiting & cost

| # | Task |
|---|------|
| 4.16 | Per-IP rate limit on `/api/runs` and `/api/runs/[id]/tailor` |
| 4.17 | Log `runId`, step duration, token usage (no PII in logs) |

### 4.2 Acceptance Criteria

- [ ] Injecting a fabricated company name in LLM output (test mock) triggers risk flag.
- [ ] Export blocked until user confirms when risk flags present.
- [ ] Invalid LLM responses never crash server — always return error contract.
- [ ] Unit tests cover all four claim-check rules.

### 4.3 Testing (Phase 4)

| Test | Description |
|------|-------------|
| Unit | `guardrails.ts` with positive/negative fixtures |
| Integration | Export returns 403/422 when guardrail unconfirmed |
| Manual | Deliberately weak resume vs senior JD — gaps say “do not invent” |

### 4.4 Exit Deliverable

**Trustworthy pipeline** suitable for sharing; user cannot accidentally export unchecked high-risk content.

---

## Phase 5 — Polish & Demo Readiness

**Goal:** Portfolio-quality demo using a **real job listing** and realistic resume.

**Architecture refs:** [§18 Definition of done](./architecture.md#18-definition-of-done-architecture-view), [Problem Statement §13 Demo](../Problem-Statement.md)

### 5.1 Tasks

#### 5.1.1 Sample & demo assets

| # | Task |
|---|------|
| 5.1 | Finalize `public/samples/resume-sample.txt` — realistic SWE resume |
| 5.2 | Finalize `public/samples/jd-sample.txt` — pasted real job listing (anonymized if needed) |
| 5.3 | “Try demo” one-click on landing → pre-fills build page |

#### 5.1.2 UX polish

| # | Task |
|---|------|
| 5.4 | Landing page — hero, feature bullets, screenshot of comparison PDF |
| 5.5 | Empty states, form validation (min length for resume/JD) |
| 5.6 | Responsive layout for review page (stack columns on mobile) |
| 5.7 | Progress indicator across pipeline steps |
| 5.8 | 404 handling for invalid `runId` |

#### 5.1.3 Reliability & deploy

| # | Task |
|---|------|
| 5.9 | README — setup, `GROQ_API_KEY`, demo steps, architecture link |
| 5.10 | Deploy to Vercel; verify PDF generation works in serverless (may need Playwright `@sparticuz/chromium` or switch to React PDF) |
| 5.11 | Error tracking hook (optional Sentry) |
| 5.12 | E2E test: sample → analyze → tailor → export comparison PDF |

#### 5.1.4 Demo script

Prepare recorded or live demo showing:

1. Original resume + JD pasted  
2. JD analysis panel  
3. Original score (e.g. 58)  
4. Gap analysis highlights  
5. Tailored bullets with reasons  
6. Tailored score (e.g. 76)  
7. Comparison PDF opened — proof of improvement without fabrication  

### 5.2 Acceptance Criteria (Project Done)

Matches [architecture §18](./architecture.md#18-definition-of-done-architecture-view):

- [ ] All six LLM prompts isolated, versioned, Zod-validated.
- [ ] `TailoringRun` persists through full pipeline.
- [ ] Before/after scores with sub-scores and explanations.
- [ ] Every bullet change has metadata (reason, keywords, confidence, risk).
- [ ] Gaps are actionable; missing skills not auto-added to resume.
- [ ] Comparison PDF includes all required sections + disclaimer.
- [ ] Live demo with real JD completes in under 3 minutes.

### 5.3 Exit Deliverable

**Portfolio project** — README, deployed URL, sample PDF artifact in repo (`docs/demo/comparison-sample.pdf`).

---

## 8. Cross-Phase Dependencies

```mermaid
flowchart TD
  P0[Phase 0 Foundation] --> P1[Phase 1 Static UI]
  P1 --> P2[Phase 2 LLM]
  P2 --> P3[Phase 3 PDF]
  P2 --> P4[Phase 4 Guardrails]
  P3 --> P4
  P4 --> P5[Phase 5 Polish]
  P3 --> P5
```

| Dependency | Notes |
|------------|-------|
| Phase 2 → 3 | PDF needs real `TailoringRun` with tailored content |
| Phase 2 → 4 | Guardrails validate tailored output |
| Phase 3 → 4 | Disclaimer and gap section must exist in PDF template before final audit |
| Phase 1 → 2 | UI components reused; swap mock API for orchestrator |

**Parallelization tip:** Phase 3 PDF templates can be built with Phase 1 mock data while Phase 2 LLM work is in progress.

---

## 9. Milestone Checklist

Use this as a week-by-week tracker.

### Week 1

- [ ] Phase 0 complete  
- [ ] Phase 1 complete — clickable UI with mocks  

### Week 2

- [ ] Phase 2 — JD + resume parsing  
- [ ] Phase 2 — scoring + gaps  
- [ ] Phase 2 — tailoring pipeline  

### Week 3

- [ ] Phase 3 — PDF export  
- [ ] Phase 4 — guardrails  
- [ ] Phase 5 — deploy + demo  

### Final sign-off

| # | Criterion | ✓ |
|---|-----------|---|
| 1 | Paste resume + real JD | |
| 2 | Analyze → original score + JD requirements + gaps | |
| 3 | Tailor → side-by-side bullets with explanations | |
| 4 | Tailored score &gt; original (demo case) | |
| 5 | Export comparison PDF | |
| 6 | No fabricated employers/degrees/tools | |
| 7 | README + deployed demo | |

---

## 10. Post-MVP Backlog

Not in MVP scope ([architecture §2.2](./architecture.md#22-mvp-constraints-from-problem-statement)):

| Item | Phase suggestion |
|------|------------------|
| Job posting URL ingestion | Phase 6 |
| Supabase auth + persistent history | Phase 6 |
| DOCX/Markdown export | Phase 6 |
| Cover letter generation | Phase 7 |
| Python FastAPI parser microservice | If PDF/DOCX quality insufficient |
| User bullet inline edit with re-score | Phase 6 |
| Synonym map for skills matching | Phase 6 |

---

## Appendix A — File Checklist by Phase

| File | P0 | P1 | P2 | P3 | P4 | P5 |
|------|:--:|:--:|:--:|:--:|:--:|:--:|
| `lib/schemas.ts` | ✓ | | | | ✓ | |
| `lib/mocks/*` | | ✓ | | | | |
| `lib/llm.ts` | stub | | ✓ Groq | | | |
| `groq-sdk` | | | ✓ | | | |
| `lib/orchestrator.ts` | stub | mock | ✓ | | ✓ | |
| `lib/scoring.ts` | stub | | ✓ | | | |
| `lib/guardrails.ts` | stub | | | | ✓ | |
| `lib/pdf.ts` | stub | | | ✓ | | ✓ |
| `prompts/*.ts` | | | ✓ | | ✓ | |
| `templates/*.html` | | | | ✓ | | ✓ |
| `components/*` | shell | ✓ | ✓ | ✓ | ✓ | ✓ |
| `app/api/runs/*` | | ✓ | ✓ | | ✓ | |
| `public/samples/*` | stub | | ✓ | | | ✓ |

---

## Appendix B — API Endpoints by Phase

| Endpoint | P1 | P2 | P3 | P4 |
|----------|:--:|:--:|:--:|:--:|
| `POST /api/runs` | mock | real | real | real + rate limit |
| `GET /api/runs/:id` | mock | real | real | real |
| `POST /api/runs/:id/tailor` | mock | real | real | real + validate |
| `POST /api/runs/:id/export` | — | — | ✓ | ✓ + guard gate |
| `POST /api/parse/resume` | — | optional | ✓ | ✓ |
| `POST /api/parse/jd` | — | optional | ✓ | ✓ |
| `PATCH /api/runs/:id/bullets` | — | — | — | optional |

---

*Plan version: 1.1 — LLM provider: Groq. Aligned with [docs/architecture.md](./architecture.md) §7.5.*

### Environment quick reference (Phase 2+)

```bash
GROQ_API_KEY=gsk_your_key_here
LLM_MODEL=llama-3.3-70b-versatile
# GROQ_BASE_URL=https://api.groq.com/openai/v1
```
