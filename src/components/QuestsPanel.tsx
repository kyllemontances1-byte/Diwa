import { CheckCircle2, Code2, HelpCircle, Play, Sparkles, Trophy } from "lucide-react";
import { useState } from "react";
import {
  DIWA_QUESTS,
  loadCompletedQuests,
  type QuestVerificationResult,
  saveCompletedQuest,
  verifyQuestSolution,
} from "../compiler/quests";
import type { AppLanguage } from "../settings/preferences";

interface QuestsPanelProps {
  appLanguage: AppLanguage;
  currentSource: string;
  onLoadStarterIntoWorkspace: (questTitle: string, starterCode: string) => void;
}

const LABELS: Record<
  AppLanguage,
  {
    progress: (done: number, total: number) => string;
    loadBtn: string;
    verifyCurrentBtn: string;
    verifyStarterNote: string;
    showHint: string;
    hideHint: string;
    completedBadge: string;
    difficulty: Record<"beginner" | "intermediate" | "advanced", string>;
  }
> = {
  en: {
    progress: (d, t) => `${d} / ${t} Completed`,
    loadBtn: "Load in Editor",
    verifyCurrentBtn: "Verify My Editor Code",
    verifyStarterNote: "Click Verify after solving the quest inside the editor.",
    showHint: "Show Hint",
    hideHint: "Hide Hint",
    completedBadge: "Solved",
    difficulty: { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" },
  },
  tl: {
    progress: (d, t) => `${d} / ${t} Tapos na`,
    loadBtn: "Buksan sa Editor",
    verifyCurrentBtn: "Suriin ang Code sa Editor",
    verifyStarterNote: "Pindutin ang Suriin kapag tapos na ang solusyon sa editor.",
    showHint: "Ipakita ang Gabay",
    hideHint: "Itago ang Gabay",
    completedBadge: "Pumasa",
    difficulty: { beginner: "Panimula", intermediate: "Katamtaman", advanced: "Mataas" },
  },
  es: {
    progress: (d, t) => `${d} / ${t} Completadas`,
    loadBtn: "Abrir en Editor",
    verifyCurrentBtn: "Verificar Código",
    verifyStarterNote: "Pulsa Verificar cuando hayas resuelto el reto en el editor.",
    showHint: "Ver Pista",
    hideHint: "Ocultar Pista",
    completedBadge: "Resuelto",
    difficulty: { beginner: "Básico", intermediate: "Intermedio", advanced: "Avanzado" },
  },
  ja: {
    progress: (d, t) => `${d} / ${t} 完了`,
    loadBtn: "エディタで開く",
    verifyCurrentBtn: "コードを検証",
    verifyStarterNote: "エディタで実装したあと「コードを検証」を押してください。",
    showHint: "ヒントを表示",
    hideHint: "ヒントを隠す",
    completedBadge: "達成",
    difficulty: { beginner: "初級", intermediate: "中級", advanced: "上級" },
  },
  id: {
    progress: (d, t) => `${d} / ${t} Selesai`,
    loadBtn: "Buka di Editor",
    verifyCurrentBtn: "Periksa Kode Editor",
    verifyStarterNote: "Klik Periksa setelah menyelesaikan misi di editor.",
    showHint: "Lihat Petunjuk",
    hideHint: "Sembunyikan Petunjuk",
    completedBadge: "Lulus",
    difficulty: { beginner: "Pemula", intermediate: "Menengah", advanced: "Lanjut" },
  },
};

export function QuestsPanel({
  appLanguage,
  currentSource,
  onLoadStarterIntoWorkspace,
}: QuestsPanelProps) {
  const [completedIds, setCompletedIds] = useState<string[]>(() => loadCompletedQuests());
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, QuestVerificationResult>>({});
  const l = LABELS[appLanguage] ?? LABELS.en;

  const completedSet = new Set(completedIds);

  const handleVerify = (questId: string) => {
    const res = verifyQuestSolution(questId, currentSource);
    setResults((prev) => ({ ...prev, [questId]: res }));
    if (res.passed) {
      setCompletedIds(saveCompletedQuest(questId));
    }
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-5 h-5 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
          <div className="text-xs text-[var(--text-secondary)]">{l.verifyStarterNote}</div>
        </div>
        <span className="px-3 py-1 text-xs font-semibold font-mono tabular-nums rounded-md bg-[var(--accent-subtle)] text-[var(--accent-text)] border border-[var(--accent-border)]">
          {l.progress(completedIds.length, DIWA_QUESTS.length)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5">
        {DIWA_QUESTS.map((quest) => {
          const isDone = completedSet.has(quest.id);
          const hintOpen = Boolean(openHints[quest.id]);
          const res = results[quest.id];
          return (
            <div
              key={quest.id}
              data-testid={`quest-card-${quest.id}`}
              className={`rounded-xl border p-4 space-y-3 transition-colors ${
                isDone
                  ? "border-emerald-500/40 bg-emerald-950/15"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {quest.title[appLanguage] ?? quest.title.en}
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono uppercase rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-muted)]">
                      {l.difficulty[quest.difficulty]}
                    </span>
                    {isDone && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded bg-emerald-500/15 text-[var(--text-status-ok)] border border-emerald-500/35">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        {l.completedBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    {quest.description[appLanguage] ?? quest.description.en}
                  </p>
                  <p className="text-xs text-[var(--text-primary)] font-medium leading-relaxed">
                    {quest.objective[appLanguage] ?? quest.objective.en}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenHints((prev) => ({ ...prev, [quest.id]: !prev[quest.id] }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    {hintOpen ? l.hideHint : l.showHint}
                  </button>

                  <button
                    type="button"
                    data-testid={`load-starter-${quest.id}`}
                    onClick={() =>
                      onLoadStarterIntoWorkspace(
                        quest.title[appLanguage] ?? quest.title.en,
                        quest.starterCode
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Code2 className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                    {l.loadBtn}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVerify(quest.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    {l.verifyCurrentBtn}
                  </button>
                </div>
              </div>

              {hintOpen && (
                <div className="px-3 py-2 rounded-md border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-xs text-[var(--accent-text)] flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{quest.hint[appLanguage] ?? quest.hint.en}</span>
                </div>
              )}

              {res && (
                <div
                  className={`px-3 py-2 rounded-md border text-xs ${
                    res.passed
                      ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
                      : "border-[var(--border-danger)] bg-[var(--bg-danger-subtle)] text-[var(--text-danger)]"
                  }`}
                >
                  <div className="font-medium">{res.feedback}</div>
                  {res.outputs.length > 0 && (
                    <pre className="mt-1.5 font-mono text-[11px] opacity-85 whitespace-pre-wrap">
                      {res.outputs.join("\n")}
                    </pre>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
