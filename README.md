# SentinelDev

AI-powered **Security, WCAG 2.1 AA Accessibility, and Unit Test Auditor** built for **Challenge 4: Developer Tools & AI Engineering** using Next.js (App Router), strict TypeScript, Tailwind CSS, Zod, and the Google Gemini API (`@google/genai`).

- **Live Demo:** https://sentineldev-three.vercel.app

## Challenge 4 Alignment

SentinelDev accelerates everyday software engineering workflows by combining three critical code-review gates into a single pass:
1. **Security Auditing**: Detects injection, XSS, auth, and input-validation risks with severity ratings, CWE identifiers, line references, and remediation guidance.
2. **WCAG 2.1 AA Accessibility Review**: Flags missing semantic markup, accessible names, and ARIA gaps with rule citations and fixes.
3. **Auto-Patched Code & Unit Test Synthesis**: Generates a fixed/accessible version of the submitted code alongside runnable unit test suites (`vitest`, `jest`, or `pytest`), one-click clipboard copy, and `.md` report export.

## How I used Google Antigravity

- **Iterative Architecture & Guardrails**: Used Antigravity to scaffold the Next.js App Router foundation strictly aligned with [`GEMINI.md`](GEMINI.md) (strict TypeScript, zero `any`, minimal dependencies under 10 MB, and server-only Gemini execution).
- **AI Engineering & Security Hardening**: Designed structured JSON output schemas with Zod validation, `<untrusted_code>` prompt-injection delimiters, SSRF-safe GitHub raw/tree fetching, HTTP security headers, and per-IP rate limiting.
- **Accessibility & UI Polish**: Used Antigravity's web-guidance workflows to implement semantic landmarks, a keyboard skip link, `aria-live="polite"` result announcements, and an accessible `role="tablist"` results dashboard.
- **Automated Verification**: Generated and verified the offline Vitest + React Testing Library suite across schemas, rate limiting, mocked API routes, and UI interactions alongside `next build`.

## Architecture

```text
src/
├── app/
│   ├── api/audit/route.ts         # POST /api/audit (rate limit, Zod validation, safe GitHub fetch, Gemini call)
│   ├── api/github-files/route.ts  # POST /api/github-files (safe GitHub repo parsing, 60s TTL cache, & file tree)
│   ├── globals.css                # Dark slate theme tokens & reduced-motion rules
│   ├── layout.tsx                 # Root HTML document & metadata
│   └── page.tsx                   # Skip link & semantic landing layout (<header> + <main> + <footer>)
├── components/
│   ├── AuditCodePreview.tsx       # Patched Code (Before/After toggle) & Unit Tests panels
│   ├── AuditForm.tsx              # Source input container & drag-and-drop orchestrator
│   ├── AuditFormControls.tsx      # Language/framework selectors & Audit Code submit bar
│   ├── AuditFormHeader.tsx        # Mode toggle (Paste Code / GitHub Repo) & editor toolbar
│   ├── AuditIssueList.tsx         # Security & WCAG 2.1 AA issue cards with copyable fixes
│   ├── AuditResults.tsx           # aria-live="polite" tabbed dashboard & Markdown report export
│   ├── AuditResultsControls.tsx   # Error banner, cycling skeleton loader, & accessible tablist
│   ├── AuditResultsEmptyState.tsx # 3-step onboarding empty state & sample launcher
│   ├── AuditScoreSummary.tsx      # Circular score ring, risk badge, & severity filter chips
│   ├── CodeEditorPane.tsx         # Line-numbered monospace textarea & inline validation
│   ├── Header.tsx                 # Brand logo, value proposition, & capability pills
│   ├── InfoFooter.tsx             # Overview cards, supported languages, & hackathon footer
│   ├── RepoInputPanel.tsx         # GitHub repo URL input, Fetch Files, & file selector
│   ├── SentinelWorkbench.tsx      # Two-column workbench layout wiring form & results
│   └── SeverityBadge.tsx          # Semantic severity icons for non-color status clarity
├── lib/
│   ├── api-helpers.ts             # Shared JSON body parser & HTTP 429 rate-limit response helper
│   ├── audit-client.ts            # Client-side API callers & request payload resolvers
│   ├── constants.ts               # Centralized limits, timeouts, cache TTLs, & UI thresholds
│   ├── gemini-prompt.ts           # System instruction, structured JSON schema, & prompt wrapper
│   ├── gemini.ts                  # Server-only @google/genai client with timeout & retry
│   ├── github-api.ts              # Safe GitHub raw & recursive tree fetchers
│   ├── github-cache.ts            # Bounded 60s TTL/LRU cache (max 50 repos)
│   ├── github-url.ts              # SSRF-safe GitHub repo/raw URL parsers & language inference
│   ├── rate-limit.ts              # In-memory per-IP rate limiter (20 req/min, bounded >500 keys)
│   ├── report.ts                  # Markdown audit report formatter, downloader, & mobile scroll
│   ├── sample-code.ts             # Built-in vulnerable HTML/JS sample for instant testing
│   ├── schemas.ts                 # Shared Zod validation schemas
│   ├── use-audit-results-state.ts # Hook managing results tabs, severity filters, & copy state
│   └── use-sentinel-workbench.ts  # Hook managing workbench form/audit state & validation
└── types/
    └── audit.ts                   # Shared TypeScript interfaces & union types (zero `any`)
tests/
├── audit-api.test.ts             # Mocked /api/audit, 429 rate-limit, retry, and Gemini timeout/error tests
├── github-files.test.ts          # Mocked /api/github-files repo parsing, filtering, and 404/403/429 tests
├── rate-limit.test.ts            # In-memory rate limiter & client IP extraction tests
├── report.test.ts                # Markdown audit report formatting tests
├── schemas.test.ts               # Zod validation, payload bounds, language inference, and SSRF tests
├── smoke.test.tsx                # App scaffold render check
└── ui.test.tsx                   # React Testing Library UI, tab navigation, repo import, and export tests
```

## Engineering Standards

- **Security** (`next.config.ts`, `src/lib/rate-limit.ts`, `src/lib/schemas.ts`, `src/lib/gemini.ts`):
  - `next.config.ts` disables `X-Powered-By` (`poweredByHeader: false`) and enforces `Strict-Transport-Security`, `Permissions-Policy`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy`.
  - `src/lib/rate-limit.ts` enforces a 20 requests/minute per-IP limit on `POST /api/audit` and `POST /api/github-files`, returning HTTP `429` with `Retry-After`.
  - `src/lib/schemas.ts` validates requests and Gemini outputs with Zod (`10`–`15,000` char limits) and blocks SSRF by restricting repo parsing to `https://github.com/{owner}/{repo}` and raw fetches to `https://raw.githubusercontent.com/` (`redirect: "error"`, `5s` timeout).
  - `GEMINI_API_KEY` stays strictly server-side in `src/lib/gemini.ts`.
- **Accessibility (WCAG AA)** (`src/app/page.tsx`, `src/components/`):
  - Keyboard-accessible `Skip to main content` link (`sr-only focus:not-sr-only`) targeting `#main-content`.
  - Semantic landmarks (`<header>`, `<main>`, `<section>`), explicit `<label>`/`id` bindings, high-contrast dark slate palette, visible `focus-visible` outlines on all controls, keyboard-navigable tabs, and `aria-live="polite"` results announcements.
- **Testing** (`/tests`):
  - Offline Vitest + React Testing Library suite covering Zod schemas, SSRF rejection, GitHub repo filtering, rate limiting, mocked `/api/audit` responses, Markdown export, and UI interactions.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables by copying `.env.example` to `.env.local` and setting your Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.8-flash
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

## Running Tests & Production Build

Run the offline Vitest unit test suite (`@google/genai` and `fetch` are mocked in tests):
```bash
npm test
```

Run strict TypeScript typechecking and production build:
```bash
npx tsc --noEmit && npm run build
```
