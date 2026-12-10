import {
  MAX_CODE_LENGTH,
  MIN_CODE_LENGTH,
  RAW_GITHUB_PREFIX,
  SAFE_GITHUB_SEGMENT_REGEX,
  SUPPORTED_LANGUAGES,
  SUPPORTED_TEST_FRAMEWORKS,
  UTF8_MAX_BYTES_PER_CHAR,
} from "@/lib/constants";
import type { SupportedLanguage, SupportedTestFramework } from "@/types/audit";

function hasCleanOrigin(parsed: URL, hostname: string): boolean {
  return (
    parsed.protocol === "https:" &&
    parsed.hostname === hostname &&
    parsed.port === "" &&
    parsed.username === "" &&
    parsed.password === ""
  );
}

function isSafeRepoSegment(segment: string): boolean {
  return (
    segment !== "." &&
    segment !== ".." &&
    SAFE_GITHUB_SEGMENT_REGEX.test(segment)
  );
}

/**
 * Validates that a URL is an HTTPS raw GitHub content URL to prevent SSRF.
 */
export function isSafeRawGithubUrl(value: string): boolean {
  if (!value.startsWith(RAW_GITHUB_PREFIX)) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return (
      hasCleanOrigin(parsed, "raw.githubusercontent.com") &&
      parsed.pathname.length > 1
    );
  } catch {
    return false;
  }
}

/**
 * Parses and validates an HTTPS GitHub repository URL (`https://github.com/{owner}/{repo}`)
 * to prevent SSRF or path-traversal attacks.
 */
export function parseGithubRepoUrl(
  value: string
): { owner: string; repo: string } | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (
    !hasCleanOrigin(parsed, "github.com") ||
    parsed.search !== "" ||
    parsed.hash !== ""
  ) {
    return null;
  }

  const segments = parsed.pathname
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean);
  if (segments.length !== 2) return null;

  const owner = segments[0] ?? "";
  const rawRepo = segments[1] ?? "";
  const repo = rawRepo.endsWith(".git") ? rawRepo.slice(0, -4) : rawRepo;
  if (!isSafeRepoSegment(owner) || !isSafeRepoSegment(repo)) {
    return null;
  }

  return { owner, repo };
}

/**
 * Infers a supported audit language from a file path extension.
 */
export function inferLanguageFromFilename(filePath: string): SupportedLanguage {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) return "typescript";
  if (lower.endsWith(".js") || lower.endsWith(".jsx")) return "javascript";
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";
  return "auto";
}

/**
 * Validates that fetched `Content-Length` headers fit within the UTF-8 byte cap.
 */
export function validateContentLengthHeader(
  headerValue: string | null
): string | null {
  if (!headerValue) return null;
  const contentLength = Number.parseInt(headerValue, 10);
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_CODE_LENGTH * UTF8_MAX_BYTES_PER_CHAR
  ) {
    return `Fetched file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`;
  }
  return null;
}

/**
 * Validates that trimmed source code satisfies the minimum and maximum length bounds.
 */
export function validateCodeLength(rawCode: string): string | null {
  if (rawCode.length < MIN_CODE_LENGTH) {
    return `Fetched file must contain at least ${MIN_CODE_LENGTH} characters.`;
  }
  if (rawCode.length > MAX_CODE_LENGTH) {
    return `Fetched file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`;
  }
  return null;
}

/**
 * Safely extracts an API error message string from an untyped JSON payload.
 */
export function extractApiErrorMessage(
  payload: unknown,
  fallback: string
): string {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error || fallback;
  }
  return fallback;
}

/**
 * Safely narrows a select input value to a `SupportedLanguage`.
 */
export function parseSupportedLanguage(value: string): SupportedLanguage {
  return SUPPORTED_LANGUAGES.find((item) => item === value) ?? "auto";
}

/**
 * Safely narrows a select input value to a `SupportedTestFramework`.
 */
export function parseSupportedTestFramework(
  value: string
): SupportedTestFramework {
  return SUPPORTED_TEST_FRAMEWORKS.find((item) => item === value) ?? "vitest";
}
