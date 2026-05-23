import type { ResumeProfile, TailoredResume, JobDescriptionProfile } from "./types";
import { resumeToSearchableText } from "./normalize";

export type GuardrailViolation = {
  bulletIndex: number;
  experienceIndex: number;
  rule: string;
  message: string;
};

export type GuardrailResult = {
  passed: boolean;
  violations: GuardrailViolation[];
};

const COMMON_STOP_WORDS = new Set([
  "I", "A", "The", "In", "On", "At", "We", "Our", "My", "To", "For", "With", "By", 
  "And", "But", "Or", "As", "If", "Of", "This", "That", "It", "They", "He", "She", "You",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "January", "February", "March", "April", "May", "June", "July", "August", "September",
  "October", "November", "December"
]);

const SENIORITY_KEYWORDS = [
  "lead", "led", "manage", "managed", "manager", "director", "principal", "architect", 
  "architected", "head", "headed", "chief", "vp", "supervise", "supervised", "found", 
  "founded", "pioneer", "pioneered"
];

const SENIORITY_REGEX = new RegExp(`\\b(${SENIORITY_KEYWORDS.join("|")})\\b`, "i");

type ParsedMetric = {
  raw: string;
  value: number;
  type: "percent" | "currency" | "number";
};

/**
 * Extracts numeric metrics from a string.
 */
function extractMetrics(text: string): ParsedMetric[] {
  const regex = /(?:\$\d+(?:\.\d+)?(?:%|[kKmM])?)|(?:\d+(?:\.\d+)?%)|(?:\b\d+(?:\.\d+)?(?:[kKmM])?\b)/g;
  const matches = text.match(regex) || [];
  const metrics: ParsedMetric[] = [];

  for (const m of matches) {
    let type: "percent" | "currency" | "number" = "number";
    let clean = m.trim();

    if (clean.startsWith("$")) {
      type = "currency";
      clean = clean.substring(1);
    } else if (clean.endsWith("%")) {
      type = "percent";
      clean = clean.substring(0, clean.length - 1);
    }

    let multiplier = 1;
    if (clean.toLowerCase().endsWith("k")) {
      multiplier = 1000;
      clean = clean.substring(0, clean.length - 1);
    } else if (clean.toLowerCase().endsWith("m")) {
      multiplier = 1000000;
      clean = clean.substring(0, clean.length - 1);
    }

    const value = parseFloat(clean);
    if (!isNaN(value)) {
      metrics.push({ raw: m, value: value * multiplier, type });
    }
  }

  return metrics;
}

/**
 * Extracts capitalized proper noun phrases from a string.
 */
function extractProperNounPhrases(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const phrases: string[] = [];

  for (const sentence of sentences) {
    const tokens = sentence.trim().split(/[\s,;()]+/);
    let currentPhrase: string[] = [];

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i].replace(/[^a-zA-Z0-9-]/g, ""); // strip punctuation
      if (!token) continue;

      const isCapitalized = /^[A-Z][a-zA-Z0-9-]*$/.test(token);
      const isFirst = i === 0;

      if (isCapitalized) {
        if (isFirst) {
          const nextToken = tokens[i + 1]?.replace(/[^a-zA-Z0-9-]/g, "");
          if (nextToken && /^[A-Z][a-zA-Z0-9-]*$/.test(nextToken)) {
            currentPhrase.push(token);
          }
        } else {
          currentPhrase.push(token);
        }
      } else {
        if (currentPhrase.length > 0) {
          phrases.push(currentPhrase.join(" "));
          currentPhrase = [];
        }
      }
    }
    if (currentPhrase.length > 0) {
      phrases.push(currentPhrase.join(" "));
    }
  }

  return phrases
    .map((p) => p.trim())
    .filter((p) => p.length > 1 && !COMMON_STOP_WORDS.has(p));
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchSkill(text: string, skill: string): boolean {
  const escaped = escapeRegExp(skill);
  const startBound = /^[a-zA-Z0-9_]/.test(skill) ? "\\b" : "";
  const endBound = /[a-zA-Z0-9_]$/.test(skill) ? "\\b" : "";
  const regex = new RegExp(startBound + escaped + endBound, "i");
  return regex.test(text);
}

/**
 * Validates tailored content against original resume evidence.
 */
export function validateTailoredResume(
  resume: ResumeProfile,
  tailored: TailoredResume,
  jd?: JobDescriptionProfile,
): GuardrailResult {
  const violations: GuardrailViolation[] = [];
  const searchableResumeText = resumeToSearchableText(resume);

  // Gather list of technologies/skills from original resume
  const resumeSkills = new Set(
    [
      ...resume.skills,
      ...resume.projects.flatMap((p) => p.technologies),
    ].map((s) => s.toLowerCase().trim()).filter(Boolean),
  );

  // Compile list of skills/technologies from JD
  const jdSkills = jd
    ? [
        ...(jd.requiredSkills || []),
        ...(jd.preferredSkills || []),
        ...(jd.tools || []),
        ...(jd.keywords || []),
      ]
        .map((s) => s.toLowerCase().trim())
        .filter(Boolean)
    : [];
  const uniqueJdSkills = Array.from(new Set(jdSkills));

  tailored.tailoredExperience.forEach((exp, expIdx) => {
    exp.bullets.forEach((bulletChange, bulletIdx) => {
      const orig = bulletChange.original;
      const tail = bulletChange.tailored;

      if (orig.trim() === tail.trim()) {
        return;
      }

      // --- Rule 1: New Entity Check ---
      const properNouns = extractProperNounPhrases(tail);
      for (const noun of properNouns) {
        if (!searchableResumeText.includes(noun.toLowerCase())) {
          violations.push({
            experienceIndex: expIdx,
            bulletIndex: bulletIdx,
            rule: "NEW_ENTITY",
            message: `New entity/proper noun '${noun}' introduced.`,
          });
        }
      }

      // --- Rule 2: New Tool Check ---
      for (const skill of uniqueJdSkills) {
        if (matchSkill(tail, skill)) {
          // If skill is in tailored bullet, check if it was in the original resume
          const inResumeSkills = resumeSkills.has(skill);
          const inResumeText = searchableResumeText.includes(skill);
          if (!inResumeSkills && !inResumeText) {
            violations.push({
              experienceIndex: expIdx,
              bulletIndex: bulletIdx,
              rule: "NEW_TOOL",
              message: `New tool/technology '${skill}' added without evidence.`,
            });
          }
        }
      }

      // --- Rule 3: Metric Check ---
      const origMetrics = extractMetrics(orig);
      const tailMetrics = extractMetrics(tail);

      for (const tm of tailMetrics) {
        const matchingOrig = origMetrics.filter((om) => om.type === tm.type);
        if (matchingOrig.length === 0) {
          violations.push({
            experienceIndex: expIdx,
            bulletIndex: bulletIdx,
            rule: "NEW_METRIC",
            message: `New metric '${tm.raw}' added where original had none.`,
          });
        } else {
          const maxOrigValue = Math.max(...matchingOrig.map((om) => om.value));
          if (tm.value > maxOrigValue) {
            violations.push({
              experienceIndex: expIdx,
              bulletIndex: bulletIdx,
              rule: "METRIC_INFLATION",
              message: `Metric inflated to '${tm.raw}' from original maximum of '${matchingOrig.find(o => o.value === maxOrigValue)?.raw || maxOrigValue}'.`,
            });
          }
        }
      }

      // --- Rule 4: Seniority Check ---
      const hasTailSeniority = SENIORITY_REGEX.test(tail);
      const hasOrigSeniority = SENIORITY_REGEX.test(orig);

      if (hasTailSeniority && !hasOrigSeniority) {
        const match = tail.match(SENIORITY_REGEX);
        const keyword = match ? match[0] : "leadership";
        violations.push({
          experienceIndex: expIdx,
          bulletIndex: bulletIdx,
          rule: "SENIORITY_INFLATION",
          message: `Seniority keyword '${keyword}' added where original had none.`,
        });
      }
    });
  });

  return {
    passed: violations.length === 0,
    violations,
  };
}
