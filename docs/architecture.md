# Resume Shapeshifter — System Architecture

> **Product:** JD-to-resume tailoring engine that rewrites bullets truthfully, scores match quality, surfaces gaps, and exports a side-by-side proof PDF.  
> **Source of truth:** [Problem-Statement.md](../Problem-Statement.md)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Architecture Goals & Constraints](#2-architecture-goals--constraints)
3. [System Context](#3-system-context)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Core Domain Model](#5-core-domain-model)
6. [Service Layer Design](#6-service-layer-design)
7. [LLM Pipeline & Prompting](#7-llm-pipeline--prompting) (Groq)
8. [Truthfulness & Guardrails](#8-truthfulness--guardrails)
9. [API Design](#9-api-design)
10. [Frontend Architecture](#10-frontend-architecture)
11. [PDF Generation](#11-pdf-generation)
12. [Data Storage Strategy](#12-data-storage-strategy)
13. [Cross-Cutting Concerns](#13-cross-cutting-concerns)
14. [Deployment Topology](#14-deployment-topology)
15. [Implementation Phases](#15-implementation-phases)
16. [Risks, Edge Cases & Mitigations](#16-risks-edge-cases--mitigations)
17. [Testing Strategy](#17-testing-strategy)
18. [Definition of Done (Architecture View)](#18-definition-of-done-architecture-view)

---

## 1. Executive Summary

Resume Shapeshifter is a **document intelligence + LLM orchestration** application. Users supply a resume and a job description (JD); the system:

1. **Parses** both into structured profiles.
2. **Scores** resume–JD alignment (before tailoring).
3. **Tailors** bullets and optional sections without fabricating experience.
4. **Analyzes gaps** between JD requirements and resume evidence.
5. **Re-scores** the tailored resume.
6. **Exports** tailored resume PDF and a **side-by-side comparison PDF** (primary proof artifact).

The recommended MVP stack is a **Next.js monolith** (React UI + API routes) with optional **Python FastAPI** for heavy document parsing if needed. All intelligence flows through a **pipeline of discrete services**, each backed by dedicated LLM prompts returning **strict JSON** validated with **Zod**.

```mermaid
flowchart LR
  User[User] --> UI[Next.js UI]
  UI --> API[API Routes]
  API --> Parse[Parsing Layer]
  API --> LLM[LLM Orchestrator]
  API --> Score[Match Engine]
  API --> PDF[PDF Generator]
  Parse --> Store[(Session / DB)]
  LLM --> Score
  LLM --> Gap[Gap Engine]
  LLM --> Tailor[Tailoring Engine]
  Score --> Store
  Gap --> Store
  Tailor --> Store
  PDF --> User
```

---

## 2. Architecture Goals & Constraints

### 2.1 Goals

| Goal | Description |
|------|-------------|
| **Truthfulness** | Never invent employers, degrees, tools, metrics, or seniority. |
| **Explainability** | Every score and rewrite includes human-readable rationale. |
| **Vertical slice first** | One working path: paste → analyze → tailor → export PDF. |
| **Structured I/O** | All major artifacts are typed JSON, validated at boundaries. |
| **Reviewability** | Side-by-side diff with per-bullet metadata before export. |
| **Portfolio quality** | Demo-ready output for a real JD + realistic resume. |

### 2.2 MVP Constraints (from problem statement)

- **In scope:** Plain text, PDF, DOCX resume input; pasted JD; match scoring; bullet rewrite; gap analysis; two PDF exports.
- **Out of scope:** Auto-apply, job-board scraping, fabrication, ATS guarantees, cover letters, perfect multi-column layout parsing.
- **Storage:** Session/local acceptable; persistence optional.

### 2.3 Non-Functional Requirements

| NFR | Target (MVP) |
|-----|----------------|
| **Latency** | Full analyze + tailor run &lt; 60s for typical inputs (depends on LLM). |
| **Availability** | Single-region deploy; graceful degradation on LLM/parse failures. |
| **Security** | No resume/JD logging in production without consent; API keys server-side only. |
| **Maintainability** | Prompts, schemas, and UI separated; one orchestration entry point. |

---

## 3. System Context

### 3.1 Actors

| Actor | Interaction |
|-------|-------------|
| **Job seeker** | Primary user; uploads resume, pastes JD, reviews tailoring, exports PDF. |
| **Career coach / reviewer** | Secondary; may review side-by-side proof for clients. |
| **LLM provider** | External dependency — **Groq** (OpenAI-compatible Chat Completions API). |
| **Document parsers** | Libraries (`pdf-parse`, `mammoth`, etc.) or Python microservice. |

### 3.2 External Systems

```mermaid
C4Context
  title System Context — Resume Shapeshifter MVP

  Person(user, "Job Seeker")
  System(app, "Resume Shapeshifter", "Web app + API")
  System_Ext(llm, "Groq API", "Structured JSON generation")
  System_Ext(parse, "Document Parsers", "PDF / DOCX extraction")

  Rel(user, app, "Upload resume, paste JD, export PDF")
  Rel(app, llm, "Prompt chains")
  Rel(app, parse, "Extract text from files")
```

---

## 4. High-Level Architecture

### 4.1 Layered View

```
┌─────────────────────────────────────────────────────────────────┐
│                     Presentation (Next.js)                       │
│  Landing │ Input │ Analysis │ Side-by-Side │ Export             │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP / Server Actions
┌────────────────────────────▼────────────────────────────────────┐
│                     Application API Layer                        │
│  /api/parse/resume  /api/parse/jd  /api/analyze  /api/tailor     │
│  /api/score  /api/gaps  /api/export/pdf                          │
└────────────────────────────┬────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        ▼                    ▼                    ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│ Parsing       │   │ Orchestration │   │ PDF           │
│ Services      │   │ (Pipeline)    │   │ Service       │
└───────┬───────┘   └───────┬───────┘   └───────────────┘
        │                   │
        │           ┌───────┴───────┐
        │           ▼               ▼
        │    ┌────────────┐  ┌────────────┐
        │    │ Match      │  │ LLM        │
        │    │ Engine     │  │ Prompts    │
        │    └────────────┘  └────────────┘
        ▼
┌───────────────┐
│ Storage       │  Session / SQLite / Supabase (optional)
└───────────────┘
```

### 4.2 Architectural Style

- **Modular monolith (MVP):** Next.js hosts UI and API; no microservices until parsing/PDF complexity forces a split.
- **Pipeline orchestration:** A single `TailoringRun` coordinates ordered steps with persisted intermediate JSON.
- **Hexagonal boundaries:** Core types (`ResumeProfile`, `JobDescriptionProfile`) are framework-agnostic; adapters handle LLM, parsers, and PDF.

### 4.3 Optional Split: Python Document Service

Use when PDF/DOCX parsing quality or PDF layout exceeds Node ergonomics:

```
Next.js API  ──HTTP──▶  FastAPI (/parse/resume, /render/pdf)
```

Keep **business logic and LLM calls in Node** for MVP unless the team is Python-first.

---

## 5. Core Domain Model

All entities are defined as **TypeScript types + Zod schemas** in `lib/schemas.ts`.

### 5.1 ResumeProfile

Parsed canonical resume structure.

```typescript
interface ResumeProfile {
  contact: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    links?: string[];
  };
  summary: string;
  skills: string[];
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  education: EducationEntry[];
  certifications: CertificationEntry[];
  rawText?: string; // preserved for audit / re-parse
}

interface ExperienceEntry {
  company: string;
  title: string;
  startDate?: string;
  endDate?: string;
  bullets: string[];
}
```

### 5.2 JobDescriptionProfile

Structured JD extraction output.

```typescript
interface JobDescriptionProfile {
  jobTitle: string;
  company?: string;
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities: string[];
  qualifications: string[];
  tools: string[];
  keywords: string[];
  seniorityLevel: string;
  domainSignals: string[];
  rawText?: string;
}
```

### 5.3 MatchScore

Explainable 0–100 scoring with sub-scores.

```typescript
interface MatchScore {
  overallScore: number; // 0-100
  skillCoverageScore: number;
  responsibilityAlignmentScore: number;
  keywordScore: number;
  seniorityScore: number;
  criticalMissingRequirements: string[];
  explanation: string;
}
```

### 5.4 TailoredResume & BulletChange

```typescript
interface BulletChange {
  original: string;
  tailored: string;
  changeReason: string;
  keywordsAddressed: string[];
  confidence: "high" | "medium" | "low";
  riskFlag?: string;
  requiresUserConfirmation?: boolean;
}

interface TailoredExperienceEntry {
  company: string;
  title: string;
  bullets: BulletChange[];
}

interface TailoredResume {
  tailoredSummary: string;
  tailoredSkills: string[];
  tailoredExperience: TailoredExperienceEntry[];
  // projects / education: passthrough or light reorder in MVP
}
```

### 5.5 GapAnalysis

```typescript
interface ResumeGap {
  name: string;
  importance: "high" | "medium" | "low";
  jdEvidence: string;
  resumeEvidence: string;
  suggestedAction: string;
  canSafelyAdd: boolean;
}

interface GapAnalysis {
  gaps: ResumeGap[];
}
```

### 5.6 TailoringRun (Aggregate Root)

Single unit of work for one resume + JD pair.

```typescript
interface TailoringRun {
  id: string;
  createdAt: string;
  status: "draft" | "parsed" | "analyzed" | "tailored" | "exported" | "failed";

  resume: ResumeProfile;
  jobDescription: JobDescriptionProfile;

  originalMatchScore?: MatchScore;
  tailoredMatchScore?: MatchScore;
  tailoredResume?: TailoredResume;
  gapAnalysis?: GapAnalysis;

  metadata: {
    llmModel: string;
    promptVersions: Record<string, string>;
    errors?: string[];
  };
}
```

### 5.7 Entity Relationship (Persistence)

```mermaid
erDiagram
  User ||--o{ TailoringRun : creates
  TailoringRun ||--|| ResumeProfile : embeds
  TailoringRun ||--|| JobDescriptionProfile : embeds
  TailoringRun ||--o| MatchScore : original
  TailoringRun ||--o| MatchScore : tailored
  TailoringRun ||--o| TailoredResume : produces
  TailoringRun ||--o| GapAnalysis : produces
  TailoringRun ||--o{ ExportedDocument : generates
```

---

## 6. Service Layer Design

Each service is a **pure function module** under `lib/` with no React imports. API routes delegate to services.

| Service | Responsibility | Input → Output |
|---------|----------------|----------------|
| **ResumeParserService** | Extract text (file) + structure to `ResumeProfile` | `File \| string` → `ResumeProfile` |
| **JDParserService** | Structure pasted JD | `string` → `JobDescriptionProfile` |
| **MatchEngine** | Deterministic + LLM-assisted scoring | `(ResumeProfile, JobDescriptionProfile)` → `MatchScore` |
| **TailoringEngine** | Bullet/summary/skills rewrite | `(ResumeProfile, JobDescriptionProfile, GapAnalysis?)` → `TailoredResume` |
| **GapEngine** | Missing/weak requirements | `(ResumeProfile, JobDescriptionProfile)` → `GapAnalysis` |
| **PDFService** | Render tailored + comparison PDFs | `TailoringRun` → `Buffer` / file URL |
| **Orchestrator** | Run pipeline, persist state, handle retries | `TailoringRunInput` → `TailoringRun` |

### 6.1 Orchestration Flow

```mermaid
sequenceDiagram
  participant U as User
  participant API as API Route
  participant O as Orchestrator
  participant RP as Resume Parser
  participant JP as JD Parser
  participant M as Match Engine
  participant G as Gap Engine
  participant T as Tailoring Engine
  participant P as PDF Service

  U->>API: Submit resume + JD
  API->>O: startRun()
  O->>RP: parseResume()
  O->>JP: parseJD()
  O->>M: score(original)
  O->>G: analyzeGaps()
  O->>T: tailor()
  O->>M: score(tailored)
  O-->>API: TailoringRun
  U->>API: Export PDF
  API->>P: generateComparisonPdf()
  P-->>U: PDF download
```

### 6.2 Match Engine Internals

Hybrid approach for explainability and stability:

1. **Deterministic layer:** Normalize skills/keywords (lowercase, synonym map optional), compute coverage ratios for required/preferred skills and tools.
2. **LLM layer:** Responsibility alignment, seniority fit, narrative explanation, critical missing requirements.
3. **Merge:** Weighted composite → `overallScore` with documented weights in code (e.g. skills 35%, responsibilities 25%, keywords 20%, seniority 20%).

```typescript
// lib/scoring.ts — illustrative weights (tune during Phase 4)
const SCORE_WEIGHTS = {
  skillCoverage: 0.35,
  responsibilityAlignment: 0.25,
  keyword: 0.20,
  seniority: 0.20,
} as const;
```

### 6.3 Resume Parser Strategy

| Input | Strategy |
|-------|----------|
| **Plain text** | Section heuristics + LLM cleanup pass |
| **PDF** | `pdf-parse` → raw text → LLM structure to JSON |
| **DOCX** | `mammoth` → HTML/text → LLM structure to JSON |

**Fallback:** If structure confidence is low, store `rawText` and flag UI warning; still allow analyze with degraded UX.

### 6.4 JD Parser Strategy

- MVP: pasted text only.
- **LLM extraction** with strict schema → `JobDescriptionProfile`.
- Optional Phase 2+: URL fetch + readability extraction (not MVP).

---

## 7. LLM Pipeline & Prompting

### 7.1 Prompt Inventory

Each prompt lives in `prompts/` as a versioned module exporting `systemPrompt`, `userTemplate`, and `responseSchema`.

| Prompt | File | Purpose |
|--------|------|---------|
| JD extraction | `prompts/jd-extraction.ts` | `JobDescriptionProfile` |
| Resume parse cleanup | `prompts/resume-parser.ts` | Normalize sections → `ResumeProfile` |
| Match scoring | `prompts/match-scoring.ts` | Sub-scores + explanation |
| Bullet rewriter | `prompts/bullet-rewriter.ts` | `BulletChange[]` per role |
| Gap analysis | `prompts/gap-analysis.ts` | `GapAnalysis` |
| Final assembly | `prompts/final-assembly.ts` | Summary + skills ordering |

### 7.2 Invocation Rules

- Call **Groq Chat Completions** with `response_format: { type: "json_object" }` on [JSON-capable models](https://console.groq.com/docs/structured-outputs).
- **Validate** every response with Zod; on failure → retry once with repair prompt, then fail gracefully.
- Pass **only necessary context** per call (e.g. gap analysis does not need full tailored resume).
- Log `promptVersions` and `metadata.llmModel` on `TailoringRun` for reproducibility.
- Handle Groq **429** (rate limit) and **413** (request too large) with the standard API error contract ([§9.3](#93-error-contract)).

### 7.3 Bullet Rewriter Batching

To control token limits and latency:

- Process **one experience entry at a time** (parallelizable with concurrency cap of 3).
- Include: original bullets, JD keywords, seniority, and **explicit resume evidence** block.
- Output must include `confidence` and `riskFlag` per bullet.

### 7.4 Global Prompt Constraints

Every LLM system prompt must include:

1. Never invent experience, employers, education, certifications, or metrics.
2. Use only evidence from the provided resume text.
3. Mark uncertain suggestions; set `requiresUserConfirmation` when needed.
4. Keep bullets concise (1–2 lines, resume-appropriate).
5. Avoid keyword stuffing; preserve career level.
6. Explain every meaningful change in `changeReason`.

### 7.5 Groq Provider Integration

The MVP uses **[Groq](https://groq.com/)** as the sole LLM provider (not OpenAI). Groq exposes an **OpenAI-compatible** HTTP API, so the app can use the official `groq-sdk` package with minimal surface area while keeping prompts provider-agnostic.

#### Why Groq for this project

| Factor | Groq |
|--------|------|
| **Latency** | Very fast inference — fits analyze + tailor pipeline under MVP NFR |
| **Cost** | Generous free tier for portfolio/demo usage |
| **JSON mode** | `json_object` response format on supported Llama / open models |
| **DX** | Same Chat Completions shape as OpenAI docs; easy to test in console |

#### Configuration (`lib/config.ts`, `.env.local`)

```bash
GROQ_API_KEY=gsk_...
LLM_MODEL=llama-3.3-70b-versatile   # default: quality + JSON mode
# LLM_MODEL=llama-3.1-8b-instant    # optional: faster, lower cost
GROQ_BASE_URL=https://api.groq.com/openai/v1   # optional override
```

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | Phase 2+ | Server-only; from [Groq Console](https://console.groq.com/keys) |
| `LLM_MODEL` | No | Groq model id; default `llama-3.3-70b-versatile` |
| `GROQ_BASE_URL` | No | Defaults to `https://api.groq.com/openai/v1` |

**Recommended models (MVP):**

| Model | Use case |
|-------|----------|
| `llama-3.3-70b-versatile` | Default — parsing, scoring, tailoring, gaps |
| `llama-3.1-8b-instant` | Optional — cheaper/faster passes (e.g. JD extract only) |

Confirm JSON support for the chosen model in Groq docs before Phase 2 sign-off.

#### Client implementation (`lib/llm.ts`)

```typescript
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: config.groqApiKey, baseURL: config.groqBaseUrl });

const completion = await groq.chat.completions.create({
  model: config.llmModel,
  messages: [
    { role: "system", content: system },
    { role: "user", content: user },
  ],
  response_format: { type: "json_object" },
  temperature: 0.2,
});
```

Flow:

1. Build messages from `prompts/*`.
2. Parse `completion.choices[0].message.content` as JSON.
3. `schema.parse()` with Zod; on failure → repair prompt → single retry.
4. Map Groq errors: `429` → `RATE_LIMIT`, timeouts → `LLM_UNAVAILABLE`.

#### Dependencies

```bash
npm install groq-sdk
```

Do **not** import `groq-sdk` or read `GROQ_API_KEY` in client components — API routes and `lib/llm.ts` only.

#### Groq-specific risks

| Risk | Mitigation |
|------|------------|
| Model JSON drift / invalid JSON | Zod + repair prompt; strict system instructions |
| RPM/TPM rate limits (429) | Per-IP rate limit, concurrency cap 3, truncate inputs |
| Model swap changes output quality | Pin `LLM_MODEL` in `.env.example`; log model on `TailoringRun` |
| Token limits per model | `lib/truncate.ts` + bullet batching ([§7.3](#73-bullet-rewriter-batching)) |

---

## 8. Truthfulness & Guardrails

Guardrails are **architectural**, not prompt-only.

### 8.1 Validation Pipeline

```
LLM Output → Zod Schema → Claim Checker → UI Flags → User Confirm → Export
```

### 8.2 Claim Checker (Post-LLM)

`lib/guardrails.ts` implements deterministic checks:

| Check | Rule |
|-------|------|
| **New entities** | Tailored text must not introduce company/school names absent from `ResumeProfile`. |
| **New tools** | Technologies in tailored bullets must appear in resume skills/experience or be listed only in `GapAnalysis`. |
| **Metrics** | Numbers in tailored bullets should match or be substrings of original bullet numbers. |
| **Seniority inflation** | Flag words like "led organization-wide" if original bullet was individual contributor. |

Failures set `riskFlag` and `requiresUserConfirmation: true`; block export until user acknowledges (MVP: checkbox per section or global).

### 8.3 User-Facing Disclaimers

- Analysis page: "AI suggestions — verify before sending."
- Comparison PDF footer: mandatory truthfulness disclaimer (required for demo).

### 8.4 Scoring Honesty

- Display sub-scores, not only overall.
- Copy: "Scores are estimates for alignment, not ATS guarantees."

---

## 9. API Design

REST-style Next.js App Router routes under `app/api/`.

### 9.1 Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/parse/resume` | Body: `{ text }` or multipart file → `ResumeProfile` |
| `POST` | `/api/parse/jd` | Body: `{ text }` → `JobDescriptionProfile` |
| `POST` | `/api/runs` | Create `TailoringRun`, run parse + analyze (score + gaps) |
| `GET` | `/api/runs/:id` | Fetch full run state |
| `POST` | `/api/runs/:id/tailor` | Execute tailoring + tailored score |
| `POST` | `/api/runs/:id/export` | Body: `{ type: "tailored" \| "comparison" }` → PDF stream |
| `PATCH` | `/api/runs/:id/bullets` | User edits a tailored bullet (optional MVP+) |

### 9.2 Example: Create Run

**Request**

```json
{
  "resumeText": "...",
  "jdText": "..."
}
```

**Response**

```json
{
  "runId": "uuid",
  "status": "analyzed",
  "jobDescription": { "jobTitle": "Software Engineer", "...": "..." },
  "originalMatchScore": { "overallScore": 62, "explanation": "..." },
  "gapAnalysis": { "gaps": [...] }
}
```

### 9.3 Error Contract

```json
{
  "error": {
    "code": "PARSE_FAILED | LLM_INVALID_JSON | RATE_LIMIT | GUARDRAIL_BLOCKED",
    "message": "Human-readable message",
    "retryable": true
  }
}
```

---

## 10. Frontend Architecture

### 10.1 Tech Stack

- **Framework:** Next.js 14+ (App Router), React, TypeScript
- **Styling:** Tailwind CSS, Shadcn UI
- **State:** React state + URL/session for `runId`; optional TanStack Query for API cache
- **Validation:** Shared Zod schemas imported from `lib/schemas.ts`

### 10.2 Route Map

| Route | Screen | Purpose |
|-------|--------|---------|
| `/` | Landing | Value prop, CTA to start |
| `/build` | Resume + JD input | Upload/paste, analyze button |
| `/runs/[id]` | Analysis results | JD summary, original score, gaps |
| `/runs/[id]/review` | Side-by-side editor | Bullet diff, explanations, confidence |
| `/runs/[id]/export` | Export | Download tailored + comparison PDF |

### 10.3 Component Map

```
components/
├── ResumeInput.tsx       # text + file upload
├── JDInput.tsx           # paste JD
├── ScoreCard.tsx         # before/after scores + explanation
├── GapAnalysis.tsx       # gap list with actions
├── SideBySideDiff.tsx    # original vs tailored columns
├── BulletChangeCard.tsx  # single bullet metadata
├── JDRequirements.tsx    # extracted requirements summary
├── PDFExportButton.tsx   # triggers export API
└── layout/
    ├── Header.tsx
    └── DisclaimerBanner.tsx
```

### 10.4 UI Data Flow

```mermaid
flowchart TD
  Input[ResumeInput + JDInput] -->|POST /api/runs| Run[TailoringRun]
  Run --> ScoreCard
  Run --> GapAnalysis
  Run -->|POST tailor| Tailored[TailoredResume]
  Tailored --> SideBySideDiff
  SideBySideDiff -->|user confirms| Export[PDFExportButton]
```

### 10.5 Key UX Requirements

- Loading skeletons per pipeline stage (parse → score → tailor → PDF).
- **Highlight** changed bullets in diff view (CSS diff or inline markers).
- Show **confidence** and **risk** badges on each bullet.
- Disable export until guardrail confirmations satisfied (when risks present).

---

## 11. PDF Generation

### 11.1 Outputs

| Document | Contents |
|----------|----------|
| **Tailored resume PDF** | Clean, single-column, ATS-friendly layout of final tailored content |
| **Comparison PDF (proof)** | Header (job title, company), scores before/after, JD summary, two-column bullets, highlights, gap summary, disclaimer |

### 11.2 Implementation Options

| Approach | Pros | Cons |
|----------|------|------|
| **React PDF** (`@react-pdf/renderer`) | Declarative, TS-native | Layout learning curve |
| **Playwright / Puppeteer** | HTML template → pixel-perfect | Heavier deploy (Chromium) |
| **Python (WeasyPrint/reportlab)** | Strong PDF control | Extra service |

**MVP recommendation:** HTML template + **Playwright** in API route, or **React PDF** if avoiding headless browser.

### 11.3 Comparison PDF Layout

```
┌────────────────────────────────────────────────────────────┐
│  Acme Corp — Senior Software Engineer                       │
│  Match: 62 → 78   |   JD Keywords: React, Node, AWS, ...     │
├──────────────────────┬─────────────────────────────────────┤
│  ORIGINAL            │  TAILORED                            │
│  • bullet A          │  • bullet A'  [changed]              │
│  • bullet B          │  • bullet B                          │
├──────────────────────┴─────────────────────────────────────┤
│  Gap Analysis: ...                                          │
│  Disclaimer: User must verify all content.                  │
└────────────────────────────────────────────────────────────┘
```

### 11.4 Template Data

`PDFService` accepts a `ComparisonPdfModel` derived from `TailoringRun` — no business logic inside templates.

---

## 12. Data Storage Strategy

### 12.1 MVP: Session + Optional SQLite

| Mode | Use case |
|------|----------|
| **In-memory / session cookie** | Fastest prototype; `runId` in encrypted cookie |
| **SQLite (local)** | Portfolio demo persistence on single machine |
| **Supabase / PostgreSQL** | Multi-session, auth-ready later |

### 12.2 Tables (when persisting)

| Table | Key fields |
|-------|------------|
| `users` | `id`, `email` (optional MVP) |
| `tailoring_runs` | `id`, `user_id`, `status`, `created_at` |
| `resume_profiles` | `run_id`, `json` |
| `job_descriptions` | `run_id`, `json` |
| `match_scores` | `run_id`, `phase` (original \| tailored), `json` |
| `gap_analyses` | `run_id`, `json` |
| `tailored_resumes` | `run_id`, `json` |
| `exported_documents` | `run_id`, `type`, `storage_path`, `created_at` |

### 12.3 File Storage

- Uploaded PDFs/DOCX: temp disk or object storage with **TTL delete** (24h).
- Generated PDFs: stream to client; optional S3 for async generation later.

### 12.4 Privacy

- Do not train on user data.
- Minimize PII in logs; redact email/phone in application logs.

---

## 13. Cross-Cutting Concerns

### 13.1 Configuration

Environment variables:

```
GROQ_API_KEY=
LLM_MODEL=llama-3.3-70b-versatile
GROQ_BASE_URL=https://api.groq.com/openai/v1   # optional
DATABASE_URL=                                  # optional
MAX_UPLOAD_MB=10
RATE_LIMIT_PER_HOUR=20                         # per IP for MVP
```

### 13.2 Observability

- Structured logs per pipeline step with `runId`, duration, token usage.
- Error tracking (Sentry optional) for parse/LLM failures.

### 13.3 Rate Limiting & Cost Control

- Per-IP rate limit on `/api/runs` and `/api/runs/:id/tailor`.
- Token budget cap per run; truncate very long JDs/resumes with user warning.

### 13.4 Security

- API keys server-side only.
- Validate file MIME types and size on upload.
- Sanitize text before embedding in HTML/PDF templates (XSS).

---

## 14. Deployment Topology

### 14.1 MVP Deployment

```mermaid
flowchart TB
  subgraph Vercel
    Next[Next.js App]
    API[API Routes]
  end
  Next --> API
  API --> Groq[Groq API]
  API --> DB[(SQLite / Supabase)]
  API --> FS[Temp File Storage]
```

- **Platform:** Vercel (Next.js) or similar.
- **LLM:** Groq Chat Completions with `json_object` response format ([§7.5](#75-groq-provider-integration)).
- **DB:** Supabase free tier or Vercel KV for session JSON (MVP).

### 14.2 With Python Parser Service

```
Vercel (Next.js) ──▶ Railway/Render (FastAPI + pdf libraries)
```

Use only if Node parsing proves insufficient.

---

## 15. Implementation Phases

Aligned with [Problem-Statement.md §15](../Problem-Statement.md).

| Phase | Deliverable | Architecture focus |
|-------|-------------|-------------------|
| **1 — Static prototype** | UI + mock JSON | Component map, routes, mock `TailoringRun` |
| **2 — LLM integration** | Real parse, score, tailor, gaps | Orchestrator + prompts + Zod |
| **3 — PDF export** | Two PDF types | `PDFService` + templates |
| **4 — Guardrails** | Claim checker, confirm flags | `lib/guardrails.ts`, export gate |
| **5 — Polish** | Samples, errors, loading | UX hardening, demo data |

### 15.1 Recommended Repository Layout

```
resume-shapeshifter/
├── app/
│   ├── page.tsx
│   ├── build/page.tsx
│   ├── runs/[id]/page.tsx
│   ├── runs/[id]/review/page.tsx
│   └── api/
│       ├── parse/resume/route.ts
│       ├── parse/jd/route.ts
│       └── runs/[id]/...
├── components/          # see §10.3
├── lib/
│   ├── schemas.ts
│   ├── config.ts          # GROQ_API_KEY, LLM_MODEL
│   ├── llm.ts             # groq-sdk client (Phase 2)
│   ├── scoring.ts
│   ├── guardrails.ts
│   ├── orchestrator.ts
│   └── pdf.ts
├── prompts/             # see §7.1
├── templates/           # HTML/PDF layouts
├── types/
├── prisma/              # optional
└── public/samples/      # demo resume + JD
```

### 15.2 First Vertical Slice (Week 1)

1. Single page: paste resume + JD.
2. `POST /api/runs` → mock then real LLM.
3. Render score, gaps, side-by-side bullets.
4. Stub PDF button → real PDF in Phase 3.

---

## 16. Risks, Edge Cases & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Multi-column PDF parse errors | Garbled sections | Raw text fallback + user edit; warn in UI |
| LLM JSON invalid | Pipeline failure | Zod + retry + repair prompt |
| Experience inflation | Trust loss | Claim checker + risk flags + confirm before export |
| Over-precise scores | False confidence | Sub-scores + explanatory copy |
| Long JD/resume | Timeouts / cost | Truncate with summary; chunk bullet rewrites |
| User skips review | Misrepresentation | Export disclaimer + confirm checkbox |

---

## 17. Testing Strategy

| Layer | What to test |
|-------|----------------|
| **Unit** | `scoring.ts` weights, `guardrails.ts` rules, Zod schemas |
| **Contract** | Golden JSON fixtures per prompt against schema |
| **Integration** | API routes with mocked LLM provider |
| **E2E** | Paste sample → analyze → tailor → download PDF (Playwright) |
| **Manual demo** | Real job listing + realistic resume per §13 of problem statement |

**Fixture data:** Store anonymized `samples/resume.txt` and `samples/jd.txt` for CI and portfolio demo.

---

## 18. Definition of Done (Architecture View)

The architecture is successfully realized when:

1. All six LLM prompts are isolated, versioned, and schema-validated.
2. `TailoringRun` is the single aggregate persisted through the pipeline.
3. Original and tailored match scores are computed with explainable sub-scores.
4. Every bullet change carries metadata (reason, keywords, confidence, risk).
5. Gap analysis is actionable and never auto-invents missing experience into the resume.
6. Comparison PDF includes all elements listed in Problem Statement §7.8 and §19.
7. A demo run with a **real JD** produces a portfolio-ready proof artifact.

---

## Appendix A: Technology Decisions Summary

| Concern | Choice (MVP) | Rationale |
|---------|--------------|-----------|
| Frontend | Next.js + React + TS | Full-stack, Cursor-friendly, fast MVP |
| UI kit | Tailwind + Shadcn | Rapid, accessible components |
| API | Next.js Route Handlers | Colocated with UI, simple deploy |
| LLM | Groq (`groq-sdk`, JSON mode) | Fast inference, OpenAI-compatible API, portfolio-friendly free tier |
| Validation | Zod | Runtime + type inference |
| PDF | Playwright or React PDF | Comparison layout flexibility |
| Parsing | pdf-parse + mammoth (+ LLM cleanup) | Covers MVP input types |
| DB | Session / SQLite / Supabase | Progressive complexity |

---

## Appendix B: Glossary

| Term | Meaning |
|------|---------|
| **JD** | Job description provided by the user |
| **Tailoring run** | End-to-end processing of one resume against one JD |
| **Proof PDF** | Side-by-side comparison export (primary demo artifact) |
| **Gap** | JD requirement not adequately evidenced in the resume |
| **Guardrail** | Automated or UX control preventing fabricated content |

---

*Document version: 1.1 — LLM provider: Groq (see §7.5). Problem Statement §16 still lists OpenAI as an example; this repo standardizes on Groq.*
