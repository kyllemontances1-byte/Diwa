import { BUILTIN_ALIASES, POLYGLOT_KEYWORDS } from "./lexer";
import type { CompileError } from "./types";
import type { AppLanguage } from "../settings/preferences";

export interface ErrorFixSuggestion {
  title: string;
  replacement: string;
  search: string;
  line: number;
}

const ALL_LANGUAGE_WORDS: string[] = Array.from(
  new Set([
    ...Object.keys(POLYGLOT_KEYWORDS),
    ...Object.keys(BUILTIN_ALIASES),
  ])
);

export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;

  const prev = new Array<number>(t.length + 1);
  const curr = new Array<number>(t.length + 1);
  for (let j = 0; j <= t.length; j++) prev[j] = j;

  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
  }
  return prev[t.length];
}

export function findClosestDiwaWord(
  rawToken: string,
  extraCandidates: string[] = []
): string | null {
  const clean = rawToken.trim();
  if (clean.length < 2) return null;
  const maxDist = clean.length <= 4 ? 1 : clean.length <= 8 ? 2 : 3;
  const pool = extraCandidates.length > 0
    ? [...ALL_LANGUAGE_WORDS, ...extraCandidates]
    : ALL_LANGUAGE_WORDS;

  let bestWord: string | null = null;
  let bestDist = maxDist + 1;

  for (const candidate of pool) {
    if (candidate.toLowerCase() === clean.toLowerCase()) continue;
    if (Math.abs(candidate.length - clean.length) > maxDist) continue;
    const d = levenshteinDistance(clean, candidate);
    if (d < bestDist) {
      bestDist = d;
      bestWord = candidate;
    }
  }
  return bestWord;
}

function extractLineDeclaredNames(source: string): string[] {
  const names = new Set<string>();
  const lines = source.split(/\r?\n/);
  for (const line of lines) {
    const varMatch = line.match(/^\s*(?:baryabol|tandaan|ilagay|let|var|variable|gawa|gawin|fn|def|anyo|struct)\s+(?:numero|teksto|totoo_ba|listahan|talaan|number|string|bool|list|dict\s+)?([A-Za-z_]\w*)/i);
    if (varMatch) names.add(varMatch[1]);
    const assignMatch = line.match(/^\s*([A-Za-z_]\w*)\s*=/);
    if (assignMatch) names.add(assignMatch[1]);
  }
  return Array.from(names);
}

export function buildDiwaErrorSuggestion(
  err: CompileError,
  source: string,
  appLanguage: AppLanguage = "tl"
): { suggestion: string; quickFix?: ErrorFixSuggestion } | null {
  const lines = source.split(/\r?\n/);
  const lineText = lines[Math.max(0, err.line - 1)] ?? "";
  const trimmed = lineText.trim();
  const extraVars = extractLineDeclaredNames(source);

  const firstWordMatch = trimmed.match(/^([A-Za-z_\p{L}][\w\p{L}]*)/u);
  const firstWord = firstWordMatch?.[1] ?? "";

  // Check if user wrote `word "text"` or `word expr` with a misspelled command/keyword
  if (firstWord && !POLYGLOT_KEYWORDS[firstWord.toLowerCase()] && !BUILTIN_ALIASES[firstWord.toLowerCase()]) {
    const closest = findClosestDiwaWord(firstWord, extraVars);
    if (closest) {
      const msg =
        appLanguage === "en"
          ? `Suggestion: Did you mean "${closest}" instead of "${firstWord}"?`
          : appLanguage === "es"
            ? `Sugerencia: ¿Quisiste decir "${closest}" en lugar de "${firstWord}"?`
            : appLanguage === "ja"
              ? `提案: "${firstWord}" ではなく "${closest}" ではありませんか？`
              : appLanguage === "id"
                ? `Saran: Apakah maksud Anda "${closest}" bukan "${firstWord}"?`
                : `Mungkahi: Baka ang ibig mong sabihin ay "${closest}" sa halip na "${firstWord}"?`;
      return {
        suggestion: msg,
        quickFix: {
          title: appLanguage === "en" ? `Replace with "${closest}"` : `Palitan ng "${closest}"`,
          search: firstWord,
          replacement: closest,
          line: err.line,
        },
      };
    }
  }

  // Check identifiers referenced inside the error message (e.g. 'xxx')
  const quotedMatch = err.message.match(/['"]([A-Za-z_\p{L}][\w\p{L}]*)['"]/u);
  if (quotedMatch) {
    const word = quotedMatch[1];
    const closest = findClosestDiwaWord(word, extraVars);
    if (closest) {
      const msg =
        appLanguage === "en"
          ? `Suggestion: Try "${closest}" instead of "${word}".`
          : `Mungkahi: Subukan ang "${closest}" sa halip na "${word}".`;
      return {
        suggestion: msg,
        quickFix: lineText.includes(word)
          ? {
              title: appLanguage === "en" ? `Use "${closest}"` : `Gamitin ang "${closest}"`,
              search: word,
              replacement: closest,
              line: err.line,
            }
          : undefined,
      };
    }
  }

  // Missing indentation suggestion
  if (/expected.*indent|indented block|walang laman ang bloke|unexpected/i.test(err.message)) {
    const msg =
      appLanguage === "en"
        ? "Suggestion: Indent inner lines using 4 spaces under kung, habang, ulitin, para_sa, gawa, or subukan."
        : "Mungkahi: Gumamit ng 4 na espasyo (indent) sa ilalim ng kung, habang, ulitin, para_sa, gawa, o subukan.";
    return { suggestion: msg };
  }

  // Unterminated parenthesis / missing '='
  if (/expected\s*['"]\)['"]|unexpected token|expected\s*'='/i.test(err.message)) {
    const msg =
      appLanguage === "en"
        ? 'Suggestion: Check matching quotes ("..."), parentheses (...), or "=" on assignment lines.'
        : 'Mungkahi: Suriin kung kumpleto ang mga panipi ("..."), panaklong (...), o "=" sa paglalagay ng halaga.';
    return { suggestion: msg };
  }

  // Type mismatch suggestion
  if (/type error|cannot assign/i.test(err.message)) {
    const msg =
      appLanguage === "en"
        ? "Suggestion: Use gawing_numero(...) or gawing_teksto(...) to convert mismatched values safely."
        : "Mungkahi: Gamitin ang gawing_numero(...) o gawing_teksto(...) upang itugma ang uri ng halaga.";
    return { suggestion: msg };
  }

  return null;
}
