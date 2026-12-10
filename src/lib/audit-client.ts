import type { z } from "zod";
import {
  buildRawGithubFileUrl,
  resolveAuditRequestPayload,
  resolveRepoFilesRequestPayload,
  type ClientCallResult,
} from "@/lib/audit-payload";
import { AuditResponseSchema, GithubFilesResponseSchema } from "@/lib/schemas";
import { extractApiErrorMessage } from "@/lib/validators";
import type {
  AuditRequest,
  AuditResponse,
  GithubFilesRequest,
  GithubFilesResponse,
} from "@/types/audit";

export {
  buildRawGithubFileUrl,
  resolveAuditRequestPayload,
  resolveRepoFilesRequestPayload,
};
export type { ClientCallResult };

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
