export interface DiwaProjectFile {
  id: string;
  name: string;
  code: string;
  updatedAt: number;
}

export interface DiwaProjectAsset {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  updatedAt?: number;
}

export interface DiwaProject {
  id: string;
  name: string;
  dialect: "Tagalog" | "Taglish" | "English" | "Español" | "日本語";
  code: string;
  files?: DiwaProjectFile[];
  assets?: DiwaProjectAsset[];
  entryFileId?: string;
  activeFileId?: string;
  updatedAt: number;
}

export const MAX_ASSET_BYTES = 512 * 1024;
const ALLOWED_RASTER_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const cleaned = b64.replace(/\s+/g, "");
  if (typeof Buffer !== "undefined") {
    return Buffer.from(cleaned, "base64").toString("utf-8");
  }
  const bin = atob(cleaned);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function sanitizeAssetName(rawName: string, fallback = "sprite.svg"): string {
  const base = String(rawName ?? "").split(/[\\/]/).pop()?.trim() ?? "";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
  return cleaned || fallback;
}

export function sanitizeSvgContent(svgText: string): string {
  let cleaned = String(svgText ?? "");
  // Remove active/scriptable container tags and their contents
  cleaned = cleaned.replace(
    /<\s*(script|foreignobject|iframe|object|embed|applet|meta|link|base)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ""
  );
  cleaned = cleaned.replace(
    /<\s*(script|foreignobject|iframe|object|embed|applet|meta|link|base)\b[^>]*\/?\s*>/gi,
    ""
  );
  // Strip XML/DOCTYPE declarations or entity definitions
  cleaned = cleaned.replace(/<!DOCTYPE[\s\S]*?>/gi, "");
  cleaned = cleaned.replace(/<!ENTITY[\s\S]*?>/gi, "");
  // Strip inline event handlers (onload=, onclick=, onerror=, etc.)
  cleaned = cleaned.replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  // Strip dangerous URLs inside href / xlink:href / src / action / formaction
  cleaned = cleaned.replace(
    /\s+((?:xlink:)?href|src|action|formaction)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (full, attr, _quoted, dq, sq, bare) => {
      const val = String(dq ?? sq ?? bare ?? "").trim();
      if (!val) return full;
      if (val.startsWith("#")) return ` ${attr}="${val}"`;
      if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(val)) {
        return ` ${attr}="${val}"`;
      }
      return "";
    }
  );
  // Strip javascript:/vbscript:/expression() inside style attributes
  cleaned = cleaned.replace(
    /\s+style\s*=\s*("([^"]*)"|'([^']*)')/gi,
    (_full, _q, dq, sq) => {
      const val = String(dq ?? sq ?? "");
      if (/javascript:|vbscript:|expression\s*\(|url\s*\(/i.test(val)) {
        return "";
      }
      return ` style="${val}"`;
    }
  );
  cleaned = cleaned.trim();
  if (!/<svg\b/i.test(cleaned)) return "";
  if (!/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(cleaned)) {
    cleaned = cleaned.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return cleaned;
}

export type AssetValidationResult =
  | { ok: true; name: string; mimeType: string; dataUrl: string; sizeBytes: number }
  | { ok: false; error: string };

export function validateAndNormalizeAssetDataUrl(
  rawName: string,
  rawDataUrl: string
): AssetValidationResult {
  const name = sanitizeAssetName(rawName, "asset.png");
  const trimmed = String(rawDataUrl ?? "").trim();
  if (!trimmed.startsWith("data:")) {
    return { ok: false, error: "Asset must be an offline data:image/* URI." };
  }

  const commaIdx = trimmed.indexOf(",");
  if (commaIdx < 0) {
    return { ok: false, error: "Malformed data URL for asset." };
  }
  const header = trimmed.slice(5, commaIdx).toLowerCase();
  const payload = trimmed.slice(commaIdx + 1);
  const parts = header.split(";").map((s) => s.trim()).filter(Boolean);
  const mime = parts[0] || "";
  const isBase64 = parts.includes("base64");

  if (mime === "image/svg+xml") {
    let svgRaw = "";
    try {
      svgRaw = isBase64 ? base64ToUtf8(payload) : decodeURIComponent(payload);
    } catch {
      return { ok: false, error: "Could not decode SVG payload." };
    }
    const rawBytes = new TextEncoder().encode(svgRaw).byteLength;
    if (rawBytes === 0) {
      return { ok: false, error: "SVG file is empty." };
    }
    if (rawBytes > MAX_ASSET_BYTES) {
      return { ok: false, error: `Asset "${name}" exceeds 512 KB offline limit.` };
    }
    const cleanSvg = sanitizeSvgContent(svgRaw);
    if (!cleanSvg) {
      return { ok: false, error: `Invalid or unsafe SVG content in "${name}".` };
    }
    const normalizedB64 = utf8ToBase64(cleanSvg);
    const cleanDataUrl = `data:image/svg+xml;base64,${normalizedB64}`;
    const sizeBytes = new TextEncoder().encode(cleanSvg).byteLength;
    return { ok: true, name, mimeType: "image/svg+xml", dataUrl: cleanDataUrl, sizeBytes };
  }

  if (!ALLOWED_RASTER_MIMES.has(mime) || !isBase64) {
    return {
      ok: false,
      error: `Unsupported asset MIME "${mime || "unknown"}". Use PNG, JPEG, WebP, GIF, or SVG.`,
    };
  }
  const cleanB64 = payload.replace(/\s+/g, "");
  if (!cleanB64 || !/^[A-Za-z0-9+/=]+$/.test(cleanB64)) {
    return { ok: false, error: `Invalid base64 image data in "${name}".` };
  }
  const padding = cleanB64.endsWith("==") ? 2 : cleanB64.endsWith("=") ? 1 : 0;
  const sizeBytes = Math.max(0, Math.floor((cleanB64.length * 3) / 4) - padding);
  if (sizeBytes === 0) {
    return { ok: false, error: `Image "${name}" is empty.` };
  }
  if (sizeBytes > MAX_ASSET_BYTES) {
    return { ok: false, error: `Asset "${name}" exceeds 512 KB offline limit.` };
  }
  const canonicalMime = mime === "image/jpg" ? "image/jpeg" : mime;
  return {
    ok: true,
    name,
    mimeType: canonicalMime,
    dataUrl: `data:${canonicalMime};base64,${cleanB64}`,
    sizeBytes,
  };
}

export interface ProSpritePreset {
  id: string;
  name: string;
  label: string;
  dataUrl: string;
  sizeBytes: number;
}

function makePreset(id: string, name: string, label: string, svg: string): ProSpritePreset {
  const clean = sanitizeSvgContent(svg);
  const dataUrl = `data:image/svg+xml;base64,${utf8ToBase64(clean)}`;
  return {
    id,
    name,
    label,
    dataUrl,
    sizeBytes: new TextEncoder().encode(clean).byteLength,
  };
}

export const PRO_SPRITE_PRESETS: ProSpritePreset[] = [
  makePreset(
    "bayani",
    "bayani.svg",
    "Bayani Hero",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0f172a"/><circle cx="32" cy="22" r="10" fill="#fbbf24"/><path d="M18 52c0-10 6-16 14-16s14 6 14 16" fill="#38bdf8"/><path d="M24 20h16l-2-8H26z" fill="#ef4444"/><rect x="44" y="24" width="5" height="22" rx="2" fill="#e2e8f0"/></svg>`
  ),
  makePreset(
    "dragon",
    "dragon.svg",
    "Bakunawa Dragon",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1e1b4b"/><path d="M14 44c4-14 14-24 28-24 6 0 10 4 10 10-6 0-10 4-10 10 4 4 8 6 10 8-12 4-24 4-38-4z" fill="#ef4444"/><circle cx="38" cy="28" r="3" fill="#fde047"/><path d="M20 24l8-10 4 8z" fill="#f97316"/></svg>`
  ),
  makePreset(
    "slime",
    "slime.svg",
    "Forest Slime",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#052e16"/><path d="M12 46c0-16 8-26 20-26s20 10 20 26c0 5-6 8-20 8s-20-3-20-8z" fill="#22c55e"/><circle cx="24" cy="36" r="3.5" fill="#0f172a"/><circle cx="40" cy="36" r="3.5" fill="#0f172a"/><ellipse cx="22" cy="26" rx="5" ry="2.5" fill="#bbf7d0" opacity="0.7"/></svg>`
  ),
  makePreset(
    "coin",
    "coin.svg",
    "Gold Coin",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#f59e0b" stroke="#fde047" stroke-width="4"/><rect x="28" y="20" width="8" height="24" rx="3" fill="#fef08a"/></svg>`
  ),
  makePreset(
    "heart",
    "heart.svg",
    "Health Heart",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 54S10 40 10 23c0-7 5-13 12-13 4.5 0 8 2.4 10 6 2-3.6 5.5-6 10-6 7 0 12 6 12 13 0 17-22 31-22 31z" fill="#f43f5e"/><circle cx="22" cy="20" r="3.5" fill="#fecdd3" opacity="0.75"/></svg>`
  ),
  makePreset(
    "potion",
    "potion.svg",
    "Mana Potion",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="26" y="10" width="12" height="8" rx="2" fill="#cbd5e1"/><path d="M27 18h10l11 20a14 14 0 0 1-12 20H28A14 14 0 0 1 16 38z" fill="#3b82f6"/><circle cx="28" cy="40" r="4" fill="#93c5fd"/><circle cx="38" cy="46" r="2.5" fill="#bfdbfe"/></svg>`
  ),
  makePreset(
    "key",
    "key.svg",
    "Golden Key",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="20" cy="32" r="11" fill="none" stroke="#fbbf24" stroke-width="6"/><rect x="30" y="29" width="24" height="6" rx="2" fill="#fbbf24"/><rect x="42" y="35" width="4" height="8" fill="#fbbf24"/><rect x="49" y="35" width="4" height="6" fill="#fbbf24"/></svg>`
  ),
  makePreset(
    "rocket",
    "rocket.svg",
    "Diwa Rocket",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#090d16"/><path d="M32 10c10 10 12 22 10 34H22c-2-12 0-24 10-34z" fill="#e2e8f0"/><circle cx="32" cy="28" r="5" fill="#38bdf8"/><path d="M22 36l-8 8h8zM42 36l8 8h-8z" fill="#ef4444"/><path d="M28 44l4 10 4-10z" fill="#fbbf24"/></svg>`
  ),
  makePreset(
    "star",
    "star.svg",
    "Sun Star",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="32,8 39,24 56,25 43,36 47,53 32,44 17,53 21,36 8,25 25,24" fill="#facc15" stroke="#f59e0b" stroke-width="2"/></svg>`
  ),
];

export function assetsToRecord(assets?: DiwaProjectAsset[]): Record<string, string> {
  const map: Record<string, string> = {};
  if (!Array.isArray(assets)) return map;
  for (const a of assets) {
    if (!a || !a.name || !a.dataUrl) continue;
    map[a.name] = a.dataUrl;
    const stem = a.name.replace(/\.[a-z0-9]+$/i, "");
    if (stem && !Object.prototype.hasOwnProperty.call(map, stem)) {
      map[stem] = a.dataUrl;
    }
  }
  return map;
}

const PROJECTS_KEY = "diwa_studio_projects_v1";
const ACTIVE_PROJECT_KEY = "diwa_studio_active_project_v1";

export function sanitizeProjectFilename(
  rawName: string,
  fallback = "module.diwa"
): string {
  const base = rawName.split(/[\\/]/).pop()?.trim() ?? "";
  if (!base) return fallback;
  const cleaned = base.replace(/[<>:"|?*]/g, "").trim();
  if (!cleaned) return fallback;
  if (/\.(diwa|txt)$/i.test(cleaned)) {
    const stem = cleaned.replace(/\.(diwa|txt)$/i, "").trim();
    return stem ? cleaned : fallback;
  }
  return `${cleaned}.diwa`;
}

export function createUniqueFileName(
  desiredName: string,
  existingFiles: Pick<DiwaProjectFile, "name">[]
): string {
  const normalized = sanitizeProjectFilename(desiredName, "module.diwa");
  const lowerSet = new Set(existingFiles.map((f) => f.name.toLowerCase()));
  if (!lowerSet.has(normalized.toLowerCase())) return normalized;
  const extMatch = normalized.match(/\.(diwa|txt)$/i);
  const ext = extMatch ? extMatch[0] : ".diwa";
  const stem = normalized.slice(0, normalized.length - ext.length);
  let idx = 2;
  while (lowerSet.has(`${stem}_${idx}${ext}`.toLowerCase())) {
    idx += 1;
  }
  return `${stem}_${idx}${ext}`;
}

export function buildStarterTemplate(
  dialect: DiwaProject["dialect"],
  name: string
): string {
  if (dialect === "English") {
    return `# ${name}
let string title = "${name}"
print "Welcome to " + title

let dict stats = make_dict
stats hp = 100
stats level = 1
print "HP: {stats hp} | Level: {stats level}"

let i = 1
repeat 3
  print "Step " + i
  i += 1
`;
  }
  if (dialect === "Español") {
    return `# ${name}
variable texto titulo = "${name}"
mostrar "¡Bienvenido a " + titulo + "!"

variable mapa jugador = crear_mapa
jugador hp = 100
jugador nivel = 1
mostrar "HP: {jugador hp} | Nivel: {jugador nivel}"

i = 1
repetir 3
  mostrar "Paso " + i
  i += 1
`;
  }
  if (dialect === "日本語") {
    return `# ${name}
hensu aisatsu = "ようこそ ${name}!"
hyouji aisatsu

i = 1
kuri 3
  hyouji "ステップ " + i
  i += 1
`;
  }
  if (dialect === "Taglish") {
    return `# ${name} (Taglish Script)
baryabol teksto title = "${name}"
ipakita "Welcome to {title}!"

baryabol talaan player = gumawa_talaan
player hp = 100
player gold = 50
print "HP: {player hp}, Gold: {player gold}"
`;
  }
  return `# ${name}
baryabol teksto pamagat = "${name}"
ipakita "Kumusta mula sa {pamagat}!"

baryabol talaan player = gumawa_talaan
player hp = 100
player gold = 50
ipakita "HP: {player hp} | Ginto: {player gold}"

baryabol numero i = 1
ulitin 3
  ipakita "Hakbang " + i
  i += 1
`;
}

export function buildStarterModuleTemplate(
  dialect: DiwaProject["dialect"],
  filename: string
): string {
  const stem =
    filename
      .replace(/\.(diwa|txt)$/i, "")
      .replace(/[^a-zA-Z0-9_]/g, "_")
      .replace(/^[0-9]+/, "") || "module";
  if (dialect === "English") {
    return `# ${filename} — helper module
# Use: import "${filename}"

fn ${stem}_greet name
  return "Hello from ${filename}, {name}!"
`;
  }
  if (dialect === "Español") {
    return `# ${filename} — módulo auxiliar
# Usa: importar "${filename}"

funcion ${stem}_saludar nombre
  retornar "Hola desde ${filename}, {nombre}!"
`;
  }
  if (dialect === "日本語") {
    return `# ${filename} — モジュール
# 使い方: yomu "${filename}"

kansu ${stem}_aisatsu namae
  modosu "${filename} からこんにちは、{namae}!"
`;
  }
  return `# ${filename} — module para sa gamitin
# Ilagay sa main.diwa: gamitin "${filename}"

gawa ${stem}_bati pangalan
  ibalik "Kumusta mula sa ${filename}, {pangalan}!"
`;
}

export function buildMultiFileStarter(
  dialect: DiwaProject["dialect"],
  name: string,
  includeModule = false,
  entryFilename: "main.diwa" | "app.diwa" = "main.diwa"
): {
  files: DiwaProjectFile[];
  entryFileId: string;
  activeFileId: string;
  code: string;
} {
  const now = Date.now();
  const mainId = `file-main-${now}`;
  if (!includeModule) {
    const mainCode =
      entryFilename === "app.diwa"
        ? `# @app-name: ${name}\n# @app-version: 2.1.0\n${buildStarterTemplate(dialect, name)}`
        : buildStarterTemplate(dialect, name);
    return {
      files: [{ id: mainId, name: entryFilename, code: mainCode, updatedAt: now }],
      entryFileId: mainId,
      activeFileId: mainId,
      code: mainCode,
    };
  }

  const modId = `file-mod-${now}`;
  if (dialect === "English") {
    const modCode = `# utils.diwa — reusable helper functions\n\nfn greet player_name\n  return "Welcome, {player_name}!"\n`;
    const mainCode = `# ${name}\nimport "utils.diwa"\n\nprint tawag greet "Hero"\n`;
    return {
      files: [
        { id: mainId, name: entryFilename, code: mainCode, updatedAt: now },
        { id: modId, name: "utils.diwa", code: modCode, updatedAt: now },
      ],
      entryFileId: mainId,
      activeFileId: mainId,
      code: mainCode,
    };
  }
  if (dialect === "Español") {
    const modCode = `# herramientas.diwa — funciones reutilizables\n\nfuncion saludar nombre\n  retornar "¡Bienvenido, {nombre}!"\n`;
    const mainCode = `# ${name}\nimportar "herramientas.diwa"\n\nmostrar llamar saludar "Héroe"\n`;
    return {
      files: [
        { id: mainId, name: entryFilename, code: mainCode, updatedAt: now },
        { id: modId, name: "herramientas.diwa", code: modCode, updatedAt: now },
      ],
      entryFileId: mainId,
      activeFileId: mainId,
      code: mainCode,
    };
  }
  if (dialect === "日本語") {
    const modCode = `# dogu.diwa — 共通関数モジュール\n\nkansu aisatsu namae\n  modosu "ようこそ、{namae}！"\n`;
    const mainCode = `# ${name}\nyomu "dogu.diwa"\n\nhyouji yobu aisatsu "勇者"\n`;
    return {
      files: [
        { id: mainId, name: entryFilename, code: mainCode, updatedAt: now },
        { id: modId, name: "dogu.diwa", code: modCode, updatedAt: now },
      ],
      entryFileId: mainId,
      activeFileId: mainId,
      code: mainCode,
    };
  }

  const modCode = `# gamit.diwa — mga katulong na gawa at anyo\n\nanyo Bayani\n  pangalan = "Lakan"\n  hp = 100\n\ngawa bati pangalan\n  ibalik "Mabuhay, {pangalan}!"\n`;
  const mainCode = `# ${name}\ngamitin "gamit.diwa"\n\nbaryabol bayani = bagong Bayani\nipakita tawag bati bayani.pangalan\nipakita "HP: {bayani.hp}"\n`;
  return {
    files: [
      { id: mainId, name: entryFilename, code: mainCode, updatedAt: now },
      { id: modId, name: "gamit.diwa", code: modCode, updatedAt: now },
    ],
    entryFileId: mainId,
    activeFileId: mainId,
    code: mainCode,
  };
}

export function normalizeProject(project: DiwaProject): DiwaProject {
  const now = project.updatedAt || Date.now();
  const rawFiles = Array.isArray(project.files) ? project.files : [];
  const files: DiwaProjectFile[] =
    rawFiles.length > 0
      ? rawFiles.map((f, idx) => ({
          id: f.id || `file-${idx}-${now}`,
          name: sanitizeProjectFilename(f.name, idx === 0 ? "main.diwa" : `module_${idx}.diwa`),
          code: typeof f.code === "string" ? f.code : "",
          updatedAt: typeof f.updatedAt === "number" ? f.updatedAt : now,
        }))
      : [
          {
            id: project.entryFileId || "main",
            name: "main.diwa",
            code: project.code ?? "",
            updatedAt: now,
          },
        ];

  const assets: DiwaProjectAsset[] = [];
  if (Array.isArray(project.assets)) {
    for (let i = 0; i < project.assets.length; i += 1) {
      const a = project.assets[i];
      if (!a || typeof a.name !== "string" || typeof a.dataUrl !== "string") continue;
      const checked = validateAndNormalizeAssetDataUrl(a.name, a.dataUrl);
      if (checked.ok) {
        assets.push({
          id: a.id || `asset-${i}-${now}`,
          name: checked.name,
          mimeType: checked.mimeType,
          dataUrl: checked.dataUrl,
          sizeBytes: checked.sizeBytes,
          updatedAt: typeof a.updatedAt === "number" ? a.updatedAt : now,
        });
      }
    }
  }

  const entryFile =
    files.find((f) => f.id === project.entryFileId) ?? files[0];
  const activeFile =
    files.find((f) => f.id === project.activeFileId) ?? entryFile;

  return {
    ...project,
    files,
    assets: assets.length > 0 ? assets : project.assets ? [] : undefined,
    entryFileId: entryFile.id,
    activeFileId: activeFile.id,
    code: entryFile.code,
  };
}

export function getProjectFiles(project: DiwaProject): DiwaProjectFile[] {
  return normalizeProject(project).files!;
}

export function getProjectEntryFile(project: DiwaProject): DiwaProjectFile {
  const norm = normalizeProject(project);
  return norm.files!.find((f) => f.id === norm.entryFileId) ?? norm.files![0];
}

export function getProjectActiveFile(project: DiwaProject): DiwaProjectFile {
  const norm = normalizeProject(project);
  return norm.files!.find((f) => f.id === norm.activeFileId) ?? norm.files![0];
}

export function updateProjectFileCode(
  project: DiwaProject,
  fileId: string,
  nextCode: string
): DiwaProject {
  const norm = normalizeProject(project);
  const now = Date.now();
  const nextFiles = norm.files!.map((f) =>
    f.id === fileId ? { ...f, code: nextCode, updatedAt: now } : f
  );
  const entry = nextFiles.find((f) => f.id === norm.entryFileId) ?? nextFiles[0];
  return {
    ...norm,
    files: nextFiles,
    code: entry.code,
    updatedAt: now,
  };
}

export function addFileToProject(
  project: DiwaProject,
  desiredName: string,
  initialCode?: string
): { project: DiwaProject; createdFile: DiwaProjectFile } {
  const norm = normalizeProject(project);
  const now = Date.now();
  const uniqueName = createUniqueFileName(desiredName, norm.files!);
  const createdFile: DiwaProjectFile = {
    id: `file-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name: uniqueName,
    code: initialCode ?? buildStarterModuleTemplate(norm.dialect, uniqueName),
    updatedAt: now,
  };
  return {
    project: {
      ...norm,
      files: [...norm.files!, createdFile],
      activeFileId: createdFile.id,
      updatedAt: now,
    },
    createdFile,
  };
}

export function renameProjectFile(
  project: DiwaProject,
  fileId: string,
  desiredName: string
): DiwaProject {
  const norm = normalizeProject(project);
  const target = norm.files!.find((f) => f.id === fileId);
  if (!target) return norm;
  const others = norm.files!.filter((f) => f.id !== fileId);
  const uniqueName = createUniqueFileName(desiredName, others);
  const now = Date.now();
  return {
    ...norm,
    files: norm.files!.map((f) =>
      f.id === fileId ? { ...f, name: uniqueName, updatedAt: now } : f
    ),
    updatedAt: now,
  };
}

export function removeFileFromProject(
  project: DiwaProject,
  fileId: string
): DiwaProject {
  const norm = normalizeProject(project);
  if (norm.files!.length <= 1) return norm;
  const remaining = norm.files!.filter((f) => f.id !== fileId);
  const entryFileId =
    norm.entryFileId === fileId ? remaining[0].id : norm.entryFileId!;
  const activeFileId =
    norm.activeFileId === fileId ? entryFileId : norm.activeFileId!;
  const entry = remaining.find((f) => f.id === entryFileId) ?? remaining[0];
  return {
    ...norm,
    files: remaining,
    entryFileId,
    activeFileId,
    code: entry.code,
    updatedAt: Date.now(),
  };
}

export function setProjectEntryFile(
  project: DiwaProject,
  fileId: string
): DiwaProject {
  const norm = normalizeProject(project);
  const entry = norm.files!.find((f) => f.id === fileId);
  if (!entry) return norm;
  return {
    ...norm,
    entryFileId: entry.id,
    code: entry.code,
    updatedAt: Date.now(),
  };
}

export function buildProjectFilesMap(
  project: DiwaProject | null,
  otherProjects: DiwaProject[] = [],
  excludeFileId?: string
): Record<string, string> {
  const files: Record<string, string> = {};
  for (const p of otherProjects) {
    if (project && p.id === project.id) continue;
    for (const f of getProjectFiles(p)) {
      files[f.name] = f.code;
    }
    files[p.name] = p.code;
    if (!/\.(diwa|txt)$/i.test(p.name)) {
      files[`${p.name}.diwa`] = p.code;
    }
  }
  if (project) {
    for (const f of getProjectFiles(project)) {
      if (excludeFileId && f.id === excludeFileId) continue;
      files[f.name] = f.code;
      const stem = f.name.replace(/\.(diwa|txt)$/i, "");
      if (stem) files[stem] = f.code;
    }
  }
  return files;
}

export function loadProjects(): DiwaProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => normalizeProject(p as DiwaProject));
  } catch {
    return [];
  }
}

export function saveProjects(projects: DiwaProject[]) {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id: string | null) {
  try {
    if (id) localStorage.setItem(ACTIVE_PROJECT_KEY, id);
    else localStorage.removeItem(ACTIVE_PROJECT_KEY);
  } catch {
    // Ignore
  }
}

export function addAssetToProject(
  project: DiwaProject,
  desiredName: string,
  rawDataUrl: string
): { ok: true; project: DiwaProject; asset: DiwaProjectAsset } | { ok: false; error: string } {
  const checked = validateAndNormalizeAssetDataUrl(desiredName, rawDataUrl);
  if (!checked.ok) return checked;
  const norm = normalizeProject(project);
  const existing = norm.assets ?? [];
  const lowerNames = new Set(existing.map((a) => a.name.toLowerCase()));
  let uniqueName = checked.name;
  if (lowerNames.has(uniqueName.toLowerCase())) {
    const extMatch = uniqueName.match(/(\.[a-z0-9]+)$/i);
    const ext = extMatch ? extMatch[1] : "";
    const stem = ext ? uniqueName.slice(0, -ext.length) : uniqueName;
    let idx = 2;
    while (lowerNames.has(`${stem}_${idx}${ext}`.toLowerCase())) idx += 1;
    uniqueName = `${stem}_${idx}${ext}`;
  }
  const now = Date.now();
  const asset: DiwaProjectAsset = {
    id: `asset-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name: uniqueName,
    mimeType: checked.mimeType,
    dataUrl: checked.dataUrl,
    sizeBytes: checked.sizeBytes,
    updatedAt: now,
  };
  return {
    ok: true,
    asset,
    project: {
      ...norm,
      assets: [...existing, asset],
      updatedAt: now,
    },
  };
}

export function removeAssetFromProject(
  project: DiwaProject,
  assetId: string
): DiwaProject {
  const norm = normalizeProject(project);
  const nextAssets = (norm.assets ?? []).filter((a) => a.id !== assetId);
  return {
    ...norm,
    assets: nextAssets,
    updatedAt: Date.now(),
  };
}

export const DIWA_APP_FORMAT_HEADER = "# === DIWA APP FORMAT v1 ===";

export interface ParsedDiwaAppBundle {
  appName: string;
  dialect: DiwaProject["dialect"];
  entryName: string;
  version: string;
  files: { name: string; code: string }[];
  assets?: { name: string; mimeType: string; dataUrl: string; sizeBytes: number }[];
}

export function isDiwaAppBundle(source: string): boolean {
  const normalized = String(source ?? "").replace(/\r\n?/g, "\n");
  return (
    /^#\s*===\s*DIWA APP FORMAT\b/im.test(normalized) &&
    /^#\s*===\s*FILE:\s*.+===/im.test(normalized)
  );
}

export function parseDiwaAppBundle(source: string): ParsedDiwaAppBundle | null {
  const normalized = String(source ?? "").replace(/\r\n?/g, "\n");
  if (!isDiwaAppBundle(normalized)) return null;

  const lines = normalized.split("\n");
  let appName = "Diwa App";
  let dialect: DiwaProject["dialect"] = "Tagalog";
  let entryName = "app.diwa";
  let version = "2.1.0";

  const files: { name: string; code: string }[] = [];
  const assets: { name: string; mimeType: string; dataUrl: string; sizeBytes: number }[] = [];
  let sectionKind: "header" | "file" | "asset" = "header";
  let currentName = "";
  let currentLines: string[] = [];

  const flushSection = () => {
    if (sectionKind === "file" && currentName) {
      const code = currentLines.join("\n").replace(/\n+$/g, "") + "\n";
      files.push({ name: currentName, code });
    } else if (sectionKind === "asset" && currentName) {
      const rawDataUrl = currentLines.map((l) => l.trim()).filter(Boolean).join("");
      const checked = validateAndNormalizeAssetDataUrl(currentName, rawDataUrl);
      if (checked.ok) {
        assets.push({
          name: checked.name,
          mimeType: checked.mimeType,
          dataUrl: checked.dataUrl,
          sizeBytes: checked.sizeBytes,
        });
      }
    }
  };

  for (const line of lines) {
    const fileMatch = line.match(/^#\s*===\s*FILE:\s*(.+?)\s*===\s*$/i);
    if (fileMatch) {
      flushSection();
      sectionKind = "file";
      currentName = sanitizeProjectFilename(fileMatch[1], "module.diwa");
      currentLines = [];
      continue;
    }

    const assetMatch = line.match(/^#\s*===\s*ASSET:\s*(.+?)\s*===\s*$/i);
    if (assetMatch) {
      flushSection();
      sectionKind = "asset";
      currentName = sanitizeAssetName(assetMatch[1], "sprite.svg");
      currentLines = [];
      continue;
    }

    if (sectionKind === "header") {
      const nameM = line.match(/^#\s*@app-name:\s*(.+)$/i);
      if (nameM) appName = nameM[1].trim() || appName;
      const dialectM = line.match(/^#\s*@app-dialect:\s*(.+)$/i);
      if (dialectM) {
        const d = dialectM[1].trim();
        if (d === "Tagalog" || d === "Taglish" || d === "English" || d === "Español" || d === "日本語") {
          dialect = d;
        }
      }
      const entryM = line.match(/^#\s*@app-entry:\s*(.+)$/i);
      if (entryM) entryName = sanitizeProjectFilename(entryM[1], "app.diwa");
      const verM = line.match(/^#\s*@app-version:\s*(.+)$/i);
      if (verM) version = verM[1].trim() || version;
      continue;
    }

    currentLines.push(line);
  }
  flushSection();

  if (files.length === 0) return null;
  const hasEntry = files.some((f) => f.name.toLowerCase() === entryName.toLowerCase());
  if (!hasEntry) entryName = files[0].name;

  return assets.length > 0
    ? { appName, dialect, entryName, version, files, assets }
    : { appName, dialect, entryName, version, files };
}

export function serializeProjectAsAppDiwa(
  project: Pick<DiwaProject, "name" | "dialect" | "code" | "files" | "entryFileId" | "assets">,
  version = "2.1.0"
): string {
  const norm = normalizeProject(project as DiwaProject);
  const files = norm.files ?? [];
  const entry = files.find((f) => f.id === norm.entryFileId) ?? files[0];
  const entryFileName = entry?.name || "app.diwa";
  const ordered = entry ? [entry, ...files.filter((f) => f.id !== entry.id)] : files;

  const lines: string[] = [
    DIWA_APP_FORMAT_HEADER,
    `# @app-name: ${norm.name}`,
    `# @app-dialect: ${norm.dialect}`,
    `# @app-entry: ${entryFileName}`,
    `# @app-version: ${version}`,
    "",
  ];

  for (const file of ordered) {
    lines.push(`# === FILE: ${file.name} ===`);
    lines.push(file.code.replace(/\r\n?/g, "\n").replace(/\n+$/g, ""));
    lines.push("");
  }

  for (const asset of norm.assets ?? []) {
    lines.push(`# === ASSET: ${asset.name} ===`);
    lines.push(asset.dataUrl);
    lines.push("");
  }

  return lines.join("\n");
}
