/**
 * Server-side configuration. Never import in client components.
 */
function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? fallback : n;
}

export const config = {
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  groqBaseUrl: process.env.GROQ_BASE_URL ?? "https://api.groq.com",
  llmModel: process.env.LLM_MODEL ?? "llama-3.3-70b-versatile",
  maxUploadMb: envInt("MAX_UPLOAD_MB", 10),
  maxInputChars: envInt("MAX_INPUT_CHARS", 100_000),
  rateLimitPerHour: envInt("RATE_LIMIT_PER_HOUR", 20),
} as const;

export function assertLlmConfigured(): void {
  if (!config.groqApiKey) {
    throw new Error(
      "GROQ_API_KEY is not configured. Add it to .env.local (required from Phase 2). Get a key at https://console.groq.com/keys",
    );
  }
}
