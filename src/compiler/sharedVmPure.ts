import type { DiwaValue } from "./types";

export interface DiwaFnRef {
  __diwa_fn: string;
  __diwa_env?: unknown;
}

export function isDiwaFnRef(val: unknown): val is DiwaFnRef {
  return (
    typeof val === "object" &&
    val !== null &&
    !Array.isArray(val) &&
    typeof (val as { __diwa_fn?: unknown }).__diwa_fn === "string" &&
    (val as { __diwa_fn: string }).__diwa_fn.length > 0
  );
}

export function unwrapDiwaFnName(val: DiwaValue | undefined): string {
  if (isDiwaFnRef(val)) return val.__diwa_fn;
  if (val === undefined || val === null) return "";
  return formatDiwaValue(val);
}

export function isPlainDict(val: unknown): val is { [key: string]: DiwaValue } {
  return typeof val === "object" && val !== null && !Array.isArray(val) && !isDiwaFnRef(val);
}

export function isTruthyDiwa(val: DiwaValue | undefined): boolean {
  return Boolean(val);
}

export function formatDiwaValue(val: DiwaValue | undefined): string {
  if (val === undefined || val === null) return "null";
  if (isDiwaFnRef(val)) return `[fn ${val.__diwa_fn}]`;
  if (Array.isArray(val) || isPlainDict(val)) return JSON.stringify(val);
  return String(val);
}

export type StrictNumberResult =
  | { ok: true; value: number }
  | { ok: false; message: string; hint: string };

export function strictToNumber(raw: DiwaValue | undefined): StrictNumberResult {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) {
      return {
        ok: false,
        message: `Cannot convert ${formatDiwaValue(raw)} to a number.`,
        hint: "Provide a valid numeric string or number to gawing_numero / to_number.",
      };
    }
    return { ok: true, value: raw };
  }
  if (typeof raw === "boolean") {
    return { ok: true, value: raw ? 1 : 0 };
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    const parsed = trimmed.length === 0 ? NaN : Number(trimmed);
    if (!Number.isFinite(parsed)) {
      return {
        ok: false,
        message: `Cannot convert "${raw}" to a number.`,
        hint: 'Use numeric text like "42" or "3.14", or wrap conversion inside subukan / saluhin.',
      };
    }
    return { ok: true, value: parsed };
  }
  return {
    ok: false,
    message: `Cannot convert ${formatDiwaValue(raw ?? "")} to a number.`,
    hint: "Provide a number, boolean, or numeric text to gawing_numero / to_number.",
  };
}

export function evalDiwaAdd(a: DiwaValue | undefined, b: DiwaValue | undefined): DiwaValue {
  const va = a === undefined ? 0 : a;
  const vb = b === undefined ? 0 : b;
  if (typeof va === "string" || typeof vb === "string") {
    return formatDiwaValue(va) + formatDiwaValue(vb);
  }
  if (Array.isArray(va) && Array.isArray(vb)) {
    return [...va, ...vb];
  }
  return Number(va) + Number(vb);
}

export function resolveDiwaAssetUri(
  raw: string,
  assets?: Record<string, string>
): string {
  const cleaned = String(raw ?? "").trim();
  if (!cleaned) return "";
  if (assets && /^asset:(\/\/)?/i.test(cleaned)) {
    const rawKey = cleaned.replace(/^asset:(\/\/)?/i, "").trim();
    if (rawKey) {
      if (Object.prototype.hasOwnProperty.call(assets, rawKey)) {
        return assets[rawKey];
      }
      const lowerKey = rawKey.toLowerCase();
      for (const [k, v] of Object.entries(assets)) {
        if (k.toLowerCase() === lowerKey) return v;
      }
    }
  }
  return cleaned;
}

export function sanitizeDiwaSpriteSrc(
  raw: string,
  assets?: Record<string, string>
): string {
  const resolved = resolveDiwaAssetUri(raw, assets);
  const trimmed = String(resolved ?? "").trim();
  if (!trimmed) return "";
  if (/^(javascript|vbscript):/i.test(trimmed)) return "";
  if (/^data:/i.test(trimmed) && !/^data:image\//i.test(trimmed)) return "";
  return trimmed;
}

const PURE_COLOR_MAP: Record<string, string> = {
  pula: "#ef4444",
  asul: "#3b82f6",
  berde: "#22c55e",
  luntian: "#22c55e",
  dilaw: "#eab308",
  kahel: "#f97316",
  ube: "#a855f7",
  lila: "#a855f7",
  rosas: "#ec4899",
  puti: "#f8fafc",
  itim: "#0f172a",
  abo: "#64748b",
  ginto: "#f59e0b",
};

export function normalizeDiwaColor(raw: string, fallback = "#38bdf8"): string {
  const c = String(raw ?? "").trim().toLowerCase();
  if (!c) return fallback;
  return PURE_COLOR_MAP[c] ?? String(raw).trim();
}

function numProp(
  dict: { [key: string]: DiwaValue } | undefined,
  keys: string[],
  fallback: number
): number {
  if (!dict) return fallback;
  for (const k of keys) {
    if (k in dict && dict[k] !== null && dict[k] !== undefined) {
      const val = Number(dict[k]);
      if (Number.isFinite(val)) return val;
    }
  }
  return fallback;
}

function optNumProp(dict: { [key: string]: DiwaValue } | undefined, keys: string[]): number | null {
  if (!dict) return null;
  for (const k of keys) {
    if (k in dict) {
      if (dict[k] === null || dict[k] === undefined) return null;
      const val = Number(dict[k]);
      if (Number.isFinite(val)) return val;
    }
  }
  return null;
}

export function stepDiwaPhysicsPure(args: DiwaValue[]): { [key: string]: DiwaValue } {
  const body = isPlainDict(args[0]) ? args[0] : {};
  let gravity = 900;
  let dt = 1 / 60;
  let friction = 0.92;
  let maxY: number | null = 240;
  let cfg: { [key: string]: DiwaValue } | undefined;

  if (args.length >= 2 && isPlainDict(args[1])) {
    cfg = args[1];
  } else if (args.length >= 3 && isPlainDict(args[2])) {
    dt = Number(args[1] ?? 1 / 60);
    cfg = args[2];
  } else {
    gravity = args.length >= 2 ? Number(args[1] ?? 900) : 900;
    dt = args.length >= 3 ? Number(args[2] ?? 1 / 60) : 1 / 60;
    friction = args.length >= 4 ? Number(args[3] ?? 0.92) : 0.92;
    maxY = args.length >= 5 ? (args[4] === null ? null : Number(args[4] ?? 240)) : 240;
    if (args.length >= 6 && isPlainDict(args[5])) {
      cfg = args[5];
    }
  }

  if (cfg) {
    gravity = numProp(cfg, ["gravity", "grabedad"], gravity);
    dt = numProp(cfg, ["dt"], dt);
    friction = numProp(cfg, ["friction", "alitan"], friction);
    if ("max_y" in cfg || "sahig_y" in cfg || "floor_y" in cfg) {
      maxY = optNumProp(cfg, ["max_y", "sahig_y", "floor_y"]);
    }
  }

  const safeGravity = Number.isFinite(gravity) ? gravity : 900;
  const safeDt = Math.max(0.001, Math.min(0.1, Number.isFinite(dt) ? dt : 1 / 60));
  const safeFriction = Math.max(0, Math.min(1, Number.isFinite(friction) ? friction : 0.92));
  const bounce = cfg ? Math.max(0, Math.min(1, numProp(cfg, ["bounce", "talbog"], 0))) : 0;
  const minX = cfg ? optNumProp(cfg, ["min_x"]) : null;
  const maxX = cfg ? optNumProp(cfg, ["max_x"]) : null;
  const minY = cfg ? optNumProp(cfg, ["min_y"]) : null;

  let x = numProp(body, ["x"], 0);
  const prevY = numProp(body, ["y"], 0);
  let y = prevY;
  const damp = Math.pow(safeFriction, safeDt * 60);
  let vx = numProp(body, ["vx"], 0) * damp;
  let vy = numProp(body, ["vy"], 0) + safeGravity * safeDt;
  const w = numProp(body, ["w", "width", "lapad"], 32);
  const h = numProp(body, ["h", "height", "taas"], 32);

  x += vx * safeDt;
  y += vy * safeDt;

  if (minX !== null && x < minX) {
    x = minX;
    vx = bounce > 0 ? Math.abs(vx) * bounce : 0;
  }
  if (maxX !== null && x + w > maxX) {
    x = maxX - w;
    vx = bounce > 0 ? -Math.abs(vx) * bounce : 0;
  }
  if (minY !== null && y < minY) {
    y = minY;
    vy = bounce > 0 ? Math.abs(vy) * bounce : 0;
  }

  let grounded = false;
  const rawPlatforms =
    cfg && Array.isArray(cfg.platforms ?? cfg.mga_platform)
      ? ((cfg.platforms ?? cfg.mga_platform) as DiwaValue[])
      : null;

  if (rawPlatforms && vy >= 0) {
    for (const item of rawPlatforms) {
      if (!isPlainDict(item)) continue;
      const px = numProp(item, ["x"], 0);
      const py = numProp(item, ["y"], 0);
      const pw = numProp(item, ["w", "width", "lapad"], 0);
      if (pw <= 0) continue;
      if (x + w > px && x < px + pw && prevY + h <= py + 6 && y + h >= py) {
        y = py - h;
        if (bounce > 0 && Math.abs(vy) > 40) {
          vy = -vy * bounce;
        } else {
          vy = 0;
          grounded = true;
        }
        break;
      }
    }
  }

  if (maxY !== null && Number.isFinite(maxY) && y + h >= maxY) {
    y = maxY - h;
    if (bounce > 0 && Math.abs(vy) > 40) {
      vy = -vy * bounce;
    } else {
      vy = 0;
      grounded = true;
    }
  }

  return {
    ...body,
    x,
    y,
    vx,
    vy,
    w,
    h,
    grounded,
  };
}

export function collideDiwaRectPure(args: DiwaValue[]): boolean {
  if (args.length >= 2 && isPlainDict(args[0]) && isPlainDict(args[1])) {
    const a = args[0];
    const b = args[1];
    const ax = numProp(a, ["x"], 0);
    const ay = numProp(a, ["y"], 0);
    const aw = numProp(a, ["w", "width", "lapad"], 0);
    const ah = numProp(a, ["h", "height", "taas"], 0);
    const bx = numProp(b, ["x"], 0);
    const by = numProp(b, ["y"], 0);
    const bw = numProp(b, ["w", "width", "lapad"], 0);
    const bh = numProp(b, ["h", "height", "taas"], 0);
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const x1 = n(0, 0);
  const y1 = n(1, 0);
  const w1 = n(2, 0);
  const h1 = n(3, 0);
  const x2 = n(4, 0);
  const y2 = n(5, 0);
  const w2 = n(6, 0);
  const h2 = n(7, 0);
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

export function collideDiwaCirclePure(args: DiwaValue[]): boolean {
  if (args.length >= 2 && isPlainDict(args[0]) && isPlainDict(args[1])) {
    const a = args[0];
    const b = args[1];
    const dx = numProp(a, ["x"], 0) - numProp(b, ["x"], 0);
    const dy = numProp(a, ["y"], 0) - numProp(b, ["y"], 0);
    const r1 = numProp(a, ["r", "radius"], 0);
    const r2 = numProp(b, ["r", "radius"], 0);
    return dx * dx + dy * dy <= (r1 + r2) * (r1 + r2);
  }
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const dx = n(0, 0) - n(3, 0);
  const dy = n(1, 0) - n(4, 0);
  const r1 = n(2, 0);
  const r2 = n(5, 0);
  return dx * dx + dy * dy <= (r1 + r2) * (r1 + r2);
}

export function distanceDiwaPure(args: DiwaValue[]): number {
  if (args.length >= 2 && isPlainDict(args[0]) && isPlainDict(args[1])) {
    const dx = numProp(args[1], ["x"], 0) - numProp(args[0], ["x"], 0);
    const dy = numProp(args[1], ["y"], 0) - numProp(args[0], ["y"], 0);
    return Math.hypot(dx, dy);
  }
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const dx = n(2, 0) - n(0, 0);
  const dy = n(3, 0) - n(1, 0);
  return Math.hypot(dx, dy);
}

export const DIWA_PURE_BUILTIN_NAMES = new Set<string>([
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
  "index_of",
  "starts_with",
  "ends_with",
  "range",
  "make_list",
  "make_dict",
  "to_json",
  "from_json",
  "time_now",
  "date_now",
  "timestamp_ms",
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
  "to_text",
  "collide_rect",
  "collide_circle",
  "physics_step",
  "lerp",
  "distance",
]);

export type PureBuiltinEvalResult =
  | { handled: true; value: DiwaValue }
  | { handled: false };

export function evalDiwaPureBuiltin(name: string, args: DiwaValue[]): PureBuiltinEvalResult {
  const n = (idx: number, def = 0) => Number(args[idx] ?? def);
  const s = (idx: number, def = "") =>
    args[idx] === undefined ? def : formatDiwaValue(args[idx]);

  switch (name) {
    case "type_of": {
      const val = args[0];
      if (val === null || val === undefined) return { handled: true, value: "null" };
      if (isDiwaFnRef(val)) return { handled: true, value: "function" };
      if (typeof val === "number") return { handled: true, value: "number" };
      if (typeof val === "string") return { handled: true, value: "string" };
      if (typeof val === "boolean") return { handled: true, value: "boolean" };
      if (Array.isArray(val)) return { handled: true, value: "list" };
      if (isPlainDict(val)) return { handled: true, value: "dict" };
      return { handled: true, value: "null" };
    }
    case "len": {
      const target = args[0];
      if (Array.isArray(target) || typeof target === "string") {
        return { handled: true, value: target.length };
      }
      if (isPlainDict(target)) {
        return { handled: true, value: Object.keys(target).length };
      }
      return { handled: true, value: 0 };
    }
    case "push": {
      const target = args[0];
      if (Array.isArray(target)) {
        target.push(args[1] === undefined ? 0 : args[1]);
        return { handled: true, value: target.length };
      }
      return { handled: true, value: 0 };
    }
    case "pop": {
      const target = args[0];
      if (Array.isArray(target) && target.length > 0) {
        if (args.length >= 2) {
          const idx = Math.trunc(n(1, -1));
          const resolved = idx < 0 ? target.length + idx : idx;
          if (resolved >= 0 && resolved < target.length) {
            const popped = target.splice(resolved, 1)[0];
            return { handled: true, value: popped === undefined ? 0 : popped };
          }
          return { handled: true, value: 0 };
        }
        const popped = target.pop();
        return { handled: true, value: popped === undefined ? 0 : popped };
      }
      return { handled: true, value: 0 };
    }
    case "pick_random": {
      const target = args[0];
      if (Array.isArray(target)) {
        return {
          handled: true,
          value: target.length === 0 ? null : target[Math.floor(Math.random() * target.length)],
        };
      }
      if (typeof target === "string") {
        return {
          handled: true,
          value: target.length === 0 ? null : target[Math.floor(Math.random() * target.length)],
        };
      }
      if (isPlainDict(target)) {
        const ks = Object.keys(target);
        return {
          handled: true,
          value: ks.length === 0 ? null : ks[Math.floor(Math.random() * ks.length)],
        };
      }
      return { handled: true, value: null };
    }
    case "remove_at": {
      const target = args[0];
      if (!Array.isArray(target) || target.length === 0) {
        return { handled: true, value: null };
      }
      const idx = Math.trunc(n(1, 0));
      const resolved = idx < 0 ? target.length + idx : idx;
      if (resolved < 0 || resolved >= target.length) {
        return { handled: true, value: null };
      }
      const removed = target.splice(resolved, 1)[0];
      return { handled: true, value: removed === undefined ? null : removed };
    }
    case "delete_key": {
      const target = args[0];
      if (!isPlainDict(target)) return { handled: true, value: false };
      const key = s(1, "");
      if (!Object.prototype.hasOwnProperty.call(target, key)) {
        return { handled: true, value: false };
      }
      delete target[key];
      return { handled: true, value: true };
    }
    case "contains": {
      const target = args[0];
      const needle = args.length >= 2 ? args[1] : 0;
      if (Array.isArray(target)) return { handled: true, value: target.includes(needle) };
      if (typeof target === "string") {
        return { handled: true, value: target.includes(formatDiwaValue(needle)) };
      }
      if (isPlainDict(target)) {
        return {
          handled: true,
          value: Object.prototype.hasOwnProperty.call(target, formatDiwaValue(needle)),
        };
      }
      return { handled: true, value: false };
    }
    case "split": {
      const text = s(0, "");
      const sep = args.length >= 2 ? s(1, " ") : " ";
      return { handled: true, value: text.split(sep) };
    }
    case "join": {
      const target = args[0];
      const sep = args.length >= 2 ? s(1, ",") : ",";
      if (Array.isArray(target)) {
        return { handled: true, value: target.map((v) => formatDiwaValue(v)).join(sep) };
      }
      return { handled: true, value: "" };
    }
    case "slice": {
      const target = args[0];
      const start = Math.trunc(n(1, 0));
      const end = args.length >= 3 ? Math.trunc(n(2, 0)) : undefined;
      if (Array.isArray(target) || typeof target === "string") {
        return { handled: true, value: target.slice(start, end) };
      }
      return { handled: true, value: "" };
    }
    case "repeat_text": {
      const text = s(0, "");
      const rawCount = Math.trunc(n(1, 1));
      const count = Number.isFinite(rawCount) ? Math.max(0, Math.min(10000, rawCount)) : 0;
      return { handled: true, value: text.repeat(count) };
    }
    case "progress_bar": {
      const val = n(0, 0);
      const max = n(1, 100);
      const rawW = args.length >= 3 ? Math.trunc(n(2, 20)) : 20;
      const width = Number.isFinite(rawW) ? Math.max(1, Math.min(80, rawW)) : 20;
      const ratio = max <= 0 ? 0 : Math.min(Math.max(val / max, 0), 1);
      const filled = Math.round(ratio * width);
      return { handled: true, value: `[${"█".repeat(filled)}${"░".repeat(width - filled)}]` };
    }
    case "upper":
      return { handled: true, value: s(0, "").toUpperCase() };
    case "lower":
      return { handled: true, value: s(0, "").toLowerCase() };
    case "trim":
      return { handled: true, value: s(0, "").trim() };
    case "replace": {
      const text = s(0, "");
      const needle = s(1, "");
      const replacement = s(2, "");
      return {
        handled: true,
        value: needle.length === 0 ? text : text.split(needle).join(replacement),
      };
    }
    case "sort": {
      const target = args[0];
      if (!Array.isArray(target)) return { handled: true, value: [] };
      const copy = [...target];
      const allNumbers = copy.every((v) => typeof v === "number" && Number.isFinite(v));
      if (allNumbers) {
        return { handled: true, value: (copy as number[]).sort((a, b) => a - b) };
      }
      return {
        handled: true,
        value: copy.sort((a, b) => formatDiwaValue(a).localeCompare(formatDiwaValue(b))),
      };
    }
    case "reverse": {
      const target = args[0];
      if (Array.isArray(target)) return { handled: true, value: [...target].reverse() };
      if (typeof target === "string") {
        return { handled: true, value: Array.from(target).reverse().join("") };
      }
      return { handled: true, value: "" };
    }
    case "keys": {
      const target = args[0];
      return { handled: true, value: isPlainDict(target) ? Object.keys(target) : [] };
    }
    case "index_of": {
      const target = args[0];
      if (Array.isArray(target)) {
        return { handled: true, value: target.indexOf(args.length >= 2 ? args[1] : 0) };
      }
      if (typeof target === "string") {
        return { handled: true, value: target.indexOf(s(1, "")) };
      }
      return { handled: true, value: -1 };
    }
    case "starts_with":
      return { handled: true, value: s(0, "").startsWith(s(1, "")) };
    case "ends_with":
      return { handled: true, value: s(0, "").endsWith(s(1, "")) };
    case "range": {
      let start = 0;
      let stop = 0;
      let step = 1;
      if (args.length === 1) {
        stop = Math.trunc(n(0, 0));
      } else if (args.length >= 2) {
        start = Math.trunc(n(0, 0));
        stop = Math.trunc(n(1, 0));
        if (args.length >= 3) step = Math.trunc(n(2, 1));
      }
      if (!Number.isFinite(start) || !Number.isFinite(stop) || !Number.isFinite(step) || step === 0) {
        return { handled: true, value: [] };
      }
      const out: number[] = [];
      const maxItems = 100000;
      if (step > 0) {
        for (let cur = start; cur < stop && out.length < maxItems; cur += step) out.push(cur);
      } else {
        for (let cur = start; cur > stop && out.length < maxItems; cur += step) out.push(cur);
      }
      return { handled: true, value: out };
    }
    case "make_list":
      return { handled: true, value: [...args] };
    case "make_dict": {
      if (args.length === 0) return { handled: true, value: {} };
      if (args.length === 1 && isPlainDict(args[0])) return { handled: true, value: { ...args[0] } };
      const obj: { [key: string]: DiwaValue } = {};
      for (let idx = 0; idx < args.length; idx += 2) {
        const key = formatDiwaValue(args[idx]);
        obj[key] = idx + 1 < args.length ? args[idx + 1] : null;
      }
      return { handled: true, value: obj };
    }
    case "to_json":
      return { handled: true, value: JSON.stringify(args.length === 0 ? null : args[0]) };
    case "from_json": {
      const raw = s(0, "");
      try {
        return { handled: true, value: JSON.parse(raw) as DiwaValue };
      } catch {
        return { handled: true, value: null };
      }
    }
    case "time_now": {
      const d = new Date();
      const pad = (x: number) => String(x).padStart(2, "0");
      return {
        handled: true,
        value: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
      };
    }
    case "date_now": {
      const d = new Date();
      const pad = (x: number) => String(x).padStart(2, "0");
      return {
        handled: true,
        value: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      };
    }
    case "timestamp_ms":
      return { handled: true, value: Date.now() };
    case "sin":
      return { handled: true, value: Math.sin(n(0)) };
    case "cos":
      return { handled: true, value: Math.cos(n(0)) };
    case "tan":
      return { handled: true, value: Math.tan(n(0)) };
    case "abs":
      return { handled: true, value: Math.abs(n(0)) };
    case "sqrt":
      return { handled: true, value: Math.sqrt(Math.max(0, n(0))) };
    case "floor":
      return { handled: true, value: Math.floor(n(0)) };
    case "ceil":
      return { handled: true, value: Math.ceil(n(0)) };
    case "round":
      return { handled: true, value: Math.round(n(0)) };
    case "pow":
      return { handled: true, value: Math.pow(n(0), n(1)) };
    case "log": {
      const val = n(0);
      return {
        handled: true,
        value: args.length >= 2 ? Math.log(val) / Math.log(n(1)) : Math.log(val),
      };
    }
    case "min":
      return { handled: true, value: Math.min(n(0), n(1)) };
    case "max":
      return { handled: true, value: Math.max(n(0), n(1)) };
    case "clamp":
      return { handled: true, value: Math.min(Math.max(n(0), n(1)), n(2)) };
    case "rand": {
      const lo = n(0, 0);
      const hi = n(1, 1);
      return { handled: true, value: lo + Math.random() * (hi - lo) };
    }
    case "rand_int": {
      const a = Math.trunc(n(0, 1));
      const b = Math.trunc(n(1, 6));
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      return {
        handled: true,
        value: Math.floor(Math.random() * (hi - lo + 1)) + lo,
      };
    }
    case "to_text":
      return { handled: true, value: args.length === 0 ? "" : formatDiwaValue(args[0]) };
    case "collide_rect":
      return { handled: true, value: collideDiwaRectPure(args) };
    case "collide_circle":
      return { handled: true, value: collideDiwaCirclePure(args) };
    case "physics_step":
      return { handled: true, value: stepDiwaPhysicsPure(args) };
    case "lerp": {
      const a = n(0, 0);
      const b = n(1, 0);
      const t = Math.max(0, Math.min(1, n(2, 0)));
      return { handled: true, value: a + (b - a) * t };
    }
    case "distance":
      return { handled: true, value: distanceDiwaPure(args) };
    default:
      return { handled: false };
  }
}
