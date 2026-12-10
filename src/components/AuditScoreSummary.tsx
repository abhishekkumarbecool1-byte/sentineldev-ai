"use client";

import type { ReactElement } from "react";
import { ScoreRingGauge } from "@/components/ScoreRingGauge";
import { SeverityIcon } from "@/components/SeverityBadge";
import { SEVERITY_ORDER, SEVERITY_STYLES } from "@/lib/constants";
import type { SeverityLevel } from "@/types/audit";

export interface AuditScoreSummaryProps {
  overallScore: number;
  summary: string;
  severityCounts: Record<SeverityLevel, number>;
  severityFilter: SeverityLevel | null;
  onToggleSeverity: (severity: SeverityLevel) => void;
  onResetSeverity: () => void;
}

function SeverityFilterGroup({
  severityCounts,
  severityFilter,
  onToggleSeverity,
  onResetSeverity,
}: {
  severityCounts: Record<SeverityLevel, number>;
  severityFilter: SeverityLevel | null;
  onToggleSeverity: (severity: SeverityLevel) => void;
  onResetSeverity: () => void;
}): ReactElement {
  return (
    <div
      role="group"
      aria-label="Filter findings by severity"
      className="flex flex-wrap items-center gap-2"
    >
      {SEVERITY_ORDER.map((severity) => {
        const isSelected = severityFilter === severity;
        return (
          <button
            key={severity}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onToggleSeverity(severity)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
              isSelected
                ? SEVERITY_STYLES[severity]
                : "border-slate-800 bg-slate-950 text-slate-200 hover:bg-slate-800"
            }`}
          >
            <SeverityIcon severity={severity} />
            <span>
              {severity}: {severityCounts[severity]}
            </span>
          </button>
        );
      })}
      {severityFilter ? (
        <button
          type="button"
          onClick={onResetSeverity}
          className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-300 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          Show all
        </button>
      ) : null}
    </div>
  );
}

/**
 * Displays the circular audit score ring, risk badge, executive summary,
 * and clickable severity filter chips.
 */
export function AuditScoreSummary({
  overallScore,
  summary,
  severityCounts,
  severityFilter,
  onToggleSeverity,
  onResetSeverity,
}: AuditScoreSummaryProps): ReactElement {
  return (
    <>
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:flex-row sm:items-center">
        <ScoreRingGauge overallScore={overallScore} />
        <p className="max-w-[72ch] text-sm leading-relaxed text-slate-200">
          {summary}
        </p>
      </div>
      <SeverityFilterGroup
        severityCounts={severityCounts}
        severityFilter={severityFilter}
        onToggleSeverity={onToggleSeverity}
        onResetSeverity={onResetSeverity}
      />
    </>
  );
}
