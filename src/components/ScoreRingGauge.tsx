"use client";

import { useMemo, type ReactElement } from "react";
import {
  MODERATE_SCORE_THRESHOLD,
  SCORE_RING_RADIUS,
  STRONG_SCORE_THRESHOLD,
} from "@/lib/constants";

function getScorePresentation(score: number): {
  strokeClass: string;
  badgeClass: string;
  label: string;
} {
  if (score >= STRONG_SCORE_THRESHOLD) {
    return {
      strokeClass: "text-emerald-400",
      badgeClass: "border-emerald-400/70 bg-emerald-950/70 text-emerald-100",
      label: "Strong",
    };
  }
  if (score >= MODERATE_SCORE_THRESHOLD) {
    return {
      strokeClass: "text-amber-400",
      badgeClass: "border-amber-400/70 bg-amber-950/70 text-amber-100",
      label: "Needs Hardening",
    };
  }
  return {
    strokeClass: "text-rose-400",
    badgeClass: "border-rose-400/70 bg-rose-950/70 text-rose-100",
    label: "Critical Risk",
  };
}

/**
 * Circular SVG score ring and risk classification badge for audit summaries.
 */
export function ScoreRingGauge({
  overallScore,
}: {
  overallScore: number;
}): ReactElement {
  const { clampedScore, ringCircumference, ringDashOffset, meta } =
    useMemo(() => {
      const clamped = Math.max(0, Math.min(100, overallScore));
      const circumference = 2 * Math.PI * SCORE_RING_RADIUS;
      return {
        clampedScore: clamped,
        ringCircumference: circumference,
        ringDashOffset: circumference - (clamped / 100) * circumference,
        meta: getScorePresentation(clamped),
      };
    }, [overallScore]);

  return (
    <div className="flex shrink-0 items-center gap-3">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <svg
          className="-rotate-90 h-16 w-16"
          viewBox="0 0 64 64"
          aria-hidden="true"
        >
          <circle
            cx="32"
            cy="32"
            r={SCORE_RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            className="text-slate-800"
          />
          <circle
            cx="32"
            cy="32"
            r={SCORE_RING_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringDashOffset}
            className={meta.strokeClass}
          />
        </svg>
        <span className="absolute text-sm font-bold tabular-nums text-slate-100">
          {clampedScore}
        </span>
      </div>
      <div>
        <p className="text-xs font-medium text-slate-300">
          Score: {clampedScore} / 100
        </p>
        <span
          className={`mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
        >
          {meta.label}
        </span>
      </div>
    </div>
  );
}
