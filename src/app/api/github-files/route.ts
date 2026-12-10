import type { NextResponse } from "next/server";
import {
  createRateLimitExceededResponse,
  jsonError,
  jsonSuccess,
  parseJsonRequestBody,
} from "@/lib/api-response";
import {
  fetchAuditableRepoTree,
  GithubUpstreamError,
} from "@/lib/github-api";
import {
  getCachedGithubTree,
  setCachedGithubTree,
} from "@/lib/github-cache";
import { checkGithubFilesRateLimit, getClientIp } from "@/lib/rate-limit";
import { GithubFilesRequestSchema } from "@/lib/schemas";
import { parseGithubRepoUrl } from "@/lib/validators";

export const maxDuration = 30;

async function fetchAndCacheRepoTree(
  owner: string,
  repo: string
): Promise<NextResponse> {
  try {
    const resultPayload = await fetchAuditableRepoTree(owner, repo);
    setCachedGithubTree(owner, repo, resultPayload);
    return jsonSuccess(resultPayload, 200);
  } catch (error: unknown) {
    if (error instanceof GithubUpstreamError) {
      return jsonError(error.message, error.status);
    }
    return jsonError("Unexpected error while fetching repository files.", 500);
  }
}

/**
 * POST /api/github-files
 * Fetches auditable source file paths from a public GitHub repository's
 * default branch tree, backed by a bounded 60-second in-memory cache.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const rateLimit = checkGithubFilesRateLimit(getClientIp(request));
  if (!rateLimit.allowed) {
    return createRateLimitExceededResponse(
      "Rate limit exceeded. Maximum 20 repository lookups per minute allowed.",
      rateLimit
    );
  }

  const parsedJson = await parseJsonRequestBody(request);
  if (!parsedJson.ok) {
    return parsedJson.response;
  }

  const parsedRequest = GithubFilesRequestSchema.safeParse(parsedJson.data);
  if (!parsedRequest.success) {
    return jsonError(
      "Invalid GitHub repository URL.",
      400,
      parsedRequest.error.flatten().fieldErrors
    );
  }

  const repoParts = parseGithubRepoUrl(parsedRequest.data.repoUrl);
  if (!repoParts) {
    return jsonError("Invalid GitHub repository URL.", 400);
  }

  const cachedTree = getCachedGithubTree(repoParts.owner, repoParts.repo);
  if (cachedTree) {
    return jsonSuccess(cachedTree, 200);
  }

  return fetchAndCacheRepoTree(repoParts.owner, repoParts.repo);
}
