/** Included in every LLM system prompt (architecture §7.4). */
export const TRUTHFULNESS_RULES = `
TRUTHFULNESS RULES (mandatory):
- Never invent employers, degrees, certifications, tools, metrics, or seniority the source text does not support.
- Use only evidence from the provided resume or job description.
- Do not add keywords that contradict the candidate's actual experience level.
- Output valid JSON only, no markdown fences or commentary outside JSON.
`.trim();

export function jsonInstruction(schemaHint: string): string {
  return `Respond with a single JSON object matching this structure:\n${schemaHint}`;
}
