import type { BytecodeProgram } from "./types";

function lebU32(val: number): number[] {
  const out: number[] = [];
  let v = val >>> 0;
  do {
    let byte = v & 0x7f;
    v >>>= 7;
    if (v !== 0) byte |= 0x80;
    out.push(byte);
  } while (v !== 0);
  return out;
}

function lebS32(val: number): number[] {
  const out: number[] = [];
  let v = val | 0;
  while (true) {
    const byte = v & 0x7f;
    v >>= 7;
    if ((v === 0 && (byte & 0x40) === 0) || (v === -1 && (byte & 0x40) !== 0)) {
      out.push(byte);
      break;
    }
    out.push(byte | 0x80);
  }
  return out;
}

function f64Le(num: number): number[] {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, num, true);
  return Array.from(new Uint8Array(buf));
}

function utf8Bytes(str: string): number[] {
  return Array.from(new TextEncoder().encode(str));
}

function wasmStr(str: string): number[] {
  const b = utf8Bytes(str);
  return [...lebU32(b.length), ...b];
}

function makeSection(id: number, payload: number[]): number[] {
  return [id, ...lebU32(payload.length), ...payload];
}

function funcBody(locals: { count: number; type: number }[], code: number[]): number[] {
  const localGroups = [
    ...lebU32(locals.length),
    ...locals.flatMap((g) => [...lebU32(g.count), g.type]),
  ];
  const full = [...localGroups, ...code, 0x0b];
  return [...lebU32(full.length), ...full];
}

// WASM value types
const T_I32 = 0x7f;
const T_I64 = 0x7e;
const T_F64 = 0x7c;

// WASM opcodes
const OP_UNREACHABLE = 0x00;
const OP_NOP = 0x01;
const OP_BLOCK_VOID = [0x02, 0x40];
const OP_LOOP_VOID = [0x03, 0x40];
const OP_IF_VOID = [0x04, 0x40];
const OP_ELSE = 0x05;
const OP_END = 0x0b;
const OP_BR = 0x0c;
const OP_BR_IF = 0x0d;
const OP_RETURN = 0x0f;
const OP_CALL = 0x10;
const OP_DROP = 0x1a;

const OP_LGET = 0x20;
const OP_LSET = 0x21;
const OP_LTEE = 0x22;
const OP_GGET = 0x23;
const OP_GSET = 0x24;

const OP_I32_LOAD = (off = 0) => [0x28, 0x02, ...lebU32(off)];
const OP_I64_LOAD = (off = 0) => [0x29, 0x03, ...lebU32(off)];
const OP_F64_LOAD = (off = 0) => [0x2b, 0x03, ...lebU32(off)];
const OP_I32_LOAD8_U = (off = 0) => [0x2d, 0x00, ...lebU32(off)];

const OP_I32_STORE = (off = 0) => [0x36, 0x02, ...lebU32(off)];
const OP_I64_STORE = (off = 0) => [0x37, 0x03, ...lebU32(off)];
const OP_F64_STORE = (off = 0) => [0x39, 0x03, ...lebU32(off)];
const OP_I32_STORE8 = (off = 0) => [0x3a, 0x00, ...lebU32(off)];

const OP_MEM_SIZE = [0x3f, 0x00];
const OP_MEM_GROW = [0x40, 0x00];

const I32 = (v: number) => [0x41, ...lebS32(v)];
const I64 = (v: number) => [0x42, ...lebS32(v)];
const F64 = (v: number) => [0x44, ...f64Le(v)];

const OP_I32_EQZ = 0x45;
const OP_I32_EQ = 0x46;
const OP_I32_NE = 0x47;
const OP_I32_LT_S = 0x48;
const OP_I32_GT_S = 0x4a;
const OP_I32_LE_S = 0x4c;
const OP_I32_GE_S = 0x4e;

const OP_I64_EQZ = 0x50;
const OP_I64_GT_S = 0x55;

const OP_F64_EQ = 0x61;
const OP_F64_NE = 0x62;
const OP_F64_LT = 0x63;
const OP_F64_GT = 0x64;
const OP_F64_LE = 0x65;
const OP_F64_GE = 0x66;

const OP_I32_ADD = 0x6a;
const OP_I32_SUB = 0x6b;
const OP_I32_MUL = 0x6c;
const OP_I32_DIV_S = 0x6d;
const OP_I32_REM_S = 0x6f;
const OP_I32_AND = 0x71;
const OP_I32_OR = 0x72;

const OP_I64_DIV_S = 0x7f;
const OP_I64_REM_S = 0x81;

const OP_F64_ABS = 0x99;
const OP_F64_NEG = 0x9a;
const OP_F64_CEIL = 0x9b;
const OP_F64_FLOOR = 0x9c;
const OP_F64_TRUNC = 0x9d;
const OP_F64_NEAREST = 0x9e;
const OP_F64_SQRT = 0x9f;
const OP_F64_ADD = 0xa0;
const OP_F64_SUB = 0xa1;
const OP_F64_MUL = 0xa2;
const OP_F64_DIV = 0xa3;
const OP_F64_MIN = 0xa4;
const OP_F64_MAX = 0xa5;

const OP_I32_TRUNC_F64_S = 0xaa;
const OP_I32_WRAP_I64 = 0xa7;
const OP_I64_TRUNC_F64_S = 0xb0;
const OP_F64_CONVERT_I32_S = 0xb7;
const OP_F64_CONVERT_I64_S = 0xb9;

// Linear memory map (initial 32 pages = 2,097,152 bytes, auto-grows via memory.grow)
const INITIAL_MEM_PAGES = 32;
const MEM_IOVEC = 0; // 0..7
const MEM_NWRITTEN = 8; // 8..11
const MEM_NUM_SCRATCH = 16; // 16..79 (64 bytes for numeric formatting)
const MEM_CONST_TRUE = 80; // "true" (4)
const MEM_CONST_FALSE = 84; // "false" (5)
const MEM_CONST_NULL = 89; // "null" (4)
const MEM_CONST_SPACE = 93; // " " (1)
const MEM_CONST_NEWLINE = 94; // "\n" (1)
const MEM_CONST_ZERO = 95; // "0" (1)
const MEM_CONST_NAN = 96; // "NaN" (3)
const MEM_CONST_INF = 99; // "Infinity" (8)
const MEM_CONST_LBRACK = 107; // "[" (1)
const MEM_CONST_RBRACK = 108; // "]" (1)
const MEM_CONST_LBRACE = 109; // "{" (1)
const MEM_CONST_RBRACE = 110; // "}" (1)
const MEM_CONST_COMMA = 111; // "," (1)
const MEM_CONST_COLON = 112; // ":" (1)
const MEM_CONST_QUOTE = 113; // "\"" (1)
const MEM_CONST_FN = 114; // "[fn]" (4)
const MEM_CONST_BSLASH = 118; // "\\" (1)
const MEM_CONST_ESC_N = 119; // "\\n" (2)
const MEM_CONST_DOTS = 121; // "[...]" (5)

const MEM_STR_POOL = 1024;
const MEM_STACK_BASE = 16384; // 0x4000 (8KB stack = 512 slots)
const MEM_GLOBALS_BASE = 24576; // 0x6000 (up to 2560 global variable slots)
const MEM_RETSTACK_BASE = 65536; // 0x10000 (8KB retstack = 1024 call frames)
const MEM_HEAP_START = 73728; // 0x12000 (growable heap)

// Value tags (zero = uninit)
const TAG_UNINIT = 0;
const TAG_NUM = 1;
const TAG_STR = 2;
const TAG_BOOL = 3;
const TAG_NULL = 4;
const TAG_FN = 5;
const TAG_LIST = 6;
const TAG_DICT = 7;

// Globals indices
const G_SP = 0;
const G_FP = 1;
const G_CALL_DEPTH = 2;
const G_HEAP = 3;
const G_TMP_PTR = 4;
const G_TMP_LEN = 5;
const G_FMT_PTR = 6;
const G_FMT_LEN = 7;
const G_FMT_CAP = 8;

// Function indices
const FN_FD_WRITE = 0; // import (i32, i32, i32, i32) -> i32
const FN_WRITE_BYTES = 1; // (ptr: i32, len: i32) -> ()
const FN_ALLOC = 2; // (bytes: i32) -> i32
const FN_PUSH_NUM = 3; // (v: f64) -> ()
const FN_PUSH_STR = 4; // (ptr: i32, len: i32) -> ()
const FN_PUSH_BOOL = 5; // (b: i32) -> ()
const FN_PUSH_NULL = 6; // () -> ()
const FN_PUSH_LIST = 7; // (hdr: i32) -> ()
const FN_PUSH_DICT = 8; // (hdr: i32) -> ()
const FN_SLOT_TO_F64 = 9; // (addr: i32) -> f64
const FN_SLOT_TO_BOOL = 10; // (addr: i32) -> i32
const FN_FORMAT_F64 = 11; // (v: f64) -> ()
const FN_FMT_RESET = 12; // () -> ()
const FN_FMT_APPEND = 13; // (ptr: i32, len: i32) -> ()
const FN_FMT_SLOT = 14; // (addr: i32, quoteStr: i32, depth: i32) -> ()
const FN_SLOT_TO_STR = 15; // (addr: i32) -> ()
const FN_STR_EQ = 16; // (p1: i32, l1: i32, p2: i32, l2: i32) -> i32
const FN_LIST_NEW = 17; // (cap: i32) -> i32
const FN_LIST_PUSH = 18; // (hdr: i32, slotAddr: i32) -> ()
const FN_DICT_NEW = 19; // (cap: i32) -> i32
const FN_DICT_SET = 20; // (hdr: i32, keyPtr: i32, keyLen: i32, valSlotAddr: i32) -> ()
const FN_DICT_GET = 21; // (hdr: i32, keyPtr: i32, keyLen: i32) -> i32
const FN_CONCAT_HEAPS = 22; // (p1, l1, p2, l2) -> ()
const FN_OP_ADD = 23; // () -> ()
const FN_OP_EQ = 24; // (negate: i32) -> ()
const FN_PRINT_ARGS = 25; // (argc: i32) -> ()
const FN_POW_F64 = 26; // (base: f64, exp: f64) -> f64
const FN_SIN_F64 = 27; // (x: f64) -> f64
const FN_COS_F64 = 28; // (x: f64) -> f64
const FN_LN_F64 = 29; // (x: f64) -> f64
const FN_RESOLVE_VAR_READ = 30; // (varOff: i32) -> i32
const FN_RESOLVE_VAR_WRITE = 31; // (varOff: i32, forceLocal: i32) -> i32
const FN_EXEC = 32; // (entryIp: i32) -> ()
const FN_DIWA_MAIN = 33; // () -> ()
const FN_START = 34; // () -> ()

export function buildWasiWasmBinary(prog: BytecodeProgram): {
  wasmBytes: Uint8Array;
  watText: string;
} {
  // 1. Collect static string pool and variable IDs
  const strPoolMap = new Map<string, { offset: number; len: number }>();
  const strPoolBytes: number[] = [];
  const internStr = (s: string): { offset: number; len: number } => {
    const existing = strPoolMap.get(s);
    if (existing) return existing;
    const encoded = utf8Bytes(s);
    const offset = MEM_STR_POOL + strPoolBytes.length;
    strPoolBytes.push(...encoded);
    const entry = { offset, len: encoded.length };
    strPoolMap.set(s, entry);
    return entry;
  };

  const varIdMap = new Map<string, number>();
  const getVarId = (name: string): number => {
    let id = varIdMap.get(name);
    if (id === undefined) {
      id = varIdMap.size;
      varIdMap.set(name, id);
    }
    return id;
  };

  // Detect param STORE indices (entryAddr .. entryAddr + params.length - 1)
  const forcedLocalIps = new Set<number>();
  for (const fn of Object.values(prog.functions ?? {})) {
    for (let k = 0; k < fn.params.length; k++) {
      forcedLocalIps.add(fn.entryAddr + k);
    }
  }

  for (const inst of prog.instructions) {
    if (inst.op === "PUSH_STR") internStr(inst.val);
    else if (inst.op === "LOAD" || inst.op === "STORE") getVarId(inst.name);
    else if (inst.op === "CALL_FN") getVarId(inst.name);
    else if (inst.op === "MAKE_DICT") {
      for (const k of inst.keys) internStr(k);
    } else if (inst.op === "MAKE_CLOSURE" && inst.bindName) {
      getVarId(inst.bindName);
    }
  }
  const numVars = Math.max(1, varIdMap.size);
  const frameStride = numVars * 16;
  const frameTotalBytes = 16 + frameStride;

  // Helpers to emit common sequences
  const callFn = (idx: number) => [OP_CALL, ...lebU32(idx)];
  const lget = (idx: number) => [OP_LGET, ...lebU32(idx)];
  const lset = (idx: number) => [OP_LSET, ...lebU32(idx)];
  const ltee = (idx: number) => [OP_LTEE, ...lebU32(idx)];
  const gget = (idx: number) => [OP_GGET, ...lebU32(idx)];
  const gset = (idx: number) => [OP_GSET, ...lebU32(idx)];

  // Copy 16-byte slot
  const copySlot16 = (dstCode: number[], srcCode: number[]): number[] => [
    ...dstCode,
    ...srcCode,
    ...OP_I64_LOAD(0),
    ...OP_I64_STORE(0),
    ...dstCode,
    ...srcCode,
    ...OP_I64_LOAD(8),
    ...OP_I64_STORE(8),
  ];

  // Memcpy loop: copies len bytes from src -> dst
  const emitMemcpy = (dstL: number, srcL: number, lenL: number, idxL: number): number[] => [
    ...I32(0),
    ...lset(idxL),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(idxL),
    ...lget(lenL),
    OP_I32_GE_S,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(dstL),
    ...lget(idxL),
    OP_I32_ADD,
    ...lget(srcL),
    ...lget(idxL),
    OP_I32_ADD,
    ...OP_I32_LOAD8_U(0),
    ...OP_I32_STORE8(0),
    ...lget(idxL),
    ...I32(1),
    OP_I32_ADD,
    ...lset(idxL),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
  ];

  // 2. Build helper function bodies

  // FN_WRITE_BYTES (ptr=0, len=1)
  const bodyWriteBytes = funcBody([], [
    ...I32(MEM_IOVEC),
    ...lget(0),
    ...OP_I32_STORE(0),
    ...I32(MEM_IOVEC),
    ...lget(1),
    ...OP_I32_STORE(4),
    ...I32(1), // stdout fd
    ...I32(MEM_IOVEC),
    ...I32(1),
    ...I32(MEM_NWRITTEN),
    ...callFn(FN_FD_WRITE),
    OP_DROP,
  ]);

  // FN_ALLOC (bytes=0) -> i32; locals: aligned(1), ptr(2), endPtr(3), memBytes(4), pages(5)
  const bodyAlloc = funcBody([{ count: 5, type: T_I32 }], [
    ...lget(0),
    ...I32(7),
    OP_I32_ADD,
    ...I32(-8),
    OP_I32_AND,
    ...ltee(1),
    ...I32(8),
    OP_I32_LT_S,
    ...OP_IF_VOID,
    ...I32(8),
    ...lset(1),
    OP_END,
    ...gget(G_HEAP),
    ...ltee(2),
    ...lget(1),
    OP_I32_ADD,
    ...ltee(3),
    ...OP_MEM_SIZE,
    ...I32(65536),
    OP_I32_MUL,
    ...ltee(4),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...lget(3),
    ...lget(4),
    OP_I32_SUB,
    ...I32(65535),
    OP_I32_ADD,
    ...I32(65536),
    OP_I32_DIV_S,
    ...lset(5),
    ...lget(5),
    ...OP_MEM_GROW,
    ...I32(-1),
    OP_I32_EQ,
    ...OP_IF_VOID,
    OP_UNREACHABLE,
    OP_END,
    OP_END,
    ...lget(3),
    ...gset(G_HEAP),
    ...lget(2),
  ]);

  // FN_PUSH_NUM (v: f64 = 0)
  const bodyPushNum = funcBody([], [
    ...gget(G_SP),
    ...I32(TAG_NUM),
    ...OP_I32_STORE(0),
    ...gget(G_SP),
    ...lget(0),
    ...OP_F64_STORE(8),
    ...gget(G_SP),
    ...I32(16),
    OP_I32_ADD,
    ...gset(G_SP),
  ]);

  // FN_PUSH_STR (ptr=0, len=1)
  const bodyPushStr = funcBody([], [
    ...gget(G_SP),
    ...I32(TAG_STR),
    ...OP_I32_STORE(0),
    ...gget(G_SP),
    ...lget(0),
    ...OP_I32_STORE(8),
    ...gget(G_SP),
    ...lget(1),
    ...OP_I32_STORE(12),
    ...gget(G_SP),
    ...I32(16),
    OP_I32_ADD,
    ...gset(G_SP),
  ]);

  // FN_PUSH_BOOL (b=0)
  const bodyPushBool = funcBody([], [
    ...gget(G_SP),
    ...I32(TAG_BOOL),
    ...OP_I32_STORE(0),
    ...gget(G_SP),
    ...lget(0),
    ...I32(0),
    OP_I32_NE,
    ...OP_I32_STORE(8),
    ...gget(G_SP),
    ...I32(16),
    OP_I32_ADD,
    ...gset(G_SP),
  ]);

  // FN_PUSH_NULL ()
  const bodyPushNull = funcBody([], [
    ...gget(G_SP),
    ...I32(TAG_NULL),
    ...OP_I32_STORE(0),
    ...gget(G_SP),
    ...I64(0),
    ...OP_I64_STORE(8),
    ...gget(G_SP),
    ...I32(16),
    OP_I32_ADD,
    ...gset(G_SP),
  ]);

  // FN_PUSH_LIST (hdr=0)
  const bodyPushList = funcBody([], [
    ...gget(G_SP),
    ...I32(TAG_LIST),
    ...OP_I32_STORE(0),
    ...gget(G_SP),
    ...I32(0),
    ...OP_I32_STORE(4),
    ...gget(G_SP),
    ...lget(0),
    ...OP_I32_STORE(8),
    ...gget(G_SP),
    ...I32(0),
    ...OP_I32_STORE(12),
    ...gget(G_SP),
    ...I32(16),
    OP_I32_ADD,
    ...gset(G_SP),
  ]);

  // FN_PUSH_DICT (hdr=0)
  const bodyPushDict = funcBody([], [
    ...gget(G_SP),
    ...I32(TAG_DICT),
    ...OP_I32_STORE(0),
    ...gget(G_SP),
    ...I32(0),
    ...OP_I32_STORE(4),
    ...gget(G_SP),
    ...lget(0),
    ...OP_I32_STORE(8),
    ...gget(G_SP),
    ...I32(0),
    ...OP_I32_STORE(12),
    ...gget(G_SP),
    ...I32(16),
    OP_I32_ADD,
    ...gset(G_SP),
  ]);

  // FN_SLOT_TO_F64 (addr=0) -> f64; locals: tag(1), p(2), l(3), i(4), sign(5), ch(6), acc(7: f64), div(8: f64), seenDot(9)
  const bodySlotToF64 = funcBody(
    [
      { count: 6, type: T_I32 },
      { count: 2, type: T_F64 },
      { count: 1, type: T_I32 },
    ],
    [
      ...lget(0),
      ...OP_I32_LOAD(0),
      ...ltee(1),
      ...I32(TAG_NUM),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...lget(0),
      ...OP_F64_LOAD(8),
      OP_RETURN,
      OP_END,
      ...lget(1),
      ...I32(TAG_BOOL),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...lget(0),
      ...OP_I32_LOAD(8),
      OP_F64_CONVERT_I32_S,
      OP_RETURN,
      OP_END,
      ...lget(1),
      ...I32(TAG_STR),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...lget(0),
      ...OP_I32_LOAD(8),
      ...lset(2),
      ...lget(0),
      ...OP_I32_LOAD(12),
      ...lset(3),
      ...I32(0),
      ...lset(4),
      ...I32(1),
      ...lset(5),
      ...F64(0),
      ...lset(7),
      ...F64(1),
      ...lset(8),
      ...I32(0),
      ...lset(9),
      ...lget(3),
      ...I32(0),
      OP_I32_GT_S,
      ...OP_IF_VOID,
      ...lget(2),
      ...OP_I32_LOAD8_U(0),
      ...I32(45),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...I32(-1),
      ...lset(5),
      ...I32(1),
      ...lset(4),
      OP_END,
      OP_END,
      ...OP_BLOCK_VOID,
      ...OP_LOOP_VOID,
      ...lget(4),
      ...lget(3),
      OP_I32_GE_S,
      OP_BR_IF,
      ...lebU32(1),
      ...lget(2),
      ...lget(4),
      OP_I32_ADD,
      ...OP_I32_LOAD8_U(0),
      ...lset(6),
      ...lget(6),
      ...I32(46),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...lget(9),
      OP_BR_IF,
      ...lebU32(2),
      ...I32(1),
      ...lset(9),
      OP_ELSE,
      ...lget(6),
      ...I32(48),
      OP_I32_GE_S,
      ...lget(6),
      ...I32(57),
      OP_I32_LE_S,
      OP_I32_AND,
      ...OP_IF_VOID,
      ...lget(9),
      ...OP_IF_VOID,
      ...lget(8),
      ...F64(10),
      OP_F64_MUL,
      ...lset(8),
      ...lget(7),
      ...lget(6),
      ...I32(48),
      OP_I32_SUB,
      OP_F64_CONVERT_I32_S,
      ...lget(8),
      OP_F64_DIV,
      OP_F64_ADD,
      ...lset(7),
      OP_ELSE,
      ...lget(7),
      ...F64(10),
      OP_F64_MUL,
      ...lget(6),
      ...I32(48),
      OP_I32_SUB,
      OP_F64_CONVERT_I32_S,
      OP_F64_ADD,
      ...lset(7),
      OP_END,
      OP_ELSE,
      OP_BR,
      ...lebU32(3),
      OP_END,
      OP_END,
      ...lget(4),
      ...I32(1),
      OP_I32_ADD,
      ...lset(4),
      OP_BR,
      ...lebU32(0),
      OP_END,
      OP_END,
      ...lget(7),
      ...lget(5),
      OP_F64_CONVERT_I32_S,
      OP_F64_MUL,
      OP_RETURN,
      OP_END,
      ...F64(0),
    ]
  );

  // FN_SLOT_TO_BOOL (addr=0) -> i32; locals: tag(1), val(2: f64)
  const bodySlotToBool = funcBody(
    [{ count: 1, type: T_I32 }, { count: 1, type: T_F64 }],
    [
      ...lget(0),
      ...OP_I32_LOAD(0),
      ...ltee(1),
      ...I32(TAG_BOOL),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...lget(0),
      ...OP_I32_LOAD(8),
      ...I32(0),
      OP_I32_NE,
      OP_RETURN,
      OP_END,
      ...lget(1),
      ...I32(TAG_NUM),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...lget(0),
      ...OP_F64_LOAD(8),
      ...ltee(2),
      ...F64(0),
      OP_F64_NE,
      ...lget(2),
      ...lget(2),
      OP_F64_EQ,
      OP_I32_AND,
      OP_RETURN,
      OP_END,
      ...lget(1),
      ...I32(TAG_STR),
      OP_I32_EQ,
      ...OP_IF_VOID,
      ...lget(0),
      ...OP_I32_LOAD(12),
      ...I32(0),
      OP_I32_GT_S,
      OP_RETURN,
      OP_END,
      ...lget(1),
      ...I32(TAG_FN),
      OP_I32_EQ,
      ...lget(1),
      ...I32(TAG_LIST),
      OP_I32_EQ,
      OP_I32_OR,
      ...lget(1),
      ...I32(TAG_DICT),
      OP_I32_EQ,
      OP_I32_OR,
      ...OP_IF_VOID,
      ...I32(1),
      OP_RETURN,
      OP_END,
      ...I32(0),
    ]
  );

  // FN_FORMAT_F64 (v: f64 = 0) -> () sets G_TMP_PTR & G_TMP_LEN
  const bodyFormatF64 = funcBody(
    [
      { count: 1, type: T_I32 },
      { count: 1, type: T_I64 },
      { count: 1, type: T_I32 },
      { count: 1, type: T_F64 },
      { count: 1, type: T_I64 },
      { count: 3, type: T_I32 },
    ],
    [
      ...lget(0),
      ...lget(0),
      OP_F64_NE,
      ...OP_IF_VOID,
      ...I32(MEM_CONST_NAN),
      ...gset(G_TMP_PTR),
      ...I32(3),
      ...gset(G_TMP_LEN),
      OP_RETURN,
      OP_END,
      ...lget(0),
      ...F64(0),
      OP_F64_EQ,
      ...OP_IF_VOID,
      ...I32(MEM_CONST_ZERO),
      ...gset(G_TMP_PTR),
      ...I32(1),
      ...gset(G_TMP_LEN),
      OP_RETURN,
      OP_END,
      ...I32(0),
      ...lset(1),
      ...lget(0),
      ...F64(0),
      OP_F64_LT,
      ...OP_IF_VOID,
      ...I32(1),
      ...lset(1),
      ...lget(0),
      OP_F64_NEG,
      ...lset(0),
      OP_END,
      ...lget(0),
      ...F64(9e15),
      OP_F64_GE,
      ...OP_IF_VOID,
      ...I32(MEM_CONST_INF),
      ...gset(G_TMP_PTR),
      ...I32(8),
      ...gset(G_TMP_LEN),
      OP_RETURN,
      OP_END,
      ...lget(0),
      OP_I64_TRUNC_F64_S,
      ...lset(2),
      ...lget(0),
      ...lget(2),
      OP_F64_CONVERT_I64_S,
      OP_F64_SUB,
      ...lset(4),
      ...I32(MEM_NUM_SCRATCH + 40),
      ...lset(3),
      ...lget(2),
      OP_I64_EQZ,
      ...OP_IF_VOID,
      ...lget(3),
      ...I32(1),
      OP_I32_SUB,
      ...ltee(3),
      ...I32(48),
      ...OP_I32_STORE8(0),
      OP_ELSE,
      ...OP_BLOCK_VOID,
      ...OP_LOOP_VOID,
      ...lget(2),
      OP_I64_EQZ,
      OP_BR_IF,
      ...lebU32(1),
      ...lget(3),
      ...I32(1),
      OP_I32_SUB,
      ...ltee(3),
      ...lget(2),
      ...I64(10),
      OP_I64_REM_S,
      OP_I32_WRAP_I64,
      ...I32(48),
      OP_I32_ADD,
      ...OP_I32_STORE8(0),
      ...lget(2),
      ...I64(10),
      OP_I64_DIV_S,
      ...lset(2),
      OP_BR,
      ...lebU32(0),
      OP_END,
      OP_END,
      OP_END,
      ...lget(1),
      ...OP_IF_VOID,
      ...lget(3),
      ...I32(1),
      OP_I32_SUB,
      ...ltee(3),
      ...I32(45),
      ...OP_I32_STORE8(0),
      OP_END,
      ...lget(3),
      ...lset(8),
      ...I32(MEM_NUM_SCRATCH + 40),
      ...lget(8),
      OP_I32_SUB,
      ...lset(6),
      ...lget(4),
      ...F64(1e-7),
      OP_F64_GT,
      ...OP_IF_VOID,
      ...lget(4),
      ...F64(1000000),
      OP_F64_MUL,
      OP_F64_NEAREST,
      OP_I64_TRUNC_F64_S,
      ...lset(5),
      ...lget(5),
      ...I64(999999),
      OP_I64_GT_S,
      ...OP_IF_VOID,
      ...I64(999999),
      ...lset(5),
      OP_END,
      ...lget(5),
      ...I64(0),
      OP_I64_GT_S,
      ...OP_IF_VOID,
      ...I32(MEM_NUM_SCRATCH + 40),
      ...I32(46),
      ...OP_I32_STORE8(0),
      ...I32(6),
      ...lset(7),
      ...OP_BLOCK_VOID,
      ...OP_LOOP_VOID,
      ...lget(7),
      ...I32(0),
      OP_I32_LE_S,
      OP_BR_IF,
      ...lebU32(1),
      ...I32(MEM_NUM_SCRATCH + 40),
      ...lget(7),
      OP_I32_ADD,
      ...lget(5),
      ...I64(10),
      OP_I64_REM_S,
      OP_I32_WRAP_I64,
      ...I32(48),
      OP_I32_ADD,
      ...OP_I32_STORE8(0),
      ...lget(5),
      ...I64(10),
      OP_I64_DIV_S,
      ...lset(5),
      ...lget(7),
      ...I32(1),
      OP_I32_SUB,
      ...lset(7),
      OP_BR,
      ...lebU32(0),
      OP_END,
      OP_END,
      ...I32(6),
      ...lset(7),
      ...OP_BLOCK_VOID,
      ...OP_LOOP_VOID,
      ...lget(7),
      ...I32(1),
      OP_I32_LE_S,
      OP_BR_IF,
      ...lebU32(1),
      ...I32(MEM_NUM_SCRATCH + 40),
      ...lget(7),
      OP_I32_ADD,
      ...OP_I32_LOAD8_U(0),
      ...I32(48),
      OP_I32_NE,
      OP_BR_IF,
      ...lebU32(1),
      ...lget(7),
      ...I32(1),
      OP_I32_SUB,
      ...lset(7),
      OP_BR,
      ...lebU32(0),
      OP_END,
      OP_END,
      ...lget(6),
      ...I32(1),
      OP_I32_ADD,
      ...lget(7),
      OP_I32_ADD,
      ...lset(6),
      OP_END,
      OP_END,
      ...lget(8),
      ...gset(G_TMP_PTR),
      ...lget(6),
      ...gset(G_TMP_LEN),
    ]
  );

  // FN_FMT_RESET () -> ()
  const bodyFmtReset = funcBody([], [
    ...gget(G_FMT_PTR),
    OP_I32_EQZ,
    ...OP_IF_VOID,
    ...I32(256),
    ...callFn(FN_ALLOC),
    ...gset(G_FMT_PTR),
    ...I32(256),
    ...gset(G_FMT_CAP),
    OP_END,
    ...I32(0),
    ...gset(G_FMT_LEN),
  ]);

  // FN_FMT_APPEND (ptr=0, len=1) -> (); locals: need(2), newCap(3), newPtr(4), idx(5), oldPtr(6), oldLen(7)
  const bodyFmtAppend = funcBody([{ count: 6, type: T_I32 }], [
    ...lget(1),
    ...I32(0),
    OP_I32_LE_S,
    ...OP_IF_VOID,
    OP_RETURN,
    OP_END,
    ...gget(G_FMT_LEN),
    ...ltee(7),
    ...lget(1),
    OP_I32_ADD,
    ...ltee(2),
    ...gget(G_FMT_CAP),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...gget(G_FMT_CAP),
    ...I32(2),
    OP_I32_MUL,
    ...ltee(3),
    ...lget(2),
    OP_I32_LT_S,
    ...OP_IF_VOID,
    ...lget(2),
    ...I32(64),
    OP_I32_ADD,
    ...lset(3),
    OP_END,
    ...lget(3),
    ...callFn(FN_ALLOC),
    ...lset(4),
    ...gget(G_FMT_PTR),
    ...lset(6),
    ...emitMemcpy(4, 6, 7, 5),
    ...lget(4),
    ...gset(G_FMT_PTR),
    ...lget(3),
    ...gset(G_FMT_CAP),
    OP_END,
    ...gget(G_FMT_PTR),
    ...lget(7),
    OP_I32_ADD,
    ...lset(4),
    ...emitMemcpy(4, 0, 1, 5),
    ...lget(2),
    ...gset(G_FMT_LEN),
  ]);

  // FN_FMT_SLOT (addr=0, quoteStr=1, depth=2) -> ()
  // locals: tag(3), hdr(4), len(5), i(6), basePtr(7), ch(8)
  const bodyFmtSlot = funcBody([{ count: 6, type: T_I32 }], [
    ...lget(2),
    ...I32(16),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_DOTS),
    ...I32(5),
    ...callFn(FN_FMT_APPEND),
    OP_RETURN,
    OP_END,
    ...lget(0),
    ...OP_I32_LOAD(0),
    ...lset(3),
    // TAG_STR
    ...lget(3),
    ...I32(TAG_STR),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...lget(1),
    ...OP_IF_VOID,
    ...I32(MEM_CONST_QUOTE),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...lset(7),
    ...lget(0),
    ...OP_I32_LOAD(12),
    ...lset(5),
    ...I32(0),
    ...lset(6),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(6),
    ...lget(5),
    OP_I32_GE_S,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(7),
    ...lget(6),
    OP_I32_ADD,
    ...OP_I32_LOAD8_U(0),
    ...ltee(8),
    ...I32(34), // '"'
    OP_I32_EQ,
    ...lget(8),
    ...I32(92), // '\'
    OP_I32_EQ,
    OP_I32_OR,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_BSLASH),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    ...lget(7),
    ...lget(6),
    OP_I32_ADD,
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    OP_ELSE,
    ...lget(8),
    ...I32(10), // '\n'
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_ESC_N),
    ...I32(2),
    ...callFn(FN_FMT_APPEND),
    OP_ELSE,
    ...lget(7),
    ...lget(6),
    OP_I32_ADD,
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    OP_END,
    OP_END,
    ...lget(6),
    ...I32(1),
    OP_I32_ADD,
    ...lset(6),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...I32(MEM_CONST_QUOTE),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    OP_ELSE,
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...lget(0),
    ...OP_I32_LOAD(12),
    ...callFn(FN_FMT_APPEND),
    OP_END,
    OP_RETURN,
    OP_END,
    // TAG_NUM
    ...lget(3),
    ...I32(TAG_NUM),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...lget(0),
    ...OP_F64_LOAD(8),
    ...callFn(FN_FORMAT_F64),
    ...gget(G_TMP_PTR),
    ...gget(G_TMP_LEN),
    ...callFn(FN_FMT_APPEND),
    OP_RETURN,
    OP_END,
    // TAG_BOOL
    ...lget(3),
    ...I32(TAG_BOOL),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...OP_IF_VOID,
    ...I32(MEM_CONST_TRUE),
    ...I32(4),
    ...callFn(FN_FMT_APPEND),
    OP_ELSE,
    ...I32(MEM_CONST_FALSE),
    ...I32(5),
    ...callFn(FN_FMT_APPEND),
    OP_END,
    OP_RETURN,
    OP_END,
    // TAG_NULL
    ...lget(3),
    ...I32(TAG_NULL),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_NULL),
    ...I32(4),
    ...callFn(FN_FMT_APPEND),
    OP_RETURN,
    OP_END,
    // TAG_FN
    ...lget(3),
    ...I32(TAG_FN),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_FN),
    ...I32(4),
    ...callFn(FN_FMT_APPEND),
    OP_RETURN,
    OP_END,
    // TAG_LIST
    ...lget(3),
    ...I32(TAG_LIST),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_LBRACK),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...ltee(4),
    ...OP_I32_LOAD(0),
    ...lset(5),
    ...lget(4),
    ...OP_I32_LOAD(8),
    ...lset(7),
    ...I32(0),
    ...lset(6),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(6),
    ...lget(5),
    OP_I32_GE_S,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(6),
    ...I32(0),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_COMMA),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    OP_END,
    ...lget(7),
    ...lget(6),
    ...I32(16),
    OP_I32_MUL,
    OP_I32_ADD,
    ...I32(1),
    ...lget(2),
    ...I32(1),
    OP_I32_ADD,
    ...callFn(FN_FMT_SLOT),
    ...lget(6),
    ...I32(1),
    OP_I32_ADD,
    ...lset(6),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...I32(MEM_CONST_RBRACK),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    OP_RETURN,
    OP_END,
    // TAG_DICT
    ...lget(3),
    ...I32(TAG_DICT),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_LBRACE),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...ltee(4),
    ...OP_I32_LOAD(0),
    ...lset(5),
    ...lget(4),
    ...OP_I32_LOAD(8),
    ...lset(7),
    ...I32(0),
    ...lset(6),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(6),
    ...lget(5),
    OP_I32_GE_S,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(6),
    ...I32(0),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_COMMA),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    OP_END,
    ...I32(MEM_CONST_QUOTE),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    ...lget(7),
    ...lget(6),
    ...I32(24),
    OP_I32_MUL,
    OP_I32_ADD,
    ...ltee(8), // entry ptr
    ...OP_I32_LOAD(0),
    ...lget(8),
    ...OP_I32_LOAD(4),
    ...callFn(FN_FMT_APPEND),
    ...I32(MEM_CONST_QUOTE),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    ...I32(MEM_CONST_COLON),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    ...lget(8),
    ...I32(8),
    OP_I32_ADD,
    ...I32(1),
    ...lget(2),
    ...I32(1),
    OP_I32_ADD,
    ...callFn(FN_FMT_SLOT),
    ...lget(6),
    ...I32(1),
    OP_I32_ADD,
    ...lset(6),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...I32(MEM_CONST_RBRACE),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
    OP_RETURN,
    OP_END,
    ...I32(MEM_CONST_ZERO),
    ...I32(1),
    ...callFn(FN_FMT_APPEND),
  ]);

  // FN_SLOT_TO_STR (addr=0) -> () sets G_TMP_PTR, G_TMP_LEN; local tag(1)
  const bodySlotToStr = funcBody([{ count: 1, type: T_I32 }], [
    ...lget(0),
    ...OP_I32_LOAD(0),
    ...ltee(1),
    ...I32(TAG_STR),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...gset(G_TMP_PTR),
    ...lget(0),
    ...OP_I32_LOAD(12),
    ...gset(G_TMP_LEN),
    OP_RETURN,
    OP_END,
    ...lget(1),
    ...I32(TAG_NUM),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...lget(0),
    ...OP_F64_LOAD(8),
    ...callFn(FN_FORMAT_F64),
    OP_RETURN,
    OP_END,
    ...lget(1),
    ...I32(TAG_BOOL),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...OP_IF_VOID,
    ...I32(MEM_CONST_TRUE),
    ...gset(G_TMP_PTR),
    ...I32(4),
    ...gset(G_TMP_LEN),
    OP_ELSE,
    ...I32(MEM_CONST_FALSE),
    ...gset(G_TMP_PTR),
    ...I32(5),
    ...gset(G_TMP_LEN),
    OP_END,
    OP_RETURN,
    OP_END,
    ...lget(1),
    ...I32(TAG_NULL),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_NULL),
    ...gset(G_TMP_PTR),
    ...I32(4),
    ...gset(G_TMP_LEN),
    OP_RETURN,
    OP_END,
    ...lget(1),
    ...I32(TAG_LIST),
    OP_I32_EQ,
    ...lget(1),
    ...I32(TAG_DICT),
    OP_I32_EQ,
    OP_I32_OR,
    ...OP_IF_VOID,
    ...callFn(FN_FMT_RESET),
    ...lget(0),
    ...I32(0),
    ...I32(0),
    ...callFn(FN_FMT_SLOT),
    ...gget(G_FMT_PTR),
    ...gset(G_TMP_PTR),
    ...gget(G_FMT_LEN),
    ...gset(G_TMP_LEN),
    OP_RETURN,
    OP_END,
    ...lget(1),
    ...I32(TAG_FN),
    OP_I32_EQ,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_FN),
    ...gset(G_TMP_PTR),
    ...I32(4),
    ...gset(G_TMP_LEN),
    OP_RETURN,
    OP_END,
    ...I32(MEM_CONST_ZERO),
    ...gset(G_TMP_PTR),
    ...I32(1),
    ...gset(G_TMP_LEN),
  ]);

  // FN_STR_EQ (p1=0, l1=1, p2=2, l2=3) -> i32; local idx(4)
  const bodyStrEq = funcBody([{ count: 1, type: T_I32 }], [
    ...lget(1),
    ...lget(3),
    OP_I32_NE,
    ...OP_IF_VOID,
    ...I32(0),
    OP_RETURN,
    OP_END,
    ...I32(0),
    ...lset(4),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(4),
    ...lget(1),
    OP_I32_GE_S,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(0),
    ...lget(4),
    OP_I32_ADD,
    ...OP_I32_LOAD8_U(0),
    ...lget(2),
    ...lget(4),
    OP_I32_ADD,
    ...OP_I32_LOAD8_U(0),
    OP_I32_NE,
    ...OP_IF_VOID,
    ...I32(0),
    OP_RETURN,
    OP_END,
    ...lget(4),
    ...I32(1),
    OP_I32_ADD,
    ...lset(4),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...I32(1),
  ]);

  // FN_LIST_NEW (cap=0) -> i32; locals: realCap(1), hdr(2), data(3)
  const bodyListNew = funcBody([{ count: 3, type: T_I32 }], [
    ...lget(0),
    ...I32(4),
    OP_I32_LT_S,
    ...OP_IF_VOID,
    ...I32(4),
    ...lset(1),
    OP_ELSE,
    ...lget(0),
    ...lset(1),
    OP_END,
    ...I32(16),
    ...callFn(FN_ALLOC),
    ...lset(2),
    ...lget(1),
    ...I32(16),
    OP_I32_MUL,
    ...callFn(FN_ALLOC),
    ...lset(3),
    ...lget(2),
    ...I32(0),
    ...OP_I32_STORE(0),
    ...lget(2),
    ...lget(1),
    ...OP_I32_STORE(4),
    ...lget(2),
    ...lget(3),
    ...OP_I32_STORE(8),
    ...lget(2),
  ]);

  // FN_LIST_PUSH (hdr=0, slotAddr=1) -> (); locals: len(2), cap(3), dataPtr(4), newCap(5), newData(6), copyBytes(7), idx(8)
  const bodyListPush = funcBody([{ count: 7, type: T_I32 }], [
    ...lget(0),
    ...OP_I32_LOAD(0),
    ...lset(2),
    ...lget(0),
    ...OP_I32_LOAD(4),
    ...lset(3),
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...lset(4),
    ...lget(2),
    ...lget(3),
    OP_I32_GE_S,
    ...OP_IF_VOID,
    ...lget(3),
    ...I32(2),
    OP_I32_MUL,
    ...ltee(5),
    ...I32(4),
    OP_I32_LT_S,
    ...OP_IF_VOID,
    ...I32(4),
    ...lset(5),
    OP_END,
    ...lget(5),
    ...I32(16),
    OP_I32_MUL,
    ...callFn(FN_ALLOC),
    ...lset(6),
    ...lget(2),
    ...I32(16),
    OP_I32_MUL,
    ...lset(7),
    ...emitMemcpy(6, 4, 7, 8),
    ...lget(0),
    ...lget(5),
    ...OP_I32_STORE(4),
    ...lget(0),
    ...lget(6),
    ...OP_I32_STORE(8),
    ...lget(6),
    ...lset(4),
    OP_END,
    ...copySlot16([...lget(4), ...lget(2), ...I32(16), OP_I32_MUL, OP_I32_ADD], [...lget(1)]),
    ...lget(0),
    ...lget(2),
    ...I32(1),
    OP_I32_ADD,
    ...OP_I32_STORE(0),
  ]);

  // FN_DICT_NEW (cap=0) -> i32; locals: realCap(1), hdr(2), entries(3)
  const bodyDictNew = funcBody([{ count: 3, type: T_I32 }], [
    ...lget(0),
    ...I32(4),
    OP_I32_LT_S,
    ...OP_IF_VOID,
    ...I32(4),
    ...lset(1),
    OP_ELSE,
    ...lget(0),
    ...lset(1),
    OP_END,
    ...I32(16),
    ...callFn(FN_ALLOC),
    ...lset(2),
    ...lget(1),
    ...I32(24),
    OP_I32_MUL,
    ...callFn(FN_ALLOC),
    ...lset(3),
    ...lget(2),
    ...I32(0),
    ...OP_I32_STORE(0),
    ...lget(2),
    ...lget(1),
    ...OP_I32_STORE(4),
    ...lget(2),
    ...lget(3),
    ...OP_I32_STORE(8),
    ...lget(2),
  ]);

  // FN_DICT_GET (hdr=0, keyPtr=1, keyLen=2) -> i32 (value slot addr or 0); locals: count(3), entries(4), i(5), entry(6)
  const bodyDictGet = funcBody([{ count: 4, type: T_I32 }], [
    ...lget(0),
    ...OP_I32_LOAD(0),
    ...lset(3),
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...lset(4),
    ...I32(0),
    ...lset(5),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(5),
    ...lget(3),
    OP_I32_GE_S,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(4),
    ...lget(5),
    ...I32(24),
    OP_I32_MUL,
    OP_I32_ADD,
    ...ltee(6),
    ...OP_I32_LOAD(0),
    ...lget(6),
    ...OP_I32_LOAD(4),
    ...lget(1),
    ...lget(2),
    ...callFn(FN_STR_EQ),
    ...OP_IF_VOID,
    ...lget(6),
    ...I32(8),
    OP_I32_ADD,
    OP_RETURN,
    OP_END,
    ...lget(5),
    ...I32(1),
    OP_I32_ADD,
    ...lset(5),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...I32(0),
  ]);

  // FN_DICT_SET (hdr=0, keyPtr=1, keyLen=2, valSlotAddr=3) -> ()
  // locals: slotPtr(4), count(5), cap(6), entries(7), newCap(8), newEntries(9), copyBytes(10), idx(11), keyCopy(12)
  const bodyDictSet = funcBody([{ count: 9, type: T_I32 }], [
    ...lget(0),
    ...lget(1),
    ...lget(2),
    ...callFn(FN_DICT_GET),
    ...ltee(4),
    ...I32(0),
    OP_I32_NE,
    ...OP_IF_VOID,
    ...copySlot16([...lget(4)], [...lget(3)]),
    OP_RETURN,
    OP_END,
    ...lget(0),
    ...OP_I32_LOAD(0),
    ...lset(5),
    ...lget(0),
    ...OP_I32_LOAD(4),
    ...lset(6),
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...lset(7),
    ...lget(5),
    ...lget(6),
    OP_I32_GE_S,
    ...OP_IF_VOID,
    ...lget(6),
    ...I32(2),
    OP_I32_MUL,
    ...ltee(8),
    ...I32(4),
    OP_I32_LT_S,
    ...OP_IF_VOID,
    ...I32(4),
    ...lset(8),
    OP_END,
    ...lget(8),
    ...I32(24),
    OP_I32_MUL,
    ...callFn(FN_ALLOC),
    ...lset(9),
    ...lget(5),
    ...I32(24),
    OP_I32_MUL,
    ...lset(10),
    ...emitMemcpy(9, 7, 10, 11),
    ...lget(0),
    ...lget(8),
    ...OP_I32_STORE(4),
    ...lget(0),
    ...lget(9),
    ...OP_I32_STORE(8),
    ...lget(9),
    ...lset(7),
    OP_END,
    ...lget(2),
    ...I32(0),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...lget(2),
    ...lset(12),
    OP_ELSE,
    ...I32(1),
    ...lset(12),
    OP_END,
    ...lget(12),
    ...callFn(FN_ALLOC),
    ...lset(12),
    ...emitMemcpy(12, 1, 2, 11),
    ...lget(7),
    ...lget(5),
    ...I32(24),
    OP_I32_MUL,
    OP_I32_ADD,
    ...ltee(4),
    ...lget(12),
    ...OP_I32_STORE(0),
    ...lget(4),
    ...lget(2),
    ...OP_I32_STORE(4),
    ...copySlot16([...lget(4), ...I32(8), OP_I32_ADD], [...lget(3)]),
    ...lget(0),
    ...lget(5),
    ...I32(1),
    OP_I32_ADD,
    ...OP_I32_STORE(0),
  ]);

  // FN_CONCAT_HEAPS (p1=0, l1=1, p2=2, l2=3) -> () sets G_TMP_PTR, G_TMP_LEN; locals dst(4), idx(5), dst2(6)
  const bodyConcatHeaps = funcBody([{ count: 3, type: T_I32 }], [
    ...lget(1),
    ...lget(3),
    OP_I32_ADD,
    ...gset(G_TMP_LEN),
    ...gget(G_TMP_LEN),
    ...callFn(FN_ALLOC),
    ...ltee(4),
    ...gset(G_TMP_PTR),
    ...emitMemcpy(4, 0, 1, 5),
    ...lget(4),
    ...lget(1),
    OP_I32_ADD,
    ...lset(6),
    ...emitMemcpy(6, 2, 3, 5),
  ]);

  // FN_OP_ADD () -> ()
  // locals: addrA(0), addrB(1), p1(2), l1(3), heapP1(4), idx(5), p2(6), l2(7), hdrA(8), hdrB(9), newHdr(10), lenA(11), lenB(12)
  const bodyOpAdd = funcBody([{ count: 13, type: T_I32 }], [
    ...gget(G_SP),
    ...I32(16),
    OP_I32_SUB,
    ...lset(1),
    ...gget(G_SP),
    ...I32(32),
    OP_I32_SUB,
    ...lset(0),
    // String concatenation if either is TAG_STR
    ...lget(0),
    ...OP_I32_LOAD(0),
    ...I32(TAG_STR),
    OP_I32_EQ,
    ...lget(1),
    ...OP_I32_LOAD(0),
    ...I32(TAG_STR),
    OP_I32_EQ,
    OP_I32_OR,
    ...OP_IF_VOID,
    ...lget(0),
    ...callFn(FN_SLOT_TO_STR),
    ...gget(G_TMP_PTR),
    ...lset(2),
    ...gget(G_TMP_LEN),
    ...lset(3),
    ...lget(3),
    ...callFn(FN_ALLOC),
    ...lset(4),
    ...emitMemcpy(4, 2, 3, 5),
    ...lget(1),
    ...callFn(FN_SLOT_TO_STR),
    ...gget(G_TMP_PTR),
    ...lset(6),
    ...gget(G_TMP_LEN),
    ...lset(7),
    ...lget(4),
    ...lget(3),
    ...lget(6),
    ...lget(7),
    ...callFn(FN_CONCAT_HEAPS),
    ...gget(G_SP),
    ...I32(32),
    OP_I32_SUB,
    ...gset(G_SP),
    ...gget(G_TMP_PTR),
    ...gget(G_TMP_LEN),
    ...callFn(FN_PUSH_STR),
    OP_RETURN,
    OP_END,
    // List concatenation if both are TAG_LIST
    ...lget(0),
    ...OP_I32_LOAD(0),
    ...I32(TAG_LIST),
    OP_I32_EQ,
    ...lget(1),
    ...OP_I32_LOAD(0),
    ...I32(TAG_LIST),
    OP_I32_EQ,
    OP_I32_AND,
    ...OP_IF_VOID,
    ...lget(0),
    ...OP_I32_LOAD(8),
    ...ltee(8),
    ...OP_I32_LOAD(0),
    ...lset(11),
    ...lget(1),
    ...OP_I32_LOAD(8),
    ...ltee(9),
    ...OP_I32_LOAD(0),
    ...lset(12),
    ...lget(11),
    ...lget(12),
    OP_I32_ADD,
    ...callFn(FN_LIST_NEW),
    ...lset(10),
    // Copy A elements
    ...lget(10),
    ...OP_I32_LOAD(8),
    ...lset(2),
    ...lget(8),
    ...OP_I32_LOAD(8),
    ...lset(4),
    ...lget(11),
    ...I32(16),
    OP_I32_MUL,
    ...lset(3),
    ...emitMemcpy(2, 4, 3, 5),
    // Copy B elements
    ...lget(2),
    ...lget(3),
    OP_I32_ADD,
    ...lset(6),
    ...lget(9),
    ...OP_I32_LOAD(8),
    ...lset(4),
    ...lget(12),
    ...I32(16),
    OP_I32_MUL,
    ...lset(7),
    ...emitMemcpy(6, 4, 7, 5),
    ...lget(10),
    ...lget(11),
    ...lget(12),
    OP_I32_ADD,
    ...OP_I32_STORE(0),
    ...gget(G_SP),
    ...I32(32),
    OP_I32_SUB,
    ...gset(G_SP),
    ...lget(10),
    ...callFn(FN_PUSH_LIST),
    OP_RETURN,
    OP_END,
    // Numeric add
    ...lget(0),
    ...callFn(FN_SLOT_TO_F64),
    ...lget(1),
    ...callFn(FN_SLOT_TO_F64),
    OP_F64_ADD,
    ...gget(G_SP),
    ...I32(32),
    OP_I32_SUB,
    ...gset(G_SP),
    ...callFn(FN_PUSH_NUM),
  ]);

  // FN_OP_EQ (negate=0) -> () locals: addrA(1), addrB(2), tA(3), tB(4), res(5)
  const bodyOpEq = funcBody([{ count: 5, type: T_I32 }], [
    ...gget(G_SP),
    ...I32(16),
    OP_I32_SUB,
    ...lset(2),
    ...gget(G_SP),
    ...I32(32),
    OP_I32_SUB,
    ...lset(1),
    ...lget(1),
    ...OP_I32_LOAD(0),
    ...lset(3),
    ...lget(2),
    ...OP_I32_LOAD(0),
    ...lset(4),
    ...I32(0),
    ...lset(5),
    ...lget(3),
    ...I32(TAG_STR),
    OP_I32_EQ,
    ...lget(4),
    ...I32(TAG_STR),
    OP_I32_EQ,
    OP_I32_AND,
    ...OP_IF_VOID,
    ...lget(1),
    ...OP_I32_LOAD(8),
    ...lget(1),
    ...OP_I32_LOAD(12),
    ...lget(2),
    ...OP_I32_LOAD(8),
    ...lget(2),
    ...OP_I32_LOAD(12),
    ...callFn(FN_STR_EQ),
    ...lset(5),
    OP_ELSE,
    ...lget(3),
    ...I32(TAG_NULL),
    OP_I32_EQ,
    ...lget(4),
    ...I32(TAG_NULL),
    OP_I32_EQ,
    OP_I32_AND,
    ...OP_IF_VOID,
    ...I32(1),
    ...lset(5),
    OP_ELSE,
    ...lget(3),
    ...I32(TAG_BOOL),
    OP_I32_EQ,
    ...lget(4),
    ...I32(TAG_BOOL),
    OP_I32_EQ,
    OP_I32_AND,
    ...OP_IF_VOID,
    ...lget(1),
    ...OP_I32_LOAD(8),
    ...lget(2),
    ...OP_I32_LOAD(8),
    OP_I32_EQ,
    ...lset(5),
    OP_ELSE,
    ...lget(3),
    ...lget(4),
    OP_I32_EQ,
    ...lget(3),
    ...I32(TAG_LIST),
    OP_I32_EQ,
    ...lget(3),
    ...I32(TAG_DICT),
    OP_I32_EQ,
    OP_I32_OR,
    OP_I32_AND,
    ...OP_IF_VOID,
    ...lget(1),
    ...OP_I32_LOAD(8),
    ...lget(2),
    ...OP_I32_LOAD(8),
    OP_I32_EQ,
    ...lset(5),
    OP_ELSE,
    ...lget(3),
    ...I32(TAG_FN),
    OP_I32_EQ,
    ...lget(4),
    ...I32(TAG_FN),
    OP_I32_EQ,
    OP_I32_AND,
    ...OP_IF_VOID,
    ...lget(1),
    ...OP_I32_LOAD(8),
    ...lget(2),
    ...OP_I32_LOAD(8),
    OP_I32_EQ,
    ...lget(1),
    ...OP_I32_LOAD(4),
    ...lget(2),
    ...OP_I32_LOAD(4),
    OP_I32_EQ,
    OP_I32_AND,
    ...lset(5),
    OP_ELSE,
    ...lget(3),
    ...I32(TAG_NUM),
    OP_I32_EQ,
    ...lget(3),
    ...I32(TAG_UNINIT),
    OP_I32_EQ,
    OP_I32_OR,
    ...lget(4),
    ...I32(TAG_NUM),
    OP_I32_EQ,
    ...lget(4),
    ...I32(TAG_UNINIT),
    OP_I32_EQ,
    OP_I32_OR,
    OP_I32_AND,
    ...OP_IF_VOID,
    ...lget(1),
    ...callFn(FN_SLOT_TO_F64),
    ...lget(2),
    ...callFn(FN_SLOT_TO_F64),
    OP_F64_EQ,
    ...lset(5),
    OP_END,
    OP_END,
    OP_END,
    OP_END,
    OP_END,
    OP_END,
    ...lget(0),
    ...OP_IF_VOID,
    ...I32(1),
    ...lget(5),
    OP_I32_SUB,
    ...lset(5),
    OP_END,
    ...gget(G_SP),
    ...I32(32),
    OP_I32_SUB,
    ...gset(G_SP),
    ...lget(5),
    ...callFn(FN_PUSH_BOOL),
  ]);

  // FN_PRINT_ARGS (argc=0) -> () locals: k(1)
  const bodyPrintArgs = funcBody([{ count: 1, type: T_I32 }], [
    ...I32(0),
    ...lset(1),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(1),
    ...lget(0),
    OP_I32_GE_S,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(1),
    ...I32(0),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...I32(MEM_CONST_SPACE),
    ...I32(1),
    ...callFn(FN_WRITE_BYTES),
    OP_END,
    ...gget(G_SP),
    ...lget(0),
    ...lget(1),
    OP_I32_SUB,
    ...I32(16),
    OP_I32_MUL,
    OP_I32_SUB,
    ...callFn(FN_SLOT_TO_STR),
    ...gget(G_TMP_PTR),
    ...gget(G_TMP_LEN),
    ...callFn(FN_WRITE_BYTES),
    ...lget(1),
    ...I32(1),
    OP_I32_ADD,
    ...lset(1),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...I32(MEM_CONST_NEWLINE),
    ...I32(1),
    ...callFn(FN_WRITE_BYTES),
    ...gget(G_SP),
    ...lget(0),
    ...I32(16),
    OP_I32_MUL,
    OP_I32_SUB,
    ...gset(G_SP),
    ...F64(0),
    ...callFn(FN_PUSH_NUM),
  ]);

  // FN_POW_F64 (base: f64 = 0, exp: f64 = 1) -> f64; locals: n(2: i32), i(3: i32), res(4: f64)
  const bodyPowF64 = funcBody(
    [{ count: 2, type: T_I32 }, { count: 1, type: T_F64 }],
    [
      ...lget(1),
      ...F64(0),
      OP_F64_EQ,
      ...OP_IF_VOID,
      ...F64(1),
      OP_RETURN,
      OP_END,
      ...lget(1),
      OP_I32_TRUNC_F64_S,
      ...lset(2),
      ...F64(1),
      ...lset(4),
      ...lget(2),
      ...I32(0),
      OP_I32_LT_S,
      ...OP_IF_VOID,
      ...I32(0),
      ...lget(2),
      OP_I32_SUB,
      ...lset(2),
      ...F64(1),
      ...lget(0),
      OP_F64_DIV,
      ...lset(0),
      OP_END,
      ...I32(0),
      ...lset(3),
      ...OP_BLOCK_VOID,
      ...OP_LOOP_VOID,
      ...lget(3),
      ...lget(2),
      OP_I32_GE_S,
      OP_BR_IF,
      ...lebU32(1),
      ...lget(4),
      ...lget(0),
      OP_F64_MUL,
      ...lset(4),
      ...lget(3),
      ...I32(1),
      OP_I32_ADD,
      ...lset(3),
      OP_BR,
      ...lebU32(0),
      OP_END,
      OP_END,
      ...lget(4),
    ]
  );

  // FN_SIN_F64 (x: f64 = 0) -> f64; locals: r(1: f64), r2(2: f64)
  const TWO_PI = Math.PI * 2;
  const HALF_PI = Math.PI / 2;
  const bodySinF64 = funcBody([{ count: 2, type: T_F64 }], [
    ...lget(0),
    ...lget(0),
    ...F64(TWO_PI),
    OP_F64_DIV,
    OP_F64_NEAREST,
    ...F64(TWO_PI),
    OP_F64_MUL,
    OP_F64_SUB,
    ...ltee(1),
    ...F64(HALF_PI),
    OP_F64_GT,
    ...OP_IF_VOID,
    ...F64(Math.PI),
    ...lget(1),
    OP_F64_SUB,
    ...lset(1),
    OP_ELSE,
    ...lget(1),
    ...F64(-HALF_PI),
    OP_F64_LT,
    ...OP_IF_VOID,
    ...F64(-Math.PI),
    ...lget(1),
    OP_F64_SUB,
    ...lset(1),
    OP_END,
    OP_END,
    ...lget(1),
    ...lget(1),
    OP_F64_MUL,
    ...lset(2),
    // Horner: r * (1 + r2*(-1/6 + r2*(1/120 + r2*(-1/5040 + r2*(1/362880 + r2*(-1/39916800 + r2*(1/6227020800)))))))
    ...lget(1),
    ...F64(1),
    ...lget(2),
    ...F64(-1 / 6),
    ...lget(2),
    ...F64(1 / 120),
    ...lget(2),
    ...F64(-1 / 5040),
    ...lget(2),
    ...F64(1 / 362880),
    ...lget(2),
    ...F64(-1 / 39916800),
    ...lget(2),
    ...F64(1 / 6227020800),
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
  ]);

  // FN_COS_F64 (x: f64 = 0) -> f64
  const bodyCosF64 = funcBody([], [
    ...lget(0),
    ...F64(HALF_PI),
    OP_F64_ADD,
    ...callFn(FN_SIN_F64),
  ]);

  // FN_LN_F64 (x: f64 = 0) -> f64; locals: k(1: i32), u(2: f64), u2(3: f64)
  const bodyLnF64 = funcBody([{ count: 1, type: T_I32 }, { count: 2, type: T_F64 }], [
    ...lget(0),
    ...F64(0),
    OP_F64_LE,
    ...OP_IF_VOID,
    ...F64(NaN),
    OP_RETURN,
    OP_END,
    ...I32(0),
    ...lset(1),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(0),
    ...F64(Math.SQRT2),
    OP_F64_LT,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(0),
    ...F64(0.5),
    OP_F64_MUL,
    ...lset(0),
    ...lget(1),
    ...I32(1),
    OP_I32_ADD,
    ...lset(1),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(0),
    ...F64(Math.SQRT1_2),
    OP_F64_GE,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(0),
    ...F64(2),
    OP_F64_MUL,
    ...lset(0),
    ...lget(1),
    ...I32(1),
    OP_I32_SUB,
    ...lset(1),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    ...lget(0),
    ...F64(1),
    OP_F64_SUB,
    ...lget(0),
    ...F64(1),
    OP_F64_ADD,
    OP_F64_DIV,
    ...ltee(2),
    ...lget(2),
    OP_F64_MUL,
    ...lset(3),
    ...F64(2),
    ...lget(2),
    OP_F64_MUL,
    ...F64(1),
    ...lget(3),
    ...F64(1 / 3),
    ...lget(3),
    ...F64(1 / 5),
    ...lget(3),
    ...F64(1 / 7),
    ...lget(3),
    ...F64(1 / 9),
    ...lget(3),
    ...F64(1 / 11),
    ...lget(3),
    ...F64(1 / 13),
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    OP_F64_ADD,
    OP_F64_MUL,
    ...lget(1),
    OP_F64_CONVERT_I32_S,
    ...F64(Math.LN2),
    OP_F64_MUL,
    OP_F64_ADD,
  ]);

  // FN_RESOLVE_VAR_READ (varOff=0) -> i32 (slot addr or 0 if not in lexical/global scope); locals: cur(1), slot(2)
  const bodyResolveVarRead = funcBody([{ count: 2, type: T_I32 }], [
    ...gget(G_CALL_DEPTH),
    ...I32(0),
    OP_I32_GT_S,
    ...OP_IF_VOID,
    ...gget(G_FP),
    ...lset(1),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(1),
    OP_I32_EQZ,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(1),
    ...I32(16),
    OP_I32_ADD,
    ...lget(0),
    OP_I32_ADD,
    ...ltee(2),
    ...OP_I32_LOAD(0),
    ...I32(TAG_UNINIT),
    OP_I32_NE,
    ...OP_IF_VOID,
    ...lget(2),
    OP_RETURN,
    OP_END,
    ...lget(1),
    ...OP_I32_LOAD(0),
    ...lset(1),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    OP_END,
    ...I32(MEM_GLOBALS_BASE),
    ...lget(0),
    OP_I32_ADD,
    ...ltee(2),
    ...OP_I32_LOAD(0),
    ...I32(TAG_UNINIT),
    OP_I32_NE,
    ...OP_IF_VOID,
    ...lget(2),
    OP_RETURN,
    OP_END,
    ...I32(0),
  ]);

  // FN_RESOLVE_VAR_WRITE (varOff=0, forceLocal=1) -> i32; locals: cur(2), slot(3)
  const bodyResolveVarWrite = funcBody([{ count: 2, type: T_I32 }], [
    ...gget(G_CALL_DEPTH),
    ...I32(0),
    OP_I32_LE_S,
    ...OP_IF_VOID,
    ...I32(MEM_GLOBALS_BASE),
    ...lget(0),
    OP_I32_ADD,
    OP_RETURN,
    OP_END,
    ...lget(1),
    ...OP_IF_VOID,
    ...gget(G_FP),
    ...I32(16),
    OP_I32_ADD,
    ...lget(0),
    OP_I32_ADD,
    OP_RETURN,
    OP_END,
    // Walk lexical frames (self -> parent -> ...) to mutate existing local or captured var
    ...gget(G_FP),
    ...lset(2),
    ...OP_BLOCK_VOID,
    ...OP_LOOP_VOID,
    ...lget(2),
    OP_I32_EQZ,
    OP_BR_IF,
    ...lebU32(1),
    ...lget(2),
    ...I32(16),
    OP_I32_ADD,
    ...lget(0),
    OP_I32_ADD,
    ...ltee(3),
    ...OP_I32_LOAD(0),
    ...I32(TAG_UNINIT),
    OP_I32_NE,
    ...OP_IF_VOID,
    ...lget(3),
    OP_RETURN,
    OP_END,
    ...lget(2),
    ...OP_I32_LOAD(0),
    ...lset(2),
    OP_BR,
    ...lebU32(0),
    OP_END,
    OP_END,
    // If not in lexical chain, check global (matches vm.ts top-level global mutation contract)
    ...I32(MEM_GLOBALS_BASE),
    ...lget(0),
    OP_I32_ADD,
    ...ltee(3),
    ...OP_I32_LOAD(0),
    ...I32(TAG_UNINIT),
    OP_I32_NE,
    ...OP_IF_VOID,
    ...lget(3),
    OP_RETURN,
    OP_END,
    // Otherwise create new local in current frame
    ...gget(G_FP),
    ...I32(16),
    OP_I32_ADD,
    ...lget(0),
    OP_I32_ADD,
  ]);

  // 3. Emit instruction code generator for balanced dispatch tree
  // Locals inside FN_EXEC(ip=0):
  //   ptr(1: i32), len(2: i32), tmp(3: i32), idx(4: i32), f1(5: f64), f2(6: f64), f3(7: f64), f4(8: f64), f5(9: i32)
  const L_IP = 0;
  const L_PTR = 1;
  const L_LEN = 2;
  const L_TMP = 3;
  const L_IDX = 4;
  const L_F1 = 5;
  const L_F2 = 6;
  const L_F3 = 7;
  const L_F4 = 8;
  const L_AUX = 9;

  const popSlotPtr = () => [
    ...gget(G_SP),
    ...I32(16),
    OP_I32_SUB,
    ...ltee(L_PTR),
    ...gset(G_SP),
    ...lget(L_PTR),
  ];

  const emitEnterHeapFrame = (
    retIp: number,
    targetEntryIpCode: number[],
    parentEnvCode: number[]
  ): number[] => [
    ...gget(G_CALL_DEPTH),
    ...I32(256),
    OP_I32_GE_S,
    ...OP_IF_VOID,
    OP_UNREACHABLE,
    OP_END,
    ...I32(MEM_RETSTACK_BASE),
    ...gget(G_CALL_DEPTH),
    ...I32(8),
    OP_I32_MUL,
    OP_I32_ADD,
    ...ltee(L_PTR),
    ...I32(retIp),
    ...OP_I32_STORE(0),
    ...lget(L_PTR),
    ...gget(G_FP),
    ...OP_I32_STORE(4),
    ...gget(G_CALL_DEPTH),
    ...I32(1),
    OP_I32_ADD,
    ...gset(G_CALL_DEPTH),
    ...I32(frameTotalBytes),
    ...callFn(FN_ALLOC),
    ...ltee(L_PTR),
    ...parentEnvCode,
    ...OP_I32_STORE(0),
    ...lget(L_PTR),
    ...gset(G_FP),
    ...targetEntryIpCode,
    ...lset(L_IP),
  ];

  const compileInstAt = (idx: number, exitDepth: number, dispatchDepth: number): number[] => {
    const inst = prog.instructions[idx];
    const nextIp = [...I32(idx + 1), ...lset(L_IP)];
    const popF64To = (localIdx: number) => [
      ...popSlotPtr(),
      ...callFn(FN_SLOT_TO_F64),
      ...lset(localIdx),
    ];

    switch (inst.op) {
      case "PUSH_NUM":
        return [...F64(inst.val), ...callFn(FN_PUSH_NUM), ...nextIp];
      case "PUSH_STR": {
        const s = internStr(inst.val);
        return [...I32(s.offset), ...I32(s.len), ...callFn(FN_PUSH_STR), ...nextIp];
      }
      case "PUSH_BOOL":
        return [...I32(inst.val ? 1 : 0), ...callFn(FN_PUSH_BOOL), ...nextIp];
      case "PUSH_NULL":
        return [...callFn(FN_PUSH_NULL), ...nextIp];
      case "POP":
        return [...gget(G_SP), ...I32(16), OP_I32_SUB, ...gset(G_SP), ...nextIp];
      case "MAKE_ARRAY": {
        const baseOff = inst.count * 16;
        return [
          ...I32(inst.count),
          ...callFn(FN_LIST_NEW),
          ...ltee(L_TMP), // listHdr
          ...OP_I32_LOAD(8),
          ...lset(L_PTR), // dataPtr
          ...gget(G_SP),
          ...I32(baseOff),
          OP_I32_SUB,
          ...ltee(L_LEN), // srcBase
          ...gset(G_SP),
          ...I32(baseOff),
          ...lset(L_AUX),
          ...emitMemcpy(L_PTR, L_LEN, L_AUX, L_IDX),
          ...lget(L_TMP),
          ...I32(inst.count),
          ...OP_I32_STORE(0),
          ...lget(L_TMP),
          ...callFn(FN_PUSH_LIST),
          ...nextIp,
        ];
      }
      case "MAKE_DICT": {
        const count = inst.keys.length;
        const baseOff = count * 16;
        const setEntries: number[] = [];
        for (let i = 0; i < count; i++) {
          const s = internStr(inst.keys[i]);
          setEntries.push(
            ...lget(L_TMP),
            ...I32(s.offset),
            ...I32(s.len),
            ...lget(L_LEN),
            ...I32(i * 16),
            OP_I32_ADD,
            ...callFn(FN_DICT_SET)
          );
        }
        return [
          ...I32(count),
          ...callFn(FN_DICT_NEW),
          ...lset(L_TMP),
          ...gget(G_SP),
          ...I32(baseOff),
          OP_I32_SUB,
          ...ltee(L_LEN),
          ...gset(G_SP),
          ...setEntries,
          ...lget(L_TMP),
          ...callFn(FN_PUSH_DICT),
          ...nextIp,
        ];
      }
      case "ITER_PREP":
        return [
          ...popSlotPtr(), // L_PTR = target slot
          ...OP_I32_LOAD(0),
          ...I32(TAG_DICT),
          OP_I32_EQ,
          ...OP_IF_VOID,
          ...lget(L_PTR),
          ...OP_I32_LOAD(8),
          ...ltee(L_TMP), // dictHdr
          ...OP_I32_LOAD(0),
          ...ltee(L_LEN), // count
          ...callFn(FN_LIST_NEW),
          ...lset(L_AUX), // newListHdr
          ...lget(L_AUX),
          ...OP_I32_LOAD(8),
          ...lset(L_PTR), // list dataPtr
          ...I32(0),
          ...lset(L_IDX),
          ...OP_BLOCK_VOID,
          ...OP_LOOP_VOID,
          ...lget(L_IDX),
          ...lget(L_LEN),
          OP_I32_GE_S,
          OP_BR_IF,
          ...lebU32(1),
          // targetListSlot = L_PTR + L_IDX * 16
          ...lget(L_PTR),
          ...lget(L_IDX),
          ...I32(16),
          OP_I32_MUL,
          OP_I32_ADD,
          ...I32(TAG_STR),
          ...OP_I32_STORE(0),
          ...lget(L_PTR),
          ...lget(L_IDX),
          ...I32(16),
          OP_I32_MUL,
          OP_I32_ADD,
          ...lget(L_TMP),
          ...OP_I32_LOAD(8),
          ...lget(L_IDX),
          ...I32(24),
          OP_I32_MUL,
          OP_I32_ADD,
          ...OP_I32_LOAD(0),
          ...OP_I32_STORE(8),
          ...lget(L_PTR),
          ...lget(L_IDX),
          ...I32(16),
          OP_I32_MUL,
          OP_I32_ADD,
          ...lget(L_TMP),
          ...OP_I32_LOAD(8),
          ...lget(L_IDX),
          ...I32(24),
          OP_I32_MUL,
          OP_I32_ADD,
          ...OP_I32_LOAD(4),
          ...OP_I32_STORE(12),
          ...lget(L_IDX),
          ...I32(1),
          OP_I32_ADD,
          ...lset(L_IDX),
          OP_BR,
          ...lebU32(0),
          OP_END,
          OP_END,
          ...lget(L_AUX),
          ...lget(L_LEN),
          ...OP_I32_STORE(0),
          ...lget(L_AUX),
          ...callFn(FN_PUSH_LIST),
          OP_ELSE,
          ...gget(G_SP),
          ...I32(16),
          OP_I32_ADD,
          ...gset(G_SP),
          OP_END,
          ...nextIp,
        ];
      case "INDEX_GET":
        return [
          ...popSlotPtr(), // keySlot -> L_PTR
          ...lset(L_TMP),
          ...popSlotPtr(), // targetSlot -> L_PTR
          ...OP_I32_LOAD(0),
          ...lset(L_LEN), // tag
          // Case TAG_LIST
          ...lget(L_LEN),
          ...I32(TAG_LIST),
          OP_I32_EQ,
          ...OP_IF_VOID,
          ...lget(L_PTR),
          ...OP_I32_LOAD(8),
          ...lset(L_AUX), // listHdr
          ...lget(L_TMP),
          ...callFn(FN_SLOT_TO_F64),
          OP_I32_TRUNC_F64_S,
          ...ltee(L_IDX),
          ...I32(0),
          OP_I32_LT_S,
          ...OP_IF_VOID,
          ...lget(L_IDX),
          ...lget(L_AUX),
          ...OP_I32_LOAD(0),
          OP_I32_ADD,
          ...lset(L_IDX),
          OP_END,
          ...lget(L_IDX),
          ...I32(0),
          OP_I32_LT_S,
          ...lget(L_IDX),
          ...lget(L_AUX),
          ...OP_I32_LOAD(0),
          OP_I32_GE_S,
          OP_I32_OR,
          ...OP_IF_VOID,
          OP_UNREACHABLE,
          OP_END,
          ...copySlot16(
            [...gget(G_SP)],
            [...lget(L_AUX), ...OP_I32_LOAD(8), ...lget(L_IDX), ...I32(16), OP_I32_MUL, OP_I32_ADD]
          ),
          ...gget(G_SP),
          ...I32(16),
          OP_I32_ADD,
          ...gset(G_SP),
          OP_ELSE,
          // Case TAG_STR
          ...lget(L_LEN),
          ...I32(TAG_STR),
          OP_I32_EQ,
          ...OP_IF_VOID,
          ...lget(L_TMP),
          ...callFn(FN_SLOT_TO_F64),
          OP_I32_TRUNC_F64_S,
          ...ltee(L_IDX),
          ...I32(0),
          OP_I32_LT_S,
          ...OP_IF_VOID,
          ...lget(L_IDX),
          ...lget(L_PTR),
          ...OP_I32_LOAD(12),
          OP_I32_ADD,
          ...lset(L_IDX),
          OP_END,
          ...lget(L_IDX),
          ...I32(0),
          OP_I32_LT_S,
          ...lget(L_IDX),
          ...lget(L_PTR),
          ...OP_I32_LOAD(12),
          OP_I32_GE_S,
          OP_I32_OR,
          ...OP_IF_VOID,
          OP_UNREACHABLE,
          OP_END,
          ...lget(L_PTR),
          ...OP_I32_LOAD(8),
          ...lget(L_IDX),
          OP_I32_ADD,
          ...I32(1),
          ...callFn(FN_PUSH_STR),
          OP_ELSE,
          // Case TAG_DICT
          ...lget(L_LEN),
          ...I32(TAG_DICT),
          OP_I32_EQ,
          ...OP_IF_VOID,
          ...lget(L_TMP),
          ...callFn(FN_SLOT_TO_STR),
          ...lget(L_PTR),
          ...OP_I32_LOAD(8),
          ...gget(G_TMP_PTR),
          ...gget(G_TMP_LEN),
          ...callFn(FN_DICT_GET),
          ...ltee(L_AUX),
          OP_I32_EQZ,
          ...OP_IF_VOID,
          OP_UNREACHABLE,
          OP_END,
          ...copySlot16([...gget(G_SP)], [...lget(L_AUX)]),
          ...gget(G_SP),
          ...I32(16),
          OP_I32_ADD,
          ...gset(G_SP),
          OP_ELSE,
          OP_UNREACHABLE,
          OP_END,
          OP_END,
          OP_END,
          ...nextIp,
        ];
      case "INDEX_SET":
        return [
          ...popSlotPtr(),
          ...lset(L_AUX), // valSlot
          ...popSlotPtr(),
          ...lset(L_TMP), // keySlot
          ...popSlotPtr(), // targetSlot -> L_PTR
          ...OP_I32_LOAD(0),
          ...lset(L_LEN),
          ...lget(L_LEN),
          ...I32(TAG_LIST),
          OP_I32_EQ,
          ...OP_IF_VOID,
          ...lget(L_PTR),
          ...OP_I32_LOAD(8),
          ...lset(L_PTR), // listHdr
          ...lget(L_TMP),
          ...callFn(FN_SLOT_TO_F64),
          OP_I32_TRUNC_F64_S,
          ...ltee(L_IDX),
          ...I32(0),
          OP_I32_LT_S,
          ...OP_IF_VOID,
          ...lget(L_IDX),
          ...lget(L_PTR),
          ...OP_I32_LOAD(0),
          OP_I32_ADD,
          ...lset(L_IDX),
          OP_END,
          ...lget(L_IDX),
          ...I32(0),
          OP_I32_LT_S,
          ...lget(L_IDX),
          ...lget(L_PTR),
          ...OP_I32_LOAD(0),
          OP_I32_GE_S,
          OP_I32_OR,
          ...OP_IF_VOID,
          OP_UNREACHABLE,
          OP_END,
          ...copySlot16(
            [...lget(L_PTR), ...OP_I32_LOAD(8), ...lget(L_IDX), ...I32(16), OP_I32_MUL, OP_I32_ADD],
            [...lget(L_AUX)]
          ),
          OP_ELSE,
          ...lget(L_LEN),
          ...I32(TAG_DICT),
          OP_I32_EQ,
          ...OP_IF_VOID,
          ...lget(L_TMP),
          ...callFn(FN_SLOT_TO_STR),
          ...lget(L_PTR),
          ...OP_I32_LOAD(8),
          ...gget(G_TMP_PTR),
          ...gget(G_TMP_LEN),
          ...lget(L_AUX),
          ...callFn(FN_DICT_SET),
          OP_ELSE,
          OP_UNREACHABLE,
          OP_END,
          OP_END,
          ...nextIp,
        ];
      case "LOAD": {
        const varId = getVarId(inst.name);
        const varOff = varId * 16;
        const fnDecl = prog.functions[inst.name];
        const fallbackFnCode = fnDecl
          ? [
              ...gget(G_SP),
              ...I32(TAG_FN),
              ...OP_I32_STORE(0),
              ...gget(G_SP),
              ...I32(0),
              ...OP_I32_STORE(4),
              ...gget(G_SP),
              ...I32(fnDecl.entryAddr),
              ...OP_I32_STORE(8),
              ...gget(G_SP),
              ...I32(fnDecl.params.length),
              ...OP_I32_STORE(12),
              ...gget(G_SP),
              ...I32(16),
              OP_I32_ADD,
              ...gset(G_SP),
            ]
          : [...F64(0), ...callFn(FN_PUSH_NUM)];

        return [
          ...I32(varOff),
          ...callFn(FN_RESOLVE_VAR_READ),
          ...ltee(L_PTR),
          ...I32(0),
          OP_I32_NE,
          ...OP_IF_VOID,
          ...copySlot16([...gget(G_SP)], [...lget(L_PTR)]),
          ...gget(G_SP),
          ...I32(16),
          OP_I32_ADD,
          ...gset(G_SP),
          OP_ELSE,
          ...fallbackFnCode,
          OP_END,
          ...nextIp,
        ];
      }
      case "STORE": {
        const varId = getVarId(inst.name);
        const varOff = varId * 16;
        const isForceLocal =
          Boolean(inst.local) || forcedLocalIps.has(idx) || inst.name.startsWith("__diwa_") ? 1 : 0;
        return [
          ...gget(G_SP),
          ...I32(16),
          OP_I32_SUB,
          ...gset(G_SP),
          ...I32(varOff),
          ...I32(isForceLocal),
          ...callFn(FN_RESOLVE_VAR_WRITE),
          ...lset(L_PTR),
          ...copySlot16([...lget(L_PTR)], [...gget(G_SP)]),
          ...nextIp,
        ];
      }
      case "MAKE_CLOSURE": {
        const fnDecl = prog.functions[inst.fnName];
        const entryAddr = fnDecl?.entryAddr ?? 0;
        const paramCount = fnDecl?.params.length ?? 0;
        const pushClosureCode = [
          ...gget(G_SP),
          ...I32(TAG_FN),
          ...OP_I32_STORE(0),
          ...gget(G_SP),
          ...gget(G_CALL_DEPTH),
          ...I32(0),
          OP_I32_GT_S,
          0x04,
          T_I32,
          ...gget(G_FP),
          OP_ELSE,
          ...I32(0),
          OP_END,
          ...OP_I32_STORE(4),
          ...gget(G_SP),
          ...I32(entryAddr),
          ...OP_I32_STORE(8),
          ...gget(G_SP),
          ...I32(paramCount),
          ...OP_I32_STORE(12),
          ...gget(G_SP),
          ...I32(16),
          OP_I32_ADD,
          ...gset(G_SP),
        ];
        if (inst.bindName) {
          const varOff = getVarId(inst.bindName) * 16;
          return [
            ...pushClosureCode,
            ...gget(G_SP),
            ...I32(16),
            OP_I32_SUB,
            ...gset(G_SP),
            ...I32(varOff),
            ...I32(1),
            ...callFn(FN_RESOLVE_VAR_WRITE),
            ...lset(L_PTR),
            ...copySlot16([...lget(L_PTR)], [...gget(G_SP)]),
            ...nextIp,
          ];
        }
        return [...pushClosureCode, ...nextIp];
      }
      case "ADD":
        return [...callFn(FN_OP_ADD), ...nextIp];
      case "SUB":
      case "MUL":
      case "DIV":
      case "MOD": {
        const binOp =
          inst.op === "SUB"
            ? [OP_F64_SUB]
            : inst.op === "MUL"
              ? [OP_F64_MUL]
              : inst.op === "DIV"
                ? [
                    ...lget(L_F2),
                    ...F64(0),
                    OP_F64_EQ,
                    ...OP_IF_VOID,
                    OP_UNREACHABLE,
                    OP_END,
                    OP_F64_DIV,
                  ]
                : [
                    ...lget(L_F2),
                    ...F64(0),
                    OP_F64_EQ,
                    ...OP_IF_VOID,
                    OP_UNREACHABLE,
                    OP_END,
                    ...lget(L_F1),
                    ...lget(L_F2),
                    OP_F64_DIV,
                    OP_F64_TRUNC,
                    ...lget(L_F2),
                    OP_F64_MUL,
                    OP_F64_SUB,
                  ];
        if (inst.op === "MOD") {
          return [
            ...popF64To(L_F2),
            ...popF64To(L_F1),
            ...binOp,
            ...callFn(FN_PUSH_NUM),
            ...nextIp,
          ];
        }
        return [
          ...popF64To(L_F2),
          ...popF64To(L_F1),
          ...lget(L_F1),
          ...lget(L_F2),
          ...binOp,
          ...callFn(FN_PUSH_NUM),
          ...nextIp,
        ];
      }
      case "NEG":
        return [...popF64To(L_F1), ...lget(L_F1), OP_F64_NEG, ...callFn(FN_PUSH_NUM), ...nextIp];
      case "NOT":
        return [
          ...popSlotPtr(),
          ...callFn(FN_SLOT_TO_BOOL),
          OP_I32_EQZ,
          ...callFn(FN_PUSH_BOOL),
          ...nextIp,
        ];
      case "EQ":
        return [...I32(0), ...callFn(FN_OP_EQ), ...nextIp];
      case "NEQ":
        return [...I32(1), ...callFn(FN_OP_EQ), ...nextIp];
      case "LT":
      case "LTE":
      case "GT":
      case "GTE": {
        const cmpOp =
          inst.op === "LT"
            ? OP_F64_LT
            : inst.op === "LTE"
              ? OP_F64_LE
              : inst.op === "GT"
                ? OP_F64_GT
                : OP_F64_GE;
        return [
          ...popF64To(L_F2),
          ...popF64To(L_F1),
          ...lget(L_F1),
          ...lget(L_F2),
          cmpOp,
          ...callFn(FN_PUSH_BOOL),
          ...nextIp,
        ];
      }
      case "AND":
      case "OR":
        return [
          ...popSlotPtr(),
          ...callFn(FN_SLOT_TO_BOOL),
          ...popSlotPtr(),
          ...callFn(FN_SLOT_TO_BOOL),
          inst.op === "AND" ? OP_I32_AND : OP_I32_OR,
          ...callFn(FN_PUSH_BOOL),
          ...nextIp,
        ];
      case "JMP":
        return [...I32(inst.addr), ...lset(L_IP)];
      case "JMP_IF_FALSE":
        return [
          ...popSlotPtr(),
          ...callFn(FN_SLOT_TO_BOOL),
          OP_I32_EQZ,
          ...OP_IF_VOID,
          ...I32(inst.addr),
          ...lset(L_IP),
          OP_ELSE,
          ...nextIp,
          OP_END,
        ];
      case "CALL_FN": {
        const staticFn = prog.functions[inst.name];
        const varOff = getVarId(inst.name) * 16;

        // First check if a variable holds a closure/fn_ref in lexical/global scope (important for nested closures or shadowing!)
        const adjustDynamic = [
          ...lget(L_AUX),
          ...OP_I32_LOAD(4),
          ...lset(L_IDX), // parentEnvPtr
          ...lget(L_AUX),
          ...OP_I32_LOAD(8),
          ...lset(L_TMP), // entryAddr
          ...lget(L_AUX),
          ...OP_I32_LOAD(12),
          ...lset(L_LEN), // paramCount
          ...I32(inst.argc),
          ...lget(L_LEN),
          OP_I32_GT_S,
          ...OP_IF_VOID,
          ...gget(G_SP),
          ...I32(inst.argc),
          ...lget(L_LEN),
          OP_I32_SUB,
          ...I32(16),
          OP_I32_MUL,
          OP_I32_SUB,
          ...gset(G_SP),
          OP_ELSE,
          ...I32(inst.argc),
          ...lset(L_PTR),
          ...OP_BLOCK_VOID,
          ...OP_LOOP_VOID,
          ...lget(L_PTR),
          ...lget(L_LEN),
          OP_I32_GE_S,
          OP_BR_IF,
          ...lebU32(1),
          ...F64(0),
          ...callFn(FN_PUSH_NUM),
          ...lget(L_PTR),
          ...I32(1),
          OP_I32_ADD,
          ...lset(L_PTR),
          OP_BR,
          ...lebU32(0),
          OP_END,
          OP_END,
          OP_END,
          ...emitEnterHeapFrame(idx + 1, [...lget(L_TMP)], [...lget(L_IDX)]),
        ];

        const fallbackStaticOrNull = staticFn
          ? [
              ...(inst.argc < staticFn.params.length
                ? Array.from({ length: staticFn.params.length - inst.argc }).flatMap(() => [
                    ...F64(0),
                    ...callFn(FN_PUSH_NUM),
                  ])
                : inst.argc > staticFn.params.length
                  ? [
                      ...gget(G_SP),
                      ...I32((inst.argc - staticFn.params.length) * 16),
                      OP_I32_SUB,
                      ...gset(G_SP),
                    ]
                  : []),
              ...emitEnterHeapFrame(idx + 1, [...I32(staticFn.entryAddr)], [...I32(0)]),
            ]
          : [
              ...gget(G_SP),
              ...I32(inst.argc * 16),
              OP_I32_SUB,
              ...gset(G_SP),
              ...F64(0),
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];

        return [
          ...I32(varOff),
          ...callFn(FN_RESOLVE_VAR_READ),
          ...ltee(L_AUX),
          ...I32(0),
          OP_I32_NE,
          ...lget(L_AUX),
          ...OP_I32_LOAD(0),
          ...I32(TAG_FN),
          OP_I32_EQ,
          OP_I32_AND,
          ...OP_IF_VOID,
          ...adjustDynamic,
          OP_ELSE,
          ...fallbackStaticOrNull,
          OP_END,
        ];
      }
      case "RET":
        return [
          ...gget(G_CALL_DEPTH),
          ...I32(0),
          OP_I32_LE_S,
          ...OP_IF_VOID,
          OP_BR,
          ...lebU32(exitDepth + 1),
          OP_END,
          ...gget(G_CALL_DEPTH),
          ...I32(1),
          OP_I32_SUB,
          ...gset(G_CALL_DEPTH),
          ...I32(MEM_RETSTACK_BASE),
          ...gget(G_CALL_DEPTH),
          ...I32(8),
          OP_I32_MUL,
          OP_I32_ADD,
          ...ltee(L_PTR),
          ...OP_I32_LOAD(4),
          ...gset(G_FP),
          ...lget(L_PTR),
          ...OP_I32_LOAD(0),
          ...lset(L_IP),
        ];
      case "HALT":
        return [OP_BR, ...lebU32(exitDepth)];
      case "THROW":
        return [OP_UNREACHABLE];
      case "CALL_BUILTIN": {
        const dropArgs =
          inst.argc > 0
            ? [...gget(G_SP), ...I32(inst.argc * 16), OP_I32_SUB, ...gset(G_SP)]
            : [];
        switch (inst.name) {
          case "print":
          case "print_color":
            return [...I32(inst.argc), ...callFn(FN_PRINT_ARGS), ...nextIp];
          case "print_if_nonempty":
            return [
              ...gget(G_SP),
              ...I32(16),
              OP_I32_SUB,
              ...callFn(FN_SLOT_TO_STR),
              ...gget(G_TMP_LEN),
              ...I32(0),
              OP_I32_GT_S,
              ...OP_IF_VOID,
              ...gget(G_TMP_PTR),
              ...gget(G_TMP_LEN),
              ...callFn(FN_WRITE_BYTES),
              ...I32(MEM_CONST_NEWLINE),
              ...I32(1),
              ...callFn(FN_WRITE_BYTES),
              OP_END,
              ...gget(G_SP),
              ...I32(16),
              OP_I32_SUB,
              ...gset(G_SP),
              ...F64(0),
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          case "abs":
          case "sqrt":
          case "floor":
          case "ceil":
          case "round": {
            const unaryOp =
              inst.name === "abs"
                ? OP_F64_ABS
                : inst.name === "sqrt"
                  ? OP_F64_SQRT
                  : inst.name === "floor"
                    ? OP_F64_FLOOR
                    : inst.name === "ceil"
                      ? OP_F64_CEIL
                      : OP_F64_NEAREST;
            return [
              ...(inst.argc > 1
                ? [...gget(G_SP), ...I32((inst.argc - 1) * 16), OP_I32_SUB, ...gset(G_SP)]
                : []),
              ...popF64To(L_F1),
              ...lget(L_F1),
              unaryOp,
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          }
          case "sin":
          case "cos":
          case "log": {
            const fnIdx =
              inst.name === "sin" ? FN_SIN_F64 : inst.name === "cos" ? FN_COS_F64 : FN_LN_F64;
            return [
              ...(inst.argc > 1
                ? [...gget(G_SP), ...I32((inst.argc - 1) * 16), OP_I32_SUB, ...gset(G_SP)]
                : []),
              ...popF64To(L_F1),
              ...lget(L_F1),
              ...callFn(fnIdx),
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          }
          case "tan":
            return [
              ...(inst.argc > 1
                ? [...gget(G_SP), ...I32((inst.argc - 1) * 16), OP_I32_SUB, ...gset(G_SP)]
                : []),
              ...popF64To(L_F1),
              ...lget(L_F1),
              ...callFn(FN_SIN_F64),
              ...lget(L_F1),
              ...callFn(FN_COS_F64),
              OP_F64_DIV,
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          case "min":
          case "max":
            return [
              ...popF64To(L_F2),
              ...popF64To(L_F1),
              ...lget(L_F1),
              ...lget(L_F2),
              inst.name === "min" ? OP_F64_MIN : OP_F64_MAX,
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          case "clamp":
            return [
              ...popF64To(L_F3),
              ...popF64To(L_F2),
              ...popF64To(L_F1),
              ...lget(L_F1),
              ...lget(L_F2),
              OP_F64_MAX,
              ...lget(L_F3),
              OP_F64_MIN,
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          case "pow":
            return [
              ...popF64To(L_F2),
              ...popF64To(L_F1),
              ...lget(L_F1),
              ...lget(L_F2),
              ...callFn(FN_POW_F64),
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          case "lerp":
            return [
              ...popF64To(L_F3),
              ...popF64To(L_F2),
              ...popF64To(L_F1),
              ...lget(L_F1),
              ...lget(L_F2),
              ...lget(L_F1),
              OP_F64_SUB,
              ...lget(L_F3),
              OP_F64_MUL,
              OP_F64_ADD,
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          case "distance":
            return [
              ...popF64To(L_F4),
              ...popF64To(L_F3),
              ...popF64To(L_F2),
              ...popF64To(L_F1),
              ...lget(L_F3),
              ...lget(L_F1),
              OP_F64_SUB,
              ...ltee(L_F1),
              ...lget(L_F1),
              OP_F64_MUL,
              ...lget(L_F4),
              ...lget(L_F2),
              OP_F64_SUB,
              ...ltee(L_F2),
              ...lget(L_F2),
              OP_F64_MUL,
              OP_F64_ADD,
              OP_F64_SQRT,
              ...callFn(FN_PUSH_NUM),
              ...nextIp,
            ];
          case "to_number":
            return [...popF64To(L_F1), ...lget(L_F1), ...callFn(FN_PUSH_NUM), ...nextIp];
          case "to_text":
            return [
              ...popSlotPtr(),
              ...callFn(FN_SLOT_TO_STR),
              ...gget(G_TMP_PTR),
              ...lset(L_PTR),
              ...gget(G_TMP_LEN),
              ...lset(L_LEN),
              ...lget(L_LEN),
              ...callFn(FN_ALLOC),
              ...lset(L_TMP),
              ...emitMemcpy(L_TMP, L_PTR, L_LEN, L_IDX),
              ...lget(L_TMP),
              ...lget(L_LEN),
              ...callFn(FN_PUSH_STR),
              ...nextIp,
            ];
          case "len":
            return [
              ...popSlotPtr(),
              ...OP_I32_LOAD(0),
              ...ltee(L_TMP),
              ...I32(TAG_STR),
              OP_I32_EQ,
              ...OP_IF_VOID,
              ...lget(L_PTR),
              ...OP_I32_LOAD(12),
              OP_F64_CONVERT_I32_S,
              ...callFn(FN_PUSH_NUM),
              OP_ELSE,
              ...lget(L_TMP),
              ...I32(TAG_LIST),
              OP_I32_EQ,
              ...lget(L_TMP),
              ...I32(TAG_DICT),
              OP_I32_EQ,
              OP_I32_OR,
              ...OP_IF_VOID,
              ...lget(L_PTR),
              ...OP_I32_LOAD(8),
              ...OP_I32_LOAD(0),
              OP_F64_CONVERT_I32_S,
              ...callFn(FN_PUSH_NUM),
              OP_ELSE,
              ...F64(0),
              ...callFn(FN_PUSH_NUM),
              OP_END,
              OP_END,
              ...nextIp,
            ];
          case "push":
            if (inst.argc < 2) {
              return [...dropArgs, ...F64(0), ...callFn(FN_PUSH_NUM), ...nextIp];
            }
            return [
              ...(inst.argc > 2
                ? [...gget(G_SP), ...I32((inst.argc - 2) * 16), OP_I32_SUB, ...gset(G_SP)]
                : []),
              ...popSlotPtr(),
              ...lset(L_TMP), // valSlot
              ...popSlotPtr(), // targetSlot -> L_PTR
              ...OP_I32_LOAD(0),
              ...I32(TAG_LIST),
              OP_I32_EQ,
              ...OP_IF_VOID,
              ...lget(L_PTR),
              ...OP_I32_LOAD(8),
              ...ltee(L_AUX),
              ...lget(L_TMP),
              ...callFn(FN_LIST_PUSH),
              ...lget(L_AUX),
              ...OP_I32_LOAD(0),
              OP_F64_CONVERT_I32_S,
              ...callFn(FN_PUSH_NUM),
              OP_ELSE,
              ...F64(0),
              ...callFn(FN_PUSH_NUM),
              OP_END,
              ...nextIp,
            ];
          case "pop":
            if (inst.argc === 0) {
              return [...F64(0), ...callFn(FN_PUSH_NUM), ...nextIp];
            }
            return [
              ...(inst.argc > 1
                ? [...gget(G_SP), ...I32((inst.argc - 1) * 16), OP_I32_SUB, ...gset(G_SP)]
                : []),
              ...popSlotPtr(),
              ...OP_I32_LOAD(0),
              ...I32(TAG_LIST),
              OP_I32_EQ,
              ...OP_IF_VOID,
              ...lget(L_PTR),
              ...OP_I32_LOAD(8),
              ...ltee(L_AUX),
              ...OP_I32_LOAD(0),
              ...ltee(L_LEN),
              ...I32(0),
              OP_I32_GT_S,
              ...OP_IF_VOID,
              ...lget(L_LEN),
              ...I32(1),
              OP_I32_SUB,
              ...ltee(L_LEN),
              ...lget(L_AUX),
              ...lget(L_LEN),
              ...OP_I32_STORE(0),
              OP_DROP,
              ...copySlot16(
                [...gget(G_SP)],
                [...lget(L_AUX), ...OP_I32_LOAD(8), ...lget(L_LEN), ...I32(16), OP_I32_MUL, OP_I32_ADD]
              ),
              ...gget(G_SP),
              ...I32(16),
              OP_I32_ADD,
              ...gset(G_SP),
              OP_ELSE,
              ...F64(0),
              ...callFn(FN_PUSH_NUM),
              OP_END,
              OP_ELSE,
              ...F64(0),
              ...callFn(FN_PUSH_NUM),
              OP_END,
              ...nextIp,
            ];
          case "make_list": {
            const baseOff = inst.argc * 16;
            return [
              ...I32(inst.argc),
              ...callFn(FN_LIST_NEW),
              ...ltee(L_TMP),
              ...OP_I32_LOAD(8),
              ...lset(L_PTR),
              ...gget(G_SP),
              ...I32(baseOff),
              OP_I32_SUB,
              ...ltee(L_LEN),
              ...gset(G_SP),
              ...I32(baseOff),
              ...lset(L_AUX),
              ...emitMemcpy(L_PTR, L_LEN, L_AUX, L_IDX),
              ...lget(L_TMP),
              ...I32(inst.argc),
              ...OP_I32_STORE(0),
              ...lget(L_TMP),
              ...callFn(FN_PUSH_LIST),
              ...nextIp,
            ];
          }
          case "make_dict": {
            const pairCount = Math.floor(inst.argc / 2);
            const baseOff = inst.argc * 16;
            return [
              ...I32(pairCount),
              ...callFn(FN_DICT_NEW),
              ...lset(L_TMP),
              ...gget(G_SP),
              ...I32(baseOff),
              OP_I32_SUB,
              ...ltee(L_LEN),
              ...gset(G_SP),
              ...I32(0),
              ...lset(L_IDX),
              ...OP_BLOCK_VOID,
              ...OP_LOOP_VOID,
              ...lget(L_IDX),
              ...I32(pairCount * 2),
              OP_I32_GE_S,
              OP_BR_IF,
              ...lebU32(1),
              ...lget(L_LEN),
              ...lget(L_IDX),
              ...I32(16),
              OP_I32_MUL,
              OP_I32_ADD,
              ...callFn(FN_SLOT_TO_STR),
              ...lget(L_TMP),
              ...gget(G_TMP_PTR),
              ...gget(G_TMP_LEN),
              ...lget(L_LEN),
              ...lget(L_IDX),
              ...I32(1),
              OP_I32_ADD,
              ...I32(16),
              OP_I32_MUL,
              OP_I32_ADD,
              ...callFn(FN_DICT_SET),
              ...lget(L_IDX),
              ...I32(2),
              OP_I32_ADD,
              ...lset(L_IDX),
              OP_BR,
              ...lebU32(0),
              OP_END,
              OP_END,
              ...lget(L_TMP),
              ...callFn(FN_PUSH_DICT),
              ...nextIp,
            ];
          }
          case "keys":
            if (inst.argc === 0) {
              return [...I32(0), ...callFn(FN_LIST_NEW), ...callFn(FN_PUSH_LIST), ...nextIp];
            }
            return [
              ...(inst.argc > 1
                ? [...gget(G_SP), ...I32((inst.argc - 1) * 16), OP_I32_SUB, ...gset(G_SP)]
                : []),
              ...popSlotPtr(),
              ...OP_I32_LOAD(0),
              ...I32(TAG_DICT),
              OP_I32_EQ,
              ...OP_IF_VOID,
              ...lget(L_PTR),
              ...OP_I32_LOAD(8),
              ...ltee(L_TMP),
              ...OP_I32_LOAD(0),
              ...ltee(L_LEN),
              ...callFn(FN_LIST_NEW),
              ...lset(L_AUX),
              ...lget(L_AUX),
              ...OP_I32_LOAD(8),
              ...lset(L_PTR),
              ...I32(0),
              ...lset(L_IDX),
              ...OP_BLOCK_VOID,
              ...OP_LOOP_VOID,
              ...lget(L_IDX),
              ...lget(L_LEN),
              OP_I32_GE_S,
              OP_BR_IF,
              ...lebU32(1),
              ...lget(L_PTR),
              ...lget(L_IDX),
              ...I32(16),
              OP_I32_MUL,
              OP_I32_ADD,
              ...I32(TAG_STR),
              ...OP_I32_STORE(0),
              ...lget(L_PTR),
              ...lget(L_IDX),
              ...I32(16),
              OP_I32_MUL,
              OP_I32_ADD,
              ...lget(L_TMP),
              ...OP_I32_LOAD(8),
              ...lget(L_IDX),
              ...I32(24),
              OP_I32_MUL,
              OP_I32_ADD,
              ...OP_I32_LOAD(0),
              ...OP_I32_STORE(8),
              ...lget(L_PTR),
              ...lget(L_IDX),
              ...I32(16),
              OP_I32_MUL,
              OP_I32_ADD,
              ...lget(L_TMP),
              ...OP_I32_LOAD(8),
              ...lget(L_IDX),
              ...I32(24),
              OP_I32_MUL,
              OP_I32_ADD,
              ...OP_I32_LOAD(4),
              ...OP_I32_STORE(12),
              ...lget(L_IDX),
              ...I32(1),
              OP_I32_ADD,
              ...lset(L_IDX),
              OP_BR,
              ...lebU32(0),
              OP_END,
              OP_END,
              ...lget(L_AUX),
              ...lget(L_LEN),
              ...OP_I32_STORE(0),
              ...lget(L_AUX),
              ...callFn(FN_PUSH_LIST),
              OP_ELSE,
              ...I32(0),
              ...callFn(FN_LIST_NEW),
              ...callFn(FN_PUSH_LIST),
              OP_END,
              ...nextIp,
            ];
          case "contains":
            if (inst.argc < 2) {
              return [...dropArgs, ...I32(0), ...callFn(FN_PUSH_BOOL), ...nextIp];
            }
            return [
              ...(inst.argc > 2
                ? [...gget(G_SP), ...I32((inst.argc - 2) * 16), OP_I32_SUB, ...gset(G_SP)]
                : []),
              ...popSlotPtr(),
              ...lset(L_TMP), // needleSlot
              ...popSlotPtr(), // targetSlot -> L_PTR
              ...OP_I32_LOAD(0),
              ...lset(L_LEN),
              ...I32(0),
              ...lset(L_AUX), // found = 0
              ...lget(L_LEN),
              ...I32(TAG_DICT),
              OP_I32_EQ,
              ...OP_IF_VOID,
              ...lget(L_TMP),
              ...callFn(FN_SLOT_TO_STR),
              ...lget(L_PTR),
              ...OP_I32_LOAD(8),
              ...gget(G_TMP_PTR),
              ...gget(G_TMP_LEN),
              ...callFn(FN_DICT_GET),
              ...I32(0),
              OP_I32_NE,
              ...lset(L_AUX),
              OP_ELSE,
              ...lget(L_LEN),
              ...I32(TAG_LIST),
              OP_I32_EQ,
              ...OP_IF_VOID,
              ...lget(L_PTR),
              ...OP_I32_LOAD(8),
              ...lset(L_PTR), // listHdr
              ...lget(L_PTR),
              ...OP_I32_LOAD(0),
              ...lset(L_LEN),
              ...I32(0),
              ...lset(L_IDX),
              ...OP_BLOCK_VOID,
              ...OP_LOOP_VOID,
              ...lget(L_IDX),
              ...lget(L_LEN),
              OP_I32_GE_S,
              OP_BR_IF,
              ...lebU32(1),
              ...copySlot16(
                [...gget(G_SP)],
                [...lget(L_PTR), ...OP_I32_LOAD(8), ...lget(L_IDX), ...I32(16), OP_I32_MUL, OP_I32_ADD]
              ),
              ...copySlot16([...gget(G_SP), ...I32(16), OP_I32_ADD], [...lget(L_TMP)]),
              ...gget(G_SP),
              ...I32(32),
              OP_I32_ADD,
              ...gset(G_SP),
              ...I32(0),
              ...callFn(FN_OP_EQ),
              ...gget(G_SP),
              ...I32(16),
              OP_I32_SUB,
              ...gset(G_SP),
              ...gget(G_SP),
              ...OP_I32_LOAD(8),
              ...OP_IF_VOID,
              ...I32(1),
              ...lset(L_AUX),
              OP_BR,
              ...lebU32(2),
              OP_END,
              ...lget(L_IDX),
              ...I32(1),
              OP_I32_ADD,
              ...lset(L_IDX),
              OP_BR,
              ...lebU32(0),
              OP_END,
              OP_END,
              OP_ELSE,
              ...lget(L_LEN),
              ...I32(TAG_STR),
              OP_I32_EQ,
              ...OP_IF_VOID,
              // Substring check
              ...lget(L_TMP),
              ...callFn(FN_SLOT_TO_STR),
              ...gget(G_TMP_LEN),
              ...I32(0),
              OP_I32_EQ,
              ...OP_IF_VOID,
              ...I32(1),
              ...lset(L_AUX),
              OP_ELSE,
              ...lget(L_PTR),
              ...OP_I32_LOAD(12),
              ...gget(G_TMP_LEN),
              OP_I32_SUB,
              ...lset(L_LEN), // maxStart = hayLen - needleLen
              ...I32(0),
              ...lset(L_IDX),
              ...OP_BLOCK_VOID,
              ...OP_LOOP_VOID,
              ...lget(L_IDX),
              ...lget(L_LEN),
              OP_I32_GT_S,
              OP_BR_IF,
              ...lebU32(1),
              ...lget(L_PTR),
              ...OP_I32_LOAD(8),
              ...lget(L_IDX),
              OP_I32_ADD,
              ...gget(G_TMP_LEN),
              ...gget(G_TMP_PTR),
              ...gget(G_TMP_LEN),
              ...callFn(FN_STR_EQ),
              ...OP_IF_VOID,
              ...I32(1),
              ...lset(L_AUX),
              OP_BR,
              ...lebU32(2),
              OP_END,
              ...lget(L_IDX),
              ...I32(1),
              OP_I32_ADD,
              ...lset(L_IDX),
              OP_BR,
              ...lebU32(0),
              OP_END,
              OP_END,
              OP_END,
              OP_END,
              OP_END,
              OP_END,
              ...lget(L_AUX),
              ...callFn(FN_PUSH_BOOL),
              ...nextIp,
            ];
          case "range": {
            // 1 arg: stop; 2 args: start, stop; 3+ args: start, stop, step
            const loadArgs: number[] =
              inst.argc === 0
                ? [...I32(0), ...lset(L_PTR), ...I32(0), ...lset(L_LEN), ...I32(1), ...lset(L_TMP)]
                : inst.argc === 1
                  ? [
                      ...I32(0),
                      ...lset(L_PTR),
                      ...popF64To(L_F1),
                      ...lget(L_F1),
                      OP_I32_TRUNC_F64_S,
                      ...lset(L_LEN),
                      ...I32(1),
                      ...lset(L_TMP),
                    ]
                  : inst.argc === 2
                    ? [
                        ...popF64To(L_F2),
                        ...popF64To(L_F1),
                        ...lget(L_F1),
                        OP_I32_TRUNC_F64_S,
                        ...lset(L_PTR),
                        ...lget(L_F2),
                        OP_I32_TRUNC_F64_S,
                        ...lset(L_LEN),
                        ...I32(1),
                        ...lset(L_TMP),
                      ]
                    : [
                        ...(inst.argc > 3
                          ? [...gget(G_SP), ...I32((inst.argc - 3) * 16), OP_I32_SUB, ...gset(G_SP)]
                          : []),
                        ...popF64To(L_F3),
                        ...popF64To(L_F2),
                        ...popF64To(L_F1),
                        ...lget(L_F1),
                        OP_I32_TRUNC_F64_S,
                        ...lset(L_PTR),
                        ...lget(L_F2),
                        OP_I32_TRUNC_F64_S,
                        ...lset(L_LEN),
                        ...lget(L_F3),
                        OP_I32_TRUNC_F64_S,
                        ...lset(L_TMP),
                      ];
            return [
              ...loadArgs,
              ...I32(8),
              ...callFn(FN_LIST_NEW),
              ...lset(L_AUX), // listHdr
              ...lget(L_TMP),
              ...I32(0),
              OP_I32_NE,
              ...OP_IF_VOID,
              ...I32(0),
              ...lset(L_IDX), // guard count <= 100000
              ...OP_BLOCK_VOID,
              ...OP_LOOP_VOID,
              ...lget(L_IDX),
              ...I32(100000),
              OP_I32_GE_S,
              OP_BR_IF,
              ...lebU32(1),
              ...lget(L_TMP),
              ...I32(0),
              OP_I32_GT_S,
              ...OP_IF_VOID,
              ...lget(L_PTR),
              ...lget(L_LEN),
              OP_I32_GE_S,
              OP_BR_IF,
              ...lebU32(2),
              OP_ELSE,
              ...lget(L_PTR),
              ...lget(L_LEN),
              OP_I32_LE_S,
              OP_BR_IF,
              ...lebU32(2),
              OP_END,
              ...lget(L_PTR),
              OP_F64_CONVERT_I32_S,
              ...callFn(FN_PUSH_NUM),
              ...lget(L_AUX),
              ...gget(G_SP),
              ...I32(16),
              OP_I32_SUB,
              ...callFn(FN_LIST_PUSH),
              ...gget(G_SP),
              ...I32(16),
              OP_I32_SUB,
              ...gset(G_SP),
              ...lget(L_PTR),
              ...lget(L_TMP),
              OP_I32_ADD,
              ...lset(L_PTR),
              ...lget(L_IDX),
              ...I32(1),
              OP_I32_ADD,
              ...lset(L_IDX),
              OP_BR,
              ...lebU32(0),
              OP_END,
              OP_END,
              OP_END,
              ...lget(L_AUX),
              ...callFn(FN_PUSH_LIST),
              ...nextIp,
            ];
          }
          case "assert":
            return [
              ...gget(G_SP),
              ...I32(inst.argc * 16),
              OP_I32_SUB,
              ...ltee(L_PTR),
              ...gset(G_SP),
              ...lget(L_PTR),
              ...callFn(FN_SLOT_TO_BOOL),
              OP_I32_EQZ,
              ...OP_IF_VOID,
              OP_UNREACHABLE,
              OP_END,
              ...I32(1),
              ...callFn(FN_PUSH_BOOL),
              ...nextIp,
            ];
          default:
            return [...dropArgs, ...F64(0), ...callFn(FN_PUSH_NUM), ...nextIp];
        }
      }
      default:
        return [OP_NOP, ...nextIp];
    }
    void dispatchDepth;
  };

  // Balanced binary-search instruction dispatcher inside (block $exit (loop $dispatch ...))
  const buildDispatchTree = (lo: number, hi: number, depthFromLoop: number): number[] => {
    const exitDepth = depthFromLoop + 1;
    const dispatchDepth = depthFromLoop;
    if (lo > hi) {
      return [OP_BR, ...lebU32(exitDepth)];
    }
    if (lo === hi) {
      return compileInstAt(lo, exitDepth, dispatchDepth);
    }
    const mid = (lo + hi) >> 1;
    return [
      ...lget(L_IP),
      ...I32(mid),
      OP_I32_LE_S,
      ...OP_IF_VOID,
      ...buildDispatchTree(lo, mid, depthFromLoop + 1),
      OP_ELSE,
      ...buildDispatchTree(mid + 1, hi, depthFromLoop + 1),
      OP_END,
    ];
  };

  const execBodyCode =
    prog.instructions.length === 0
      ? []
      : [
          ...OP_BLOCK_VOID,
          ...OP_LOOP_VOID,
          ...lget(L_IP),
          ...I32(0),
          OP_I32_LT_S,
          ...lget(L_IP),
          ...I32(prog.instructions.length),
          OP_I32_GE_S,
          OP_I32_OR,
          OP_BR_IF,
          ...lebU32(1),
          ...buildDispatchTree(0, prog.instructions.length - 1, 0),
          OP_BR,
          ...lebU32(0),
          OP_END,
          OP_END,
        ];

  const bodyExec = funcBody(
    [
      { count: 4, type: T_I32 }, // 1: ptr, 2: len, 3: tmp, 4: idx
      { count: 4, type: T_F64 }, // 5..8: f1..f4
      { count: 1, type: T_I32 }, // 9: aux
    ],
    execBodyCode
  );

  const entrySnippet = [
    ...I32(MEM_STACK_BASE),
    ...gset(G_SP),
    ...I32(0),
    ...gset(G_FP),
    ...I32(0),
    ...gset(G_CALL_DEPTH),
    ...I32(MEM_HEAP_START),
    ...gset(G_HEAP),
    ...I32(0),
    ...gset(G_FMT_PTR),
    ...I32(0),
    ...gset(G_FMT_LEN),
    ...I32(0),
    ...gset(G_FMT_CAP),
    ...I32(prog.startEntry),
    ...callFn(FN_EXEC),
  ];
  const bodyDiwaMain = funcBody([], entrySnippet);
  const bodyStart = funcBody([], entrySnippet);

  // 4. Assemble standard WebAssembly binary sections
  // Type signatures:
  // 0: (i32, i32, i32, i32) -> i32  [fd_write]
  // 1: () -> ()                     [push_null, fmt_reset, op_add, diwa_main, _start]
  // 2: (i32, i32) -> ()             [write_bytes, push_str, fmt_append, list_push]
  // 3: (f64) -> ()                  [push_num, format_f64]
  // 4: (i32) -> ()                  [push_bool, push_list, push_dict, slot_to_str, op_eq, print_args, exec]
  // 5: (i32) -> f64                 [slot_to_f64]
  // 6: (i32) -> i32                 [alloc, slot_to_bool, list_new, dict_new, resolve_var_read]
  // 7: (i32, i32, i32, i32) -> ()   [dict_set, concat_heaps]
  // 8: (f64, f64) -> f64            [pow_f64]
  // 9: (i32, i32) -> i32            [resolve_var_write]
  // 10: (i32, i32, i32, i32) -> i32 [str_eq]
  // 11: (i32, i32, i32) -> i32      [dict_get]
  // 12: (i32, i32, i32) -> ()       [fmt_slot]
  // 13: (f64) -> f64                [sin_f64, cos_f64, ln_f64]
  const typeSection = makeSection(1, [
    ...lebU32(14),
    0x60, 4, T_I32, T_I32, T_I32, T_I32, 1, T_I32,
    0x60, 0, 0,
    0x60, 2, T_I32, T_I32, 0,
    0x60, 1, T_F64, 0,
    0x60, 1, T_I32, 0,
    0x60, 1, T_I32, 1, T_F64,
    0x60, 1, T_I32, 1, T_I32,
    0x60, 4, T_I32, T_I32, T_I32, T_I32, 0,
    0x60, 2, T_F64, T_F64, 1, T_F64,
    0x60, 2, T_I32, T_I32, 1, T_I32,
    0x60, 4, T_I32, T_I32, T_I32, T_I32, 1, T_I32,
    0x60, 3, T_I32, T_I32, T_I32, 1, T_I32,
    0x60, 3, T_I32, T_I32, T_I32, 0,
    0x60, 1, T_F64, 1, T_F64,
  ]);

  const importSection = makeSection(2, [
    ...lebU32(1),
    ...wasmStr("wasi_snapshot_preview1"),
    ...wasmStr("fd_write"),
    0x00,
    ...lebU32(0),
  ]);

  const fnTypeIndices = [
    2, // 1: write_bytes
    6, // 2: alloc
    3, // 3: push_num
    2, // 4: push_str
    4, // 5: push_bool
    1, // 6: push_null
    4, // 7: push_list
    4, // 8: push_dict
    5, // 9: slot_to_f64
    6, // 10: slot_to_bool
    3, // 11: format_f64
    1, // 12: fmt_reset
    2, // 13: fmt_append
    12, // 14: fmt_slot
    4, // 15: slot_to_str
    10, // 16: str_eq
    6, // 17: list_new
    2, // 18: list_push
    6, // 19: dict_new
    7, // 20: dict_set
    11, // 21: dict_get
    7, // 22: concat_heaps
    1, // 23: op_add
    4, // 24: op_eq
    4, // 25: print_args
    8, // 26: pow_f64
    13, // 27: sin_f64
    13, // 28: cos_f64
    13, // 29: ln_f64
    6, // 30: resolve_var_read
    9, // 31: resolve_var_write
    4, // 32: exec
    1, // 33: diwa_main
    1, // 34: _start
  ];
  const funcSection = makeSection(3, [...lebU32(fnTypeIndices.length), ...fnTypeIndices]);

  // Memory section: 1 memory, initial 32 pages (2 MB), grows dynamically
  const memSection = makeSection(5, [...lebU32(1), 0x00, ...lebU32(INITIAL_MEM_PAGES)]);

  // Global section: 9 mutable i32 globals
  const globalSection = makeSection(6, [
    ...lebU32(9),
    T_I32, 0x01, ...I32(MEM_STACK_BASE), OP_END,
    T_I32, 0x01, ...I32(0), OP_END,
    T_I32, 0x01, ...I32(0), OP_END,
    T_I32, 0x01, ...I32(MEM_HEAP_START), OP_END,
    T_I32, 0x01, ...I32(0), OP_END,
    T_I32, 0x01, ...I32(0), OP_END,
    T_I32, 0x01, ...I32(0), OP_END,
    T_I32, 0x01, ...I32(0), OP_END,
    T_I32, 0x01, ...I32(0), OP_END,
  ]);

  const exportSection = makeSection(7, [
    ...lebU32(3),
    ...wasmStr("memory"), 0x02, ...lebU32(0),
    ...wasmStr("diwa_main"), 0x00, ...lebU32(FN_DIWA_MAIN),
    ...wasmStr("_start"), 0x00, ...lebU32(FN_START),
  ]);

  const codeBodies = [
    bodyWriteBytes,
    bodyAlloc,
    bodyPushNum,
    bodyPushStr,
    bodyPushBool,
    bodyPushNull,
    bodyPushList,
    bodyPushDict,
    bodySlotToF64,
    bodySlotToBool,
    bodyFormatF64,
    bodyFmtReset,
    bodyFmtAppend,
    bodyFmtSlot,
    bodySlotToStr,
    bodyStrEq,
    bodyListNew,
    bodyListPush,
    bodyDictNew,
    bodyDictSet,
    bodyDictGet,
    bodyConcatHeaps,
    bodyOpAdd,
    bodyOpEq,
    bodyPrintArgs,
    bodyPowF64,
    bodySinF64,
    bodyCosF64,
    bodyLnF64,
    bodyResolveVarRead,
    bodyResolveVarWrite,
    bodyExec,
    bodyDiwaMain,
    bodyStart,
  ];
  const codeSection = makeSection(10, [...lebU32(codeBodies.length), ...codeBodies.flat()]);

  // Data section: constant strings at offset 80 + interned UTF-8 string pool at offset 1024
  const staticAscii = utf8Bytes('truefalsenull \n0NaNInfinity[]{},:"[fn]\\\\n[...]');
  const dataSegments: number[] = [
    0x00, ...I32(MEM_CONST_TRUE), OP_END, ...lebU32(staticAscii.length), ...staticAscii,
  ];
  let segCount = 1;
  if (strPoolBytes.length > 0) {
    segCount = 2;
    dataSegments.push(
      0x00, ...I32(MEM_STR_POOL), OP_END, ...lebU32(strPoolBytes.length), ...strPoolBytes
    );
  }
  const dataSection = makeSection(11, [...lebU32(segCount), ...dataSegments]);

  const wasmBytes = new Uint8Array([
    0x00, 0x61, 0x73, 0x6d,
    0x01, 0x00, 0x00, 0x00,
    ...typeSection,
    ...importSection,
    ...funcSection,
    ...memSection,
    ...globalSection,
    ...exportSection,
    ...codeSection,
    ...dataSection,
  ]);

  // 5. Generate readable WASI WAT disassembly text
  const watLines: string[] = [
    ";; Target: WebAssembly (wasm32 + WASI snapshot_preview1)",
    `(module`,
    `  (import "wasi_snapshot_preview1" "fd_write" (func $fd_write (param i32 i32 i32 i32) (result i32)))`,
    `  (memory (export "memory") ${INITIAL_MEM_PAGES})`,
    `  (data (i32.const ${MEM_CONST_TRUE}) "truefalsenull \\n0NaNInfinity[]{},:\\"[fn]\\\\n[...]")`,
  ];
  if (strPoolMap.size > 0) {
    for (const [str, info] of strPoolMap.entries()) {
      const escaped = str.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
      watLines.push(`  (data (i32.const ${info.offset}) "${escaped}") ;; ${info.len}B`);
    }
  }
  watLines.push(`  (func (export "diwa_main")`);
  for (let i = 0; i < prog.instructions.length; i++) {
    const inst = prog.instructions[i];
    switch (inst.op) {
      case "PUSH_NUM":
        watLines.push(`    f64.const ${inst.val} ;; [${i}]`);
        break;
      case "PUSH_STR":
        watLines.push(`    ;; [${i}] push_str ${JSON.stringify(inst.val)}`);
        break;
      case "ADD":
        watLines.push(`    f64.add ;; [${i}]`);
        break;
      case "SUB":
        watLines.push(`    f64.sub ;; [${i}]`);
        break;
      case "MUL":
        watLines.push(`    f64.mul ;; [${i}]`);
        break;
      case "DIV":
        watLines.push(`    f64.div ;; [${i}]`);
        break;
      case "CALL_BUILTIN":
        watLines.push(`    ;; [${i}] call builtin $${inst.name} (${inst.argc} args)`);
        break;
      case "CALL_FN":
        watLines.push(`    ;; [${i}] call fn $${inst.name} (${inst.argc} args)`);
        break;
      case "POP":
        watLines.push(`    drop ;; [${i}]`);
        break;
      case "THROW":
        watLines.push(`    unreachable ;; [${i}] throw`);
        break;
      case "HALT":
      case "RET":
        watLines.push(`    return ;; [${i}] ${inst.op}`);
        break;
      default:
        watLines.push(`    nop ;; [${i}] ${inst.op}`);
        break;
    }
  }
  watLines.push(`  )`, `  (func (export "_start") (call ${FN_DIWA_MAIN}))`, `)`);

  return { wasmBytes, watText: watLines.join("\n") };
}
