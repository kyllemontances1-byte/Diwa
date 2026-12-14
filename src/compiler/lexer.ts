import type { CustomDialectAlias, Token, TokenType } from "./types";

interface KeywordEntry {
  type: TokenType;
  lang: string;
  canonicalValue?: string;
}

// Native polyglot keyword table across Tagalog, Cebuano, English, Spanish, Japanese (romaji & kana), French, German, Indonesian
export const POLYGLOT_KEYWORDS: Record<string, KeywordEntry> = {
  // Custom Dialect Macro declarations
  salita: { type: "MACRO", lang: "Tagalog" },
  kataga: { type: "MACRO", lang: "Tagalog" },
  alias: { type: "MACRO", lang: "Universal" },
  pulong: { type: "MACRO", lang: "Cebuano / Hiligaynon" },
  sao: { type: "MACRO", lang: "Ilocano" },

  // Scene mode
  eksena: { type: "SCENE", lang: "Tagalog" },
  tagpo: { type: "SCENE", lang: "Tagalog" },
  scene: { type: "SCENE", lang: "English" },
  escena: { type: "SCENE", lang: "Español" },
  bamen: { type: "SCENE", lang: "日本語" },
  場面: { type: "SCENE", lang: "日本語" },
  scène: { type: "SCENE", lang: "Français" },
  szene: { type: "SCENE", lang: "Deutsch" },
  adegan: { type: "SCENE", lang: "Bahasa" },

  // Website Mode interactive button keyword
  pindutan: { type: "BUTTON", lang: "Tagalog" },
  boton: { type: "BUTTON", lang: "Español" },
  botan: { type: "BUTTON", lang: "日本語" },
  tombol: { type: "BUTTON", lang: "Bahasa" },

  // Variable declaration
  baryabol: { type: "VAR", lang: "Tagalog" },
  tandaan: { type: "VAR", lang: "Tagalog" },
  ilagay: { type: "VAR", lang: "Tagalog" },
  butang: { type: "VAR", lang: "Cebuano" },
  let: { type: "VAR", lang: "English" },
  var: { type: "VAR", lang: "English" },
  variable: { type: "VAR", lang: "Español" },
  sea: { type: "VAR", lang: "Español" },
  hensu: { type: "VAR", lang: "日本語" },
  変数: { type: "VAR", lang: "日本語" },
  soit: { type: "VAR", lang: "Français" },
  sei: { type: "VAR", lang: "Deutsch" },
  tetapkan: { type: "VAR", lang: "Bahasa" },

  // Type hints (optional static type annotations)
  numero: { type: "TYPE_HINT", lang: "Tagalog", canonicalValue: "number" },
  number: { type: "TYPE_HINT", lang: "English", canonicalValue: "number" },
  num: { type: "TYPE_HINT", lang: "English", canonicalValue: "number" },
  int: { type: "TYPE_HINT", lang: "English", canonicalValue: "number" },
  float: { type: "TYPE_HINT", lang: "English", canonicalValue: "number" },

  teksto: { type: "TYPE_HINT", lang: "Tagalog", canonicalValue: "string" },
  texto: { type: "TYPE_HINT", lang: "Español", canonicalValue: "string" },
  string: { type: "TYPE_HINT", lang: "English", canonicalValue: "string" },
  str: { type: "TYPE_HINT", lang: "English", canonicalValue: "string" },
  text: { type: "TYPE_HINT", lang: "English", canonicalValue: "string" },

  totoo_ba: { type: "TYPE_HINT", lang: "Tagalog", canonicalValue: "boolean" },
  bool: { type: "TYPE_HINT", lang: "English", canonicalValue: "boolean" },
  boolean: { type: "TYPE_HINT", lang: "English", canonicalValue: "boolean" },
  booleano: { type: "TYPE_HINT", lang: "Español", canonicalValue: "boolean" },

  listahan: { type: "TYPE_HINT", lang: "Tagalog", canonicalValue: "list" },
  lista: { type: "TYPE_HINT", lang: "Tagalog", canonicalValue: "list" },
  list: { type: "TYPE_HINT", lang: "English", canonicalValue: "list" },
  array: { type: "TYPE_HINT", lang: "English", canonicalValue: "list" },

  talaan: { type: "TYPE_HINT", lang: "Tagalog", canonicalValue: "dict" },
  diksyonaryo: { type: "TYPE_HINT", lang: "Tagalog", canonicalValue: "dict" },
  dict: { type: "TYPE_HINT", lang: "English", canonicalValue: "dict" },
  mapa: { type: "TYPE_HINT", lang: "Español", canonicalValue: "dict" },
  diccionario: { type: "TYPE_HINT", lang: "Español", canonicalValue: "dict" },

  // Function declaration
  gawa: { type: "FN", lang: "Tagalog" },
  gawin: { type: "FN", lang: "Tagalog" },
  tungkulin: { type: "FN", lang: "Tagalog" },
  buhaton: { type: "FN", lang: "Cebuano" },
  def: { type: "FN", lang: "Python" },
  fn: { type: "FN", lang: "English" },
  func: { type: "FN", lang: "English" },
  funcion: { type: "FN", lang: "Español" },
  función: { type: "FN", lang: "Español" },
  kansu: { type: "FN", lang: "日本語" },
  関数: { type: "FN", lang: "日本語" },
  fonction: { type: "FN", lang: "Français" },
  funktion: { type: "FN", lang: "Deutsch" },
  fungsi: { type: "FN", lang: "Bahasa" },

  // Function invocation
  tawag: { type: "CALL", lang: "Tagalog" },
  tawagin: { type: "CALL", lang: "Tagalog" },
  call: { type: "CALL", lang: "English" },
  llamar: { type: "CALL", lang: "Español" },
  yobu: { type: "CALL", lang: "日本語" },
  appeler: { type: "CALL", lang: "Français" },
  aufrufen: { type: "CALL", lang: "Deutsch" },
  panggil: { type: "CALL", lang: "Bahasa" },

  // Unit tests (subok / test blocks)
  subok: { type: "TEST", lang: "Tagalog" },
  test: { type: "TEST", lang: "English" },
  prueba: { type: "TEST", lang: "Español" },
  tesuto: { type: "TEST", lang: "日本語" },
  uji: { type: "TEST", lang: "Bahasa" },

  // Conditionals
  kung: { type: "IF", lang: "Tagalog" },
  kapag: { type: "IF", lang: "Tagalog" },
  kon: { type: "IF", lang: "Cebuano" },
  if: { type: "IF", lang: "English" },
  si: { type: "IF", lang: "Español" },
  moshi: { type: "IF", lang: "日本語" },
  もし: { type: "IF", lang: "日本語" },
  wenn: { type: "IF", lang: "Deutsch" },
  jika: { type: "IF", lang: "Bahasa" },

  elif: { type: "ELIF", lang: "Python" },
  kundi_kung: { type: "ELIF", lang: "Tagalog" },
  kung_hindi_kung: { type: "ELIF", lang: "Tagalog" },

  kundi: { type: "ELSE", lang: "Tagalog" },
  kung_hindi: { type: "ELSE", lang: "Tagalog" },
  kapag_hindi: { type: "ELSE", lang: "Tagalog" },
  kaysa: { type: "ELSE", lang: "Tagalog" },
  kundi_man: { type: "ELSE", lang: "Cebuano" },
  else: { type: "ELSE", lang: "English" },
  sino: { type: "ELSE", lang: "Español" },
  sinon: { type: "ELSE", lang: "Français" },
  soreigai: { type: "ELSE", lang: "日本語" },
  sonst: { type: "ELSE", lang: "Deutsch" },
  lainnya: { type: "ELSE", lang: "Bahasa" },

  // Pattern Matching & Error Handling
  piliin: { type: "MATCH", lang: "Tagalog" },
  match: { type: "MATCH", lang: "English" },
  switch: { type: "MATCH", lang: "English" },
  elegir: { type: "MATCH", lang: "Español" },
  erabu: { type: "MATCH", lang: "日本語" },
  一致: { type: "MATCH", lang: "日本語" },
  choisir: { type: "MATCH", lang: "Français" },
  wähle: { type: "MATCH", lang: "Deutsch" },
  pilih: { type: "MATCH", lang: "Bahasa" },

  kaso: { type: "CASE", lang: "Tagalog" },
  case: { type: "CASE", lang: "English" },
  caso: { type: "CASE", lang: "Español" },
  baai: { type: "CASE", lang: "日本語" },
  cas: { type: "CASE", lang: "Français" },
  fall: { type: "CASE", lang: "Deutsch" },
  kasus: { type: "CASE", lang: "Bahasa" },

  iba_pa: { type: "DEFAULT", lang: "Tagalog" },
  default: { type: "DEFAULT", lang: "English" },
  defecto: { type: "DEFAULT", lang: "Español" },
  sonota: { type: "DEFAULT", lang: "日本語" },
  défaut: { type: "DEFAULT", lang: "Français" },
  standard: { type: "DEFAULT", lang: "Deutsch" },
  lain_lain: { type: "DEFAULT", lang: "Bahasa" },

  subukan: { type: "TRY", lang: "Tagalog" },
  try: { type: "TRY", lang: "English" },
  intentar: { type: "TRY", lang: "Español" },
  tamesu: { type: "TRY", lang: "日本語" },
  essayer: { type: "TRY", lang: "Français" },
  versuchen: { type: "TRY", lang: "Deutsch" },
  coba: { type: "TRY", lang: "Bahasa" },

  saluhin: { type: "CATCH", lang: "Tagalog" },
  kapag_may_error: { type: "CATCH", lang: "Tagalog" },
  catch: { type: "CATCH", lang: "English" },
  except: { type: "CATCH", lang: "Python" },
  capturar: { type: "CATCH", lang: "Español" },
  toraeru: { type: "CATCH", lang: "日本語" },
  attraper: { type: "CATCH", lang: "Français" },
  fangen: { type: "CATCH", lang: "Deutsch" },
  tangkap: { type: "CATCH", lang: "Bahasa" },

  ihagis: { type: "THROW", lang: "Tagalog" },
  itapon: { type: "THROW", lang: "Tagalog" },
  throw: { type: "THROW", lang: "English" },
  raise: { type: "THROW", lang: "Python" },
  lanzar: { type: "THROW", lang: "Español" },
  nageru: { type: "THROW", lang: "日本語" },
  lempar: { type: "THROW", lang: "Bahasa" },

  // Loops
  habang: { type: "WHILE", lang: "Tagalog" },
  samantalang: { type: "WHILE", lang: "Tagalog" },
  samtang: { type: "WHILE", lang: "Cebuano" },
  while: { type: "WHILE", lang: "English" },
  mientras: { type: "WHILE", lang: "Español" },
  aida: { type: "WHILE", lang: "日本語" },
  tantque: { type: "WHILE", lang: "Français" },
  solange: { type: "WHILE", lang: "Deutsch" },
  selama: { type: "WHILE", lang: "Bahasa" },

  ulitin: { type: "REPEAT", lang: "Tagalog" },
  balikon: { type: "REPEAT", lang: "Cebuano" },
  repeat: { type: "REPEAT", lang: "English" },
  repetir: { type: "REPEAT", lang: "Español" },
  kuri: { type: "REPEAT", lang: "日本語" },
  répéter: { type: "REPEAT", lang: "Français" },
  wiederhole: { type: "REPEAT", lang: "Deutsch" },
  ulangi: { type: "REPEAT", lang: "Bahasa" },

  para_sa: { type: "FOREACH", lang: "Tagalog" },
  bawat_isa: { type: "FOREACH", lang: "Tagalog" },
  alang_sa: { type: "FOREACH", lang: "Cebuano" },
  for: { type: "FOREACH", lang: "English" },
  foreach: { type: "FOREACH", lang: "English" },
  cada: { type: "FOREACH", lang: "Español" },
  pour: { type: "FOREACH", lang: "Français" },
  für: { type: "FOREACH", lang: "Deutsch" },
  untuk: { type: "FOREACH", lang: "Bahasa" },

  sa: { type: "IN", lang: "Tagalog" },
  in: { type: "IN", lang: "English" },
  en: { type: "IN", lang: "Español" },
  dans: { type: "IN", lang: "Français" },
  dalam: { type: "IN", lang: "Bahasa" },
  naka: { type: "IN", lang: "日本語" },

  // Range loop bounds
  mula: { type: "FROM", lang: "Tagalog" },
  gikan: { type: "FROM", lang: "Cebuano" },
  from: { type: "FROM", lang: "English" },
  desde: { type: "FROM", lang: "Español" },
  kara: { type: "FROM", lang: "日本語" },
  depuis: { type: "FROM", lang: "Français" },
  von: { type: "FROM", lang: "Deutsch" },
  dari: { type: "FROM", lang: "Bahasa" },

  hanggang: { type: "TO", lang: "Tagalog" },
  hangtod: { type: "TO", lang: "Cebuano" },
  to: { type: "TO", lang: "English" },
  hasta: { type: "TO", lang: "Español" },
  made: { type: "TO", lang: "日本語" },
  jusqua: { type: "TO", lang: "Français" },
  bis: { type: "TO", lang: "Deutsch" },
  sampai: { type: "TO", lang: "Bahasa" },

  hakbang: { type: "STEP", lang: "Tagalog" },
  lakang: { type: "STEP", lang: "Cebuano" },
  step: { type: "STEP", lang: "English" },
  paso: { type: "STEP", lang: "Español" },
  kizami: { type: "STEP", lang: "日本語" },
  pas: { type: "STEP", lang: "Français" },
  schritt: { type: "STEP", lang: "Deutsch" },
  langkah: { type: "STEP", lang: "Bahasa" },

  // Struct blueprints & instantiation
  anyo: { type: "STRUCT", lang: "Tagalog" },
  balangkas: { type: "STRUCT", lang: "Tagalog" },
  struct: { type: "STRUCT", lang: "English" },
  blueprint: { type: "STRUCT", lang: "English" },
  estructura: { type: "STRUCT", lang: "Español" },
  kouzou: { type: "STRUCT", lang: "日本語" },
  structure: { type: "STRUCT", lang: "Français" },
  struktur: { type: "STRUCT", lang: "Bahasa" },

  bagong: { type: "NEW", lang: "Tagalog" },
  new: { type: "NEW", lang: "English" },
  nuevo: { type: "NEW", lang: "Español" },
  atarashii: { type: "NEW", lang: "日本語" },
  nouveau: { type: "NEW", lang: "Français" },
  neu: { type: "NEW", lang: "Deutsch" },
  baru: { type: "NEW", lang: "Bahasa" },

  // Offline multi-file import
  gamitin: { type: "IMPORT", lang: "Tagalog" },
  import: { type: "IMPORT", lang: "English" },
  include: { type: "IMPORT", lang: "English" },
  importar: { type: "IMPORT", lang: "Español" },
  usar: { type: "IMPORT", lang: "Español" },
  yomu: { type: "IMPORT", lang: "日本語" },
  torikomu: { type: "IMPORT", lang: "日本語" },
  importer: { type: "IMPORT", lang: "Français" },
  importieren: { type: "IMPORT", lang: "Deutsch" },
  impor: { type: "IMPORT", lang: "Bahasa" },
  gunakan: { type: "IMPORT", lang: "Bahasa" },

  // Return & Pass
  ibalik: { type: "RETURN", lang: "Tagalog" },
  isuli: { type: "RETURN", lang: "Cebuano" },
  return: { type: "RETURN", lang: "English" },
  retornar: { type: "RETURN", lang: "Español" },
  modosu: { type: "RETURN", lang: "日本語" },
  retour: { type: "RETURN", lang: "Français" },
  zurück: { type: "RETURN", lang: "Deutsch" },
  kembali: { type: "RETURN", lang: "Bahasa" },
  pass: { type: "PASS", lang: "Python" },
  laktaw: { type: "PASS", lang: "Tagalog" },

  // Loop control (break / continue)
  hinto: { type: "BREAK", lang: "Tagalog" },
  huminto: { type: "BREAK", lang: "Tagalog" },
  tigil: { type: "BREAK", lang: "Tagalog" },
  break: { type: "BREAK", lang: "English" },
  romper: { type: "BREAK", lang: "Español" },
  yamete: { type: "BREAK", lang: "日本語" },
  berhenti: { type: "BREAK", lang: "Bahasa" },

  hinto_lahat: { type: "BREAK_ALL", lang: "Tagalog" },
  tigil_lahat: { type: "BREAK_ALL", lang: "Tagalog" },
  break_all: { type: "BREAK_ALL", lang: "English" },
  exit_all: { type: "BREAK_ALL", lang: "English" },
  romper_todo: { type: "BREAK_ALL", lang: "Español" },
  subete_yamete: { type: "BREAK_ALL", lang: "日本語" },
  berhenti_semua: { type: "BREAK_ALL", lang: "Bahasa" },

  tuloy: { type: "CONTINUE", lang: "Tagalog" },
  magpatuloy: { type: "CONTINUE", lang: "Tagalog" },
  continue: { type: "CONTINUE", lang: "English" },
  continuar: { type: "CONTINUE", lang: "Español" },
  tsuzukeru: { type: "CONTINUE", lang: "日本語" },
  lanjut: { type: "CONTINUE", lang: "Bahasa" },

  // Booleans & Null
  tama: { type: "BOOL", lang: "Tagalog", canonicalValue: "true" },
  tinuod: { type: "BOOL", lang: "Cebuano", canonicalValue: "true" },
  true: { type: "BOOL", lang: "English", canonicalValue: "true" },
  verdadero: { type: "BOOL", lang: "Español", canonicalValue: "true" },
  shin: { type: "BOOL", lang: "日本語", canonicalValue: "true" },
  vrai: { type: "BOOL", lang: "Français", canonicalValue: "true" },
  benar: { type: "BOOL", lang: "Bahasa", canonicalValue: "true" },

  mali: { type: "BOOL", lang: "Tagalog", canonicalValue: "false" },
  bakak: { type: "BOOL", lang: "Cebuano", canonicalValue: "false" },
  false: { type: "BOOL", lang: "English", canonicalValue: "false" },
  falso: { type: "BOOL", lang: "Español", canonicalValue: "false" },
  gi: { type: "BOOL", lang: "日本語", canonicalValue: "false" },
  faux: { type: "BOOL", lang: "Français", canonicalValue: "false" },
  salah: { type: "BOOL", lang: "Bahasa", canonicalValue: "false" },

  wala: { type: "NULL", lang: "Tagalog", canonicalValue: "null" },
  walang_laman: { type: "NULL", lang: "Tagalog", canonicalValue: "null" },
  null: { type: "NULL", lang: "English", canonicalValue: "null" },
  none: { type: "NULL", lang: "English", canonicalValue: "null" },
  nulo: { type: "NULL", lang: "Español", canonicalValue: "null" },
  nada: { type: "NULL", lang: "Español", canonicalValue: "null" },
  mu: { type: "NULL", lang: "日本語", canonicalValue: "null" },
  無: { type: "NULL", lang: "日本語", canonicalValue: "null" },
  nashi: { type: "NULL", lang: "日本語", canonicalValue: "null" },
  nul: { type: "NULL", lang: "Français", canonicalValue: "null" },
  kosong: { type: "NULL", lang: "Bahasa", canonicalValue: "null" },

  // Word operators
  at: { type: "OP", lang: "Tagalog", canonicalValue: "&&" },
  hindi: { type: "OP", lang: "Tagalog", canonicalValue: "!" },
  and: { type: "OP", lang: "English", canonicalValue: "&&" },
  or: { type: "OP", lang: "English", canonicalValue: "||" },
  not: { type: "OP", lang: "English", canonicalValue: "!" },
};

// Multilingual built-in identifier normalization map -> canonical VM intrinsic name
export const BUILTIN_ALIASES: Record<string, { canonical: string; lang: string }> = {
  // Math & console
  ipakita: { canonical: "print", lang: "Tagalog" },
  sabihin: { canonical: "print", lang: "Tagalog" },
  pakita: { canonical: "print", lang: "Cebuano" },
  print: { canonical: "print", lang: "English" },
  mostrar: { canonical: "print", lang: "Español" },
  hyouji: { canonical: "print", lang: "日本語" },
  表示: { canonical: "print", lang: "日本語" },
  afficher: { canonical: "print", lang: "Français" },
  ausgeben: { canonical: "print", lang: "Deutsch" },
  tampilkan: { canonical: "print", lang: "Bahasa" },

  sin: { canonical: "sin", lang: "Universal" },
  sine: { canonical: "sin", lang: "English" },
  seno: { canonical: "sin", lang: "Tagalog" },
  seigen: { canonical: "sin", lang: "日本語" },
  sinus: { canonical: "sin", lang: "Bahasa" },

  cos: { canonical: "cos", lang: "Universal" },
  cosine: { canonical: "cos", lang: "English" },
  koseno: { canonical: "cos", lang: "Tagalog" },
  coseno: { canonical: "cos", lang: "Español" },
  yogen: { canonical: "cos", lang: "日本語" },
  cosinus: { canonical: "cos", lang: "Bahasa" },

  abs: { canonical: "abs", lang: "Universal" },
  positibo: { canonical: "abs", lang: "Tagalog" },
  ganap: { canonical: "abs", lang: "Tagalog" },
  absoluto: { canonical: "abs", lang: "Español" },
  zettaichi: { canonical: "abs", lang: "日本語" },
  mutlak: { canonical: "abs", lang: "Bahasa" },

  sqrt: { canonical: "sqrt", lang: "Universal" },
  ugat: { canonical: "sqrt", lang: "Tagalog" },
  raiz: { canonical: "sqrt", lang: "Español" },
  raíz: { canonical: "sqrt", lang: "Español" },
  heihoukon: { canonical: "sqrt", lang: "日本語" },
  akar: { canonical: "sqrt", lang: "Bahasa" },

  min: { canonical: "min", lang: "Universal" },
  pinakamababa: { canonical: "min", lang: "Tagalog" },
  mas_maliit: { canonical: "min", lang: "Tagalog" },
  minimo: { canonical: "min", lang: "Español" },
  mínimo: { canonical: "min", lang: "Español" },
  saishou: { canonical: "min", lang: "日本語" },
  terkecil: { canonical: "min", lang: "Bahasa" },

  max: { canonical: "max", lang: "Universal" },
  pinakamataas: { canonical: "max", lang: "Tagalog" },
  mas_malaki: { canonical: "max", lang: "Tagalog" },
  maximo: { canonical: "max", lang: "Español" },
  máximo: { canonical: "max", lang: "Español" },
  saidai: { canonical: "max", lang: "日本語" },
  terbesar: { canonical: "max", lang: "Bahasa" },

  clamp: { canonical: "clamp", lang: "Universal" },
  ikulong: { canonical: "clamp", lang: "Tagalog" },
  limitar: { canonical: "clamp", lang: "Español" },
  seigen_hani: { canonical: "clamp", lang: "日本語" },
  batasi: { canonical: "clamp", lang: "Bahasa" },

  floor: { canonical: "floor", lang: "Universal" },
  ibaba: { canonical: "floor", lang: "Tagalog" },
  ibabang_buo: { canonical: "floor", lang: "Tagalog" },
  suelo: { canonical: "floor", lang: "Español" },
  redondear_abajo: { canonical: "floor", lang: "Español" },
  kirisute: { canonical: "floor", lang: "日本語" },
  bulatkan_bawah: { canonical: "floor", lang: "Bahasa" },

  round: { canonical: "round", lang: "Universal" },
  bilugin: { canonical: "round", lang: "Tagalog" },
  pinakamalapit: { canonical: "round", lang: "Tagalog" },
  redondear: { canonical: "round", lang: "Español" },
  shishagonyuu: { canonical: "round", lang: "日本語" },
  bulatkan: { canonical: "round", lang: "Bahasa" },

  pow: { canonical: "pow", lang: "Universal" },
  lakas: { canonical: "pow", lang: "Tagalog" },
  taas_bilang: { canonical: "pow", lang: "Tagalog" },
  potencia: { canonical: "pow", lang: "Español" },
  ruijou: { canonical: "pow", lang: "日本語" },
  pangkat: { canonical: "pow", lang: "Bahasa" },

  ceil: { canonical: "ceil", lang: "Universal" },
  itaas: { canonical: "ceil", lang: "Tagalog" },
  itaas_buo: { canonical: "ceil", lang: "Tagalog" },
  techo: { canonical: "ceil", lang: "Español" },
  kiriage: { canonical: "ceil", lang: "日本語" },
  bulatkan_atas: { canonical: "ceil", lang: "Bahasa" },

  tan: { canonical: "tan", lang: "Universal" },
  tangent: { canonical: "tan", lang: "English" },
  tangente: { canonical: "tan", lang: "Español" },
  seisetsu: { canonical: "tan", lang: "日本語" },
  tangen: { canonical: "tan", lang: "Bahasa" },

  log: { canonical: "log", lang: "Universal" },
  logaritmo: { canonical: "log", lang: "Tagalog" },
  taisu: { canonical: "log", lang: "日本語" },
  logaritma: { canonical: "log", lang: "Bahasa" },

  random_numero: { canonical: "rand", lang: "Tagalog" },
  tsamba: { canonical: "rand", lang: "Tagalog" },
  rand: { canonical: "rand", lang: "English" },
  aleatorio: { canonical: "rand", lang: "Español" },
  ransu: { canonical: "rand", lang: "日本語" },
  acak: { canonical: "rand", lang: "Bahasa" },

  buong_tsamba: { canonical: "rand_int", lang: "Tagalog" },
  rand_int: { canonical: "rand_int", lang: "English" },
  randint: { canonical: "rand_int", lang: "English" },
  aleatorio_entero: { canonical: "rand_int", lang: "Español" },
  seisu_ransu: { canonical: "rand_int", lang: "日本語" },
  acak_bulat: { canonical: "rand_int", lang: "Bahasa" },

  // Type Conversions
  gawing_numero: { canonical: "to_number", lang: "Tagalog" },
  numero_mula: { canonical: "to_number", lang: "Tagalog" },
  to_number: { canonical: "to_number", lang: "English" },
  to_num: { canonical: "to_number", lang: "English" },
  a_numero: { canonical: "to_number", lang: "Español" },
  suuchi: { canonical: "to_number", lang: "日本語" },
  en_nombre: { canonical: "to_number", lang: "Français" },
  ke_angka: { canonical: "to_number", lang: "Bahasa" },

  gawing_teksto: { canonical: "to_text", lang: "Tagalog" },
  teksto_mula: { canonical: "to_text", lang: "Tagalog" },
  to_text: { canonical: "to_text", lang: "English" },
  to_string: { canonical: "to_text", lang: "English" },
  a_texto: { canonical: "to_text", lang: "Español" },
  moji: { canonical: "to_text", lang: "日本語" },
  en_texte: { canonical: "to_text", lang: "Français" },
  ke_teks: { canonical: "to_text", lang: "Bahasa" },

  // Lists / Arrays
  bilang: { canonical: "len", lang: "Tagalog" },
  haba: { canonical: "len", lang: "Tagalog" },
  len: { canonical: "len", lang: "English" },
  length: { canonical: "len", lang: "English" },
  longitud: { canonical: "len", lang: "Español" },
  nagasa: { canonical: "len", lang: "日本語" },
  panjang: { canonical: "len", lang: "Bahasa" },

  idagdag: { canonical: "push", lang: "Tagalog" },
  push: { canonical: "push", lang: "English" },
  append: { canonical: "push", lang: "English" },
  agregar: { canonical: "push", lang: "Español" },
  tsuika: { canonical: "push", lang: "日本語" },
  tambah: { canonical: "push", lang: "Bahasa" },

  alisin: { canonical: "pop", lang: "Tagalog" },
  pop: { canonical: "pop", lang: "English" },
  quitar: { canonical: "pop", lang: "Español" },
  toridasu: { canonical: "pop", lang: "日本語" },
  keluarkan: { canonical: "pop", lang: "Bahasa" },

  laman: { canonical: "contains", lang: "Tagalog" },
  mayroon: { canonical: "contains", lang: "Tagalog" },
  contains: { canonical: "contains", lang: "English" },
  includes: { canonical: "contains", lang: "English" },
  contiene: { canonical: "contains", lang: "Español" },
  fukumu: { canonical: "contains", lang: "日本語" },
  memuat: { canonical: "contains", lang: "Bahasa" },

  hati: { canonical: "split", lang: "Tagalog" },
  split: { canonical: "split", lang: "English" },
  dividir: { canonical: "split", lang: "Español" },
  bunkatsu: { canonical: "split", lang: "日本語" },
  pisah: { canonical: "split", lang: "Bahasa" },

  dugtong: { canonical: "join", lang: "Tagalog" },
  join: { canonical: "join", lang: "English" },
  unir: { canonical: "join", lang: "Español" },
  ketsugou: { canonical: "join", lang: "日本語" },
  gabung: { canonical: "join", lang: "Bahasa" },

  // String & list utilities
  malaki: { canonical: "upper", lang: "Tagalog" },
  upper: { canonical: "upper", lang: "English" },
  uppercase: { canonical: "upper", lang: "English" },
  mayusculas: { canonical: "upper", lang: "Español" },
  oomoji: { canonical: "upper", lang: "日本語" },
  huruf_besar: { canonical: "upper", lang: "Bahasa" },

  maliit: { canonical: "lower", lang: "Tagalog" },
  lower: { canonical: "lower", lang: "English" },
  lowercase: { canonical: "lower", lang: "English" },
  minusculas: { canonical: "lower", lang: "Español" },
  komoji: { canonical: "lower", lang: "日本語" },
  huruf_kecil: { canonical: "lower", lang: "Bahasa" },

  linisin_teksto: { canonical: "trim", lang: "Tagalog" },
  trim: { canonical: "trim", lang: "English" },
  strip: { canonical: "trim", lang: "English" },
  recortar: { canonical: "trim", lang: "Español" },
  torimu: { canonical: "trim", lang: "日本語" },
  pangkas: { canonical: "trim", lang: "Bahasa" },

  palitan: { canonical: "replace", lang: "Tagalog" },
  replace: { canonical: "replace", lang: "English" },
  reemplazar: { canonical: "replace", lang: "Español" },
  okikae: { canonical: "replace", lang: "日本語" },
  gantikan: { canonical: "replace", lang: "Bahasa" },

  ayusin: { canonical: "sort", lang: "Tagalog" },
  sort: { canonical: "sort", lang: "English" },
  ordenar: { canonical: "sort", lang: "Español" },
  narabekae: { canonical: "sort", lang: "日本語" },
  urutkan: { canonical: "sort", lang: "Bahasa" },

  baligtarin: { canonical: "reverse", lang: "Tagalog" },
  reverse: { canonical: "reverse", lang: "English" },
  invertir: { canonical: "reverse", lang: "Español" },
  gyaku: { canonical: "reverse", lang: "日本語" },
  balik: { canonical: "reverse", lang: "Bahasa" },

  mga_susi: { canonical: "keys", lang: "Tagalog" },
  keys: { canonical: "keys", lang: "English" },
  llaves: { canonical: "keys", lang: "Español" },
  kagi: { canonical: "keys", lang: "日本語" },
  kunci: { canonical: "keys", lang: "Bahasa" },

  gumawa_talaan: { canonical: "make_dict", lang: "Tagalog" },
  bagong_talaan: { canonical: "make_dict", lang: "Tagalog" },
  make_dict: { canonical: "make_dict", lang: "English" },
  new_dict: { canonical: "make_dict", lang: "English" },
  crear_mapa: { canonical: "make_dict", lang: "Español" },
  jisho_tsukuru: { canonical: "make_dict", lang: "日本語" },
  buat_kamus: { canonical: "make_dict", lang: "Bahasa" },

  gumawa_listahan: { canonical: "make_list", lang: "Tagalog" },
  make_list: { canonical: "make_list", lang: "English" },
  new_list: { canonical: "make_list", lang: "English" },
  crear_lista: { canonical: "make_list", lang: "Español" },
  risuto_tsukuru: { canonical: "make_list", lang: "日本語" },
  buat_daftar: { canonical: "make_list", lang: "Bahasa" },

  hanapin: { canonical: "index_of", lang: "Tagalog" },
  hanapin_sa: { canonical: "index_of", lang: "Tagalog" },
  index_of: { canonical: "index_of", lang: "English" },
  find: { canonical: "index_of", lang: "English" },
  buscar: { canonical: "index_of", lang: "Español" },
  indice_de: { canonical: "index_of", lang: "Español" },
  kensaku: { canonical: "index_of", lang: "日本語" },
  cari: { canonical: "index_of", lang: "Bahasa" },

  nagsisimula_sa: { canonical: "starts_with", lang: "Tagalog" },
  simula_sa: { canonical: "starts_with", lang: "Tagalog" },
  starts_with: { canonical: "starts_with", lang: "English" },
  empieza_con: { canonical: "starts_with", lang: "Español" },
  kaishi_suru: { canonical: "starts_with", lang: "日本語" },
  mulai_dengan: { canonical: "starts_with", lang: "Bahasa" },

  nagtatapos_sa: { canonical: "ends_with", lang: "Tagalog" },
  tapos_sa: { canonical: "ends_with", lang: "Tagalog" },
  ends_with: { canonical: "ends_with", lang: "English" },
  termina_con: { canonical: "ends_with", lang: "Español" },
  owaru: { canonical: "ends_with", lang: "日本語" },
  akhiri_dengan: { canonical: "ends_with", lang: "Bahasa" },

  saklaw: { canonical: "range", lang: "Tagalog" },
  hanay_bilang: { canonical: "range", lang: "Tagalog" },
  range: { canonical: "range", lang: "English" },
  rango: { canonical: "range", lang: "Español" },
  hani: { canonical: "range", lang: "日本語" },
  rentang: { canonical: "range", lang: "Bahasa" },

  // Filesystem, Input, Linux Sandbox, Dispatch & Help
  basahin: { canonical: "read", lang: "Tagalog" },
  basahin_file: { canonical: "read", lang: "Tagalog" },
  read: { canonical: "read", lang: "English" },
  read_file: { canonical: "read", lang: "English" },
  leer: { canonical: "read", lang: "Español" },
  yomikomu: { canonical: "read", lang: "日本語" },
  baca: { canonical: "read", lang: "Bahasa" },

  buksan: { canonical: "open_file", lang: "Tagalog" },
  buksan_file: { canonical: "open_file", lang: "Tagalog" },
  open_file: { canonical: "open_file", lang: "English" },
  open: { canonical: "open_file", lang: "English" },
  abrir: { canonical: "open_file", lang: "Español" },
  hiraku: { canonical: "open_file", lang: "日本語" },
  buka: { canonical: "open_file", lang: "Bahasa" },

  isulat: { canonical: "write", lang: "Tagalog" },
  isulat_sa: { canonical: "write", lang: "Tagalog" },
  write: { canonical: "write", lang: "English" },
  write_file: { canonical: "write", lang: "English" },
  escribir: { canonical: "write", lang: "Español" },
  kaku: { canonical: "write", lang: "日本語" },
  tulis: { canonical: "write", lang: "Bahasa" },

  takbo_linux: { canonical: "run_linux", lang: "Tagalog" },
  run_linux: { canonical: "run_linux", lang: "English" },
  linux: { canonical: "run_linux", lang: "Universal" },
  ejecutar_linux: { canonical: "run_linux", lang: "Español" },
  linux_jikkou: { canonical: "run_linux", lang: "日本語" },
  jalankan_linux: { canonical: "run_linux", lang: "Bahasa" },

  punta: { canonical: "goto_target", lang: "Tagalog" },
  pumunta: { canonical: "goto_target", lang: "Tagalog" },
  goto: { canonical: "goto_target", lang: "English" },
  go_to: { canonical: "goto_target", lang: "English" },
  ir_a: { canonical: "goto_target", lang: "Español" },
  iku: { canonical: "goto_target", lang: "日本語" },
  pergi: { canonical: "goto_target", lang: "Bahasa" },

  takbo: { canonical: "run_fn", lang: "Tagalog" },
  patakbuhin: { canonical: "run_fn", lang: "Tagalog" },
  run: { canonical: "run_fn", lang: "English" },
  ejecutar: { canonical: "run_fn", lang: "Español" },
  jikkou: { canonical: "run_fn", lang: "日本語" },
  jalankan: { canonical: "run_fn", lang: "Bahasa" },

  tulong: { canonical: "help", lang: "Tagalog" },
  saklolo: { canonical: "help", lang: "Tagalog" },
  guro: { canonical: "help", lang: "Tagalog" },
  help: { canonical: "help", lang: "English" },
  teach: { canonical: "help", lang: "English" },
  ayuda: { canonical: "help", lang: "Español" },
  explicar: { canonical: "help", lang: "Español" },
  tasukete: { canonical: "help", lang: "日本語" },
  oshiete: { canonical: "help", lang: "日本語" },
  bantuan: { canonical: "help", lang: "Bahasa" },
  ajari: { canonical: "help", lang: "Bahasa" },

  // Interactive Console Input
  magtanong: { canonical: "input", lang: "Tagalog" },
  tanong: { canonical: "input", lang: "Tagalog" },
  input: { canonical: "input", lang: "English" },
  ask: { canonical: "input", lang: "English" },
  preguntar: { canonical: "input", lang: "Español" },
  kiku: { canonical: "input", lang: "日本語" },
  tanya: { canonical: "input", lang: "Bahasa" },

  // Instant key press
  kunin_pindot: { canonical: "get_key", lang: "Tagalog" },
  pindot: { canonical: "get_key", lang: "Tagalog" },
  get_key: { canonical: "get_key", lang: "English" },
  read_key: { canonical: "get_key", lang: "English" },
  leer_tecla: { canonical: "get_key", lang: "Español" },
  tecla: { canonical: "get_key", lang: "Español" },
  ki_yomu: { canonical: "get_key", lang: "日本語" },
  lire_touche: { canonical: "get_key", lang: "Français" },
  taste_lesen: { canonical: "get_key", lang: "Deutsch" },
  baca_tombol: { canonical: "get_key", lang: "Bahasa" },

  // Console clear, delay, colors & audio
  linisin: { canonical: "clear_screen", lang: "Tagalog" },
  linisin_screen: { canonical: "clear_screen", lang: "Tagalog" },
  linis: { canonical: "clear_screen", lang: "Tagalog" },
  clear: { canonical: "clear_screen", lang: "English" },
  cls: { canonical: "clear_screen", lang: "English" },
  clear_screen: { canonical: "clear_screen", lang: "English" },
  limpiar: { canonical: "clear_screen", lang: "Español" },
  kuriya: { canonical: "clear_screen", lang: "日本語" },
  gamen_kesu: { canonical: "clear_screen", lang: "日本語" },
  effacer: { canonical: "clear_screen", lang: "Français" },
  leeren: { canonical: "clear_screen", lang: "Deutsch" },
  bersihkan: { canonical: "clear_screen", lang: "Bahasa" },

  maghintay: { canonical: "wait", lang: "Tagalog" },
  hintay: { canonical: "wait", lang: "Tagalog" },
  wait: { canonical: "wait", lang: "English" },
  sleep: { canonical: "wait", lang: "English" },
  esperar: { canonical: "wait", lang: "Español" },
  matsu: { canonical: "wait", lang: "日本語" },
  attendre: { canonical: "wait", lang: "Français" },
  warten: { canonical: "wait", lang: "Deutsch" },
  tunggu: { canonical: "wait", lang: "Bahasa" },

  ipakita_kulay: { canonical: "print_color", lang: "Tagalog" },
  kulay: { canonical: "print_color", lang: "Tagalog" },
  print_color: { canonical: "print_color", lang: "English" },
  color_print: { canonical: "print_color", lang: "English" },
  mostrar_color: { canonical: "print_color", lang: "Español" },
  iro_hyouji: { canonical: "print_color", lang: "日本語" },
  afficher_couleur: { canonical: "print_color", lang: "Français" },
  farbe_ausgeben: { canonical: "print_color", lang: "Deutsch" },
  tampilkan_warna: { canonical: "print_color", lang: "Bahasa" },

  // Website Mode & Live UI elements (pamagat, talata, larawan, etiketa, baguhin_teksto, itakda_pindutan)
  pamagat: { canonical: "web_title", lang: "Tagalog" },
  talata: { canonical: "web_paragraph", lang: "Tagalog" },
  larawan: { canonical: "web_image", lang: "Tagalog" },

  etiketa: { canonical: "ui_label", lang: "Tagalog" },
  ui_label: { canonical: "ui_label", lang: "English" },
  label: { canonical: "ui_label", lang: "English" },
  etiqueta: { canonical: "ui_label", lang: "Español" },
  raberu: { canonical: "ui_label", lang: "日本語" },
  label_ui: { canonical: "ui_label", lang: "Bahasa" },

  baguhin_teksto: { canonical: "set_text", lang: "Tagalog" },
  palitan_teksto: { canonical: "set_text", lang: "Tagalog" },
  set_text: { canonical: "set_text", lang: "English" },
  update_text: { canonical: "set_text", lang: "English" },
  cambiar_texto: { canonical: "set_text", lang: "Español" },
  tekisuto_koushin: { canonical: "set_text", lang: "日本語" },
  ubah_teks: { canonical: "set_text", lang: "Bahasa" },

  itakda_pindutan: { canonical: "set_button", lang: "Tagalog" },
  baguhin_pindutan: { canonical: "set_button", lang: "Tagalog" },
  set_button: { canonical: "set_button", lang: "English" },
  update_button: { canonical: "set_button", lang: "English" },
  cambiar_boton: { canonical: "set_button", lang: "Español" },
  botan_koushin: { canonical: "set_button", lang: "日本語" },
  ubah_tombol: { canonical: "set_button", lang: "Bahasa" },

  tunog: { canonical: "play_sound", lang: "Tagalog" },
  patunogin: { canonical: "play_sound", lang: "Tagalog" },
  play_sound: { canonical: "play_sound", lang: "English" },
  sound: { canonical: "play_sound", lang: "English" },
  beep: { canonical: "play_sound", lang: "English" },
  sonido: { canonical: "play_sound", lang: "Español" },
  sonar: { canonical: "play_sound", lang: "Español" },
  oto: { canonical: "play_sound", lang: "日本語" },
  narasu: { canonical: "play_sound", lang: "日本語" },
  son: { canonical: "play_sound", lang: "Français" },
  ton: { canonical: "play_sound", lang: "Deutsch" },
  suara: { canonical: "play_sound", lang: "Bahasa" },
  bunyi: { canonical: "play_sound", lang: "Bahasa" },

  // Type inspection
  uri_ng: { canonical: "type_of", lang: "Tagalog" },
  uri: { canonical: "type_of", lang: "Tagalog" },
  typeof: { canonical: "type_of", lang: "English" },
  type_of: { canonical: "type_of", lang: "English" },
  tipo_de: { canonical: "type_of", lang: "Español" },
  kata: { canonical: "type_of", lang: "日本語" },
  type_de_valeur: { canonical: "type_of", lang: "Français" },
  jenis: { canonical: "type_of", lang: "Bahasa" },

  // List, dict & string helpers
  pumili_isa: { canonical: "pick_random", lang: "Tagalog" },
  pumili: { canonical: "pick_random", lang: "Tagalog" },
  pick_random: { canonical: "pick_random", lang: "English" },
  choice: { canonical: "pick_random", lang: "English" },
  elegir_azar: { canonical: "pick_random", lang: "Español" },
  randamu_erabu: { canonical: "pick_random", lang: "日本語" },
  pilih_acak: { canonical: "pick_random", lang: "Bahasa" },

  alisin_sa: { canonical: "remove_at", lang: "Tagalog" },
  remove_at: { canonical: "remove_at", lang: "English" },
  quitar_en: { canonical: "remove_at", lang: "Español" },
  ichi_sakujo: { canonical: "remove_at", lang: "日本語" },
  hapus_di: { canonical: "remove_at", lang: "Bahasa" },

  burahin_susi: { canonical: "delete_key", lang: "Tagalog" },
  delete_key: { canonical: "delete_key", lang: "English" },
  borrar_clave: { canonical: "delete_key", lang: "Español" },
  kagi_sakujo: { canonical: "delete_key", lang: "日本語" },
  hapus_kunci: { canonical: "delete_key", lang: "Bahasa" },

  hiwain: { canonical: "slice", lang: "Tagalog" },
  bahagi: { canonical: "slice", lang: "Tagalog" },
  slice: { canonical: "slice", lang: "English" },
  rebanar: { canonical: "slice", lang: "Español" },
  kiritori: { canonical: "slice", lang: "日本語" },
  potong: { canonical: "slice", lang: "Bahasa" },

  ulit_teksto: { canonical: "repeat_text", lang: "Tagalog" },
  ulitin_teksto: { canonical: "repeat_text", lang: "Tagalog" },
  repeat_text: { canonical: "repeat_text", lang: "English" },
  repetir_texto: { canonical: "repeat_text", lang: "Español" },
  kuri_moji: { canonical: "repeat_text", lang: "日本語" },
  ulang_teks: { canonical: "repeat_text", lang: "Bahasa" },

  bar: { canonical: "progress_bar", lang: "Universal" },
  progress_bar: { canonical: "progress_bar", lang: "English" },
  barra_progreso: { canonical: "progress_bar", lang: "Español" },
  shinchoku_ba: { canonical: "progress_bar", lang: "日本語" },
  bilah_progres: { canonical: "progress_bar", lang: "Bahasa" },

  // Offline Save / Load & File Export / Import
  isave: { canonical: "save_data", lang: "Tagalog" },
  save: { canonical: "save_data", lang: "English" },
  save_data: { canonical: "save_data", lang: "English" },
  guardar: { canonical: "save_data", lang: "Español" },
  hozon: { canonical: "save_data", lang: "日本語" },
  sauvegarder: { canonical: "save_data", lang: "Français" },
  speichern: { canonical: "save_data", lang: "Deutsch" },
  simpan: { canonical: "save_data", lang: "Bahasa" },

  iload: { canonical: "load_data", lang: "Tagalog" },
  load: { canonical: "load_data", lang: "English" },
  load_data: { canonical: "load_data", lang: "English" },
  cargar: { canonical: "load_data", lang: "Español" },
  yomikomi: { canonical: "load_data", lang: "日本語" },
  charger: { canonical: "load_data", lang: "Français" },
  laden: { canonical: "load_data", lang: "Deutsch" },
  muat: { canonical: "load_data", lang: "Bahasa" },

  may_save: { canonical: "has_save", lang: "Tagalog" },
  has_save: { canonical: "has_save", lang: "English" },
  tiene_guardado: { canonical: "has_save", lang: "Español" },
  hozon_aru: { canonical: "has_save", lang: "日本語" },
  ada_simpanan: { canonical: "has_save", lang: "Bahasa" },

  burahin_save: { canonical: "delete_save", lang: "Tagalog" },
  delete_save: { canonical: "delete_save", lang: "English" },
  borrar_guardado: { canonical: "delete_save", lang: "Español" },
  hozon_kesu: { canonical: "delete_save", lang: "日本語" },
  hapus_simpanan: { canonical: "delete_save", lang: "Bahasa" },

  ilabas_save: { canonical: "export_save", lang: "Tagalog" },
  export_save: { canonical: "export_save", lang: "English" },
  exportar_guardado: { canonical: "export_save", lang: "Español" },
  hozon_yushutsu: { canonical: "export_save", lang: "日本語" },
  ekspor_simpan: { canonical: "export_save", lang: "Bahasa" },

  ipasok_save: { canonical: "import_save", lang: "Tagalog" },
  import_save: { canonical: "import_save", lang: "English" },
  importar_guardado: { canonical: "import_save", lang: "Español" },
  hozon_yunyu: { canonical: "import_save", lang: "日本語" },
  impor_simpan: { canonical: "import_save", lang: "Bahasa" },

  gawing_json: { canonical: "to_json", lang: "Tagalog" },
  to_json: { canonical: "to_json", lang: "English" },
  a_json: { canonical: "to_json", lang: "Español" },
  json_ka: { canonical: "to_json", lang: "日本語" },
  ke_json: { canonical: "to_json", lang: "Bahasa" },

  basahin_json: { canonical: "from_json", lang: "Tagalog" },
  from_json: { canonical: "from_json", lang: "English" },
  de_json: { canonical: "from_json", lang: "Español" },
  json_yomu: { canonical: "from_json", lang: "日本語" },
  dari_json: { canonical: "from_json", lang: "Bahasa" },

  // Time, Date & Stopwatch
  oras: { canonical: "time_now", lang: "Tagalog" },
  oras_ngayon: { canonical: "time_now", lang: "Tagalog" },
  time_now: { canonical: "time_now", lang: "English" },
  hora_actual: { canonical: "time_now", lang: "Español" },
  ima_jikan: { canonical: "time_now", lang: "日本語" },
  waktu_sekarang: { canonical: "time_now", lang: "Bahasa" },

  petsa: { canonical: "date_now", lang: "Tagalog" },
  petsa_ngayon: { canonical: "date_now", lang: "Tagalog" },
  date_now: { canonical: "date_now", lang: "English" },
  fecha_actual: { canonical: "date_now", lang: "Español" },
  ima_hizuke: { canonical: "date_now", lang: "日本語" },
  tanggal_sekarang: { canonical: "date_now", lang: "Bahasa" },

  oras_ms: { canonical: "timestamp_ms", lang: "Tagalog" },
  timestamp_ms: { canonical: "timestamp_ms", lang: "English" },
  tiempo_ms: { canonical: "timestamp_ms", lang: "Español" },
  jikoku_ms: { canonical: "timestamp_ms", lang: "日本語" },
  stempel_ms: { canonical: "timestamp_ms", lang: "Bahasa" },

  simulan_timer: { canonical: "start_timer", lang: "Tagalog" },
  start_timer: { canonical: "start_timer", lang: "English" },
  iniciar_reloj: { canonical: "start_timer", lang: "Español" },
  taima_kaishi: { canonical: "start_timer", lang: "日本語" },
  mulai_timer: { canonical: "start_timer", lang: "Bahasa" },

  lumipas_ms: { canonical: "elapsed_ms", lang: "Tagalog" },
  elapsed_ms: { canonical: "elapsed_ms", lang: "English" },
  tiempo_transcurrido: { canonical: "elapsed_ms", lang: "Español" },
  keika_ms: { canonical: "elapsed_ms", lang: "日本語" },
  waktu_berlalu: { canonical: "elapsed_ms", lang: "Bahasa" },

  // Wi-Fi, Network, Archive, Web, Menu, Version & Security
  listahan_wifi: { canonical: "list_wifi", lang: "Tagalog" },
  list_wifi: { canonical: "list_wifi", lang: "English" },
  wifi_list: { canonical: "list_wifi", lang: "English" },
  scan_wifi: { canonical: "list_wifi", lang: "English" },
  lista_wifi: { canonical: "list_wifi", lang: "Español" },
  wi_fi_ichiran: { canonical: "list_wifi", lang: "日本語" },
  daftar_wifi: { canonical: "list_wifi", lang: "Bahasa" },

  konekta_wifi: { canonical: "connect_wifi", lang: "Tagalog" },
  kumonekta_wifi: { canonical: "connect_wifi", lang: "Tagalog" },
  connect_wifi: { canonical: "connect_wifi", lang: "English" },
  wifi_connect: { canonical: "connect_wifi", lang: "English" },
  conectar_wifi: { canonical: "connect_wifi", lang: "Español" },
  wifi_setsuzoku: { canonical: "connect_wifi", lang: "日本語" },
  sambung_wifi: { canonical: "connect_wifi", lang: "Bahasa" },

  kumuha_online: { canonical: "fetch_online", lang: "Tagalog" },
  kunin_online: { canonical: "fetch_online", lang: "Tagalog" },
  fetch_online: { canonical: "fetch_online", lang: "English" },
  download_online: { canonical: "fetch_online", lang: "English" },
  obtener_online: { canonical: "fetch_online", lang: "Español" },
  onrain_shutoku: { canonical: "fetch_online", lang: "日本語" },
  ambil_online: { canonical: "fetch_online", lang: "Bahasa" },

  i_unzip: { canonical: "unzip", lang: "Tagalog" },
  buksan_zip: { canonical: "unzip", lang: "Tagalog" },
  unzip: { canonical: "unzip", lang: "English" },
  descomprimir: { canonical: "unzip", lang: "Español" },
  kaitou: { canonical: "unzip", lang: "日本語" },
  ekstrak_zip: { canonical: "unzip", lang: "Bahasa" },

  buksan_web: { canonical: "open_web", lang: "Tagalog" },
  open_web: { canonical: "open_web", lang: "English" },
  abrir_web: { canonical: "open_web", lang: "Español" },
  web_hiraku: { canonical: "open_web", lang: "日本語" },
  buka_web: { canonical: "open_web", lang: "Bahasa" },

  idagdag_sa_menu: { canonical: "add_menu_item", lang: "Tagalog" },
  dagdag_menu: { canonical: "add_menu_item", lang: "Tagalog" },
  add_menu_item: { canonical: "add_menu_item", lang: "English" },
  add_to_menu: { canonical: "add_menu_item", lang: "English" },
  add_menu: { canonical: "add_menu_item", lang: "English" },
  agregar_menu: { canonical: "add_menu_item", lang: "Español" },
  menyuu_tsuika: { canonical: "add_menu_item", lang: "日本語" },
  tambah_menu: { canonical: "add_menu_item", lang: "Bahasa" },

  tanggal_sa_menu: { canonical: "remove_menu_item", lang: "Tagalog" },
  tanggalin_sa_menu: { canonical: "remove_menu_item", lang: "Tagalog" },
  alisin_sa_menu: { canonical: "remove_menu_item", lang: "Tagalog" },
  remove_menu_item: { canonical: "remove_menu_item", lang: "English" },
  remove_from_menu: { canonical: "remove_menu_item", lang: "English" },
  remove_menu: { canonical: "remove_menu_item", lang: "English" },
  quitar_menu: { canonical: "remove_menu_item", lang: "Español" },
  menyuu_sakujo: { canonical: "remove_menu_item", lang: "日本語" },
  hapus_menu: { canonical: "remove_menu_item", lang: "Bahasa" },

  bersyon_check: { canonical: "version_check", lang: "Tagalog" },
  bersyon: { canonical: "version_check", lang: "Tagalog" },
  version_check: { canonical: "version_check", lang: "English" },
  check_version: { canonical: "version_check", lang: "English" },
  verificar_version: { canonical: "version_check", lang: "Español" },
  bajon_kakunin: { canonical: "version_check", lang: "日本語" },
  cek_versi: { canonical: "version_check", lang: "Bahasa" },

  proteksyon: { canonical: "protect", lang: "Tagalog" },
  protektahan: { canonical: "protect", lang: "Tagalog" },
  protect: { canonical: "protect", lang: "English" },
  proteger: { canonical: "protect", lang: "Español" },
  hogo: { canonical: "protect", lang: "日本語" },
  lindung: { canonical: "protect", lang: "Bahasa" },

  patunayan: { canonical: "assert", lang: "Tagalog" },
  siguruhin: { canonical: "assert", lang: "Tagalog" },
  assert: { canonical: "assert", lang: "English" },
  afirmar: { canonical: "assert", lang: "Español" },
  kakunin: { canonical: "assert", lang: "日本語" },
  pastikan: { canonical: "assert", lang: "Bahasa" },

  // Canvas 2D
  gumawa_canvas: { canonical: "canvas_create", lang: "Tagalog" },
  canvas: { canonical: "canvas_create", lang: "Universal" },
  canvas_create: { canonical: "canvas_create", lang: "English" },
  create_canvas: { canonical: "canvas_create", lang: "English" },
  crear_lienzo: { canonical: "canvas_create", lang: "Español" },
  kyanbasu_tsukuru: { canonical: "canvas_create", lang: "日本語" },
  buat_kanvas: { canonical: "canvas_create", lang: "Bahasa" },

  linis_canvas: { canonical: "canvas_clear", lang: "Tagalog" },
  burahin_canvas: { canonical: "canvas_clear", lang: "Tagalog" },
  canvas_clear: { canonical: "canvas_clear", lang: "English" },
  clear_canvas: { canonical: "canvas_clear", lang: "English" },
  limpiar_lienzo: { canonical: "canvas_clear", lang: "Español" },
  kyanbasu_kesu: { canonical: "canvas_clear", lang: "日本語" },
  bersihkan_kanvas: { canonical: "canvas_clear", lang: "Bahasa" },

  iguhit_kahon: { canonical: "draw_rect", lang: "Tagalog" },
  iguhit_parihaba: { canonical: "draw_rect", lang: "Tagalog" },
  draw_rect: { canonical: "draw_rect", lang: "English" },
  rect: { canonical: "draw_rect", lang: "English" },
  dibujar_rectangulo: { canonical: "draw_rect", lang: "Español" },
  shikaku_egaku: { canonical: "draw_rect", lang: "日本語" },
  gambar_kotak: { canonical: "draw_rect", lang: "Bahasa" },

  iguhit_bilog: { canonical: "draw_circle", lang: "Tagalog" },
  draw_circle: { canonical: "draw_circle", lang: "English" },
  circle: { canonical: "draw_circle", lang: "English" },
  dibujar_circulo: { canonical: "draw_circle", lang: "Español" },
  en_egaku: { canonical: "draw_circle", lang: "日本語" },
  gambar_lingkaran: { canonical: "draw_circle", lang: "Bahasa" },

  iguhit_linya: { canonical: "draw_line", lang: "Tagalog" },
  draw_line: { canonical: "draw_line", lang: "English" },
  line: { canonical: "draw_line", lang: "English" },
  dibujar_linea: { canonical: "draw_line", lang: "Español" },
  sen_egaku: { canonical: "draw_line", lang: "日本語" },
  gambar_garis: { canonical: "draw_line", lang: "Bahasa" },

  iguhit_teksto: { canonical: "draw_text", lang: "Tagalog" },
  draw_text: { canonical: "draw_text", lang: "English" },
  dibujar_texto: { canonical: "draw_text", lang: "Español" },
  moji_egaku: { canonical: "draw_text", lang: "日本語" },
  gambar_teks: { canonical: "draw_text", lang: "Bahasa" },

  // Collision & Physics
  banggaan_kahon: { canonical: "collide_rect", lang: "Tagalog" },
  nagbanggaan: { canonical: "collide_rect", lang: "Tagalog" },
  collide_rect: { canonical: "collide_rect", lang: "English" },
  rect_collide: { canonical: "collide_rect", lang: "English" },
  colision_rect: { canonical: "collide_rect", lang: "Español" },
  shikaku_ataru: { canonical: "collide_rect", lang: "日本語" },
  tabrakan_kotak: { canonical: "collide_rect", lang: "Bahasa" },

  banggaan_bilog: { canonical: "collide_circle", lang: "Tagalog" },
  collide_circle: { canonical: "collide_circle", lang: "English" },
  circle_collide: { canonical: "collide_circle", lang: "English" },
  colision_circulo: { canonical: "collide_circle", lang: "Español" },
  en_ataru: { canonical: "collide_circle", lang: "日本語" },
  tabrakan_lingkaran: { canonical: "collide_circle", lang: "Bahasa" },

  pisika_galaw: { canonical: "physics_step", lang: "Tagalog" },
  galaw_pisika: { canonical: "physics_step", lang: "Tagalog" },
  physics_step: { canonical: "physics_step", lang: "English" },
  paso_fisica: { canonical: "physics_step", lang: "Español" },
  butsuri_susumu: { canonical: "physics_step", lang: "日本語" },
  langkah_fisika: { canonical: "physics_step", lang: "Bahasa" },

  hagod: { canonical: "lerp", lang: "Tagalog" },
  lerp: { canonical: "lerp", lang: "English" },
  interpolar: { canonical: "lerp", lang: "Español" },
  hokan: { canonical: "lerp", lang: "日本語" },
  interpolasi: { canonical: "lerp", lang: "Bahasa" },

  layo: { canonical: "distance", lang: "Tagalog" },
  distansya: { canonical: "distance", lang: "Tagalog" },
  distance: { canonical: "distance", lang: "English" },
  dist: { canonical: "distance", lang: "English" },
  distancia: { canonical: "distance", lang: "Español" },
  kyori: { canonical: "distance", lang: "日本語" },
  jarak: { canonical: "distance", lang: "Bahasa" },

  // Animation & Sprites
  iguhit_sprite: { canonical: "draw_sprite", lang: "Tagalog" },
  sprite: { canonical: "draw_sprite", lang: "Universal" },
  draw_sprite: { canonical: "draw_sprite", lang: "English" },
  dibujar_sprite: { canonical: "draw_sprite", lang: "Español" },
  supuraito_egaku: { canonical: "draw_sprite", lang: "日本語" },
  gambar_sprite: { canonical: "draw_sprite", lang: "Bahasa" },

  buhayin: { canonical: "animate_loop", lang: "Tagalog" },
  ikot_animasyon: { canonical: "animate_loop", lang: "Tagalog" },
  animate_loop: { canonical: "animate_loop", lang: "English" },
  animate: { canonical: "animate_loop", lang: "English" },
  animar: { canonical: "animate_loop", lang: "Español" },
  anime_kaishi: { canonical: "animate_loop", lang: "日本語" },
  mulai_animasi: { canonical: "animate_loop", lang: "Bahasa" },

  ihinto_animasyon: { canonical: "stop_animate", lang: "Tagalog" },
  tigil_animasyon: { canonical: "stop_animate", lang: "Tagalog" },
  stop_animate: { canonical: "stop_animate", lang: "English" },
  detener_animacion: { canonical: "stop_animate", lang: "Español" },
  anime_teishi: { canonical: "stop_animate", lang: "日本語" },
  hentikan_animasi: { canonical: "stop_animate", lang: "Bahasa" },

  // Background Music Loop
  musika: { canonical: "play_music", lang: "Tagalog" },
  tugtog_musika: { canonical: "play_music", lang: "Tagalog" },
  play_music: { canonical: "play_music", lang: "English" },
  musica: { canonical: "play_music", lang: "Español" },
  ongaku: { canonical: "play_music", lang: "日本語" },
  putar_musik: { canonical: "play_music", lang: "Bahasa" },

  tigil_musika: { canonical: "stop_music", lang: "Tagalog" },
  ihinto_musika: { canonical: "stop_music", lang: "Tagalog" },
  stop_music: { canonical: "stop_music", lang: "English" },
  detener_musica: { canonical: "stop_music", lang: "Español" },
  ongaku_teishi: { canonical: "stop_music", lang: "日本語" },
  hentikan_musik: { canonical: "stop_music", lang: "Bahasa" },

  // Mouse, Touch & Drag
  estado_mouse: { canonical: "pointer_state", lang: "Tagalog" },
  mouse_estado: { canonical: "pointer_state", lang: "Tagalog" },
  pointer_state: { canonical: "pointer_state", lang: "English" },
  mouse_state: { canonical: "pointer_state", lang: "English" },
  estado_raton: { canonical: "pointer_state", lang: "Español" },
  pointa_joutai: { canonical: "pointer_state", lang: "日本語" },
  status_pointer: { canonical: "pointer_state", lang: "Bahasa" },

  pos_x: { canonical: "mouse_x", lang: "Tagalog" },
  mouse_x: { canonical: "mouse_x", lang: "English" },
  pointer_x: { canonical: "mouse_x", lang: "English" },
  raton_x: { canonical: "mouse_x", lang: "Español" },
  mausu_x: { canonical: "mouse_x", lang: "日本語" },
  posisi_x: { canonical: "mouse_x", lang: "Bahasa" },

  pos_y: { canonical: "mouse_y", lang: "Tagalog" },
  mouse_y: { canonical: "mouse_y", lang: "English" },
  pointer_y: { canonical: "mouse_y", lang: "English" },
  raton_y: { canonical: "mouse_y", lang: "Español" },
  mausu_y: { canonical: "mouse_y", lang: "日本語" },
  posisi_y: { canonical: "mouse_y", lang: "Bahasa" },

  nakapindot: { canonical: "is_pointer_down", lang: "Tagalog" },
  pinipindot: { canonical: "is_pointer_down", lang: "Tagalog" },
  is_pointer_down: { canonical: "is_pointer_down", lang: "English" },
  mouse_down: { canonical: "is_pointer_down", lang: "English" },
  esta_pulsado: { canonical: "is_pointer_down", lang: "Español" },
  oshiteru: { canonical: "is_pointer_down", lang: "日本語" },
  sedang_tekan: { canonical: "is_pointer_down", lang: "Bahasa" },

  // Non-blocking Keyboard State
  nakapindot_teklado: { canonical: "is_key_down", lang: "Tagalog" },
  hawak_pindot: { canonical: "is_key_down", lang: "Tagalog" },
  is_key_down: { canonical: "is_key_down", lang: "English" },
  key_down: { canonical: "is_key_down", lang: "English" },
  tecla_pulsada: { canonical: "is_key_down", lang: "Español" },
  ki_oshiteru: { canonical: "is_key_down", lang: "日本語" },
  tombol_ditahan: { canonical: "is_key_down", lang: "Bahasa" },

  pinindot_teklado: { canonical: "key_pressed", lang: "Tagalog" },
  bagong_pindot: { canonical: "key_pressed", lang: "Tagalog" },
  key_pressed: { canonical: "key_pressed", lang: "English" },
  just_pressed: { canonical: "key_pressed", lang: "English" },
  tecla_presionada: { canonical: "key_pressed", lang: "Español" },
  ki_osareta: { canonical: "key_pressed", lang: "日本語" },
  tombol_ditekan: { canonical: "key_pressed", lang: "Bahasa" },

  // Notifications & Reminders
  paalala: { canonical: "notify", lang: "Tagalog" },
  abisuhan: { canonical: "notify", lang: "Tagalog" },
  notify: { canonical: "notify", lang: "English" },
  remind: { canonical: "notify", lang: "English" },
  notificar: { canonical: "notify", lang: "Español" },
  tsuchi: { canonical: "notify", lang: "日本語" },
  ingatkan: { canonical: "notify", lang: "Bahasa" },

  // Charts & Graphs
  tsart: { canonical: "draw_chart", lang: "Tagalog" },
  grap: { canonical: "draw_chart", lang: "Tagalog" },
  iguhit_tsart: { canonical: "draw_chart", lang: "Tagalog" },
  draw_chart: { canonical: "draw_chart", lang: "English" },
  chart: { canonical: "draw_chart", lang: "English" },
  grafico: { canonical: "draw_chart", lang: "Español" },
  gurafu: { canonical: "draw_chart", lang: "日本語" },
  grafik: { canonical: "draw_chart", lang: "Bahasa" },
};

function isIdentStart(ch: string): boolean {
  if (!ch) return false;
  return /[\p{L}_]/u.test(ch);
}

function isIdentPart(ch: string): boolean {
  if (!ch) return false;
  return /[\p{L}\p{N}_]/u.test(ch);
}

export function tokenizeDiwa(
  rawSource: string,
  options?: { seedAliases?: CustomDialectAlias[] }
): {
  tokens: Token[];
  detectedLanguages: string[];
  customAliases: CustomDialectAlias[];
} {
  const source = rawSource.replace(/\r\n?/g, "\n");
  const tokens: Token[] = [];
  const langs = new Set<string>();

  const customKeywords: Record<string, KeywordEntry> = {};
  const customBuiltins: Record<string, { canonical: string; lang: string }> = {};
  const customIdentAliases: Record<string, string> = {};
  const customAliases: CustomDialectAlias[] = [];

  if (options?.seedAliases) {
    for (const seeded of options.seedAliases) {
      const aliasKey = seeded.alias;
      const aliasLower = aliasKey.toLowerCase();
      const targetIdent = seeded.target;
      const targetLower = targetIdent.toLowerCase();
      if (seeded.resolvedKind === "keyword") {
        const kwTarget =
          customKeywords[targetLower] ??
          customKeywords[targetIdent] ??
          POLYGLOT_KEYWORDS[targetLower] ??
          POLYGLOT_KEYWORDS[targetIdent];
        if (kwTarget && kwTarget.type !== "MACRO") {
          const entry: KeywordEntry = {
            type: kwTarget.type,
            lang: "Custom Dialect",
            canonicalValue: kwTarget.canonicalValue,
          };
          customKeywords[aliasLower] = entry;
          customKeywords[aliasKey] = entry;
          delete customBuiltins[aliasLower];
          delete customBuiltins[aliasKey];
          delete customIdentAliases[aliasLower];
          delete customIdentAliases[aliasKey];
        }
      } else if (seeded.resolvedKind === "builtin") {
        const entry = { canonical: seeded.resolvedTo, lang: "Custom Dialect" };
        customBuiltins[aliasLower] = entry;
        customBuiltins[aliasKey] = entry;
        delete customKeywords[aliasLower];
        delete customKeywords[aliasKey];
        delete customIdentAliases[aliasLower];
        delete customIdentAliases[aliasKey];
      } else {
        const resolvedIdent = seeded.resolvedTo || targetIdent;
        customIdentAliases[aliasLower] = resolvedIdent;
        customIdentAliases[aliasKey] = resolvedIdent;
        delete customKeywords[aliasLower];
        delete customKeywords[aliasKey];
        delete customBuiltins[aliasLower];
        delete customBuiltins[aliasKey];
      }
    }
  }

  const findClosingInterpolationBrace = (src: string, openIdx: number): number => {
    let p = openIdx + 1;
    let depth = 1;
    while (p < src.length && depth > 0) {
      const c = src[p];
      if (c === "\\") {
        p += 2;
        continue;
      }
      if (c === '"' || c === "'") {
        const q = c;
        const triple = src[p + 1] === q && src[p + 2] === q;
        p += triple ? 3 : 1;
        while (p < src.length) {
          if (src[p] === "\\") {
            p += 2;
            continue;
          }
          if (triple) {
            if (src[p] === q && src[p + 1] === q && src[p + 2] === q) {
              p += 3;
              break;
            }
          } else if (src[p] === q) {
            p += 1;
            break;
          }
          p++;
        }
        continue;
      }
      if (c === "{") {
        depth++;
      } else if (c === "}") {
        depth--;
        if (depth === 0) return p;
      }
      p++;
    }
    return -1;
  };

  const scanChunk = (
    chunk: string,
    initLine: number,
    initCol: number,
    fixedIndent: number | null,
    suppressNewlines: boolean
  ) => {
    let pendingMacro: {
      step: "expectAlias" | "expectAssignOrTarget" | "expectTarget";
      line: number;
      alias: string;
    } | null = null;

    let i = 0;
    let line = initLine;
    let column = initCol;
    let parenDepth = 0;
    let bracketDepth = 0;
    let currentLineIndent = fixedIndent ?? 0;
    let atLineStart = fixedIndent === null;

    const advance = (count = 1) => {
      for (let k = 0; k < count; k++) {
        if (chunk[i] === "\n") {
          line++;
          column = 1;
          if (fixedIndent === null) {
            atLineStart = true;
            currentLineIndent = 0;
          }
        } else {
          column++;
        }
        i++;
      }
    };

    const emitNewline = (ln: number, col: number, indent: number) => {
      pendingMacro = null;
      if (suppressNewlines || parenDepth > 0 || bracketDepth > 0) return;
      if (tokens.length === 0) return;
      if (tokens[tokens.length - 1].type === "NEWLINE") return;
      tokens.push({ type: "NEWLINE", value: "\\n", line: ln, column: col, lineIndent: indent });
    };

    while (i < chunk.length) {
      if (atLineStart) {
        let indent = 0;
        while (i < chunk.length && (chunk[i] === " " || chunk[i] === "\t")) {
          indent += chunk[i] === "\t" ? 4 : 1;
          advance();
        }
        currentLineIndent = indent;
        atLineStart = false;
        if (i >= chunk.length) break;
      }

      const ch = chunk[i];

      // Newline
      if (ch === "\n") {
        const nlLine = line;
        const nlCol = column;
        const nlIndent = currentLineIndent;
        advance();
        emitNewline(nlLine, nlCol, nlIndent);
        continue;
      }

      // Horizontal whitespace
      if (ch === " " || ch === "\t" || ch === "\v" || ch === "\f") {
        advance();
        continue;
      }

      // Comments: -- or // or #
      if ((ch === "-" && chunk[i + 1] === "-") || (ch === "/" && chunk[i + 1] === "/") || ch === "#") {
        while (i < chunk.length && chunk[i] !== "\n") {
          advance();
        }
        continue;
      }

      const startLine = line;
      const startCol = column;
      const indent = fixedIndent ?? currentLineIndent;

      // Strings ("...", '...', """...""", '''...''') with multi-line & {expr} interpolation
      if (ch === '"' || ch === "'") {
        const quote = ch;
        const isTriple = chunk[i + 1] === quote && chunk[i + 2] === quote;
        advance(isTriple ? 3 : 1);

        type StringPart =
          | { kind: "lit"; text: string; line: number; col: number }
          | { kind: "expr"; code: string; line: number; col: number };

        const parts: StringPart[] = [];
        let buf = "";
        let partLine = line;
        let partCol = column;
        let hasExpr = false;

        while (i < chunk.length) {
          if (isTriple) {
            if (chunk[i] === quote && chunk[i + 1] === quote && chunk[i + 2] === quote) {
              advance(3);
              break;
            }
          } else if (chunk[i] === quote) {
            advance(1);
            break;
          }

          if (chunk[i] === "\\" && i + 1 < chunk.length) {
            const next = chunk[i + 1];
            buf += next === "n" ? "\n" : next === "t" ? "\t" : next === "r" ? "\r" : next;
            advance(2);
            continue;
          }

          if (chunk[i] === "{") {
            const closeIdx = findClosingInterpolationBrace(chunk, i);
            if (closeIdx !== -1) {
              const exprCode = chunk.slice(i + 1, closeIdx);
              if (exprCode.trim().length > 0) {
                parts.push({ kind: "lit", text: buf, line: partLine, col: partCol });
                buf = "";
                hasExpr = true;
                advance(1); // '{'
                const exprLine = line;
                const exprCol = column;
                advance(exprCode.length);
                advance(1); // '}'
                parts.push({ kind: "expr", code: exprCode, line: exprLine, col: exprCol });
                partLine = line;
                partCol = column;
                continue;
              }
              // Empty {} treated as literal
              buf += "{}";
              advance(closeIdx - i + 1);
              continue;
            }
          }

          buf += chunk[i];
          advance();
        }

        parts.push({ kind: "lit", text: buf, line: partLine, col: partCol });

        if (!hasExpr) {
          tokens.push({ type: "STRING", value: buf, line: startLine, column: startCol, lineIndent: indent });
        } else {
          // Build clean concatenation token sequence: ( "lit" + ( expr ) + "lit" )
          const filtered: StringPart[] = [];
          for (let pIdx = 0; pIdx < parts.length; pIdx++) {
            const p = parts[pIdx];
            if (p.kind === "expr") {
              filtered.push(p);
            } else if (p.text.length > 0 || pIdx === 0) {
              // Keep leading "" if string begins with {expr} so result is guaranteed string
              if (p.text.length > 0 || (pIdx === 0 && parts[1]?.kind === "expr")) {
                filtered.push(p);
              }
            }
          }

          tokens.push({ type: "LPAREN", value: "(", line: startLine, column: startCol, lineIndent: indent });
          filtered.forEach((p, idx) => {
            if (idx > 0) {
              tokens.push({ type: "OP", value: "+", line: p.line, column: p.col, lineIndent: indent });
            }
            if (p.kind === "lit") {
              tokens.push({ type: "STRING", value: p.text, line: p.line, column: p.col, lineIndent: indent });
            } else {
              tokens.push({ type: "LPAREN", value: "(", line: p.line, column: p.col, lineIndent: indent });
              scanChunk(p.code, p.line, p.col, indent, true);
              tokens.push({ type: "RPAREN", value: ")", line: p.line, column: p.col, lineIndent: indent });
            }
          });
          tokens.push({ type: "RPAREN", value: ")", line, column, lineIndent: indent });
        }
        continue;
      }

      // Numbers (including 2D / 3D scene dimension literals)
      if (/[0-9]/.test(ch)) {
        let numStr = "";
        let hasDot = false;
        while (i < chunk.length) {
          const c = chunk[i];
          if (/[0-9]/.test(c)) {
            numStr += c;
            advance();
          } else if (c === "." && !hasDot && /[0-9]/.test(chunk[i + 1] ?? "")) {
            hasDot = true;
            numStr += c;
            advance();
          } else {
            break;
          }
        }
        if ((numStr === "2" || numStr === "3") && (chunk[i] === "D" || chunk[i] === "d")) {
          const suffix = chunk[i].toUpperCase();
          advance();
          tokens.push({ type: "IDENT", value: `${numStr}${suffix}`, line: startLine, column: startCol, lineIndent: indent });
        } else {
          tokens.push({ type: "NUMBER", value: numStr, line: startLine, column: startCol, lineIndent: indent });
        }
        continue;
      }

      // Two-character operators & compound assignments
      const two = chunk.slice(i, i + 2);
      if (two === "->") {
        if (pendingMacro && pendingMacro.line === startLine && pendingMacro.step === "expectAssignOrTarget") {
          pendingMacro.step = "expectTarget";
          tokens.push({ type: "ASSIGN", value: "=", line: startLine, column: startCol, lineIndent: indent });
        } else {
          tokens.push({ type: "ARROW", value: "->", line: startLine, column: startCol, lineIndent: indent });
        }
        advance(2);
        continue;
      }
      if (two === "+=" || two === "-=" || two === "*=" || two === "/=") {
        tokens.push({ type: "COMPOUND_ASSIGN", value: two, line: startLine, column: startCol, lineIndent: indent });
        advance(2);
        continue;
      }
      if (two === "==" || two === "!=" || two === "<=" || two === ">=" || two === "&&" || two === "||" || two === "**") {
        tokens.push({ type: "OP", value: two, line: startLine, column: startCol, lineIndent: indent });
        advance(2);
        continue;
      }

      // Single-character punctuation & operators
      if (ch === "=") {
        if (pendingMacro && pendingMacro.line === startLine && pendingMacro.step === "expectAssignOrTarget") {
          pendingMacro.step = "expectTarget";
        }
        tokens.push({ type: "ASSIGN", value: "=", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === ":") {
        tokens.push({ type: "COLON", value: ":", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === ";") {
        advance();
        emitNewline(startLine, startCol, indent);
        continue;
      }
      if (ch === "(") {
        parenDepth++;
        tokens.push({ type: "LPAREN", value: "(", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === ")") {
        parenDepth = Math.max(0, parenDepth - 1);
        tokens.push({ type: "RPAREN", value: ")", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === "[") {
        bracketDepth++;
        tokens.push({ type: "LBRACKET", value: "[", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === "]") {
        bracketDepth = Math.max(0, bracketDepth - 1);
        tokens.push({ type: "RBRACKET", value: "]", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === "{") {
        tokens.push({ type: "LBRACE", value: "{", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === "}") {
        tokens.push({ type: "RBRACE", value: "}", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === ",") {
        tokens.push({ type: "COMMA", value: ",", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if (ch === ".") {
        tokens.push({ type: "DOT", value: ".", line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }
      if ("+-*/%<>!".includes(ch)) {
        tokens.push({ type: "OP", value: ch, line: startLine, column: startCol, lineIndent: indent });
        advance();
        continue;
      }

      // Identifiers, custom dialect aliases, and polyglot keywords
      if (isIdentStart(ch)) {
        let ident = "";
        while (i < chunk.length && isIdentPart(chunk[i])) {
          ident += chunk[i];
          advance();
        }
        const lower = ident.toLowerCase();

        // Dynamic `salita / alias` macro declaration capture
        if (pendingMacro && pendingMacro.line === startLine) {
          if (pendingMacro.step === "expectAlias") {
            pendingMacro.alias = ident;
            pendingMacro.step = "expectAssignOrTarget";
            tokens.push({
              type: "IDENT",
              value: ident,
              line: startLine,
              column: startCol,
              lineIndent: indent,
              languageTag: "Custom Alias",
            });
            continue;
          }
          if (pendingMacro.step === "expectAssignOrTarget" || pendingMacro.step === "expectTarget") {
            const aliasKey = pendingMacro.alias;
            const aliasLower = aliasKey.toLowerCase();

            const kwTarget =
              customKeywords[lower] ??
              customKeywords[ident] ??
              POLYGLOT_KEYWORDS[lower] ??
              POLYGLOT_KEYWORDS[ident];
            const builtinTarget =
              customBuiltins[lower] ??
              customBuiltins[ident] ??
              BUILTIN_ALIASES[lower] ??
              BUILTIN_ALIASES[ident];

            if (kwTarget && kwTarget.type !== "MACRO") {
              const entry: KeywordEntry = {
                type: kwTarget.type,
                lang: "Custom Dialect",
                canonicalValue: kwTarget.canonicalValue,
              };
              customKeywords[aliasLower] = entry;
              customKeywords[aliasKey] = entry;
              delete customBuiltins[aliasLower];
              delete customBuiltins[aliasKey];
              delete customIdentAliases[aliasLower];
              delete customIdentAliases[aliasKey];
              customAliases.push({
                alias: aliasKey,
                target: ident,
                resolvedKind: "keyword",
                resolvedTo: kwTarget.type,
                line: startLine,
              });
              langs.add("Custom Dialect");
            } else if (builtinTarget) {
              const entry = { canonical: builtinTarget.canonical, lang: "Custom Dialect" };
              customBuiltins[aliasLower] = entry;
              customBuiltins[aliasKey] = entry;
              delete customKeywords[aliasLower];
              delete customKeywords[aliasKey];
              delete customIdentAliases[aliasLower];
              delete customIdentAliases[aliasKey];
              customAliases.push({
                alias: aliasKey,
                target: ident,
                resolvedKind: "builtin",
                resolvedTo: builtinTarget.canonical,
                line: startLine,
              });
              langs.add("Custom Dialect");
            } else {
              const resolvedIdent = customIdentAliases[lower] ?? customIdentAliases[ident] ?? ident;
              customIdentAliases[aliasLower] = resolvedIdent;
              customIdentAliases[aliasKey] = resolvedIdent;
              delete customKeywords[aliasLower];
              delete customKeywords[aliasKey];
              delete customBuiltins[aliasLower];
              delete customBuiltins[aliasKey];
              customAliases.push({
                alias: aliasKey,
                target: ident,
                resolvedKind: "ident",
                resolvedTo: resolvedIdent,
                line: startLine,
              });
              langs.add("Custom Dialect");
            }

            tokens.push({
              type: "IDENT",
              value: ident,
              line: startLine,
              column: startCol,
              lineIndent: indent,
              languageTag: kwTarget?.lang ?? builtinTarget?.lang ?? "Identifier",
            });
            pendingMacro = null;
            continue;
          }
        }

        const kw =
          customKeywords[lower] ??
          customKeywords[ident] ??
          POLYGLOT_KEYWORDS[lower] ??
          POLYGLOT_KEYWORDS[ident];

        if (kw) {
          if (kw.lang !== "Universal") langs.add(kw.lang);
          if (kw.type === "MACRO") {
            pendingMacro = { step: "expectAlias", line: startLine, alias: "" };
          }
          tokens.push({
            type: kw.type,
            value: kw.canonicalValue ?? ident,
            rawValue: ident,
            line: startLine,
            column: startCol,
            lineIndent: indent,
            languageTag: kw.lang,
          });
        } else {
          const alias =
            customBuiltins[lower] ??
            customBuiltins[ident] ??
            BUILTIN_ALIASES[lower] ??
            BUILTIN_ALIASES[ident];
          if (alias) {
            if (alias.lang !== "Universal") langs.add(alias.lang);
            tokens.push({
              type: "IDENT",
              value: alias.canonical,
              rawValue: ident,
              line: startLine,
              column: startCol,
              lineIndent: indent,
              languageTag: alias.lang,
            });
          } else {
            const identAlias = customIdentAliases[lower] ?? customIdentAliases[ident];
            if (identAlias) {
              langs.add("Custom Dialect");
              tokens.push({
                type: "IDENT",
                value: identAlias,
                line: startLine,
                column: startCol,
                lineIndent: indent,
                languageTag: "Custom Dialect",
              });
            } else {
              tokens.push({ type: "IDENT", value: ident, line: startLine, column: startCol, lineIndent: indent });
            }
          }
        }
        continue;
      }

      // Skip unknown punctuation gracefully
      advance();
    }
  };

  scanChunk(source, 1, 1, null, false);
  const lastLine = tokens.length > 0 ? tokens[tokens.length - 1].line : 1;
  tokens.push({ type: "EOF", value: "", line: lastLine, column: 1, lineIndent: 0 });
  if (langs.size === 0) langs.add("Polyglot");
  return { tokens, detectedLanguages: Array.from(langs), customAliases };
}
