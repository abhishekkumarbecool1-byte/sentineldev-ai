import type { z } from "zod";
import {
  AuditRequestSchema,
  AuditResponseSchema,
  GithubFilesRequestSchema,
  GithubFilesResponseSchema,
} from "@/lib/schemas";
import {
  extractApiErrorMessage,
  isSafeRawGithubUrl,
  parseGithubRepoUrl,
} from "@/lib/validators";
import type {
  AuditInputMode,
  AuditRequest,
  AuditResponse,
  GithubFilesRequest,
  GithubFilesResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

/**
 * Discriminated result returned by client API and validation helpers.
 */
export type ClientCallResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Constructs a safe `raw.githubusercontent.com` URL for a selected repository file.
 */
export function buildRawGithubFileUrl(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): string {
  const encodedPath = filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(
    branch
  )}/${encodedPath}`;
}

/**
 * Validates a repository URL string into a `GithubFilesRequest` payload.
 */
export function resolveRepoFilesRequestPayload(
  rawUrl: string
): ClientCallResult<GithubFilesRequest> {
  const trimmed = rawUrl.trim();
  if (isSafeRawGithubUrl(trimmed)) {
    return {
      ok: false,
      error:
        'Direct raw.githubusercontent.com URL detected — click "Audit Code" directly.',
    };
  }

  const parsedRepoReq = GithubFilesRequestSchema.safeParse({
    repoUrl: trimmed,
  });
  if (!parsedRepoReq.success) {
    return {
      ok: false,
      error:
        parsedRepoReq.error.issues[0]?.message ??
        "Please enter a valid GitHub repository URL.",
    };
  }

  return { ok: true, data: parsedRepoReq.data };
}

function resolveGithubUrlForAudit(
  githubUrl: string,
  repoContext: GithubFilesResponse | null,
  selectedFile: string
): ClientCallResult<string> {
  const trimmed = githubUrl.trim();
  if (repoContext && selectedFile) {
    return {
      ok: true,
      data: buildRawGithubFileUrl(
        repoContext.owner,
        repoContext.repo,
        repoContext.branch,
        selectedFile
      ),
    };
  }

  if (
    trimmed &&
    !isSafeRawGithubUrl(trimmed) &&
    parseGithubRepoUrl(trimmed) !== null
  ) {
    return {
      ok: false,
      error:
        'Click "Fetch Files" to choose a file from this repository, or paste a raw.githubusercontent.com URL.',
    };
  }

  return { ok: true, data: trimmed };
}

/**
 * Validates and resolves client form state into a strict `AuditRequest` payload.
 */
export function resolveAuditRequestPayload(params: {
  inputMode: AuditInputMode;
  code: string;
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
}): ClientCallResult<AuditRequest> {
  const rawInput =
    params.inputMode === "code"
      ? {
          code: params.code,
          language: params.language,
          testFramework: params.testFramework,
        }
      : (() => {
          const urlResolution = resolveGithubUrlForAudit(
            params.githubUrl,
            params.repoContext,
            params.selectedFile
          );
          return urlResolution.ok
            ? {
                githubUrl: urlResolution.data,
                language: params.language,
                testFramework: params.testFramework,
              }
            : urlResolution;
        })();

  if ("ok" in rawInput && !rawInput.ok) {
    return rawInput;
  }

  const parsed = AuditRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check your audit input fields.",
    };
  }
  return { ok: true, data: parsed.data };
}

async function postJsonAndValidate<TResponse>(
  endpoint: string,
  requestBody: unknown,
  responseSchema: z.ZodType<TResponse>,
  fallbackErrorPrefix: string,
  invalidFormatError: string,
  networkError: string
): Promise<ClientCallResult<TResponse>> {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const payload: unknown = await response.json();
    if (!response.ok) {
      return {
        ok: false,
        error: extractApiErrorMessage(
          payload,
          `${fallbackErrorPrefix} (HTTP ${response.status}).`
        ),
      };
    }

    const validated = responseSchema.safeParse(payload);
    if (!validated.success) {
      return { ok: false, error: invalidFormatError };
    }
    return { ok: true, data: validated.data };
  } catch {
    return { ok: false, error: networkError };
  }
}

/**
 * Calls `POST /api/github-files` and validates the returned file tree.
 */
export function requestGithubRepoFiles(
  requestBody: GithubFilesRequest
): Promise<ClientCallResult<GithubFilesResponse>> {
  return postJsonAndValidate(
    "/api/github-files",
    requestBody,
    GithubFilesResponseSchema,
    "Failed to load repository files",
    "Received an unexpected file list format.",
    "Network error while loading GitHub repository files."
  );
}

/**
 * Calls `POST /api/audit` and validates the returned structured audit response.
 */
export function requestCodeAudit(
  requestBody: AuditRequest
): Promise<ClientCallResult<AuditResponse>> {
  return postJsonAndValidate(
    "/api/audit",
    requestBody,
    AuditResponseSchema,
    "Audit request failed",
    "Received an unexpected audit response format.",
    "Network error while contacting the audit service."
  );
}
