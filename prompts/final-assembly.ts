import { z } from "zod";
import { TRUTHFULNESS_RULES, jsonInstruction } from "./shared";

export const VERSION = "final-assembly-v1";

export const finalAssemblyResponseSchema = z.object({
  tailoredSummary: z.string(),
  tailoredSkills: z.array(z.string()).max(40),
});

const SCHEMA_HINT = `{
  "tailoredSummary": string (2-3 sentences, truthful),
  "tailoredSkills": string[] (reorder/emphasize existing skills, do not invent)
}`;

export const systemPrompt = `You write a tailored resume summary and skills list for a job target.
Use only skills and themes evidenced in the resume. Do not add new technologies.
${TRUTHFULNESS_RULES}
${jsonInstruction(SCHEMA_HINT)}`;

export function buildUserPrompt(input: {
  resumeJson: string;
  jdJson: string;
  tailoredBulletsSummary: string;
}): string {
  return `Create a tailored professional summary and skills list.

Job description (JSON):
${input.jdJson}

Original resume (JSON):
${input.resumeJson}

Tailored bullets (for context):
${input.tailoredBulletsSummary}`;
}

export const responseSchema = finalAssemblyResponseSchema;
