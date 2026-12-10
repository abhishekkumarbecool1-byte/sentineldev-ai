import type { NextResponse } from "next/server";
import {
  createRateLimitExceededResponse,
  jsonError,
  jsonSuccess,
  parseJsonRequestBody,
} from "@/lib/api-response";
import { analyzeCodeWithGemini, GeminiAuditError } from "@/lib/gemini";
import { fetchSafeGithubRawCode, GithubUpstreamError } from "@/lib/github-api";
import { checkAuditRateLimit, getClientIp } from "@/lib/rate-limit";
import { AuditRequestSchema } from "@/lib/schemas";
import type { SupportedLanguage, SupportedTestFramework } from "@/types/audit";

export const maxDuration = 60;

type CodeResolution =
  { ok: true; code: string } | { ok: false; response: NextResponse };

async function resolveCodeToAudit(
  code?: string,
  githubUrl?: string
): Promise<CodeResolution> {
  if (!githubUrl) {
    return code
      ? { ok: true, code }
      : {
          ok: false,
          response: jsonError("No source code available to audit.", 400),
        };
  }

  try {
    const fetched = await fetchSafeGithubRawCode(githubUrl);
    return fetched
      ? { ok: true, code: fetched }
      : {
          ok: false,
          response: jsonError("No source code available to audit.", 400),
        };
  } catch (error: unknown) {
    const message =
      error instanceof GithubUpstreamError
        ? error.message
        : "Unable to fetch code from GitHub URL.";
    return { ok: false, response: jsonError(message, 400) };
  }
}

async function runAuditAndRespond(
  code: string,
  language: SupportedLanguage,
  testFramework: SupportedTestFramework
): Promise<NextResponse> {
  try {
    const auditResult = await analyzeCodeWithGemini({
      code,
      language,
      testFramework,
    });
    return jsonSuccess(auditResult, 200);
  } catch (error: unknown) {
    const message =
      error instanceof GeminiAuditError
        ? error.message
        : "An unexpected server error occurred while auditing the code.";
    return jsonError(message, 500);
  }
}

/**
 * POST /api/audit
 * Validates an audit payload, optionally fetches safe raw GitHub content,
 * and returns a structured Gemini security/accessibility/test audit.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const rateLimit = checkAuditRateLimit(getClientIp(request));
  if (!rateLimit.allowed) {
    return createRateLimitExceededResponse(
      "Rate limit exceeded. Maximum 20 audit requests per minute allowed.",
      rateLimit
    );
  }

  const parsedJson = await parseJsonRequestBody(request);
  if (!parsedJson.ok) {
    return parsedJson.response;
  }

  const parsedRequest = AuditRequestSchema.safeParse(parsedJson.data);
  if (!parsedRequest.success) {
    return jsonError(
      "Invalid request payload.",
      400,
      parsedRequest.error.flatten().fieldErrors
    );
  }

  const { code, githubUrl, language, testFramework } = parsedRequest.data;
  const resolved = await resolveCodeToAudit(code, githubUrl);
  if (!resolved.ok) {
    return resolved.response;
  }

  return runAuditAndRespond(resolved.code, language, testFramework);
}
