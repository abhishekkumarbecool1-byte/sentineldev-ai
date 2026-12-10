import { NextResponse } from "next/server";
import type { RateLimitResult } from "@/types/audit";

/**
 * Result returned when parsing a JSON request body safely.
 */
export type JsonBodyParseResult =
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse };

/**
 * Returns a typed JSON success response with the given HTTP status code.
 */
export function jsonSuccess<T>(
  data: T,
  status = 200,
  headers?: HeadersInit
): NextResponse<T> {
  return NextResponse.json(data, headers ? { status, headers } : { status });
}

/**
 * Returns a standardized JSON error response without leaking internal details.
 */
export function jsonError(
  error: string,
  status = 400,
  details?: Record<string, string[] | undefined>,
  headers?: HeadersInit
): NextResponse {
  const body = details !== undefined ? { error, details } : { error };
  return NextResponse.json(body, headers ? { status, headers } : { status });
}

/**
 * Builds a standardized HTTP 429 rate-limit response with `Retry-After` and
 * `X-RateLimit-*` headers.
 */
export function createRateLimitExceededResponse(
  message: string,
  rateLimit: RateLimitResult
): NextResponse {
  return jsonError(message, 429, undefined, {
    "Retry-After": String(rateLimit.retryAfterSeconds),
    "X-RateLimit-Limit": String(rateLimit.limit),
    "X-RateLimit-Remaining": String(rateLimit.remaining),
  });
}

/**
 * Safely parses an incoming JSON request body, returning a 400 `NextResponse`
 * on malformed JSON.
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
      response: jsonError("Invalid JSON request body.", 400),
    };
  }
}
