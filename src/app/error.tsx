"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import type { ReactElement } from "react";

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Next.js App Router client error boundary rendering an accessible recovery
 * view with a retry action.
 */
export default function ErrorBoundary({
  error,
  reset,
}: GlobalErrorProps): ReactElement {
  const message =
    error.message.trim() ||
    "An unexpected error occurred while rendering SentinelDev.";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div
        role="alert"
        className="w-full max-w-md rounded-xl border border-rose-500/70 bg-slate-900 p-6 shadow-lg"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-300"
            aria-hidden="true"
          />
          <div>
            <h1 className="text-base font-semibold text-slate-100">
              Something went wrong
            </h1>
            <p className="mt-1 text-sm text-rose-200">{message}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-rose-400/60 bg-rose-900/70 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      </div>
    </div>
  );
}
