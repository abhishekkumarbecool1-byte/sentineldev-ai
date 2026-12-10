"use client";

import type { ReactElement } from "react";
import {
  PatchedCodePanel,
  UnitTestsPanel,
} from "@/components/AuditCodePreview";
import { AuditIssueList } from "@/components/AuditIssueList";
import type { useAuditResultsState } from "@/lib/use-audit-results-state";
import type { AuditResponse } from "@/types/audit";

/**
 * Renders the currently selected tabpanel inside `AuditResultsPanel`.
 */
export function AuditTabContent({
  result,
  submittedCode,
  state,
}: {
  result: AuditResponse;
  submittedCode: string;
  state: ReturnType<typeof useAuditResultsState>;
}): ReactElement {
  if (state.activeTab === "security" || state.activeTab === "accessibility") {
    const kind = state.activeTab;
    return (
      <div id={`panel-${kind}`} role="tabpanel" aria-labelledby={`tab-${kind}`}>
        <AuditIssueList
          kind={kind}
          securityIssues={state.filteredSecurityIssues}
          accessibilityIssues={state.filteredAccessibilityIssues}
          severityFilter={state.severityFilter}
          copiedTarget={state.copiedTarget}
          onCopyFix={state.handleCopyText}
        />
      </div>
    );
  }

  if (state.activeTab === "patched") {
    return (
      <PatchedCodePanel
        patchedCode={result.patchedCode}
        submittedCode={submittedCode}
        codeDiffView={state.codeDiffView}
        copiedTarget={state.copiedTarget}
        onChangeDiffView={state.setCodeDiffView}
        onCopyCode={state.handleCopyText}
      />
    );
  }

  return (
    <UnitTestsPanel
      unitTests={result.unitTests}
      copiedTarget={state.copiedTarget}
      onCopyCode={state.handleCopyText}
    />
  );
}
