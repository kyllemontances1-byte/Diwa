import { AlertTriangle, ChevronDown, ChevronUp, Sparkles, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { buildCommandCatalog } from "../compiler/commandCatalog";
import { buildDiwaErrorSuggestion, type ErrorFixSuggestion } from "../compiler/errorSuggestions";
import { BUILTIN_ALIASES, POLYGLOT_KEYWORDS, tokenizeDiwa } from "../compiler/lexer";
import type { CompileError, TokenType } from "../compiler/types";
import { getAppCopy } from "../i18n/translations";
import type { AppLanguage, EditorFontSize } from "../settings/preferences";
import {
  findSearchMatches,
  replaceAllSearchMatches,
  replaceSearchMatch,
  type SearchMatch,
  toggleCommentLines,
} from "./editorActions";
import {
  BLOCK_KEYWORD_TYPES,
  DEDENT_KEYWORD_TYPES,
  computeBackspaceEdit,
  computeEnterEdit,
  computeTabEdit,
} from "./editorIndent";
import {
  canRedo,
  canUndo,
  classifyInputChange,
  createHistoryState,
  type EditorHistoryState,
  pushHistorySnapshot,
  redoHistory,
  undoHistory,
} from "./editorHistory";

interface DiwaCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  errorLines?: number[];
  errors?: CompileError[];
  warnings?: CompileError[];
  breakpoints?: ReadonlySet<number>;
  onToggleBreakpoint?: (line: number) => void;
  onApplyQuickFix?: (fix: ErrorFixSuggestion) => void;
  userFunctions?: { name: string; params: string[] }[];
  activeDebugLine?: number | null;
  focusLineRequest?: { line: number; seq: number } | null;
  commentTriggerSeq?: number;
  indentTriggerSeq?: number;
  outdentTriggerSeq?: number;
  documentKey?: string | number;
  undoTriggerSeq?: number;
  redoTriggerSeq?: number;
  onHistoryChange?: (status: { canUndo: boolean; canRedo: boolean }) => void;
  findOpen?: boolean;
  onFindOpenChange?: (open: boolean) => void;
  onRunShortcut?: () => void;
  fontSize?: EditorFontSize;
  appLanguage?: AppLanguage;
}

interface HighlightSpan {
  text: string;
  cls: string;
  matchCls?: string;
  diagCls?: string;
}

interface DiagnosticRange {
  start: number;
  end: number;
  severity: "error" | "warning";
}

interface CallSignatureEntry {
  name: string;
  params: string[];
  signature: string;
  descriptions: Record<AppLanguage, string>;
}

const CALL_SIGNATURES_MAP: Map<string, CallSignatureEntry> = (() => {
  const map = new Map<string, CallSignatureEntry>();
  const catalog = buildCommandCatalog();
  for (const item of catalog) {
    if (item.kind !== "builtin") continue;
    const primarySig = item.signature.split("/")[0]?.trim() || item.signature;
    const parenMatch = primarySig.match(/([A-Za-z_\p{L}][\w\p{L}]*)\s*\(([^)]*)\)/u);
    let params: string[] = [];
    if (parenMatch) {
      params = parenMatch[2]
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
    } else {
      const spaceIdx = primarySig.indexOf(" ");
      if (spaceIdx > 0) {
        params = primarySig
          .slice(spaceIdx + 1)
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean);
      }
    }
    const entry: CallSignatureEntry = {
      name: item.canonical,
      params,
      signature: primarySig,
      descriptions: item.descriptions,
    };
    map.set(item.canonical.toLowerCase(), entry);
    for (const v of item.variants) {
      map.set(v.word.toLowerCase(), {
        ...entry,
        name: v.word,
      });
    }
  }
  return map;
})();

interface SuggestionItem {
  label: string;
  kind: string;
  insertText: string;
}

const ALL_SUGGESTIONS: SuggestionItem[] = (() => {
  const list: SuggestionItem[] = [];
  const seen = new Set<string>();

  for (const [kw, entry] of Object.entries(POLYGLOT_KEYWORDS)) {
    if (seen.has(kw)) continue;
    seen.add(kw);
    list.push({ label: kw, kind: `${entry.lang} · ${entry.type.toLowerCase()}`, insertText: kw });
  }
  for (const [fn, entry] of Object.entries(BUILTIN_ALIASES)) {
    if (seen.has(fn)) continue;
    seen.add(fn);
    list.push({
      label: fn,
      kind: `${entry.lang} · ${entry.canonical}`,
      insertText: `${fn} `,
    });
  }
  return list;
})();

function findClosingInterpolationBrace(source: string, openIdx: number): number {
  let p = openIdx + 1;
  let depth = 1;
  while (p < source.length && depth > 0) {
    const c = source[p];
    if (c === "\\") {
      p += 2;
      continue;
    }
    if (c === '"' || c === "'") {
      const q = c;
      const triple = source[p + 1] === q && source[p + 2] === q;
      p += triple ? 3 : 1;
      while (p < source.length) {
        if (source[p] === "\\") {
          p += 2;
          continue;
        }
        if (triple) {
          if (source[p] === q && source[p + 1] === q && source[p + 2] === q) {
            p += 3;
            break;
          }
        } else if (source[p] === q) {
          p += 1;
          break;
        }
        p++;
      }
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return p;
    }
    p++;
  }
  return -1;
}

function highlightSource(
  source: string,
  customKeywords: Set<string>,
  customBuiltins: Set<string>
): HighlightSpan[] {
  const spans: HighlightSpan[] = [];
  let i = 0;

  while (i < source.length) {
    const ch = source[i];

    // Comments (-- or // or #)
    if ((ch === "-" && source[i + 1] === "-") || (ch === "/" && source[i + 1] === "/") || ch === "#") {
      let end = i;
      while (end < source.length && source[end] !== "\n") end++;
      spans.push({ text: source.slice(i, end), cls: "text-[var(--syn-comment)] italic" });
      i = end;
      continue;
    }

    // Strings ("...", '...', """...""", '''...''') with multi-line & {expr} interpolation
    if (ch === '"' || ch === "'") {
      const q = ch;
      const isTriple = source[i + 1] === q && source[i + 2] === q;
      let segStart = i;
      i += isTriple ? 3 : 1;

      while (i < source.length) {
        if (isTriple) {
          if (source[i] === q && source[i + 1] === q && source[i + 2] === q) {
            i += 3;
            break;
          }
        } else if (source[i] === q) {
          i += 1;
          break;
        }

        if (source[i] === "\\" && i + 1 < source.length) {
          i += 2;
          continue;
        }

        if (source[i] === "{") {
          const closeIdx = findClosingInterpolationBrace(source, i);
          if (closeIdx !== -1) {
            const inner = source.slice(i + 1, closeIdx);
            if (inner.trim().length > 0) {
              if (i > segStart) {
                spans.push({ text: source.slice(segStart, i), cls: "text-[var(--syn-string)]" });
              }
              spans.push({ text: "{", cls: "text-[var(--syn-custom)] font-medium" });
              spans.push(...highlightSource(inner, customKeywords, customBuiltins));
              spans.push({ text: "}", cls: "text-[var(--syn-custom)] font-medium" });
              i = closeIdx + 1;
              segStart = i;
              continue;
            }
            i = closeIdx + 1;
            continue;
          }
        }

        i++;
      }

      if (i > segStart) {
        spans.push({ text: source.slice(segStart, i), cls: "text-[var(--syn-string)]" });
      }
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let end = i + 1;
      while (end < source.length && /[0-9.dD]/.test(source[end])) end++;
      spans.push({ text: source.slice(i, end), cls: "text-[var(--syn-number)]" });
      i = end;
      continue;
    }

    // Identifiers & polyglot keywords
    if (/[\p{L}_]/u.test(ch)) {
      let end = i + 1;
      while (end < source.length && /[\p{L}\p{N}_]/u.test(source[end])) end++;
      const word = source.slice(i, end);
      const lower = word.toLowerCase();
      const kw = POLYGLOT_KEYWORDS[lower] ?? POLYGLOT_KEYWORDS[word];
      const alias = BUILTIN_ALIASES[lower] ?? BUILTIN_ALIASES[word];

      let cls = "text-[var(--text-primary)]";
      if (kw) {
        cls =
          kw.type === "BOOL"
            ? "text-[var(--syn-bool)] font-medium"
            : kw.type === "TYPE_HINT"
              ? "text-[var(--syn-type)] font-medium"
              : "text-[var(--syn-keyword)] font-medium";
      } else if (customKeywords.has(lower)) {
        cls = "text-[var(--syn-custom)] font-medium";
      } else if (alias || customBuiltins.has(lower)) {
        cls = "text-[var(--syn-builtin)]";
      } else if (word === "Console" || word === "CLI") {
        cls = "text-[var(--syn-custom)] font-medium";
      }

      spans.push({ text: word, cls });
      i = end;
      continue;
    }

    // Whitespace or punctuation
    if (/\s/.test(ch)) {
      let end = i + 1;
      while (end < source.length && /\s/.test(source[end])) end++;
      spans.push({ text: source.slice(i, end), cls: "" });
      i = end;
      continue;
    }

    let end = i + 1;
    while (end < source.length && !/[\s\p{L}0-9_"'/#-]/u.test(source[end])) end++;
    spans.push({ text: source.slice(i, end), cls: "text-[var(--syn-punct)]" });
    i = end;
  }

  return spans;
}

function applyMatchHighlights(
  spans: HighlightSpan[],
  matches: SearchMatch[],
  activeIndex: number
): HighlightSpan[] {
  if (matches.length === 0) return spans;
  const out: HighlightSpan[] = [];
  let offset = 0;
  let mIdx = 0;

  for (const span of spans) {
    const spanStart = offset;
    const spanEnd = offset + span.text.length;
    let cursor = spanStart;

    while (mIdx < matches.length && matches[mIdx].end <= spanStart) {
      mIdx++;
    }

    let scanIdx = mIdx;
    while (scanIdx < matches.length && matches[scanIdx].start < spanEnd) {
      const m = matches[scanIdx];
      if (m.start > cursor) {
        out.push({
          text: span.text.slice(cursor - spanStart, m.start - spanStart),
          cls: span.cls,
        });
      }
      const overlapStart = Math.max(cursor, m.start);
      const overlapEnd = Math.min(spanEnd, m.end);
      if (overlapEnd > overlapStart) {
        out.push({
          text: span.text.slice(overlapStart - spanStart, overlapEnd - spanStart),
          cls: span.cls,
          matchCls:
            scanIdx === activeIndex
              ? "bg-[var(--accent-subtle)] ring-1 ring-inset ring-[var(--accent-border)] rounded-[2px]"
              : "bg-[var(--bg-hover)] rounded-[2px]",
        });
      }
      cursor = overlapEnd;
      if (m.end <= spanEnd) {
        scanIdx++;
      } else {
        break;
      }
    }

    if (cursor < spanEnd) {
      out.push({
        text: span.text.slice(cursor - spanStart),
        cls: span.cls,
        diagCls: span.diagCls,
      });
    }

    mIdx = scanIdx;
    offset = spanEnd;
  }

  return out;
}

export function buildDiagnosticRanges(
  source: string,
  errors: CompileError[],
  warnings: CompileError[]
): DiagnosticRange[] {
  const lineStarts: number[] = [0];
  for (let i = 0; i < source.length; i++) {
    if (source[i] === "\n") lineStarts.push(i + 1);
  }
  const lines = source.split("\n");
  const ranges: DiagnosticRange[] = [];

  const pushDiag = (diag: CompileError, severity: "error" | "warning") => {
    const lineIdx = Math.max(0, Math.min(lines.length - 1, diag.line - 1));
    const lineStart = lineStarts[lineIdx] ?? 0;
    const lineText = lines[lineIdx] ?? "";
    if (!lineText.trim()) return;

    const quotedMatch = diag.message.match(/['"]([A-Za-z_\p{L}][\w\p{L}]*)['"]/u);
    let localStart = -1;
    let localEnd = -1;
    if (quotedMatch) {
      const idx = lineText.indexOf(quotedMatch[1]);
      if (idx !== -1) {
        localStart = idx;
        localEnd = idx + quotedMatch[1].length;
      }
    }
    if (localStart === -1) {
      const col = Math.max(0, Math.min(lineText.length - 1, (diag.column || 1) - 1));
      if (/[\p{L}\p{N}_]/u.test(lineText[col] ?? "")) {
        let s = col;
        let e = col + 1;
        while (s > 0 && /[\p{L}\p{N}_]/u.test(lineText[s - 1])) s--;
        while (e < lineText.length && /[\p{L}\p{N}_]/u.test(lineText[e])) e++;
        localStart = s;
        localEnd = e;
      } else {
        const leadingWs = lineText.match(/^\s*/)?.[0].length ?? 0;
        const trailingWs = lineText.match(/\s*$/)?.[0].length ?? 0;
        localStart = leadingWs;
        localEnd = Math.max(leadingWs + 1, lineText.length - trailingWs);
      }
    }
    if (localEnd > localStart) {
      ranges.push({
        start: lineStart + localStart,
        end: lineStart + localEnd,
        severity,
      });
    }
  };

  for (const w of warnings) pushDiag(w, "warning");
  for (const e of errors) pushDiag(e, "error");
  ranges.sort((a, b) => a.start - b.start);

  // Merge overlapping sorted ranges via boundary sweep (errors take precedence)
  if (ranges.length === 0) return [];
  const pointsSet = new Set<number>();
  for (const r of ranges) {
    pointsSet.add(r.start);
    pointsSet.add(r.end);
  }
  const points = Array.from(pointsSet).sort((a, b) => a - b);
  const merged: DiagnosticRange[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const segStart = points[i];
    const segEnd = points[i + 1];
    if (segEnd <= segStart) continue;
    let hasError = false;
    let hasWarning = false;
    for (const r of ranges) {
      if (r.start <= segStart && r.end >= segEnd) {
        if (r.severity === "error") {
          hasError = true;
          break;
        }
        hasWarning = true;
      }
    }
    const severity: "error" | "warning" | null = hasError ? "error" : hasWarning ? "warning" : null;
    if (!severity) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.end === segStart && prev.severity === severity) {
      prev.end = segEnd;
    } else {
      merged.push({ start: segStart, end: segEnd, severity });
    }
  }
  return merged;
}

function applyDiagnosticUnderlines(
  spans: HighlightSpan[],
  ranges: DiagnosticRange[]
): HighlightSpan[] {
  if (ranges.length === 0) return spans;
  const out: HighlightSpan[] = [];
  let offset = 0;
  let dIdx = 0;

  for (const span of spans) {
    const spanStart = offset;
    const spanEnd = offset + span.text.length;
    let cursor = spanStart;

    while (dIdx < ranges.length && ranges[dIdx].end <= spanStart) dIdx++;

    let scanIdx = dIdx;
    while (scanIdx < ranges.length && ranges[scanIdx].start < spanEnd) {
      const r = ranges[scanIdx];
      if (r.start > cursor) {
        out.push({
          text: span.text.slice(cursor - spanStart, r.start - spanStart),
          cls: span.cls,
          matchCls: span.matchCls,
        });
      }
      const overlapStart = Math.max(cursor, r.start);
      const overlapEnd = Math.min(spanEnd, r.end);
      if (overlapEnd > overlapStart) {
        out.push({
          text: span.text.slice(overlapStart - spanStart, overlapEnd - spanStart),
          cls: span.cls,
          matchCls: span.matchCls,
          diagCls:
            r.severity === "error"
              ? "underline decoration-wavy decoration-red-500 underline-offset-2"
              : "underline decoration-wavy decoration-amber-400 underline-offset-2",
        });
      }
      cursor = overlapEnd;
      if (r.end <= spanEnd) scanIdx++;
      else break;
    }

    if (cursor < spanEnd) {
      out.push({
        text: span.text.slice(cursor - spanStart),
        cls: span.cls,
        matchCls: span.matchCls,
      });
    }

    dIdx = scanIdx;
    offset = spanEnd;
  }

  return out;
}

function detectCallSignatureContext(
  source: string,
  caretPos: number
): { callee: string; activeArgIndex: number } | null {
  const lineStart = source.lastIndexOf("\n", Math.max(0, caretPos - 1)) + 1;
  const before = source.slice(lineStart, caretPos);
  let depth = 0;
  let commasAtDepth0 = 0;
  let openIdx = -1;
  let inString: string | null = null;

  for (let i = before.length - 1; i >= 0; i--) {
    const ch = before[i];
    if (ch === '"' || ch === "'") {
      if (inString === ch && before[i - 1] !== "\\") inString = null;
      else if (!inString) inString = ch;
      continue;
    }
    if (inString) continue;
    if (ch === ")") {
      depth++;
    } else if (ch === "(") {
      if (depth === 0) {
        openIdx = i;
        break;
      }
      depth--;
    } else if (ch === "," && depth === 0) {
      commasAtDepth0++;
    }
  }

  if (openIdx <= 0) return null;
  const prefix = before.slice(0, openIdx).trimEnd();
  const match = prefix.match(/([A-Za-z_\p{L}][\w\p{L}]*)$/u);
  if (!match) return null;
  return { callee: match[1], activeArgIndex: commasAtDepth0 };
}

export function DiwaCodeEditor({
  value,
  onChange,
  errorLines = [],
  errors = [],
  warnings = [],
  breakpoints,
  onToggleBreakpoint,
  onApplyQuickFix,
  userFunctions = [],
  activeDebugLine = null,
  focusLineRequest = null,
  commentTriggerSeq = 0,
  indentTriggerSeq = 0,
  outdentTriggerSeq = 0,
  documentKey = 0,
  undoTriggerSeq = 0,
  redoTriggerSeq = 0,
  onHistoryChange,
  findOpen: controlledFindOpen,
  onFindOpenChange,
  onRunShortcut,
  fontSize = "compact",
  appLanguage = "en",
}: DiwaCodeEditorProps) {
  const copy = useMemo(() => getAppCopy(appLanguage), [appLanguage]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const bgLayerRef = useRef<HTMLDivElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const pendingCaretRef = useRef<{
    start: number;
    end: number;
    ensureCaret: boolean;
    focus?: boolean;
  } | null>(null);
  const historyRef = useRef<EditorHistoryState>(createHistoryState(value));
  const lastDocumentKeyRef = useRef(documentKey);
  const lastInputTypeRef = useRef<string | undefined>(undefined);
  const onHistoryChangeRef = useRef(onHistoryChange);
  onHistoryChangeRef.current = onHistoryChange;

  const [cursorWord, setCursorWord] = useState<{ prefix: string; start: number; end: number } | null>(null);
  const [cursorLine, setCursorLine] = useState<number>(1);
  const [hoveredDiagLine, setHoveredDiagLine] = useState<number | null>(null);
  const [callContext, setCallContext] = useState<{ callee: string; activeArgIndex: number } | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [internalFindOpen, setInternalFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const isFindOpen = controlledFindOpen !== undefined ? controlledFindOpen : internalFindOpen;
  const setFindOpen = (open: boolean) => {
    if (controlledFindOpen === undefined) setInternalFindOpen(open);
    onFindOpenChange?.(open);
  };

  const errorLineSet = useMemo(() => {
    const set = new Set(errorLines);
    for (const e of errors) set.add(e.line);
    return set;
  }, [errorLines, errors]);
  const warningLineSet = useMemo(() => new Set(warnings.map((w) => w.line)), [warnings]);

  const searchMatches = useMemo(
    () => (isFindOpen && findQuery ? findSearchMatches(value, findQuery, caseSensitive) : []),
    [isFindOpen, findQuery, value, caseSensitive]
  );

  useEffect(() => {
    if (searchMatches.length === 0) {
      setActiveMatchIdx(0);
    } else if (activeMatchIdx >= searchMatches.length) {
      setActiveMatchIdx(0);
    }
  }, [searchMatches.length, activeMatchIdx]);

  useEffect(() => {
    if (isFindOpen) {
      requestAnimationFrame(() => {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      });
    }
  }, [isFindOpen]);

  const scrollLineIntoView = (lineNum: number, focusAndSelectLine = false, selectRange?: [number, number]) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const lines = value.split("\n");
    const targetLine = Math.max(1, Math.min(lineNum, lines.length));
    const rowPx = fontSize === "comfortable" ? 28 : 24;
    const targetScrollTop = Math.max(0, (targetLine - 1) * rowPx - ta.clientHeight / 3);

    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      if (focusAndSelectLine) {
        let startOffset = 0;
        for (let i = 0; i < targetLine - 1; i++) {
          startOffset += lines[i].length + 1;
        }
        const endOffset = startOffset + (lines[targetLine - 1]?.length ?? 0);
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(startOffset, endOffset);
      } else if (selectRange) {
        textareaRef.current.setSelectionRange(selectRange[0], selectRange[1]);
      }
      textareaRef.current.scrollTop = targetScrollTop;
      if (preRef.current) preRef.current.scrollTop = targetScrollTop;
      if (bgLayerRef.current) bgLayerRef.current.scrollTop = targetScrollTop;
      if (gutterRef.current) gutterRef.current.scrollTop = targetScrollTop;
    });
  };

  useEffect(() => {
    if (!focusLineRequest) return;
    scrollLineIntoView(focusLineRequest.line, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusLineRequest?.seq, focusLineRequest?.line, fontSize]);

  useEffect(() => {
    if (activeDebugLine && activeDebugLine > 0) {
      scrollLineIntoView(activeDebugLine, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDebugLine, fontSize]);

  const ensureCaretVisible = (
    ta: HTMLTextAreaElement,
    text: string,
    caretPos: number
  ) => {
    const beforeCaret = text.slice(0, caretPos);
    const lastNl = beforeCaret.lastIndexOf("\n");
    const lineIdx = beforeCaret.split("\n").length - 1;
    const col = lastNl === -1 ? caretPos : caretPos - lastNl - 1;

    const cs = window.getComputedStyle(ta);
    const padTop = parseFloat(cs.paddingTop) || 16;
    const padBottom = parseFloat(cs.paddingBottom) || 16;
    const padLeft = parseFloat(cs.paddingLeft) || 16;
    const parsedLh = parseFloat(cs.lineHeight);
    const rowPx =
      Number.isFinite(parsedLh) && parsedLh > 0
        ? parsedLh
        : fontSize === "comfortable"
          ? 28
          : 24;

    const lineTop = padTop + lineIdx * rowPx;
    const lineBottom = lineTop + rowPx;

    if (lineBottom + padBottom > ta.scrollTop + ta.clientHeight) {
      ta.scrollTop = Math.max(0, lineBottom + padBottom - ta.clientHeight);
    } else if (lineTop < ta.scrollTop) {
      ta.scrollTop = Math.max(0, lineTop - padTop);
    }

    const approxCharW = fontSize === "comfortable" ? 8.4 : 7.2;
    const caretX = padLeft + col * approxCharW;
    if (caretX + 24 > ta.scrollLeft + ta.clientWidth) {
      ta.scrollLeft = Math.max(0, caretX + 24 - ta.clientWidth);
    } else if (caretX - 16 < ta.scrollLeft) {
      ta.scrollLeft =
        col === 0 || caretX + 24 <= ta.clientWidth
          ? 0
          : Math.max(0, caretX - padLeft - 16);
    }
  };

  useLayoutEffect(() => {
    const pending = pendingCaretRef.current;
    const ta = textareaRef.current;
    if (!pending || !ta) return;
    pendingCaretRef.current = null;
    if (pending.focus) ta.focus();
    ta.setSelectionRange(pending.start, pending.end);
    if (pending.ensureCaret) {
      ensureCaretVisible(ta, value, pending.end);
    }
    syncScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, fontSize]);

  const notifyHistory = (nextState: EditorHistoryState) => {
    onHistoryChangeRef.current?.({
      canUndo: canUndo(nextState),
      canRedo: canRedo(nextState),
    });
  };

  useEffect(() => {
    notifyHistory(historyRef.current);
  }, []);

  useEffect(() => {
    if (documentKey !== lastDocumentKeyRef.current) {
      lastDocumentKeyRef.current = documentKey;
      const nextHistory = createHistoryState(value);
      historyRef.current = nextHistory;
      lastInputTypeRef.current = undefined;
      notifyHistory(nextHistory);
      return;
    }

    if (value !== historyRef.current.present.value) {
      const ta = textareaRef.current;
      const selectionStart = ta ? Math.min(ta.selectionStart, value.length) : value.length;
      const selectionEnd = ta ? Math.min(ta.selectionEnd, value.length) : value.length;
      const nextHistory = pushHistorySnapshot(
        historyRef.current,
        { value, selectionStart, selectionEnd },
        "discrete"
      );
      historyRef.current = nextHistory;
      notifyHistory(nextHistory);
    }
  }, [value, documentKey]);

  const pushDiscreteSnapshot = (
    nextValue: string,
    nextStart: number,
    nextEnd: number,
    prevStart?: number,
    prevEnd?: number
  ) => {
    const baseState =
      prevStart !== undefined &&
      prevEnd !== undefined &&
      historyRef.current.present.value === value
        ? {
            ...historyRef.current,
            present: { value, selectionStart: prevStart, selectionEnd: prevEnd },
          }
        : historyRef.current;
    const nextHistory = pushHistorySnapshot(
      baseState,
      { value: nextValue, selectionStart: nextStart, selectionEnd: nextEnd },
      "discrete"
    );
    historyRef.current = nextHistory;
    notifyHistory(nextHistory);
  };

  const performUndo = () => {
    const current = historyRef.current;
    const next = undoHistory(current);
    if (next === current) return;
    historyRef.current = next;
    lastInputTypeRef.current = undefined;
    notifyHistory(next);
    setCursorWord(null);
    if (next.present.value === value) {
      requestAnimationFrame(() => {
        const ta = textareaRef.current;
        if (ta) {
          ta.focus();
          ta.setSelectionRange(next.present.selectionStart, next.present.selectionEnd);
          ensureCaretVisible(ta, value, next.present.selectionEnd);
          syncScroll();
        }
      });
      return;
    }
    pendingCaretRef.current = {
      start: next.present.selectionStart,
      end: next.present.selectionEnd,
      ensureCaret: true,
      focus: true,
    };
    onChange(next.present.value);
  };

  const performRedo = () => {
    const current = historyRef.current;
    const next = redoHistory(current);
    if (next === current) return;
    historyRef.current = next;
    lastInputTypeRef.current = undefined;
    notifyHistory(next);
    setCursorWord(null);
    if (next.present.value === value) {
      requestAnimationFrame(() => {
        const ta = textareaRef.current;
        if (ta) {
          ta.focus();
          ta.setSelectionRange(next.present.selectionStart, next.present.selectionEnd);
          ensureCaretVisible(ta, value, next.present.selectionEnd);
          syncScroll();
        }
      });
      return;
    }
    pendingCaretRef.current = {
      start: next.present.selectionStart,
      end: next.present.selectionEnd,
      ensureCaret: true,
      focus: true,
    };
    onChange(next.present.value);
  };

  const lastUndoTriggerRef = useRef(undoTriggerSeq);
  useEffect(() => {
    if (undoTriggerSeq !== lastUndoTriggerRef.current) {
      lastUndoTriggerRef.current = undoTriggerSeq;
      performUndo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [undoTriggerSeq]);

  const lastRedoTriggerRef = useRef(redoTriggerSeq);
  useEffect(() => {
    if (redoTriggerSeq !== lastRedoTriggerRef.current) {
      lastRedoTriggerRef.current = redoTriggerSeq;
      performRedo();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [redoTriggerSeq]);

  const applyToggleComment = () => {
    const ta = textareaRef.current;
    const start = ta ? ta.selectionStart : 0;
    const end = ta ? ta.selectionEnd : 0;
    const res = toggleCommentLines(value, start, end);
    setCursorWord(null);
    if (res.nextValue === value) {
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(res.nextSelectionStart, res.nextSelectionEnd);
          ensureCaretVisible(textareaRef.current, value, res.nextSelectionEnd);
          syncScroll();
        }
      });
      return;
    }
    pushDiscreteSnapshot(
      res.nextValue,
      res.nextSelectionStart,
      res.nextSelectionEnd,
      start,
      end
    );
    pendingCaretRef.current = {
      start: res.nextSelectionStart,
      end: res.nextSelectionEnd,
      ensureCaret: true,
      focus: true,
    };
    onChange(res.nextValue);
  };

  const lastCommentTriggerRef = useRef(commentTriggerSeq);
  useEffect(() => {
    if (commentTriggerSeq !== lastCommentTriggerRef.current) {
      lastCommentTriggerRef.current = commentTriggerSeq;
      applyToggleComment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commentTriggerSeq]);

  const applyTabEdit = (shiftKey: boolean) => {
    const ta = textareaRef.current;
    const start = ta ? ta.selectionStart : value.length;
    const end = ta ? ta.selectionEnd : value.length;
    const res = computeTabEdit(value, start, end, shiftKey);
    setCursorWord(null);
    if (res.nextValue === value) {
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(res.nextSelectionStart, res.nextSelectionEnd);
          ensureCaretVisible(textareaRef.current, value, res.nextSelectionEnd);
          syncScroll();
        }
      });
      return;
    }
    pushDiscreteSnapshot(
      res.nextValue,
      res.nextSelectionStart,
      res.nextSelectionEnd,
      start,
      end
    );
    pendingCaretRef.current = {
      start: res.nextSelectionStart,
      end: res.nextSelectionEnd,
      ensureCaret: true,
      focus: true,
    };
    onChange(res.nextValue);
  };

  const lastIndentTriggerRef = useRef(indentTriggerSeq);
  useEffect(() => {
    if (indentTriggerSeq !== lastIndentTriggerRef.current) {
      lastIndentTriggerRef.current = indentTriggerSeq;
      applyTabEdit(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indentTriggerSeq]);

  const lastOutdentTriggerRef = useRef(outdentTriggerSeq);
  useEffect(() => {
    if (outdentTriggerSeq !== lastOutdentTriggerRef.current) {
      lastOutdentTriggerRef.current = outdentTriggerSeq;
      applyTabEdit(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outdentTriggerSeq]);

  const { customAliases } = useMemo(() => tokenizeDiwa(value), [value]);

  const {
    customKeywordSet,
    customBuiltinSet,
    customBlockKeywordSet,
    customDedentKeywordSet,
    customSuggestions,
  } = useMemo(() => {
    const kwSet = new Set<string>();
    const biSet = new Set<string>();
    const blockKwSet = new Set<string>();
    const dedentKwSet = new Set<string>();
    const suggs: SuggestionItem[] = [];
    const seen = new Set<string>();

    for (const item of customAliases) {
      const lower = item.alias.toLowerCase();
      if (item.resolvedKind === "keyword") {
        kwSet.add(lower);
        const targetType = item.resolvedTo as TokenType;
        if (BLOCK_KEYWORD_TYPES.has(targetType)) blockKwSet.add(lower);
        if (DEDENT_KEYWORD_TYPES.has(targetType)) dedentKwSet.add(lower);
      } else if (item.resolvedKind === "builtin") {
        biSet.add(lower);
      }
      if (!seen.has(lower)) {
        seen.add(lower);
        suggs.push({
          label: item.alias,
          kind: `Custom · ${item.target}`,
          insertText: item.resolvedKind === "builtin" ? `${item.alias} ` : item.alias,
        });
      }
    }
    return {
      customKeywordSet: kwSet,
      customBuiltinSet: biSet,
      customBlockKeywordSet: blockKwSet,
      customDedentKeywordSet: dedentKwSet,
      customSuggestions: suggs,
    };
  }, [customAliases]);

  const baseHighlighted = useMemo(
    () => highlightSource(value, customKeywordSet, customBuiltinSet),
    [value, customKeywordSet, customBuiltinSet]
  );

  const diagnosticRanges = useMemo(
    () => buildDiagnosticRanges(value, errors, warnings),
    [value, errors, warnings]
  );

  const matchHighlighted = useMemo(
    () => applyMatchHighlights(baseHighlighted, searchMatches, activeMatchIdx),
    [baseHighlighted, searchMatches, activeMatchIdx]
  );

  const highlighted = useMemo(
    () => applyDiagnosticUnderlines(matchHighlighted, diagnosticRanges),
    [matchHighlighted, diagnosticRanges]
  );

  const lineCount = useMemo(() => value.split("\n").length, [value]);

  const activeDiagnostic = useMemo(() => {
    const targetLine = hoveredDiagLine ?? cursorLine;
    const err = errors.find((e) => e.line === targetLine);
    if (err) {
      return {
        severity: "error" as const,
        diag: err,
        hint: buildDiwaErrorSuggestion(err, value, appLanguage),
      };
    }
    const warn = warnings.find((w) => w.line === targetLine);
    if (warn) {
      return {
        severity: "warning" as const,
        diag: warn,
        hint: buildDiwaErrorSuggestion(warn, value, appLanguage),
      };
    }
    return null;
  }, [hoveredDiagLine, cursorLine, errors, warnings, value, appLanguage]);

  const activeSignature = useMemo(() => {
    if (!callContext) return null;
    const q = callContext.callee.toLowerCase();
    const userFn = userFunctions.find((f) => f.name.toLowerCase() === q);
    if (userFn) {
      return {
        name: userFn.name,
        params: userFn.params,
        signature: `${userFn.name}(${userFn.params.join(", ")})`,
        description: "",
        activeArgIndex: callContext.activeArgIndex,
      };
    }
    const cat = CALL_SIGNATURES_MAP.get(q);
    if (!cat) return null;
    return {
      name: cat.name,
      params: cat.params,
      signature: cat.signature,
      description: cat.descriptions[appLanguage] ?? cat.descriptions.en,
      activeArgIndex: callContext.activeArgIndex,
    };
  }, [callContext, userFunctions, appLanguage]);

  const suggestions = useMemo(() => {
    if (!cursorWord || cursorWord.prefix.length < 2) return [];
    const q = cursorWord.prefix.toLowerCase();
    const combined = [...customSuggestions, ...ALL_SUGGESTIONS];
    const seen = new Set<string>();
    return combined
      .filter((s) => {
        const l = s.label.toLowerCase();
        if (seen.has(l)) return false;
        seen.add(l);
        return l.startsWith(q) && l !== q;
      })
      .slice(0, 7);
  }, [cursorWord, customSuggestions]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (bgLayerRef.current) {
      bgLayerRef.current.scrollTop = ta.scrollTop;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursorWord = (text: string, pos: number) => {
    const lineNum = text.slice(0, pos).split("\n").length;
    setCursorLine(lineNum);
    setCallContext(detectCallSignatureContext(text, pos));

    let start = pos;
    while (start > 0 && /[\p{L}\p{N}_]/u.test(text[start - 1])) start--;
    const prefix = text.slice(start, pos);
    if (prefix.length >= 2 && /^[\p{L}_]/u.test(prefix)) {
      setCursorWord({ prefix, start, end: pos });
      setSelectedIdx(0);
    } else {
      setCursorWord(null);
    }
  };

  const applySuggestion = (item: SuggestionItem) => {
    if (!cursorWord || !textareaRef.current) return;
    const ta = textareaRef.current;
    const before = value.slice(0, cursorWord.start);
    const after = value.slice(cursorWord.end);
    const next = before + item.insertText + after;
    const nextPos = cursorWord.start + item.insertText.length;
    setCursorWord(null);
    pushDiscreteSnapshot(next, nextPos, nextPos, ta.selectionStart, ta.selectionEnd);
    pendingCaretRef.current = {
      start: nextPos,
      end: nextPos,
      ensureCaret: true,
      focus: true,
    };
    onChange(next);
  };

  const jumpToMatch = (nextIdx: number) => {
    if (searchMatches.length === 0) return;
    const wrapped = (nextIdx + searchMatches.length) % searchMatches.length;
    setActiveMatchIdx(wrapped);
    const m = searchMatches[wrapped];
    scrollLineIntoView(m.line, false, [m.start, m.end]);
  };

  const handleReplaceCurrent = () => {
    if (searchMatches.length === 0) return;
    const targetMatch = searchMatches[activeMatchIdx] ?? searchMatches[0];
    const { nextValue, nextCaret } = replaceSearchMatch(value, targetMatch, replaceQuery);
    const ta = textareaRef.current;
    pushDiscreteSnapshot(
      nextValue,
      nextCaret,
      nextCaret,
      ta?.selectionStart,
      ta?.selectionEnd
    );
    pendingCaretRef.current = {
      start: nextCaret,
      end: nextCaret,
      ensureCaret: true,
    };
    onChange(nextValue);
  };

  const handleReplaceAll = () => {
    if (!findQuery) return;
    const { nextValue, count } = replaceAllSearchMatches(value, findQuery, replaceQuery, caseSensitive);
    if (count > 0) {
      const ta = textareaRef.current;
      const nextPos = Math.min(ta?.selectionStart ?? nextValue.length, nextValue.length);
      pushDiscreteSnapshot(
        nextValue,
        nextPos,
        nextPos,
        ta?.selectionStart,
        ta?.selectionEnd
      );
      onChange(nextValue);
      setActiveMatchIdx(0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey) {
      const lowerKey = e.key.toLowerCase();
      if (lowerKey === "z" && !e.shiftKey) {
        e.preventDefault();
        performUndo();
        return;
      }
      if ((lowerKey === "z" && e.shiftKey) || (lowerKey === "y" && !e.shiftKey)) {
        e.preventDefault();
        performRedo();
        return;
      }
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
      e.preventDefault();
      setFindOpen(true);
      requestAnimationFrame(() => {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      });
      return;
    }

    if ((e.metaKey || e.ctrlKey) && (e.key === "/" || e.code === "Slash")) {
      e.preventDefault();
      applyToggleComment();
      return;
    }

    if (suggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => (i + 1) % suggestions.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        applySuggestion(suggestions[selectedIdx] ?? suggestions[0]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setCursorWord(null);
        return;
      }
    }

    const ta = e.currentTarget;
    const applyEdit = (
      nextValue: string,
      nextStart: number,
      nextEnd: number,
      keepCursorWord = false
    ) => {
      if (keepCursorWord) updateCursorWord(nextValue, nextStart);
      else setCursorWord(null);
      if (nextValue === value) {
        requestAnimationFrame(() => {
          if (textareaRef.current) {
            textareaRef.current.setSelectionRange(nextStart, nextEnd);
            ensureCaretVisible(textareaRef.current, value, nextEnd);
            syncScroll();
          }
        });
        return;
      }
      pushDiscreteSnapshot(nextValue, nextStart, nextEnd, ta.selectionStart, ta.selectionEnd);
      pendingCaretRef.current = {
        start: nextStart,
        end: nextEnd,
        ensureCaret: true,
      };
      onChange(nextValue);
    };

    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && onRunShortcut) {
      e.preventDefault();
      onRunShortcut();
      return;
    }

    if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const res = computeEnterEdit(
        value,
        ta.selectionStart,
        ta.selectionEnd,
        customBlockKeywordSet,
        customDedentKeywordSet
      );
      applyEdit(res.nextValue, res.nextSelectionStart, res.nextSelectionEnd);
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const res = computeTabEdit(value, ta.selectionStart, ta.selectionEnd, e.shiftKey);
      applyEdit(res.nextValue, res.nextSelectionStart, res.nextSelectionEnd);
      return;
    }

    if (e.key === "Backspace" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const res = computeBackspaceEdit(value, ta.selectionStart, ta.selectionEnd);
      if (res) {
        e.preventDefault();
        applyEdit(res.nextValue, res.nextSelectionStart, res.nextSelectionEnd, true);
      }
    }
  };

  const textMetricsClass =
    fontSize === "comfortable" ? "text-sm leading-7" : "text-xs leading-6";
  const rowHeightClass = fontSize === "comfortable" ? "h-7" : "h-6";

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg-canvas)]">
      {/* Collapsible Find & Replace Bar (Ctrl+F) */}
      {isFindOpen && (
        <div
          data-testid="find-replace-bar"
          className="shrink-0 flex flex-wrap items-center gap-1.5 px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
        >
          <div className="flex items-center gap-1 min-w-0">
            <input
              ref={findInputRef}
              type="text"
              value={findQuery}
              onChange={(e) => {
                setFindQuery(e.target.value);
                setActiveMatchIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  jumpToMatch(e.shiftKey ? activeMatchIdx - 1 : activeMatchIdx + 1);
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setFindOpen(false);
                  textareaRef.current?.focus();
                }
              }}
              placeholder={copy.editor.findPlaceholder}
              aria-label={copy.editor.findPlaceholder}
              className="w-36 sm:w-44 bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-2 py-1 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
            />
            <button
              type="button"
              aria-pressed={caseSensitive}
              title={copy.editor.matchCase}
              aria-label={copy.editor.matchCase}
              onClick={() => setCaseSensitive((v) => !v)}
              className={`px-1.5 py-1 text-[11px] font-mono font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                caseSensitive
                  ? "bg-[var(--accent-subtle)] text-[var(--accent-text)] border-[var(--accent-border)]"
                  : "bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]"
              }`}
            >
              Aa
            </button>
            <span
              data-testid="find-match-count"
              className="px-1.5 font-mono tabular-nums text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0"
            >
              {searchMatches.length > 0 ? `${activeMatchIdx + 1} / ${searchMatches.length}` : "0 / 0"}
            </span>
            <button
              type="button"
              onClick={() => jumpToMatch(activeMatchIdx - 1)}
              disabled={searchMatches.length === 0}
              title={copy.editor.prevMatch}
              aria-label={copy.editor.prevMatch}
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] rounded transition-colors shrink-0"
            >
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => jumpToMatch(activeMatchIdx + 1)}
              disabled={searchMatches.length === 0}
              title={copy.editor.nextMatch}
              aria-label={copy.editor.nextMatch}
              className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] rounded transition-colors shrink-0"
            >
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-1 min-w-0">
            <input
              type="text"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleReplaceCurrent();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setFindOpen(false);
                  textareaRef.current?.focus();
                }
              }}
              placeholder={copy.editor.replacePlaceholder}
              aria-label={copy.editor.replacePlaceholder}
              className="w-32 sm:w-36 bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-2 py-1 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleReplaceCurrent}
              disabled={searchMatches.length === 0}
              className="px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
            >
              {copy.editor.replace}
            </button>
            <button
              type="button"
              onClick={handleReplaceAll}
              disabled={searchMatches.length === 0}
              className="px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
            >
              {copy.editor.replaceAll}
            </button>
            <button
              type="button"
              onClick={() => {
                setFindOpen(false);
                textareaRef.current?.focus();
              }}
              title={copy.editor.closeFind}
              aria-label={copy.editor.closeFind}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex min-h-0 relative overflow-hidden bg-[var(--bg-canvas)]">
        {/* Line Numbers + Clickable Breakpoint Gutter */}
        <div
          ref={gutterRef}
          className={`w-11 sm:w-14 shrink-0 pt-3 sm:pt-4 pb-10 font-mono ${textMetricsClass} bg-[var(--bg-canvas)] border-r border-[var(--border-subtle)] select-none overflow-hidden tabular-nums`}
        >
          {Array.from({ length: lineCount }, (_, idx) => {
            const ln = idx + 1;
            const hasErr = errorLineSet.has(ln);
            const hasWarn = !hasErr && warningLineSet.has(ln);
            const isDebug = activeDebugLine === ln;
            const hasBp = Boolean(breakpoints?.has(ln));
            return (
              <button
                key={ln}
                type="button"
                data-testid={`gutter-line-${ln}`}
                data-breakpoint={hasBp ? "true" : "false"}
                aria-pressed={hasBp}
                title={
                  onToggleBreakpoint
                    ? `Toggle breakpoint on line ${ln}`
                    : `Line ${ln}`
                }
                onClick={() => onToggleBreakpoint?.(ln)}
                onMouseEnter={() => {
                  if (hasErr || hasWarn) setHoveredDiagLine(ln);
                }}
                onMouseLeave={() => {
                  if (hoveredDiagLine === ln) setHoveredDiagLine(null);
                }}
                className={`${rowHeightClass} w-full pr-2 sm:pr-3 pl-1 flex items-center justify-end gap-1 text-right transition-colors ${
                  onToggleBreakpoint ? "cursor-pointer" : "cursor-default"
                } ${
                  hasErr
                    ? "text-[var(--text-danger)] font-semibold bg-[var(--bg-danger-subtle)]"
                    : hasWarn
                      ? "text-amber-400 font-semibold bg-amber-500/10"
                      : isDebug
                        ? "text-[var(--accent-text)] font-semibold bg-[var(--accent-subtle)]"
                        : hasBp
                          ? "text-red-400 font-semibold bg-red-500/10"
                          : "text-[var(--text-faint)] hover:text-[var(--text-secondary)]"
                }`}
              >
                {hasBp && (
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-[2px] bg-red-500 shrink-0"
                  />
                )}
                <span>{ln}</span>
              </button>
            );
          })}
        </div>

        {/* Layered Highlighted Code + Transparent Textarea */}
        <div className="relative flex-1 min-w-0 h-full overflow-hidden">
          {/* Error, Warning, Breakpoint & Active Debug Line Backdrop Highlights */}
          <div
            ref={bgLayerRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 pt-3 sm:pt-4 pb-10 font-mono ${textMetricsClass} overflow-hidden`}
          >
            {Array.from({ length: lineCount }, (_, idx) => {
              const ln = idx + 1;
              const hasErr = errorLineSet.has(ln);
              const hasWarn = !hasErr && warningLineSet.has(ln);
              const isDebug = activeDebugLine === ln;
              const hasBp = Boolean(breakpoints?.has(ln));
              return (
                <div
                  key={ln}
                  data-line={ln}
                  data-active-debug={isDebug ? "true" : undefined}
                  data-breakpoint={hasBp ? "true" : undefined}
                  className={
                    hasErr
                      ? `${rowHeightClass} w-full bg-[var(--bg-danger-subtle)]`
                      : hasWarn
                        ? `${rowHeightClass} w-full bg-amber-500/10`
                        : isDebug
                          ? `${rowHeightClass} w-full bg-[var(--accent-subtle)]`
                          : hasBp
                            ? `${rowHeightClass} w-full bg-red-500/10`
                            : `${rowHeightClass} w-full`
                  }
                />
              );
            })}
          </div>

          <pre
            ref={preRef}
            aria-hidden="true"
            style={{
              fontVariantLigatures: "none",
              fontFeatureSettings: '"liga" 0, "calt" 0',
            }}
            className={`pointer-events-none absolute inset-0 m-0 pt-3 sm:pt-4 px-2.5 sm:px-4 pb-10 font-mono ${textMetricsClass} whitespace-pre overflow-hidden`}
          >
            {highlighted.map((span, idx) =>
              span.cls || span.matchCls || span.diagCls ? (
                <span
                  key={idx}
                  className={[span.cls, span.matchCls, span.diagCls].filter(Boolean).join(" ")}
                >
                  {span.text}
                </span>
              ) : (
                span.text
              )
            )}
            {"\n"}
          </pre>

          <textarea
            ref={textareaRef}
            aria-label="Diwa code editor"
            value={value}
            onBeforeInput={(e) => {
              const inputType = (e.nativeEvent as InputEvent | undefined)?.inputType;
              if (inputType === "historyUndo") {
                e.preventDefault();
                performUndo();
                return;
              }
              if (inputType === "historyRedo") {
                e.preventDefault();
                performRedo();
                return;
              }
              const ta = e.currentTarget;
              if (historyRef.current.present.value === ta.value) {
                historyRef.current = {
                  ...historyRef.current,
                  present: {
                    value: ta.value,
                    selectionStart: ta.selectionStart,
                    selectionEnd: ta.selectionEnd,
                  },
                };
              }
              lastInputTypeRef.current = inputType;
            }}
            onChange={(e) => {
              const nextVal = e.target.value;
              const nextStart = e.target.selectionStart;
              const nextEnd = e.target.selectionEnd;
              const { mode, endsWord } = classifyInputChange(
                historyRef.current.present.value,
                nextVal,
                lastInputTypeRef.current
              );
              lastInputTypeRef.current = undefined;
              const nextHistory = pushHistorySnapshot(
                historyRef.current,
                { value: nextVal, selectionStart: nextStart, selectionEnd: nextEnd },
                mode,
                Date.now(),
                endsWord
              );
              historyRef.current = nextHistory;
              notifyHistory(nextHistory);
              onChange(nextVal);
              updateCursorWord(nextVal, nextStart);
              requestAnimationFrame(() => {
                const ta = textareaRef.current;
                if (ta && document.activeElement === ta) {
                  ensureCaretVisible(ta, ta.value, ta.selectionEnd);
                  syncScroll();
                }
              });
            }}
            onKeyUp={(e) => {
              if (!["ArrowDown", "ArrowUp", "Escape", "Enter", "Tab"].includes(e.key)) {
                updateCursorWord(e.currentTarget.value, e.currentTarget.selectionStart);
              }
            }}
            onClick={(e) => updateCursorWord(e.currentTarget.value, e.currentTarget.selectionStart)}
            onBlur={() =>
              setTimeout(() => {
                setCursorWord(null);
                setCallContext(null);
              }, 120)
            }
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            style={{
              caretColor: "var(--caret-color)",
              fontVariantLigatures: "none",
              fontFeatureSettings: '"liga" 0, "calt" 0',
            }}
            className={`code-editor relative z-10 w-full h-full pt-3 sm:pt-4 px-2.5 sm:px-4 pb-10 bg-transparent text-transparent font-mono ${textMetricsClass} resize-none focus:outline-none overflow-auto whitespace-pre`}
          />

          {/* Parameter Signature Popup */}
          {activeSignature && (
            <div
              data-testid="signature-popup"
              className="absolute top-2 right-2 sm:right-4 z-20 max-w-sm rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur px-3 py-2 shadow-lg text-xs"
            >
              <div className="font-mono text-[var(--text-primary)] flex flex-wrap items-center gap-0.5">
                <span className="font-semibold text-[var(--syn-builtin)]">
                  {activeSignature.name}
                </span>
                <span className="text-[var(--text-muted)]">(</span>
                {activeSignature.params.length === 0 ? (
                  <span className="text-[var(--text-muted)] italic">...</span>
                ) : (
                  activeSignature.params.map((p, idx) => (
                    <span key={`${p}-${idx}`}>
                      <span
                        className={
                          idx === activeSignature.activeArgIndex
                            ? "font-bold text-[var(--accent-text)] underline underline-offset-2"
                            : "text-[var(--text-secondary)]"
                        }
                      >
                        {p}
                      </span>
                      {idx < activeSignature.params.length - 1 && (
                        <span className="text-[var(--text-muted)]">, </span>
                      )}
                    </span>
                  ))
                )}
                <span className="text-[var(--text-muted)]">)</span>
              </div>
              {activeSignature.description && (
                <p className="mt-1 text-[11px] text-[var(--text-secondary)] leading-snug line-clamp-2">
                  {activeSignature.description}
                </p>
              )}
            </div>
          )}

          {/* Inline Diagnostic & Quick-Fix Floating Tooltip */}
          {activeDiagnostic && (
            <div
              data-testid="inline-diagnostic-bar"
              className={`absolute bottom-2 right-2 sm:bottom-3 sm:right-4 z-20 max-w-md rounded-md border px-3 py-2 shadow-xl text-xs ${
                activeDiagnostic.severity === "error"
                  ? "border-[var(--border-danger)] bg-[var(--bg-surface)] text-[var(--text-danger)]"
                  : "border-amber-500/50 bg-[var(--bg-surface)] text-amber-400"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-1.5 min-w-0">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-mono text-[11px] break-words">
                      L{activeDiagnostic.diag.line}: {activeDiagnostic.diag.message}
                    </div>
                    {activeDiagnostic.hint?.suggestion && (
                      <div className="text-[11px] text-[var(--text-secondary)] font-sans">
                        {activeDiagnostic.hint.suggestion}
                      </div>
                    )}
                  </div>
                </div>
                {activeDiagnostic.hint?.quickFix && onApplyQuickFix && (
                  <button
                    type="button"
                    data-testid="inline-quick-fix-btn"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onApplyQuickFix(activeDiagnostic.hint!.quickFix!);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--accent-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] rounded hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>{activeDiagnostic.hint.quickFix.title}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Lexer-Powered Polyglot Autocomplete Popup */}
          {suggestions.length > 0 && (
            <div className="absolute bottom-2 left-2 right-2 sm:right-auto sm:bottom-3 sm:left-4 z-20 sm:w-72 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
              <div className="px-3 py-1.5 text-[11px] text-[var(--text-muted)] border-b border-[var(--border-subtle)] flex justify-between">
                <span>{copy.editor.autocompleteHeader}</span>
                <span className="hidden sm:inline">{copy.editor.autocompleteKeys}</span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)] max-h-48 overflow-y-auto">
                {suggestions.map((item, idx) => (
                  <button
                    key={item.label}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(item);
                    }}
                    className={`w-full px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-left flex items-center justify-between text-xs transition-colors ${
                      idx === selectedIdx
                        ? "bg-[var(--accent-subtle)] text-[var(--accent-text)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <span className="font-mono font-medium">{item.label}</span>
                    <span className="text-[11px] text-[var(--text-muted)]">{item.kind}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
