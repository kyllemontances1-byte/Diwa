import {
  AlertTriangle,
  AlignLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  FlaskConical,
  FolderOpen,
  Globe,
  GraduationCap,
  Hash,
  IndentDecrease,
  IndentIncrease,
  MoreHorizontal,
  Play,
  Plus,
  Redo2,
  Save,
  Search,
  Settings,
  Share2,
  Shield,
  SkipForward,
  Sparkles,
  Square,
  StepForward,
  Terminal,
  Trash2,
  Trophy,
  Undo2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { compileDiwa } from "./compiler";
import { buildDiwaErrorSuggestion, type ErrorFixSuggestion } from "./compiler/errorSuggestions";
import { DIWA_EXAMPLES } from "./compiler/examples";
import {
  buildImportedProject,
  isSupportedDiwaFilename,
  sanitizeDiwaDownloadName,
} from "./compiler/fileTransfer";
import {
  addAssetToProject,
  addFileToProject,
  assetsToRecord,
  buildProjectFilesMap,
  type DiwaProject,
  type DiwaProjectFile,
  getProjectActiveFile,
  getProjectEntryFile,
  getProjectFiles,
  loadActiveProjectId,
  loadProjects,
  normalizeProject,
  type ProSpritePreset,
  removeAssetFromProject,
  removeFileFromProject,
  renameProjectFile,
  saveActiveProjectId,
  saveProjects,
  setProjectEntryFile,
  updateProjectFileCode,
} from "./compiler/projects";
import {
  buildShareUrl,
  decodeShareHash,
  materializeSharedProject,
} from "./compiler/shareLink";
import {
  resolveDiwaCssColor,
  sanitizeDiwaImageSrc,
} from "./compiler/exporters";
import type { BytecodeProgram, DiwaRuntimeError, DiwaTestResult, TargetArch } from "./compiler/types";
import {
  createDefaultKeyState,
  createDefaultPointerState,
  type DiwaChartData,
  type DiwaKeyState,
  type DiwaMenuItem,
  type DiwaNotification,
  type DiwaPointerState,
  normalizeDiwaKeyName,
} from "./compiler/runtimeHelpers";
import {
  createConsoleHost,
  DiwaVM,
  type DiwaValue,
  formatDiwaValue,
  type RuntimeHost,
} from "./compiler/vm";
import { DiwaCodeEditor } from "./components/DiwaCodeEditor";
import {
  type CanvasSceneState,
  DiwaInteractiveStage,
} from "./components/DiwaInteractiveStage";
import {
  buildConsoleLogText,
  formatDiwaSource,
  sanitizeLogDownloadName,
} from "./components/editorActions";
import {
  playRetroSound,
  startBackgroundMusic,
  stopBackgroundMusic,
} from "./audio/retroAudio";
import { CompileFilesModal } from "./components/CompileFilesModal";
import { GuroPanel } from "./components/GuroPanel";
import { NewProjectModal } from "./components/NewProjectModal";
import { ProjectFilesSidebar } from "./components/ProjectFilesSidebar";
import { SettingsModal } from "./components/SettingsModal";

import { getAppCopy, localizeRuntimeError } from "./i18n/translations";
import {
  applyLanguageToDocument,
  applyThemeToDocument,
  type DiwaPreferences,
  loadPreferences,
  savePreferences,
} from "./settings/preferences";

type WorkspaceLayout = "console" | "code_only";
type OutputViewMode = "console" | "website";
type BottomInspectorTab = "x86_64" | "arm64" | "wasm32" | "variables";
type MobilePane = "code" | "console" | "files";
type MobileConsoleTab = "output" | "inspector";

interface ConsoleLogEntry {
  text: string;
  color?: string;
  href?: string;
}

type WebRenderBlock =
  | { kind: "title"; text: string; color?: string }
  | { kind: "paragraph"; text: string; color?: string }
  | { kind: "image"; src: string; alt: string }
  | {
      kind: "button";
      id?: string;
      label: string;
      handler: string;
      args?: DiwaValue[];
      disabled?: boolean;
    }
  | { kind: "label"; id: string; text: string; color?: string }
  | { kind: "weblink"; url: string }
  | { kind: "text"; text: string; color?: string }
  | { kind: "error"; text: string };

interface VmLogSession {
  logs: ConsoleLogEntry[];
  webBlocks: WebRenderBlock[];
  uiDirty?: boolean;
  uiCounter?: number;
  activeWebColor?: string;
  activeConsoleColor?: string;
  websiteHost: boolean;
  cleared: boolean;
  runToken: number;
}

function isWebsiteBytecode(prog?: BytecodeProgram | null): boolean {
  if (!prog) return false;
  if (prog.sceneMode === "website") return true;
  return prog.instructions.some(
    (inst) =>
      inst.op === "MAKE_BUTTON" ||
      (inst.op === "CALL_BUILTIN" &&
        (inst.name === "web_title" ||
          inst.name === "web_paragraph" ||
          inst.name === "web_image"))
  );
}

function getConsoleColorClass(color?: string): string {
  if (!color) return "text-[var(--text-output)]";
  const k = color.trim().toLowerCase();
  if (["pula", "red", "rojo", "aka", "merah"].includes(k)) return "text-red-400";
  if (["berde", "luntian", "green", "verde", "midori", "hijau"].includes(k)) return "text-emerald-400";
  if (["dilaw", "ginto", "yellow", "gold", "amarillo", "kiiro", "kuning"].includes(k)) return "text-amber-400";
  if (["asul", "bughaw", "blue", "azul", "ao", "biru"].includes(k)) return "text-sky-400";
  if (["cyan", "langit", "celeste", "mizu"].includes(k)) return "text-cyan-400";
  if (["lila", "ube", "purple", "morado", "murasaki", "ungu"].includes(k)) return "text-purple-400";
  if (["kahel", "orange", "naranja", "daidai", "jingga"].includes(k)) return "text-orange-400";
  if (["rosas", "pink", "rosa", "momo", "merah_muda"].includes(k)) return "text-pink-400";
  if (["abo", "gray", "grey", "gris", "haiiro", "abu"].includes(k)) return "text-slate-400";
  if (["puti", "white", "blanco", "shiro", "putih"].includes(k)) return "text-white";
  return "text-[var(--text-output)]";
}

function triggerJsonFileDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [preferences, setPreferences] = useState<DiwaPreferences>(() =>
    loadPreferences()
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guroOpen, setGuroOpen] = useState(false);

  const [projects, setProjects] = useState<DiwaProject[]>(() => loadProjects());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() =>
    loadActiveProjectId()
  );
  const [selectedExampleId, setSelectedExampleId] = useState<string>(
    DIWA_EXAMPLES[0].id
  );
  const [selectedExampleFileName, setSelectedExampleFileName] = useState<string>(
    () => DIWA_EXAMPLES[0].files?.[0]?.name ?? "main.diwa"
  );
  const [exampleFileEdits, setExampleFileEdits] = useState<
    Record<string, Record<string, string>>
  >({});
  const [showFilesSidebar, setShowFilesSidebar] = useState<boolean>(true);
  const [mobilePane, setMobilePane] = useState<MobilePane>("code");
  const [mobileConsoleTab, setMobileConsoleTab] = useState<MobileConsoleTab>("output");
  const [mobileActionsOpen, setMobileActionsOpen] = useState<boolean>(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [compileFilesOpen, setCompileFilesOpen] = useState(false);

  const [sourceCode, setSourceCode] = useState<string>(() => {
    const savedProjects = loadProjects();
    const savedId = loadActiveProjectId();
    const match = savedProjects.find((p) => p.id === savedId);
    if (match) return getProjectActiveFile(match).code;
    const ex = DIWA_EXAMPLES[0];
    return ex.files?.[0]?.code ?? ex.code;
  });

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const projectAssetsRecord = useMemo(
    () => assetsToRecord(activeProject?.assets),
    [activeProject?.assets]
  );

  const activeExample = useMemo(
    () =>
      DIWA_EXAMPLES.find((ex) => ex.id === selectedExampleId) ?? DIWA_EXAMPLES[0],
    [selectedExampleId]
  );

  const displayedFiles: DiwaProjectFile[] = useMemo(() => {
    if (activeProject) return getProjectFiles(activeProject);
    const edits = exampleFileEdits[activeExample.id] ?? {};
    if (activeExample.files && activeExample.files.length > 0) {
      return activeExample.files.map((f) => ({
        id: f.name,
        name: f.name,
        code: edits[f.name] ?? f.code,
        updatedAt: 0,
      }));
    }
    const singleName = sanitizeDiwaDownloadName(activeExample.title);
    return [
      {
        id: singleName,
        name: singleName,
        code: edits[singleName] ?? activeExample.code,
        updatedAt: 0,
      },
    ];
  }, [activeProject, activeExample, exampleFileEdits]);

  const activeFile: DiwaProjectFile = useMemo(() => {
    if (activeProject) return getProjectActiveFile(activeProject);
    return (
      displayedFiles.find((f) => f.name === selectedExampleFileName) ??
      displayedFiles[0]
    );
  }, [activeProject, displayedFiles, selectedExampleFileName]);

  const entryFile: DiwaProjectFile = useMemo(() => {
    if (activeProject) return getProjectEntryFile(activeProject);
    return displayedFiles[0];
  }, [activeProject, displayedFiles]);

  const workspaceFilesForActive = useMemo(() => {
    if (activeProject) {
      return buildProjectFilesMap(activeProject, projects, activeFile.id);
    }
    const map: Record<string, string> = {};
    for (const p of projects) {
      for (const f of getProjectFiles(p)) map[f.name] = f.code;
      map[p.name] = p.code;
      if (!/\.(diwa|txt)$/i.test(p.name)) map[`${p.name}.diwa`] = p.code;
    }
    for (const f of displayedFiles) {
      if (f.id === activeFile.id) continue;
      map[f.name] = f.code;
      const stem = f.name.replace(/\.(diwa|txt)$/i, "");
      if (stem) map[stem] = f.code;
    }
    return map;
  }, [activeProject, activeFile.id, displayedFiles, projects]);

  const workspaceFilesForEntry = useMemo(() => {
    if (activeProject) {
      return buildProjectFilesMap(activeProject, projects, entryFile.id);
    }
    const map: Record<string, string> = {};
    for (const p of projects) {
      for (const f of getProjectFiles(p)) map[f.name] = f.code;
      map[p.name] = p.code;
      if (!/\.(diwa|txt)$/i.test(p.name)) map[`${p.name}.diwa`] = p.code;
    }
    for (const f of displayedFiles) {
      if (f.id === entryFile.id) continue;
      map[f.name] = f.code;
      const stem = f.name.replace(/\.(diwa|txt)$/i, "");
      if (stem) map[stem] = f.code;
    }
    return map;
  }, [activeProject, entryFile.id, displayedFiles, projects]);

  // Live compilation state for the open file + project entry file
  const compiled = useMemo(
    () => compileDiwa(sourceCode, { files: workspaceFilesForActive }),
    [sourceCode, workspaceFilesForActive]
  );

  const compiledEntry = useMemo(() => {
    if (activeFile.id === entryFile.id) return compiled;
    return compileDiwa(entryFile.code, { files: workspaceFilesForEntry });
  }, [activeFile.id, entryFile.id, entryFile.code, compiled, workspaceFilesForEntry]);

  const [activeBytecode, setActiveBytecode] = useState(
    () => compiledEntry.bytecode
  );
  const [outputViewMode, setOutputViewMode] = useState<OutputViewMode>(() =>
    isWebsiteBytecode(compiledEntry.bytecode) ? "website" : "console"
  );
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLogEntry[]>([]);
  const [webBlocks, setWebBlocks] = useState<WebRenderBlock[]>([]);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
  const [activeWebVm, setActiveWebVm] = useState<DiwaVM | null>(null);
  const [consoleDurationMs, setConsoleDurationMs] = useState<number | null>(
    null
  );
  const [consolePrompt, setConsolePrompt] = useState<string | null>(null);
  const [waitingKey, setWaitingKey] = useState<string | null>(null);
  const [waitingDelayMs, setWaitingDelayMs] = useState<number | null>(null);
  const [waitingFileImport, setWaitingFileImport] = useState<string | null>(null);
  const [consoleInputText, setConsoleInputText] = useState("");
  const [activeConsoleVm, setActiveConsoleVm] = useState<DiwaVM | null>(null);
  const [vmVars, setVmVars] = useState<Record<string, DiwaValue>>({});
  const [bottomTab, setBottomTab] = useState<BottomInspectorTab>("x86_64");
  const [savedNotice, setSavedNotice] = useState(false);
  const [layoutMode, setLayoutMode] = useState<WorkspaceLayout>("console");
  const [runtimeError, setRuntimeError] = useState<DiwaRuntimeError | null>(null);
  const [focusLineRequest, setFocusLineRequest] = useState<{
    line: number;
    seq: number;
  } | null>(null);
  const [fileNotice, setFileNotice] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);
  const [isDragOverEditor, setIsDragOverEditor] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [commentTriggerSeq, setCommentTriggerSeq] = useState(0);
  const [indentTriggerSeq, setIndentTriggerSeq] = useState(0);
  const [outdentTriggerSeq, setOutdentTriggerSeq] = useState(0);
  const [editorSessionKey, setEditorSessionKey] = useState(0);
  const [undoTriggerSeq, setUndoTriggerSeq] = useState(0);
  const [redoTriggerSeq, setRedoTriggerSeq] = useState(0);
  const [historyStatus, setHistoryStatus] = useState({ canUndo: false, canRedo: false });
  const [formattedNotice, setFormattedNotice] = useState(false);
  const [copiedOutputNotice, setCopiedOutputNotice] = useState(false);
  const [copiedShareNotice, setCopiedShareNotice] = useState(false);
  const [debugVm, setDebugVm] = useState<DiwaVM | null>(null);
  const [debugActiveLine, setDebugActiveLine] = useState<number | null>(null);
  const [breakpoints, setBreakpoints] = useState<Set<number>>(() => new Set());
  const [watchExprs, setWatchExprs] = useState<string[]>([]);
  const [watchInput, setWatchInput] = useState("");
  const [testResults, setTestResults] = useState<DiwaTestResult[] | null>(null);
  const [menuItems, setMenuItems] = useState<DiwaMenuItem[]>([]);
  const [protectedMode, setProtectedMode] = useState(false);
  const [canvasScene, setCanvasScene] = useState<CanvasSceneState | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isAnimPaused, setIsAnimPaused] = useState(false);
  const [animFrameCount, setAnimFrameCount] = useState(0);
  const [animLastDtMs, setAnimLastDtMs] = useState(0);
  const [charts, setCharts] = useState<DiwaChartData[]>([]);
  const [notifications, setNotifications] = useState<DiwaNotification[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const saveFileInputRef = useRef<HTMLInputElement | null>(null);
  const consoleScrollRef = useRef<HTMLDivElement | null>(null);
  const delayTimerRef = useRef<number | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const runTokenRef = useRef(0);
  const pointerRef = useRef<DiwaPointerState>(createDefaultPointerState());
  const keyStateRef = useRef<DiwaKeyState>(createDefaultKeyState());
  const pointerResetQueuedRef = useRef(false);
  const canvasBufferRef = useRef<CanvasSceneState | null>(null);
  const animRafRef = useRef<number | null>(null);
  const animLastTsRef = useRef<number>(0);
  const animMetaRef = useRef<{
    handlerName: string;
    fps: number;
    session: VmLogSession;
    vm: DiwaVM;
    host: RuntimeHost;
  } | null>(null);
  const animPausedRef = useRef(false);
  const animFrameCountRef = useRef(0);
  const animTickActiveRef = useRef(false);
  const notifyTimersRef = useRef<number[]>([]);

  const copy = useMemo(
    () => getAppCopy(preferences.appLanguage),
    [preferences.appLanguage]
  );

  // Sync theme, document language, and preferences
  useEffect(() => {
    applyThemeToDocument(preferences.theme);
    applyLanguageToDocument(preferences.appLanguage);
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    const webHost = activeWebVm
      ? (activeWebVm as unknown as { __diwaHost?: RuntimeHost }).__diwaHost
      : undefined;
    if (webHost) webHost.language = preferences.appLanguage;
    const consoleHost = activeConsoleVm
      ? (activeConsoleVm as unknown as { __diwaHost?: RuntimeHost }).__diwaHost
      : undefined;
    if (consoleHost) consoleHost.language = preferences.appLanguage;
  }, [preferences.appLanguage, activeWebVm, activeConsoleVm]);

  const updatePreferences = useCallback((patch: Partial<DiwaPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  // Persist custom projects
  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveActiveProjectId(activeProjectId);
  }, [activeProjectId]);

  // Keep valid entry bytecode synced
  useEffect(() => {
    if (compiledEntry.success && compiledEntry.bytecode) {
      setActiveBytecode(compiledEntry.bytecode);
    }
  }, [compiledEntry]);

  // Auto-scroll console output to bottom on new logs or prompts
  useEffect(() => {
    const el = consoleScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [consoleLogs, consolePrompt, waitingKey, waitingDelayMs, waitingFileImport, runtimeError]);

  const stopAnimationLoop = useCallback(() => {
    if (animRafRef.current !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
    animMetaRef.current = null;
    animPausedRef.current = false;
    setIsAnimating(false);
    setIsAnimPaused(false);
  }, []);

  const clearNotifyTimers = useCallback(() => {
    if (typeof window === "undefined") return;
    for (const id of notifyTimersRef.current) {
      window.clearTimeout(id);
    }
    notifyTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      if (delayTimerRef.current !== null) {
        window.clearTimeout(delayTimerRef.current);
      }
      if (fetchAbortRef.current !== null) {
        fetchAbortRef.current.abort();
      }
      stopAnimationLoop();
      stopBackgroundMusic();
      clearNotifyTimers();
    };
  }, [clearNotifyTimers, stopAnimationLoop]);

  const cancelPendingAsyncRun = useCallback(() => {
    runTokenRef.current += 1;
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (fetchAbortRef.current !== null) {
      fetchAbortRef.current.abort();
      fetchAbortRef.current = null;
    }
    stopAnimationLoop();
    animTickActiveRef.current = false;
    stopBackgroundMusic();
    clearNotifyTimers();
    keyStateRef.current = createDefaultKeyState();
    pointerResetQueuedRef.current = false;
    setActiveConsoleVm(null);
    setActiveWebVm(null);
    setConsolePrompt(null);
    setWaitingKey(null);
    setWaitingDelayMs(null);
    setWaitingFileImport(null);
  }, [clearNotifyTimers, stopAnimationLoop]);

  const showFileNotice = useCallback((kind: "ok" | "error", text: string) => {
    setFileNotice({ kind, text });
    window.setTimeout(() => {
      setFileNotice((curr) => (curr?.text === text ? null : curr));
    }, 2600);
  }, []);

  const handleCodeChange = (next: string) => {
    cancelPendingAsyncRun();
    setSourceCode(next);
    setRuntimeError(null);
    setDebugVm(null);
    setDebugActiveLine(null);
    setTestResults(null);
    if (activeProjectId) {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== activeProjectId) return p;
          const fileId = getProjectActiveFile(p).id;
          return updateProjectFileCode(p, fileId, next);
        })
      );
    } else {
      setExampleFileEdits((prev) => ({
        ...prev,
        [activeExample.id]: {
          ...(prev[activeExample.id] ?? {}),
          [activeFile.name]: next,
        },
      }));
    }
  };

  const handleFormatCode = () => {
    const formatted = formatDiwaSource(sourceCode);
    if (formatted !== sourceCode) {
      handleCodeChange(formatted);
    }
    setFormattedNotice(true);
    window.setTimeout(() => setFormattedNotice(false), 1400);
  };

  const processConsoleExecResult = useCallback(
    (
      vm: DiwaVM,
      res: ReturnType<DiwaVM["runConsoleStart"]>,
      session: VmLogSession,
      t0: number,
      appendMode: boolean,
      prefixEntries: ConsoleLogEntry[] = []
    ) => {
      if (runTokenRef.current !== session.runToken) return;

      const wasCleared = session.cleared;
      session.cleared = false;
      const flushed = wasCleared ? [...session.logs] : [...prefixEntries, ...session.logs];
      session.logs.length = 0;
      session.uiDirty = false;
      setWebBlocks([...session.webBlocks]);

      if (!appendMode || wasCleared) {
        setConsoleLogs(flushed);
        setBrokenImages({});
      } else if (flushed.length > 0) {
        setConsoleLogs((prev) => [...prev, ...flushed]);
      }

      setConsoleDurationMs(Number((performance.now() - t0).toFixed(2)));

      if (res.status === "error") {
        setRuntimeError(res.error);
        setVmVars(res.error.variables);
        setActiveConsoleVm(null);
        setConsolePrompt(null);
        setWaitingKey(null);
        setWaitingDelayMs(null);
        setWaitingFileImport(null);
      } else if (res.status === "waiting_input") {
        setRuntimeError(null);
        setVmVars(vm.getVariables());
        setActiveConsoleVm(vm);
        setConsolePrompt(res.prompt);
        setConsoleInputText("");
        setWaitingKey(null);
        setWaitingDelayMs(null);
        setWaitingFileImport(null);
      } else if (res.status === "waiting_key") {
        setRuntimeError(null);
        setVmVars(vm.getVariables());
        setActiveConsoleVm(vm);
        setConsolePrompt(null);
        setWaitingKey(res.prompt || copy.console.waitingKeyBanner);
        setWaitingDelayMs(null);
        setWaitingFileImport(null);
      } else if (res.status === "waiting_import_file") {
        setRuntimeError(null);
        setVmVars(vm.getVariables());
        setActiveConsoleVm(vm);
        setConsolePrompt(null);
        setWaitingKey(null);
        setWaitingDelayMs(null);
        setWaitingFileImport(res.prompt || copy.console.importSaveButton);
      } else if (res.status === "waiting_delay") {
        setRuntimeError(null);
        setVmVars(vm.getVariables());
        setActiveConsoleVm(vm);
        setConsolePrompt(null);
        setWaitingKey(null);
        setWaitingDelayMs(res.ms);
        setWaitingFileImport(null);
        delayTimerRef.current = window.setTimeout(() => {
          if (runTokenRef.current !== session.runToken) return;
          delayTimerRef.current = null;
          setWaitingDelayMs(null);
          session.logs.length = 0;
          session.cleared = false;
          const nextRes = vm.resumeDelay();
          processConsoleExecResult(vm, nextRes, session, t0, true, []);
        }, res.ms);
      } else if (res.status === "waiting_fetch") {
        setRuntimeError(null);
        setVmVars(vm.getVariables());
        setActiveConsoleVm(vm);
        setConsolePrompt(null);
        setWaitingKey(null);
        setWaitingDelayMs(null);
        setWaitingFileImport(null);
        const controller = new AbortController();
        fetchAbortRef.current = controller;
        void (async () => {
          let responseText = "";
          try {
            const resp = await fetch(res.url, { signal: controller.signal });
            responseText = await resp.text();
          } catch (err) {
            if (controller.signal.aborted) return;
            responseText = JSON.stringify({
              ok: false,
              url: res.url,
              error: err instanceof Error ? err.message : "Network fetch failed",
            });
          }
          if (runTokenRef.current !== session.runToken) return;
          fetchAbortRef.current = null;
          session.logs.length = 0;
          session.cleared = false;
          const nextRes = vm.submitFetchResult(responseText, res.destPath);
          processConsoleExecResult(vm, nextRes, session, t0, true, []);
        })();
      } else {
        setRuntimeError(null);
        setVmVars(vm.getVariables());
        setActiveConsoleVm(null);
        setActiveWebVm(vm);
        setConsolePrompt(null);
        setWaitingKey(null);
        setWaitingDelayMs(null);
        setWaitingFileImport(null);
      }
    },
    [copy.console.importSaveButton, copy.console.waitingKeyBanner]
  );

  const pushNotificationItem = useCallback((notif: DiwaNotification) => {
    setNotifications((prev) => [...prev.slice(-4), notif]);
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification(notif.title || "Diwa", { body: notif.message });
      } catch {
        // Ignore browser notification failure
      }
    }
  }, []);

  const buildInteractiveHostCallbacks = useCallback(
    (
      session: VmLogSession,
      vmRefBox: { vm: DiwaVM | null; host: RuntimeHost | null }
    ): Partial<RuntimeHost> => ({
      onCanvasInit: (width, height, bg) => {
        if (runTokenRef.current !== session.runToken) return;
        const nextScene: CanvasSceneState = {
          width,
          height,
          background: bg,
          ops: [],
          revision: (canvasBufferRef.current?.revision ?? 0) + 1,
        };
        canvasBufferRef.current = nextScene;
        setCanvasScene(nextScene);
      },
      onCanvasDraw: (op) => {
        if (runTokenRef.current !== session.runToken) return;
        const curr =
          canvasBufferRef.current ??
          ({
            width: 360,
            height: 240,
            background: "#0f172a",
            ops: [],
            revision: 0,
          } satisfies CanvasSceneState);
        const nextOps =
          op.kind === "clear"
            ? op.color
              ? [op]
              : []
            : [...curr.ops, op];
        const nextScene: CanvasSceneState = {
          ...curr,
          background: op.kind === "clear" && op.color ? op.color : curr.background,
          ops: nextOps,
          revision: curr.revision + 1,
        };
        canvasBufferRef.current = nextScene;
        if (!animTickActiveRef.current) {
          setCanvasScene(nextScene);
        }
      },
      onStartAnimate: (handlerName, fps) => {
        if (runTokenRef.current !== session.runToken || typeof window === "undefined") return;
        stopAnimationLoop();
        if (!vmRefBox.vm || !vmRefBox.host) return;
        animFrameCountRef.current = 0;
        animPausedRef.current = false;
        setAnimFrameCount(0);
        setAnimLastDtMs(0);
        setIsAnimPaused(false);
        setIsAnimating(true);

        const meta = {
          handlerName,
          fps: Math.max(1, Math.min(60, fps || 30)),
          session,
          vm: vmRefBox.vm,
          host: vmRefBox.host,
        };
        animMetaRef.current = meta;
        const intervalMs = 1000 / meta.fps;
        animLastTsRef.current = performance.now();
        let lastFrameTs = animLastTsRef.current;

        const tick = (now: number) => {
          if (runTokenRef.current !== session.runToken || animPausedRef.current) {
            if (runTokenRef.current !== session.runToken) {
              setIsAnimating(false);
            }
            return;
          }
          if (now - lastFrameTs >= intervalMs - 1) {
            const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTs) / 1000));
            lastFrameTs = now;
            animTickActiveRef.current = true;
            let res: ReturnType<DiwaVM["runFunctionByName"]>;
            try {
              res = meta.vm.runFunctionByName(meta.handlerName, meta.host, [dt]);
            } finally {
              animTickActiveRef.current = false;
            }
            if (canvasBufferRef.current) {
              setCanvasScene(canvasBufferRef.current);
            }
            pointerRef.current.dx = 0;
            pointerRef.current.dy = 0;
            pointerRef.current.clicked = false;
            pointerRef.current.just_released = false;
            pointerRef.current.wheel = 0;
            keyStateRef.current.pressedKeys.clear();
            animFrameCountRef.current += 1;
            setAnimFrameCount(animFrameCountRef.current);
            setAnimLastDtMs(Number((dt * 1000).toFixed(1)));
            if (meta.session.uiDirty) {
              meta.session.uiDirty = false;
              setWebBlocks([...meta.session.webBlocks]);
            }
            if (res.status === "error") {
              stopAnimationLoop();
              processConsoleExecResult(meta.vm, res, session, now, true, []);
              return;
            }
          }
          animRafRef.current = window.requestAnimationFrame(tick);
        };

        animRafRef.current = window.requestAnimationFrame(tick);
      },
      onStopAnimate: () => {
        stopAnimationLoop();
      },
      onPlayMusic: (presetOrNotes, tempoBpm, loop) => {
        if (runTokenRef.current !== session.runToken) return;
        startBackgroundMusic(presetOrNotes, tempoBpm, loop);
      },
      onStopMusic: () => {
        stopBackgroundMusic();
      },
      getPointerState: () => ({ ...pointerRef.current }),
      onPointerStateRead: () => {
        if (animRafRef.current !== null || pointerResetQueuedRef.current) return;
        pointerResetQueuedRef.current = true;
        queueMicrotask(() => {
          pointerResetQueuedRef.current = false;
          if (animRafRef.current !== null) return;
          pointerRef.current.dx = 0;
          pointerRef.current.dy = 0;
          pointerRef.current.clicked = false;
          pointerRef.current.just_released = false;
          pointerRef.current.wheel = 0;
        });
      },
      isKeyDown: (key?: string) => {
        const down = keyStateRef.current.downKeys;
        if (!key) return down.size > 0;
        return down.has(normalizeDiwaKeyName(key));
      },
      isKeyPressed: (key?: string) => {
        const pressed = keyStateRef.current.pressedKeys;
        if (!key) return pressed.size > 0;
        return pressed.has(normalizeDiwaKeyName(key));
      },
      onNotify: (notif) => {
        if (runTokenRef.current !== session.runToken) return;
        if (notif.delayMs > 0 && typeof window !== "undefined") {
          const timerId = window.setTimeout(() => {
            if (runTokenRef.current !== session.runToken) return;
            pushNotificationItem(notif);
          }, notif.delayMs);
          notifyTimersRef.current.push(timerId);
        } else {
          pushNotificationItem(notif);
        }
      },
      onDrawChart: (chart) => {
        if (runTokenRef.current !== session.runToken) return;
        setCharts((prev) => [...prev, chart]);
      },
    }),
    [
      processConsoleExecResult,
      pushNotificationItem,
      stopAnimationLoop,
    ]
  );

  const startConsoleRun = useCallback(
    (prog: NonNullable<typeof compiled.bytecode>, modeOverride?: OutputViewMode) => {
      cancelPendingAsyncRun();
      setDebugVm(null);
      setDebugActiveLine(null);
      setMenuItems([]);
      setProtectedMode(false);
      canvasBufferRef.current = null;
      setCanvasScene(null);
      setAnimFrameCount(0);
      setAnimLastDtMs(0);
      animFrameCountRef.current = 0;
      setCharts([]);
      setNotifications([]);
      pointerRef.current = createDefaultPointerState();
      keyStateRef.current = createDefaultKeyState();
      pointerResetQueuedRef.current = false;
      const t0 = performance.now();
      const runToken = runTokenRef.current;
      const useWebsiteHost =
        (modeOverride ?? outputViewMode) === "website" || isWebsiteBytecode(prog);
      const session: VmLogSession = {
        logs: [],
        webBlocks: [],
        uiDirty: false,
        uiCounter: 0,
        activeWebColor: undefined,
        activeConsoleColor: undefined,
        websiteHost: useWebsiteHost,
        cleared: false,
        runToken,
      };
      const vm = new DiwaVM(prog);
      const vmRefBox: { vm: DiwaVM | null; host: RuntimeHost | null } = {
        vm,
        host: null,
      };

      const upsertUiLabel = (id: string, text: string, color?: string) => {
        const resolved = color ? resolveDiwaCssColor(color) ?? undefined : session.activeWebColor;
        const existing = session.webBlocks.find(
          (b): b is Extract<WebRenderBlock, { kind: "label" }> =>
            b.kind === "label" && b.id === id
        );
        if (existing) {
          existing.text = text;
          if (color !== undefined) existing.color = resolved;
        } else {
          session.webBlocks.push({
            kind: "label",
            id,
            text,
            color: resolved,
          });
        }
        session.uiDirty = true;
      };

      const upsertUiButton = (
        label: string,
        handler: string,
        options?: { id?: string; args?: DiwaValue[]; disabled?: boolean }
      ) => {
        const nextId = options?.id?.trim();
        const existing = nextId
          ? session.webBlocks.find(
              (b): b is Extract<WebRenderBlock, { kind: "button" }> =>
                b.kind === "button" && b.id === nextId
            )
          : undefined;
        if (existing) {
          existing.label = label;
          existing.handler = handler;
          existing.args = options?.args;
          existing.disabled = Boolean(options?.disabled);
        } else {
          session.uiCounter = (session.uiCounter ?? 0) + 1;
          session.webBlocks.push({
            kind: "button",
            id: nextId || `btn-${session.uiCounter}`,
            label,
            handler,
            args: options?.args,
            disabled: Boolean(options?.disabled),
          });
        }
        session.uiDirty = true;
      };

      const host = createConsoleHost(
        (msg, color) => {
          const effectiveColor =
            color ??
            (useWebsiteHost ? session.activeWebColor : session.activeConsoleColor);
          session.logs.push({ text: msg, color: effectiveColor });
          const resolvedCss = effectiveColor ? resolveDiwaCssColor(effectiveColor) : null;
          session.webBlocks.push({
            kind: "text",
            text: msg,
            color: resolvedCss ?? undefined,
          });
        },
        {
          language: preferences.appLanguage,
          assets: projectAssetsRecord,
          onClear: () => {
            session.logs.length = 0;
            session.webBlocks.length = 0;
            session.uiDirty = true;
            session.cleared = true;
          },
          onSound: playRetroSound,
          onExportSave: triggerJsonFileDownload,
          supportsAsyncDelay: true,
          supportsKeyWait: true,
          supportsFileImport: true,
          supportsAsyncFetch: true,
          onSetColor: (rawColor: string) => {
            const trimmed = rawColor.trim();
            if (!trimmed) {
              session.activeWebColor = undefined;
              session.activeConsoleColor = undefined;
              return;
            }
            const resolved = resolveDiwaCssColor(trimmed);
            if (!resolved) {
              const errMsg = `Mali: hindi kilalang kulay "${trimmed}". Subukan ang "green", "white", "red", o "#22c55e".`;
              if (useWebsiteHost) {
                session.webBlocks.push({ kind: "error", text: errMsg });
              } else {
                session.logs.push({ text: errMsg, color: "red" });
              }
              return;
            }
            session.activeWebColor = resolved;
            session.activeConsoleColor = resolved;
          },
          onOpenWeb: (url: string) => {
            if (useWebsiteHost) {
              session.webBlocks.push({ kind: "weblink", url });
            }
            session.logs.push({ text: url, color: "cyan", href: url });
          },
          onMenuChange: (items: DiwaMenuItem[]) => {
            if (runTokenRef.current === session.runToken) {
              setMenuItems([...items]);
            }
          },
          onProtectChange: (enabled: boolean) => {
            if (runTokenRef.current === session.runToken) {
              setProtectedMode(enabled);
            }
          },
          onWebButton: (
            label: string,
            handler: string,
            options?: { id?: string; args?: DiwaValue[]; disabled?: boolean }
          ) => {
            upsertUiButton(label, handler, options);
            if (useWebsiteHost) {
              session.logs.push({ text: `[Pindutan: ${label}]`, color: "yellow" });
            }
          },
          onUiLabel: (id: string, text: string, color?: string) => {
            upsertUiLabel(id, text, color);
          },
          onSetText: (id: string, text: string, color?: string) => {
            const btn = session.webBlocks.find(
              (b): b is Extract<WebRenderBlock, { kind: "button" }> =>
                b.kind === "button" && b.id === id
            );
            if (btn) {
              btn.label = text;
              session.uiDirty = true;
              return true;
            }
            const lbl = session.webBlocks.find(
              (b): b is Extract<WebRenderBlock, { kind: "label" }> =>
                b.kind === "label" && b.id === id
            );
            if (lbl) {
              lbl.text = text;
              if (color !== undefined) {
                lbl.color = resolveDiwaCssColor(color) ?? undefined;
              }
              session.uiDirty = true;
              return true;
            }
            return false;
          },
          onSetButton: (id: string, opts: { label?: string; disabled?: boolean }) => {
            const btn = session.webBlocks.find(
              (b): b is Extract<WebRenderBlock, { kind: "button" }> =>
                b.kind === "button" && b.id === id
            );
            if (!btn) return false;
            if (opts.label !== undefined) btn.label = opts.label;
            if (opts.disabled !== undefined) btn.disabled = opts.disabled;
            session.uiDirty = true;
            return true;
          },
          ...buildInteractiveHostCallbacks(session, vmRefBox),
          ...(useWebsiteHost
            ? {
                onWebTitle: (text: string) => {
                  session.webBlocks.push({
                    kind: "title",
                    text,
                    color: session.activeWebColor,
                  });
                  session.logs.push({ text: `[Pamagat] ${text}`, color: "yellow" });
                },
                onWebParagraph: (text: string) => {
                  session.webBlocks.push({
                    kind: "paragraph",
                    text,
                    color: session.activeWebColor,
                  });
                  session.logs.push({ text, color: session.activeWebColor });
                },
                onWebImage: (src: string, alt?: string) => {
                  const check = sanitizeDiwaImageSrc(src);
                  if (!check.ok) {
                    session.webBlocks.push({ kind: "error", text: check.reasonTagalog });
                    session.logs.push({ text: check.reasonTagalog, color: "red" });
                    return;
                  }
                  session.webBlocks.push({
                    kind: "image",
                    src: check.src,
                    alt: alt ?? "",
                  });
                  session.logs.push({ text: `[Larawan: ${alt || check.src}]`, color: "cyan" });
                },
              }
            : {}),
        }
      );
      vmRefBox.host = host;
      (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession = session;
      (vm as unknown as { __diwaHost?: RuntimeHost }).__diwaHost = host;
      const res = vm.runConsoleStart(host);
      processConsoleExecResult(vm, res, session, t0, false, []);
    },
    [
      buildInteractiveHostCallbacks,
      cancelPendingAsyncRun,
      outputViewMode,
      preferences.appLanguage,
      processConsoleExecResult,
      projectAssetsRecord,
    ]
  );

  const handleWebsiteButtonClick = useCallback(
    (handlerName: string, args?: DiwaValue[]) => {
      if (!activeWebVm) return;
      const session = (activeWebVm as unknown as { __diwaSession?: VmLogSession }).__diwaSession;
      const host = (activeWebVm as unknown as { __diwaHost?: RuntimeHost }).__diwaHost;
      if (!session || !host || runTokenRef.current !== session.runToken) return;
      session.logs.length = 0;
      session.cleared = false;
      const t0 = performance.now();
      const res = activeWebVm.runFunctionByName(handlerName, host, args ?? []);
      processConsoleExecResult(activeWebVm, res, session, t0, true, []);
    },
    [activeWebVm, processConsoleExecResult]
  );

  const handleSwitchOutputViewMode = useCallback(
    (nextMode: OutputViewMode) => {
      setOutputViewMode(nextMode);
      if (nextMode === "website" && compiledEntry.success && compiledEntry.bytecode) {
        const currentSession = activeWebVm
          ? (activeWebVm as unknown as { __diwaSession?: VmLogSession }).__diwaSession
          : undefined;
        if (!currentSession?.websiteHost) {
          startConsoleRun(compiledEntry.bytecode, "website");
        }
      }
    },
    [activeWebVm, compiledEntry.bytecode, compiledEntry.success, startConsoleRun]
  );

  useEffect(() => {
    if (waitingKey === null || !activeConsoleVm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ["Shift", "Control", "Alt", "Meta", "CapsLock", "NumLock", "ScrollLock"].includes(
          e.key
        )
      ) {
        return;
      }
      e.preventDefault();
      const vm = activeConsoleVm;
      const session = (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession;
      if (!session || runTokenRef.current !== session.runToken) return;
      setWaitingKey(null);
      session.logs.length = 0;
      session.cleared = false;
      const t0 = performance.now();
      const res = vm.submitKeyInput(e.key);
      processConsoleExecResult(vm, res, session, t0, true, []);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [waitingKey, activeConsoleVm, processConsoleExecResult]);

  useEffect(() => {
    if ((!isAnimating && canvasScene === null) || waitingKey !== null) return;
    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const norm = normalizeDiwaKeyName(e.key);
      if (!norm) return;
      if (
        document.activeElement?.tagName === "CANVAS" &&
        ["arrowup", "arrowdown", "arrowleft", "arrowright", "space"].includes(norm)
      ) {
        e.preventDefault();
      }
      if (!e.repeat && !keyStateRef.current.downKeys.has(norm)) {
        keyStateRef.current.pressedKeys.add(norm);
      }
      keyStateRef.current.downKeys.add(norm);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const norm = normalizeDiwaKeyName(e.key);
      if (!norm) return;
      keyStateRef.current.downKeys.delete(norm);
    };
    const onWindowBlur = () => {
      keyStateRef.current.downKeys.clear();
      keyStateRef.current.pressedKeys.clear();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [isAnimating, canvasScene, waitingKey]);

  const handleSaveImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeConsoleVm || waitingFileImport === null) return;
    const vm = activeConsoleVm;
    const session = (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession;
    if (!session || runTokenRef.current !== session.runToken) return;
    let parsed: DiwaValue = null;
    try {
      parsed = JSON.parse(await file.text()) as DiwaValue;
    } catch {
      parsed = null;
    }
    setWaitingFileImport(null);
    session.logs.length = 0;
    session.cleared = false;
    const t0 = performance.now();
    const res = vm.submitImportedSave(parsed);
    processConsoleExecResult(vm, res, session, t0, true, []);
  };

  const handleTriggerWaitKeyTouch = (key = " ") => {
    if (waitingKey === null || !activeConsoleVm) return;
    const vm = activeConsoleVm;
    const session = (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession;
    if (!session || runTokenRef.current !== session.runToken) return;
    setWaitingKey(null);
    session.logs.length = 0;
    session.cleared = false;
    const t0 = performance.now();
    const res = vm.submitKeyInput(key);
    processConsoleExecResult(vm, res, session, t0, true, []);
  };

  const handleCancelSaveImport = () => {
    if (!activeConsoleVm || waitingFileImport === null) return;
    const vm = activeConsoleVm;
    const session = (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession;
    if (!session || runTokenRef.current !== session.runToken) return;
    setWaitingFileImport(null);
    session.logs.length = 0;
    session.cleared = false;
    const t0 = performance.now();
    const res = vm.submitImportedSave(null);
    processConsoleExecResult(vm, res, session, t0, true, []);
  };

  const applyDebugResult = useCallback(
    (
      vm: DiwaVM,
      res: ReturnType<DiwaVM["startDebugSession"]>,
      prefixLines: ConsoleLogEntry[] = []
    ) => {
      const session =
        (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession ?? {
          logs: [],
          webBlocks: [],
          websiteHost: false,
          cleared: false,
          runToken: runTokenRef.current,
        };
      const wasCleared = session.cleared;
      session.cleared = false;
      const flushed = wasCleared ? [...session.logs] : [...prefixLines, ...session.logs];
      session.logs.length = 0;
      if (wasCleared) {
        setConsoleLogs(flushed);
      } else if (flushed.length > 0) {
        setConsoleLogs((prev) => [...prev, ...flushed]);
      }

      setVmVars(res.variables);
      if (res.status === "paused") {
        setDebugVm(vm);
        setDebugActiveLine(res.line);
        setConsolePrompt(null);
        setRuntimeError(null);
      } else if (res.status === "waiting_input") {
        setDebugVm(vm);
        setDebugActiveLine(res.line);
        setConsolePrompt(res.prompt);
        setConsoleInputText("");
        setRuntimeError(null);
      } else if (res.status === "error") {
        setDebugVm(null);
        setDebugActiveLine(null);
        setConsolePrompt(null);
        setRuntimeError(res.error);
      } else {
        setDebugVm(null);
        setDebugActiveLine(null);
        setConsolePrompt(null);
        setRuntimeError(null);
      }
    },
    []
  );

  const handleStepExecution = useCallback(() => {
    if (!compiledEntry.success || !compiledEntry.bytecode) return;

    if (!debugVm) {
      cancelPendingAsyncRun();
      canvasBufferRef.current = null;
      setCanvasScene(null);
      setCharts([]);
      setNotifications([]);
      const session: VmLogSession = {
        logs: [],
        webBlocks: [],
        websiteHost: false,
        cleared: false,
        runToken: runTokenRef.current,
      };
      const vm = new DiwaVM(compiledEntry.bytecode);
      const vmRefBox: { vm: DiwaVM | null; host: RuntimeHost | null } = {
        vm,
        host: null,
      };
      const host = createConsoleHost(
        (msg, color) => session.logs.push({ text: msg, color }),
        {
          language: preferences.appLanguage,
          assets: projectAssetsRecord,
          onClear: () => {
            session.logs.length = 0;
            session.cleared = true;
          },
          onSound: playRetroSound,
          onExportSave: triggerJsonFileDownload,
          ...buildInteractiveHostCallbacks(session, vmRefBox),
        }
      );
      vmRefBox.host = host;
      (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession = session;

      setConsoleLogs([]);
      setConsoleDurationMs(null);
      setConsolePrompt(null);
      setRuntimeError(null);

      const res = vm.startDebugSession(host);
      applyDebugResult(vm, res);
      return;
    }

    if (consolePrompt !== null) return;
    const res = debugVm.stepNextLine();
    applyDebugResult(debugVm, res);
  }, [compiledEntry.success, compiledEntry.bytecode, debugVm, consolePrompt, applyDebugResult, buildInteractiveHostCallbacks, cancelPendingAsyncRun, preferences.appLanguage, projectAssetsRecord]);

  const toggleBreakpoint = useCallback((line: number) => {
    setBreakpoints((prev) => {
      const next = new Set(prev);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });
  }, []);

  const handleContinueDebug = useCallback(() => {
    if (!debugVm || consolePrompt !== null) return;
    const t0 = performance.now();
    const res = debugVm.continueDebugExecution(breakpoints);
    setConsoleDurationMs(Number((performance.now() - t0).toFixed(2)));
    applyDebugResult(debugVm, res);
  }, [debugVm, consolePrompt, breakpoints, applyDebugResult]);

  const handleStopDebug = useCallback(() => {
    setDebugVm(null);
    setDebugActiveLine(null);
    setConsolePrompt(null);
  }, []);

  const handleRunTests = useCallback(() => {
    if (!compiledEntry.success || !compiledEntry.bytecode) return;
    const tests = compiledEntry.bytecode.tests ?? [];
    if (tests.length === 0) {
      setTestResults([]);
      return;
    }
    cancelPendingAsyncRun();
    setDebugVm(null);
    setDebugActiveLine(null);
    setRuntimeError(null);
    const vm = new DiwaVM(compiledEntry.bytecode);
    const collectedLogs: ConsoleLogEntry[] = [];
    const host = createConsoleHost(
      (msg, color) => collectedLogs.push({ text: msg, color }),
      { language: preferences.appLanguage }
    );
    const t0 = performance.now();
    const results = vm.runTests(host);
    setConsoleDurationMs(Number((performance.now() - t0).toFixed(2)));
    setConsoleLogs(collectedLogs);
    setTestResults(results);
    setOutputViewMode("console");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobilePane("console");
      setMobileConsoleTab("output");
    }
  }, [compiledEntry, cancelPendingAsyncRun, preferences.appLanguage]);

  const handleAddWatchExpr = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      const expr = watchInput.trim();
      if (!expr) return;
      setWatchExprs((prev) => (prev.includes(expr) ? prev : [...prev, expr]));
      setWatchInput("");
    },
    [watchInput]
  );

  const handleRemoveWatchExpr = useCallback((expr: string) => {
    setWatchExprs((prev) => prev.filter((item) => item !== expr));
  }, []);

  const watchResults = useMemo(() => {
    const targetVm = debugVm ?? activeConsoleVm ?? activeWebVm;
    return watchExprs.map((expr) => {
      if (!targetVm) return { expr, ok: false as const, text: "—" };
      const res = targetVm.evaluateWatchExpression(expr);
      return res.ok
        ? { expr, ok: true as const, text: res.formatted }
        : { expr, ok: false as const, text: res.error };
    });
  }, [watchExprs, debugVm, activeConsoleVm, activeWebVm, vmVars, debugActiveLine]);

  const handleSubmitConsoleInput = (e: React.FormEvent) => {
    e.preventDefault();
    if (consolePrompt === null) return;
    const submitted = consoleInputText;
    const promptPrefix = consolePrompt ? `${consolePrompt} ` : "> ";
    const prefixEntry: ConsoleLogEntry = { text: `${promptPrefix}${submitted}` };

    if (debugVm) {
      setConsoleInputText("");
      const res = debugVm.submitDebugInput(submitted);
      applyDebugResult(debugVm, res, [prefixEntry]);
      return;
    }

    if (!activeConsoleVm) return;
    const t0 = performance.now();
    const vm = activeConsoleVm;
    const session =
      (vm as unknown as { __diwaSession?: VmLogSession }).__diwaSession ?? {
        logs: [],
        webBlocks: [],
        websiteHost: false,
        cleared: false,
        runToken: runTokenRef.current,
      };
    session.logs.length = 0;
    session.webBlocks.length = 0;
    session.cleared = false;
    setConsoleInputText("");
    const res = vm.submitConsoleInput(submitted);
    processConsoleExecResult(vm, res, session, t0, true, [prefixEntry]);
  };

  const executeProgram = useCallback(
    (prog = compiledEntry.bytecode, modeOverride?: OutputViewMode) => {
      if (!prog) return;
      setActiveBytecode(prog);
      startConsoleRun(prog, modeOverride);
    },
    [compiledEntry.bytecode, startConsoleRun]
  );

  // Run initial console script on mount, or decode a #diwa= share URL if present
  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    if (hash.startsWith("#diwa=")) {
      let cancelled = false;
      void decodeShareHash(hash).then((decoded) => {
        if (cancelled) return;
        if (!decoded.ok) {
          showFileNotice("error", decoded.error);
          if (activeBytecode) {
            const initMode: OutputViewMode = isWebsiteBytecode(activeBytecode)
              ? "website"
              : "console";
            setOutputViewMode(initMode);
            startConsoleRun(activeBytecode, initMode);
          }
          return;
        }
        const sharedProj = materializeSharedProject(decoded.payload);
        const currActive = getProjectActiveFile(sharedProj);
        const currEntry = getProjectEntryFile(sharedProj);
        setProjects((prev) => [sharedProj, ...prev]);
        setActiveProjectId(sharedProj.id);
        setSourceCode(currActive.code);
        setEditorSessionKey((k) => k + 1);
        showFileNotice("ok", sharedProj.name);
        const filesMap = buildProjectFilesMap(sharedProj, projects, currEntry.id);
        const c = compileDiwa(currEntry.code, { files: filesMap });
        if (c.bytecode) {
          const nextMode: OutputViewMode = isWebsiteBytecode(c.bytecode)
            ? "website"
            : "console";
          setOutputViewMode(nextMode);
          startConsoleRun(c.bytecode, nextMode);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    if (activeBytecode) {
      const initMode: OutputViewMode = isWebsiteBytecode(activeBytecode)
        ? "website"
        : "console";
      setOutputViewMode(initMode);
      startConsoleRun(activeBytecode, initMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCompileAndRun = useCallback(() => {
    if (!compiledEntry.success || !compiledEntry.bytecode) return;
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobilePane("console");
      setMobileConsoleTab("output");
    }
    const autoWebsite = isWebsiteBytecode(compiledEntry.bytecode);
    if (autoWebsite && outputViewMode !== "website") {
      setOutputViewMode("website");
      executeProgram(compiledEntry.bytecode, "website");
      return;
    }
    executeProgram(compiledEntry.bytecode);
  }, [compiledEntry, executeProgram, outputViewMode]);

  const handleToggleAnimPause = useCallback(() => {
    const meta = animMetaRef.current;
    if (!meta || typeof window === "undefined") return;
    if (!animPausedRef.current) {
      if (animRafRef.current !== null) {
        window.cancelAnimationFrame(animRafRef.current);
        animRafRef.current = null;
      }
      animPausedRef.current = true;
      setIsAnimPaused(true);
      setIsAnimating(false);
      setVmVars(meta.vm.getVariables());
      return;
    }
    if (runTokenRef.current !== meta.session.runToken) return;
    animPausedRef.current = false;
    setIsAnimPaused(false);
    setIsAnimating(true);
    const intervalMs = 1000 / meta.fps;
    let lastFrameTs = performance.now();
    const tick = (now: number) => {
      if (runTokenRef.current !== meta.session.runToken || animPausedRef.current) {
        if (runTokenRef.current !== meta.session.runToken) {
          setIsAnimating(false);
        }
        return;
      }
      if (now - lastFrameTs >= intervalMs - 1) {
        const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTs) / 1000));
        lastFrameTs = now;
        animTickActiveRef.current = true;
        let res: ReturnType<DiwaVM["runFunctionByName"]>;
        try {
          res = meta.vm.runFunctionByName(meta.handlerName, meta.host, [dt]);
        } finally {
          animTickActiveRef.current = false;
        }
        if (canvasBufferRef.current) {
          setCanvasScene(canvasBufferRef.current);
        }
        pointerRef.current.dx = 0;
        pointerRef.current.dy = 0;
        pointerRef.current.clicked = false;
        pointerRef.current.just_released = false;
        pointerRef.current.wheel = 0;
        keyStateRef.current.pressedKeys.clear();
        animFrameCountRef.current += 1;
        setAnimFrameCount(animFrameCountRef.current);
        setAnimLastDtMs(Number((dt * 1000).toFixed(1)));
        if (meta.session.uiDirty) {
          meta.session.uiDirty = false;
          setWebBlocks([...meta.session.webBlocks]);
        }
        if (res.status === "error") {
          stopAnimationLoop();
          processConsoleExecResult(meta.vm, res, meta.session, now, true, []);
          return;
        }
      }
      animRafRef.current = window.requestAnimationFrame(tick);
    };
    animRafRef.current = window.requestAnimationFrame(tick);
  }, [processConsoleExecResult, stopAnimationLoop]);

  const handleStepAnimFrame = useCallback(() => {
    const meta = animMetaRef.current;
    if (!meta || !animPausedRef.current) return;
    if (runTokenRef.current !== meta.session.runToken) return;
    const dt = 1 / Math.max(1, meta.fps);
    const t0 = performance.now();
    animTickActiveRef.current = true;
    let res: ReturnType<DiwaVM["runFunctionByName"]>;
    try {
      res = meta.vm.runFunctionByName(meta.handlerName, meta.host, [dt]);
    } finally {
      animTickActiveRef.current = false;
    }
    if (canvasBufferRef.current) {
      setCanvasScene(canvasBufferRef.current);
    }
    pointerRef.current.dx = 0;
    pointerRef.current.dy = 0;
    pointerRef.current.clicked = false;
    pointerRef.current.just_released = false;
    pointerRef.current.wheel = 0;
    keyStateRef.current.pressedKeys.clear();
    animFrameCountRef.current += 1;
    setAnimFrameCount(animFrameCountRef.current);
    setAnimLastDtMs(Number((dt * 1000).toFixed(1)));
    setVmVars(meta.vm.getVariables());
    if (meta.session.uiDirty) {
      meta.session.uiDirty = false;
      setWebBlocks([...meta.session.webBlocks]);
    }
    if (res.status === "error") {
      stopAnimationLoop();
      processConsoleExecResult(meta.vm, res, meta.session, t0, true, []);
    }
  }, [processConsoleExecResult, stopAnimationLoop]);

  const handleSelectWorkspaceItem = (val: string) => {
    cancelPendingAsyncRun();
    setRuntimeError(null);
    setDebugVm(null);
    setDebugActiveLine(null);
    if (val.startsWith("proj:")) {
      const id = val.slice(5);
      const found = projects.find((p) => p.id === id);
      if (!found) return;
      const norm = normalizeProject(found);
      const currActive = getProjectActiveFile(norm);
      const currEntry = getProjectEntryFile(norm);
      setActiveProjectId(norm.id);
      setSourceCode(currActive.code);
      setEditorSessionKey((k) => k + 1);
      const filesMap = buildProjectFilesMap(norm, projects, currEntry.id);
      const c = compileDiwa(currEntry.code, { files: filesMap });
      if (c.bytecode) {
        const nextMode: OutputViewMode = isWebsiteBytecode(c.bytecode)
          ? "website"
          : "console";
        setOutputViewMode(nextMode);
        startConsoleRun(c.bytecode, nextMode);
      } else {
        setConsoleLogs([]);
        setWebBlocks([]);
      }
      return;
    }

    const ex = DIWA_EXAMPLES.find((item) => item.id === val);
    if (!ex) return;
    const edits = exampleFileEdits[ex.id] ?? {};
    const firstFileName =
      ex.files && ex.files.length > 0
        ? ex.files[0].name
        : sanitizeDiwaDownloadName(ex.title);
    const firstCode =
      edits[firstFileName] ?? (ex.files && ex.files.length > 0 ? ex.files[0].code : ex.code);

    setActiveProjectId(null);
    setSelectedExampleId(ex.id);
    setSelectedExampleFileName(firstFileName);
    setSourceCode(firstCode);
    setEditorSessionKey((k) => k + 1);

    const filesMap: Record<string, string> = {};
    for (const p of projects) {
      for (const f of getProjectFiles(p)) filesMap[f.name] = f.code;
      filesMap[p.name] = p.code;
      if (!/\.(diwa|txt)$/i.test(p.name)) filesMap[`${p.name}.diwa`] = p.code;
    }
    if (ex.files) {
      for (const f of ex.files.slice(1)) {
        const fCode = edits[f.name] ?? f.code;
        filesMap[f.name] = fCode;
        const stem = f.name.replace(/\.(diwa|txt)$/i, "");
        if (stem) filesMap[stem] = fCode;
      }
    }
    const c = compileDiwa(firstCode, { files: filesMap });
    if (c.bytecode) {
      const nextMode: OutputViewMode = isWebsiteBytecode(c.bytecode)
        ? "website"
        : "console";
      setOutputViewMode(nextMode);
      startConsoleRun(c.bytecode, nextMode);
    } else {
      setConsoleLogs([]);
      setWebBlocks([]);
    }
  };

  const promoteCurrentExampleToProject = useCallback((): DiwaProject => {
    const now = Date.now();
    const existingNames = new Set(projects.map((p) => p.name.toLowerCase()));
    let uniqueName = activeExample.title;
    let suffix = 2;
    while (existingNames.has(uniqueName.toLowerCase())) {
      uniqueName = `${activeExample.title} (${suffix})`;
      suffix += 1;
    }
    const clonedFiles: DiwaProjectFile[] = displayedFiles.map((f, idx) => ({
      id: `file-${idx}-${now}`,
      name: f.name,
      code: f.id === activeFile.id ? sourceCode : f.code,
      updatedAt: now,
    }));
    const activeIdx = Math.max(
      0,
      displayedFiles.findIndex((f) => f.id === activeFile.id)
    );
    const dialect: DiwaProject["dialect"] =
      activeExample.language === "English"
        ? "English"
        : activeExample.language === "Español"
          ? "Español"
          : activeExample.language === "日本語"
            ? "日本語"
            : "Tagalog";
    return {
      id: `proj-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: uniqueName,
      dialect,
      code: clonedFiles[0]?.code ?? sourceCode,
      files: clonedFiles,
      entryFileId: clonedFiles[0].id,
      activeFileId: clonedFiles[activeIdx].id,
      updatedAt: now,
    };
  }, [activeExample, activeFile.id, displayedFiles, projects, sourceCode]);

  const handleSelectProjectFile = useCallback(
    (fileId: string, preserveRuntime = false) => {
      if (!preserveRuntime) {
        cancelPendingAsyncRun();
        setRuntimeError(null);
        setDebugVm(null);
        setDebugActiveLine(null);
      }

      if (activeProject) {
        const norm = normalizeProject(activeProject);
        const target = norm.files!.find((f) => f.id === fileId);
        if (!target) return;
        setProjects((prev) =>
          prev.map((p) => (p.id === norm.id ? { ...norm, activeFileId: target.id } : p))
        );
        setSourceCode(target.code);
        setEditorSessionKey((k) => k + 1);
        if (typeof window !== "undefined" && window.innerWidth < 1024) {
          setMobilePane("code");
        }
        return;
      }

      const target = displayedFiles.find((f) => f.id === fileId);
      if (!target) return;
      setSelectedExampleFileName(target.name);
      setSourceCode(target.code);
      setEditorSessionKey((k) => k + 1);
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setMobilePane("code");
      }
    },
    [activeProject, cancelPendingAsyncRun, displayedFiles]
  );

  const handleCreateProjectFile = (rawFilename: string) => {
    const baseProj = activeProject
      ? normalizeProject(activeProject)
      : promoteCurrentExampleToProject();
    const { project: updated, createdFile } = addFileToProject(baseProj, rawFilename);
    if (activeProject) {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } else {
      setProjects((prev) => [updated, ...prev]);
      setActiveProjectId(updated.id);
    }
    setSourceCode(createdFile.code);
    setEditorSessionKey((k) => k + 1);
    showFileNotice("ok", copy.projectFiles.fileAddedNotice(createdFile.name));
  };

  const handleRenameProjectFile = (fileId: string, newName: string) => {
    const baseProj = activeProject
      ? normalizeProject(activeProject)
      : promoteCurrentExampleToProject();
    const targetId = activeProject
      ? fileId
      : (baseProj.files![
          Math.max(
            0,
            displayedFiles.findIndex((f) => f.id === fileId)
          )
        ]?.id ?? baseProj.files![0].id);
    const updated = renameProjectFile(baseProj, targetId, newName);
    if (activeProject) {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } else {
      setProjects((prev) => [updated, ...prev]);
      setActiveProjectId(updated.id);
    }
  };

  const handleDeleteProjectFile = (fileId: string) => {
    if (!activeProject) return;
    const norm = normalizeProject(activeProject);
    if (norm.files!.length <= 1) return;
    const updated = removeFileFromProject(norm, fileId);
    const nextActive = getProjectActiveFile(updated);
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (norm.activeFileId === fileId) {
      setSourceCode(nextActive.code);
      setEditorSessionKey((k) => k + 1);
    }
  };

  const handleSetEntryProjectFile = (fileId: string) => {
    const baseProj = activeProject
      ? normalizeProject(activeProject)
      : promoteCurrentExampleToProject();
    const targetId = activeProject
      ? fileId
      : (baseProj.files![
          Math.max(
            0,
            displayedFiles.findIndex((f) => f.id === fileId)
          )
        ]?.id ?? baseProj.files![0].id);
    const updated = setProjectEntryFile(baseProj, targetId);
    if (activeProject) {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } else {
      setProjects((prev) => [updated, ...prev]);
      setActiveProjectId(updated.id);
    }
  };

  const handleInsertImportInEntry = (filename: string) => {
    const baseProj = activeProject
      ? normalizeProject(activeProject)
      : promoteCurrentExampleToProject();
    const entry = getProjectEntryFile(baseProj);
    const importKw =
      baseProj.dialect === "English"
        ? "import"
        : baseProj.dialect === "Español"
          ? "importar"
          : baseProj.dialect === "日本語"
            ? "yomu"
            : "gamitin";
    const importLine = `${importKw} "${filename}"`;
    const alreadyHas = entry.code.includes(`"${filename}"`);
    const nextEntryCode = alreadyHas
      ? entry.code
      : `${importLine}\n${entry.code}`;
    const updated = {
      ...updateProjectFileCode(baseProj, entry.id, nextEntryCode),
      activeFileId: entry.id,
    };
    if (activeProject) {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } else {
      setProjects((prev) => [updated, ...prev]);
      setActiveProjectId(updated.id);
    }
    setSourceCode(nextEntryCode);
    setEditorSessionKey((k) => k + 1);
    showFileNotice("ok", copy.projectFiles.importInsertedNotice(filename, entry.name));
  };

  const handleUploadFileIntoProject = useCallback(
    async (file: File) => {
      if (!isSupportedDiwaFilename(file.name)) {
        showFileNotice("error", copy.fileTransfer.unsupportedType);
        return;
      }
      try {
        const text = (await file.text()).replace(/\r\n?/g, "\n");
        const baseProj = activeProject
          ? normalizeProject(activeProject)
          : promoteCurrentExampleToProject();
        const { project: updated, createdFile } = addFileToProject(
          baseProj,
          file.name,
          text
        );
        if (activeProject) {
          setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        } else {
          setProjects((prev) => [updated, ...prev]);
          setActiveProjectId(updated.id);
        }
        setSourceCode(createdFile.code);
        setEditorSessionKey((k) => k + 1);
        setRuntimeError(null);
        showFileNotice(
          "ok",
          copy.projectFiles.fileAddedToProjectNotice(createdFile.name)
        );
      } catch {
        showFileNotice("error", copy.fileTransfer.readError);
      }
    },
    [
      activeProject,
      copy.fileTransfer.readError,
      copy.fileTransfer.unsupportedType,
      copy.projectFiles,
      promoteCurrentExampleToProject,
      showFileNotice,
    ]
  );

  const handleAddAssetFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === "string" ? reader.result : "";
        const baseProj = activeProject
          ? normalizeProject(activeProject)
          : promoteCurrentExampleToProject();
        const res = addAssetToProject(baseProj, file.name, dataUrl);
        if (!res.ok) {
          showFileNotice("error", res.error);
          return;
        }
        if (activeProject) {
          setProjects((prev) => prev.map((p) => (p.id === res.project.id ? res.project : p)));
        } else {
          setProjects((prev) => [res.project, ...prev]);
          setActiveProjectId(res.project.id);
        }
        showFileNotice("ok", copy.projectFiles.assetAddedNotice(res.asset.name));
      };
      reader.onerror = () => {
        showFileNotice("error", copy.fileTransfer.readError);
      };
      reader.readAsDataURL(file);
    },
    [
      activeProject,
      copy.fileTransfer.readError,
      copy.projectFiles,
      promoteCurrentExampleToProject,
      showFileNotice,
    ]
  );

  const handleAddPresetAsset = useCallback(
    (preset: ProSpritePreset) => {
      const baseProj = activeProject
        ? normalizeProject(activeProject)
        : promoteCurrentExampleToProject();
      const res = addAssetToProject(baseProj, preset.name, preset.dataUrl);
      if (!res.ok) {
        showFileNotice("error", res.error);
        return;
      }
      if (activeProject) {
        setProjects((prev) => prev.map((p) => (p.id === res.project.id ? res.project : p)));
      } else {
        setProjects((prev) => [res.project, ...prev]);
        setActiveProjectId(res.project.id);
      }
      showFileNotice("ok", copy.projectFiles.assetAddedNotice(res.asset.name));
    },
    [activeProject, copy.projectFiles, promoteCurrentExampleToProject, showFileNotice]
  );

  const handleDeleteAsset = useCallback(
    (assetId: string) => {
      if (!activeProject) return;
      const updated = removeAssetFromProject(activeProject, assetId);
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    },
    [activeProject]
  );

  const handleInsertAssetUri = useCallback(
    (assetName: string) => {
      const line =
        outputViewMode === "website"
          ? `larawan "asset:${assetName}", "${assetName}"`
          : `iguhit_sprite "asset:${assetName}", 156, 96, 48, 48`;
      handleCodeChange(`${sourceCode.trimEnd()}\n${line}\n`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [outputViewMode, sourceCode]
  );

  const handleLoadQuestStarter = useCallback(
    (questTitle: string, starterCode: string) => {
      cancelPendingAsyncRun();
      setRuntimeError(null);
      setDebugVm(null);
      setDebugActiveLine(null);
      setTestResults(null);
      const now = Date.now();
      const existing = projects.find((p) => p.name === questTitle);
      let targetProj: DiwaProject;
      if (existing) {
        const entry = getProjectEntryFile(existing);
        targetProj = {
          ...updateProjectFileCode(existing, entry.id, starterCode),
          activeFileId: entry.id,
        };
        setProjects((prev) => prev.map((p) => (p.id === targetProj.id ? targetProj : p)));
      } else {
        const fileId = `quest-main-${now}`;
        targetProj = normalizeProject({
          id: `proj-quest-${now}-${Math.random().toString(36).slice(2, 6)}`,
          name: questTitle,
          dialect: "Tagalog",
          code: starterCode,
          files: [{ id: fileId, name: "main.diwa", code: starterCode, updatedAt: now }],
          entryFileId: fileId,
          activeFileId: fileId,
          updatedAt: now,
        });
        setProjects((prev) => [targetProj, ...prev]);
      }
      setActiveProjectId(targetProj.id);
      setSourceCode(starterCode);
      setEditorSessionKey((k) => k + 1);
      const c = compileDiwa(starterCode, {});
      if (c.bytecode) {
        const nextMode: OutputViewMode = isWebsiteBytecode(c.bytecode)
          ? "website"
          : "console";
        setOutputViewMode(nextMode);
        startConsoleRun(c.bytecode, nextMode);
      }
    },
    [cancelPendingAsyncRun, projects, startConsoleRun]
  );

  const handleShareProjectLink = useCallback(async () => {
    const baseProj = activeProject
      ? normalizeProject(activeProject)
      : promoteCurrentExampleToProject();
    const res = await buildShareUrl(baseProj);
    if (!res.ok) {
      showFileNotice("error", res.error || "Failed to generate share URL.");
      return;
    }
    if (!res.url) {
      showFileNotice("error", "Failed to generate share URL.");
      return;
    }
    try {
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", res.hash);
        window.location.hash = res.hash;
      }
    } catch {
      // Ignore history failure
    }
    let copied = false;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(res.url);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied && typeof document !== "undefined") {
      try {
        const tmp = document.createElement("textarea");
        tmp.value = res.url;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        tmp.remove();
      } catch {
        // Ignore clipboard fallback error
      }
    }
    setCopiedShareNotice(true);
    window.setTimeout(() => setCopiedShareNotice(false), 1800);
    showFileNotice("ok", copy.toolbar.shareCopied);
  }, [
    activeProject,
    copy.toolbar.shareCopied,
    promoteCurrentExampleToProject,
    showFileNotice,
  ]);

  const handleCreateProject = (project: DiwaProject) => {
    const norm = normalizeProject(project);
    const currActive = getProjectActiveFile(norm);
    const currEntry = getProjectEntryFile(norm);
    cancelPendingAsyncRun();
    setRuntimeError(null);
    setDebugVm(null);
    setDebugActiveLine(null);
    setProjects((prev) => [norm, ...prev]);
    setActiveProjectId(norm.id);
    setSourceCode(currActive.code);
    setEditorSessionKey((k) => k + 1);

    const filesMap = buildProjectFilesMap(norm, projects, currEntry.id);
    const c = compileDiwa(currEntry.code, { files: filesMap });
    if (c.bytecode) {
      const nextMode: OutputViewMode = isWebsiteBytecode(c.bytecode)
        ? "website"
        : "console";
      setOutputViewMode(nextMode);
      startConsoleRun(c.bytecode, nextMode);
    }
  };

  const handleDeleteProject = () => {
    if (!activeProjectId) return;
    const remaining = projects.filter((p) => p.id !== activeProjectId);
    setProjects(remaining);
    if (remaining.length > 0) {
      handleSelectWorkspaceItem(`proj:${remaining[0].id}`);
    } else {
      setActiveProjectId(null);
      handleSelectWorkspaceItem(DIWA_EXAMPLES[0].id);
    }
  };

  const handleSaveManual = () => {
    if (activeProjectId) {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== activeProjectId) return p;
          const currActive = getProjectActiveFile(p);
          return updateProjectFileCode(p, currActive.id, sourceCode);
        })
      );
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1400);
      return;
    }
    const promoted = promoteCurrentExampleToProject();
    setProjects((prev) => [promoted, ...prev]);
    setActiveProjectId(promoted.id);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1400);
  };

  const importDiwaFile = useCallback(
    async (file: File) => {
      if (!isSupportedDiwaFilename(file.name)) {
        showFileNotice("error", copy.fileTransfer.unsupportedType);
        return;
      }
      try {
        const text = await file.text();
        const imported = normalizeProject(buildImportedProject(file.name, text, projects));
        setProjects((prev) => [imported, ...prev]);
        setActiveProjectId(imported.id);
        setSourceCode(imported.code);
        setEditorSessionKey((k) => k + 1);
        setRuntimeError(null);
        showFileNotice("ok", `${copy.fileTransfer.importedPrefix} ${imported.name}`);
        const filesMap = buildProjectFilesMap(imported, projects, getProjectEntryFile(imported).id);
        const c = compileDiwa(imported.code, { files: filesMap });
        if (c.bytecode) {
          const nextMode: OutputViewMode = isWebsiteBytecode(c.bytecode)
            ? "website"
            : "console";
          setOutputViewMode(nextMode);
          startConsoleRun(c.bytecode, nextMode);
        } else {
          cancelPendingAsyncRun();
          setConsoleLogs([]);
          setWebBlocks([]);
          setDebugVm(null);
          setDebugActiveLine(null);
        }
      } catch {
        showFileNotice("error", copy.fileTransfer.readError);
      }
    },
    [
      cancelPendingAsyncRun,
      copy.fileTransfer.importedPrefix,
      copy.fileTransfer.readError,
      copy.fileTransfer.unsupportedType,
      projects,
      showFileNotice,
      startConsoleRun,
    ]
  );

  const handleOpenSourceInEditor = useCallback(
    (filename: string, rawCode: string) => {
      const imported = normalizeProject(buildImportedProject(filename, rawCode, projects));
      setProjects((prev) => [imported, ...prev]);
      setActiveProjectId(imported.id);
      setSourceCode(imported.code);
      setEditorSessionKey((k) => k + 1);
      setRuntimeError(null);
      showFileNotice("ok", `${copy.fileTransfer.importedPrefix} ${imported.name}`);
      const filesMap = buildProjectFilesMap(imported, projects, getProjectEntryFile(imported).id);
      const c = compileDiwa(imported.code, { files: filesMap });
      if (c.bytecode) {
        const nextMode: OutputViewMode = isWebsiteBytecode(c.bytecode)
          ? "website"
          : "console";
        setOutputViewMode(nextMode);
        startConsoleRun(c.bytecode, nextMode);
      } else {
        cancelPendingAsyncRun();
        setConsoleLogs([]);
        setWebBlocks([]);
        setDebugVm(null);
        setDebugActiveLine(null);
      }
    },
    [cancelPendingAsyncRun, copy.fileTransfer.importedPrefix, projects, showFileNotice, startConsoleRun]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      void importDiwaFile(file);
    }
  };

  const handleExportDiwaSource = () => {
    const filename = sanitizeDiwaDownloadName(activeFile.name);
    const blob = new Blob([sourceCode], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showFileNotice("ok", `${copy.fileTransfer.downloadedPrefix} ${filename}`);
  };

  const handleJumpToLine = useCallback(
    (line: number, file?: string) => {
      if (file) {
        const clean = file.trim().toLowerCase();
        const match = displayedFiles.find(
          (f) =>
            f.name.toLowerCase() === clean ||
            f.name.replace(/\.(diwa|txt)$/i, "").toLowerCase() === clean
        );
        if (match && match.id !== activeFile.id) {
          handleSelectProjectFile(match.id, true);
        }
      }
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setMobilePane("code");
      }
      setFocusLineRequest({ line, seq: Date.now() });
    },
    [activeFile.id, displayedFiles, handleSelectProjectFile]
  );

  const handleInsertSnippet = (snippet: string) => {
    handleCodeChange(`${sourceCode.trimEnd()}\n\n${snippet}\n`);
  };

  const editorDisplayTitle = activeProject
    ? `${activeProject.name} / ${activeFile.name}`
    : `${activeExample.title} / ${activeFile.name}`;

  const editorErrorLines = useMemo(() => {
    if (!compiled.success) return compiled.errors.map((e) => e.line);
    if (
      runtimeError &&
      (!runtimeError.file ||
        runtimeError.file.toLowerCase() === activeFile.name.toLowerCase())
    ) {
      return [runtimeError.line];
    }
    return [];
  }, [compiled.success, compiled.errors, runtimeError, activeFile.name]);

  const selectValue = activeProjectId
    ? `proj:${activeProjectId}`
    : selectedExampleId;

  const localizedRuntimeErr = runtimeError
    ? localizeRuntimeError(runtimeError, preferences.appLanguage)
    : null;

  const compileErrorHints = useMemo(
    () =>
      compiled.errors.map((err) =>
        buildDiwaErrorSuggestion(err, sourceCode, preferences.appLanguage)
      ),
    [compiled.errors, sourceCode, preferences.appLanguage]
  );

  const entryErrorHints = useMemo(
    () =>
      compiledEntry.errors.map((err) =>
        buildDiwaErrorSuggestion(err, entryFile.code, preferences.appLanguage)
      ),
    [compiledEntry.errors, entryFile.code, preferences.appLanguage]
  );

  const runtimeErrorFile = useMemo(() => {
    if (!runtimeError?.file) return entryFile;
    const targetName = runtimeError.file.toLowerCase();
    return (
      displayedFiles.find((f) => f.name.toLowerCase() === targetName) ?? entryFile
    );
  }, [displayedFiles, entryFile, runtimeError]);

  const runtimeErrorHint = useMemo(() => {
    if (!runtimeError) return null;
    return buildDiwaErrorSuggestion(
      {
        line: runtimeError.line,
        column: 1,
        message: runtimeError.message,
      },
      runtimeErrorFile.code,
      preferences.appLanguage
    );
  }, [runtimeError, runtimeErrorFile.code, preferences.appLanguage]);

  const editorUserFunctions = useMemo(() => {
    const map = new Map<string, { name: string; params: string[] }>();
    if (compiled.ast?.functions) {
      for (const fn of compiled.ast.functions) {
        map.set(fn.name.toLowerCase(), { name: fn.name, params: fn.params });
      }
    }
    if (compiled.bytecode?.functions) {
      for (const fn of Object.values(compiled.bytecode.functions)) {
        if (!fn.name.startsWith("__diwa_") && !map.has(fn.name.toLowerCase())) {
          map.set(fn.name.toLowerCase(), { name: fn.name, params: fn.params });
        }
      }
    }
    return Array.from(map.values());
  }, [compiled.ast, compiled.bytecode]);

  const applyQuickFixToActive = useCallback(
    (fix: ErrorFixSuggestion) => {
      const lines = sourceCode.split("\n");
      const idx = Math.max(0, Math.min(lines.length - 1, fix.line - 1));
      if (!lines[idx]?.includes(fix.search)) return;
      lines[idx] = lines[idx].replace(fix.search, fix.replacement);
      handleCodeChange(lines.join("\n"));
      setEditorSessionKey((k) => k + 1);
      handleJumpToLine(fix.line);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sourceCode, handleJumpToLine]
  );

  const hasConsoleOutput =
    consoleLogs.length > 0 || runtimeError !== null || (testResults !== null && testResults.length > 0);

  const handleCopyConsoleOutput = () => {
    const text = buildConsoleLogText(
      consoleLogs.map((l) => l.text),
      runtimeError && localizedRuntimeErr
        ? {
            line: runtimeError.line,
            message: localizedRuntimeErr.message,
            hint: localizedRuntimeErr.hint,
          }
        : null
    );
    if (!text) return;
    const markCopied = () => {
      setCopiedOutputNotice(true);
      window.setTimeout(() => setCopiedOutputNotice(false), 1500);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(markCopied)
        .catch(() => {
          const tmp = document.createElement("textarea");
          tmp.value = text;
          document.body.appendChild(tmp);
          tmp.select();
          document.execCommand("copy");
          tmp.remove();
          markCopied();
        });
    } else {
      const tmp = document.createElement("textarea");
      tmp.value = text;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand("copy");
      tmp.remove();
      markCopied();
    }
  };

  const handleDownloadConsoleLog = () => {
    const text = buildConsoleLogText(
      consoleLogs.map((l) => l.text),
      runtimeError && localizedRuntimeErr
        ? {
            line: runtimeError.line,
            message: localizedRuntimeErr.message,
            hint: localizedRuntimeErr.hint,
          }
        : null
    );
    if (!text) return;
    const filename = sanitizeLogDownloadName(editorDisplayTitle);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const errorStatusLabel = !compiled.success
    ? `${compiled.errors.length} ${
        compiled.ast
          ? compiled.errors.length > 1
            ? copy.editor.typeErrorsPlural
            : copy.editor.typeError
          : compiled.errors.length > 1
            ? copy.editor.syntaxErrorsPlural
            : copy.editor.syntaxError
      }`
    : runtimeError
      ? copy.editor.runtimeErrorAtLine(runtimeError.line, runtimeError.file)
      : debugActiveLine !== null
        ? copy.editor.steppingAtLine(debugActiveLine)
        : copy.editor.compiledReady;

  return (
    <div className="h-dvh w-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Clean Header: Brand + Settings & Primary Run Action */}
      <header className="h-12 lg:h-14 shrink-0 flex items-center justify-between gap-3 px-3 sm:px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-header)]">
        <a
          href="#workspace"
          onClick={(e) => {
            e.preventDefault();
            setSettingsOpen(false);
          }}
          className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          <img
            src="/assets/aistudio/Meta_AI_diwa_logo_cutout_20261211_232735_1__04cba67b.png"
            alt=""
            aria-hidden="true"
            className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0"
          />
          <span>Diwa</span>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label={copy.header.settings}
            title={copy.header.settings}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] min-w-[38px] lg:min-h-0 lg:min-w-0 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{copy.header.settings}</span>
          </button>

          <button
            type="button"
            onClick={() => setCompileFilesOpen(true)}
            aria-label={copy.header.compileFile}
            title={copy.header.compileFile}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FileCode2 className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{copy.header.compileFile}</span>
          </button>

          <button
            type="button"
            data-testid="run-script-btn"
            onClick={handleCompileAndRun}
            disabled={!compiledEntry.success}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] lg:min-h-0 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 lg:hidden" aria-hidden="true" />
            <span className="sm:hidden">{copy.console.runScript}</span>
            <span className="hidden sm:inline">{copy.header.compileAndRun}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col min-h-0">
        <input
          ref={fileInputRef}
          type="file"
          accept=".diwa,.txt,text/plain"
          aria-label={copy.toolbar.importDiwa}
          onChange={handleFileInputChange}
          className="hidden"
        />

        {/* Mobile Compact Workspace Toolbar (Single Row) */}
        <div className="flex lg:hidden shrink-0 items-center gap-1.5 px-3 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <select
            data-testid="workspace-project-select"
            aria-label={copy.toolbar.selectProjectLabel}
            value={selectValue}
            onChange={(e) => handleSelectWorkspaceItem(e.target.value)}
            className="flex-1 min-w-0 h-10 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] rounded-md px-2.5 focus:outline-none focus:border-[var(--accent)]"
          >
            {projects.length > 0 && (
              <optgroup label={copy.toolbar.myProjects}>
                {projects.map((p) => (
                  <option key={p.id} value={`proj:${p.id}`}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={copy.toolbar.builtinExamples}>
              {DIWA_EXAMPLES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} — {ex.language}
                </option>
              ))}
            </optgroup>
          </select>

          <button
            type="button"
            onClick={() => setNewProjectOpen(true)}
            aria-label={copy.toolbar.newProject}
            title={copy.toolbar.newProject}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-2.5 sm:px-3 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{copy.toolbar.newProject}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveManual}
            aria-label={savedNotice ? copy.toolbar.saved : copy.toolbar.save}
            title={savedNotice ? copy.toolbar.saved : copy.toolbar.save}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {savedNotice ? (
              <Check className="w-4 h-4 text-[var(--text-status-ok)]" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {savedNotice ? copy.toolbar.saved : copy.toolbar.save}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileActionsOpen(true)}
            aria-label={copy.mobile.moreActions}
            title={copy.mobile.moreActions}
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] px-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors shrink-0"
          >
            <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {fileNotice && (
          <div
            role="status"
            className={`lg:hidden shrink-0 px-3 py-1 text-xs font-medium border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] truncate ${
              fileNotice.kind === "error"
                ? "text-[var(--text-danger)]"
                : "text-[var(--text-status-ok)]"
            }`}
          >
            {fileNotice.text}
          </div>
        )}

        {/* Desktop Workspace Toolbar */}
        <div className="hidden lg:flex shrink-0 flex-wrap items-center justify-between gap-3 px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex flex-wrap items-center gap-2">
            <select
              data-testid="workspace-project-select"
              aria-label={copy.toolbar.selectProjectLabel}
              value={selectValue}
              onChange={(e) => handleSelectWorkspaceItem(e.target.value)}
              className="bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] rounded-md px-3 py-1.5 max-w-[210px] sm:max-w-[290px] focus:outline-none focus:border-[var(--accent)]"
            >
              {projects.length > 0 && (
                <optgroup label={copy.toolbar.myProjects}>
                  {projects.map((p) => (
                    <option key={p.id} value={`proj:${p.id}`}>
                      {p.name}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label={copy.toolbar.builtinExamples}>
                {DIWA_EXAMPLES.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} — {ex.language}
                  </option>
                ))}
              </optgroup>
            </select>

            <button
              type="button"
              onClick={() => setNewProjectOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {copy.toolbar.newProject}
            </button>

            <button
              type="button"
              onClick={handleSaveManual}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              {savedNotice ? copy.toolbar.saved : copy.toolbar.save}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={copy.toolbar.importDiwa}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.toolbar.importDiwa}
            </button>

            <button
              type="button"
              onClick={handleExportDiwaSource}
              title={copy.toolbar.exportDiwa}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {copy.toolbar.exportDiwa}
            </button>

            <button
              type="button"
              data-testid="share-link-btn"
              onClick={() => void handleShareProjectLink()}
              title={copiedShareNotice ? copy.toolbar.shareCopied : copy.toolbar.shareLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {copiedShareNotice ? (
                <Check className="w-3.5 h-3.5 text-[var(--text-status-ok)]" aria-hidden="true" />
              ) : (
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedShareNotice ? copy.toolbar.shareCopied : copy.toolbar.shareLink}</span>
            </button>

            <button
              type="button"
              data-testid="open-quests-btn"
              onClick={() => {
                updatePreferences({ lastSettingsTab: "quests" });
                setSettingsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--accent-text)] bg-[var(--accent-subtle)] hover:opacity-90 border border-[var(--accent-border)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.toolbar.questsBtn}</span>
            </button>

            <button
              type="button"
              data-testid="toggle-guro-btn"
              aria-pressed={guroOpen}
              onClick={() => setGuroOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                guroOpen
                  ? "bg-[var(--accent)] text-[var(--accent-fg)] border-transparent font-semibold"
                  : "text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-subtle)]"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.toolbar.guroBtn}</span>
            </button>

            {activeProject && (
              <button
                type="button"
                onClick={handleDeleteProject}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-red-500 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
                title={copy.toolbar.deleteProject}
                aria-label={copy.toolbar.deleteProject}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            {fileNotice && (
              <span
                role="status"
                className={`text-xs font-medium whitespace-nowrap ${
                  fileNotice.kind === "error"
                    ? "text-[var(--text-danger)]"
                    : "text-[var(--text-status-ok)]"
                }`}
              >
                {fileNotice.text}
              </span>
            )}
          </div>

          {/* Right Controls: Project Files Toggle + Optional Inspector Toggle + Layout Switch */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={showFilesSidebar}
              onClick={() => setShowFilesSidebar((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                showFilesSidebar
                  ? "bg-[var(--accent-subtle)] text-[var(--accent-text)] border-[var(--accent-border)]"
                  : "bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]"
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.toolbar.projectFiles}</span>
            </button>

            {layoutMode === "console" && (
              <button
                type="button"
                aria-pressed={preferences.showWorkspaceInspector}
                onClick={() =>
                  updatePreferences({
                    showWorkspaceInspector: !preferences.showWorkspaceInspector,
                  })
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  preferences.showWorkspaceInspector
                    ? "bg-[var(--accent-subtle)] text-[var(--accent-text)] border-[var(--accent-border)]"
                    : "bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]"
                }`}
              >
                <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.toolbar.inspector}</span>
              </button>
            )}

            <div className="flex items-center gap-0.5 p-0.5 bg-[var(--bg-canvas)] rounded-md border border-[var(--border-subtle)]">
              {(
                [
                  { id: "console", label: copy.toolbar.consoleMode },
                  { id: "code_only", label: copy.toolbar.codeOnlyMode },
                ] as { id: WorkspaceLayout; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setLayoutMode(mode.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    layoutMode === mode.id
                      ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Split IDE Workspace (Desktop) / Single-Pane Workspace (Mobile) */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 min-w-0">
          <div
            className={`${
              mobilePane === "files" ? "flex flex-1 min-h-0" : "hidden"
            } ${showFilesSidebar ? "lg:flex lg:flex-none" : "lg:hidden"} min-w-0`}
          >
            <ProjectFilesSidebar
              files={displayedFiles}
              assets={activeProject?.assets ?? []}
              activeFileId={activeFile.id}
              entryFileId={entryFile.id}
              appLanguage={preferences.appLanguage}
              onSelectFile={handleSelectProjectFile}
              onCreateFile={handleCreateProjectFile}
              onRenameFile={handleRenameProjectFile}
              onDeleteFile={handleDeleteProjectFile}
              onSetEntryFile={handleSetEntryProjectFile}
              onInsertImportInEntry={handleInsertImportInEntry}
              onUploadFileToProject={handleUploadFileIntoProject}
              onAddAssetFile={handleAddAssetFile}
              onAddPresetAsset={handleAddPresetAsset}
              onDeleteAsset={handleDeleteAsset}
              onInsertAssetUri={handleInsertAssetUri}
            />
          </div>

          <div
            className={`${
              mobilePane === "files" ? "hidden lg:grid" : "flex flex-1 lg:grid"
            } lg:flex-1 grid-cols-1 lg:grid-cols-12 min-h-0 min-w-0 flex-col`}
          >
            {/* Left: Lexer-Highlighted Polyglot Code Editor */}
            <section
              onDragOver={(e) => {
                e.preventDefault();
                if (!isDragOverEditor) setIsDragOverEditor(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsDragOverEditor(false);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOverEditor(false);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  void importDiwaFile(file);
                }
              }}
              className={`relative ${
                mobilePane === "code" ? "flex flex-1 min-h-0" : "hidden"
              } ${
                layoutMode === "code_only"
                  ? "lg:flex lg:col-span-12"
                  : "lg:flex lg:col-span-6 lg:border-r border-[var(--border-subtle)]"
              } flex-col min-w-0 bg-[var(--bg-canvas)]`}
            >
              {isDragOverEditor && (
                <div className="absolute inset-3 z-30 rounded-lg border-2 border-dashed border-[var(--accent)] bg-[var(--bg-surface)]/95 flex items-center justify-center pointer-events-none">
                  <div className="flex items-center gap-2 text-sm font-medium text-[var(--accent-text)]">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{copy.fileTransfer.dropHint}</span>
                  </div>
                </div>
              )}

              {/* Project File Tabs Strip (Always on desktop; shown on mobile when multi-file) */}
              <div
                className={`${
                  displayedFiles.length <= 1 ? "hidden lg:flex" : "flex"
                } shrink-0 items-center gap-1 px-2.5 lg:px-3 py-1.5 lg:py-1 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] overflow-x-auto`}
              >
                {displayedFiles.map((f) => {
                  const isTabActive = f.id === activeFile.id;
                  const isTabEntry = f.id === entryFile.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleSelectProjectFile(f.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 lg:py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 ${
                        isTabActive
                          ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)] font-medium border border-[var(--accent-border)]"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-transparent"
                      }`}
                    >
                      <span>{f.name}</span>
                      {isTabEntry && displayedFiles.length > 1 && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          · {copy.projectFiles.mainTag}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap xl:flex-nowrap sm:items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs min-w-0">
                <div className="flex w-full xl:w-auto xl:flex-1 min-w-0 overflow-hidden items-center justify-between sm:justify-start gap-2 text-[var(--text-muted)] tabular-nums">
                  <span
                    title={editorDisplayTitle}
                    className="font-medium text-[var(--text-primary)] truncate min-w-0"
                  >
                    <span className="sm:hidden">{activeFile.name}</span>
                    <span className="hidden sm:inline">{editorDisplayTitle}</span>
                  </span>
                  <span
                    className={`sm:hidden text-[11px] font-medium whitespace-nowrap shrink-0 ${
                      !compiled.success || runtimeError
                        ? "text-[var(--text-danger)]"
                        : debugActiveLine !== null
                          ? "text-[var(--accent-text)]"
                          : "text-[var(--text-status-ok)]"
                    }`}
                  >
                    {errorStatusLabel}
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline shrink-0">·</span>
                <span
                  title={compiled.detectedLanguages.join(" + ")}
                  className="hidden sm:inline truncate min-w-0"
                >
                  {compiled.detectedLanguages.join(" + ")}
                </span>
                <span aria-hidden="true" className="hidden sm:inline shrink-0">·</span>
                <span className="hidden sm:inline shrink-0">{compiled.metrics.instructionCount} ops</span>
                <span aria-hidden="true" className="hidden sm:inline shrink-0">·</span>
                <span className="hidden sm:inline shrink-0">{compiled.metrics.compileTimeMs} ms</span>
              </div>

              <div className="flex items-center gap-1.5 min-w-0 max-w-full overflow-x-auto flex-nowrap">
                <button
                  type="button"
                  onClick={() => setUndoTriggerSeq((s) => s + 1)}
                  disabled={!historyStatus.canUndo}
                  title={`${copy.editor.undoBtn} (Ctrl+Z)`}
                  aria-label={copy.editor.undoBtn}
                  className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 p-1.5 sm:p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:pointer-events-none border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                >
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setRedoTriggerSeq((s) => s + 1)}
                  disabled={!historyStatus.canRedo}
                  title={`${copy.editor.redoBtn} (Ctrl+Y)`}
                  aria-label={copy.editor.redoBtn}
                  className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 p-1.5 sm:p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:pointer-events-none border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                >
                  <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                {/* Mobile Touch Indent / Outdent Controls */}
                <button
                  type="button"
                  onClick={() => setOutdentTriggerSeq((s) => s + 1)}
                  title={copy.mobile.outdentBtn}
                  aria-label={copy.mobile.outdentBtn}
                  className="inline-flex lg:hidden items-center justify-center min-h-[34px] min-w-[34px] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                >
                  <IndentDecrease className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setIndentTriggerSeq((s) => s + 1)}
                  title={copy.mobile.indentBtn}
                  aria-label={copy.mobile.indentBtn}
                  className="inline-flex lg:hidden items-center justify-center min-h-[34px] min-w-[34px] p-1.5 text-[var(--accent-text)] bg-[var(--accent-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--accent-border)] rounded transition-colors shrink-0"
                >
                  <IndentIncrease className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  aria-pressed={findOpen}
                  onClick={() => setFindOpen((prev) => !prev)}
                  title={`${copy.editor.findBtn} (Ctrl+F)`}
                  className={`inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                    findOpen
                      ? "bg-[var(--accent-subtle)] text-[var(--accent-text)] border-[var(--accent-border)]"
                      : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border-[var(--border-subtle)]"
                  }`}
                >
                  <Search className="w-3 h-3" aria-hidden="true" />
                  <span>{copy.editor.findBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCommentTriggerSeq((s) => s + 1)}
                  title={`${copy.editor.commentBtn} (Ctrl+/)`}
                  className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                >
                  <Hash className="w-3 h-3" aria-hidden="true" />
                  <span>{copy.editor.commentBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleFormatCode}
                  title={copy.editor.formatBtn}
                  className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {formattedNotice ? (
                    <Check className="w-3 h-3 text-[var(--text-status-ok)]" aria-hidden="true" />
                  ) : (
                    <AlignLeft className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>{formattedNotice ? copy.editor.formattedNotice : copy.editor.formatBtn}</span>
                </button>

                <span
                  aria-hidden="true"
                  className="hidden sm:inline text-[var(--border-strong)] px-0.5"
                >
                  |
                </span>

                <span
                  className={`hidden sm:inline text-xs font-medium whitespace-nowrap shrink-0 ${
                    !compiled.success || runtimeError
                      ? "text-[var(--text-danger)]"
                      : debugActiveLine !== null
                        ? "text-[var(--accent-text)]"
                        : "text-[var(--text-status-ok)]"
                  }`}
                >
                  {errorStatusLabel}
                </span>
              </div>
            </div>

            <DiwaCodeEditor
              value={sourceCode}
              onChange={handleCodeChange}
              errorLines={editorErrorLines}
              errors={compiled.errors}
              warnings={compiled.warnings ?? []}
              breakpoints={breakpoints}
              onToggleBreakpoint={toggleBreakpoint}
              onApplyQuickFix={applyQuickFixToActive}
              userFunctions={editorUserFunctions}
              activeDebugLine={debugActiveLine}
              focusLineRequest={focusLineRequest}
              commentTriggerSeq={commentTriggerSeq}
              indentTriggerSeq={indentTriggerSeq}
              outdentTriggerSeq={outdentTriggerSeq}
              documentKey={editorSessionKey}
              undoTriggerSeq={undoTriggerSeq}
              redoTriggerSeq={redoTriggerSeq}
              onHistoryChange={setHistoryStatus}
              findOpen={findOpen}
              onFindOpenChange={setFindOpen}
              onRunShortcut={handleCompileAndRun}
              fontSize={preferences.editorFontSize}
              appLanguage={preferences.appLanguage}
            />

            {/* Compact Output Strip when in Code Only mode */}
            {layoutMode === "code_only" &&
              (consoleLogs.length > 0 ||
                consolePrompt !== null ||
                waitingKey !== null ||
                waitingDelayMs !== null ||
                waitingFileImport !== null ||
                runtimeError !== null) &&
              compiledEntry.success && (
                <div className="shrink-0 max-h-56 overflow-auto px-4 py-2.5 bg-[var(--bg-surface-alt)] border-t border-[var(--border-subtle)] font-mono text-xs text-[var(--text-primary)] space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>
                      {copy.editor.outputLabel}{" "}
                      {consoleDurationMs !== null
                        ? `(${consoleDurationMs} ms)`
                        : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        cancelPendingAsyncRun();
                        setConsoleLogs([]);
                        setRuntimeError(null);
                      }}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      {copy.editor.clear}
                    </button>
                  </div>
                  {consoleLogs.map((line, i) => (
                    <div
                      key={i}
                      className={getConsoleColorClass(line.color)}
                      style={
                        line.color && /^#|^rgb/i.test(line.color)
                          ? { color: line.color }
                          : undefined
                      }
                    >
                      {line.href ? (
                        <a
                          href={line.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:opacity-80 inline-flex items-center gap-1"
                        >
                          <span>{line.text}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      ) : (
                        line.text
                      )}
                    </div>
                  ))}
                  {runtimeError && localizedRuntimeErr && (
                    <div
                      data-testid="runtime-error-card"
                      className="rounded-md bg-[var(--bg-danger-subtle)] border border-[var(--border-danger)] p-2.5 space-y-1.5 font-sans"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-danger)]">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {copy.console.runtimeErrorLine(runtimeError.line, runtimeError.file)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleJumpToLine(runtimeError.line, runtimeError.file)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors"
                          >
                            <span>{copy.editor.jumpToLine(runtimeError.line, runtimeError.file)}</span>
                            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRuntimeError(null)}
                            className="px-2 py-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            {copy.editor.dismiss}
                          </button>
                        </div>
                      </div>
                      <p className="font-mono text-xs text-[var(--text-primary)]">
                        {localizedRuntimeErr.message}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {localizedRuntimeErr.hint}
                      </p>
                      {runtimeErrorHint && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--accent-text)]">
                          <span>{runtimeErrorHint.suggestion}</span>
                          {runtimeErrorHint.quickFix && activeFile.id === runtimeErrorFile.id && (
                            <button
                              type="button"
                              onClick={() => applyQuickFixToActive(runtimeErrorHint.quickFix!)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-[var(--accent-border)] bg-[var(--accent-subtle)] hover:opacity-90"
                            >
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                              <span>{runtimeErrorHint.quickFix.title}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {consolePrompt !== null && (
                    <form
                      onSubmit={handleSubmitConsoleInput}
                      className="flex items-center gap-2 pt-1.5"
                    >
                      <label
                        htmlFor="diwa-compact-input"
                        className="text-[var(--accent-text)] shrink-0"
                      >
                        {consolePrompt || copy.console.defaultInputLabel}
                      </label>
                      <input
                        id="diwa-compact-input"
                        type="text"
                        autoFocus
                        value={consoleInputText}
                        onChange={(e) => setConsoleInputText(e.target.value)}
                        placeholder={copy.console.inputPlaceholder}
                        className="flex-1 min-w-0 bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-2 py-1 text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded shrink-0"
                      >
                        {copy.console.send}
                      </button>
                    </form>
                  )}
                  {waitingKey !== null && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-subtle)] text-xs font-mono text-[var(--accent-text)]">
                      <span>{waitingKey}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTriggerWaitKeyTouch(" ")}
                          className="px-2.5 py-1 font-sans text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded transition-colors shrink-0"
                        >
                          {copy.mobile.tapToContinueKey}
                        </button>
                        <button
                          type="button"
                          onClick={cancelPendingAsyncRun}
                          className="px-2.5 py-1 font-sans text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                        >
                          {copy.console.stopScript}
                        </button>
                      </div>
                    </div>
                  )}
                  {waitingDelayMs !== null && (
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-subtle)] text-xs font-mono text-[var(--text-muted)]">
                      <span>{copy.console.waitingDelayLabel(waitingDelayMs)}</span>
                      <button
                        type="button"
                        onClick={cancelPendingAsyncRun}
                        className="px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                      >
                        {copy.console.stopScript}
                      </button>
                    </div>
                  )}
                  {waitingFileImport !== null && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-subtle)] text-xs font-mono">
                      <span className="text-[var(--accent-text)]">{waitingFileImport}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => saveFileInputRef.current?.click()}
                          className="px-2.5 py-1 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded transition-colors shrink-0"
                        >
                          {copy.console.importSaveButton}
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelSaveImport}
                          className="px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                        >
                          {copy.console.cancelImport}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

            {!compiled.success && compiled.errors.length > 0 && (
              <div className="shrink-0 max-h-36 overflow-auto px-4 py-2.5 bg-[var(--bg-danger-subtle)] border-t border-[var(--border-danger)] text-xs text-[var(--text-danger)] space-y-1.5 font-mono">
                {compiled.errors.map((err, i) => {
                  const hint = compileErrorHints[i];
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {err.line}:{err.column} — {err.message}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {hint?.quickFix && (
                            <button
                              type="button"
                              onClick={() => applyQuickFixToActive(hint.quickFix!)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-sans font-medium text-[var(--accent-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] rounded hover:opacity-90"
                            >
                              <Sparkles className="w-3 h-3" aria-hidden="true" />
                              <span>{hint.quickFix.title}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleJumpToLine(err.line)}
                            className="text-[11px] font-sans font-medium text-[var(--text-primary)] hover:underline shrink-0"
                          >
                            {copy.editor.jumpToLine(err.line)}
                          </button>
                        </div>
                      </div>
                      {hint && (
                        <div className="font-sans text-[11px] text-[var(--text-secondary)]">
                          {hint.suggestion}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {compiled.success && compiled.warnings && compiled.warnings.length > 0 && (
              <div className="shrink-0 max-h-24 overflow-auto px-4 py-1.5 bg-[var(--accent-subtle)] border-t border-[var(--accent-border)] text-xs text-[var(--accent-text)] space-y-1 font-mono">
                {compiled.warnings.map((w, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {w.line}:{w.column} — {w.message}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleJumpToLine(w.line)}
                      className="text-[11px] font-sans font-medium hover:underline shrink-0"
                    >
                      {copy.editor.jumpToLine(w.line)}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {compiled.success &&
              !compiledEntry.success &&
              activeFile.id !== entryFile.id &&
              compiledEntry.errors.length > 0 && (
                <div className="shrink-0 max-h-36 overflow-auto px-4 py-2.5 bg-[var(--bg-danger-subtle)] border-t border-[var(--border-danger)] text-xs text-[var(--text-danger)] space-y-1.5 font-mono">
                  {compiledEntry.errors.map((err, i) => {
                    const hint = entryErrorHints[i];
                    return (
                      <div key={i} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span>
                            [{entryFile.name}] {err.line}:{err.column} — {err.message}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectProjectFile(entryFile.id);
                              handleJumpToLine(err.line);
                            }}
                            className="text-[11px] font-sans font-medium text-[var(--text-primary)] hover:underline shrink-0"
                          >
                            {entryFile.name} · {copy.editor.jumpToLine(err.line)}
                          </button>
                        </div>
                        {hint && (
                          <div className="font-sans text-[11px] text-[var(--text-secondary)]">
                            {hint.suggestion}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
          </section>

          {/* Right: Interactive Console Terminal + Optional Machine Code & VM Memory */}
          <section
            className={`${
              mobilePane === "console" ? "flex flex-1 min-h-0" : "hidden"
            } ${
              layoutMode !== "code_only" ? "lg:flex lg:col-span-6" : "lg:hidden"
            } flex-col min-w-0 bg-[var(--bg-canvas)]`}
          >
            {preferences.showWorkspaceInspector && (
              <div className="flex lg:hidden shrink-0 items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-header)]">
                <div className="flex items-center gap-1 p-0.5 bg-[var(--bg-canvas)] rounded-md border border-[var(--border-subtle)] w-full">
                  {(
                    [
                      { id: "output", label: copy.mobile.outputView },
                      { id: "inspector", label: copy.mobile.inspectorView },
                    ] as { id: MobileConsoleTab; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMobileConsoleTab(tab.id)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        mobileConsoleTab === tab.id
                          ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div
              className={`${
                preferences.showWorkspaceInspector && mobileConsoleTab === "inspector"
                  ? "hidden lg:flex"
                  : "flex"
              } ${
                preferences.showWorkspaceInspector
                  ? "flex-1 lg:flex-[1.25] lg:min-h-[240px] lg:border-b border-[var(--border-subtle)]"
                  : "flex-1 min-h-0"
              } flex-col min-w-0 bg-[var(--bg-terminal)]`}
            >
              <div className="shrink-0 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] min-w-0">
                <div className="flex items-center gap-2 text-xs min-w-0 max-w-full flex-wrap">
                  <div className="inline-flex items-center p-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shrink-0">
                    <button
                      type="button"
                      aria-pressed={outputViewMode === "console"}
                      onClick={() => handleSwitchOutputViewMode("console")}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                        outputViewMode === "console"
                          ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Terminal className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{copy.console.consoleTab}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={outputViewMode === "website"}
                      onClick={() => handleSwitchOutputViewMode("website")}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                        outputViewMode === "website"
                          ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{copy.console.websiteTab}</span>
                    </button>
                  </div>
                  {displayedFiles.length > 1 && (
                    <>
                      <span className="text-[var(--text-faint)]">·</span>
                      <span className="font-mono text-[var(--text-muted)] whitespace-nowrap truncate max-w-[140px]">
                        {copy.projectFiles.runningFilePrefix} {entryFile.name}
                      </span>
                    </>
                  )}
                  {debugActiveLine !== null ? (
                    <>
                      <span className="text-[var(--text-faint)]">·</span>
                      <span
                        data-testid="step-status"
                        className="font-mono tabular-nums text-[var(--accent-text)] font-medium whitespace-nowrap"
                      >
                        {copy.console.steppingPausedLine(debugActiveLine)}
                      </span>
                    </>
                  ) : consoleDurationMs !== null ? (
                    <>
                      <span className="text-[var(--text-faint)]">·</span>
                      <span className="font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                        {copy.console.executedIn(consoleDurationMs)}
                      </span>
                    </>
                  ) : null}
                  {protectedMode && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                      <Shield className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>{copy.console.protectedBadge}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 min-w-0 max-w-full overflow-x-auto flex-nowrap">
                  <button
                    type="button"
                    data-testid="run-script-console-btn"
                    onClick={handleCompileAndRun}
                    disabled={!compiledEntry.success}
                    className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 py-1 text-xs font-medium text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    {copy.console.runScript}
                  </button>

                  <button
                    type="button"
                    data-testid="step-btn"
                    onClick={handleStepExecution}
                    disabled={!compiledEntry.success || consolePrompt !== null}
                    className={`inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                      debugVm
                        ? "bg-[var(--accent-subtle)] text-[var(--accent-text)] border-[var(--accent-border)]"
                        : "bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border-[var(--border-subtle)]"
                    } disabled:opacity-40`}
                  >
                    <StepForward className="w-3 h-3" aria-hidden="true" />
                    {copy.console.step}
                  </button>

                  {(compiledEntry.bytecode?.tests?.length ?? 0) > 0 && (
                    <button
                      type="button"
                      data-testid="run-tests-btn"
                      onClick={handleRunTests}
                      disabled={!compiledEntry.success}
                      className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 py-1 text-xs font-medium text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 disabled:opacity-40 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <FlaskConical className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {copy.console.runTests} ({compiledEntry.bytecode!.tests!.length})
                      </span>
                    </button>
                  )}

                  {debugVm && (
                    <>
                      <button
                        type="button"
                        onClick={handleContinueDebug}
                        disabled={consolePrompt !== null}
                        className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2 py-1 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        <SkipForward className="w-3 h-3" aria-hidden="true" />
                        {copy.console.continueRun}
                      </button>
                      <button
                        type="button"
                        onClick={handleStopDebug}
                        className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                      >
                        <Square className="w-3 h-3" aria-hidden="true" />
                        {copy.console.stopStep}
                      </button>
                    </>
                  )}

                  {activeConsoleVm && !debugVm && (
                    <button
                      type="button"
                      onClick={cancelPendingAsyncRun}
                      className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <Square className="w-3 h-3" aria-hidden="true" />
                      {copy.console.stopScript}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyConsoleOutput}
                    disabled={!hasConsoleOutput}
                    aria-label={copiedOutputNotice ? copy.console.copiedOutput : copy.console.copyOutput}
                    title={copiedOutputNotice ? copy.console.copiedOutput : copy.console.copyOutput}
                    className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedOutputNotice ? (
                      <Check className="w-3 h-3 text-[var(--text-status-ok)]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">
                      {copiedOutputNotice ? copy.console.copiedOutput : copy.console.copyOutput}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadConsoleLog}
                    disabled={!hasConsoleOutput}
                    aria-label={copy.console.saveLog}
                    title={copy.console.saveLog}
                    className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    <span className="hidden sm:inline">{copy.console.saveLog}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      cancelPendingAsyncRun();
                      setConsoleLogs([]);
                      setWebBlocks([]);
                      setMenuItems([]);
                      setProtectedMode(false);
                      canvasBufferRef.current = null;
                      setCanvasScene(null);
                      setCharts([]);
                      setNotifications([]);
                      pointerRef.current = createDefaultPointerState();
                      setBrokenImages({});
                      setRuntimeError(null);
                      setDebugVm(null);
                      setDebugActiveLine(null);
                      setTestResults(null);
                    }}
                    className="min-h-[34px] sm:min-h-0 px-2.5 py-1 text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    {copy.console.clear}
                  </button>
                </div>
              </div>

              {menuItems.length > 0 && (
                <nav
                  aria-label="App Menu"
                  className="shrink-0 flex flex-wrap items-center gap-1.5 px-3 sm:px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-header)]"
                >
                  {menuItems.map((item) =>
                    item.action && /^https?:\/\//i.test(item.action) ? (
                      <a
                        key={item.id}
                        href={item.action}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] transition-colors"
                      >
                        <span>{item.label}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.action) handleWebsiteButtonClick(item.action);
                        }}
                        className="px-2.5 py-1 text-xs font-medium rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] transition-colors"
                      >
                        {item.label}
                      </button>
                    )
                  )}
                </nav>
              )}

                <div
                  ref={consoleScrollRef}
                  className={
                    outputViewMode === "website"
                      ? "flex-1 overflow-auto p-4 sm:p-5 bg-[#0F172A] text-slate-100 space-y-3"
                      : "flex-1 overflow-auto p-4 font-mono text-xs leading-6 space-y-2"
                  }
                >
                  <DiwaInteractiveStage
                    canvasScene={canvasScene}
                    pointerRef={pointerRef}
                    charts={charts}
                    notifications={notifications}
                    onDismissNotification={(id) =>
                      setNotifications((prev) => prev.filter((item) => item.id !== id))
                    }
                    isAnimating={isAnimating}
                    isAnimPaused={isAnimPaused}
                    animFrameCount={animFrameCount}
                    animLastDtMs={animLastDtMs}
                    onToggleAnimPause={handleToggleAnimPause}
                    onStepAnimFrame={handleStepAnimFrame}
                    onResetStage={handleCompileAndRun}
                    labels={{
                      canvasTitle: copy.console.canvasTitle,
                      stageRunning: copy.console.stageRunning,
                      stagePaused: copy.console.stagePaused,
                      stagePauseBtn: copy.console.stagePauseBtn,
                      stageResumeBtn: copy.console.stageResumeBtn,
                      stageStepFrameBtn: copy.console.stageStepFrameBtn,
                      stageResetBtn: copy.console.stageResetBtn,
                      notificationsLabel: copy.console.notificationsLabel,
                      dismissToast: copy.console.dismissToast,
                    }}
                  />
                  {outputViewMode === "website" ? (
                    <>
                      {webBlocks.length === 0 &&
                      canvasScene === null &&
                      charts.length === 0 &&
                      notifications.length === 0 &&
                      runtimeError === null ? (
                        <div className="text-xs text-slate-400">
                          {copy.console.websiteEmptyHint}
                        </div>
                      ) : (
                        <div className="max-w-2xl space-y-3">
                          {(() => {
                            const nodes: ReactNode[] = [];
                            let i = 0;
                            while (i < webBlocks.length) {
                              const block = webBlocks[i];
                              if (block.kind === "button") {
                                const btnGroup: Array<{
                                  block: Extract<WebRenderBlock, { kind: "button" }>;
                                  idx: number;
                                }> = [];
                                while (i < webBlocks.length && webBlocks[i].kind === "button") {
                                  btnGroup.push({
                                    block: webBlocks[i] as Extract<WebRenderBlock, { kind: "button" }>,
                                    idx: i,
                                  });
                                  i += 1;
                                }
                                nodes.push(
                                  <div
                                    key={`btn-row-${btnGroup[0].block.id || btnGroup[0].idx}`}
                                    className="flex flex-wrap items-center gap-2 pt-1"
                                  >
                                    {btnGroup.map(({ block: btnBlock, idx: btnIdx }) => (
                                      <button
                                        key={btnBlock.id || btnIdx}
                                        type="button"
                                        disabled={Boolean(btnBlock.disabled)}
                                        data-diwa-ui-id={btnBlock.id}
                                        onClick={() =>
                                          handleWebsiteButtonClick(btnBlock.handler, btnBlock.args)
                                        }
                                        className="inline-flex items-center justify-center px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 active:translate-y-px disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 shadow-sm transition-colors"
                                      >
                                        {btnBlock.label || "Pindutan"}
                                      </button>
                                    ))}
                                  </div>
                                );
                                continue;
                              }
                              const idx = i;
                              i += 1;
                              if (block.kind === "title") {
                                nodes.push(
                                  <h1
                                    key={idx}
                                    style={block.color ? { color: block.color } : undefined}
                                    className="text-xl sm:text-2xl font-bold tracking-tight text-white"
                                  >
                                    {block.text}
                                  </h1>
                                );
                              } else if (block.kind === "paragraph" || block.kind === "text") {
                                nodes.push(
                                  <p
                                    key={idx}
                                    style={block.color ? { color: block.color } : undefined}
                                    className="text-sm leading-relaxed text-slate-200 whitespace-pre-wrap"
                                  >
                                    {block.text}
                                  </p>
                                );
                              } else if (block.kind === "image") {
                                if (brokenImages[idx]) {
                                  nodes.push(
                                    <div
                                      key={idx}
                                      className="rounded-lg border border-red-500/40 bg-red-950/35 px-3 py-2 text-xs text-red-200"
                                    >
                                      {copy.console.websiteBrokenImage} {block.alt || block.src}
                                    </div>
                                  );
                                } else {
                                  nodes.push(
                                    <figure key={idx} className="my-1">
                                      <img
                                        src={block.src}
                                        alt={block.alt}
                                        onError={() =>
                                          setBrokenImages((prev) => ({ ...prev, [idx]: true }))
                                        }
                                        className="max-w-full max-h-64 rounded-lg border border-slate-700/80 object-contain"
                                      />
                                      {block.alt && (
                                        <figcaption className="text-[11px] text-slate-400 mt-1">
                                          {block.alt}
                                        </figcaption>
                                      )}
                                    </figure>
                                  );
                                }
                              } else if (block.kind === "label") {
                                nodes.push(
                                  <div
                                    key={block.id || idx}
                                    data-diwa-ui-id={block.id}
                                    style={block.color ? { color: block.color } : undefined}
                                    className="text-sm font-medium text-slate-200 whitespace-pre-wrap"
                                  >
                                    {block.text}
                                  </div>
                                );
                              } else if (block.kind === "weblink") {
                                nodes.push(
                                  <div key={idx} className="pt-1">
                                    <a
                                      href={block.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-cyan-500/40 bg-cyan-950/35 text-cyan-200 hover:bg-cyan-900/50 transition-colors"
                                    >
                                      <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span className="truncate max-w-xs">{block.url}</span>
                                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    </a>
                                  </div>
                                );
                              } else {
                                nodes.push(
                                  <div
                                    key={idx}
                                    className="rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200"
                                  >
                                    {block.text}
                                  </div>
                                );
                              }
                            }
                            return nodes;
                          })()}
                        </div>
                      )}
                    </>
                  ) : (() => {
                    const consoleUiBlocks = webBlocks.filter(
                      (b): b is Extract<WebRenderBlock, { kind: "button" | "label" }> =>
                        b.kind === "button" || b.kind === "label"
                    );
                    if (
                      consoleLogs.length === 0 &&
                      consoleUiBlocks.length === 0 &&
                      (!testResults || testResults.length === 0) &&
                      !debugVm &&
                      canvasScene === null &&
                      charts.length === 0 &&
                      notifications.length === 0 &&
                      consolePrompt === null &&
                      waitingKey === null &&
                      waitingDelayMs === null &&
                      waitingFileImport === null &&
                      runtimeError === null
                    ) {
                      return debugActiveLine !== null ? (
                        <div className="text-[var(--accent-text)]">
                          {copy.console.steppingPausedLine(debugActiveLine)}
                        </div>
                      ) : (
                        <div className="text-[var(--text-muted)]">
                          {copy.console.readyPrefix}{" "}
                          <span className="text-[var(--syn-builtin)]">
                            ipakita "Kumusta Mundo!"
                          </span>{" "}
                          {copy.console.readyOr}{" "}
                          <span className="text-[var(--syn-builtin)]">
                            print "Hello World!"
                          </span>{" "}
                          {copy.console.readySuffix}
                        </div>
                      );
                    }
                    return (
                      <>
                        {consoleUiBlocks.length > 0 && (
                          <div
                            data-testid="console-ui-strip"
                            className="flex flex-wrap items-center gap-2 pb-2 border-b border-[var(--border-subtle)]"
                          >
                            {consoleUiBlocks.map((block, idx) =>
                              block.kind === "button" ? (
                                <button
                                  key={block.id || idx}
                                  type="button"
                                  disabled={Boolean(block.disabled)}
                                  data-diwa-ui-id={block.id}
                                  onClick={() =>
                                    handleWebsiteButtonClick(block.handler, block.args)
                                  }
                                  className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-sans font-semibold rounded border border-[var(--border-subtle)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-[var(--accent-fg)] transition-colors whitespace-nowrap shrink-0"
                                >
                                  {block.label || "Pindutan"}
                                </button>
                              ) : (
                                <span
                                  key={block.id || idx}
                                  data-diwa-ui-id={block.id}
                                  style={block.color ? { color: block.color } : undefined}
                                  className="text-xs font-medium text-[var(--text-primary)] px-1"
                                >
                                  {block.text}
                                </span>
                              )
                            )}
                          </div>
                        )}
                        {testResults && testResults.length > 0 && (
                          <div
                            data-testid="test-results-panel"
                            className="mb-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2 font-sans"
                          >
                            {(() => {
                              const passedCount = testResults.filter((t) => t.passed).length;
                              const allOk = passedCount === testResults.length;
                              return (
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    data-testid="test-summary-badge"
                                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                      allOk ? "text-emerald-400" : "text-[var(--text-danger)]"
                                    }`}
                                  >
                                    {allOk ? (
                                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    ) : (
                                      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    )}
                                    <span>{copy.console.testsPassed(passedCount, testResults.length)}</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setTestResults(null)}
                                    className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                  >
                                    {copy.editor.dismiss}
                                  </button>
                                </div>
                              );
                            })()}
                            <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-1.5 space-y-1.5">
                              {testResults.map((tr, idx) => (
                                <div
                                  key={`${tr.name}-${idx}`}
                                  data-testid={`test-result-row-${idx}`}
                                  className="pt-1.5 flex items-start justify-between gap-2 text-xs"
                                >
                                  <div className="flex items-start gap-2 min-w-0">
                                    <span
                                      className={`px-1.5 py-0.5 text-[10px] font-bold uppercase rounded shrink-0 ${
                                        tr.passed
                                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                          : "bg-[var(--bg-danger-subtle)] text-[var(--text-danger)] border border-[var(--border-danger)]"
                                      }`}
                                    >
                                      {tr.passed ? "PASS" : "FAIL"}
                                    </span>
                                    <div className="min-w-0">
                                      <div className="font-medium text-[var(--text-primary)] truncate">
                                        {tr.name}
                                      </div>
                                      {tr.error && (
                                        <div className="font-mono text-[11px] text-[var(--text-danger)]">
                                          {tr.error}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToLine(tr.line, tr.file)}
                                    className="text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
                                  >
                                    L{tr.line}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {debugVm && (
                          <div
                            data-testid="debugger-watch-panel"
                            className="mb-3 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] p-2.5 space-y-2 font-sans"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[var(--accent-text)]">
                                {copy.console.watchTitle}
                              </span>
                              {debugActiveLine !== null && (
                                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                  {copy.console.steppingPausedLine(debugActiveLine)}
                                </span>
                              )}
                            </div>
                            <form onSubmit={handleAddWatchExpr} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                data-testid="watch-expr-input"
                                value={watchInput}
                                onChange={(e) => setWatchInput(e.target.value)}
                                placeholder={copy.console.watchPlaceholder}
                                className="flex-1 min-w-0 bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-2 py-1 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
                              />
                              <button
                                type="submit"
                                data-testid="watch-expr-add-btn"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded whitespace-nowrap shrink-0"
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" />
                                <span>{copy.console.watchAddBtn}</span>
                              </button>
                            </form>
                            {watchResults.length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-xs tabular-nums">
                                {watchResults.map((w) => (
                                  <div
                                    key={w.expr}
                                    data-testid="watch-expr-row"
                                    className="px-2.5 py-1 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                                  >
                                    <span className="text-[var(--text-muted)] truncate">{w.expr}</span>
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span
                                        className={`truncate font-medium ${
                                          w.ok ? "text-[var(--accent-text)]" : "text-[var(--text-danger)]"
                                        }`}
                                      >
                                        {w.text}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveWatchExpr(w.expr)}
                                        aria-label={`Remove watch ${w.expr}`}
                                        className="text-[var(--text-faint)] hover:text-[var(--text-primary)] shrink-0"
                                      >
                                        <X className="w-3 h-3" aria-hidden="true" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        {consoleLogs.length > 0 && (
                          <div className="space-y-1">
                            {consoleLogs.map((line, i) => (
                              <div
                                key={i}
                                className={getConsoleColorClass(line.color)}
                                style={
                                  line.color && /^#|^rgb/i.test(line.color)
                                    ? { color: line.color }
                                    : undefined
                                }
                              >
                                <span className="text-[var(--text-faint)] select-none mr-2">
                                  &gt;
                                </span>
                                {line.href ? (
                                  <a
                                    href={line.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="underline hover:opacity-80 inline-flex items-center gap-1"
                                  >
                                    <span>{line.text}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  </a>
                                ) : (
                                  line.text
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}

                      {runtimeError && localizedRuntimeErr && (
                        <div
                          data-testid="runtime-error-card"
                          className="rounded-lg bg-[var(--bg-danger-subtle)] border border-[var(--border-danger)] p-3.5 space-y-2.5 font-sans"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-danger)]">
                              <AlertTriangle
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {copy.console.runtimeErrorLine(
                                  runtimeError.line,
                                  runtimeError.file
                                )}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleJumpToLine(runtimeError.line, runtimeError.file)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] rounded transition-colors whitespace-nowrap"
                              >
                                <span>
                                  {copy.editor.jumpToLine(
                                    runtimeError.line,
                                    runtimeError.file
                                  )}
                                </span>
                                <ArrowUpRight
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => setRuntimeError(null)}
                                className="px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded transition-colors"
                              >
                                {copy.editor.dismiss}
                              </button>
                            </div>
                          </div>

                          <p className="font-mono text-xs text-[var(--text-primary)] leading-relaxed">
                            {localizedRuntimeErr.message}
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {localizedRuntimeErr.hint}
                          </p>
                          {runtimeErrorHint && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--accent-text)]">
                              <span>{runtimeErrorHint.suggestion}</span>
                              {runtimeErrorHint.quickFix && activeFile.id === runtimeErrorFile.id && (
                                <button
                                  type="button"
                                  onClick={() => applyQuickFixToActive(runtimeErrorHint.quickFix!)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-[var(--accent-border)] bg-[var(--accent-subtle)] hover:opacity-90"
                                >
                                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                                  <span>{runtimeErrorHint.quickFix.title}</span>
                                </button>
                              )}
                            </div>
                          )}

                          <div className="pt-2 border-t border-[var(--border-danger)] space-y-1.5">
                            <div className="text-[11px] font-medium text-[var(--text-muted)]">
                              {copy.console.variableStateAtFailure}
                            </div>
                            {Object.keys(runtimeError.variables).length === 0 ? (
                              <p className="text-xs font-mono text-[var(--text-muted)]">
                                {copy.console.noVariablesAssigned}
                              </p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-xs tabular-nums">
                                {Object.entries(runtimeError.variables).map(
                                  ([key, val]) => (
                                    <div
                                      key={key}
                                      className="px-2.5 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                                    >
                                      <span className="text-[var(--text-muted)] truncate">
                                        {key}
                                      </span>
                                      <span className="text-[var(--accent-text)] font-medium truncate">
                                        {formatDiwaValue(val)}
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                </div>

                {consolePrompt !== null && (
                  <form
                    onSubmit={handleSubmitConsoleInput}
                    className="shrink-0 flex flex-wrap sm:flex-nowrap items-center gap-2 px-3 sm:px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]"
                  >
                    <label
                      htmlFor="diwa-console-input"
                      className="text-xs font-mono text-[var(--accent-text)] shrink-0 max-w-full truncate"
                    >
                      {consolePrompt || copy.console.defaultInputLabel}
                    </label>
                    <div className="flex flex-1 min-w-[200px] items-center gap-2">
                      <input
                        id="diwa-console-input"
                        type="text"
                        autoFocus
                        value={consoleInputText}
                        onChange={(e) => setConsoleInputText(e.target.value)}
                        placeholder={copy.console.inputPlaceholder}
                        className="flex-1 min-w-0 min-h-[38px] sm:min-h-0 bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-2.5 py-1.5 sm:py-1 text-xs font-mono text-[var(--text-primary)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="min-h-[38px] sm:min-h-0 px-3.5 sm:px-3 py-1.5 sm:py-1 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded transition-colors shrink-0"
                      >
                        {copy.console.send}
                      </button>
                    </div>
                  </form>
                )}

                {waitingKey !== null && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-mono text-[var(--accent-text)]">
                    <span>{waitingKey}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTriggerWaitKeyTouch(" ")}
                        className="min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:py-1 font-sans text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded transition-colors shrink-0"
                      >
                        {copy.mobile.tapToContinueKey}
                      </button>
                      <button
                        type="button"
                        onClick={cancelPendingAsyncRun}
                        className="min-h-[36px] sm:min-h-0 px-2.5 py-1.5 sm:py-1 font-sans text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                      >
                        {copy.console.stopScript}
                      </button>
                    </div>
                  </div>
                )}

                {waitingDelayMs !== null && (
                  <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-mono text-[var(--text-muted)]">
                    <span>{copy.console.waitingDelayLabel(waitingDelayMs)}</span>
                    <button
                      type="button"
                      onClick={cancelPendingAsyncRun}
                      className="px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                    >
                      {copy.console.stopScript}
                    </button>
                  </div>
                )}

                {waitingFileImport !== null && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-xs font-mono">
                    <span className="text-[var(--accent-text)]">{waitingFileImport}</span>
                    <div className="flex items-center gap-2">
                      <input
                        ref={saveFileInputRef}
                        type="file"
                        accept=".json,.diwasave.json,application/json"
                        onChange={handleSaveImportFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => saveFileInputRef.current?.click()}
                        className="px-3 py-1 text-xs font-semibold text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded transition-colors shrink-0"
                      >
                        {copy.console.importSaveButton}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelSaveImport}
                        className="px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded transition-colors shrink-0"
                      >
                        {copy.console.cancelImport}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Bottom Right / Mobile Inspector Tab: Live Machine Code & VM Memory */}
              {preferences.showWorkspaceInspector && (
                <div
                  data-testid="workspace-inspector"
                  className={`${
                    mobileConsoleTab === "inspector" ? "flex flex-1 min-h-0" : "hidden lg:flex"
                  } lg:flex-1 lg:min-h-[190px] flex-col bg-[var(--bg-header)]`}
                >
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-1.5 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {(
                        [
                          { id: "x86_64", label: "x86-64" },
                          { id: "arm64", label: "ARM64" },
                          { id: "wasm32", label: "WASM32" },
                          { id: "variables", label: copy.inspector.vmMemory },
                        ] as { id: BottomInspectorTab; label: string }[]
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setBottomTab(t.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                            bottomTab === t.id
                              ? "bg-[var(--bg-active-tab)] text-[var(--accent-text)]"
                              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {(bottomTab === "x86_64" ||
                      bottomTab === "arm64" ||
                      bottomTab === "wasm32") && (
                      <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                        {compiledEntry.targets[bottomTab as TargetArch].byteSize}{" "}
                        {copy.inspector.bytesLabel} ·{" "}
                        {compiledEntry.targets[bottomTab as TargetArch].abi}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-h-0 overflow-auto p-3">
                    {(bottomTab === "x86_64" ||
                      bottomTab === "arm64" ||
                      bottomTab === "wasm32") && (
                      <pre className="text-xs font-mono leading-relaxed text-[var(--text-secondary)] tabular-nums">
                        {compiledEntry.targets[bottomTab as TargetArch].assembly}
                      </pre>
                    )}

                    {bottomTab === "variables" && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                          {Object.entries(vmVars).length === 0 ? (
                            <p className="text-[var(--text-muted)] col-span-full">
                              {copy.inspector.emptyVariables}
                            </p>
                          ) : (
                            Object.entries(vmVars).map(([k, v]) => (
                              <div
                                key={k}
                                className="px-3 py-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex justify-between gap-2"
                              >
                                <span className="text-[var(--text-muted)] truncate">
                                  {k}
                                </span>
                                <span className="text-[var(--accent-text)] font-medium truncate">
                                  {Array.isArray(v) ||
                                  (typeof v === "object" && v !== null)
                                    ? JSON.stringify(v)
                                    : typeof v === "number"
                                      ? v.toFixed(2).replace(/\.00$/, "")
                                      : String(v)}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                          <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                            {copy.console.watchTitle}
                          </div>
                          <form onSubmit={handleAddWatchExpr} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={watchInput}
                              onChange={(e) => setWatchInput(e.target.value)}
                              placeholder={copy.console.watchPlaceholder}
                              className="flex-1 min-w-0 bg-[var(--bg-canvas)] border border-[var(--border-strong)] focus:border-[var(--accent)] rounded px-2 py-1 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--accent-fg)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3 h-3" aria-hidden="true" />
                              <span>{copy.console.watchAddBtn}</span>
                            </button>
                          </form>
                          {watchResults.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-xs tabular-nums">
                              {watchResults.map((w) => (
                                <div
                                  key={w.expr}
                                  className="px-2.5 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                                >
                                  <span className="text-[var(--text-muted)] truncate">{w.expr}</span>
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`truncate font-medium ${
                                        w.ok ? "text-[var(--accent-text)]" : "text-[var(--text-danger)]"
                                      }`}
                                    >
                                      {w.text}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveWatchExpr(w.expr)}
                                      aria-label={`Remove watch ${w.expr}`}
                                      className="text-[var(--text-faint)] hover:text-[var(--text-primary)] shrink-0"
                                    >
                                      <X className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
          </section>
          </div>

          {guroOpen && (
            <GuroPanel
              appLanguage={preferences.appLanguage}
              sourceCode={sourceCode}
              compiled={compiled}
              runtimeError={runtimeError}
              focusLine={focusLineRequest?.line ?? debugActiveLine}
              onClose={() => setGuroOpen(false)}
              onInsertSnippet={handleInsertSnippet}
              onReplaceEditorCode={handleLoadQuestStarter}
              onJumpToLine={(line) => handleJumpToLine(line)}
              onApplyQuickFix={applyQuickFixToActive}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Mobile workspace navigation"
        className="lg:hidden shrink-0 grid grid-cols-3 h-14 border-t border-[var(--border-subtle)] bg-[var(--bg-header)]"
      >
        <button
          type="button"
          onClick={() => setMobilePane("code")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
            mobilePane === "code"
              ? "text-[var(--accent-text)] bg-[var(--bg-surface-alt)]"
              : !compiled.success
                ? "text-[var(--text-danger)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Code2 className="w-5 h-5" aria-hidden="true" />
          <span>
            {copy.mobile.codeTab}
            {!compiled.success ? ` (${compiled.errors.length})` : ""}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobilePane("console")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
            mobilePane === "console"
              ? "text-[var(--accent-text)] bg-[var(--bg-surface-alt)]"
              : runtimeError
                ? "text-[var(--text-danger)]"
                : consolePrompt !== null || waitingKey !== null || waitingFileImport !== null
                  ? "text-[var(--accent-text)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          <Terminal className="w-5 h-5" aria-hidden="true" />
          <span>{copy.mobile.consoleTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setMobilePane("files")}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
            mobilePane === "files"
              ? "text-[var(--accent-text)] bg-[var(--bg-surface-alt)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          <FolderOpen className="w-5 h-5" aria-hidden="true" />
          <span>
            {copy.mobile.filesTab} ({displayedFiles.length})
          </span>
        </button>
      </nav>

      {/* Mobile Project Actions Bottom Sheet */}
      {mobileActionsOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={copy.mobile.actionsTitle}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileActionsOpen(false);
          }}
        >
          <div className="w-full rounded-t-2xl border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl overflow-hidden">
            <div className="w-10 h-1 bg-[var(--border-strong)] rounded-full mx-auto mt-2.5 mb-1" />
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-subtle)]">
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {copy.mobile.actionsTitle}
              </span>
              <button
                type="button"
                onClick={() => setMobileActionsOpen(false)}
                aria-label={copy.mobile.closeSheet}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-1.5 max-h-[65dvh] overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setMobileActionsOpen(false);
                  setCompileFilesOpen(true);
                }}
                className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left"
              >
                <FileCode2 className="w-4 h-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <span>{copy.header.compileFile}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileActionsOpen(false);
                  fileInputRef.current?.click();
                }}
                className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left"
              >
                <Upload className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                <span>{copy.toolbar.importDiwa}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileActionsOpen(false);
                  handleExportDiwaSource();
                }}
                className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left"
              >
                <Download className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                <span>{copy.toolbar.exportDiwa}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileActionsOpen(false);
                  void handleShareProjectLink();
                }}
                className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left"
              >
                <Share2 className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                <span>{copiedShareNotice ? copy.toolbar.shareCopied : copy.toolbar.shareLink}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileActionsOpen(false);
                  updatePreferences({ lastSettingsTab: "quests" });
                  setSettingsOpen(true);
                }}
                className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--accent-text)] bg-[var(--accent-subtle)] hover:opacity-90 border border-[var(--accent-border)] text-left"
              >
                <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.toolbar.questsBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileActionsOpen(false);
                  setGuroOpen(true);
                }}
                className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left"
              >
                <GraduationCap className="w-4 h-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <span>{copy.toolbar.guroBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextShown = !preferences.showWorkspaceInspector;
                  updatePreferences({ showWorkspaceInspector: nextShown });
                  setMobileActionsOpen(false);
                  if (nextShown) {
                    setMobilePane("console");
                    setMobileConsoleTab("inspector");
                  }
                }}
                className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center justify-between gap-3 text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left"
              >
                <span className="flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                  <span>{copy.toolbar.inspector}</span>
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  {preferences.showWorkspaceInspector ? copy.settings.shown : copy.settings.hidden}
                </span>
              </button>

              {activeProject && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileActionsOpen(false);
                    handleDeleteProject();
                  }}
                  className="w-full min-h-[46px] px-3.5 rounded-lg flex items-center gap-3 text-sm font-medium text-[var(--text-danger)] bg-[var(--bg-danger-subtle)] border border-[var(--border-danger)] text-left"
                >
                  <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.toolbar.deleteProject}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={updatePreferences}
        sourceCode={entryFile.code}
        compiled={compiledEntry}
        runtimeError={runtimeError}
        onInsertSnippet={handleInsertSnippet}
        onLoadQuestStarter={handleLoadQuestStarter}
        onJumpToLine={(line) => handleJumpToLine(line)}
        onApplyQuickFix={applyQuickFixToActive}
        assets={projectAssetsRecord}
      />

      <NewProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreate={handleCreateProject}
        appLanguage={preferences.appLanguage}
      />

      <CompileFilesModal
        open={compileFilesOpen}
        onClose={() => setCompileFilesOpen(false)}
        activeFilename={entryFile.name}
        activeSource={entryFile.code}
        workspaceFiles={workspaceFilesForEntry}
        assets={projectAssetsRecord}
        projectName={activeProject?.name ?? activeExample.title}
        dialect={activeProject?.dialect}
        appLanguage={preferences.appLanguage}
        onOpenInEditor={handleOpenSourceInEditor}
      />
    </div>
  );
}



