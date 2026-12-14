import { tokenizeDiwa } from "../compiler/lexer";
import { INDENT_UNIT, type EditResult } from "./editorIndent";

export interface SearchMatch {
  start: number;
  end: number;
  line: number;
  column: number;
}

function measureLeadingColumns(line: string): number {
  let cols = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === " ") cols += 1;
    else if (ch === "\t") cols += 4;
    else break;
  }
  return cols;
}

/**
 * Updates triple-quote multiline string state across one line.
 * Returns the delimiter active at the end of the line (or null).
 */
function advanceTripleQuoteState(
  line: string,
  activeQuote: '"""' | "'''" | null
): '"""' | "'''" | null {
  let state = activeQuote;
  let inlineQuote: '"' | "'" | null = null;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (state) {
      if (ch === "\\" && i + 1 < line.length) {
        i++;
        continue;
      }
      if (line.startsWith(state, i)) {
        state = null;
        i += 2;
      }
      continue;
    }

    if (inlineQuote) {
      if (ch === "\\" && i + 1 < line.length) {
        i++;
        continue;
      }
      if (ch === inlineQuote) inlineQuote = null;
      continue;
    }

    if (ch === "#" || (ch === "-" && line[i + 1] === "-") || (ch === "/" && line[i + 1] === "/")) {
      break;
    }

    if (line.startsWith('"""', i)) {
      state = '"""';
      i += 2;
      continue;
    }
    if (line.startsWith("'''", i)) {
      state = "'''";
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inlineQuote = ch;
    }
  }

  return state;
}

/**
 * Formats Diwa source code cleanly:
 * - Normalizes CRLF to LF
 * - Preserves relative brace-free block structure using clean 4-space indentation
 * - Strips trailing whitespace outside multiline triple-quoted strings
 * - Preserves content inside """...""" / '''...''' strings verbatim
 * - Collapses 3+ consecutive blank lines down to 1 blank line
 */
export function formatDiwaSource(source: string): string {
  const normalized = source.replace(/\r\n?/g, "\n");
  // Keep lexer validation fast & available for future dialect rules
  tokenizeDiwa(normalized);

  const lines = normalized.split("\n");
  const origStack: number[] = [0];
  let activeTriple: '"""' | "'''" | null = null;
  let blankStreak = 0;
  const out: string[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];

    if (activeTriple !== null) {
      out.push(rawLine);
      activeTriple = advanceTripleQuoteState(rawLine, activeTriple);
      blankStreak = 0;
      continue;
    }

    const trimmed = rawLine.trim();
    if (trimmed.length === 0) {
      blankStreak += 1;
      // Preserve single blank line between blocks, skip trailing blanks at end (handled below)
      if (blankStreak <= 1 && out.length > 0) {
        out.push("");
      }
      continue;
    }
    blankStreak = 0;

    const leadingCols = measureLeadingColumns(rawLine);
    const top = origStack[origStack.length - 1];
    if (leadingCols > top) {
      origStack.push(leadingCols);
    } else if (leadingCols < top) {
      while (origStack.length > 1 && origStack[origStack.length - 1] > leadingCols) {
        origStack.pop();
      }
      if (leadingCols > origStack[origStack.length - 1]) {
        origStack.push(leadingCols);
      }
    }

    const level = origStack.length - 1;
    const nextTriple = advanceTripleQuoteState(rawLine, null);
    const cleanBody = nextTriple !== null ? rawLine.trimStart() : rawLine.trim();
    out.push(`${INDENT_UNIT.repeat(level)}${cleanBody}`);
    activeTriple = nextTriple;
  }

  while (out.length > 0 && out[out.length - 1] === "") {
    out.pop();
  }

  if (out.length === 0) return "";
  return `${out.join("\n")}\n`;
}

/**
 * Toggles `# ` line comments on the current line or all selected lines (Ctrl+/).
 */
export function toggleCommentLines(
  value: string,
  selectionStart: number,
  selectionEnd: number
): EditResult {
  const blockStart = value.lastIndexOf("\n", Math.max(0, selectionStart - 1)) + 1;
  const effectiveEnd =
    selectionEnd > selectionStart && value[selectionEnd - 1] === "\n"
      ? selectionEnd - 1
      : selectionEnd;
  const rawEnd = value.indexOf("\n", effectiveEnd);
  const blockEnd = rawEnd === -1 ? value.length : rawEnd;

  const chunk = value.slice(blockStart, blockEnd);
  const lines = chunk.split("\n");
  const nonEmptyLines = lines.filter((l) => l.trim().length > 0);
  const targetLines = nonEmptyLines.length > 0 ? nonEmptyLines : lines;

  const allCommented = targetLines.every((l) => /^[ \t]*#/.test(l));

  let minIndentWidth = Infinity;
  if (!allCommented) {
    for (const l of targetLines) {
      const m = l.match(/^[ \t]*/);
      const len = m ? m[0].length : 0;
      if (len < minIndentWidth) minIndentWidth = len;
    }
    if (!Number.isFinite(minIndentWidth)) minIndentWidth = 0;
  }

  let nextSelectionStart = selectionStart;
  let nextSelectionEnd = selectionEnd;
  let lineOffset = blockStart;
  let cumulativeDelta = 0;

  const updatedLines = lines.map((line) => {
    const origLineStart = lineOffset;
    const origLineEnd = origLineStart + line.length;
    let nextLine = line;
    let editAt = 0;
    let delta = 0;

    if (allCommented) {
      const match = line.match(/^([ \t]*)#( ?)/);
      if (match) {
        editAt = match[1].length;
        const removeLen = 1 + match[2].length;
        nextLine = line.slice(0, editAt) + line.slice(editAt + removeLen);
        delta = -removeLen;
      }
    } else if (line.trim().length > 0 || nonEmptyLines.length === 0) {
      editAt = Math.min(minIndentWidth, line.length);
      nextLine = `${line.slice(0, editAt)}# ${line.slice(editAt)}`;
      delta = 2;
    }

    if (selectionStart >= origLineStart && selectionStart <= origLineEnd) {
      const col = selectionStart - origLineStart;
      const shift = delta < 0 ? -Math.min(-delta, Math.max(0, col - editAt)) : col >= editAt ? delta : 0;
      nextSelectionStart = Math.max(origLineStart + cumulativeDelta, selectionStart + cumulativeDelta + shift);
    }

    if (selectionEnd >= origLineStart && selectionEnd <= origLineEnd) {
      const col = selectionEnd - origLineStart;
      const shift = delta < 0 ? -Math.min(-delta, Math.max(0, col - editAt)) : col >= editAt ? delta : 0;
      nextSelectionEnd = Math.max(origLineStart + cumulativeDelta, selectionEnd + cumulativeDelta + shift);
    }

    cumulativeDelta += delta;
    lineOffset = origLineEnd + 1;
    return nextLine;
  });

  if (selectionEnd > blockEnd) {
    nextSelectionEnd = Math.max(nextSelectionStart, selectionEnd + cumulativeDelta);
  }

  const nextValue = value.slice(0, blockStart) + updatedLines.join("\n") + value.slice(blockEnd);
  return {
    nextValue,
    nextSelectionStart,
    nextSelectionEnd,
  };
}

/**
 * Finds all non-overlapping occurrences of `query` in `source` with 1-indexed line & column.
 */
export function findSearchMatches(
  source: string,
  query: string,
  caseSensitive = false
): SearchMatch[] {
  if (!query) return [];
  const haystack = caseSensitive ? source : source.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  const matches: SearchMatch[] = [];

  // Precompute line starts for O(log L) or monotonic O(N) line lookup
  let searchFrom = 0;
  let line = 1;
  let lineStartOffset = 0;

  const advanceLineTo = (targetIdx: number) => {
    for (let k = lineStartOffset; k < targetIdx; k++) {
      if (source[k] === "\n") {
        line++;
        lineStartOffset = k + 1;
      }
    }
  };

  while (searchFrom <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, searchFrom);
    if (idx === -1) break;
    advanceLineTo(idx);
    matches.push({
      start: idx,
      end: idx + query.length,
      line,
      column: idx - lineStartOffset + 1,
    });
    searchFrom = idx + needle.length;
  }

  return matches;
}

export function replaceSearchMatch(
  source: string,
  match: SearchMatch,
  replacement: string
): { nextValue: string; nextCaret: number } {
  const nextValue = source.slice(0, match.start) + replacement + source.slice(match.end);
  return {
    nextValue,
    nextCaret: match.start + replacement.length,
  };
}

export function replaceAllSearchMatches(
  source: string,
  query: string,
  replacement: string,
  caseSensitive = false
): { nextValue: string; count: number } {
  const matches = findSearchMatches(source, query, caseSensitive);
  if (matches.length === 0) return { nextValue: source, count: 0 };

  let out = "";
  let cursor = 0;
  for (const m of matches) {
    out += source.slice(cursor, m.start) + replacement;
    cursor = m.end;
  }
  out += source.slice(cursor);
  return { nextValue: out, count: matches.length };
}

export function buildConsoleLogText(
  logs: string[],
  runtimeErrorInfo?: { line: number; message: string; hint?: string } | null
): string {
  const lines = [...logs];
  if (runtimeErrorInfo) {
    lines.push(`[Line ${runtimeErrorInfo.line}] ${runtimeErrorInfo.message}`);
    if (runtimeErrorInfo.hint) {
      lines.push(runtimeErrorInfo.hint);
    }
  }
  return lines.join("\n");
}

export function sanitizeLogDownloadName(rawTitle: string): string {
  const base = rawTitle
    .trim()
    .toLowerCase()
    .replace(/\.(diwa|txt)$/i, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "diwa"}-console-log.txt`;
}
