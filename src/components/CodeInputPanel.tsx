"use client";

import {
  memo,
  useCallback,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { AuditFormControls } from "@/components/AuditFormControls";
import { AuditFormModeHeader } from "@/components/AuditFormHeader";
import { CodeInputDropZone } from "@/components/CodeInputDropZone";
import type {
  AuditInputMode,
  GithubFilesResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

export interface CodeInputPanelProps {
  inputMode: AuditInputMode;
  code: string;
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  isFetchingFiles: boolean;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  isLoading: boolean;
  validationError: string | null;
  submitButtonRef?: RefObject<HTMLButtonElement | null>;
  onInputModeChange: (mode: AuditInputMode) => void;
  onCodeChange: (value: string) => void;
  onDropCodeFile: (content: string, filename: string) => void;
  onDropError: (message: string) => void;
  onGithubUrlChange: (value: string) => void;
  onFetchRepoFiles: () => void;
  onSelectRepoFile: (filePath: string) => void;
  onLanguageChange: (value: SupportedLanguage) => void;
  onTestFrameworkChange: (value: SupportedTestFramework) => void;
  onLoadSample: () => void;
  onClear: () => void;
  onClearError: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/**
 * Source input panel combining the Paste Code / GitHub Repo toggle,
 * editor/repo panes, language/framework selectors, and Audit Code button.
 */
export const CodeInputPanel = memo(function CodeInputPanel(
  props: CodeInputPanelProps
) {
  const handleFormKeyDown = useCallback(
    (event: KeyboardEvent<HTMLFormElement>): void => {
      if (event.key === "Escape" && props.validationError) {
        props.onClearError();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        if (!props.isLoading && !props.isFetchingFiles) {
          event.currentTarget.requestSubmit();
        }
      }
    },
    [props]
  );

  return (
    <section
      aria-labelledby="audit-input-heading"
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg sm:p-6"
    >
      <AuditFormModeHeader
        inputMode={props.inputMode}
        onInputModeChange={props.onInputModeChange}
      />
      <form
        onSubmit={props.onSubmit}
        onKeyDown={handleFormKeyDown}
        noValidate
        className="space-y-4"
      >
        <CodeInputDropZone
          inputMode={props.inputMode}
          code={props.code}
          githubUrl={props.githubUrl}
          repoContext={props.repoContext}
          selectedFile={props.selectedFile}
          isFetchingFiles={props.isFetchingFiles}
          isLoading={props.isLoading}
          validationError={props.validationError}
          onCodeChange={props.onCodeChange}
          onDropCodeFile={props.onDropCodeFile}
          onDropError={props.onDropError}
          onGithubUrlChange={props.onGithubUrlChange}
          onFetchRepoFiles={props.onFetchRepoFiles}
          onSelectRepoFile={props.onSelectRepoFile}
          onLoadSample={props.onLoadSample}
          onClear={props.onClear}
        />
        <AuditFormControls
          language={props.language}
          testFramework={props.testFramework}
          isLoading={props.isLoading}
          isFetchingFiles={props.isFetchingFiles}
          submitButtonRef={props.submitButtonRef}
          onLanguageChange={props.onLanguageChange}
          onTestFrameworkChange={props.onTestFrameworkChange}
        />
      </form>
    </section>
  );
});
