import { exportRequestSchema } from "@/lib/schemas";
import { getRun, updateRun } from "@/lib/run-store";
import { generatePdf } from "@/lib/pdf";
import { handleApiError } from "@/lib/api-handler";
import { apiError } from "@/lib/api-errors";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = exportRequestSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid request body";
      return apiError("VALIDATION_ERROR", message, 400);
    }

    const run = getRun(id);

    // Validate that the run status is "tailored" or "exported"
    if (run.status !== "tailored" && run.status !== "exported") {
      return apiError(
        "RUN_NOT_READY",
        "Run is not ready for export. Complete tailoring first.",
        409
      );
    }

    // Check guardrails: Block export if there are high-risk bullets and the user has not confirmed truthfulness
    const hasHighRisk = run.tailoredResume?.tailoredExperience.some((exp) =>
      exp.bullets.some((b) => b.requiresUserConfirmation)
    );
    if (hasHighRisk && !run.userConfirmedTruthfulness) {
      return apiError(
        "GUARDRAIL_BLOCKED",
        "Export blocked: High-risk changes require confirmation of truthfulness on the review page.",
        403
      );
    }

    const { type } = parsed.data;
    const buffer = await generatePdf(run, type);

    // Update run status to "exported" on first download
    if (run.status === "tailored") {
      updateRun(id, { status: "exported" });
    }

    // Generate filename based on contact name and job description info
    const rawName = run.resume.contact.name || "Candidate";
    const name = rawName.replace(/[^a-zA-Z0-9_-]/g, "_");
    
    const rawJob = run.jobDescription.jobTitle || "Role";
    const jobTitle = rawJob.replace(/[^a-zA-Z0-9_-]/g, "_");
    
    const filename = type === "tailored"
      ? `${name}_Tailored_Resume.pdf`
      : `${name}_${jobTitle}_Comparison_Proof.pdf`;

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": buffer.length.toString(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
