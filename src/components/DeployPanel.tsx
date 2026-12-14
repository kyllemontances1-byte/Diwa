import { AlertTriangle, Check, Copy, Download, Globe, Play, Terminal } from "lucide-react";
import { useState } from "react";
import {
  analyzeTargetCompatibility,
  DIWA_C_COMPANION_HEADER,
  isWebsiteScript,
  PLATFORM_ARTIFACTS,
  type PlatformArtifact,
  type WebHtmlMode,
} from "../compiler/exporters";
import type { CompileResult } from "../compiler/types";
import { runWasmWasi } from "../compiler/wasmRunner";
import { getAppCopy } from "../i18n/translations";
import type { AppLanguage } from "../settings/preferences";

interface DeployPanelProps {
  source: string;
  compiled: CompileResult;
  embedded?: boolean;
  appLanguage?: AppLanguage;
  assets?: Record<string, string>;
}

export function DeployPanel({
  source,
  compiled,
  embedded = false,
  appLanguage = "en",
  assets,
}: DeployPanelProps) {
  const [selectedId, setSelectedId] =
    useState<PlatformArtifact["id"]>("web");
  const [webModeOverride, setWebModeOverride] = useState<WebHtmlMode | null>(null);
  const [webPreviewTab, setWebPreviewTab] = useState<"live" | "source">("live");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [wasmResult, setWasmResult] = useState<{
    stdout: string;
    exitCode: number;
    error?: string;
    durationMs: number;
  } | null>(null);
  const [wasmRunning, setWasmRunning] = useState(false);
  const copy = getAppCopy(appLanguage);

  const effectiveWebMode: WebHtmlMode =
    webModeOverride ?? (isWebsiteScript(compiled) ? "website" : "console");

  const active =
    PLATFORM_ARTIFACTS.find((p) => p.id === selectedId) ??
    PLATFORM_ARTIFACTS[0];
  const compatibility = analyzeTargetCompatibility(compiled, active.id);
  const isEducationalNative =
    active.id === "windows" || active.id === "macos" || active.id === "linux";
  const generatedPreview = compiled.success
    ? active.generateContent(
        source,
        compiled,
        "Diwa",
        active.id === "web" ? { webMode: effectiveWebMode, appLanguage, assets } : undefined
      )
    : copy.deploy.fixErrorsFirst;

  const handleDownload = (artifact: PlatformArtifact) => {
    if (!compiled.success) return;
    const content = artifact.generateContent(
      source,
      compiled,
      "Diwa",
      artifact.id === "web" ? { webMode: effectiveWebMode, appLanguage, assets } : undefined
    );
    const blob = new Blob([content], { type: artifact.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadWasmBinary = () => {
    const bytes = compiled.targets.wasm32.wasmBytes;
    if (!bytes) return;
    const copyBytes = new Uint8Array(bytes.byteLength);
    copyBytes.set(bytes);
    const blob = new Blob([copyBytes.buffer], { type: "application/wasm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "diwa_console.wasm";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCompanionHeader = () => {
    const blob = new Blob([DIWA_C_COMPANION_HEADER], { type: "text/x-c" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "diwa_rt.h";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunWasm = async () => {
    const bytes = compiled.targets.wasm32.wasmBytes;
    if (!bytes || wasmRunning) return;
    setWasmRunning(true);
    try {
      const res = await runWasmWasi(bytes);
      setWasmResult(res);
    } finally {
      setWasmRunning(false);
    }
  };

  const handleCopyCmd = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      className={
        embedded
          ? "space-y-6"
          : "flex-1 min-h-0 overflow-auto bg-[var(--bg-canvas)] px-6 py-8"
      }
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {!embedded ? (
            <div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                Cross-Platform Compilation & Deployment
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {copy.deploy.subtitle}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              {copy.deploy.subtitle}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {compiled.targets.wasm32.wasmBytes && (
              <>
                <button
                  type="button"
                  data-testid="deploy-run-wasm-btn"
                  disabled={wasmRunning}
                  onClick={() => void handleRunWasm()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-[var(--border-subtle)] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                  {copy.deploy.runWasmBtn}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadWasmBinary}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  {copy.deploy.downloadRawWasm(compiled.targets.wasm32.byteSize)}
                </button>
              </>
            )}
          </div>
        </div>

        {wasmResult && (
          <div
            data-testid="deploy-wasm-output"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
          >
            <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-primary)]">
                {copy.deploy.wasmOutputLabel}
              </span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">
                exit {wasmResult.exitCode} · {wasmResult.durationMs.toFixed(1)} ms
              </span>
            </div>
            <pre className="p-3.5 text-xs font-mono text-[var(--text-secondary)] max-h-40 overflow-auto whitespace-pre-wrap">
              {wasmResult.error
                ? `${wasmResult.stdout ? `${wasmResult.stdout}\n` : ""}Error: ${wasmResult.error}`
                : wasmResult.stdout || "(no stdout)"}
            </pre>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Target Selector List */}
          <div className="lg:col-span-5 space-y-3">
            {PLATFORM_ARTIFACTS.map((item) => {
              const isSelected = item.id === active.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && setSelectedId(item.id)}
                  className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[var(--accent-subtle)] border-[var(--accent-border)]"
                      : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.name}
                      </h4>
                      <div className="text-xs text-[var(--text-muted)] mt-1">
                        {item.archLabel} · {item.outputFormat}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!compiled.success}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownload(item);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] disabled:opacity-40 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {copy.deploy.exportBtn}
                    </button>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-2.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Artifact Output Preview */}
          <div className="lg:col-span-7 flex flex-col border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden min-h-[440px]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
              <div className="text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  {active.filename}
                </span>
                <span className="text-[var(--text-faint)] mx-2">·</span>
                <span className="text-[var(--text-muted)]">
                  {active.archLabel}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isEducationalNative && (
                  <button
                    type="button"
                    data-testid="download-diwa-rt-header"
                    onClick={handleDownloadCompanionHeader}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {copy.deploy.downloadCompanionHeader}
                  </button>
                )}
                <button
                  type="button"
                  disabled={!compiled.success}
                  onClick={() => handleDownload(active)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  {copy.deploy.downloadPrefix} {active.filename}
                </button>
              </div>
            </div>

            {active.id === "web" && (
              <div className="px-4 py-2.5 bg-[var(--bg-surface-alt)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[var(--text-muted)] mr-1">
                    {copy.deploy.htmlModeLabel}:
                  </span>
                  <button
                    type="button"
                    aria-pressed={effectiveWebMode === "console"}
                    onClick={() => setWebModeOverride("console")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                      effectiveWebMode === "console"
                        ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Terminal className="w-3 h-3" aria-hidden="true" />
                    {copy.deploy.consoleModeLabel}
                  </button>
                  <button
                    type="button"
                    aria-pressed={effectiveWebMode === "website"}
                    onClick={() => setWebModeOverride("website")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
                      effectiveWebMode === "website"
                        ? "border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent-text)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Globe className="w-3 h-3" aria-hidden="true" />
                    {copy.deploy.websiteModeLabel}
                  </button>
                </div>

                {compiled.success && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setWebPreviewTab("live")}
                      className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
                        webPreviewTab === "live"
                          ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {copy.deploy.previewLiveTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWebPreviewTab("source")}
                      className={`px-2 py-1 text-xs font-medium rounded transition-colors ${
                        webPreviewTab === "source"
                          ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {copy.deploy.previewSourceTab}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="px-4 py-2.5 bg-[var(--bg-surface-alt)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <code className="text-xs font-mono text-[var(--text-secondary)] truncate">
                {active.buildCommand}
              </code>
              <button
                type="button"
                onClick={() => handleCopyCmd(active.id, active.buildCommand)}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
              >
                {copiedId === active.id ? (
                  <Check className="w-3.5 h-3.5 text-[var(--text-status-ok)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === active.id ? copy.deploy.copied : copy.deploy.copyCli}
              </button>
            </div>

            {compiled.success && !compatibility.compatible && (
              <div
                data-testid="deploy-compat-warning"
                className="px-4 py-2.5 bg-amber-950/35 border-b border-amber-500/40 text-xs text-amber-100 flex items-start gap-2.5"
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
                      active.name,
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

            {active.id === "web" && compiled.success && webPreviewTab === "live" ? (
              <iframe
                sandbox="allow-scripts"
                srcDoc={generatedPreview}
                title={active.filename}
                className="flex-1 w-full min-h-[380px] border-0 bg-[#0F172A]"
              />
            ) : (
              <pre className="flex-1 overflow-auto p-4 text-xs leading-relaxed font-mono text-[var(--text-secondary)] max-h-[500px]">
                {generatedPreview}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
