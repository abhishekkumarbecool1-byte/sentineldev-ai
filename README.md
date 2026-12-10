# SentinelDev

AI-powered **Security, WCAG 2.1 AA Accessibility, and Unit Test Auditor** built with Next.js (App Router), strict TypeScript, Tailwind CSS, Zod, and the Google Gemini API (`@google/genai`).

- **Live Demo:** https://sentineldev-three.vercel.app

## Architecture

SentinelDev separates untrusted client input, SSRF-hardened GitHub fetching, rate limiting, and server-only Gemini inference into focused layers:

1. **Client Workbench (`src/components/`, `src/hooks/useAuditSession.ts`)**:
   - `Header` and `InfoFooter` provide semantic landmarks and product context.
   - `CodeInputPanel` handles Paste Code / GitHub Repo mode switching, drag-and-drop ingestion, line-numbered code input, and client-side Zod pre-validation.
   - `AuditResultsPanel` renders `aria-live="polite"` status updates, score summaries, severity filters, keyboard-accessible `role="tablist"` panels, Before/After diffs, and Markdown report export.
   - `src/app/error.tsx` and `src/app/loading.tsx` provide App Router error recovery and accessible route loading skeletons.
2. **API Boundary (`src/app/api/`, `src/lib/api-response.ts`, `src/lib/rate-limiter.ts`)**:
   - Unified `jsonSuccess`, `jsonError`, `createRateLimitExceededResponse`, and `parseJsonRequestBody` helpers enforce consistent HTTP responses without leaking internals.
   - Bounded fixed-window `RateLimiter` instances protect both endpoints at 20 requests/minute per client IP.
3. **Validation & Upstream Integrations (`src/lib/validators.ts`, `src/lib/schemas.ts`, `src/lib/github-api.ts`, `src/lib/gemini.ts`)**:
   - Strict Zod schemas enforce 10–15,000 character bounds and structured JSON output.
   - GitHub fetches restrict origins to `https://github.com/{owner}/{repo}` and `https://raw.githubusercontent.com/`, disable redirects (`redirect: "error"`), enforce 5-second timeouts, and cache repository trees in a bounded 60-second TTL/LRU cache (`max 50` entries).
   - Gemini execution stays strictly server-side, wraps user code in `<untrusted_code>` delimiters, and retries once on transient errors or invalid JSON.

## Project Structure

```text
.github/workflows/ci.yml               # CI checks (tsc, vitest, build)
src/
├── app/
│   ├── api/
│   │   ├── audit/route.ts             # POST /api/audit handler
│   │   └── github-files/route.ts      # POST /api/github-files handler
│   ├── error.tsx                      # Client error boundary with retry action
│   ├── globals.css                    # Dark slate theme & reduced-motion styles
│   ├── layout.tsx                     # Root HTML document & metadata
│   ├── loading.tsx                    # Accessible App Router loading skeleton
│   ├── not-found.tsx                  # Accessible 404 Not Found page
│   └── page.tsx                       # Skip link & semantic landing page
├── hooks/
│   └── useAuditSession.ts             # Audit session state, API, & export hook
├── components/
│   ├── AuditCodePreview.tsx           # Patched Code & Unit Tests panels
│   ├── AuditFormControls.tsx          # Language/framework selectors & submit bar
│   ├── AuditFormHeader.tsx            # Input mode toggle & editor toolbar
│   ├── AuditIssueCards.tsx            # Security & accessibility finding cards
│   ├── AuditIssueList.tsx             # Filtered finding list & empty states
│   ├── AuditResultsControls.tsx       # Error banner, skeleton loader, & tabs
│   ├── AuditResultsEmptyState.tsx     # 3-step onboarding empty state
│   ├── AuditResultsPanel.tsx          # Results dashboard & Markdown export
│   ├── AuditScoreSummary.tsx          # Score summary & severity filter chips
│   ├── AuditTabContent.tsx            # Active tabpanel switcher
│   ├── CodeEditorPane.tsx             # Line-numbered editor & validation alert
│   ├── CodeInputDropZone.tsx          # Drag-and-drop container for code/repo
│   ├── CodeInputPanel.tsx             # Source input panel & form shortcuts
│   ├── Header.tsx                     # Top navigation brand & capability pills
│   ├── InfoFooter.tsx                 # Overview section & repository footer
│   ├── RepoFilePicker.tsx             # Auditable repo file dropdown selector
│   ├── RepoInputPanel.tsx             # GitHub URL input & Fetch Files action
│   ├── ScoreRingGauge.tsx             # Circular SVG score ring & risk badge
│   ├── SentinelWorkbench.tsx          # Two-column workbench coordinator
│   └── SeverityBadge.tsx              # Non-color severity icon indicator
├── lib/
│   ├── api-response.ts                # jsonSuccess, jsonError, 429 & body parser
│   ├── audit-client.ts                # Typed browser fetch wrappers
│   ├── audit-payload.ts               # Client request payload builders
│   ├── constants.ts                   # Centralized limits, timeouts, & styles
│   ├── gemini-errors.ts               # GeminiAuditError & output validation
│   ├── gemini.ts                      # Server-only @google/genai client
│   ├── github-api.ts                  # Safe GitHub raw & tree fetchers
│   ├── github-cache.ts                # Bounded 60s TTL/LRU repo tree cache
│   ├── github-response.ts             # GitHub API status & tree JSON parsers
│   ├── prompts.ts                     # System instruction & OpenAPI schema
│   ├── rate-limit.ts                  # Per-route rate limiter instances
│   ├── rate-limiter.ts                # Reusable bounded RateLimiter class
│   ├── report.ts                      # Markdown formatter & file downloader
│   ├── sample-code.ts                 # Built-in vulnerable HTML/JS sample
│   ├── schemas.ts                     # Shared Zod validation schemas
│   ├── use-audit-results-state.ts     # Results tab, filter, & copy hook
│   ├── use-audit-runner.ts            # Audit submission & retry hook
│   ├── use-code-drop.ts               # Drag-and-drop file ingestion hook
│   ├── use-repo-file-state.ts         # GitHub repo lookup state hook
│   ├── use-sentinel-workbench.ts      # Re-export of useAuditSession hook
│   └── validators.ts                  # Pure URL, bounds, & payload helpers
└── types/
    └── audit.ts                       # Shared TypeScript interfaces & unions
tests/
├── audit-api.test.ts                  # /api/audit, retry, timeout, & 429 tests
├── github-files.test.ts               # /api/github-files, caching, & SSRF tests
├── rate-limit.test.ts                 # RateLimiter window & eviction tests
├── report.test.ts                     # Markdown report formatting tests
├── schemas.test.ts                    # Zod schema & SSRF validation tests
├── smoke.test.tsx                     # Root page scaffold render test
└── ui.test.tsx                        # Interactive workbench UI tests
```

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

## Environment Variables

Copy `.env.example` to `.env.local` and set your Gemini API key:

```bash
cp .env.example .env.local
```

| Variable         | Required | Default                 | Description                                             |
| ---------------- | -------- | ----------------------- | ------------------------------------------------------- |
| `GEMINI_API_KEY` | Yes      | —                       | Server-side Google Gemini API key (`src/lib/gemini.ts`) |
| `GEMINI_MODEL`   | No       | `gemini-3.5-flash-lite` | Optional Gemini model ID override                       |

## API Endpoints

### `POST /api/audit`

Audits a code snippet or a safe `https://raw.githubusercontent.com/...` URL and returns structured security findings, WCAG 2.1 AA accessibility violations, `patchedCode`, and `unitTests`.

- **Request body:**
  - `code` (optional string, 10–15,000 chars) or `githubUrl` (optional `https://raw.githubusercontent.com/...` URL)
  - `language`: `"typescript" | "javascript" | "python" | "html" | "auto"` (default `"auto"`)
  - `testFramework`: `"vitest" | "jest" | "pytest"` (default `"vitest"`)
- **Responses:**
  - `200 OK`: Structured `AuditResponse` JSON (`summary`, `overallScore`, `securityIssues`, `accessibilityIssues`, `patchedCode`, `unitTests`)
  - `400 Bad Request`: Invalid JSON, validation failure, or disallowed/unreachable GitHub raw URL
  - `429 Too Many Requests`: Exceeded 20 requests/minute per IP (`Retry-After`, `X-RateLimit-*` headers)
  - `500 Internal Server Error`: Missing `GEMINI_API_KEY` or upstream Gemini failure

### `POST /api/github-files`

Resolves a public `https://github.com/{owner}/{repo}` repository's default branch tree and returns up to 150 auditable source file paths (cached for 60 seconds).

- **Request body:** `{ "repoUrl": "https://github.com/{owner}/{repo}" }`
- **Responses:**
  - `200 OK`: `{ owner, repo, branch, files }`
  - `400 Bad Request`: Invalid JSON or non-GitHub/SSRF URL
  - `403` / `429`: GitHub API rate limit or local per-IP rate limit exceeded
  - `404 Not Found`: Repository or branch not found / private
  - `502` / `504`: GitHub API error or 5-second timeout

## Testing

Run the offline Vitest + React Testing Library suite (`@google/genai` and `fetch` are mocked):

```bash
npm test
```

Run ESLint, strict TypeScript typechecking, and the production build:

```bash
npm run lint && npx tsc --noEmit && npm run build
```
