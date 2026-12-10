"use client";

import { useCallback, useRef, useState } from "react";
import { triggerMarkdownDownload } from "@/lib/report";
import {
  VULNERABLE_SAMPLE_CODE,
  VULNERABLE_SAMPLE_LANGUAGE,
} from "@/lib/sample-code";
import { useAuditRunner } from "@/lib/use-audit-runner";
import { useRepoFileState } from "@/lib/use-repo-file-state";
import { inferLanguageFromFilename } from "@/lib/validators";
import type {
  AuditInputMode,
  AuditResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

/**
 * Custom React hook encapsulating SentinelDev audit session state, GitHub repo
 * file fetching, sample loading, audit execution, and Markdown report export.
 */
export function useAuditSession() {
  const [inputMode, setInputMode] = useState<AuditInputMode>("code");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState<SupportedLanguage>("auto");
  const [testFramework, setTestFramework] =
    useState<SupportedTestFramework>("vitest");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  const repo = useRepoFileState({
    onLanguageDetected: setLanguage,
    onValidationError: setValidationError,
    onApiError: setApiError,
  });

  const runner = useAuditRunner({
    inputMode,
    code,
    githubUrl: repo.githubUrl,
    repoContext: repo.repoContext,
    selectedFile: repo.selectedFile,
    language,
    testFramework,
    resultsContainerRef,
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

  const handleExportReport = useCallback((auditResult: AuditResponse): void => {
    triggerMarkdownDownload(auditResult);
  }, []);

  return {
    inputMode,
    code,
    submittedCode: runner.submittedCode,
    githubUrl: repo.githubUrl,
    repoContext: repo.repoContext,
    selectedFile: repo.selectedFile,
    isFetchingFiles: repo.isFetchingFiles,
    language,
    testFramework,
    isLoading: runner.isLoading,
    validationError,
    apiError,
    result: runner.result,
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
    handleSubmit: runner.handleSubmit,
    handleRetry: runner.handleRetry,
    handleExportReport,
  };
}
