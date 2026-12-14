import assert from "node:assert/strict";
import test from "node:test";
import {
  askGuro,
  checkGuroLessonStep,
  explainEditorContext,
  GURO_LESSONS,
  GURO_QUICK_PROMPTS,
} from "./guro.ts";
import { compileDiwa } from "./index.ts";
import { runConsoleProgram } from "./vm.ts";

test("askGuro answers Tagalog, English, command, typo, and fallback queries completely offline", () => {
  const loopTl = askGuro("paano gumawa ng loop", "tl");
  assert.equal(loopTl.matched, true);
  assert.equal(loopTl.sourceKind, "concept");
  assert.ok(loopTl.snippet && loopTl.snippet.includes("para_sa"));

  const circleEn = askGuro("how to draw circle", "en");
  assert.equal(circleEn.matched, true);
  assert.ok(circleEn.summary.length > 10);

  const eqDiff = askGuro("difference between = and ==", "en");
  assert.equal(eqDiff.matched, true);
  assert.match(eqDiff.title, /=/);
  assert.match(eqDiff.summary, /==/);

  const exactCmd = askGuro("pindutan", "tl");
  assert.equal(exactCmd.matched, true);
  assert.equal(exactCmd.sourceKind, "command");
  assert.ok(exactCmd.variants.length > 0);
  assert.ok(exactCmd.snippet && exactCmd.snippet.includes("pindutan"));

  const whileCmd = askGuro("habang", "tl");
  assert.equal(whileCmd.matched, true);
  assert.ok(whileCmd.syntax);

  const fuzzyTypo = askGuro("ipaktia", "tl");
  assert.equal(fuzzyTypo.matched, true);
  assert.match(fuzzyTypo.title.toLowerCase(), /ipakita|print/);

  const unknown = askGuro("quantum blockchain unicorn spaceship", "en");
  assert.equal(unknown.matched, false);
  assert.equal(unknown.sourceKind, "fallback");
  assert.ok(unknown.relatedQueries.length >= 3);
});

test("askGuro handles live 'explain my code' context intent", () => {
  const broken = 'baryabol puntos = 10\nkung puntos = 10\n    ipakita "Panalo!"';
  const compiled = compileDiwa(broken);
  const res = askGuro("explain my code", "en", {
    source: broken,
    compiled,
    runtimeError: null,
  });
  assert.equal(res.matched, true);
  assert.equal(res.sourceKind, "diagnostic");
  assert.match(res.summary, /==|assign|condition|Line 2/i);
});

test("explainEditorContext catches = vs == in kung, indentation errors, runtime division by zero, and valid AST walkthroughs", () => {
  const eqSource = 'baryabol x = 5\nkung x = 5\n    ipakita "oo"';
  const eqCompiled = compileDiwa(eqSource);
  const eqAnalysis = explainEditorContext(eqSource, eqCompiled, null, "en");
  assert.equal(eqAnalysis.status, "error");
  assert.ok(eqAnalysis.diagnostic);
  assert.equal(eqAnalysis.diagnostic.line, 2);
  assert.ok(eqAnalysis.diagnostic.quickFix);
  assert.equal(eqAnalysis.diagnostic.quickFix.replacement.includes("=="), true);

  const indentSource = 'kung tama\nipakita "walang espasyo"';
  const indentCompiled = compileDiwa(indentSource);
  const indentAnalysis = explainEditorContext(indentSource, indentCompiled, null, "tl");
  assert.equal(indentAnalysis.status, "error");
  assert.ok(indentAnalysis.diagnostic);
  assert.ok(indentAnalysis.diagnostic.explanation.length > 10);

  const divZeroSource = "baryabol a = 10\nbaryabol b = 0\nipakita a / b";
  const divCompiled = compileDiwa(divZeroSource);
  assert.equal(divCompiled.success, true);
  assert.ok(divCompiled.bytecode);
  const run = runConsoleProgram(divCompiled.bytecode);
  assert.ok(run.error);
  const rtAnalysis = explainEditorContext(divZeroSource, divCompiled, run.error, "en", 3);
  assert.equal(rtAnalysis.status, "error");
  assert.ok(rtAnalysis.diagnostic);
  assert.equal(rtAnalysis.diagnostic.line, 3);
  assert.match(rtAnalysis.diagnostic.explanation, /divide by 0|zero/i);
  assert.equal(rtAnalysis.walkthrough.length, 3);
  assert.equal(rtAnalysis.walkthrough[2]?.isFocused, true);
});

test("GURO_LESSONS verify solutions across Tagalog and English dialects and coach incomplete attempts", () => {
  assert.ok(GURO_LESSONS.length >= 3);
  assert.ok(GURO_QUICK_PROMPTS.en.length >= 4);
  assert.ok(GURO_QUICK_PROMPTS.tl.length >= 4);

  // Lesson 1: basics-vars step 0 (Tagalog) & step 1 (English)
  const failVar = checkGuroLessonStep("basics-vars", 0, 'ipakita "Walang var"', "tl");
  assert.equal(failVar.passed, false);

  const passVar = checkGuroLessonStep("basics-vars", 0, 'baryabol pangalan = "Ana"\nipakita "Kumusta {pangalan}"', "tl");
  assert.equal(passVar.passed, true);

  const passEnPrint = checkGuroLessonStep("basics-vars", 1, 'let a = 7\nlet b = 8\nprint "Sum: {a + b}"', "en");
  assert.equal(passEnPrint.passed, true);

  // Lesson 2: control-flow step 0 (kung) & step 1 (loop + if)
  const passIf = checkGuroLessonStep(
    "control-flow",
    0,
    'baryabol edad = 20\nkung edad >= 18\n    ipakita "Matanda na"\nkung_hindi\n    ipakita "Bata pa"',
    "tl"
  );
  assert.equal(passIf.passed, true);

  const passLoopIf = checkGuroLessonStep(
    "control-flow",
    1,
    'for n in range(1, 5)\n    if n % 2 == 0\n        print "{n}"',
    "en"
  );
  assert.equal(passLoopIf.passed, true);

  // Lesson 3: functions-canvas
  const passFnCanvas = checkGuroLessonStep(
    "functions-canvas",
    0,
    'gawa doble x\n    ibalik x * 2\n\nbaryabol r = doble(15)\ngumawa_canvas 300, 160, "#0f172a"\niguhit_bilog 150, 80, r, "#38bdf8", tama',
    "tl"
  );
  assert.equal(passFnCanvas.passed, true);
});

test("in-language guro/teach/explicar/oshiete/ajari built-in aliases execute offline help without blocking variable names", () => {
  const helpRun = compileDiwa('guro "habang"\nteach("canvas")');
  assert.equal(helpRun.success, true);
  assert.ok(helpRun.bytecode);
  const res = runConsoleProgram(helpRun.bytecode);
  assert.equal(res.error, null);
  assert.ok(res.logs.some((line) => line.includes("habang")));
  assert.ok(res.logs.some((line) => line.includes("gumawa_canvas") || line.includes("Canvas")));

  // User variable named `guro` still works as a normal identifier
  const varRun = compileDiwa('baryabol guro = "Bb. Santos"\nipakita guro');
  assert.equal(varRun.success, true);
  assert.ok(varRun.bytecode);
  const varRes = runConsoleProgram(varRun.bytecode);
  assert.equal(varRes.error, null);
  assert.deepEqual(varRes.logs, ["Bb. Santos"]);
});
