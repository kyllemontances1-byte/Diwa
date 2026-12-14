import { POLYGLOT_KEYWORDS } from "../compiler/lexer";
import type { TokenType } from "../compiler/types";

export const INDENT_UNIT = "    "; // 4 spaces

export const BLOCK_KEYWORD_TYPES = new Set<TokenType>([
  "FN",
  "BUTTON",
  "STRUCT",
  "IF",
  "ELIF",
  "ELSE",
  "MATCH",
  "CASE",
  "DEFAULT",
  "TRY",
  "CATCH",
  "WHILE",
  "REPEAT",
  "FOREACH",
]);

export const DEDENT_KEYWORD_TYPES = new Set<TokenType>([
  "RETURN",
  "THROW",
  "PASS",
  "BREAK",
  "BREAK_ALL",
  "CONTINUE",
]);

export interface EditResult {
  nextValue: string;
  nextSelectionStart: number;
  nextSelectionEnd: number;
}

/**
 * Strips trailing comments (#, --, //) outside single/double-quoted strings.
 */
export function stripCommentOutsideQuotes(line: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === "\\" && i + 1 < line.length) {
        i++;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (ch === "#" || (ch === "-" && line[i + 1] === "-") || (ch === "/" && line[i + 1] === "/")) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line.trimEnd();
}

function hasColonBeforeEndOutsideQuotes(code: string): boolean {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      if (ch === "\\" && i + 1 < code.length) {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === ":" && i < code.length - 1) {
      return true;
    }
  }
  return false;
}

function classifyLeadingKeyword(
  word: string,
  trimmedCode: string,
  customBlockKeywords: Set<string>,
  customDedentKeywords: Set<string>
): "block" | "dedent" | null {
  const lower = word.toLowerCase();
  if (customBlockKeywords.has(lower)) return "block";
  if (customDedentKeywords.has(lower)) {
    return trimmedCode === word ? "dedent" : null;
  }

  const entry = POLYGLOT_KEYWORDS[lower] ?? POLYGLOT_KEYWORDS[word];
  if (!entry) {
    if (lower === "balik" && !/^balik\s*\(/i.test(trimmedCode)) {
      return "dedent";
    }
    return null;
  }
  if (BLOCK_KEYWORD_TYPES.has(entry.type)) return "block";
  if (entry.type === "RETURN" || entry.type === "THROW") return "dedent";
  if (DEDENT_KEYWORD_TYPES.has(entry.type)) {
    return trimmedCode === word ? "dedent" : null;
  }
  return null;
}

function dedentOneLevel(indent: string): string {
  if (indent.endsWith("\t")) return indent.slice(0, -1);
  let remove = 0;
  while (remove < 4 && remove < indent.length && indent[indent.length - 1 - remove] === " ") {
    remove++;
  }
  if (remove > 0) return indent.slice(0, indent.length - remove);
  if (indent.startsWith("\t")) return indent.slice(1);
  return "";
}

export function computeEnterEdit(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  customBlockKeywords: Set<string>,
  customDedentKeywords: Set<string>
): EditResult {
  const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
  const lineBeforeCaret = value.slice(lineStart, selectionStart);
  const indentMatch = lineBeforeCaret.match(/^[ \t]*/);
  const baseIndent = indentMatch ? indentMatch[0] : "";

  const codeBeforeCaret = stripCommentOutsideQuotes(lineBeforeCaret);
  const trimmedCode = codeBeforeCaret.trim();

  let nextIndent = baseIndent;

  if (trimmedCode.endsWith(":")) {
    nextIndent = baseIndent + INDENT_UNIT;
  } else if (/^or\s+else(?:\s+if\b.*)?$/i.test(trimmedCode)) {
    nextIndent = baseIndent + INDENT_UNIT;
  } else if (!hasColonBeforeEndOutsideQuotes(trimmedCode)) {
    const wordMatch = trimmedCode.match(/^([\p{L}_][\p{L}\p{N}_]*)/u);
    if (wordMatch) {
      const kind = classifyLeadingKeyword(
        wordMatch[1],
        trimmedCode,
        customBlockKeywords,
        customDedentKeywords
      );
      if (kind === "block") {
        nextIndent = baseIndent + INDENT_UNIT;
      } else if (kind === "dedent") {
        nextIndent = dedentOneLevel(baseIndent);
      }
    }
  }

  const insertion = "\n" + nextIndent;
  const nextValue = value.slice(0, selectionStart) + insertion + value.slice(selectionEnd);
  const nextCaret = selectionStart + insertion.length;
  return {
    nextValue,
    nextSelectionStart: nextCaret,
    nextSelectionEnd: nextCaret,
  };
}

export function computeTabEdit(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  shiftKey: boolean
): EditResult {
  if (!shiftKey) {
    const selected = value.slice(selectionStart, selectionEnd);
    if (!selected.includes("\n")) {
      const nextValue = value.slice(0, selectionStart) + INDENT_UNIT + value.slice(selectionEnd);
      const nextCaret = selectionStart + INDENT_UNIT.length;
      return { nextValue, nextSelectionStart: nextCaret, nextSelectionEnd: nextCaret };
    }

    const blockStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
    const effectiveEnd =
      selectionEnd > selectionStart && value[selectionEnd - 1] === "\n" ? selectionEnd - 1 : selectionEnd;
    const rawEnd = value.indexOf("\n", effectiveEnd);
    const blockEnd = rawEnd === -1 ? value.length : rawEnd;

    const lines = value.slice(blockStart, blockEnd).split("\n");
    const indented = lines.map((l) => INDENT_UNIT + l).join("\n");

    const nextValue = value.slice(0, blockStart) + indented + value.slice(blockEnd);
    return {
      nextValue,
      nextSelectionStart: selectionStart + INDENT_UNIT.length,
      nextSelectionEnd: selectionEnd + lines.length * INDENT_UNIT.length,
    };
  }

  // Shift+Tab: outdent current line or all lines in selection by up to 4 spaces (or 1 tab)
  const blockStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
  const effectiveEnd =
    selectionEnd > selectionStart && value[selectionEnd - 1] === "\n" ? selectionEnd - 1 : selectionEnd;
  const rawEnd = value.indexOf("\n", effectiveEnd);
  const blockEnd = rawEnd === -1 ? value.length : rawEnd;

  const chunk = value.slice(blockStart, blockEnd);
  const lines = chunk.split("\n");

  let lineOffset = blockStart;
  let nextSelectionStart = selectionStart;
  let nextSelectionEnd = selectionEnd;
  let cumulativeRemoved = 0;

  const outdentedLines = lines.map((line) => {
    let removed = 0;
    if (line.startsWith("\t")) {
      removed = 1;
    } else {
      while (removed < 4 && removed < line.length && line[removed] === " ") {
        removed++;
      }
    }

    const lineStartOrig = lineOffset;
    const lineEndOrig = lineStartOrig + line.length;

    if (selectionStart >= lineStartOrig && selectionStart <= lineEndOrig) {
      const col = selectionStart - lineStartOrig;
      nextSelectionStart = selectionStart - cumulativeRemoved - Math.min(removed, col);
    }
    if (selectionEnd >= lineStartOrig && selectionEnd <= lineEndOrig) {
      const col = selectionEnd - lineStartOrig;
      nextSelectionEnd = selectionEnd - cumulativeRemoved - Math.min(removed, col);
    }

    cumulativeRemoved += removed;
    lineOffset = lineEndOrig + 1; // +1 for '\n'
    return line.slice(removed);
  });

  // Preserve trailing newline boundary if selectionEnd stopped right after '\n'
  if (selectionEnd > blockEnd) {
    nextSelectionEnd = selectionEnd - cumulativeRemoved;
  }

  const nextValue = value.slice(0, blockStart) + outdentedLines.join("\n") + value.slice(blockEnd);
  return {
    nextValue,
    nextSelectionStart,
    nextSelectionEnd,
  };
}

export function computeBackspaceEdit(
  value: string,
  selectionStart: number,
  selectionEnd: number
): EditResult | null {
  if (selectionStart !== selectionEnd || selectionStart === 0) return null;

  const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
  const beforeCaret = value.slice(lineStart, selectionStart);
  if (beforeCaret.length === 0 || !/^[ ]+$/.test(beforeCaret)) return null;

  const deleteCount = ((beforeCaret.length - 1) % 4) + 1;
  const nextPos = selectionStart - deleteCount;
  return {
    nextValue: value.slice(0, nextPos) + value.slice(selectionStart),
    nextSelectionStart: nextPos,
    nextSelectionEnd: nextPos,
  };
}
