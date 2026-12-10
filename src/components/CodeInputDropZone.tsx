"use client";

import { useMemo, type ReactElement } from "react";
import { AuditEditorToolbar } from "@/components/AuditFormHeader";
import { CodeEditorPane } from "@/components/CodeEditorPane";
import { RepoInputPanel } from "@/components/RepoInputPanel";
import { MAX_VISIBLE_GUTTER_LINES } from "@/lib/constants";
import { useCodeFileDrop } from "@/lib/use-code-drop";
import type { AuditInputMode, GithubFilesResponse } from "@/types/audit";

export interface CodeInputDropZoneProps {
  inputMode: AuditInputMode;
  code: string;
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  isFetchingFiles: boolean;
  isLoading: boolean;
  validationError: string | null;
  onCodeChange: (value: string) => void;
  onDropCodeFile: (content: string, filename: string) => void;
  onDropError: (message: string) => void;
  onGithubUrlChange: (value: string) => void;
  onFetchRepoFiles: () => void;
  onSelectRepoFile: (filePath: string) => void;
  onLoadSample: () => void;
  onClear: () => void;
}

function computeLineGutter(code: string): {
  lineNumbers: number[];
  hasOverflowLines: boolean;
} {
  const count = Math.max(1, code.split("\n").length);
  const visibleCount = Math.min(count, MAX_VISIBLE_GUTTER_LINES);
  return {
    lineNumbers: Array.from({ length: visibleCount }, (_, idx) => idx + 1),
    hasOverflowLines: count > MAX_VISIBLE_GUTTER_LINES,
  };
}

/**
 * Drag-and-drop container toggling between the code editor and GitHub repo pane.
 */
export function CodeInputDropZone(props: CodeInputDropZoneProps): ReactElement {
  const { isDragging, handleDragOver, handleDragLeave, handleDrop } =
    useCodeFileDrop(props.onDropCodeFile, props.onDropError);
  const { lineNumbers, hasOverflowLines } = useMemo(
    () => computeLineGutter(props.code),
    [props.code]
  );
  const isCodeMode = props.inputMode === "code";

  return (
    <div
      onDragOver={isCodeMode ? handleDragOver : undefined}
      onDragLeave={isCodeMode ? handleDragLeave : undefined}
      onDrop={isCodeMode ? handleDrop : undefined}
      className={`overflow-hidden rounded-xl border bg-slate-950 transition-colors duration-150 ${
        isDragging
          ? "border-blue-400 ring-2 ring-blue-500/30"
          : "border-slate-800"
      }`}
    >
      <AuditEditorToolbar
        inputMode={props.inputMode}
        codeLength={props.code.length}
        disabled={props.isLoading || props.isFetchingFiles}
        onLoadSample={props.onLoadSample}
        onClear={props.onClear}
      />
      {isCodeMode ? (
        <CodeEditorPane
          code={props.code}
          lineNumbers={lineNumbers}
          hasOverflowLines={hasOverflowLines}
          validationError={props.validationError}
          onCodeChange={props.onCodeChange}
        />
      ) : (
        <RepoInputPanel
          githubUrl={props.githubUrl}
          repoContext={props.repoContext}
          selectedFile={props.selectedFile}
          isFetchingFiles={props.isFetchingFiles}
          isLoading={props.isLoading}
          validationError={props.validationError}
          onGithubUrlChange={props.onGithubUrlChange}
          onFetchRepoFiles={props.onFetchRepoFiles}
          onSelectRepoFile={props.onSelectRepoFile}
        />
      )}
    </div>
  );
}
