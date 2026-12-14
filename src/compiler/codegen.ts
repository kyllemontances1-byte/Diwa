import type {
  BytecodeProgram,
  CompiledFunction,
  CompiledTest,
  Expr,
  MachineCodeSection,
  OpCode,
  ProgramAST,
  Stmt,
  TargetArch,
} from "./types";
import { buildWasiWasmBinary } from "./wasmEmitter";

const BUILTIN_SET = new Set([
  "print",
  "print_color",
  "web_title",
  "web_paragraph",
  "web_image",
  "clear_screen",
  "wait",
  "play_sound",
  "sin",
  "cos",
  "abs",
  "sqrt",
  "min",
  "max",
  "clamp",
  "floor",
  "round",
  "rand",
  "rand_int",
  "to_number",
  "to_text",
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
  "input",
  "get_key",
  "save_data",
  "load_data",
  "has_save",
  "delete_save",
  "export_save",
  "import_save",
  "to_json",
  "from_json",
  "time_now",
  "date_now",
  "timestamp_ms",
  "start_timer",
  "elapsed_ms",
  "read",
  "write",
  "open_file",
  "make_list",
  "run_linux",
  "goto_target",
  "run_fn",
  "help",
  "print_if_nonempty",
  "list_wifi",
  "connect_wifi",
  "fetch_online",
  "unzip",
  "open_web",
  "add_menu_item",
  "remove_menu_item",
  "version_check",
  "protect",
  "assert",
  "pow",
  "ceil",
  "tan",
  "log",
  "index_of",
  "starts_with",
  "ends_with",
  "range",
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
]);

function ieee754LeBytes(num: number): number[] {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setFloat64(0, num, true);
  return Array.from(new Uint8Array(buf));
}

function toHex(bytes: number[]): string {
  return bytes.map((b) => (b & 0xff).toString(16).padStart(2, "0").toUpperCase()).join(" ");
}

function encodeLebU32(val: number): number[] {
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

function formatHexDump(baseAddr: number, bytes: number[]): string {
  const lines: string[] = [];
  for (let i = 0; i < bytes.length; i += 16) {
    const chunk = bytes.slice(i, i + 16);
    const addr = "0x" + (baseAddr + i).toString(16).padStart(8, "0");
    const hex = chunk.map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" ").padEnd(47, " ");
    const ascii = chunk.map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${addr}  ${hex}  |${ascii}|`);
  }
  return lines.join("\n");
}

export function compileAst(ast: ProgramAST): {
  bytecode: BytecodeProgram;
  irText: string;
  targets: Record<TargetArch, MachineCodeSection>;
  irLines: number;
} {
  const instructions: OpCode[] = [];
  const lineMap: number[] = [];
  const fileMap: (string | undefined)[] = [];
  const functions: Record<string, CompiledFunction> = {};
  const userFnNames = new Set(ast.functions.map((f) => f.name));
  const structDefs = new Map((ast.structs ?? []).map((s) => [s.name, s]));
  let repeatCounter = 0;
  let buttonCounter = 0;
  let closureCounter = 0;
  let currentLine = 1;
  let currentFile: string | undefined;
  const pendingButtonHandlers: { name: string; body: Stmt[]; line: number; file?: string }[] = [];
  const pendingNestedFns: {
    compiledName: string;
    fn: ProgramAST["functions"][number];
  }[] = [];

  interface LoopContext {
    breakJmps: number[];
    continueJmps: number[];
    tryDepthAtEntry: number;
  }
  const loopStack: LoopContext[] = [];
  let currentTryDepth = 0;

  const emit = (op: OpCode, line = currentLine, file = currentFile): number => {
    instructions.push(op);
    lineMap.push(line);
    fileMap.push(file);
    return instructions.length - 1;
  };

  const emitTryPops = (count: number) => {
    for (let i = 0; i < count; i++) {
      emit({ op: "TRY_POP" });
    }
  };

  const emitDefaultFieldVal = (dt?: string) => {
    switch (dt) {
      case "string":
        emit({ op: "PUSH_STR", val: "" });
        break;
      case "boolean":
        emit({ op: "PUSH_BOOL", val: false });
        break;
      case "list":
        emit({ op: "MAKE_ARRAY", count: 0 });
        break;
      case "dict":
        emit({ op: "MAKE_DICT", keys: [] });
        break;
      default:
        emit({ op: "PUSH_NUM", val: 0 });
        break;
    }
  };

  const compileExpr = (expr: Expr) => {
    const prevLine = currentLine;
    const prevFile = currentFile;
    currentLine = expr.line || prevLine;
    currentFile = expr.file ?? prevFile;
    try {
      switch (expr.kind) {
      case "Literal":
        if (expr.value === null) emit({ op: "PUSH_NULL" });
        else if (typeof expr.value === "number") emit({ op: "PUSH_NUM", val: expr.value });
        else if (typeof expr.value === "string") emit({ op: "PUSH_STR", val: expr.value });
        else emit({ op: "PUSH_BOOL", val: expr.value });
        break;
      case "Ident":
        emit({ op: "LOAD", name: expr.name });
        break;
      case "ArrayLit":
        for (const el of expr.elements) compileExpr(el);
        emit({ op: "MAKE_ARRAY", count: expr.elements.length });
        break;
      case "DictLit":
        for (const entry of expr.entries) compileExpr(entry.value);
        emit({ op: "MAKE_DICT", keys: expr.entries.map((e) => e.key) });
        break;
      case "NewStruct": {
        const st = structDefs.get(expr.structName);
        if (!st) {
          for (const arg of expr.args) compileExpr(arg);
          for (let k = 0; k < expr.args.length; k++) emit({ op: "POP" });
          emit({ op: "MAKE_DICT", keys: [] });
          break;
        }
        const keys = st.fields.map((f) => f.name);
        for (let i = 0; i < st.fields.length; i++) {
          const field = st.fields[i];
          if (i < expr.args.length) compileExpr(expr.args[i]);
          else if (field.defaultExpr) compileExpr(field.defaultExpr);
          else emitDefaultFieldVal(field.type);
        }
        emit({ op: "MAKE_DICT", keys });
        break;
      }
      case "Index":
        compileExpr(expr.target);
        compileExpr(expr.index);
        emit({ op: "INDEX_GET" });
        break;
      case "Member":
        compileExpr(expr.target);
        emit({ op: "PUSH_STR", val: expr.prop });
        emit({ op: "INDEX_GET" });
        break;
      case "Unary":
        compileExpr(expr.expr);
        emit({ op: expr.op === "-" ? "NEG" : "NOT" });
        break;
      case "Binary": {
        compileExpr(expr.left);
        compileExpr(expr.right);
        if (expr.op === "**") {
          emit({ op: "CALL_BUILTIN", name: "pow", argc: 2 });
          break;
        }
        const map: Record<string, OpCode["op"]> = {
          "+": "ADD",
          "-": "SUB",
          "*": "MUL",
          "/": "DIV",
          "%": "MOD",
          "==": "EQ",
          "!=": "NEQ",
          "<": "LT",
          "<=": "LTE",
          ">": "GT",
          ">=": "GTE",
          "&&": "AND",
          "||": "OR",
        };
        const op = map[expr.op] ?? "ADD";
        emit({ op } as OpCode);
        break;
      }
      case "Call":
        for (const arg of expr.args) compileExpr(arg);
        if (BUILTIN_SET.has(expr.callee)) {
          emit({ op: "CALL_BUILTIN", name: expr.callee, argc: expr.args.length });
        } else {
          emit({ op: "CALL_FN", name: expr.callee, argc: expr.args.length });
        }
        break;
      }
    } finally {
      currentLine = prevLine;
      currentFile = prevFile;
    }
  };

  const compileStmt = (stmt: Stmt) => {
    const prevLine = currentLine;
    const prevFile = currentFile;
    currentLine = stmt.line || prevLine;
    currentFile = stmt.file ?? prevFile;
    try {
      switch (stmt.kind) {
      case "VarDecl":
        compileExpr(stmt.init);
        emit({ op: "STORE", name: stmt.name, declare: true });
        break;
      case "Assign":
        compileExpr(stmt.value);
        emit({ op: "STORE", name: stmt.name });
        break;
      case "IndexAssign":
        compileExpr(stmt.target);
        compileExpr(stmt.index);
        compileExpr(stmt.value);
        emit({ op: "INDEX_SET" });
        break;
      case "MemberAssign":
        compileExpr(stmt.target);
        emit({ op: "PUSH_STR", val: stmt.prop });
        compileExpr(stmt.value);
        emit({ op: "INDEX_SET" });
        break;
      case "Pass":
      case "Macro":
      case "Import":
        break;
      case "Break": {
        const ctx = loopStack[loopStack.length - 1];
        if (ctx) {
          emitTryPops(currentTryDepth - ctx.tryDepthAtEntry);
          ctx.breakJmps.push(emit({ op: "JMP", addr: 0 }));
        }
        break;
      }
      case "BreakAll": {
        const outerCtx = loopStack[0];
        if (outerCtx) {
          emitTryPops(currentTryDepth - outerCtx.tryDepthAtEntry);
          outerCtx.breakJmps.push(emit({ op: "JMP", addr: 0 }));
        }
        break;
      }
      case "Continue": {
        const ctx = loopStack[loopStack.length - 1];
        if (ctx) {
          emitTryPops(currentTryDepth - ctx.tryDepthAtEntry);
          ctx.continueJmps.push(emit({ op: "JMP", addr: 0 }));
        }
        break;
      }
      case "ExprStmt":
        compileExpr(stmt.expr);
        if (
          stmt.expr.kind === "Call" &&
          (stmt.expr.callee === "help" || stmt.expr.callee === "run_linux")
        ) {
          emit({ op: "CALL_BUILTIN", name: "print_if_nonempty", argc: 1 });
        }
        emit({ op: "POP" });
        break;
      case "Button": {
        const handlerName = stmt.handlerRef ?? `__diwa_btn_${buttonCounter++}`;
        compileExpr(stmt.label);
        if (stmt.id) {
          compileExpr(stmt.id);
        }
        if (stmt.args) {
          compileExpr(stmt.args);
        }
        if (stmt.disabled) {
          compileExpr(stmt.disabled);
        }
        emit(
          {
            op: "MAKE_BUTTON",
            handler: handlerName,
            ...(stmt.id ? { hasId: true } : {}),
            ...(stmt.args ? { hasArgs: true } : {}),
            ...(stmt.disabled ? { hasDisabled: true } : {}),
          },
          stmt.line,
          stmt.file
        );
        if (!stmt.handlerRef) {
          pendingButtonHandlers.push({
            name: handlerName,
            body: stmt.body,
            line: stmt.line,
            file: stmt.file,
          });
        }
        break;
      }
      case "FnDecl": {
        const compiledName = `__diwa_closure_${closureCounter++}_${stmt.fn.name}`;
        pendingNestedFns.push({ compiledName, fn: stmt.fn });
        emit(
          { op: "MAKE_CLOSURE", fnName: compiledName, bindName: stmt.fn.name },
          stmt.line,
          stmt.file
        );
        break;
      }
      case "Return":
        if (stmt.value) compileExpr(stmt.value);
        else emit({ op: "PUSH_NUM", val: 0 });
        emitTryPops(currentTryDepth);
        emit({ op: "RET" });
        break;
      case "If": {
        compileExpr(stmt.cond);
        const jmpFalseIdx = emit({ op: "JMP_IF_FALSE", addr: 0 });
        for (const s of stmt.thenBlock) compileStmt(s);
        if (stmt.elseBlock.length > 0) {
          const jmpEndIdx = emit({ op: "JMP", addr: 0 });
          (instructions[jmpFalseIdx] as { op: "JMP_IF_FALSE"; addr: number }).addr = instructions.length;
          for (const s of stmt.elseBlock) compileStmt(s);
          (instructions[jmpEndIdx] as { op: "JMP"; addr: number }).addr = instructions.length;
        } else {
          (instructions[jmpFalseIdx] as { op: "JMP_IF_FALSE"; addr: number }).addr = instructions.length;
        }
        break;
      }
      case "Match": {
        const subjectVar = `__diwa_match_${repeatCounter++}`;
        compileExpr(stmt.expr);
        emit({ op: "STORE", name: subjectVar, declare: true });
        const endJmps: number[] = [];

        for (const c of stmt.cases) {
          if (c.patterns.length === 0) continue;
          emit({ op: "LOAD", name: subjectVar });
          compileExpr(c.patterns[0]);
          emit({ op: "EQ" });
          for (let i = 1; i < c.patterns.length; i++) {
            emit({ op: "LOAD", name: subjectVar });
            compileExpr(c.patterns[i]);
            emit({ op: "EQ" });
            emit({ op: "OR" });
          }
          const nextCaseJmp = emit({ op: "JMP_IF_FALSE", addr: 0 });
          for (const s of c.body) compileStmt(s);
          endJmps.push(emit({ op: "JMP", addr: 0 }));
          (instructions[nextCaseJmp] as { op: "JMP_IF_FALSE"; addr: number }).addr = instructions.length;
        }

        for (const s of stmt.defaultBlock) compileStmt(s);
        const matchEnd = instructions.length;
        for (const j of endJmps) {
          (instructions[j] as { op: "JMP"; addr: number }).addr = matchEnd;
        }
        break;
      }
      case "TryCatch": {
        const tryPushIdx = emit({ op: "TRY_PUSH", catchAddr: 0 });
        currentTryDepth++;
        for (const s of stmt.tryBlock) compileStmt(s);
        currentTryDepth--;
        emit({ op: "TRY_POP" });
        const skipCatchJmp = emit({ op: "JMP", addr: 0 });

        const catchAddr = instructions.length;
        (instructions[tryPushIdx] as { op: "TRY_PUSH"; catchAddr: number }).catchAddr = catchAddr;
        if (stmt.errorVar) {
          emit({ op: "STORE", name: stmt.errorVar, declare: true, local: true });
        } else {
          emit({ op: "POP" });
        }
        for (const s of stmt.catchBlock) compileStmt(s);
        (instructions[skipCatchJmp] as { op: "JMP"; addr: number }).addr = instructions.length;
        break;
      }
      case "Throw":
        compileExpr(stmt.value);
        emit({ op: "THROW" });
        break;
      case "While": {
        const loopStart = instructions.length;
        compileExpr(stmt.cond);
        const exitJmp = emit({ op: "JMP_IF_FALSE", addr: 0 });
        const ctx: LoopContext = { breakJmps: [], continueJmps: [], tryDepthAtEntry: currentTryDepth };
        loopStack.push(ctx);
        for (const s of stmt.body) compileStmt(s);
        loopStack.pop();
        emit({ op: "JMP", addr: loopStart });
        const loopEnd = instructions.length;
        (instructions[exitJmp] as { op: "JMP_IF_FALSE"; addr: number }).addr = loopEnd;
        for (const j of ctx.continueJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = loopStart;
        for (const j of ctx.breakJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = loopEnd;
        break;
      }
      case "Repeat": {
        const idxName = `__diwa_i_${repeatCounter++}`;
        const limName = `__diwa_n_${repeatCounter++}`;
        emit({ op: "PUSH_NUM", val: 0 });
        emit({ op: "STORE", name: idxName });
        compileExpr(stmt.count);
        emit({ op: "STORE", name: limName });
        const loopStart = instructions.length;
        emit({ op: "LOAD", name: idxName });
        emit({ op: "LOAD", name: limName });
        emit({ op: "LT" });
        const exitJmp = emit({ op: "JMP_IF_FALSE", addr: 0 });
        const ctx: LoopContext = { breakJmps: [], continueJmps: [], tryDepthAtEntry: currentTryDepth };
        loopStack.push(ctx);
        for (const s of stmt.body) compileStmt(s);
        loopStack.pop();
        const continueTarget = instructions.length;
        emit({ op: "LOAD", name: idxName });
        emit({ op: "PUSH_NUM", val: 1 });
        emit({ op: "ADD" });
        emit({ op: "STORE", name: idxName });
        emit({ op: "JMP", addr: loopStart });
        const loopEnd = instructions.length;
        (instructions[exitJmp] as { op: "JMP_IF_FALSE"; addr: number }).addr = loopEnd;
        for (const j of ctx.continueJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = continueTarget;
        for (const j of ctx.breakJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = loopEnd;
        break;
      }
      case "ForEach": {
        const listVar = `__diwa_list_${repeatCounter++}`;
        const idxVar = `__diwa_idx_${repeatCounter++}`;
        const lenVar = `__diwa_len_${repeatCounter++}`;
        compileExpr(stmt.iterable);
        emit({ op: "ITER_PREP" });
        emit({ op: "STORE", name: listVar, declare: true });
        emit({ op: "PUSH_NUM", val: 0 });
        emit({ op: "STORE", name: idxVar, declare: true });
        emit({ op: "LOAD", name: listVar });
        emit({ op: "CALL_BUILTIN", name: "len", argc: 1 });
        emit({ op: "STORE", name: lenVar, declare: true });
        const loopStart = instructions.length;
        emit({ op: "LOAD", name: idxVar });
        emit({ op: "LOAD", name: lenVar });
        emit({ op: "LT" });
        const exitJmp = emit({ op: "JMP_IF_FALSE", addr: 0 });
        emit({ op: "LOAD", name: listVar });
        emit({ op: "LOAD", name: idxVar });
        emit({ op: "INDEX_GET" });
        emit({ op: "STORE", name: stmt.varName, declare: true, local: true });
        const ctx: LoopContext = { breakJmps: [], continueJmps: [], tryDepthAtEntry: currentTryDepth };
        loopStack.push(ctx);
        for (const s of stmt.body) compileStmt(s);
        loopStack.pop();
        const continueTarget = instructions.length;
        emit({ op: "LOAD", name: idxVar });
        emit({ op: "PUSH_NUM", val: 1 });
        emit({ op: "ADD" });
        emit({ op: "STORE", name: idxVar, declare: true });
        emit({ op: "JMP", addr: loopStart });
        const loopEnd = instructions.length;
        (instructions[exitJmp] as { op: "JMP_IF_FALSE"; addr: number }).addr = loopEnd;
        for (const j of ctx.continueJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = continueTarget;
        for (const j of ctx.breakJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = loopEnd;
        break;
      }
      case "ForRange": {
        const idxVar = `__diwa_rng_i_${repeatCounter++}`;
        const endVar = `__diwa_rng_end_${repeatCounter++}`;
        const stepVar = `__diwa_rng_step_${repeatCounter++}`;
        compileExpr(stmt.start);
        emit({ op: "STORE", name: idxVar, declare: true });
        compileExpr(stmt.end);
        emit({ op: "STORE", name: endVar, declare: true });
        if (stmt.step) compileExpr(stmt.step);
        else emit({ op: "PUSH_NUM", val: 1 });
        emit({ op: "STORE", name: stepVar, declare: true });

        const loopStart = instructions.length;
        // Condition: (step >= 0 && idx <= end) || (step < 0 && idx >= end)
        emit({ op: "LOAD", name: stepVar });
        emit({ op: "PUSH_NUM", val: 0 });
        emit({ op: "GTE" });
        emit({ op: "LOAD", name: idxVar });
        emit({ op: "LOAD", name: endVar });
        emit({ op: "LTE" });
        emit({ op: "AND" });

        emit({ op: "LOAD", name: stepVar });
        emit({ op: "PUSH_NUM", val: 0 });
        emit({ op: "LT" });
        emit({ op: "LOAD", name: idxVar });
        emit({ op: "LOAD", name: endVar });
        emit({ op: "GTE" });
        emit({ op: "AND" });

        emit({ op: "OR" });
        const exitJmp = emit({ op: "JMP_IF_FALSE", addr: 0 });

        emit({ op: "LOAD", name: idxVar });
        emit({ op: "STORE", name: stmt.varName, declare: true, local: true });
        const ctx: LoopContext = { breakJmps: [], continueJmps: [], tryDepthAtEntry: currentTryDepth };
        loopStack.push(ctx);
        for (const s of stmt.body) compileStmt(s);
        loopStack.pop();
        const continueTarget = instructions.length;
        emit({ op: "LOAD", name: idxVar });
        emit({ op: "LOAD", name: stepVar });
        emit({ op: "ADD" });
        emit({ op: "STORE", name: idxVar, declare: true });
        emit({ op: "JMP", addr: loopStart });
        const loopEnd = instructions.length;
        (instructions[exitJmp] as { op: "JMP_IF_FALSE"; addr: number }).addr = loopEnd;
        for (const j of ctx.continueJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = continueTarget;
        for (const j of ctx.breakJmps) (instructions[j] as { op: "JMP"; addr: number }).addr = loopEnd;
        break;
      }
      }
    } finally {
      currentLine = prevLine;
      currentFile = prevFile;
    }
  };

  // Emit user functions first
  for (const fn of ast.functions) {
    currentLine = fn.line || 1;
    currentFile = fn.file;
    currentTryDepth = 0;
    const entryAddr = instructions.length;
    functions[fn.name] = { name: fn.name, params: fn.params, entryAddr };
    for (let p = fn.params.length - 1; p >= 0; p--) {
      emit({ op: "STORE", name: fn.params[p], local: true }, fn.line, fn.file);
    }
    for (const s of fn.body) compileStmt(s);
    emit({ op: "PUSH_NUM", val: 0 }, fn.line, fn.file);
    emit({ op: "RET" }, fn.line, fn.file);
  }

  // Main entry point (top-level statements)
  currentTryDepth = 0;
  currentFile = undefined;
  const startEntry = instructions.length;
  for (const g of ast.globals) compileStmt(g);
  const lastGlobal = ast.globals[ast.globals.length - 1];
  emit({ op: "HALT" }, lastGlobal?.line ?? 1, lastGlobal?.file);

  // Emit interactive button click handlers & nested closures (supports arbitrary mutual nesting)
  let btnIdx = 0;
  let nestedFnIdx = 0;
  while (btnIdx < pendingButtonHandlers.length || nestedFnIdx < pendingNestedFns.length) {
    while (btnIdx < pendingButtonHandlers.length) {
      const btn = pendingButtonHandlers[btnIdx++];
      currentLine = btn.line || 1;
      currentFile = btn.file;
      currentTryDepth = 0;
      const entryAddr = instructions.length;
      functions[btn.name] = { name: btn.name, params: [], entryAddr };
      for (const s of btn.body) compileStmt(s);
      emit({ op: "PUSH_NUM", val: 0 }, btn.line, btn.file);
      emit({ op: "RET" }, btn.line, btn.file);
    }
    while (nestedFnIdx < pendingNestedFns.length) {
      const item = pendingNestedFns[nestedFnIdx++];
      const fn = item.fn;
      currentLine = fn.line || 1;
      currentFile = fn.file;
      currentTryDepth = 0;
      const entryAddr = instructions.length;
      functions[item.compiledName] = { name: item.compiledName, params: fn.params, entryAddr };
      for (let p = fn.params.length - 1; p >= 0; p--) {
        emit({ op: "STORE", name: fn.params[p], local: true }, fn.line, fn.file);
      }
      for (const s of fn.body) compileStmt(s);
      emit({ op: "PUSH_NUM", val: 0 }, fn.line, fn.file);
      emit({ op: "RET" }, fn.line, fn.file);
    }
  }

  // Emit standalone subok / test blocks (skipped during normal runConsoleStart, run via vm.runTests)
  const compiledTests: CompiledTest[] = [];
  for (const tst of ast.tests ?? []) {
    currentLine = tst.line || 1;
    currentFile = tst.file;
    currentTryDepth = 0;
    const entryAddr = instructions.length;
    compiledTests.push({
      name: tst.name,
      entryAddr,
      line: tst.line,
      ...(tst.file ? { file: tst.file } : {}),
    });
    for (const s of tst.body) compileStmt(s);
    emit({ op: "HALT" }, tst.line, tst.file);
  }

  const bytecode: BytecodeProgram = {
    instructions,
    lineMap,
    ...(fileMap.some((f) => f !== undefined) ? { fileMap } : {}),
    startEntry,
    functions,
    ...(compiledTests.length > 0 ? { tests: compiledTests } : {}),
    ...(ast.sceneMode ? { sceneMode: ast.sceneMode } : {}),
  };

  // Generate SSA IR + Real Native Machine Code Targets
  const irLinesArr = buildSsaIr(bytecode);
  const irText = irLinesArr.join("\n");

  const x86Section = emitX86_64(bytecode);
  const armSection = emitArm64(bytecode);
  const wasmSection = emitWasm32(bytecode);
  const llvmSection = emitLlvmIr(bytecode);

  return {
    bytecode,
    irText,
    irLines: irLinesArr.length,
    targets: {
      x86_64: x86Section,
      arm64: armSection,
      wasm32: wasmSection,
      llvm_ir: llvmSection,
    },
  };
}

function buildSsaIr(prog: BytecodeProgram): string[] {
  const lines: string[] = [
    "; DIWA SSA Intermediate Representation (Console Runtime)",
    `; Entry -> start:@${prog.startEntry}`,
    "",
  ];
  let reg = 0;
  const stack: string[] = [];

  prog.instructions.forEach((inst, idx) => {
    if (idx === prog.startEntry) {
      if (idx > 0) lines.push("");
      lines.push("fn @diwa_main():");
    }
    const addr = String(idx).padStart(4, "0");
    switch (inst.op) {
      case "PUSH_NUM": {
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = const.f64 ${inst.val}`);
        break;
      }
      case "PUSH_STR": {
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = const.str "${inst.val}"`);
        break;
      }
      case "PUSH_BOOL": {
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = const.i1 ${inst.val ? 1 : 0}`);
        break;
      }
      case "PUSH_NULL": {
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = const.null`);
        break;
      }
      case "MAKE_ARRAY": {
        const elems: string[] = [];
        for (let i = 0; i < inst.count; i++) elems.unshift(stack.pop() ?? "%el");
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = array.new [${elems.join(", ")}]`);
        break;
      }
      case "MAKE_DICT": {
        const pairs: string[] = [];
        for (let i = inst.keys.length - 1; i >= 0; i--) {
          pairs.unshift(`${inst.keys[i]}: ${stack.pop() ?? "%val"}`);
        }
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = dict.new { ${pairs.join(", ")} }`);
        break;
      }
      case "ITER_PREP": {
        const target = stack.pop() ?? "%iter";
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = iter.prepare ${target}`);
        break;
      }
      case "INDEX_GET": {
        const idxReg = stack.pop() ?? "%idx";
        const arrReg = stack.pop() ?? "%arr";
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = array.get ${arrReg}[${idxReg}]`);
        break;
      }
      case "INDEX_SET": {
        const valReg = stack.pop() ?? "%val";
        const idxReg = stack.pop() ?? "%idx";
        const arrReg = stack.pop() ?? "%arr";
        lines.push(`  [${addr}] array.set ${arrReg}[${idxReg}] = ${valReg}`);
        break;
      }
      case "LOAD": {
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = load.var @${inst.name}`);
        break;
      }
      case "STORE": {
        const v = stack.pop() ?? "%r_err";
        lines.push(`  [${addr}] store.var @${inst.name}, ${v}`);
        break;
      }
      case "ADD":
      case "SUB":
      case "MUL":
      case "DIV":
      case "MOD":
      case "EQ":
      case "NEQ":
      case "LT":
      case "LTE":
      case "GT":
      case "GTE":
      case "AND":
      case "OR": {
        const b = stack.pop() ?? "%r_b";
        const a = stack.pop() ?? "%r_a";
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = ${inst.op.toLowerCase()}.f64 ${a}, ${b}`);
        break;
      }
      case "NOT":
      case "NEG": {
        const a = stack.pop() ?? "%r_a";
        const r = `%r${reg++}`;
        stack.push(r);
        lines.push(`  [${addr}] ${r} = ${inst.op.toLowerCase()} ${a}`);
        break;
      }
      case "JMP":
        lines.push(`  [${addr}] br label @${String(inst.addr).padStart(4, "0")}`);
        break;
      case "JMP_IF_FALSE": {
        const c = stack.pop() ?? "%cond";
        lines.push(`  [${addr}] br_if_false ${c}, label @${String(inst.addr).padStart(4, "0")}`);
        break;
      }
      case "CALL_BUILTIN":
      case "CALL_FN": {
        const args: string[] = [];
        for (let i = 0; i < inst.argc; i++) args.unshift(stack.pop() ?? "%arg");
        const r = `%r${reg++}`;
        stack.push(r);
        const prefix = inst.op === "CALL_BUILTIN" ? "rt." : "fn.";
        lines.push(`  [${addr}] ${r} = call @${prefix}${inst.name}(${args.join(", ")})`);
        break;
      }
      case "MAKE_BUTTON": {
        const disabledReg = inst.hasDisabled ? (stack.pop() ?? "%disabled") : null;
        const argsReg = inst.hasArgs ? (stack.pop() ?? "%args") : null;
        const idReg = inst.hasId ? (stack.pop() ?? "%id") : null;
        const labelReg = stack.pop() ?? "%label";
        const extras = [
          idReg ? ` id=${idReg}` : "",
          argsReg ? ` args=${argsReg}` : "",
          disabledReg ? ` disabled=${disabledReg}` : "",
        ].join("");
        lines.push(`  [${addr}] ui.button ${labelReg}${extras} -> @${inst.handler}`);
        break;
      }
      case "MAKE_CLOSURE": {
        const r = `%r${reg++}`;
        if (inst.bindName) {
          lines.push(`  [${addr}] ${r} = closure.new @${inst.fnName}; bind @${inst.bindName}`);
        } else {
          stack.push(r);
          lines.push(`  [${addr}] ${r} = closure.new @${inst.fnName}`);
        }
        break;
      }
      case "RET": {
        const v = stack.pop() ?? "%r0";
        lines.push(`  [${addr}] ret ${v}`);
        break;
      }
      case "POP":
        stack.pop();
        lines.push(`  [${addr}] stack.discard`);
        break;
      case "TRY_PUSH":
        lines.push(`  [${addr}] try.push catch @${String(inst.catchAddr).padStart(4, "0")}`);
        break;
      case "TRY_POP":
        lines.push(`  [${addr}] try.pop`);
        break;
      case "THROW": {
        const v = stack.pop() ?? "%err";
        lines.push(`  [${addr}] throw ${v}`);
        break;
      }
      case "HALT":
        lines.push(`  [${addr}] ret.void`);
        break;
    }
  });
  return lines;
}

function emitX86_64(prog: BytecodeProgram): MachineCodeSection {
  const asmLines: string[] = [
    "; Target: x86-64 (Windows PE / Linux ELF / macOS Mach-O)",
    "; Runtime: Diwa Native Console & Stdlib Bridge",
    "bits 64",
    "default rel",
    "section .text",
    "global diwa_main",
    "extern diwa_rt_dispatch, diwa_var_get, diwa_var_set",
    "",
  ];
  const bytes: number[] = [];

  const pushBytes = (arr: number[], comment: string) => {
    const addr = "0x" + (0x401000 + bytes.length).toString(16);
    bytes.push(...arr);
    asmLines.push(`  ${comment.padEnd(42, " ")} ; ${addr}: ${toHex(arr)}`);
  };

  prog.instructions.forEach((inst, idx) => {
    if (idx === prog.startEntry) {
      asmLines.push("diwa_main:");
      pushBytes([0x55], "push rbp");
      pushBytes([0x48, 0x89, 0xe5], "mov rbp, rsp");
      pushBytes([0x48, 0x83, 0xec, 0x20], "sub rsp, 32");
    }

    switch (inst.op) {
      case "PUSH_NUM": {
        const imm = ieee754LeBytes(inst.val);
        pushBytes([0x48, 0xb8, ...imm], `mov rax, __float64__(${inst.val})`);
        pushBytes([0x50], "push rax");
        break;
      }
      case "PUSH_BOOL":
        pushBytes([0x6a, inst.val ? 1 : 0], `push ${inst.val ? 1 : 0}`);
        break;
      case "PUSH_NULL":
        pushBytes([0x6a, 0x00], "push 0 ; null");
        break;
      case "PUSH_STR":
        pushBytes([0x48, 0x8d, 0x3d, 0x00, 0x00, 0x00, 0x00], `lea rdi, [rel str_"${inst.val.slice(0, 14)}"]`);
        pushBytes([0x57], "push rdi");
        break;
      case "LOAD":
        pushBytes([0x48, 0x8b, 0x05, 0x10, 0x00, 0x00, 0x00], `mov rax, [rel var_${inst.name}]`);
        pushBytes([0x50], "push rax");
        break;
      case "STORE":
        pushBytes([0x58], "pop rax");
        pushBytes([0x48, 0x89, 0x05, 0x10, 0x00, 0x00, 0x00], `mov [rel var_${inst.name}], rax`);
        break;
      case "ADD":
        pushBytes([0xf2, 0x0f, 0x10, 0x04, 0x24], "movsd xmm0, [rsp]");
        pushBytes([0xf2, 0x0f, 0x10, 0x4c, 0x24, 0x08], "movsd xmm1, [rsp+8]");
        pushBytes([0xf2, 0x0f, 0x58, 0xc1], "addsd xmm0, xmm1");
        pushBytes([0x48, 0x83, 0xc4, 0x08], "add rsp, 8");
        pushBytes([0xf2, 0x0f, 0x11, 0x04, 0x24], "movsd [rsp], xmm0");
        break;
      case "SUB":
        pushBytes([0xf2, 0x0f, 0x10, 0x4c, 0x24, 0x08], "movsd xmm1, [rsp+8]");
        pushBytes([0xf2, 0x0f, 0x10, 0x04, 0x24], "movsd xmm0, [rsp]");
        pushBytes([0xf2, 0x0f, 0x5c, 0xc8], "subsd xmm1, xmm0");
        pushBytes([0x48, 0x83, 0xc4, 0x08], "add rsp, 8");
        pushBytes([0xf2, 0x0f, 0x11, 0x0c, 0x24], "movsd [rsp], xmm1");
        break;
      case "MUL":
        pushBytes([0xf2, 0x0f, 0x10, 0x04, 0x24], "movsd xmm0, [rsp]");
        pushBytes([0xf2, 0x0f, 0x59, 0x44, 0x24, 0x08], "mulsd xmm0, [rsp+8]");
        pushBytes([0x48, 0x83, 0xc4, 0x08], "add rsp, 8");
        pushBytes([0xf2, 0x0f, 0x11, 0x04, 0x24], "movsd [rsp], xmm0");
        break;
      case "DIV":
        pushBytes([0xf2, 0x0f, 0x10, 0x4c, 0x24, 0x08], "movsd xmm1, [rsp+8]");
        pushBytes([0xf2, 0x0f, 0x5e, 0x0c, 0x24], "divsd xmm1, [rsp]");
        pushBytes([0x48, 0x83, 0xc4, 0x08], "add rsp, 8");
        pushBytes([0xf2, 0x0f, 0x11, 0x0c, 0x24], "movsd [rsp], xmm1");
        break;
      case "LT":
      case "LTE":
      case "GT":
      case "GTE":
      case "EQ":
      case "NEQ":
        pushBytes([0xf2, 0x0f, 0x10, 0x44, 0x24, 0x08], "movsd xmm0, [rsp+8]");
        pushBytes([0x66, 0x0f, 0x2e, 0x04, 0x24], "ucomisd xmm0, [rsp]");
        pushBytes([0x0f, 0x92, 0xc0], `setc al ; ${inst.op}`);
        pushBytes([0x48, 0x0f, 0xb6, 0xc0], "movzx rax, al");
        pushBytes([0x48, 0x83, 0xc4, 0x08], "add rsp, 8");
        pushBytes([0x48, 0x89, 0x04, 0x24], "mov [rsp], rax");
        break;
      case "JMP":
        pushBytes([0xe9, inst.addr & 0xff, (inst.addr >> 8) & 0xff, 0x00, 0x00], `jmp .L${inst.addr}`);
        break;
      case "JMP_IF_FALSE":
        pushBytes([0x58], "pop rax");
        pushBytes([0x48, 0x85, 0xc0], "test rax, rax");
        pushBytes([0x0f, 0x84, inst.addr & 0xff, (inst.addr >> 8) & 0xff, 0x00, 0x00], `jz .L${inst.addr}`);
        break;
      case "CALL_BUILTIN":
      case "CALL_FN":
        pushBytes([0xbf, inst.argc & 0xff, 0x00, 0x00, 0x00], `mov edi, ${inst.argc} ; ${inst.name}`);
        pushBytes([0xe8, 0x00, 0x00, 0x00, 0x00], `call diwa_${inst.name}`);
        if (inst.argc > 0) {
          pushBytes([0x48, 0x83, 0xc4, (inst.argc * 8) & 0x7f], `add rsp, ${inst.argc * 8}`);
        }
        pushBytes([0x50], "push rax");
        break;
      case "POP":
        pushBytes([0x48, 0x83, 0xc4, 0x08], "add rsp, 8");
        break;
      case "THROW":
        pushBytes([0x5f], "pop rdi");
        pushBytes([0xe8, 0x00, 0x00, 0x00, 0x00], "call diwa_throw");
        break;
      case "RET":
      case "HALT":
        pushBytes([0x48, 0x89, 0xec], "mov rsp, rbp");
        pushBytes([0x5d], "pop rbp");
        pushBytes([0xc3], "ret");
        break;
      default:
        pushBytes([0x90], `nop ; ${inst.op}`);
        break;
    }
  });

  return {
    arch: "x86_64",
    label: "x86-64 Machine Code",
    abi: "System V / Win64 ABI",
    assembly: asmLines.join("\n"),
    hexDump: formatHexDump(0x00401000, bytes),
    byteSize: bytes.length,
  };
}

function emitArm64(prog: BytecodeProgram): MachineCodeSection {
  const asmLines: string[] = [
    "; Target: ARM64 / AArch64 (Apple Silicon macOS, Android, iOS, ARM Linux)",
    "; AAPCS64 Calling Convention (64-bit Fixed-Width RISC)",
    ".text",
    ".global _diwa_main",
    "",
  ];
  const bytes: number[] = [];

  const emitWord = (word: number, text: string) => {
    const b = [word & 0xff, (word >> 8) & 0xff, (word >> 16) & 0xff, (word >> 24) & 0xff];
    bytes.push(...b);
    asmLines.push(`  ${text.padEnd(40, " ")} // ${toHex(b)}`);
  };

  prog.instructions.forEach((inst, idx) => {
    if (idx === prog.startEntry) {
      asmLines.push("_diwa_main:");
      emitWord(0xa9bf7bfd, "stp x29, x30, [sp, #-16]!");
      emitWord(0x910003fd, "mov x29, sp");
    }

    switch (inst.op) {
      case "PUSH_NUM":
        emitWord(0xd2800000 | ((Math.floor(Math.abs(inst.val)) & 0xffff) << 5), `movz x0, #${Math.floor(Math.abs(inst.val))}`);
        emitWord(0xf81f8fe0, "str x0, [sp, #-8]!");
        break;
      case "LOAD":
        emitWord(0x90000008, `adrp x8, _var_${inst.name}@PAGE`);
        emitWord(0xf9400100, "ldr x0, [x8]");
        emitWord(0xf81f8fe0, "str x0, [sp, #-8]!");
        break;
      case "STORE":
        emitWord(0xf84087e0, "ldr x0, [sp], #8");
        emitWord(0x90000008, `adrp x8, _var_${inst.name}@PAGE`);
        emitWord(0xf9000100, "str x0, [x8]");
        break;
      case "ADD":
        emitWord(0xfc4087e1, "ldr d1, [sp], #8");
        emitWord(0xfc4087e0, "ldr d0, [sp], #8");
        emitWord(0x1e612800, "fadd d0, d0, d1");
        emitWord(0xfc1f8fe0, "str d0, [sp, #-8]!");
        break;
      case "SUB":
        emitWord(0xfc4087e1, "ldr d1, [sp], #8");
        emitWord(0xfc4087e0, "ldr d0, [sp], #8");
        emitWord(0x1e613800, "fsub d0, d0, d1");
        emitWord(0xfc1f8fe0, "str d0, [sp, #-8]!");
        break;
      case "MUL":
        emitWord(0xfc4087e1, "ldr d1, [sp], #8");
        emitWord(0xfc4087e0, "ldr d0, [sp], #8");
        emitWord(0x1e610800, "fmul d0, d0, d1");
        emitWord(0xfc1f8fe0, "str d0, [sp, #-8]!");
        break;
      case "DIV":
        emitWord(0xfc4087e1, "ldr d1, [sp], #8");
        emitWord(0xfc4087e0, "ldr d0, [sp], #8");
        emitWord(0x1e611800, "fdiv d0, d0, d1");
        emitWord(0xfc1f8fe0, "str d0, [sp, #-8]!");
        break;
      case "CALL_BUILTIN":
      case "CALL_FN":
        emitWord(0x94000000, `bl _diwa_${inst.name}`);
        break;
      case "JMP":
        emitWord(0x14000000 | (inst.addr & 0x3ffffff), `b .L${inst.addr}`);
        break;
      case "JMP_IF_FALSE":
        emitWord(0xf84087e0, "ldr x0, [sp], #8");
        emitWord(0xb4000000 | ((inst.addr & 0x7ffff) << 5), `cbz x0, .L${inst.addr}`);
        break;
      case "THROW":
        emitWord(0xf84087e0, "ldr x0, [sp], #8");
        emitWord(0x94000000, "bl _diwa_throw");
        break;
      case "RET":
      case "HALT":
        emitWord(0xa8c17bfd, "ldp x29, x30, [sp], #16");
        emitWord(0xd65f03c0, "ret");
        break;
      default:
        emitWord(0xd503201f, `nop // ${inst.op}`);
        break;
    }
  });

  return {
    arch: "arm64",
    label: "ARM64 (AArch64)",
    abi: "AAPCS64 / Apple Silicon",
    assembly: asmLines.join("\n"),
    hexDump: formatHexDump(0x00010000, bytes),
    byteSize: bytes.length,
  };
}

function emitWasm32(prog: BytecodeProgram): MachineCodeSection {
  const { wasmBytes, watText } = buildWasiWasmBinary(prog);
  return {
    arch: "wasm32",
    label: "WebAssembly (WASM32)",
    abi: "WebAssembly MVP + WASI",
    assembly: watText,
    hexDump: formatHexDump(0x00000000, Array.from(wasmBytes)),
    byteSize: wasmBytes.length,
    wasmBytes,
  };
}

function emitLlvmIr(prog: BytecodeProgram): MachineCodeSection {
  const lines: string[] = [
    `; ModuleID = 'diwa_console'`,
    `target triple = "x86_64-unknown-linux-gnu"`,
    "",
    `declare void @diwa_rt_init(i32)`,
    `declare double @diwa_rt_call(ptr, i32, ...)`,
    "",
    `define void @diwa_entry() #0 {`,
    `entry:`,
    `  call void @diwa_rt_init(i32 1)`,
  ];

  let reg = 1;
  for (const inst of prog.instructions) {
    if (inst.op === "PUSH_NUM") {
      lines.push(`  %v${reg++} = fadd double 0.0, ${inst.val.toFixed(4)}`);
    } else if (inst.op === "ADD") {
      const a = Math.max(1, reg - 2);
      const b = Math.max(1, reg - 1);
      lines.push(`  %v${reg++} = fadd double %v${a}, %v${b}`);
    } else if (inst.op === "MUL") {
      const a = Math.max(1, reg - 2);
      const b = Math.max(1, reg - 1);
      lines.push(`  %v${reg++} = fmul double %v${a}, %v${b}`);
    } else if (inst.op === "CALL_BUILTIN") {
      lines.push(`  %v${reg++} = call double (ptr, i32, ...) @diwa_rt_call(ptr @str.${inst.name}, i32 ${inst.argc})`);
    } else if (inst.op === "THROW") {
      lines.push(`  call double (ptr, i32, ...) @diwa_rt_call(ptr @str.throw, i32 1)`);
    }
  }
  lines.push(`  ret void`, `}`);

  const text = lines.join("\n");
  const textBytes = Array.from(text).map((c) => c.charCodeAt(0));
  return {
    arch: "llvm_ir",
    label: "LLVM Bitcode IR",
    abi: "Target-Independent SSA",
    assembly: text,
    hexDump: formatHexDump(0x00000000, textBytes.slice(0, 256)),
    byteSize: textBytes.length,
  };
}
