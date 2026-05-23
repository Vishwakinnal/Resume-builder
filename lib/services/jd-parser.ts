import { callStructuredPrompt } from "@/lib/llm";
import * as prompt from "@/prompts/jd-extraction";
import type { JobDescriptionProfile } from "@/lib/types";
import { normalizeJobDescription } from "@/lib/normalize";

export async function parseJobDescription(jdText: string): Promise<JobDescriptionProfile> {
  const parsed = await callStructuredPrompt({
    system: prompt.systemPrompt,
    user: prompt.buildUserPrompt(jdText),
    schema: prompt.responseSchema,
    schemaHint: "JobDescriptionProfile",
    promptVersion: prompt.VERSION,
  });

  return normalizeJobDescription({ ...parsed, rawText: jdText });
}
