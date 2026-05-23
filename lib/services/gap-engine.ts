import { callStructuredPrompt } from "@/lib/llm";
import * as prompt from "@/prompts/gap-analysis";
import type { GapAnalysis, JobDescriptionProfile, ResumeProfile } from "@/lib/types";

export async function analyzeGaps(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): Promise<GapAnalysis> {
  return callStructuredPrompt({
    system: prompt.systemPrompt,
    user: prompt.buildUserPrompt({
      resumeJson: JSON.stringify(resume, null, 2),
      jdJson: JSON.stringify(jd, null, 2),
    }),
    schema: prompt.responseSchema,
    schemaHint: "GapAnalysis",
    promptVersion: prompt.VERSION,
  });
}
