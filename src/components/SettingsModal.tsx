import {
  BookOpen,
  Check,
  Command,
  Cpu,
  Globe,
  GraduationCap,
  Languages,
  Package,
  Palette,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import { useEffect } from "react";
import type { ErrorFixSuggestion } from "../compiler/errorSuggestions";
import type { CompileResult, DiwaRuntimeError } from "../compiler/types";
import { getAppCopy } from "../i18n/translations";
import {
  APP_LANGUAGE_OPTIONS,
  type AppLanguage,
  DEFAULT_PREFERENCES,
  type DiwaPreferences,
  type DiwaTheme,
  type EditorFontSize,
  type SettingsTabId,
  THEME_OPTIONS,
} from "../settings/preferences";
import { CommandLibrariesPanel } from "./CommandLibrariesPanel";
import { CompilerInspector } from "./CompilerInspector";
import { DeployPanel } from "./DeployPanel";
import { GuideHelpPanel } from "./GuideHelpPanel";
import { GuroPanel } from "./GuroPanel";
import { LanguageDocs } from "./LanguageDocs";
import { QuestsPanel } from "./QuestsPanel";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  preferences: DiwaPreferences;
  onUpdatePreferences: (patch: Partial<DiwaPreferences>) => void;
  sourceCode: string;
  compiled: CompileResult;
  runtimeError?: DiwaRuntimeError | null;
  onInsertSnippet: (snippet: string) => void;
  onLoadQuestStarter?: (questTitle: string, starterCode: string) => void;
  onJumpToLine?: (line: number) => void;
  onApplyQuickFix?: (fix: ErrorFixSuggestion) => void;
  assets?: Record<string, string>;
}

const SIDEBAR_META: {
  id: SettingsTabId;
  icon: typeof Palette;
}[] = [
  { id: "appearance", icon: Palette },
  { id: "guro", icon: GraduationCap },
  { id: "guide", icon: BookOpen },
  { id: "quests", icon: Trophy },
  { id: "libraries", icon: Command },
  { id: "spec", icon: Languages },
  { id: "ir", icon: Cpu },
  { id: "deploy", icon: Package },
];

export function SettingsModal({
  open,
  onClose,
  preferences,
  onUpdatePreferences,
  sourceCode,
  compiled,
  runtimeError = null,
  onInsertSnippet,
  onLoadQuestStarter,
  onJumpToLine,
  onApplyQuickFix,
  assets,
}: SettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const copy = getAppCopy(preferences.appLanguage);
  const activeTab = preferences.lastSettingsTab;
  const activeMeta = copy.settings.tabs[activeTab] ?? copy.settings.tabs.appearance;

  const handleInsertAndClose = (snippet: string) => {
    onInsertSnippet(snippet);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl h-[92dvh] sm:h-[88vh] max-h-[840px] flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] shadow-2xl overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left Navigation Sidebar */}
          <aside className="w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-[var(--border-subtle)] bg-[var(--bg-header)] flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
            <h2
              id="settings-modal-title"
              className="text-sm font-semibold text-[var(--text-primary)]"
            >
              {copy.settings.title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="md:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
              aria-label={copy.settings.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav
            aria-label={copy.settings.navAriaLabel}
            className="flex md:flex-col gap-1 p-2 md:p-2.5 overflow-x-auto md:overflow-x-visible md:overflow-y-auto"
          >
            {SIDEBAR_META.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const tabCopy = copy.settings.tabs[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({ lastSettingsTab: item.id })
                  }
                  className={`flex items-center gap-2 px-3 py-2 min-h-[38px] md:min-h-0 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                    isActive
                      ? "bg-[var(--accent-subtle)] text-[var(--accent-text)] border border-[var(--accent-border)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tabCopy.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Detail Content */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--bg-canvas)]">
          <div className="shrink-0 flex items-center justify-between gap-4 px-4 sm:px-6 py-3 sm:py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {activeMeta.label}
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {activeMeta.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="hidden md:inline-flex items-center justify-center p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors shrink-0"
              aria-label={copy.settings.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className={`flex-1 min-h-0 ${
              activeTab === "ir"
                ? "flex flex-col overflow-hidden"
                : "overflow-y-auto p-4 sm:p-6"
            }`}
          >
            {activeTab === "appearance" && (
              <div className="max-w-3xl space-y-8">
                {/* Interface Language Selector */}
                <section className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Globe
                      className="w-4 h-4 text-[var(--accent-text)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {copy.settings.languageSectionTitle}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                        {copy.settings.languageSectionDesc}
                      </p>
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label={copy.settings.languageSectionTitle}
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2.5"
                  >
                    {APP_LANGUAGE_OPTIONS.map((langOpt) => {
                      const selected = preferences.appLanguage === langOpt.id;
                      return (
                        <button
                          key={langOpt.id}
                          type="button"
                          onClick={() =>
                            onUpdatePreferences({
                              appLanguage: langOpt.id as AppLanguage,
                            })
                          }
                          aria-pressed={selected}
                          className={`px-3.5 py-3 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                            selected
                              ? "border-[var(--accent)] bg-[var(--accent-subtle)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {langOpt.nativeName}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] truncate">
                              {langOpt.englishName}
                            </div>
                          </div>
                          {selected && (
                            <Check
                              className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[var(--text-faint)]">
                    {copy.settings.languageNote}
                  </p>
                </section>

                {/* Theme Selector */}
                <section className="space-y-3 border-t border-[var(--border-subtle)] pt-6">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {copy.settings.themeSectionTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {copy.settings.themeSectionDesc}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {THEME_OPTIONS.map((opt) => {
                      const selected = preferences.theme === opt.id;
                      const localizedTheme = copy.settings.themes[opt.id];
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdatePreferences({ theme: opt.id as DiwaTheme })
                          }
                          aria-pressed={selected}
                          className={`p-4 rounded-lg border text-left transition-colors flex flex-col gap-3 ${
                            selected
                              ? "border-[var(--accent)] bg-[var(--accent-subtle)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <div className="flex items-center gap-1.5">
                              {opt.swatches.map((hex, i) => (
                                <span
                                  key={i}
                                  className="w-4 h-4 rounded-sm border border-black/15"
                                  style={{ backgroundColor: hex }}
                                  aria-hidden="true"
                                />
                              ))}
                            </div>
                            {selected && (
                              <Check
                                className="w-4 h-4 text-[var(--accent-text)]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[var(--text-primary)]">
                              {localizedTheme.name}
                            </div>
                            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                              {localizedTheme.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Workspace & Editor Preferences */}
                <section className="space-y-3 border-t border-[var(--border-subtle)] pt-6">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {copy.settings.workspaceSectionTitle}
                  </h3>

                  <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)]">
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {copy.settings.showInspectorTitle}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {copy.settings.showInspectorDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={preferences.showWorkspaceInspector}
                        aria-label={copy.settings.showInspectorTitle}
                        onClick={() =>
                          onUpdatePreferences({
                            showWorkspaceInspector:
                              !preferences.showWorkspaceInspector,
                          })
                        }
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          preferences.showWorkspaceInspector
                            ? "bg-[var(--accent)] text-[var(--accent-fg)] border-transparent"
                            : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]"
                        }`}
                      >
                        {preferences.showWorkspaceInspector
                          ? copy.settings.shown
                          : copy.settings.hidden}
                      </button>
                    </div>

                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-semibold text-[var(--text-primary)]">
                          {copy.settings.fontSizeTitle}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {copy.settings.fontSizeDesc}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 p-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]">
                        {(
                          [
                            { id: "compact", label: copy.settings.fontCompact },
                            {
                              id: "comfortable",
                              label: copy.settings.fontComfortable,
                            },
                          ] as { id: EditorFontSize; label: string }[]
                        ).map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() =>
                              onUpdatePreferences({ editorFontSize: sz.id })
                            }
                            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                              preferences.editorFontSize === sz.id
                                ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePreferences({
                        ...DEFAULT_PREFERENCES,
                        lastSettingsTab: "appearance",
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.settings.resetDefaults}
                  </button>
                </div>
              </div>
            )}

            {activeTab === "guro" && (
              <GuroPanel
                embedded
                appLanguage={preferences.appLanguage}
                sourceCode={sourceCode}
                compiled={compiled}
                runtimeError={runtimeError}
                onInsertSnippet={handleInsertAndClose}
                onReplaceEditorCode={(title, code) => {
                  onLoadQuestStarter?.(title, code);
                  onClose();
                }}
                onJumpToLine={(line) => {
                  onJumpToLine?.(line);
                  onClose();
                }}
                onApplyQuickFix={(fix) => {
                  onApplyQuickFix?.(fix);
                  onClose();
                }}
              />
            )}

            {activeTab === "guide" && (
              <GuideHelpPanel onInsertSnippet={handleInsertAndClose} />
            )}

            {activeTab === "quests" && (
              <QuestsPanel
                appLanguage={preferences.appLanguage}
                currentSource={sourceCode}
                onLoadStarterIntoWorkspace={(questTitle, starterCode) => {
                  onLoadQuestStarter?.(questTitle, starterCode);
                  onClose();
                }}
              />
            )}

            {activeTab === "libraries" && (
              <CommandLibrariesPanel onInsertSnippet={handleInsertAndClose} />
            )}

            {activeTab === "spec" && (
              <LanguageDocs
                onInsertSnippet={handleInsertAndClose}
                appLanguage={preferences.appLanguage}
                embedded
              />
            )}

            {activeTab === "ir" && (
              <CompilerInspector
                compiled={compiled}
                appLanguage={preferences.appLanguage}
                embedded
              />
            )}

            {activeTab === "deploy" && (
              <DeployPanel
                source={sourceCode}
                compiled={compiled}
                appLanguage={preferences.appLanguage}
                assets={assets}
                embedded
              />
            )}
          </div>
        </div>
        </div>

        <div
          data-testid="settings-version-footer"
          className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-header)] px-4 py-2 flex items-center justify-center text-center"
        >
          <span className="text-[11px] font-mono tracking-wide text-[var(--text-muted)]">
            Diwa · Version 1.0.0
          </span>
        </div>
      </div>
    </div>
  );
}
