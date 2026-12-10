"use client";

import { CheckCircle2 } from "lucide-react";
import type { ReactElement } from "react";
import {
  AccessibilityIssueCard,
  SecurityIssueCard,
} from "@/components/AuditIssueCards";
import type {
  AccessibilityIssue,
  SecurityIssue,
  SeverityLevel,
} from "@/types/audit";

export interface AuditIssueListProps {
  kind: "security" | "accessibility";
  securityIssues: readonly SecurityIssue[];
  accessibilityIssues: readonly AccessibilityIssue[];
  severityFilter: SeverityLevel | null;
  copiedTarget: string | null;
  onCopyFix: (fixText: string, targetId: string) => void;
}

function EmptyIssuesBanner({ message }: { message: string }): ReactElement {
  return (
    <p className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100">
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

/**
 * Renders filtered Security or WCAG 2.1 AA Accessibility issue cards with
 * severity badges, collapsible descriptions, and copyable fixes.
 */
export function AuditIssueList({
  kind,
  securityIssues,
  accessibilityIssues,
  severityFilter,
  copiedTarget,
  onCopyFix,
}: AuditIssueListProps): ReactElement {
  if (kind === "security") {
    if (securityIssues.length === 0) {
      return (
        <EmptyIssuesBanner
          message={
            severityFilter
              ? `No ${severityFilter} security issues found.`
              : "No security vulnerabilities detected."
          }
        />
      );
    }

    return (
      <ul className="space-y-3">
        {securityIssues.map((issue, index) => (
          <SecurityIssueCard
            key={`${issue.title}-${index}`}
            issue={issue}
            index={index}
            copiedTarget={copiedTarget}
            onCopyFix={onCopyFix}
          />
        ))}
      </ul>
    );
  }

  if (accessibilityIssues.length === 0) {
    return (
      <EmptyIssuesBanner
        message={
          severityFilter
            ? `No ${severityFilter} accessibility issues found.`
            : "No WCAG AA accessibility issues detected."
        }
      />
    );
  }

  return (
    <ul className="space-y-3">
      {accessibilityIssues.map((issue, index) => (
        <AccessibilityIssueCard
          key={`${issue.wcagRule}-${index}`}
          issue={issue}
          index={index}
          copiedTarget={copiedTarget}
          onCopyFix={onCopyFix}
        />
      ))}
    </ul>
  );
}
