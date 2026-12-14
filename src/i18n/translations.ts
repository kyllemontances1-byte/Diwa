import type { CompileTargetId, TargetCompatibilityFeature } from "../compiler/exporters";
import type { DiwaRuntimeError } from "../compiler/types";
import type { AppLanguage, DiwaTheme, SettingsTabId } from "../settings/preferences";

export interface AppCopy {
  header: {
    settings: string;
    compileFile: string;
    compileAndRun: string;
  };
  toolbar: {
    selectProjectLabel: string;
    myProjects: string;
    builtinExamples: string;
    newProject: string;
    save: string;
    saved: string;
    importDiwa: string;
    exportDiwa: string;
    deleteProject: string;
    inspector: string;
    projectFiles: string;
    consoleMode: string;
    codeOnlyMode: string;
    shareLink: string;
    shareCopied: string;
    questsBtn: string;
    guroBtn: string;
  };
  fileTransfer: {
    unsupportedType: string;
    importedPrefix: string;
    readError: string;
    downloadedPrefix: string;
    dropHint: string;
  };
  editor: {
    compiledReady: string;
    syntaxError: string;
    syntaxErrorsPlural: string;
    typeError: string;
    typeErrorsPlural: string;
    runtimeErrorAtLine: (line: number, file?: string) => string;
    steppingAtLine: (line: number) => string;
    outputLabel: string;
    clear: string;
    jumpToLine: (line: number, file?: string) => string;
    dismiss: string;
    autocompleteHeader: string;
    autocompleteKeys: string;
    findBtn: string;
    undoBtn: string;
    redoBtn: string;
    formatBtn: string;
    formattedNotice: string;
    commentBtn: string;
    findPlaceholder: string;
    replacePlaceholder: string;
    matchCase: string;
    prevMatch: string;
    nextMatch: string;
    replace: string;
    replaceAll: string;
    closeFind: string;
    quickFixBtn: string;
  };
  console: {
    title: string;
    executedIn: (ms: number) => string;
    runScript: string;
    step: string;
    continueRun: string;
    stopStep: string;
    copyOutput: string;
    copiedOutput: string;
    saveLog: string;
    clear: string;
    steppingPausedLine: (line: number) => string;
    readyPrefix: string;
    readyOr: string;
    readySuffix: string;
    defaultInputLabel: string;
    inputPlaceholder: string;
    send: string;
    runtimeErrorLine: (line: number, file?: string) => string;
    variableStateAtFailure: string;
    noVariablesAssigned: string;
    waitingKeyBanner: string;
    waitingDelayLabel: (ms: number) => string;
    stopScript: string;
    importSaveButton: string;
    cancelImport: string;
    consoleTab: string;
    websiteTab: string;
    websiteTitle: string;
    websiteEmptyHint: string;
    websiteBrokenImage: string;
    protectedBadge: string;
    openWebLink: string;
    canvasTitle: string;
    stageRunning: string;
    stagePaused: string;
    stagePauseBtn: string;
    stageResumeBtn: string;
    stageStepFrameBtn: string;
    stageResetBtn: string;
    notificationsLabel: string;
    dismissToast: string;
    runTests: string;
    testsPassed: (passed: number, total: number) => string;
    noTestsFound: string;
    watchPlaceholder: string;
    watchAddBtn: string;
    watchTitle: string;
  };
  inspector: {
    vmMemory: string;
    emptyVariables: string;
    bytesLabel: string;
    tabs: {
      x86_64: string;
      arm64: string;
      wasm32: string;
      llvm_ir: string;
      ssa: string;
      ast: string;
      tokens: string;
    };
    disassembly: string;
    hexBytes: string;
    noTokens: string;
    astUnavailable: string;
    tokensUnit: string;
    vmOpsUnit: string;
  };
  settings: {
    title: string;
    close: string;
    navAriaLabel: string;
    tabs: Record<SettingsTabId, { label: string; subtitle: string }>;
    languageSectionTitle: string;
    languageSectionDesc: string;
    languageNote: string;
    themeSectionTitle: string;
    themeSectionDesc: string;
    themes: Record<DiwaTheme, { name: string; subtitle: string }>;
    workspaceSectionTitle: string;
    showInspectorTitle: string;
    showInspectorDesc: string;
    shown: string;
    hidden: string;
    fontSizeTitle: string;
    fontSizeDesc: string;
    fontCompact: string;
    fontComfortable: string;
    resetDefaults: string;
  };
  newProject: {
    title: string;
    close: string;
    nameLabel: string;
    namePlaceholder: string;
    dialectLabel: string;
    cancel: string;
    create: string;
    defaultName: string;
    includeModuleLabel: string;
    entryFormatLabel: string;
    entryMainOption: string;
    entryAppOption: string;
  };
  projectFiles: {
    title: string;
    newFile: string;
    importIntoProject: string;
    fileNamePlaceholder: string;
    addBtn: string;
    cancelBtn: string;
    mainTag: string;
    setAsMain: string;
    insertImport: string;
    renameFile: string;
    deleteFile: string;
    runningFilePrefix: string;
    importInsertedNotice: (filename: string, entryName: string) => string;
    fileAddedNotice: (filename: string) => string;
    fileAddedToProjectNotice: (filename: string) => string;
    tipPrefix: string;
    filesTab: string;
    assetsTab: string;
    uploadAsset: string;
    presetsTitle: string;
    insertAssetUri: string;
    deleteAsset: string;
    assetAddedNotice: (name: string) => string;
    noAssetsHint: string;
  };
  spec: {
    coreKeywordsTitle: string;
    behaviorCol: string;
    actionCol: string;
    insert: string;
  };
  deploy: {
    subtitle: string;
    downloadRawWasm: (bytes: number) => string;
    exportBtn: string;
    downloadPrefix: string;
    copyCli: string;
    copied: string;
    fixErrorsFirst: string;
    htmlModeLabel: string;
    consoleModeLabel: string;
    websiteModeLabel: string;
    previewLiveTab: string;
    previewSourceTab: string;
    runWasmBtn: string;
    wasmOutputLabel: string;
    downloadCompanionHeader: string;
  };
  compileModal: {
    title: string;
    subtitle: string;
    close: string;
    targetLabel: string;
    targets: Record<CompileTargetId, { label: string; badge: string }>;
    htmlModeLabel: string;
    consoleModeLabel: string;
    consoleModeDesc: string;
    websiteModeLabel: string;
    websiteModeDesc: string;
    previewLiveTab: string;
    previewSourceTab: string;
    currentFileSection: string;
    diskFilesSection: string;
    chooseFiles: string;
    dropPrompt: string;
    unsupportedSkipped: (names: string) => string;
    compiledStatus: (ops: number, ms: number, bytes: number) => string;
    failedStatus: (count: number) => string;
    downloadBtn: string;
    downloadAllBtn: (count: number) => string;
    previewBtn: string;
    hidePreviewBtn: string;
    openInEditorBtn: string;
    removeBtn: string;
    clearListBtn: string;
    emptyQueue: string;
    binaryPreviewNote: (filename: string, bytes: number) => string;
  };
  mobile: {
    codeTab: string;
    consoleTab: string;
    filesTab: string;
    actionsTitle: string;
    moreActions: string;
    indentBtn: string;
    outdentBtn: string;
    outputView: string;
    inspectorView: string;
    tapToContinueKey: string;
    closeSheet: string;
  };
  compatibility: {
    warningTitle: string;
    warningBody: (targetLabel: string, recommendedLabel?: string) => string;
    features: Record<TargetCompatibilityFeature, string>;
  };
  guro: {
    title: string;
    subtitle: string;
    close: string;
    tabAsk: string;
    tabExplain: string;
    tabLessons: string;
    askPlaceholder: string;
    askBtn: string;
    quickTopicsLabel: string;
    insertSnippet: string;
    tryInEditor: string;
    applyFix: string;
    jumpToLine: (line: number) => string;
    copySnippet: string;
    copied: string;
    variantsLabel: string;
    relatedLabel: string;
    walkthroughTitle: string;
    emptyCodeHint: string;
    checkStepBtn: string;
    loadStarterBtn: string;
    showHint: string;
    hideHint: string;
    nextStep: string;
    prevStep: string;
    stepPassed: string;
    lessonLabel: string;
    stepCounter: (curr: number, total: number) => string;
  };
}

const EN_COPY: AppCopy = {
  header: {
    settings: "Settings",
    compileFile: "Compile File",
    compileAndRun: "Compile & Run",
  },
  toolbar: {
    selectProjectLabel: "Select Project or Sample",
    myProjects: "My Projects",
    builtinExamples: "Built-in Examples",
    newProject: "New Project",
    save: "Save",
    saved: "Saved",
    importDiwa: "Import .diwa",
    exportDiwa: "Export .diwa",
    deleteProject: "Delete Project",
    inspector: "Inspector",
    projectFiles: "Files",
    consoleMode: "Console",
    codeOnlyMode: "Code Only",
    shareLink: "Share",
    shareCopied: "Link Copied",
    questsBtn: "Quests",
    guroBtn: "Guro Mode",
  },
  fileTransfer: {
    unsupportedType: "Please choose a .diwa or .txt source file.",
    importedPrefix: "Imported",
    readError: "Could not read the selected file.",
    downloadedPrefix: "Downloaded",
    dropHint: "Drop .diwa file to open in workspace",
  },
  editor: {
    compiledReady: "Compiled Ready",
    syntaxError: "Syntax Error",
    syntaxErrorsPlural: "Syntax Errors",
    typeError: "Type Error",
    typeErrorsPlural: "Type Errors",
    runtimeErrorAtLine: (line, file) =>
      file ? `Runtime Error · ${file}:${line}` : `Runtime Error · Line ${line}`,
    steppingAtLine: (line) => `Stepping · Line ${line}`,
    outputLabel: "Output",
    clear: "Clear",
    jumpToLine: (line, file) =>
      file ? `Jump to ${file}:${line}` : `Jump to Line ${line}`,
    dismiss: "Dismiss",
    autocompleteHeader: "Lexer Autocomplete",
    autocompleteKeys: "Tab / Enter",
    findBtn: "Find",
    undoBtn: "Undo",
    redoBtn: "Redo",
    formatBtn: "Format",
    formattedNotice: "Formatted",
    commentBtn: "Comment",
    findPlaceholder: "Find...",
    replacePlaceholder: "Replace...",
    matchCase: "Match case",
    prevMatch: "Previous match",
    nextMatch: "Next match",
    replace: "Replace",
    replaceAll: "Replace All",
    closeFind: "Close find",
    quickFixBtn: "Quick Fix",
  },
  console: {
    title: "Console Terminal",
    executedIn: (ms) => `Executed in ${ms} ms`,
    runScript: "Run Script",
    step: "Step",
    continueRun: "Continue",
    stopStep: "Stop",
    copyOutput: "Copy",
    copiedOutput: "Copied",
    saveLog: "Save Log",
    clear: "Clear",
    steppingPausedLine: (line) => `Paused before running Line ${line}`,
    readyPrefix: "Ready. Call",
    readyOr: "or",
    readySuffix: "and click Run Script (or Ctrl+Enter).",
    defaultInputLabel: "Input:",
    inputPlaceholder: "Type response and press Enter...",
    send: "Send",
    runtimeErrorLine: (line, file) =>
      file ? `Runtime Error · ${file}:${line}` : `Runtime Error · Line ${line}`,
    variableStateAtFailure: "Variable State at Failure",
    noVariablesAssigned: "No variables assigned before this line.",
    waitingKeyBanner: "Press any key...",
    waitingDelayLabel: (ms) => `Waiting ${ms} ms...`,
    stopScript: "Stop",
    importSaveButton: "Choose Save File",
    cancelImport: "Cancel",
    consoleTab: "Console",
    websiteTab: "Website",
    websiteTitle: "Website Preview",
    websiteEmptyHint: "Website Mode ready. Use pamagat, talata, larawan, kulay, and pindutan, then click Run Script.",
    websiteBrokenImage: "Hindi ma-load ang larawan:",
    protectedBadge: "Protected",
    openWebLink: "Open link",
    canvasTitle: "Canvas 2D",
    stageRunning: "Running",
    stagePaused: "Paused",
    stagePauseBtn: "Pause",
    stageResumeBtn: "Resume",
    stageStepFrameBtn: "Step 1 Frame",
    stageResetBtn: "Reset",
    notificationsLabel: "Reminders",
    dismissToast: "Dismiss",
    runTests: "Run Tests",
    testsPassed: (passed, total) => `${passed}/${total} tests passed`,
    noTestsFound: "No subok / test blocks in entry file.",
    watchPlaceholder: "Watch expression (e.g. score + 10)...",
    watchAddBtn: "Add Watch",
    watchTitle: "Watch Expressions",
  },
  inspector: {
    vmMemory: "VM Memory",
    emptyVariables: "Run a script to inspect live VM variables.",
    bytesLabel: "bytes",
    tabs: {
      x86_64: "x86-64 Machine",
      arm64: "ARM64 Machine",
      wasm32: "WebAssembly",
      llvm_ir: "LLVM IR",
      ssa: "SSA IR",
      ast: "AST",
      tokens: "Polyglot Tokens",
    },
    disassembly: "Disassembly",
    hexBytes: "Hex Machine Bytes",
    noTokens: "No tokens yet.",
    astUnavailable: "Fix syntax errors to view the parsed AST.",
    tokensUnit: "tokens",
    vmOpsUnit: "VM ops",
  },
  settings: {
    title: "Settings",
    close: "Close Settings",
    navAriaLabel: "Settings sections",
    tabs: {
      appearance: {
        label: "Language & Theme",
        subtitle: "Interface language, color theme, and editor layout",
      },
      guro: {
        label: "Guro Mode",
        subtitle: "100% offline interactive tutor, error explainer, and mini-lessons",
      },
      guide: {
        label: "Guide & Help",
        subtitle: "Quick-start tutorials, interactive input, and editor shortcuts",
      },
      quests: {
        label: "Guided Quests",
        subtitle: "9 progressive interactive challenges verified live against the VM",
      },
      libraries: {
        label: "Command Libraries",
        subtitle: "Searchable catalog of all keywords, types, and built-in functions",
      },
      spec: {
        label: "Language Spec",
        subtitle: "Multilingual keyword comparison and core syntax examples",
      },
      ir: {
        label: "Machine IR",
        subtitle: "Tokens, AST, SSA IR, LLVM IR, x86-64, ARM64, and WASM output",
      },
      deploy: {
        label: "Deploy",
        subtitle: "Export standalone Web, Windows, macOS, Linux, and WASM builds",
      },
    },
    languageSectionTitle: "Diwa Interface Language",
    languageSectionDesc:
      "Translate all menus, workspace controls, console messages, and panels across Diwa. Your code editor still accepts every Diwa programming dialect.",
    languageNote: "Command Libraries and Guide & Help keep their own separate explanation language selectors.",
    themeSectionTitle: "Theme",
    themeSectionDesc:
      "Choose the color palette applied across the editor, console, and compiler views.",
    themes: {
      obsidian: {
        name: "Obsidian Dark",
        subtitle: "Deep carbon canvas with warm amber focus accents.",
      },
      midnight: {
        name: "Midnight Slate",
        subtitle: "Cool slate surfaces paired with crisp sky-blue accents.",
      },
      light: {
        name: "Daylight Light",
        subtitle: "High-contrast off-white workspace for daylight coding.",
      },
    },
    workspaceSectionTitle: "Workspace & Editor",
    showInspectorTitle: "Show Machine Code & VM Memory in Workspace",
    showInspectorDesc:
      "Displays the bottom-right live assembly and variable inspector beneath the Console Terminal.",
    shown: "Shown",
    hidden: "Hidden",
    fontSizeTitle: "Code Editor Font Size",
    fontSizeDesc: "Adjust code readability in the polyglot editor.",
    fontCompact: "Compact (12px)",
    fontComfortable: "Comfortable (14px)",
    resetDefaults: "Reset Defaults",
  },
  newProject: {
    title: "New Diwa Script",
    close: "Close",
    nameLabel: "Project Name",
    namePlaceholder: "e.g. Kumusta Mundo, Talaan Inventory",
    dialectLabel: "Primary Language Dialect",
    cancel: "Cancel",
    create: "Create Script",
    defaultName: "Bagong Proyekto",
    includeModuleLabel: "Create starter helper file (gamit.diwa / utils.diwa) for multi-file imports",
    entryFormatLabel: "Entry File Format",
    entryMainOption: "main.diwa (Standard Script)",
    entryAppOption: "app.diwa (Diwa App Entry)",
  },
  projectFiles: {
    title: "Project Files",
    newFile: "New File",
    importIntoProject: "Add .diwa to Project",
    fileNamePlaceholder: "e.g. weapons.diwa",
    addBtn: "Add",
    cancelBtn: "Cancel",
    mainTag: "main",
    setAsMain: "Set as Main entry file",
    insertImport: "Add gamitin import to main",
    renameFile: "Rename file",
    deleteFile: "Delete file",
    runningFilePrefix: "Entry:",
    importInsertedNotice: (filename, entryName) => `Added gamitin "${filename}" to ${entryName}`,
    fileAddedNotice: (filename) => `Created ${filename}`,
    fileAddedToProjectNotice: (filename) => `Added ${filename} to project`,
    tipPrefix: "Import inside project:",
    filesTab: "Files",
    assetsTab: "Assets",
    uploadAsset: "Upload SVG / Image",
    presetsTitle: "Built-in Sprite Presets",
    insertAssetUri: "Insert asset: URI",
    deleteAsset: "Delete asset",
    assetAddedNotice: (name) => `Added offline asset ${name}`,
    noAssetsHint: "No offline sprites yet. Upload PNG/JPG/WebP/SVG (<= 512 KB) or add a preset below.",
  },
  spec: {
    coreKeywordsTitle: "Core Multilingual Keywords",
    behaviorCol: "Behavior",
    actionCol: "Action",
    insert: "Insert",
  },
  deploy: {
    subtitle: "Select a target platform to preview or export your compiled program.",
    downloadRawWasm: (bytes) => `Download Raw .wasm (${bytes} B)`,
    exportBtn: "Export",
    downloadPrefix: "Download",
    copyCli: "Copy CLI",
    copied: "Copied",
    fixErrorsFirst: "; Fix syntax or type errors first to generate target build.",
    htmlModeLabel: ".html Output Mode",
    consoleModeLabel: "Console Mode",
    websiteModeLabel: "Website Mode",
    previewLiveTab: "Live Preview",
    previewSourceTab: "HTML Source",
    runWasmBtn: "Run .wasm (WASI)",
    wasmOutputLabel: "WASI Output",
    downloadCompanionHeader: "Download diwa_rt.h",
  },
  compileModal: {
    title: "Compile Files",
    subtitle: "Compile your current script or batch-compile .diwa / .txt files 100% offline.",
    close: "Close",
    targetLabel: "Output Target",
    targets: {
      web: { label: "Standalone Web", badge: ".html" },
      wasm: { label: "WebAssembly", badge: ".wasm" },
      windows: { label: "Windows x64", badge: ".asm" },
      macos: { label: "macOS ARM64", badge: ".s" },
      linux: { label: "Linux LLVM IR", badge: ".ll" },
      mobile: { label: "WASI / WAT", badge: ".wat" },
      bytecode: { label: "Diwa Bytecode", badge: ".diwac.json" },
      app: { label: "App Package", badge: ".app.diwa" },
    },
    htmlModeLabel: ".html Mode",
    consoleModeLabel: "Console Mode",
    consoleModeDesc: "Classic terminal screen for traditional Diwa scripts.",
    websiteModeLabel: "Website Mode",
    websiteModeDesc: "Real CSS color for kulay, clickable pindutan buttons, pamagat, talata & larawan.",
    previewLiveTab: "Live Preview",
    previewSourceTab: "HTML Source",
    currentFileSection: "Current Workspace Script",
    diskFilesSection: "Compile .diwa Files from Disk",
    chooseFiles: "Choose .diwa File(s)",
    dropPrompt: "Drop .diwa or .txt files here to compile offline",
    unsupportedSkipped: (names) => `Skipped unsupported file(s): ${names}`,
    compiledStatus: (ops, ms, bytes) => `${ops} ops · ${ms} ms · ${bytes} B`,
    failedStatus: (count) => `${count} error${count > 1 ? "s" : ""}`,
    downloadBtn: "Download",
    downloadAllBtn: (count) => `Download All (${count})`,
    previewBtn: "Preview",
    hidePreviewBtn: "Hide Preview",
    openInEditorBtn: "Open in Editor",
    removeBtn: "Remove",
    clearListBtn: "Clear List",
    emptyQueue: "No external .diwa files queued yet. Choose or drop files above to compile them.",
    binaryPreviewNote: (filename, bytes) => `Binary .wasm module (${filename}, ${bytes} bytes) — WAT & hex dump shown below.`,
  },
  mobile: {
    codeTab: "Code",
    consoleTab: "Console",
    filesTab: "Files",
    actionsTitle: "Project Actions",
    moreActions: "More project actions",
    indentBtn: "Indent",
    outdentBtn: "Outdent",
    outputView: "Output",
    inspectorView: "Inspector",
    tapToContinueKey: "Tap to Continue",
    closeSheet: "Close",
  },
  compatibility: {
    warningTitle: "Headless native target notice",
    warningBody: (targetLabel, recommendedLabel = "Standalone Web (.html)") =>
      `${targetLabel} compiles pure console/math instructions without a browser DOM. For full interactive support, export ${recommendedLabel}.`,
    features: {
      canvas: "Canvas 2D & animation loop",
      webUi: "Interactive buttons & live UI labels",
      audio: "Retro audio & sound effects",
      input: "Live keyboard & pointer input",
    },
  },
  guro: {
    title: "Guro Mode",
    subtitle: "100% offline Diwa tutor & code explainer",
    close: "Close Guro Mode",
    tabAsk: "Ask Guro",
    tabExplain: "Explain Code",
    tabLessons: "Mini-Lessons",
    askPlaceholder: "Ask about loops, kung, canvas, = vs ==...",
    askBtn: "Ask",
    quickTopicsLabel: "Quick Questions",
    insertSnippet: "Insert Snippet",
    tryInEditor: "Load Example",
    applyFix: "Apply Quick Fix",
    jumpToLine: (line) => `Line ${line}`,
    copySnippet: "Copy",
    copied: "Copied",
    variantsLabel: "Supported Dialects",
    relatedLabel: "Related Topics",
    walkthroughTitle: "Line-by-Line Walkthrough",
    emptyCodeHint: "Start typing Diwa code or load an example from Ask Guro to inspect it line by line.",
    checkStepBtn: "Check My Code",
    loadStarterBtn: "Load Example",
    showHint: "Show Hint",
    hideHint: "Hide Hint",
    nextStep: "Next",
    prevStep: "Back",
    stepPassed: "Passed",
    lessonLabel: "Lesson",
    stepCounter: (curr, total) => `Step ${curr} of ${total}`,
  },
};

const TL_COPY: AppCopy = {
  header: {
    settings: "Mga Setting",
    compileFile: "I-compile ang File",
    compileAndRun: "I-compile at Patakbuhin",
  },
  toolbar: {
    selectProjectLabel: "Pumili ng Proyekto o Halimbawa",
    myProjects: "Aking mga Proyekto",
    builtinExamples: "Mga Halimbawa",
    newProject: "Bagong Proyekto",
    save: "I-save",
    saved: "Naka-save",
    importDiwa: "Mag-import .diwa",
    exportDiwa: "I-export .diwa",
    deleteProject: "Burahin ang Proyekto",
    inspector: "Inspektor",
    projectFiles: "Mga File",
    consoleMode: "Console",
    codeOnlyMode: "Code Lang",
    shareLink: "Ibahagi",
    shareCopied: "Nakopya ang Link",
    questsBtn: "Mga Quest",
    guroBtn: "Mode Guro",
  },
  fileTransfer: {
    unsupportedType: "Mangyaring pumili ng .diwa o .txt na file.",
    importedPrefix: "Na-import ang",
    readError: "Hindi mabasa ang napiling file.",
    downloadedPrefix: "Na-download ang",
    dropHint: "I-drop ang .diwa file upang buksan sa workspace",
  },
  editor: {
    compiledReady: "Handa nang Patakbuhin",
    syntaxError: "Error sa Syntax",
    syntaxErrorsPlural: "mga Error sa Syntax",
    typeError: "Error sa Type",
    typeErrorsPlural: "mga Error sa Type",
    runtimeErrorAtLine: (line, file) =>
      file ? `Runtime Error · ${file}:${line}` : `Runtime Error · Linya ${line}`,
    steppingAtLine: (line) => `Hakbang · Linya ${line}`,
    outputLabel: "Resulta",
    clear: "Burahin",
    jumpToLine: (line, file) =>
      file ? `Pumunta sa ${file}:${line}` : `Pumunta sa Linya ${line}`,
    dismiss: "Isara",
    autocompleteHeader: "Suhestiyon ng Lexer",
    autocompleteKeys: "Tab / Enter",
    findBtn: "Hanapin",
    undoBtn: "I-undo",
    redoBtn: "I-redo",
    formatBtn: "Ayusin",
    formattedNotice: "Naayos",
    commentBtn: "Komento",
    findPlaceholder: "Hanapin...",
    replacePlaceholder: "Palitan...",
    matchCase: "Itugma ang laki ng titik",
    prevMatch: "Nakaraang tugma",
    nextMatch: "Susunod na tugma",
    replace: "Palitan",
    replaceAll: "Palitan Lahat",
    closeFind: "Isara ang paghahanap",
    quickFixBtn: "Ayusin Agad",
  },
  console: {
    title: "Console Terminal",
    executedIn: (ms) => `Natapos sa ${ms} ms`,
    runScript: "Patakbuhin",
    step: "Hakbang",
    continueRun: "Ituloy",
    stopStep: "Ihinto",
    copyOutput: "Kopyahin",
    copiedOutput: "Nakopya",
    saveLog: "I-save ang Log",
    clear: "Linisin",
    steppingPausedLine: (line) => `Nakahinto bago tumakbo ang Linya ${line}`,
    readyPrefix: "Handa na. Gamitin ang",
    readyOr: "o",
    readySuffix: "at pindutin ang Patakbuhin (o Ctrl+Enter).",
    defaultInputLabel: "Sagot:",
    inputPlaceholder: "Mag-type ng sagot at pindutin ang Enter...",
    send: "Ipadala",
    runtimeErrorLine: (line, file) =>
      file ? `Runtime Error · ${file}:${line}` : `Runtime Error · Linya ${line}`,
    variableStateAtFailure: "Laman ng mga Variable nang Huminto",
    noVariablesAssigned: "Walang variable na nakatalaga bago ang linyang ito.",
    waitingKeyBanner: "Pumindot ng kahit anong key...",
    waitingDelayLabel: (ms) => `Naghihintay ng ${ms} ms...`,
    stopScript: "Ihinto",
    importSaveButton: "Pumili ng Save File",
    cancelImport: "Kanselahin",
    consoleTab: "Console",
    websiteTab: "Website",
    websiteTitle: "Preview ng Website",
    websiteEmptyHint: "Handa ang Website Mode. Gamitin ang pamagat, talata, larawan, kulay, at pindutan, saka pindutin ang Patakbuhin.",
    websiteBrokenImage: "Hindi ma-load ang larawan:",
    protectedBadge: "Protektado",
    openWebLink: "Buksan ang link",
    canvasTitle: "Canvas 2D",
    stageRunning: "Tumatakbo",
    stagePaused: "Nakahinto",
    stagePauseBtn: "Ihinto",
    stageResumeBtn: "Ituloy",
    stageStepFrameBtn: "1 Frame",
    stageResetBtn: "I-reset",
    notificationsLabel: "Mga Paalala",
    dismissToast: "Isara",
    runTests: "Subukan (Tests)",
    testsPassed: (passed, total) => `${passed}/${total} na pagsubok ang pumasa`,
    noTestsFound: "Walang subok / test block sa main file.",
    watchPlaceholder: "Watch expression (hal. score + 10)...",
    watchAddBtn: "Idagdag",
    watchTitle: "Watch Expressions",
  },
  inspector: {
    vmMemory: "Memory ng VM",
    emptyVariables: "Magpatakbo ng script upang makita ang mga variable ng VM.",
    bytesLabel: "bytes",
    tabs: {
      x86_64: "x86-64 Machine",
      arm64: "ARM64 Machine",
      wasm32: "WebAssembly",
      llvm_ir: "LLVM IR",
      ssa: "SSA IR",
      ast: "AST",
      tokens: "Mga Token",
    },
    disassembly: "Disassembly",
    hexBytes: "Hex Machine Bytes",
    noTokens: "Wala pang token.",
    astUnavailable: "Ayusin muna ang mga syntax error upang makita ang AST.",
    tokensUnit: "mga token",
    vmOpsUnit: "VM ops",
  },
  settings: {
    title: "Mga Setting",
    close: "Isara ang Mga Setting",
    navAriaLabel: "Mga seksyon ng Setting",
    tabs: {
      appearance: {
        label: "Wika at Tema",
        subtitle: "Wika ng Diwa, tema ng kulay, at ayos ng editor",
      },
      guro: {
        label: "Mode Guro",
        subtitle: "100% offline na guro, tagapaliwanag ng error, at mga mini-aralin",
      },
      guide: {
        label: "Gabay at Tulong",
        subtitle: "Mabilisang gabay, interactive input, at mga shortcut sa editor",
      },
      quests: {
        label: "Mga Gabay na Quest",
        subtitle: "9 na interaktibong hamon na sinusuri ng VM",
      },
      libraries: {
        label: "Aklatan ng Utos",
        subtitle: "Kumpletong listahan ng mga keyword, uri, at built-in command",
      },
      spec: {
        label: "Detalye ng Wika",
        subtitle: "Paghahambing ng mga salita sa iba't ibang wika at syntax",
      },
      ir: {
        label: "Machine IR",
        subtitle: "Tokens, AST, SSA IR, LLVM IR, x86-64, ARM64, at WASM",
      },
      deploy: {
        label: "I-deploy",
        subtitle: "I-export para sa Web, Windows, macOS, Linux, at WASM",
      },
    },
    languageSectionTitle: "Wika ng Buong Diwa",
    languageSectionDesc:
      "Isalin ang mga menu, kontrol sa workspace, mensahe ng console, at panel sa buong Diwa. Tinatanggap pa rin ng code editor ang kahit anong wika sa pag-code.",
    languageNote: "May hiwalay na pagpipilian ng wika ng paliwanag sa Aklatan ng Utos at Gabay at Tulong.",
    themeSectionTitle: "Tema",
    themeSectionDesc:
      "Piliin ang kulay na gagamitin sa editor, console, at compiler views.",
    themes: {
      obsidian: {
        name: "Obsidian Dark",
        subtitle: "Madilim na carbon canvas na may mainit na amber accent.",
      },
      midnight: {
        name: "Midnight Slate",
        subtitle: "Malamig na slate surface na may maliwanag na sky-blue accent.",
      },
      light: {
        name: "Daylight Light",
        subtitle: "Maliwanag na workspace na madaling basahin sa araw.",
      },
    },
    workspaceSectionTitle: "Workspace at Editor",
    showInspectorTitle: "Ipakita ang Machine Code at VM Memory sa Workspace",
    showInspectorDesc:
      "Ipinapakita ang live assembly at variable inspector sa ilalim ng Console Terminal.",
    shown: "Nakikita",
    hidden: "Nakatago",
    fontSizeTitle: "Laki ng Font sa Editor",
    fontSizeDesc: "Ayusin ang laki ng teksto sa polyglot code editor.",
    fontCompact: "Compact (12px)",
    fontComfortable: "Komportable (14px)",
    resetDefaults: "Ibalik sa Dati",
  },
  newProject: {
    title: "Bagong Diwa Script",
    close: "Isara",
    nameLabel: "Pangalan ng Proyekto",
    namePlaceholder: "hal. Kumusta Mundo, Talaan ng Bayani",
    dialectLabel: "Pangunahing Wika ng Script",
    cancel: "Kanselahin",
    create: "Gumawa ng Script",
    defaultName: "Bagong Proyekto",
    includeModuleLabel: "Gumawa rin ng starter module file (gamit.diwa) para sa multi-file gamitin",
    entryFormatLabel: "Uri ng Pangunahing File",
    entryMainOption: "main.diwa (Karaniwang Script)",
    entryAppOption: "app.diwa (Diwa App Format)",
  },
  projectFiles: {
    title: "Mga File sa Proyekto",
    newFile: "Bagong File",
    importIntoProject: "Magdagdag ng .diwa sa Proyekto",
    fileNamePlaceholder: "hal. sandata.diwa",
    addBtn: "Idagdag",
    cancelBtn: "Kansela",
    mainTag: "main",
    setAsMain: "Gawing pangunahing file (Main)",
    insertImport: "Ilagay ang gamitin sa main file",
    renameFile: "Palitan ang pangalan",
    deleteFile: "Burahin ang file",
    runningFilePrefix: "Main:",
    importInsertedNotice: (filename, entryName) => `Inilagay ang gamitin "${filename}" sa ${entryName}`,
    fileAddedNotice: (filename) => `Nagawa ang ${filename}`,
    fileAddedToProjectNotice: (filename) => `Naidagdag ang ${filename} sa proyekto`,
    tipPrefix: "Gamitin sa loob:",
    filesTab: "Mga File",
    assetsTab: "Mga Asset",
    uploadAsset: "Mag-upload ng SVG / Larawan",
    presetsTitle: "Mga Handang Sprite",
    insertAssetUri: "Ilagay ang asset: URI",
    deleteAsset: "Burahin ang asset",
    assetAddedNotice: (name) => `Naidagdag ang asset na ${name}`,
    noAssetsHint: "Wala pang offline asset. Mag-upload ng PNG/JPG/WebP/SVG (<= 512 KB) o pumili sa ibaba.",
  },
  spec: {
    coreKeywordsTitle: "Mga Pangunahing Salita sa Iba't Ibang Wika",
    behaviorCol: "Gamit",
    actionCol: "Aksyon",
    insert: "Ilagay",
  },
  deploy: {
    subtitle: "Pumili ng target platform upang silipin o i-export ang na-compile na program.",
    downloadRawWasm: (bytes) => `I-download ang .wasm (${bytes} B)`,
    exportBtn: "I-export",
    downloadPrefix: "I-download",
    copyCli: "Kopyahin CLI",
    copied: "Nakopya",
    fixErrorsFirst: "; Ayusin muna ang mga syntax o type error bago gumawa ng build.",
    htmlModeLabel: "Uri ng .html Output",
    consoleModeLabel: "Console Mode",
    websiteModeLabel: "Website Mode",
    previewLiveTab: "Live na Preview",
    previewSourceTab: "HTML Source",
    runWasmBtn: "Patakbuhin ang .wasm",
    wasmOutputLabel: "Resulta ng WASI",
    downloadCompanionHeader: "I-download ang diwa_rt.h",
  },
  compileModal: {
    title: "Mag-compile ng mga File",
    subtitle: "I-compile ang kasalukuyang script o maramihang .diwa / .txt file nang 100% offline.",
    close: "Isara",
    targetLabel: "Uri ng Output",
    targets: {
      web: { label: "Standalone Web", badge: ".html" },
      wasm: { label: "WebAssembly", badge: ".wasm" },
      windows: { label: "Windows x64", badge: ".asm" },
      macos: { label: "macOS ARM64", badge: ".s" },
      linux: { label: "Linux LLVM IR", badge: ".ll" },
      mobile: { label: "WASI / WAT", badge: ".wat" },
      bytecode: { label: "Diwa Bytecode", badge: ".diwac.json" },
      app: { label: "Diwa App Bundle", badge: ".app.diwa" },
    },
    htmlModeLabel: "Mode para sa .html",
    consoleModeLabel: "Console Mode",
    consoleModeDesc: "Lumang terminal screen para sa mga klasikong Diwa script.",
    websiteModeLabel: "Website Mode",
    websiteModeDesc: "Totoong kulay sa kulay, totoong button sa pindutan, pamagat, talata at larawan.",
    previewLiveTab: "Live na Preview",
    previewSourceTab: "HTML Source",
    currentFileSection: "Kasalukuyang Script sa Editor",
    diskFilesSection: "Mag-compile ng .diwa File mula sa Device",
    chooseFiles: "Pumili ng .diwa File",
    dropPrompt: "I-drop ang mga .diwa o .txt file dito upang i-compile offline",
    unsupportedSkipped: (names) => `Nilaktawan ang hindi suportadong file: ${names}`,
    compiledStatus: (ops, ms, bytes) => `${ops} ops · ${ms} ms · ${bytes} B`,
    failedStatus: (count) => `${count} error`,
    downloadBtn: "I-download",
    downloadAllBtn: (count) => `I-download Lahat (${count})`,
    previewBtn: "Silipin",
    hidePreviewBtn: "Itago",
    openInEditorBtn: "Buksan sa Editor",
    removeBtn: "Alisin",
    clearListBtn: "Burahin ang Listahan",
    emptyQueue: "Wala pang napiling .diwa file. Pumili o mag-drop ng file sa itaas upang i-compile.",
    binaryPreviewNote: (filename, bytes) => `Binary .wasm module (${filename}, ${bytes} bytes) — nasa ibaba ang WAT at hex dump.`,
  },
  mobile: {
    codeTab: "Code",
    consoleTab: "Console",
    filesTab: "Mga File",
    actionsTitle: "Mga Aksyon sa Proyekto",
    moreActions: "Iba pang aksyon sa proyekto",
    indentBtn: "I-indent",
    outdentBtn: "Bawasan Indent",
    outputView: "Resulta",
    inspectorView: "Inspektor",
    tapToContinueKey: "Pindutin para Magpatuloy",
    closeSheet: "Isara",
  },
  compatibility: {
    warningTitle: "Paalala sa headless native target",
    warningBody: (targetLabel, recommendedLabel = "Standalone Web (.html)") =>
      `Ang ${targetLabel} ay nagko-compile lamang ng console/math instructions nang walang browser DOM. Para sa kumpletong interactive support, i-export ang ${recommendedLabel}.`,
    features: {
      canvas: "Canvas 2D at animation loop",
      webUi: "Interactive pindutan at live UI etiketa",
      audio: "Retro audio at sound effects",
      input: "Live keyboard at mouse/pointer input",
    },
  },
  guro: {
    title: "Mode Guro",
    subtitle: "100% offline na gabay sa Diwa at tagapaliwanag ng code",
    close: "Isara ang Mode Guro",
    tabAsk: "Tanong sa Guro",
    tabExplain: "Ipaliwanag",
    tabLessons: "Mga Aralin",
    askPlaceholder: "Magtanong tungkol sa loop, kung, canvas, = vs ==...",
    askBtn: "Itanong",
    quickTopicsLabel: "Mga Madalas Itanong",
    insertSnippet: "Isingit sa Editor",
    tryInEditor: "Buksan sa Editor",
    applyFix: "Ayusin Agad",
    jumpToLine: (line) => `Linya ${line}`,
    copySnippet: "Kopyahin",
    copied: "Nakopya",
    variantsLabel: "Mga Tinatanggap na Salita",
    relatedLabel: "Mga Kaugnay na Paksa",
    walkthroughTitle: "Gabay Bawat Linya",
    emptyCodeHint: "Magsulat ng Diwa code o magbukas ng halimbawa upang maipaliwanag bawat linya.",
    checkStepBtn: "Suriin ang Code Ko",
    loadStarterBtn: "Buksan ang Halimbawa",
    showHint: "Ipakita ang Gabay",
    hideHint: "Itago ang Gabay",
    nextStep: "Susunod",
    prevStep: "Bumalik",
    stepPassed: "Pumasa",
    lessonLabel: "Aralin",
    stepCounter: (curr, total) => `Hakbang ${curr} sa ${total}`,
  },
};

const ES_COPY: AppCopy = {
  header: {
    settings: "Ajustes",
    compileFile: "Compilar Archivo",
    compileAndRun: "Compilar y Ejecutar",
  },
  toolbar: {
    selectProjectLabel: "Seleccionar Proyecto o Ejemplo",
    myProjects: "Mis Proyectos",
    builtinExamples: "Ejemplos Incluidos",
    newProject: "Nuevo Proyecto",
    save: "Guardar",
    saved: "Guardado",
    importDiwa: "Importar .diwa",
    exportDiwa: "Exportar .diwa",
    deleteProject: "Eliminar Proyecto",
    inspector: "Inspector",
    projectFiles: "Archivos",
    consoleMode: "Consola",
    codeOnlyMode: "Solo Código",
    shareLink: "Compartir",
    shareCopied: "Enlace Copiado",
    questsBtn: "Misiones",
    guroBtn: "Modo Tutor",
  },
  fileTransfer: {
    unsupportedType: "Elige un archivo .diwa o .txt válido.",
    importedPrefix: "Importado",
    readError: "No se pudo leer el archivo seleccionado.",
    downloadedPrefix: "Descargado",
    dropHint: "Suelta un archivo .diwa para abrirlo en el espacio de trabajo",
  },
  editor: {
    compiledReady: "Compilación Lista",
    syntaxError: "Error de Sintaxis",
    syntaxErrorsPlural: "Errores de Sintaxis",
    typeError: "Error de Tipo",
    typeErrorsPlural: "Errores de Tipo",
    runtimeErrorAtLine: (line, file) =>
      file ? `Error de Ejecución · ${file}:${line}` : `Error de Ejecución · Línea ${line}`,
    steppingAtLine: (line) => `Paso a Paso · Línea ${line}`,
    outputLabel: "Salida",
    clear: "Limpiar",
    jumpToLine: (line, file) =>
      file ? `Ir a ${file}:${line}` : `Ir a la Línea ${line}`,
    dismiss: "Ocultar",
    autocompleteHeader: "Autocompletado Léxico",
    autocompleteKeys: "Tab / Enter",
    findBtn: "Buscar",
    undoBtn: "Deshacer",
    redoBtn: "Rehacer",
    formatBtn: "Formatear",
    formattedNotice: "Formateado",
    commentBtn: "Comentar",
    findPlaceholder: "Buscar...",
    replacePlaceholder: "Reemplazar...",
    matchCase: "Coincidir mayúsculas",
    prevMatch: "Coincidencia anterior",
    nextMatch: "Siguiente coincidencia",
    replace: "Reemplazar",
    replaceAll: "Reemplazar Todo",
    closeFind: "Cerrar búsqueda",
    quickFixBtn: "Corrección Rápida",
  },
  console: {
    title: "Terminal de Consola",
    executedIn: (ms) => `Ejecutado en ${ms} ms`,
    runScript: "Ejecutar Script",
    step: "Paso",
    continueRun: "Continuar",
    stopStep: "Detener",
    copyOutput: "Copiar",
    copiedOutput: "Copiado",
    saveLog: "Guardar Log",
    clear: "Limpiar",
    steppingPausedLine: (line) => `En pausa antes de ejecutar la Línea ${line}`,
    readyPrefix: "Listo. Usa",
    readyOr: "o",
    readySuffix: "y haz clic en Ejecutar Script (o Ctrl+Enter).",
    defaultInputLabel: "Entrada:",
    inputPlaceholder: "Escribe una respuesta y presiona Enter...",
    send: "Enviar",
    runtimeErrorLine: (line, file) =>
      file ? `Error de Ejecución · ${file}:${line}` : `Error de Ejecución · Línea ${line}`,
    variableStateAtFailure: "Estado de Variables al Fallar",
    noVariablesAssigned: "No había variables asignadas antes de esta línea.",
    waitingKeyBanner: "Presiona cualquier tecla...",
    waitingDelayLabel: (ms) => `Esperando ${ms} ms...`,
    stopScript: "Detener",
    importSaveButton: "Elegir Archivo Guardado",
    cancelImport: "Cancelar",
    consoleTab: "Consola",
    websiteTab: "Sitio Web",
    websiteTitle: "Vista Web",
    websiteEmptyHint: "Modo Sitio Web listo. Usa pamagat, talata, larawan, kulay y pindutan, luego ejecuta.",
    websiteBrokenImage: "Hindi ma-load ang larawan:",
    protectedBadge: "Protegido",
    openWebLink: "Abrir enlace",
    canvasTitle: "Lienzo 2D",
    stageRunning: "En ejecución",
    stagePaused: "En pausa",
    stagePauseBtn: "Pausar",
    stageResumeBtn: "Reanudar",
    stageStepFrameBtn: "Avanzar 1 Frame",
    stageResetBtn: "Reiniciar",
    notificationsLabel: "Recordatorios",
    dismissToast: "Cerrar",
    runTests: "Ejecutar Pruebas",
    testsPassed: (passed, total) => `${passed}/${total} pruebas aprobadas`,
    noTestsFound: "No hay bloques prueba / test en el archivo principal.",
    watchPlaceholder: "Expresión de observación (ej. score + 10)...",
    watchAddBtn: "Añadir",
    watchTitle: "Expresiones Observadas",
  },
  inspector: {
    vmMemory: "Memoria VM",
    emptyVariables: "Ejecuta un script para inspeccionar las variables de la VM.",
    bytesLabel: "bytes",
    tabs: {
      x86_64: "Máquina x86-64",
      arm64: "Máquina ARM64",
      wasm32: "WebAssembly",
      llvm_ir: "LLVM IR",
      ssa: "SSA IR",
      ast: "AST",
      tokens: "Tokens Políglotas",
    },
    disassembly: "Desensamblado",
    hexBytes: "Bytes Hexadecimales",
    noTokens: "Aún no hay tokens.",
    astUnavailable: "Corrige los errores de sintaxis para ver el AST.",
    tokensUnit: "tokens",
    vmOpsUnit: "ops VM",
  },
  settings: {
    title: "Ajustes",
    close: "Cerrar Ajustes",
    navAriaLabel: "Secciones de Ajustes",
    tabs: {
      appearance: {
        label: "Idioma y Tema",
        subtitle: "Idioma de Diwa, tema visual y diseño del editor",
      },
      guro: {
        label: "Modo Tutor",
        subtitle: "Tutor 100% sin conexión, explicación de errores y mini-lecciones",
      },
      guide: {
        label: "Guía y Ayuda",
        subtitle: "Tutoriales rápidos, entrada interactiva y atajos del editor",
      },
      quests: {
        label: "Misiones Guiadas",
        subtitle: "9 desafíos interactivos progresivos verificados en la VM",
      },
      libraries: {
        label: "Biblioteca de Comandos",
        subtitle: "Catálogo buscable de palabras clave, tipos y funciones",
      },
      spec: {
        label: "Especificación",
        subtitle: "Comparativa multilingüe y ejemplos de sintaxis básica",
      },
      ir: {
        label: "Machine IR",
        subtitle: "Tokens, AST, SSA IR, LLVM IR, x86-64, ARM64 y WASM",
      },
      deploy: {
        label: "Desplegar",
        subtitle: "Exportar compilaciones para Web, Windows, macOS, Linux y WASM",
      },
    },
    languageSectionTitle: "Idioma de la Interfaz de Diwa",
    languageSectionDesc:
      "Traduce menús, barra de herramientas, consola y paneles en todo Diwa. El editor sigue aceptando cualquier dialecto de programación Diwa.",
    languageNote: "La Biblioteca de Comandos y la Guía y Ayuda tienen su propio selector de idioma de explicación.",
    themeSectionTitle: "Tema",
    themeSectionDesc:
      "Elige la paleta de colores aplicada al editor, consola y vistas del compilador.",
    themes: {
      obsidian: {
        name: "Obsidian Dark",
        subtitle: "Lienzo oscuro de carbono con acentos ámbar cálidos.",
      },
      midnight: {
        name: "Midnight Slate",
        subtitle: "Superficies pizarra frías con acentos azul cielo.",
      },
      light: {
        name: "Daylight Light",
        subtitle: "Espacio de trabajo claro de alto contraste para el día.",
      },
    },
    workspaceSectionTitle: "Espacio de Trabajo y Editor",
    showInspectorTitle: "Mostrar Código Máquina y Memoria VM en el Área de Trabajo",
    showInspectorDesc:
      "Muestra el ensamblador en vivo y las variables debajo de la Terminal de Consola.",
    shown: "Visible",
    hidden: "Oculto",
    fontSizeTitle: "Tamaño de Fuente del Editor",
    fontSizeDesc: "Ajusta la legibilidad del texto en el editor políglota.",
    fontCompact: "Compacto (12px)",
    fontComfortable: "Cómodo (14px)",
    resetDefaults: "Restablecer Valores",
  },
  newProject: {
    title: "Nuevo Script Diwa",
    close: "Cerrar",
    nameLabel: "Nombre del Proyecto",
    namePlaceholder: "ej. Inventario, Hola Mundo",
    dialectLabel: "Dialecto Principal del Script",
    cancel: "Cancelar",
    create: "Crear Script",
    defaultName: "Nuevo Proyecto",
    includeModuleLabel: "Incluir archivo auxiliar inicial (herramientas.diwa) para importar módulos",
    entryFormatLabel: "Formato de Archivo Principal",
    entryMainOption: "main.diwa (Script Estándar)",
    entryAppOption: "app.diwa (Formato App Diwa)",
  },
  projectFiles: {
    title: "Archivos del Proyecto",
    newFile: "Nuevo Archivo",
    importIntoProject: "Añadir .diwa al Proyecto",
    fileNamePlaceholder: "ej. armas.diwa",
    addBtn: "Añadir",
    cancelBtn: "Cancelar",
    mainTag: "main",
    setAsMain: "Definir como archivo principal",
    insertImport: "Insertar importación en main",
    renameFile: "Renombrar archivo",
    deleteFile: "Eliminar archivo",
    runningFilePrefix: "Principal:",
    importInsertedNotice: (filename, entryName) => `Añadido importar "${filename}" en ${entryName}`,
    fileAddedNotice: (filename) => `Creado ${filename}`,
    fileAddedToProjectNotice: (filename) => `Añadido ${filename} al proyecto`,
    tipPrefix: "Importar en proyecto:",
    filesTab: "Archivos",
    assetsTab: "Recursos",
    uploadAsset: "Subir SVG / Imagen",
    presetsTitle: "Sprites Predefinidos",
    insertAssetUri: "Insertar URI asset:",
    deleteAsset: "Eliminar recurso",
    assetAddedNotice: (name) => `Recurso sin conexión añadido: ${name}`,
    noAssetsHint: "Sin recursos aún. Sube PNG/JPG/WebP/SVG (<= 512 KB) o añade un sprite debajo.",
  },
  spec: {
    coreKeywordsTitle: "Palabras Clave Multilingües",
    behaviorCol: "Comportamiento",
    actionCol: "Acción",
    insert: "Insertar",
  },
  deploy: {
    subtitle: "Selecciona una plataforma para previsualizar o exportar tu programa compilado.",
    downloadRawWasm: (bytes) => `Descargar .wasm (${bytes} B)`,
    exportBtn: "Exportar",
    downloadPrefix: "Descargar",
    copyCli: "Copiar CLI",
    copied: "Copiado",
    fixErrorsFirst: "; Corrige primero los errores de sintaxis o tipo para generar la compilación.",
    htmlModeLabel: "Modo .html",
    consoleModeLabel: "Modo Consola",
    websiteModeLabel: "Modo Sitio Web",
    previewLiveTab: "Vista en Vivo",
    previewSourceTab: "Código HTML",
    runWasmBtn: "Ejecutar .wasm (WASI)",
    wasmOutputLabel: "Salida WASI",
    downloadCompanionHeader: "Descargar diwa_rt.h",
  },
  compileModal: {
    title: "Compilar Archivos",
    subtitle: "Compila el script actual o archivos .diwa / .txt por lotes 100% sin conexión.",
    close: "Cerrar",
    targetLabel: "Formato de Salida",
    targets: {
      web: { label: "Web Independiente", badge: ".html" },
      wasm: { label: "WebAssembly", badge: ".wasm" },
      windows: { label: "Windows x64", badge: ".asm" },
      macos: { label: "macOS ARM64", badge: ".s" },
      linux: { label: "Linux LLVM IR", badge: ".ll" },
      mobile: { label: "WASI / WAT", badge: ".wat" },
      bytecode: { label: "Bytecode Diwa", badge: ".diwac.json" },
      app: { label: "Paquete App", badge: ".app.diwa" },
    },
    htmlModeLabel: "Modo .html",
    consoleModeLabel: "Modo Consola",
    consoleModeDesc: "Terminal clásica para scripts Diwa tradicionales.",
    websiteModeLabel: "Modo Sitio Web",
    websiteModeDesc: "Color CSS real en kulay, botones pindutan clicables, pamagat, talata y larawan.",
    previewLiveTab: "Vista en Vivo",
    previewSourceTab: "Código HTML",
    currentFileSection: "Script Actual del Editor",
    diskFilesSection: "Compilar Archivos .diwa desde Disco",
    chooseFiles: "Elegir Archivo(s) .diwa",
    dropPrompt: "Suelta archivos .diwa o .txt aquí para compilar sin conexión",
    unsupportedSkipped: (names) => `Archivo(s) no compatible(s) omitido(s): ${names}`,
    compiledStatus: (ops, ms, bytes) => `${ops} ops · ${ms} ms · ${bytes} B`,
    failedStatus: (count) => `${count} error${count > 1 ? "es" : ""}`,
    downloadBtn: "Descargar",
    downloadAllBtn: (count) => `Descargar Todo (${count})`,
    previewBtn: "Vista Previa",
    hidePreviewBtn: "Ocultar",
    openInEditorBtn: "Abrir en Editor",
    removeBtn: "Quitar",
    clearListBtn: "Limpiar Lista",
    emptyQueue: "Aún no hay archivos .diwa en cola. Elige o suelta archivos arriba para compilarlos.",
    binaryPreviewNote: (filename, bytes) => `Módulo binario .wasm (${filename}, ${bytes} bytes) — abajo se muestra WAT y hexadecimal.`,
  },
  mobile: {
    codeTab: "Código",
    consoleTab: "Consola",
    filesTab: "Archivos",
    actionsTitle: "Acciones del Proyecto",
    moreActions: "Más acciones del proyecto",
    indentBtn: "Indentar",
    outdentBtn: "Quitar Sangría",
    outputView: "Salida",
    inspectorView: "Inspector",
    tapToContinueKey: "Toca para Continuar",
    closeSheet: "Cerrar",
  },
  compatibility: {
    warningTitle: "Aviso de destino nativo sin interfaz",
    warningBody: (targetLabel, recommendedLabel = "Web Independiente (.html)") =>
      `${targetLabel} compila instrucciones de consola/cálculo sin DOM de navegador. Para soporte interactivo completo, exporta ${recommendedLabel}.`,
    features: {
      canvas: "Lienzo 2D y bucle de animación",
      webUi: "Botones interactivos y etiquetas en vivo",
      audio: "Audio retro y efectos de sonido",
      input: "Entrada en vivo de teclado y puntero",
    },
  },
  guro: {
    title: "Modo Tutor",
    subtitle: "Tutor Diwa 100% sin conexión",
    close: "Cerrar Modo Tutor",
    tabAsk: "Preguntar",
    tabExplain: "Explicar Código",
    tabLessons: "Lecciones",
    askPlaceholder: "Pregunta sobre bucles, si/kung, lienzo, = vs ==...",
    askBtn: "Preguntar",
    quickTopicsLabel: "Preguntas Rápidas",
    insertSnippet: "Insertar Código",
    tryInEditor: "Cargar Ejemplo",
    applyFix: "Aplicar Corrección",
    jumpToLine: (line) => `Línea ${line}`,
    copySnippet: "Copiar",
    copied: "Copiado",
    variantsLabel: "Dialectos Compatibles",
    relatedLabel: "Temas Relacionados",
    walkthroughTitle: "Explicación Línea por Línea",
    emptyCodeHint: "Escribe código Diwa o carga un ejemplo para ver su explicación paso a paso.",
    checkStepBtn: "Comprobar Código",
    loadStarterBtn: "Cargar Ejemplo",
    showHint: "Ver Pista",
    hideHint: "Ocultar Pista",
    nextStep: "Siguiente",
    prevStep: "Anterior",
    stepPassed: "Aprobado",
    lessonLabel: "Lección",
    stepCounter: (curr, total) => `Paso ${curr} de ${total}`,
  },
};

const JA_COPY: AppCopy = {
  header: {
    settings: "設定",
    compileFile: "ファイルをコンパイル",
    compileAndRun: "コンパイルして実行",
  },
  toolbar: {
    selectProjectLabel: "プロジェクトまたはサンプルを選択",
    myProjects: "マイプロジェクト",
    builtinExamples: "サンプル集",
    newProject: "新規プロジェクト",
    save: "保存",
    saved: "保存済み",
    importDiwa: ".diwa を読み込む",
    exportDiwa: ".diwa を書き出す",
    deleteProject: "プロジェクトを削除",
    inspector: "インスペクター",
    projectFiles: "ファイル",
    consoleMode: "コンソール",
    codeOnlyMode: "コードのみ",
    shareLink: "共有",
    shareCopied: "リンクをコピーしました",
    questsBtn: "クエスト",
    guroBtn: "先生モード",
  },
  fileTransfer: {
    unsupportedType: ".diwa または .txt ファイルを選択してください。",
    importedPrefix: "読み込み完了:",
    readError: "選択したファイルを読み込めませんでした。",
    downloadedPrefix: "保存しました:",
    dropHint: ".diwa ファイルをドロップして開く",
  },
  editor: {
    compiledReady: "コンパイル完了",
    syntaxError: "構文エラー",
    syntaxErrorsPlural: "件の構文エラー",
    typeError: "型エラー",
    typeErrorsPlural: "件の型エラー",
    runtimeErrorAtLine: (line, file) =>
      file ? `実行時エラー · ${file}:${line}` : `実行時エラー · ${line}行目`,
    steppingAtLine: (line) => `ステップ実行 · ${line}行目`,
    outputLabel: "出力",
    clear: "クリア",
    jumpToLine: (line, file) =>
      file ? `${file}:${line} へ移動` : `${line}行目へ移動`,
    dismiss: "閉じる",
    autocompleteHeader: "入力補完",
    autocompleteKeys: "Tab / Enter",
    findBtn: "検索",
    undoBtn: "元に戻す",
    redoBtn: "やり直す",
    formatBtn: "整形",
    formattedNotice: "整形完了",
    commentBtn: "コメント",
    findPlaceholder: "検索...",
    replacePlaceholder: "置換...",
    matchCase: "大文字・小文字を区別",
    prevMatch: "前の一致",
    nextMatch: "次の一致",
    replace: "置換",
    replaceAll: "すべて置換",
    closeFind: "検索を閉じる",
    quickFixBtn: "自動修正",
  },
  console: {
    title: "コンソール端末",
    executedIn: (ms) => `実行時間 ${ms} ms`,
    runScript: "スクリプトを実行",
    step: "ステップ",
    continueRun: "続行",
    stopStep: "停止",
    copyOutput: "コピー",
    copiedOutput: "コピー済み",
    saveLog: "ログ保存",
    clear: "クリア",
    steppingPausedLine: (line) => `${line}行目の実行前で一時停止中`,
    readyPrefix: "準備完了。",
    readyOr: "または",
    readySuffix: "を呼び出して実行（Ctrl+Enter）を押してください。",
    defaultInputLabel: "入力:",
    inputPlaceholder: "値を入力して Enter を押してください...",
    send: "送信",
    runtimeErrorLine: (line, file) =>
      file ? `実行時エラー · ${file}:${line}` : `実行時エラー · ${line}行目`,
    variableStateAtFailure: "エラー発生時の変数状態",
    noVariablesAssigned: "この行より前に代入された変数はありません。",
    waitingKeyBanner: "どれかキーを押してください...",
    waitingDelayLabel: (ms) => `${ms} ms 待機中...`,
    stopScript: "停止",
    importSaveButton: "セーブファイルを選択",
    cancelImport: "キャンセル",
    consoleTab: "コンソール",
    websiteTab: "ウェブサイト",
    websiteTitle: "Web プレビュー",
    websiteEmptyHint: "Web モード準備完了。pamagat, talata, larawan, kulay, pindutan を使って実行してください。",
    websiteBrokenImage: "Hindi ma-load ang larawan:",
    protectedBadge: "保護モード",
    openWebLink: "リンクを開く",
    canvasTitle: "2D キャンバス",
    stageRunning: "実行中",
    stagePaused: "一時停止",
    stagePauseBtn: "一時停止",
    stageResumeBtn: "再開",
    stageStepFrameBtn: "1フレーム進める",
    stageResetBtn: "リセット",
    notificationsLabel: "リマインダー",
    dismissToast: "閉じる",
    runTests: "テスト実行",
    testsPassed: (passed, total) => `${passed}/${total} 件のテストが合格`,
    noTestsFound: "メインファイルに subok / test ブロックがありません。",
    watchPlaceholder: "ウォッチ式 (例: score + 10)...",
    watchAddBtn: "追加",
    watchTitle: "ウォッチ式",
  },
  inspector: {
    vmMemory: "VM メモリ",
    emptyVariables: "スクリプトを実行すると VM 変数が表示されます。",
    bytesLabel: "バイト",
    tabs: {
      x86_64: "x86-64 マシン語",
      arm64: "ARM64 マシン語",
      wasm32: "WebAssembly",
      llvm_ir: "LLVM IR",
      ssa: "SSA IR",
      ast: "構文木 (AST)",
      tokens: "トークン一覧",
    },
    disassembly: "逆アセンブル",
    hexBytes: "16進バイナリ",
    noTokens: "トークンはまだありません。",
    astUnavailable: "構文エラーを修正すると AST が表示されます。",
    tokensUnit: "トークン",
    vmOpsUnit: "VM 命令",
  },
  settings: {
    title: "設定",
    close: "設定を閉じる",
    navAriaLabel: "設定メニュー",
    tabs: {
      appearance: {
        label: "言語とテーマ",
        subtitle: "アプリの表示言語、配色テーマ、エディタ設定",
      },
      guro: {
        label: "先生モード",
        subtitle: "完全オフラインの Diwa 学習チューター・エラー解説・ミニレッスン",
      },
      guide: {
        label: "ガイドとヘルプ",
        subtitle: "クイックスタート、対話入力、エディタショートカット",
      },
      quests: {
        label: "学習クエスト",
        subtitle: "VM で自動採点される 9 つの段階的チャレンジ",
      },
      libraries: {
        label: "コマンドライブラリ",
        subtitle: "すべてのキーワード・型・組み込み関数の解説と検索",
      },
      spec: {
        label: "言語仕様",
        subtitle: "多言語キーワード対応表と基本構文の例",
      },
      ir: {
        label: "マシン IR",
        subtitle: "トークン、AST、SSA IR、LLVM IR、x86-64、ARM64、WASM 出力",
      },
      deploy: {
        label: "デプロイ",
        subtitle: "Web、Windows、macOS、Linux、WASM 向けのビルド書き出し",
      },
    },
    languageSectionTitle: "Diwa 表示言語",
    languageSectionDesc:
      "メニュー、ツールバー、コンソール表示、各種パネルをすべて選択した言語に切り替えます。コードエディタでは引き続きすべての Diwa 言語が使えます。",
    languageNote: "コマンドライブラリとガイド＆ヘルプには、それぞれ専用の解説言語切り替えがあります。",
    themeSectionTitle: "テーマ",
    themeSectionDesc:
      "エディタ、コンソール、コンパイラ画面に適用する配色を選択します。",
    themes: {
      obsidian: {
        name: "Obsidian Dark",
        subtitle: "深いカーボン背景に落ち着いたアンバーのアクセント。",
      },
      midnight: {
        name: "Midnight Slate",
        subtitle: "クールなスレート背景に鮮明なスカイブルーのアクセント。",
      },
      light: {
        name: "Daylight Light",
        subtitle: "日中作業向けの高コントラストなライトテーマ。",
      },
    },
    workspaceSectionTitle: "ワークスペースとエディタ",
    showInspectorTitle: "ワークスペースにマシン語と VM メモリを表示",
    showInspectorDesc:
      "コンソール端末の下にライブのアセンブリと変数インスペクターを表示します。",
    shown: "表示",
    hidden: "非表示",
    fontSizeTitle: "エディタ文字サイズ",
    fontSizeDesc: "コードエディタの読みやすさを調整します。",
    fontCompact: "コンパクト (12px)",
    fontComfortable: "標準 (14px)",
    resetDefaults: "初期設定に戻す",
  },
  newProject: {
    title: "新規 Diwa スクリプト",
    close: "閉じる",
    nameLabel: "プロジェクト名",
    namePlaceholder: "例: 計算スクリプト、英雄ステータス",
    dialectLabel: "初期テンプレートの言語",
    cancel: "キャンセル",
    create: "作成",
    defaultName: "新しいスクリプト",
    includeModuleLabel: "マルチファイル用の補助モジュール (dogu.diwa) を一緒に作成する",
    entryFormatLabel: "エントリファイル形式",
    entryMainOption: "main.diwa (通常スクリプト)",
    entryAppOption: "app.diwa (Diwa App 形式)",
  },
  projectFiles: {
    title: "プロジェクトファイル",
    newFile: "新規ファイル",
    importIntoProject: "プロジェクトに .diwa を追加",
    fileNamePlaceholder: "例: buki.diwa",
    addBtn: "追加",
    cancelBtn: "キャンセル",
    mainTag: "main",
    setAsMain: "メイン実行ファイルに設定",
    insertImport: "メインにインポート文を追加",
    renameFile: "名前を変更",
    deleteFile: "ファイルを削除",
    runningFilePrefix: "実行:",
    importInsertedNotice: (filename, entryName) => `${entryName} に yomu "${filename}" を追加しました`,
    fileAddedNotice: (filename) => `${filename} を作成しました`,
    fileAddedToProjectNotice: (filename) => `${filename} をプロジェクトに追加しました`,
    tipPrefix: "読み込み例:",
    filesTab: "ファイル",
    assetsTab: "アセット",
    uploadAsset: "SVG / 画像をアップロード",
    presetsTitle: "内蔵スプライト",
    insertAssetUri: "asset: URI を挿入",
    deleteAsset: "アセットを削除",
    assetAddedNotice: (name) => `オフラインアセット ${name} を追加しました`,
    noAssetsHint: "アセットはまだありません。PNG/JPG/WebP/SVG (512 KB以下) または内蔵スプライトを追加してください。",
  },
  spec: {
    coreKeywordsTitle: "多言語キーワード一覧",
    behaviorCol: "動作",
    actionCol: "操作",
    insert: "挿入",
  },
  deploy: {
    subtitle: "出力形式を選択してコンパイル済みビルドをプレビューまたは保存します。",
    downloadRawWasm: (bytes) => `WASM バイナリを保存 (${bytes} B)`,
    exportBtn: "書き出し",
    downloadPrefix: "ダウンロード:",
    copyCli: "CLI をコピー",
    copied: "コピー済み",
    fixErrorsFirst: "; ビルドを生成するには構文または型エラーを先に修正してください。",
    htmlModeLabel: ".html 出力モード",
    consoleModeLabel: "コンソールモード",
    websiteModeLabel: "ウェブサイトモード",
    previewLiveTab: "ライブプレビュー",
    previewSourceTab: "HTML ソース",
    runWasmBtn: ".wasm を実行 (WASI)",
    wasmOutputLabel: "WASI 出力",
    downloadCompanionHeader: "diwa_rt.h を保存",
  },
  compileModal: {
    title: "ファイルをコンパイル",
    subtitle: "現在のスクリプトや複数の .diwa / .txt ファイルを完全オフラインでコンパイルします。",
    close: "閉じる",
    targetLabel: "出力形式",
    targets: {
      web: { label: "Web 実行ファイル", badge: ".html" },
      wasm: { label: "WebAssembly", badge: ".wasm" },
      windows: { label: "Windows x64", badge: ".asm" },
      macos: { label: "macOS ARM64", badge: ".s" },
      linux: { label: "Linux LLVM IR", badge: ".ll" },
      mobile: { label: "WASI / WAT", badge: ".wat" },
      bytecode: { label: "Diwa バイトコード", badge: ".diwac.json" },
      app: { label: "App パッケージ", badge: ".app.diwa" },
    },
    htmlModeLabel: ".html モード",
    consoleModeLabel: "コンソールモード",
    consoleModeDesc: "従来の Diwa スクリプト向けの端末画面出力。",
    websiteModeLabel: "ウェブサイトモード",
    websiteModeDesc: "kulay の実際の文字色反映、pindutan ボタン、pamagat・talata・larawan を出力。",
    previewLiveTab: "ライブプレビュー",
    previewSourceTab: "HTML ソース",
    currentFileSection: "現在のスクリプト",
    diskFilesSection: "PC の .diwa ファイルをコンパイル",
    chooseFiles: ".diwa ファイルを選択",
    dropPrompt: ".diwa または .txt ファイルをここにドロップしてオフラインコンパイル",
    unsupportedSkipped: (names) => `未対応のファイルをスキップしました: ${names}`,
    compiledStatus: (ops, ms, bytes) => `${ops} 命令 · ${ms} ms · ${bytes} B`,
    failedStatus: (count) => `${count} 件のエラー`,
    downloadBtn: "ダウンロード",
    downloadAllBtn: (count) => `すべて保存 (${count})`,
    previewBtn: "プレビュー",
    hidePreviewBtn: "閉じる",
    openInEditorBtn: "エディタで開く",
    removeBtn: "削除",
    clearListBtn: "一覧をクリア",
    emptyQueue: "ファイルはまだありません。上のボタンまたはドロップで .diwa ファイルを追加してください。",
    binaryPreviewNote: (filename, bytes) => `バイナリ .wasm モジュール (${filename}, ${bytes} バイト) — 下に WAT と 16 進ダンプを表示しています。`,
  },
  mobile: {
    codeTab: "コード",
    consoleTab: "コンソール",
    filesTab: "ファイル",
    actionsTitle: "プロジェクト操作",
    moreActions: "その他のプロジェクト操作",
    indentBtn: "字下げ",
    outdentBtn: "字上げ",
    outputView: "出力",
    inspectorView: "インスペクタ",
    tapToContinueKey: "タップして続行",
    closeSheet: "閉じる",
  },
  compatibility: {
    warningTitle: "ヘッドレスネイティブ出力の注意",
    warningBody: (targetLabel, recommendedLabel = "Web 実行ファイル (.html)") =>
      `${targetLabel} はブラウザ DOM を持たない純粋な計算・コンソール命令を出力します。完全な対話機能には ${recommendedLabel} をご利用ください。`,
    features: {
      canvas: "2D キャンバスとアニメーションループ",
      webUi: "対話ボタンと動的 UI ラベル",
      audio: "レトロ音声と効果音",
      input: "キーボード・ポインター入力",
    },
  },
  guro: {
    title: "先生モード",
    subtitle: "完全オフライン Diwa チューター＆コード解説",
    close: "先生モードを閉じる",
    tabAsk: "質問する",
    tabExplain: "コード解説",
    tabLessons: "ミニレッスン",
    askPlaceholder: "ループ、条件分岐、キャンバス、= と == の違いなどを質問...",
    askBtn: "質問",
    quickTopicsLabel: "よくある質問",
    insertSnippet: "スニペットを挿入",
    tryInEditor: "例を読み込む",
    applyFix: "自動修正を適用",
    jumpToLine: (line) => `${line}行目`,
    copySnippet: "コピー",
    copied: "コピー済み",
    variantsLabel: "対応方言キーワード",
    relatedLabel: "関連トピック",
    walkthroughTitle: "1行ずつ解説",
    emptyCodeHint: "コードを入力するか、上の例を読み込むと1行ずつの解説が表示されます。",
    checkStepBtn: "コードをチェック",
    loadStarterBtn: "例を読み込む",
    showHint: "ヒントを見る",
    hideHint: "ヒントを隠す",
    nextStep: "次へ",
    prevStep: "戻る",
    stepPassed: "合格",
    lessonLabel: "レッスン",
    stepCounter: (curr, total) => `ステップ ${curr} / ${total}`,
  },
};

const ID_COPY: AppCopy = {
  header: {
    settings: "Pengaturan",
    compileFile: "Kompilasi File",
    compileAndRun: "Kompilasi & Jalankan",
  },
  toolbar: {
    selectProjectLabel: "Pilih Proyek atau Contoh",
    myProjects: "Proyek Saya",
    builtinExamples: "Contoh Bawaan",
    newProject: "Proyek Baru",
    save: "Simpan",
    saved: "Tersimpan",
    importDiwa: "Impor .diwa",
    exportDiwa: "Ekspor .diwa",
    deleteProject: "Hapus Proyek",
    inspector: "Inspektor",
    projectFiles: "File",
    consoleMode: "Konsol",
    codeOnlyMode: "Kode Saja",
    shareLink: "Bagikan",
    shareCopied: "Tautan Disalin",
    questsBtn: "Misi",
    guroBtn: "Mode Tutor",
  },
  fileTransfer: {
    unsupportedType: "Pilih file sumber .diwa atau .txt.",
    importedPrefix: "Diimpor:",
    readError: "Gagal membaca file yang dipilih.",
    downloadedPrefix: "Diunduh:",
    dropHint: "Letakkan file .diwa untuk dibuka di workspace",
  },
  editor: {
    compiledReady: "Siap Dijalankan",
    syntaxError: "Galat Sintaks",
    syntaxErrorsPlural: "Galat Sintaks",
    typeError: "Galat Tipe",
    typeErrorsPlural: "Galat Tipe",
    runtimeErrorAtLine: (line, file) =>
      file ? `Galat Runtime · ${file}:${line}` : `Galat Runtime · Baris ${line}`,
    steppingAtLine: (line) => `Langkah · Baris ${line}`,
    outputLabel: "Keluaran",
    clear: "Bersihkan",
    jumpToLine: (line, file) =>
      file ? `Ke ${file}:${line}` : `Ke Baris ${line}`,
    dismiss: "Tutup",
    autocompleteHeader: "Pelengkap Leksikal",
    autocompleteKeys: "Tab / Enter",
    findBtn: "Cari",
    undoBtn: "Urungkan",
    redoBtn: "Ulangi",
    formatBtn: "Rapikan",
    formattedNotice: "Dirapikan",
    commentBtn: "Komentar",
    findPlaceholder: "Cari...",
    replacePlaceholder: "Ganti...",
    matchCase: "Cocokkan huruf besar/kecil",
    prevMatch: "Kecocokan sebelumnya",
    nextMatch: "Kecocokan berikutnya",
    replace: "Ganti",
    replaceAll: "Ganti Semua",
    closeFind: "Tutup pencarian",
    quickFixBtn: "Perbaiki Cepat",
  },
  console: {
    title: "Terminal Konsol",
    executedIn: (ms) => `Selesai dalam ${ms} ms`,
    runScript: "Jalankan Skrip",
    step: "Langkah",
    continueRun: "Lanjutkan",
    stopStep: "Hentikan",
    copyOutput: "Salin",
    copiedOutput: "Disalin",
    saveLog: "Simpan Log",
    clear: "Bersihkan",
    steppingPausedLine: (line) => `Berhenti sebelum menjalankan Baris ${line}`,
    readyPrefix: "Siap. Panggil",
    readyOr: "atau",
    readySuffix: "lalu klik Jalankan Skrip (atau Ctrl+Enter).",
    defaultInputLabel: "Masukan:",
    inputPlaceholder: "Ketik jawaban lalu tekan Enter...",
    send: "Kirim",
    runtimeErrorLine: (line, file) =>
      file ? `Galat Runtime · ${file}:${line}` : `Galat Runtime · Baris ${line}`,
    variableStateAtFailure: "Nilai Variabel Saat Gagal",
    noVariablesAssigned: "Belum ada variabel yang ditetapkan sebelum baris ini.",
    waitingKeyBanner: "Tekan tombol apa saja...",
    waitingDelayLabel: (ms) => `Menunggu ${ms} ms...`,
    stopScript: "Hentikan",
    importSaveButton: "Pilih File Simpanan",
    cancelImport: "Batal",
    consoleTab: "Konsol",
    websiteTab: "Situs Web",
    websiteTitle: "Pratinjau Situs Web",
    websiteEmptyHint: "Mode Situs Web siap. Gunakan pamagat, talata, larawan, kulay, dan pindutan lalu jalankan.",
    websiteBrokenImage: "Hindi ma-load ang larawan:",
    protectedBadge: "Terlindungi",
    openWebLink: "Buka tautan",
    canvasTitle: "Kanvas 2D",
    stageRunning: "Berjalan",
    stagePaused: "Dijeda",
    stagePauseBtn: "Jeda",
    stageResumeBtn: "Lanjutkan",
    stageStepFrameBtn: "1 Frame",
    stageResetBtn: "Atur Ulang",
    notificationsLabel: "Pengingat",
    dismissToast: "Tutup",
    runTests: "Jalankan Uji",
    testsPassed: (passed, total) => `${passed}/${total} pengujian lulus`,
    noTestsFound: "Tidak ada blok uji (subok / test) di file utama.",
    watchPlaceholder: "Ekspresi pantau (mis. score + 10)...",
    watchAddBtn: "Tambah",
    watchTitle: "Ekspresi Pantau",
  },
  inspector: {
    vmMemory: "Memori VM",
    emptyVariables: "Jalankan skrip untuk memeriksa variabel VM secara langsung.",
    bytesLabel: "byte",
    tabs: {
      x86_64: "Mesin x86-64",
      arm64: "Mesin ARM64",
      wasm32: "WebAssembly",
      llvm_ir: "LLVM IR",
      ssa: "SSA IR",
      ast: "AST",
      tokens: "Token Poliglot",
    },
    disassembly: "Disassembly",
    hexBytes: "Byte Mesin Hex",
    noTokens: "Belum ada token.",
    astUnavailable: "Perbaiki galat sintaks untuk melihat AST.",
    tokensUnit: "token",
    vmOpsUnit: "operasi VM",
  },
  settings: {
    title: "Pengaturan",
    close: "Tutup Pengaturan",
    navAriaLabel: "Bagian Pengaturan",
    tabs: {
      appearance: {
        label: "Bahasa & Tema",
        subtitle: "Bahasa antarmuka Diwa, tema warna, dan tata letak editor",
      },
      guro: {
        label: "Mode Tutor",
        subtitle: "Tutor Diwa 100% offline, penjelas error, dan pelajaran singkat",
      },
      guide: {
        label: "Panduan & Bantuan",
        subtitle: "Tutorial cepat, input interaktif, dan pintasan editor",
      },
      quests: {
        label: "Misi Terpandu",
        subtitle: "9 tantangan interaktif progresif yang diverifikasi langsung di VM",
      },
      libraries: {
        label: "Pustaka Perintah",
        subtitle: "Katalog lengkap semua kata kunci, tipe, dan fungsi bawaan",
      },
      spec: {
        label: "Spesifikasi Bahasa",
        subtitle: "Perbandingan kata kunci multibahasa dan contoh sintaks",
      },
      ir: {
        label: "Machine IR",
        subtitle: "Token, AST, SSA IR, LLVM IR, x86-64, ARM64, dan keluaran WASM",
      },
      deploy: {
        label: "Terapkan",
        subtitle: "Ekspor build mandiri untuk Web, Windows, macOS, Linux, dan WASM",
      },
    },
    languageSectionTitle: "Bahasa Antarmuka Diwa",
    languageSectionDesc:
      "Terjemahkan menu, bilah alat, pesan konsol, dan panel di seluruh Diwa. Editor kode tetap mendukung semua dialek pemrograman Diwa.",
    languageNote: "Pustaka Perintah serta Panduan & Bantuan memiliki pemilih bahasa penjelasan tersendiri.",
    themeSectionTitle: "Tema",
    themeSectionDesc:
      "Pilih palet warna yang diterapkan pada editor, konsol, dan panel kompilator.",
    themes: {
      obsidian: {
        name: "Obsidian Dark",
        subtitle: "Kanvas karbon gelap dengan aksen amber hangat.",
      },
      midnight: {
        name: "Midnight Slate",
        subtitle: "Permukaan slate sejuk dengan aksen biru langit.",
      },
      light: {
        name: "Daylight Light",
        subtitle: "Ruang kerja terang kontras tinggi untuk siang hari.",
      },
    },
    workspaceSectionTitle: "Ruang Kerja & Editor",
    showInspectorTitle: "Tampilkan Kode Mesin & Memori VM di Ruang Kerja",
    showInspectorDesc:
      "Menampilkan perakitan langsung dan inspektor variabel di bawah Terminal Konsol.",
    shown: "Ditampilkan",
    hidden: "Disembunyikan",
    fontSizeTitle: "Ukuran Huruf Editor",
    fontSizeDesc: "Sesuaikan keterbacaan teks di editor kode poliglot.",
    fontCompact: "Ringkas (12px)",
    fontComfortable: "Nyaman (14px)",
    resetDefaults: "Pulihkan Bawaan",
  },
  newProject: {
    title: "Skrip Diwa Baru",
    close: "Tutup",
    nameLabel: "Nama Proyek",
    namePlaceholder: "mis. Halo Dunia, Inventaris",
    dialectLabel: "Dialek Bahasa Utama",
    cancel: "Batal",
    create: "Buat Skrip",
    defaultName: "Proyek Baru",
    includeModuleLabel: "Sertakan file modul awal (gamit.diwa) untuk impor multi-file",
    entryFormatLabel: "Format File Utama",
    entryMainOption: "main.diwa (Skrip Standar)",
    entryAppOption: "app.diwa (Format Aplikasi Diwa)",
  },
  projectFiles: {
    title: "File Proyek",
    newFile: "File Baru",
    importIntoProject: "Tambah .diwa ke Proyek",
    fileNamePlaceholder: "mis. senjata.diwa",
    addBtn: "Tambah",
    cancelBtn: "Batal",
    mainTag: "main",
    setAsMain: "Jadikan file utama (Main)",
    insertImport: "Sisipkan impor ke file utama",
    renameFile: "Ubah nama file",
    deleteFile: "Hapus file",
    runningFilePrefix: "Utama:",
    importInsertedNotice: (filename, entryName) => `Ditambahkan impor "${filename}" ke ${entryName}`,
    fileAddedNotice: (filename) => `${filename} dibuat`,
    fileAddedToProjectNotice: (filename) => `${filename} ditambahkan ke proyek`,
    tipPrefix: "Impor dalam proyek:",
    filesTab: "File",
    assetsTab: "Aset",
    uploadAsset: "Unggah SVG / Gambar",
    presetsTitle: "Preset Sprite Bawaan",
    insertAssetUri: "Sisipkan URI asset:",
    deleteAsset: "Hapus aset",
    assetAddedNotice: (name) => `Aset offline ${name} ditambahkan`,
    noAssetsHint: "Belum ada aset offline. Unggah PNG/JPG/WebP/SVG (<= 512 KB) atau pilih preset di bawah.",
  },
  spec: {
    coreKeywordsTitle: "Kata Kunci Inti Multibahasa",
    behaviorCol: "Perilaku",
    actionCol: "Tindakan",
    insert: "Sisipkan",
  },
  deploy: {
    subtitle: "Pilih platform target untuk pratinjau atau ekspor program terkompilasi.",
    downloadRawWasm: (bytes) => `Unduh .wasm (${bytes} B)`,
    exportBtn: "Ekspor",
    downloadPrefix: "Unduh",
    copyCli: "Salin CLI",
    copied: "Disalin",
    fixErrorsFirst: "; Perbaiki galat sintaks atau tipe terlebih dahulu untuk membuat build.",
    htmlModeLabel: "Mode Output .html",
    consoleModeLabel: "Mode Konsol",
    websiteModeLabel: "Mode Situs Web",
    previewLiveTab: "Pratinjau Langsung",
    previewSourceTab: "Sumber HTML",
    runWasmBtn: "Jalankan .wasm (WASI)",
    wasmOutputLabel: "Keluaran WASI",
    downloadCompanionHeader: "Unduh diwa_rt.h",
  },
  compileModal: {
    title: "Kompilasi File",
    subtitle: "Kompilasi skrip saat ini atau beberapa file .diwa / .txt secara 100% offline.",
    close: "Tutup",
    targetLabel: "Target Keluaran",
    targets: {
      web: { label: "Web Mandiri", badge: ".html" },
      wasm: { label: "WebAssembly", badge: ".wasm" },
      windows: { label: "Windows x64", badge: ".asm" },
      macos: { label: "macOS ARM64", badge: ".s" },
      linux: { label: "Linux LLVM IR", badge: ".ll" },
      mobile: { label: "WASI / WAT", badge: ".wat" },
      bytecode: { label: "Bytecode Diwa", badge: ".diwac.json" },
      app: { label: "Paket Aplikasi", badge: ".app.diwa" },
    },
    htmlModeLabel: "Mode .html",
    consoleModeLabel: "Mode Konsol",
    consoleModeDesc: "Layar terminal klasik untuk skrip Diwa tradisional.",
    websiteModeLabel: "Mode Situs Web",
    websiteModeDesc: "Warna CSS asli untuk kulay, tombol pindutan, pamagat, talata & larawan.",
    previewLiveTab: "Pratinjau Langsung",
    previewSourceTab: "Sumber HTML",
    currentFileSection: "Skrip Editor Saat Ini",
    diskFilesSection: "Kompilasi File .diwa dari Disk",
    chooseFiles: "Pilih File .diwa",
    dropPrompt: "Letakkan file .diwa atau .txt di sini untuk kompilasi offline",
    unsupportedSkipped: (names) => `File tidak didukung dilewati: ${names}`,
    compiledStatus: (ops, ms, bytes) => `${ops} op · ${ms} ms · ${bytes} B`,
    failedStatus: (count) => `${count} galat`,
    downloadBtn: "Unduh",
    downloadAllBtn: (count) => `Unduh Semua (${count})`,
    previewBtn: "Pratinjau",
    hidePreviewBtn: "Tutup Pratinjau",
    openInEditorBtn: "Buka di Editor",
    removeBtn: "Hapus",
    clearListBtn: "Bersihkan Daftar",
    emptyQueue: "Belum ada file .diwa di antrean. Pilih atau letakkan file di atas untuk dikompilasi.",
    binaryPreviewNote: (filename, bytes) => `Modul biner .wasm (${filename}, ${bytes} byte) — WAT & hex ditampilkan di bawah.`,
  },
  mobile: {
    codeTab: "Kode",
    consoleTab: "Konsol",
    filesTab: "File",
    actionsTitle: "Aksi Proyek",
    moreActions: "Aksi proyek lainnya",
    indentBtn: "Indentasi",
    outdentBtn: "Kurangi Indent",
    outputView: "Keluaran",
    inspectorView: "Inspektor",
    tapToContinueKey: "Ketuk untuk Lanjut",
    closeSheet: "Tutup",
  },
  compatibility: {
    warningTitle: "Peringatan target native tanpa DOM",
    warningBody: (targetLabel, recommendedLabel = "Web Mandiri (.html)") =>
      `${targetLabel} hanya mengompilasi instruksi konsol/matematika tanpa DOM browser. Untuk dukungan interaktif penuh, ekspor ${recommendedLabel}.`,
    features: {
      canvas: "Kanvas 2D & loop animasi",
      webUi: "Tombol interaktif & label UI langsung",
      audio: "Audio retro & efek suara",
      input: "Input keyboard & pointer langsung",
    },
  },
  guro: {
    title: "Mode Tutor",
    subtitle: "Tutor Diwa 100% offline & penjelas kode",
    close: "Tutup Mode Tutor",
    tabAsk: "Tanya Tutor",
    tabExplain: "Jelaskan Kode",
    tabLessons: "Pelajaran Mini",
    askPlaceholder: "Tanya tentang loop, jika/kung, kanvas, = vs ==...",
    askBtn: "Tanya",
    quickTopicsLabel: "Pertanyaan Cepat",
    insertSnippet: "Sisipkan Potongan",
    tryInEditor: "Muat Contoh",
    applyFix: "Terapkan Perbaikan",
    jumpToLine: (line) => `Baris ${line}`,
    copySnippet: "Salin",
    copied: "Disalin",
    variantsLabel: "Dialek yang Didukung",
    relatedLabel: "Topik Terkait",
    walkthroughTitle: "Penjelasan Baris demi Baris",
    emptyCodeHint: "Mulai ketik kode Diwa atau muat contoh untuk melihat penjelasan baris demi baris.",
    checkStepBtn: "Periksa Kode Saya",
    loadStarterBtn: "Muat Contoh",
    showHint: "Lihat Petunjuk",
    hideHint: "Sembunyikan Petunjuk",
    nextStep: "Lanjut",
    prevStep: "Kembali",
    stepPassed: "Lulus",
    lessonLabel: "Pelajaran",
    stepCounter: (curr, total) => `Langkah ${curr} dari ${total}`,
  },
};

export const APP_COPY_BY_LANG: Record<AppLanguage, AppCopy> = {
  en: EN_COPY,
  tl: TL_COPY,
  es: ES_COPY,
  ja: JA_COPY,
  id: ID_COPY,
};

export function getAppCopy(lang: AppLanguage): AppCopy {
  return APP_COPY_BY_LANG[lang] ?? EN_COPY;
}

export function localizeRuntimeError(
  err: DiwaRuntimeError,
  lang: AppLanguage
): { message: string; hint: string } {
  if (lang === "en") {
    return { message: err.message, hint: err.hint };
  }

  const messages: Record<AppLanguage, Record<DiwaRuntimeError["kind"], { msg: string; hint: string }>> = {
    en: {
      division_by_zero: { msg: err.message, hint: err.hint },
      modulo_by_zero: { msg: err.message, hint: err.hint },
      index_out_of_bounds: { msg: err.message, hint: err.hint },
      missing_key: { msg: err.message, hint: err.hint },
      invalid_index_target: { msg: err.message, hint: err.hint },
      invalid_number_conversion: { msg: err.message, hint: err.hint },
      stack_overflow: { msg: err.message, hint: err.hint },
      infinite_loop: { msg: err.message, hint: err.hint },
      custom_error: { msg: err.message, hint: err.hint },
      assertion_failed: { msg: err.message, hint: err.hint },
    },
    tl: {
      division_by_zero: {
        msg: `Paghahati sa zero (${err.message}).`,
        hint: "Siguraduhing hindi zero ang panghati gamit ang kung / if bago mag-divide.",
      },
      modulo_by_zero: {
        msg: `Modulo sa zero (${err.message}).`,
        hint: "Tiyaking hindi zero ang panghati bago gamitin ang %.",
      },
      index_out_of_bounds: {
        msg: `Lampas sa hangganan ang index (${err.message}).`,
        hint: "Gumamit ng index sa loob ng haba ng listahan o teksto (0 hanggang haba - 1).",
      },
      missing_key: {
        msg: `Walang katumbas na susi sa talaan (${err.message}).`,
        hint: "Magtalaga muna ng susi sa talaan o suriin gamit ang laman / contains.",
      },
      invalid_index_target: {
        msg: `Hindi maaaring i-index ang ganitong uri ng halaga (${err.message}).`,
        hint: "Siguraduhing listahan, teksto, o talaan ang ina-access.",
      },
      invalid_number_conversion: {
        msg: `Hindi magawang numero ang halaga (${err.message}).`,
        hint: 'Gumamit ng wastong tekstong numero tulad ng "42", o gumamit ng subukan / saluhin.',
      },
      stack_overflow: {
        msg: `Sumobra ang lalim ng pagtawag sa function (${err.message}).`,
        hint: "Suriin ang kondisyon sa paghinto (base case) ng iyong recursive function.",
      },
      infinite_loop: {
        msg: "Huminto ang pagtakbo: lumampas sa 30,000 na operasyon ang loop.",
        hint: "Baguhin ang kondisyon ng loop o magdagdag ng hinto / break upang matapos ito.",
      },
      custom_error: {
        msg: `Ibinatong error: ${err.message}`,
        hint: "Saluhin ito gamit ang subukan / saluhin o itama ang kondisyong naghagis ng error.",
      },
      assertion_failed: {
        msg: `Nabigong patunayan / assert (${err.message}).`,
        hint: "Tiyaking totoo ang kondisyon bago tumuloy, o saluhin ang error gamit ang subukan / saluhin.",
      },
    },
    es: {
      division_by_zero: {
        msg: `División entre cero (${err.message}).`,
        hint: "Verifica que el divisor no sea cero con una condición si / if.",
      },
      modulo_by_zero: {
        msg: `Módulo entre cero (${err.message}).`,
        hint: "Asegúrate de que el divisor derecho no sea cero antes de usar %.",
      },
      index_out_of_bounds: {
        msg: `Índice fuera de rango (${err.message}).`,
        hint: "Usa un índice válido dentro de la longitud de la lista o texto.",
      },
      missing_key: {
        msg: `Falta la clave en el mapa (${err.message}).`,
        hint: "Asigna la clave antes de leerla o compruébala con contains / contiene.",
      },
      invalid_index_target: {
        msg: `No se puede indexar este tipo de valor (${err.message}).`,
        hint: "Asegúrate de que la variable sea una lista, texto o mapa.",
      },
      invalid_number_conversion: {
        msg: `No se pudo convertir a número (${err.message}).`,
        hint: 'Usa texto numérico válido como "42", o envuélvelo en intentar / capturar.',
      },
      stack_overflow: {
        msg: `Se superó el límite de llamadas recursivas (${err.message}).`,
        hint: "Revisa la condición de salida en tu función recursiva.",
      },
      infinite_loop: {
        msg: "Ejecución detenida: el bucle superó las 30,000 operaciones.",
        hint: "Actualiza la condición del bucle o agrega romper / break para finalizar.",
      },
      custom_error: {
        msg: `Error lanzado: ${err.message}`,
        hint: "Captúralo con intentar / capturar o revisa la condición que lanzó el error.",
      },
      assertion_failed: {
        msg: `Aserción fallida (${err.message}).`,
        hint: "Verifica que la condición sea verdadera o envuelve la comprobación en intentar / capturar.",
      },
    },
    ja: {
      division_by_zero: {
        msg: `ゼロ除算エラーが発生しました (${err.message})。`,
        hint: "除算の前に moshi / if で割る数が 0 でないことを確認してください。",
      },
      modulo_by_zero: {
        msg: `ゼロによる剰余エラーが発生しました (${err.message})。`,
        hint: "% を使う前に右辺が 0 でないことを確認してください。",
      },
      index_out_of_bounds: {
        msg: `インデックスが範囲外です (${err.message})。`,
        hint: "リストや文字列の長さ（0 〜 長さ - 1）の範囲内のインデックスを指定してください。",
      },
      missing_key: {
        msg: `辞書にキーが見つかりません (${err.message})。`,
        hint: "読み取る前にキーを設定するか、fukumu / contains で存在を確認してください。",
      },
      invalid_index_target: {
        msg: `この値にはインデックス指定を使用できません (${err.message})。`,
        hint: "対象の変数がリスト・文字列・辞書であることを確認してください。",
      },
      invalid_number_conversion: {
        msg: `数値へ変換できませんでした (${err.message})。`,
        hint: '"42" のような数字の文字列を渡すか、subukan / saluhin でエラー処理を行ってください。',
      },
      stack_overflow: {
        msg: `関数呼び出しの深さが上限に達しました (${err.message})。`,
        hint: "再帰関数の終了条件を確認してください。",
      },
      infinite_loop: {
        msg: "実行を停止しました: ループが 30,000 命令を超えました。",
        hint: "ループ条件を更新するか、yamete / break を追加して終了できるようにしてください。",
      },
      custom_error: {
        msg: `送出されたエラー: ${err.message}`,
        hint: "subukan / saluhin で捕捉するか、エラーを送出する条件を確認してください。",
      },
      assertion_failed: {
        msg: `アサーションに失敗しました (${err.message})。`,
        hint: "条件が真であることを確認するか、subukan / saluhin で検証を囲んでください。",
      },
    },
    id: {
      division_by_zero: {
        msg: `Pembagian dengan nol (${err.message}).`,
        hint: "Pastikan pembagi tidak nol menggunakan kondisi jika / if sebelum membagi.",
      },
      modulo_by_zero: {
        msg: `Modulo dengan nol (${err.message}).`,
        hint: "Pastikan nilai pembagi tidak nol sebelum memakai operator %.",
      },
      index_out_of_bounds: {
        msg: `Indeks di luar batas (${err.message}).`,
        hint: "Gunakan indeks yang valid sesuai panjang daftar atau teks.",
      },
      missing_key: {
        msg: `Kunci tidak ditemukan di kamus (${err.message}).`,
        hint: "Tetapkan kunci terlebih dahulu atau periksa dengan contains.",
      },
      invalid_index_target: {
        msg: `Tidak dapat mengindeks tipe nilai ini (${err.message}).`,
        hint: "Pastikan variabel berupa daftar, teks, atau kamus.",
      },
      invalid_number_conversion: {
        msg: `Gagal mengubah nilai menjadi angka (${err.message}).`,
        hint: 'Gunakan teks angka yang valid seperti "42", atau tangani dengan coba / tangkap.',
      },
      stack_overflow: {
        msg: `Batas kedalaman panggilan fungsi terlampaui (${err.message}).`,
        hint: "Periksa kondisi berhenti pada fungsi rekursif Anda.",
      },
      infinite_loop: {
        msg: "Eksekusi dihentikan: perulangan melebihi 30.000 operasi.",
        hint: "Perbarui kondisi perulangan atau tambahkan berhenti / break agar selesai.",
      },
      custom_error: {
        msg: `Galat dilempar: ${err.message}`,
        hint: "Tangkap dengan coba / tangkap atau periksa kondisi yang melempar galat.",
      },
      assertion_failed: {
        msg: `Asersi gagal (${err.message}).`,
        hint: "Pastikan kondisi bernilai benar atau tangani dengan blok coba / tangkap.",
      },
    },
  };

  const entry = messages[lang][err.kind];
  return { message: entry.msg, hint: entry.hint };
}
