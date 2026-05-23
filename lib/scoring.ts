import { callStructuredPrompt } from "@/lib/llm";
import { resumeToSearchableText } from "@/lib/normalize";
import * as matchPrompt from "@/prompts/match-scoring";
import type { JobDescriptionProfile, MatchScore, ResumeProfile } from "./types";

/** Weights documented in architecture.md §6.2 */
export const SCORE_WEIGHTS = {
  skillCoverage: 0.35,
  responsibilityAlignment: 0.25,
  keyword: 0.2,
  seniority: 0.2,
} as const;

export function computeOverallScore(sub: {
  skillCoverageScore: number;
  responsibilityAlignmentScore: number;
  keywordScore: number;
  seniorityScore: number;
}): number {
  const raw =
    sub.skillCoverageScore * SCORE_WEIGHTS.skillCoverage +
    sub.responsibilityAlignmentScore * SCORE_WEIGHTS.responsibilityAlignment +
    sub.keywordScore * SCORE_WEIGHTS.keyword +
    sub.seniorityScore * SCORE_WEIGHTS.seniority;
  return Math.round(Math.min(100, Math.max(0, raw)));
}

function normalizeToken(value: string): string {
  return value.toLowerCase().trim();
}

function tokenMatches(haystack: string, needle: string): boolean {
  const n = normalizeToken(needle);
  if (n.length < 2) return false;
  return haystack.includes(n);
}

function coverageScore(items: string[], haystack: string): number {
  if (items.length === 0) return 50;
  const matched = items.filter((item) => tokenMatches(haystack, item)).length;
  return Math.round((matched / items.length) * 100);
}

export function computeDeterministicScores(resume: ResumeProfile, jd: JobDescriptionProfile) {
  const haystack = resumeToSearchableText(resume);

  const requiredCoverage = coverageScore(jd.requiredSkills, haystack);
  const preferredCoverage = coverageScore(jd.preferredSkills, haystack);
  const skillCoverageScore = Math.round(requiredCoverage * 0.7 + preferredCoverage * 0.3);

  const keywordItems = [...jd.keywords, ...jd.tools];
  const keywordScore = coverageScore(keywordItems, haystack);

  return { skillCoverageScore, keywordScore };
}

export async function scoreResumeAgainstJd(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): Promise<MatchScore> {
  const deterministic = computeDeterministicScores(resume, jd);

  const llmScore = await callStructuredPrompt({
    system: matchPrompt.systemPrompt,
    user: matchPrompt.buildUserPrompt({
      resumeJson: JSON.stringify(resume, null, 2),
      jdJson: JSON.stringify(jd, null, 2),
      deterministicHints: `Deterministic skill coverage: ${deterministic.skillCoverageScore}, keyword overlap: ${deterministic.keywordScore}. Use these as anchors; adjust responsibility and seniority based on evidence.`,
    }),
    schema: matchPrompt.responseSchema,
    schemaHint: "MatchScore",
    promptVersion: matchPrompt.VERSION,
  });

  const skillCoverageScore = Math.round(
    (deterministic.skillCoverageScore + llmScore.skillCoverageScore) / 2,
  );
  const keywordScore = Math.round((deterministic.keywordScore + llmScore.keywordScore) / 2);

  const merged = {
    skillCoverageScore,
    responsibilityAlignmentScore: llmScore.responsibilityAlignmentScore,
    keywordScore,
    seniorityScore: llmScore.seniorityScore,
    criticalMissingRequirements: llmScore.criticalMissingRequirements,
    explanation: llmScore.explanation,
  };

  return {
    ...merged,
    overallScore: computeOverallScore(merged),
  };
}
