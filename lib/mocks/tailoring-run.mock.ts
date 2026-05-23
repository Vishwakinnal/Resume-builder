import { tailoringRunSchema } from "@/lib/schemas";
import type {
  GapAnalysis,
  JobDescriptionProfile,
  MatchScore,
  ResumeProfile,
  TailoredResume,
  TailoringRun,
} from "@/lib/types";

const baseResume: ResumeProfile = {
  contact: {
    name: "Alex Chen",
    email: "alex@example.com",
    location: "San Francisco, CA",
  },
  summary:
    "Software engineer with 3 years building web applications with TypeScript, React, and Node.js.",
  skills: ["TypeScript", "React", "Node.js", "PostgreSQL", "Git", "REST APIs"],
  experience: [
    {
      company: "Tech Corp",
      title: "Software Engineer",
      startDate: "2022",
      endDate: "Present",
      bullets: [
        "Built React dashboards used by 500+ internal users",
        "Improved API response times by 25% through query optimization",
        "Collaborated with product to deliver features across the full stack",
      ],
    },
    {
      company: "Startup Labs",
      title: "Junior Developer",
      startDate: "2021",
      endDate: "2022",
      bullets: [
        "Developed Node.js microservices for customer onboarding",
        "Wrote unit tests increasing coverage from 40% to 75%",
      ],
    },
  ],
  projects: [
    {
      name: "Open Source CLI",
      description: "Developer tooling for API mocking",
      bullets: ["Published npm package with 2k+ weekly downloads"],
      technologies: ["TypeScript", "Node.js"],
    },
  ],
  education: [
    {
      institution: "State University",
      degree: "B.S. Computer Science",
      bullets: [],
    },
  ],
  certifications: [],
};

const baseJd: JobDescriptionProfile = {
  jobTitle: "Full Stack Engineer",
  company: "Acme Inc",
  requiredSkills: ["TypeScript", "React", "Node.js", "3+ years experience"],
  preferredSkills: ["AWS", "PostgreSQL", "CI/CD"],
  responsibilities: [
    "Design and ship full-stack features in a SaaS product",
    "Collaborate with product and design on roadmap items",
    "Participate in code review and on-call rotation",
  ],
  qualifications: ["Bachelor's degree in CS or equivalent experience"],
  tools: ["Git", "CI/CD", "PostgreSQL"],
  keywords: ["full stack", "typescript", "react", "node", "saas"],
  seniorityLevel: "mid",
  domainSignals: ["SaaS", "B2B"],
};

const originalMatchScore: MatchScore = {
  overallScore: 62,
  skillCoverageScore: 70,
  responsibilityAlignmentScore: 55,
  keywordScore: 60,
  seniorityScore: 65,
  criticalMissingRequirements: ["AWS", "Production on-call experience"],
  explanation:
    "Strong overlap on TypeScript, React, and Node.js. Cloud (AWS) and explicit CI/CD ownership are not clearly evidenced in your resume.",
};

const gapAnalysis: GapAnalysis = {
  gaps: [
    {
      name: "AWS",
      importance: "medium",
      jdEvidence: "Preferred: experience with AWS or cloud infrastructure",
      resumeEvidence: "Not mentioned in skills or experience bullets",
      suggestedAction: "Add only if you have used AWS in projects or work",
      canSafelyAdd: false,
    },
    {
      name: "CI/CD ownership",
      importance: "low",
      jdEvidence: "Tools: CI/CD pipelines",
      resumeEvidence: "Git listed; no pipeline ownership described",
      suggestedAction: "Mention in skills if you have configured pipelines",
      canSafelyAdd: false,
    },
    {
      name: "On-call / production support",
      importance: "high",
      jdEvidence: "Participate in on-call rotation",
      resumeEvidence: "No production on-call mentioned",
      suggestedAction: "Prepare to address in interview; add only if true",
      canSafelyAdd: false,
    },
  ],
};

export const mockTailoredResume: TailoredResume = {
  tailoredSummary:
    "Full-stack software engineer with 3 years delivering TypeScript and React features in SaaS products, with measurable API and dashboard impact.",
  tailoredSkills: [
    "TypeScript",
    "React",
    "Node.js",
    "PostgreSQL",
    "REST APIs",
    "Git",
    "Unit testing",
  ],
  tailoredExperience: [
    {
      company: "Tech Corp",
      title: "Software Engineer",
      bullets: [
        {
          original: "Built React dashboards used by 500+ internal users",
          tailored:
            "Built TypeScript/React dashboards used by 500+ internal users in a SaaS product",
          changeReason:
            "Added JD keywords (TypeScript, React, SaaS) while preserving scope and user count.",
          keywordsAddressed: ["TypeScript", "React", "SaaS"],
          confidence: "high",
        },
        {
          original: "Improved API response times by 25% through query optimization",
          tailored:
            "Improved Node.js API response times by 25% through PostgreSQL query optimization",
          changeReason: "Clarified stack (Node.js, PostgreSQL) aligned with JD tools.",
          keywordsAddressed: ["Node.js", "PostgreSQL"],
          confidence: "high",
        },
        {
          original: "Collaborated with product to deliver features across the full stack",
          tailored:
            "Collaborated with product and design to ship full-stack features from API to UI",
          changeReason: "Mirrors JD responsibility wording without inflating seniority.",
          keywordsAddressed: ["full stack"],
          confidence: "medium",
        },
      ],
    },
    {
      company: "Startup Labs",
      title: "Junior Developer",
      bullets: [
        {
          original: "Developed Node.js microservices for customer onboarding",
          tailored:
            "Developed Node.js microservices for customer onboarding workflows",
          changeReason: "Minor clarity edit; no new claims.",
          keywordsAddressed: ["Node.js"],
          confidence: "high",
        },
        {
          original: "Wrote unit tests increasing coverage from 40% to 75%",
          tailored:
            "Wrote unit tests increasing coverage from 40% to 75% for Node.js services",
          changeReason: "Tied testing outcome to Node.js context from original bullet.",
          keywordsAddressed: ["Node.js"],
          confidence: "high",
        },
      ],
    },
  ],
};

export const mockTailoredMatchScore: MatchScore = {
  overallScore: 78,
  skillCoverageScore: 82,
  responsibilityAlignmentScore: 76,
  keywordScore: 80,
  seniorityScore: 68,
  criticalMissingRequirements: ["AWS"],
  explanation:
    "Tailored wording improves alignment on full-stack and SaaS signals. AWS remains a gap—do not add without evidence.",
};

/** Validates mock payloads at module load (Phase 1 quality gate). */
function assertMockValid() {
  tailoringRunSchema.parse({
    id: "550e8400-e29b-41d4-a716-446655440000",
    createdAt: new Date().toISOString(),
    status: "analyzed",
    resume: baseResume,
    jobDescription: baseJd,
    originalMatchScore,
    gapAnalysis,
    metadata: { llmModel: "mock", promptVersions: { phase: "1" } },
  });
  tailoringRunSchema.parse({
    id: "550e8400-e29b-41d4-a716-446655440001",
    createdAt: new Date().toISOString(),
    status: "tailored",
    resume: baseResume,
    jobDescription: baseJd,
    originalMatchScore,
    tailoredMatchScore: mockTailoredMatchScore,
    tailoredResume: mockTailoredResume,
    gapAnalysis,
    metadata: { llmModel: "mock", promptVersions: { phase: "1" } },
  });
}

assertMockValid();

export function buildMockAnalyzedRun(resumeText: string, jdText: string): Omit<TailoringRun, "id" | "createdAt"> {
  return {
    status: "analyzed",
    resume: { ...baseResume, rawText: resumeText },
    jobDescription: { ...baseJd, rawText: jdText },
    originalMatchScore,
    gapAnalysis,
    userConfirmedTruthfulness: false,
    metadata: {
      llmModel: "mock",
      promptVersions: { phase: "1", mode: "static-prototype" },
    },
  };
}

export function applyMockTailoring(run: TailoringRun): TailoringRun {
  return {
    ...run,
    status: "tailored",
    tailoredResume: mockTailoredResume,
    tailoredMatchScore: mockTailoredMatchScore,
  };
}
