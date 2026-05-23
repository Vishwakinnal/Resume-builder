import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "RUN_NOT_FOUND"
  | "RUN_NOT_READY"
  | "PARSE_FAILED"
  | "LLM_INVALID_JSON"
  | "LLM_UNAVAILABLE"
  | "RATE_LIMIT"
  | "GUARDRAIL_BLOCKED"
  | "INTERNAL_ERROR";

export function apiError(
  code: ApiErrorCode,
  message: string,
  status: number,
  retryable = false,
) {
  return NextResponse.json(
    { error: { code, message, retryable } },
    { status },
  );
}
