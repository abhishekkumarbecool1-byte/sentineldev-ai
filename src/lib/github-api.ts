import {
  AUDITABLE_EXTENSIONS,
  GITHUB_API_TIMEOUT_MS,
  GITHUB_FETCH_TIMEOUT_MS,
  MAX_CODE_LENGTH,
  MAX_TREE_FILES,
  MIN_CODE_LENGTH,
  UTF8_MAX_BYTES_PER_CHAR,
} from "@/lib/constants";
import { isSafeRawGithubUrl } from "@/lib/schemas";
import type { GithubFilesResponse } from "@/types/audit";

interface GithubRepoMetadata {
  default_branch?: unknown;
}

interface GithubTreeEntry {
  path?: unknown;
  type?: unknown;
}

interface GithubTreeResponse {
  tree?: unknown;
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
 * Safely fetches raw source code from `https://raw.githubusercontent.com/` with
 * a strict 5-second timeout, redirect blocking, and 15,000-character bounds.
 */
export async function fetchSafeGithubRawCode(
  githubUrl: string
): Promise<string> {
  if (!isSafeRawGithubUrl(githubUrl)) {
    throw new GithubUpstreamError("Invalid or disallowed GitHub raw URL.", 400);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    GITHUB_FETCH_TIMEOUT_MS
  );

  try {
    const response = await fetch(githubUrl, {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: { Accept: "text/plain" },
    });

    if (!response.ok) {
      throw new GithubUpstreamError(
        `Failed to fetch GitHub file (HTTP ${response.status}).`,
        400
      );
    }

    assertContentLengthWithinBounds(response.headers.get("content-length"));
    const rawCode = (await response.text()).trim();
    assertCodeLengthWithinBounds(rawCode);
    return rawCode;
  } catch (error: unknown) {
    if (error instanceof GithubUpstreamError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new GithubUpstreamError(
        "Fetching code from GitHub timed out after 5 seconds.",
        400
      );
    }
    throw new GithubUpstreamError(
      "Unable to fetch code from the provided GitHub URL.",
      400
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

function assertContentLengthWithinBounds(headerValue: string | null): void {
  if (!headerValue) return;
  const contentLength = Number.parseInt(headerValue, 10);
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_CODE_LENGTH * UTF8_MAX_BYTES_PER_CHAR
  ) {
    throw new GithubUpstreamError(
      `Fetched file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`,
      400
    );
  }
}

function assertCodeLengthWithinBounds(rawCode: string): void {
  if (rawCode.length < MIN_CODE_LENGTH) {
    throw new GithubUpstreamError(
      `Fetched file must contain at least ${MIN_CODE_LENGTH} characters.`,
      400
    );
  }
  if (rawCode.length > MAX_CODE_LENGTH) {
    throw new GithubUpstreamError(
      `Fetched file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`,
      400
    );
  }
}

async function fetchGithubJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    GITHUB_API_TIMEOUT_MS
  );

  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "SentinelDev",
      },
    });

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

    return (await response.json()) as T;
  } catch (error: unknown) {
    if (error instanceof GithubUpstreamError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new GithubUpstreamError(
        "GitHub API request timed out after 5 seconds.",
        504
      );
    }
    throw new GithubUpstreamError(
      "Unable to reach the GitHub API for this repository.",
      502
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetches auditable source file paths from a public GitHub repository's
 * default branch tree, capped at `MAX_TREE_FILES`.
 */
export async function fetchAuditableRepoTree(
  owner: string,
  repo: string
): Promise<GithubFilesResponse> {
  const repoMetadata = await fetchGithubJson<GithubRepoMetadata>(
    `https://api.github.com/repos/${owner}/${repo}`
  );

  const defaultBranch =
    typeof repoMetadata.default_branch === "string"
      ? repoMetadata.default_branch.trim()
      : "";

  if (!defaultBranch) {
    throw new GithubUpstreamError(
      "Could not determine the repository's default branch.",
      502
    );
  }

  const treePayload = await fetchGithubJson<GithubTreeResponse>(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(
      defaultBranch
    )}?recursive=1`
  );

  const rawEntries = Array.isArray(treePayload.tree)
    ? (treePayload.tree as GithubTreeEntry[])
    : [];

  const files: string[] = [];
  for (const entry of rawEntries) {
    if (entry.type !== "blob" || typeof entry.path !== "string") continue;
    if (!isAuditableFilePath(entry.path)) continue;

    files.push(entry.path);
    if (files.length >= MAX_TREE_FILES) break;
  }

  return { owner, repo, branch: defaultBranch, files };
}
