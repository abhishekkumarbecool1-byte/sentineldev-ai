import { AuditResponseSchema } from "@/lib/schemas";
import type { AuditResponse, GeminiAuditErrorCode } from "@/types/audit";

/**
 * Typed error thrown when the Gemini audit pipeline fails.
 */
export class GeminiAuditError extends Error {
  readonly code: GeminiAuditErrorCode;

  constructor(message: string, code: GeminiAuditErrorCode) {
    super(message);
    this.name = "GeminiAuditError";
    this.code = code;
  }
}

function isAbortError(error: unknown): boolean {
  if (error instanceof GeminiAuditError && error.code === "TIMEOUT") {
    return true;
  }
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    error.name === "AbortError" ||
    message.includes("aborted") ||
    message.includes("timed out")
  );
}

/**
 * Normalizes unknown Gemini SDK/network errors into `GeminiAuditError`.
 */
export function normalizeGeminiError(error: unknown): GeminiAuditError {
  if (error instanceof GeminiAuditError) {
    return error;
  }
  if (isAbortError(error)) {
    return new GeminiAuditError(
      "AI audit request timed out. Please try again.",
      "TIMEOUT"
    );
  }
  return new GeminiAuditError(
    "Failed to complete AI code audit. Please try again later.",
    "API_ERROR"
  );
}

/**
 * Parses raw Gemini JSON text and validates it against `AuditResponseSchema`.
 */
export function parseAndValidateAuditText(
  rawText: string | undefined
): AuditResponse {
  const trimmed = rawText?.trim();
  if (!trimmed) {
    throw new GeminiAuditError(
      "Gemini returned an empty response.",
      "INVALID_RESPONSE"
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new GeminiAuditError(
      "Gemini returned invalid JSON output.",
      "INVALID_RESPONSE"
    );
  }

  const validated = AuditResponseSchema.safeParse(parsed);
  if (!validated.success) {
    throw new GeminiAuditError(
      "Gemini output did not match the expected audit schema.",
      "INVALID_RESPONSE"
    );
  }
  return validated.data;
}
