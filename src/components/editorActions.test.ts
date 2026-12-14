import assert from "node:assert/strict";
import test from "node:test";
import { DIWA_EXAMPLES } from "../compiler/examples.ts";
import { compileDiwa } from "../compiler/index.ts";
import { runConsoleProgram } from "../compiler/vm.ts";
import {
  buildConsoleLogText,
  findSearchMatches,
  formatDiwaSource,
  replaceAllSearchMatches,
  replaceSearchMatch,
  sanitizeLogDownloadName,
  toggleCommentLines,
} from "./editorActions.ts";
import { computeEnterEdit } from "./editorIndent.ts";
import { buildDiagnosticRanges } from "./DiwaCodeEditor.tsx";

test("formatDiwaSource normalizes nested indentation to 4 spaces and is idempotent", () => {
  const messy = [
    "fn fib number n -> number   ",
    "  if n <= 1  ",
    "\treturn n",
    "  return fib(n - 1) + fib(n - 2)  ",
    "",
    "",
    "",
    'print "done"   ',
  ].join("\n");

  const formatted = formatDiwaSource(messy);
  assert.equal(
    formatted,
    [
      "fn fib number n -> number",
      "    if n <= 1",
      "        return n",
      "    return fib(n - 1) + fib(n - 2)",
      "",
      'print "done"',
      "",
    ].join("\n")
  );
  assert.equal(formatDiwaSource(formatted), formatted);
});

test("formatDiwaSource preserves triple-quoted multiline string content verbatim", () => {
  const src = [
    "kung tama   ",
    '  ipakita """  line 1 preserved',
    '    indented inside string   ',
    '  line 3"""',
    "  ipakita 42   ",
  ].join("\n");

  const formatted = formatDiwaSource(src);
  assert.equal(
    formatted,
    [
      "kung tama",
      '    ipakita """  line 1 preserved',
      '    indented inside string   ',
      '  line 3"""',
      "    ipakita 42",
      "",
    ].join("\n")
  );
});

test("formatDiwaSource keeps every built-in example compilable with identical console output", () => {
  for (const ex of DIWA_EXAMPLES) {
    const beforeFiles: Record<string, string> = {};
    const afterFiles: Record<string, string> = {};
    if (ex.files) {
      for (const f of ex.files.slice(1)) {
        beforeFiles[f.name] = f.code;
        afterFiles[f.name] = formatDiwaSource(f.code);
      }
    }
    const beforeCompile = compileDiwa(ex.code, ex.files ? { files: beforeFiles } : undefined);
    assert.equal(beforeCompile.success, true);
    const beforeRun = runConsoleProgram(beforeCompile.bytecode!, ["DiwaUser"]);

    const formatted = formatDiwaSource(ex.code);
    const afterCompile = compileDiwa(formatted, ex.files ? { files: afterFiles } : undefined);
    assert.equal(afterCompile.success, true, `${ex.id} failed to compile after formatting`);
    const afterRun = runConsoleProgram(afterCompile.bytecode!, ["DiwaUser"]);
    const normalizeDynamicLogs = (logs: string[]) =>
      logs.map((l) => l.replace(/Oras:\s*\d{2}:\d{2}:\d{2}/gi, "Oras: XX:XX:XX"));
    assert.deepEqual(
      normalizeDynamicLogs(afterRun.logs),
      normalizeDynamicLogs(beforeRun.logs),
      `${ex.id} logs changed after formatting`
    );
  }
});

test("toggleCommentLines toggles single and multi-line comments cleanly", () => {
  const src = "kung tama\n    ipakita 1\n    ipakita 2";
  // Select lines 2 and 3
  const start = src.indexOf("    ipakita 1") + 4;
  const end = src.length;
  const commented = toggleCommentLines(src, start, end);
  assert.equal(commented.nextValue, "kung tama\n    # ipakita 1\n    # ipakita 2");

  const uncommented = toggleCommentLines(
    commented.nextValue,
    commented.nextSelectionStart,
    commented.nextSelectionEnd
  );
  assert.equal(uncommented.nextValue, src);
});

test("findSearchMatches, replaceSearchMatch, and replaceAllSearchMatches handle lines and case sensitivity", () => {
  const src = 'print "Hello"\nipakita "hello"\nPRINT "HELLO"';
  const insensitive = findSearchMatches(src, "hello", false);
  assert.equal(insensitive.length, 3);
  assert.deepEqual(
    insensitive.map((m) => ({ line: m.line, col: m.column })),
    [
      { line: 1, col: 8 },
      { line: 2, col: 10 },
      { line: 3, col: 8 },
    ]
  );

  const sensitive = findSearchMatches(src, "hello", true);
  assert.equal(sensitive.length, 1);
  assert.equal(sensitive[0].line, 2);

  const single = replaceSearchMatch(src, insensitive[1], "Mundo");
  assert.equal(single.nextValue, 'print "Hello"\nipakita "Mundo"\nPRINT "HELLO"');

  const all = replaceAllSearchMatches(src, "hello", "Mundo", false);
  assert.equal(all.count, 3);
  assert.equal(all.nextValue, 'print "Mundo"\nipakita "Mundo"\nPRINT "Mundo"');
});

test("buildConsoleLogText and sanitizeLogDownloadName produce clean console logs", () => {
  const txt = buildConsoleLogText(["Hello, World!", "Kumusta, Mundo!"], {
    line: 3,
    message: "Division by zero (10 / 0).",
    hint: "Guard the divisor.",
  });
  assert.equal(
    txt,
    "Hello, World!\nKumusta, Mundo!\n[Line 3] Division by zero (10 / 0).\nGuard the divisor."
  );
  assert.equal(sanitizeLogDownloadName("Hello World (Kumusta Mundo).diwa"), "hello-world-kumusta-mundo-console-log.txt");
});

test("computeEnterEdit keeps indentation for tuloy assignment, dedents standalone tuloy/hinto_lahat, and indents kung hindi / or else / colon", () => {
  const emptySet = new Set<string>();

  const assignSrc = 'habang tuloy == "hindi"\n    tuloy = "oo"';
  const assignEnter = computeEnterEdit(assignSrc, assignSrc.length, assignSrc.length, emptySet, emptySet);
  assert.equal(assignEnter.nextValue, 'habang tuloy == "hindi"\n    tuloy = "oo"\n    ');

  const continueSrc = "habang x <= 5\n    tuloy";
  assert.ok(continueSrc.includes("<="));
  assert.equal(continueSrc.includes("≤"), false);
  const continueEnter = computeEnterEdit(continueSrc, continueSrc.length, continueSrc.length, emptySet, emptySet);
  assert.equal(continueEnter.nextValue, "habang x <= 5\n    tuloy\n");

  const kungHindiSrc = "kung hindi";
  assert.equal(
    computeEnterEdit(kungHindiSrc, kungHindiSrc.length, kungHindiSrc.length, emptySet, emptySet).nextValue,
    "kung hindi\n    "
  );

  const orElseSrc = "or else";
  assert.equal(
    computeEnterEdit(orElseSrc, orElseSrc.length, orElseSrc.length, emptySet, emptySet).nextValue,
    "or else\n    "
  );

  const orElseIfSrc = 'or else if sagot == "2"';
  assert.equal(
    computeEnterEdit(orElseIfSrc, orElseIfSrc.length, orElseIfSrc.length, emptySet, emptySet).nextValue,
    'or else if sagot == "2"\n    '
  );

  const colonSrc = "para_sa x sa lista:";
  assert.equal(
    computeEnterEdit(colonSrc, colonSrc.length, colonSrc.length, emptySet, emptySet).nextValue,
    "para_sa x sa lista:\n    "
  );

  const breakAllSrc = "habang tama\n    hinto_lahat";
  assert.equal(
    computeEnterEdit(breakAllSrc, breakAllSrc.length, breakAllSrc.length, emptySet, emptySet).nextValue,
    "habang tama\n    hinto_lahat\n"
  );

  for (const line of ['piliin sagot', '    kaso "1", "2"', '    iba_pa', 'subukan', 'saluhin err', 'kung_hindi']) {
    const baseIndent = line.match(/^[ ]*/)?.[0] ?? "";
    assert.equal(
      computeEnterEdit(line, line.length, line.length, emptySet, emptySet).nextValue,
      `${line}\n${baseIndent}    `
    );
  }

  const balikReturn = "gawa f x\n    balik x + 1";
  assert.equal(
    computeEnterEdit(balikReturn, balikReturn.length, balikReturn.length, emptySet, emptySet).nextValue,
    "gawa f x\n    balik x + 1\n"
  );

  const balikReverse = 'gawa f s\n    baryabol r = balik("abc")\n    balik("xyz")';
  assert.equal(
    computeEnterEdit(balikReverse, balikReverse.length, balikReverse.length, emptySet, emptySet).nextValue,
    'gawa f s\n    baryabol r = balik("abc")\n    balik("xyz")\n    '
  );
});

test("buildDiagnosticRanges merges overlapping errors and warnings while preserving non-overlapped tails", () => {
  const src = "abcdefghij";
  // Warning spans entire line (column 20 falls outside identifier? use punctuation or column on identifier vs whole line)
  // Wait: col 1 on "abcdefghij" spans [0, 10). Let's test quoted token error [0, 3) ("abc") overlapping warning [0, 10).
  const ranges = buildDiagnosticRanges(
    src,
    [
      { line: 1, column: 1, message: "Bad 'abc'" },
      { line: 1, column: 2, message: "Bad 'bcd'" },
    ],
    [{ line: 1, column: 1, message: "Warn whole ident" }]
  );
  assert.deepEqual(ranges, [
    { start: 0, end: 4, severity: "error" },
    { start: 4, end: 10, severity: "warning" },
  ]);
});



