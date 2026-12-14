import { tokenizeDiwa } from "./lexer";
import { parseDiwaAppBundle, type DiwaProject, type DiwaProjectAsset } from "./projects";

export function isSupportedDiwaFilename(filename: string): boolean {
  const trimmed = filename.trim().toLowerCase();
  return trimmed.endsWith(".diwa") || trimmed.endsWith(".txt");
}

export function stripDiwaExtension(filename: string): string {
  const base = filename.split(/[\\/]/).pop()?.trim() ?? "";
  const stripped = base.replace(/\.(app\.diwa|diwa|txt)$/i, "").trim();
  return stripped.length > 0 ? stripped : "Imported Script";
}

export function sanitizeDiwaDownloadName(name: string): string {
  const withoutExt = name.trim().replace(/\.(diwa|txt)$/i, "").trim();
  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "diwa-script"}.diwa`;
}

export function detectDialectFromSource(source: string): DiwaProject["dialect"] {
  const { detectedLanguages } = tokenizeDiwa(source);
  if (detectedLanguages.includes("日本語")) return "日本語";
  if (detectedLanguages.includes("Español")) return "Español";
  const hasTagalog =
    detectedLanguages.includes("Tagalog") || detectedLanguages.includes("Custom Dialect");
  const hasEnglish = detectedLanguages.includes("English");
  if (hasTagalog && hasEnglish) return "Taglish";
  if (hasEnglish) return "English";
  return "Tagalog";
}

export function buildImportedProject(
  filename: string,
  rawCode: string,
  existingProjects: DiwaProject[]
): DiwaProject {
  const normalizedCode = rawCode.replace(/\r\n?/g, "\n");
  const bundle = parseDiwaAppBundle(normalizedCode);

  const baseName = bundle ? bundle.appName : stripDiwaExtension(filename);
  const existingNames = new Set(existingProjects.map((p) => p.name.toLowerCase()));

  let uniqueName = baseName;
  let suffix = 2;
  while (existingNames.has(uniqueName.toLowerCase())) {
    uniqueName = `${baseName} (${suffix})`;
    suffix += 1;
  }

  const now = Date.now();
  if (bundle) {
    const files = bundle.files.map((f, idx) => ({
      id: `file-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: f.name,
      code: f.code,
      updatedAt: now,
    }));
    const assets: DiwaProjectAsset[] | undefined =
      bundle.assets && bundle.assets.length > 0
        ? bundle.assets.map((asset, idx) => ({
            id: `asset-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            name: asset.name,
            mimeType: asset.mimeType,
            dataUrl: asset.dataUrl,
            sizeBytes: asset.sizeBytes,
            updatedAt: now,
          }))
        : undefined;
    const entryFile =
      files.find((f) => f.name.toLowerCase() === bundle.entryName.toLowerCase()) ?? files[0];
    return {
      id: `proj-${now}-${Math.random().toString(36).slice(2, 7)}`,
      name: uniqueName,
      dialect: bundle.dialect,
      code: entryFile.code,
      files,
      ...(assets ? { assets } : {}),
      entryFileId: entryFile.id,
      activeFileId: entryFile.id,
      updatedAt: now,
    };
  }

  const mainFileId = `file-main-${now}`;
  const isAppEntry = filename.trim().toLowerCase() === "app.diwa";
  const entryFilename = isAppEntry ? "app.diwa" : sanitizeDiwaDownloadName(baseName);

  return {
    id: `proj-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: uniqueName,
    dialect: detectDialectFromSource(normalizedCode),
    code: normalizedCode,
    files: [
      {
        id: mainFileId,
        name: entryFilename,
        code: normalizedCode,
        updatedAt: now,
      },
    ],
    entryFileId: mainFileId,
    activeFileId: mainFileId,
    updatedAt: now,
  };
}
