import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-errors";
import { getRun, updateRun, RunNotFoundError } from "@/lib/run-store";
import { tailoredResumeSchema } from "@/lib/schemas";
import { validateTailoredResume } from "@/lib/guardrails";
import { buildResumeFromTailored } from "@/lib/resume-from-tailored";
import { scoreResumeAgainstJd } from "@/lib/scoring";
import type { TailoringRun } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = { params: Promise<{ id: string }> };

const patchRunSchema = z.object({
  userConfirmedTruthfulness: z.boolean().optional(),
  tailoredResume: tailoredResumeSchema.optional(),
});

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const run = getRun(id);
    return NextResponse.json(run);
  } catch (error) {
    if (error instanceof RunNotFoundError) {
      return apiError("RUN_NOT_FOUND", error.message, 404);
    }
    return apiError("INTERNAL_ERROR", "Failed to fetch run", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const run = getRun(id);

    const body = await request.json().catch(() => ({}));
    const parsed = patchRunSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid request body";
      return apiError("VALIDATION_ERROR", message, 400);
    }

    const { userConfirmedTruthfulness, tailoredResume } = parsed.data;
    const patch: Partial<TailoringRun> = {};

    if (tailoredResume) {
      // 1. Run guardrails check on edited resume
      const guardrailResult = validateTailoredResume(
        run.resume,
        tailoredResume,
        run.jobDescription,
      );

      // 2. Map violations back to the tailored resume bullets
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

      // 3. Re-calculate match score based on edits
      const syntheticResume = buildResumeFromTailored(run.resume, tailoredResume);
      const tailoredMatchScore = await scoreResumeAgainstJd(
        syntheticResume,
        run.jobDescription,
      );

      patch.tailoredResume = tailoredResume;
      patch.tailoredMatchScore = tailoredMatchScore;
      patch.userConfirmedTruthfulness = false; // Reset confirmation since content has changed
    } else if (userConfirmedTruthfulness !== undefined) {
      patch.userConfirmedTruthfulness = userConfirmedTruthfulness;
    }

    const updated = updateRun(id, patch);
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof RunNotFoundError) {
      return apiError("RUN_NOT_FOUND", error.message, 404);
    }
    return apiError("INTERNAL_ERROR", "Failed to update run", 500);
  }
}
