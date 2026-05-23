import type { JobDescriptionProfile, ResumeProfile } from "./types";

export function normalizeResume(profile: ResumeProfile): ResumeProfile {
  return {
    ...profile,
    experience: profile.experience.map((entry) => ({
      ...entry,
      company: entry.company?.trim() || "Unknown Company",
      title: entry.title?.trim() || "Role",
      bullets: entry.bullets ?? [],
    })),
    projects: profile.projects.map((p) => ({
      ...p,
      name: p.name?.trim() || "Project",
      bullets: p.bullets ?? [],
      technologies: p.technologies ?? [],
    })),
    education: profile.education.map((e) => ({
      ...e,
      institution: e.institution?.trim() || "Institution",
      bullets: e.bullets ?? [],
    })),
    certifications: profile.certifications.map((c) => ({
      ...c,
      name: c.name?.trim() || "Certification",
    })),
  };
}

export function normalizeJobDescription(jd: JobDescriptionProfile): JobDescriptionProfile {
  return {
    ...jd,
    jobTitle: jd.jobTitle?.trim() || "Role",
  };
}

export function resumeToSearchableText(resume: ResumeProfile): string {
  const parts = [
    resume.summary,
    ...resume.skills,
    ...resume.experience.flatMap((e) => [e.title, e.company, ...e.bullets]),
    ...resume.projects.flatMap((p) => [p.name, p.description ?? "", ...p.bullets, ...p.technologies]),
    ...resume.education.flatMap((e) => [e.institution, e.degree ?? "", ...e.bullets]),
  ];
  return parts.join("\n").toLowerCase();
}
