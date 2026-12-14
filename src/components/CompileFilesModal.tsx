import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Globe,
  Terminal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { compileDiwa } from "../compiler";
import {
  analyzeTargetCompatibility,
  compileDiwaFileToTarget,
  type CompiledFileArtifact,
  type CompileTargetId,
  isWebsiteScript,
  triggerArtifactDownload,
  type WebHtmlMode,
} from "../compiler/exporters";
import { isSupportedDiwaFilename } from "../compiler/fileTransfer";
import type { DiwaProject } from "../compiler/projects";
import { getAppCopy } from "../i18n/translations";
import type { AppLanguage } from "../settings/preferences";

interface QueuedSourceFile {
  id: string;
  filename: string;
  source: string;
}

interface CompileFilesModalProps {
  open: boolean;
  onClose: () => void;
  activeFilename: string;
  activeSource: string;
  workspaceFiles?: Record<string, string>;
  assets?: Record<string, string>;
  projectName?: string;
  dialect?: DiwaProject["dialect"];
  appLanguage: AppLanguage;
  onOpenInEditor: (filename: string, source: string) => void;
}

const TARGET_ORDER: CompileTargetId[] = [
  "web",
  "app",
  "wasm",
  "windows",
  "macos",
  "linux",
  "mobile",
  "bytecode",
];

export function CompileFilesModal({
  open,
  onClose,
  activeFilename,
  activeSource,
  workspaceFiles,
  assets,
  projectName,
  dialect,
  appLanguage,
  onOpenInEditor,
}: CompileFilesModalProps) {
  const [targetId, setTargetId] = useState<CompileTargetId>("web");
  const [webMode, setWebMode] = useState<WebHtmlMode>("console");
  const [htmlPreviewTab, setHtmlPreviewTab] = useState<"live" | "source">("source");
  const [queuedFiles, setQueuedFiles] = useState<QueuedSourceFile[]>([]);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [skippedWarning, setSkippedWarning] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const copy = getAppCopy(appLanguage);

  useEffect(() => {
    if (!open) return;
    const baseCompiled = compileDiwa(activeSource, { files: workspaceFiles });
    const detectedWebsite = isWebsiteScript(baseCompiled);
    setWebMode(detectedWebsite ? "website" : "console");
    setHtmlPreviewTab(detectedWebsite ? "live" : "source");
  }, [open, activeSource, workspaceFiles]);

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

  const mergedFiles = useMemo(() => {
    const map: Record<string, string> = { ...(workspaceFiles ?? {}) };
    for (const q of queuedFiles) {
      map[q.filename] = q.source;
    }
    return map;
  }, [workspaceFiles, queuedFiles]);

  const compileOptions = useMemo(
    () => ({
      files: mergedFiles,
      assets,
      webMode: targetId === "web" ? webMode : undefined,
      appLanguage: targetId === "web" ? appLanguage : undefined,
      projectName,
      dialect,
      entryFilename: activeFilename,
    }),
    [mergedFiles, assets, targetId, webMode, appLanguage, projectName, dialect, activeFilename]
  );

  const currentArtifact = useMemo(
    () => compileDiwaFileToTarget(activeFilename, activeSource, targetId, compileOptions),
    [activeFilename, activeSource, targetId, compileOptions]
  );

  const currentCompatibility = useMemo(
    () => analyzeTargetCompatibility(currentArtifact.compiled, targetId),
    [currentArtifact.compiled, targetId]
  );

  const queuedArtifacts = useMemo(
    () =>
      queuedFiles.map((item) => {
        const artifact = compileDiwaFileToTarget(
          item.filename,
          item.source,
          targetId,
          compileOptions
        );
        return {
          id: item.id,
          source: item.source,
          artifact,
          compatibility: analyzeTargetCompatibility(artifact.compiled, targetId),
        };
      }),
    [queuedFiles, targetId, compileOptions]
  );

  const successfulQueued = useMemo(
    () => queuedArtifacts.filter((item) => item.artifact.success),
    [queuedArtifacts]
  );

  if (!open) return null;

  const ingestFileList = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;

    const skipped: string[] = [];
    const added: QueuedSourceFile[] = [];

    for (const file of arr) {
      if (!isSupportedDiwaFilename(file.name)) {
        skipped.push(file.name);
        continue;
      }
      try {
        const text = await file.text();
        added.push({
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          filename: file.name,
          source: text,
        });
      } catch {
        skipped.push(file.name);
      }
    }

    if (skipped.length > 0) {
      setSkippedWarning(copy.compileModal.unsupportedSkipped(skipped.join(", ")));
    } else {
      setSkippedWarning(null);
    }

    if (added.length > 0) {
      setQueuedFiles((prev) => {
        const next = [...prev];
        for (const item of added) {
          const existingIdx = next.findIndex(
            (x) => x.filename.toLowerCase() === item.filename.toLowerCase()
          );
          if (existingIdx >= 0) {
            next[existingIdx] = item;
          } else {
            next.push(item);
          }
        }
        return next;
      });
    }
  };

  const handleDownloadAll = () => {
    successfulQueued.forEach((item, index) => {
      window.setTimeout(() => {
        triggerArtifactDownload(item.artifact);
      }, index * 120);
    });
  };

  const renderPreviewBlock = (artifact: CompiledFileArtifact) => {
    if (!artifact.success) {
      return (
        <div className="mt-3 rounded-md border border-[var(--border-danger)] bg-[var(--bg-danger-subtle)] p-3 space-y-1 font-mono text-xs text-[var(--text-danger)]">
          {artifact.errors.map((err, i) => (
            <div key={i}>
              {err.line}:{err.column} — {err.message}
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="mt-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-terminal)] overflow-hidden">
        {artifact.targetId === "web" && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[var(--bg-surface-alt)] border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setHtmlPreviewTab("live")}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                  htmlPreviewTab === "live"
                    ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {copy.compileModal.previewLiveTab}
              </button>
              <button
                type="button"
                onClick={() => setHtmlPreviewTab("source")}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                  htmlPreviewTab === "source"
                    ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {copy.compileModal.previewSourceTab}
              </button>
            </div>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              {webMode === "website"
                ? copy.compileModal.websiteModeLabel
                : copy.compileModal.consoleModeLabel}
            </span>
          </div>
        )}
        {artifact.isBinary && (
          <div className="px-3 py-1.5 text-[11px] text-[var(--accent-text)] bg-[var(--bg-surface-alt)] border-b border-[var(--border-subtle)]">
            {copy.compileModal.binaryPreviewNote(
              artifact.outputFilename,
              artifact.sizeBytes
            )}
          </div>
        )}
        {artifact.targetId === "web" && htmlPreviewTab === "live" ? (
          <iframe
            sandbox="allow-scripts"
            srcDoc={typeof artifact.content === "string" ? artifact.content : ""}
            title={artifact.outputFilename}
            className="w-full h-80 border-0 bg-[#0F172A]"
          />
        ) : (
          <pre className="p-3 text-xs font-mono leading-relaxed text-[var(--text-secondary)] max-h-56 overflow-auto whitespace-pre-wrap break-all">
            {artifact.previewText.slice(0, 12000)}
          </pre>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compile-files-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between gap-4 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-header)]">
          <div className="flex items-start gap-2.5 min-w-0">
            <FileCode2
              className="w-5 h-5 text-[var(--accent-text)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2
                id="compile-files-modal-title"
                className="text-sm sm:text-base font-semibold text-[var(--text-primary)]"
              >
                {copy.compileModal.title}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {copy.compileModal.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.compileModal.close}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-5 sm:space-y-6">
          {/* Output Target Selector */}
          <section className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {copy.compileModal.targetLabel}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TARGET_ORDER.map((id) => {
                const selected = targetId === id;
                const meta = copy.compileModal.targets[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTargetId(id)}
                    className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                      selected
                        ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{meta.label}</div>
                    <div className="text-[11px] font-mono opacity-80 mt-0.5">
                      {meta.badge}
                    </div>
                  </button>
                );
              })}
            </div>

            {targetId === "web" && (
              <div className="pt-1 space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {copy.compileModal.htmlModeLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={webMode === "console"}
                    onClick={() => {
                      setWebMode("console");
                      setHtmlPreviewTab("source");
                    }}
                    className={`px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      webMode === "console"
                        ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Terminal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.compileModal.consoleModeLabel}</span>
                    </div>
                    <p className="text-[11px] opacity-85 mt-1 leading-relaxed">
                      {copy.compileModal.consoleModeDesc}
                    </p>
                  </button>

                  <button
                    type="button"
                    aria-pressed={webMode === "website"}
                    onClick={() => {
                      setWebMode("website");
                      setHtmlPreviewTab("live");
                    }}
                    className={`px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      webMode === "website"
                        ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.compileModal.websiteModeLabel}</span>
                    </div>
                    <p className="text-[11px] opacity-85 mt-1 leading-relaxed">
                      {copy.compileModal.websiteModeDesc}
                    </p>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Current Workspace Script */}
          <section className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {copy.compileModal.currentFileSection}
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {activeFilename}
                    </span>
                    <span className="text-[var(--text-faint)]">→</span>
                    <span className="font-mono text-[var(--accent-text)]">
                      {currentArtifact.outputFilename}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                    {currentArtifact.success ? (
                      <span className="inline-flex items-center gap-1 text-[var(--text-status-ok)] font-medium tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {copy.compileModal.compiledStatus(
                          currentArtifact.instructionCount,
                          currentArtifact.compileTimeMs,
                          currentArtifact.sizeBytes
                        )}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[var(--text-danger)] font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        {copy.compileModal.failedStatus(currentArtifact.errors.length)}
                      </span>
                    )}
                    {currentArtifact.detectedLanguages.length > 0 && (
                      <span className="text-[var(--text-muted)]">
                        · {currentArtifact.detectedLanguages.join(" + ")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewKey((prev) =>
                        prev === "__current__" ? null : "__current__"
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap"
                  >
                    {previewKey === "__current__" ? (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {previewKey === "__current__"
                      ? copy.compileModal.hidePreviewBtn
                      : copy.compileModal.previewBtn}
                  </button>

                  <button
                    type="button"
                    disabled={!currentArtifact.success}
                    onClick={() => triggerArtifactDownload(currentArtifact)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.compileModal.downloadBtn} {currentArtifact.outputFilename}
                  </button>
                </div>
              </div>

              {currentArtifact.success && !currentCompatibility.compatible && (
                <div
                  data-testid="compile-modal-compat-warning"
                  className="mt-3 rounded-md border border-amber-500/40 bg-amber-950/35 px-3 py-2.5 text-xs text-amber-100 flex items-start gap-2.5"
                >
                  <AlertTriangle
                    className="w-4 h-4 text-amber-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="font-semibold text-amber-200">
                      {copy.compatibility.warningTitle}
                    </div>
                    <p className="opacity-90 leading-relaxed">
                      {copy.compatibility.warningBody(
                        copy.compileModal.targets[targetId].label,
                        copy.compileModal.targets[currentCompatibility.recommendedTarget].label
                      )}
                    </p>
                    <div className="text-[11px] font-mono text-amber-200/90">
                      {currentCompatibility.features
                        .map((feat) => copy.compatibility.features[feat])
                        .join(" · ")}
                    </div>
                  </div>
                </div>
              )}

              {(previewKey === "__current__" || !currentArtifact.success) &&
                renderPreviewBlock(currentArtifact)}
            </div>
          </section>

          {/* Batch / Disk File Compiler */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {copy.compileModal.diskFilesSection}
              </div>

              {queuedArtifacts.length > 0 && (
                <div className="flex items-center gap-2">
                  {successfulQueued.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDownloadAll}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      {copy.compileModal.downloadAllBtn(successfulQueued.length)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setQueuedFiles([]);
                      setSkippedWarning(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {copy.compileModal.clearListBtn}
                  </button>
                </div>
              )}
            </div>

            {/* File Picker + Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDragOver) setIsDragOver(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsDragOver(false);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files?.length) {
                  void ingestFileList(e.dataTransfer.files);
                }
              }}
              className={`rounded-lg border-2 border-dashed p-5 text-center transition-colors ${
                isDragOver
                  ? "border-[var(--accent)] bg-[var(--accent-subtle)]"
                  : "border-[var(--border-strong)] bg-[var(--bg-surface-alt)]"
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".diwa,.txt,text/plain"
                onChange={(e) => {
                  if (e.target.files) {
                    void ingestFileList(e.target.files);
                  }
                  e.target.value = "";
                }}
                className="hidden"
              />

              <div className="flex flex-col items-center gap-2.5">
                <p className="text-xs text-[var(--text-secondary)]">
                  {copy.compileModal.dropPrompt}
                </p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] rounded-md transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy.compileModal.chooseFiles}
                </button>
              </div>
            </div>

            {skippedWarning && (
              <p className="text-xs text-[var(--text-danger)]">{skippedWarning}</p>
            )}

            {queuedArtifacts.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-2">
                {copy.compileModal.emptyQueue}
              </p>
            ) : (
              <div className="space-y-2.5">
                {queuedArtifacts.map(({ id, source, artifact, compatibility }) => {
                  const isPreviewOpen = previewKey === id;
                  return (
                    <div
                      key={id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-[var(--text-primary)]">
                              {artifact.sourceFilename}
                            </span>
                            <span className="text-[var(--text-faint)]">→</span>
                            <span className="font-mono text-[var(--accent-text)]">
                              {artifact.outputFilename}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                            {artifact.success ? (
                              <span className="inline-flex items-center gap-1 text-[var(--text-status-ok)] font-medium tabular-nums">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {copy.compileModal.compiledStatus(
                                  artifact.instructionCount,
                                  artifact.compileTimeMs,
                                  artifact.sizeBytes
                                )}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[var(--text-danger)] font-medium">
                                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                {copy.compileModal.failedStatus(artifact.errors.length)}
                              </span>
                            )}
                            {artifact.detectedLanguages.length > 0 && (
                              <span className="text-[var(--text-muted)]">
                                · {artifact.detectedLanguages.join(" + ")}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenInEditor(artifact.sourceFilename, source);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap"
                          >
                            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {copy.compileModal.openInEditorBtn}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPreviewKey((prev) => (prev === id ? null : id))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap"
                          >
                            {isPreviewOpen ? (
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {isPreviewOpen
                              ? copy.compileModal.hidePreviewBtn
                              : copy.compileModal.previewBtn}
                          </button>

                          <button
                            type="button"
                            disabled={!artifact.success}
                            onClick={() => triggerArtifactDownload(artifact)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded transition-colors whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            {copy.compileModal.downloadBtn}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setQueuedFiles((prev) =>
                                prev.filter((item) => item.id !== id)
                              )
                            }
                            aria-label={copy.compileModal.removeBtn}
                            title={copy.compileModal.removeBtn}
                            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-danger)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {artifact.success && !compatibility.compatible && (
                        <div className="mt-3 rounded-md border border-amber-500/40 bg-amber-950/35 px-3 py-2 text-xs text-amber-100 flex items-start gap-2">
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <p className="opacity-95">
                              {copy.compatibility.warningBody(
                                copy.compileModal.targets[targetId].label,
                                copy.compileModal.targets[compatibility.recommendedTarget].label
                              )}
                            </p>
                            <div className="text-[11px] font-mono text-amber-200/90">
                              {compatibility.features
                                .map((feat) => copy.compatibility.features[feat])
                                .join(" · ")}
                            </div>
                          </div>
                        </div>
                      )}

                      {(isPreviewOpen || !artifact.success) &&
                        renderPreviewBlock(artifact)}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
