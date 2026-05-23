import { runPool } from "@/lib/async-pool";
import { callStructuredPrompt } from "@/lib/llm";
import type {
  BulletChange,
  JobDescriptionProfile,
  ResumeProfile,
  TailoredResume,
} from "@/lib/types";
import * as bulletPrompt from "@/prompts/bullet-rewriter";
import * as assemblyPrompt from "@/prompts/final-assembly";

const BULLET_CONCURRENCY = 3;

async function rewriteExperienceBullets(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
  company: string,
  title: string,
  bullets: string[],
): Promise<BulletChange[]> {
  if (bullets.length === 0) return [];

  const { bullets: rewritten } = await callStructuredPrompt({
    system: bulletPrompt.systemPrompt,
    user: bulletPrompt.buildUserPrompt({
      company,
      title,
      bullets,
      jdJson: JSON.stringify(jd, null, 2),
      resumeEvidence: `${resume.summary}\nSkills: ${resume.skills.join(", ")}`,
    }),
    schema: bulletPrompt.responseSchema,
    schemaHint: "BulletChange[]",
    promptVersion: bulletPrompt.VERSION,
  });

  return bullets.map((original, i) => {
    const match = rewritten[i];
    if (match && match.original.trim() === original.trim()) {
      return match;
    }
    if (match) {
      return { ...match, original };
    }
    return {
      original,
      tailored: original,
      changeReason: "No change suggested",
      keywordsAddressed: [],
      confidence: "high" as const,
    };
  });
}

export async function tailorResume(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): Promise<TailoredResume> {
  const tailoredExperience = await runPool(
    resume.experience,
    BULLET_CONCURRENCY,
    async (entry) => ({
      company: entry.company,
      title: entry.title,
      bullets: await rewriteExperienceBullets(
        resume,
        jd,
        entry.company,
        entry.title,
        entry.bullets,
      ),
    }),
  );

  const tailoredBulletsSummary = tailoredExperience
    .flatMap((e) => e.bullets.map((b) => `- ${b.tailored}`))
    .join("\n");

  const assembly = await callStructuredPrompt({
    system: assemblyPrompt.systemPrompt,
    user: assemblyPrompt.buildUserPrompt({
      resumeJson: JSON.stringify(resume, null, 2),
      jdJson: JSON.stringify(jd, null, 2),
      tailoredBulletsSummary,
    }),
    schema: assemblyPrompt.responseSchema,
    schemaHint: "tailoredSummary + tailoredSkills",
    promptVersion: assemblyPrompt.VERSION,
  });

  return {
    tailoredSummary: assembly.tailoredSummary,
    tailoredSkills: assembly.tailoredSkills,
    tailoredExperience,
  };
}
