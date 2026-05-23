import React from "react";
import { renderToBuffer, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { TailoringRun, ResumeProfile } from "./types";
import { buildResumeFromTailored } from "./resume-from-tailored";

export type PdfType = "tailored" | "comparison";

// Stylesheet for ATS Tailored Resume PDF
const tailoredStyles = StyleSheet.create({
  page: {
    paddingVertical: 36,
    paddingHorizontal: 45,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    lineHeight: 1.3,
    color: "#222222",
  },
  header: {
    marginBottom: 10,
    alignItems: "center",
  },
  name: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  contactRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    fontSize: 8.5,
    color: "#444444",
    gap: 8,
    marginBottom: 4,
  },
  section: {
    marginTop: 10,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
    borderBottomWidth: 0.75,
    borderBottomColor: "#555555",
    paddingBottom: 2,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  summaryText: {
    fontSize: 9.5,
    color: "#333333",
    marginBottom: 4,
  },
  skillsText: {
    fontSize: 9.5,
    color: "#333333",
    lineHeight: 1.4,
  },
  entryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    fontFamily: "Helvetica-Bold",
    color: "#111111",
    marginTop: 4,
  },
  entryTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    color: "#333333",
    marginTop: 1,
    marginBottom: 3,
  },
  entryTitle: {
    fontFamily: "Helvetica-Oblique",
    fontSize: 9.5,
  },
  entryDate: {
    fontSize: 8.5,
    color: "#444444",
  },
  bulletList: {
    marginLeft: 8,
    marginTop: 2,
  },
  bulletItem: {
    flexDirection: "row",
    marginBottom: 3,
  },
  bulletDot: {
    width: 8,
    fontSize: 9.5,
  },
  bulletText: {
    flex: 1,
    fontSize: 9.5,
    color: "#333333",
  },
});

// Stylesheet for Comparison Proof PDF
const comparisonStyles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: "Helvetica",
    fontSize: 8.5,
    lineHeight: 1.3,
    color: "#333333",
  },
  headerBanner: {
    backgroundColor: "#1e3a8a",
    padding: 10,
    borderRadius: 4,
    marginBottom: 12,
  },
  headerTitle: {
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 14,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  headerSubtitle: {
    color: "#93c5fd",
    fontSize: 9,
    fontFamily: "Helvetica",
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#1e3a8a",
    borderBottomWidth: 1,
    borderBottomColor: "#1e3a8a",
    paddingBottom: 2,
    marginTop: 12,
    marginBottom: 6,
    textTransform: "uppercase",
  },
  scoreGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  scoreCard: {
    flex: 1,
    borderWidth: 0.5,
    borderColor: "#d1d5db",
    borderRadius: 4,
    padding: 6,
    alignItems: "center",
    backgroundColor: "#f9fafb",
  },
  scoreCardTitle: {
    fontSize: 7.5,
    color: "#4b5563",
    textTransform: "uppercase",
    marginBottom: 2,
    fontFamily: "Helvetica-Bold",
  },
  scoreComparison: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  scoreCompareOld: {
    fontSize: 10,
    color: "#6b7280",
    textDecorationLine: "line-through",
  },
  scoreCompareNew: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#16a34a",
  },
  explanationBox: {
    borderLeftWidth: 2,
    borderLeftColor: "#3b82f6",
    backgroundColor: "#eff6ff",
    padding: 6,
    borderRadius: 4,
    marginBottom: 8,
  },
  explanationText: {
    fontSize: 8,
    color: "#1e40af",
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#d1d5db",
    backgroundColor: "#f3f4f6",
    paddingVertical: 3,
    paddingHorizontal: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#e5e7eb",
    paddingVertical: 3,
    paddingHorizontal: 4,
  },
  colGapName: { flex: 2, paddingRight: 4 },
  colImportance: { flex: 1, paddingRight: 4 },
  colEvidence: { flex: 3.5, paddingRight: 4 },
  colAction: { flex: 3.5 },
  badgeHigh: {
    backgroundColor: "#fee2e2",
    color: "#991b1b",
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 2,
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    alignSelf: "flex-start",
  },
  badgeMedium: {
    backgroundColor: "#ffedd5",
    color: "#9a3412",
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 2,
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    alignSelf: "flex-start",
  },
  badgeLow: {
    backgroundColor: "#f3f4f6",
    color: "#374151",
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 2,
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    alignSelf: "flex-start",
  },
  experienceBlock: {
    marginBottom: 8,
  },
  experienceHeader: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: "#111827",
    marginBottom: 4,
    backgroundColor: "#f3f4f6",
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  bulletRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 4,
  },
  bulletCol: {
    flex: 1,
    padding: 5,
    borderWidth: 0.5,
    borderRadius: 3,
    fontSize: 8,
  },
  bulletColOriginal: {
    backgroundColor: "#fafafa",
    borderColor: "#e5e7eb",
    color: "#4b5563",
  },
  bulletColTailored: {
    backgroundColor: "#f0fdf4",
    borderColor: "#bbf7d0",
    color: "#166534",
  },
  bulletColUnchanged: {
    backgroundColor: "#ffffff",
    borderColor: "#e5e7eb",
    color: "#374151",
  },
  reasonBox: {
    marginTop: 3,
    borderTopWidth: 0.5,
    borderTopColor: "#bbf7d0",
    paddingTop: 3,
    fontSize: 7,
    color: "#15803d",
  },
  reasonText: {
    fontFamily: "Helvetica-Oblique",
  },
  keywordsText: {
    fontFamily: "Helvetica-Bold",
    marginTop: 1,
  },
  disclaimer: {
    marginTop: 20,
    borderTopWidth: 0.5,
    borderTopColor: "#d1d5db",
    paddingTop: 6,
    fontSize: 7.5,
    color: "#6b7280",
    textAlign: "center",
    fontFamily: "Helvetica-Oblique",
  },
});

// Component for Tailored Resume PDF
function TailoredResumeDocument({ resume }: { resume: ResumeProfile }) {
  const contactParts = [
    resume.contact.email,
    resume.contact.phone,
    resume.contact.location,
    ...(resume.contact.links || []),
  ].filter(Boolean);

  const contactText = contactParts.join("  •  ");

  return (
    <Document>
      <Page size="A4" style={tailoredStyles.page}>
        {/* Header */}
        <View style={tailoredStyles.header}>
          <Text style={tailoredStyles.name}>{resume.contact.name || "Resume Profile"}</Text>
          {contactText ? <Text style={tailoredStyles.contactRow}>{contactText}</Text> : null}
        </View>

        {/* Summary */}
        {resume.summary ? (
          <View style={tailoredStyles.section}>
            <Text style={tailoredStyles.sectionTitle}>Summary</Text>
            <Text style={tailoredStyles.summaryText}>{resume.summary}</Text>
          </View>
        ) : null}

        {/* Skills */}
        {resume.skills && resume.skills.length > 0 ? (
          <View style={tailoredStyles.section}>
            <Text style={tailoredStyles.sectionTitle}>Skills</Text>
            <Text style={tailoredStyles.skillsText}>{resume.skills.join(", ")}</Text>
          </View>
        ) : null}

        {/* Experience */}
        {resume.experience && resume.experience.length > 0 ? (
          <View style={tailoredStyles.section}>
            <Text style={tailoredStyles.sectionTitle}>Professional Experience</Text>
            {resume.experience.map((exp, index) => (
              <View key={index} style={{ marginBottom: 6 }}>
                <View style={tailoredStyles.entryHeader}>
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>{exp.company}</Text>
                  <Text style={{ fontSize: 8.5 }}>
                    {exp.startDate}
                    {exp.endDate ? ` — ${exp.endDate}` : ""}
                  </Text>
                </View>
                <View style={tailoredStyles.entryTitleRow}>
                  <Text style={tailoredStyles.entryTitle}>{exp.title}</Text>
                </View>
                <View style={tailoredStyles.bulletList}>
                  {exp.bullets?.map((bullet, bIdx) => (
                    <View key={bIdx} style={tailoredStyles.bulletItem}>
                      <Text style={tailoredStyles.bulletDot}>•</Text>
                      <Text style={tailoredStyles.bulletText}>{bullet}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Projects */}
        {resume.projects && resume.projects.length > 0 ? (
          <View style={tailoredStyles.section}>
            <Text style={tailoredStyles.sectionTitle}>Projects</Text>
            {resume.projects.map((proj, index) => (
              <View key={index} style={{ marginBottom: 6 }}>
                <View style={tailoredStyles.entryHeader}>
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>{proj.name}</Text>
                  {proj.technologies && proj.technologies.length > 0 ? (
                    <Text style={{ fontFamily: "Helvetica-Oblique", fontSize: 8, color: "#444444" }}>
                      {proj.technologies.join(", ")}
                    </Text>
                  ) : null}
                </View>
                {proj.description ? (
                  <Text style={{ fontSize: 9, color: "#333333", marginTop: 2, marginBottom: 2 }}>
                    {proj.description}
                  </Text>
                ) : null}
                <View style={tailoredStyles.bulletList}>
                  {proj.bullets?.map((bullet, bIdx) => (
                    <View key={bIdx} style={tailoredStyles.bulletItem}>
                      <Text style={tailoredStyles.bulletDot}>•</Text>
                      <Text style={tailoredStyles.bulletText}>{bullet}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Education */}
        {resume.education && resume.education.length > 0 ? (
          <View style={tailoredStyles.section}>
            <Text style={tailoredStyles.sectionTitle}>Education</Text>
            {resume.education.map((edu, index) => (
              <View key={index} style={{ marginBottom: 4 }}>
                <View style={tailoredStyles.entryHeader}>
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>{edu.institution}</Text>
                  <Text style={{ fontSize: 8.5 }}>
                    {edu.startDate}
                    {edu.endDate ? ` — ${edu.endDate}` : ""}
                  </Text>
                </View>
                <View style={tailoredStyles.entryTitleRow}>
                  <Text style={tailoredStyles.entryTitle}>
                    {[edu.degree, edu.field].filter(Boolean).join(" in ")}
                  </Text>
                </View>
                {edu.bullets && edu.bullets.length > 0 ? (
                  <View style={tailoredStyles.bulletList}>
                    {edu.bullets.map((bullet, bIdx) => (
                      <View key={bIdx} style={tailoredStyles.bulletItem}>
                        <Text style={tailoredStyles.bulletDot}>•</Text>
                        <Text style={tailoredStyles.bulletText}>{bullet}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {/* Certifications */}
        {resume.certifications && resume.certifications.length > 0 ? (
          <View style={tailoredStyles.section}>
            <Text style={tailoredStyles.sectionTitle}>Certifications</Text>
            <View style={{ gap: 2 }}>
              {resume.certifications.map((cert, index) => (
                <View
                  key={index}
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    fontSize: 9,
                  }}
                >
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>{cert.name}</Text>
                  <Text style={{ fontSize: 8, color: "#444444" }}>
                    {[cert.issuer, cert.date].filter(Boolean).join(" | ")}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </Page>
    </Document>
  );
}

// Component for Comparison Proof PDF
function ComparisonDocument({ run }: { run: TailoringRun }) {
  const jobTitle = run.jobDescription?.jobTitle || "Target Role";
  const company = run.jobDescription?.company || "Target Company";
  const originalScore = run.originalMatchScore?.overallScore ?? 0;
  const tailoredScore = run.tailoredMatchScore?.overallScore ?? 0;

  const originalMatch = run.originalMatchScore || {
    overallScore: 0,
    skillCoverageScore: 0,
    responsibilityAlignmentScore: 0,
    keywordScore: 0,
    seniorityScore: 0,
    explanation: "",
  };

  const tailoredMatch = run.tailoredMatchScore || {
    overallScore: 0,
    skillCoverageScore: 0,
    responsibilityAlignmentScore: 0,
    keywordScore: 0,
    seniorityScore: 0,
    explanation: "",
  };

  return (
    <Document>
      <Page size="A4" style={comparisonStyles.page}>
        {/* Header banner */}
        <View style={comparisonStyles.headerBanner}>
          <Text style={comparisonStyles.headerTitle}>Resume Shapeshifter — Comparison Proof</Text>
          <Text style={comparisonStyles.headerSubtitle}>
            Tailoring analysis for {jobTitle} {company ? `at ${company}` : ""} • Generated on{" "}
            {new Date(run.createdAt).toLocaleDateString()}
          </Text>
        </View>

        {/* Job Requirements & Keywords Summary */}
        <Text style={comparisonStyles.sectionTitle}>Job Requirements & Keywords Summary</Text>
        <View style={{ borderWidth: 0.5, borderColor: "#d1d5db", borderRadius: 4, padding: 6, backgroundColor: "#fafafa", marginBottom: 6 }}>
          <Text style={{ fontSize: 8, color: "#374151", marginBottom: 2 }}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>Seniority Level: </Text>
            {run.jobDescription?.seniorityLevel || "Not Specified"}
          </Text>
          {run.jobDescription?.requiredSkills && run.jobDescription.requiredSkills.length > 0 ? (
            <Text style={{ fontSize: 8, color: "#374151", marginBottom: 2 }}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Required Skills: </Text>
              {run.jobDescription.requiredSkills.slice(0, 15).join(", ")}
            </Text>
          ) : null}
          {run.jobDescription?.keywords && run.jobDescription.keywords.length > 0 ? (
            <Text style={{ fontSize: 8, color: "#374151" }}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Target Keywords: </Text>
              {run.jobDescription.keywords.slice(0, 15).join(", ")}
            </Text>
          ) : null}
        </View>

        {/* Scoring Grid */}
        <Text style={comparisonStyles.sectionTitle}>Score Improvement Metrics</Text>
        <View style={comparisonStyles.scoreGrid}>
          <View style={comparisonStyles.scoreCard}>
            <Text style={comparisonStyles.scoreCardTitle}>Overall Score</Text>
            <View style={comparisonStyles.scoreComparison}>
              <Text style={comparisonStyles.scoreCompareOld}>{originalScore}%</Text>
              <Text style={{ fontSize: 10, color: "#6b7280" }}>→</Text>
              <Text style={comparisonStyles.scoreCompareNew}>{tailoredScore}%</Text>
            </View>
          </View>

          <View style={comparisonStyles.scoreCard}>
            <Text style={comparisonStyles.scoreCardTitle}>Skill Coverage</Text>
            <View style={comparisonStyles.scoreComparison}>
              <Text style={comparisonStyles.scoreCompareOld}>{originalMatch.skillCoverageScore}%</Text>
              <Text style={{ fontSize: 10, color: "#6b7280" }}>→</Text>
              <Text style={comparisonStyles.scoreCompareNew}>{tailoredMatch.skillCoverageScore}%</Text>
            </View>
          </View>

          <View style={comparisonStyles.scoreCard}>
            <Text style={comparisonStyles.scoreCardTitle}>Responsibilities</Text>
            <View style={comparisonStyles.scoreComparison}>
              <Text style={comparisonStyles.scoreCompareOld}>{originalMatch.responsibilityAlignmentScore}%</Text>
              <Text style={{ fontSize: 10, color: "#6b7280" }}>→</Text>
              <Text style={comparisonStyles.scoreCompareNew}>{tailoredMatch.responsibilityAlignmentScore}%</Text>
            </View>
          </View>

          <View style={comparisonStyles.scoreCard}>
            <Text style={comparisonStyles.scoreCardTitle}>Keywords Match</Text>
            <View style={comparisonStyles.scoreComparison}>
              <Text style={comparisonStyles.scoreCompareOld}>{originalMatch.keywordScore}%</Text>
              <Text style={{ fontSize: 10, color: "#6b7280" }}>→</Text>
              <Text style={comparisonStyles.scoreCompareNew}>{tailoredMatch.keywordScore}%</Text>
            </View>
          </View>

          <View style={comparisonStyles.scoreCard}>
            <Text style={comparisonStyles.scoreCardTitle}>Seniority Match</Text>
            <View style={comparisonStyles.scoreComparison}>
              <Text style={comparisonStyles.scoreCompareOld}>{originalMatch.seniorityScore}%</Text>
              <Text style={{ fontSize: 10, color: "#6b7280" }}>→</Text>
              <Text style={comparisonStyles.scoreCompareNew}>{tailoredMatch.seniorityScore}%</Text>
            </View>
          </View>
        </View>

        {/* LLM Explanation Box */}
        {tailoredMatch.explanation ? (
          <View style={comparisonStyles.explanationBox}>
            <Text style={comparisonStyles.explanationText}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Tailoring Feedback: </Text>
              {tailoredMatch.explanation}
            </Text>
          </View>
        ) : null}

        {/* Gap Analysis Summary */}
        {run.gapAnalysis?.gaps && run.gapAnalysis.gaps.length > 0 ? (
          <View>
            <Text style={comparisonStyles.sectionTitle}>Gap Analysis Summary</Text>
            <View>
              {/* Table Header */}
              <View style={comparisonStyles.tableHeader}>
                <Text style={comparisonStyles.colGapName}>Requirement Gap</Text>
                <Text style={comparisonStyles.colImportance}>Importance</Text>
                <Text style={comparisonStyles.colEvidence}>Evidence Found / JD Context</Text>
                <Text style={comparisonStyles.colAction}>Suggested Action</Text>
              </View>
              {/* Table Rows */}
              {run.gapAnalysis.gaps.slice(0, 10).map((gap, index) => (
                <View key={index} style={comparisonStyles.tableRow}>
                  <Text style={[comparisonStyles.colGapName, { fontFamily: "Helvetica-Bold", fontSize: 8 }]}>
                    {gap.name}
                  </Text>
                  <View style={comparisonStyles.colImportance}>
                    <Text
                      style={
                        gap.importance === "high"
                          ? comparisonStyles.badgeHigh
                          : gap.importance === "medium"
                            ? comparisonStyles.badgeMedium
                            : comparisonStyles.badgeLow
                      }
                    >
                      {gap.importance}
                    </Text>
                  </View>
                  <Text style={[comparisonStyles.colEvidence, { fontSize: 7.5, color: "#4b5563" }]}>
                    {gap.resumeEvidence ? `Resume: "${gap.resumeEvidence.slice(0, 50)}..."` : "None in Resume"}{"\n"}
                    {gap.jdEvidence ? `JD: "${gap.jdEvidence.slice(0, 50)}..."` : ""}
                  </Text>
                  <Text style={[comparisonStyles.colAction, { fontSize: 7.5, color: "#1f2937" }]}>
                    {gap.suggestedAction}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Experience Bullet Comparison */}
        {run.tailoredResume?.tailoredExperience && run.tailoredResume.tailoredExperience.length > 0 ? (
          <View>
            <Text style={comparisonStyles.sectionTitle}>Experience Bullet Comparison</Text>
            {run.tailoredResume.tailoredExperience.map((exp, expIdx) => (
              <View key={expIdx} style={comparisonStyles.experienceBlock}>
                <Text style={comparisonStyles.experienceHeader}>
                  {exp.company} — {exp.title}
                </Text>
                {exp.bullets?.map((bullet, bulletIdx) => {
                  const isChanged = bullet.tailored && bullet.tailored !== bullet.original;

                  return (
                    <View key={bulletIdx} style={comparisonStyles.bulletRow}>
                      {/* Left: Original bullet */}
                      <View style={[comparisonStyles.bulletCol, comparisonStyles.bulletColOriginal]}>
                        <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 7, color: "#6b7280", marginBottom: 2 }}>
                          ORIGINAL
                        </Text>
                        <Text>{bullet.original}</Text>
                      </View>

                      {/* Right: Tailored bullet */}
                      {isChanged ? (
                        <View style={[comparisonStyles.bulletCol, comparisonStyles.bulletColTailored]}>
                          <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 7, color: "#15803d", marginBottom: 2 }}>
                            TAILORED (CONFIDENCE: {bullet.confidence?.toUpperCase() || "MEDIUM"})
                          </Text>
                          {bullet.riskFlag ? (
                            <Text style={{ color: "#b91c1c", fontFamily: "Helvetica-Bold", fontSize: 7, marginBottom: 2 }}>
                              ⚠️ RISK FLAG: {bullet.riskFlag}
                            </Text>
                          ) : null}
                          <Text>{bullet.tailored}</Text>
                          {bullet.changeReason || (bullet.keywordsAddressed && bullet.keywordsAddressed.length > 0) ? (
                            <View style={comparisonStyles.reasonBox}>
                              {bullet.changeReason ? (
                                <Text style={comparisonStyles.reasonText}>
                                  Reason: {bullet.changeReason}
                                </Text>
                              ) : null}
                              {bullet.keywordsAddressed && bullet.keywordsAddressed.length > 0 ? (
                                <Text style={comparisonStyles.keywordsText}>
                                  Keywords: {bullet.keywordsAddressed.join(", ")}
                                </Text>
                              ) : null}
                            </View>
                          ) : null}
                        </View>
                      ) : (
                        <View style={[comparisonStyles.bulletCol, comparisonStyles.bulletColUnchanged]}>
                          <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 7, color: "#4b5563", marginBottom: 2 }}>
                            UNCHANGED
                          </Text>
                          <Text>{bullet.original}</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        ) : null}

        {/* Disclaimer Footer */}
        <View style={comparisonStyles.disclaimer}>
          <Text>
            Disclaimer: AI suggestions must be reviewed for accuracy. This tool does not guarantee ATS results and
            will not invent experience—always confirm tailored content is truthful.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

/**
 * Generates a PDF buffer for the given run.
 */
export async function generatePdf(run: TailoringRun, type: PdfType): Promise<Buffer> {
  if (type === "tailored") {
    if (!run.tailoredResume) {
      throw new Error("Tailored resume content is not available in the run.");
    }
    const fullResume = buildResumeFromTailored(run.resume, run.tailoredResume);
    return await renderToBuffer(<TailoredResumeDocument resume={fullResume} />);
  } else {
    return await renderToBuffer(<ComparisonDocument run={run} />);
  }
}
