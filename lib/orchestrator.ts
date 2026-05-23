import { config } from "./config";
import { LlmError } from "./llm-errors";
import { getPromptVersions } from "@/prompts/index";
import { createRun, getRun, updateRun } from "./run-store";
import { truncateText } from "./truncate";
import { parseJobDescription } from "./services/jd-parser";
import { parseResume } from "./services/resume-parser";
import { analyzeGaps } from "./services/gap-engine";
import { tailorResume } from "./services/tailoring-engine";
import { scoreResumeAgainstJd } from "./scoring";
import { buildResumeFromTailored } from "./resume-from-tailored";
import { validateTailoredResume } from "./guardrails";
import type { TailoringRun } from "./types";

export type StartRunInput = {
  resumeText: string;
  jdText: string;
};

export type StartRunResult = {
  run: TailoringRun;
  warnings: string[];
};

function buildMetadata(warnings: string[]): TailoringRun["metadata"] {
  return {
    llmModel: config.llmModel,
    promptVersions: getPromptVersions(),
    errors: warnings.length > 0 ? warnings : undefined,
  };
}

export async function startRun(input: StartRunInput): Promise<StartRunResult> {
  const warnings: string[] = [];

  const resumeTrunc = truncateText(input.resumeText);
  const jdTrunc = truncateText(input.jdText);
  if (resumeTrunc.truncated) {
    warnings.push(
      `Resume was truncated from ${resumeTrunc.originalLength} to ${config.maxInputChars} characters.`,
    );
  }
  if (jdTrunc.truncated) {
    warnings.push(
      `Job description was truncated from ${jdTrunc.originalLength} to ${config.maxInputChars} characters.`,
    );
  }

  try {
    const startParse = Date.now();
    const [resume, jobDescription] = await Promise.all([
      parseResume(resumeTrunc.text),
      parseJobDescription(jdTrunc.text),
    ]);
    const parseDuration = Date.now() - startParse;
    console.log(`[PIPELINE] Parse resume & JD took ${parseDuration}ms`);

    const startScore = Date.now();
    const [originalMatchScore, gapAnalysis] = await Promise.all([
      scoreResumeAgainstJd(resume, jobDescription),
      analyzeGaps(resume, jobDescription),
    ]);
    const scoreDuration = Date.now() - startScore;
    console.log(`[PIPELINE] Scoring & Gap analysis took ${scoreDuration}ms`);

    const run = createRun({
      status: "analyzed",
      resume,
      jobDescription,
      originalMatchScore,
      gapAnalysis,
      metadata: buildMetadata(warnings),
    });

    return { run, warnings };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed";
    if (error instanceof LlmError) throw error;
    throw new LlmError("INTERNAL_ERROR", message, false);
  }
}

export async function tailorRun(runId: string): Promise<TailoringRun> {
  const existing = getRun(runId);

  if (existing.status === "tailored" || existing.status === "exported") {
    return existing;
  }

  if (existing.status !== "analyzed") {
    throw new LlmError(
      "RUN_NOT_READY",
      "Run is not ready for tailoring. Complete analysis first.",
      false,
    );
  }

  try {
    const startTailor = Date.now();
    const tailoredResume = await tailorResume(existing.resume, existing.jobDescription);
    const tailorDuration = Date.now() - startTailor;
    console.log(`[PIPELINE] Tailoring resume took ${tailorDuration}ms`);

    const startSynthetic = Date.now();
    const syntheticResume = buildResumeFromTailored(existing.resume, tailoredResume);
    const tailoredMatchScore = await scoreResumeAgainstJd(
      syntheticResume,
      existing.jobDescription,
    );
    const syntheticDuration = Date.now() - startSynthetic;
    console.log(`[PIPELINE] Scoring tailored resume took ${syntheticDuration}ms`);

    // Guardrails Validation
    const startGuardrails = Date.now();
    const guardrailResult = validateTailoredResume(
      existing.resume,
      tailoredResume,
      existing.jobDescription,
    );
    const guardrailsDuration = Date.now() - startGuardrails;
    console.log(`[PIPELINE] Guardrails validation took ${guardrailsDuration}ms`);

    // Map violations back to the tailored resume bullets
    tailoredResume.tailoredExperience.forEach((exp, expIdx) => {
      exp.bullets.forEach((bullet, bulletIdx) => {
        const bulletViolations = guardrailResult.violations.filter(
          (v) => v.experienceIndex === expIdx && v.bulletIndex === bulletIdx,
        );
        if (bulletViolations.length > 0) {
          bullet.requiresUserConfirmation = true;
          bullet.riskFlag = bulletViolations.map((v) => v.rule).join(", ");
        } else {
          bullet.requiresUserConfirmation = false;
          bullet.riskFlag = undefined;
        }
      });
    });

    return updateRun(runId, {
      status: "tailored",
      tailoredResume,
      tailoredMatchScore,
      userConfirmedTruthfulness: false,
      metadata: {
        ...existing.metadata,
        llmModel: config.llmModel,
        promptVersions: getPromptVersions(),
      },
    });
  } catch (error) {
    if (error instanceof LlmError) throw error;
    throw new LlmError(
      "INTERNAL_ERROR",
      error instanceof Error ? error.message : "Tailoring failed",
      false,
    );
  }
}
