import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type {
  CanvasDrawOp,
  DiwaChartData,
  DiwaNotification,
  DiwaPointerState,
} from "../compiler/runtimeHelpers";

export interface CanvasSceneState {
  width: number;
  height: number;
  background: string;
  ops: CanvasDrawOp[];
  revision: number;
}

interface DiwaInteractiveStageProps {
  canvasScene: CanvasSceneState | null;
  pointerRef: React.MutableRefObject<DiwaPointerState>;
  charts: DiwaChartData[];
  notifications: DiwaNotification[];
  onDismissNotification: (id: string) => void;
  isAnimating: boolean;
  isAnimPaused?: boolean;
  animFrameCount?: number;
  animLastDtMs?: number;
  onToggleAnimPause?: () => void;
  onStepAnimFrame?: () => void;
  onResetStage?: () => void;
  labels: {
    canvasTitle: string;
    stageRunning: string;
    stagePaused: string;
    stagePauseBtn: string;
    stageResumeBtn: string;
    stageStepFrameBtn: string;
    stageResetBtn: string;
    notificationsLabel: string;
    dismissToast: string;
  };
}

const CHART_PALETTE = [
  "#f59e0b",
  "#38bdf8",
  "#22c55e",
  "#a855f7",
  "#ec4899",
  "#f97316",
  "#14b8a6",
  "#eab308",
];

function isImageUrlOrData(src: string): boolean {
  return /^(https?:\/\/|data:image\/|\/|\.\/)/i.test(src.trim());
}

function DiwaChartCard({ chart }: { chart: DiwaChartData }) {
  const safeValues = chart.values.map((v) => (Number.isFinite(v) ? v : 0));
  const safeLabels = chart.labels.map((l, idx) => l || `#${idx + 1}`);
  const maxVal = Math.max(1, ...safeValues.map((v) => Math.abs(v)));
  const totalVal = safeValues.reduce((sum, v) => sum + Math.max(0, v), 0) || 1;
  const primaryColor = chart.color || CHART_PALETTE[0];

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2">
      {chart.title && (
        <div className="text-xs font-semibold text-[var(--text-primary)] tracking-tight">
          {chart.title}
        </div>
      )}

      {chart.type === "bar" && (
        <svg
          viewBox="0 0 360 156"
          className="w-full h-36 overflow-visible"
          role="img"
          aria-label={chart.title || "Bar chart"}
        >
          <line x1="28" y1="12" x2="28" y2="124" stroke="var(--border-strong)" strokeWidth="1" />
          <line x1="28" y1="124" x2="348" y2="124" stroke="var(--border-strong)" strokeWidth="1" />
          {safeValues.map((val, i) => {
            const count = Math.max(1, safeValues.length);
            const slotW = 312 / count;
            const barW = Math.max(10, Math.min(44, slotW * 0.62));
            const barH = Math.max(2, (Math.max(0, val) / maxVal) * 98);
            const x = 32 + i * slotW + (slotW - barW) / 2;
            const y = 124 - barH;
            const barColor = safeValues.length > 1 ? CHART_PALETTE[i % CHART_PALETTE.length] : primaryColor;
            return (
              <g key={i}>
                <rect x={x} y={y} width={barW} height={barH} rx="3" fill={barColor} />
                <text
                  x={x + barW / 2}
                  y={Math.max(10, y - 4)}
                  textAnchor="middle"
                  className="fill-[var(--text-secondary)] text-[9px] font-mono tabular-nums"
                >
                  {Number.isInteger(val) ? val : val.toFixed(1)}
                </text>
                <text
                  x={x + barW / 2}
                  y="140"
                  textAnchor="middle"
                  className="fill-[var(--text-muted)] text-[9px]"
                >
                  {safeLabels[i]?.slice(0, 8)}
                </text>
              </g>
            );
          })}
        </svg>
      )}

      {chart.type === "line" && (() => {
        const count = Math.max(1, safeValues.length);
        const pts = safeValues.map((val, i) => {
          const x = count === 1 ? 188 : 34 + (i / (count - 1)) * 308;
          const y = 122 - (Math.max(0, val) / maxVal) * 98;
          return { x, y, val, label: safeLabels[i] ?? "" };
        });
        const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
        return (
          <svg
            viewBox="0 0 360 156"
            className="w-full h-36 overflow-visible"
            role="img"
            aria-label={chart.title || "Line chart"}
          >
            <line x1="28" y1="12" x2="28" y2="124" stroke="var(--border-strong)" strokeWidth="1" />
            <line x1="28" y1="124" x2="348" y2="124" stroke="var(--border-strong)" strokeWidth="1" />
            {pts.length > 1 && (
              <polyline
                fill="none"
                stroke={primaryColor}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={poly}
              />
            )}
            {pts.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r="3.5" fill={primaryColor} />
                <text
                  x={p.x}
                  y={Math.max(10, p.y - 6)}
                  textAnchor="middle"
                  className="fill-[var(--text-secondary)] text-[9px] font-mono tabular-nums"
                >
                  {Number.isInteger(p.val) ? p.val : p.val.toFixed(1)}
                </text>
                <text
                  x={p.x}
                  y="140"
                  textAnchor="middle"
                  className="fill-[var(--text-muted)] text-[9px]"
                >
                  {p.label.slice(0, 8)}
                </text>
              </g>
            ))}
          </svg>
        );
      })()}

      {chart.type === "pie" && (() => {
        let angle = -Math.PI / 2;
        const cx = 64;
        const cy = 64;
        const r = 50;
        const slices = safeValues.map((val, i) => {
          const frac = Math.max(0, val) / totalVal;
          const sweep = frac * Math.PI * 2;
          const start = angle;
          const end = angle + sweep;
          angle = end;
          const x1 = cx + r * Math.cos(start);
          const y1 = cy + r * Math.sin(start);
          const x2 = cx + r * Math.cos(end);
          const y2 = cy + r * Math.sin(end);
          const largeArc = sweep > Math.PI ? 1 : 0;
          const d =
            frac >= 0.9999
              ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
              : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
          return {
            d,
            color: CHART_PALETTE[i % CHART_PALETTE.length],
            label: safeLabels[i] ?? "",
            val,
            pct: Math.round(frac * 100),
          };
        });
        return (
          <div className="flex flex-wrap items-center gap-4">
            <svg viewBox="0 0 128 128" className="w-28 h-28 shrink-0" role="img" aria-label={chart.title || "Pie chart"}>
              {slices.map((s, i) => (
                <path key={i} d={s.d} fill={s.color} stroke="var(--bg-surface)" strokeWidth="1.5" />
              ))}
            </svg>
            <div className="flex-1 min-w-[140px] space-y-1 text-xs font-mono tabular-nums">
              {slices.map((s, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="font-sans text-[var(--text-secondary)] truncate">{s.label}</span>
                  </span>
                  <span className="text-[var(--text-primary)] shrink-0">
                    {s.val} ({s.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export function DiwaInteractiveStage({
  canvasScene,
  pointerRef,
  charts,
  notifications,
  onDismissNotification,
  isAnimating,
  isAnimPaused = false,
  animFrameCount = 0,
  animLastDtMs = 0,
  onToggleAnimPause,
  onStepAnimFrame,
  onResetStage,
  labels,
}: DiwaInteractiveStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const tintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudRafRef = useRef<number | null>(null);
  const [spriteLoadTick, setSpriteLoadTick] = useState(0);
  const [pointerHud, setPointerHud] = useState<{
    x: number;
    y: number;
    dx: number;
    dy: number;
    dragging: boolean;
  }>({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    dragging: false,
  });

  const schedulePointerHudUpdate = (x: number, y: number, dragging: boolean) => {
    if (typeof window === "undefined") return;
    if (hudRafRef.current !== null) return;
    hudRafRef.current = window.requestAnimationFrame(() => {
      hudRafRef.current = null;
      const p = pointerRef.current;
      setPointerHud({
        x: p.x ?? x,
        y: p.y ?? y,
        dx: p.dx ?? 0,
        dy: p.dy ?? 0,
        dragging: p.dragging ?? dragging,
      });
    });
  };

  useEffect(() => {
    return () => {
      if (hudRafRef.current !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(hudRafRef.current);
        hudRafRef.current = null;
      }
    };
  }, []);

  // Draw Canvas 2D operations whenever canvasScene updates
  useEffect(() => {
    if (!canvasScene || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = canvasScene.background || "#0f172a";
    ctx.fillRect(0, 0, canvasScene.width, canvasScene.height);

    for (const op of canvasScene.ops) {
      if (op.kind === "clear") {
        ctx.fillStyle = op.color || canvasScene.background || "#0f172a";
        ctx.fillRect(0, 0, canvasScene.width, canvasScene.height);
      } else if (op.kind === "rect") {
        if (op.fill) {
          ctx.fillStyle = op.color;
          ctx.fillRect(op.x, op.y, op.w, op.h);
        } else {
          ctx.strokeStyle = op.color;
          ctx.lineWidth = 2;
          ctx.strokeRect(op.x, op.y, op.w, op.h);
        }
      } else if (op.kind === "circle") {
        ctx.beginPath();
        ctx.arc(op.x, op.y, Math.max(0, op.r), 0, Math.PI * 2);
        if (op.fill) {
          ctx.fillStyle = op.color;
          ctx.fill();
        } else {
          ctx.strokeStyle = op.color;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (op.kind === "line") {
        ctx.beginPath();
        ctx.moveTo(op.x1, op.y1);
        ctx.lineTo(op.x2, op.y2);
        ctx.strokeStyle = op.color;
        ctx.lineWidth = Math.max(1, op.width);
        ctx.lineCap = "round";
        ctx.stroke();
      } else if (op.kind === "text") {
        ctx.fillStyle = op.color;
        ctx.font = `600 ${Math.max(8, op.size)}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillText(op.text, op.x, op.y);
      } else if (op.kind === "sprite") {
        ctx.save();
        const cx = op.x + op.w / 2;
        const cy = op.y + op.h / 2;
        ctx.translate(cx, cy);
        if (op.rotation !== 0) {
          ctx.rotate((op.rotation * Math.PI) / 180);
        }
        if (op.flipX) {
          ctx.scale(-1, 1);
        }
        if (op.alpha !== undefined) {
          ctx.globalAlpha = Math.max(0, Math.min(1, op.alpha));
        }
        if (isImageUrlOrData(op.src)) {
          let img = spriteCacheRef.current.get(op.src);
          if (!img) {
            img = new Image();
            img.onload = () => setSpriteLoadTick((t) => t + 1);
            img.src = op.src;
            spriteCacheRef.current.set(op.src, img);
          }
          if (img.complete && img.naturalWidth > 0) {
            let sx = op.sx ?? 0;
            let sy = op.sy ?? 0;
            let sw = op.sw ?? img.naturalWidth;
            let sh = op.sh ?? img.naturalHeight;
            if (op.sw === undefined && (op.cols || op.rows || op.frame !== undefined)) {
              const cols = Math.max(1, op.cols ?? 1);
              const rows = Math.max(1, op.rows ?? 1);
              const total = cols * rows;
              const fIdx = (((op.frame ?? 0) % total) + total) % total;
              sw = img.naturalWidth / cols;
              sh = img.naturalHeight / rows;
              sx = (fIdx % cols) * sw;
              sy = Math.floor(fIdx / cols) * sh;
            }
            if (op.tint) {
              try {
                if (!tintCanvasRef.current) {
                  tintCanvasRef.current = document.createElement("canvas");
                }
                const tc = tintCanvasRef.current;
                const tw = Math.max(1, Math.round(op.w));
                const th = Math.max(1, Math.round(op.h));
                if (tc.width !== tw || tc.height !== th) {
                  tc.width = tw;
                  tc.height = th;
                }
                const octx = tc.getContext("2d");
                if (octx) {
                  octx.globalCompositeOperation = "source-over";
                  octx.globalAlpha = 1;
                  octx.clearRect(0, 0, tw, th);
                  octx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
                  octx.globalCompositeOperation = "source-atop";
                  octx.globalAlpha = 0.55;
                  octx.fillStyle = op.tint;
                  octx.fillRect(0, 0, tw, th);
                  octx.globalAlpha = 1;
                  octx.globalCompositeOperation = "source-over";
                  ctx.drawImage(tc, -op.w / 2, -op.h / 2, op.w, op.h);
                } else {
                  ctx.drawImage(img, sx, sy, sw, sh, -op.w / 2, -op.h / 2, op.w, op.h);
                }
              } catch {
                ctx.drawImage(img, sx, sy, sw, sh, -op.w / 2, -op.h / 2, op.w, op.h);
              }
            } else {
              ctx.drawImage(img, sx, sy, sw, sh, -op.w / 2, -op.h / 2, op.w, op.h);
            }
          } else {
            ctx.fillStyle = op.tint || "#38bdf8";
            ctx.fillRect(-op.w / 2, -op.h / 2, op.w, op.h);
          }
        } else {
          if (op.tint) {
            ctx.fillStyle = op.tint;
            ctx.fillRect(-op.w / 2, -op.h / 2, op.w, op.h);
          }
          ctx.font = `${Math.max(12, Math.round(Math.min(op.w, op.h) * 0.85))}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#ffffff";
          ctx.fillText(op.src || "★", 0, 1);
        }
        ctx.restore();
      }
    }
  }, [canvasScene, spriteLoadTick]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasScene) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: Math.round(((e.clientX - rect.left) / rect.width) * canvasScene.width),
      y: Math.round(((e.clientY - rect.top) / rect.height) * canvasScene.height),
    };
  };

  const hasContent =
    canvasScene !== null ||
    charts.length > 0 ||
    notifications.length > 0;

  if (!hasContent) return null;

  return (
    <div className="space-y-3 mb-3">
      {/* Notification & Reminder Banner Stack */}
      {notifications.length > 0 && (
        <div
          className="space-y-1.5"
          role="region"
          aria-label={labels.notificationsLabel}
        >
          {notifications.map((n) => {
            const toneClass =
              n.kind === "success"
                ? "border-emerald-500/40 bg-emerald-950/35 text-emerald-100"
                : n.kind === "warning"
                  ? "border-amber-500/40 bg-amber-950/35 text-amber-100"
                  : n.kind === "error"
                    ? "border-red-500/40 bg-red-950/35 text-red-100"
                    : "border-sky-500/40 bg-sky-950/35 text-sky-100";
            return (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${toneClass}`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  {n.kind === "success" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : n.kind === "warning" || n.kind === "error" ? (
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
                  ) : n.delayMs > 0 ? (
                    <Bell className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-400" aria-hidden="true" />
                  ) : (
                    <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-400" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    {n.title && <div className="font-semibold truncate">{n.title}</div>}
                    <div className="opacity-90 break-words">{n.message}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDismissNotification(n.id)}
                  aria-label={labels.dismissToast}
                  className="p-0.5 rounded hover:bg-white/10 shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Canvas 2D Game & Sprite Stage */}
      {canvasScene && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-sans font-semibold text-[var(--text-primary)] whitespace-nowrap">
                {labels.canvasTitle}
              </span>
              {(isAnimating || isAnimPaused) && (
                <span
                  data-testid="stage-status"
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 border text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap shrink-0 rounded ${
                    isAnimPaused
                      ? "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--accent-text)]"
                      : "border-emerald-500/40 bg-emerald-950/35 text-[var(--text-status-ok)]"
                  }`}
                >
                  {isAnimPaused ? labels.stagePaused : labels.stageRunning}
                </span>
              )}
              <span className="hidden sm:inline whitespace-nowrap">
                {canvasScene.width}×{canvasScene.height}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="whitespace-nowrap" data-testid="stage-telemetry">
                X {pointerHud.x} Y {pointerHud.y} dX {pointerHud.dx} dY {pointerHud.dy}
                {pointerHud.dragging ? " drag" : ""}
              </span>
              {(isAnimating || isAnimPaused || animFrameCount > 0) && (
                <span className="whitespace-nowrap text-[var(--text-secondary)]">
                  · Frame {animFrameCount} · dt {animLastDtMs.toFixed(1)}ms
                </span>
              )}

              {(onToggleAnimPause || onStepAnimFrame || onResetStage) && (
                <div className="flex items-center gap-1 ml-1">
                  {(isAnimating || isAnimPaused) && onToggleAnimPause && (
                    <button
                      type="button"
                      data-testid="stage-pause-btn"
                      onClick={onToggleAnimPause}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-sans font-medium rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
                    >
                      {isAnimPaused ? (
                        <Play className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <Pause className="w-3 h-3" aria-hidden="true" />
                      )}
                      {isAnimPaused ? labels.stageResumeBtn : labels.stagePauseBtn}
                    </button>
                  )}

                  {isAnimPaused && onStepAnimFrame && (
                    <button
                      type="button"
                      data-testid="stage-step-btn"
                      onClick={onStepAnimFrame}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-sans font-medium rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <StepForward className="w-3 h-3" aria-hidden="true" />
                      {labels.stageStepFrameBtn}
                    </button>
                  )}

                  {onResetStage && (
                    <button
                      type="button"
                      data-testid="stage-reset-btn"
                      onClick={onResetStage}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-sans font-medium rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      {labels.stageResetBtn}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="p-2.5 flex justify-center bg-[#090d16]">
            <canvas
              ref={canvasRef}
              width={canvasScene.width}
              height={canvasScene.height}
              tabIndex={0}
              data-testid="diwa-canvas"
              className="max-w-full h-auto rounded border border-slate-800 touch-none cursor-crosshair select-none focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              style={{ aspectRatio: `${canvasScene.width} / ${canvasScene.height}` }}
              onPointerEnter={(e) => {
                const pt = toCanvasCoords(e);
                const prev = pointerRef.current;
                pointerRef.current = {
                  ...prev,
                  x: pt.x,
                  y: pt.y,
                  inside: true,
                };
                schedulePointerHudUpdate(pt.x, pt.y, prev.dragging);
              }}
              onPointerLeave={() => {
                const prev = pointerRef.current;
                pointerRef.current = {
                  ...prev,
                  inside: false,
                };
              }}
              onPointerDown={(e) => {
                e.currentTarget.focus();
                e.currentTarget.setPointerCapture(e.pointerId);
                const pt = toCanvasCoords(e);
                const prev = pointerRef.current;
                pointerRef.current = {
                  ...prev,
                  x: pt.x,
                  y: pt.y,
                  down: true,
                  dragging: false,
                  start_x: pt.x,
                  start_y: pt.y,
                  dx: prev.dx + (pt.x - prev.x),
                  dy: prev.dy + (pt.y - prev.y),
                  clicked: true,
                  just_released: false,
                  inside: true,
                };
                schedulePointerHudUpdate(pt.x, pt.y, false);
              }}
              onPointerMove={(e) => {
                const pt = toCanvasCoords(e);
                const prev = pointerRef.current;
                const dragging = prev.down
                  ? prev.dragging || Math.hypot(pt.x - prev.start_x, pt.y - prev.start_y) >= 3
                  : false;
                pointerRef.current = {
                  ...prev,
                  x: pt.x,
                  y: pt.y,
                  dragging,
                  dx: prev.dx + (pt.x - prev.x),
                  dy: prev.dy + (pt.y - prev.y),
                  inside: true,
                };
                schedulePointerHudUpdate(pt.x, pt.y, dragging);
              }}
              onPointerUp={(e) => {
                const pt = toCanvasCoords(e);
                const prev = pointerRef.current;
                pointerRef.current = {
                  ...prev,
                  x: pt.x,
                  y: pt.y,
                  down: false,
                  dragging: false,
                  dx: prev.dx + (pt.x - prev.x),
                  dy: prev.dy + (pt.y - prev.y),
                  just_released: true,
                };
                schedulePointerHudUpdate(pt.x, pt.y, false);
              }}
              onPointerCancel={() => {
                const prev = pointerRef.current;
                pointerRef.current = {
                  ...prev,
                  down: false,
                  dragging: false,
                  dx: 0,
                  dy: 0,
                  just_released: true,
                };
                schedulePointerHudUpdate(prev.x, prev.y, false);
              }}
              onWheel={(e) => {
                const prev = pointerRef.current;
                pointerRef.current = {
                  ...prev,
                  wheel: prev.wheel + Math.sign(e.deltaY),
                };
              }}
            />
          </div>
        </div>
      )}

      {/* Charts */}
      {charts.length > 0 && (
        <div className="space-y-2.5">
          {charts.map((chart) => (
            <DiwaChartCard key={chart.id} chart={chart} />
          ))}
        </div>
      )}
    </div>
  );
}
