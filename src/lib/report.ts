import { DESKTOP_BREAKPOINT_PX } from "@/lib/constants";
import type {
  AccessibilityIssue,
  AuditResponse,
  SecurityIssue,
} from "@/types/audit";

function formatSecurityIssuesSection(
  issues: readonly SecurityIssue[]
): string[] {
  const lines = [`## Security Issues (${issues.length})`, ""];
  if (issues.length === 0) {
    lines.push("No security vulnerabilities detected.", "");
    return lines;
  }

  for (const issue of issues) {
    const location = issue.line !== null ? `Line ${issue.line}` : "General";
    const cweLabel = issue.cweId ? ` • ${issue.cweId}` : "";
    lines.push(
      `### [${issue.severity.toUpperCase()}${cweLabel}] ${issue.title} (${location})`,
      "",
      issue.description,
      "",
      `**Fix:** ${issue.fix}`,
      ""
    );
  }
  return lines;
}

function formatAccessibilityIssuesSection(
  issues: readonly AccessibilityIssue[]
): string[] {
  const lines = [`## Accessibility Issues (${issues.length})`, ""];
  if (issues.length === 0) {
    lines.push("No WCAG AA accessibility issues detected.", "");
    return lines;
  }

  for (const issue of issues) {
    lines.push(
      `### [${issue.severity.toUpperCase()}] ${issue.wcagRule}`,
      "",
      issue.description,
      "",
      `**Fix:** ${issue.fix}`,
      ""
    );
  }
  return lines;
}

/**
 * Formats an `AuditResponse` into a clean, downloadable Markdown report.
 */
export function formatAuditReportMarkdown(result: AuditResponse): string {
  const lines: string[] = [
    "# SentinelDev Audit Report",
    "",
    `**Overall Score:** ${result.overallScore} / 100`,
    "",
    "## Executive Summary",
    "",
    result.summary,
    "",
    ...formatSecurityIssuesSection(result.securityIssues),
    ...formatAccessibilityIssuesSection(result.accessibilityIssues),
  ];

  if (result.patchedCode.trim().length > 0) {
    lines.push(
      "## Fixed / Patched Code",
      "",
      "```",
      result.patchedCode,
      "```",
      ""
    );
  }

  lines.push(
    "## Generated Unit Tests",
    "",
    `- **Framework:** ${result.unitTests.framework}`,
    `- **Filename:** \`${result.unitTests.filename}\``,
    "",
    "```",
    result.unitTests.code,
    "```",
    ""
  );

  return lines.join("\n");
}

/**
 * Triggers a client-side Markdown file download for an audit report.
 */
export function triggerMarkdownDownload(result: AuditResponse): void {
  const markdown = formatAuditReportMarkdown(result);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = "sentineldev-audit-report.md";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

/**
 * Smoothly scrolls to an element on tablet/mobile viewports while honoring
 * `prefers-reduced-motion`.
 */
export function scrollElementIntoViewOnMobile(
  element: HTMLElement | null
): void {
  if (
    typeof window === "undefined" ||
    window.innerWidth >= DESKTOP_BREAKPOINT_PX ||
    !element ||
    typeof element.scrollIntoView !== "function"
  ) {
    return;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "start",
  });
}
