import assert from "node:assert/strict";
import test from "node:test";
import { APP_LANGUAGE_OPTIONS } from "../settings/preferences.ts";
import { APP_COPY_BY_LANG, getAppCopy, localizeRuntimeError } from "./translations.ts";

function collectLeafStrings(obj: unknown, path = ""): [string, string][] {
  if (typeof obj === "string") return [[path, obj]];
  if (!obj || typeof obj !== "object") return [];
  const entries: [string, string][] = [];
  for (const [k, v] of Object.entries(obj)) {
    const nextPath = path ? `${path}.${k}` : k;
    if (typeof v === "function") {
      const sample = String(v(3));
      entries.push([`${nextPath}(3)`, sample]);
    } else {
      entries.push(...collectLeafStrings(v, nextPath));
    }
  }
  return entries;
}

test("all app languages have complete non-empty UI translations matching English keys", () => {
  const enEntries = collectLeafStrings(APP_COPY_BY_LANG.en);
  assert.ok(enEntries.length >= 60);

  for (const opt of APP_LANGUAGE_OPTIONS) {
    const copy = getAppCopy(opt.id);
    const entries = collectLeafStrings(copy);
    assert.equal(
      entries.length,
      enEntries.length,
      `Language ${opt.id} has mismatched translation entry count`
    );
    for (const [keyPath, text] of entries) {
      assert.ok(
        text.trim().length > 0,
        `Language ${opt.id} has empty translation at ${keyPath}`
      );
    }
  }
});

test("localizeRuntimeError returns localized diagnostics for all supported languages", () => {
  const sampleErr = {
    kind: "division_by_zero" as const,
    line: 4,
    message: "Division by zero (10 / 0).",
    hint: "Guard the divisor.",
    variables: { x: 10 },
  };
  for (const opt of APP_LANGUAGE_OPTIONS) {
    const localized = localizeRuntimeError(sampleErr, opt.id);
    assert.ok(localized.message.length > 0);
    assert.ok(localized.hint.length > 0);
  }
  assert.match(localizeRuntimeError(sampleErr, "tl").message, /zero/);
  assert.match(localizeRuntimeError(sampleErr, "ja").message, /ゼロ/);
});
