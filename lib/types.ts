import type { z } from "zod";
import type {
  bulletChangeSchema,
  certificationEntrySchema,
  contactSchema,
  createRunRequestSchema,
  educationEntrySchema,
  experienceEntrySchema,
  exportRequestSchema,
  gapAnalysisSchema,
  jobDescriptionProfileSchema,
  matchScoreSchema,
  projectEntrySchema,
  resumeGapSchema,
  resumeProfileSchema,
  tailoringRunMetadataSchema,
  tailoringRunSchema,
  tailoredExperienceEntrySchema,
  tailoredResumeSchema,
} from "./schemas";

export type Contact = z.infer<typeof contactSchema>;
export type ExperienceEntry = z.infer<typeof experienceEntrySchema>;
export type ProjectEntry = z.infer<typeof projectEntrySchema>;
export type EducationEntry = z.infer<typeof educationEntrySchema>;
export type CertificationEntry = z.infer<typeof certificationEntrySchema>;
export type ResumeProfile = z.infer<typeof resumeProfileSchema>;
export type JobDescriptionProfile = z.infer<typeof jobDescriptionProfileSchema>;
export type MatchScore = z.infer<typeof matchScoreSchema>;
export type BulletChange = z.infer<typeof bulletChangeSchema>;
export type TailoredExperienceEntry = z.infer<typeof tailoredExperienceEntrySchema>;
export type TailoredResume = z.infer<typeof tailoredResumeSchema>;
export type ResumeGap = z.infer<typeof resumeGapSchema>;
export type GapAnalysis = z.infer<typeof gapAnalysisSchema>;
export type TailoringRunMetadata = z.infer<typeof tailoringRunMetadataSchema>;
export type TailoringRun = z.infer<typeof tailoringRunSchema>;
export type CreateRunRequest = z.infer<typeof createRunRequestSchema>;
export type ExportRequest = z.infer<typeof exportRequestSchema>;

export type TailoringRunStatus = TailoringRun["status"];
export type Confidence = BulletChange["confidence"];
export type GapImportance = ResumeGap["importance"];
