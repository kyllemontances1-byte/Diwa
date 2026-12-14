import { Play } from "lucide-react";
import { useState } from "react";
import type { CompileResult, TargetArch } from "../compiler/types";
import { runWasmWasi } from "../compiler/wasmRunner";
import { getAppCopy } from "../i18n/translations";
import type { AppLanguage } from "../settings/preferences";

interface CompilerInspectorProps {
  compiled: CompileResult;
  embedded?: boolean;
  appLanguage?: AppLanguage;
}

type StageTab =
  | "x86_64"
  | "arm64"
  | "wasm32"
  | "llvm_ir"
  | "ssa"
  | "ast"
  | "tokens";

export function CompilerInspector({
  compiled,
  embedded = false,
  appLanguage = "en",
}: CompilerInspectorProps) {
  const [tab, setTab] = useState<StageTab>("x86_64");
  const [viewMode, setViewMode] = useState<"assembly" | "hex">("assembly");
  const [wasmResult, setWasmResult] = useState<{
    stdout: string;
    exitCode: number;
    error?: string;
    durationMs: number;
  } | null>(null);
  const [wasmRunning, setWasmRunning] = useState(false);
  const copy = getAppCopy(appLanguage);

  const tabs: { id: StageTab; label: string }[] = [
    { id: "x86_64", label: copy.inspector.tabs.x86_64 },
    { id: "arm64", label: copy.inspector.tabs.arm64 },
    { id: "wasm32", label: copy.inspector.tabs.wasm32 },
    { id: "llvm_ir", label: copy.inspector.tabs.llvm_ir },
    { id: "ssa", label: copy.inspector.tabs.ssa },
    { id: "ast", label: copy.inspector.tabs.ast },
    { id: "tokens", label: copy.inspector.tabs.tokens },
  ];

  const isTargetArch = (t: StageTab): t is TargetArch =>
    t === "x86_64" || t === "arm64" || t === "wasm32" || t === "llvm_ir";

  const visibleTokens = compiled.tokens
    .filter((tok) => tok.type !== "NEWLINE")
    .slice(0, 250);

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

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div
        className={`flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
          embedded ? "px-6 py-3" : "px-6 py-4"
        }`}
      >
        <div>
          {!embedded && (
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Multi-Target Compiler Pipeline
            </h3>
          )}
          <p
            className={`text-xs text-[var(--text-muted)] tabular-nums ${
              embedded ? "" : "mt-0.5"
            }`}
          >
            {compiled.detectedLanguages.join(" + ")} ·{" "}
            {compiled.metrics.tokenCount} {copy.inspector.tokensUnit} ·{" "}
            {compiled.metrics.instructionCount} {copy.inspector.vmOpsUnit} ·{" "}
            {compiled.metrics.compileTimeMs} ms
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[var(--bg-surface-alt)] p-1 rounded-lg border border-[var(--border-subtle)]">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-6">
        {isTargetArch(tab) && (
          <div className="h-full flex flex-col border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  {compiled.targets[tab].label}
                </span>
                <span className="text-[var(--text-faint)]">·</span>
                <span className="text-[var(--text-muted)]">
                  {compiled.targets[tab].abi}
                </span>
                <span className="text-[var(--text-faint)]">·</span>
                <span className="font-mono tabular-nums text-[var(--accent-text)]">
                  {compiled.targets[tab].byteSize} {copy.inspector.bytesLabel}
                </span>
                {tab !== "wasm32" && (
                  <>
                    <span className="text-[var(--text-faint)]">·</span>
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      IR &amp; Assembly Inspector (Educational)
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                {tab === "wasm32" && compiled.targets.wasm32.wasmBytes && (
                  <button
                    type="button"
                    data-testid="inspector-run-wasm-btn"
                    disabled={wasmRunning}
                    onClick={() => void handleRunWasm()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Play className="w-3 h-3" />
                    {copy.deploy.runWasmBtn}
                  </button>
                )}
                <div className="flex items-center gap-1 bg-[var(--bg-surface-alt)] p-0.5 rounded-md border border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setViewMode("assembly")}
                    className={`px-2.5 py-1 text-xs rounded whitespace-nowrap shrink-0 ${
                      viewMode === "assembly"
                        ? "bg-[var(--bg-active-tab)] text-[var(--text-primary)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {copy.inspector.disassembly}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("hex")}
                    className={`px-2.5 py-1 text-xs rounded whitespace-nowrap shrink-0 ${
                      viewMode === "hex"
                        ? "bg-[var(--bg-active-tab)] text-[var(--text-primary)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {copy.inspector.hexBytes}
                  </button>
                </div>
              </div>
            </div>
            {tab === "wasm32" && wasmResult && (
              <div
                data-testid="inspector-wasm-output"
                className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {copy.deploy.wasmOutputLabel}
                  </span>
                  <span className="font-mono tabular-nums">
                    exit {wasmResult.exitCode} · {wasmResult.durationMs.toFixed(1)} ms
                  </span>
                </div>
                <pre className="text-xs font-mono text-[var(--text-secondary)] max-h-28 overflow-auto whitespace-pre-wrap">
                  {wasmResult.error
                    ? `${wasmResult.stdout ? `${wasmResult.stdout}\n` : ""}Error: ${wasmResult.error}`
                    : wasmResult.stdout || "(no stdout)"}
                </pre>
              </div>
            )}
            <pre className="flex-1 overflow-auto p-4 text-xs leading-relaxed font-mono text-[var(--text-secondary)] tabular-nums">
              {viewMode === "assembly"
                ? compiled.targets[tab].assembly
                : compiled.targets[tab].hexDump || "; No binary bytes emitted"}
            </pre>
          </div>
        )}

        {tab === "ssa" && (
          <div className="h-full border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] text-xs text-[var(--text-primary)] font-medium">
              Typed 3-Address SSA Intermediate Representation
            </div>
            <pre className="flex-1 overflow-auto p-4 text-xs leading-relaxed font-mono text-[var(--text-secondary)] tabular-nums">
              {compiled.irText}
            </pre>
          </div>
        )}

        {tab === "ast" && (
          <div className="h-full border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] text-xs text-[var(--text-primary)] font-medium">
              Canonical Abstract Syntax Tree (Language-Normalized)
            </div>
            <pre className="flex-1 overflow-auto p-4 text-xs leading-relaxed font-mono text-[var(--text-secondary)]">
              {compiled.ast
                ? JSON.stringify(compiled.ast, null, 2)
                : copy.inspector.astUnavailable}
            </pre>
          </div>
        )}

        {tab === "tokens" && (
          <div className="space-y-4">
            {compiled.customAliases.length > 0 && (
              <div className="border border-[var(--accent-border)] rounded-lg bg-[var(--accent-subtle)] px-4 py-3">
                <div className="text-xs font-semibold text-[var(--accent-text)] mb-2">
                  Dynamic Custom Dialect Macros ({compiled.customAliases.length})
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-mono">
                  {compiled.customAliases.map((m) => (
                    <span
                      key={`${m.line}-${m.alias}`}
                      className="px-2.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    >
                      <span className="text-[var(--syn-builtin)]">{m.alias}</span>
                      <span className="text-[var(--text-faint)] mx-1.5">→</span>
                      <span className="text-[var(--accent-text)]">{m.target}</span>
                      <span className="text-[var(--text-muted)] ml-1.5">
                        ({m.resolvedTo})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] bg-[var(--bg-surface-alt)]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">#</th>
                    <th className="py-2.5 px-4 font-medium">Token Type</th>
                    <th className="py-2.5 px-4 font-medium">Canonical Value</th>
                    <th className="py-2.5 px-4 font-medium">Detected Dialect</th>
                    <th className="py-2.5 px-4 font-medium text-right">
                      Line : Col
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                  {visibleTokens.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-4 px-4 text-center font-sans text-[var(--text-muted)]"
                      >
                        {copy.inspector.noTokens}
                      </td>
                    </tr>
                  ) : (
                    visibleTokens.map((tok, idx) => (
                      <tr
                        key={`${tok.line}-${tok.column}-${idx}`}
                        className="hover:bg-[var(--bg-elevated)]/60"
                      >
                        <td className="py-2 px-4 text-[var(--text-faint)]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-4 text-[var(--accent-text)]">
                          {tok.type}
                        </td>
                        <td className="py-2 px-4 text-[var(--text-primary)]">
                          {tok.value || "EOF"}
                        </td>
                        <td className="py-2 px-4 text-[var(--text-muted)] font-sans">
                          {tok.languageTag ?? "Identifier / Literal"}
                        </td>
                        <td className="py-2 px-4 text-[var(--text-muted)] text-right">
                          {tok.line}:{tok.column}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
