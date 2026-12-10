"use client";

import { useCallback, useState } from "react";
import {
  requestGithubRepoFiles,
  resolveRepoFilesRequestPayload,
} from "@/lib/audit-client";
import { inferLanguageFromFilename } from "@/lib/validators";
import type { GithubFilesResponse, SupportedLanguage } from "@/types/audit";

interface UseRepoFileStateOptions {
  onLanguageDetected: (language: SupportedLanguage) => void;
  onValidationError: (message: string | null) => void;
  onApiError: (message: string | null) => void;
}

/**
 * Manages GitHub repository URL input, remote tree fetching, and selected
 * file tracking for the SentinelDev workbench.
 */
export function useRepoFileState({
  onLanguageDetected,
  onValidationError,
  onApiError,
}: UseRepoFileStateOptions) {
  const [githubUrl, setGithubUrl] = useState("");
  const [repoContext, setRepoContext] = useState<GithubFilesResponse | null>(
    null
  );
  const [selectedFile, setSelectedFile] = useState("");
  const [isFetchingFiles, setIsFetchingFiles] = useState(false);

  const handleGithubUrlChange = useCallback(
    (value: string): void => {
      setGithubUrl(value);
      setRepoContext((prev) => (prev ? null : prev));
      setSelectedFile("");
      onValidationError(null);
    },
    [onValidationError]
  );

  const handleSelectRepoFile = useCallback(
    (filePath: string): void => {
      setSelectedFile(filePath);
      onLanguageDetected(inferLanguageFromFilename(filePath));
      onValidationError(null);
    },
    [onLanguageDetected, onValidationError]
  );

  const resetRepoState = useCallback((): void => {
    setGithubUrl("");
    setRepoContext(null);
    setSelectedFile("");
  }, []);

  const handleFetchRepoFiles = useCallback(async (): Promise<void> => {
    onValidationError(null);
    onApiError(null);

    const resolvedRepoReq = resolveRepoFilesRequestPayload(githubUrl);
    if (!resolvedRepoReq.ok) {
      onValidationError(resolvedRepoReq.error);
      return;
    }

    setIsFetchingFiles(true);
    try {
      const treeResult = await requestGithubRepoFiles(resolvedRepoReq.data);
      if (!treeResult.ok) {
        onValidationError(treeResult.error);
        setRepoContext(null);
        setSelectedFile("");
        return;
      }

      setRepoContext(treeResult.data);
      const firstFile = treeResult.data.files[0] ?? "";
      setSelectedFile(firstFile);
      if (firstFile) onLanguageDetected(inferLanguageFromFilename(firstFile));
    } finally {
      setIsFetchingFiles(false);
    }
  }, [githubUrl, onApiError, onLanguageDetected, onValidationError]);

  return {
    githubUrl,
    repoContext,
    selectedFile,
    isFetchingFiles,
    handleGithubUrlChange,
    handleSelectRepoFile,
    handleFetchRepoFiles,
    resetRepoState,
  };
}
