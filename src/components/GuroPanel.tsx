import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  GraduationCap,
  HelpCircle,
  Play,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ErrorFixSuggestion } from "../compiler/errorSuggestions";
import {
  askGuro,
  checkGuroLessonStep,
  explainEditorContext,
  GURO_LESSONS,
  GURO_QUICK_PROMPTS,
  type GuroAnswer,
} from "../compiler/guro";
import type { CompileResult, DiwaRuntimeError } from "../compiler/types";
import { getAppCopy } from "../i18n/translations";
import type { AppLanguage } from "../settings/preferences";

export type GuroPanelTab = "ask" | "explain" | "lessons";

interface GuroPanelProps {
  appLanguage: AppLanguage;
  sourceCode: string;
  compiled: CompileResult;
  runtimeError: DiwaRuntimeError | null;
  focusLine?: number | null;
  initialTab?: GuroPanelTab;
  initialQuery?: string;
  embedded?: boolean;
  onClose?: () => void;
  onInsertSnippet: (snippet: string) => void;
  onReplaceEditorCode: (title: string, code: string) => void;
  onJumpToLine?: (line: number) => void;
  onApplyQuickFix?: (fix: ErrorFixSuggestion) => void;
}

export function GuroPanel({
  appLanguage,
  sourceCode,
  compiled,
  runtimeError,
  focusLine = null,
  initialTab = "ask",
  initialQuery = "",
  embedded = false,
  onClose,
  onInsertSnippet,
  onReplaceEditorCode,
  onJumpToLine,
  onApplyQuickFix,
}: GuroPanelProps) {
  const copy = getAppCopy(appLanguage);
  const [activeTab, setActiveTab] = useState<GuroPanelTab>(initialTab);
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [lessonIndex, setLessonIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [lessonResult, setLessonResult] = useState<{
    passed: boolean;
    feedback: string;
  } | null>(null);

  useEffect(() => {
    if (initialQuery.trim()) {
      setQueryInput(initialQuery);
      setSubmittedQuery(initialQuery);
      setActiveTab("ask");
    }
  }, [initialQuery]);

  const prompts = GURO_QUICK_PROMPTS[appLanguage] ?? GURO_QUICK_PROMPTS.en;

  const answer: GuroAnswer = useMemo(
    () =>
      askGuro(submittedQuery, appLanguage, {
        source: sourceCode,
        compiled,
        runtimeError,
        focusLine,
      }),
    [submittedQuery, appLanguage, sourceCode, compiled, runtimeError, focusLine]
  );

  const codeAnalysis = useMemo(
    () =>
      explainEditorContext(
        sourceCode,
        compiled,
        runtimeError,
        appLanguage,
        focusLine
      ),
    [sourceCode, compiled, runtimeError, appLanguage, focusLine]
  );

  const currentLesson = GURO_LESSONS[lessonIndex] ?? GURO_LESSONS[0];
  const currentStep =
    currentLesson?.steps[stepIndex] ?? currentLesson?.steps[0];

  const handleSubmitAsk = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(queryInput);
  };

  const handlePickPrompt = (q: string) => {
    setQueryInput(q);
    setSubmittedQuery(q);
    setActiveTab("ask");
  };

  const handleCopyText = (key: string, text: string) => {
    const mark = () => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1400);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(mark).catch(() => {});
    }
  };

  const handleSelectLesson = (idx: number) => {
    setLessonIndex(idx);
    setStepIndex(0);
    setHintOpen(false);
    setLessonResult(null);
  };

  const handleCheckStep = () => {
    if (!currentLesson) return;
    const res = checkGuroLessonStep(
      currentLesson.id,
      stepIndex,
      sourceCode,
      appLanguage
    );
    setLessonResult(res);
  };

  const tabItems: { id: GuroPanelTab; label: string; icon: typeof Search }[] = [
    { id: "ask", label: copy.guro.tabAsk, icon: Search },
    { id: "explain", label: copy.guro.tabExplain, icon: Code2 },
    { id: "lessons", label: copy.guro.tabLessons, icon: BookOpen },
  ];

  return (
    <aside
      data-testid="guro-panel"
      aria-label={copy.guro.title}
      className={
        embedded
          ? "max-w-4xl flex flex-col gap-4"
          : "fixed inset-0 z-40 lg:static lg:z-auto lg:w-[390px] xl:w-[420px] shrink-0 flex flex-col min-h-0 bg-[var(--bg-surface)] lg:border-l border-[var(--border-subtle)] text-[var(--text-primary)]"
      }
    >
      {/* Header (Workspace Drawer Mode) */}
      {!embedded && (
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-header)]">
          <div className="flex items-center gap-2 min-w-0">
            <GraduationCap
              className="w-4 h-4 text-[var(--accent-text)] shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {copy.guro.title}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                {copy.guro.subtitle}
              </div>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              data-testid="close-guro-btn"
              onClick={onClose}
              aria-label={copy.guro.close}
              className="min-h-[36px] min-w-[36px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Segmented Mode Tabs */}
      <div
        className={`shrink-0 flex items-center gap-1 p-1.5 bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] ${
          embedded ? "rounded-lg" : "border-x-0 border-t-0"
        }`}
      >
        {tabItems.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`guro-tab-${t.id}`}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 lg:py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)] border border-[var(--accent-border)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div
        className={
          embedded
            ? "space-y-4"
            : "flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4 bg-[var(--bg-canvas)]"
        }
      >
        {/* TAB 1: ASK GURO */}
        {activeTab === "ask" && (
          <div className="space-y-3.5">
            <form onSubmit={handleSubmitAsk} className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-3.5 h-3.5 text-[var(--text-faint)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  data-testid="guro-ask-input"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder={copy.guro.askPlaceholder}
                  className="w-full h-9 pl-8 pr-2.5 text-xs bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-md text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                data-testid="guro-ask-submit"
                className="h-9 px-3 text-xs font-semibold rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] transition-colors whitespace-nowrap shrink-0"
              >
                {copy.guro.askBtn}
              </button>
            </form>

            {/* Quick Starter Questions */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {copy.guro.quickTopicsLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {prompts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`guro-prompt-${p.id}`}
                    onClick={() => handlePickPrompt(p.query)}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                      submittedQuery.toLowerCase() === p.query.toLowerCase()
                        ? "border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)] font-medium"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Answer Card */}
            <div
              data-testid="guro-answer-card"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3"
            >
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                  {answer.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {answer.summary}
                </p>
              </div>

              {answer.syntax && (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--accent-text)] overflow-x-auto whitespace-pre">
                  {answer.syntax}
                </div>
              )}

              {answer.tip && (
                <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] leading-relaxed">
                  {answer.tip}
                </div>
              )}

              {answer.variants.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">
                    {copy.guro.variantsLabel}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {answer.variants.map((v, i) => (
                      <span key={`${v.lang}-${v.word}`}>
                        {i > 0 && (
                          <span className="text-[var(--text-faint)] mx-1.5" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span className="text-[var(--text-muted)]">{v.lang}:</span>{" "}
                        <code className="font-mono text-[var(--text-primary)]">{v.word}</code>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {answer.snippet && (
                <div className="space-y-2">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden">
                    <div className="flex items-center justify-end gap-1.5 px-2.5 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]">
                      <button
                        type="button"
                        onClick={() => handleCopyText("answer", answer.snippet!)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0"
                      >
                        {copiedKey === "answer" ? (
                          <Check className="w-3 h-3 text-[var(--text-status-ok)]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>
                          {copiedKey === "answer" ? copy.guro.copied : copy.guro.copySnippet}
                        </span>
                      </button>
                    </div>
                    <pre className="p-3 text-xs font-mono leading-relaxed text-[var(--text-primary)] overflow-x-auto">
                      {answer.snippet}
                    </pre>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="guro-insert-snippet"
                      onClick={() => onInsertSnippet(answer.snippet!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.guro.insertSnippet}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="guro-load-example"
                      onClick={() => onReplaceEditorCode(answer.title, answer.snippet!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copy.guro.tryInEditor}</span>
                    </button>
                  </div>
                </div>
              )}

              {answer.relatedQueries.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">
                    {copy.guro.relatedLabel}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {answer.relatedQueries.map((rq) => (
                      <button
                        key={`${rq.label}-${rq.query}`}
                        type="button"
                        onClick={() => handlePickPrompt(rq.query)}
                        className="px-2 py-1 text-xs rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
                      >
                        {rq.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: EXPLAIN CODE */}
        {activeTab === "explain" && (
          <div className="space-y-3.5" data-testid="guro-explain-view">
            {/* Status / Diagnostic Card */}
            <div
              className={`rounded-xl border p-4 space-y-2.5 ${
                codeAnalysis.status === "error"
                  ? "border-[var(--border-danger)] bg-[var(--bg-danger-subtle)]"
                  : codeAnalysis.status === "warning"
                    ? "border-[var(--accent-border)] bg-[var(--accent-subtle)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  {codeAnalysis.status === "ok" ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[var(--text-status-ok)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        codeAnalysis.status === "error"
                          ? "text-[var(--text-danger)]"
                          : "text-[var(--accent-text)]"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                      {codeAnalysis.diagnostic?.title ?? codeAnalysis.headline}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {codeAnalysis.diagnostic?.explanation ?? codeAnalysis.summary}
                    </p>
                  </div>
                </div>
              </div>

              {codeAnalysis.diagnostic && (
                <>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] leading-relaxed">
                    {codeAnalysis.diagnostic.fixTip}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {onJumpToLine && codeAnalysis.diagnostic.line > 0 && (
                      <button
                        type="button"
                        onClick={() => onJumpToLine(codeAnalysis.diagnostic!.line)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] whitespace-nowrap shrink-0"
                      >
                        <span>{copy.guro.jumpToLine(codeAnalysis.diagnostic.line)}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    {onApplyQuickFix && codeAnalysis.diagnostic.quickFix && (
                      <button
                        type="button"
                        data-testid="guro-apply-quickfix"
                        onClick={() => onApplyQuickFix(codeAnalysis.diagnostic!.quickFix!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)] hover:opacity-90 whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>{copy.guro.applyFix}</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Line-by-line AST Walkthrough */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {copy.guro.walkthroughTitle}
              </div>
              {codeAnalysis.walkthrough.length === 0 ? (
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-xs text-[var(--text-muted)] leading-relaxed">
                  {copy.guro.emptyCodeHint}
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
                  {codeAnalysis.walkthrough.map((item) => (
                    <button
                      key={`${item.line}-${item.code}`}
                      type="button"
                      data-testid="guro-walkthrough-item"
                      onClick={() => onJumpToLine?.(item.line)}
                      className={`w-full text-left px-3.5 py-2.5 space-y-1 transition-colors hover:bg-[var(--bg-elevated)] ${
                        item.isFocused ? "bg-[var(--accent-subtle)]" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <code className="text-xs font-mono text-[var(--accent-text)] truncate">
                          {item.code}
                        </code>
                        <span className="text-[11px] font-mono text-[var(--text-faint)] shrink-0 tabular-nums">
                          {copy.guro.jumpToLine(item.line)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {item.explanation}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MINI-LESSONS */}
        {activeTab === "lessons" && currentLesson && currentStep && (
          <div className="space-y-3.5" data-testid="guro-lessons-view">
            {/* Lesson Switcher */}
            <div className="flex flex-wrap gap-1.5">
              {GURO_LESSONS.map((lesson, idx) => (
                <button
                  key={lesson.id}
                  type="button"
                  data-testid={`guro-lesson-btn-${lesson.id}`}
                  onClick={() => handleSelectLesson(idx)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors text-left ${
                    idx === lessonIndex
                      ? "border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {lesson.title[appLanguage] ?? lesson.title.en}
                </button>
              ))}
            </div>

            {/* Active Lesson Step Card */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                <span>
                  {copy.guro.lessonLabel} ·{" "}
                  {copy.guro.stepCounter(stepIndex + 1, currentLesson.steps.length)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={stepIndex === 0}
                    onClick={() => {
                      setStepIndex((i) => Math.max(0, i - 1));
                      setHintOpen(false);
                      setLessonResult(null);
                    }}
                    aria-label={copy.guro.prevStep}
                    className="p-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] disabled:opacity-40 hover:bg-[var(--bg-hover)]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={stepIndex >= currentLesson.steps.length - 1}
                    onClick={() => {
                      setStepIndex((i) => Math.min(currentLesson.steps.length - 1, i + 1));
                      setHintOpen(false);
                      setLessonResult(null);
                    }}
                    aria-label={copy.guro.nextStep}
                    className="p-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] disabled:opacity-40 hover:bg-[var(--bg-hover)]"
                  >
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {currentStep.title[appLanguage] ?? currentStep.title.en}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {currentStep.goal[appLanguage] ?? currentStep.goal.en}
                </p>
              </div>

              {hintOpen && (
                <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] leading-relaxed">
                  {currentStep.hint[appLanguage] ?? currentStep.hint.en}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  data-testid="guro-lesson-check"
                  onClick={handleCheckStep}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.guro.checkStepBtn}</span>
                </button>

                <button
                  type="button"
                  data-testid="guro-lesson-load"
                  onClick={() =>
                    onReplaceEditorCode(
                      currentStep.title[appLanguage] ?? currentStep.title.en,
                      currentStep.exampleCode
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.guro.loadStarterBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHintOpen((o) => !o)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors whitespace-nowrap shrink-0"
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{hintOpen ? copy.guro.hideHint : copy.guro.showHint}</span>
                </button>
              </div>

              {lessonResult && (
                <div
                  data-testid="guro-lesson-feedback"
                  className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                    lessonResult.passed
                      ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--text-status-ok)]"
                      : "border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--text-primary)]"
                  }`}
                >
                  {lessonResult.feedback}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
