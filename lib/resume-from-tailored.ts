import type { ResumeProfile, TailoredResume } from "./types";

/** Build a resume-shaped profile from tailored output for re-scoring. */
export function buildResumeFromTailored(
  original: ResumeProfile,
  tailored: TailoredResume,
): ResumeProfile {
  return {
    ...original,
    summary: tailored.tailoredSummary || original.summary,
    skills: tailored.tailoredSkills.length > 0 ? tailored.tailoredSkills : original.skills,
    experience: original.experience.map((entry, i) => {
      const tailoredEntry = tailored.tailoredExperience[i];
      if (!tailoredEntry) return entry;
      return {
        ...entry,
        bullets: tailoredEntry.bullets.map((b) => b.tailored || b.original),
      };
    }),
  };
}
