import { AuditRequestSchema, GithubFilesRequestSchema } from "@/lib/schemas";
import { isSafeRawGithubUrl, parseGithubRepoUrl } from "@/lib/validators";
import type {
  AuditInputMode,
  AuditRequest,
  GithubFilesRequest,
  GithubFilesResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

/**
 * Discriminated result returned by client API and validation helpers.
 */
export type ClientCallResult<T> =
  { ok: true; data: T } | { ok: false; error: string };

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
  let rawInput: unknown = {
    code: params.code,
    language: params.language,
    testFramework: params.testFramework,
  };

  if (params.inputMode === "url") {
    const urlResolution = resolveGithubUrlForAudit(
      params.githubUrl,
      params.repoContext,
      params.selectedFile
    );
    if (!urlResolution.ok) return urlResolution;
    rawInput = {
      githubUrl: urlResolution.data,
      language: params.language,
      testFramework: params.testFramework,
    };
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
