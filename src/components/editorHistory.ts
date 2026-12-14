export interface EditorSnapshot {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

export type HistoryPushMode = "discrete" | "typing-insert" | "typing-delete";

export interface EditorHistoryState {
  past: EditorSnapshot[];
  present: EditorSnapshot;
  future: EditorSnapshot[];
  lastTypingAt: number | null;
  lastTypingGroupKey: "typing-insert" | "typing-delete" | null;
}

export const MAX_HISTORY_STEPS = 200;
export const TYPING_COALESCE_MS = 450;

export function createHistoryState(
  initialValue: string,
  selectionStart = 0,
  selectionEnd = 0
): EditorHistoryState {
  return {
    past: [],
    present: { value: initialValue, selectionStart, selectionEnd },
    future: [],
    lastTypingAt: null,
    lastTypingGroupKey: null,
  };
}

function clampPast(past: EditorSnapshot[]): EditorSnapshot[] {
  if (past.length <= MAX_HISTORY_STEPS) return past;
  return past.slice(past.length - MAX_HISTORY_STEPS);
}

function clampFuture(future: EditorSnapshot[]): EditorSnapshot[] {
  if (future.length <= MAX_HISTORY_STEPS) return future;
  return future.slice(0, MAX_HISTORY_STEPS);
}

export function classifyInputChange(
  prevValue: string,
  nextValue: string,
  inputType?: string
): { mode: HistoryPushMode; endsWord: boolean } {
  if (inputType) {
    if (inputType === "insertFromPaste" || inputType === "deleteByCut" || inputType === "insertFromDrop") {
      return { mode: "discrete", endsWord: true };
    }
  }

  const delta = nextValue.length - prevValue.length;
  if (Math.abs(delta) > 1) {
    return { mode: "discrete", endsWord: true };
  }

  if (delta >= 0) {
    // Check if single inserted character is whitespace/newline to break word bursts cleanly
    const insertedChar = delta === 1 ? findInsertedChar(prevValue, nextValue) : "";
    const endsWord = insertedChar === " " || insertedChar === "\n" || insertedChar === "\t";
    return { mode: "typing-insert", endsWord };
  }

  return { mode: "typing-delete", endsWord: false };
}

function findInsertedChar(prevValue: string, nextValue: string): string {
  let i = 0;
  while (i < prevValue.length && prevValue[i] === nextValue[i]) {
    i++;
  }
  return nextValue[i] ?? "";
}

export function pushHistorySnapshot(
  state: EditorHistoryState,
  next: EditorSnapshot,
  mode: HistoryPushMode = "discrete",
  now = Date.now(),
  endsWord = false
): EditorHistoryState {
  if (next.value === state.present.value) {
    return {
      ...state,
      present: next,
    };
  }

  if (mode === "discrete") {
    return {
      past: clampPast([...state.past, state.present]),
      present: next,
      future: [],
      lastTypingAt: null,
      lastTypingGroupKey: null,
    };
  }

  const canCoalesce =
    state.past.length > 0 &&
    state.lastTypingGroupKey === mode &&
    state.lastTypingAt !== null &&
    now - state.lastTypingAt <= TYPING_COALESCE_MS;

  if (canCoalesce) {
    return {
      past: state.past,
      present: next,
      future: [],
      lastTypingAt: endsWord ? null : now,
      lastTypingGroupKey: endsWord ? null : mode,
    };
  }

  return {
    past: clampPast([...state.past, state.present]),
    present: next,
    future: [],
    lastTypingAt: endsWord ? null : now,
    lastTypingGroupKey: endsWord ? null : mode,
  };
}

export function undoHistory(state: EditorHistoryState): EditorHistoryState {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  return {
    past: state.past.slice(0, -1),
    present: previous,
    future: clampFuture([state.present, ...state.future]),
    lastTypingAt: null,
    lastTypingGroupKey: null,
  };
}

export function redoHistory(state: EditorHistoryState): EditorHistoryState {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    past: clampPast([...state.past, state.present]),
    present: next,
    future: state.future.slice(1),
    lastTypingAt: null,
    lastTypingGroupKey: null,
  };
}

export function canUndo(state: EditorHistoryState): boolean {
  return state.past.length > 0;
}

export function canRedo(state: EditorHistoryState): boolean {
  return state.future.length > 0;
}
