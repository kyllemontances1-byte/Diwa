import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  sanitizePreferences,
  savePreferences,
  type StorageLike,
} from "./preferences";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
  };
}

test("loadPreferences returns defaults when storage is empty or malformed", () => {
  const store = createMemoryStorage();
  assert.deepEqual(loadPreferences(store), DEFAULT_PREFERENCES);
  store.setItem("diwa_studio_preferences_v1", "{not valid json");
  assert.deepEqual(loadPreferences(store), DEFAULT_PREFERENCES);
});

test("sanitizePreferences rejects invalid theme, appLanguage, font size, or tab ids", () => {
  const result = sanitizePreferences({
    theme: "neon-purple",
    appLanguage: "klingon",
    showWorkspaceInspector: "yes",
    editorFontSize: "giant",
    lastSettingsTab: "unknown",
  });
  assert.deepEqual(result, DEFAULT_PREFERENCES);
});

test("savePreferences and loadPreferences round-trip valid preferences", () => {
  const store = createMemoryStorage();
  const next = {
    theme: "light" as const,
    appLanguage: "tl" as const,
    showWorkspaceInspector: true,
    editorFontSize: "comfortable" as const,
    lastSettingsTab: "libraries" as const,
  };
  savePreferences(next, store);
  assert.deepEqual(loadPreferences(store), next);
});
