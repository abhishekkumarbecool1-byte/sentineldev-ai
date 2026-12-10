"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COPY_FEEDBACK_DURATION_MS,
  LOADING_STEP_INTERVAL_MS,
  LOADING_STEPS,
} from "@/lib/constants";
import type {
  AuditResponse,
  CodeDiffView,
  ResultsTabId,
  SeverityLevel,
} from "@/types/audit";

function buildResultTabs(
  result: AuditResponse | null
): ReadonlyArray<{ id: ResultsTabId; label: string }> {
  return [
    {
      id: "security",
      label: result ? `Security (${result.securityIssues.length})` : "Security",
    },
    {
      id: "accessibility",
      label: result
        ? `Accessibility (${result.accessibilityIssues.length})`
        : "Accessibility",
    },
    { id: "patched", label: "Patched Code" },
    { id: "tests", label: "Tests" },
  ];
}

function computeSeverityCounts(
  result: AuditResponse | null
): Record<SeverityLevel, number> {
  const counts: Record<SeverityLevel, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };
  if (!result) return counts;
  for (const issue of result.securityIssues) counts[issue.severity] += 1;
  for (const issue of result.accessibilityIssues) counts[issue.severity] += 1;
  return counts;
}

function filterBySeverity<T extends { severity: SeverityLevel }>(
  issues: readonly T[],
  severityFilter: SeverityLevel | null
): T[] {
  if (!severityFilter) return [...issues];
  return issues.filter((issue) => issue.severity === severityFilter);
}

function useLoadingStepCycle(isLoading: boolean): number {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!isLoading) return undefined;
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
    }, LOADING_STEP_INTERVAL_MS);
    return () => {
      clearInterval(timer);
      setStepIndex(0);
    };
  }, [isLoading]);

  return isLoading ? stepIndex : 0;
}

function useCopyFeedback() {
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyText = useCallback(
    async (text: string, target: string): Promise<void> => {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
        setCopiedTarget(target);
        copyTimerRef.current = setTimeout(() => {
          setCopiedTarget((current) => (current === target ? null : current));
          copyTimerRef.current = null;
        }, COPY_FEEDBACK_DURATION_MS);
      } catch {
        setCopiedTarget(null);
      }
    },
    []
  );

  return { copiedTarget, handleCopyText };
}

/**
 * Encapsulates tab selection, severity filtering, cycling loading steps,
 * and clipboard feedback timer management for `AuditResultsPanel`.
 */
export function useAuditResultsState(
  result: AuditResponse | null,
  isLoading: boolean
) {
  const [activeTab, setActiveTab] = useState<ResultsTabId>("security");
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | null>(
    null
  );
  const [codeDiffView, setCodeDiffView] = useState<CodeDiffView>("after");
  const loadingStepIndex = useLoadingStepCycle(isLoading);
  const { copiedTarget, handleCopyText } = useCopyFeedback();

  const handleToggleSeverity = useCallback((severity: SeverityLevel): void => {
    setSeverityFilter((prev) => (prev === severity ? null : severity));
  }, []);

  const handleResetSeverity = useCallback((): void => {
    setSeverityFilter(null);
  }, []);

  const tabs = useMemo(() => buildResultTabs(result), [result]);
  const severityCounts = useMemo(() => computeSeverityCounts(result), [result]);
  const filteredSecurityIssues = useMemo(
    () =>
      result ? filterBySeverity(result.securityIssues, severityFilter) : [],
    [result, severityFilter]
  );
  const filteredAccessibilityIssues = useMemo(
    () =>
      result
        ? filterBySeverity(result.accessibilityIssues, severityFilter)
        : [],
    [result, severityFilter]
  );

  return {
    activeTab,
    setActiveTab,
    severityFilter,
    codeDiffView,
    setCodeDiffView,
    copiedTarget,
    loadingStepIndex,
    tabs,
    severityCounts,
    filteredSecurityIssues,
    filteredAccessibilityIssues,
    handleCopyText,
    handleToggleSeverity,
    handleResetSeverity,
  };
}
