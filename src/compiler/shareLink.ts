import {
  normalizeProject,
  sanitizeAssetName,
  sanitizeProjectFilename,
  validateAndNormalizeAssetDataUrl,
  type DiwaProject,
  type DiwaProjectAsset,
  type DiwaProjectFile,
} from "./projects";

export const SHARE_HASH_PREFIX_COMPRESSED = "#diwa=v1:";
export const SHARE_HASH_PREFIX_PLAIN = "#diwa=v1u:";
export const MAX_ENCODED_HASH_CHARS = 128 * 1024;
export const MAX_DECOMPRESSED_BYTES = 512 * 1024;
export const MAX_SHARED_FILES = 20;
export const MAX_SHARED_ASSETS = 20;

const VALID_DIALECTS = new Set<DiwaProject["dialect"]>([
  "Tagalog",
  "Taglish",
  "English",
  "Español",
  "日本語",
]);

export interface SharedDiwaPayload {
  v: 1;
  name: string;
  dialect: DiwaProject["dialect"];
  entryFileName: string;
  files: { name: string; code: string }[];
  assets?: { name: string; dataUrl: string }[];
}

export type ShareEncodeResult =
  | { ok: true; hash: string; compressed: boolean; length: number }
  | { ok: false; error: string };

export type ShareDecodeResult =
  | { ok: true; payload: SharedDiwaPayload }
  | { ok: false; error: string };

function bytesToBase64Url(bytes: Uint8Array): string {
  let b64: string;
  if (typeof Buffer !== "undefined") {
    b64 = Buffer.from(bytes).toString("base64");
  } else {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    b64 = btoa(bin);
  }
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(b64url: string): Uint8Array | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(b64url)) return null;
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64url.length + 3) % 4);
  try {
    if (typeof Buffer !== "undefined") {
      return new Uint8Array(Buffer.from(padded, "base64"));
    }
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function compressDeflateRaw(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const cs = new CompressionStream("deflate-raw");
    const responsePromise = new Response(cs.readable).arrayBuffer();
    const writer = cs.writable.getWriter();
    await writer.write(bytes as unknown as BufferSource);
    await writer.close();
    const out = await responsePromise;
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

async function decompressDeflateRawLimited(
  bytes: Uint8Array,
  maxBytes: number
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const ds = new DecompressionStream("deflate-raw");
    const writer = ds.writable.getWriter();
    const writePromise = writer.write(bytes as unknown as BufferSource).then(() => writer.close());
    const reader = ds.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          return null;
        }
        chunks.push(value);
      }
    }
    await writePromise.catch(() => {});
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    return merged;
  } catch {
    return null;
  }
}

export function projectToSharePayload(project: DiwaProject): SharedDiwaPayload {
  const norm = normalizeProject(project);
  const files = (norm.files ?? []).slice(0, MAX_SHARED_FILES);
  const entry = files.find((f) => f.id === norm.entryFileId) ?? files[0];
  const assets = (norm.assets ?? [])
    .slice(0, MAX_SHARED_ASSETS)
    .map((a) => ({ name: a.name, dataUrl: a.dataUrl }));
  const payload: SharedDiwaPayload = {
    v: 1,
    name: String(norm.name || "Diwa App").slice(0, 80),
    dialect: VALID_DIALECTS.has(norm.dialect) ? norm.dialect : "Tagalog",
    entryFileName: entry?.name || "main.diwa",
    files: files.map((f) => ({ name: f.name, code: f.code })),
  };
  if (assets.length > 0) payload.assets = assets;
  return payload;
}

export async function encodeShareHash(project: DiwaProject): Promise<ShareEncodeResult> {
  const payload = projectToSharePayload(project);
  const json = JSON.stringify(payload);
  const rawBytes = new TextEncoder().encode(json);
  if (rawBytes.byteLength > MAX_DECOMPRESSED_BYTES) {
    return {
      ok: false,
      error: "Project is too large to share via URL link (exceeds 512 KB).",
    };
  }

  const deflated = await compressDeflateRaw(rawBytes);
  let hash: string;
  let compressed = false;
  if (deflated && deflated.byteLength < rawBytes.byteLength) {
    hash = `${SHARE_HASH_PREFIX_COMPRESSED}${bytesToBase64Url(deflated)}`;
    compressed = true;
  } else {
    hash = `${SHARE_HASH_PREFIX_PLAIN}${bytesToBase64Url(rawBytes)}`;
  }

  if (hash.length > MAX_ENCODED_HASH_CHARS) {
    return {
      ok: false,
      error: "Share link exceeds maximum 128 KB URL limit. Export as .app.diwa instead.",
    };
  }

  return { ok: true, hash, compressed, length: hash.length };
}

export async function buildShareUrl(project: DiwaProject, baseHref?: string): Promise<ShareEncodeResult & { url?: string }> {
  const encoded = await encodeShareHash(project);
  if (!encoded.ok) return encoded;
  const href = baseHref ?? (typeof window !== "undefined" ? window.location.href : "https://diwa.local/");
  const withoutHash = href.split("#")[0];
  return { ...encoded, url: `${withoutHash}${encoded.hash}` };
}

export async function decodeShareHash(rawHash: string): Promise<ShareDecodeResult> {
  const trimmed = String(rawHash ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: "Empty share hash." };
  }
  const normalizedHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  if (normalizedHash.length > MAX_ENCODED_HASH_CHARS) {
    return { ok: false, error: "Share link exceeds maximum 128 KB safety limit." };
  }

  let isCompressed = false;
  let b64Body = "";
  if (normalizedHash.startsWith(SHARE_HASH_PREFIX_COMPRESSED)) {
    isCompressed = true;
    b64Body = normalizedHash.slice(SHARE_HASH_PREFIX_COMPRESSED.length);
  } else if (normalizedHash.startsWith(SHARE_HASH_PREFIX_PLAIN)) {
    isCompressed = false;
    b64Body = normalizedHash.slice(SHARE_HASH_PREFIX_PLAIN.length);
  } else {
    return { ok: false, error: "Unrecognized Diwa share link format." };
  }

  const bytes = base64UrlToBytes(b64Body);
  if (!bytes || bytes.byteLength === 0 || bytes.byteLength > MAX_ENCODED_HASH_CHARS) {
    return { ok: false, error: "Invalid base64 payload in share link." };
  }

  const decodedBytes = isCompressed
    ? await decompressDeflateRawLimited(bytes, MAX_DECOMPRESSED_BYTES)
    : bytes.byteLength <= MAX_DECOMPRESSED_BYTES
      ? bytes
      : null;

  if (!decodedBytes) {
    return { ok: false, error: "Could not decompress share link or payload exceeded 512 KB." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(decodedBytes));
  } catch {
    return { ok: false, error: "Share link contains malformed JSON." };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Share link payload has invalid schema." };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.v !== 1 || !Array.isArray(obj.files) || obj.files.length === 0) {
    return { ok: false, error: "Unsupported share link version or missing files." };
  }
  if (obj.files.length > MAX_SHARED_FILES) {
    return { ok: false, error: `Share link exceeds ${MAX_SHARED_FILES} files limit.` };
  }

  const seenFileNames = new Set<string>();
  const files: { name: string; code: string }[] = [];
  for (let i = 0; i < obj.files.length; i += 1) {
    const f = obj.files[i];
    if (!f || typeof f !== "object") continue;
    const fObj = f as Record<string, unknown>;
    if (typeof fObj.name !== "string" || typeof fObj.code !== "string") continue;
    const cleanName = sanitizeProjectFilename(fObj.name, i === 0 ? "main.diwa" : `module_${i}.diwa`);
    if (seenFileNames.has(cleanName.toLowerCase())) continue;
    seenFileNames.add(cleanName.toLowerCase());
    files.push({ name: cleanName, code: fObj.code });
  }
  if (files.length === 0) {
    return { ok: false, error: "Share link contains no valid source files." };
  }

  const name =
    typeof obj.name === "string" && obj.name.trim()
      ? obj.name.trim().slice(0, 80)
      : "Shared Diwa App";
  const dialect: DiwaProject["dialect"] = VALID_DIALECTS.has(obj.dialect as DiwaProject["dialect"])
    ? (obj.dialect as DiwaProject["dialect"])
    : "Tagalog";
  const rawEntry =
    typeof obj.entryFileName === "string"
      ? sanitizeProjectFilename(obj.entryFileName, files[0].name)
      : files[0].name;
  const entryFileName =
    files.find((f) => f.name.toLowerCase() === rawEntry.toLowerCase())?.name ?? files[0].name;

  const assets: { name: string; dataUrl: string }[] = [];
  if (Array.isArray(obj.assets)) {
    if (obj.assets.length > MAX_SHARED_ASSETS) {
      return { ok: false, error: `Share link exceeds ${MAX_SHARED_ASSETS} assets limit.` };
    }
    const seenAssetNames = new Set<string>();
    for (const a of obj.assets) {
      if (!a || typeof a !== "object") continue;
      const aObj = a as Record<string, unknown>;
      if (typeof aObj.name !== "string" || typeof aObj.dataUrl !== "string") continue;
      const safeName = sanitizeAssetName(aObj.name, "sprite.svg");
      const checked = validateAndNormalizeAssetDataUrl(safeName, aObj.dataUrl);
      if (!checked.ok) {
        return { ok: false, error: `Unsafe asset rejected in share link: ${checked.error}` };
      }
      if (!seenAssetNames.has(checked.name.toLowerCase())) {
        seenAssetNames.add(checked.name.toLowerCase());
        assets.push({ name: checked.name, dataUrl: checked.dataUrl });
      }
    }
  }

  return {
    ok: true,
    payload: assets.length > 0
      ? { v: 1, name, dialect, entryFileName, files, assets }
      : { v: 1, name, dialect, entryFileName, files },
  };
}

export function materializeSharedProject(payload: SharedDiwaPayload): DiwaProject {
  const now = Date.now();
  const files: DiwaProjectFile[] = payload.files.map((f, idx) => ({
    id: `shared-file-${now}-${idx}`,
    name: f.name,
    code: f.code,
    updatedAt: now,
  }));
  const entry =
    files.find((f) => f.name.toLowerCase() === payload.entryFileName.toLowerCase()) ?? files[0];
  const assets: DiwaProjectAsset[] = (payload.assets ?? []).flatMap((a, idx) => {
    const checked = validateAndNormalizeAssetDataUrl(a.name, a.dataUrl);
    if (!checked.ok) return [];
    return [
      {
        id: `shared-asset-${now}-${idx}`,
        name: checked.name,
        mimeType: checked.mimeType,
        dataUrl: checked.dataUrl,
        sizeBytes: checked.sizeBytes,
        updatedAt: now,
      },
    ];
  });

  return normalizeProject({
    id: `proj-shared-${now}`,
    name: payload.name,
    dialect: payload.dialect,
    code: entry.code,
    files,
    assets: assets.length > 0 ? assets : undefined,
    entryFileId: entry.id,
    activeFileId: entry.id,
    updatedAt: now,
  });
}
