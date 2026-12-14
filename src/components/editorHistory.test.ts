import assert from "node:assert/strict";
import test from "node:test";
import {
  canRedo,
  canUndo,
  classifyInputChange,
  createHistoryState,
  MAX_HISTORY_STEPS,
  pushHistorySnapshot,
  redoHistory,
  undoHistory,
} from "./editorHistory.ts";

test("createHistoryState starts with empty past and future stacks", () => {
  const state = createHistoryState("ipakita 1");
  assert.equal(canUndo(state), false);
  assert.equal(canRedo(state), false);
  assert.equal(state.present.value, "ipakita 1");
});

test("pushHistorySnapshot coalesces rapid typing into word bursts and restores cursor on undo/redo", () => {
  let state = createHistoryState("", 0, 0);

  // Type "abc" within 450ms
  state = pushHistorySnapshot(state, { value: "a", selectionStart: 1, selectionEnd: 1 }, "typing-insert", 1000);
  state = pushHistorySnapshot(state, { value: "ab", selectionStart: 2, selectionEnd: 2 }, "typing-insert", 1100);
  state = pushHistorySnapshot(state, { value: "abc", selectionStart: 3, selectionEnd: 3 }, "typing-insert", 1200);
  // Space ends the word burst
  state = pushHistorySnapshot(state, { value: "abc ", selectionStart: 4, selectionEnd: 4 }, "typing-insert", 1250, true);
  // Next word becomes a separate step
  state = pushHistorySnapshot(state, { value: "abc x", selectionStart: 5, selectionEnd: 5 }, "typing-insert", 1300);

  assert.equal(canUndo(state), true);
  assert.equal(state.past.length, 2);

  state = undoHistory(state);
  assert.equal(state.present.value, "abc ");
  assert.equal(state.present.selectionStart, 4);
  assert.equal(canRedo(state), true);

  state = undoHistory(state);
  assert.equal(state.present.value, "");
  assert.equal(state.present.selectionStart, 0);
  assert.equal(canUndo(state), false);

  state = redoHistory(state);
  assert.equal(state.present.value, "abc ");
  state = redoHistory(state);
  assert.equal(state.present.value, "abc x");
  assert.equal(canRedo(state), false);
});

test("discrete edits create separate undo steps and clear redo future", () => {
  let state = createHistoryState("line1", 5, 5);
  state = pushHistorySnapshot(state, { value: "line1\n    ", selectionStart: 10, selectionEnd: 10 }, "discrete", 100);
  state = pushHistorySnapshot(state, { value: "line1\n    line2", selectionStart: 15, selectionEnd: 15 }, "discrete", 150);

  state = undoHistory(state);
  assert.equal(state.present.value, "line1\n    ");
  assert.equal(canRedo(state), true);

  // New edit clears redo stack
  state = pushHistorySnapshot(state, { value: "line1\n    other", selectionStart: 15, selectionEnd: 15 }, "discrete", 200);
  assert.equal(canRedo(state), false);
});

test("classifyInputChange distinguishes single-char typing, whitespace word boundaries, and paste", () => {
  assert.deepEqual(classifyInputChange("a", "ab"), { mode: "typing-insert", endsWord: false });
  assert.deepEqual(classifyInputChange("ab", "ab "), { mode: "typing-insert", endsWord: true });
  assert.deepEqual(classifyInputChange("ab", "a"), { mode: "typing-delete", endsWord: false });
  assert.deepEqual(classifyInputChange("a", "a pasted"), { mode: "discrete", endsWord: true });
  assert.deepEqual(classifyInputChange("a", "ab", "insertFromPaste"), { mode: "discrete", endsWord: true });
});

test("history stack respects MAX_HISTORY_STEPS bound", () => {
  let state = createHistoryState("0");
  for (let i = 1; i <= MAX_HISTORY_STEPS + 25; i++) {
    state = pushHistorySnapshot(
      state,
      { value: String(i), selectionStart: 1, selectionEnd: 1 },
      "discrete",
      i * 1000
    );
  }
  assert.equal(state.past.length, MAX_HISTORY_STEPS);
});
