import { resumeProfileSchema } from "@/lib/schemas";
import { TRUTHFULNESS_RULES, jsonInstruction } from "./shared";

export const VERSION = "resume-parser-v1";

const SCHEMA_HINT = `{
  "contact": { "name"?, "email"?, "phone"?, "location"?, "links"? },
  "summary": string,
  "skills": string[],
  "experience": [{ "company", "title", "startDate"?, "endDate"?, "bullets": string[] }],
  "projects": [{ "name", "description"?, "bullets", "technologies" }],
  "education": [{ "institution", "degree"?, "field"?, "startDate"?, "endDate"?, "bullets" }],
  "certifications": [{ "name", "issuer"?, "date"? }]
}`;

export const systemPrompt = `You parse resume plain text into structured JSON.
Preserve all factual content. Do not add employers, skills, or metrics not in the source.
${TRUTHFULNESS_RULES}
${jsonInstruction(SCHEMA_HINT)}`;

export function buildUserPrompt(resumeText: string): string {
  return `Parse this resume into structured JSON:\n\n${resumeText}`;
}

export const responseSchema = resumeProfileSchema;
