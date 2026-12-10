"use client";

import type { ReactElement } from "react";
import type { GithubFilesResponse } from "@/types/audit";

/**
 * Accessible file selector rendered after fetching a GitHub repository's file tree.
 */
export function RepoFilePicker({
  repoContext,
  selectedFile,
  onSelectRepoFile,
}: {
  repoContext: GithubFilesResponse;
  selectedFile: string;
  onSelectRepoFile: (filePath: string) => void;
}): ReactElement {
  if (repoContext.files.length === 0) {
    return (
      <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
        <p className="text-xs text-amber-200">
          No auditable source files found in {repoContext.owner}/
          {repoContext.repo} ({repoContext.branch}).
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
      <div>
        <label
          htmlFor="github-file-select"
          className="mb-1.5 block text-xs font-medium text-slate-200"
        >
          Select File to Audit ({repoContext.files.length} files in{" "}
          {repoContext.owner}/{repoContext.repo}@{repoContext.branch})
        </label>
        <select
          id="github-file-select"
          name="githubFile"
          value={selectedFile}
          onChange={(event) => onSelectRepoFile(event.target.value)}
          className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          {repoContext.files.map((filePath) => (
            <option key={filePath} value={filePath}>
              {filePath}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
