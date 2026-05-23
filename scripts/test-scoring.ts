import { computeDeterministicScores, computeOverallScore } from "../lib/scoring";
import type { JobDescriptionProfile, ResumeProfile } from "../lib/types";

const resume: ResumeProfile = {
  contact: {},
  summary: "TypeScript React developer",
  skills: ["TypeScript", "React", "Node.js"],
  experience: [
    {
      company: "Tech Corp",
      title: "Engineer",
      bullets: ["Built React dashboards"],
    },
  ],
  projects: [],
  education: [],
  certifications: [],
};

const jd: JobDescriptionProfile = {
  jobTitle: "Full Stack Engineer",
  requiredSkills: ["TypeScript", "React", "AWS"],
  preferredSkills: ["Node.js"],
  responsibilities: [],
  qualifications: [],
  tools: [],
  keywords: ["typescript", "react"],
  seniorityLevel: "mid",
  domainSignals: [],
};

const det = computeDeterministicScores(resume, jd);
const overall = computeOverallScore({
  skillCoverageScore: det.skillCoverageScore,
  responsibilityAlignmentScore: 60,
  keywordScore: det.keywordScore,
  seniorityScore: 65,
});

console.log("Deterministic scores:", det);
console.log("Overall (sample):", overall);
console.assert(det.skillCoverageScore >= 0 && det.skillCoverageScore <= 100);
console.log("scoring unit checks passed");
