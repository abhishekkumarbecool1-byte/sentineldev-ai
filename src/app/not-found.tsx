import Link from "next/link";
import type { ReactElement } from "react";

/**
 * Next.js App Router 404 Not Found page matching the SentinelDev dark slate theme.
 */
export default function NotFound(): ReactElement {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <main className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/80 p-6 text-center shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">
          404 • Not Found
        </p>
        <h1 className="mt-2 text-lg font-semibold text-slate-100">
          Page not found
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">
          The page you requested does not exist in SentinelDev.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
        >
          Back to SentinelDev
        </Link>
      </main>
    </div>
  );
}
