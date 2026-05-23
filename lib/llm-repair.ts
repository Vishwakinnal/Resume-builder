export const REPAIR_SYSTEM_PROMPT = `You fix invalid JSON to match the required schema exactly.
Return only valid JSON. Do not invent resume or job content. Preserve all factual content from the broken output.`;

export function buildRepairUserPrompt(invalidOutput: string, schemaHint: string, zodError: string): string {
  return `The previous response failed validation.

Schema:
${schemaHint}

Validation errors:
${zodError}

Invalid output:
${invalidOutput.slice(0, 12000)}

Return corrected JSON only.`;
}
