import { z } from "zod";

/** Shared primitives */
export const confidenceSchema = z.enum(["high", "medium", "low"]);
export const importanceSchema = z.enum(["high", "medium", "low"]);
export const tailoringRunStatusSchema = z.enum([
  "draft",
  "parsed",
  "analyzed",
  "tailored",
  "exported",
  "failed",
]);

const score0to100 = z.number().min(0).max(100);
const nonEmptyString = z.string().min(1).max(2000);
const stringArray = z.array(z.string().max(2000)).max(500).default([]);
const optionalString = z.string().max(10000).optional();

/** Resume profile */
export const contactSchema = z.object({
  name: optionalString,
  email: optionalString,
  phone: optionalString,
  location: optionalString,
  links: z.array(z.string()).optional(),
});

export const experienceEntrySchema = z.object({
  company: nonEmptyString,
  title: nonEmptyString,
  startDate: optionalString,
  endDate: optionalString,
  bullets: stringArray,
});

export const projectEntrySchema = z.object({
  name: nonEmptyString,
  description: optionalString,
  bullets: stringArray,
  technologies: stringArray,
});

export const educationEntrySchema = z.object({
  institution: nonEmptyString,
  degree: optionalString,
  field: optionalString,
  startDate: optionalString,
  endDate: optionalString,
  bullets: stringArray,
});

export const certificationEntrySchema = z.object({
  name: nonEmptyString,
  issuer: optionalString,
  date: optionalString,
});

export const resumeProfileSchema = z.object({
  contact: contactSchema.default({}),
  summary: z.string().default(""),
  skills: stringArray,
  experience: z.array(experienceEntrySchema).default([]),
  projects: z.array(projectEntrySchema).default([]),
  education: z.array(educationEntrySchema).default([]),
  certifications: z.array(certificationEntrySchema).default([]),
  rawText: optionalString,
});

/** Job description profile */
export const jobDescriptionProfileSchema = z.object({
  jobTitle: z.string().default(""),
  company: optionalString,
  requiredSkills: stringArray,
  preferredSkills: stringArray,
  responsibilities: stringArray,
  qualifications: stringArray,
  tools: stringArray,
  keywords: stringArray,
  seniorityLevel: z.string().default(""),
  domainSignals: stringArray,
  rawText: optionalString,
});

/** Match score */
export const matchScoreSchema = z.object({
  overallScore: score0to100,
  skillCoverageScore: score0to100,
  responsibilityAlignmentScore: score0to100,
  keywordScore: score0to100,
  seniorityScore: score0to100,
  criticalMissingRequirements: z.array(z.string()).max(50).default([]),
  explanation: z.string().min(1).max(5000),
});

/** Tailored resume */
export const bulletChangeSchema = z.object({
  original: z.string().max(5000),
  tailored: z.string().max(5000),
  changeReason: z.string().max(2000).default(""),
  keywordsAddressed: z.array(z.string()).max(30).default([]),
  confidence: confidenceSchema.default("medium"),
  riskFlag: optionalString,
  requiresUserConfirmation: z.boolean().optional(),
});

export const tailoredExperienceEntrySchema = z.object({
  company: nonEmptyString,
  title: nonEmptyString,
  bullets: z.array(bulletChangeSchema).default([]),
});

export const tailoredResumeSchema = z.object({
  tailoredSummary: z.string().default(""),
  tailoredSkills: stringArray,
  tailoredExperience: z.array(tailoredExperienceEntrySchema).default([]),
});

/** Gap analysis */
export const resumeGapSchema = z.object({
  name: nonEmptyString,
  importance: importanceSchema,
  jdEvidence: z.string().max(2000),
  resumeEvidence: z.string().max(2000).default(""),
  suggestedAction: z.string().max(1000),
  canSafelyAdd: z.boolean(),
});

export const gapAnalysisSchema = z.object({
  gaps: z.array(resumeGapSchema).max(50).default([]),
});

/** Tailoring run metadata */
export const tailoringRunMetadataSchema = z.object({
  llmModel: z.string().default(""),
  promptVersions: z.record(z.string()).default({}),
  errors: z.array(z.string()).optional(),
});

/** Aggregate root */
export const tailoringRunSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
  status: tailoringRunStatusSchema,
  resume: resumeProfileSchema,
  jobDescription: jobDescriptionProfileSchema,
  originalMatchScore: matchScoreSchema.optional(),
  tailoredMatchScore: matchScoreSchema.optional(),
  tailoredResume: tailoredResumeSchema.optional(),
  gapAnalysis: gapAnalysisSchema.optional(),
  metadata: tailoringRunMetadataSchema,
  userConfirmedTruthfulness: z.boolean().default(false),
});

/** API request bodies */
export const createRunRequestSchema = z.object({
  resumeText: z.string().min(1, "Resume is required").max(100_000),
  jdText: z.string().min(1, "Job description is required").max(100_000),
});

export const exportRequestSchema = z.object({
  type: z.enum(["tailored", "comparison"]),
});

/** Valid status transitions */
export const VALID_STATUS_TRANSITIONS: Record<
  z.infer<typeof tailoringRunStatusSchema>,
  z.infer<typeof tailoringRunStatusSchema>[]
> = {
  draft: ["parsed", "analyzed", "failed"],
  parsed: ["analyzed", "failed"],
  analyzed: ["tailored", "failed"],
  tailored: ["exported", "failed"],
  exported: [],
  failed: ["draft"],
};
