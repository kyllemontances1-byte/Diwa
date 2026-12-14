import { compileAst } from "./codegen";
import { tokenizeDiwa } from "./lexer";
import { parseDiwa } from "./parser";
import { parseDiwaAppBundle } from "./projects";
import { collectDiwaWarnings, typecheckDiwa } from "./typecheck";
import type {
  CompileError,
  CompileOptions,
  CompileResult,
  CustomDialectAlias,
  Expr,
  FnDecl,
  MachineCodeSection,
  ProgramAST,
  Stmt,
  StructDecl,
  TargetArch,
  TestDecl,
  Token,
} from "./types";

function emptyTarget(arch: TargetArch, label: string, abi: string): MachineCodeSection {
  return { arch, label, abi, assembly: "; Fix syntax or type errors to emit code", hexDump: "", byteSize: 0 };
}

function normalizePosixPath(raw: string): string {
  const cleaned = raw.trim().replace(/\\/g, "/");
  const parts: string[] = [];
  for (const seg of cleaned.split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") {
      if (parts.length > 0 && parts[parts.length - 1] !== "..") {
        parts.pop();
      } else {
        parts.push("..");
      }
    } else {
      parts.push(seg);
    }
  }
  return parts.join("/");
}

function getDirname(filePath?: string): string {
  if (!filePath) return "";
  const norm = normalizePosixPath(filePath);
  const idx = norm.lastIndexOf("/");
  return idx >= 0 ? norm.slice(0, idx) : "";
}

interface FileLookupEntry {
  canonicalKey: string;
  displayName: string;
  code: string;
}

function buildFileLookup(files?: Record<string, string>): Map<string, FileLookupEntry> {
  const map = new Map<string, FileLookupEntry>();
  if (!files) return map;
  for (const [rawName, code] of Object.entries(files)) {
    const displayName = rawName.trim().replace(/\\/g, "/").replace(/^\.\//, "");
    const norm = normalizePosixPath(displayName).toLowerCase();
    if (!norm) continue;
    const entry: FileLookupEntry = { canonicalKey: norm, displayName, code };
    map.set(norm, entry);
    if (!norm.endsWith(".diwa") && !norm.endsWith(".txt")) {
      if (!map.has(`${norm}.diwa`)) map.set(`${norm}.diwa`, entry);
    } else {
      const stripped = norm.replace(/\.(diwa|txt)$/i, "");
      if (stripped && !map.has(stripped)) {
        map.set(stripped, entry);
      }
    }
  }
  return map;
}

function resolveModuleEntry(
  rawPath: string,
  fileLookup: Map<string, FileLookupEntry>,
  fromFile?: string
): FileLookupEntry | undefined {
  const cleaned = rawPath.trim().replace(/\\/g, "/");
  const isExplicitRelative = cleaned.startsWith("./") || cleaned.startsWith("../");
  const baseDir = getDirname(fromFile);

  const tryLookup = (key: string): FileLookupEntry | undefined => {
    const lower = key.toLowerCase();
    return (
      fileLookup.get(lower) ??
      (!lower.endsWith(".diwa") && !lower.endsWith(".txt") ? fileLookup.get(`${lower}.diwa`) : undefined)
    );
  };

  if (baseDir) {
    const relCandidate = normalizePosixPath(`${baseDir}/${cleaned}`);
    const relMatch = tryLookup(relCandidate);
    if (relMatch) return relMatch;
    if (isExplicitRelative) return undefined;
  }

  return tryLookup(normalizePosixPath(cleaned));
}

interface ImportSpec {
  path: string;
  alias?: string;
  line: number;
  column: number;
}

function extractImportSpecs(tokens: Token[]): ImportSpec[] {
  const specs: ImportSpec[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.type !== "IMPORT") continue;
    const next = tokens[i + 1];
    if (!next) continue;
    let cursor = i + 1;
    let path = "";
    if (next.type === "STRING") {
      path = next.value;
      cursor = i + 2;
    } else if (
      next.line === tok.line &&
      (next.type === "IDENT" || next.type === "CONTINUE" || next.type === "TYPE_HINT")
    ) {
      path = next.rawValue ?? next.value;
      cursor = i + 2;
      if (
        tokens[i + 2]?.type === "DOT" &&
        tokens[i + 3] &&
        tokens[i + 3].line === tok.line &&
        (tokens[i + 3].type === "IDENT" || tokens[i + 3].type === "TYPE_HINT")
      ) {
        path += "." + (tokens[i + 3].rawValue ?? tokens[i + 3].value);
        cursor = i + 4;
      }
    } else {
      continue;
    }

    let alias: string | undefined;
    const kwTok = tokens[cursor];
    const kwWord = kwTok ? (kwTok.rawValue ?? kwTok.value).toLowerCase() : "";
    if (
      kwTok &&
      kwTok.line === tok.line &&
      (kwWord === "bilang" || kwWord === "as" || kwWord === "como" || kwWord === "sebagai")
    ) {
      const aliasTok = tokens[cursor + 1];
      if (aliasTok && aliasTok.line === tok.line) {
        alias = aliasTok.rawValue ?? aliasTok.value;
      }
    }

    specs.push({ path, ...(alias ? { alias } : {}), line: tok.line, column: tok.column });
  }
  return specs;
}

function collectDeclaredDictVars(stmts: Stmt[], out: Set<string>) {
  for (const s of stmts) {
    if (s.kind === "VarDecl") {
      if (
        s.typeAnnotation === "dict" ||
        s.init.kind === "DictLit" ||
        s.init.kind === "NewStruct" ||
        (s.init.kind === "Call" &&
          (s.init.callee === "make_dict" ||
            s.init.callee === "load_data" ||
            s.init.callee === "from_json" ||
            s.init.callee === "open_file" ||
            s.init.callee === "pointer_state" ||
            s.init.callee === "physics_step"))
      ) {
        out.add(s.name);
      }
    } else if (s.kind === "Assign") {
      if (
        s.value.kind === "DictLit" ||
        s.value.kind === "NewStruct" ||
        (s.value.kind === "Call" &&
          (s.value.callee === "make_dict" ||
            s.value.callee === "load_data" ||
            s.value.callee === "from_json" ||
            s.value.callee === "open_file" ||
            s.value.callee === "pointer_state" ||
            s.value.callee === "physics_step"))
      ) {
        out.add(s.name);
      }
    } else if (s.kind === "MemberAssign" && s.target.kind === "Ident") {
      out.add(s.target.name);
    }
  }
}

function collectTopLevelDeclaredVars(stmts: Stmt[], aliasNames: Set<string>, out: Set<string>) {
  for (const s of stmts) {
    switch (s.kind) {
      case "VarDecl":
        out.add(s.name);
        break;
      case "Assign":
        out.add(s.name);
        break;
      case "MemberAssign":
        if (s.target.kind === "Ident" && !aliasNames.has(s.target.name)) {
          out.add(s.target.name);
        }
        break;
      case "ForEach":
        out.add(s.varName);
        collectTopLevelDeclaredVars(s.body, aliasNames, out);
        break;
      case "ForRange":
        out.add(s.varName);
        collectTopLevelDeclaredVars(s.body, aliasNames, out);
        break;
      case "TryCatch":
        collectTopLevelDeclaredVars(s.tryBlock, aliasNames, out);
        if (s.errorVar) out.add(s.errorVar);
        collectTopLevelDeclaredVars(s.catchBlock, aliasNames, out);
        break;
      case "If":
        collectTopLevelDeclaredVars(s.thenBlock, aliasNames, out);
        collectTopLevelDeclaredVars(s.elseBlock, aliasNames, out);
        break;
      case "Match":
        for (const c of s.cases) collectTopLevelDeclaredVars(c.body, aliasNames, out);
        collectTopLevelDeclaredVars(s.defaultBlock, aliasNames, out);
        break;
      case "While":
      case "Repeat":
      case "Button":
        collectTopLevelDeclaredVars(s.body, aliasNames, out);
        break;
      case "FnDecl":
        out.add(s.fn.name);
        break;
    }
  }
}

function collectFunctionLocalNames(stmts: Stmt[], out: Set<string>) {
  for (const s of stmts) {
    switch (s.kind) {
      case "VarDecl":
        out.add(s.name);
        break;
      case "ForEach":
        out.add(s.varName);
        collectFunctionLocalNames(s.body, out);
        break;
      case "ForRange":
        out.add(s.varName);
        collectFunctionLocalNames(s.body, out);
        break;
      case "TryCatch":
        collectFunctionLocalNames(s.tryBlock, out);
        if (s.errorVar) out.add(s.errorVar);
        collectFunctionLocalNames(s.catchBlock, out);
        break;
      case "If":
        collectFunctionLocalNames(s.thenBlock, out);
        collectFunctionLocalNames(s.elseBlock, out);
        break;
      case "Match":
        for (const c of s.cases) collectFunctionLocalNames(c.body, out);
        collectFunctionLocalNames(s.defaultBlock, out);
        break;
      case "While":
      case "Repeat":
      case "Button":
        collectFunctionLocalNames(s.body, out);
        break;
      case "FnDecl":
        out.add(s.fn.name);
        break;
    }
  }
}

interface LoadedModule {
  canonicalKey: string;
  displayName: string;
  scopePrefix: string;
  globals: Stmt[];
  functions: FnDecl[];
  structs: StructDecl[];
  tests: TestDecl[];
  exportedFns: Map<string, string>;
  exportedFnArities: Map<string, number>;
  exportedStructs: Map<string, string>;
  exportedStructArities: Map<string, number>;
  exportedGlobals: Map<string, string>;
  exportedDictVars: Set<string>;
  customAliases: CustomDialectAlias[];
}

export function compileDiwa(source: string, options?: CompileOptions): CompileResult {
  const t0 = performance.now();
  const appBundle = parseDiwaAppBundle(source);
  const mergedFiles: Record<string, string> = { ...(options?.files ?? {}) };
  let effectiveSource = source;
  if (appBundle) {
    for (const f of appBundle.files) {
      mergedFiles[f.name] = f.code;
      const stem = f.name.replace(/\.(diwa|txt)$/i, "");
      if (stem && !(stem in mergedFiles)) mergedFiles[stem] = f.code;
    }
    const entryFile =
      appBundle.files.find((f) => f.name.toLowerCase() === appBundle.entryName.toLowerCase()) ??
      appBundle.files[0];
    effectiveSource = entryFile.code;
  }

  let { tokens, detectedLanguages, customAliases } = tokenizeDiwa(effectiveSource);
  const initialSpecs = extractImportSpecs(tokens);
  const fileLookup = buildFileLookup(mergedFiles);

  let ast: ProgramAST | null = null;
  let errors: CompileError[] = [];

  if (initialSpecs.length === 0) {
    const parsed = parseDiwa(tokens);
    ast = parsed.ast;
    errors = parsed.errors;
  } else {
    const loadedModules = new Map<string, LoadedModule>();
    const activeStack = new Set<string>(["__main__"]);
    const langSet = new Set<string>(detectedLanguages);
    const importErrors: CompileError[] = [];
    let moduleCounter = 0;

    const rewriteAstForScope = (
      rawAst: ProgramAST,
      fileLabel: string | undefined,
      modPrefix: string | undefined,
      bareFns: Map<string, string>,
      bareStructs: Map<string, string>,
      aliasMap: Map<string, LoadedModule>
    ): {
      globals: Stmt[];
      functions: FnDecl[];
      structs: StructDecl[];
      tests: TestDecl[];
      exportedFns: Map<string, string>;
      exportedFnArities: Map<string, number>;
      exportedStructs: Map<string, string>;
      exportedStructArities: Map<string, number>;
      exportedGlobals: Map<string, string>;
      exportedDictVars: Set<string>;
    } => {
      const aliasNames = new Set(aliasMap.keys());
      const topGlobals = new Set<string>();
      collectTopLevelDeclaredVars(rawAst.globals, aliasNames, topGlobals);

      const globalRename = new Map<string, string>();
      if (modPrefix) {
        for (const g of topGlobals) {
          globalRename.set(g, `${modPrefix}${g}`);
        }
      }

      const fnRename = new Map<string, string>();
      const exportedFns = new Map<string, string>();
      const exportedFnArities = new Map<string, number>();
      for (const fn of rawAst.functions) {
        const internalName = modPrefix ? `${modPrefix}${fn.name}` : fn.name;
        fnRename.set(fn.name, internalName);
        exportedFns.set(fn.name, internalName);
        exportedFnArities.set(fn.name, fn.params.length);
      }

      const structRename = new Map<string, string>();
      const exportedStructs = new Map<string, string>();
      const exportedStructArities = new Map<string, number>();
      for (const st of rawAst.structs ?? []) {
        const internalName = modPrefix ? `${modPrefix}${st.name}` : st.name;
        structRename.set(st.name, internalName);
        exportedStructs.set(st.name, internalName);
        exportedStructArities.set(st.name, st.fields.length);
      }

      const resolveCallableRef = (rawName: string): string | null => {
        if (rawName.includes(".")) {
          const dot = rawName.indexOf(".");
          const al = rawName.slice(0, dot);
          const member = rawName.slice(dot + 1);
          const dep = aliasMap.get(al);
          return dep?.exportedFns.get(member) ?? null;
        }
        return fnRename.get(rawName) ?? bareFns.get(rawName) ?? null;
      };

      const withFile = <T extends { file?: string }>(node: T): T =>
        fileLabel && !node.file ? { ...node, file: fileLabel } : node;

      const rewriteExpr = (expr: Expr, fnLocals?: Set<string>): Expr => {
        switch (expr.kind) {
          case "Literal":
            return withFile(expr);
          case "Ident": {
            const shadowed = fnLocals?.has(expr.name) ?? false;
            let nextName = expr.name;
            if (!shadowed) {
              if (globalRename.has(expr.name)) {
                nextName = globalRename.get(expr.name)!;
              } else if (!topGlobals.has(expr.name) && fnRename.has(expr.name)) {
                nextName = fnRename.get(expr.name)!;
              } else if (!topGlobals.has(expr.name) && bareFns.has(expr.name)) {
                nextName = bareFns.get(expr.name)!;
              }
            }
            return withFile({ ...expr, name: nextName });
          }
          case "ArrayLit":
            return withFile({
              ...expr,
              elements: expr.elements.map((e) => rewriteExpr(e, fnLocals)),
            });
          case "DictLit":
            return withFile({
              ...expr,
              entries: expr.entries.map((entry) => ({
                key: entry.key,
                value: rewriteExpr(entry.value, fnLocals),
              })),
            });
          case "Index":
            return withFile({
              ...expr,
              target: rewriteExpr(expr.target, fnLocals),
              index: rewriteExpr(expr.index, fnLocals),
            });
          case "Member": {
            if (expr.target.kind === "Ident") {
              const al = expr.target.name;
              const isShadowed = (fnLocals?.has(al) ?? false) || topGlobals.has(al);
              const dep = !isShadowed ? aliasMap.get(al) : undefined;
              if (dep) {
                const mappedGlobal = dep.exportedGlobals.get(expr.prop);
                if (mappedGlobal) {
                  return withFile<Expr>({ kind: "Ident", name: mappedGlobal, line: expr.line });
                }
                if (dep.exportedFns.has(expr.prop)) {
                  return withFile<Expr>({ kind: "Literal", value: dep.exportedFns.get(expr.prop)!, line: expr.line });
                }
                importErrors.push({
                  line: expr.line,
                  column: 1,
                  ...(fileLabel ? { file: fileLabel } : {}),
                  message: `Mali: hindi mahanap ang '${expr.prop}' sa module na '${al}' (${dep.displayName}).`,
                });
                return withFile<Expr>({ kind: "Literal", value: null, line: expr.line });
              }
            }
            return withFile({
              ...expr,
              target: rewriteExpr(expr.target, fnLocals),
            });
          }
          case "Unary":
            return withFile({ ...expr, expr: rewriteExpr(expr.expr, fnLocals) });
          case "Binary":
            return withFile({
              ...expr,
              left: rewriteExpr(expr.left, fnLocals),
              right: rewriteExpr(expr.right, fnLocals),
            });
          case "Call": {
            const rewrittenArgs = expr.args.map((a) => rewriteExpr(a, fnLocals));
            let nextCallee = expr.callee;
            if (expr.callee.includes(".")) {
              const dot = expr.callee.indexOf(".");
              const al = expr.callee.slice(0, dot);
              const member = expr.callee.slice(dot + 1);
              const dep = aliasMap.get(al);
              if (dep) {
                const resolved = dep.exportedFns.get(member);
                if (resolved) {
                  nextCallee = resolved;
                } else {
                  importErrors.push({
                    line: expr.line,
                    column: 1,
                    ...(fileLabel ? { file: fileLabel } : {}),
                    message: `Mali: hindi mahanap ang function na '${expr.callee}' sa '${dep.displayName}'.`,
                  });
                }
              }
            } else if (!topGlobals.has(expr.callee) && !(fnLocals?.has(expr.callee)) && fnRename.has(expr.callee)) {
              nextCallee = fnRename.get(expr.callee)!;
            } else if (!topGlobals.has(expr.callee) && !(fnLocals?.has(expr.callee)) && bareFns.has(expr.callee)) {
              nextCallee = bareFns.get(expr.callee)!;
            }

            if (
              (nextCallee === "animate_loop" || nextCallee === "run_fn" || nextCallee === "goto_target") &&
              rewrittenArgs[0]?.kind === "Literal" &&
              typeof rewrittenArgs[0].value === "string"
            ) {
              const mappedFn = resolveCallableRef(rewrittenArgs[0].value);
              if (mappedFn) rewrittenArgs[0] = { ...rewrittenArgs[0], value: mappedFn };
            } else if (
              nextCallee === "add_menu_item" &&
              rewrittenArgs[1]?.kind === "Literal" &&
              typeof rewrittenArgs[1].value === "string"
            ) {
              const mappedFn = resolveCallableRef(rewrittenArgs[1].value);
              if (mappedFn) rewrittenArgs[1] = { ...rewrittenArgs[1], value: mappedFn };
            }

            return withFile({ ...expr, callee: nextCallee, args: rewrittenArgs });
          }
          case "NewStruct": {
            const rewrittenArgs = expr.args.map((a) => rewriteExpr(a, fnLocals));
            let nextStruct = expr.structName;
            if (expr.structName.includes(".")) {
              const dot = expr.structName.indexOf(".");
              const al = expr.structName.slice(0, dot);
              const member = expr.structName.slice(dot + 1);
              const dep = aliasMap.get(al);
              if (dep) {
                const resolved = dep.exportedStructs.get(member);
                if (resolved) {
                  nextStruct = resolved;
                } else {
                  importErrors.push({
                    line: expr.line,
                    column: 1,
                    ...(fileLabel ? { file: fileLabel } : {}),
                    message: `Mali: hindi mahanap ang anyo na '${expr.structName}' sa '${dep.displayName}'.`,
                  });
                }
              }
            } else if (structRename.has(expr.structName)) {
              nextStruct = structRename.get(expr.structName)!;
            } else if (bareStructs.has(expr.structName)) {
              nextStruct = bareStructs.get(expr.structName)!;
            }
            return withFile({ ...expr, structName: nextStruct, args: rewrittenArgs });
          }
        }
      };

      const rewriteStmts = (stmts: Stmt[], fnLocals?: Set<string>): Stmt[] =>
        stmts.map((stmt) => {
          switch (stmt.kind) {
            case "VarDecl": {
              const shadowed = fnLocals?.has(stmt.name) ?? false;
              const nextName = !shadowed && globalRename.has(stmt.name) ? globalRename.get(stmt.name)! : stmt.name;
              return withFile({
                ...stmt,
                name: nextName,
                init: rewriteExpr(stmt.init, fnLocals),
              });
            }
            case "Assign": {
              const shadowed = fnLocals?.has(stmt.name) ?? false;
              const nextName = !shadowed && globalRename.has(stmt.name) ? globalRename.get(stmt.name)! : stmt.name;
              return withFile({
                ...stmt,
                name: nextName,
                value: rewriteExpr(stmt.value, fnLocals),
              });
            }
            case "IndexAssign":
              return withFile({
                ...stmt,
                target: rewriteExpr(stmt.target, fnLocals),
                index: rewriteExpr(stmt.index, fnLocals),
                value: rewriteExpr(stmt.value, fnLocals),
              });
            case "MemberAssign": {
              if (stmt.target.kind === "Ident") {
                const al = stmt.target.name;
                const isShadowed = (fnLocals?.has(al) ?? false) || topGlobals.has(al);
                const dep = !isShadowed ? aliasMap.get(al) : undefined;
                if (dep) {
                  const mappedGlobal = dep.exportedGlobals.get(stmt.prop);
                  if (mappedGlobal) {
                    return withFile<Stmt>({
                      kind: "Assign",
                      name: mappedGlobal,
                      value: rewriteExpr(stmt.value, fnLocals),
                      line: stmt.line,
                    });
                  }
                  importErrors.push({
                    line: stmt.line,
                    column: 1,
                    ...(fileLabel ? { file: fileLabel } : {}),
                    message: `Mali: hindi mahanap ang variable na '${stmt.prop}' sa module na '${al}' (${dep.displayName}).`,
                  });
                }
              }
              return withFile({
                ...stmt,
                target: rewriteExpr(stmt.target, fnLocals),
                value: rewriteExpr(stmt.value, fnLocals),
              });
            }
            case "If":
              return withFile({
                ...stmt,
                cond: rewriteExpr(stmt.cond, fnLocals),
                thenBlock: rewriteStmts(stmt.thenBlock, fnLocals),
                elseBlock: rewriteStmts(stmt.elseBlock, fnLocals),
              });
            case "Match":
              return withFile({
                ...stmt,
                expr: rewriteExpr(stmt.expr, fnLocals),
                cases: stmt.cases.map((c) => ({
                  ...c,
                  patterns: c.patterns.map((p) => rewriteExpr(p, fnLocals)),
                  body: rewriteStmts(c.body, fnLocals),
                })),
                defaultBlock: rewriteStmts(stmt.defaultBlock, fnLocals),
              });
            case "TryCatch": {
              const nextTry = rewriteStmts(stmt.tryBlock, fnLocals);
              const errShadowed = stmt.errorVar ? (fnLocals?.has(stmt.errorVar) ?? false) : true;
              const nextErrVar =
                stmt.errorVar && !errShadowed && globalRename.has(stmt.errorVar)
                  ? globalRename.get(stmt.errorVar)!
                  : stmt.errorVar;
              return withFile({
                ...stmt,
                tryBlock: nextTry,
                ...(nextErrVar ? { errorVar: nextErrVar } : {}),
                catchBlock: rewriteStmts(stmt.catchBlock, fnLocals),
              });
            }
            case "Throw":
              return withFile({ ...stmt, value: rewriteExpr(stmt.value, fnLocals) });
            case "While":
              return withFile({
                ...stmt,
                cond: rewriteExpr(stmt.cond, fnLocals),
                body: rewriteStmts(stmt.body, fnLocals),
              });
            case "Repeat":
              return withFile({
                ...stmt,
                count: rewriteExpr(stmt.count, fnLocals),
                body: rewriteStmts(stmt.body, fnLocals),
              });
            case "ForEach": {
              const shadowed = fnLocals?.has(stmt.varName) ?? false;
              const nextVar =
                !shadowed && globalRename.has(stmt.varName)
                  ? globalRename.get(stmt.varName)!
                  : stmt.varName;
              return withFile({
                ...stmt,
                varName: nextVar,
                iterable: rewriteExpr(stmt.iterable, fnLocals),
                body: rewriteStmts(stmt.body, fnLocals),
              });
            }
            case "ForRange": {
              const shadowed = fnLocals?.has(stmt.varName) ?? false;
              const nextVar =
                !shadowed && globalRename.has(stmt.varName)
                  ? globalRename.get(stmt.varName)!
                  : stmt.varName;
              return withFile({
                ...stmt,
                varName: nextVar,
                start: rewriteExpr(stmt.start, fnLocals),
                end: rewriteExpr(stmt.end, fnLocals),
                ...(stmt.step ? { step: rewriteExpr(stmt.step, fnLocals) } : {}),
                body: rewriteStmts(stmt.body, fnLocals),
              });
            }
            case "Return":
              return withFile({
                ...stmt,
                value: stmt.value ? rewriteExpr(stmt.value, fnLocals) : null,
              });
            case "Button": {
              let nextHandlerRef = stmt.handlerRef;
              if (nextHandlerRef) {
                const dotIdx = nextHandlerRef.indexOf(".");
                if (dotIdx > 0) {
                  const aliasName = nextHandlerRef.slice(0, dotIdx);
                  const fnMember = nextHandlerRef.slice(dotIdx + 1);
                  const dep = aliasMap.get(aliasName);
                  if (dep) {
                    const mappedFn = dep.exportedFns.get(fnMember);
                    if (mappedFn) {
                      nextHandlerRef = mappedFn;
                    } else {
                      importErrors.push({
                        line: stmt.line,
                        column: 1,
                        ...(fileLabel ? { file: fileLabel } : {}),
                        message: `Mali: hindi mahanap ang gawa '${fnMember}' sa module na '${aliasName}' (${dep.displayName}).`,
                      });
                    }
                  }
                } else if (fnRename.has(nextHandlerRef)) {
                  nextHandlerRef = fnRename.get(nextHandlerRef)!;
                } else if (bareFns.has(nextHandlerRef)) {
                  nextHandlerRef = bareFns.get(nextHandlerRef)!;
                }
              }
              return withFile({
                ...stmt,
                label: rewriteExpr(stmt.label, fnLocals),
                ...(stmt.id ? { id: rewriteExpr(stmt.id, fnLocals) } : {}),
                ...(nextHandlerRef ? { handlerRef: nextHandlerRef } : {}),
                ...(stmt.args ? { args: rewriteExpr(stmt.args, fnLocals) } : {}),
                ...(stmt.disabled ? { disabled: rewriteExpr(stmt.disabled, fnLocals) } : {}),
                body: rewriteStmts(stmt.body, fnLocals),
              });
            }
            case "FnDecl": {
              const nestedLocals = new Set<string>(fnLocals ?? []);
              nestedLocals.add(stmt.fn.name);
              for (const p of stmt.fn.params) nestedLocals.add(p);
              collectFunctionLocalNames(stmt.fn.body, nestedLocals);
              const nextFnName = !fnLocals && fnRename.has(stmt.fn.name)
                ? fnRename.get(stmt.fn.name)!
                : stmt.fn.name;
              return withFile({
                ...stmt,
                fn: withFile({
                  ...stmt.fn,
                  name: nextFnName,
                  body: rewriteStmts(stmt.fn.body, nestedLocals),
                }),
              });
            }
            case "ExprStmt":
              return withFile({ ...stmt, expr: rewriteExpr(stmt.expr, fnLocals) });
            default:
              return withFile(stmt);
          }
        });

      const rewrittenGlobals = rewriteStmts(rawAst.globals);
      const rewrittenFunctions: FnDecl[] = rawAst.functions.map((fn) => {
        const fnLocals = new Set<string>(fn.params);
        collectFunctionLocalNames(fn.body, fnLocals);
        return withFile({
          ...fn,
          name: fnRename.get(fn.name)!,
          body: rewriteStmts(fn.body, fnLocals),
        });
      });
      const rewrittenStructs: StructDecl[] = (rawAst.structs ?? []).map((st) =>
        withFile({
          ...st,
          name: structRename.get(st.name)!,
          fields: st.fields.map((f) => ({
            ...f,
            ...(f.defaultExpr ? { defaultExpr: rewriteExpr(f.defaultExpr) } : {}),
          })),
        })
      );
      const rewrittenTests: TestDecl[] = (rawAst.tests ?? []).map((tst) => {
        const testLocals = new Set<string>();
        collectFunctionLocalNames(tst.body, testLocals);
        return withFile({
          ...tst,
          body: rewriteStmts(tst.body, testLocals),
        });
      });

      const exportedGlobals = new Map<string, string>();
      for (const g of topGlobals) {
        exportedGlobals.set(g, globalRename.get(g) ?? g);
      }

      const exportedDictVars = new Set<string>();
      const rawDicts = new Set<string>();
      collectDeclaredDictVars(rawAst.globals, rawDicts);
      for (const d of rawDicts) {
        exportedDictVars.add(globalRename.get(d) ?? d);
      }

      return {
        globals: rewrittenGlobals,
        functions: rewrittenFunctions,
        structs: rewrittenStructs,
        tests: rewrittenTests,
        exportedFns,
        exportedFnArities,
        exportedStructs,
        exportedStructArities,
        exportedGlobals,
        exportedDictVars,
      };
    };

    const loadModule = (
      rawPath: string,
      importLine: number,
      importCol: number,
      fromFile?: string
    ): LoadedModule | null => {
      const found = resolveModuleEntry(rawPath, fileLookup, fromFile);
      if (!found) {
        importErrors.push({
          line: importLine,
          column: importCol,
          ...(fromFile ? { file: fromFile } : {}),
          message: `Mali: hindi mahanap ang file na '${rawPath}' para sa 'gamitin'.`,
        });
        return null;
      }

      if (activeStack.has(found.canonicalKey)) {
        importErrors.push({
          line: importLine,
          column: importCol,
          ...(fromFile ? { file: fromFile } : {}),
          message: `Mali: paikot-ikot na pag-gamit ng file (circular import) sa '${rawPath}'.`,
        });
        return null;
      }

      const cached = loadedModules.get(found.canonicalKey);
      if (cached) {
        return cached;
      }

      activeStack.add(found.canonicalKey);
      const quickLex = tokenizeDiwa(found.code);
      const modSpecs = extractImportSpecs(quickLex.tokens);

      const depBareFns = new Map<string, string>();
      const depBareStructs = new Map<string, string>();
      const depAliasMap = new Map<string, LoadedModule>();
      const depParserFnArities = new Map<string, number>();
      const depParserStructArities = new Map<string, number>();
      const depSeedAliases: CustomDialectAlias[] = [];
      const seenAliasKeys = new Set<string>();
      const resolvedDeps: { spec: ImportSpec; dep: LoadedModule }[] = [];

      for (const spec of modSpecs) {
        const dep = loadModule(spec.path, spec.line, spec.column, found.displayName);
        if (!dep) {
          activeStack.delete(found.canonicalKey);
          return null;
        }
        resolvedDeps.push({ spec, dep });
        for (const a of dep.customAliases) {
          const k = `${a.alias.toLowerCase()}::${a.resolvedTo}`;
          if (!seenAliasKeys.has(k)) {
            seenAliasKeys.add(k);
            depSeedAliases.push(a);
          }
        }
        if (spec.alias) {
          depAliasMap.set(spec.alias, dep);
          dep.exportedFnArities.forEach((arity, origFn) => {
            depParserFnArities.set(`${spec.alias}.${origFn}`, arity);
          });
          dep.exportedStructArities.forEach((arity, origSt) => {
            depParserStructArities.set(`${spec.alias}.${origSt}`, arity);
          });
        } else {
          dep.exportedFns.forEach((internalName, origName) => depBareFns.set(origName, internalName));
          dep.exportedFnArities.forEach((arity, origName) => depParserFnArities.set(origName, arity));
          dep.exportedStructs.forEach((internalName, origName) => depBareStructs.set(origName, internalName));
          dep.exportedStructArities.forEach((arity, origName) => depParserStructArities.set(origName, arity));
        }
      }

      const modLex =
        depSeedAliases.length > 0
          ? tokenizeDiwa(found.code, { seedAliases: depSeedAliases })
          : quickLex;
      modLex.detectedLanguages.forEach((l) => langSet.add(l));

      const parsedMod = parseDiwa(modLex.tokens, {
        functionArities: depParserFnArities,
        structArities: depParserStructArities,
      });

      activeStack.delete(found.canonicalKey);

      if (!parsedMod.ast || parsedMod.errors.length > 0) {
        for (const err of parsedMod.errors) {
          importErrors.push({
            line: err.line,
            column: err.column,
            file: found.displayName,
            message: err.message,
          });
        }
        return null;
      }

      const scopePrefix = `__m${moduleCounter++}_`;
      const rewritten = rewriteAstForScope(
        parsedMod.ast,
        found.displayName,
        scopePrefix,
        depBareFns,
        depBareStructs,
        depAliasMap
      );

      // Expand child imports inside this module's globals (deduped only if needed at root assembly;
      // store nested Import references so root flattens cleanly without losing diamond deduplication).
      const expandedModGlobals: Stmt[] = [];
      for (const s of rewritten.globals) {
        if (s.kind === "Import") {
          const matchedDep = resolvedDeps.find(
            (r) => r.spec.path === s.path && (r.spec.alias ?? undefined) === (s.alias ?? undefined)
          )?.dep;
          if (matchedDep) {
            expandedModGlobals.push({
              ...s,
              path: `__resolved:${matchedDep.canonicalKey}`,
            });
          }
        } else {
          expandedModGlobals.push(s);
        }
      }

      const modAliases: CustomDialectAlias[] = [...depSeedAliases];
      for (const a of modLex.customAliases) {
        const k = `${a.alias.toLowerCase()}::${a.resolvedTo}`;
        if (!seenAliasKeys.has(k)) {
          seenAliasKeys.add(k);
          modAliases.push(a);
        }
      }

      const modEntry: LoadedModule = {
        canonicalKey: found.canonicalKey,
        displayName: found.displayName,
        scopePrefix,
        globals: expandedModGlobals,
        functions: rewritten.functions,
        structs: rewritten.structs,
        tests: rewritten.tests,
        exportedFns: rewritten.exportedFns,
        exportedFnArities: rewritten.exportedFnArities,
        exportedStructs: rewritten.exportedStructs,
        exportedStructArities: rewritten.exportedStructArities,
        exportedGlobals: rewritten.exportedGlobals,
        exportedDictVars: rewritten.exportedDictVars,
        customAliases: modAliases,
      };
      loadedModules.set(found.canonicalKey, modEntry);
      return modEntry;
    };

    const mainBareFns = new Map<string, string>();
    const mainBareStructs = new Map<string, string>();
    const mainAliasMap = new Map<string, LoadedModule>();
    const mainParserFnArities = new Map<string, number>();
    const mainParserStructArities = new Map<string, number>();
    const mainSeedAliases: CustomDialectAlias[] = [];
    const seenMainAliasKeys = new Set<string>();
    const mainResolvedDeps: { spec: ImportSpec; dep: LoadedModule }[] = [];

    for (const spec of initialSpecs) {
      const dep = loadModule(spec.path, spec.line, spec.column);
      if (dep) {
        mainResolvedDeps.push({ spec, dep });
        for (const a of dep.customAliases) {
          const k = `${a.alias.toLowerCase()}::${a.resolvedTo}`;
          if (!seenMainAliasKeys.has(k)) {
            seenMainAliasKeys.add(k);
            mainSeedAliases.push(a);
          }
        }
        if (spec.alias) {
          mainAliasMap.set(spec.alias, dep);
          dep.exportedFnArities.forEach((arity, origFn) => {
            mainParserFnArities.set(`${spec.alias}.${origFn}`, arity);
          });
          dep.exportedStructArities.forEach((arity, origSt) => {
            mainParserStructArities.set(`${spec.alias}.${origSt}`, arity);
          });
        } else {
          dep.exportedFns.forEach((internalName, origName) => mainBareFns.set(origName, internalName));
          dep.exportedFnArities.forEach((arity, origName) => mainParserFnArities.set(origName, arity));
          dep.exportedStructs.forEach((internalName, origName) => mainBareStructs.set(origName, internalName));
          dep.exportedStructArities.forEach((arity, origName) => mainParserStructArities.set(origName, arity));
        }
      }
    }

    if (importErrors.length > 0) {
      errors = importErrors;
    } else {
      if (mainSeedAliases.length > 0) {
        const relexed = tokenizeDiwa(effectiveSource, { seedAliases: mainSeedAliases });
        tokens = relexed.tokens;
        relexed.detectedLanguages.forEach((l) => langSet.add(l));
        const mergedAliases: CustomDialectAlias[] = [...mainSeedAliases];
        for (const a of relexed.customAliases) {
          const k = `${a.alias.toLowerCase()}::${a.resolvedTo}`;
          if (!seenMainAliasKeys.has(k)) {
            seenMainAliasKeys.add(k);
            mergedAliases.push(a);
          }
        }
        customAliases = mergedAliases;
      }
      detectedLanguages = Array.from(langSet);

      const parsedMain = parseDiwa(tokens, {
        functionArities: mainParserFnArities,
        structArities: mainParserStructArities,
      });
      if (!parsedMain.ast || parsedMain.errors.length > 0) {
        ast = parsedMain.ast;
        errors = parsedMain.errors;
      } else {
        const rewrittenMain = rewriteAstForScope(
          parsedMain.ast,
          undefined,
          undefined,
          mainBareFns,
          mainBareStructs,
          mainAliasMap
        );

        if (importErrors.length > 0) {
          errors = importErrors;
        } else {
          const injectedGlobals = new Set<string>();
          const emitModuleGlobalsOnce = (mod: LoadedModule, out: Stmt[]) => {
            if (injectedGlobals.has(mod.canonicalKey)) return;
            injectedGlobals.add(mod.canonicalKey);
            for (const gs of mod.globals) {
              if (gs.kind === "Import" && gs.path.startsWith("__resolved:")) {
                const key = gs.path.slice("__resolved:".length);
                const child = loadedModules.get(key);
                if (child) emitModuleGlobalsOnce(child, out);
              } else {
                out.push(gs);
              }
            }
          };

          const finalGlobals: Stmt[] = [];
          for (const s of rewrittenMain.globals) {
            if (s.kind === "Import") {
              const matched = mainResolvedDeps.find(
                (r) => r.spec.path === s.path && (r.spec.alias ?? undefined) === (s.alias ?? undefined)
              )?.dep;
              if (matched) emitModuleGlobalsOnce(matched, finalGlobals);
            } else {
              finalGlobals.push(s);
            }
          }

          const fnMap = new Map<string, FnDecl>();
          for (const mod of loadedModules.values()) {
            for (const fn of mod.functions) fnMap.set(fn.name, fn);
          }
          for (const fn of rewrittenMain.functions) {
            fnMap.set(fn.name, fn);
          }

          const structMap = new Map<string, StructDecl>();
          for (const mod of loadedModules.values()) {
            for (const st of mod.structs) structMap.set(st.name, st);
          }
          for (const st of rewrittenMain.structs) {
            structMap.set(st.name, st);
          }

          const combinedTests: TestDecl[] = [];
          for (const mod of loadedModules.values()) {
            combinedTests.push(...mod.tests);
          }
          combinedTests.push(...rewrittenMain.tests);

          ast = {
            globals: finalGlobals,
            functions: Array.from(fnMap.values()),
            structs: Array.from(structMap.values()),
            ...(combinedTests.length > 0 ? { tests: combinedTests } : {}),
            ...(parsedMain.ast.sceneMode ? { sceneMode: parsedMain.ast.sceneMode } : {}),
          };
        }
      }
    }
  }

  const typeErrors = ast && errors.length === 0 ? typecheckDiwa(ast) : [];
  const allErrors = errors.length > 0 ? errors : typeErrors;

  if (!ast || allErrors.length > 0) {
    return {
      success: false,
      errors: allErrors,
      tokens,
      detectedLanguages,
      customAliases,
      ast: errors.length === 0 ? ast : null,
      irText:
        errors.length > 0
          ? "; Compilation halted due to syntax errors."
          : "; Compilation halted due to static type errors.",
      bytecode: null,
      targets: {
        x86_64: emptyTarget("x86_64", "x86-64 Machine Code", "System V / Win64 ABI"),
        arm64: emptyTarget("arm64", "ARM64 (AArch64)", "AAPCS64 / Apple Silicon"),
        wasm32: emptyTarget("wasm32", "WebAssembly (WASM32)", "WebAssembly MVP + WASI"),
        llvm_ir: emptyTarget("llvm_ir", "LLVM Bitcode IR", "Target-Independent SSA"),
      },
      metrics: {
        tokenCount: tokens.length,
        irLines: 0,
        instructionCount: 0,
        compileTimeMs: Number((performance.now() - t0).toFixed(2)),
      },
    };
  }

  const warnings = collectDiwaWarnings(ast);
  const { bytecode, irText, targets, irLines } = compileAst(ast);
  const compileTimeMs = Number((performance.now() - t0).toFixed(2));

  return {
    success: true,
    errors: [],
    ...(warnings.length > 0 ? { warnings } : {}),
    tokens,
    detectedLanguages,
    customAliases,
    ast,
    ...(ast.sceneMode ? { sceneMode: ast.sceneMode } : {}),
    irText,
    bytecode,
    targets,
    metrics: {
      tokenCount: tokens.length,
      irLines,
      instructionCount: bytecode.instructions.length,
      compileTimeMs,
    },
  };
}
