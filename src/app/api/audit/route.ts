import { NextResponse } from "next/server";
import {
  createRateLimitExceededResponse,
  parseJsonRequestBody,
} from "@/lib/api-helpers";
import { analyzeCodeWithGemini, GeminiAuditError } from "@/lib/gemini";
import {
  fetchSafeGithubRawCode,
  GithubUpstreamError,
} from "@/lib/github-api";
import { checkAuditRateLimit, getClientIp } from "@/lib/rate-limit";
import { AuditRequestSchema } from "@/lib/schemas";

export const maxDuration = 60;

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
  if (!parsedJson.ok) return parsedJson.response;

  const parsedRequest = AuditRequestSchema.safeParse(parsedJson.data);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: "Invalid request payload.",
        details: parsedRequest.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { code, githubUrl, language, testFramework } = parsedRequest.data;
  let codeToAnalyze = code;

  if (githubUrl) {
    try {
      codeToAnalyze = await fetchSafeGithubRawCode(githubUrl);
    } catch (error: unknown) {
      const message =
        error instanceof GithubUpstreamError
          ? error.message
          : "Unable to fetch code from GitHub URL.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  if (!codeToAnalyze) {
    return NextResponse.json(
      { error: "No source code available to audit." },
      { status: 400 }
    );
  }

  try {
    const auditResult = await analyzeCodeWithGemini({
      code: codeToAnalyze,
      language,
      testFramework,
    });
    return NextResponse.json(auditResult, { status: 200 });
  } catch (error: unknown) {
    const message =
      error instanceof GeminiAuditError
        ? error.message
        : "An unexpected server error occurred while auditing the code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
