import { createRunRequestSchema } from "@/lib/schemas";
import { startRun } from "@/lib/orchestrator";
import { handleApiError, jsonOk } from "@/lib/api-handler";
import { apiError } from "@/lib/api-errors";
import { isRateLimited } from "@/lib/rate-limit";

export const maxDuration = 60;

function getClientIp(request: Request): string {
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (isRateLimited(ip)) {
      return apiError("RATE_LIMIT", "Too many requests. Please try again later.", 429);
    }

    const body = await request.json();
    const parsed = createRunRequestSchema.safeParse({
      resumeText: typeof body.resumeText === "string" ? body.resumeText.trim() : body.resumeText,
      jdText: typeof body.jdText === "string" ? body.jdText.trim() : body.jdText,
    });

    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid request";
      return apiError("VALIDATION_ERROR", message, 400);
    }

    const { run, warnings } = await startRun(parsed.data);

    return jsonOk({
      runId: run.id,
      status: run.status,
      jobDescription: run.jobDescription,
      originalMatchScore: run.originalMatchScore,
      gapAnalysis: run.gapAnalysis,
      warnings: warnings.length > 0 ? warnings : undefined,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
