export type TokenType =
  | "SCENE"
  | "MACRO"
  | "IMPORT"
  | "STRUCT"
  | "NEW"
  | "VAR"
  | "TYPE_HINT"
  | "FN"
  | "TEST"
  | "BUTTON"
  | "CALL"
  | "IF"
  | "ELIF"
  | "ELSE"
  | "MATCH"
  | "CASE"
  | "DEFAULT"
  | "TRY"
  | "CATCH"
  | "THROW"
  | "WHILE"
  | "REPEAT"
  | "FOREACH"
  | "IN"
  | "FROM"
  | "TO"
  | "STEP"
  | "BREAK"
  | "BREAK_ALL"
  | "CONTINUE"
  | "RETURN"
  | "PASS"
  | "BOOL"
  | "NULL"
  | "NUMBER"
  | "STRING"
  | "IDENT"
  | "OP"
  | "ASSIGN"
  | "COMPOUND_ASSIGN"
  | "ARROW"
  | "DOT"
  | "COLON"
  | "LPAREN"
  | "RPAREN"
  | "LBRACKET"
  | "RBRACKET"
  | "LBRACE"
  | "RBRACE"
  | "COMMA"
  | "NEWLINE"
  | "EOF";

export type DiwaType = "number" | "string" | "boolean" | "list" | "dict" | "any";

export interface Token {
  type: TokenType;
  value: string;
  rawValue?: string;
  line: number;
  column: number;
  lineIndent: number;
  languageTag?: string;
}

export type Expr =
  | { kind: "Literal"; value: number | string | boolean | null; line: number; file?: string }
  | { kind: "Ident"; name: string; line: number; file?: string }
  | { kind: "ArrayLit"; elements: Expr[]; line: number; file?: string }
  | { kind: "DictLit"; entries: { key: string; value: Expr }[]; line: number; file?: string }
  | { kind: "Index"; target: Expr; index: Expr; line: number; file?: string }
  | { kind: "Member"; target: Expr; prop: string; line: number; file?: string }
  | { kind: "Unary"; op: "-" | "!"; expr: Expr; line: number; file?: string }
  | { kind: "Binary"; op: string; left: Expr; right: Expr; line: number; file?: string }
  | { kind: "Call"; callee: string; args: Expr[]; line: number; file?: string }
  | { kind: "NewStruct"; structName: string; args: Expr[]; line: number; file?: string };

export type Stmt =
  | { kind: "VarDecl"; name: string; typeAnnotation?: DiwaType; init: Expr; line: number; file?: string }
  | { kind: "Assign"; name: string; value: Expr; line: number; file?: string }
  | { kind: "IndexAssign"; target: Expr; index: Expr; value: Expr; line: number; file?: string }
  | { kind: "MemberAssign"; target: Expr; prop: string; value: Expr; line: number; file?: string }
  | { kind: "If"; cond: Expr; thenBlock: Stmt[]; elseBlock: Stmt[]; line: number; file?: string }
  | {
      kind: "Match";
      expr: Expr;
      cases: { patterns: Expr[]; body: Stmt[]; line: number }[];
      defaultBlock: Stmt[];
      line: number;
      file?: string;
    }
  | {
      kind: "TryCatch";
      tryBlock: Stmt[];
      errorVar?: string;
      catchBlock: Stmt[];
      line: number;
      file?: string;
    }
  | { kind: "Throw"; value: Expr; line: number; file?: string }
  | { kind: "While"; cond: Expr; body: Stmt[]; line: number; file?: string }
  | { kind: "Repeat"; count: Expr; body: Stmt[]; line: number; file?: string }
  | { kind: "ForEach"; varName: string; varType?: DiwaType; iterable: Expr; body: Stmt[]; line: number; file?: string }
  | {
      kind: "ForRange";
      varName: string;
      varType?: DiwaType;
      start: Expr;
      end: Expr;
      step?: Expr;
      body: Stmt[];
      line: number;
      file?: string;
    }
  | { kind: "Break"; line: number; file?: string }
  | { kind: "BreakAll"; line: number; file?: string }
  | { kind: "Continue"; line: number; file?: string }
  | { kind: "Return"; value: Expr | null; line: number; file?: string }
  | { kind: "Pass"; line: number; file?: string }
  | { kind: "Macro"; alias: string; target: string; line: number; file?: string }
  | { kind: "Import"; path: string; alias?: string; line: number; file?: string }
  | {
      kind: "Button";
      label: Expr;
      id?: Expr;
      handlerRef?: string;
      args?: Expr;
      disabled?: Expr;
      body: Stmt[];
      line: number;
      file?: string;
    }
  | { kind: "FnDecl"; fn: FnDecl; line: number; file?: string }
  | { kind: "ExprStmt"; expr: Expr; line: number; file?: string };

export interface StructFieldDecl {
  name: string;
  type?: DiwaType;
  defaultExpr?: Expr;
}

export interface StructDecl {
  name: string;
  fields: StructFieldDecl[];
  line: number;
  file?: string;
}

export interface FnDecl {
  name: string;
  params: string[];
  paramTypes?: (DiwaType | undefined)[];
  returnType?: DiwaType;
  body: Stmt[];
  line: number;
  file?: string;
}

export interface TestDecl {
  name: string;
  body: Stmt[];
  line: number;
  file?: string;
}

export interface ProgramAST {
  globals: Stmt[];
  functions: FnDecl[];
  structs?: StructDecl[];
  tests?: TestDecl[];
  sceneMode?: "console" | "website";
}

export type OpCode =
  | { op: "PUSH_NUM"; val: number }
  | { op: "PUSH_STR"; val: string }
  | { op: "PUSH_BOOL"; val: boolean }
  | { op: "PUSH_NULL" }
  | { op: "MAKE_ARRAY"; count: number }
  | { op: "MAKE_DICT"; keys: string[] }
  | { op: "ITER_PREP" }
  | { op: "INDEX_GET" }
  | { op: "INDEX_SET" }
  | { op: "LOAD"; name: string }
  | { op: "STORE"; name: string; declare?: boolean; local?: boolean }
  | { op: "ADD" }
  | { op: "SUB" }
  | { op: "MUL" }
  | { op: "DIV" }
  | { op: "MOD" }
  | { op: "EQ" }
  | { op: "NEQ" }
  | { op: "LT" }
  | { op: "LTE" }
  | { op: "GT" }
  | { op: "GTE" }
  | { op: "AND" }
  | { op: "OR" }
  | { op: "NOT" }
  | { op: "NEG" }
  | { op: "JMP"; addr: number }
  | { op: "JMP_IF_FALSE"; addr: number }
  | { op: "TRY_PUSH"; catchAddr: number }
  | { op: "TRY_POP" }
  | { op: "THROW" }
  | { op: "CALL_BUILTIN"; name: string; argc: number }
  | { op: "CALL_FN"; name: string; argc: number }
  | {
      op: "MAKE_BUTTON";
      handler: string;
      hasId?: boolean;
      hasArgs?: boolean;
      hasDisabled?: boolean;
    }
  | { op: "MAKE_CLOSURE"; fnName: string; bindName?: string }
  | { op: "RET" }
  | { op: "POP" }
  | { op: "HALT" };

export interface CompiledFunction {
  name: string;
  params: string[];
  entryAddr: number;
}

export interface CompiledTest {
  name: string;
  entryAddr: number;
  line: number;
  file?: string;
}

export interface BytecodeProgram {
  instructions: OpCode[];
  lineMap?: number[];
  fileMap?: (string | undefined)[];
  startEntry: number;
  functions: Record<string, CompiledFunction>;
  tests?: CompiledTest[];
  assets?: Record<string, string>;
  sceneMode?: "console" | "website";
}

export interface DiwaTestResult {
  name: string;
  passed: boolean;
  line: number;
  file?: string;
  durationMs: number;
  logs: string[];
  error?: string;
}

export type DiwaValue =
  | number
  | string
  | boolean
  | null
  | DiwaValue[]
  | { [key: string]: DiwaValue };

export interface CompileOptions {
  files?: Record<string, string>;
}

export type RuntimeErrorKind =
  | "division_by_zero"
  | "modulo_by_zero"
  | "index_out_of_bounds"
  | "missing_key"
  | "invalid_index_target"
  | "invalid_number_conversion"
  | "stack_overflow"
  | "infinite_loop"
  | "custom_error"
  | "assertion_failed";

export interface DiwaRuntimeError {
  kind: RuntimeErrorKind;
  line: number;
  file?: string;
  message: string;
  hint: string;
  variables: Record<string, DiwaValue>;
}

export type TargetArch = "x86_64" | "arm64" | "wasm32" | "llvm_ir";

export interface MachineCodeSection {
  arch: TargetArch;
  label: string;
  abi: string;
  assembly: string;
  hexDump: string;
  byteSize: number;
  wasmBytes?: Uint8Array;
}

export interface CompileError {
  line: number;
  column: number;
  file?: string;
  message: string;
}

export interface CustomDialectAlias {
  alias: string;
  target: string;
  resolvedKind: "keyword" | "builtin" | "ident";
  resolvedTo: string;
  line: number;
}

export interface CompileResult {
  success: boolean;
  errors: CompileError[];
  warnings?: CompileError[];
  tokens: Token[];
  detectedLanguages: string[];
  customAliases: CustomDialectAlias[];
  ast: ProgramAST | null;
  sceneMode?: "console" | "website";
  irText: string;
  bytecode: BytecodeProgram | null;
  targets: Record<TargetArch, MachineCodeSection>;
  metrics: {
    tokenCount: number;
    irLines: number;
    instructionCount: number;
    compileTimeMs: number;
  };
}
