import { z } from "zod";
import { bulletChangeSchema } from "@/lib/schemas";
import { TRUTHFULNESS_RULES, jsonInstruction } from "./shared";

export const VERSION = "bullet-rewriter-v1";

export const bulletChangesResponseSchema = z.object({
  bullets: z.array(bulletChangeSchema),
});

const SCHEMA_HINT = `{
  "bullets": [{
    "original": string (exact original bullet),
    "tailored": string,
    "changeReason": string,
    "keywordsAddressed": string[],
    "confidence": "high" | "medium" | "low",
    "riskFlag": string (optional, if rewrite may overstate),
    "requiresUserConfirmation": boolean (optional)
  }]
}`;

export const systemPrompt = `You rewrite resume experience bullets to better align with a target job description.
Preserve truth: same employer, role scope, and metrics. Improve wording and JD-relevant keywords only when supported.
${TRUTHFULNESS_RULES}
${jsonInstruction(SCHEMA_HINT)}`;

export function buildUserPrompt(input: {
  company: string;
  title: string;
  bullets: string[];
  jdJson: string;
  resumeEvidence: string;
}): string {
  return `Rewrite these experience bullets for ${input.title} at ${input.company}.

Original bullets (return one tailored bullet per original, same order):
${input.bullets.map((b, i) => `${i + 1}. ${b}`).join("\n")}

Target job (JSON):
${input.jdJson}

Resume evidence (skills + summary — do not contradict):
${input.resumeEvidence}`;
}

export const responseSchema = bulletChangesResponseSchema;
