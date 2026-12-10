import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GEMINI_TIMEOUT_MS,
  MAX_AUDIT_ATTEMPTS,
} from "@/lib/constants";
import {
  GeminiAuditError,
  normalizeGeminiError,
  parseAndValidateAuditText,
} from "@/lib/gemini-errors";
import {
  AUDIT_RESPONSE_JSON_SCHEMA,
  SENTINELDEV_SYSTEM_INSTRUCTION,
  buildAuditPrompt,
} from "@/lib/gemini-prompt";
import type {
  AnalyzeCodeOptions,
  AuditResponse,
  GeminiAuditErrorCode,
} from "@/types/audit";

export { GeminiAuditError };
export type { AnalyzeCodeOptions, GeminiAuditErrorCode };

async function executeSingleAuditAttempt(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  timeoutMs: number
): Promise<AuditResponse> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(
        new GeminiAuditError(
          "AI audit request timed out. Please try again.",
          "TIMEOUT"
        )
      );
    }, timeoutMs);
  });

  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          abortSignal: controller.signal,
          systemInstruction: SENTINELDEV_SYSTEM_INSTRUCTION,
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: AUDIT_RESPONSE_JSON_SCHEMA,
        },
      }),
      timeoutPromise,
    ]);
    return parseAndValidateAuditText(response.text);
  } catch (error: unknown) {
    throw normalizeGeminiError(error);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

function isRetryableAuditError(
  error: GeminiAuditError,
  attempt: number
): boolean {
  return (
    attempt < MAX_AUDIT_ATTEMPTS &&
    (error.code === "API_ERROR" || error.code === "INVALID_RESPONSE")
  );
}

/**
 * Audits source code using Gemini Structured JSON Output and validates the
 * response strictly against `AuditResponseSchema`. Retries once automatically
 * on transient API errors or malformed JSON responses.
 */
export async function analyzeCodeWithGemini(
  options: AnalyzeCodeOptions
): Promise<AuditResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiAuditError(
      "Server configuration error: GEMINI_API_KEY is missing.",
      "MISSING_API_KEY"
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_GEMINI_TIMEOUT_MS;
  const prompt = buildAuditPrompt(
    options.code,
    options.language,
    options.testFramework
  );
  const ai = new GoogleGenAI({ apiKey });

  for (let attempt = 1; attempt <= MAX_AUDIT_ATTEMPTS; attempt += 1) {
    try {
      return await executeSingleAuditAttempt(ai, model, prompt, timeoutMs);
    } catch (error: unknown) {
      const auditError = normalizeGeminiError(error);
      if (!isRetryableAuditError(auditError, attempt)) {
        throw auditError;
      }
    }
  }

  throw new GeminiAuditError(
    "Failed to complete AI code audit. Please try again later.",
    "API_ERROR"
  );
}
