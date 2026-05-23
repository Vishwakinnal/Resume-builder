import { z } from "zod";
import { parseJobDescription } from "@/lib/services/jd-parser";
import { handleApiError, jsonOk } from "@/lib/api-handler";
import { apiError } from "@/lib/api-errors";

const bodySchema = z.object({
  text: z.string().min(1, "Job description is required").max(100_000),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse({
      text: typeof body.text === "string" ? body.text.trim() : body.text,
    });

    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", parsed.error.errors[0]?.message ?? "Invalid request", 400);
    }

    const profile = await parseJobDescription(parsed.data.text);
    return jsonOk({ profile });
  } catch (error) {
    return handleApiError(error);
  }
}
