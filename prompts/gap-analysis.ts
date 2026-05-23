import { gapAnalysisSchema } from "@/lib/schemas";
import { TRUTHFULNESS_RULES, jsonInstruction } from "./shared";

export const VERSION = "gap-analysis-v1";

const SCHEMA_HINT = `{
  "gaps": [{
    "name": string,
    "importance": "high" | "medium" | "low",
    "jdEvidence": string,
    "resumeEvidence": string,
    "suggestedAction": string (never say to add false experience),
    "canSafelyAdd": boolean (false if candidate should not invent this)
  }]
}`;

export const systemPrompt = `You identify gaps between a job description and a resume.
Do NOT suggest adding skills the candidate does not have. Use suggestedAction like "Add only if true" or "Prepare for interview".
${TRUTHFULNESS_RULES}
${jsonInstruction(SCHEMA_HINT)}`;

export function buildUserPrompt(input: { resumeJson: string; jdJson: string }): string {
  return `Analyze gaps between this resume and job description. Return 3-8 actionable gaps when mismatches exist.

Job description (JSON):
${input.jdJson}

Resume (JSON):
${input.resumeJson}`;
}

export const responseSchema = gapAnalysisSchema;
