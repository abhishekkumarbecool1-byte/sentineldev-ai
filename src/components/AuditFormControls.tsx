"use client";

import { Loader2, Play } from "lucide-react";
import type { ReactElement, RefObject } from "react";
import {
  FRAMEWORK_LABELS,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  SUPPORTED_TEST_FRAMEWORKS,
} from "@/lib/constants";
import {
  parseSupportedLanguage,
  parseSupportedTestFramework,
} from "@/lib/validators";
import type { SupportedLanguage, SupportedTestFramework } from "@/types/audit";

export interface AuditFormControlsProps {
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  isLoading: boolean;
  isFetchingFiles: boolean;
  submitButtonRef?: RefObject<HTMLButtonElement | null>;
  onLanguageChange: (value: SupportedLanguage) => void;
  onTestFrameworkChange: (value: SupportedTestFramework) => void;
}

function SelectField({
  id,
  name,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
}): ReactElement {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-xs font-medium text-slate-200"
      >
        {label}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function SubmitAuditBar({
  isLoading,
  isFetchingFiles,
  submitButtonRef,
}: {
  isLoading: boolean;
  isFetchingFiles: boolean;
  submitButtonRef?: RefObject<HTMLButtonElement | null>;
}): ReactElement {
  return (
    <div className="sticky bottom-3 z-20 rounded-xl bg-slate-900/95 pt-1 backdrop-blur sm:static sm:bg-transparent sm:pt-0">
      <button
        ref={submitButtonRef}
        type="submit"
        disabled={isLoading || isFetchingFiles}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-base font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:bg-blue-800 disabled:text-slate-200"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            Auditing...
          </>
        ) : (
          <>
            <Play className="h-5 w-5" aria-hidden="true" />
            Audit Code
          </>
        )}
      </button>
      <p className="mt-1.5 text-center text-xs text-slate-300">
        Shortcut:{" "}
        <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-200">
          Ctrl/Cmd + Enter
        </kbd>{" "}
        to audit
      </p>
    </div>
  );
}

const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((lang) => ({
  value: lang,
  label: LANGUAGE_LABELS[lang],
}));

const FRAMEWORK_OPTIONS = SUPPORTED_TEST_FRAMEWORKS.map((framework) => ({
  value: framework,
  label: FRAMEWORK_LABELS[framework],
}));

/**
 * Bottom action bar rendering Language/Test Framework selectors and the primary
 * full-width Audit Code button with keyboard shortcut hint.
 */
export function AuditFormControls({
  language,
  testFramework,
  isLoading,
  isFetchingFiles,
  submitButtonRef,
  onLanguageChange,
  onTestFrameworkChange,
}: AuditFormControlsProps): ReactElement {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          id="audit-language"
          name="language"
          label="Language"
          value={language}
          options={LANGUAGE_OPTIONS}
          onChange={(val) => onLanguageChange(parseSupportedLanguage(val))}
        />
        <SelectField
          id="test-framework"
          name="testFramework"
          label="Test Framework"
          value={testFramework}
          options={FRAMEWORK_OPTIONS}
          onChange={(val) =>
            onTestFrameworkChange(parseSupportedTestFramework(val))
          }
        />
      </div>

      <SubmitAuditBar
        isLoading={isLoading}
        isFetchingFiles={isFetchingFiles}
        submitButtonRef={submitButtonRef}
      />
    </>
  );
}
