"use client";

import { Accessibility, Check, Copy } from "lucide-react";
import { useState, type ReactElement } from "react";
import { SeverityIcon } from "@/components/SeverityBadge";
import {
  DESCRIPTION_COLLAPSE_THRESHOLD,
  SEVERITY_STYLES,
} from "@/lib/constants";
import type { AccessibilityIssue, SecurityIssue } from "@/types/audit";

function CollapsibleText({ text }: { text: string }): ReactElement {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > DESCRIPTION_COLLAPSE_THRESHOLD;
  const display =
    isLong && !expanded
      ? `${text.slice(0, DESCRIPTION_COLLAPSE_THRESHOLD).trimEnd()}...`
      : text;

  return (
    <div className="mt-2">
      <p className="text-sm leading-relaxed text-slate-200">{display}</p>
      {isLong ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1 inline-flex min-h-8 items-center text-xs font-semibold text-blue-300 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}

function FixBox({
  fixText,
  copyId,
  ariaLabel,
  copiedTarget,
  onCopyFix,
}: {
  fixText: string;
  copyId: string;
  ariaLabel: string;
  copiedTarget: string | null;
  onCopyFix: (fixText: string, targetId: string) => void;
}): ReactElement {
  const copied = copiedTarget === copyId;
  return (
    <div className="mt-3 flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3 sm:flex-row sm:items-start sm:justify-between">
      <p className="text-sm text-emerald-200">
        <span className="font-semibold">Fix:</span> {fixText}
      </p>
      <button
        type="button"
        onClick={() => onCopyFix(fixText, copyId)}
        aria-label={ariaLabel}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        {copied ? (
          <>
            <Check
              className="h-3.5 w-3.5 text-emerald-300"
              aria-hidden="true"
            />
            Copied!
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Fix
          </>
        )}
      </button>
    </div>
  );
}

/**
 * Renders a single security vulnerability card with CWE, line number, severity badge, and fix.
 */
export function SecurityIssueCard({
  issue,
  index,
  copiedTarget,
  onCopyFix,
}: {
  issue: SecurityIssue;
  index: number;
  copiedTarget: string | null;
  onCopyFix: (fixText: string, targetId: string) => void;
}): ReactElement {
  return (
    <li className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-100">{issue.title}</h3>
        <div className="flex flex-wrap items-center gap-2">
          {issue.cweId ? (
            <span className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-200">
              {issue.cweId}
            </span>
          ) : null}
          <span className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200">
            {issue.line !== null ? `Line ${issue.line}` : "General"}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-semibold uppercase ${
              SEVERITY_STYLES[issue.severity]
            }`}
          >
            <SeverityIcon severity={issue.severity} />
            {issue.severity}
          </span>
        </div>
      </div>
      <CollapsibleText text={issue.description} />
      <FixBox
        fixText={issue.fix}
        copyId={`sec-fix-${index}`}
        ariaLabel={`Copy fix for ${issue.title}`}
        copiedTarget={copiedTarget}
        onCopyFix={onCopyFix}
      />
    </li>
  );
}

/**
 * Renders a single WCAG 2.1 AA accessibility violation card with severity badge and fix.
 */
export function AccessibilityIssueCard({
  issue,
  index,
  copiedTarget,
  onCopyFix,
}: {
  issue: AccessibilityIssue;
  index: number;
  copiedTarget: string | null;
  onCopyFix: (fixText: string, targetId: string) => void;
}): ReactElement {
  return (
    <li className="rounded-xl border border-slate-800 bg-slate-950/90 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
          <Accessibility className="h-4 w-4 text-blue-300" aria-hidden="true" />
          {issue.wcagRule}
        </h3>
        <span
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-semibold uppercase ${
            SEVERITY_STYLES[issue.severity]
          }`}
        >
          <SeverityIcon severity={issue.severity} />
          {issue.severity}
        </span>
      </div>
      <CollapsibleText text={issue.description} />
      <FixBox
        fixText={issue.fix}
        copyId={`a11y-fix-${index}`}
        ariaLabel={`Copy fix for ${issue.wcagRule}`}
        copiedTarget={copiedTarget}
        onCopyFix={onCopyFix}
      />
    </li>
  );
}
