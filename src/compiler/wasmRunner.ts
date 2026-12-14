export interface WasmRunResult {
  ok: boolean;
  stdout: string;
  exitCode: number;
  durationMs: number;
  error?: string;
}

export interface WasmRunOptions {
  maxOutputBytes?: number;
}

/**
 * Compiles and executes a Diwa-emitted WASI WebAssembly module inside a sandboxed
 * browser or Node.js `WebAssembly` runtime with strict linear-memory bounds checks.
 */
export async function runWasmWasi(
  wasmBytes: Uint8Array,
  options?: WasmRunOptions
): Promise<WasmRunResult> {
  const t0 = performance.now();
  const maxOutputBytes = Math.max(1024, Math.min(1024 * 1024, options?.maxOutputBytes ?? 262144));

  if (!(wasmBytes instanceof Uint8Array) || wasmBytes.byteLength < 8) {
    return {
      ok: false,
      stdout: "",
      exitCode: 1,
      durationMs: 0,
      error: "Invalid WebAssembly binary buffer.",
    };
  }

  let wasmMemory: WebAssembly.Memory | null = null;
  const outputChunks: Uint8Array[] = [];
  let totalOutputBytes = 0;
  let outputTruncated = false;

  const wasiImports: WebAssembly.Imports = {
    wasi_snapshot_preview1: {
      fd_write: (fd: number, iovsPtr: number, iovsLen: number, nwrittenPtr: number): number => {
        if (!wasmMemory) return 8; // WASI EBADF
        if (fd !== 1 && fd !== 2) return 8;
        const buf = wasmMemory.buffer;
        const view = new DataView(buf);
        const memBytes = new Uint8Array(buf);
        const memLen = buf.byteLength;

        if (iovsLen < 0 || iovsLen > 1024) return 28; // WASI EINVAL
        if (iovsPtr < 0 || iovsPtr + iovsLen * 8 > memLen) return 21; // WASI EFAULT
        if (nwrittenPtr < 0 || nwrittenPtr + 4 > memLen) return 21;

        let written = 0;
        for (let i = 0; i < iovsLen; i++) {
          const base = iovsPtr + i * 8;
          const ptr = view.getUint32(base, true);
          const len = view.getUint32(base + 4, true);
          if (ptr + len > memLen) return 21;
          if (!outputTruncated && len > 0) {
            const remaining = maxOutputBytes - totalOutputBytes;
            const take = Math.min(len, remaining);
            if (take > 0) {
              outputChunks.push(memBytes.slice(ptr, ptr + take));
              totalOutputBytes += take;
            }
            if (take < len) outputTruncated = true;
          }
          written += len;
        }
        view.setUint32(nwrittenPtr, written >>> 0, true);
        return 0; // WASI ESUCESS
      },
      proc_exit: (code: number) => {
        throw new Error(`__WASI_EXIT__:${code | 0}`);
      },
    },
  };

  try {
    const cleanBytes = Uint8Array.from(wasmBytes);
    const mod = await WebAssembly.compile(cleanBytes);
    const instance = await WebAssembly.instantiate(mod, wasiImports);
    const exportedMem = instance.exports.memory;
    if (exportedMem instanceof WebAssembly.Memory) {
      wasmMemory = exportedMem;
    }

    const entry =
      typeof instance.exports._start === "function"
        ? (instance.exports._start as () => void)
        : typeof instance.exports.diwa_main === "function"
          ? (instance.exports.diwa_main as () => void)
          : null;

    if (!entry) {
      return {
        ok: false,
        stdout: "",
        exitCode: 1,
        durationMs: Number((performance.now() - t0).toFixed(2)),
        error: "WebAssembly module exports neither _start nor diwa_main.",
      };
    }

    let exitCode = 0;
    try {
      entry();
    } catch (execErr) {
      const msg = execErr instanceof Error ? execErr.message : String(execErr);
      if (msg.startsWith("__WASI_EXIT__:")) {
        exitCode = Number(msg.slice("__WASI_EXIT__:".length)) || 0;
      } else {
        throw execErr;
      }
    }

    const merged = new Uint8Array(totalOutputBytes);
    let offset = 0;
    for (const chunk of outputChunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const decoder = new TextDecoder();
    const stdout = decoder.decode(merged) + (outputTruncated ? "\n...[output truncated]" : "");

    return {
      ok: exitCode === 0,
      stdout,
      exitCode,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    };
  } catch (err) {
    return {
      ok: false,
      stdout: "",
      exitCode: 1,
      durationMs: Number((performance.now() - t0).toFixed(2)),
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
