# Resume Shapeshifter

Resume Shapeshifter is a portfolio-ready, full-stack Next.js application designed to perform honest, Zod-validated resume tailoring. It scores job description alignment, highlights gaps without fabricating skills, rewrites bullet points with strict truthfulness guardrails, and exports side-by-side comparison proof PDFs.

## Core Features

- **Semantic Match Scoring:** Computes overall matching alignment, along with sub-scores for skills, responsibilities, keywords, and seniority levels.
- **Truthfulness Guardrails:** Evaluates tailored output against the original resume using rules to catch:
  - `NEW_ENTITY`: Unconfirmed company names or organizations.
  - `NEW_TOOL`: Skills or libraries introduced without evidence.
  - `NEW_METRIC` & `METRIC_INFLATION`: Invented or exaggerated quantitative metrics.
  - `SENIORITY_INFLATION`: Artificially elevated leadership roles (e.g. *intern* to *lead*).
- **Interactive Review Interface:** Compare original and tailored experience bullets side-by-side, edit bullets inline to re-score matching, and confirm accuracy to unlock downloads.
- **Comparison Proof PDF:** Stream customized ATS-friendly resumes and side-by-side audit documents directly to your local file system.
- **Progress Tracking Stepper:** A step-by-step progress stepper displays parsing, scoring, and analysis status in real-time.

## Project Documentation

- [Problem Statement](./Problem-Statement.md)
- [Architecture Details](./docs/architecture.md)
- [Edge Cases Matrix](./docs/edge-case.md)
- [Implementation Plan](./docs/implementation-plan.md)

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` into a local environment file:
```bash
cp .env.example .env.local
```
Provide your Groq API key:
```env
GROQ_API_KEY=gsk_your_key_here
LLM_MODEL=llama-3.3-70b-versatile
GROQ_BASE_URL=https://api.groq.com
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Testing & Verification

We provide multiple validation scripts to test our deterministic scoring engine, Zod models, and guardrails:

| Script Command | Description |
|----------------|-------------|
| `npm run validate:schemas` | Validates Zod schemas against sample fixtures and run-store state transitions. |
| `npm run test:scoring` | Tests deterministic scoring weights on known mock alignments. |
| `npm run test:guardrails` | Tests claim-checking rules against positive/negative fixtures. |
| `npx tsx scripts/test-e2e.ts` | Kicks off a full E2E pipeline run against the local server (requires `npm run dev` to be running). |
| `npm run build` | Confirms Next.js compilation and type-checking are correct. |

---

## Privacy & Security

- **In-Memory Storage:** All runs are stored in-memory during the current session. Restarting the server clears all active runs, and invalid `runId` requests will gracefully trigger the custom 404 handler.
- **PII Protection:** Server logs capture token usages, timing metrics, and step completions, but never print raw resume content or PII.
