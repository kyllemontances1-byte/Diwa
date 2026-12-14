import {
  type CanvasDrawOp,
  compareSemver,
  connectWifiNetwork,
  createDefaultPointerState,
  createInitialVfsState,
  createInitialWifiState,
  DIWA_RUNTIME_VERSION,
  type DiwaChartData,
  type DiwaMenuItem,
  type DiwaNotification,
  type DiwaPointerState,
  type DiwaVfsState,
  type DiwaWifiState,
  ensureVfsParentDirs,
  executeProtectCommand,
  executeVirtualLinuxCommand,
  formatDiwaHelp,
  isLikelyFilePath,
  listWifiNetworks,
  normalizeColorString,
  normalizeDiwaKeyName,
  parseDiwaSpriteDrawOp,
  resolveVfsPath,
  resolveVirtualEndpoint,
  sanitizeDiwaWebUrl,
  unzipArchiveToVfs,
} from "./runtimeHelpers";
import { BUILTIN_ALIASES, tokenizeDiwa } from "./lexer";
import { parseDiwa } from "./parser";
import { compileAst } from "./codegen";
import {
  type DiwaFnRef,
  evalDiwaAdd,
  evalDiwaPureBuiltin,
  formatDiwaValue,
  isDiwaFnRef,
  isPlainDict as isDict,
  resolveDiwaAssetUri,
  strictToNumber,
  unwrapDiwaFnName,
} from "./sharedVmPure";
import type {
  BytecodeProgram,
  DiwaRuntimeError,
  DiwaTestResult,
  DiwaValue,
  RuntimeErrorKind,
} from "./types";

export type {
  CanvasDrawOp,
  DiwaChartData,
  DiwaMenuItem,
  DiwaNotification,
  DiwaPointerState,
  DiwaRuntimeError,
  DiwaTestResult,
  DiwaValue,
  DiwaWifiState,
  RuntimeErrorKind,
};
export { formatDiwaValue };

const SAVE_PREFIX = "diwa_save_";
const HEADLESS_SAVE_STORE = new Map<string, string>();

function defaultSaveWrite(key: string, jsonValue: string): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(`${SAVE_PREFIX}${key}`, jsonValue);
      return;
    }
  } catch {
    // Fallback to memory store
  }
  HEADLESS_SAVE_STORE.set(key, jsonValue);
}

function defaultSaveRead(key: string): string | null {
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(`${SAVE_PREFIX}${key}`);
    }
  } catch {
    // Fallback to memory store
  }
  return HEADLESS_SAVE_STORE.get(key) ?? null;
}

function defaultSaveHas(key: string): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(`${SAVE_PREFIX}${key}`) !== null;
    }
  } catch {
    // Fallback to memory store
  }
  return HEADLESS_SAVE_STORE.has(key);
}

function defaultSaveDelete(key: string): boolean {
  try {
    if (typeof localStorage !== "undefined") {
      const existed = localStorage.getItem(`${SAVE_PREFIX}${key}`) !== null;
      localStorage.removeItem(`${SAVE_PREFIX}${key}`);
      return existed;
    }
  } catch {
    // Fallback to memory store
  }
  return HEADLESS_SAVE_STORE.delete(key);
}

export interface RuntimeHost {
  onPrint: (msg: string, color?: string) => void;
  onSetColor?: (color: string) => void;
  onWebTitle?: (text: string) => void;
  onWebParagraph?: (text: string) => void;
  onWebImage?: (src: string, alt?: string) => void;
  onWebButton?: (
    label: string,
    handlerName: string,
    options?: { id?: string; args?: DiwaValue[]; disabled?: boolean }
  ) => void;
  onUiLabel?: (id: string, text: string, color?: string) => void;
  onSetText?: (id: string, text: string, color?: string) => boolean;
  onSetButton?: (id: string, opts: { label?: string; disabled?: boolean }) => boolean;
  onNavigate?: (target: string) => void;
  onOpenWeb?: (url: string) => void;
  onMenuChange?: (items: DiwaMenuItem[]) => void;
  onFetchOnline?: (url: string) => DiwaValue | null;
  onProtectChange?: (enabled: boolean) => void;
  onClear?: () => void;
  language?: string;
  onSound?: (presetOrFreq: string | number, durationMs?: number) => void;
  onSave?: (key: string, jsonValue: string) => void;
  onLoad?: (key: string) => string | null;
  onHasSave?: (key: string) => boolean;
  onDeleteSave?: (key: string) => boolean;
  onExportSave?: (filename: string, jsonContent: string) => void;
  supportsAsyncDelay?: boolean;
  supportsKeyWait?: boolean;
  supportsFileImport?: boolean;
  supportsAsyncFetch?: boolean;
  onCanvasInit?: (width: number, height: number, bg: string) => void;
  onCanvasDraw?: (op: CanvasDrawOp) => void;
  onStartAnimate?: (handlerName: string, fps: number) => void;
  onStopAnimate?: () => void;
  onPlayMusic?: (presetOrNotes: string, tempoBpm: number, loop: boolean) => void;
  onStopMusic?: () => void;
  getPointerState?: () => DiwaPointerState;
  onPointerStateRead?: () => void;
  isKeyDown?: (key?: string) => boolean;
  isKeyPressed?: (key?: string) => boolean;
  onNotify?: (notif: DiwaNotification) => void;
  onDrawChart?: (chart: DiwaChartData) => void;
  assets?: Record<string, string>;
}

export type ConsoleExecResult =
  | { status: "done" }
  | { status: "waiting_input"; prompt: string }
  | { status: "waiting_key"; prompt: string }
  | { status: "waiting_delay"; ms: number }
  | { status: "waiting_import_file"; prompt: string }
  | { status: "waiting_fetch"; url: string; destPath?: string }
  | { status: "error"; error: DiwaRuntimeError };

export type DebugStepResult =
  | { status: "paused"; line: number; variables: Record<string, DiwaValue> }
  | { status: "done"; line: null; variables: Record<string, DiwaValue> }
  | { status: "waiting_input"; line: number; prompt: string; variables: Record<string, DiwaValue> }
  | { status: "error"; line: number; error: DiwaRuntimeError; variables: Record<string, DiwaValue> };

interface TryFrame {
  catchAddr: number;
  stackDepth: number;
  callDepth: number;
  localsDepth: number;
}

interface VMExecState {
  stack: DiwaValue[];
  callStack: number[];
  tryStack: TryFrame[];
  ip: number;
  host: RuntimeHost;
}

interface DebugSessionState extends VMExecState {
  totalOps: number;
  waitingPrompt: string | null;
}

interface SuspendedVMState {
  stack: DiwaValue[];
  callStack: number[];
  tryStack: TryFrame[];
  ip: number;
  host: RuntimeHost;
  prompt: string;
  fetchUrl?: string;
}

interface LexFrame {
  vars: Record<string, DiwaValue>;
  parent: LexFrame | null;
}

type StepInstrOutcome =
  | { kind: "continue" }
  | { kind: "done" }
  | { kind: "waiting_input"; prompt: string; instrIndex: number }
  | { kind: "waiting_key"; prompt: string; instrIndex: number }
  | { kind: "waiting_delay"; ms: number; instrIndex: number }
  | { kind: "waiting_import_file"; prompt: string; instrIndex: number }
  | { kind: "waiting_fetch"; url: string; destPath?: string; instrIndex: number }
  | { kind: "error"; error: DiwaRuntimeError };

export class DiwaVM {
  private program: BytecodeProgram;
  private globals: Record<string, DiwaValue> = {};
  private localsStack: LexFrame[] = [];
  private closureRefs = new Map<string, DiwaFnRef>();
  private cbCounter = 0;
  private maxOpsPerTick = 30000;
  private inputQueue: string[] = [];
  private suspended: SuspendedVMState | null = null;
  private debugSession: DebugSessionState | null = null;
  private allowSuspend = false;
  private timerStartMs = performance.now();
  private virtualDelayMs = 0;
  private vfs: DiwaVfsState = createInitialVfsState();
  private seededVfsFiles: [string, string][] = [];
  private wifi: DiwaWifiState = createInitialWifiState();
  private menuItems: DiwaMenuItem[] = [];
  private protectedMode = false;
  private onlineCache = new Map<string, string>();
  private notifyCounter = 0;
  private chartCounter = 0;
  private uiLabelCounter = 0;
  private uiButtonCounter = 0;
  private uiElements = new Map<
    string,
    { kind: "label" | "button"; text: string; color?: string; disabled?: boolean }
  >();

  constructor(program: BytecodeProgram, queuedInputs: string[] = []) {
    this.program = program;
    this.inputQueue = [...queuedInputs];
  }

  public seedVfsFile(filePath: string, content: string): void {
    const resolved = resolveVfsPath(this.vfs.cwd, filePath);
    this.seededVfsFiles.push([resolved, content]);
    ensureVfsParentDirs(this.vfs, resolved);
    this.vfs.files.set(resolved, content);
  }

  public getVfsFiles(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of this.vfs.files.entries()) {
      out[k] = v;
    }
    return out;
  }

  public getMenuItems(): DiwaMenuItem[] {
    return this.menuItems.map((m) => ({ ...m }));
  }

  public isProtectedMode(): boolean {
    return this.protectedMode;
  }

  public getWifiState(): DiwaWifiState {
    return {
      connectedSsid: this.wifi.connectedSsid,
      ipAddress: this.wifi.ipAddress,
      networks: this.wifi.networks.map((n) => ({ ...n })),
    };
  }

  private resetRuntimeSubsystems(): void {
    this.vfs = createInitialVfsState();
    for (const [p, c] of this.seededVfsFiles) {
      ensureVfsParentDirs(this.vfs, p);
      this.vfs.files.set(p, c);
    }
    this.wifi = createInitialWifiState();
    this.menuItems = [];
    this.protectedMode = false;
    this.onlineCache = new Map();
    this.closureRefs.clear();
    this.cbCounter = 0;
    this.uiLabelCounter = 0;
    this.uiButtonCounter = 0;
    this.uiElements.clear();
  }

  private registerFnCallback(fnArg: DiwaValue | undefined): string {
    if (isDiwaFnRef(fnArg)) {
      if (fnArg.__diwa_env) {
        const handle = `__diwa_cb_${++this.cbCounter}`;
        this.closureRefs.set(handle, fnArg);
        return handle;
      }
      return fnArg.__diwa_fn;
    }
    return unwrapDiwaFnName(fnArg).trim();
  }

  public getVariables(): Record<string, DiwaValue> {
    const clean: Record<string, DiwaValue> = {};
    for (const [k, v] of Object.entries(this.globals)) {
      if (!k.startsWith("__diwa_")) clean[k] = v;
    }
    return clean;
  }

  public getRuntimeSnapshot(): Record<string, DiwaValue> {
    const snapshot = this.getVariables();
    const visitFrame = (frame: LexFrame | null) => {
      if (!frame) return;
      visitFrame(frame.parent);
      for (const [k, v] of Object.entries(frame.vars)) {
        if (!k.startsWith("__diwa_")) snapshot[k] = v;
      }
    };
    for (const frame of this.localsStack) {
      visitFrame(frame);
    }
    return snapshot;
  }

  private getLineForIp(instrIndex: number): number {
    const line = this.program.lineMap?.[instrIndex];
    return typeof line === "number" && line > 0 ? line : 1;
  }

  private getFileForIp(instrIndex: number): string | undefined {
    return this.program.fileMap?.[instrIndex];
  }

  private createRuntimeErrorObj(
    kind: RuntimeErrorKind,
    instrIndex: number,
    message: string,
    hint: string
  ): DiwaRuntimeError {
    const file = this.getFileForIp(instrIndex);
    return {
      kind,
      line: this.getLineForIp(instrIndex),
      ...(file ? { file } : {}),
      message,
      hint,
      variables: this.getRuntimeSnapshot(),
    };
  }

  public runConsoleStart(host: RuntimeHost): ConsoleExecResult {
    this.globals = {};
    this.localsStack = [];
    this.allowSuspend = true;
    this.suspended = null;
    this.debugSession = null;
    this.timerStartMs = performance.now();
    this.virtualDelayMs = 0;
    this.resetRuntimeSubsystems();
    return this.executeLoop(this.program.startEntry, host, [], [], []);
  }

  public runFunctionByName(
    fnName: string,
    host: RuntimeHost,
    args: DiwaValue[] = []
  ): ConsoleExecResult {
    const closure = this.closureRefs.get(fnName);
    const resolvedName = closure ? closure.__diwa_fn : fnName;
    const fn = this.program.functions[resolvedName];
    if (!fn) return { status: "done" };
    this.allowSuspend = true;
    this.suspended = null;
    this.debugSession = null;
    const vars: Record<string, DiwaValue> = {};
    for (let p = 0; p < fn.params.length; p++) {
      vars[fn.params[p]] = args[p] === undefined ? 0 : args[p];
    }
    const parent = (closure?.__diwa_env as LexFrame | null | undefined) ?? null;
    this.localsStack = [{ vars, parent }];
    return this.executeLoop(fn.entryAddr + fn.params.length, host, [], [], []);
  }

  public runTests(host?: RuntimeHost): DiwaTestResult[] {
    const tests = this.program.tests ?? [];
    const results: DiwaTestResult[] = [];
    for (const tst of tests) {
      const t0 = performance.now();
      const logs: string[] = [];
      this.globals = {};
      this.localsStack = [];
      this.allowSuspend = false;
      this.suspended = null;
      this.debugSession = null;
      this.timerStartMs = performance.now();
      this.virtualDelayMs = 0;
      this.resetRuntimeSubsystems();

      const testHost: RuntimeHost = {
        ...host,
        onPrint: (msg, color) => {
          logs.push(msg);
          host?.onPrint?.(msg, color);
        },
        onClear: () => {
          logs.length = 0;
          host?.onClear?.();
        },
      };

      const res = this.executeLoop(tst.entryAddr, testHost, [], [], []);
      const durationMs = Number((performance.now() - t0).toFixed(2));
      if (res.status === "error") {
        results.push({
          name: tst.name,
          passed: false,
          line: tst.line,
          ...(tst.file ? { file: tst.file } : {}),
          durationMs,
          logs,
          error: `${res.error.message} (line ${res.error.line})`,
        });
      } else {
        results.push({
          name: tst.name,
          passed: true,
          line: tst.line,
          ...(tst.file ? { file: tst.file } : {}),
          durationMs,
          logs,
        });
      }
    }
    return results;
  }

  public submitConsoleInput(value: string): ConsoleExecResult {
    if (!this.suspended) return { status: "done" };
    const { stack, callStack, tryStack, ip, host } = this.suspended;
    this.suspended = null;
    this.allowSuspend = true;
    stack.push(value);
    return this.executeLoop(ip, host, stack, callStack, tryStack);
  }

  public submitKeyInput(key: string): ConsoleExecResult {
    return this.submitConsoleInput(key);
  }

  public resumeDelay(): ConsoleExecResult {
    if (!this.suspended) return { status: "done" };
    const { stack, callStack, tryStack, ip, host } = this.suspended;
    this.suspended = null;
    this.allowSuspend = true;
    stack.push(0);
    return this.executeLoop(ip, host, stack, callStack, tryStack);
  }

  public submitImportedSave(value: DiwaValue): ConsoleExecResult {
    if (!this.suspended) return { status: "done" };
    const { stack, callStack, tryStack, ip, host } = this.suspended;
    this.suspended = null;
    this.allowSuspend = true;
    stack.push(value);
    return this.executeLoop(ip, host, stack, callStack, tryStack);
  }

  public submitFetchResult(data: string | null, destPath?: string): ConsoleExecResult {
    if (!this.suspended) return { status: "done" };
    const { stack, callStack, tryStack, ip, host, fetchUrl } = this.suspended;
    this.suspended = null;
    this.allowSuspend = true;
    if (data !== null) {
      if (fetchUrl) this.onlineCache.set(fetchUrl, data);
      if (destPath) {
        const resolved = resolveVfsPath(this.vfs.cwd, destPath);
        ensureVfsParentDirs(this.vfs, resolved);
        this.vfs.files.set(resolved, data);
      }
    }
    stack.push(data);
    return this.executeLoop(ip, host, stack, callStack, tryStack);
  }

  /**
   * Starts a line-by-line debugging session paused before the first executable line.
   */
  public startDebugSession(host: RuntimeHost): DebugStepResult {
    this.globals = {};
    this.localsStack = [];
    this.suspended = null;
    this.allowSuspend = true;
    this.timerStartMs = performance.now();
    this.virtualDelayMs = 0;
    this.resetRuntimeSubsystems();

    const entry = this.program.startEntry;
    const insts = this.program.instructions;
    if (insts.length === 0 || entry >= insts.length || insts[entry]?.op === "HALT") {
      this.debugSession = null;
      return {
        status: "done",
        line: null,
        variables: this.getRuntimeSnapshot(),
      };
    }

    this.debugSession = {
      stack: [],
      callStack: [],
      tryStack: [],
      ip: entry,
      host,
      totalOps: 0,
      waitingPrompt: null,
    };

    return {
      status: "paused",
      line: this.getLineForIp(entry),
      variables: this.getRuntimeSnapshot(),
    };
  }

  /**
   * Executes bytecode instructions until execution moves to a different source line,
   * awaits console input, halts, or hits a runtime error.
   */
  public stepNextLine(): DebugStepResult {
    const sess = this.debugSession;
    if (!sess) {
      return {
        status: "done",
        line: null,
        variables: this.getRuntimeSnapshot(),
      };
    }

    if (sess.waitingPrompt !== null) {
      return {
        status: "waiting_input",
        line: this.getLineForIp(sess.ip),
        prompt: sess.waitingPrompt,
        variables: this.getRuntimeSnapshot(),
      };
    }

    const insts = this.program.instructions;
    const startLine = this.getLineForIp(sess.ip);

    while (sess.ip >= 0 && sess.ip < insts.length) {
      if (sess.totalOps >= this.maxOpsPerTick) {
        const err = this.createRuntimeErrorObj(
          "infinite_loop",
          sess.ip,
          "Execution stopped: loop exceeded 30,000 operations.",
          "Update the loop condition or add a break / tigil statement so the loop can finish."
        );
        this.debugSession = null;
        return {
          status: "error",
          line: err.line,
          error: err,
          variables: err.variables,
        };
      }

      sess.totalOps++;
      const outcome = this.stepOneInstruction(sess);
      if (outcome.kind === "done") {
        this.debugSession = null;
        return {
          status: "done",
          line: null,
          variables: this.getRuntimeSnapshot(),
        };
      }
      if (outcome.kind === "error") {
        this.debugSession = null;
        return {
          status: "error",
          line: outcome.error.line,
          error: outcome.error,
          variables: outcome.error.variables,
        };
      }
      if (outcome.kind === "waiting_input" || outcome.kind === "waiting_key") {
        sess.waitingPrompt = outcome.prompt;
        return {
          status: "waiting_input",
          line: this.getLineForIp(outcome.instrIndex),
          prompt: outcome.prompt,
          variables: this.getRuntimeSnapshot(),
        };
      }
      if (outcome.kind === "waiting_delay") {
        sess.stack.push(0);
      } else if (outcome.kind === "waiting_import_file" || outcome.kind === "waiting_fetch") {
        sess.stack.push(null);
      }

      if (sess.ip < 0 || sess.ip >= insts.length || insts[sess.ip]?.op === "HALT") {
        this.debugSession = null;
        return {
          status: "done",
          line: null,
          variables: this.getRuntimeSnapshot(),
        };
      }

      const nextLine = this.getLineForIp(sess.ip);
      if (nextLine !== startLine) {
        return {
          status: "paused",
          line: nextLine,
          variables: this.getRuntimeSnapshot(),
        };
      }
    }

    this.debugSession = null;
    return {
      status: "done",
      line: null,
      variables: this.getRuntimeSnapshot(),
    };
  }

  public submitDebugInput(value: string): DebugStepResult {
    const sess = this.debugSession;
    if (!sess || sess.waitingPrompt === null) {
      return {
        status: "done",
        line: null,
        variables: this.getRuntimeSnapshot(),
      };
    }
    sess.waitingPrompt = null;
    sess.stack.push(value);
    return this.stepNextLine();
  }

  public continueDebugExecution(breakpoints?: ReadonlySet<number>): DebugStepResult {
    const sess = this.debugSession;
    if (!sess) {
      return {
        status: "done",
        line: null,
        variables: this.getRuntimeSnapshot(),
      };
    }
    if (sess.waitingPrompt !== null) {
      return {
        status: "waiting_input",
        line: this.getLineForIp(sess.ip),
        prompt: sess.waitingPrompt,
        variables: this.getRuntimeSnapshot(),
      };
    }

    const insts = this.program.instructions;
    const pausedStartLine = this.getLineForIp(sess.ip);
    let leftStartLine = false;
    let ops = 0;
    let lastInstrIndex = sess.ip;

    while (sess.ip >= 0 && sess.ip < insts.length && ops < this.maxOpsPerTick) {
      ops++;
      lastInstrIndex = sess.ip;
      const outcome = this.stepOneInstruction(sess);
      if (outcome.kind === "done") {
        this.debugSession = null;
        return { status: "done", line: null, variables: this.getRuntimeSnapshot() };
      }
      if (outcome.kind === "error") {
        this.debugSession = null;
        return {
          status: "error",
          line: outcome.error.line,
          error: outcome.error,
          variables: outcome.error.variables,
        };
      }
      if (outcome.kind === "waiting_input" || outcome.kind === "waiting_key") {
        sess.waitingPrompt = outcome.prompt;
        return {
          status: "waiting_input",
          line: this.getLineForIp(outcome.instrIndex),
          prompt: outcome.prompt,
          variables: this.getRuntimeSnapshot(),
        };
      }
      if (outcome.kind === "waiting_delay") {
        sess.stack.push(0);
      } else if (outcome.kind === "waiting_import_file" || outcome.kind === "waiting_fetch") {
        sess.stack.push(null);
      }

      if (sess.ip < 0 || sess.ip >= insts.length || insts[sess.ip]?.op === "HALT") {
        this.debugSession = null;
        return { status: "done", line: null, variables: this.getRuntimeSnapshot() };
      }

      const nextLine = this.getLineForIp(sess.ip);
      if (nextLine !== pausedStartLine) {
        leftStartLine = true;
      }
      if (breakpoints && breakpoints.size > 0 && leftStartLine && breakpoints.has(nextLine)) {
        return {
          status: "paused",
          line: nextLine,
          variables: this.getRuntimeSnapshot(),
        };
      }
    }

    if (ops >= this.maxOpsPerTick) {
      const err = this.createRuntimeErrorObj(
        "infinite_loop",
        lastInstrIndex,
        "Execution stopped: loop exceeded 30,000 operations.",
        "Update the loop condition or add a break / tigil statement so the loop can finish."
      );
      this.debugSession = null;
      return { status: "error", line: err.line, error: err, variables: err.variables };
    }

    this.debugSession = null;
    return { status: "done", line: null, variables: this.getRuntimeSnapshot() };
  }

  public evaluateWatchExpression(
    exprSource: string
  ): { ok: true; value: DiwaValue; formatted: string } | { ok: false; error: string } {
    const trimmed = exprSource.trim();
    if (!trimmed) {
      return { ok: false, error: "Empty watch expression." };
    }
    const lexed = tokenizeDiwa(`__diwa_watch_res = (${trimmed})`);
    const functionArities = new Map<string, number>();
    for (const fn of Object.values(this.program.functions)) {
      functionArities.set(fn.name, fn.params.length);
    }
    const dictVars = new Set<string>();
    for (const [k, v] of Object.entries(this.globals)) {
      if (isDict(v)) dictVars.add(k);
    }
    const collectFrameDicts = (frame: LexFrame | null) => {
      if (!frame) return;
      collectFrameDicts(frame.parent);
      for (const [k, v] of Object.entries(frame.vars)) {
        if (isDict(v)) dictVars.add(k);
      }
    };
    for (const frame of this.localsStack) {
      collectFrameDicts(frame);
    }
    const parsed = parseDiwa(lexed.tokens, { functionArities, dictVars });
    if (!parsed.ast || parsed.errors.length > 0) {
      return {
        ok: false,
        error: parsed.errors[0]?.message ?? "Invalid watch expression.",
      };
    }

    const { bytecode } = compileAst(parsed.ast);
    const mergedFunctions: BytecodeProgram["functions"] = {};
    const offset = bytecode.instructions.length;
    for (const [fnName, fnDef] of Object.entries(this.program.functions)) {
      mergedFunctions[fnName] = { ...fnDef, entryAddr: fnDef.entryAddr + offset };
    }
    const shiftedOriginal = this.program.instructions.map((inst) => {
      if (inst.op === "JMP" || inst.op === "JMP_IF_FALSE") {
        return { ...inst, addr: inst.addr + offset };
      }
      if (inst.op === "TRY_PUSH") {
        return { ...inst, catchAddr: inst.catchAddr + offset };
      }
      return inst;
    });

    const combinedProg: BytecodeProgram = {
      instructions: [...bytecode.instructions, ...shiftedOriginal],
      startEntry: 0,
      functions: mergedFunctions,
    };

    const clonedFrames = new Map<LexFrame, LexFrame>();
    const cloneVal = (v: DiwaValue): DiwaValue => {
      if (isDiwaFnRef(v)) {
        const envCopy = v.__diwa_env ? cloneLexFrame(v.__diwa_env as LexFrame) : undefined;
        return {
          __diwa_fn: v.__diwa_fn,
          ...(envCopy ? { __diwa_env: envCopy } : {}),
        } as unknown as DiwaValue;
      }
      try {
        return JSON.parse(JSON.stringify(v)) as DiwaValue;
      } catch {
        return v;
      }
    };
    const cloneLexFrame = (frame: LexFrame | null): LexFrame | null => {
      if (!frame) return null;
      const cached = clonedFrames.get(frame);
      if (cached) return cached;
      const copy: LexFrame = { vars: {}, parent: null };
      clonedFrames.set(frame, copy);
      copy.parent = cloneLexFrame(frame.parent);
      for (const [k, v] of Object.entries(frame.vars)) {
        copy.vars[k] = cloneVal(v);
      }
      return copy;
    };

    const watchVm = new DiwaVM(combinedProg);
    watchVm.maxOpsPerTick = 4000;
    watchVm.allowSuspend = false;
    for (const [k, v] of Object.entries(this.globals)) {
      watchVm.globals[k] = cloneVal(v);
    }
    watchVm.localsStack = this.localsStack.map((frame) => cloneLexFrame(frame)!);

    const res = watchVm.executeLoop(
      0,
      { onPrint: () => {} },
      [],
      [],
      []
    );
    if (res.status === "error") {
      return { ok: false, error: res.error.message };
    }
    const topFrame = watchVm.localsStack[watchVm.localsStack.length - 1];
    const value: DiwaValue =
      topFrame && "__diwa_watch_res" in topFrame.vars
        ? topFrame.vars.__diwa_watch_res
        : "__diwa_watch_res" in watchVm.globals
          ? watchVm.globals.__diwa_watch_res
          : null;
    return {
      ok: true,
      value,
      formatted: formatDiwaValue(value),
    };
  }

  private getVar(name: string): DiwaValue {
    let cur: LexFrame | null = this.localsStack[this.localsStack.length - 1] ?? null;
    while (cur) {
      if (Object.prototype.hasOwnProperty.call(cur.vars, name)) return cur.vars[name];
      cur = cur.parent;
    }
    if (Object.prototype.hasOwnProperty.call(this.globals, name)) return this.globals[name];
    if (this.program.functions[name]) {
      return { __diwa_fn: name } as unknown as DiwaValue;
    }
    return 0;
  }

  private setVar(name: string, val: DiwaValue, local = false) {
    const top = this.localsStack[this.localsStack.length - 1];
    if (top) {
      if (local || name.startsWith("__diwa_")) {
        top.vars[name] = val;
        return;
      }
      let cur: LexFrame | null = top;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.vars, name)) {
          cur.vars[name] = val;
          return;
        }
        cur = cur.parent;
      }
      if (Object.prototype.hasOwnProperty.call(this.globals, name)) {
        this.globals[name] = val;
      } else {
        top.vars[name] = val;
      }
    } else {
      this.globals[name] = val;
    }
  }

  private dispatchRuntimeError(state: VMExecState, error: DiwaRuntimeError): StepInstrOutcome {
    if (error.kind !== "infinite_loop" && state.tryStack.length > 0) {
      const frame = state.tryStack.pop()!;
      state.stack.length = frame.stackDepth;
      state.callStack.length = frame.callDepth;
      this.localsStack.length = frame.localsDepth;
      state.stack.push(error.message);
      state.ip = frame.catchAddr;
      return { kind: "continue" };
    }
    return { kind: "error", error };
  }

  private invokeDynamicFunction(
    state: VMExecState,
    fnTarget: string | DiwaFnRef,
    args: DiwaValue[],
    instrIndex: number
  ): StepInstrOutcome {
    const closureRef = isDiwaFnRef(fnTarget) ? fnTarget : undefined;
    const fnName = closureRef ? closureRef.__diwa_fn : String(fnTarget);
    if (state.callStack.length >= 256) {
      return this.dispatchRuntimeError(
        state,
        this.createRuntimeErrorObj(
          "stack_overflow",
          instrIndex,
          `Maximum call stack depth (256) exceeded calling "${fnName}".`,
          `Check the termination condition or base case in "${fnName}".`
        )
      );
    }
    const fn = this.program.functions[fnName];
    if (!fn) {
      state.stack.push(null);
      return { kind: "continue" };
    }
    const vars: Record<string, DiwaValue> = {};
    for (let p = 0; p < fn.params.length; p++) {
      vars[fn.params[p]] = args[p] === undefined ? 0 : args[p];
    }
    const parent = (closureRef?.__diwa_env as LexFrame | null | undefined) ?? null;
    this.localsStack.push({ vars, parent });
    state.callStack.push(state.ip);
    state.ip = fn.entryAddr + fn.params.length;
    return { kind: "continue" };
  }

  private executeLoop(
    entry: number,
    host: RuntimeHost,
    stack: DiwaValue[],
    callStack: number[],
    tryStack: TryFrame[]
  ): ConsoleExecResult {
    const state: VMExecState = { stack, callStack, tryStack, ip: entry, host };
    let lastInstrIndex = entry;
    let ops = 0;
    const insts = this.program.instructions;

    while (state.ip >= 0 && state.ip < insts.length && ops < this.maxOpsPerTick) {
      ops++;
      lastInstrIndex = state.ip;
      const outcome = this.stepOneInstruction(state);
      if (outcome.kind === "done") return { status: "done" };
      if (outcome.kind === "error") return { status: "error", error: outcome.error };
      if (
        outcome.kind === "waiting_input" ||
        outcome.kind === "waiting_key" ||
        outcome.kind === "waiting_delay" ||
        outcome.kind === "waiting_import_file" ||
        outcome.kind === "waiting_fetch"
      ) {
        const prompt =
          outcome.kind === "waiting_delay" || outcome.kind === "waiting_fetch" ? "" : outcome.prompt;
        this.suspended = {
          stack: state.stack,
          callStack: state.callStack,
          tryStack: state.tryStack,
          ip: state.ip,
          host: state.host,
          prompt,
          ...(outcome.kind === "waiting_fetch" ? { fetchUrl: outcome.url } : {}),
        };
        if (outcome.kind === "waiting_key") return { status: "waiting_key", prompt };
        if (outcome.kind === "waiting_delay") return { status: "waiting_delay", ms: outcome.ms };
        if (outcome.kind === "waiting_import_file") return { status: "waiting_import_file", prompt };
        if (outcome.kind === "waiting_fetch") {
          return { status: "waiting_fetch", url: outcome.url, destPath: outcome.destPath };
        }
        return { status: "waiting_input", prompt };
      }
    }

    if (ops >= this.maxOpsPerTick) {
      return {
        status: "error",
        error: this.createRuntimeErrorObj(
          "infinite_loop",
          lastInstrIndex,
          "Execution stopped: loop exceeded 30,000 operations.",
          "Update the loop condition or add a break / tigil statement so the loop can finish."
        ),
      };
    }
    return { status: "done" };
  }

  private stepOneInstruction(state: VMExecState): StepInstrOutcome {
    const insts = this.program.instructions;
    if (state.ip < 0 || state.ip >= insts.length) return { kind: "done" };

    const lastInstrIndex = state.ip;
    const inst = insts[state.ip++];
    const { stack, callStack, host } = state;

    switch (inst.op) {
      case "PUSH_NUM":
        stack.push(inst.val);
        break;
      case "PUSH_STR":
        stack.push(inst.val);
        break;
      case "PUSH_BOOL":
        stack.push(inst.val);
        break;
      case "PUSH_NULL":
        stack.push(null);
        break;
      case "MAKE_ARRAY": {
        const arr: DiwaValue[] = [];
        for (let i = 0; i < inst.count; i++) {
          const popped = stack.pop();
          arr.unshift(popped === undefined ? 0 : popped);
        }
        stack.push(arr);
        break;
      }
      case "MAKE_DICT": {
        const obj: { [key: string]: DiwaValue } = {};
        const vals: DiwaValue[] = [];
        for (let i = 0; i < inst.keys.length; i++) {
          const popped = stack.pop();
          vals.unshift(popped === undefined ? 0 : popped);
        }
        for (let i = 0; i < inst.keys.length; i++) {
          obj[inst.keys[i]] = vals[i];
        }
        stack.push(obj);
        break;
      }
      case "ITER_PREP": {
        const target = stack.pop();
        if (isDict(target)) {
          stack.push(Object.keys(target));
        } else {
          stack.push(target ?? []);
        }
        break;
      }
      case "INDEX_GET": {
        const rawKey = stack.pop();
        const target = stack.pop();
        if (Array.isArray(target)) {
          const rawNum = Number(rawKey ?? NaN);
          const idx = Math.trunc(rawNum);
          const resolved = idx < 0 ? target.length + idx : idx;
          if (!Number.isFinite(rawNum) || resolved < 0 || resolved >= target.length) {
            const rangeHint =
              target.length === 0
                ? "This list is empty ([]), so no indices exist yet."
                : `Valid indices for this list are 0 to ${target.length - 1} (length ${target.length}).`;
            return this.dispatchRuntimeError(
              state,
              this.createRuntimeErrorObj(
                "index_out_of_bounds",
                lastInstrIndex,
                `List index ${Number.isFinite(rawNum) ? idx : formatDiwaValue(rawKey ?? "")} is out of bounds (list length is ${target.length}).`,
                rangeHint
              )
            );
          }
          stack.push(target[resolved]);
        } else if (typeof target === "string") {
          const rawNum = Number(rawKey ?? NaN);
          const idx = Math.trunc(rawNum);
          const resolved = idx < 0 ? target.length + idx : idx;
          if (!Number.isFinite(rawNum) || resolved < 0 || resolved >= target.length) {
            const rangeHint =
              target.length === 0
                ? 'This text is empty (""), so no character positions exist.'
                : `Valid character indices are 0 to ${target.length - 1} (length ${target.length}).`;
            return this.dispatchRuntimeError(
              state,
              this.createRuntimeErrorObj(
                "index_out_of_bounds",
                lastInstrIndex,
                `String index ${Number.isFinite(rawNum) ? idx : formatDiwaValue(rawKey ?? "")} is out of bounds (text length is ${target.length}).`,
                rangeHint
              )
            );
          }
          stack.push(target[resolved]);
        } else if (isDict(target)) {
          const key = String(rawKey ?? "");
          if (!Object.prototype.hasOwnProperty.call(target, key)) {
            const existingKeys = Object.keys(target);
            const keyHint =
              existingKeys.length > 0
                ? `Available keys: ${existingKeys.join(", ")}. Initialize "${key}" or check with contains / laman first.`
                : `This dictionary is empty. Assign "${key}" before reading it.`;
            return this.dispatchRuntimeError(
              state,
              this.createRuntimeErrorObj(
                "missing_key",
                lastInstrIndex,
                `Missing dictionary key "${key}".`,
                keyHint
              )
            );
          }
          stack.push(target[key]);
        } else {
          return this.dispatchRuntimeError(
            state,
            this.createRuntimeErrorObj(
              "invalid_index_target",
              lastInstrIndex,
              `Cannot access index "${formatDiwaValue(rawKey ?? 0)}" on a ${target === null ? "null" : typeof target} value.`,
              "Ensure the variable is a list, string, or dictionary before indexing."
            )
          );
        }
        break;
      }
      case "INDEX_SET": {
        const rawVal = stack.pop();
        const val = rawVal === undefined ? 0 : rawVal;
        const rawKey = stack.pop();
        const target = stack.pop();
        if (Array.isArray(target)) {
          const rawNum = Number(rawKey ?? NaN);
          const idx = Math.trunc(rawNum);
          const resolved = idx < 0 ? target.length + idx : idx;
          if (!Number.isFinite(rawNum) || resolved < 0 || resolved >= target.length) {
            return this.dispatchRuntimeError(
              state,
              this.createRuntimeErrorObj(
                "index_out_of_bounds",
                lastInstrIndex,
                `Cannot assign list index ${Number.isFinite(rawNum) ? idx : formatDiwaValue(rawKey ?? "")} (list length is ${target.length}).`,
                "Use push / idagdag to append new items, or assign an existing index."
              )
            );
          }
          target[resolved] = val;
        } else if (isDict(target)) {
          target[String(rawKey ?? "")] = val;
        } else {
          return this.dispatchRuntimeError(
            state,
            this.createRuntimeErrorObj(
              "invalid_index_target",
              lastInstrIndex,
              `Cannot assign index "${formatDiwaValue(rawKey ?? 0)}" on a ${target === null ? "null" : typeof target} value.`,
              "Only lists and dictionaries support indexed assignment."
            )
          );
        }
        break;
      }
      case "LOAD":
        stack.push(this.getVar(inst.name));
        break;
      case "STORE": {
        const val = stack.pop();
        this.setVar(inst.name, val === undefined ? 0 : val, Boolean(inst.local));
        break;
      }
      case "ADD": {
        const rawB = stack.pop();
        const rawA = stack.pop();
        stack.push(evalDiwaAdd(rawA, rawB));
        break;
      }
      case "SUB": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        stack.push(a - b);
        break;
      }
      case "MUL": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        stack.push(a * b);
        break;
      }
      case "DIV": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        if (b === 0) {
          return this.dispatchRuntimeError(
            state,
            this.createRuntimeErrorObj(
              "division_by_zero",
              lastInstrIndex,
              `Division by zero (${a} / 0).`,
              "Guard the divisor with an if / kung check or ensure it is non-zero before dividing."
            )
          );
        }
        stack.push(a / b);
        break;
      }
      case "MOD": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        if (b === 0) {
          return this.dispatchRuntimeError(
            state,
            this.createRuntimeErrorObj(
              "modulo_by_zero",
              lastInstrIndex,
              `Modulo by zero (${a} % 0).`,
              "Ensure the right-hand divisor is non-zero before computing a remainder."
            )
          );
        }
        stack.push(a % b);
        break;
      }
      case "EQ": {
        const b = stack.pop();
        const a = stack.pop();
        stack.push(a === b);
        break;
      }
      case "NEQ": {
        const b = stack.pop();
        const a = stack.pop();
        stack.push(a !== b);
        break;
      }
      case "LT": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        stack.push(a < b);
        break;
      }
      case "LTE": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        stack.push(a <= b);
        break;
      }
      case "GT": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        stack.push(a > b);
        break;
      }
      case "GTE": {
        const b = Number(stack.pop() ?? 0);
        const a = Number(stack.pop() ?? 0);
        stack.push(a >= b);
        break;
      }
      case "AND": {
        const b = Boolean(stack.pop());
        const a = Boolean(stack.pop());
        stack.push(a && b);
        break;
      }
      case "OR": {
        const b = Boolean(stack.pop());
        const a = Boolean(stack.pop());
        stack.push(a || b);
        break;
      }
      case "NOT":
        stack.push(!Boolean(stack.pop()));
        break;
      case "NEG":
        stack.push(-Number(stack.pop() ?? 0));
        break;
      case "JMP":
        state.ip = inst.addr;
        break;
      case "JMP_IF_FALSE": {
        const cond = stack.pop();
        if (!cond) state.ip = inst.addr;
        break;
      }
      case "TRY_PUSH":
        state.tryStack.push({
          catchAddr: inst.catchAddr,
          stackDepth: stack.length,
          callDepth: callStack.length,
          localsDepth: this.localsStack.length,
        });
        break;
      case "TRY_POP":
        state.tryStack.pop();
        break;
      case "THROW": {
        const raw = stack.pop();
        const msg = raw === undefined || raw === null ? "Runtime error" : formatDiwaValue(raw);
        return this.dispatchRuntimeError(
          state,
          this.createRuntimeErrorObj(
            "custom_error",
            lastInstrIndex,
            msg,
            "Catch this error with subukan / saluhin or verify inputs before throwing."
          )
        );
      }
      case "MAKE_CLOSURE": {
        const topEnv = this.localsStack[this.localsStack.length - 1] ?? null;
        const closure = {
          __diwa_fn: inst.fnName,
          ...(topEnv ? { __diwa_env: topEnv } : {}),
        } as unknown as DiwaValue;
        if (inst.bindName) {
          this.setVar(inst.bindName, closure, true);
        } else {
          stack.push(closure);
        }
        break;
      }
      case "CALL_FN": {
        if (callStack.length >= 256) {
          return this.dispatchRuntimeError(
            state,
            this.createRuntimeErrorObj(
              "stack_overflow",
              lastInstrIndex,
              `Maximum call stack depth (256) exceeded calling "${inst.name}".`,
              `Check the termination condition or base case in "${inst.name}".`
            )
          );
        }
        let closureRef: DiwaFnRef | undefined;
        let fn = undefined;
        const maybeRef = this.getVar(inst.name);
        if (isDiwaFnRef(maybeRef) && this.program.functions[maybeRef.__diwa_fn]) {
          closureRef = maybeRef;
          fn = this.program.functions[maybeRef.__diwa_fn];
        } else {
          fn = this.program.functions[inst.name];
        }
        if (!fn) {
          for (let i = 0; i < inst.argc; i++) stack.pop();
          stack.push(0);
        } else {
          const vars: Record<string, DiwaValue> = {};
          const args: DiwaValue[] = [];
          for (let i = 0; i < inst.argc; i++) {
            const popped = stack.pop();
            args.unshift(popped === undefined ? 0 : popped);
          }
          for (let p = 0; p < fn.params.length; p++) {
            vars[fn.params[p]] = args[p] === undefined ? 0 : args[p];
          }
          const parent = (closureRef?.__diwa_env as LexFrame | null | undefined) ?? null;
          this.localsStack.push({ vars, parent });
          callStack.push(state.ip);
          state.ip = fn.entryAddr + fn.params.length;
        }
        break;
      }
      case "RET": {
        const retAddr = callStack.pop();
        this.localsStack.pop();
        if (retAddr === undefined) return { kind: "done" };
        state.ip = retAddr;
        break;
      }
      case "CALL_BUILTIN": {
        const args: DiwaValue[] = [];
        for (let i = 0; i < inst.argc; i++) {
          const popped = stack.pop();
          args.unshift(popped === undefined ? 0 : popped);
        }
        if (inst.name === "input") {
          const prompt = args.length > 0 ? formatDiwaValue(args[0]) : "";
          if (this.inputQueue.length > 0) {
            stack.push(this.inputQueue.shift()!);
          } else if (this.allowSuspend) {
            return { kind: "waiting_input", prompt, instrIndex: lastInstrIndex };
          } else {
            stack.push("");
          }
        } else if (inst.name === "get_key") {
          const prompt = args.length > 0 ? formatDiwaValue(args[0]) : "";
          if (this.inputQueue.length > 0) {
            stack.push(this.inputQueue.shift()!);
          } else if (this.allowSuspend && host.supportsKeyWait) {
            return { kind: "waiting_key", prompt, instrIndex: lastInstrIndex };
          } else {
            stack.push("");
          }
        } else if (inst.name === "wait") {
          const rawMs = Number(args[0] ?? 0);
          const ms = Number.isFinite(rawMs) ? Math.max(0, Math.min(30000, Math.round(rawMs))) : 0;
          this.virtualDelayMs += ms;
          if (ms > 0 && this.allowSuspend && host.supportsAsyncDelay) {
            return { kind: "waiting_delay", ms, instrIndex: lastInstrIndex };
          }
          stack.push(0);
        } else if (inst.name === "import_save") {
          if (this.inputQueue.length > 0) {
            const rawJson = this.inputQueue.shift()!;
            try {
              stack.push(JSON.parse(rawJson) as DiwaValue);
            } catch {
              stack.push(null);
            }
          } else if (this.allowSuspend && host.supportsFileImport) {
            return {
              kind: "waiting_import_file",
              prompt: args.length > 0 ? formatDiwaValue(args[0]) : "Import save (.json)",
              instrIndex: lastInstrIndex,
            };
          } else {
              stack.push(null);
            }
          } else if (inst.name === "read") {
            if (args.length === 0) {
              if (this.inputQueue.length > 0) {
                stack.push(this.inputQueue.shift()!);
              } else if (this.allowSuspend) {
                return { kind: "waiting_input", prompt: "", instrIndex: lastInstrIndex };
              } else {
                stack.push("");
              }
            } else {
              const first = args[0];
              if (isDict(first) && typeof first.path === "string") {
                const resolved = first.path ? resolveVfsPath(this.vfs.cwd, first.path) : "";
                stack.push(resolved && this.vfs.files.has(resolved) ? this.vfs.files.get(resolved)! : null);
              } else {
                const rawStr = formatDiwaValue(first);
                const resolved = resolveVfsPath(this.vfs.cwd, rawStr);
                if (this.vfs.files.has(resolved)) {
                  stack.push(this.vfs.files.get(resolved)!);
                } else if (isLikelyFilePath(rawStr)) {
                  stack.push(null);
                } else if (this.inputQueue.length > 0) {
                  stack.push(this.inputQueue.shift()!);
                } else if (this.allowSuspend) {
                  return { kind: "waiting_input", prompt: rawStr, instrIndex: lastInstrIndex };
                } else {
                  stack.push("");
                }
              }
            }
          } else if (inst.name === "fetch_online") {
            const rawUrl = args.length > 0 ? formatDiwaValue(args[0]).trim() : "";
            const destPath = args.length >= 2 ? formatDiwaValue(args[1]).trim() : "";
            const saveDest = (payload: string) => {
              if (destPath) {
                const resolved = resolveVfsPath(this.vfs.cwd, destPath);
                ensureVfsParentDirs(this.vfs, resolved);
                this.vfs.files.set(resolved, payload);
              }
            };
            if (!rawUrl || /^(javascript|vbscript|data|file):/i.test(rawUrl)) {
              stack.push(null);
            } else if (this.inputQueue.length > 0) {
              const queued = this.inputQueue.shift()!;
              this.onlineCache.set(rawUrl, queued);
              saveDest(queued);
              stack.push(queued);
            } else {
              const virtualData = resolveVirtualEndpoint(rawUrl, this.wifi, this.vfs);
              if (virtualData !== null) {
                this.onlineCache.set(rawUrl, virtualData);
                saveDest(virtualData);
                stack.push(virtualData);
              } else if (host.onFetchOnline) {
                const syncVal = host.onFetchOnline(rawUrl);
                if (syncVal !== null) {
                  const txt = typeof syncVal === "string" ? syncVal : formatDiwaValue(syncVal);
                  this.onlineCache.set(rawUrl, txt);
                  saveDest(txt);
                  stack.push(syncVal);
                } else {
                  stack.push(null);
                }
              } else if (this.onlineCache.has(rawUrl)) {
                const cached = this.onlineCache.get(rawUrl)!;
                saveDest(cached);
                stack.push(cached);
              } else if (this.allowSuspend && host.supportsAsyncFetch) {
                return {
                  kind: "waiting_fetch",
                  url: rawUrl,
                  ...(destPath ? { destPath } : {}),
                  instrIndex: lastInstrIndex,
                };
              } else {
                stack.push(null);
              }
            }
          } else if (inst.name === "run_fn") {
            if (args.length === 0) {
              const entryName = this.program.functions["main"]
                ? "main"
                : this.program.functions["simula"]
                  ? "simula"
                  : null;
              if (entryName) {
                return this.invokeDynamicFunction(state, entryName, [], lastInstrIndex);
              }
              stack.push(true);
            } else {
              const rawArg = args[0];
              const mappedClosure = isDiwaFnRef(rawArg)
                ? rawArg
                : typeof rawArg === "string"
                  ? this.closureRefs.get(rawArg)
                  : undefined;
              const fnName = mappedClosure ? mappedClosure.__diwa_fn : unwrapDiwaFnName(rawArg);
              const canonicalFn = Object.prototype.hasOwnProperty.call(BUILTIN_ALIASES, fnName)
                ? BUILTIN_ALIASES[fnName].canonical
                : fnName;
              const fnArgs = args.slice(1);
              if (this.program.functions[fnName]) {
                return this.invokeDynamicFunction(
                  state,
                  mappedClosure ?? fnName,
                  fnArgs,
                  lastInstrIndex
                );
              } else if (
                [
                  "print",
                  "print_color",
                  "web_title",
                  "web_paragraph",
                  "web_image",
                  "clear_screen",
                  "play_sound",
                  "type_of",
                  "len",
                  "push",
                  "pop",
                  "pick_random",
                  "remove_at",
                  "delete_key",
                  "contains",
                  "split",
                  "join",
                  "slice",
                  "repeat_text",
                  "progress_bar",
                  "upper",
                  "lower",
                  "trim",
                  "replace",
                  "sort",
                  "reverse",
                  "keys",
                  "make_dict",
                  "make_list",
                  "open_file",
                  "write",
                  "run_linux",
                  "help",
                  "save_data",
                  "load_data",
                  "has_save",
                  "delete_save",
                  "export_save",
                  "to_json",
                  "from_json",
                  "time_now",
                  "date_now",
                  "timestamp_ms",
                  "start_timer",
                  "elapsed_ms",
                  "sin",
                  "cos",
                  "tan",
                  "abs",
                  "sqrt",
                  "floor",
                  "ceil",
                  "round",
                  "pow",
                  "log",
                  "min",
                  "max",
                  "clamp",
                  "rand",
                  "rand_int",
                  "index_of",
                  "starts_with",
                  "ends_with",
                  "range",
                  "to_text",
                  "list_wifi",
                  "connect_wifi",
                  "unzip",
                  "open_web",
                  "add_menu_item",
                  "remove_menu_item",
                  "version_check",
                  "protect",
                  "canvas_create",
                  "canvas_clear",
                  "draw_rect",
                  "draw_circle",
                  "draw_line",
                  "draw_text",
                  "collide_rect",
                  "collide_circle",
                  "physics_step",
                  "lerp",
                  "distance",
                  "draw_sprite",
                  "animate_loop",
                  "stop_animate",
                  "play_music",
                  "stop_music",
                  "pointer_state",
                  "mouse_x",
                  "mouse_y",
                  "is_pointer_down",
                  "is_key_down",
                  "key_pressed",
                  "ui_label",
                  "set_text",
                  "set_button",
                  "notify",
                  "draw_chart",
                ].includes(canonicalFn)
              ) {
                stack.push(this.invokeBuiltin(canonicalFn, fnArgs, host));
              } else {
                const scriptPath = resolveVfsPath(this.vfs.cwd, fnName);
                if (this.vfs.files.has(scriptPath)) {
                  stack.push(executeVirtualLinuxCommand(this.vfs, this.vfs.files.get(scriptPath)!, host.onClear));
                } else {
                  stack.push(null);
                }
              }
            }
          } else if (inst.name === "goto_target") {
            const rawTarget = args[0];
            const mappedClosure = isDiwaFnRef(rawTarget)
              ? rawTarget
              : typeof rawTarget === "string"
                ? this.closureRefs.get(rawTarget)
                : undefined;
            const target = mappedClosure ? mappedClosure.__diwa_fn : rawTarget;
            if (typeof target === "string" && this.program.functions[target]) {
              return this.invokeDynamicFunction(
                state,
                mappedClosure ?? target,
                args.slice(1),
                lastInstrIndex
              );
            }
            if (typeof target === "string") {
              const resolved = resolveVfsPath(this.vfs.cwd, target);
              if (this.vfs.dirs.has(resolved)) {
                this.vfs.cwd = resolved;
                stack.push(this.vfs.cwd);
              } else if (target.startsWith("#") || /^https?:\/\//i.test(target)) {
                if (host.onNavigate) host.onNavigate(target);
                else host.onPrint(`[Punta: ${target}]`, "cyan");
                stack.push(target);
              } else {
                stack.push(null);
              }
            } else {
              stack.push(null);
            }
          } else if (inst.name === "to_number") {
          const numRes = strictToNumber(args[0]);
          if (numRes.ok === false) {
            return this.dispatchRuntimeError(
              state,
              this.createRuntimeErrorObj(
                "invalid_number_conversion",
                lastInstrIndex,
                numRes.message,
                numRes.hint
              )
            );
          }
          stack.push(numRes.value);
        } else if (inst.name === "assert") {
          const cond = Boolean(args[0]);
          if (!cond) {
            const msg = args.length >= 2 ? formatDiwaValue(args[1]) : "Assertion failed.";
            return this.dispatchRuntimeError(
              state,
              this.createRuntimeErrorObj(
                "assertion_failed",
                lastInstrIndex,
                msg,
                "Ensure the asserted condition is true, or wrap it in subukan / saluhin."
              )
            );
          }
          stack.push(true);
        } else {
          stack.push(this.invokeBuiltin(inst.name, args, host));
        }
        break;
      }
      case "MAKE_BUTTON": {
        const disabled = inst.hasDisabled ? Boolean(stack.pop()) : false;
        const rawArgs = inst.hasArgs ? stack.pop() : undefined;
        const rawId = inst.hasId ? formatDiwaValue(stack.pop() ?? "") : "";
        const rawLabel = stack.pop() ?? "";
        const label = formatDiwaValue(rawLabel);
        const id = rawId.trim() || `btn-${++this.uiButtonCounter}`;
        const argsList =
          rawArgs === undefined || rawArgs === null
            ? undefined
            : Array.isArray(rawArgs)
              ? rawArgs
              : [rawArgs];
        this.uiElements.set(id, { kind: "button", text: label, disabled });
        let handlerHandle = inst.handler;
        const topEnv = this.localsStack[this.localsStack.length - 1] ?? null;
        if (!this.program.functions[handlerHandle]) {
          const maybeRef = this.getVar(handlerHandle);
          if (isDiwaFnRef(maybeRef)) {
            handlerHandle = this.registerFnCallback(maybeRef as unknown as DiwaValue);
          }
        } else if (topEnv && handlerHandle.startsWith("__diwa_btn_")) {
          handlerHandle = this.registerFnCallback({
            __diwa_fn: handlerHandle,
            __diwa_env: topEnv,
          } as unknown as DiwaValue);
        }
        if (host.onWebButton) {
          host.onWebButton(label, handlerHandle, {
            id,
            ...(argsList ? { args: argsList } : {}),
            disabled,
          });
        } else {
          host.onPrint(`[Pindutan: ${label}]`, "yellow");
        }
        break;
      }
      case "POP":
        stack.pop();
        break;
      case "HALT":
        return { kind: "done" };
    }

    return { kind: "continue" };
  }

  private invokeBuiltin(name: string, args: DiwaValue[], host: RuntimeHost): DiwaValue {
    const pureRes = evalDiwaPureBuiltin(name, args);
    if (pureRes.handled) return pureRes.value;

    const n = (idx: number, def = 0) => Number(args[idx] ?? def);
    const s = (idx: number, def = "") => (args[idx] === undefined ? def : formatDiwaValue(args[idx]));

    switch (name) {
      case "print":
        host.onPrint(args.map((a) => formatDiwaValue(a)).join(" "));
        return 0;
      case "print_color": {
        if (args.length <= 1) {
          const colorArg = args.length === 1 ? formatDiwaValue(args[0]) : "";
          if (host.onSetColor) {
            host.onSetColor(colorArg);
          } else {
            host.onPrint(colorArg);
          }
          return 0;
        }
        const color = formatDiwaValue(args[0]);
        const msg = args.slice(1).map((a) => formatDiwaValue(a)).join(" ");
        host.onPrint(msg, color);
        return 0;
      }
      case "web_title": {
        const text = args.map((a) => formatDiwaValue(a)).join(" ");
        if (host.onWebTitle) host.onWebTitle(text);
        else host.onPrint(`[Pamagat] ${text}`, "yellow");
        return 0;
      }
      case "web_paragraph": {
        const text = args.map((a) => formatDiwaValue(a)).join(" ");
        if (host.onWebParagraph) host.onWebParagraph(text);
        else host.onPrint(text);
        return 0;
      }
      case "web_image": {
        const rawSrc = s(0, "");
        const src = resolveDiwaAssetUri(rawSrc, host.assets);
        const alt = args.length >= 2 ? s(1, "") : undefined;
        if (host.onWebImage) host.onWebImage(src, alt);
        else host.onPrint(`[Larawan: ${alt || src}]`, "cyan");
        return 0;
      }
      case "clear_screen":
        this.uiElements.clear();
        host.onClear?.();
        return 0;
      case "play_sound": {
        const target = args[0];
        const argVal: string | number = typeof target === "number" ? target : s(0, "click");
        const dur = args.length >= 2 ? n(1, 150) : undefined;
        host.onSound?.(argVal, dur);
        return 0;
      }
      case "open_file": {
        const rawPath = s(0, "").trim();
        const mode = (args.length >= 2 ? s(1, "rw") : "rw").toLowerCase() || "rw";
        const resolved = rawPath ? resolveVfsPath(this.vfs.cwd, rawPath) : "";
        if (resolved) {
          if (mode.includes("w")) {
            ensureVfsParentDirs(this.vfs, resolved);
            this.vfs.files.set(resolved, "");
          } else if (mode.includes("a")) {
            ensureVfsParentDirs(this.vfs, resolved);
            if (!this.vfs.files.has(resolved)) this.vfs.files.set(resolved, "");
          }
        }
        const content = resolved ? (this.vfs.files.get(resolved) ?? "") : "";
        return {
          __diwa_file: true,
          path: resolved,
          mode,
          content,
        };
      }
      case "write": {
        if (args.length <= 1) {
          host.onPrint(args.map((a) => formatDiwaValue(a)).join(" "));
          return 0;
        }
        const target = args[0];
        const data = args.slice(1).map((a) => formatDiwaValue(a)).join(" ");
        if (isDict(target) && typeof target.path === "string") {
          const resolved = target.path ? resolveVfsPath(this.vfs.cwd, target.path) : "";
          if (!resolved) return false;
          ensureVfsParentDirs(this.vfs, resolved);
          const mode = typeof target.mode === "string" ? target.mode.toLowerCase() : "rw";
          const nextContent = mode.includes("a") ? (this.vfs.files.get(resolved) ?? "") + data : data;
          this.vfs.files.set(resolved, nextContent);
          target.content = nextContent;
          return true;
        }
        const rawPath = s(0, "").trim();
        if (!rawPath) return false;
        const resolved = resolveVfsPath(this.vfs.cwd, rawPath);
        ensureVfsParentDirs(this.vfs, resolved);
        this.vfs.files.set(resolved, data);
        return true;
      }
      case "run_linux":
        return executeVirtualLinuxCommand(this.vfs, s(0, ""), host.onClear);
      case "help":
        return formatDiwaHelp(
          args.length > 0 ? s(0, "") : undefined,
          args.length >= 2 ? s(1, "") : host.language
        );
      case "print_if_nonempty": {
        const txt = args.length > 0 ? formatDiwaValue(args[0]) : "";
        if (txt.length > 0) host.onPrint(txt);
        return 0;
      }
      case "save_data": {
        const key = s(0, "default");
        const val = args.length >= 2 ? args[1] : null;
        const json = JSON.stringify(val);
        if (host.onSave) host.onSave(key, json);
        else defaultSaveWrite(key, json);
        return true;
      }
      case "load_data": {
        const key = s(0, "default");
        const raw = host.onLoad ? host.onLoad(key) : defaultSaveRead(key);
        if (raw === null) return null;
        try {
          return JSON.parse(raw) as DiwaValue;
        } catch {
          return raw;
        }
      }
      case "has_save": {
        const key = s(0, "default");
        return host.onHasSave ? host.onHasSave(key) : defaultSaveHas(key);
      }
      case "delete_save": {
        const key = s(0, "default");
        return host.onDeleteSave ? host.onDeleteSave(key) : defaultSaveDelete(key);
      }
      case "export_save": {
        const keyOrName = s(0, "diwa-save");
        const filename = keyOrName.endsWith(".json") ? keyOrName : `${keyOrName}.diwasave.json`;
        let payload: DiwaValue = null;
        if (args.length >= 2) {
          payload = args[1];
        } else {
          const raw = host.onLoad ? host.onLoad(keyOrName) : defaultSaveRead(keyOrName);
          if (raw !== null) {
            try {
              payload = JSON.parse(raw) as DiwaValue;
            } catch {
              payload = raw;
            }
          }
        }
        const json = JSON.stringify(payload, null, 2);
        host.onExportSave?.(filename, json);
        return true;
      }
      case "start_timer":
        this.timerStartMs = performance.now();
        this.virtualDelayMs = 0;
        return 0;
      case "elapsed_ms":
        return Math.max(0, Math.round(performance.now() - this.timerStartMs + this.virtualDelayMs));
      case "list_wifi":
        return listWifiNetworks(this.wifi);
      case "connect_wifi":
        return connectWifiNetwork(
          this.wifi,
          args.length >= 1 ? s(0, "") : undefined,
          args.length >= 2 ? s(1, "") : undefined
        );
      case "unzip": {
        const archiveArg = s(0, "");
        const destArg = args.length >= 2 ? s(1, "") : undefined;
        if (!archiveArg) return [];
        return unzipArchiveToVfs(this.vfs, archiveArg, destArg);
      }
      case "open_web": {
        const rawUrl = s(0, "");
        const checked = sanitizeDiwaWebUrl(rawUrl);
        if (!checked.safe) {
          return null;
        }
        if (host.onOpenWeb) host.onOpenWeb(checked.url);
        else host.onPrint(`[Web Link: ${checked.url}]`, "cyan");
        return checked.url;
      }
      case "add_menu_item": {
        const label = s(0, "").trim();
        const action = args.length >= 2 ? this.registerFnCallback(args[1]) : "";
        if (label) {
          const existingIdx = this.menuItems.findIndex(
            (m) => m.label.toLowerCase() === label.toLowerCase()
          );
          const item: DiwaMenuItem = {
            id: `menu-${this.menuItems.length + 1}`,
            label,
            action,
          };
          if (existingIdx >= 0) {
            item.id = this.menuItems[existingIdx].id;
            this.menuItems[existingIdx] = item;
          } else {
            this.menuItems.push(item);
          }
          host.onMenuChange?.(this.getMenuItems());
        }
        return this.menuItems.map((m) => ({
          label: m.label,
          action: m.action ?? "",
        }));
      }
      case "remove_menu_item": {
        const target = s(0, "").trim().toLowerCase();
        if (!target) return false;
        const prevLen = this.menuItems.length;
        this.menuItems = this.menuItems.filter(
          (m) => m.label.toLowerCase() !== target && m.id.toLowerCase() !== target
        );
        if (this.menuItems.length !== prevLen) {
          host.onMenuChange?.(this.getMenuItems());
          return true;
        }
        return false;
      }
      case "version_check": {
        if (args.length === 0) return DIWA_RUNTIME_VERSION;
        const targetVer = s(0, "").trim();
        if (!targetVer) return DIWA_RUNTIME_VERSION;
        return compareSemver(DIWA_RUNTIME_VERSION, targetVer) >= 0;
      }
      case "protect": {
        const res = executeProtectCommand(args, formatDiwaValue);
        if (res.enableStrict) {
          this.protectedMode = true;
          host.onProtectChange?.(true);
        }
        return res.result;
      }
      case "canvas_create": {
        const w = Math.max(80, Math.min(1200, Math.round(n(0, 360) || 360)));
        const h = Math.max(80, Math.min(800, Math.round(n(1, 240) || 240)));
        const bg = normalizeColorString(s(2, "#0f172a"), "#0f172a");
        host.onCanvasInit?.(w, h, bg);
        return true;
      }
      case "canvas_clear": {
        const bg = args.length >= 1 ? normalizeColorString(s(0, "#0f172a"), "#0f172a") : undefined;
        host.onCanvasDraw?.({ kind: "clear", color: bg });
        return true;
      }
      case "draw_rect": {
        const x = n(0, 0);
        const y = n(1, 0);
        const w = n(2, 32);
        const h = n(3, 32);
        const color = normalizeColorString(s(4, "#38bdf8"), "#38bdf8");
        const fill = args.length >= 6 ? Boolean(args[5]) : true;
        host.onCanvasDraw?.({ kind: "rect", x, y, w, h, color, fill });
        return true;
      }
      case "draw_circle": {
        const x = n(0, 0);
        const y = n(1, 0);
        const r = Math.max(0, n(2, 16));
        const color = normalizeColorString(s(3, "#f59e0b"), "#f59e0b");
        const fill = args.length >= 5 ? Boolean(args[4]) : true;
        host.onCanvasDraw?.({ kind: "circle", x, y, r, color, fill });
        return true;
      }
      case "draw_line": {
        const x1 = n(0, 0);
        const y1 = n(1, 0);
        const x2 = n(2, 50);
        const y2 = n(3, 50);
        const color = normalizeColorString(s(4, "#e2e8f0"), "#e2e8f0");
        const width = Math.max(1, n(5, 2));
        host.onCanvasDraw?.({ kind: "line", x1, y1, x2, y2, color, width });
        return true;
      }
      case "draw_text": {
        const text = s(0, "");
        const x = n(1, 16);
        const y = n(2, 24);
        const color = normalizeColorString(s(3, "#f8fafc"), "#f8fafc");
        const size = Math.max(8, Math.min(120, n(4, 16)));
        host.onCanvasDraw?.({ kind: "text", text, x, y, color, size });
        return true;
      }
      case "draw_sprite": {
        const op = parseDiwaSpriteDrawOp(args);
        if (host.assets && /^asset:(\/\/)?/i.test(op.src)) {
          op.src = resolveDiwaAssetUri(op.src, host.assets);
        }
        host.onCanvasDraw?.(op);
        return true;
      }
      case "animate_loop": {
        const fnName = this.registerFnCallback(args[0]);
        const fps = Math.max(1, Math.min(60, n(1, 60)));
        if (fnName) host.onStartAnimate?.(fnName, fps);
        return Boolean(fnName);
      }
      case "stop_animate": {
        host.onStopAnimate?.();
        return true;
      }
      case "play_music": {
        const presetOrNotes = s(0, "adventure");
        const tempo = Math.max(40, Math.min(300, n(1, 120)));
        const loop = args.length >= 3 ? Boolean(args[2]) : true;
        host.onPlayMusic?.(presetOrNotes, tempo, loop);
        return true;
      }
      case "stop_music": {
        host.onStopMusic?.();
        return true;
      }
      case "pointer_state": {
        const st = host.getPointerState ? host.getPointerState() : createDefaultPointerState();
        const snapshot = { ...st };
        host.onPointerStateRead?.();
        return snapshot;
      }
      case "mouse_x": {
        const st = host.getPointerState ? host.getPointerState() : createDefaultPointerState();
        return st.x;
      }
      case "mouse_y": {
        const st = host.getPointerState ? host.getPointerState() : createDefaultPointerState();
        return st.y;
      }
      case "is_pointer_down": {
        const st = host.getPointerState ? host.getPointerState() : createDefaultPointerState();
        return st.down;
      }
      case "is_key_down": {
        const rawKey = args.length >= 1 ? s(0, "") : undefined;
        const normalized = rawKey ? normalizeDiwaKeyName(rawKey) : undefined;
        return host.isKeyDown ? host.isKeyDown(normalized) : false;
      }
      case "key_pressed": {
        const rawKey = args.length >= 1 ? s(0, "") : undefined;
        const normalized = rawKey ? normalizeDiwaKeyName(rawKey) : undefined;
        return host.isKeyPressed ? host.isKeyPressed(normalized) : false;
      }
      case "ui_label": {
        const id =
          args.length >= 2
            ? s(0, "").trim() || `lbl-${++this.uiLabelCounter}`
            : `lbl-${++this.uiLabelCounter}`;
        const text = args.length >= 2 ? s(1, "") : s(0, "");
        const rawColor = args.length >= 3 ? s(2, "").trim() : "";
        const color = rawColor ? normalizeColorString(rawColor, "") : undefined;
        this.uiElements.set(id, { kind: "label", text, ...(color ? { color } : {}) });
        if (host.onUiLabel) {
          host.onUiLabel(id, text, color);
        } else {
          host.onPrint(text, color);
        }
        return id;
      }
      case "set_text": {
        const id = s(0, "").trim();
        const text = args.length >= 2 ? s(1, "") : "";
        const rawColor = args.length >= 3 ? s(2, "").trim() : "";
        const color = rawColor ? normalizeColorString(rawColor, "") : undefined;
        const entry = id ? this.uiElements.get(id) : undefined;
        if (entry && entry.kind === "label") {
          entry.text = text;
          if (color !== undefined) entry.color = color;
          host.onSetText?.(id, text, color);
          return true;
        }
        if (host.onSetText) {
          return host.onSetText(id, text, color);
        }
        return false;
      }
      case "set_button": {
        const id = s(0, "").trim();
        let nextLabel: string | undefined;
        let nextDisabled: boolean | undefined;
        if (args.length >= 2 && args[1] !== null && args[1] !== undefined) {
          if (typeof args[1] === "boolean" && args.length === 2) {
            nextDisabled = args[1];
          } else {
            nextLabel = formatDiwaValue(args[1]);
          }
        }
        if (args.length >= 3 && args[2] !== null && args[2] !== undefined) {
          nextDisabled = Boolean(args[2]);
        }
        const entry = id ? this.uiElements.get(id) : undefined;
        if (entry && entry.kind === "button") {
          if (nextLabel !== undefined) entry.text = nextLabel;
          if (nextDisabled !== undefined) entry.disabled = nextDisabled;
          host.onSetButton?.(id, {
            ...(nextLabel !== undefined ? { label: nextLabel } : {}),
            ...(nextDisabled !== undefined ? { disabled: nextDisabled } : {}),
          });
          return true;
        }
        if (host.onSetButton) {
          return host.onSetButton(id, {
            ...(nextLabel !== undefined ? { label: nextLabel } : {}),
            ...(nextDisabled !== undefined ? { disabled: nextDisabled } : {}),
          });
        }
        return false;
      }
      case "notify": {
        const title = s(0, "Paalala");
        const message = s(1, "");
        const rawKind = s(2, "info").toLowerCase();
        const kind: DiwaNotification["kind"] =
          rawKind === "success" || rawKind === "tagumpay"
            ? "success"
            : rawKind === "warning" || rawKind === "babala"
              ? "warning"
              : rawKind === "error" || rawKind === "mali"
                ? "error"
                : "info";
        const delayMs = args.length >= 4 ? Math.max(0, Math.min(86400000, Math.round(n(3, 0)))) : 0;
        const notif: DiwaNotification = {
          id: `notif-${++this.notifyCounter}`,
          title,
          message,
          kind,
          delayMs,
        };
        if (host.onNotify) host.onNotify(notif);
        else host.onPrint(`[Paalala] ${title}: ${message}`, kind === "error" ? "red" : "yellow");
        return true;
      }
      case "draw_chart": {
        const rawType = s(0, "bar").toLowerCase();
        const chartType: DiwaChartData["type"] =
          rawType === "line" || rawType === "linya"
            ? "line"
            : rawType === "pie" || rawType === "bilog"
              ? "pie"
              : "bar";
        const labelsRaw = Array.isArray(args[1]) ? args[1] : [];
        const valuesRaw = Array.isArray(args[2]) ? args[2] : [];
        const count = Math.max(labelsRaw.length, valuesRaw.length);
        const labels: string[] = [];
        const values: number[] = [];
        for (let i = 0; i < count; i++) {
          labels.push(labelsRaw[i] !== undefined ? formatDiwaValue(labelsRaw[i]) : `#${i + 1}`);
          const v = Number(valuesRaw[i] ?? 0);
          values.push(Number.isFinite(v) ? v : 0);
        }
        const title = args.length >= 4 ? s(3, "") : "";
        const color = args.length >= 5 && s(4, "") ? normalizeColorString(s(4, ""), "#f59e0b") : "#f59e0b";
        const chart: DiwaChartData = {
          id: `chart-${++this.chartCounter}`,
          type: chartType,
          title,
          labels,
          values,
          color,
        };
        if (host.onDrawChart) host.onDrawChart(chart);
        else host.onPrint(`[Tsart ${chartType}] ${title || "Data"}: ${labels.map((l, i) => `${l}=${values[i]}`).join(", ")}`);
        return true;
      }
      default:
        return 0;
    }
  }
}

export function createConsoleHost(
  onPrint: (msg: string, color?: string) => void,
  extra: Omit<RuntimeHost, "onPrint"> = {}
): RuntimeHost {
  return { onPrint, ...extra };
}

export function runConsoleProgram(
  program: BytecodeProgram,
  queuedInputs: string[] = [],
  options?: { language?: string }
): {
  logs: string[];
  coloredLogs: { text: string; color?: string }[];
  variables: Record<string, DiwaValue>;
  durationMs: number;
  waitingPrompt: string | null;
  error: DiwaRuntimeError | null;
  vm: DiwaVM;
} {
  const t0 = performance.now();
  const logs: string[] = [];
  const coloredLogs: { text: string; color?: string }[] = [];
  const vm = new DiwaVM(program, queuedInputs);
  const host = createConsoleHost(
    (msg, color) => {
      logs.push(msg);
      coloredLogs.push({ text: msg, color });
    },
    {
      language: options?.language,
      onClear: () => {
        logs.length = 0;
        coloredLogs.length = 0;
      },
    }
  );
  const res = vm.runConsoleStart(host);
  return {
    logs,
    coloredLogs,
    variables: res.status === "error" ? res.error.variables : vm.getVariables(),
    durationMs: Number((performance.now() - t0).toFixed(2)),
    waitingPrompt:
      res.status === "waiting_input" || res.status === "waiting_key" || res.status === "waiting_import_file"
        ? res.prompt
        : null,
    error: res.status === "error" ? res.error : null,
    vm,
  };
}
