import { compileDiwa } from "./index";
import { BUILTIN_ALIASES } from "./lexer";
import {
  serializeProjectAsAppDiwa,
  validateAndNormalizeAssetDataUrl,
  type DiwaProject,
  type DiwaProjectAsset,
} from "./projects";
import { DIWA_SHARED_PURE_JS } from "./generatedWebRuntime";
import {
  DIWA_HELP_TOPIC_ALIASES,
  DIWA_HELP_TOPICS_BY_LANG,
  DIWA_RUNTIME_VERSION,
  resolveDiwaHelpLang,
} from "./runtimeHelpers";
import type { BytecodeProgram, CompileError, CompileOptions, CompileResult } from "./types";

const EXPORTER_BUILTIN_ALIAS_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(BUILTIN_ALIASES).map(([word, entry]) => [word, entry.canonical])
);

export type WebHtmlMode = "console" | "website";

export interface WebHtmlOptions {
  webMode?: WebHtmlMode;
  appLanguage?: string;
  assets?: Record<string, string>;
}

export interface CompileTargetOptions extends CompileOptions {
  webMode?: WebHtmlMode;
  appLanguage?: string;
  projectName?: string;
  dialect?: DiwaProject["dialect"];
  entryFilename?: string;
  assets?: Record<string, string>;
}

export interface PlatformArtifact {
  id: "web" | "windows" | "macos" | "linux" | "mobile";
  name: string;
  archLabel: string;
  outputFormat: string;
  filename: string;
  mimeType: string;
  buildCommand: string;
  description: string;
  generateContent: (
    source: string,
    compiled: CompileResult,
    title?: string,
    options?: WebHtmlOptions
  ) => string;
}

export type CompileTargetId =
  | "web"
  | "wasm"
  | "windows"
  | "macos"
  | "linux"
  | "mobile"
  | "bytecode"
  | "app";

export interface CompileTargetSpec {
  id: CompileTargetId;
  extension: string;
  mimeType: string;
  isBinary: boolean;
  archLabel: string;
}

export const COMPILE_TARGET_SPECS: Record<CompileTargetId, CompileTargetSpec> = {
  web: {
    id: "web",
    extension: ".html",
    mimeType: "text/html;charset=utf-8",
    isBinary: false,
    archLabel: "HTML5 Console + Bytecode VM",
  },
  wasm: {
    id: "wasm",
    extension: ".wasm",
    mimeType: "application/wasm",
    isBinary: true,
    archLabel: "WebAssembly MVP Binary",
  },
  windows: {
    id: "windows",
    extension: ".asm",
    mimeType: "text/plain;charset=utf-8",
    isBinary: false,
    archLabel: "x86-64 Win64 NASM",
  },
  macos: {
    id: "macos",
    extension: ".s",
    mimeType: "text/plain;charset=utf-8",
    isBinary: false,
    archLabel: "ARM64 Mach-O AArch64",
  },
  linux: {
    id: "linux",
    extension: ".ll",
    mimeType: "text/plain;charset=utf-8",
    isBinary: false,
    archLabel: "LLVM IR / ELF",
  },
  mobile: {
    id: "mobile",
    extension: ".wat",
    mimeType: "text/plain;charset=utf-8",
    isBinary: false,
    archLabel: "WASI / WebAssembly Text",
  },
  bytecode: {
    id: "bytecode",
    extension: ".diwac.json",
    mimeType: "application/json;charset=utf-8",
    isBinary: false,
    archLabel: "Diwa Portable Bytecode",
  },
  app: {
    id: "app",
    extension: ".app.diwa",
    mimeType: "text/plain;charset=utf-8",
    isBinary: false,
    archLabel: "Diwa App Format Bundle (app.diwa)",
  },
};

export interface CompiledFileArtifact {
  sourceFilename: string;
  baseName: string;
  targetId: CompileTargetId;
  outputFilename: string;
  mimeType: string;
  isBinary: boolean;
  content: string | Uint8Array;
  previewText: string;
  sizeBytes: number;
  success: boolean;
  errors: CompileError[];
  detectedLanguages: string[];
  instructionCount: number;
  compileTimeMs: number;
  compiled: CompileResult;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const NAMED_DIWA_COLORS: Record<string, string> = {
  pula: "#F87171",
  red: "#F87171",
  rojo: "#F87171",
  aka: "#F87171",
  merah: "#F87171",
  berde: "#4ADE80",
  luntian: "#4ADE80",
  green: "#4ADE80",
  verde: "#4ADE80",
  midori: "#4ADE80",
  hijau: "#4ADE80",
  dilaw: "#FACC15",
  yellow: "#FACC15",
  amarillo: "#FACC15",
  kiiro: "#FACC15",
  kuning: "#FACC15",
  ginto: "#FBBF24",
  gold: "#FBBF24",
  oro: "#FBBF24",
  asul: "#60A5FA",
  bughaw: "#60A5FA",
  blue: "#60A5FA",
  azul: "#60A5FA",
  ao: "#60A5FA",
  biru: "#60A5FA",
  cyan: "#22D3EE",
  langit: "#22D3EE",
  celeste: "#22D3EE",
  mizu: "#22D3EE",
  sky: "#38BDF8",
  aqua: "#22D3EE",
  lila: "#C084FC",
  ube: "#C084FC",
  purple: "#C084FC",
  violet: "#A78BFA",
  morado: "#C084FC",
  murasaki: "#C084FC",
  ungu: "#C084FC",
  kahel: "#FB923C",
  orange: "#FB923C",
  naranja: "#FB923C",
  daidai: "#FB923C",
  jingga: "#FB923C",
  rosas: "#F472B6",
  pink: "#F472B6",
  rosa: "#F472B6",
  momo: "#F472B6",
  merah_muda: "#F472B6",
  abo: "#94A3B8",
  gray: "#94A3B8",
  grey: "#94A3B8",
  gris: "#94A3B8",
  haiiro: "#94A3B8",
  abu: "#94A3B8",
  puti: "#FFFFFF",
  white: "#FFFFFF",
  blanco: "#FFFFFF",
  shiro: "#FFFFFF",
  putih: "#FFFFFF",
  itim: "#111827",
  black: "#111827",
  negro: "#111827",
  kuro: "#111827",
  hitam: "#111827",
  kayumanggi: "#D97706",
  brown: "#D97706",
  cafe: "#D97706",
  chairo: "#D97706",
  coklat: "#D97706",
  lime: "#84CC16",
  teal: "#2DD4BF",
  indigo: "#818CF8",
  silver: "#CBD5E1",
  navy: "#1E3A8A",
  maroon: "#991B1B",
  olive: "#84CC16",
  coral: "#FB7185",
  crimson: "#EF4444",
  magenta: "#E879F9",
  turquoise: "#2DD4BF",
  beige: "#F5F5DC",
};

export function resolveDiwaCssColor(rawColor: string): string | null {
  const trimmed = String(rawColor ?? "").trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (NAMED_DIWA_COLORS[lower]) {
    return NAMED_DIWA_COLORS[lower];
  }
  if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^(rgb|rgba|hsl|hsla)\(\s*[0-9.%,\s/+-]+\)$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function sanitizeDiwaImageSrc(
  rawSrc: string
): { ok: true; src: string } | { ok: false; reasonTagalog: string } {
  const cleaned = String(rawSrc ?? "").trim();
  if (!cleaned) {
    return {
      ok: false,
      reasonTagalog: "Mali: walang laman ang link o file ng 'larawan'.",
    };
  }
  // Remove control characters before scheme inspection
  const compact = cleaned.replace(/[\u0000-\u001F\u007F\s]+/g, "");
  if (
    /^(javascript|vbscript):/i.test(compact) ||
    (/^data:/i.test(compact) && !/^data:image\//i.test(compact))
  ) {
    return {
      ok: false,
      reasonTagalog:
        "Mali: bawal ang ganyang link sa 'larawan'. Gumamit ng file path, https://, o data:image/.",
    };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(compact) && !/^(https?:|data:image\/)/i.test(compact)) {
    return {
      ok: false,
      reasonTagalog:
        "Mali: hindi suportadong link sa 'larawan'. Gumamit ng file path, https://, o data:image/.",
    };
  }
  return { ok: true, src: cleaned };
}

export function isWebsiteScript(compiled?: CompileResult | null): boolean {
  if (!compiled) return false;
  if (compiled.sceneMode === "website") return true;
  const insts = compiled.bytecode?.instructions ?? [];
  return insts.some(
    (inst) =>
      inst.op === "MAKE_BUTTON" ||
      (inst.op === "CALL_BUILTIN" &&
        (inst.name === "web_title" ||
          inst.name === "web_paragraph" ||
          inst.name === "web_image"))
  );
}

export type TargetCompatibilityFeature = "canvas" | "webUi" | "audio" | "input";

export interface TargetCompatibilityReport {
  compatible: boolean;
  features: TargetCompatibilityFeature[];
  recommendedTarget: CompileTargetId;
}

const HEADLESS_NATIVE_TARGETS = new Set<CompileTargetId>([
  "wasm",
  "windows",
  "macos",
  "linux",
  "mobile",
]);

const CANVAS_BUILTINS = new Set([
  "canvas_create",
  "canvas_clear",
  "draw_rect",
  "draw_circle",
  "draw_line",
  "draw_text",
  "draw_sprite",
  "animate_loop",
  "stop_animate",
  "draw_chart",
]);

const WEB_UI_BUILTINS = new Set([
  "web_title",
  "web_paragraph",
  "web_image",
  "ui_label",
  "set_text",
  "set_button",
  "open_web",
  "add_menu_item",
  "remove_menu_item",
  "notify",
]);

const AUDIO_BUILTINS = new Set(["play_sound", "play_music", "stop_music"]);

const INPUT_BUILTINS = new Set([
  "get_key",
  "pointer_state",
  "mouse_x",
  "mouse_y",
  "is_pointer_down",
  "is_key_down",
  "key_pressed",
]);

export function analyzeTargetCompatibility(
  compiled: CompileResult | null | undefined,
  targetId: CompileTargetId
): TargetCompatibilityReport {
  if (!compiled?.bytecode || !HEADLESS_NATIVE_TARGETS.has(targetId)) {
    return { compatible: true, features: [], recommendedTarget: "web" };
  }
  const found = new Set<TargetCompatibilityFeature>();
  for (const inst of compiled.bytecode.instructions) {
    if (inst.op === "MAKE_BUTTON") {
      found.add("webUi");
    } else if (inst.op === "CALL_BUILTIN") {
      if (CANVAS_BUILTINS.has(inst.name)) found.add("canvas");
      else if (WEB_UI_BUILTINS.has(inst.name)) found.add("webUi");
      else if (AUDIO_BUILTINS.has(inst.name)) found.add("audio");
      else if (INPUT_BUILTINS.has(inst.name)) found.add("input");
    }
  }
  const order: TargetCompatibilityFeature[] = ["canvas", "webUi", "audio", "input"];
  const features = order.filter((f) => found.has(f));
  return {
    compatible: features.length === 0,
    features,
    recommendedTarget: "web",
  };
}

export function deriveCompiledBaseName(filename: string): string {
  const leaf = filename.split(/[\\/]/).pop()?.trim() ?? "";
  const withoutExt = leaf.replace(/\.(app\.diwa|diwa|txt)$/i, "").trim();
  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "diwa-program";
}

export function deriveCompiledFilename(
  sourceFilename: string,
  targetId: CompileTargetId
): string {
  const base = deriveCompiledBaseName(sourceFilename);
  return `${base}${COMPILE_TARGET_SPECS[targetId].extension}`;
}

function buildSharedWebVfsJs(appLanguage?: string): string {
  const helpByLangJson = JSON.stringify(DIWA_HELP_TOPICS_BY_LANG);
  const helpAliasesJson = JSON.stringify(DIWA_HELP_TOPIC_ALIASES);
  const defaultHelpLang = JSON.stringify(resolveDiwaHelpLang(appLanguage));
  return `
    const HELP_TOPICS_BY_LANG = ${helpByLangJson};
    const HELP_ALIASES = ${helpAliasesJson};
    const SELECTED_HELP_LANG = ${defaultHelpLang};
    function resolveHelpLang(rawLang) {
      const cleaned = String(rawLang ?? "").trim().toLowerCase();
      if (!cleaned) return SELECTED_HELP_LANG;
      if (cleaned === "tl" || cleaned.startsWith("tl-") || cleaned.startsWith("tl_") || cleaned === "tagalog" || cleaned === "fil" || cleaned === "filipino") return "tl";
      return "en";
    }
    function formatHelp(rawTopic, rawLang) {
      const cleaned = String(rawTopic ?? "").trim().toLowerCase();
      let lang = resolveHelpLang(rawLang);
      if (!rawLang && (cleaned === "en" || cleaned === "english" || cleaned === "tl" || cleaned === "tagalog")) {
        lang = resolveHelpLang(cleaned);
        return HELP_TOPICS_BY_LANG[lang].default;
      }
      const topics = HELP_TOPICS_BY_LANG[lang] || HELP_TOPICS_BY_LANG.tl;
      if (!cleaned) return topics.default;
      const canonical = HELP_ALIASES[cleaned] || cleaned;
      if (topics[canonical]) return topics[canonical];
      if (lang === "en") {
        return 'No help guide found for "' + rawTopic + '". Try: help(), help("read"), help("open"), help("run_linux"), or help("else").';
      }
      return 'Walang gabay para sa "' + rawTopic + '". Subukan ang: tulong(), tulong("basahin"), tulong("buksan"), tulong("takbo_linux"), o tulong("kung_hindi").';
    }
    const vfs = {
      cwd: "/home/diwa",
      dirs: new Set(["/", "/bin", "/etc", "/home", "/home/diwa", "/tmp", "/usr"]),
      files: new Map([
        ["/etc/os-release", 'NAME="DiwaOS Linux"\\nVERSION="1.0 LTS"\\nID=diwa\\nPRETTY_NAME="DiwaOS 1.0 (Offline Sandbox)"'],
        ["/home/diwa/basahin_ako.txt", "Maligayang pagdating sa Diwa Linux Sandbox!"]
      ])
    };
    function resolveVfsPath(cwd, rawInput) {
      let raw = String(rawInput ?? "").trim();
      if (!raw || raw === ".") return cwd || "/home/diwa";
      if (raw === "~") return "/home/diwa";
      if (raw.startsWith("~/")) raw = "/home/diwa/" + raw.slice(2);
      const combined = raw.startsWith("/") ? raw : (cwd === "/" ? "" : cwd) + "/" + raw;
      const parts = [];
      for (const seg of combined.split("/")) {
        if (!seg || seg === ".") continue;
        if (seg === "..") parts.pop();
        else parts.push(seg);
      }
      return "/" + parts.join("/");
    }
    function ensureVfsParentDirs(filePath) {
      const parts = filePath.split("/").filter(Boolean);
      let cur = "";
      for (let idx = 0; idx < parts.length - 1; idx++) {
        cur += "/" + parts[idx];
        vfs.dirs.add(cur);
      }
    }
    function isLikelyFilePath(raw) {
      const t = String(raw ?? "").trim();
      if (!t) return false;
      if (/^(\\.{0,2}\\/|~\\/)/.test(t)) return true;
      if (/\\.(txt|diwa|json|md|csv|log|html|sh|conf|dat|ini|xml|yaml|yml)$/i.test(t)) return true;
      return !/\\s/.test(t) && /\\.[a-z0-9]{1,6}$/i.test(t);
    }
    function splitShellSegments(commandLine) {
      const segments = [];
      let cur = "", quote = null;
      for (let idx = 0; idx < commandLine.length; idx++) {
        const ch = commandLine[idx];
        if (quote) {
          if (ch === "\\\\" && idx + 1 < commandLine.length && quote === '"') { cur += ch + commandLine[++idx]; continue; }
          if (ch === quote) quote = null;
          cur += ch;
          continue;
        }
        if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
        if (ch === ";") { if (cur.trim()) segments.push(cur.trim()); cur = ""; continue; }
        if (ch === "&" && commandLine[idx + 1] === "&") { if (cur.trim()) segments.push(cur.trim()); cur = ""; idx++; continue; }
        cur += ch;
      }
      if (cur.trim()) segments.push(cur.trim());
      return segments;
    }
    function tokenizeShellArgs(segment) {
      const tokens = [];
      let cur = "", inToken = false, quote = null;
      for (let idx = 0; idx < segment.length; idx++) {
        const ch = segment[idx];
        if (quote) {
          if (ch === "\\\\" && idx + 1 < segment.length && quote === '"') { cur += segment[++idx]; inToken = true; continue; }
          if (ch === quote) { quote = null; inToken = true; continue; }
          cur += ch; inToken = true; continue;
        }
        if (ch === '"' || ch === "'") { quote = ch; inToken = true; continue; }
        if (/\\s/.test(ch)) { if (inToken) { tokens.push(cur); cur = ""; inToken = false; } continue; }
        if (ch === ">") {
          if (inToken) { tokens.push(cur); cur = ""; inToken = false; }
          if (segment[idx + 1] === ">") { tokens.push(">>"); idx++; } else tokens.push(">");
          continue;
        }
        cur += ch; inToken = true;
      }
      if (inToken) tokens.push(cur);
      let redirect = null;
      const cleanArgs = [];
      for (let idx = 0; idx < tokens.length; idx++) {
        if ((tokens[idx] === ">" || tokens[idx] === ">>") && idx + 1 < tokens.length) {
          redirect = { mode: tokens[idx] === ">>" ? "a" : "w", file: tokens[idx + 1] };
          idx++;
        } else {
          cleanArgs.push(tokens[idx]);
        }
      }
      return { args: cleanArgs, redirect };
    }
    function listDirChildren(dirPath) {
      const prefix = dirPath === "/" ? "/" : dirPath + "/";
      const seen = new Map();
      for (const d of vfs.dirs) {
        if (d === dirPath || !d.startsWith(prefix)) continue;
        const first = d.slice(prefix.length).split("/")[0];
        if (first && !seen.has(first)) seen.set(first, { name: first, isDir: true, size: 4096 });
      }
      for (const [f, content] of vfs.files.entries()) {
        if (!f.startsWith(prefix)) continue;
        const rest = f.slice(prefix.length);
        if (!rest.includes("/")) seen.set(rest, { name: rest, isDir: false, size: content.length });
        else {
          const first = rest.split("/")[0];
          if (first && !seen.has(first)) seen.set(first, { name: first, isDir: true, size: 4096 });
        }
      }
      return Array.from(seen.values()).sort((a, b) => a.name.localeCompare(b.name));
    }
    function runLinuxCmd(rawCmdLine, onClearFn) {
      const segments = splitShellSegments(String(rawCmdLine ?? ""));
      if (segments.length === 0) return "";
      const outputs = [];
      for (const seg of segments) {
        const parsed = tokenizeShellArgs(seg);
        const args = parsed.args, redirect = parsed.redirect;
        if (args.length === 0) continue;
        const cmd = args[0], rest = args.slice(1);
        let out = "";
        if (cmd === "pwd") out = vfs.cwd;
        else if (cmd === "cd") {
          const target = rest[0] || "~";
          const resolved = resolveVfsPath(vfs.cwd, target);
          if (vfs.dirs.has(resolved)) vfs.cwd = resolved;
          else out = "cd: walang ganyang folder: " + target;
        }
        else if (cmd === "ls") {
          let showLong = false, showAll = false, targetArg;
          for (const a of rest) {
            if (a.startsWith("-")) { if (a.includes("l")) showLong = true; if (a.includes("a")) showAll = true; }
            else targetArg = a;
          }
          const resolved = resolveVfsPath(vfs.cwd, targetArg || ".");
          if (vfs.files.has(resolved)) {
            const leaf = resolved.split("/").pop() || resolved, size = vfs.files.get(resolved).length;
            out = showLong ? "-rw-r--r-- 1 diwa diwa " + String(size).padStart(5, " ") + " " + leaf : leaf;
          } else if (vfs.dirs.has(resolved)) {
            const entries = listDirChildren(resolved).filter(e => showAll || !e.name.startsWith("."));
            out = showLong
              ? entries.map(e => (e.isDir ? "drwxr-xr-x" : "-rw-r--r--") + " 1 diwa diwa " + String(e.size).padStart(5, " ") + " " + e.name + (e.isDir ? "/" : "")).join("\\n")
              : entries.map(e => e.isDir ? e.name + "/" : e.name).join("  ");
          } else out = "ls: hindi mahanap ang '" + targetArg + "'";
        }
        else if (cmd === "mkdir") {
          const recursive = rest.includes("-p");
          for (const t of rest.filter(a => !a.startsWith("-"))) {
            const resolved = resolveVfsPath(vfs.cwd, t);
            if (recursive) ensureVfsParentDirs(resolved + "/_");
            const parent = resolved.slice(0, resolved.lastIndexOf("/")) || "/";
            if (vfs.dirs.has(parent) || recursive) vfs.dirs.add(resolved);
            else out += (out ? "\\n" : "") + "mkdir: hindi magawa ang '" + t + "' (walang parent folder)";
          }
        }
        else if (cmd === "touch") {
          for (const t of rest) {
            if (t.startsWith("-")) continue;
            const resolved = resolveVfsPath(vfs.cwd, t);
            ensureVfsParentDirs(resolved);
            if (!vfs.files.has(resolved)) vfs.files.set(resolved, "");
          }
        }
        else if (cmd === "cat") {
          out = rest.map(t => { const r = resolveVfsPath(vfs.cwd, t); return vfs.files.has(r) ? vfs.files.get(r) : "cat: " + t + ": walang ganyang file"; }).join("\\n");
        }
        else if (cmd === "echo") out = rest.join(" ");
        else if (cmd === "rm") {
          const rec = rest.some(a => a.startsWith("-") && a.includes("r"));
          for (const t of rest.filter(a => !a.startsWith("-"))) {
            const r = resolveVfsPath(vfs.cwd, t);
            if (vfs.files.has(r)) vfs.files.delete(r);
            else if (vfs.dirs.has(r)) {
              if (!rec || r === "/") out += (out ? "\\n" : "") + "rm: hindi mabura ang folder '" + t + "' nang walang -r";
              else {
                const pfx = r + "/";
                for (const k of Array.from(vfs.files.keys())) if (k.startsWith(pfx)) vfs.files.delete(k);
                for (const d of Array.from(vfs.dirs)) if (d === r || d.startsWith(pfx)) vfs.dirs.delete(d);
              }
            } else out += (out ? "\\n" : "") + "rm: walang ganyang file: " + t;
          }
        }
        else if (cmd === "cp" || cmd === "mv") {
          const ops = rest.filter(a => !a.startsWith("-"));
          if (ops.length < 2) out = cmd + ": kulang ang file na pinagmulan at patutunguhan";
          else {
            const src = resolveVfsPath(vfs.cwd, ops[0]);
            let dest = resolveVfsPath(vfs.cwd, ops[1]);
            if (!vfs.files.has(src)) out = cmd + ": walang ganyang file '" + ops[0] + "'";
            else {
              if (vfs.dirs.has(dest)) { const leaf = src.split("/").pop() || "file"; dest = (dest === "/" ? "" : dest) + "/" + leaf; }
              ensureVfsParentDirs(dest);
              vfs.files.set(dest, vfs.files.get(src));
              if (cmd === "mv") vfs.files.delete(src);
            }
          }
        }
        else if (cmd === "head" || cmd === "tail") {
          let count = 10, fileArg;
          for (let idx = 0; idx < rest.length; idx++) {
            if (rest[idx] === "-n" && idx + 1 < rest.length) count = Math.max(1, parseInt(rest[++idx], 10) || 10);
            else if (!rest[idx].startsWith("-")) fileArg = rest[idx];
          }
          if (!fileArg) out = cmd + ": maglagay ng pangalan ng file";
          else {
            const r = resolveVfsPath(vfs.cwd, fileArg);
            if (!vfs.files.has(r)) out = cmd + ": walang ganyang file: " + fileArg;
            else { const ls = vfs.files.get(r).split("\\n"); out = (cmd === "head" ? ls.slice(0, count) : ls.slice(-count)).join("\\n"); }
          }
        }
        else if (cmd === "wc") {
          const fileArg = rest.find(a => !a.startsWith("-"));
          if (!fileArg) out = "wc: maglagay ng pangalan ng file";
          else {
            const r = resolveVfsPath(vfs.cwd, fileArg);
            if (!vfs.files.has(r)) out = "wc: walang ganyang file: " + fileArg;
            else {
              const txt = vfs.files.get(r), lc = txt.length === 0 ? 0 : txt.split("\\n").length, wc = txt.trim() ? txt.trim().split(/\\s+/).length : 0, cc = txt.length;
              out = rest.includes("-l") ? String(lc) : rest.includes("-w") ? String(wc) : rest.includes("-c") ? String(cc) : (lc + " " + wc + " " + cc + " " + fileArg);
            }
          }
        }
        else if (cmd === "grep") {
          if (rest.length < 2) out = "grep: gamitin ang grep <salita> <file>";
          else {
            const pat = rest[0], r = resolveVfsPath(vfs.cwd, rest[1]);
            out = vfs.files.has(r) ? vfs.files.get(r).split("\\n").filter(l => l.includes(pat)).join("\\n") : "grep: walang ganyang file: " + rest[1];
          }
        }
        else if (cmd === "uname") out = rest.includes("-a") ? "Linux diwa-vm 6.1.0-diwa #1 SMP Offline x86_64/wasm32 GNU/Linux" : "Linux";
        else if (cmd === "whoami") out = "diwa";
        else if (cmd === "id") out = "uid=1000(diwa) gid=1000(diwa) groups=1000(diwa)";
        else if (cmd === "hostname") out = "diwa-sandbox";
        else if (cmd === "date") out = new Date().toISOString().replace("T", " ").slice(0, 19);
        else if (cmd === "env") out = "HOME=/home/diwa\\nUSER=diwa\\nSHELL=/bin/diwa-sh\\nLANG=tl_PH.UTF-8";
        else if (cmd === "which") out = rest[0] ? "/bin/" + rest[0] : "";
        else if (cmd === "clear") { if (onClearFn) onClearFn(); out = ""; }
        else if (cmd === "help") out = "Mga sinusuportahang Linux utos: pwd, cd, ls, mkdir, touch, cat, echo, rm, cp, mv, head, tail, wc, grep, uname, whoami, id, hostname, date, env, which, clear";
        else out = "[diwa-sh] hindi mahanap ang utos: " + cmd;
        if (redirect) {
          const tp = resolveVfsPath(vfs.cwd, redirect.file);
          ensureVfsParentDirs(tp);
          if (redirect.mode === "a") { const prev = vfs.files.get(tp) ?? ""; vfs.files.set(tp, prev ? prev + "\\n" + out : out); }
          else vfs.files.set(tp, out);
          out = "";
        }
        if (out.length > 0) outputs.push(out);
      }
      return outputs.join("\\n");
    }
    function vfsOpenFile(rawPath, rawMode) {
      const cleaned = String(rawPath ?? "").trim();
      const mode = String(rawMode || "rw").toLowerCase() || "rw";
      const resolved = cleaned ? resolveVfsPath(vfs.cwd, cleaned) : "";
      if (resolved) {
        if (mode.includes("w")) { ensureVfsParentDirs(resolved); vfs.files.set(resolved, ""); }
        else if (mode.includes("a")) { ensureVfsParentDirs(resolved); if (!vfs.files.has(resolved)) vfs.files.set(resolved, ""); }
      }
      return { __diwa_file: true, path: resolved, mode, content: resolved ? (vfs.files.get(resolved) ?? "") : "" };
    }
    function vfsWriteFile(target, data) {
      if (isDict(target) && typeof target.path === "string") {
        const resolved = target.path ? resolveVfsPath(vfs.cwd, target.path) : "";
        if (!resolved) return false;
        ensureVfsParentDirs(resolved);
        const mode = typeof target.mode === "string" ? target.mode.toLowerCase() : "rw";
        const nextContent = mode.includes("a") ? (vfs.files.get(resolved) ?? "") + data : data;
        vfs.files.set(resolved, nextContent);
        target.content = nextContent;
        return true;
      }
      const rawPath = fmt(target ?? "").trim();
      if (!rawPath) return false;
      const resolved = resolveVfsPath(vfs.cwd, rawPath);
      ensureVfsParentDirs(resolved);
      vfs.files.set(resolved, data);
      return true;
    }
    function makeDictFromArgs(args) {
      if (args.length === 0) return {};
      if (args.length === 1 && isDict(args[0])) return Object.assign({}, args[0]);
      const obj = {};
      for (let idx = 0; idx < args.length; idx += 2) {
        obj[fmt(args[idx])] = idx + 1 < args.length ? args[idx + 1] : null;
      }
      return obj;
    }
    const DIWA_VERSION = ${JSON.stringify(DIWA_RUNTIME_VERSION)};
    let protectedMode = false;
    const onlineCache = new Map();
    const menuItems = [];
    const wifiState = {
      connectedSsid: null,
      ipAddress: null,
      networks: [
        { ssid: "DiwaLab-5G", signal: 95, secured: true, password: "diwa2025" },
        { ssid: "Barangay-Free", signal: 82, secured: false },
        { ssid: "Diwa-Home-5G", signal: 91, secured: false },
        { ssid: "Opisina-Secure", signal: 68, secured: true, password: "opisina2026" }
      ]
    };
    function listWifi() {
      return wifiState.networks.map(n => {
        const c = wifiState.connectedSsid === n.ssid;
        return { ssid: n.ssid, signal: n.signal, secured: n.secured, connected: c, konektado: c };
      });
    }
    function connectWifi(ssidArg, pwArg) {
      const raw = String(ssidArg ?? "").trim();
      if (!raw || raw.toLowerCase() === "status") {
        const c = wifiState.connectedSsid !== null;
        const msg = wifiState.connectedSsid ? ("Konektado sa " + wifiState.connectedSsid + " (" + wifiState.ipAddress + ")") : "Walang aktibong koneksyon sa Wi-Fi.";
        return {
          connected: c,
          konektado: c,
          ssid: wifiState.connectedSsid || "",
          ip: wifiState.ipAddress || "",
          message: msg,
          mensahe: msg
        };
      }
      const lower = raw.toLowerCase();
      if (lower === "disconnect" || lower === "diskonekta" || lower === "off") {
        const prev = wifiState.connectedSsid;
        wifiState.connectedSsid = null;
        wifiState.ipAddress = null;
        const msg = prev ? ("Nadiskonekta mula sa " + prev + ".") : "Walang aktibong koneksyon.";
        return { connected: false, konektado: false, ssid: "", ip: "", message: msg, mensahe: msg };
      }
      const found = wifiState.networks.find(n => n.ssid.toLowerCase() === lower);
      if (!found) {
        const msg = "Hindi mahanap ang Wi-Fi network na '" + raw + "'.";
        return { connected: false, konektado: false, ssid: raw, ip: "", message: msg, mensahe: msg };
      }
      if (found.secured && String(pwArg ?? "") !== found.password) {
        const msg = "Maling password para sa '" + found.ssid + "'.";
        return { connected: false, konektado: false, ssid: found.ssid, ip: "", message: msg, mensahe: msg };
      }
      wifiState.connectedSsid = found.ssid;
      wifiState.ipAddress = "192.168.1." + (100 + Math.max(2, found.ssid.length));
      const msg = "Konektado na sa '" + found.ssid + "' (" + wifiState.ipAddress + ").";
      return { connected: true, konektado: true, ssid: found.ssid, ip: wifiState.ipAddress, signal: found.signal, message: msg, mensahe: msg };
    }
    function compareSemver(cur, target) {
      const p = v => String(v).trim().replace(/^v/i, "").split(".").map(s => { const m = s.match(/^\\d+/); return m ? parseInt(m[0], 10) : 0; });
      const a = p(cur), b = p(target), len = Math.max(a.length, b.length, 3);
      for (let idx = 0; idx < len; idx++) { const x = a[idx] || 0, y = b[idx] || 0; if (x > y) return 1; if (x < y) return -1; }
      return 0;
    }
    function versionCheck(args) {
      if (!args || args.length === 0) return DIWA_VERSION;
      const t = fmt(args[0]).trim();
      return t ? compareSemver(DIWA_VERSION, t) >= 0 : DIWA_VERSION;
    }
    function normWebUrl(parsed, trimmed) {
      if (parsed.pathname === "/" && !parsed.search && !parsed.hash && !trimmed.endsWith("/")) return parsed.origin;
      return parsed.toString();
    }
    function sanitizeWebUrl(raw) {
      const trimmed = String(raw ?? "").trim();
      if (!trimmed) return { safe: false, url: "", reason: "Walang laman ang URL." };
      if (/[\\x00-\\x1F\\x7F]/.test(trimmed)) return { safe: false, url: "", reason: "May bawal na character sa URL." };
      if (/^(javascript|vbscript|data):/i.test(trimmed)) return { safe: false, url: "", reason: "Pinagbabawal ang hindi ligtas na URL scheme." };
      if (/^https?:\\/\\//i.test(trimmed)) {
        try { const u = new URL(trimmed); if (u.protocol === "http:" || u.protocol === "https:") return { safe: true, url: normWebUrl(u, trimmed) }; } catch { return { safe: false, url: "", reason: "Hindi wastong web URL." }; }
      }
      if (trimmed.startsWith("#") || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) return { safe: true, url: trimmed };
      if (/^[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}(\\/.*)?$/.test(trimmed)) {
        try { return { safe: true, url: normWebUrl(new URL("https://" + trimmed), trimmed) }; } catch { return { safe: false, url: "", reason: "Hindi wastong web URL." }; }
      }
      return { safe: false, url: "", reason: "Gumamit ng https:// o http:// na URL." };
    }
    function resolveVirtualEndpoint(rawUrl) {
      const u = String(rawUrl ?? "").trim();
      if (u === "diwa://version" || u === "diwa://bersyon") return DIWA_VERSION;
      if (u === "diwa://ping") return "pong";
      if (u === "diwa://wifi") return JSON.stringify({ connected: wifiState.connectedSsid !== null, konektado: wifiState.connectedSsid !== null, ssid: wifiState.connectedSsid, ip: wifiState.ipAddress, networks: wifiState.networks.map(n => ({ ssid: n.ssid, signal: n.signal, secured: n.secured })) });
      if (u.startsWith("diwa://vfs/")) { const sub = u.slice(11); const rt = resolveVfsPath(vfs.cwd, sub); if (vfs.files.has(rt)) return vfs.files.get(rt); const at = resolveVfsPath(vfs.cwd, "/" + sub); return vfs.files.has(at) ? vfs.files.get(at) : null; }
      return null;
    }
    function utf8Encode(str) { return new TextEncoder().encode(str); }
    function utf8Decode(bytes) { return new TextDecoder("utf-8", { fatal: false }).decode(bytes); }
    const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    function uint8ToBase64(bytes) {
      let out = "";
      for (let idx = 0; idx < bytes.length; idx += 3) {
        const b0 = bytes[idx], h1 = idx + 1 < bytes.length, h2 = idx + 2 < bytes.length;
        const n = (b0 << 16) | ((h1 ? bytes[idx + 1] : 0) << 8) | (h2 ? bytes[idx + 2] : 0);
        out += B64_CHARS[(n >>> 18) & 63] + B64_CHARS[(n >>> 12) & 63] + (h1 ? B64_CHARS[(n >>> 6) & 63] : "=") + (h2 ? B64_CHARS[n & 63] : "=");
      }
      return out;
    }
    function base64ToUint8(rawB64) {
      const cleaned = String(rawB64 ?? "").replace(/[^A-Za-z0-9+/=]/g, ""), out = [];
      for (let idx = 0; idx < cleaned.length; idx += 4) {
        const c0 = B64_CHARS.indexOf(cleaned[idx] || "A"), c1 = B64_CHARS.indexOf(cleaned[idx + 1] || "A");
        const ch2 = cleaned[idx + 2], ch3 = cleaned[idx + 3];
        const c2 = (!ch2 || ch2 === "=") ? 0 : B64_CHARS.indexOf(ch2), c3 = (!ch3 || ch3 === "=") ? 0 : B64_CHARS.indexOf(ch3);
        if (c0 < 0 || c1 < 0) continue;
        const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
        out.push((n >>> 16) & 0xff);
        if (ch2 && ch2 !== "=" && c2 >= 0) out.push((n >>> 8) & 0xff);
        if (ch3 && ch3 !== "=" && c3 >= 0) out.push(n & 0xff);
      }
      return new Uint8Array(out);
    }
    const SHA_K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    function sha256Bytes(data) {
      const bitLen = data.length * 8, padLen = ((data.length + 9 + 63) >> 6) << 6, buf = new Uint8Array(padLen);
      buf.set(data); buf[data.length] = 0x80;
      const view = new DataView(buf.buffer);
      view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false); view.setUint32(padLen - 4, bitLen >>> 0, false);
      let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
      const w = new Uint32Array(64), rotr = (x, n) => (x >>> n) | (x << (32 - n));
      for (let off = 0; off < padLen; off += 64) {
        for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
        for (let i = 16; i < 64; i++) {
          const s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15]>>>3), s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2]>>>10);
          w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0;
        }
        let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
        for (let i = 0; i < 64; i++) {
          const S1 = rotr(e,6)^rotr(e,11)^rotr(e,25), ch = (e&f)^(~e&g), t1 = (h+S1+ch+SHA_K[i]+w[i])>>>0;
          const S0 = rotr(a,2)^rotr(a,13)^rotr(a,22), maj = (a&b)^(a&c)^(b&c), t2 = (S0+maj)>>>0;
          h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
        }
        h0=(h0+a)>>>0;h1=(h1+b)>>>0;h2=(h2+c)>>>0;h3=(h3+d)>>>0;h4=(h4+e)>>>0;h5=(h5+f)>>>0;h6=(h6+g)>>>0;h7=(h7+h)>>>0;
      }
      const res = new Uint8Array(32), dv = new DataView(res.buffer);
      dv.setUint32(0,h0,false);dv.setUint32(4,h1,false);dv.setUint32(8,h2,false);dv.setUint32(12,h3,false);
      dv.setUint32(16,h4,false);dv.setUint32(20,h5,false);dv.setUint32(24,h6,false);dv.setUint32(28,h7,false);
      return res;
    }
    function sha256Hex(s) { return Array.from(sha256Bytes(utf8Encode(s))).map(b => b.toString(16).padStart(2,"0")).join(""); }
    function maskSensitiveText(raw) {
      const s = String(raw ?? "");
      if (s.length <= 2) return "*".repeat(s.length);
      if (s.length <= 4) return s[0] + "*".repeat(s.length - 1);
      return s.slice(0,2) + "*".repeat(s.length - 4) + s.slice(-2);
    }
    function sanitizeTextValue(raw) {
      return String(raw ?? "").replace(/<script[\\s\\S]*?>[\\s\\S]*?<\\/script>/gi,"").replace(/<style[\\s\\S]*?>[\\s\\S]*?<\\/style>/gi,"").replace(/<[^>]+>/g,"").replace(/on[a-z]+\\s*=/gi,"").replace(/(javascript|vbscript):/gi,"");
    }
    function deriveKeystream(key, len) {
      const out = new Uint8Array(len); let blk = sha256Bytes(utf8Encode("diwa-key:" + key)), off = 0, cnt = 0;
      while (off < len) {
        const nxt = new Uint8Array(blk.length + 4); nxt.set(blk);
        nxt[blk.length]=cnt&255; nxt[blk.length+1]=(cnt>>8)&255; nxt[blk.length+2]=(cnt>>16)&255; nxt[blk.length+3]=(cnt>>24)&255;
        blk = sha256Bytes(nxt); const take = Math.min(blk.length, len - off); out.set(blk.subarray(0, take), off); off += take; cnt++;
      }
      return out;
    }
    function protectWithKey(plainText, key) {
      const p = utf8Encode(String(plainText ?? "")), ks = deriveKeystream(String(key ?? ""), p.length), c = new Uint8Array(p.length);
      for (let i = 0; i < p.length; i++) c[i] = p[i] ^ ks[i];
      return "diwa-prot:" + uint8ToBase64(c);
    }
    function unprotectWithKey(tok, key) {
      const raw = String(tok ?? ""); if (!raw.startsWith("diwa-prot:")) return raw;
      const c = base64ToUint8(raw.slice(10)), ks = deriveKeystream(String(key ?? ""), c.length), p = new Uint8Array(c.length);
      for (let i = 0; i < c.length; i++) p[i] = c[i] ^ ks[i];
      return utf8Decode(p);
    }
    const PROT_MODES = new Set(["hash","sha256","mask","takpan","sanitize","linis","encrypt","protect","protektahan","decrypt","unprotect","buksan"]);
    function execProtect(args) {
      if (!args || args.length === 0) { protectedMode = true; return true; }
      const inp = fmt(args[0] ?? "");
      if (args.length === 1) return sha256Hex(inp);
      const a1 = fmt(args[1] ?? "").trim(), l1 = a1.toLowerCase();
      if (args.length === 2) {
        if (l1 === "hash" || l1 === "sha256") return sha256Hex(inp);
        if (l1 === "mask" || l1 === "takpan") return maskSensitiveText(inp);
        if (l1 === "sanitize" || l1 === "linis") return sanitizeTextValue(inp);
        if (inp.startsWith("diwa-prot:")) return unprotectWithKey(inp, a1);
        return protectWithKey(inp, a1);
      }
      const a2 = fmt(args[2] ?? "").trim(), l2 = a2.toLowerCase();
      let op = l2, key = a1;
      if (PROT_MODES.has(l1) && !PROT_MODES.has(l2)) { op = l1; key = a2; }
      if (op === "hash" || op === "sha256") return sha256Hex(inp);
      if (op === "mask" || op === "takpan") return maskSensitiveText(inp);
      if (op === "sanitize" || op === "linis") return sanitizeTextValue(inp);
      if (op === "decrypt" || op === "unprotect" || op === "buksan") return unprotectWithKey(inp, key);
      return protectWithKey(inp, key);
    }
    function buildHuff(lengths) {
      const counts = new Int32Array(16), offsets = new Int32Array(16);
      for (let i = 0; i < lengths.length; i++) if (lengths[i] > 0) counts[lengths[i]]++;
      let left = 0; for (let b = 1; b <= 15; b++) { offsets[b] = left; left += counts[b]; }
      const symbols = new Int32Array(lengths.length);
      for (let sym = 0; sym < lengths.length; sym++) if (lengths[sym] !== 0) symbols[offsets[lengths[sym]]++] = sym;
      return { counts, symbols };
    }
    const F_LIT = (() => { const a = new Array(288); for (let i=0;i<=143;i++) a[i]=8; for (let i=144;i<=255;i++) a[i]=9; for (let i=256;i<=279;i++) a[i]=7; for (let i=280;i<=287;i++) a[i]=8; return buildHuff(a); })();
    const F_DIST = buildHuff(new Array(32).fill(5));
    const L_BASE = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
    const L_EXT = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    const D_BASE = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
    const D_EXT = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    const CL_ORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
    function inflateRaw(src) {
      let bp = 0, bb = 0, bc = 0; const out = [];
      const need = n => { while (bc < n) { bb |= (src[bp++] || 0) << bc; bc += 8; } const v = bb & ((1<<n)-1); bb >>>= n; bc -= n; return v; };
      const dec = tbl => { let code=0,first=0,idx=0; for (let l=1;l<=15;l++) { code|=need(1); const cnt=tbl.counts[l]; if (code-cnt<first) return tbl.symbols[idx+(code-first)]; idx+=cnt; first+=cnt; first<<=1; code<<=1; } throw new Error("Inflate error"); };
      let bf = 0;
      do {
        bf = need(1); const bt = need(2);
        if (bt === 0) { bb=0; bc=0; const ln = src[bp] | (src[bp+1]<<8); bp += 4; for (let k=0;k<ln;k++) out.push(src[bp++]||0); }
        else {
          let lt = F_LIT, dt = F_DIST;
          if (bt === 2) {
            const hl=need(5)+257, hd=need(5)+1, hc=need(4)+4, cl=new Array(19).fill(0);
            for (let i=0;i<hc;i++) cl[CL_ORD[i]]=need(3);
            const ct=buildHuff(cl), al=new Array(hl+hd).fill(0); let idx=0;
            while (idx<hl+hd) {
              const s=dec(ct);
              if (s<16) al[idx++]=s;
              else { let r=0,v=0; if (s===16) { v=idx>0?al[idx-1]:0; r=need(2)+3; } else if (s===17) r=need(3)+3; else r=need(7)+11; while (r-->0 && idx<hl+hd) al[idx++]=v; }
            }
            lt = buildHuff(al.slice(0,hl)); dt = buildHuff(al.slice(hl));
          }
          while (true) {
            const s = dec(lt);
            if (s < 256) out.push(s);
            else if (s === 256) break;
            else { const li=s-257, ln=L_BASE[li]+(L_EXT[li]?need(L_EXT[li]):0), ds=dec(dt), dist=D_BASE[ds]+(D_EXT[ds]?need(D_EXT[ds]):0); for (let k=0;k<ln;k++) out.push(out[out.length-dist]||0); }
          }
        }
      } while (bf === 0);
      return new Uint8Array(out);
    }
    function unzipToVfs(archiveArg, destArg) {
      const isInline = archiveArg.startsWith("base64:") || /^data:[^;]+;base64,/i.test(archiveArg) || archiveArg.startsWith("PK\\u0003\\u0004") || archiveArg.startsWith("PK\\u0005\\u0006");
      const raw = isInline ? archiveArg : vfs.files.get(resolveVfsPath(vfs.cwd, archiveArg));
      if (raw === undefined) return [];
      let bytes;
      if (raw.startsWith("base64:")) bytes = base64ToUint8(raw.slice(7));
      else if (/^data:[^;]+;base64,/i.test(raw)) bytes = base64ToUint8(raw.slice(raw.indexOf(";base64,") + 8));
      else if (raw.startsWith("PK\\u0003\\u0004") || raw.startsWith("PK\\u0005\\u0006")) { bytes = new Uint8Array(raw.length); for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i)&255; }
      else bytes = base64ToUint8(raw);
      if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) return [];
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const td = String(destArg ?? "").trim();
      const destBase = td ? resolveVfsPath(vfs.cwd, td) : vfs.cwd;
      const isAbs = td.startsWith("/"), relPre = td.replace(/^\\.\\//, "").replace(/\\/+$/, "");
      vfs.dirs.add(destBase);
      const extracted = [];
      const cleanName = rn => { const pts = String(rn||"").replace(/\\\\/g,"/").split("/").filter(s => s && s !== "." && s !== ".."); return pts.length ? pts.join("/") : null; };
      let eocd = -1;
      for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
        if (bytes[i]===0x50 && bytes[i+1]===0x4b && bytes[i+2]===0x05 && bytes[i+3]===0x06) { eocd = i; break; }
      }
      if (eocd !== -1) {
        const cnt = dv.getUint16(eocd + 10, true); let cdo = dv.getUint32(eocd + 16, true);
        for (let k = 0; k < cnt && cdo + 46 <= bytes.length; k++) {
          if (dv.getUint32(cdo, true) !== 0x02014b50) break;
          const m = dv.getUint16(cdo + 10, true), cs = dv.getUint32(cdo + 20, true), nl = dv.getUint16(cdo + 28, true), el = dv.getUint16(cdo + 30, true), cl = dv.getUint16(cdo + 32, true), lho = dv.getUint32(cdo + 42, true);
          const rn = utf8Decode(bytes.subarray(cdo + 46, cdo + 46 + nl)); cdo += 46 + nl + el + cl;
          const sn = cleanName(rn); if (!sn) continue;
          const fp = resolveVfsPath(destBase, sn);
          if (rn.endsWith("/")) { vfs.dirs.add(fp); continue; }
          if (lho + 30 > bytes.length || dv.getUint32(lho, true) !== 0x04034b50) continue;
          const lnl = dv.getUint16(lho + 26, true), lel = dv.getUint16(lho + 28, true), ds = lho + 30 + lnl + lel;
          const sl = bytes.subarray(ds, ds + cs);
          const fb = m === 0 ? sl : m === 8 ? inflateRaw(sl) : null;
          if (!fb) continue;
          ensureVfsParentDirs(fp); vfs.files.set(fp, utf8Decode(fb));
          extracted.push(isAbs ? fp : (relPre ? (relPre + "/" + sn) : sn));
        }
        return extracted;
      }
      return extracted;
    }
    function addMenuItem(label, action) {
      const lbl = String(label ?? "").trim();
      const actRef = SP.isDiwaFnRef(action) ? action : null;
      const act = actRef ? actRef.__diwa_fn : String(action ?? "").trim();
      if (lbl) {
        const idx = menuItems.findIndex(m => m.label.toLowerCase() === lbl.toLowerCase());
        const item = actRef
          ? { id: "menu-" + (menuItems.length + 1), label: lbl, action: act, actionRef: actRef }
          : (act ? { id: "menu-" + (menuItems.length + 1), label: lbl, action: act } : { id: "menu-" + (menuItems.length + 1), label: lbl });
        if (idx >= 0) { item.id = menuItems[idx].id; menuItems[idx] = item; }
        else menuItems.push(item);
        menuDirty = true;
      }
      return menuItems.map(m => ({ label: m.label, action: m.action || "" }));
    }
    function removeMenuItem(target) {
      const t = String(target ?? "").trim().toLowerCase(); if (!t) return false;
      const prev = menuItems.length;
      for (let idx = menuItems.length - 1; idx >= 0; idx--) {
        if (menuItems[idx].label.toLowerCase() === t || menuItems[idx].id.toLowerCase() === t) menuItems.splice(idx, 1);
      }
      if (menuItems.length !== prev) menuDirty = true;
      return menuItems.length !== prev;
    }
    const normColor = (raw, fb) => SP.normalizeDiwaColor(raw, fb || "#38bdf8");
    const safeSpriteSrc = raw => SP.sanitizeDiwaSpriteSrc(raw, PROGRAM.assets);
    const collideRect = args => SP.collideDiwaRectPure(args);
    const collideCircle = args => SP.collideDiwaCirclePure(args);
    const physicsStep = args => SP.stepDiwaPhysicsPure(args);
    const calcDist = args => SP.distanceDiwaPure(args);
    const NOTE_MAP = { C3:130.81,D3:146.83,E3:164.81,F3:174.61,G3:196,A3:220,B3:246.94,C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46,G5:783.99,A5:880,B5:987.77,C6:1046.5 };
    const MUSIC_LIB = {
      adventure:{ wave:"triangle", notes:[261.63,329.63,392,523.25,392,440,392,329.63,293.66,349.23,440,392,329.63,293.66,261.63,null] },
      pakikipagsapalaran:{ wave:"triangle", notes:[261.63,329.63,392,523.25,392,440,392,329.63,293.66,349.23,440,392,329.63,293.66,261.63,null] },
      calm:{ wave:"sine", notes:[329.63,392,493.88,392,293.66,349.23,440,349.23,261.63,329.63,392,null] },
      tahimik:{ wave:"sine", notes:[329.63,392,493.88,392,293.66,349.23,440,349.23,261.63,329.63,392,null] },
      battle:{ wave:"sawtooth", notes:[196,233.08,261.63,233.08,196,293.66,261.63,233.08,174.61,196,233.08,261.63,311.13,293.66,261.63,233.08] },
      laban:{ wave:"sawtooth", notes:[196,233.08,261.63,233.08,196,293.66,261.63,233.08,174.61,196,233.08,261.63,311.13,293.66,261.63,233.08] },
      happy:{ wave:"square", notes:[523.25,587.33,659.25,523.25,659.25,783.99,659.25,523.25] },
      masaya:{ wave:"square", notes:[523.25,587.33,659.25,523.25,659.25,783.99,659.25,523.25] },
      retro:{ wave:"square", notes:[329.63,329.63,null,329.63,null,261.63,329.63,392,null,196,null] }
    };
    let musicTimer = null, animRaf = null;
    function stopMusic() { if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; } }
    function startMusic(preset, bpm, loop) {
      stopMusic();
      const k = String(preset || "adventure").trim().toLowerCase();
      let seq = MUSIC_LIB[k];
      if (!seq) {
        const toks = String(preset || "").split(/[\\s,]+/).filter(Boolean), ns = [];
        for (const t of toks) {
          if (t === "-" || t === "_" || t.toLowerCase() === "rest") { ns.push(null); continue; }
          const up = t.toUpperCase(); if (NOTE_MAP[up]) { ns.push(NOTE_MAP[up]); continue; }
          const hz = Number(t); if (Number.isFinite(hz) && hz >= 40 && hz <= 4000) ns.push(hz);
        }
        seq = ns.length ? { wave:"triangle", notes:ns } : MUSIC_LIB.adventure;
      }
      const ms = Math.round((60 / Math.max(40, Math.min(300, Number(bpm) || 120))) * 500);
      let idx = 0;
      const tick = () => {
        const f = seq.notes[idx];
        if (f !== null) try { playTone(f, 0, Math.max(0.06, (ms * 0.85) / 1000), seq.wave, 0.045); } catch {}
        idx++;
        if (idx >= seq.notes.length) { if (loop !== false) idx = 0; else stopMusic(); }
      };
      tick();
      if (loop !== false || seq.notes.length > 1) musicTimer = setInterval(tick, ms);
    }
    const ptr = { x:0, y:0, down:false, dragging:false, start_x:0, start_y:0, dx:0, dy:0, clicked:false, just_released:false, inside:false, wheel:0 };
    const keyState = { down: new Set(), pressed: new Set() };
    let ptrResetQueued = false;
    function normalizeKeyName(raw) {
      const c = String(raw ?? "").trim().toLowerCase();
      if (!c) return "";
      if (c === " " || c === "space" || c === "spacebar" || c === "espasyo") return "space";
      if (c === "kanan" || c === "right" || c === "arrowright") return "arrowright";
      if (c === "kaliwa" || c === "left" || c === "arrowleft") return "arrowleft";
      if (c === "taas" || c === "up" || c === "arrowup") return "arrowup";
      if (c === "baba" || c === "down" || c === "arrowdown") return "arrowdown";
      if (c === "esc" || c === "escape") return "escape";
      if (c === "pasok" || c === "enter" || c === "return") return "enter";
      return c;
    }
    function readPointerState() {
      const snap = Object.assign({}, ptr);
      if (animRaf === null && !ptrResetQueued) {
        ptrResetQueued = true;
        const defer = typeof queueMicrotask === "function" ? queueMicrotask : (cb) => Promise.resolve().then(cb);
        defer(() => {
          ptrResetQueued = false;
          if (animRaf === null) { ptr.dx=0; ptr.dy=0; ptr.clicked=false; ptr.just_released=false; ptr.wheel=0; }
        });
      }
      return snap;
    }
    function isKeyDown(raw) { const k = normalizeKeyName(raw); return k ? keyState.down.has(k) : keyState.down.size > 0; }
    function isKeyPressed(raw) { const k = normalizeKeyName(raw); return k ? keyState.pressed.has(k) : keyState.pressed.size > 0; }
    (function bindKeyState(){
      const isEditable = t => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      window.addEventListener("keydown", e => {
        if (suspended && suspended.mode === "key") return;
        if (isEditable(e.target)) return;
        const k = normalizeKeyName(e.key); if (!k) return;
        if (!e.repeat && !keyState.down.has(k)) keyState.pressed.add(k);
        keyState.down.add(k);
      });
      window.addEventListener("keyup", e => {
        const k = normalizeKeyName(e.key);
        if (k) keyState.down.delete(k);
      });
      window.addEventListener("blur", () => { keyState.down.clear(); keyState.pressed.clear(); });
    })();
    const spriteImgs = new Map();
    let tintCanvas = null;
    let canvasBg = "#0f172a";
    let canvasHistory = [];
    function ensureCanvas(w, h, bg) {
      const wrap = document.getElementById("diwaCanvasWrap"), cvs = document.getElementById("diwaCanvas");
      if (!wrap || !cvs) return null;
      if (w) { cvs.width = Math.max(64, Math.min(1600, Math.round(w))); canvasHistory = []; }
      if (h) cvs.height = Math.max(64, Math.min(1200, Math.round(h)));
      if (bg) canvasBg = bg;
      wrap.style.display = "block";
      return cvs.getContext("2d");
    }
    (function bindPointer(){
      const cvs = document.getElementById("diwaCanvas");
      if (!cvs) return;
      cvs.tabIndex = 0;
      const toPt = e => { const r = cvs.getBoundingClientRect(); return { x: r.width ? Math.round(((e.clientX - r.left)/r.width)*cvs.width) : 0, y: r.height ? Math.round(((e.clientY - r.top)/r.height)*cvs.height) : 0 }; };
      cvs.addEventListener("pointerenter", e => { const p = toPt(e); ptr.x=p.x; ptr.y=p.y; ptr.inside=true; });
      cvs.addEventListener("pointerleave", () => { ptr.inside=false; });
      cvs.addEventListener("pointerdown", e => { cvs.focus(); const p = toPt(e); ptr.dx+=(p.x-ptr.x); ptr.dy+=(p.y-ptr.y); ptr.x=p.x; ptr.y=p.y; ptr.down=true; ptr.dragging=false; ptr.start_x=p.x; ptr.start_y=p.y; ptr.clicked=true; ptr.just_released=false; ptr.inside=true; });
      cvs.addEventListener("pointermove", e => { const p = toPt(e); ptr.dragging = ptr.down ? (ptr.dragging || Math.hypot(p.x-ptr.start_x,p.y-ptr.start_y)>=3) : false; ptr.dx+=(p.x-ptr.x); ptr.dy+=(p.y-ptr.y); ptr.x=p.x; ptr.y=p.y; ptr.inside=true; });
      cvs.addEventListener("pointerup", e => { const p = toPt(e); ptr.dx+=(p.x-ptr.x); ptr.dy+=(p.y-ptr.y); ptr.x=p.x; ptr.y=p.y; ptr.down=false; ptr.dragging=false; ptr.just_released=true; });
      cvs.addEventListener("pointercancel", () => { ptr.down=false; ptr.dragging=false; ptr.dx=0; ptr.dy=0; ptr.just_released=true; });
      cvs.addEventListener("wheel", e => { ptr.wheel += Math.sign(e.deltaY); });
    })();
    function replayCanvasHistory() {
      const snap = canvasHistory.slice();
      canvasHistory = [];
      for (const item of snap) canvasOp(item[0], item[1], true);
    }
    function canvasOp(kind, args, isReplay) {
      const ctx = ensureCanvas(); if (!ctx) return;
      const cvs = ctx.canvas;
      if (!isReplay) {
        if (kind === "clear") canvasHistory = [[kind, args.slice()]];
        else canvasHistory.push([kind, args.slice()]);
      }
      if (kind === "clear") { const c = args[0] ? normColor(fmt(args[0]), canvasBg) : canvasBg; canvasBg = c; ctx.fillStyle = c; ctx.fillRect(0,0,cvs.width,cvs.height); }
      else if (kind === "rect") {
        const x=Number(args[0]??0),y=Number(args[1]??0),w=Number(args[2]??20),h=Number(args[3]??20),c=normColor(fmt(args[4]??""),"#38bdf8"),fill=args.length>=6?Boolean(args[5]):true;
        if (fill) { ctx.fillStyle=c; ctx.fillRect(x,y,w,h); } else { ctx.strokeStyle=c; ctx.lineWidth=2; ctx.strokeRect(x,y,w,h); }
      } else if (kind === "circle") {
        const x=Number(args[0]??0),y=Number(args[1]??0),r=Math.max(0,Number(args[2]??10)),c=normColor(fmt(args[3]??""),"#f59e0b"),fill=args.length>=5?Boolean(args[4]):true;
        ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); if (fill) { ctx.fillStyle=c; ctx.fill(); } else { ctx.strokeStyle=c; ctx.lineWidth=2; ctx.stroke(); }
      } else if (kind === "line") {
        ctx.beginPath(); ctx.moveTo(Number(args[0]??0),Number(args[1]??0)); ctx.lineTo(Number(args[2]??50),Number(args[3]??50));
        ctx.strokeStyle=normColor(fmt(args[4]??""),"#e2e8f0"); ctx.lineWidth=Math.max(1,Number(args[5]??2)); ctx.lineCap="round"; ctx.stroke();
      } else if (kind === "text") {
        ctx.fillStyle=normColor(fmt(args[3]??""),"#f8fafc"); ctx.font="600 " + Math.max(8,Number(args[4]??16)) + "px system-ui, sans-serif";
        ctx.textBaseline="top"; ctx.fillText(fmt(args[0]??""), Number(args[1]??0), Number(args[2]??0));
      } else if (kind === "sprite") {
        const src=safeSpriteSrc(fmt(args[0]??"")), x=Number(args[1]??0), y=Number(args[2]??0), w=Math.max(4,Number(args[3]??32)), h=Math.max(4,Number(args[4]??32));
        let rot=0, flipX=false, tint="", alpha=null, sx=null, sy=null, sw=null, sh=null, frame=null, cols=null, rows=null;
        const readOpts = o => {
          if (o.rotation !== undefined || o.ikot !== undefined) rot = Number(o.rotation ?? o.ikot ?? 0) || 0;
          if (o.flipX !== undefined || o.flip_x !== undefined || o.baligtad !== undefined) flipX = Boolean(o.flipX ?? o.flip_x ?? o.baligtad);
          if (typeof (o.tint ?? o.kulay) === "string" && (o.tint ?? o.kulay).trim()) tint = normColor(o.tint ?? o.kulay, "");
          if (o.alpha != null && Number.isFinite(Number(o.alpha))) alpha = Math.max(0, Math.min(1, Number(o.alpha)));
          if (o.sx != null && Number.isFinite(Number(o.sx))) sx = Number(o.sx);
          if (o.sy != null && Number.isFinite(Number(o.sy))) sy = Number(o.sy);
          if (o.sw != null && Number.isFinite(Number(o.sw))) sw = Math.max(1, Number(o.sw));
          if (o.sh != null && Number.isFinite(Number(o.sh))) sh = Math.max(1, Number(o.sh));
          if (o.frame != null && Number.isFinite(Number(o.frame))) frame = Math.max(0, Math.floor(Number(o.frame)));
          if (o.cols != null && Number.isFinite(Number(o.cols))) cols = Math.max(1, Math.floor(Number(o.cols)));
          if (o.rows != null && Number.isFinite(Number(o.rows))) rows = Math.max(1, Math.floor(Number(o.rows)));
        };
        if (args.length >= 6 && isDict(args[5])) readOpts(args[5]);
        else {
          rot = Number(args[5]??0) || 0; flipX = Boolean(args[6]);
          if (args.length >= 8 && isDict(args[7])) readOpts(args[7]);
          else {
            if (args.length >= 8 && args[7]) tint = normColor(fmt(args[7]), "");
            if (args.length >= 9 && isDict(args[8])) readOpts(args[8]);
            else {
              if (args.length >= 9 && args[8] != null) alpha = Math.max(0, Math.min(1, Number(args[8])));
              if (args.length >= 10 && args[9] != null) frame = Math.max(0, Math.floor(Number(args[9])));
              if (args.length >= 11 && args[10] != null) cols = Math.max(1, Math.floor(Number(args[10])));
              if (args.length >= 12 && args[11] != null) rows = Math.max(1, Math.floor(Number(args[11])));
            }
          }
        }
        ctx.save(); ctx.translate(x+w/2, y+h/2); if (rot) ctx.rotate((rot*Math.PI)/180); if (flipX) ctx.scale(-1,1);
        if (alpha !== null) ctx.globalAlpha = alpha;
        if (/^(https?:\\/\\/|data:image\\/|\\/|\\.\\/)/i.test(src)) {
          let im = spriteImgs.get(src);
          if (!im) { im = new Image(); im.onload = () => { if (animRaf === null) replayCanvasHistory(); }; im.src = src; spriteImgs.set(src, im); }
          if (im.complete && im.naturalWidth > 0) {
            let csx = sx ?? 0, csy = sy ?? 0, csw = sw ?? im.naturalWidth, csh = sh ?? im.naturalHeight;
            if (sw === null && (cols !== null || rows !== null || frame !== null)) {
              const cc = Math.max(1, cols ?? 1), rr = Math.max(1, rows ?? 1), tot = cc * rr;
              const fi = (((frame ?? 0) % tot) + tot) % tot;
              csw = im.naturalWidth / cc; csh = im.naturalHeight / rr;
              csx = (fi % cc) * csw; csy = Math.floor(fi / cc) * csh;
            }
            if (tint) {
              try {
                if (!tintCanvas) tintCanvas = document.createElement("canvas");
                const tw = Math.max(1, Math.round(w)), th = Math.max(1, Math.round(h));
                if (tintCanvas.width !== tw || tintCanvas.height !== th) { tintCanvas.width = tw; tintCanvas.height = th; }
                const oc = tintCanvas.getContext("2d");
                if (oc) {
                  oc.globalCompositeOperation = "source-over"; oc.globalAlpha = 1; oc.clearRect(0,0,tw,th);
                  oc.drawImage(im, csx, csy, csw, csh, 0, 0, tw, th);
                  oc.globalCompositeOperation = "source-atop"; oc.globalAlpha = 0.55; oc.fillStyle = tint; oc.fillRect(0,0,tw,th);
                  oc.globalAlpha = 1; oc.globalCompositeOperation = "source-over";
                  ctx.drawImage(tintCanvas, -w/2, -h/2, w, h);
                } else ctx.drawImage(im, csx, csy, csw, csh, -w/2, -h/2, w, h);
              } catch { ctx.drawImage(im, csx, csy, csw, csh, -w/2, -h/2, w, h); }
            } else {
              ctx.drawImage(im, csx, csy, csw, csh, -w/2, -h/2, w, h);
            }
          } else { ctx.fillStyle = tint || "#38bdf8"; ctx.fillRect(-w/2,-h/2,w,h); }
        } else {
          if (tint) { ctx.fillStyle = tint; ctx.fillRect(-w/2, -h/2, w, h); }
          ctx.font = Math.max(12, Math.round(Math.min(w,h)*0.85)) + "px system-ui, sans-serif";
          ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillStyle="#ffffff"; ctx.fillText(src || "★", 0, 1);
        }
        ctx.restore();
      }
    }
    function stopAnimate() { if (animRaf !== null) { cancelAnimationFrame(animRaf); animRaf = null; } }
    function startAnimate(fnName, fps, invokeFn) {
      stopAnimate();
      const step = 1000 / Math.max(1, Math.min(60, Number(fps) || 30));
      let last = performance.now();
      const tick = now => {
        if (now - last >= step - 1) {
          const dt = Math.min(0.1, Math.max(0.001, (now - last)/1000));
          last = now;
          invokeFn(fnName, dt);
          ptr.dx = 0; ptr.dy = 0; ptr.clicked = false; ptr.just_released = false; ptr.wheel = 0;
          keyState.pressed.clear();
        }
        animRaf = requestAnimationFrame(tick);
      };
      animRaf = requestAnimationFrame(tick);
    }
    function pushNotify(title, msg, kind, delayMs) {
      const rk = String(kind || "info").toLowerCase();
      const nk = (rk === "success" || rk === "tagumpay") ? "success" : (rk === "warning" || rk === "babala") ? "warning" : (rk === "error" || rk === "mali") ? "error" : "info";
      const show = () => {
        const box = document.getElementById("toastStack");
        if (box) {
          box.style.display = "flex";
          const div = document.createElement("div");
          div.className = "diwa-toast diwa-toast-" + nk;
          div.innerHTML = "<strong>" + String(title || "Paalala").replace(/</g,"&lt;") + ":</strong> " + String(msg || "").replace(/</g,"&lt;");
          box.appendChild(div);
          setTimeout(() => div.remove(), 6000);
        }
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try { new Notification(title || "Paalala", { body: msg }); } catch {}
        }
      };
      const ms = Math.max(0, Math.min(86400000, Math.round(Number(delayMs) || 0)));
      if (ms > 0) setTimeout(show, ms); else show();
    }
    const CHART_COLORS = ["#f59e0b","#38bdf8","#22c55e","#a855f7","#ec4899","#f97316","#14b8a6"];
    function addChart(args) {
      const box = document.getElementById("diwaCharts"); if (!box) return false;
      const rawT = String(args[0] ?? "bar").toLowerCase();
      const type = (rawT === "line" || rawT === "linya") ? "line" : ((rawT === "pie" || rawT === "bilog") ? "pie" : "bar");
      let values = [], labels = [];
      if (isDict(args[1])) { labels = Object.keys(args[1]); values = labels.map(k => Number(args[1][k] ?? 0)); }
      else {
        const rawLabels = Array.isArray(args[1]) ? args[1] : [];
        const rawValues = Array.isArray(args[2]) ? args[2] : [];
        const count = Math.max(rawLabels.length, rawValues.length);
        for (let idx = 0; idx < count; idx++) {
          labels.push(rawLabels[idx] !== undefined ? fmt(rawLabels[idx]) : "#" + (idx + 1));
          const val = Number(rawValues[idx] ?? 0);
          values.push(Number.isFinite(val) ? val : 0);
        }
      }
      const title = args.length >= 4 ? fmt(args[3]) : "", color = args.length >= 5 && fmt(args[4]) ? normColor(fmt(args[4]), "#f59e0b") : "#f59e0b";
      box.style.display = "flex";
      const card = document.createElement("div"); card.className = "diwa-chart-card";
      if (title) { const h = document.createElement("div"); h.className = "diwa-chart-title"; h.textContent = title; card.appendChild(h); }
      const maxV = Math.max(1, ...values.map(v => Math.abs(v)));
      const svgNS = "http://www.w3.org/2000/svg", svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", type === "pie" ? "0 0 140 140" : "0 0 360 156");
      svg.style.width = "100%"; svg.style.height = "150px";
      if (type === "bar") {
        const cnt = Math.max(1, values.length), sw = 312/cnt;
        values.forEach((v, i) => {
          const bw = Math.max(10, Math.min(44, sw*0.6)), bh = Math.max(2, (Math.max(0,v)/maxV)*98), x = 32 + i*sw + (sw-bw)/2, y = 124 - bh;
          const r = document.createElementNS(svgNS, "rect"); r.setAttribute("x", x); r.setAttribute("y", y); r.setAttribute("width", bw); r.setAttribute("height", bh); r.setAttribute("rx", "3"); r.setAttribute("fill", CHART_COLORS[i%CHART_COLORS.length]); svg.appendChild(r);
          const lb = document.createElementNS(svgNS, "text"); lb.setAttribute("x", x+bw/2); lb.setAttribute("y", 142); lb.setAttribute("text-anchor", "middle"); lb.setAttribute("fill", "#94a3b8"); lb.setAttribute("font-size", "9"); lb.textContent = String(labels[i]||"").slice(0,8); svg.appendChild(lb);
        });
      } else if (type === "line") {
        const cnt = Math.max(1, values.length), pts = values.map((v,i)=> (cnt===1?188:34+(i/(cnt-1))*308) + "," + (122-(Math.max(0,v)/maxV)*98)).join(" ");
        const pl = document.createElementNS(svgNS, "polyline"); pl.setAttribute("fill", "none"); pl.setAttribute("stroke", color); pl.setAttribute("stroke-width", "2.5"); pl.setAttribute("points", pts); svg.appendChild(pl);
      } else {
        const tot = values.reduce((a,b)=>a+Math.max(0,b),0) || 1; let ang = -Math.PI/2;
        values.forEach((v, i) => {
          const sw = (Math.max(0,v)/tot)*Math.PI*2, st = ang, en = ang+sw; ang = en;
          const p = document.createElementNS(svgNS, "path");
          p.setAttribute("d", "M 70 70 L " + (70+52*Math.cos(st)) + " " + (70+52*Math.sin(st)) + " A 52 52 0 " + (sw>Math.PI?1:0) + " 1 " + (70+52*Math.cos(en)) + " " + (70+52*Math.sin(en)) + " Z");
          p.setAttribute("fill", CHART_COLORS[i%CHART_COLORS.length]); svg.appendChild(p);
        });
      }
      card.appendChild(svg); box.appendChild(card); return true;
    }
  `;
}

function buildSharedWebVmJs(
  prog: BytecodeProgram,
  mode: WebHtmlMode,
  appLanguage?: string,
  assets?: Record<string, string>
): string {
  const progWithAssets =
    assets && Object.keys(assets).length > 0 ? { ...prog, assets } : prog;
  const serialized = JSON.stringify(progWithAssets);
  const colorMapJson = JSON.stringify(NAMED_DIWA_COLORS);
  const sharedVfsJs = buildSharedWebVfsJs(appLanguage);
  const isWebsite = mode === "website";
  const defaultPrompt = isWebsite ? "Sagot:" : "Input:";
  const defaultKeyPrompt = isWebsite ? "Pumindot ng kahit anong key..." : "Press any key...";
  const defaultImportPrompt = isWebsite ? "Pumili ng save file (.json)" : "Import save file (.json)";
  const defaultEmptyMsg = isWebsite ? "Walang ipinakitang laman ang pahina." : "(Program finished with no output)";

  return `
    ${DIWA_SHARED_PURE_JS}
    const SP = DiwaSharedPure;
    const PROGRAM = ${serialized};
    const COLOR_MAP = ${colorMapJson};
    const BUILTIN_ALIAS_MAP = ${JSON.stringify(EXPORTER_BUILTIN_ALIAS_MAP)};
    const IS_WEBSITE_MODE = ${isWebsite ? "true" : "false"};
    const menuBar = document.getElementById("menuBar");
    const containerEl = document.getElementById(IS_WEBSITE_MODE ? "app" : "out");
    const form = document.getElementById("promptForm");
    const promptLabel = document.getElementById("promptLabel");
    const promptInput = document.getElementById("promptInput");
    const keyBanner = document.getElementById("keyBanner");
    const keyPrompt = document.getElementById("keyPrompt");
    const importBar = document.getElementById("importBar");
    const importPrompt = document.getElementById("importPrompt");
    const importFileInput = document.getElementById("importFileInput");
    const importBtn = document.getElementById("importBtn");
    const importCancelBtn = document.getElementById("importCancelBtn");
    const globals = {}, locals = [], entries = [], uiEls = new Map(), memStore = new Map();
    const SAVE_PREFIX = "diwa_save_";
    const isDict = SP.isPlainDict;
    const fmt = SP.formatDiwaValue;
    let timerStartMs = performance.now(), virtualDelayMs = 0, audioCtx = null, activeColor = "";
    let uiLabelCounter = 0, uiBtnCounter = 0, entriesDirty = true, menuDirty = false;
    ${sharedVfsJs}
    function getVar(name) {
      let cur = locals[locals.length - 1] || null;
      while (cur) {
        if (Object.prototype.hasOwnProperty.call(cur.vars, name)) return cur.vars[name];
        cur = cur.parent;
      }
      if (Object.prototype.hasOwnProperty.call(globals, name)) return globals[name];
      if (PROGRAM.functions && PROGRAM.functions[name]) return { __diwa_fn: name };
      return 0;
    }
    function setVar(name, v, local) {
      const top = locals[locals.length - 1];
      if (top) {
        if (local || name.startsWith("__diwa_")) { top.vars[name] = v; return; }
        let cur = top;
        while (cur) {
          if (Object.prototype.hasOwnProperty.call(cur.vars, name)) { cur.vars[name] = v; return; }
          cur = cur.parent;
        }
        if (Object.prototype.hasOwnProperty.call(globals, name)) globals[name] = v;
        else top.vars[name] = v;
      } else {
        globals[name] = v;
      }
    }
    function resolveCssColor(raw) {
      const t = String(raw ?? "").trim();
      if (!t) return "";
      const k = t.toLowerCase();
      if (COLOR_MAP[k]) return COLOR_MAP[k];
      if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t)) return t;
      if (/^(rgb|rgba|hsl|hsla)\\(\\s*[0-9.%,\\s/+-]+\\)$/i.test(t)) return t;
      return null;
    }
    function colorClass(c) {
      const k = String(c || "").trim().toLowerCase();
      if (["pula","red","rojo","aka","merah"].includes(k)) return "c-red";
      if (["berde","luntian","green","verde","midori","hijau"].includes(k)) return "c-green";
      if (["dilaw","ginto","yellow","gold","amarillo","kiiro","kuning"].includes(k)) return "c-yellow";
      if (["asul","bughaw","blue","azul","ao","biru"].includes(k)) return "c-blue";
      if (["cyan","langit","celeste","mizu"].includes(k)) return "c-cyan";
      if (["lila","ube","purple","morado","murasaki","ungu"].includes(k)) return "c-purple";
      if (["kahel","orange","naranja","daidai","jingga"].includes(k)) return "c-orange";
      if (["rosas","pink","rosa","momo","merah_muda"].includes(k)) return "c-pink";
      if (["abo","gray","grey","gris","haiiro","abu"].includes(k)) return "c-gray";
      if (["puti","white","blanco","shiro","putih"].includes(k)) return "c-white";
      return "";
    }
    function safeImageUrl(raw) {
      const resolved = SP.resolveDiwaAssetUri(String(raw ?? ""), PROGRAM.assets);
      const cleaned = String(resolved ?? "").trim();
      if (!cleaned) return { ok: false, err: "Mali: walang laman ang link o file ng 'larawan'." };
      if (/^asset:(\\/\\/)?/i.test(cleaned)) {
        return { ok: false, err: "Mali: hindi mahanap ang asset na '" + cleaned + "'." };
      }
      const compact = cleaned.replace(/[\\u0000-\\u001F\\u007F\\s]+/g, "");
      if (/^(javascript|vbscript):/i.test(compact) || (/^data:/i.test(compact) && !/^data:image\\//i.test(compact))) {
        return { ok: false, err: "Mali: bawal ang ganyang link sa 'larawan'. Gumamit ng file path, https://, o data:image/." };
      }
      if (/^[a-z][a-z0-9+.-]*:/i.test(compact) && !/^(https?:|data:image\\/)/i.test(compact)) {
        return { ok: false, err: "Mali: hindi suportadong link sa 'larawan'. Gumamit ng file path, https://, o data:image/." };
      }
      return { ok: true, src: cleaned };
    }
    function applyColorStyle(el, cssColor) {
      if (!cssColor) { el.style.color = ""; el.classList.remove("diwa-dark-badge"); return; }
      const resolved = resolveCssColor(cssColor);
      if (IS_WEBSITE_MODE) {
        const finalC = resolved || cssColor;
        el.style.color = finalC;
        if (finalC.toLowerCase() === "#111827" || finalC.toLowerCase() === "#000000") {
          el.classList.add("diwa-dark-badge");
        } else {
          el.classList.remove("diwa-dark-badge");
        }
      } else {
        const cls = colorClass(cssColor);
        if (cls) { el.className = "line " + cls; el.style.color = ""; }
        else if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cssColor.trim())) { el.className = "line"; el.style.color = cssColor.trim(); }
        else if (resolved) { el.className = "line"; el.style.color = resolved; }
      }
    }
    function saveWrite(k, j) { try { localStorage.setItem(SAVE_PREFIX + k, j); return; } catch {} memStore.set(k, j); }
    function saveRead(k) { try { return localStorage.getItem(SAVE_PREFIX + k); } catch {} return memStore.get(k) ?? null; }
    function saveHas(k) { try { return localStorage.getItem(SAVE_PREFIX + k) !== null; } catch {} return memStore.has(k); }
    function saveDel(k) { try { const ex = localStorage.getItem(SAVE_PREFIX + k) !== null; localStorage.removeItem(SAVE_PREFIX + k); return ex; } catch {} return memStore.delete(k); }
    function playTone(freq, off, dur, type, peak, endFreq) {
      if (!audioCtx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; audioCtx = new C(); }
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime + off, osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(Math.max(40, Math.min(4000, freq)), now);
      if (endFreq !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(40, Math.min(4000, endFreq)), now + dur);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(peak || 0.07, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g); g.connect(audioCtx.destination); osc.start(now); osc.stop(now + dur + 0.02);
    }
    function playSound(presetOrFreq, durMs) {
      try {
        if (typeof presetOrFreq === "number" && Number.isFinite(presetOrFreq)) { playTone(presetOrFreq, 0, Math.max(0.02, Math.min(3, (durMs ?? 150) / 1000)), "square", 0.07); return; }
        const k = String(presetOrFreq ?? "").trim().toLowerCase(), num = Number(k);
        if (k && Number.isFinite(num)) { playTone(num, 0, Math.max(0.02, Math.min(3, (durMs ?? 150) / 1000)), "square", 0.07); return; }
        if (["atake","attack","hit","damage","hurt","slash"].includes(k)) playTone(260, 0, 0.12, "sawtooth", 0.09, 85);
        else if (["heal","lunas","potion","buff"].includes(k)) { playTone(523.25, 0, 0.09, "triangle", 0.09); playTone(659.25, 0.08, 0.09, "triangle", 0.09); playTone(783.99, 0.16, 0.15, "triangle", 0.09); }
        else if (["coin","ginto","gold","pickup"].includes(k)) { playTone(987.77, 0, 0.07, "square", 0.07); playTone(1318.51, 0.065, 0.18, "square", 0.07); }
        else if (["panalo","win","victory","level_up"].includes(k)) { playTone(523.25, 0, 0.1, "square", 0.07); playTone(659.25, 0.1, 0.1, "square", 0.07); playTone(783.99, 0.2, 0.1, "square", 0.07); playTone(1046.5, 0.3, 0.24, "square", 0.08); }
        else if (["error","mali","fail"].includes(k)) { playTone(190, 0, 0.13, "sawtooth", 0.08, 130); playTone(140, 0.14, 0.16, "sawtooth", 0.08, 100); }
        else if (["talo","lose","game_over"].includes(k)) { playTone(392, 0, 0.14, "sawtooth", 0.07); playTone(349.23, 0.15, 0.14, "sawtooth", 0.07); playTone(311.13, 0.3, 0.16, "sawtooth", 0.07); playTone(261.63, 0.47, 0.32, "sawtooth", 0.07); }
        else playTone(660, 0, 0.05, "square", 0.06);
      } catch {}
    }
    let suspended = null;
    function upsertUiLabel(idArg, text, colorArg) {
      const id = String(idArg ?? "").trim() || ("lbl_" + (++uiLabelCounter));
      const cssC = colorArg ? (resolveCssColor(colorArg) || colorArg) : "";
      const existing = uiEls.get(id);
      if (existing && existing.kind === "label") {
        existing.text = text;
        if (colorArg !== undefined && colorArg !== null) existing.color = cssC;
        if (existing.el) {
          existing.el.textContent = text;
          if (colorArg !== undefined && colorArg !== null) applyColorStyle(existing.el, existing.color);
        }
        return id;
      }
      const node = { kind: "label", id, text, color: cssC || activeColor, el: null };
      uiEls.set(id, node);
      entries.push(node);
      entriesDirty = true;
      return id;
    }
    function upsertUiButton(idArg, label, handler, args, disabled) {
      const id = String(idArg ?? "").trim() || ("btn_" + (++uiBtnCounter));
      const existing = uiEls.get(id);
      if (existing && existing.kind === "button") {
        existing.label = label; existing.handler = handler; existing.args = args; existing.disabled = Boolean(disabled);
        if (existing.el) { existing.el.textContent = label; existing.el.disabled = Boolean(disabled); }
        return id;
      }
      const node = { kind: "button", id, label, handler, args: args || [], disabled: Boolean(disabled), el: null };
      uiEls.set(id, node);
      entries.push(node);
      entriesDirty = true;
      return id;
    }
    function updateUiText(idArg, textArg, colorArg) {
      const id = String(idArg ?? "").trim();
      const target = id ? uiEls.get(id) : null;
      if (!target) return false;
      const nextText = fmt(textArg ?? "");
      if (target.kind === "button") {
        target.label = nextText;
        if (target.el) target.el.textContent = nextText;
      } else {
        target.text = nextText;
        if (colorArg !== undefined && colorArg !== null) {
          target.color = resolveCssColor(colorArg) || colorArg;
        }
        if (target.el) {
          target.el.textContent = nextText;
          if (colorArg !== undefined && colorArg !== null) applyColorStyle(target.el, target.color);
        }
      }
      return true;
    }
    function updateUiButton(idArg, labelArg, disabledArg) {
      const id = String(idArg ?? "").trim();
      const target = id ? uiEls.get(id) : null;
      if (!target || target.kind !== "button") return false;
      if (labelArg !== undefined && labelArg !== null) target.label = fmt(labelArg);
      if (disabledArg !== undefined && disabledArg !== null) target.disabled = Boolean(disabledArg);
      if (target.el) {
        target.el.textContent = target.label;
        target.el.disabled = Boolean(target.disabled);
      }
      return true;
    }
    function renderMenu() {
      if (!menuBar || !menuDirty) return;
      menuDirty = false;
      menuBar.innerHTML = "";
      if (menuItems.length === 0) { menuBar.classList.remove("open"); return; }
      menuBar.classList.add("open");
      for (const item of menuItems) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "menu-btn";
        btn.textContent = item.label;
        btn.addEventListener("click", () => {
          if (suspended) return;
          if (item.actionRef && PROGRAM.functions && PROGRAM.functions[item.actionRef.__diwa_fn]) {
            runButtonHandler(item.actionRef);
          } else if (item.action && PROGRAM.functions && PROGRAM.functions[item.action]) {
            runButtonHandler(item.action);
          } else if (item.action) {
            const chk = sanitizeWebUrl(item.action);
            if (chk.safe) {
              if (IS_WEBSITE_MODE && chk.url.startsWith("#")) {
                const el = document.querySelector(chk.url);
                if (el) el.scrollIntoView({ behavior: "smooth" });
              } else {
                entries.push(IS_WEBSITE_MODE ? { kind: "weblink", url: chk.url } : { kind: "text", text: "[Menu: " + item.label + "] " + chk.url, href: chk.url, color: "cyan" });
                entriesDirty = true;
                render();
              }
            }
          }
        });
        menuBar.appendChild(btn);
      }
    }
    function render(emptyMsg) {
      renderMenu();
      if (!containerEl || !entriesDirty) return;
      entriesDirty = false;
      containerEl.innerHTML = "";
      if (entries.length === 0) {
        const emptyEl = document.createElement(IS_WEBSITE_MODE ? "p" : "div");
        emptyEl.className = IS_WEBSITE_MODE ? "diwa-empty" : "line c-gray";
        emptyEl.textContent = emptyMsg || ${JSON.stringify(defaultEmptyMsg)};
        containerEl.appendChild(emptyEl);
        return;
      }
      let sawMainTitle = false;
      for (const node of entries) {
        if (IS_WEBSITE_MODE) {
          if (node.kind === "title") {
            const el = document.createElement(sawMainTitle ? "h2" : "h1");
            el.className = sawMainTitle ? "diwa-subtitle" : "diwa-title";
            sawMainTitle = true;
            el.textContent = node.text;
            applyColorStyle(el, node.color);
            containerEl.appendChild(el);
          } else if (node.kind === "text" || node.kind === "label") {
            const p = document.createElement("p");
            p.className = "diwa-text";
            p.textContent = node.text;
            applyColorStyle(p, node.color);
            if (node.kind === "label") {
              p.dataset.diwaUiId = node.id;
              node.el = p;
            }
            containerEl.appendChild(p);
          } else if (node.kind === "image") {
            const fig = document.createElement("figure");
            fig.className = "diwa-figure";
            const img = document.createElement("img");
            img.className = "diwa-img";
            img.src = node.src;
            img.alt = node.alt || "";
            img.addEventListener("error", () => {
              const errEl = document.createElement("div");
              errEl.className = "diwa-error";
              errEl.textContent = "Mali: hindi mabuksan ang larawan (" + node.src + ").";
              fig.replaceWith(errEl);
            });
            fig.appendChild(img);
            if (node.alt) {
              const cap = document.createElement("figcaption");
              cap.className = "diwa-caption";
              cap.textContent = node.alt;
              fig.appendChild(cap);
            }
            containerEl.appendChild(fig);
          } else if (node.kind === "button") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "diwa-btn";
            btn.textContent = node.label;
            btn.disabled = Boolean(node.disabled);
            btn.dataset.diwaUiId = node.id;
            btn.addEventListener("click", () => { if (!btn.disabled) runButtonHandler(node.handler, node.args); });
            node.el = btn;
            containerEl.appendChild(btn);
          } else if (node.kind === "weblink") {
            const a = document.createElement("a");
            a.className = "diwa-weblink";
            a.href = node.url;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.textContent = "Buksan ang Web: " + node.url;
            containerEl.appendChild(a);
          } else if (node.kind === "error") {
            const err = document.createElement("div");
            err.className = "diwa-error";
            err.textContent = node.text;
            containerEl.appendChild(err);
          }
        } else {
          if (node.kind === "button") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "diwa-btn";
            btn.textContent = node.label;
            btn.disabled = Boolean(node.disabled);
            btn.dataset.diwaUiId = node.id;
            btn.addEventListener("click", () => { if (!btn.disabled) runButtonHandler(node.handler, node.args); });
            node.el = btn;
            containerEl.appendChild(btn);
          } else {
            const div = document.createElement("div");
            const cls = colorClass(node.color);
            div.className = cls ? "line " + cls : "line";
            if (!cls && node.color && (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(node.color.trim()))) {
              div.style.color = node.color.trim();
            } else if (!cls && node.color) {
              const rc = resolveCssColor(node.color);
              if (rc) div.style.color = rc;
            }
            if (node.href) {
              const a = document.createElement("a");
              a.className = "diwa-weblink"; a.href = node.href; a.target = "_blank"; a.rel = "noopener noreferrer";
              a.textContent = node.text;
              div.appendChild(a);
            } else {
              div.textContent = node.text;
            }
            if (node.kind === "label") {
              div.dataset.diwaUiId = node.id;
              node.el = div;
            }
            containerEl.appendChild(div);
          }
        }
      }
    }
    function invokeResolvedFn(targetRefOrName, fnArgs) {
      const fnRef = SP.isDiwaFnRef(targetRefOrName) ? targetRefOrName : null;
      const fnName = fnRef ? fnRef.__diwa_fn : String(targetRefOrName || "");
      const fn = PROGRAM.functions && PROGRAM.functions[fnName];
      if (!fn) return;
      const vars = {};
      fn.params.forEach((p, idx) => { vars[p] = fnArgs && fnArgs[idx] !== undefined ? fnArgs[idx] : 0; });
      const savedLocalsDepth = locals.length;
      const prevSuspended = suspended;
      locals.push({ vars, parent: (fnRef && fnRef.__diwa_env) || null });
      execLoop(fn.entryAddr + fn.params.length, [], [], []);
      if (suspended === prevSuspended && locals.length > savedLocalsDepth) {
        locals.length = savedLocalsDepth;
      }
    }
    function runButtonHandler(handler, fnArgs) {
      if (suspended) return;
      invokeResolvedFn(handler, fnArgs);
    }
    function toTagalogRuntimeMsg(msg) {
      const s = String(msg || "");
      if (s.includes("Division by zero")) return "Mali: hindi puwedeng maghati sa zero.";
      if (s.includes("Modulo by zero")) return "Mali: hindi puwedeng mag-modulo sa zero.";
      if (s.includes("out of bounds")) return "Mali: lampas sa bilang ng listahan o teksto ang index.";
      if (s.includes("Missing dictionary key")) return "Mali: walang ganyang susi sa talaan.";
      if (s.includes("Cannot convert")) return "Mali: hindi magawang numero ang ibinigay na halaga.";
      return "Mali: " + s;
    }
    function dispatchExtendedBuiltin(fnName, fnArgs, stack) {
      const a0 = fnArgs[0], n0 = (idx, d=0) => Number(fnArgs[idx] ?? d), s0 = (idx, d="") => fnArgs[idx] === undefined ? d : fmt(fnArgs[idx]);
      if (fnName === "help") stack.push(formatHelp(fnArgs.length > 0 ? s0(0, "") : undefined, fnArgs.length >= 2 ? s0(1, "") : undefined));
      else if (fnName === "run_linux") stack.push(runLinuxCmd(s0(0, ""), () => { entries.length = 0; uiEls.clear(); entriesDirty = true; }));
      else if (fnName === "open_file") stack.push(vfsOpenFile(s0(0, ""), fnArgs.length >= 2 ? s0(1, "rw") : "rw"));
      else if (fnName === "make_list" || fnName === "make_dict" || fnName === "len" || fnName === "upper" || fnName === "lower" || fnName === "trim" || fnName === "reverse" || fnName === "sort" || fnName === "keys" || fnName === "index_of" || fnName === "starts_with" || fnName === "ends_with" || fnName === "range" || fnName === "abs" || fnName === "sqrt" || fnName === "floor" || fnName === "ceil" || fnName === "round" || fnName === "pow" || fnName === "tan" || fnName === "log" || fnName === "min" || fnName === "max" || fnName === "clamp" || fnName === "collide_rect" || fnName === "collide_circle" || fnName === "physics_step" || fnName === "lerp" || fnName === "distance") {
        stack.push(SP.evalDiwaPureBuiltin(fnName, fnArgs).value);
      }
      else if (fnName === "list_wifi") stack.push(listWifi());
      else if (fnName === "connect_wifi") stack.push(connectWifi(fnArgs.length >= 1 ? s0(0,"") : undefined, fnArgs.length >= 2 ? s0(1,"") : undefined));
      else if (fnName === "unzip") stack.push(s0(0,"") ? unzipToVfs(s0(0,""), fnArgs.length >= 2 ? s0(1,"") : undefined) : []);
      else if (fnName === "open_web") { const chk = sanitizeWebUrl(s0(0,"")); if (!chk.safe) { stack.push(null); } else { entries.push(IS_WEBSITE_MODE ? { kind: "weblink", url: chk.url } : { kind: "text", text: "[Web Link] " + chk.url, href: chk.url, color: "cyan" }); entriesDirty = true; stack.push(chk.url); } }
      else if (fnName === "add_menu_item") stack.push(addMenuItem(s0(0,""), fnArgs.length >= 2 ? fnArgs[1] : ""));
      else if (fnName === "remove_menu_item") stack.push(removeMenuItem(s0(0,"")));
      else if (fnName === "version_check") stack.push(versionCheck(fnArgs));
      else if (fnName === "protect") stack.push(execProtect(fnArgs));
      else if (fnName === "ui_label") stack.push(upsertUiLabel(s0(0,""), fnArgs.length >= 2 ? s0(1,"") : "", fnArgs.length >= 3 && fnArgs[2] !== null ? s0(2,"") : undefined));
      else if (fnName === "set_text") stack.push(updateUiText(s0(0,""), fnArgs.length >= 2 ? fnArgs[1] : "", fnArgs.length >= 3 && fnArgs[2] !== null ? s0(2,"") : undefined));
      else if (fnName === "set_button") stack.push(updateUiButton(s0(0,""), fnArgs.length >= 2 ? fnArgs[1] : undefined, fnArgs.length >= 3 ? fnArgs[2] : undefined));
      else if (fnName === "canvas_create") { const ctx = ensureCanvas(n0(0,360), n0(1,240), fnArgs.length>=3?normColor(s0(2,""),"#0f172a"):"#0f172a"); if(ctx){ctx.fillStyle=canvasBg;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);} stack.push(true); }
      else if (fnName === "canvas_clear") { canvasOp("clear", fnArgs); stack.push(true); }
      else if (fnName === "draw_rect") { canvasOp("rect", fnArgs); stack.push(true); }
      else if (fnName === "draw_circle") { canvasOp("circle", fnArgs); stack.push(true); }
      else if (fnName === "draw_line") { canvasOp("line", fnArgs); stack.push(true); }
      else if (fnName === "draw_text") { canvasOp("text", fnArgs); stack.push(true); }
      else if (fnName === "draw_sprite") { canvasOp("sprite", fnArgs); stack.push(true); }
      else if (fnName === "animate_loop") { startAnimate(fnArgs[0], n0(1,30), (target,dt)=>{ invokeResolvedFn(SP.isDiwaFnRef(target) ? target : SP.unwrapDiwaFnName(target), [dt]); }); stack.push(true); }
      else if (fnName === "stop_animate") { stopAnimate(); stack.push(true); }
      else if (fnName === "play_music") { startMusic(s0(0,"adventure"), n0(1,120), fnArgs.length>=3?Boolean(fnArgs[2]):true); stack.push(true); }
      else if (fnName === "stop_music") { stopMusic(); stack.push(true); }
      else if (fnName === "pointer_state") stack.push(readPointerState());
      else if (fnName === "mouse_x") stack.push(ptr.x);
      else if (fnName === "mouse_y") stack.push(ptr.y);
      else if (fnName === "is_pointer_down") stack.push(ptr.down);
      else if (fnName === "is_key_down") stack.push(isKeyDown(fnArgs.length >= 1 ? s0(0,"") : undefined));
      else if (fnName === "key_pressed") stack.push(isKeyPressed(fnArgs.length >= 1 ? s0(0,"") : undefined));
      else if (fnName === "notify") { pushNotify(s0(0,"Paalala"), s0(1,""), s0(2,"info"), n0(3,0)); stack.push(true); }
      else if (fnName === "draw_chart") stack.push(addChart(fnArgs));
      else {
        const pureFallback = SP.evalDiwaPureBuiltin(fnName, fnArgs);
        stack.push(pureFallback.handled ? pureFallback.value : (fnArgs.length === 0 ? "" : fmt(a0)));
      }
    }
    const EXTENDED_BUILTINS = new Set(["help","run_linux","open_file","make_list","make_dict","len","upper","lower","trim","reverse","sort","keys","index_of","starts_with","ends_with","range","abs","sqrt","floor","ceil","round","pow","tan","log","min","max","clamp","to_text","list_wifi","connect_wifi","unzip","open_web","add_menu_item","remove_menu_item","version_check","protect","ui_label","set_text","set_button","canvas_create","canvas_clear","draw_rect","draw_circle","draw_line","draw_text","draw_sprite","animate_loop","stop_animate","collide_rect","collide_circle","physics_step","lerp","distance","play_music","stop_music","pointer_state","mouse_x","mouse_y","is_pointer_down","is_key_down","key_pressed","notify","draw_chart"]);
    function execLoop(ip, stack, callStack, tryStack) {
      let ops = 0, insts = PROGRAM.instructions;
      function failRuntime(msg) {
        if (tryStack.length > 0) {
          const fr = tryStack.pop();
          stack.length = fr.stackDepth;
          callStack.length = fr.callDepth;
          locals.length = fr.localsDepth;
          stack.push(msg);
          ip = fr.catchAddr;
          return true;
        }
        const errIdx = Math.max(0, ip - 1);
        const errLine = (PROGRAM.lineMap && PROGRAM.lineMap[errIdx]) || 1;
        const errFile = PROGRAM.fileMap && PROGRAM.fileMap[errIdx];
        const locTag = (errFile ? errFile + ":" : "Line ") + errLine;
        if (IS_WEBSITE_MODE) {
          entries.push({ kind: "error", text: "[" + locTag + "] " + toTagalogRuntimeMsg(msg) });
        } else {
          entries.push({ kind: "text", text: "[Runtime Error · " + locTag + "] " + msg, color: "red" });
        }
        entriesDirty = true;
        render();
        return false;
      }
      while (ip >= 0 && ip < insts.length && ops++ < 30000) {
        const i = insts[ip++];
        if (i.op === "PUSH_NUM" || i.op === "PUSH_STR" || i.op === "PUSH_BOOL") stack.push(i.val);
        else if (i.op === "PUSH_NULL") stack.push(null);
        else if (i.op === "MAKE_ARRAY") { const a = []; for (let k = 0; k < i.count; k++) { const v = stack.pop(); a.unshift(v === undefined ? 0 : v); } stack.push(a); }
        else if (i.op === "MAKE_DICT") { const obj = {}, vals = []; for (let k = 0; k < i.keys.length; k++) { const v = stack.pop(); vals.unshift(v === undefined ? 0 : v); } for (let k = 0; k < i.keys.length; k++) obj[i.keys[k]] = vals[k]; stack.push(obj); }
        else if (i.op === "ITER_PREP") { const t = stack.pop(); stack.push(isDict(t) ? Object.keys(t) : (t ?? [])); }
        else if (i.op === "INDEX_GET") {
          const rk = stack.pop(), t = stack.pop();
          if (Array.isArray(t)) {
            const rn = Number(rk ?? NaN), idx = Math.trunc(rn), r = idx < 0 ? t.length + idx : idx;
            if (!Number.isFinite(rn) || r < 0 || r >= t.length) { if (!failRuntime("List index out of bounds.")) return; }
            else stack.push(t[r]);
          } else if (typeof t === "string") {
            const rn = Number(rk ?? NaN), idx = Math.trunc(rn), r = idx < 0 ? t.length + idx : idx;
            if (!Number.isFinite(rn) || r < 0 || r >= t.length) { if (!failRuntime("String index out of bounds.")) return; }
            else stack.push(t[r]);
          } else if (isDict(t)) {
            const k = String(rk ?? "");
            if (!Object.prototype.hasOwnProperty.call(t, k)) { if (!failRuntime('Missing dictionary key "' + k + '".')) return; }
            else stack.push(t[k]);
          } else {
            if (!failRuntime("Cannot access index on " + (t === null ? "null" : typeof t) + " value.")) return;
          }
        }
        else if (i.op === "INDEX_SET") {
          const rv = stack.pop(), v = rv === undefined ? 0 : rv, rk = stack.pop(), t = stack.pop();
          if (Array.isArray(t)) {
            const rn = Number(rk ?? NaN), idx = Math.trunc(rn), r = idx < 0 ? t.length + idx : idx;
            if (!Number.isFinite(rn) || r < 0 || r >= t.length) { if (!failRuntime("List index out of bounds.")) return; }
            else t[r] = v;
          } else if (isDict(t)) { t[String(rk ?? "")] = v; }
          else { if (!failRuntime("Cannot assign index on " + (t === null ? "null" : typeof t) + " value.")) return; }
        }
        else if (i.op === "LOAD") stack.push(getVar(i.name));
        else if (i.op === "STORE") { const sv = stack.pop(); setVar(i.name, sv === undefined ? 0 : sv, Boolean(i.local)); }
        else if (i.op === "ADD") { const b = stack.pop(), a = stack.pop(); stack.push(SP.evalDiwaAdd(a, b)); }
        else if (i.op === "SUB") { const b = Number(stack.pop()), a = Number(stack.pop()); stack.push(a - b); }
        else if (i.op === "MUL") { const b = Number(stack.pop()), a = Number(stack.pop()); stack.push(a * b); }
        else if (i.op === "DIV") { const b = Number(stack.pop()), a = Number(stack.pop()); if (b === 0) { if (!failRuntime("Division by zero (" + a + " / 0).")) return; } else stack.push(a / b); }
        else if (i.op === "MOD") { const b = Number(stack.pop()), a = Number(stack.pop()); if (b === 0) { if (!failRuntime("Modulo by zero (" + a + " % 0).")) return; } else stack.push(a % b); }
        else if (i.op === "EQ") { const b = stack.pop(), a = stack.pop(); stack.push(a === b); }
        else if (i.op === "NEQ") { const b = stack.pop(), a = stack.pop(); stack.push(a !== b); }
        else if (i.op === "LT") { const b = Number(stack.pop()), a = Number(stack.pop()); stack.push(a < b); }
        else if (i.op === "LTE") { const b = Number(stack.pop()), a = Number(stack.pop()); stack.push(a <= b); }
        else if (i.op === "GT") { const b = Number(stack.pop()), a = Number(stack.pop()); stack.push(a > b); }
        else if (i.op === "GTE") { const b = Number(stack.pop()), a = Number(stack.pop()); stack.push(a >= b); }
        else if (i.op === "AND") { const b = Boolean(stack.pop()), a = Boolean(stack.pop()); stack.push(a && b); }
        else if (i.op === "OR") { const b = Boolean(stack.pop()), a = Boolean(stack.pop()); stack.push(a || b); }
        else if (i.op === "NOT") stack.push(!Boolean(stack.pop()));
        else if (i.op === "NEG") stack.push(-Number(stack.pop()));
        else if (i.op === "JMP") ip = i.addr;
        else if (i.op === "JMP_IF_FALSE") { if (!stack.pop()) ip = i.addr; }
        else if (i.op === "TRY_PUSH") tryStack.push({ catchAddr: i.catchAddr, stackDepth: stack.length, callDepth: callStack.length, localsDepth: locals.length });
        else if (i.op === "TRY_POP") tryStack.pop();
        else if (i.op === "THROW") {
          const raw = stack.pop();
          const msg = (raw === undefined || raw === null) ? "Runtime error" : fmt(raw);
          if (!failRuntime(msg)) return;
        }
        else if (i.op === "MAKE_CLOSURE") {
          const topEnv = locals[locals.length - 1] || null;
          const closure = topEnv ? { __diwa_fn: i.fnName, __diwa_env: topEnv } : { __diwa_fn: i.fnName };
          if (i.bindName) setVar(i.bindName, closure, true);
          else stack.push(closure);
        }
        else if (i.op === "CALL_FN") {
          let targetName = i.name, closureRef = null, fn = null;
          const candidate = getVar(i.name);
          if (SP.isDiwaFnRef(candidate) && PROGRAM.functions && PROGRAM.functions[candidate.__diwa_fn]) {
            closureRef = candidate;
            targetName = candidate.__diwa_fn;
            fn = PROGRAM.functions[targetName];
          } else if (PROGRAM.functions && PROGRAM.functions[targetName]) {
            fn = PROGRAM.functions[targetName];
          }
          if (!fn) { if (!failRuntime('Undefined function "' + i.name + '".')) return; }
          if (callStack.length >= 256) { if (!failRuntime('Maximum call stack depth (256) exceeded calling "' + targetName + '".')) return; }
          const vars = {}, args = [];
          for (let k = 0; k < i.argc; k++) { const v = stack.pop(); args.unshift(v === undefined ? 0 : v); }
          fn.params.forEach((p, idx) => vars[p] = args[idx] === undefined ? 0 : args[idx]);
          locals.push({ vars, parent: (closureRef && closureRef.__diwa_env) || null });
          callStack.push(ip); ip = fn.entryAddr + fn.params.length;
        }
        else if (i.op === "MAKE_BUTTON") {
          const dis = i.hasDisabled ? Boolean(stack.pop()) : false;
          const bArgsRaw = i.hasArgs ? stack.pop() : undefined;
          const bArgs = Array.isArray(bArgsRaw) ? [...bArgsRaw] : (bArgsRaw !== undefined ? [bArgsRaw] : []);
          const bId = i.hasId ? fmt(stack.pop() ?? "") : "";
          const lbl = fmt(stack.pop() ?? "");
          let btnHandler = i.handler;
          const topEnv = locals[locals.length - 1] || null;
          if (!(PROGRAM.functions && PROGRAM.functions[btnHandler])) {
            const candidate = getVar(btnHandler);
            if (SP.isDiwaFnRef(candidate)) btnHandler = candidate;
          } else if (topEnv && btnHandler.startsWith("__diwa_btn_")) {
            btnHandler = { __diwa_fn: btnHandler, __diwa_env: topEnv };
          }
          upsertUiButton(bId, lbl, btnHandler, bArgs, dis);
        }
        else if (i.op === "RET") { locals.pop(); const r = callStack.pop(); if (r === undefined) { render(); return; } ip = r; }
        else if (i.op === "POP") stack.pop();
        else if (i.op === "HALT") { render(${JSON.stringify(defaultEmptyMsg)}); return; }
        else if (i.op === "CALL_BUILTIN") {
          const args = []; for (let k = 0; k < i.argc; k++) args.unshift(stack.pop());
          const n = (idx, d=0) => Number(args[idx] ?? d), s = (idx, d="") => args[idx] === undefined ? d : fmt(args[idx]);
          if (i.name === "input") {
            const p = i.argc > 0 ? fmt(args[0]) : ${JSON.stringify(defaultPrompt)};
            suspended = { mode: "input", ip, stack, callStack, tryStack };
            promptLabel.textContent = p;
            form.classList.add("open");
            promptInput.focus();
            render();
            return;
          }
          else if (i.name === "get_key") {
            const p = i.argc > 0 ? fmt(args[0]) : ${JSON.stringify(defaultKeyPrompt)};
            suspended = { mode: "key", ip, stack, callStack, tryStack };
            keyPrompt.textContent = p;
            keyBanner.classList.add("open");
            render();
            return;
          }
          else if (i.name === "wait") {
            const rawMs = n(0, 0), ms = Number.isFinite(rawMs) ? Math.max(0, Math.min(30000, Math.round(rawMs))) : 0;
            virtualDelayMs += ms;
            if (ms > 0) {
              render();
              setTimeout(() => { stack.push(0); execLoop(ip, stack, callStack, tryStack); }, ms);
              return;
            }
            stack.push(0);
          }
          else if (i.name === "import_save") {
            const p = i.argc > 0 ? fmt(args[0]) : ${JSON.stringify(defaultImportPrompt)};
            suspended = { mode: "import_file", ip, stack, callStack, tryStack };
            importPrompt.textContent = p;
            importBar.classList.add("open");
            render();
            return;
          }
          else if (i.name === "to_number") {
            const conv = SP.strictToNumber(args[0]);
            if (!conv.ok) { if (!failRuntime(conv.message)) return; }
            else stack.push(conv.value);
          }
          else if (i.name === "assert") {
            if (!Boolean(args[0])) {
              const msg = args.length >= 2 ? fmt(args[1]) : "Assertion failed.";
              if (!failRuntime(msg)) return;
            } else {
              stack.push(true);
            }
          }
          else if (i.name === "to_text") stack.push(SP.evalDiwaPureBuiltin("to_text", args).value);
          else if (i.name === "print") { entries.push({ kind: "text", text: args.map(v => fmt(v)).join(" "), color: activeColor }); entriesDirty = true; stack.push(0); }
          else if (i.name === "print_color") {
            if (IS_WEBSITE_MODE) {
              if (args.length <= 1) {
                const rawC = args.length === 1 ? fmt(args[0]) : "";
                const cssC = resolveCssColor(rawC);
                if (cssC === null) {
                  entries.push({ kind: "error", text: 'Mali: hindi tamang kulay ang "' + rawC + '". Subukan ang "green", "white", "red", "berde", o #hex.' });
                  entriesDirty = true;
                } else {
                  activeColor = cssC;
                }
              } else {
                const rawC = fmt(args[0]);
                const cssC = resolveCssColor(rawC);
                const msg = args.slice(1).map(v => fmt(v)).join(" ");
                if (cssC === null) {
                  entries.push({ kind: "error", text: 'Mali: hindi tamang kulay ang "' + rawC + '".' });
                  entries.push({ kind: "text", text: msg, color: activeColor });
                } else {
                  entries.push({ kind: "text", text: msg, color: cssC });
                }
                entriesDirty = true;
              }
            } else {
              if (args.length <= 1) activeColor = args.length === 1 ? fmt(args[0]).trim() : "";
              else { entries.push({ kind: "text", text: args.slice(1).map(v => fmt(v)).join(" "), color: fmt(args[0]) }); entriesDirty = true; }
            }
            stack.push(0);
          }
          else if (i.name === "web_title") {
            const msg = args.map(v => fmt(v)).join(" ");
            entries.push(IS_WEBSITE_MODE ? { kind: "title", text: msg, color: activeColor } : { kind: "text", text: "[Pamagat] " + msg, color: activeColor || "yellow" });
            entriesDirty = true;
            stack.push(0);
          }
          else if (i.name === "web_paragraph") { entries.push({ kind: "text", text: args.map(v => fmt(v)).join(" "), color: activeColor }); entriesDirty = true; stack.push(0); }
          else if (i.name === "web_image") {
            if (IS_WEBSITE_MODE) {
              const check = safeImageUrl(s(0, ""));
              if (!check.ok) entries.push({ kind: "error", text: check.err });
              else entries.push({ kind: "image", src: check.src, alt: args.length >= 2 ? s(1, "") : "" });
            } else {
              entries.push({ kind: "text", text: "[Larawan: " + (args.length >= 2 && s(1, "") ? s(1, "") : s(0, "")) + "]", color: "cyan" });
            }
            entriesDirty = true;
            stack.push(0);
          }
          else if (i.name === "clear_screen") { entries.length = 0; uiEls.clear(); entriesDirty = true; stack.push(0); }
          else if (i.name === "play_sound") { playSound(typeof args[0] === "number" ? args[0] : s(0, "click"), args.length >= 2 ? n(1, 150) : undefined); stack.push(0); }
          else if (i.name === "type_of") stack.push(SP.evalDiwaPureBuiltin("type_of", args).value);
          else if (i.name === "len") stack.push(SP.evalDiwaPureBuiltin("len", args).value);
          else if (i.name === "push") stack.push(SP.evalDiwaPureBuiltin("push", args).value);
          else if (i.name === "pop") stack.push(SP.evalDiwaPureBuiltin("pop", args).value);
          else if (i.name === "pick_random") stack.push(SP.evalDiwaPureBuiltin("pick_random", args).value);
          else if (i.name === "remove_at") stack.push(SP.evalDiwaPureBuiltin("remove_at", args).value);
          else if (i.name === "delete_key") stack.push(SP.evalDiwaPureBuiltin("delete_key", args).value);
          else if (i.name === "contains") stack.push(SP.evalDiwaPureBuiltin("contains", args).value);
          else if (i.name === "split") stack.push(SP.evalDiwaPureBuiltin("split", args).value);
          else if (i.name === "join") stack.push(SP.evalDiwaPureBuiltin("join", args).value);
          else if (i.name === "slice") stack.push(SP.evalDiwaPureBuiltin("slice", args).value);
          else if (i.name === "repeat_text") stack.push(SP.evalDiwaPureBuiltin("repeat_text", args).value);
          else if (i.name === "progress_bar") stack.push(SP.evalDiwaPureBuiltin("progress_bar", args).value);
          else if (i.name === "upper") stack.push(SP.evalDiwaPureBuiltin("upper", args).value);
          else if (i.name === "lower") stack.push(SP.evalDiwaPureBuiltin("lower", args).value);
          else if (i.name === "trim") stack.push(SP.evalDiwaPureBuiltin("trim", args).value);
          else if (i.name === "replace") stack.push(SP.evalDiwaPureBuiltin("replace", args).value);
          else if (i.name === "sort") stack.push(SP.evalDiwaPureBuiltin("sort", args).value);
          else if (i.name === "reverse") stack.push(SP.evalDiwaPureBuiltin("reverse", args).value);
          else if (i.name === "keys") stack.push(SP.evalDiwaPureBuiltin("keys", args).value);
          else if (i.name === "index_of") stack.push(SP.evalDiwaPureBuiltin("index_of", args).value);
          else if (i.name === "starts_with") stack.push(SP.evalDiwaPureBuiltin("starts_with", args).value);
          else if (i.name === "ends_with") stack.push(SP.evalDiwaPureBuiltin("ends_with", args).value);
          else if (i.name === "range") stack.push(SP.evalDiwaPureBuiltin("range", args).value);
          else if (i.name === "make_dict") stack.push(SP.evalDiwaPureBuiltin("make_dict", args).value);
          else if (i.name === "make_list") stack.push(SP.evalDiwaPureBuiltin("make_list", args).value);
          else if (i.name === "open_file") stack.push(vfsOpenFile(s(0, ""), args.length >= 2 ? s(1, "rw") : "rw"));
          else if (i.name === "write") {
            if (args.length <= 1) { entries.push({ kind: "text", text: args.map(v => fmt(v)).join(" "), color: activeColor }); entriesDirty = true; stack.push(0); }
            else stack.push(vfsWriteFile(args[0], args.slice(1).map(v => fmt(v)).join(" ")));
          }
          else if (i.name === "run_linux") stack.push(runLinuxCmd(s(0, ""), () => { entries.length = 0; uiEls.clear(); entriesDirty = true; }));
          else if (i.name === "help") stack.push(formatHelp(args.length > 0 ? s(0, "") : undefined, args.length >= 2 ? s(1, "") : undefined));
          else if (i.name === "print_if_nonempty") {
            const txt = args.length > 0 ? fmt(args[0]) : "";
            if (txt.length > 0) { entries.push({ kind: "text", text: txt, color: activeColor }); entriesDirty = true; }
            stack.push(0);
          }
          else if (i.name === "read") {
            if (args.length === 0) {
              suspended = { mode: "input", ip, stack, callStack, tryStack };
              promptLabel.textContent = ${JSON.stringify(defaultPrompt)};
              form.classList.add("open");
              promptInput.focus();
              render();
              return;
            }
            const first = args[0];
            if (isDict(first) && typeof first.path === "string") {
              const r = first.path ? resolveVfsPath(vfs.cwd, first.path) : "";
              stack.push(r && vfs.files.has(r) ? vfs.files.get(r) : null);
            } else {
              const rawStr = fmt(first), r = resolveVfsPath(vfs.cwd, rawStr);
              if (vfs.files.has(r)) stack.push(vfs.files.get(r));
              else if (isLikelyFilePath(rawStr)) stack.push(null);
              else {
                suspended = { mode: "input", ip, stack, callStack, tryStack };
                promptLabel.textContent = rawStr || ${JSON.stringify(defaultPrompt)};
                form.classList.add("open");
                promptInput.focus();
                render();
                return;
              }
            }
          }
          else if (i.name === "run_fn") {
            if (args.length === 0) {
              const entryName = (PROGRAM.functions && PROGRAM.functions.main) ? "main" : ((PROGRAM.functions && PROGRAM.functions.simula) ? "simula" : null);
              if (entryName) {
                const fn = PROGRAM.functions[entryName], vars = {};
                fn.params.forEach(p => { vars[p] = 0; });
                locals.push({ vars, parent: null }); callStack.push(ip); ip = fn.entryAddr + fn.params.length;
                continue;
              }
              stack.push(true);
            } else {
              const closureRef = SP.isDiwaFnRef(args[0]) ? args[0] : null;
              const rawName = closureRef ? closureRef.__diwa_fn : SP.unwrapDiwaFnName(args[0]);
              const fnName = Object.prototype.hasOwnProperty.call(BUILTIN_ALIAS_MAP, rawName) ? BUILTIN_ALIAS_MAP[rawName] : rawName, fnArgs = args.slice(1), fn = PROGRAM.functions && PROGRAM.functions[rawName];
              if (fn) {
                if (callStack.length >= 256) { if (!failRuntime('Maximum call stack depth (256) exceeded calling "' + rawName + '".')) return; }
                const vars = {};
                fn.params.forEach((p, idx) => { vars[p] = fnArgs[idx] === undefined ? 0 : fnArgs[idx]; });
                locals.push({ vars, parent: (closureRef && closureRef.__diwa_env) || null });
                callStack.push(ip); ip = fn.entryAddr + fn.params.length;
                continue;
              }
              const sp = resolveVfsPath(vfs.cwd, rawName);
              if (vfs.files.has(sp)) stack.push(runLinuxCmd(vfs.files.get(sp), () => { entries.length = 0; uiEls.clear(); entriesDirty = true; }));
              else if (EXTENDED_BUILTINS.has(fnName)) dispatchExtendedBuiltin(fnName, fnArgs, stack);
              else stack.push(null);
            }
          }
          else if (i.name === "fetch_online") {
            const rawU = args.length > 0 ? fmt(args[0]).trim() : "", destP = args.length >= 2 ? fmt(args[1]).trim() : "";
            const saveD = txt => { if (destP) { const r = resolveVfsPath(vfs.cwd, destP); ensureVfsParentDirs(r); vfs.files.set(r, txt); } };
            if (!rawU || /^(javascript|vbscript|data|file):/i.test(rawU)) { stack.push(null); }
            else {
              const vData = resolveVirtualEndpoint(rawU);
              if (vData !== null) { onlineCache.set(rawU, vData); saveD(vData); stack.push(vData); }
              else if (onlineCache.has(rawU)) { const c = onlineCache.get(rawU); saveD(c); stack.push(c); }
              else if (typeof fetch === "function") {
                render();
                fetch(rawU).then(res => res.ok ? res.text() : null).then(txt => {
                  if (txt !== null) { onlineCache.set(rawU, txt); saveD(txt); }
                  stack.push(txt); execLoop(ip, stack, callStack, tryStack);
                }).catch(() => { stack.push(null); execLoop(ip, stack, callStack, tryStack); });
                return;
              } else stack.push(null);
            }
          }
          else if (i.name === "ui_label") stack.push(upsertUiLabel(s(0,""), args.length >= 2 ? s(1,"") : "", args.length >= 3 && args[2] !== null ? s(2,"") : undefined));
          else if (i.name === "set_text") stack.push(updateUiText(s(0,""), args.length >= 2 ? args[1] : "", args.length >= 3 && args[2] !== null ? s(2,"") : undefined));
          else if (i.name === "set_button") stack.push(updateUiButton(s(0,""), args.length >= 2 ? args[1] : undefined, args.length >= 3 ? args[2] : undefined));
          else if (i.name === "list_wifi") stack.push(listWifi());
          else if (i.name === "connect_wifi") stack.push(connectWifi(args.length >= 1 ? s(0,"") : undefined, args.length >= 2 ? s(1,"") : undefined));
          else if (i.name === "unzip") stack.push(s(0,"") ? unzipToVfs(s(0,""), args.length >= 2 ? s(1,"") : undefined) : []);
          else if (i.name === "open_web") {
            const chk = sanitizeWebUrl(s(0,""));
            if (!chk.safe) { stack.push(null); }
            else { entries.push(IS_WEBSITE_MODE ? { kind: "weblink", url: chk.url } : { kind: "text", text: "[Web Link] " + chk.url, href: chk.url, color: "cyan" }); entriesDirty = true; stack.push(chk.url); }
          }
          else if (i.name === "add_menu_item") stack.push(addMenuItem(s(0,""), args.length >= 2 ? args[1] : ""));
          else if (i.name === "remove_menu_item") stack.push(removeMenuItem(s(0,"")));
          else if (i.name === "version_check") stack.push(versionCheck(args));
          else if (i.name === "protect") stack.push(execProtect(args));
          else if (i.name === "goto_target") {
            const closureRef = SP.isDiwaFnRef(args[0]) ? args[0] : null;
            const target = closureRef ? closureRef.__diwa_fn : args[0];
            if (typeof target === "string" && PROGRAM.functions && PROGRAM.functions[target]) {
              const fn = PROGRAM.functions[target], fnArgs = args.slice(1);
              if (callStack.length >= 256) { if (!failRuntime('Maximum call stack depth (256) exceeded calling "' + target + '".')) return; }
              const vars = {};
              fn.params.forEach((p, idx) => { vars[p] = fnArgs[idx] === undefined ? 0 : fnArgs[idx]; });
              locals.push({ vars, parent: (closureRef && closureRef.__diwa_env) || null });
              callStack.push(ip); ip = fn.entryAddr + fn.params.length;
              continue;
            } else if (typeof target === "string") {
              const r = resolveVfsPath(vfs.cwd, target);
              if (vfs.dirs.has(r)) { vfs.cwd = r; stack.push(vfs.cwd); }
              else if (target.startsWith("#") || /^https?:\\/\\//i.test(target)) {
                if (IS_WEBSITE_MODE && target.startsWith("#")) { render(); const el = document.querySelector(target); if (el) el.scrollIntoView({ behavior: "smooth" }); }
                else { entries.push({ kind: "text", text: "[Punta: " + target + "]", color: IS_WEBSITE_MODE ? activeColor : "cyan" }); entriesDirty = true; }
                stack.push(target);
              } else stack.push(null);
            } else stack.push(null);
          }
          else if (i.name === "save_data") { saveWrite(s(0, "default"), JSON.stringify(args.length >= 2 ? args[1] : null)); stack.push(true); }
          else if (i.name === "load_data") { const raw = saveRead(s(0, "default")); if (raw === null) stack.push(null); else { try { stack.push(JSON.parse(raw)); } catch { stack.push(raw); } } }
          else if (i.name === "has_save") stack.push(saveHas(s(0, "default")));
          else if (i.name === "delete_save") stack.push(saveDel(s(0, "default")));
          else if (i.name === "export_save") {
            const k = s(0, "diwa-save"), fn = k.endsWith(".json") ? k : k + ".diwasave.json";
            let payload = null;
            if (args.length >= 2) payload = args[1];
            else { const raw = saveRead(k); if (raw !== null) { try { payload = JSON.parse(raw); } catch { payload = raw; } } }
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
            const url = URL.createObjectURL(blob), a = document.createElement("a");
            a.href = url; a.download = fn; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
            stack.push(true);
          }
          else if (i.name === "to_json") stack.push(SP.evalDiwaPureBuiltin("to_json", args).value);
          else if (i.name === "from_json") stack.push(SP.evalDiwaPureBuiltin("from_json", args).value);
          else if (i.name === "time_now") stack.push(SP.evalDiwaPureBuiltin("time_now", args).value);
          else if (i.name === "date_now") stack.push(SP.evalDiwaPureBuiltin("date_now", args).value);
          else if (i.name === "timestamp_ms") stack.push(SP.evalDiwaPureBuiltin("timestamp_ms", args).value);
          else if (i.name === "start_timer") { timerStartMs = performance.now(); virtualDelayMs = 0; stack.push(0); }
          else if (i.name === "elapsed_ms") stack.push(Math.max(0, Math.round(performance.now() - timerStartMs + virtualDelayMs)));
          else if (i.name === "sin") stack.push(SP.evalDiwaPureBuiltin("sin", args).value);
          else if (i.name === "cos") stack.push(SP.evalDiwaPureBuiltin("cos", args).value);
          else if (i.name === "tan") stack.push(SP.evalDiwaPureBuiltin("tan", args).value);
          else if (i.name === "abs") stack.push(SP.evalDiwaPureBuiltin("abs", args).value);
          else if (i.name === "sqrt") stack.push(SP.evalDiwaPureBuiltin("sqrt", args).value);
          else if (i.name === "floor") stack.push(SP.evalDiwaPureBuiltin("floor", args).value);
          else if (i.name === "ceil") stack.push(SP.evalDiwaPureBuiltin("ceil", args).value);
          else if (i.name === "round") stack.push(SP.evalDiwaPureBuiltin("round", args).value);
          else if (i.name === "pow") stack.push(SP.evalDiwaPureBuiltin("pow", args).value);
          else if (i.name === "log") stack.push(SP.evalDiwaPureBuiltin("log", args).value);
          else if (i.name === "min") stack.push(SP.evalDiwaPureBuiltin("min", args).value);
          else if (i.name === "max") stack.push(SP.evalDiwaPureBuiltin("max", args).value);
          else if (i.name === "clamp") stack.push(SP.evalDiwaPureBuiltin("clamp", args).value);
          else if (i.name === "rand") stack.push(SP.evalDiwaPureBuiltin("rand", args).value);
          else if (i.name === "rand_int") stack.push(SP.evalDiwaPureBuiltin("rand_int", args).value);
          else if (i.name === "canvas_create") { const ctx = ensureCanvas(n(0,360), n(1,240), args.length>=3?normColor(s(2,""),"#0f172a"):"#0f172a"); if(ctx){ctx.fillStyle=canvasBg;ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);} stack.push(true); }
          else if (i.name === "canvas_clear") { canvasOp("clear", args); stack.push(true); }
          else if (i.name === "draw_rect") { canvasOp("rect", args); stack.push(true); }
          else if (i.name === "draw_circle") { canvasOp("circle", args); stack.push(true); }
          else if (i.name === "draw_line") { canvasOp("line", args); stack.push(true); }
          else if (i.name === "draw_text") { canvasOp("text", args); stack.push(true); }
          else if (i.name === "draw_sprite") { canvasOp("sprite", args); stack.push(true); }
          else if (i.name === "animate_loop") { startAnimate(args[0], n(1,30), (target,dt)=>{ invokeResolvedFn(SP.isDiwaFnRef(target) ? target : SP.unwrapDiwaFnName(target), [dt]); }); stack.push(true); }
          else if (i.name === "stop_animate") { stopAnimate(); stack.push(true); }
          else if (i.name === "collide_rect") stack.push(SP.evalDiwaPureBuiltin("collide_rect", args).value);
          else if (i.name === "collide_circle") stack.push(SP.evalDiwaPureBuiltin("collide_circle", args).value);
          else if (i.name === "physics_step") stack.push(SP.evalDiwaPureBuiltin("physics_step", args).value);
          else if (i.name === "lerp") stack.push(SP.evalDiwaPureBuiltin("lerp", args).value);
          else if (i.name === "distance") stack.push(SP.evalDiwaPureBuiltin("distance", args).value);
          else if (i.name === "play_music") { startMusic(s(0,"adventure"), n(1,120), args.length>=3?Boolean(args[2]):true); stack.push(true); }
          else if (i.name === "stop_music") { stopMusic(); stack.push(true); }
          else if (i.name === "pointer_state") stack.push(readPointerState());
          else if (i.name === "mouse_x") stack.push(ptr.x);
          else if (i.name === "mouse_y") stack.push(ptr.y);
          else if (i.name === "is_pointer_down") stack.push(ptr.down);
          else if (i.name === "is_key_down") stack.push(isKeyDown(args.length >= 1 ? s(0,"") : undefined));
          else if (i.name === "key_pressed") stack.push(isKeyPressed(args.length >= 1 ? s(0,"") : undefined));
          else if (i.name === "notify") { pushNotify(s(0,"Paalala"), s(1,""), s(2,"info"), n(3,0)); stack.push(true); }
          else if (i.name === "draw_chart") stack.push(addChart(args));
          else {
            const pureRes = SP.evalDiwaPureBuiltin(i.name, args);
            stack.push(pureRes.handled ? pureRes.value : 0);
          }
        }
      }
      render();
    }
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!suspended || suspended.mode !== "input") return;
      const val = promptInput.value;
      if (!IS_WEBSITE_MODE) {
        entries.push({ kind: "text", text: (promptLabel.textContent ? promptLabel.textContent + " " : "> ") + val });
        entriesDirty = true;
      }
      promptInput.value = "";
      form.classList.remove("open");
      const s = suspended; suspended = null;
      s.stack.push(val);
      execLoop(s.ip, s.stack, s.callStack, s.tryStack);
    });
    window.addEventListener("keydown", e => {
      if (!suspended || suspended.mode !== "key") return;
      if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      e.preventDefault();
      keyBanner.classList.remove("open");
      const s = suspended; suspended = null;
      s.stack.push(e.key);
      execLoop(s.ip, s.stack, s.callStack, s.tryStack);
    });
    importBtn.addEventListener("click", () => importFileInput.click());
    importFileInput.addEventListener("change", async () => {
      if (!suspended || suspended.mode !== "import_file") return;
      const file = importFileInput.files && importFileInput.files[0];
      importFileInput.value = "";
      if (!file) return;
      let parsed = null;
      try { parsed = JSON.parse(await file.text()); } catch { parsed = null; }
      importBar.classList.remove("open");
      const s = suspended; suspended = null;
      s.stack.push(parsed);
      execLoop(s.ip, s.stack, s.callStack, s.tryStack);
    });
    importCancelBtn.addEventListener("click", () => {
      if (!suspended || suspended.mode !== "import_file") return;
      importBar.classList.remove("open");
      const s = suspended; suspended = null;
      s.stack.push(null);
      execLoop(s.ip, s.stack, s.callStack, s.tryStack);
    });
    execLoop(PROGRAM.startEntry, [], [], []);
  `;
}

function buildWebsiteModeHtml(
  prog: BytecodeProgram,
  programTitle: string,
  appLanguage?: string,
  assets?: Record<string, string>
): string {
  const safeTitle = escapeHtml(programTitle);
  const htmlLang = resolveDiwaHelpLang(appLanguage);
  const vmScript = buildSharedWebVmJs(prog, "website", appLanguage, assets);

  return `<!doctype html>
<html lang="${htmlLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle} — Diwa Website</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0F172A;
      color: #F8FAFC;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      min-height: 100vh;
      padding: 28px 18px 48px;
      line-height: 1.65;
    }
    .diwa-shell {
      max-width: 760px;
      margin: 0 auto;
    }
    #app {
      background: #111827;
      border: 1px solid #1E293B;
      border-radius: 14px;
      padding: 26px 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-height: 180px;
      box-shadow: 0 18px 44px rgba(0, 0, 0, 0.35);
    }
    .diwa-title {
      font-size: clamp(1.5rem, 3vw, 2.1rem);
      font-weight: 700;
      line-height: 1.25;
      letter-spacing: -0.01em;
    }
    .diwa-subtitle {
      font-size: clamp(1.15rem, 2.2vw, 1.45rem);
      font-weight: 600;
      line-height: 1.3;
      margin-top: 6px;
    }
    .diwa-text {
      font-size: 1rem;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .diwa-dark-badge {
      background: #F8FAFC;
      padding: 4px 10px;
      border-radius: 6px;
      align-self: flex-start;
    }
    .diwa-btn-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .diwa-btn {
      align-self: flex-start;
      background: #F59E0B;
      color: #0F172A;
      border: 0;
      padding: 10px 18px;
      border-radius: 9px;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.08s ease, background-color 0.15s ease;
    }
    .diwa-btn:hover:not(:disabled) { background: #FBBF24; }
    .diwa-btn:active:not(:disabled) { transform: translateY(1px); }
    .diwa-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .diwa-figure {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .diwa-img {
      max-width: 100%;
      height: auto;
      max-height: 420px;
      object-fit: contain;
      border-radius: 10px;
      border: 1px solid #334155;
      background: #0B1120;
    }
    .diwa-caption {
      font-size: 0.85rem;
      color: #94A3B8;
    }
    .diwa-empty {
      color: #94A3B8;
      font-size: 0.95rem;
    }
    .diwa-error {
      background: rgba(239, 68, 68, 0.12);
      border: 1px solid rgba(248, 113, 113, 0.45);
      color: #FCA5A5;
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 0.9rem;
    }
    .bar {
      display: none;
      gap: 8px;
      margin-top: 14px;
      align-items: center;
      flex-wrap: wrap;
      background: #111827;
      border: 1px solid #1E293B;
      border-radius: 10px;
      padding: 12px 14px;
    }
    .bar.open { display: flex; }
    label, .notice { color: #FBBF24; font-size: 0.9rem; font-weight: 600; }
    input[type="text"], input:not([type]) {
      flex: 1;
      min-width: 180px;
      background: #0F172A;
      border: 1px solid #334155;
      color: #F8FAFC;
      padding: 8px 10px;
      border-radius: 7px;
      font-family: inherit;
    }
    .bar button {
      background: #F59E0B;
      color: #0F172A;
      border: 0;
      padding: 8px 14px;
      border-radius: 7px;
      font-weight: 700;
      cursor: pointer;
    }
    .menu-bar {
      display: none;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;
      padding: 10px 12px;
      background: #111827;
      border: 1px solid #1E293B;
      border-radius: 10px;
    }
    .menu-bar.open { display: flex; }
    .menu-btn {
      background: #1E293B;
      color: #F8FAFC;
      border: 1px solid #334155;
      padding: 6px 12px;
      border-radius: 7px;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
    }
    .menu-btn:hover { background: #334155; }
    .diwa-weblink {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #38BDF8;
      background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.3);
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 0.9rem;
      text-decoration: underline;
      align-self: flex-start;
    }
    input[type="file"] { display: none; }
    .stage-stack { display: flex; flex-direction: column; gap: 12px; margin-bottom: 12px; }
    .toast-stack { display: none; flex-direction: column; gap: 6px; }
    .diwa-toast { background: #1e293b; border: 1px solid #38bdf8; color: #f8fafc; padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; }
    .canvas-wrap { display: none; background: #090d16; border: 1px solid #1e293b; border-radius: 10px; padding: 10px; text-align: center; }
    .canvas-wrap canvas { max-width: 100%; height: auto; touch-action: none; border-radius: 6px; }
    .charts-wrap { display: none; flex-direction: column; gap: 10px; }
    .diwa-chart-card { background: #111827; border: 1px solid #1e293b; border-radius: 10px; padding: 12px; }
    .diwa-chart-title { font-size: 0.85rem; font-weight: 600; margin-bottom: 8px; }
  </style>
</head>
<body>
  <div class="diwa-shell">
    <nav id="menuBar" class="menu-bar" aria-label="App Menu"></nav>
    <div class="stage-stack">
      <div id="toastStack" class="toast-stack"></div>
      <div id="diwaCanvasWrap" class="canvas-wrap"><canvas id="diwaCanvas" width="360" height="240"></canvas></div>
      <div id="diwaCharts" class="charts-wrap"></div>
    </div>
    <main id="app" class="diwa-site" data-diwa-mode="website"></main>
    <form id="promptForm" class="bar">
      <label id="promptLabel" for="promptInput"></label>
      <input id="promptInput" autocomplete="off" />
      <button type="submit">Ipadala</button>
    </form>
    <div id="keyBanner" class="bar"><span id="keyPrompt" class="notice"></span></div>
    <div id="importBar" class="bar">
      <span id="importPrompt" class="notice"></span>
      <input id="importFileInput" type="file" accept=".json,.diwasave.json,application/json" />
      <button id="importBtn" type="button">Pumili ng Save File</button>
      <button id="importCancelBtn" type="button">Kanselahin</button>
    </div>
  </div>
  <script>${vmScript}</script>
</body>
</html>`;
}

export function buildStandaloneWebHtml(
  compiled: CompileResult,
  programTitle = "Diwa",
  options?: WebHtmlOptions
): string {
  const prog: BytecodeProgram = compiled.bytecode ?? {
    instructions: [],
    startEntry: 0,
    functions: {},
  };
  if (options?.webMode === "website") {
    return buildWebsiteModeHtml(prog, programTitle, options?.appLanguage, options?.assets);
  }
  const safeTitle = escapeHtml(programTitle);
  const htmlLang = resolveDiwaHelpLang(options?.appLanguage);
  const vmScript = buildSharedWebVmJs(prog, "console", options?.appLanguage, options?.assets);

  return `<!doctype html>
<html lang="${htmlLang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle} — Diwa</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0B0E14; color: #E2E8F0; font-family: ui-monospace, monospace; padding: 24px; line-height: 1.6; }
    h1 { font-family: system-ui, sans-serif; font-size: 15px; color: #FBBF24; margin-bottom: 12px; }
    #out { background: #10151F; border: 1px solid #1E293B; border-radius: 8px; padding: 16px; white-space: pre-wrap; min-height: 140px; font-size: 13px; }
    .line { min-height: 1.4em; }
    .c-red { color: #F87171; }
    .c-green { color: #4ADE80; }
    .c-yellow { color: #FACC15; }
    .c-blue { color: #60A5FA; }
    .c-cyan { color: #22D3EE; }
    .c-purple { color: #C084FC; }
    .c-orange { color: #FB923C; }
    .c-pink { color: #F472B6; }
    .c-gray { color: #94A3B8; }
    .c-white { color: #F8FAFC; }
    .bar { display: none; gap: 8px; margin-top: 12px; align-items: center; flex-wrap: wrap; }
    .bar.open { display: flex; }
    label, .notice { color: #FBBF24; font-size: 13px; }
    input[type="text"], input:not([type]) { flex: 1; background: #0B0E14; border: 1px solid #334155; color: #F8FAFC; padding: 8px 10px; border-radius: 6px; font-family: inherit; }
    button { background: #FBBF24; color: #0B0E14; border: 0; padding: 8px 14px; border-radius: 6px; font-weight: 600; cursor: pointer; }
    .diwa-btn { display: inline-flex; align-items: center; background: #F59E0B; color: #0B0E14; border: 0; padding: 6px 12px; margin: 4px 6px 4px 0; border-radius: 6px; font-family: system-ui, sans-serif; font-size: 12px; font-weight: 700; cursor: pointer; }
    .diwa-btn:hover:not(:disabled) { background: #FBBF24; }
    .diwa-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .menu-bar { display: none; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
    .menu-bar.open { display: flex; }
    .menu-btn { background: #1E293B; color: #F8FAFC; border: 1px solid #334155; padding: 5px 10px; border-radius: 6px; font-size: 12px; font-weight: 600; cursor: pointer; }
    .menu-btn:hover { background: #334155; }
    .diwa-weblink { color: #22D3EE; text-decoration: underline; }
    input[type="file"] { display: none; }
    .stage-stack { display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px; }
    .toast-stack { display: none; flex-direction: column; gap: 6px; }
    .diwa-toast { background: #1e293b; border: 1px solid #38bdf8; color: #f8fafc; padding: 8px 12px; border-radius: 6px; font-size: 12px; }
    .canvas-wrap { display: none; background: #090d16; border: 1px solid #1e293b; border-radius: 8px; padding: 10px; text-align: center; }
    .canvas-wrap canvas { max-width: 100%; height: auto; touch-action: none; border-radius: 4px; }
    .charts-wrap { display: none; flex-direction: column; gap: 8px; }
    .diwa-chart-card { background: #10151F; border: 1px solid #1e293b; border-radius: 8px; padding: 10px; }
    .diwa-chart-title { font-size: 12px; font-weight: 600; margin-bottom: 6px; }
  </style>
</head>
<body>
  <h1>${safeTitle} — Diwa Console</h1>
  <nav id="menuBar" class="menu-bar" aria-label="App Menu"></nav>
  <div class="stage-stack">
    <div id="toastStack" class="toast-stack"></div>
    <div id="diwaCanvasWrap" class="canvas-wrap"><canvas id="diwaCanvas" width="360" height="240"></canvas></div>
    <div id="diwaCharts" class="charts-wrap"></div>
  </div>
  <div id="out"></div>
  <form id="promptForm" class="bar">
    <label id="promptLabel" for="promptInput"></label>
    <input id="promptInput" autocomplete="off" />
    <button type="submit">Submit</button>
  </form>
  <div id="keyBanner" class="bar"><span id="keyPrompt" class="notice"></span></div>
  <div id="importBar" class="bar">
    <span id="importPrompt" class="notice"></span>
    <input id="importFileInput" type="file" accept=".json,.diwasave.json,application/json" />
    <button id="importBtn" type="button">Choose Save File</button>
    <button id="importCancelBtn" type="button">Cancel</button>
  </div>
  <script>${vmScript}</script>
</body>
</html>`;
}

export function compileDiwaFileToTarget(
  sourceFilename: string,
  rawSource: string,
  targetId: CompileTargetId,
  options?: CompileTargetOptions
): CompiledFileArtifact {
  const normalized = rawSource.replace(/\r\n?/g, "\n");
  const compiled = compileDiwa(normalized, options);
  const baseName = deriveCompiledBaseName(sourceFilename);
  const spec = COMPILE_TARGET_SPECS[targetId];
  const outputFilename = `${baseName}${spec.extension}`;

  if (!compiled.success) {
    return {
      sourceFilename,
      baseName,
      targetId,
      outputFilename,
      mimeType: spec.mimeType,
      isBinary: spec.isBinary,
      content: "",
      previewText: compiled.errors
        .map((err) => `${err.line}:${err.column} — ${err.message}`)
        .join("\n"),
      sizeBytes: 0,
      success: false,
      errors: compiled.errors,
      detectedLanguages: compiled.detectedLanguages,
      instructionCount: compiled.metrics.instructionCount,
      compileTimeMs: compiled.metrics.compileTimeMs,
      compiled,
    };
  }

  let content: string | Uint8Array = "";
  let previewText = "";
  let sizeBytes = 0;

  if (targetId === "web") {
    const html = buildStandaloneWebHtml(compiled, baseName, {
      webMode: options?.webMode,
      appLanguage: options?.appLanguage,
      assets: options?.assets,
    });
    content = html;
    previewText = html;
    sizeBytes = new TextEncoder().encode(html).byteLength;
  } else if (targetId === "wasm") {
    const bytes = compiled.targets.wasm32.wasmBytes ?? new Uint8Array();
    const copyBytes = new Uint8Array(bytes.byteLength);
    copyBytes.set(bytes);
    content = copyBytes;
    previewText = `;; ${outputFilename} (${copyBytes.byteLength} bytes)\n${compiled.targets.wasm32.assembly}\n\n;; --- Binary .wasm Hex ---\n${compiled.targets.wasm32.hexDump}`;
    sizeBytes = copyBytes.byteLength;
  } else if (targetId === "windows") {
    const asm = `; Diwa Native Windows x86-64 Build Artifact (${sourceFilename})\n; Build: nasm -f win64 ${outputFilename} -o ${baseName}.obj && cl /O2 ${baseName}.obj diwa_rt_win.c\n\n${compiled.targets.x86_64.assembly}\n\n; --- Hex Machine Code Dump ---\n${compiled.targets.x86_64.hexDump}`;
    content = asm;
    previewText = asm;
    sizeBytes = new TextEncoder().encode(asm).byteLength;
  } else if (targetId === "macos") {
    const asm = `// Diwa Native macOS ARM64 Mach-O Build Artifact (${sourceFilename})\n// Build: clang -arch arm64 -O3 ${outputFilename} -o ${baseName}\n\n${compiled.targets.arm64.assembly}\n\n// --- Machine Code Words ---\n${compiled.targets.arm64.hexDump}`;
    content = asm;
    previewText = asm;
    sizeBytes = new TextEncoder().encode(asm).byteLength;
  } else if (targetId === "linux") {
    const ir = `; Diwa Linux ELF Target (${sourceFilename})\n; Compile: llc -filetype=obj -O3 ${outputFilename} -o ${baseName}.o && clang ${baseName}.o diwa_rt.c -lm -o ${baseName}\n\n${compiled.targets.llvm_ir.assembly}\n\n; --- x86-64 Disassembly ---\n${compiled.targets.x86_64.assembly}`;
    content = ir;
    previewText = ir;
    sizeBytes = new TextEncoder().encode(ir).byteLength;
  } else if (targetId === "mobile") {
    const wat = `;; Diwa Portable WASI / ARM64 Target (${sourceFilename})\n${compiled.targets.wasm32.assembly}\n\n;; --- Binary .wasm Hex (${compiled.targets.wasm32.byteSize} bytes) ---\n${compiled.targets.wasm32.hexDump}`;
    content = wat;
    previewText = wat;
    sizeBytes = new TextEncoder().encode(wat).byteLength;
  } else if (targetId === "app") {
    const entryName = options?.entryFilename || sourceFilename || "app.diwa";
    const entryFileId = "entry-main";
    const filesList = [{ id: entryFileId, name: entryName, code: normalized, updatedAt: Date.now() }];
    if (options?.files) {
      for (const [fname, fcode] of Object.entries(options.files)) {
        if (fname.toLowerCase() === entryName.toLowerCase()) continue;
        if (!/\.(diwa|txt)$/i.test(fname)) continue;
        filesList.push({ id: `mod-${filesList.length}`, name: fname, code: fcode, updatedAt: Date.now() });
      }
    }
    const seenDataUrls = new Set<string>();
    const assetsList: DiwaProjectAsset[] = [];
    if (options?.assets) {
      for (const [aname, adataUrl] of Object.entries(options.assets)) {
        if (!aname.includes(".") && seenDataUrls.has(adataUrl)) continue;
        const checked = validateAndNormalizeAssetDataUrl(aname, adataUrl);
        if (checked.ok && !seenDataUrls.has(checked.dataUrl)) {
          seenDataUrls.add(checked.dataUrl);
          assetsList.push({
            id: `asset-${assetsList.length}`,
            name: checked.name,
            mimeType: checked.mimeType,
            dataUrl: checked.dataUrl,
            sizeBytes: checked.sizeBytes,
          });
        }
      }
    }
    const bundleText = serializeProjectAsAppDiwa(
      {
        name: options?.projectName || baseName,
        dialect: options?.dialect || "Tagalog",
        code: normalized,
        files: filesList,
        assets: assetsList,
        entryFileId,
      },
      DIWA_RUNTIME_VERSION
    );
    content = bundleText;
    previewText = bundleText;
    sizeBytes = new TextEncoder().encode(bundleText).byteLength;
  } else {
    const bundle = JSON.stringify(
      {
        compiler: "Diwa",
        format: "diwac-bytecode-v1",
        sourceFile: sourceFilename,
        detectedLanguages: compiled.detectedLanguages,
        metrics: compiled.metrics,
        bytecode: compiled.bytecode,
      },
      null,
      2
    );
    content = bundle;
    previewText = bundle;
    sizeBytes = new TextEncoder().encode(bundle).byteLength;
  }

  return {
    sourceFilename,
    baseName,
    targetId,
    outputFilename,
    mimeType: spec.mimeType,
    isBinary: spec.isBinary,
    content,
    previewText,
    sizeBytes,
    success: true,
    errors: [],
    detectedLanguages: compiled.detectedLanguages,
    instructionCount: compiled.metrics.instructionCount,
    compileTimeMs: compiled.metrics.compileTimeMs,
    compiled,
  };
}

export function triggerArtifactDownload(artifact: CompiledFileArtifact): void {
  if (!artifact.success) return;
  let blob: Blob;
  if (artifact.content instanceof Uint8Array) {
    const copyBytes = new Uint8Array(artifact.content.byteLength);
    copyBytes.set(artifact.content);
    blob = new Blob([copyBytes.buffer], { type: artifact.mimeType });
  } else {
    blob = new Blob([artifact.content], { type: artifact.mimeType });
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = artifact.outputFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const PLATFORM_ARTIFACTS: PlatformArtifact[] = [
  {
    id: "web",
    name: "Web Browser (HTML5 Console + WASM)",
    archLabel: "wasm32 / JS Console",
    outputFormat: "Standalone .html",
    filename: "diwa-console-web.html",
    mimeType: "text/html",
    buildCommand: "diwa build --target wasm32-console --bundle diwa-console-web.html",
    description: "Zero-dependency standalone HTML5 terminal bundle executable in any modern browser.",
    generateContent: (_source, compiled, title, options) =>
      buildStandaloneWebHtml(compiled, title ?? "Diwa", options),
  },
  {
    id: "windows",
    name: "Windows x86-64 — IR & Assembly Inspector (Educational)",
    archLabel: "x86-64 Win64 PE",
    outputFormat: "NASM .asm + diwa_rt.h",
    filename: "diwa_win64_target.asm",
    mimeType: "text/plain",
    buildCommand: "nasm -f win64 diwa_win64_target.asm -o diwa.obj && cl /O2 diwa.obj -FI diwa_rt.h",
    description:
      "Educational x86-64 Win64 assembly lowering for inspection and linking with the diwa_rt.h C99 companion header (use .wasm or .html for direct execution).",
    generateContent: (_source, compiled) =>
      `; Diwa Windows x86-64 Assembly (Educational IR & Assembly Inspector)\n; Link helper: nasm -f win64 diwa_win64_target.asm -o diwa.obj\n\n${compiled.targets.x86_64.assembly}\n\n; --- Hex Machine Code Dump ---\n${compiled.targets.x86_64.hexDump}`,
  },
  {
    id: "macos",
    name: "macOS ARM64 — IR & Assembly Inspector (Educational)",
    archLabel: "arm64 Mach-O",
    outputFormat: "AArch64 .s + diwa_rt.h",
    filename: "diwa_macos_arm64.s",
    mimeType: "text/plain",
    buildCommand: "clang -arch arm64 -O3 diwa_macos_arm64.s -include diwa_rt.h -o diwa_app",
    description:
      "Educational Apple Silicon AArch64 assembly lowering for inspection and linking with diwa_rt.h (use .wasm or .html for direct execution).",
    generateContent: (_source, compiled) =>
      `// Diwa macOS ARM64 Assembly (Educational IR & Assembly Inspector)\n// Link helper: clang -arch arm64 -O3 diwa_macos_arm64.s -include diwa_rt.h -o diwa_app\n\n${compiled.targets.arm64.assembly}\n\n// --- Machine Code Words ---\n${compiled.targets.arm64.hexDump}`,
  },
  {
    id: "linux",
    name: "Linux ELF + LLVM IR — IR & Assembly Inspector (Educational)",
    archLabel: "x86-64 ELF + LLVM IR",
    outputFormat: "LLVM .ll + diwa_rt.h",
    filename: "diwa_linux_elf.ll",
    mimeType: "text/plain",
    buildCommand: "llc -filetype=obj -O3 diwa_linux_elf.ll -o diwa.o && clang diwa.o -include diwa_rt.h -lm -o diwa_linux",
    description:
      "Educational LLVM IR & x86-64 disassembly for compiler study and linking with diwa_rt.h (use .wasm or .html for direct execution).",
    generateContent: (_source, compiled) =>
      `; Diwa Linux ELF Target (Educational LLVM IR & Assembly Inspector)\n; Link helper: llc -filetype=obj -O3 diwa_linux_elf.ll -o diwa.o && clang diwa.o -lm -o diwa_linux\n\n${compiled.targets.llvm_ir.assembly}\n\n; --- x86-64 Disassembly ---\n${compiled.targets.x86_64.assembly}`,
  },
  {
    id: "mobile",
    name: "WASI / Edge & Mobile CLI (ARM64 + WASM)",
    archLabel: "arm64 + wasm32",
    outputFormat: "WAT + WASI Module",
    filename: "diwa_wasi_module.wat",
    mimeType: "text/plain",
    buildCommand: "wat2wasm diwa_wasi_module.wat -o app.wasm && wasmtime app.wasm",
    description: "Compact WebAssembly + WASI bundle for edge runtimes, server CLIs, and mobile hosts.",
    generateContent: (_source, compiled) =>
      `;; Diwa Portable WASI / ARM64 Target\n${compiled.targets.wasm32.assembly}\n\n;; --- Binary .wasm Hex (${compiled.targets.wasm32.byteSize} bytes) ---\n${compiled.targets.wasm32.hexDump}`,
  },
];

export const DIWA_C_COMPANION_HEADER = `/* diwa_rt.h — Minimal C99 Companion Runtime for Diwa Native (.asm / .s / .ll) Builds
 * Save alongside your compiled object file and link with:
 *   clang your_program.o -lm -o your_program   (or cl /O2 your_program.obj)
 */
#ifndef DIWA_RT_H
#define DIWA_RT_H

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef _WIN32
#define DIWA_EXPORT __declspec(dllexport)
#else
#define DIWA_EXPORT
#endif

DIWA_EXPORT void diwa_print_str(const char *s) {
  puts(s ? s : "");
}

DIWA_EXPORT void diwa_print_num(double n) {
  if (isnan(n)) { puts("NaN"); return; }
  if (isinf(n)) { puts(n < 0 ? "-Infinity" : "Infinity"); return; }
  if (fabs(n - (double)(long long)n) < 1e-12 && fabs(n) < 9e15) {
    printf("%lld\\n", (long long)n);
  } else {
    printf("%.15g\\n", n);
  }
}

DIWA_EXPORT void diwa_print_bool(int b) {
  puts(b ? "true" : "false");
}

DIWA_EXPORT char *diwa_str_concat(const char *a, const char *b) {
  size_t la = a ? strlen(a) : 0;
  size_t lb = b ? strlen(b) : 0;
  char *out = (char *)malloc(la + lb + 1);
  if (!out) return NULL;
  if (la) memcpy(out, a, la);
  if (lb) memcpy(out + la, b, lb);
  out[la + lb] = '\\0';
  return out;
}

DIWA_EXPORT double diwa_pow(double base, double exp) { return pow(base, exp); }
DIWA_EXPORT double diwa_abs(double v) { return fabs(v); }
DIWA_EXPORT double diwa_sqrt(double v) { return v < 0 ? 0.0 : sqrt(v); }

#endif /* DIWA_RT_H */
`;

