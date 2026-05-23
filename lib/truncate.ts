import { config } from "./config";

export type TruncateResult = {
  text: string;
  truncated: boolean;
  originalLength: number;
};

export function truncateText(text: string, maxChars = config.maxInputChars): TruncateResult {
  const originalLength = text.length;
  if (text.length <= maxChars) {
    return { text, truncated: false, originalLength };
  }
  return {
    text: `${text.slice(0, maxChars)}\n\n[... content truncated for processing]`,
    truncated: true,
    originalLength,
  };
}
