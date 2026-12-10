import {
  GITHUB_API_TIMEOUT_MS,
  GITHUB_FETCH_TIMEOUT_MS,
  MAX_TREE_FILES,
} from "@/lib/constants";
import {
  GithubUpstreamError,
  assertGithubApiResponseOk,
  isAuditableFilePath,
  mapGithubFetchError,
  parseDefaultBranch,
  parseGithubTreeBlobPath,
  parseGithubTreeEntries,
} from "@/lib/github-response";
import {
  isSafeRawGithubUrl,
  validateCodeLength,
  validateContentLengthHeader,
} from "@/lib/validators";
import type { GithubFilesResponse } from "@/types/audit";

export { GithubUpstreamError, isAuditableFilePath };

async function fetchGithubJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GITHUB_API_TIMEOUT_MS);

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
    assertGithubApiResponseOk(response);
    return (await response.json()) as unknown;
  } catch (error: unknown) {
    throw mapGithubFetchError(
      error,
      "GitHub API request timed out after 5 seconds.",
      "Unable to reach the GitHub API for this repository.",
      504,
      502
    );
  } finally {
    clearTimeout(timeoutId);
  }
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

    const headerError = validateContentLengthHeader(
      response.headers.get("content-length")
    );
    if (headerError) throw new GithubUpstreamError(headerError, 400);

    const rawCode = (await response.text()).trim();
    const lengthError = validateCodeLength(rawCode);
    if (lengthError) throw new GithubUpstreamError(lengthError, 400);

    return rawCode;
  } catch (error: unknown) {
    throw mapGithubFetchError(
      error,
      "Fetching code from GitHub timed out after 5 seconds.",
      "Unable to fetch code from the provided GitHub URL.",
      400,
      400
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
  const repoMetadata = await fetchGithubJson(
    `https://api.github.com/repos/${owner}/${repo}`
  );
  const defaultBranch = parseDefaultBranch(repoMetadata);
  if (!defaultBranch) {
    throw new GithubUpstreamError(
      "Could not determine the repository's default branch.",
      502
    );
  }

  const treePayload = await fetchGithubJson(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(
      defaultBranch
    )}?recursive=1`
  );

  const files: string[] = [];
  for (const entry of parseGithubTreeEntries(treePayload)) {
    const filePath = parseGithubTreeBlobPath(entry);
    if (!filePath) continue;
    files.push(filePath);
    if (files.length >= MAX_TREE_FILES) break;
  }

  return { owner, repo, branch: defaultBranch, files };
}
