# Resume Shapeshifter — Edge Cases by Phase

> **Use while coding:** Check the section for your current phase before merging.  
> **Related:** [implementation-plan.md](./implementation-plan.md) · [architecture.md](./architecture.md) · [Problem-Statement.md](../Problem-Statement.md)

---

## How to Use This Document

| Column | Meaning |
|--------|---------|
| **ID** | Stable reference (e.g. `P2-014`) for issues/PRs |
| **Priority** | **P0** = must handle in this phase · **P1** = should handle · **P2** = nice-to-have / document |
| **Where** | File, route, or module to implement handling |
| **Expected behavior** | What the app should do — not optional guidance |

**Legend:** ✅ Handle now · ⚠️ Degrade gracefully · 🚫 Reject with clear error

---

## Table of Contents

1. [Phase 0 — Project Foundation](#phase-0--project-foundation)
2. [Phase 1 — Static Prototype](#phase-1--static-prototype)
3. [Phase 2 — LLM Integration](#phase-2--llm-integration)
4. [Phase 3 — PDF Export](#phase-3--pdf-export)
5. [Phase 4 — Guardrails & Validation](#phase-4--guardrails--validation)
6. [Phase 5 — Polish & Demo Readiness](#phase-5--polish--demo-readiness)
7. [Cross-Phase & Global](#cross-phase--global)
8. [Quick Reference Matrix](#quick-reference-matrix)

---

## Phase 0 — Project Foundation

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P0-001 | `GROQ_API_KEY` missing at build time | P1 | `lib/llm.ts`, env docs | App builds; LLM routes fail at runtime with clear message (Phase 2+) |
| P0-002 | Zod schema too strict — valid LLM output rejected later | P0 | `lib/schemas.ts` | Use `.optional()` / defaults for nullable fields; test with fixture JSON |
| P0-003 | Zod schema too loose — invalid data crashes UI | P0 | `lib/schemas.ts` | Enforce ranges (`overallScore` 0–100), max array lengths, non-empty strings where required |
| P0-004 | `runId` collision (UUID clash) | P2 | `lib/run-store.ts` | Regenerate UUID on collision (extremely rare) |
| P0-005 | Server restart clears in-memory runs | P1 | `lib/run-store.ts` | Document limitation; return 404 for stale `runId` with “Session expired, start over” |
| P0-006 | Types drift from Zod (manual interfaces) | P0 | `lib/types.ts` | **Only** use `z.infer<typeof Schema>` — no duplicate hand-written types |
| P0-007 | `GROQ_API_KEY` imported in client component | P0 | Any `components/*` | 🚫 Build fails or lint rule; keys only in `app/api/*` and `lib/llm.ts` |
| P0-008 | Empty `experience[]` or missing sections in schema | P0 | `lib/schemas.ts` | Allow empty arrays; downstream must not assume ≥1 job |
| P0-009 | `TailoringRun.status` invalid transition | P1 | `lib/run-store.ts` | `updateRun` only allows valid transitions; reject `tailored` → `draft` without explicit reset |
| P0-010 | `.env.example` out of sync with code | P1 | `.env.example` | Every env var read in code is documented with default |

### Phase 0 — Test fixtures to add early

```text
fixtures/valid-tailoring-run.json     # passes all schemas
fixtures/empty-experience-resume.json
fixtures/minimal-jd.json
```

---

## Phase 1 — Static Prototype

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P1-001 | Empty resume on Analyze | P0 | `/build`, `POST /api/runs` | 🚫 Disable button or 400 `VALIDATION_ERROR`: “Resume is required” |
| P1-002 | Empty JD on Analyze | P0 | `/build`, `POST /api/runs` | 🚫 Same as P1-001 for JD |
| P1-003 | Whitespace-only resume/JD | P0 | API validation | Treat as empty after `.trim()` |
| P1-004 | Extremely long paste (e.g. 500KB text) | P1 | `POST /api/runs` | 🚫 413 or 400 with max length message; align with `MAX_INPUT_CHARS` |
| P1-005 | Invalid `runId` in URL | P0 | `/runs/[id]/*` | 404 page: “Run not found” + link to `/build` |
| P1-006 | Double-click Analyze (duplicate runs) | P1 | `/build` | Disable button + loading state while request in flight |
| P1-007 | Navigate to `/runs/[id]/review` before tailor | P0 | `/runs/[id]/review` | Redirect to analysis or show “Generate tailored resume first” |
| P1-008 | Mock data fails Zod parse | P0 | `lib/mocks/*` | Dev-time error in console; never ship broken mock |
| P1-009 | `GET /api/runs/:id` for deleted/expired run | P0 | API | 404 + JSON error contract |
| P1-010 | Browser back button mid-flow | P1 | All routes | No crash; stale state shows last valid `GET` response |
| P1-011 | Mock bullet missing `confidence` or `changeReason` | P0 | Mock + `BulletChangeCard` | UI shows fallback “—”; mock should be complete for realistic demo |
| P1-012 | Zero gaps in mock (edge UI) | P1 | `GapAnalysis.tsx` | Empty state: “No significant gaps detected” (unlikely with realistic mock) |
| P1-013 | Score exactly 0 or 100 in mock | P2 | `ScoreCard.tsx` | Render correctly; no division-by-zero in any chart |
| P1-014 | Special characters in mock text (`<script>`, emojis) | P1 | All text renderers | React escapes by default; no `dangerouslySetInnerHTML` without sanitize |
| P1-015 | Concurrent `POST /api/runs` from same tab | P2 | API | Each gets unique `runId`; UI uses latest response only |
| P1-016 | Direct API call without UI (curl) | P2 | API routes | Same validation as UI; return JSON errors |

### Phase 1 — Mock data edge cases

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P1-017 | Mock tailored score lower than original | P1 | Mock design | Allowed for realism; UI must not assume tailored &gt; original |
| P1-018 | Mock has more tailored bullets than original | P0 | `SideBySideDiff` | Align by index or bullet ID; handle length mismatch without crash |
| P1-019 | Missing `company` on experience entry | P1 | Components | Show “Unknown company” fallback |
| P1-020 | Fake loading delay interrupted (user navigates away) | P2 | `/build` | Cancel is optional; no orphan errors in console |

---

## Phase 2 — LLM Integration

### 2A — Input & parsing

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P2-001 | Resume is not a resume (random text, poem) | P1 | `ResumeParserService` | ⚠️ Low-structure profile + warning banner; still attempt analyze |
| P2-002 | JD is not a job description (article, email) | P1 | `JDParserService` | ⚠️ Empty/minimal `requiredSkills`; warn “This may not be a job listing” |
| P2-003 | JD in non-English | P1 | JD parser prompt | ⚠️ Extract what possible; UI note; keywords may be weak |
| P2-004 | Resume with non-standard section names (“Impact”, “Highlights”) | P0 | `prompts/resume-parser.ts` | Map to nearest canonical section; preserve bullets in `experience` or `projects` |
| P2-005 | Multi-column PDF — scrambled text order | P0 | PDF parse path | Store `rawText`; show parse-quality warning; suggest paste plain text |
| P2-006 | PDF is image-only (scanned, no text layer) | P0 | `pdf-parse` | 🚫 `PARSE_FAILED`: “Could not extract text; paste resume as text” |
| P2-007 | Password-protected PDF | P0 | Upload handler | 🚫 `PARSE_FAILED` with specific message |
| P2-008 | Corrupt or zero-byte file upload | P0 | `POST /api/parse/resume` | 🚫 400 before LLM call |
| P2-009 | DOCX with complex tables/headers | P1 | `mammoth` | ⚠️ Messy text OK; LLM cleanup; warn user |
| P2-010 | Wrong MIME type (.pdf renamed to .docx) | P1 | Upload validation | 🚫 Reject or attempt parse + fail gracefully |
| P2-011 | File exceeds `MAX_UPLOAD_MB` | P0 | API | 🚫 413 with limit in message |
| P2-012 | Resume with only education, no experience | P0 | Orchestrator | Allow; tailoring focuses on projects/education/skills; gap analysis still runs |
| P2-013 | Resume with 15+ jobs / 100+ bullets | P1 | `lib/truncate.ts`, batching | Truncate oldest roles or cap bullets sent to LLM; warn “Large resume truncated” |
| P2-014 | JD with no clear required skills (vague posting) | P0 | JD extraction | `requiredSkills` empty; scoring relies on responsibilities/keywords; explain in score text |
| P2-015 | JD lists 50+ required skills | P1 | JD extraction + scoring | Cap array size in schema; deterministic layer uses top N by emphasis |
| P2-016 | Duplicate skills (“JS”, “JavaScript”) | P1 | `lib/scoring.ts` | Normalize lowercase; optional synonym map later |
| P2-017 | Dates malformed (“Present”, “2020 - now”) | P2 | Resume parser | Store as string; do not parse to Date objects in MVP |
| P2-018 | Contact info missing | P2 | UI | Tailoring unaffected; PDF may omit contact block |
| P2-019 | Unicode / smart quotes / bullets (•, –) | P0 | Parsers | Preserve meaning; normalize bullet chars before section split |
| P2-020 | HTML pasted into resume textarea | P1 | Text input | Strip tags or treat as text; no script execution |

### 2B — LLM & JSON

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P2-021 | LLM returns invalid JSON | P0 | `lib/llm.ts` | Retry once with repair prompt; then `LLM_INVALID_JSON` |
| P2-022 | LLM returns JSON with extra markdown fences | P0 | `lib/llm.ts` | Strip ` ```json ` wrappers before parse |
| P2-023 | LLM returns valid JSON but fails Zod | P0 | `lib/llm.ts` | Repair retry; then fail with partial log in `metadata.errors` |
| P2-024 | LLM omits required fields (null vs missing) | P0 | Zod schemas | Use `.default([])` / `.default("")` where sensible |
| P2-025 | LLM hallucinates extra fields | P2 | Zod | `.strip()` unknown keys |
| P2-026 | Groq rate limit (429) | P0 | `lib/llm.ts` | `RATE_LIMIT`, retryable: true, suggest wait |
| P2-027 | Groq timeout / 5xx | P0 | `lib/llm.ts` | `LLM_UNAVAILABLE`, retryable: true |
| P2-028 | Token limit exceeded mid-request | P0 | `lib/truncate.ts` | Truncate input; if still fails, split job (bullet batching) |
| P2-029 | Partial pipeline failure (JD ok, resume parse fails) | P0 | `orchestrator` | `status: "failed"`; do not leave half-valid run exposed as success |
| P2-030 | One experience entry rewrite fails in batch | P0 | `TailoringEngine` | Keep original bullets for that role; set `riskFlag` on entry; continue others |
| P2-031 | LLM returns empty `tailored` string for bullet | P0 | Tailoring | Fall back to `original`; `confidence: "low"` |
| P2-032 | LLM adds new employer in tailored bullet | P0 | Prompt + Phase 4 guard | Phase 2: prompt forbids; Phase 4: claim checker flags |
| P2-033 | LLM invents metrics (“increased revenue 40%”) | P0 | Prompt + Phase 4 | Same as P2-032 |
| P2-034 | LLM keyword-stuffs bullet (unreadable) | P1 | Prompt | Instruct max length; post-validate character count |
| P2-035 | Inconsistent scores across two calls (same input) | P1 | Match engine | Accept variance; show sub-scores + explanation, not single truth |
| P2-036 | `overallScore` not matching weighted sub-scores | P1 | `lib/scoring.ts` | Recompute deterministic overall; LLM explanation separate |
| P2-037 | Tailored score lower than original | P0 | UI `ScoreCard` | **Allowed** — display honestly; no forced monotonic increase |
| P2-038 | All bullets unchanged after tailor | P1 | UI | Show message “Minimal changes suggested”; still valid run |
| P2-039 | `confidence` missing from LLM bullet output | P0 | Zod / mapper | Default to `"medium"` |
| P2-040 | Concurrent `tailorRun` on same `runId` | P1 | API | Idempotent or lock: second call waits or returns existing result |

### 2C — Match engine & gaps

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P2-041 | Required skill in JD not in resume | P0 | Gap engine | Gap with `importance: high`, `canSafelyAdd: false` |
| P2-042 | Skill implied in resume but different wording | P1 | Scoring | Partial credit in deterministic layer; gap may be medium not high |
| P2-043 | Gap engine suggests “add experience” for false gap | P0 | `prompts/gap-analysis.ts` | `suggestedAction` must not auto-add to resume; “Add only if true” |
| P2-044 | Zero gaps returned for mismatched pair | P1 | Gap engine | Unlikely; if occurs, show “Review JD manually” |
| P2-045 | 30+ gaps returned | P1 | Gap engine + UI | Cap display at 15; sort by importance |
| P2-046 | Seniority mismatch (IC resume, Director JD) | P0 | Scoring + gaps | Low `seniorityScore`; gap explains; **do not** upgrade titles in tailor |
| P2-047 | Same skill in required and preferred | P2 | JD parser | Dedupe in normalization |
| P2-048 | Acronyms vs full terms (AWS vs Amazon Web Services) | P1 | `lib/scoring.ts` | Partial match optional; document limitation |

### 2D — Orchestrator & API

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P2-049 | `POST /api/runs` during ongoing run (same session) | P2 | API | New `runId` each time; no overwrite unless explicit |
| P2-050 | `POST tailor` when status is not `analyzed` | P0 | API | 🚫 409: “Run not ready for tailoring” |
| P2-051 | `POST tailor` when already `tailored` | P1 | API | Idempotent return existing or 409 with “Already tailored” |
| P2-052 | User closes tab during 45s LLM pipeline | P1 | Frontend | Run may complete server-side; returning with `runId` shows result via `GET` |
| P2-053 | Network drop mid-request | P0 | Frontend | Error + Retry button; don’t duplicate run on retry unless intended |
| P2-054 | `resumeText` and file upload both sent | P1 | Parse API | Prefer file; or 🚫 400 “Provide one input method” |
| P2-055 | Synthetic resume for tailored scoring malformed | P0 | Orchestrator | Build from `tailoredResume` + original structure; validate before score call |

### 2E — Frontend (Phase 2)

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P2-056 | Long-running analyze with no feedback | P0 | `/build` | Step labels: Parsing → Scoring → Gaps |
| P2-057 | Sample file missing from `public/samples` | P1 | Load sample button | Disable button or toast “Sample not available” |
| P2-058 | Parse warning banner ignored by user | P1 | `/build`, `/runs/[id]` | Persistent yellow Alert until dismissed |
| P2-059 | Sub-score display with undefined values | P0 | `ScoreCard` | Hide undefined sub-scores; show overall + explanation |

---

## Phase 3 — PDF Export

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P3-001 | Export when status is not `tailored` | P0 | `POST .../export` | 🚫 409 `RUN_NOT_READY` |
| P3-002 | Export when run not found | P0 | Export API | 404 |
| P3-003 | Missing `tailoredMatchScore` (tailor failed partially) | P0 | `pdf-models.ts` | Use original only in header or “N/A”; don’t crash PDF |
| P3-004 | Very long bullet (500+ chars) | P0 | HTML templates | CSS `word-wrap`; truncate in PDF with ellipsis optional |
| P3-005 | Very long gap list | P1 | Comparison template | Show top 10 + “and N more” |
| P3-006 | Special chars break PDF layout (`&`, `<`) | P0 | Template render | HTML-encode all user content |
| P3-007 | Emojis in resume | P1 | PDF renderer | Render if font supports; else strip with warning in dev |
| P3-008 | Playwright fails on Vercel serverless | P0 | Deploy | Use `@sparticuz/chromium` or switch to React PDF |
| P3-009 | PDF generation timeout (&gt;60s) | P0 | `lib/pdf.ts` | Abort; return 504; suggest smaller resume |
| P3-010 | Comparison PDF with 0 changed bullets | P1 | Template | Show “No bullet changes” in diff section |
| P3-011 | Mismatched bullet counts original vs tailored | P0 | `pdf-models.ts` | Pair by index; pad with empty row; mark unmatched |
| P3-012 | Missing company name in JD | P1 | PDF header | Use job title only: “Software Engineer — Comparison” |
| P3-013 | Missing job title in JD | P1 | PDF header | Use “Target Role” or company-only |
| P3-014 | User double-clicks export | P0 | `PDFExportButton` | Disable during generation; one download |
| P3-015 | Browser blocks popup download | P1 | Export | Use blob URL + `<a download>` attribute |
| P3-016 | `type` param invalid (not tailored/comparison) | P0 | Export API | 🚫 400 validation error |
| P3-017 | Large comparison PDF (&gt;10 pages) | P2 | Template | Page breaks between experience sections |
| P3-018 | Tailored PDF excludes education intentionally | P1 | Tailored template | Include education/certifications passthrough from original |
| P3-019 | Disclaimer text missing | P0 | Comparison template | **P0 demo blocker** — footer always present |
| P3-020 | Score arrow misleading (62 → 45) | P1 | Template | Show both numbers without “improvement” label when delta negative |

---

## Phase 4 — Guardrails & Validation

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P4-001 | New company name in tailored bullet | P0 | `lib/guardrails.ts` | `riskFlag`, `requiresUserConfirmation: true` |
| P4-002 | New university/certification invented | P0 | Guardrails | Same as P4-001 |
| P4-003 | New tool (e.g. “Kubernetes”) not in resume | P0 | Guardrails | Flag unless in `gapAnalysis` as suggested-only |
| P4-004 | Tool mentioned only in gap, added to bullet | P0 | Guardrails | 🚫 Flag — gaps are not evidence |
| P4-005 | Metric changed (30% → 50%) | P0 | Guardrails | Flag metric inflation |
| P4-006 | New metric where original had none | P0 | Guardrails | Flag — “unsupported metric” |
| P4-007 | Seniority inflation (“Led team of 20” from “assisted team”) | P0 | Guardrails | Keyword list + flag |
| P4-008 | False positive: legitimate acronym expansion | P1 | Guardrails | Tune allowlist; user can confirm |
| P4-009 | False negative: subtle fabrication | P1 | Guardrails + prompts | Accept limitation; disclaimer remains |
| P4-010 | Export with unconfirmed high-risk bullets | P0 | Export API | 🚫 `GUARDRAIL_BLOCKED` |
| P4-011 | User checks confirm box but edits bullet after | P1 | Review page | Reset confirmation on bullet edit |
| P4-012 | All bullets low risk — confirm still required? | P2 | UX | Single lightweight disclaimer; no checkbox if zero flags |
| P4-013 | `PATCH` bullet with XSS payload | P0 | Bullet PATCH API | Sanitize; Zod max length |
| P4-014 | Rate limit exceeded | P0 | Middleware | 429 + `retryable: true` |
| P4-015 | Zod rejects score of 101 from LLM | P0 | Schemas | Clamp or reject with repair |
| P4-016 | Empty `riskFlag` string vs undefined | P2 | UI | Treat empty as no risk |
| P4-017 | Guardrails run on mock Phase 1 data | P2 | Tests | Skip until Phase 2+ real tailor |
| P4-018 | Re-tailor after user confirmed old version | P0 | Orchestrator | Clear confirmations; re-run guardrails |
| P4-019 | IP rate limit bypass via multiple tabs | P2 | Rate limit | IP-based sufficient for MVP |
| P4-020 | Logs contain full resume PII | P0 | Logging | Log only `runId`, step, token count — redact body |

### Phase 4 — Claim checker test cases

| Input | Expected |
|-------|----------|
| Original: “Built React dashboard” / Tailored: “Built React dashboard with Kubernetes” | Flag (new tool) |
| Original: “Improved latency” / Tailored: “Reduced latency 40%” | Flag (new metric) |
| Original: “Intern at Google” / Tailored: “Software Engineer at Google” | Flag (title inflation) |
| Original: “Used Python” / Tailored: “Used Python and Django” | Flag if Django absent everywhere |
| Identical bullet text | No flag |

---

## Phase 5 — Polish & Demo Readiness

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| P5-001 | Demo sample resume/JD out of sync | P0 | `public/samples` | Curated pair with expected score improvement |
| P5-002 | “Try demo” on slow network | P1 | Landing | Loading state while fetching samples |
| P5-003 | Demo run in production costs API $ | P1 | Deploy | Optional demo mode flag or cached demo `runId` |
| P5-004 | E2E flaky on PDF download | P1 | Playwright | Wait for download event; timeout 30s |
| P5-005 | Mobile narrow screen — side-by-side unusable | P0 | Review page | Stack columns vertically &lt; 768px |
| P5-006 | Invalid `runId` bookmarked from old deploy | P1 | 404 page | Friendly message + CTA |
| P5-007 | README env instructions wrong | P1 | README | Copy from `.env.example` |
| P5-008 | Vercel env vars not set in preview deploy | P0 | CI/CD | Preview shows banner “LLM not configured” |
| P5-009 | Real JD contains company confidential info | P2 | Demo docs | Anonymize sample in repo |
| P5-010 | User expects ATS guarantee from marketing copy | P0 | Landing, ScoreCard | Explicit “not ATS guarantee” copy |
| P5-011 | Screenshot of PDF stale after UI change | P2 | Landing | Regenerate on release |
| P5-012 | Empty state on first visit `/runs` without id | P1 | Routing | Redirect `/runs` → `/build` |
| P5-013 | Hydration mismatch (dates, random ids) | P0 | Next.js pages | Generate `runId` server-side only in API |
| P5-014 | Cold start + LLM &gt; 60s Vercel limit | P0 | Deploy | Increase function timeout or split analyze/tailor endpoints |
| P5-015 | Demo bullet count too large for slides | P2 | Sample data | 2–3 roles, 2–4 bullets each for clean PDF |

---

## Cross-Phase & Global

### Security

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| X-001 | XSS via resume text in innerHTML | P0 | PDF + UI | Never unsanitized HTML |
| X-002 | SSRF if URL JD added post-MVP | P2 | Future URL fetch | Blocklist internal IPs |
| X-003 | API key leaked in client bundle | P0 | Build | Verify no `GROQ_API_KEY` in `.next/static` |
| X-004 | CSRF on API routes | P2 | Same-origin MVP | SameSite cookies if auth added |

### Data & state

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| X-005 | `TailoringRun` JSON circular reference | P2 | Store | Serialize plain objects only |
| X-006 | Stale `runId` after serverless cold start | P0 | run-store | Document; migrate to DB for prod |
| X-007 | User refreshes during tailor | P1 | UI | Poll `GET /api/runs/:id` or show resume button |

### Product / legal

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| X-008 | User exports without reading disclaimer | P0 | Export flow | Checkbox + PDF footer |
| X-009 | Discriminatory JD content | P2 | — | No special handling MVP; terms of use later |
| X-010 | GDPR — resume stored without consent | P1 | Storage | Session-only MVP; privacy note in README |

### Performance

| ID | Scenario | Priority | Where | Expected behavior |
|----|----------|----------|-------|-------------------|
| X-011 | Analyze + tailor in one request (timeout) | P0 | API design | **Separate** endpoints per implementation plan |
| X-012 | 10 parallel LLM calls (cost spike) | P0 | TailoringEngine | Concurrency cap = 3 |
| X-013 | Enormous gap JSON payload to client | P1 | API response | Cap gaps array server-side |

---

## Quick Reference Matrix

| Area | Highest-risk edge cases | Phase to implement |
|------|-------------------------|-------------------|
| Empty input | P1-001, P1-002 | 1 |
| Invalid JSON / LLM | P2-021 – P2-023 | 2 |
| PDF parse failure | P2-005 – P2-007 | 2 |
| Fabrication | P2-032, P4-001 – P4-007 | 2 prompt, 4 guard |
| Score honesty | P2-037, P4-014 copy | 2, 4 |
| Export gate | P3-001, P4-010 | 3, 4 |
| Serverless PDF | P3-008, P5-014 | 3, 5 |
| Session loss | P0-005, X-006 | 0, 5 docs |

---

## Phase Checklist (Before Marking Phase Done)

### Phase 0
- [ ] Schemas parse empty/minimal fixtures
- [ ] No client-side secrets

### Phase 1
- [ ] P1-001 – P1-007 handled
- [ ] Mock validates against Zod

### Phase 2
- [ ] P2-021 – P2-023 LLM retry path tested
- [ ] P2-005, P2-014 parsing warnings
- [ ] P2-037 score regression UI ok
- [ ] P2-050, P2-051 API state guards

### Phase 3
- [ ] P3-001, P3-006, P3-019
- [ ] Deployed PDF works (P3-008)

### Phase 4
- [ ] P4-001 – P4-007 unit tests
- [ ] P4-010 export block
- [ ] P4-020 no PII logs

### Phase 5
- [ ] P5-001 demo pair
- [ ] P5-005 mobile layout
- [ ] P5-010 ATS disclaimer

---

## Adding New Edge Cases

When you discover a bug in development:

1. Add a row to the appropriate phase table with the next ID.  
2. Implement **Expected behavior** before closing the task.  
3. Add a test or manual step in [implementation-plan.md](./implementation-plan.md) testing section if recurring.

---

*Document version: 1.0 — aligned with [implementation-plan.md](./implementation-plan.md) phases 0–5.*
