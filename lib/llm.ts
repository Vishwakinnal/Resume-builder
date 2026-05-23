import Groq from "groq-sdk";
import type { z } from "zod";
import { config, assertLlmConfigured } from "./config";
import { LlmError } from "./llm-errors";
import { REPAIR_SYSTEM_PROMPT, buildRepairUserPrompt } from "./llm-repair";

export type StructuredPromptParams<T extends z.ZodType> = {
  system: string;
  user: string;
  schema: T;
  schemaHint: string;
  promptVersion?: string;
};

let groqClient: Groq | null = null;

function getGroq(): Groq {
  assertLlmConfigured();
  if (!groqClient) {
    // Strip trailing /openai/v1 or /openai/v1/ since groq-sdk appends it automatically
    const baseURL = config.groqBaseUrl
      ? config.groqBaseUrl.replace(/\/openai\/v1\/?$/, "")
      : undefined;
    groqClient = new Groq({
      apiKey: config.groqApiKey,
      baseURL,
    });
  }
  return groqClient;
}

function stripJsonFences(raw: string): string {
  let text = raw.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }
  return text.trim();
}

function parseJsonContent(raw: string): unknown {
  const text = stripJsonFences(raw);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new LlmError("LLM_INVALID_JSON", "The model returned invalid JSON.", true);
  }
}

function mapGroqError(error: unknown): LlmError {
  if (error instanceof LlmError) return error;

  const err = error as { status?: number; message?: string };
  const status = err.status;
  const message = err.message ?? "LLM request failed";

  if (status === 429) {
    return new LlmError(
      "RATE_LIMIT",
      "Groq rate limit reached. Please wait a moment and try again.",
      true,
    );
  }
  if (status === 413) {
    return new LlmError(
      "VALIDATION_ERROR",
      "Input is too large for the model. Try a shorter resume or job description.",
      false,
    );
  }
  if (status && status >= 500) {
    return new LlmError("LLM_UNAVAILABLE", "LLM service is temporarily unavailable.", true);
  }

  return new LlmError("INTERNAL_ERROR", message, false);
}

async function callGroqRaw(system: string, user: string): Promise<string> {
  try {
    const completion = await getGroq().chat.completions.create({
      model: config.llmModel,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    const content = completion.choices[0]?.message?.content;
    if (completion.usage) {
      console.log(
        `[LLM] Model: ${completion.model} | Prompt Tokens: ${completion.usage.prompt_tokens} | Completion Tokens: ${completion.usage.completion_tokens} | Total Tokens: ${completion.usage.total_tokens}`,
      );
    } else {
      console.log(`[LLM] Model: ${completion.model} | Usage details not returned`);
    }

    if (!content) {
      throw new LlmError("LLM_INVALID_JSON", "Empty response from LLM.", true);
    }
    return content;
  } catch (error) {
    throw mapGroqError(error);
  }
}

/**
 * Calls Groq with JSON mode and validates against a Zod schema (with one repair retry).
 */
export async function callStructuredPrompt<T extends z.ZodType>(
  params: StructuredPromptParams<T>,
): Promise<z.infer<T>> {
  const raw = await callGroqRaw(params.system, params.user);
  let parsed: unknown;
  try {
    parsed = parseJsonContent(raw);
    return params.schema.parse(parsed);
  } catch (firstError) {
    const zodMessage =
      firstError instanceof Error ? firstError.message : "Schema validation failed";

    try {
      const repairRaw = await callGroqRaw(
        REPAIR_SYSTEM_PROMPT,
        buildRepairUserPrompt(raw, params.schemaHint, zodMessage),
      );
      const repaired = parseJsonContent(repairRaw);
      return params.schema.parse(repaired);
    } catch (repairError) {
      if (repairError instanceof LlmError) throw repairError;
      throw new LlmError(
        "LLM_INVALID_JSON",
        "Could not parse LLM response after retry. Please try again.",
        true,
      );
    }
  }
}
