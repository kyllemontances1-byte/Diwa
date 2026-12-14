import { CornerDownLeft, Languages } from "lucide-react";
import { useState } from "react";
import { APP_LANGUAGE_OPTIONS, type AppLanguage } from "../settings/preferences";
import { getGuideBundle } from "./guideContent";

interface GuideHelpPanelProps {
  onInsertSnippet: (snippet: string) => void;
}

export function GuideHelpPanel({ onInsertSnippet }: GuideHelpPanelProps) {
  // Independent language selector local to Guide & Help only
  const [guideLang, setGuideLang] = useState<AppLanguage>("en");
  const bundle = getGuideBundle(guideLang);

  return (
    <div className="space-y-6">
      {/* Independent Guide Explanation Language Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2.5 text-xs">
          <Languages
            className="w-4 h-4 text-[var(--accent-text)] shrink-0"
            aria-hidden="true"
          />
          <label
            htmlFor="guide-explanation-language"
            className="font-semibold text-[var(--text-primary)]"
          >
            {bundle.selectorLabel}
          </label>
          <span className="text-[var(--text-faint)] hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-[var(--text-muted)] hidden sm:inline">
            {bundle.selectorHint}
          </span>
        </div>

        <select
          id="guide-explanation-language"
          aria-label="Guide and help explanation language"
          value={guideLang}
          onChange={(e) => setGuideLang(e.target.value as AppLanguage)}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
        >
          {APP_LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.nativeName} ({opt.englishName})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bundle.chapters.map((item) => (
          <div
            key={item.title}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                {item.title}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {item.body}
              </p>
            </div>

            {item.snippet && item.actionLabel && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
                <pre className="p-3 rounded-md bg-[var(--bg-terminal)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] overflow-x-auto">
                  {item.snippet}
                </pre>
                <button
                  type="button"
                  onClick={() => onInsertSnippet(item.snippet!)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  {item.actionLabel}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">
            {bundle.shortcutsTitle}
          </h4>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {bundle.shortcuts.map((sc) => (
            <div
              key={sc.keys}
              className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <span className="text-[var(--text-secondary)]">{sc.desc}</span>
              <code className="font-mono px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-text)]">
                {sc.keys}
              </code>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
