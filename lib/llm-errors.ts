import type { ApiErrorCode } from "./api-errors";

export class LlmError extends Error {
  readonly code: ApiErrorCode;
  readonly retryable: boolean;

  constructor(code: ApiErrorCode, message: string, retryable = false) {
    super(message);
    this.name = "LlmError";
    this.code = code;
    this.retryable = retryable;
  }
}

export function isLlmError(error: unknown): error is LlmError {
  return error instanceof LlmError;
}
