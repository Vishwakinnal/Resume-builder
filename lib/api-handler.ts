import { NextResponse } from "next/server";
import { apiError } from "./api-errors";
import { isLlmError } from "./llm-errors";
import { RunNotFoundError, InvalidStatusTransitionError } from "./run-store";

export function handleApiError(error: unknown) {
  if (error instanceof RunNotFoundError) {
    return apiError("RUN_NOT_FOUND", error.message, 404);
  }
  if (error instanceof InvalidStatusTransitionError) {
    return apiError("RUN_NOT_READY", error.message, 409);
  }
  if (isLlmError(error)) {
    const status =
      error.code === "RATE_LIMIT" ? 429 : error.code === "VALIDATION_ERROR" ? 400 : 502;
    return apiError(error.code, error.message, status, error.retryable);
  }
  if (error instanceof Error && error.message.includes("GROQ_API_KEY")) {
    return apiError(
      "INTERNAL_ERROR",
      "LLM is not configured. Add GROQ_API_KEY to .env.local",
      503,
    );
  }
  console.error("[api]", error);
  return apiError("INTERNAL_ERROR", "An unexpected error occurred", 500);
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}
