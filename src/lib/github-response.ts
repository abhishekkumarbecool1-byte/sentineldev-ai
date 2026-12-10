import { AUDITABLE_EXTENSIONS } from "@/lib/constants";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Returns `true` when a repository tree path points to an auditable source file
 * outside `node_modules`, `.next`, and `package-lock.json`.
 */
export function isAuditableFilePath(filePath: string): boolean {
  const segments = filePath.split("/");
  if (
    segments.includes("node_modules") ||
    segments.includes(".next") ||
    segments[segments.length - 1] === "package-lock.json"
  ) {
    return false;
  }

  const lower = filePath.toLowerCase();
  return AUDITABLE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Typed error raised when fetching raw source code or repository trees from GitHub fails.
 */
export class GithubUpstreamError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GithubUpstreamError";
    this.status = status;
  }
}

/**
 * Maps fetch exceptions into bounded `GithubUpstreamError` instances.
 */
export function mapGithubFetchError(
  error: unknown,
  timeoutMessage: string,
  fallbackMessage: string,
  timeoutStatus: number,
  fallbackStatus: number
): GithubUpstreamError {
  if (error instanceof GithubUpstreamError) {
    return error;
  }
  if (error instanceof Error && error.name === "AbortError") {
    return new GithubUpstreamError(timeoutMessage, timeoutStatus);
  }
  return new GithubUpstreamError(fallbackMessage, fallbackStatus);
}

/**
 * Validates GitHub REST API HTTP status codes and throws user-safe errors.
 */
export function assertGithubApiResponseOk(response: Response): void {
  if (response.status === 404) {
    throw new GithubUpstreamError(
      "GitHub repository or branch was not found, or the repository is private.",
      404
    );
  }
  if (response.status === 403 || response.status === 429) {
    throw new GithubUpstreamError(
      "GitHub API rate limit exceeded. Please try again later or paste code directly.",
      response.status
    );
  }
  if (!response.ok) {
    throw new GithubUpstreamError(
      `GitHub API request failed (HTTP ${response.status}).`,
      502
    );
  }
}

/**
 * Extracts a validated default branch name from a GitHub repository metadata response.
 */
export function parseDefaultBranch(payload: unknown): string | null {
  if (!isPlainObject(payload) || typeof payload.default_branch !== "string") {
    return null;
  }
  const branch = payload.default_branch.trim();
  return branch || null;
}

/**
 * Extracts an auditable blob file path from a GitHub git-tree entry, or `null`.
 */
export function parseGithubTreeBlobPath(entry: unknown): string | null {
  if (!isPlainObject(entry)) {
    return null;
  }
  if (entry.type !== "blob" || typeof entry.path !== "string") {
    return null;
  }
  return isAuditableFilePath(entry.path) ? entry.path : null;
}

/**
 * Extracts the raw `tree` array from a GitHub git-tree API payload.
 */
export function parseGithubTreeEntries(payload: unknown): unknown[] {
  if (!isPlainObject(payload) || !Array.isArray(payload.tree)) {
    return [];
  }
  return payload.tree;
}
