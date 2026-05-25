# Resume Shapeshifter — Deployment Plan

This guide outlines the deployment strategy, environment configuration, and verification steps required to deploy the **Resume Shapeshifter** application to **Vercel**.

---

## 1. Deployment Architecture

Resume Shapeshifter is built using Next.js 15 (App Router), which aligns natively with Vercel's hosting platform.

- **Frontend & API Routes:** Deployed as serverless edge/lambda functions.
- **PDF Generation:** We use `@react-pdf/renderer` (pure JavaScript/React rendering). Unlike Chromium-based engines (e.g. Playwright or Puppeteer), this does not bundle heavy binaries and easily fits within Vercel's serverless function size limit (50MB).
- **Session State Storage:** The MVP currently utilizes an **in-memory Map** in [run-store.ts](file:///c:/Users/Vishwanath/Desktop/Resume-builder-project/lib/run-store.ts) to store tailoring runs. 
  > [!WARNING]
  > Because Vercel serverless instances are ephemeral and spin down on idle, active session data will be lost when a serverless function restarts. For production environments, it is highly recommended to migrate the storage layer to a persistent database (e.g., Supabase or PostgreSQL) as outlined in [Section 6](#6-production-persistence-recommendation).

---

## 2. Prerequisites

1. A **GitHub**, **GitLab**, or **Bitbucket** repository containing the project.
2. A **Vercel** account linked to your git provider.
3. A **Groq API Key** (from [console.groq.com](https://console.groq.com/keys)).

---

## 3. Environment Variables Configuration

The following variables must be configured in Vercel's project dashboard under **Project Settings > Environment Variables**:

| Variable Name | Type | Description | Example / Recommended Value |
|---------------|------|-------------|----------------------------|
| `GROQ_API_KEY` | Secret | Required. Authenticates calls to the Groq API. | `gsk_...` |
| `LLM_MODEL` | String | Required. Determines the JSON-capable LLM model to target. | `llama-3.3-70b-versatile` |
| `GROQ_BASE_URL` | String | Optional. Overrides the Groq endpoint base URL. | `https://api.groq.com` |
| `MAX_UPLOAD_MB` | String | Optional. Limit for PDF uploads in megabytes. | `10` |
| `MAX_INPUT_CHARS` | String | Optional. Maximum character length for text inputs. | `100000` |
| `RATE_LIMIT_PER_HOUR` | String | Optional. Maximum requests per hour per IP. | `20` |

---

## 4. Step-by-Step Deployment Guide

### Method A: Git Integration (Recommended)
This enables automatic preview deployments on pull requests and production updates on push to `main`.

1. **Commit and Push Code:**
   Ensure all changes are saved and pushed to your remote repository:
   ```bash
   git add .
   git commit -m "docs: add deployment plan"
   git push origin main
   ```
2. **Import Project to Vercel:**
   - Go to [vercel.com/new](https://vercel.com/new).
   - Locate your repository in the list and click **Import**.
3. **Configure Project Settings:**
   - **Framework Preset:** Next.js (automatically detected).
   - **Build & Development Settings:** Leave as defaults.
   - **Environment Variables:** Paste the required variables from your local `.env.local` file (see Section 3).
4. **Deploy:**
   - Click **Deploy**. Vercel will build the static pages, bundle the API routes, and provide a public deployment URL (e.g. `https://resume-shapeshifter.vercel.app`).

### Method B: Vercel CLI Deployment
1. **Install Vercel CLI globally:**
   ```bash
   npm install -g vercel
   ```
2. **Link and deploy:**
   ```bash
   vercel
   ```
   *Follow the terminal prompts to link your workspace to a Vercel project.*
3. **Add Environment Variables:**
   ```bash
   vercel env add GROQ_API_KEY
   vercel env add LLM_MODEL
   ```
4. **Deploy to production:**
   ```bash
   vercel --prod
   ```

---

## 5. Post-Deployment Verification Checklist

Once Vercel reports a successful build, verify the following:

- [ ] **Home Page:** Access your deployment URL and verify that the landing page renders correctly.
- [ ] **One-Click Demo:** Click **Try Live Demo** and ensure the sample assets populate correctly.
- [ ] **LLM Integration:** Paste a resume and job description, then click **Analyze Match**. Verify that the step-by-step progress stepper runs and the results load without timeouts.
- [ ] **Guardrails and PDF Stream:** Generate a tailored resume, verify that unconfirmed high-risk changes block downloads, check the confirmation box, and verify that the tailored and comparison PDFs stream successfully.

---

## 6. Production Persistence Recommendation

To transition this MVP from a demo into a production-grade service, replace the in-memory store in `lib/run-store.ts` with a database client:

1. **Database Option:** [Supabase](https://supabase.com) (PostgreSQL) is the most natural fit for Vercel environments.
2. **Schema Migration:** Create a `runs` table with a JSONB column to store the serialized `TailoringRun` object.
3. **Update Store Implementation:**
   Replace the methods in `lib/run-store.ts` with asynchronous database queries:
   ```typescript
   // Example adaptation for Supabase client
   export async function getRun(id: string): Promise<TailoringRun> {
     const { data, error } = await supabase
       .from('runs')
       .select('data')
       .eq('id', id)
       .single();
     
     if (error || !data) throw new RunNotFoundError();
     return data.data;
   }
   ```
