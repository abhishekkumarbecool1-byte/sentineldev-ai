"use client";

import type { ReactElement } from "react";
import { AuditResultsPanel } from "@/components/AuditResultsPanel";
import { CodeInputPanel } from "@/components/CodeInputPanel";
import { useAuditSession } from "@/hooks/useAuditSession";

/**
 * Interactive SentinelDev workbench layout wiring the source input panel
 * and audit results dashboard.
 */
export function SentinelWorkbench(): ReactElement {
  const {
    inputMode,
    code,
    submittedCode,
    githubUrl,
    repoContext,
    selectedFile,
    isFetchingFiles,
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
    handleGithubUrlChange,
    handleSelectRepoFile,
    handleDropCodeFile,
    handleFetchRepoFiles,
    handleLoadSample,
    handleTrySampleFromEmptyState,
    handleClear,
    handleSubmit,
    handleRetry,
    handleExportReport,
  } = useAuditSession();

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-5">
        <CodeInputPanel
          inputMode={inputMode}
          code={code}
          githubUrl={githubUrl}
          repoContext={repoContext}
          selectedFile={selectedFile}
          isFetchingFiles={isFetchingFiles}
          language={language}
          testFramework={testFramework}
          isLoading={isLoading}
          validationError={validationError}
          submitButtonRef={submitButtonRef}
          onInputModeChange={handleInputModeChange}
          onCodeChange={handleCodeChange}
          onDropCodeFile={handleDropCodeFile}
          onDropError={handleDropError}
          onGithubUrlChange={handleGithubUrlChange}
          onFetchRepoFiles={handleFetchRepoFiles}
          onSelectRepoFile={handleSelectRepoFile}
          onLanguageChange={setLanguage}
          onTestFrameworkChange={setTestFramework}
          onLoadSample={handleLoadSample}
          onClear={handleClear}
          onClearError={handleClearError}
          onSubmit={handleSubmit}
        />
      </div>

      <div ref={resultsContainerRef} className="min-w-0 lg:col-span-7">
        <AuditResultsPanel
          result={result}
          submittedCode={submittedCode}
          isLoading={isLoading}
          error={apiError}
          onTrySample={handleTrySampleFromEmptyState}
          onRetry={handleRetry}
          onExportReport={handleExportReport}
        />
      </div>
    </div>
  );
}
