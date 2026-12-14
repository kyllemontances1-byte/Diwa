import type { CompileError, DiwaType, Expr, FnDecl, ProgramAST, Stmt, StructDecl } from "./types";

interface TypeEntry {
  type: DiwaType;
  strict: boolean;
  elementType?: DiwaType;
  propTypes?: Record<string, DiwaType>;
}

interface ExprTypeInfo {
  type: DiwaType;
  elementType?: DiwaType;
  propTypes?: Record<string, DiwaType>;
}

interface BuiltinSig {
  params: DiwaType[];
  returnType: DiwaType;
}

const BUILTIN_SIGNATURES: Record<string, BuiltinSig> = {
  print: { params: ["any"], returnType: "number" },
  print_color: { params: ["string", "any"], returnType: "number" },
  web_title: { params: ["string"], returnType: "number" },
  web_paragraph: { params: ["string"], returnType: "number" },
  web_image: { params: ["string", "string"], returnType: "number" },
  clear_screen: { params: [], returnType: "number" },
  wait: { params: ["number"], returnType: "number" },
  play_sound: { params: ["any", "number"], returnType: "number" },
  input: { params: ["string"], returnType: "string" },
  get_key: { params: ["string"], returnType: "string" },
  sin: { params: ["number"], returnType: "number" },
  cos: { params: ["number"], returnType: "number" },
  abs: { params: ["number"], returnType: "number" },
  sqrt: { params: ["number"], returnType: "number" },
  floor: { params: ["number"], returnType: "number" },
  round: { params: ["number"], returnType: "number" },
  min: { params: ["number", "number"], returnType: "number" },
  max: { params: ["number", "number"], returnType: "number" },
  rand: { params: ["number", "number"], returnType: "number" },
  clamp: { params: ["number", "number", "number"], returnType: "number" },
  len: { params: ["any"], returnType: "number" },
  push: { params: ["list", "any"], returnType: "number" },
  pop: { params: ["list"], returnType: "any" },
  pick_random: { params: ["any"], returnType: "any" },
  remove_at: { params: ["list", "number"], returnType: "any" },
  delete_key: { params: ["dict", "string"], returnType: "boolean" },
  contains: { params: ["any", "any"], returnType: "boolean" },
  split: { params: ["string", "string"], returnType: "list" },
  join: { params: ["list", "string"], returnType: "string" },
  slice: { params: ["any", "number", "number"], returnType: "any" },
  repeat_text: { params: ["string", "number"], returnType: "string" },
  progress_bar: { params: ["number", "number", "number"], returnType: "string" },
  upper: { params: ["string"], returnType: "string" },
  lower: { params: ["string"], returnType: "string" },
  trim: { params: ["string"], returnType: "string" },
  replace: { params: ["string", "string", "string"], returnType: "string" },
  sort: { params: ["list"], returnType: "list" },
  reverse: { params: ["any"], returnType: "any" },
  keys: { params: ["dict"], returnType: "list" },
  make_dict: { params: [], returnType: "dict" },
  to_number: { params: ["any"], returnType: "number" },
  to_text: { params: ["any"], returnType: "string" },
  type_of: { params: ["any"], returnType: "string" },
  rand_int: { params: ["number", "number"], returnType: "number" },
  save_data: { params: ["string", "any"], returnType: "boolean" },
  load_data: { params: ["string"], returnType: "any" },
  has_save: { params: ["string"], returnType: "boolean" },
  delete_save: { params: ["string"], returnType: "boolean" },
  export_save: { params: ["string", "any"], returnType: "boolean" },
  import_save: { params: [], returnType: "any" },
  to_json: { params: ["any"], returnType: "string" },
  from_json: { params: ["string"], returnType: "any" },
  time_now: { params: [], returnType: "string" },
  date_now: { params: [], returnType: "string" },
  timestamp_ms: { params: [], returnType: "number" },
  start_timer: { params: [], returnType: "number" },
  elapsed_ms: { params: [], returnType: "number" },
  read: { params: ["any"], returnType: "any" },
  write: { params: ["any", "any"], returnType: "any" },
  open_file: { params: ["string", "string"], returnType: "dict" },
  run_linux: { params: ["string"], returnType: "string" },
  goto_target: { params: ["any"], returnType: "any" },
  run_fn: { params: ["any"], returnType: "any" },
  help: { params: ["string", "string"], returnType: "string" },
  print_if_nonempty: { params: ["any"], returnType: "number" },
  list_wifi: { params: [], returnType: "list" },
  connect_wifi: { params: ["string", "string"], returnType: "dict" },
  fetch_online: { params: ["string", "string"], returnType: "any" },
  unzip: { params: ["string", "string"], returnType: "list" },
  open_web: { params: ["string"], returnType: "string" },
  add_menu_item: { params: ["string", "any"], returnType: "list" },
  remove_menu_item: { params: ["string"], returnType: "boolean" },
  version_check: { params: ["string"], returnType: "any" },
  protect: { params: ["any", "string", "string"], returnType: "any" },
  assert: { params: ["any", "string"], returnType: "boolean" },
  pow: { params: ["number", "number"], returnType: "number" },
  ceil: { params: ["number"], returnType: "number" },
  tan: { params: ["number"], returnType: "number" },
  log: { params: ["number", "number"], returnType: "number" },
  index_of: { params: ["any", "any"], returnType: "number" },
  starts_with: { params: ["string", "string"], returnType: "boolean" },
  ends_with: { params: ["string", "string"], returnType: "boolean" },
  range: { params: ["number", "number", "number"], returnType: "list" },
  canvas_create: { params: ["number", "number", "string"], returnType: "boolean" },
  canvas_clear: { params: ["string"], returnType: "boolean" },
  draw_rect: { params: ["number", "number", "number", "number", "string", "boolean"], returnType: "boolean" },
  draw_circle: { params: ["number", "number", "number", "string", "boolean"], returnType: "boolean" },
  draw_line: { params: ["number", "number", "number", "number", "string", "number"], returnType: "boolean" },
  draw_text: { params: ["string", "number", "number", "string", "number"], returnType: "boolean" },
  collide_rect: { params: ["any", "any", "number", "number", "number", "number", "number", "number"], returnType: "boolean" },
  collide_circle: { params: ["any", "any", "number", "number", "number", "number"], returnType: "boolean" },
  physics_step: { params: ["dict", "any", "any", "any", "any", "dict"], returnType: "dict" },
  lerp: { params: ["number", "number", "number"], returnType: "number" },
  distance: { params: ["any", "any", "number", "number"], returnType: "number" },
  draw_sprite: { params: ["string", "number", "number", "number", "number", "any", "any", "any", "any", "any", "any", "any"], returnType: "boolean" },
  animate_loop: { params: ["any", "number"], returnType: "boolean" },
  stop_animate: { params: [], returnType: "boolean" },
  play_music: { params: ["string", "number", "boolean"], returnType: "boolean" },
  stop_music: { params: [], returnType: "boolean" },
  pointer_state: { params: [], returnType: "dict" },
  mouse_x: { params: [], returnType: "number" },
  mouse_y: { params: [], returnType: "number" },
  is_pointer_down: { params: [], returnType: "boolean" },
  is_key_down: { params: ["string"], returnType: "boolean" },
  key_pressed: { params: ["string"], returnType: "boolean" },
  ui_label: { params: ["any", "string", "string"], returnType: "string" },
  set_text: { params: ["string", "any"], returnType: "boolean" },
  set_button: { params: ["string", "any", "boolean"], returnType: "boolean" },
  notify: { params: ["string", "string", "string", "number"], returnType: "boolean" },
  draw_chart: { params: ["string", "any", "any", "string", "string"], returnType: "boolean" },
};

const TYPE_LABELS: Record<DiwaType, string> = {
  number: "numero (number)",
  string: "teksto (string)",
  boolean: "totoo_ba (boolean)",
  list: "listahan (list)",
  dict: "talaan (dict)",
  any: "any",
};

function formatTypeLabel(t: DiwaType): string {
  return TYPE_LABELS[t] ?? t;
}

function isAssignable(expected: DiwaType, actual: DiwaType): boolean {
  if (expected === "any" || actual === "any") return true;
  return expected === actual;
}

export function typecheckDiwa(ast: ProgramAST): CompileError[] {
  const errors: CompileError[] = [];

  const globalScope = new Map<string, TypeEntry>();

  const userFunctions = new Map<string, FnDecl>();
  for (const fn of ast.functions) {
    userFunctions.set(fn.name, fn);
  }

  const structDefs = new Map<string, StructDecl>();
  for (const st of ast.structs ?? []) {
    structDefs.set(st.name, st);
  }

  let loopDepth = 0;
  let currentFile: string | undefined;

  const pushError = (line: number, message: string, file = currentFile) => {
    errors.push({ line, column: 1, ...(file ? { file } : {}), message });
  };

  const lookupVar = (name: string, localScope?: Map<string, TypeEntry>): TypeEntry | undefined => {
    if (localScope && localScope.has(name)) return localScope.get(name);
    return globalScope.get(name);
  };

  const inferExpr = (expr: Expr, localScope?: Map<string, TypeEntry>): ExprTypeInfo => {
    const prevFile = currentFile;
    currentFile = expr.file ?? prevFile;
    try {
      switch (expr.kind) {
      case "Literal":
        if (expr.value === null) return { type: "any" };
        if (typeof expr.value === "number") return { type: "number" };
        if (typeof expr.value === "string") return { type: "string" };
        return { type: "boolean" };

      case "Ident": {
        const entry = lookupVar(expr.name, localScope);
        if (!entry) return { type: "any" };
        return { type: entry.type, elementType: entry.elementType, propTypes: entry.propTypes };
      }

      case "ArrayLit": {
        let commonElem: DiwaType | undefined;
        let mixed = false;
        for (const el of expr.elements) {
          const elInfo = inferExpr(el, localScope);
          if (elInfo.type === "any") {
            mixed = true;
          } else if (commonElem === undefined) {
            commonElem = elInfo.type;
          } else if (commonElem !== elInfo.type) {
            mixed = true;
          }
        }
        return {
          type: "list",
          elementType: mixed ? "any" : (commonElem ?? "any"),
        };
      }

      case "DictLit": {
        const propTypes: Record<string, DiwaType> = {};
        for (const entry of expr.entries) {
          propTypes[entry.key] = inferExpr(entry.value, localScope).type;
        }
        return { type: "dict", propTypes };
      }

      case "Index": {
        const targetInfo = inferExpr(expr.target, localScope);
        const indexInfo = inferExpr(expr.index, localScope);
        if (
          targetInfo.type !== "any" &&
          targetInfo.type !== "list" &&
          targetInfo.type !== "string" &&
          targetInfo.type !== "dict"
        ) {
          pushError(
            expr.line,
            `Type error: cannot index into ${formatTypeLabel(targetInfo.type)}; expected listahan, teksto, or talaan`
          );
        }
        if (targetInfo.type === "dict") {
          if (indexInfo.type !== "any" && indexInfo.type !== "string") {
            pushError(
              expr.line,
              `Type error: dictionary key must be a ${formatTypeLabel("string")}, got ${formatTypeLabel(indexInfo.type)}`
            );
          }
          return { type: "any" };
        }
        if (indexInfo.type !== "any" && indexInfo.type !== "number") {
          pushError(
            expr.line,
            `Type error: index must be a ${formatTypeLabel("number")}, got ${formatTypeLabel(indexInfo.type)}`
          );
        }
        if (targetInfo.type === "string") return { type: "string" };
        return { type: targetInfo.elementType ?? "any" };
      }

      case "Member": {
        const targetInfo = inferExpr(expr.target, localScope);
        if (targetInfo.type !== "any" && targetInfo.type !== "dict") {
          pushError(
            expr.line,
            `Type error: cannot access '.${expr.prop}' on ${formatTypeLabel(targetInfo.type)}; expected ${formatTypeLabel("dict")}`
          );
          return { type: "any" };
        }
        return { type: targetInfo.propTypes?.[expr.prop] ?? "any" };
      }

      case "Unary": {
        const inner = inferExpr(expr.expr, localScope);
        if (expr.op === "-") {
          if (inner.type !== "any" && inner.type !== "number") {
            pushError(
              expr.line,
              `Type error: unary '-' requires ${formatTypeLabel("number")}, got ${formatTypeLabel(inner.type)}`
            );
          }
          return { type: "number" };
        }
        return { type: "boolean" };
      }

      case "Binary": {
        const left = inferExpr(expr.left, localScope);
        const right = inferExpr(expr.right, localScope);
        const op = expr.op;

        if (op === "+") {
          if (left.type === "string" || right.type === "string") {
            return { type: "string" };
          }
          if (left.type === "list" && right.type === "list") {
            return {
              type: "list",
              elementType:
                left.elementType && left.elementType === right.elementType
                  ? left.elementType
                  : "any",
            };
          }
          if (
            (left.type === "list" && right.type !== "any") ||
            (right.type === "list" && left.type !== "any")
          ) {
            pushError(
              expr.line,
              `Type error: cannot use '+' between ${formatTypeLabel(left.type)} and ${formatTypeLabel(right.type)}`
            );
            return { type: "any" };
          }
          if (
            (left.type === "dict" && right.type !== "any") ||
            (right.type === "dict" && left.type !== "any")
          ) {
            pushError(
              expr.line,
              `Type error: cannot use '+' between ${formatTypeLabel(left.type)} and ${formatTypeLabel(right.type)}`
            );
            return { type: "any" };
          }
          if (
            (left.type === "boolean" && right.type !== "any") ||
            (right.type === "boolean" && left.type !== "any")
          ) {
            pushError(
              expr.line,
              `Type error: cannot use '+' between ${formatTypeLabel(left.type)} and ${formatTypeLabel(right.type)}`
            );
            return { type: "any" };
          }
          if (left.type === "number" && right.type === "number") {
            return { type: "number" };
          }
          return { type: "any" };
        }

        if (op === "-" || op === "*" || op === "/" || op === "%" || op === "**") {
          if (left.type !== "any" && left.type !== "number") {
            pushError(
              expr.line,
              `Type error: operator '${op}' requires ${formatTypeLabel("number")}, got ${formatTypeLabel(left.type)}`
            );
          }
          if (right.type !== "any" && right.type !== "number") {
            pushError(
              expr.line,
              `Type error: operator '${op}' requires ${formatTypeLabel("number")}, got ${formatTypeLabel(right.type)}`
            );
          }
          return { type: "number" };
        }

        if (op === "<" || op === "<=" || op === ">" || op === ">=") {
          if (left.type !== "any" && left.type !== "number") {
            pushError(
              expr.line,
              `Type error: comparison '${op}' requires ${formatTypeLabel("number")}, got ${formatTypeLabel(left.type)}`
            );
          }
          if (right.type !== "any" && right.type !== "number") {
            pushError(
              expr.line,
              `Type error: comparison '${op}' requires ${formatTypeLabel("number")}, got ${formatTypeLabel(right.type)}`
            );
          }
          return { type: "boolean" };
        }

        return { type: "boolean" };
      }

      case "Call": {
        const argInfos = expr.args.map((arg) => inferExpr(arg, localScope));

        if (expr.callee === "make_list") {
          let commonElem: DiwaType | undefined;
          let mixed = false;
          for (const elInfo of argInfos) {
            if (elInfo.type === "any") {
              mixed = true;
            } else if (commonElem === undefined) {
              commonElem = elInfo.type;
            } else if (commonElem !== elInfo.type) {
              mixed = true;
            }
          }
          return {
            type: "list",
            elementType: mixed ? "any" : (commonElem ?? "any"),
          };
        }

        if (expr.callee === "len" && argInfos.length >= 1) {
          const t = argInfos[0].type;
          if (t !== "any" && t !== "list" && t !== "string" && t !== "dict") {
            pushError(
              expr.line,
              `Mali sa 'bilang / haba': listahan, teksto, o talaan lang ang puwedeng bilangin (nakuha: ${formatTypeLabel(t)})`
            );
          }
          return { type: "number" };
        }

        if (expr.callee === "contains" && argInfos.length >= 1) {
          const t = argInfos[0].type;
          if (t !== "any" && t !== "list" && t !== "string" && t !== "dict") {
            pushError(
              expr.line,
              `Type error: 'laman / contains' expects listahan, teksto, or talaan, got ${formatTypeLabel(t)}`
            );
          }
          return { type: "boolean" };
        }

        if (expr.callee === "index_of" && argInfos.length >= 1) {
          const t = argInfos[0].type;
          if (t !== "any" && t !== "list" && t !== "string") {
            pushError(
              expr.line,
              `Type error: 'hanapin / index_of' expects listahan or teksto, got ${formatTypeLabel(t)}`
            );
          }
          return { type: "number" };
        }

        if (expr.callee === "split") {
          if (argInfos[0] && !isAssignable("string", argInfos[0].type)) {
            pushError(
              expr.line,
              `Type error in 'hati / split': argument 1 expected ${formatTypeLabel("string")}, got ${formatTypeLabel(argInfos[0].type)}`
            );
          }
          if (argInfos[1] && !isAssignable("string", argInfos[1].type)) {
            pushError(
              expr.line,
              `Type error in 'hati / split': argument 2 expected ${formatTypeLabel("string")}, got ${formatTypeLabel(argInfos[1].type)}`
            );
          }
          return { type: "list", elementType: "string" };
        }

        if (expr.callee === "sort") {
          if (argInfos[0] && !isAssignable("list", argInfos[0].type)) {
            pushError(
              expr.line,
              `Type error in 'ayusin / sort': argument 1 expected ${formatTypeLabel("list")}, got ${formatTypeLabel(argInfos[0].type)}`
            );
          }
          return {
            type: "list",
            elementType: argInfos[0]?.type === "list" ? (argInfos[0].elementType ?? "any") : "any",
          };
        }

        if (expr.callee === "reverse" && argInfos.length >= 1) {
          const t = argInfos[0].type;
          if (t !== "any" && t !== "list" && t !== "string") {
            pushError(
              expr.line,
              `Type error in 'baligtarin / reverse': expected listahan or teksto, got ${formatTypeLabel(t)}`
            );
          }
          return {
            type: t === "list" || t === "string" ? t : "any",
            elementType: t === "list" ? argInfos[0].elementType : undefined,
          };
        }

        if (expr.callee === "slice" && argInfos.length >= 1) {
          const t = argInfos[0].type;
          if (t !== "any" && t !== "list" && t !== "string") {
            pushError(
              expr.line,
              `Type error in 'hiwain / slice': expected listahan or teksto, got ${formatTypeLabel(t)}`
            );
          }
          for (let i = 1; i < argInfos.length; i++) {
            if (!isAssignable("number", argInfos[i].type)) {
              pushError(
                expr.line,
                `Type error in 'hiwain / slice': argument ${i + 1} expected ${formatTypeLabel("number")}, got ${formatTypeLabel(argInfos[i].type)}`
              );
            }
          }
          return {
            type: t === "list" || t === "string" ? t : "any",
            elementType: t === "list" ? argInfos[0].elementType : undefined,
          };
        }

        if (expr.callee === "pick_random" && argInfos.length >= 1) {
          const t = argInfos[0].type;
          if (t === "string" || t === "dict") return { type: "string" };
          if (t === "list") return { type: argInfos[0].elementType ?? "any" };
          return { type: "any" };
        }

        if (expr.callee === "web_title") {
          if (expr.args.length === 0) {
            pushError(expr.line, 'Mali: lagyan ng teksto ang \'pamagat\' (hal. pamagat "Aking Website").');
            return { type: "number" };
          }
          const t = argInfos[0].type;
          if (t === "list" || t === "dict" || t === "boolean") {
            pushError(expr.line, 'Mali: teksto dapat ang ilagay sa \'pamagat\' (hal. pamagat "Aking Website").');
          } else if (expr.args[0].kind === "Literal" && typeof expr.args[0].value === "string" && expr.args[0].value.trim().length === 0) {
            pushError(expr.line, "Mali: walang laman ang teksto ng 'pamagat'.");
          }
          return { type: "number" };
        }

        if (expr.callee === "web_paragraph") {
          if (expr.args.length === 0) {
            pushError(expr.line, 'Mali: lagyan ng teksto ang \'talata\' (hal. talata "Maligayang pagdating!").');
            return { type: "number" };
          }
          const t = argInfos[0].type;
          if (t === "list" || t === "dict") {
            pushError(expr.line, 'Mali: teksto o numero ang ilagay sa \'talata\' (hal. talata "Kumusta!").');
          }
          return { type: "number" };
        }

        if (expr.callee === "web_image") {
          if (expr.args.length === 0) {
            pushError(expr.line, 'Mali: lagyan ng link o pangalan ng file ang \'larawan\' (hal. larawan "larawan.png").');
            return { type: "number" };
          }
          if (!isAssignable("string", argInfos[0].type)) {
            pushError(expr.line, 'Mali: teksto dapat ang link o file ng \'larawan\' (hal. larawan "larawan.png").');
          } else if (expr.args[0].kind === "Literal" && typeof expr.args[0].value === "string") {
            const rawSrc = expr.args[0].value.trim();
            if (!rawSrc) {
              pushError(expr.line, "Mali: walang laman ang link o file ng 'larawan'.");
            } else if (/^(javascript|vbscript):/i.test(rawSrc) || (/^data:/i.test(rawSrc) && !/^data:image\//i.test(rawSrc))) {
              pushError(expr.line, "Mali: bawal ang ganyang link sa 'larawan'. Gumamit ng file path, https://, o data:image/.");
            }
          }
          if (argInfos[1] && !isAssignable("string", argInfos[1].type)) {
            pushError(expr.line, "Mali: teksto dapat ang deskripsyon (alt) ng 'larawan'.");
          }
          return { type: "number" };
        }

        if (expr.callee === "print_color") {
          if (expr.args.length === 0) {
            pushError(expr.line, 'Mali: lagyan ng kulay ang \'kulay\' (hal. kulay "green" o kulay "berde").');
            return { type: "number" };
          }
          if (!isAssignable("string", argInfos[0].type)) {
            pushError(expr.line, 'Mali: teksto ng kulay ang ilagay sa \'kulay\' (hal. kulay "green" o kulay "white").');
            return { type: "number" };
          }
          return { type: "number" };
        }

        if (expr.callee === "physics_step") {
          if (argInfos[0] && !isAssignable("dict", argInfos[0].type)) {
            pushError(
              expr.line,
              `Type error in 'physics_step': argument 1 expected ${formatTypeLabel("dict")}, got ${formatTypeLabel(argInfos[0].type)}`
            );
          }
          if (argInfos.length >= 2) {
            const t1 = argInfos[1].type;
            if (t1 !== "any" && t1 !== "number" && t1 !== "dict") {
              pushError(
                expr.line,
                `Type error in 'physics_step': argument 2 expected numero or talaan, got ${formatTypeLabel(t1)}`
              );
            }
            if (t1 === "number" && argInfos.length >= 3) {
              const t2 = argInfos[2].type;
              if (t2 !== "any" && t2 !== "number" && t2 !== "dict") {
                pushError(
                  expr.line,
                  `Type error in 'physics_step': argument 3 expected numero or talaan, got ${formatTypeLabel(t2)}`
                );
              }
            }
          }
          return {
            type: "dict",
            propTypes: {
              x: "number",
              y: "number",
              vx: "number",
              vy: "number",
              w: "number",
              h: "number",
              grounded: "boolean",
            },
          };
        }

        const builtin = BUILTIN_SIGNATURES[expr.callee];
        if (builtin) {
          for (let i = 0; i < Math.min(argInfos.length, builtin.params.length); i++) {
            const expected = builtin.params[i];
            const actual = argInfos[i].type;
            if (!isAssignable(expected, actual)) {
              pushError(
                expr.line,
                `Type error in '${expr.callee}': argument ${i + 1} expected ${formatTypeLabel(expected)}, got ${formatTypeLabel(actual)}`
              );
            }
          }
          return {
            type: builtin.returnType,
            elementType: expr.callee === "keys" ? "string" : expr.callee === "range" ? "number" : undefined,
            propTypes:
              expr.callee === "pointer_state"
                ? {
                    x: "number",
                    y: "number",
                    down: "boolean",
                    dragging: "boolean",
                    start_x: "number",
                    start_y: "number",
                    dx: "number",
                    dy: "number",
                    clicked: "boolean",
                    just_released: "boolean",
                    inside: "boolean",
                    wheel: "number",
                  }
                : expr.callee === "physics_step"
                  ? {
                      x: "number",
                      y: "number",
                      vx: "number",
                      vy: "number",
                      w: "number",
                      h: "number",
                      grounded: "boolean",
                    }
                  : undefined,
          };
        }

        const userFn = userFunctions.get(expr.callee);
        if (userFn) {
          if (userFn.paramTypes) {
            for (let i = 0; i < Math.min(argInfos.length, userFn.params.length); i++) {
              const expected = userFn.paramTypes[i];
              const actual = argInfos[i].type;
              if (expected && !isAssignable(expected, actual)) {
                pushError(
                  expr.line,
                  `Type error in call to '${expr.callee}': parameter '${userFn.params[i]}' expected ${formatTypeLabel(expected)}, got ${formatTypeLabel(actual)}`
                );
              }
            }
          }
          return { type: userFn.returnType ?? "any" };
        }

        const fnVar = lookupVar(expr.callee, localScope);
        if (fnVar && fnVar.type === "any") {
          return { type: "any" };
        }

        pushError(
          expr.line,
          `Mali: hindi mahanap ang function na '${expr.callee}' (siguraduhing may 'gawa ${expr.callee}').`
        );
        return { type: "any" };
      }

      case "NewStruct": {
        const st = structDefs.get(expr.structName);
        if (!st) {
          pushError(
            expr.line,
            `Mali: hindi mahanap ang anyo na '${expr.structName}' (siguraduhing may 'anyo ${expr.structName}').`
          );
          return { type: "dict" };
        }
        const propTypes: Record<string, DiwaType> = {};
        for (let i = 0; i < st.fields.length; i++) {
          const f = st.fields[i];
          let resolvedType: DiwaType = f.type ?? "any";
          if (i < expr.args.length) {
            const argInfo = inferExpr(expr.args[i], localScope);
            if (f.type && !isAssignable(f.type, argInfo.type)) {
              pushError(
                expr.line,
                `Type error in 'bagong ${expr.structName}': field '${f.name}' expected ${formatTypeLabel(f.type)}, got ${formatTypeLabel(argInfo.type)}`
              );
            }
            if (!f.type) resolvedType = argInfo.type;
          } else if (f.defaultExpr) {
            const defInfo = inferExpr(f.defaultExpr, localScope);
            if (!f.type) resolvedType = defInfo.type;
          }
          propTypes[f.name] = resolvedType;
        }
        return { type: "dict", propTypes };
      }
    }
    } finally {
      currentFile = prevFile;
    }
  };

  const checkBlock = (stmts: Stmt[], localScope?: Map<string, TypeEntry>, expectedReturn?: DiwaType) => {
    const activeScope = localScope ?? globalScope;

    for (const stmt of stmts) {
      const prevStmtFile = currentFile;
      currentFile = stmt.file ?? prevStmtFile;
      try {
      switch (stmt.kind) {
        case "Macro":
        case "Import":
        case "Pass":
          break;

        case "Break":
          if (loopDepth === 0) {
            pushError(stmt.line, "Mali: ang 'huminto / hinto / break' ay puwede lang gamitin sa loob ng loop");
          }
          break;

        case "BreakAll":
          if (loopDepth === 0) {
            pushError(stmt.line, "Mali: ang 'hinto_lahat' ay puwede lang gamitin sa loob ng loop");
          }
          break;

        case "Continue":
          if (loopDepth === 0) {
            pushError(stmt.line, "Mali: ang 'tuloy / continue' ay puwede lang gamitin sa loob ng loop");
          }
          break;

        case "ExprStmt":
          inferExpr(stmt.expr, localScope);
          break;

        case "VarDecl": {
          const initInfo = inferExpr(stmt.init, localScope);
          if (stmt.typeAnnotation) {
            if (!isAssignable(stmt.typeAnnotation, initInfo.type)) {
              pushError(
                stmt.line,
                `Type error for '${stmt.name}': expected ${formatTypeLabel(stmt.typeAnnotation)}, got ${formatTypeLabel(initInfo.type)}`
              );
            }
            activeScope.set(stmt.name, {
              type: stmt.typeAnnotation,
              strict: true,
              elementType: stmt.typeAnnotation === "list" ? initInfo.elementType : undefined,
              propTypes: stmt.typeAnnotation === "dict" ? initInfo.propTypes : undefined,
            });
          } else {
            activeScope.set(stmt.name, {
              type: initInfo.type,
              strict: false,
              elementType: initInfo.elementType,
              propTypes: initInfo.propTypes,
            });
          }
          break;
        }

        case "Assign": {
          const valInfo = inferExpr(stmt.value, localScope);
          const existingLocal = localScope?.get(stmt.name);
          const existingGlobal = globalScope.get(stmt.name);
          const existing = existingLocal ?? existingGlobal;

          if (existing) {
            if (existing.strict) {
              if (!isAssignable(existing.type, valInfo.type)) {
                pushError(
                  stmt.line,
                  `Type error assigning to '${stmt.name}': expected ${formatTypeLabel(existing.type)}, got ${formatTypeLabel(valInfo.type)}`
                );
              }
            } else {
              if (existing.type !== valInfo.type) {
                existing.type = "any";
              }
              existing.elementType = valInfo.elementType;
              existing.propTypes = valInfo.propTypes;
            }
          } else {
            activeScope.set(stmt.name, {
              type: valInfo.type,
              strict: false,
              elementType: valInfo.elementType,
              propTypes: valInfo.propTypes,
            });
          }
          break;
        }

        case "IndexAssign": {
          const targetInfo = inferExpr(stmt.target, localScope);
          const indexInfo = inferExpr(stmt.index, localScope);
          inferExpr(stmt.value, localScope);
          if (targetInfo.type !== "any" && targetInfo.type !== "list" && targetInfo.type !== "dict") {
            pushError(
              stmt.line,
              `Type error: index assignment requires a ${formatTypeLabel("list")} or ${formatTypeLabel("dict")}, got ${formatTypeLabel(targetInfo.type)}`
            );
          }
          if (targetInfo.type === "dict") {
            if (indexInfo.type !== "any" && indexInfo.type !== "string") {
              pushError(
                stmt.line,
                `Type error: dictionary key must be a ${formatTypeLabel("string")}, got ${formatTypeLabel(indexInfo.type)}`
              );
            }
          } else if (indexInfo.type !== "any" && indexInfo.type !== "number") {
            pushError(
              stmt.line,
              `Type error: list index must be a ${formatTypeLabel("number")}, got ${formatTypeLabel(indexInfo.type)}`
            );
          }
          break;
        }

        case "MemberAssign": {
          const targetInfo = inferExpr(stmt.target, localScope);
          const valInfo = inferExpr(stmt.value, localScope);
          if (targetInfo.type !== "any" && targetInfo.type !== "dict") {
            pushError(
              stmt.line,
              `Type error: cannot assign '.${stmt.prop}' on ${formatTypeLabel(targetInfo.type)}; expected ${formatTypeLabel("dict")}`
            );
          } else if (stmt.target.kind === "Ident") {
            const entry = lookupVar(stmt.target.name, localScope);
            if (entry) {
              entry.propTypes = { ...(entry.propTypes ?? {}), [stmt.prop]: valInfo.type };
            }
          }
          break;
        }

        case "If":
          inferExpr(stmt.cond, localScope);
          checkBlock(stmt.thenBlock, localScope, expectedReturn);
          if (stmt.elseBlock.length > 0) {
            checkBlock(stmt.elseBlock, localScope, expectedReturn);
          }
          break;

        case "Match":
          inferExpr(stmt.expr, localScope);
          for (const c of stmt.cases) {
            for (const pat of c.patterns) {
              inferExpr(pat, localScope);
            }
            checkBlock(c.body, localScope, expectedReturn);
          }
          if (stmt.defaultBlock.length > 0) {
            checkBlock(stmt.defaultBlock, localScope, expectedReturn);
          }
          break;

        case "TryCatch":
          checkBlock(stmt.tryBlock, localScope, expectedReturn);
          if (stmt.errorVar) {
            activeScope.set(stmt.errorVar, {
              type: "string",
              strict: false,
            });
          }
          checkBlock(stmt.catchBlock, localScope, expectedReturn);
          break;

        case "Throw":
          inferExpr(stmt.value, localScope);
          break;

        case "While":
          inferExpr(stmt.cond, localScope);
          loopDepth++;
          checkBlock(stmt.body, localScope, expectedReturn);
          loopDepth--;
          break;

        case "Repeat": {
          const countInfo = inferExpr(stmt.count, localScope);
          if (countInfo.type !== "any" && countInfo.type !== "number") {
            pushError(
              stmt.line,
              `Type error: repeat count must be a ${formatTypeLabel("number")}, got ${formatTypeLabel(countInfo.type)}`
            );
          }
          loopDepth++;
          checkBlock(stmt.body, localScope, expectedReturn);
          loopDepth--;
          break;
        }

        case "ForEach": {
          const iterInfo = inferExpr(stmt.iterable, localScope);
          if (
            iterInfo.type !== "any" &&
            iterInfo.type !== "list" &&
            iterInfo.type !== "string" &&
            iterInfo.type !== "dict"
          ) {
            pushError(
              stmt.line,
              `Type error: 'para_sa / for' expects listahan, teksto, or talaan, got ${formatTypeLabel(iterInfo.type)}`
            );
          }
          const elemType: DiwaType =
            iterInfo.type === "string" || iterInfo.type === "dict"
              ? "string"
              : (iterInfo.elementType ?? "any");

          if (stmt.varType && !isAssignable(stmt.varType, elemType)) {
            pushError(
              stmt.line,
              `Type error in 'para_sa' loop variable '${stmt.varName}': expected ${formatTypeLabel(stmt.varType)}, got ${formatTypeLabel(elemType)}`
            );
          }

          activeScope.set(stmt.varName, {
            type: stmt.varType ?? elemType,
            strict: Boolean(stmt.varType),
          });
          loopDepth++;
          checkBlock(stmt.body, localScope, expectedReturn);
          loopDepth--;
          break;
        }

        case "ForRange": {
          const startInfo = inferExpr(stmt.start, localScope);
          const endInfo = inferExpr(stmt.end, localScope);
          if (startInfo.type !== "any" && startInfo.type !== "number") {
            pushError(
              stmt.line,
              `Type error in 'para_sa ... mula': start must be ${formatTypeLabel("number")}, got ${formatTypeLabel(startInfo.type)}`
            );
          }
          if (endInfo.type !== "any" && endInfo.type !== "number") {
            pushError(
              stmt.line,
              `Type error in 'para_sa ... hanggang': end must be ${formatTypeLabel("number")}, got ${formatTypeLabel(endInfo.type)}`
            );
          }
          if (stmt.step) {
            const stepInfo = inferExpr(stmt.step, localScope);
            if (stepInfo.type !== "any" && stepInfo.type !== "number") {
              pushError(
                stmt.line,
                `Type error in 'para_sa ... hakbang': step must be ${formatTypeLabel("number")}, got ${formatTypeLabel(stepInfo.type)}`
              );
            }
          }
          if (stmt.varType && !isAssignable(stmt.varType, "number")) {
            pushError(
              stmt.line,
              `Type error in range loop variable '${stmt.varName}': expected ${formatTypeLabel(stmt.varType)}, got ${formatTypeLabel("number")}`
            );
          }
          activeScope.set(stmt.varName, {
            type: stmt.varType ?? "number",
            strict: Boolean(stmt.varType),
          });
          loopDepth++;
          checkBlock(stmt.body, localScope, expectedReturn);
          loopDepth--;
          break;
        }

        case "Button": {
          const labelInfo = inferExpr(stmt.label, localScope);
          if (labelInfo.type === "list" || labelInfo.type === "dict" || labelInfo.type === "boolean") {
            pushError(stmt.line, 'Mali: teksto dapat ang nakasulat sa \'pindutan\' (hal. pindutan "Heal").');
          } else if (
            stmt.label.kind === "Literal" &&
            typeof stmt.label.value === "string" &&
            stmt.label.value.trim().length === 0
          ) {
            pushError(stmt.line, "Mali: huwag iwang walang laman ang pangalan ng 'pindutan'.");
          }
          if (stmt.id) {
            const idInfo = inferExpr(stmt.id, localScope);
            if (!isAssignable("string", idInfo.type)) {
              pushError(stmt.line, "Mali: teksto dapat ang id ng 'pindutan'.");
            }
          }
          if (stmt.args) {
            inferExpr(stmt.args, localScope);
          }
          if (stmt.disabled) {
            const disInfo = inferExpr(stmt.disabled, localScope);
            if (!isAssignable("boolean", disInfo.type)) {
              pushError(stmt.line, "Mali: totoo_ba (boolean) dapat ang disabled estado ng 'pindutan'.");
            }
          }
          if (
            stmt.handlerRef &&
            !userFunctions.has(stmt.handlerRef) &&
            !BUILTIN_SIGNATURES[stmt.handlerRef] &&
            !lookupVar(stmt.handlerRef, localScope)
          ) {
            pushError(stmt.line, `Mali: hindi mahanap ang function na '${stmt.handlerRef}' para sa 'pindutan'.`);
          }
          if (stmt.body.length > 0) {
            const btnScope = new Map<string, TypeEntry>(localScope ?? []);
            const prevDepth = loopDepth;
            loopDepth = 0;
            checkBlock(stmt.body, btnScope);
            loopDepth = prevDepth;
          }
          break;
        }

        case "FnDecl": {
          activeScope.set(stmt.fn.name, { type: "any", strict: false });
          const prevFnFile = currentFile;
          currentFile = stmt.fn.file ?? prevStmtFile;
          try {
            const closureScope = new Map<string, TypeEntry>(localScope ?? []);
            closureScope.set(stmt.fn.name, { type: "any", strict: false });
            for (let i = 0; i < stmt.fn.params.length; i++) {
              const pType = stmt.fn.paramTypes?.[i];
              closureScope.set(stmt.fn.params[i], {
                type: pType ?? "any",
                strict: Boolean(pType),
              });
            }
            const prevDepth = loopDepth;
            loopDepth = 0;
            checkBlock(stmt.fn.body, closureScope, stmt.fn.returnType);
            loopDepth = prevDepth;
          } finally {
            currentFile = prevFnFile;
          }
          break;
        }

        case "Return": {
          if (stmt.value) {
            const retInfo = inferExpr(stmt.value, localScope);
            if (expectedReturn && !isAssignable(expectedReturn, retInfo.type)) {
              pushError(
                stmt.line,
                `Type error in return value: expected ${formatTypeLabel(expectedReturn)}, got ${formatTypeLabel(retInfo.type)}`
              );
            }
          } else if (expectedReturn) {
            pushError(
              stmt.line,
              `Type error: missing return value; function expects ${formatTypeLabel(expectedReturn)}`
            );
          }
          break;
        }
      }
      } finally {
        currentFile = prevStmtFile;
      }
    }
  };

  checkBlock(ast.globals);

  for (const fn of ast.functions) {
    const prevFnFile = currentFile;
    currentFile = fn.file;
    try {
      const fnScope = new Map<string, TypeEntry>();
      for (let i = 0; i < fn.params.length; i++) {
        const pType = fn.paramTypes?.[i];
        fnScope.set(fn.params[i], {
          type: pType ?? "any",
          strict: Boolean(pType),
        });
      }
      const prevDepth = loopDepth;
      loopDepth = 0;
      checkBlock(fn.body, fnScope, fn.returnType);
      loopDepth = prevDepth;
    } finally {
      currentFile = prevFnFile;
    }
  }

  for (const tst of ast.tests ?? []) {
    const prevTestFile = currentFile;
    currentFile = tst.file;
    try {
      const testScope = new Map<string, TypeEntry>();
      const prevDepth = loopDepth;
      loopDepth = 0;
      checkBlock(tst.body, testScope);
      loopDepth = prevDepth;
    } finally {
      currentFile = prevTestFile;
    }
  }

  return errors;
}

export function collectDiwaWarnings(ast: ProgramAST): CompileError[] {
  const warnings: CompileError[] = [];

  const visitStmts = (stmts: Stmt[]) => {
    for (const stmt of stmts) {
      if (stmt.kind === "ExprStmt" && stmt.expr.kind === "Call" && stmt.expr.callee === "physics_step") {
        warnings.push({
          line: stmt.line,
          column: 1,
          ...(stmt.file ? { file: stmt.file } : {}),
          message:
            "Babala: hindi naka-save ang resulta ng 'pisika_galaw'. Hindi nito binabago ang orihinal na bagay—gamitin ang 'b = pisika_galaw(b, ...)'.",
        });
      } else if (stmt.kind === "If") {
        visitStmts(stmt.thenBlock);
        visitStmts(stmt.elseBlock);
      } else if (stmt.kind === "Match") {
        for (const c of stmt.cases) visitStmts(c.body);
        visitStmts(stmt.defaultBlock);
      } else if (stmt.kind === "TryCatch") {
        visitStmts(stmt.tryBlock);
        visitStmts(stmt.catchBlock);
      } else if (stmt.kind === "FnDecl") {
        visitStmts(stmt.fn.body);
      } else if (
        stmt.kind === "While" ||
        stmt.kind === "Repeat" ||
        stmt.kind === "ForEach" ||
        stmt.kind === "ForRange" ||
        stmt.kind === "Button"
      ) {
        visitStmts(stmt.body);
      }
    }
  };

  visitStmts(ast.globals);
  for (const fn of ast.functions) {
    visitStmts(fn.body);
  }
  for (const tst of ast.tests ?? []) {
    visitStmts(tst.body);
  }
  return warnings;
}

