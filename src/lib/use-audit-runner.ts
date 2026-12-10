"use client";

import { useCallback, useState, type FormEvent, type RefObject } from "react";
import {
  requestCodeAudit,
  resolveAuditRequestPayload,
} from "@/lib/audit-client";
import { scrollElementIntoViewOnMobile } from "@/lib/report";
import type {
  AuditInputMode,
  AuditResponse,
  GithubFilesResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

interface UseAuditRunnerParams {
  inputMode: AuditInputMode;
  code: string;
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  resultsContainerRef: RefObject<HTMLDivElement | null>;
  onValidationError: (message: string | null) => void;
  onApiError: (message: string | null) => void;
}

/**
 * Manages audit execution, loading state, submitted code snapshots, and retry triggers.
 */
export function useAuditRunner(params: UseAuditRunnerParams) {
  const [submittedCode, setSubmittedCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AuditResponse | null>(null);

  const runAudit = useCallback(async (): Promise<void> => {
    params.onValidationError(null);
    params.onApiError(null);

    const resolved = resolveAuditRequestPayload(params);
    if (!resolved.ok) {
      params.onValidationError(resolved.error);
      return;
    }

    setSubmittedCode(params.inputMode === "code" ? params.code : "");
    setIsLoading(true);
    try {
      const auditResult = await requestCodeAudit(resolved.data);
      if (!auditResult.ok) {
        params.onApiError(auditResult.error);
        setResult(null);
        return;
      }
      setResult(auditResult.data);
      scrollElementIntoViewOnMobile(params.resultsContainerRef.current);
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      void runAudit();
    },
    [runAudit]
  );

  const handleRetry = useCallback((): void => {
    void runAudit();
  }, [runAudit]);

  return { submittedCode, isLoading, result, handleSubmit, handleRetry };
}
