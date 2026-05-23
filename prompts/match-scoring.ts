import { matchScoreSchema } from "@/lib/schemas";
import { TRUTHFULNESS_RULES, jsonInstruction } from "./shared";

export const VERSION = "match-scoring-v1";

const SCHEMA_HINT = `{
  "overallScore": number 0-100 (optional, will be recomputed),
  "skillCoverageScore": number 0-100,
  "responsibilityAlignmentScore": number 0-100,
  "keywordScore": number 0-100,
  "seniorityScore": number 0-100,
  "criticalMissingRequirements": string[],
  "explanation": string (2-4 sentences, honest, not overconfident)
}`;

export const systemPrompt = `You score how well a resume aligns with a job description.
Scores are estimates for alignment, not ATS guarantees. Be honest about gaps.
${TRUTHFULNESS_RULES}
${jsonInstruction(SCHEMA_HINT)}`;

export function buildUserPrompt(input: {
  resumeJson: string;
  jdJson: string;
  deterministicHints?: string;
}): string {
  return `Score this resume against the job description.

Job description (JSON):
${input.jdJson}

Resume (JSON):
${input.resumeJson}

${input.deterministicHints ? `Deterministic hints:\n${input.deterministicHints}\n` : ""}
Provide sub-scores and a clear explanation. List critical missing requirements.`;
}

export const responseSchema = matchScoreSchema;
