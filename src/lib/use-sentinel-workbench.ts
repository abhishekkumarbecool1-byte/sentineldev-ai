"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import {
  requestCodeAudit,
  resolveAuditRequestPayload,
} from "@/lib/audit-client";
import { scrollElementIntoViewOnMobile } from "@/lib/report";
import {
  VULNERABLE_SAMPLE_CODE,
  VULNERABLE_SAMPLE_LANGUAGE,
} from "@/lib/sample-code";
import { useRepoFileState } from "@/lib/use-repo-file-state";
import { inferLanguageFromFilename } from "@/lib/validators";
import type {
  AuditInputMode,
  AuditResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

/**
 * Custom React hook encapsulating SentinelDev workbench state, client-side
 * Zod validation, API calls, and responsive scroll handling.
 */
export function useSentinelWorkbench() {
  const [inputMode, setInputMode] = useState<AuditInputMode>("code");
  const [code, setCode] = useState("");
  const [submittedCode, setSubmittedCode] = useState("");
  const [language, setLanguage] = useState<SupportedLanguage>("auto");
  const [testFramework, setTestFramework] =
    useState<SupportedTestFramework>("vitest");
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResponse | null>(null);

  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  const repo = useRepoFileState({
    onLanguageDetected: setLanguage,
    onValidationError: setValidationError,
    onApiError: setApiError,
  });

  const handleInputModeChange = useCallback((mode: AuditInputMode): void => {
    setInputMode(mode);
    setValidationError(null);
  }, []);

  const handleCodeChange = useCallback((value: string): void => {
    setCode(value);
    setValidationError((prev) => (prev ? null : prev));
  }, []);

  const handleClearError = useCallback((): void => {
    setValidationError(null);
  }, []);

  const handleDropError = useCallback((message: string): void => {
    setValidationError(message);
  }, []);

  const handleDropCodeFile = useCallback(
    (content: string, filename: string): void => {
      setInputMode("code");
      setCode(content);
      setLanguage(inferLanguageFromFilename(filename));
      setValidationError(null);
      setApiError(null);
    },
    []
  );

  const handleLoadSample = useCallback((): void => {
    setInputMode("code");
    setCode(VULNERABLE_SAMPLE_CODE);
    setLanguage(VULNERABLE_SAMPLE_LANGUAGE);
    setValidationError(null);
    setApiError(null);
  }, []);

  const handleTrySampleFromEmptyState = useCallback((): void => {
    handleLoadSample();
    submitButtonRef.current?.focus();
  }, [handleLoadSample]);

  const handleClear = useCallback((): void => {
    if (inputMode === "code") {
      setCode("");
    } else {
      repo.resetRepoState();
    }
    setValidationError(null);
    setApiError(null);
  }, [inputMode, repo]);

  const runAudit = useCallback(async (): Promise<void> => {
    setValidationError(null);
    setApiError(null);

    const resolved = resolveAuditRequestPayload({
      inputMode,
      code,
      githubUrl: repo.githubUrl,
      repoContext: repo.repoContext,
      selectedFile: repo.selectedFile,
      language,
      testFramework,
    });
    if (!resolved.ok) {
      setValidationError(resolved.error);
      return;
    }

    setSubmittedCode(inputMode === "code" ? code : "");
    setIsLoading(true);
    try {
      const auditResult = await requestCodeAudit(resolved.data);
      if (!auditResult.ok) {
        setApiError(auditResult.error);
        setResult(null);
        return;
      }

      setResult(auditResult.data);
      scrollElementIntoViewOnMobile(resultsContainerRef.current);
    } finally {
      setIsLoading(false);
    }
  }, [
    code,
    inputMode,
    language,
    repo.githubUrl,
    repo.repoContext,
    repo.selectedFile,
    testFramework,
  ]);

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

  return {
    inputMode,
    code,
    submittedCode,
    githubUrl: repo.githubUrl,
    repoContext: repo.repoContext,
    selectedFile: repo.selectedFile,
    isFetchingFiles: repo.isFetchingFiles,
    language,
    testFramework,
    isLoading,
    validationError,
    apiError,
    result,
    submitButtonRef,
    resultsContainerRef,
    setLanguage,
    setTestFramework,
    handleInputModeChange,
    handleCodeChange,
    handleClearError,
    handleDropError,
    handleGithubUrlChange: repo.handleGithubUrlChange,
    handleSelectRepoFile: repo.handleSelectRepoFile,
    handleDropCodeFile,
    handleFetchRepoFiles: repo.handleFetchRepoFiles,
    handleLoadSample,
    handleTrySampleFromEmptyState,
    handleClear,
    handleSubmit,
    handleRetry,
  };
}
