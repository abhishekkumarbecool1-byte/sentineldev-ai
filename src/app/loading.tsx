import type { ReactElement } from "react";

/**
 * Accessible Next.js App Router loading skeleton displayed during route transitions.
 */
export default function Loading(): ReactElement {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading SentinelDev workspace...</span>
      <div className="mx-auto max-w-7xl space-y-6" aria-hidden="true">
        <div className="h-16 w-full animate-pulse rounded-xl bg-slate-900/80" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[440px] animate-pulse rounded-xl bg-slate-900/80 lg:col-span-5" />
          <div className="h-[440px] animate-pulse rounded-xl bg-slate-900/80 lg:col-span-7" />
        </div>
      </div>
    </div>
  );
}
