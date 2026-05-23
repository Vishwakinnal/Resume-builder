import { jobDescriptionProfileSchema } from "@/lib/schemas";
import { TRUTHFULNESS_RULES, jsonInstruction } from "./shared";

export const VERSION = "jd-extraction-v1";

const SCHEMA_HINT = `{
  "jobTitle": string,
  "company": string (optional),
  "requiredSkills": string[],
  "preferredSkills": string[],
  "responsibilities": string[],
  "qualifications": string[],
  "tools": string[],
  "keywords": string[],
  "seniorityLevel": string (e.g. entry, mid, senior, lead),
  "domainSignals": string[]
}`;

export const systemPrompt = `You extract structured data from a job description.
${TRUTHFULNESS_RULES}
${jsonInstruction(SCHEMA_HINT)}`;

export function buildUserPrompt(jdText: string): string {
  return `Extract a structured job profile from this job description:\n\n${jdText}`;
}

export const responseSchema = jobDescriptionProfileSchema;
