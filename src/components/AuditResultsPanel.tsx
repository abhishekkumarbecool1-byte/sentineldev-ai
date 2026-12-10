"use client";

import { Download } from "lucide-react";
import { memo, useCallback, useRef, type KeyboardEvent } from "react";
import {
  AuditErrorBanner,
  AuditLoadingSkeleton,
  AuditResultsTabs,
} from "@/components/AuditResultsControls";
import { AuditResultsEmptyState } from "@/components/AuditResultsEmptyState";
import { AuditScoreSummary } from "@/components/AuditScoreSummary";
import { AuditTabContent } from "@/components/AuditTabContent";
import { useAuditResultsState } from "@/lib/use-audit-results-state";
import type { AuditResponse, ResultsTabId } from "@/types/audit";

export interface AuditResultsPanelProps {
  result: AuditResponse | null;
  submittedCode: string;
  isLoading: boolean;
  error: string | null;
  onTrySample: () => void;
  onRetry: () => void;
  onExportReport: (result: AuditResponse) => void;
}

function getNextTabIndex(
  key: string,
  currentIndex: number,
  totalTabs: number
): number | null {
  if (key === "ArrowRight") return (currentIndex + 1) % totalTabs;
  if (key === "ArrowLeft") return (currentIndex - 1 + totalTabs) % totalTabs;
  if (key === "Home") return 0;
  if (key === "End") return totalTabs - 1;
  return null;
}

/**
 * Interactive audit results dashboard managing loading states, error recovery,
 * keyboard-accessible tab navigation, severity filters, and Markdown export.
 */
export const AuditResultsPanel = memo(function AuditResultsPanel({
  result,
  submittedCode,
  isLoading,
  error,
  onTrySample,
  onRetry,
  onExportReport,
}: AuditResultsPanelProps) {
  const state = useAuditResultsState(result, isLoading);
  const tabRefs = useRef<Record<ResultsTabId, HTMLButtonElement | null>>({
    security: null,
    accessibility: null,
    patched: null,
    tests: null,
  });

  const registerTabRef = useCallback(
    (tabId: ResultsTabId, element: HTMLButtonElement | null): void => {
      tabRefs.current[tabId] = element;
    },
    []
  );

  const handleDownloadReport = useCallback((): void => {
    if (result) onExportReport(result);
  }, [onExportReport, result]);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number): void => {
      const nextIndex = getNextTabIndex(
        event.key,
        currentIndex,
        state.tabs.length
      );
      if (nextIndex === null) return;
      event.preventDefault();
      const nextTab = state.tabs[nextIndex];
      if (!nextTab) return;
      state.setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    },
    [state]
  );

  return (
    <section
      aria-labelledby="audit-results-heading"
      aria-live="polite"
      aria-busy={isLoading}
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="audit-results-heading"
          className="text-sm font-semibold uppercase tracking-wider text-slate-200"
        >
          Audit Results
        </h2>
        {result && !isLoading ? (
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Markdown report
          </button>
        ) : null}
      </div>

      {error ? <AuditErrorBanner error={error} onRetry={onRetry} /> : null}
      {isLoading ? (
        <AuditLoadingSkeleton stepIndex={state.loadingStepIndex} />
      ) : null}
      {!isLoading && !error && !result ? (
        <AuditResultsEmptyState onTrySample={onTrySample} />
      ) : null}

      {!isLoading && result ? (
        <div className="space-y-4">
          <AuditScoreSummary
            overallScore={result.overallScore}
            summary={result.summary}
            severityCounts={state.severityCounts}
            severityFilter={state.severityFilter}
            onToggleSeverity={state.handleToggleSeverity}
            onResetSeverity={state.handleResetSeverity}
          />
          <AuditResultsTabs
            tabs={state.tabs}
            activeTab={state.activeTab}
            onRegisterTabRef={registerTabRef}
            onSelectTab={state.setActiveTab}
            onTabKeyDown={handleTabKeyDown}
          />
          <AuditTabContent
            result={result}
            submittedCode={submittedCode}
            state={state}
          />
        </div>
      ) : null}
    </section>
  );
});
