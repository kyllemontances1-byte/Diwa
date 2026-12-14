import type {
  CompileError,
  DiwaType,
  Expr,
  FnDecl,
  ProgramAST,
  Stmt,
  StructDecl,
  StructFieldDecl,
  TestDecl,
  Token,
  TokenType,
} from "./types";

const BUILTIN_ARITY: Record<string, number> = {
  print: 1,
  print_color: 2,
  web_title: 1,
  web_paragraph: 1,
  web_image: 2,
  clear_screen: 0,
  wait: 1,
  play_sound: 2,
  sin: 1,
  cos: 1,
  abs: 1,
  sqrt: 1,
  floor: 1,
  round: 1,
  min: 2,
  max: 2,
  rand: 2,
  len: 1,
  push: 2,
  pop: 1,
  pick_random: 1,
  remove_at: 2,
  delete_key: 2,
  contains: 2,
  split: 2,
  join: 2,
  slice: 3,
  repeat_text: 2,
  progress_bar: 3,
  upper: 1,
  lower: 1,
  trim: 1,
  replace: 3,
  sort: 1,
  reverse: 1,
  keys: 1,
  make_dict: 0,
  input: 1,
  get_key: 0,
  clamp: 3,
  to_number: 1,
  to_text: 1,
  type_of: 1,
  rand_int: 2,
  save_data: 2,
  load_data: 1,
  has_save: 1,
  delete_save: 1,
  export_save: 2,
  import_save: 0,
  to_json: 1,
  from_json: 1,
  time_now: 0,
  date_now: 0,
  timestamp_ms: 0,
  start_timer: 0,
  elapsed_ms: 0,
  make_list: 0,
  read: 1,
  write: 2,
  open_file: 2,
  run_linux: 1,
  goto_target: 1,
  run_fn: 2,
  help: 1,
  list_wifi: 0,
  connect_wifi: 2,
  fetch_online: 2,
  unzip: 2,
  open_web: 1,
  add_menu_item: 2,
  remove_menu_item: 1,
  version_check: 1,
  protect: 3,
  assert: 2,
  pow: 2,
  ceil: 1,
  tan: 1,
  log: 2,
  index_of: 2,
  starts_with: 2,
  ends_with: 2,
  range: 3,
  canvas_create: 3,
  canvas_clear: 1,
  draw_rect: 6,
  draw_circle: 5,
  draw_line: 6,
  draw_text: 5,
  collide_rect: 8,
  collide_circle: 6,
  physics_step: 5,
  lerp: 3,
  distance: 4,
  draw_sprite: 8,
  animate_loop: 2,
  stop_animate: 0,
  play_music: 3,
  stop_music: 0,
  pointer_state: 0,
  mouse_x: 0,
  mouse_y: 0,
  is_pointer_down: 0,
  is_key_down: 1,
  key_pressed: 1,
  notify: 4,
  draw_chart: 5,
  ui_label: 3,
  set_text: 2,
  set_button: 3,
};

const VOID_COMMANDS = new Set([
  "print",
  "print_color",
  "web_title",
  "web_paragraph",
  "web_image",
  "ui_label",
  "set_text",
  "set_button",
  "wait",
  "play_sound",
  "save_data",
  "export_save",
  "assert",
  "canvas_create",
  "canvas_clear",
  "draw_rect",
  "draw_circle",
  "draw_line",
  "draw_text",
  "draw_sprite",
  "animate_loop",
  "stop_animate",
  "play_music",
  "stop_music",
  "notify",
  "draw_chart",
]);

export interface ParseExternalSymbols {
  functionArities?: ReadonlyMap<string, number>;
  structArities?: ReadonlyMap<string, number>;
  dictVars?: ReadonlySet<string>;
}

export function parseDiwa(
  tokens: Token[],
  external?: ParseExternalSymbols
): { ast: ProgramAST | null; errors: CompileError[] } {
  let pos = 0;
  let inFnDepth = 0;
  let parenArgDepth = 0;
  const errors: CompileError[] = [];

  const isIdentToken = (t: Token | undefined): boolean =>
    t !== undefined && (t.type === "IDENT" || t.type === "CONTINUE");

  const isVarNameToken = (t: Token | undefined): boolean =>
    t !== undefined &&
    (t.type === "IDENT" ||
      t.type === "CONTINUE" ||
      t.type === "TYPE_HINT" ||
      t.type === "TEST" ||
      t.type === "FROM" ||
      t.type === "TO" ||
      t.type === "STEP");

  const varIdentName = (t: Token): string => t.rawValue ?? t.value;
  const rawWord = (t: Token | undefined): string =>
    t ? (t.rawValue ?? t.value).toLowerCase() : "";

  const isKungToken = (t: Token | undefined): boolean =>
    t !== undefined && t.type === "IF" && (rawWord(t) === "kung" || rawWord(t) === "kapag");

  const isHindiToken = (t: Token | undefined): boolean =>
    t !== undefined && t.type === "OP" && t.value === "!" && rawWord(t) === "hindi";

  const isOrToken = (t: Token | undefined): boolean =>
    t !== undefined && t.type === "OP" && t.value === "||" && rawWord(t) === "or";

  const isElseToken = (t: Token | undefined): boolean =>
    t !== undefined && t.type === "ELSE" && rawWord(t) === "else";

  const isIfKeywordToken = (t: Token | undefined): boolean =>
    t !== undefined && t.type === "IF" && rawWord(t) === "if";

  const isBlockHeadEnd = (t: Token | undefined): boolean =>
    t !== undefined &&
    (t.type === "NEWLINE" || t.type === "COLON" || t.type === "LBRACE" || t.type === "EOF");

  const declaredVars = new Set<string>(external?.dictVars ?? []);
  const declaredDictVars = new Set<string>(external?.dictVars ?? []);

  // Pre-scan declared top-level user function names and arities so parenthesis-less calls work anywhere
  const userFnArity = new Map<string, number>(external?.functionArities ?? []);
  const localFnArity = new Map<string, number>();
  const structFieldCount = new Map<string, number>(external?.structArities ?? []);

  for (let k = 0; k < tokens.length - 1; k++) {
    if (tokens[k].type === "FN" && tokens[k].lineIndent === 0) {
      let nameIdx = k + 1;
      const fnLine = tokens[k].line;
      if (
        tokens[nameIdx]?.type === "TYPE_HINT" &&
        isVarNameToken(tokens[nameIdx + 1]) &&
        tokens[nameIdx + 1]?.line === fnLine
      ) {
        nameIdx++;
      }
      if (isVarNameToken(tokens[nameIdx])) {
        const fnName = varIdentName(tokens[nameIdx]);
        const nameLine = tokens[nameIdx].line;
        let idx = nameIdx + 1;
        let arity = 0;
        if (tokens[idx]?.type === "LPAREN") {
          idx++;
          while (idx < tokens.length && tokens[idx].type !== "RPAREN" && tokens[idx].type !== "EOF") {
            if (tokens[idx].type === "COLON" && tokens[idx + 1]?.type === "TYPE_HINT") {
              idx += 2;
              continue;
            }
            if (
              tokens[idx].type === "TYPE_HINT" &&
              isVarNameToken(tokens[idx + 1]) &&
              tokens[idx + 1]?.line === tokens[idx].line
            ) {
              idx++;
            }
            if (isVarNameToken(tokens[idx])) arity++;
            idx++;
          }
        } else {
          while (
            idx < tokens.length &&
            tokens[idx].line === nameLine &&
            tokens[idx].type !== "ARROW" &&
            tokens[idx].type !== "LBRACE" &&
            tokens[idx].type !== "NEWLINE" &&
            tokens[idx].type !== "EOF"
          ) {
            if (tokens[idx].type === "COLON") {
              if (tokens[idx + 1]?.type === "TYPE_HINT") {
                idx += 2;
                continue;
              }
              break;
            }
            if (
              tokens[idx].type === "TYPE_HINT" &&
              isVarNameToken(tokens[idx + 1]) &&
              tokens[idx + 1]?.line === nameLine
            ) {
              idx++;
            }
            if (isVarNameToken(tokens[idx])) arity++;
            idx++;
          }
        }
        userFnArity.set(fnName, arity);
      }
    } else if (tokens[k].type === "STRUCT") {
      const structTok = tokens[k];
      const nameTok = tokens[k + 1];
      if (isVarNameToken(nameTok) && nameTok.line === structTok.line) {
        const sName = varIdentName(nameTok);
        let idx = k + 2;
        if (tokens[idx]?.type === "COLON") idx++;
        let count = 0;
        if (tokens[idx]?.line === structTok.line && tokens[idx]?.type !== "NEWLINE" && tokens[idx]?.type !== "EOF") {
          if (tokens[idx]?.type === "LPAREN") idx++;
          while (
            idx < tokens.length &&
            tokens[idx].line === structTok.line &&
            tokens[idx].type !== "NEWLINE" &&
            tokens[idx].type !== "RPAREN" &&
            tokens[idx].type !== "EOF"
          ) {
            if (
              tokens[idx].type === "TYPE_HINT" &&
              isVarNameToken(tokens[idx + 1]) &&
              tokens[idx + 1]?.line === structTok.line
            ) {
              idx++;
            }
            if (isVarNameToken(tokens[idx])) {
              count++;
              idx++;
              if (tokens[idx]?.type === "COLON" && tokens[idx + 1]?.type === "TYPE_HINT") idx += 2;
              if (tokens[idx]?.type === "ASSIGN") {
                idx++;
                while (
                  idx < tokens.length &&
                  tokens[idx].line === structTok.line &&
                  tokens[idx].type !== "COMMA" &&
                  tokens[idx].type !== "NEWLINE" &&
                  tokens[idx].type !== "RPAREN" &&
                  tokens[idx].type !== "EOF"
                ) {
                  idx++;
                }
              }
            } else {
              idx++;
            }
          }
        } else {
          while (idx < tokens.length && tokens[idx].type === "NEWLINE") idx++;
          let currentFieldLine = -1;
          while (
            idx < tokens.length &&
            tokens[idx].type !== "EOF" &&
            tokens[idx].lineIndent > structTok.lineIndent
          ) {
            if (tokens[idx].type !== "NEWLINE" && tokens[idx].line !== currentFieldLine) {
              currentFieldLine = tokens[idx].line;
              if (
                tokens[idx].type === "TYPE_HINT" &&
                isVarNameToken(tokens[idx + 1]) &&
                tokens[idx + 1]?.line === currentFieldLine
              ) {
                idx++;
              }
              if (isVarNameToken(tokens[idx])) count++;
            }
            idx++;
          }
        }
        structFieldCount.set(sName, count);
      }
    }
  }

  const isCallable = (name: string): boolean =>
    BUILTIN_ARITY[name] !== undefined || localFnArity.has(name) || userFnArity.has(name);
  const getArity = (name: string): number =>
    BUILTIN_ARITY[name] ?? localFnArity.get(name) ?? userFnArity.get(name) ?? 0;
  const isFnSymbolRef = (name: string): boolean =>
    localFnArity.has(name) || (userFnArity.has(name) && !declaredVars.has(name));

  const peek = (offset = 0): Token => tokens[pos + offset] ?? tokens[tokens.length - 1];
  const advance = (): Token => tokens[pos++] ?? tokens[tokens.length - 1];

  const isStmtTerminator = (t: Token): boolean =>
    t.type === "NEWLINE" || t.type === "EOF" || t.type === "RBRACE";

  const skipNewlines = () => {
    while (peek().type === "NEWLINE") advance();
  };

  const match = (type: TokenType, value?: string): boolean => {
    const t = peek();
    if (t.type !== type) return false;
    if (value !== undefined && t.value !== value) return false;
    pos++;
    return true;
  };

  const expect = (type: TokenType, msg: string): Token => {
    const t = peek();
    if (t.type === type) {
      return advance();
    }
    errors.push({ line: t.line, column: t.column, message: `${msg} (got '${t.value || t.type}')` });
    throw new Error("PARSE_SYNC");
  };

  const expectVarName = (msg: string): Token => {
    const t = peek();
    if (isVarNameToken(t)) {
      return advance();
    }
    errors.push({ line: t.line, column: t.column, message: `${msg} (got '${t.value || t.type}')` });
    throw new Error("PARSE_SYNC");
  };

  const canStartExprArg = (t: Token): boolean =>
    t.type === "NUMBER" ||
    t.type === "STRING" ||
    t.type === "BOOL" ||
    t.type === "NULL" ||
    t.type === "NEW" ||
    t.type === "CALL" ||
    isVarNameToken(t) ||
    t.type === "LPAREN" ||
    t.type === "LBRACKET" ||
    t.type === "LBRACE" ||
    (t.type === "OP" && (t.value === "-" || t.value === "!"));

  const canStartBuiltinArg = (
    callee: string,
    rawName: string,
    next: Token,
    sameLine: boolean
  ): boolean => {
    if (!sameLine) return false;
    if (next.type === "LBRACKET" && declaredVars.has(rawName)) return false;
    if (next.type === "OP" && next.value === "-" && (callee === "len" || declaredVars.has(rawName))) {
      return false;
    }
    return canStartExprArg(next);
  };

  // Check if `ident (` is actually a parenthesis-less call whose first arg starts with `(` (e.g. `(1 + 2) * 3` or interpolated string `"Puntos: {puntos}", 20, ...`)
  const isParenPartOfFirstArg = (
    lparenOffset: number,
    allowInfixOp: boolean,
    allowComma: boolean,
    allowSpaceArg = false
  ): boolean => {
    let idx = pos + lparenOffset;
    if (tokens[idx]?.type !== "LPAREN") return false;
    let depth = 0;
    let hasTopLevelComma = false;
    while (idx < tokens.length) {
      const tk = tokens[idx];
      if (tk.type === "LPAREN") depth++;
      else if (tk.type === "COMMA" && depth === 1) {
        hasTopLevelComma = true;
      } else if (tk.type === "RPAREN") {
        depth--;
        if (depth === 0) {
          const after = tokens[idx + 1];
          if (!after) return false;
          if (allowComma && !hasTopLevelComma && after.type === "COMMA") {
            return true;
          }
          if (allowInfixOp && after.type === "OP" && after.value !== "!") {
            return true;
          }
          if (
            allowSpaceArg &&
            !hasTopLevelComma &&
            after.line === tk.line &&
            after.type !== "OP" &&
            canStartExprArg(after)
          ) {
            return true;
          }
          return false;
        }
      } else if (tk.type === "EOF") {
        return false;
      }
      idx++;
    }
    return false;
  };

  const synchronize = () => {
    while (peek().type !== "EOF") {
      const t = peek().type;
      if (t === "NEWLINE") {
        advance();
        return;
      }
      if (t === "RBRACE") {
        advance();
        return;
      }
      advance();
    }
  };

  const parseProgram = (): ProgramAST => {
    const globals: Stmt[] = [];
    const functions: FnDecl[] = [];
    const structs: StructDecl[] = [];
    const tests: TestDecl[] = [];
    let sceneMode: "console" | "website" | undefined;

    skipNewlines();
    while (peek().type !== "EOF") {
      try {
        skipNewlines();
        const t = peek();
        if (t.type === "EOF") break;

        if (t.type === "SCENE") {
          advance();
          match("COLON");
          const dim = peek();
          const raw = dim.value.toUpperCase();
          if (
            ((dim.type === "IDENT" || dim.type === "STRING") &&
              (raw === "CONSOLE" || raw === "CLI" || raw === "TERMINAL" || raw === "SCRIPT" || raw === "TEKSTO")) ||
            (dim.type === "TYPE_HINT" && dim.value === "string")
          ) {
            sceneMode = "console";
            advance();
          } else if (
            (dim.type === "IDENT" || dim.type === "STRING") &&
            (raw === "WEBSITE" || raw === "WEB" || raw === "SITE" || raw === "PAHINA")
          ) {
            sceneMode = "website";
            advance();
          } else {
            errors.push({
              line: dim.line,
              column: dim.column,
              message: "Mali: ang suportadong eksena lang ay Console o Website (hal. eksena Console o eksena Website).",
            });
            if (dim.type === "IDENT" || dim.type === "STRING") advance();
          }
          skipNewlines();
          continue;
        }

        if (t.type === "STRUCT") {
          structs.push(parseStructDecl());
          skipNewlines();
          continue;
        }

        if (t.type === "FN") {
          functions.push(parseFnDecl());
          skipNewlines();
          continue;
        }

        if (t.type === "TEST" && peek(1).type !== "ASSIGN" && peek(1).type !== "COMPOUND_ASSIGN") {
          tests.push(parseTestDecl());
          skipNewlines();
          continue;
        }

        if (t.type === "MACRO") {
          globals.push(parseMacroDecl());
          skipNewlines();
          continue;
        }

        globals.push(parseStatement());
        skipNewlines();
      } catch {
        synchronize();
        skipNewlines();
      }
    }

    return {
      globals,
      functions,
      structs,
      ...(tests.length > 0 ? { tests } : {}),
      ...(sceneMode ? { sceneMode } : {}),
    };
  };

  const parseImportStmt = (): Stmt => {
    const impTok = advance(); // IMPORT
    const pathTok = peek();
    let path = "";
    if (pathTok.type === "STRING") {
      advance();
      path = pathTok.value;
    } else if (isVarNameToken(pathTok) && pathTok.line === impTok.line) {
      advance();
      path = varIdentName(pathTok);
      if (match("DOT") && isVarNameToken(peek()) && peek().line === impTok.line) {
        path += "." + varIdentName(advance());
      }
    } else {
      errors.push({
        line: pathTok.line,
        column: pathTok.column,
        message: 'Mali: inaasahan ang pangalan ng file pagkatapos ng \'gamitin\' (hal. gamitin "shop.diwa").',
      });
      throw new Error("PARSE_SYNC");
    }

    let alias: string | undefined;
    if (
      peek().line === impTok.line &&
      (rawWord(peek()) === "bilang" ||
        rawWord(peek()) === "as" ||
        rawWord(peek()) === "como" ||
        rawWord(peek()) === "sebagai")
    ) {
      advance();
      const aliasTok = expectVarName(
        'Mali: inaasahan ang pangalan ng alias pagkatapos ng \'bilang / as\' (hal. gamitin "math.diwa" bilang m).'
      );
      alias = varIdentName(aliasTok);
    }

    return { kind: "Import", path, ...(alias ? { alias } : {}), line: impTok.line };
  };

  const parseStructDecl = (): StructDecl => {
    const structTok = expect("STRUCT", "Expected struct/anyo keyword");
    const nameTok = expectVarName("Mali: inaasahan ang pangalan ng anyo (hal. anyo Bayani)");
    const structName = varIdentName(nameTok);
    const fields: StructFieldDecl[] = [];

    const parseSingleField = (allowInlineDefault: boolean): StructFieldDecl => {
      let fType: DiwaType | undefined;
      if (peek().type === "TYPE_HINT" && isVarNameToken(peek(1)) && peek(1).line === peek().line) {
        fType = advance().value as DiwaType;
      }
      const fTok = expectVarName("Mali: inaasahan ang pangalan ng field sa anyo");
      const fName = varIdentName(fTok);
      if (!fType && peek().type === "COLON" && peek(1).type === "TYPE_HINT") {
        advance();
        fType = advance().value as DiwaType;
      }
      let defaultExpr: Expr | undefined;
      if (match("ASSIGN")) {
        defaultExpr = allowInlineDefault ? parseUnary() : parseExpr();
      }
      return { name: fName, ...(fType ? { type: fType } : {}), ...(defaultExpr ? { defaultExpr } : {}) };
    };

    const hasColon = match("COLON");
    if (peek().line === structTok.line && !isStmtTerminator(peek())) {
      const hasParen = match("LPAREN");
      while (
        peek().line === structTok.line &&
        !isStmtTerminator(peek()) &&
        (!hasParen || peek().type !== "RPAREN")
      ) {
        fields.push(parseSingleField(true));
        if (!match("COMMA") && peek().type === "RPAREN") break;
      }
      if (hasParen) expect("RPAREN", "Expected ')' after struct fields");
    } else if (peek().type === "NEWLINE" || hasColon) {
      if (peek().type !== "NEWLINE") {
        const cur = peek();
        errors.push({
          line: cur.line,
          column: cur.column,
          message: "Mali: inaasahan ang bagong linya at naka-indent na mga field sa loob ng anyo.",
        });
        throw new Error("PARSE_SYNC");
      }
      skipNewlines();
      while (peek().type !== "EOF" && peek().type !== "RBRACE" && peek().lineIndent > structTok.lineIndent) {
        fields.push(parseSingleField(false));
        match("COMMA");
        skipNewlines();
      }
    }

    if (fields.length === 0) {
      errors.push({
        line: structTok.line,
        column: structTok.column,
        message: `Mali: ang 'anyo ${structName}' ay kailangan ng kahit isang field.`,
      });
      throw new Error("PARSE_SYNC");
    }

    structFieldCount.set(structName, fields.length);
    return { name: structName, fields, line: structTok.line };
  };

  const parseFnDecl = (): FnDecl => {
    const fnTok = expect("FN", "Expected function keyword");
    let returnType: DiwaType | undefined;
    if (peek().type === "TYPE_HINT" && isVarNameToken(peek(1)) && peek(1).line === fnTok.line) {
      returnType = advance().value as DiwaType;
    }
    const nameTok = expectVarName("Expected function name");
    const params: string[] = [];
    const paramTypes: (DiwaType | undefined)[] = [];

    const addedParams: string[] = [];
    const addedDictParams: string[] = [];

    const parseFnParam = () => {
      let pType: DiwaType | undefined;
      if (peek().type === "TYPE_HINT" && isVarNameToken(peek(1)) && peek(1).line === peek().line) {
        pType = advance().value as DiwaType;
      }
      const pTok = expectVarName("Expected parameter name");
      if (!pType && peek().type === "COLON" && peek(1).type === "TYPE_HINT") {
        advance();
        pType = advance().value as DiwaType;
      }
      const pName = varIdentName(pTok);
      if (!declaredVars.has(pName)) {
        declaredVars.add(pName);
        addedParams.push(pName);
      }
      if (pType === "dict" && !declaredDictVars.has(pName)) {
        declaredDictVars.add(pName);
        addedDictParams.push(pName);
      }
      params.push(pName);
      paramTypes.push(pType);
    };

    if (match("LPAREN")) {
      if (peek().type !== "RPAREN") {
        do {
          parseFnParam();
        } while (match("COMMA"));
      }
      expect("RPAREN", "Expected ')' after parameters");
    } else {
      while (isVarNameToken(peek()) && peek().line === nameTok.line) {
        parseFnParam();
        match("COMMA");
      }
    }

    if (match("ARROW")) {
      returnType = expect("TYPE_HINT", "Expected return type hint after '->'").value as DiwaType;
    }

    inFnDepth++;
    let body: Stmt[];
    try {
      body = parseBlock(fnTok.lineIndent);
    } finally {
      inFnDepth--;
      for (const p of addedParams) declaredVars.delete(p);
      for (const p of addedDictParams) declaredDictVars.delete(p);
    }
    const hasParamTypes = paramTypes.some((pt) => pt !== undefined);
    return {
      name: varIdentName(nameTok),
      params,
      ...(hasParamTypes ? { paramTypes } : {}),
      ...(returnType ? { returnType } : {}),
      body,
      line: fnTok.line,
    };
  };

  const parseTestDecl = (): TestDecl => {
    const testTok = expect("TEST", "Expected test keyword");
    let name = "";
    const next = peek();
    if (next.type === "STRING") {
      name = advance().value;
    } else if (isVarNameToken(next) && next.line === testTok.line) {
      name = varIdentName(advance());
    } else {
      errors.push({
        line: next.line || testTok.line,
        column: next.column || testTok.column,
        message: 'Mali: lagyan ng pangalan ang \'subok / test\' (hal. subok "Pagdaragdag").',
      });
      throw new Error("PARSE_SYNC");
    }
    const body = parseBlock(testTok.lineIndent);
    return { name, body, line: testTok.line };
  };

  const parseBlock = (headerIndent: number): Stmt[] => {
    const hasColon = match("COLON");

    // Optional legacy brace block support
    if (match("LBRACE")) {
      const stmts: Stmt[] = [];
      skipNewlines();
      while (peek().type !== "RBRACE" && peek().type !== "EOF") {
        const beforePos = pos;
        try {
          stmts.push(parseStatement());
        } catch {
          synchronize();
          if (pos === beforePos && peek().type !== "EOF") advance();
        }
        skipNewlines();
      }
      expect("RBRACE", "Expected '}' to close block");
      return stmts;
    }

    // Single-line block after ':' e.g. `kung pindot_kaliwa: px = px - 10`
    if (hasColon && !isStmtTerminator(peek())) {
      return [parseStatement()];
    }

    // Python-like indentation block (no braces!)
    if (peek().type !== "NEWLINE") {
      const t = peek();
      errors.push({
        line: t.line,
        column: t.column,
        message: "Expected a new line and indented block",
      });
      throw new Error("PARSE_SYNC");
    }

    skipNewlines();
    const stmts: Stmt[] = [];
    const blockFnEntries: [string, number | undefined][] = [];
    let sawIndentedStmt = false;
    try {
      while (
        peek().type !== "EOF" &&
        peek().type !== "RBRACE" &&
        peek().lineIndent > headerIndent
      ) {
        sawIndentedStmt = true;
        const beforePos = pos;
        try {
          const stmt = parseStatement();
          if (stmt.kind === "FnDecl") {
            blockFnEntries.push([stmt.fn.name, localFnArity.get(stmt.fn.name)]);
            localFnArity.set(stmt.fn.name, stmt.fn.params.length);
          }
          stmts.push(stmt);
        } catch {
          synchronize();
          if (pos === beforePos && peek().type !== "EOF") advance();
        }
        skipNewlines();
      }
    } finally {
      for (let i = blockFnEntries.length - 1; i >= 0; i--) {
        const [fName, prevArity] = blockFnEntries[i];
        if (prevArity === undefined) localFnArity.delete(fName);
        else localFnArity.set(fName, prevArity);
      }
    }

    if (!sawIndentedStmt) {
      const t = peek();
      errors.push({
        line: t.line,
        column: t.column,
        message: "Expected at least one indented statement inside block",
      });
      throw new Error("PARSE_SYNC");
    }

    return stmts;
  };

  const parseIfStmt = (): Stmt => {
    const t = advance(); // IF or ELIF
    const headerIndent = t.lineIndent;
    const cond = parseExpr();
    const thenBlock = parseBlock(headerIndent);
    let elseBlock: Stmt[] = [];

    skipNewlines();
    if (peek().type === "ELIF" && peek().lineIndent === headerIndent) {
      elseBlock = [parseIfStmt()];
    } else if (
      isKungToken(peek()) &&
      isHindiToken(peek(1)) &&
      peek().lineIndent === headerIndent
    ) {
      if (isKungToken(peek(2))) {
        advance(); // kung
        advance(); // hindi
        elseBlock = [parseIfStmt()];
      } else if (isBlockHeadEnd(peek(2))) {
        const kungTok = advance(); // kung
        advance(); // hindi
        elseBlock = parseBlock(kungTok.lineIndent);
      }
    } else if (
      isOrToken(peek()) &&
      isElseToken(peek(1)) &&
      peek().lineIndent === headerIndent
    ) {
      const orTok = advance(); // or
      advance(); // else
      if (isIfKeywordToken(peek())) {
        elseBlock = [parseIfStmt()];
      } else {
        elseBlock = parseBlock(orTok.lineIndent);
      }
    } else if (peek().type === "ELSE" && peek().lineIndent === headerIndent) {
      const elseTok = advance();
      if (peek().type === "IF") {
        elseBlock = [parseIfStmt()];
      } else {
        elseBlock = parseBlock(elseTok.lineIndent);
      }
    }

    return { kind: "If", cond, thenBlock, elseBlock, line: t.line };
  };

  const parseMatchStmt = (): Stmt => {
    const matchTok = advance(); // MATCH
    const expr = parseExpr();
    match("COLON");
    const hasBrace = match("LBRACE");

    if (!hasBrace) {
      if (peek().type !== "NEWLINE") {
        const cur = peek();
        errors.push({
          line: cur.line,
          column: cur.column,
          message: "Expected a new line and indented 'kaso / case' branches after 'piliin / match'",
        });
        throw new Error("PARSE_SYNC");
      }
      skipNewlines();
    } else {
      skipNewlines();
    }

    const cases: { patterns: Expr[]; body: Stmt[]; line: number }[] = [];
    let defaultBlock: Stmt[] = [];

    let sawArm = false;
    while (
      peek().type !== "EOF" &&
      peek().type !== "RBRACE" &&
      (hasBrace || peek().lineIndent > matchTok.lineIndent)
    ) {
      const armTok = peek();
      const beforePos = pos;
      try {
        if (armTok.type === "CASE") {
          sawArm = true;
          const caseTok = advance();
          const patterns: Expr[] = [parseExpr()];
          while (match("COMMA")) {
            patterns.push(parseExpr());
          }
          const body = parseBlock(caseTok.lineIndent);
          cases.push({ patterns, body, line: caseTok.line });
        } else if (
          armTok.type === "DEFAULT" ||
          armTok.type === "ELSE" ||
          (isKungToken(armTok) && isHindiToken(peek(1)) && isBlockHeadEnd(peek(2))) ||
          (isOrToken(armTok) && isElseToken(peek(1)) && isBlockHeadEnd(peek(2)))
        ) {
          sawArm = true;
          if (armTok.type === "DEFAULT" || armTok.type === "ELSE") {
            advance();
          } else {
            advance();
            advance();
          }
          defaultBlock = parseBlock(armTok.lineIndent);
        } else {
          errors.push({
            line: armTok.line,
            column: armTok.column,
            message: `Mali: inaasahan ang 'kaso / case' o 'iba_pa / default' sa loob ng 'piliin / match' (nakuha ang '${armTok.value || armTok.type}')`,
          });
          throw new Error("PARSE_SYNC");
        }
      } catch {
        synchronize();
        if (pos === beforePos && peek().type !== "EOF") advance();
      }
      skipNewlines();
    }

    if (hasBrace) {
      expect("RBRACE", "Expected '}' to close match block");
    }

    if (!sawArm) {
      errors.push({
        line: matchTok.line,
        column: matchTok.column,
        message: "Mali: ang 'piliin / match' ay kailangan ng kahit isang 'kaso / case' o 'iba_pa / default'.",
      });
      throw new Error("PARSE_SYNC");
    }

    return { kind: "Match", expr, cases, defaultBlock, line: matchTok.line };
  };

  const parseTryCatchStmt = (): Stmt => {
    const tryTok = advance(); // TRY
    const tryBlock = parseBlock(tryTok.lineIndent);
    skipNewlines();

    const next = peek();
    if (next.type !== "CATCH" || next.lineIndent !== tryTok.lineIndent) {
      errors.push({
        line: next.line || tryTok.line,
        column: next.column || tryTok.column,
        message: "Mali: ang 'subukan / try' ay kailangan ng kasunod na 'saluhin / catch'.",
      });
      throw new Error("PARSE_SYNC");
    }

    const catchTok = advance(); // CATCH
    let errorVar: string | undefined;
    if (peek().line === catchTok.line && match("LPAREN")) {
      const errTok = expectVarName("Expected error variable name inside 'saluhin(...)'");
      errorVar = varIdentName(errTok);
      declaredVars.add(errorVar);
      expect("RPAREN", "Expected ')' after error variable name");
    } else if (peek().line === catchTok.line && isVarNameToken(peek())) {
      const errTok = advance();
      errorVar = varIdentName(errTok);
      declaredVars.add(errorVar);
    }

    const catchBlock = parseBlock(catchTok.lineIndent);
    return {
      kind: "TryCatch",
      tryBlock,
      ...(errorVar ? { errorVar } : {}),
      catchBlock,
      line: tryTok.line,
    };
  };

  const parseMacroDecl = (): Stmt => {
    const tok = advance(); // MACRO
    const aliasTok = expect("IDENT", "Expected alias word after salita / alias");
    match("ASSIGN");
    const targetTok = expect("IDENT", "Expected target keyword or built-in after alias");
    return { kind: "Macro", alias: aliasTok.value, target: targetTok.value, line: tok.line };
  };

  const parseButtonStmt = (): Stmt => {
    const btnTok = advance(); // BUTTON
    if (isStmtTerminator(peek()) || peek().line !== btnTok.line || peek().type === "COLON") {
      errors.push({
        line: btnTok.line,
        column: btnTok.column,
        message: 'Mali: lagyan ng teksto ang \'pindutan\' (hal. pindutan "Heal").',
      });
      throw new Error("PARSE_SYNC");
    }

    const tryConsumeButtonHandlerRef = (insideParens: boolean): string | undefined => {
      const first = peek();
      if (first.type === "TYPE_HINT" || !isVarNameToken(first)) return undefined;
      const base = varIdentName(first);
      if (
        !declaredVars.has(base) &&
        peek(1).type === "DOT" &&
        isVarNameToken(peek(2)) &&
        peek(2).line === first.line
      ) {
        const qualified = `${base}.${varIdentName(peek(2))}`;
        const after = peek(3);
        const validDelim = insideParens
          ? after.type === "COMMA" || after.type === "RPAREN"
          : after.type === "COMMA" ||
            after.type === "NEWLINE" ||
            after.type === "EOF" ||
            after.type === "COLON" ||
            after.type === "ARROW" ||
            after.type === "RBRACE";
        if (userFnArity.has(qualified) && validDelim) {
          advance();
          advance();
          advance();
          return qualified;
        }
      }
      const hasMultiHandlerArgs = (startOffset: number): boolean => {
        // Handler form has: handler, args[, id[, disabled]] — either 2+ commas after handler or args starts with '['
        if (peek(startOffset).type !== "COMMA") return false;
        if (peek(startOffset + 1).type === "LBRACKET") return true;
        let depth = 0;
        let commas = 0;
        let idx = startOffset;
        while (idx < tokens.length) {
          const tok = peek(idx);
          if (tok.type === "EOF") break;
          if (!insideParens && depth === 0 && (tok.line !== first.line || tok.type === "ARROW" || tok.type === "COLON")) break;
          if (insideParens && depth === 0 && tok.type === "RPAREN") break;
          if (tok.type === "LPAREN" || tok.type === "LBRACKET" || tok.type === "LBRACE") depth++;
          else if (tok.type === "RPAREN" || tok.type === "RBRACKET" || tok.type === "RBRACE") depth = Math.max(0, depth - 1);
          else if (tok.type === "COMMA" && depth === 0) commas++;
          if (commas >= 2) return true;
          idx++;
        }
        return false;
      };

      const hasInlineBodyAfterCall = (startOffset: number): boolean => {
        let idx = startOffset;
        if (insideParens) {
          let depth = 1;
          while (idx < tokens.length) {
            const tok = peek(idx);
            if (tok.type === "EOF") return false;
            if (tok.type === "LPAREN") depth++;
            else if (tok.type === "RPAREN") {
              depth--;
              if (depth === 0) {
                idx++;
                break;
              }
            }
            idx++;
          }
        } else {
          while (idx < tokens.length && peek(idx).line === first.line && peek(idx).type !== "ARROW" && peek(idx).type !== "COLON") {
            idx++;
          }
        }
        const tail = peek(idx);
        if (tail.type === "ARROW" || tail.type === "COLON") return true;
        if (tail.type === "NEWLINE") {
          let k = idx + 1;
          while (peek(k).type === "NEWLINE") k++;
          return peek(k).lineIndent > btnTok.lineIndent;
        }
        return false;
      };

      const isKnownFn = localFnArity.has(base) || (!declaredVars.has(base) && userFnArity.has(base));
      if (isKnownFn || declaredVars.has(base)) {
        const after = peek(1);
        const validDelim = insideParens
          ? after.type === "COMMA" || after.type === "RPAREN"
          : after.type === "COMMA" ||
            after.type === "NEWLINE" ||
            after.type === "EOF" ||
            after.type === "COLON" ||
            after.type === "ARROW" ||
            after.type === "RBRACE";
        const isVarCallback =
          !isKnownFn &&
          declaredVars.has(base) &&
          (hasMultiHandlerArgs(1) || (!hasInlineBodyAfterCall(1) && (insideParens ? after.type === "RPAREN" : after.type !== "COMMA")));
        if ((isKnownFn || isVarCallback) && validDelim) {
          advance();
          return base;
        }
      }
      return undefined;
    };

    let label: Expr;
    let id: Expr | undefined;
    let handlerRef: string | undefined;
    let args: Expr | undefined;
    let disabled: Expr | undefined;

    if (peek().type === "LPAREN" && !isParenPartOfFirstArg(0, false, true, false)) {
      advance(); // '('
      label = parseArgExpr();
      if (match("COMMA")) {
        handlerRef = tryConsumeButtonHandlerRef(true);
        if (handlerRef) {
          if (match("COMMA")) args = parseArgExpr();
          if (match("COMMA")) id = parseArgExpr();
          if (match("COMMA")) disabled = parseArgExpr();
        } else {
          id = parseArgExpr();
          if (match("COMMA")) disabled = parseArgExpr();
        }
      }
      expect("RPAREN", "Expected ')' after pindutan arguments");
    } else {
      label = parseExpr();
      if (peek().line === btnTok.line && match("COMMA")) {
        handlerRef = tryConsumeButtonHandlerRef(false);
        if (handlerRef) {
          if (peek().line === btnTok.line && match("COMMA")) args = parseExpr();
          if (peek().line === btnTok.line && match("COMMA")) id = parseExpr();
          if (peek().line === btnTok.line && match("COMMA")) disabled = parseExpr();
        } else {
          id = parseExpr();
          if (peek().line === btnTok.line && match("COMMA")) disabled = parseExpr();
        }
      }
    }

    if (peek().type === "LBRACE") {
      const bTok = peek();
      errors.push({
        line: bTok.line,
        column: bTok.column,
        message: "Mali: walang '{ }' sa Diwa. Tanggalin ang '{' at i-indent lang ang mga utos sa ilalim ng 'pindutan'.",
      });
      throw new Error("PARSE_SYNC");
    }

    let body: Stmt[] = [];
    if (peek().line === btnTok.line && match("ARROW")) {
      if (isStmtTerminator(peek()) || peek().line !== btnTok.line) {
        const cur = peek();
        errors.push({
          line: cur.line || btnTok.line,
          column: cur.column || btnTok.column,
          message: 'Mali: maglagay ng utos pagkatapos ng \'->\' sa \'pindutan\' (hal. pindutan "Heal" -> heal(20)).',
        });
        throw new Error("PARSE_SYNC");
      }
      body = [parseStatement()];
    } else {
      const hasColon = match("COLON");
      if (hasColon && !isStmtTerminator(peek())) {
        body = [parseStatement()];
      } else if (peek().type === "NEWLINE") {
        let look = 0;
        while (peek(look).type === "NEWLINE") look++;
        const nextNonNl = peek(look);
        if (
          nextNonNl.type !== "EOF" &&
          nextNonNl.type !== "RBRACE" &&
          nextNonNl.lineIndent > btnTok.lineIndent
        ) {
          skipNewlines();
          while (
            peek().type !== "EOF" &&
            peek().type !== "RBRACE" &&
            peek().lineIndent > btnTok.lineIndent
          ) {
            const beforePos = pos;
            try {
              body.push(parseStatement());
            } catch {
              synchronize();
              if (pos === beforePos && peek().type !== "EOF") advance();
            }
            skipNewlines();
          }
        }
      } else if (hasColon && peek().type !== "EOF" && peek().type !== "RBRACE") {
        const cur = peek();
        errors.push({
          line: cur.line,
          column: cur.column,
          message: "Mali: maglagay ng bagong linya o utos pagkatapos ng ':' sa 'pindutan'.",
        });
        throw new Error("PARSE_SYNC");
      }
    }

    return {
      kind: "Button",
      label,
      ...(id ? { id } : {}),
      ...(handlerRef ? { handlerRef } : {}),
      ...(args ? { args } : {}),
      ...(disabled ? { disabled } : {}),
      body,
      line: btnTok.line,
    };
  };

  const parseStatement = (): Stmt => {
    const t = peek();

    if (t.type === "MACRO") {
      return parseMacroDecl();
    }

    if (t.type === "IMPORT") {
      return parseImportStmt();
    }

    if (t.type === "BUTTON") {
      return parseButtonStmt();
    }

    if (t.type === "FN") {
      const fn = parseFnDecl();
      return { kind: "FnDecl", fn, line: fn.line };
    }

    const defaultInitForType = (dt: DiwaType, line: number): Expr => {
      switch (dt) {
        case "dict":
          return { kind: "DictLit", entries: [], line };
        case "list":
          return { kind: "ArrayLit", elements: [], line };
        case "string":
          return { kind: "Literal", value: "", line };
        case "boolean":
          return { kind: "Literal", value: false, line };
        case "number":
        default:
          return { kind: "Literal", value: 0, line };
      }
    };

    const trackDictInit = (varName: string, typeAnnotation: DiwaType | undefined, init: Expr) => {
      if (
        typeAnnotation === "dict" ||
        init.kind === "DictLit" ||
        init.kind === "NewStruct" ||
        (init.kind === "Call" &&
          (init.callee === "make_dict" ||
            init.callee === "load_data" ||
            init.callee === "from_json" ||
            init.callee === "open_file" ||
            init.callee === "pointer_state" ||
            init.callee === "physics_step"))
      ) {
        declaredDictVars.add(varName);
      }
    };

    if (t.type === "VAR") {
      advance();
      let typeAnnotation: DiwaType | undefined;
      if (peek().type === "TYPE_HINT" && isVarNameToken(peek(1)) && peek(1).line === t.line) {
        typeAnnotation = advance().value as DiwaType;
      }
      const nameTok = expectVarName("Expected variable name");
      const varName = varIdentName(nameTok);
      declaredVars.add(varName);
      if (!typeAnnotation && peek().type === "COLON" && peek(1).type === "TYPE_HINT") {
        advance();
        typeAnnotation = advance().value as DiwaType;
      }
      let init: Expr;
      if (typeAnnotation && isStmtTerminator(peek())) {
        init = defaultInitForType(typeAnnotation, t.line);
      } else {
        expect("ASSIGN", "Expected '=' in variable declaration");
        init = parseExpr();
      }
      trackDictInit(varName, typeAnnotation, init);
      return {
        kind: "VarDecl",
        name: varName,
        ...(typeAnnotation ? { typeAnnotation } : {}),
        init,
        line: t.line,
      };
    }

    // Shorthand typed declaration without baryabol/let: e.g. `numero gold = 10` or `talaan player`
    if (
      t.type === "TYPE_HINT" &&
      !declaredVars.has(varIdentName(t)) &&
      isVarNameToken(peek(1)) &&
      peek(1).line === t.line
    ) {
      const typeTok = advance();
      const typeAnnotation = typeTok.value as DiwaType;
      const nameTok = expectVarName("Expected variable name after type hint");
      const varName = varIdentName(nameTok);
      declaredVars.add(varName);
      let init: Expr;
      if (isStmtTerminator(peek())) {
        init = defaultInitForType(typeAnnotation, t.line);
      } else {
        expect("ASSIGN", "Expected '=' in typed variable declaration");
        init = parseExpr();
      }
      trackDictInit(varName, typeAnnotation, init);
      return {
        kind: "VarDecl",
        name: varName,
        typeAnnotation,
        init,
        line: t.line,
      };
    }

    // Shorthand colon typed declaration: e.g. `gold: numero = 10`
    if (isVarNameToken(t) && peek(1).type === "COLON" && peek(2).type === "TYPE_HINT") {
      const nameTok = advance();
      const varName = varIdentName(nameTok);
      declaredVars.add(varName);
      advance(); // ':'
      const typeTok = advance();
      const typeAnnotation = typeTok.value as DiwaType;
      let init: Expr;
      if (isStmtTerminator(peek())) {
        init = defaultInitForType(typeAnnotation, nameTok.line);
      } else {
        expect("ASSIGN", "Expected '=' after variable type annotation");
        init = parseExpr();
      }
      trackDictInit(varName, typeAnnotation, init);
      return {
        kind: "VarDecl",
        name: varName,
        typeAnnotation,
        init,
        line: nameTok.line,
      };
    }

    if (
      (isKungToken(t) && isHindiToken(peek(1)) && (isKungToken(peek(2)) || isBlockHeadEnd(peek(2)))) ||
      (isOrToken(t) && isElseToken(peek(1)))
    ) {
      errors.push({
        line: t.line,
        column: t.column,
        message: "Mali: ang 'kung hindi', 'kapag hindi', o 'or else' ay kailangan ng naunang 'kung' / 'kapag' / 'if'.",
      });
      throw new Error("PARSE_SYNC");
    }

    if (t.type === "IF" || t.type === "ELIF") {
      return parseIfStmt();
    }

    if (t.type === "MATCH") {
      return parseMatchStmt();
    }

    if (t.type === "CASE" || t.type === "DEFAULT") {
      errors.push({
        line: t.line,
        column: t.column,
        message: "Mali: ang 'kaso / case' at 'iba_pa / default' ay puwede lang gamitin sa loob ng 'piliin / match'.",
      });
      throw new Error("PARSE_SYNC");
    }

    if (t.type === "TRY") {
      return parseTryCatchStmt();
    }

    if (t.type === "CATCH") {
      errors.push({
        line: t.line,
        column: t.column,
        message: "Mali: ang 'saluhin / catch' ay kailangan ng naunang 'subukan / try'.",
      });
      throw new Error("PARSE_SYNC");
    }

    if (t.type === "THROW") {
      advance();
      const value = isStmtTerminator(peek())
        ? ({ kind: "Literal", value: "Runtime error", line: t.line } as Expr)
        : parseExpr();
      return { kind: "Throw", value, line: t.line };
    }

    if (t.type === "WHILE") {
      advance();
      const cond = parseExpr();
      const body = parseBlock(t.lineIndent);
      return { kind: "While", cond, body, line: t.line };
    }

    if (t.type === "REPEAT") {
      advance();
      const count = parseExpr();
      const body = parseBlock(t.lineIndent);
      return { kind: "Repeat", count, body, line: t.line };
    }

    if (t.type === "FOREACH") {
      advance();
      let varType: DiwaType | undefined;
      if (peek().type === "TYPE_HINT" && isVarNameToken(peek(1)) && peek(1).line === t.line) {
        varType = advance().value as DiwaType;
      }
      const varTok = expectVarName("Expected loop variable name after para_sa / for");
      const varName = varIdentName(varTok);
      declaredVars.add(varName);
      if (varType === "dict") declaredDictVars.add(varName);
      if (!varType && peek().type === "COLON" && peek(1).type === "TYPE_HINT") {
        advance();
        varType = advance().value as DiwaType;
        if (varType === "dict") declaredDictVars.add(varName);
      }
      if (match("FROM")) {
        const start = parseExpr();
        expect("TO", "Mali: inaasahan ang 'hanggang / to' sa 'para_sa ... mula ... hanggang ...'");
        const end = parseExpr();
        const step = match("STEP") ? parseExpr() : undefined;
        const body = parseBlock(t.lineIndent);
        return {
          kind: "ForRange",
          varName,
          ...(varType ? { varType } : {}),
          start,
          end,
          ...(step ? { step } : {}),
          body,
          line: t.line,
        };
      }
      if (!match("IN")) {
        const cur = peek();
        errors.push({
          line: cur.line,
          column: cur.column,
          message: `Expected 'sa' / 'in' or 'mula' / 'from' after '${varName}' in para_sa loop (got '${cur.value || cur.type}')`,
        });
        throw new Error("PARSE_SYNC");
      }
      const iterable = parseExpr();
      const body = parseBlock(t.lineIndent);
      return {
        kind: "ForEach",
        varName,
        ...(varType ? { varType } : {}),
        iterable,
        body,
        line: t.line,
      };
    }

    if (t.type === "BREAK") {
      advance();
      return { kind: "Break", line: t.line };
    }

    if (t.type === "BREAK_ALL") {
      advance();
      return { kind: "BreakAll", line: t.line };
    }

    if (t.type === "CONTINUE" && isStmtTerminator(peek(1))) {
      advance();
      return { kind: "Continue", line: t.line };
    }

    if (
      t.type === "RETURN" ||
      (rawWord(t) === "balik" &&
        !declaredVars.has("balik") &&
        peek(1).type !== "ASSIGN" &&
        peek(1).type !== "COMPOUND_ASSIGN" &&
        (peek(1).type !== "LPAREN" || inFnDepth > 0))
    ) {
      advance();
      const value = isStmtTerminator(peek()) ? null : parseExpr();
      return { kind: "Return", value, line: t.line };
    }

    if (t.type === "PASS") {
      advance();
      return { kind: "Pass", line: t.line };
    }

    if (t.type === "CALL") {
      const callTok = advance();
      return { kind: "ExprStmt", expr: parseTawagCall(callTok, true), line: callTok.line };
    }

    // Assignment: ident = expr
    if (isVarNameToken(t) && peek(1).type === "ASSIGN") {
      const nameTok = advance();
      const varName = varIdentName(nameTok);
      declaredVars.add(varName);
      advance(); // '='
      const value = parseExpr();
      trackDictInit(varName, undefined, value);
      return { kind: "Assign", name: varName, value, line: nameTok.line };
    }

    // Compound assignment: ident += expr, -=, *=, /=
    if (isVarNameToken(t) && peek(1).type === "COMPOUND_ASSIGN") {
      const nameTok = advance();
      const varName = varIdentName(nameTok);
      declaredVars.add(varName);
      const opTok = advance();
      const rhs = parseExpr();
      const op = opTok.value[0];
      return {
        kind: "Assign",
        name: varName,
        value: {
          kind: "Binary",
          op,
          left: { kind: "Ident", name: varName, line: nameTok.line },
          right: rhs,
          line: nameTok.line,
        },
        line: nameTok.line,
      };
    }

    // Statement-level qualified module alias call without parens: e.g. `m.greet "Juan"`
    if (
      isVarNameToken(t) &&
      t.type !== "TYPE_HINT" &&
      !declaredVars.has(varIdentName(t)) &&
      peek(1).type === "DOT" &&
      isVarNameToken(peek(2)) &&
      peek(2).line === t.line &&
      userFnArity.has(`${varIdentName(t)}.${varIdentName(peek(2))}`) &&
      peek(3).type !== "LPAREN"
    ) {
      const modTok = advance();
      advance(); // '.'
      const memberTok = advance();
      const qualified = `${varIdentName(modTok)}.${varIdentName(memberTok)}`;
      const arity = userFnArity.get(qualified) ?? 0;
      const args: Expr[] = [];
      if (arity > 0 && peek().line === modTok.line && canStartExprArg(peek())) {
        if (arity === 1) {
          args.push(parseExpr());
        } else {
          args.push(parseTerm("declared_dicts_only"));
          while (
            args.length < arity &&
            (match("COMMA") || (peek().line === modTok.line && canStartExprArg(peek())))
          ) {
            args.push(parseTerm("declared_dicts_only"));
          }
          while (match("COMMA")) {
            args.push(parseExpr());
          }
        }
      }
      return { kind: "ExprStmt", expr: { kind: "Call", callee: qualified, args, line: modTok.line }, line: modTok.line };
    }

    // Statement-level function call without parentheses: e.g. `ipakita gold`, `idagdag listahan, "x"`, `idagdag bag "potion"`
    if (
      isVarNameToken(t) &&
      t.type !== "TYPE_HINT" &&
      isCallable(t.value) &&
      peek(1).type !== "LBRACKET" &&
      peek(1).type !== "DOT"
    ) {
      const next = peek(1);
      const rawName = varIdentName(t);
      const arity = getArity(t.value);
      const isDynCall = t.value === "run_fn" || t.value === "goto_target";
      if (isStmtTerminator(next) && !declaredVars.has(rawName)) {
        advance();
        return { kind: "ExprStmt", expr: { kind: "Call", callee: t.value, args: [], line: t.line }, line: t.line };
      }
      if (
        next.type !== "LPAREN" &&
        canStartBuiltinArg(t.value, rawName, next, next.line === t.line)
      ) {
        advance();
        const args: Expr[] = [];
        if (
          isDynCall &&
          isVarNameToken(peek()) &&
          peek().line === t.line &&
          isFnSymbolRef(varIdentName(peek())) &&
          peek(1).type !== "LPAREN"
        ) {
          const fnRef = advance();
          args.push({ kind: "Ident", name: varIdentName(fnRef), line: fnRef.line });
          if (t.value === "run_fn") {
            match("COMMA");
            while (peek().line === t.line && !isStmtTerminator(peek())) {
              args.push(parseExpr());
              if (!match("COMMA")) break;
            }
          }
        } else if (!isStmtTerminator(peek())) {
          if (arity > 1 && t.value !== "assert") {
            if (
              t.value === "animate_loop" &&
              isVarNameToken(peek()) &&
              peek().line === t.line &&
              isFnSymbolRef(varIdentName(peek())) &&
              peek(1).type !== "LPAREN"
            ) {
              const fnRef = advance();
              args.push({ kind: "Ident", name: varIdentName(fnRef), line: fnRef.line });
            } else {
              args.push(parseTerm("declared_dicts_only"));
            }
            while (
              args.length < arity &&
              (match("COMMA") || (peek().line === t.line && canStartExprArg(peek())))
            ) {
              if (
                t.value === "add_menu_item" &&
                args.length === 1 &&
                isVarNameToken(peek()) &&
                peek().line === t.line &&
                isFnSymbolRef(varIdentName(peek())) &&
                peek(1).type !== "LPAREN"
              ) {
                const fnRef = advance();
                args.push({ kind: "Ident", name: varIdentName(fnRef), line: fnRef.line });
              } else {
                args.push(parseTerm("declared_dicts_only"));
              }
            }
            while (match("COMMA")) {
              if (
                t.value === "add_menu_item" &&
                args.length === 1 &&
                isVarNameToken(peek()) &&
                peek().line === t.line &&
                isFnSymbolRef(varIdentName(peek())) &&
                peek(1).type !== "LPAREN"
              ) {
                const fnRef = advance();
                args.push({ kind: "Ident", name: varIdentName(fnRef), line: fnRef.line });
              } else {
                args.push(parseExpr());
              }
            }
          } else {
            do {
              args.push(parseExpr());
            } while (match("COMMA"));
          }
        }
        return { kind: "ExprStmt", expr: { kind: "Call", callee: t.value, args, line: t.line }, line: t.line };
      }
      // Also handle `ipakita (1 + 2) * 3` or `dugtong listahan, ", "`
      // where `(` is part of the first argument expression, not call parens
      if (next.type === "LPAREN" && isParenPartOfFirstArg(1, VOID_COMMANDS.has(t.value), true, arity > 1)) {
        advance();
        const args: Expr[] = [];
        if (arity > 1 && t.value !== "assert") {
          args.push(parseTerm("declared_dicts_only"));
          while (
            args.length < arity &&
            (match("COMMA") || (peek().line === t.line && canStartExprArg(peek())))
          ) {
            args.push(parseTerm("declared_dicts_only"));
          }
          while (match("COMMA")) {
            args.push(parseExpr());
          }
        } else {
          do {
            args.push(parseExpr());
          } while (match("COMMA"));
        }
        return { kind: "ExprStmt", expr: { kind: "Call", callee: t.value, args, line: t.line }, line: t.line };
      }
    }

    const expr = parseExpr();
    if (expr.kind === "Index" && match("ASSIGN")) {
      const value = parseExpr();
      return { kind: "IndexAssign", target: expr.target, index: expr.index, value, line: expr.line };
    }
    if (expr.kind === "Index" && peek().type === "COMPOUND_ASSIGN") {
      const opTok = advance();
      const rhs = parseExpr();
      const op = opTok.value[0];
      return {
        kind: "IndexAssign",
        target: expr.target,
        index: expr.index,
        value: { kind: "Binary", op, left: expr, right: rhs, line: expr.line },
        line: expr.line,
      };
    }
    if (expr.kind === "Member" && match("ASSIGN")) {
      if (expr.target.kind === "Ident") declaredDictVars.add(expr.target.name);
      const value = parseExpr();
      return { kind: "MemberAssign", target: expr.target, prop: expr.prop, value, line: expr.line };
    }
    if (expr.kind === "Member" && peek().type === "COMPOUND_ASSIGN") {
      const opTok = advance();
      const rhs = parseExpr();
      const op = opTok.value[0];
      return {
        kind: "MemberAssign",
        target: expr.target,
        prop: expr.prop,
        value: { kind: "Binary", op, left: expr, right: rhs, line: expr.line },
        line: expr.line,
      };
    }
    return { kind: "ExprStmt", expr, line: t.line };
  };

  const parseExpr = (): Expr => parseOr();

  const parseOr = (): Expr => {
    let left = parseAnd();
    while (
      match("OP", "||") ||
      (peek().type === "IDENT" &&
        rawWord(peek()) === "o" &&
        peek().line === left.line &&
        peek(1).line === peek().line &&
        canStartExprArg(peek(1)) &&
        match("IDENT", "o"))
    ) {
      const right = parseAnd();
      left = { kind: "Binary", op: "||", left, right, line: left.line };
    }
    return left;
  };

  const parseAnd = (): Expr => {
    let left = parseEquality();
    while (match("OP", "&&")) {
      const right = parseEquality();
      left = { kind: "Binary", op: "&&", left, right, line: left.line };
    }
    return left;
  };

  const parseEquality = (): Expr => {
    let left = parseComparison();
    while (peek().type === "OP" && (peek().value === "==" || peek().value === "!=")) {
      const op = advance().value;
      const right = parseComparison();
      left = { kind: "Binary", op, left, right, line: left.line };
    }
    return left;
  };

  const parseComparison = (): Expr => {
    let left = parseTerm();
    while (peek().type === "OP" && ["<", "<=", ">", ">="].includes(peek().value)) {
      const op = advance().value;
      const right = parseTerm();
      left = { kind: "Binary", op, left, right, line: left.line };
    }
    return left;
  };

  type SpaceMemberMode = "any" | "declared_dicts_only";

  const parseTerm = (spaceMemberMode: SpaceMemberMode = "any"): Expr => {
    let left = parseFactor(spaceMemberMode);
    while (peek().type === "OP" && (peek().value === "+" || peek().value === "-")) {
      const op = advance().value;
      const right = parseFactor(spaceMemberMode);
      left = { kind: "Binary", op, left, right, line: left.line };
    }
    return left;
  };

  const parseFactor = (spaceMemberMode: SpaceMemberMode = "any"): Expr => {
    let left = parseUnary(spaceMemberMode);
    while (peek().type === "OP" && (peek().value === "*" || peek().value === "/" || peek().value === "%")) {
      const op = advance().value;
      const right = parseUnary(spaceMemberMode);
      left = { kind: "Binary", op, left, right, line: left.line };
    }
    return left;
  };

  const parseUnary = (spaceMemberMode: SpaceMemberMode = "any"): Expr => {
    if (peek().type === "OP" && (peek().value === "-" || peek().value === "!")) {
      const opTok = advance();
      const expr = parseUnary(spaceMemberMode);
      return { kind: "Unary", op: opTok.value as "-" | "!", expr, line: opTok.line };
    }
    return parsePower(spaceMemberMode);
  };

  const parsePower = (spaceMemberMode: SpaceMemberMode = "any"): Expr => {
    const left = parsePostfix(spaceMemberMode);
    if (match("OP", "**")) {
      const right = parseUnary(spaceMemberMode);
      return { kind: "Binary", op: "**", left, right, line: left.line };
    }
    return left;
  };

  const getRootIdentName = (expr: Expr): string | null => {
    let cur: Expr = expr;
    while (cur.kind === "Member" || cur.kind === "Index") {
      cur = cur.target;
    }
    return cur.kind === "Ident" ? cur.name : null;
  };

  const parsePostfix = (spaceMemberMode: SpaceMemberMode = "any"): Expr => {
    let expr = parsePrimary();
    while (
      peek().type === "LBRACKET" ||
      peek().type === "DOT" ||
      ((expr.kind === "Ident" || expr.kind === "Member" || expr.kind === "Index") &&
        isIdentToken(peek()) &&
        peek().line === expr.line &&
        !isCallable(peek().value) &&
        !(
          rawWord(peek()) === "o" &&
          peek(1).line === peek().line &&
          canStartExprArg(peek(1)) &&
          !declaredDictVars.has(getRootIdentName(expr) ?? "")
        ) &&
        (spaceMemberMode === "any" ||
          (() => {
            const rootName = getRootIdentName(expr);
            return rootName !== null && declaredDictVars.has(rootName);
          })()))
    ) {
      if (match("LBRACKET")) {
        const index = parseExpr();
        expect("RBRACKET", "Expected ']' after list or dictionary index");
        expr = { kind: "Index", target: expr, index, line: expr.line };
      } else if (match("DOT")) {
        const propTok = peek();
        if (
          propTok.type !== "IDENT" &&
          propTok.type !== "STRING" &&
          !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(varIdentName(propTok))
        ) {
          errors.push({
            line: propTok.line,
            column: propTok.column,
            message: `Expected property name after '.' (got '${propTok.value || propTok.type}')`,
          });
          throw new Error("PARSE_SYNC");
        }
        advance();
        expr = { kind: "Member", target: expr, prop: varIdentName(propTok), line: expr.line };
      } else {
        const propTok = advance();
        expr = { kind: "Member", target: expr, prop: varIdentName(propTok), line: expr.line };
      }
    }
    return expr;
  };

  const parseArgExpr = (): Expr => {
    parenArgDepth++;
    try {
      return parseExpr();
    } finally {
      parenArgDepth--;
    }
  };

  const parsePrimary = (): Expr => {
    const t = peek();
    if (t.type === "NUMBER") {
      advance();
      return { kind: "Literal", value: Number(t.value), line: t.line };
    }
    if (t.type === "STRING") {
      advance();
      return { kind: "Literal", value: t.value, line: t.line };
    }
    if (t.type === "BOOL") {
      advance();
      return { kind: "Literal", value: t.value === "true", line: t.line };
    }
    if (t.type === "NULL") {
      advance();
      return { kind: "Literal", value: null, line: t.line };
    }
    if (t.type === "NEW") {
      const newTok = advance();
      const structTok = expectVarName("Mali: inaasahan ang pangalan ng anyo pagkatapos ng 'bagong / new'");
      let sName = varIdentName(structTok);
      if (peek().type === "DOT" && isVarNameToken(peek(1)) && peek(1).line === structTok.line) {
        advance();
        sName = `${sName}.${varIdentName(advance())}`;
      }
      const arity = structFieldCount.get(sName);
      const args: Expr[] = [];
      if (match("LPAREN")) {
        if (peek().type !== "RPAREN") {
          do {
            args.push(parseArgExpr());
          } while (match("COMMA"));
        }
        expect("RPAREN", "Expected ')' after struct arguments");
      } else if (peek().line === structTok.line && canStartExprArg(peek())) {
        args.push(parseTerm("declared_dicts_only"));
        while (
          (arity === undefined || args.length < arity) &&
          (match("COMMA") || (peek().line === structTok.line && canStartExprArg(peek())))
        ) {
          args.push(parseTerm("declared_dicts_only"));
        }
      }
      return { kind: "NewStruct", structName: sName, args, line: newTok.line };
    }
    if (match("LBRACKET")) {
      const elements: Expr[] = [];
      skipNewlines();
      if (peek().type !== "RBRACKET") {
        do {
          skipNewlines();
          if (peek().type === "RBRACKET") break;
          elements.push(parseArgExpr());
          skipNewlines();
        } while (match("COMMA"));
      }
      skipNewlines();
      expect("RBRACKET", "Expected ']' after list literal");
      return { kind: "ArrayLit", elements, line: t.line };
    }
    if (match("LBRACE")) {
      const entries: { key: string; value: Expr }[] = [];
      skipNewlines();
      if (peek().type !== "RBRACE") {
        while (peek().type !== "RBRACE" && peek().type !== "EOF") {
          skipNewlines();
          if (peek().type === "RBRACE") break;
          const keyTok = peek();
          if (
            keyTok.type !== "STRING" &&
            keyTok.type !== "IDENT" &&
            !/^[\p{L}_][\p{L}\p{N}_]*$/u.test(keyTok.value)
          ) {
            errors.push({
              line: keyTok.line,
              column: keyTok.column,
              message: `Expected dictionary key (got '${keyTok.value || keyTok.type}')`,
            });
            throw new Error("PARSE_SYNC");
          }
          advance();
          expect("COLON", "Expected ':' after dictionary key");
          skipNewlines();
          const val = parseArgExpr();
          entries.push({ key: keyTok.type === "STRING" ? keyTok.value : varIdentName(keyTok), value: val });
          skipNewlines();
          if (!match("COMMA")) break;
        }
        skipNewlines();
      }
      expect("RBRACE", "Expected '}' to close dictionary literal");
      return { kind: "DictLit", entries, line: t.line };
    }
    if (isVarNameToken(t)) {
      advance();
      const rawName = varIdentName(t);

      // Module-aliased function call or struct constructor: e.g. `m.add(1, 2)` or `m.Point(1, 2)`
      if (
        t.type !== "TYPE_HINT" &&
        !declaredVars.has(rawName) &&
        peek().type === "DOT" &&
        isVarNameToken(peek(1)) &&
        peek(1).line === t.line
      ) {
        const qualified = `${rawName}.${varIdentName(peek(1))}`;
        if (structFieldCount.has(qualified)) {
          advance();
          advance();
          const sArity = structFieldCount.get(qualified) ?? 0;
          if (match("LPAREN")) {
            const args: Expr[] = [];
            if (peek().type !== "RPAREN") {
              do {
                args.push(parseArgExpr());
              } while (match("COMMA"));
            }
            expect("RPAREN", "Expected ')' after struct arguments");
            return { kind: "NewStruct", structName: qualified, args, line: t.line };
          }
          if (peek().line === t.line && canStartExprArg(peek())) {
            const args: Expr[] = [];
            args.push(parseTerm("declared_dicts_only"));
            while (
              args.length < sArity &&
              (match("COMMA") || (peek().line === t.line && canStartExprArg(peek())))
            ) {
              args.push(parseTerm("declared_dicts_only"));
            }
            return { kind: "NewStruct", structName: qualified, args, line: t.line };
          }
          return { kind: "NewStruct", structName: qualified, args: [], line: t.line };
        }
        if (userFnArity.has(qualified)) {
          advance();
          advance();
          const qArity = userFnArity.get(qualified) ?? 0;
          if (match("LPAREN")) {
            const args: Expr[] = [];
            if (peek().type !== "RPAREN") {
              do {
                args.push(parseArgExpr());
              } while (match("COMMA"));
            }
            expect("RPAREN", "Expected ')' after arguments");
            return { kind: "Call", callee: qualified, args, line: t.line };
          }
          if (qArity === 0) {
            return { kind: "Call", callee: qualified, args: [], line: t.line };
          }
          if (peek().line === t.line && canStartBuiltinArg(qualified, qualified, peek(), true)) {
            if (qArity === 1) {
              return { kind: "Call", callee: qualified, args: [parseUnary()], line: t.line };
            }
            const args: Expr[] = [];
            args.push(parseTerm("declared_dicts_only"));
            while (
              args.length < qArity &&
              (match("COMMA") || (peek().line === t.line && canStartExprArg(peek())))
            ) {
              args.push(parseTerm("declared_dicts_only"));
            }
            while (match("COMMA")) {
              args.push(parseExpr());
            }
            return { kind: "Call", callee: qualified, args, line: t.line };
          }
          return { kind: "Call", callee: qualified, args: [], line: t.line };
        }
      }

      const isStructName = t.type !== "TYPE_HINT" && structFieldCount.has(rawName);
      if (isStructName && !declaredVars.has(rawName)) {
        const sArity = structFieldCount.get(rawName) ?? 0;
        if (match("LPAREN")) {
          const args: Expr[] = [];
          if (peek().type !== "RPAREN") {
            do {
              args.push(parseArgExpr());
            } while (match("COMMA"));
          }
          expect("RPAREN", "Expected ')' after struct arguments");
          return { kind: "NewStruct", structName: rawName, args, line: t.line };
        }
        if (peek().line === t.line && canStartExprArg(peek())) {
          const args: Expr[] = [];
          args.push(parseTerm("declared_dicts_only"));
          while (
            args.length < sArity &&
            (match("COMMA") || (peek().line === t.line && canStartExprArg(peek())))
          ) {
            args.push(parseTerm("declared_dicts_only"));
          }
          return { kind: "NewStruct", structName: rawName, args, line: t.line };
        }
      }

      if (t.type === "TYPE_HINT" && (t.value === "list" || t.value === "dict")) {
        const callee = t.value === "list" ? "make_list" : "make_dict";
        if (match("LPAREN")) {
          const args: Expr[] = [];
          if (peek().type !== "RPAREN") {
            do {
              args.push(parseArgExpr());
            } while (match("COMMA"));
          }
          expect("RPAREN", "Expected ')' after arguments");
          return { kind: "Call", callee, args, line: t.line };
        }
        if (
          !declaredVars.has(rawName) &&
          (isStmtTerminator(peek()) ||
            peek().type === "COMMA" ||
            peek().type === "RPAREN" ||
            peek().type === "RBRACKET")
        ) {
          return { kind: "Call", callee, args: [], line: t.line };
        }
      }

      if (declaredVars.has(rawName) && match("LPAREN")) {
        const args: Expr[] = [];
        if (peek().type !== "RPAREN") {
          do {
            args.push(parseArgExpr());
          } while (match("COMMA"));
        }
        expect("RPAREN", "Expected ')' after arguments");
        return { kind: "Call", callee: rawName, args, line: t.line };
      }

      const canCall = t.type !== "TYPE_HINT" && isCallable(t.value);
      const isDynCall = t.value === "run_fn" || t.value === "goto_target";
      const exprArity = canCall ? getArity(t.value) : 0;
      const parenIsFirstArgInExpr =
        peek().type === "LPAREN" &&
        canCall &&
        exprArity > 1 &&
        isParenPartOfFirstArg(0, false, parenArgDepth === 0, parenArgDepth === 0);

      if (canCall && !parenIsFirstArgInExpr && match("LPAREN")) {
        const args: Expr[] = [];
        if (peek().type !== "RPAREN") {
          if (
            isDynCall &&
            isVarNameToken(peek()) &&
            isFnSymbolRef(varIdentName(peek())) &&
            (peek(1).type === "COMMA" || peek(1).type === "RPAREN")
          ) {
            const fnRef = advance();
            args.push({ kind: "Ident", name: varIdentName(fnRef), line: fnRef.line });
            if (match("COMMA") && peek().type !== "RPAREN") {
              do {
                args.push(parseArgExpr());
              } while (match("COMMA"));
            }
          } else {
            do {
              if (
                ((t.value === "add_menu_item" && args.length === 1) ||
                  (t.value === "animate_loop" && args.length === 0)) &&
                isVarNameToken(peek()) &&
                isFnSymbolRef(varIdentName(peek())) &&
                (peek(1).type === "COMMA" || peek(1).type === "RPAREN")
              ) {
                const fnRef = advance();
                args.push({ kind: "Ident", name: varIdentName(fnRef), line: fnRef.line });
              } else {
                args.push(parseArgExpr());
              }
            } while (match("COMMA"));
          }
        }
        expect("RPAREN", "Expected ')' after arguments");
        return { kind: "Call", callee: t.value, args, line: t.line };
      }

      // Parenthesis-less call inside expression: e.g. `sin oras`, `bilang mga_mercenary`, `gawing_numero sagot`, `buong_tsamba 1 6`
      if (canCall) {
        const arity = exprArity;
        if (BUILTIN_ARITY[t.value] !== undefined && arity === 0 && !declaredVars.has(rawName)) {
          return { kind: "Call", callee: t.value, args: [], line: t.line };
        }
        if (
          isDynCall &&
          isVarNameToken(peek()) &&
          peek().line === t.line &&
          isFnSymbolRef(varIdentName(peek())) &&
          peek(1).type !== "LPAREN"
        ) {
          const fnRef = advance();
          const args: Expr[] = [{ kind: "Ident", name: varIdentName(fnRef), line: fnRef.line }];
          if (t.value === "run_fn") {
            match("COMMA");
            while (peek().line === t.line && !isStmtTerminator(peek())) {
              args.push(parseUnary());
              if (!match("COMMA")) break;
            }
          }
          return { kind: "Call", callee: t.value, args, line: t.line };
        }
        if (arity > 0 && canStartBuiltinArg(t.value, rawName, peek(), peek().line === t.line)) {
          if (arity === 1) {
            return { kind: "Call", callee: t.value, args: [parseUnary()], line: t.line };
          }
          const args: Expr[] = [];
          args.push(parseTerm("declared_dicts_only"));
          while (
            args.length < arity &&
            (match("COMMA") || (peek().line === t.line && canStartExprArg(peek())))
          ) {
            args.push(parseTerm("declared_dicts_only"));
          }
          while (match("COMMA")) {
            args.push(parseExpr());
          }
          return { kind: "Call", callee: t.value, args, line: t.line };
        }
        if (
          (t.value === "input" ||
            t.value === "get_key" ||
            t.value === "import_save" ||
            t.value === "read" ||
            t.value === "help" ||
            t.value === "make_list" ||
            t.value === "make_dict" ||
            t.value === "run_fn" ||
            t.value === "connect_wifi" ||
            t.value === "version_check" ||
            t.value === "protect") &&
          !declaredVars.has(rawName)
        ) {
          return { kind: "Call", callee: t.value, args: [], line: t.line };
        }
      }

      return { kind: "Ident", name: rawName, line: t.line };
    }
    if (t.type === "CALL") {
      const callTok = advance();
      return parseTawagCall(callTok, false);
    }
    if (match("LPAREN")) {
      const expr = parseExpr();
      expect("RPAREN", "Expected ')' after parenthesized expression");
      return expr;
    }

    errors.push({ line: t.line, column: t.column, message: `Unexpected token '${t.value || t.type}'` });
    throw new Error("PARSE_SYNC");
  };

  function parseTawagCall(callTok: Token, atStatementLevel: boolean): Expr {
    const fnTok = expectVarName("Mali: inaasahan ang pangalan ng function pagkatapos ng 'tawag'");
    let fnName = varIdentName(fnTok);
    let callee = BUILTIN_ARITY[fnTok.value] !== undefined ? fnTok.value : fnName;
    if (peek().type === "DOT" && isVarNameToken(peek(1)) && peek(1).line === fnTok.line) {
      advance();
      fnName = `${fnName}.${varIdentName(advance())}`;
      callee = fnName;
    }
    const knownCallable = isCallable(callee);
    const arity = knownCallable ? getArity(callee) : undefined;

    const parenIsFirstArg =
      peek().type === "LPAREN" &&
      arity !== undefined &&
      arity > 1 &&
      isParenPartOfFirstArg(0, false, parenArgDepth === 0, parenArgDepth === 0);

    if (!parenIsFirstArg && match("LPAREN")) {
      const args: Expr[] = [];
      if (peek().type !== "RPAREN") {
        do {
          args.push(parseArgExpr());
        } while (match("COMMA"));
      }
      expect("RPAREN", "Expected ')' after arguments");
      return { kind: "Call", callee, args, line: callTok.line };
    }

    if (arity === 0) {
      return { kind: "Call", callee, args: [], line: callTok.line };
    }

    if (arity === 1) {
      if (peek().line === fnTok.line && canStartExprArg(peek())) {
        const arg = atStatementLevel ? parseExpr() : parseUnary();
        return { kind: "Call", callee, args: [arg], line: callTok.line };
      }
      return { kind: "Call", callee, args: [], line: callTok.line };
    }

    const args: Expr[] = [];
    if (peek().line === fnTok.line && canStartExprArg(peek())) {
      args.push(parseTerm("declared_dicts_only"));
      while (
        (arity === undefined || args.length < arity) &&
        (match("COMMA") || (peek().line === fnTok.line && canStartExprArg(peek())))
      ) {
        args.push(parseTerm("declared_dicts_only"));
      }
    }
    return { kind: "Call", callee, args, line: callTok.line };
  }

  const ast = parseProgram();
  return { ast: errors.length === 0 ? ast : null, errors };
}
