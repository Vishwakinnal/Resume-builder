import { callStructuredPrompt } from "@/lib/llm";
import * as prompt from "@/prompts/resume-parser";
import type { ResumeProfile } from "@/lib/types";
import { normalizeResume } from "@/lib/normalize";

export async function parseResume(resumeText: string): Promise<ResumeProfile> {
  const parsed = await callStructuredPrompt({
    system: prompt.systemPrompt,
    user: prompt.buildUserPrompt(resumeText),
    schema: prompt.responseSchema,
    schemaHint: "ResumeProfile",
    promptVersion: prompt.VERSION,
  });

  return normalizeResume({ ...parsed, rawText: resumeText });
}
