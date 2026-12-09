import { NextResponse } from "next/server";
import type { RateLimitResult } from "@/types/audit";

/**
 * Result returned when parsing a JSON request body safely.
 */
export type JsonBodyParseResult =
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse };

/**
 * Builds a standardized HTTP 429 rate-limit response with `Retry-After` and
 * `X-RateLimit-*` headers.
 */
export function createRateLimitExceededResponse(
  message: string,
  rateLimit: RateLimitResult
): NextResponse {
  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        "Retry-After": String(rateLimit.retryAfterSeconds),
        "X-RateLimit-Limit": String(rateLimit.limit),
        "X-RateLimit-Remaining": String(rateLimit.remaining),
      },
    }
  );
}

/**
 * Safely parses an incoming JSON request body, returning a 400 `NextResponse`
 * on malformed JSON without leaking internal parser details.
 */
export async function parseJsonRequestBody(
  request: Request
): Promise<JsonBodyParseResult> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      ),
    };
  }
}
