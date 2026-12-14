import { Check, Copy, CornerDownLeft, Languages, Search } from "lucide-react";
import { useMemo, useState } from "react";
import {
  COMMAND_CATEGORIES,
  COMMAND_LIBRARY_COPY,
  type CommandCategory,
  type DocLanguage,
  buildCommandCatalog,
  extractCatalogLanguages,
  filterCommandCatalog,
  getCommandDescription,
} from "../compiler/commandCatalog";
import { APP_LANGUAGE_OPTIONS } from "../settings/preferences";

interface CommandLibrariesPanelProps {
  onInsertSnippet: (snippet: string) => void;
}

export function CommandLibrariesPanel({
  onInsertSnippet,
}: CommandLibrariesPanelProps) {
  const catalog = useMemo(() => buildCommandCatalog(), []);
  const languages = useMemo(() => extractCatalogLanguages(catalog), [catalog]);

  // Independent language selector local to Command Libraries only
  const [explanationLang, setExplanationLang] = useState<DocLanguage>("en");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CommandCategory>("All");
  const [dialectFilter, setDialectFilter] = useState("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const uiCopy = COMMAND_LIBRARY_COPY[explanationLang];

  const filtered = useMemo(
    () =>
      filterCommandCatalog(
        catalog,
        query,
        category,
        dialectFilter,
        explanationLang
      ),
    [catalog, query, category, dialectFilter, explanationLang]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-5">
      {/* Independent Command Libraries Explanation Language Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2.5 text-xs">
          <Languages
            className="w-4 h-4 text-[var(--accent-text)] shrink-0"
            aria-hidden="true"
          />
          <label
            htmlFor="cmd-explanation-language"
            className="font-semibold text-[var(--text-primary)]"
          >
            {uiCopy.explanationLangLabel}
          </label>
          <span className="text-[var(--text-faint)] hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-[var(--text-muted)] hidden sm:inline">
            {uiCopy.explanationLangHint}
          </span>
        </div>

        <select
          id="cmd-explanation-language"
          aria-label="Command library explanation language"
          value={explanationLang}
          onChange={(e) => setExplanationLang(e.target.value as DocLanguage)}
          className="px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
        >
          {APP_LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.nativeName} ({opt.englishName})
            </option>
          ))}
        </select>
      </div>

      {/* Search & Keyword Dialect Filter Row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-[var(--text-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label={uiCopy.searchAriaLabel}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={uiCopy.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <select
          aria-label={uiCopy.dialectFilterAriaLabel}
          value={dialectFilter}
          onChange={(e) => setDialectFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
        >
          {languages.map((lang) => (
            <option key={lang} value={lang}>
              {lang === "All" ? uiCopy.allDialectsOption : lang}
            </option>
          ))}
        </select>

        <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
          {filtered.length} / {catalog.length}
        </span>
      </div>

      {/* Category Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]">
        {COMMAND_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {uiCopy.categories[cat]}
            </button>
          );
        })}
      </div>

      {/* Results List */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {uiCopy.emptyTitle}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {uiCopy.emptySubtitle}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("All");
              setDialectFilter("All");
            }}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
          >
            {uiCopy.resetFilters}
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden">
          {filtered.map((item) => (
            <div
              key={item.id}
              data-testid={`cmd-item-${item.id}`}
              className="p-4 hover:bg-[var(--bg-elevated)]/60 transition-colors space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <code className="font-mono font-semibold text-[var(--accent-text)]">
                      {item.signature}
                    </code>
                    <span className="text-[var(--text-faint)]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {uiCopy.categories[item.category]}
                    </span>
                    <span className="text-[var(--text-faint)]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[var(--text-faint)] capitalize">
                      {item.kind}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {getCommandDescription(item, explanationLang)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.snippet)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-[var(--text-status-ok)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === item.id ? uiCopy.copied : uiCopy.copy}
                  </button>
                  <button
                    type="button"
                    onClick={() => onInsertSnippet(item.snippet)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
                  >
                    <CornerDownLeft className="w-3.5 h-3.5" />
                    {uiCopy.insert}
                  </button>
                </div>
              </div>

              <div className="text-xs text-[var(--text-muted)] leading-relaxed">
                <span className="text-[var(--text-faint)] mr-2">
                  {uiCopy.dialectsLabel}
                </span>
                {item.variants.map((v, idx) => (
                  <span key={`${v.word}-${v.lang}`}>
                    {idx > 0 && (
                      <span className="text-[var(--text-faint)] mx-1.5">·</span>
                    )}
                    <span className="font-mono text-[var(--text-primary)]">
                      {v.word}
                    </span>{" "}
                    <span className="text-[var(--text-faint)]">({v.lang})</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
