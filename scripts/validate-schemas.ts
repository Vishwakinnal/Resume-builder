import { readFileSync } from "fs";
import { join } from "path";
import {
  gapAnalysisSchema,
  jobDescriptionProfileSchema,
  matchScoreSchema,
  resumeProfileSchema,
  tailoringRunSchema,
} from "../lib/schemas";
import { computeOverallScore } from "../lib/scoring";
import { createRun, getRun, updateRun, clearAllRuns, isValidTransition } from "../lib/run-store";
import {
  buildMockAnalyzedRun,
  applyMockTailoring,
  mockTailoredResume,
} from "../lib/mocks/tailoring-run.mock";
import { tailoredResumeSchema } from "../lib/schemas";

const root = join(__dirname, "..");

function loadJson(name: string): unknown {
  return JSON.parse(readFileSync(join(root, "fixtures", name), "utf-8"));
}

let passed = 0;
let failed = 0;

function ok(label: string) {
  passed++;
  console.log(`  ✓ ${label}`);
}

function fail(label: string, err: unknown) {
  failed++;
  console.error(`  ✗ ${label}`);
  console.error(`    ${err instanceof Error ? err.message : String(err)}`);
}

console.log("Validating Zod schemas against fixtures...\n");

try {
  const runFixture = loadJson("valid-tailoring-run.json") as { resume: unknown };
  resumeProfileSchema.parse(runFixture.resume);
  ok("resumeProfileSchema (from valid-tailoring-run.json)");
} catch (e) {
  fail("resumeProfileSchema (from valid-tailoring-run.json)", e);
}

try {
  resumeProfileSchema.parse(loadJson("empty-experience-resume.json"));
  ok("resumeProfileSchema (empty-experience-resume.json)");
} catch (e) {
  fail("resumeProfileSchema (empty-experience-resume.json)", e);
}

try {
  jobDescriptionProfileSchema.parse(loadJson("minimal-jd.json"));
  ok("jobDescriptionProfileSchema (minimal-jd.json)");
} catch (e) {
  fail("jobDescriptionProfileSchema (minimal-jd.json)", e);
}

try {
  const run = tailoringRunSchema.parse(loadJson("valid-tailoring-run.json"));
  ok("tailoringRunSchema (valid-tailoring-run.json)");
  if (run.originalMatchScore) {
    matchScoreSchema.parse(run.originalMatchScore);
    ok("matchScoreSchema (nested)");
  }
  if (run.gapAnalysis) {
    gapAnalysisSchema.parse(run.gapAnalysis);
    ok("gapAnalysisSchema (nested)");
  }
} catch (e) {
  fail("tailoringRunSchema", e);
}

console.log("\nValidating run-store...");
clearAllRuns();
try {
  const fixture = tailoringRunSchema.parse(loadJson("valid-tailoring-run.json"));
  const { id: _id, createdAt: _createdAt, ...fixtureWithoutIds } = fixture;
  const created = createRun(fixtureWithoutIds);
  ok(`createRun (${created.id})`);

  const fetched = getRun(created.id);
  if (fetched.status === "analyzed") ok("getRun");

  updateRun(created.id, { status: "tailored", tailoredMatchScore: fixture.originalMatchScore });
  ok("updateRun analyzed → tailored");

  if (!isValidTransition("tailored", "draft")) ok("invalid transition rejected by helper");
} catch (e) {
  fail("run-store", e);
} finally {
  clearAllRuns();
}

console.log("\nValidating scoring helper...");
const overall = computeOverallScore({
  skillCoverageScore: 70,
  responsibilityAlignmentScore: 55,
  keywordScore: 60,
  seniorityScore: 65,
});
if (overall >= 0 && overall <= 100) {
  ok(`computeOverallScore → ${overall}`);
} else {
  fail("computeOverallScore range", new Error(`got ${overall}`));
}

console.log("\nValidating Phase 1 mocks...");
try {
  tailoredResumeSchema.parse(mockTailoredResume);
  ok("mockTailoredResume");

  const mockRun = createRun(buildMockAnalyzedRun("resume text", "jd text"));
  ok("buildMockAnalyzedRun");

  const tailored = applyMockTailoring(mockRun);
  if (tailored.status === "tailored" && tailored.tailoredResume) {
    ok("applyMockTailoring");
  } else {
    fail("applyMockTailoring", new Error("missing tailored fields"));
  }
} catch (e) {
  fail("Phase 1 mocks", e);
} finally {
  clearAllRuns();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
