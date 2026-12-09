import { NextResponse } from "next/server";
import {
  createRateLimitExceededResponse,
  parseJsonRequestBody,
} from "@/lib/api-helpers";
import {
  fetchAuditableRepoTree,
  GithubUpstreamError,
} from "@/lib/github-api";
import {
  getCachedGithubTree,
  setCachedGithubTree,
} from "@/lib/github-cache";
import { checkGithubFilesRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  GithubFilesRequestSchema,
  parseGithubRepoUrl,
} from "@/lib/schemas";

export const maxDuration = 30;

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
  if (!parsedJson.ok) return parsedJson.response;

  const parsedRequest = GithubFilesRequestSchema.safeParse(parsedJson.data);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: "Invalid GitHub repository URL.",
        details: parsedRequest.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const repoParts = parseGithubRepoUrl(parsedRequest.data.repoUrl);
  if (!repoParts) {
    return NextResponse.json(
      { error: "Invalid GitHub repository URL." },
      { status: 400 }
    );
  }

  const { owner, repo } = repoParts;
  const cachedTree = getCachedGithubTree(owner, repo);
  if (cachedTree) {
    return NextResponse.json(cachedTree, { status: 200 });
  }

  try {
    const resultPayload = await fetchAuditableRepoTree(owner, repo);
    setCachedGithubTree(owner, repo, resultPayload);
    return NextResponse.json(resultPayload, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof GithubUpstreamError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error while fetching repository files." },
      { status: 500 }
    );
  }
}
