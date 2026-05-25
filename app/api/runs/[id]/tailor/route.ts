import { tailorRun } from "@/lib/orchestrator";
import { handleApiError, jsonOk } from "@/lib/api-handler";
import { apiError } from "@/lib/api-errors";
import { isRateLimited } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = { params: Promise<{ id: string }> };

function getClientIp(request: Request): string {
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const ip = getClientIp(request);
    if (isRateLimited(ip)) {
      return apiError("RATE_LIMIT", "Too many requests. Please try again later.", 429);
    }

    const { id } = await context.params;
    const run = await tailorRun(id);

    return jsonOk({
      runId: run.id,
      status: run.status,
      tailoredResume: run.tailoredResume,
      tailoredMatchScore: run.tailoredMatchScore,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
