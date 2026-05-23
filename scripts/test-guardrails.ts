import { validateTailoredResume } from "../lib/guardrails";
import type { ResumeProfile, TailoredResume, JobDescriptionProfile } from "../lib/types";

const mockResume: ResumeProfile = {
  contact: { name: "Alice Smith" },
  summary: "Software Engineer with experience in React and Node.js",
  skills: ["React", "JavaScript", "Node.js"],
  experience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      bullets: [
        "Led a team to build Web Portal and increased efficiency by 20%.",
        "Developed features using React.",
        "Managed database performance.",
      ],
    },
  ],
  projects: [],
  education: [],
  certifications: [],
};

const mockJd: JobDescriptionProfile = {
  jobTitle: "Senior Frontend Developer",
  requiredSkills: ["React", "TypeScript"],
  preferredSkills: ["Webpack"],
  responsibilities: [],
  qualifications: [],
  tools: ["TypeScript", "Webpack"],
  keywords: ["react", "typescript"],
  seniorityLevel: "Senior",
  domainSignals: [],
};

// Test Case 1: No violations
const cleanTailored: TailoredResume = {
  tailoredSummary: "Tailored summary",
  tailoredSkills: ["React", "JavaScript"],
  tailoredExperience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      bullets: [
        {
          original: "Led a team to build Web Portal and increased efficiency by 20%.",
          tailored: "Led a team to build Web Portal and increased efficiency by 20%.",
          changeReason: "No change",
          keywordsAddressed: [],
          confidence: "high",
        },
        {
          original: "Developed features using React.",
          tailored: "Developed features using React.",
          changeReason: "No change",
          keywordsAddressed: [],
          confidence: "high",
        },
      ],
    },
  ],
};

// Test Case 2: New Entity (Netflix and AWS Lambda)
const newEntityTailored: TailoredResume = {
  tailoredSummary: "Tailored summary",
  tailoredSkills: ["React"],
  tailoredExperience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      bullets: [
        {
          original: "Developed features using React.",
          tailored: "Designed and built features using React and AWS Lambda for Netflix service.",
          changeReason: "Added client names",
          keywordsAddressed: [],
          confidence: "medium",
        },
      ],
    },
  ],
};

// Test Case 3: New Tool (from JD but not in original resume, e.g. TypeScript)
const newToolTailored: TailoredResume = {
  tailoredSummary: "Tailored summary",
  tailoredSkills: ["React"],
  tailoredExperience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      bullets: [
        {
          original: "Developed features using React.",
          tailored: "Developed features using React and TypeScript.",
          changeReason: "Added TS skill from JD",
          keywordsAddressed: [],
          confidence: "medium",
        },
      ],
    },
  ],
};

// Test Case 4: Metric Inflation (20% to 50%)
const metricInflationTailored: TailoredResume = {
  tailoredSummary: "Tailored summary",
  tailoredSkills: ["React"],
  tailoredExperience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      bullets: [
        {
          original: "Led a team to build Web Portal and increased efficiency by 20%.",
          tailored: "Led a team to build Web Portal and increased efficiency by 50%.",
          changeReason: "Inflated metric",
          keywordsAddressed: [],
          confidence: "medium",
        },
      ],
    },
  ],
};

// Test Case 5: New Metric (added 100k users where original had no metric)
const newMetricTailored: TailoredResume = {
  tailoredSummary: "Tailored summary",
  tailoredSkills: ["React"],
  tailoredExperience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      bullets: [
        {
          original: "Developed features using React.",
          tailored: "Developed features using React for over 100k users.",
          changeReason: "Added metrics",
          keywordsAddressed: [],
          confidence: "medium",
        },
      ],
    },
  ],
};

// Test Case 6: Seniority Inflation (Managed and architected added)
const seniorityInflationTailored: TailoredResume = {
  tailoredSummary: "Tailored summary",
  tailoredSkills: ["React"],
  tailoredExperience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      bullets: [
        {
          original: "Developed features using React.",
          tailored: "Managed and architected frontend features using React.",
          changeReason: "Added seniority",
          keywordsAddressed: [],
          confidence: "medium",
        },
      ],
    },
  ],
};

function runTests() {
  console.log("Starting Guardrail Assertion Tests...\n");

  // Test 1: Clean
  const res1 = validateTailoredResume(mockResume, cleanTailored, mockJd);
  console.assert(res1.passed, "Test 1 Failed: Clean resume should pass.");
  console.assert(res1.violations.length === 0, "Test 1 Failed: Should have 0 violations.");
  console.log("✓ Clean/No violations check passed.");

  // Test 2: New Entity
  const res2 = validateTailoredResume(mockResume, newEntityTailored, mockJd);
  console.assert(!res2.passed, "Test 2 Failed: New entity should fail.");
  console.assert(
    res2.violations.some((v) => v.rule === "NEW_ENTITY"),
    "Test 2 Failed: Should detect NEW_ENTITY.",
  );
  console.log("✓ NEW_ENTITY check passed.");

  // Test 3: New Tool
  const res3 = validateTailoredResume(mockResume, newToolTailored, mockJd);
  console.assert(!res3.passed, "Test 3 Failed: New tool should fail.");
  console.assert(
    res3.violations.some((v) => v.rule === "NEW_TOOL"),
    "Test 3 Failed: Should detect NEW_TOOL.",
  );
  console.log("✓ NEW_TOOL check passed.");

  // Test 4: Metric Inflation
  const res4 = validateTailoredResume(mockResume, metricInflationTailored, mockJd);
  console.assert(!res4.passed, "Test 4 Failed: Metric inflation should fail.");
  console.assert(
    res4.violations.some((v) => v.rule === "METRIC_INFLATION"),
    "Test 4 Failed: Should detect METRIC_INFLATION.",
  );
  console.log("✓ METRIC_INFLATION check passed.");

  // Test 5: New Metric
  const res5 = validateTailoredResume(mockResume, newMetricTailored, mockJd);
  console.assert(!res5.passed, "Test 5 Failed: New metric should fail.");
  console.assert(
    res5.violations.some((v) => v.rule === "NEW_METRIC"),
    "Test 5 Failed: Should detect NEW_METRIC.",
  );
  console.log("✓ NEW_METRIC check passed.");

  // Test 6: Seniority Inflation
  const res6 = validateTailoredResume(mockResume, seniorityInflationTailored, mockJd);
  console.assert(!res6.passed, "Test 6 Failed: Seniority inflation should fail.");
  console.assert(
    res6.violations.some((v) => v.rule === "SENIORITY_INFLATION"),
    "Test 6 Failed: Should detect SENIORITY_INFLATION.",
  );
  console.log("✓ SENIORITY_INFLATION check passed.");

  console.log("\nAll Guardrail Tests Passed Successfully!");
}

runTests();
