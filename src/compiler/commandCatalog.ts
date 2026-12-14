import type { AppLanguage } from "../settings/preferences";
import { BUILTIN_ALIASES, POLYGLOT_KEYWORDS } from "./lexer";

export type DocLanguage = AppLanguage;

export type CommandCategory =
  | "All"
  | "Console I/O"
  | "Variables & Types"
  | "Control Flow"
  | "Functions"
  | "Lists & Dictionaries"
  | "Math & Random"
  | "Canvas & Games"
  | "Macros & Operators";

export const COMMAND_CATEGORIES: CommandCategory[] = [
  "All",
  "Console I/O",
  "Variables & Types",
  "Control Flow",
  "Functions",
  "Lists & Dictionaries",
  "Math & Random",
  "Canvas & Games",
  "Macros & Operators",
];

export interface CommandVariant {
  word: string;
  lang: string;
}

export interface CommandCatalogItem {
  id: string;
  canonical: string;
  kind: "keyword" | "builtin" | "type" | "operator";
  category: Exclude<CommandCategory, "All">;
  signature: string;
  description: string;
  descriptions: Record<DocLanguage, string>;
  snippet: string;
  variants: CommandVariant[];
}

interface CatalogMeta {
  category: Exclude<CommandCategory, "All">;
  kind: CommandCatalogItem["kind"];
  signature: string;
  descriptions: Record<DocLanguage, string>;
  snippet: string;
}

const KEYWORD_META: Record<string, CatalogMeta> = {
  VAR: {
    category: "Variables & Types",
    kind: "keyword",
    signature: "baryabol [type] name = value",
    descriptions: {
      en: "Declares a variable (optional; plain name = value also works).",
      tl: "Nagdedeklara ng variable (opsyonal; puwede rin ang diretsong pangalan = halaga).",
      es: "Declara una variable (opcional; también funciona nombre = valor).",
      ja: "変数を宣言します（省略可能。そのまま 変数名 = 値 でも宣言できます）。",
      id: "Mendeklarasikan variabel (opsional; nama = nilai langsung juga dapat dipakai).",
    },
    snippet: 'baryabol pangalan = "Diwa"',
  },
  "TYPE_HINT:number": {
    category: "Variables & Types",
    kind: "type",
    signature: "baryabol numero x = 42",
    descriptions: {
      en: "Static numeric type hint checked before bytecode lowering.",
      tl: "Uri ng datos para sa numero na sinusuri bago gawing bytecode.",
      es: "Anotación estática de tipo numérico verificada antes de generar bytecode.",
      ja: "バイトコード生成前にチェックされる数値型の静的型ヒントです。",
      id: "Petunjuk tipe numerik statis yang diperiksa sebelum kompilasi ke bytecode.",
    },
    snippet: "baryabol numero puntos = 100",
  },
  "TYPE_HINT:string": {
    category: "Variables & Types",
    kind: "type",
    signature: 'baryabol teksto s = "Hello"',
    descriptions: {
      en: "Static text/string type hint checked by the compiler.",
      tl: "Uri ng datos para sa teksto (string) na sinusuri ng compiler.",
      es: "Anotación estática de tipo texto verificada por el compilador.",
      ja: "コンパイラによって検証される文字列型の静的型ヒントです。",
      id: "Petunjuk tipe teks/string statis yang diperiksa oleh kompilator.",
    },
    snippet: 'baryabol teksto mensahe = "Kumusta!"',
  },
  "TYPE_HINT:boolean": {
    category: "Variables & Types",
    kind: "type",
    signature: "baryabol totoo_ba ok = tama",
    descriptions: {
      en: "Static boolean type hint (tama or mali).",
      tl: "Uri ng datos para sa boolean (tama o mali).",
      es: "Anotación estática de tipo booleano (verdadero o falso).",
      ja: "真偽値（tama / true または mali / false）の静的型ヒントです。",
      id: "Petunjuk tipe boolean statis (tama/benar atau mali/salah).",
    },
    snippet: "baryabol totoo_ba handa = tama",
  },
  "TYPE_HINT:list": {
    category: "Variables & Types",
    kind: "type",
    signature: "baryabol listahan items = [...]  /  listahan(1, 2)",
    descriptions: {
      en: "Static list/array type hint or constructor call listahan(...) for ordered collections.",
      tl: "Uri ng datos o pang-gawang listahan(...) para sa magkakasunod na item.",
      es: "Anotación estática de lista o constructor listahan(...) para colecciones ordenadas.",
      ja: "順序付きコレクション用の型ヒント、または listahan(...) リスト生成呼び出しです。",
      id: "Petunjuk tipe daftar atau pembuat listahan(...) untuk kumpulan nilai berurutan.",
    },
    snippet: 'baryabol gamit = listahan("espada", "kalasag")\nipakita gamit',
  },
  "TYPE_HINT:dict": {
    category: "Variables & Types",
    kind: "type",
    signature: "baryabol talaan obj = talaan()  /  talaan(\"hp\", 100)",
    descriptions: {
      en: "Static dictionary/map type hint or constructor talaan(...) for key-value records.",
      tl: "Uri ng datos o pang-gawang talaan(...) para sa mga rekord na may susi at halaga.",
      es: "Anotación estática o constructor talaan(...) para mapas clave-valor.",
      ja: "キーと値の辞書型ヒント、または talaan(...) 辞書生成呼び出しです。",
      id: "Petunjuk tipe kamus atau pembuat talaan(...) untuk pasangan kunci-nilai.",
    },
    snippet: 'baryabol player = talaan("hp", 100, "ginto", 50)\nipakita player.hp',
  },
  "BOOL:true": {
    category: "Variables & Types",
    kind: "keyword",
    signature: "tama / true / verdadero",
    descriptions: {
      en: "Boolean literal representing logical truth.",
      tl: "Halagang boolean na kumakatawan sa totoo o tama.",
      es: "Literal booleano que representa verdad lógica.",
      ja: "論理的な「真」を表す真偽値リテラルです。",
      id: "Literal boolean yang menyatakan nilai benar secara logis.",
    },
    snippet: "handa = tama",
  },
  "BOOL:false": {
    category: "Variables & Types",
    kind: "keyword",
    signature: "mali / false / falso",
    descriptions: {
      en: "Boolean literal representing logical falsehood.",
      tl: "Halagang boolean na kumakatawan sa hindi totoo o mali.",
      es: "Literal booleano que representa falsedad lógica.",
      ja: "論理的な「偽」を表す真偽値リテラルです。",
      id: "Literal boolean yang menyatakan nilai salah secara logis.",
    },
    snippet: "tapos_na = mali",
  },
  "NULL:null": {
    category: "Variables & Types",
    kind: "keyword",
    signature: "wala / null / none / nulo",
    descriptions: {
      en: "Represents an empty or missing value (wala, null, none).",
      tl: "Kumakatawan sa walang laman o nawawalang halaga (wala, walang_laman, null).",
      es: "Representa un valor vacío o ausente (nulo, nada, null).",
      ja: "空または値が存在しないことを表すリテラルです（mu / nashi / null）。",
      id: "Menyatakan nilai kosong atau tidak ada data (kosong, null).",
    },
    snippet: 'baryabol hawak = wala\nipakita uri_ng hawak',
  },
  STRUCT: {
    category: "Variables & Types",
    kind: "keyword",
    signature: "anyo Pangalan\n    field = default",
    descriptions: {
      en: "Defines a reusable object blueprint with default fields (anyo, struct, blueprint).",
      tl: "Gumagawa ng padron o blueprint ng bagay na may mga default na field (anyo, balangkas).",
      es: "Define una plantilla de objeto reutilizable con campos predeterminados (estructura).",
      ja: "既定フィールドを持つ再利用可能なオブジェクト設計図（構造体）を定義します。",
      id: "Mendefinisikan cetak biru objek dengan properti bawaan yang dapat dipakai ulang.",
    },
    snippet: 'anyo Bayani\n    pangalan = "Diwa"\n    hp = 100\n\nbaryabol b = bagong Bayani "Juan", 120\nipakita b.pangalan',
  },
  NEW: {
    category: "Variables & Types",
    kind: "keyword",
    signature: "bagong Pangalan [args...]",
    descriptions: {
      en: "Instantiates a new object from an anyo / struct blueprint (bagong, new).",
      tl: "Gumagawa ng bagong instance mula sa isang anyo o blueprint (bagong, new).",
      es: "Crea una nueva instancia a partir de una plantilla estructura (nuevo).",
      ja: "anyo / struct の設計図から新しいオブジェクトを作成します。",
      id: "Membuat objek baru dari cetak biru struktur (baru, new).",
    },
    snippet: 'baryabol kalaban = bagong Halimaw "Goblin", 40',
  },
  IMPORT: {
    category: "Functions",
    kind: "keyword",
    signature: 'gamitin "file.diwa"',
    descriptions: {
      en: "Loads functions, structs, and helpers from another offline .diwa project or file.",
      tl: "Kumukuha ng mga function, anyo, at utos mula sa ibang offline na .diwa file (gamitin).",
      es: "Importa funciones y estructuras desde otro archivo .diwa sin conexión.",
      ja: "別のオフライン .diwa ファイルやプロジェクトから関数・構造体を読み込みます。",
      id: "Mengimpor fungsi dan struktur dari proyek atau file .diwa lain secara offline.",
    },
    snippet: 'gamitin "tulong.diwa"',
  },
  IF: {
    category: "Control Flow",
    kind: "keyword",
    signature: "kung / kapag <condition>",
    descriptions: {
      en: "Starts an indented conditional branch.",
      tl: "Nagsisimula ng sangay na may kondisyon gamit ang indention.",
      es: "Inicia una rama condicional con bloque indentado.",
      ja: "インデントされた条件分岐ブロックを開始します。",
      id: "Memulai cabang bersyarat menggunakan blok berindentasi.",
    },
    snippet: 'kung puntos >= 100\n    ipakita "Panalo!"',
  },
  ELIF: {
    category: "Control Flow",
    kind: "keyword",
    signature: "kung hindi kung / kapag hindi kapag / or else if <condition>",
    descriptions: {
      en: "Chained conditional branch when previous conditions fail (kung hindi kung, kapag hindi kapag, or else if, elif).",
      tl: "Karugtong na kondisyon (kung hindi kung / kapag hindi kapag / or else if) kapag mali ang mga naunang kung/kapag.",
      es: "Rama condicional encadenada si las condiciones anteriores fallan.",
      ja: "直前の条件が偽だった場合に評価される追加の条件分岐です。",
      id: "Cabang kondisi lanjutan ketika kondisi sebelumnya bernilai salah.",
    },
    snippet: 'kung x > 10\n    ipakita "Malaki"\nkung hindi kung x == 10\n    ipakita "Sakto"',
  },
  ELSE: {
    category: "Control Flow",
    kind: "keyword",
    signature: "kung_hindi / kung hindi / kapag hindi / or else",
    descriptions: {
      en: "Fallback branch executed when all preceding conditions are false (kung_hindi, kung hindi, or else, else, kundi).",
      tl: "Panghuling sangay (kung_hindi / kung hindi / or else) kapag lahat ng naunang kondisyon ay mali.",
      es: "Rama alternativa que se ejecuta cuando todas las condiciones anteriores son falsas.",
      ja: "すべての先行条件が偽のときに実行されるフォールバック分岐です。",
      id: "Cabang cadangan yang dijalankan jika semua kondisi sebelumnya salah.",
    },
    snippet: 'kung handa\n    ipakita "Simula"\nkung_hindi\n    ipakita "Maghintay"',
  },
  MATCH: {
    category: "Control Flow",
    kind: "keyword",
    signature: "piliin <expr>",
    descriptions: {
      en: "Compares a value against multiple kaso / case branches without fallthrough.",
      tl: "Inihahambing ang isang halaga sa mga sangay ng kaso nang malinis.",
      es: "Compara un valor contra múltiples ramas caso sin ejecución en cascada.",
      ja: "値を複数の kaso / case 分岐と順番に比較します。",
      id: "Membandingkan nilai dengan beberapa cabang kaso / case secara langsung.",
    },
    snippet: 'piliin sagot\n    kaso "1"\n        ipakita "Laban"\n    kaso "2", "3"\n        ipakita "Tindahan"\n    iba_pa\n        ipakita "Hindi kilala"',
  },
  CASE: {
    category: "Control Flow",
    kind: "keyword",
    signature: "kaso v1, v2",
    descriptions: {
      en: "Defines one or more comma-separated values to match inside a piliin block.",
      tl: "Nagtatakda ng isa o higit pang halagang itutugma sa loob ng piliin.",
      es: "Define uno o más valores separados por coma dentro de un bloque elegir.",
      ja: "piliin / match ブロック内で一致させる値を1つ以上（カンマ区切り）指定します。",
      id: "Menentukan satu atau beberapa nilai yang dicocokkan di dalam blok pilih.",
    },
    snippet: 'kaso "1", "oo"\n    ipakita "Pinili"',
  },
  DEFAULT: {
    category: "Control Flow",
    kind: "keyword",
    signature: "iba_pa / default",
    descriptions: {
      en: "Fallback branch inside piliin / match when no kaso pattern matches.",
      tl: "Panghuling sangay sa piliin kapag walang tumugmang kaso.",
      es: "Rama alternativa dentro de elegir cuando ningún caso coincide.",
      ja: "どの kaso にも一致しなかった場合に実行される既定の分岐です。",
      id: "Cabang cadangan di dalam pilih ketika tidak ada kaso yang cocok.",
    },
    snippet: 'iba_pa\n    ipakita "Walang tugma"',
  },
  TRY: {
    category: "Control Flow",
    kind: "keyword",
    signature: "subukan / try",
    descriptions: {
      en: "Runs code that may fail safely so runtime errors jump to saluhin / catch.",
      tl: "Ligtas na pinapatakbo ang code upang masalo ng saluhin ang anumang error.",
      es: "Ejecuta código de forma segura para que los errores pasen a capturar.",
      ja: "エラーが発生する可能性のある処理を安全に実行し、saluhin で捕捉します。",
      id: "Menjalankan kode secara aman agar galat runtime ditangani oleh tangkap.",
    },
    snippet: 'subukan\n    numero = gawing_numero sagot\n    ipakita numero * 2\nsaluhin err\n    ipakita "Hindi wastong numero: {err}"',
  },
  CATCH: {
    category: "Control Flow",
    kind: "keyword",
    signature: "saluhin [errVar]",
    descriptions: {
      en: "Handles runtime errors thrown inside subukan / try with an optional error variable.",
      tl: "Sinasalo ang mga error mula sa subukan at opsyonal na inilalagay ang mensahe sa variable.",
      es: "Maneja errores ocurridos en intentar, guardando el mensaje en una variable opcional.",
      ja: "subukan ブロックで発生した実行時エラーを受け取って処理します。",
      id: "Menangani galat runtime dari blok coba dengan variabel pesan opsional.",
    },
    snippet: 'saluhin err\n    ipakita "May error: {err}"',
  },
  THROW: {
    category: "Control Flow",
    kind: "keyword",
    signature: 'ihagis "mensahe"  /  throw "message"',
    descriptions: {
      en: "Throws a custom runtime error that can be caught safely by subukan / saluhin.",
      tl: "Naghahagis ng sariling runtime error na puwedeng saluhin ng subukan / saluhin (ihagis / itapon).",
      es: "Lanza un error personalizado en tiempo de ejecución que puede capturarse con intentar / capturar.",
      ja: "subukan / saluhin（try / catch）で捕捉できるカスタム実行時エラーを送出します。",
      id: "Melempar galat runtime kustom yang dapat ditangkap oleh blok coba / tangkap.",
    },
    snippet: 'subukan\n    ihagis "Kulambo: kulang sa bala!"\nsaluhin err\n    ipakita "Nasalo: {err}"',
  },
  WHILE: {
    category: "Control Flow",
    kind: "keyword",
    signature: "habang <condition>",
    descriptions: {
      en: "Repeats an indented block as long as the condition remains true.",
      tl: "Inuulit ang bloke ng code habang nananatiling totoo ang kondisyon.",
      es: "Repite un bloque indentado mientras la condición sea verdadera.",
      ja: "条件が真である間、インデントされたブロックを繰り返し実行します。",
      id: "Mengulang blok berindentasi selama kondisi masih bernilai benar.",
    },
    snippet: "bilang = 3\nhabang bilang > 0\n    ipakita bilang\n    bilang -= 1",
  },
  REPEAT: {
    category: "Control Flow",
    kind: "keyword",
    signature: "ulitin <count>",
    descriptions: {
      en: "Runs an indented block a fixed number of times.",
      tl: "Tumatakbo ang bloke ng code nang may tiyak na bilang ng pag-ulit.",
      es: "Ejecuta un bloque indentado un número fijo de veces.",
      ja: "指定した回数だけインデントされたブロックを繰り返します。",
      id: "Menjalankan blok berindentasi sebanyak jumlah pengulangan tertentu.",
    },
    snippet: 'ulitin 3\n    ipakita "Hakbang"',
  },
  FOREACH: {
    category: "Control Flow",
    kind: "keyword",
    signature: "para_sa item sa listahan",
    descriptions: {
      en: "Iterates through every element of a list or key of a dictionary.",
      tl: "Iniisa-isa ang bawat laman ng listahan o bawat susi ng talaan.",
      es: "Recorre cada elemento de una lista o clave de un diccionario.",
      ja: "リストの各要素または辞書の各キーを順番に反復処理します。",
      id: "Mengiterasi setiap elemen dalam daftar atau kunci dalam kamus.",
    },
    snippet: 'baryabol kulay = ["pula", "asul", "dilaw"]\npara_sa k sa kulay\n    ipakita k',
  },
  IN: {
    category: "Control Flow",
    kind: "keyword",
    signature: "sa / in / en",
    descriptions: {
      en: "Connector keyword between loop variable and iterable collection.",
      tl: "Pang-ugnay sa pagitan ng loop variable at ng listahan o talaan.",
      es: "Palabra conectora entre la variable del bucle y la colección iterable.",
      ja: "ループ変数と反復対象のコレクションをつなぐキーワードです。",
      id: "Kata penghubung antara variabel perulangan dan koleksi yang diiterasi.",
    },
    snippet: "para_sa x sa [1, 2, 3]\n    ipakita x",
  },
  FROM: {
    category: "Control Flow",
    kind: "keyword",
    signature: "para_sa i mula 1 hanggang 10",
    descriptions: {
      en: "Starts a numeric range loop (from start value).",
      tl: "Nagsisimula ng saklaw ng bilang sa para_sa loop (mula, gikan, from).",
      es: "Indica el valor inicial en un bucle de rango numérico (desde).",
      ja: "数値範囲ループの開始値を指定します（kara / from）。",
      id: "Menentukan nilai awal dalam perulangan rentang angka (dari, from).",
    },
    snippet: "para_sa i mula 1 hanggang 5\n    ipakita i",
  },
  TO: {
    category: "Control Flow",
    kind: "keyword",
    signature: "para_sa i mula 1 hanggang 10",
    descriptions: {
      en: "Inclusive upper/end bound for a numeric range loop (hanggang, to).",
      tl: "Itinatakda ang huling bilang na kasama sa para_sa loop (hanggang, hangtod, to).",
      es: "Límite final inclusivo para un bucle de rango numérico (hasta).",
      ja: "数値範囲ループの終了値（その値を含む）を指定します（made / to）。",
      id: "Batas akhir inklusif untuk perulangan rentang angka (sampai, to).",
    },
    snippet: "para_sa antas mula 1 hanggang 3\n    ipakita antas",
  },
  STEP: {
    category: "Control Flow",
    kind: "keyword",
    signature: "para_sa i mula 10 hanggang 1 hakbang -2",
    descriptions: {
      en: "Optional step increment/decrement for a range loop (hakbang, step).",
      tl: "Opsyonal na laki ng hakbang (pataas o pababa) sa para_sa range loop (hakbang, lakang).",
      es: "Incremento o decremento opcional en cada iteración de un bucle de rango (paso).",
      ja: "範囲ループの増減幅を指定します（省略時は 1）。",
      id: "Langkah kenaikan atau penurunan opsional pada perulangan rentang (langkah, step).",
    },
    snippet: "para_sa i mula 10 hanggang 0 hakbang -2\n    ipakita i",
  },
  BREAK: {
    category: "Control Flow",
    kind: "keyword",
    signature: "huminto / hinto / break",
    descriptions: {
      en: "Exits the innermost loop immediately (huminto, hinto, break).",
      tl: "Agad na humihinto at lumalabas sa kasalukuyang loop (huminto / hinto).",
      es: "Sale inmediatamente del bucle más interno.",
      ja: "最も内側のループから即座に抜け出します。",
      id: "Langsung menghentikan dan keluar dari perulangan terdalam.",
    },
    snippet: "huminto",
  },
  BREAK_ALL: {
    category: "Control Flow",
    kind: "keyword",
    signature: "hinto_lahat / break_all",
    descriptions: {
      en: "Exits all nested loops immediately and jumps after the outermost loop.",
      tl: "Agad na humihinto at lumalabas sa lahat ng magkakapatong na loop.",
      es: "Sale inmediatamente de todos los bucles anidados.",
      ja: "ネストされたすべてのループから即座に抜け出します。",
      id: "Langsung keluar dari semua perulangan bersarang sekaligus.",
    },
    snippet: "hinto_lahat",
  },
  CONTINUE: {
    category: "Control Flow",
    kind: "keyword",
    signature: "tuloy / continue",
    descriptions: {
      en: "Skips to the next iteration of the innermost loop.",
      tl: "Nilalaktawan ang natitirang bahagi at dumidiretso sa susunod na ikot ng loop.",
      es: "Salta a la siguiente iteración del bucle más interno.",
      ja: "残りの処理をスキップしてループの次の反復へ進みます。",
      id: "Melompat langsung ke iterasi berikutnya dari perulangan terdalam.",
    },
    snippet: "tuloy",
  },
  RETURN: {
    category: "Functions",
    kind: "keyword",
    signature: "ibalik <expr>  /  balik <expr>",
    descriptions: {
      en: "Returns a value from a function and exits it (ibalik / balik).",
      tl: "Nagbabalik ng resulta mula sa function at tinatapos ito (ibalik / balik).",
      es: "Devuelve un valor desde una función y termina su ejecución.",
      ja: "関数から値を返して呼び出し元へ処理を戻します。",
      id: "Mengembalikan nilai dari fungsi lalu keluar dari fungsi tersebut.",
    },
    snippet: "balik resulta",
  },
  PASS: {
    category: "Control Flow",
    kind: "keyword",
    signature: "pass / laktaw",
    descriptions: {
      en: "Explicit no-op placeholder inside an indented block.",
      tl: "Walang-lamang palatandaan sa loob ng isang bloke ng code.",
      es: "Marcador vacío explícito dentro de un bloque indentado.",
      ja: "インデントブロック内で何もしないことを明示するプレースホルダです。",
      id: "Penanda kosong eksplisit di dalam blok berindentasi.",
    },
    snippet: "pass",
  },
  FN: {
    category: "Functions",
    kind: "keyword",
    signature: "gawa / gawin name param1 param2",
    descriptions: {
      en: "Declares a reusable function without parentheses or braces (gawa, gawin, fn, def).",
      tl: "Gumagawa ng function (gawa / gawin) kahit walang panaklong, tutuldok, o brace.",
      es: "Declara una función reutilizable sin paréntesis ni llaves.",
      ja: "括弧や波括弧なしで再利用可能な関数を定義します。",
      id: "Mendeklarasikan fungsi yang dapat digunakan ulang tanpa tanda kurung atau kurawal.",
    },
    snippet: "gawa bawas damage\n    baryabol castle_hp = castle_hp - damage\n    ipakita \"Damage {damage}\"\n\ntawag bawas 10",
  },
  CALL: {
    category: "Functions",
    kind: "keyword",
    signature: "tawag pangalan [args...]",
    descriptions: {
      en: "Calls a declared function by name with optional space-separated arguments (tawag, call).",
      tl: "Tinatawag ang ginawang function gamit ang pangalan at opsyonal na mga argumento (tawag).",
      es: "Llama a una función declarada por su nombre con argumentos opcionales separados por espacio.",
      ja: "定義した関数を名前で呼び出し、必要に応じてスペース区切りの引数を渡します。",
      id: "Memanggil fungsi yang sudah dibuat berdasarkan nama dengan argumen opsional.",
    },
    snippet: "gawa dice\n    baryabol d = buong_tsamba 1 6\n    ibalik d\n\nbaryabol result = tawag dice\nipakita \"Dice {result}\"",
  },
  TEST: {
    category: "Functions",
    kind: "keyword",
    signature: 'subok "test name"  /  test "test name"',
    descriptions: {
      en: "Declares an isolated unit test block executed by Run Tests (subok, test, prueba, tesuto, uji).",
      tl: "Gumagawa ng nakabukod na unit test block na pinapatakbo ng Run Tests at nilalaktawan sa normal na pagtakbo (subok / test).",
      es: "Declara un bloque de prueba unitaria aislado que se ejecuta desde Run Tests y se omite en la ejecución normal.",
      ja: "通常の実行ではスキップされ、テストランナーで実行される単体テストブロックを定義します。",
      id: "Mendeklarasikan blok uji unit terisolasi yang dijalankan lewat Run Tests dan dilewati saat eksekusi normal.",
    },
    snippet: 'subok "sum test"\n    patunayan (2 + 2) == 4\n    ipakita "Passed!"',
  },
  SCENE: {
    category: "Functions",
    kind: "keyword",
    signature: "eksena Console  /  eksena Website",
    descriptions: {
      en: "Selects Console or Website Mode (eksena Console or eksena Website).",
      tl: "Pumipili kung Console o Website Mode ang script (eksena Console o eksena Website).",
      es: "Selecciona modo Consola o Sitio Web (eksena Console o eksena Website).",
      ja: "コンソールまたはウェブサイトモードを指定します（eksena Console / eksena Website）。",
      id: "Memilih mode Konsol atau Website (eksena Console atau eksena Website).",
    },
    snippet: 'eksena Website',
  },
  BUTTON: {
    category: "Console I/O",
    kind: "keyword",
    signature: 'pindutan "Heal"\n    hp += 20',
    descriptions: {
      en: "Creates a real clickable HTML button in Website Mode with an optional indented Diwa click action block.",
      tl: "Gumagawa ng totoong napipindot na button sa Website Mode (.html) na may opsyonal na naka-indent na aksyon.",
      es: "Crea un botón HTML real y clicable en Modo Web con un bloque de acciones indentado opcional.",
      ja: "ウェブサイトモードの .html で実際にクリックできるボタンを作成し、クリック時の処理を実行します。",
      id: "Membuat tombol HTML asli yang dapat diklik di Mode Website dengan blok aksi berindentasi.",
    },
    snippet: 'pindutan "Heal"\n    hp += 20\n    talata "Gumaling! HP: {hp}"',
  },
  MACRO: {
    category: "Macros & Operators",
    kind: "keyword",
    signature: "salita <new_word> = <existing_keyword>",
    descriptions: {
      en: "Defines a custom regional or personal keyword alias in the lexer.",
      tl: "Nagtatakda ng sariling salita o rehiyonal na alias para sa isang utos.",
      es: "Define un alias personalizado o regional para cualquier palabra clave en el lexer.",
      ja: "レキサー上で独自のキーワードや方言エイリアスを定義します。",
      id: "Mendefinisikan alias kata kunci khusus atau bahasa daerah di lexer.",
    },
    snippet: 'salita sabihin = ipakita\nsabihin "Gamit ang sariling salita!"',
  },
  "OP:&&": {
    category: "Macros & Operators",
    kind: "operator",
    signature: "a at b  /  a and b",
    descriptions: {
      en: "Logical AND operator (both sides must be truthy).",
      tl: "Operador na AND: kailangang parehong totoo ang magkabilang panig.",
      es: "Operador lógico Y (ambos lados deben ser verdaderos).",
      ja: "論理積（AND）演算子です（両辺が真のとき真になります）。",
      id: "Operator logika DAN (kedua sisi harus bernilai benar).",
    },
    snippet: 'kung buhay > 0 at may_susi\n    ipakita "Bukas ang pinto"',
  },
  "OP:||": {
    category: "Macros & Operators",
    kind: "operator",
    signature: "a o b  /  a or b",
    descriptions: {
      en: "Logical OR operator (true if either side is truthy).",
      tl: "Operador na OR: totoo kung kahit isa sa magkabilang panig ay totoo.",
      es: "Operador lógico O (verdadero si al menos un lado es verdadero).",
      ja: "論理和（OR）演算子です（どちらか一方が真なら真になります）。",
      id: "Operator logika ATAU (benar jika salah satu sisi bernilai benar).",
    },
    snippet: 'kung admin o guro\n    ipakita "Pinayagan"',
  },
  "OP:!": {
    category: "Macros & Operators",
    kind: "operator",
    signature: "hindi cond  /  not cond",
    descriptions: {
      en: "Logical NOT operator (negates a boolean expression).",
      tl: "Operador na NOT: binabaligtad ang totoo patungong mali at kabaligtaran.",
      es: "Operador lógico NO (invierte el valor booleano de una expresión).",
      ja: "論理否定（NOT）演算子です（真偽値を反転させます）。",
      id: "Operator logika BUKAN (membalikkan nilai boolean ekspresi).",
    },
    snippet: 'kung hindi tapos\n    ipakita "Tuloy lang"',
  },
};

const BUILTIN_META: Record<string, CatalogMeta> = {
  print: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'ipakita / sabihin "text {expr}"',
    descriptions: {
      en: "Prints text, numbers, lists, or dictionaries to the Console Terminal.",
      tl: "Nagpi-print ng teksto, numero, listahan, o talaan sa Console Terminal.",
      es: "Imprime texto, números, listas o diccionarios en la Terminal de Consola.",
      ja: "テキスト・数値・リスト・辞書をコンソール端末に出力します。",
      id: "Mencetak teks, angka, daftar, atau kamus ke Terminal Konsol.",
    },
    snippet: 'ipakita "Kumusta, Diwa!"',
  },
  input: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'magtanong "Prompt: "',
    descriptions: {
      en: "Pauses script execution and reads a line of user input from the Console.",
      tl: "Pinapahinto pansamantala ang script upang humingi ng sagot mula sa user.",
      es: "Pausa el script y lee una línea ingresada por el usuario en la Consola.",
      ja: "実行を一時停止し、コンソールからユーザーの入力を1行読み取ります。",
      id: "Menjeda eksekusi skrip untuk membaca satu baris masukan pengguna dari Konsol.",
    },
    snippet: 'pangalan = magtanong "Ano ang pangalan mo? "\nipakita "Kumusta, {pangalan}!"',
  },
  make_dict: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'talaan() / talaan("susi", halaga) / gumawa_talaan',
    descriptions: {
      en: "Creates a new dictionary (optionally initialized with key-value pairs).",
      tl: "Gumagawa ng bagong talaan (dictionary) na puwedeng may panimulang susi at halaga.",
      es: "Crea un nuevo diccionario (opcionalmente inicializado con pares clave-valor).",
      ja: "新しい辞書を作成します（初期のキーと値の組を渡すこともできます）。",
      id: "Membuat kamus baru (opsional dengan pasangan kunci-nilai awal).",
    },
    snippet: 'baryabol bayani = talaan("hp", 100, "antay", 1)\nipakita bayani.hp',
  },
  make_list: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'listahan() / listahan("a", "b") / gumawa_listahan',
    descriptions: {
      en: "Creates a new list/array from zero or more arguments.",
      tl: "Gumagawa ng bagong listahan (array) mula sa zero o higit pang halaga.",
      es: "Crea una nueva lista o arreglo a partir de cero o más elementos.",
      ja: "0個以上の引数から新しいリスト（配列）を作成します。",
      id: "Membuat daftar/array baru dari nol atau lebih nilai.",
    },
    snippet: 'baryabol bag = listahan("espada", "potion")\nipakita bag',
  },
  len: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "bilang target / haba(target)",
    descriptions: {
      en: "Returns the length of a list, string, or key count of a dictionary.",
      tl: "Ibinabalik ang bilang ng laman sa listahan, haba ng teksto, o bilang ng susi.",
      es: "Devuelve la longitud de una lista, texto o cantidad de claves de un diccionario.",
      ja: "リストの要素数、文字列の長さ、または辞書のキー数を返します。",
      id: "Mengembalikan panjang daftar, teks, atau jumlah kunci dalam kamus.",
    },
    snippet: "ipakita bilang([10, 20, 30])",
  },
  push: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "idagdag list, value",
    descriptions: {
      en: "Appends an element to a list and returns the updated length.",
      tl: "Nagdaragdag ng bagong item sa dulo ng listahan at ibinabalik ang bagong haba.",
      es: "Agrega un elemento al final de una lista y devuelve la nueva longitud.",
      ja: "リストの末尾に要素を追加し、更新後の長さを返します。",
      id: "Menambahkan elemen ke akhir daftar dan mengembalikan panjang terbaru.",
    },
    snippet: 'baryabol listahan bag = ["tubig"]\nidagdag bag, "tinapay"\nipakita bag',
  },
  pop: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "alisin list, [index]",
    descriptions: {
      en: "Removes and returns the last element (or element at index) from a list.",
      tl: "Tinatanggal at ibinabalik ang huling item (o item sa napiling index) sa listahan.",
      es: "Elimina y devuelve el último elemento (o el del índice indicado) de una lista.",
      ja: "リストの末尾（または指定位置）の要素を取り除いてその値を返します。",
      id: "Menghapus dan mengembalikan elemen terakhir (atau di indeks tertentu) dari daftar.",
    },
    snippet: "huli = alisin gamit",
  },
  contains: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "laman target, item",
    descriptions: {
      en: "Checks if a list, string, or dictionary contains the specified item/key.",
      tl: "Sinusuri kung mayroon ng tinukoy na item o susi sa listahan, teksto, o talaan.",
      es: "Comprueba si una lista, cadena o diccionario contiene el elemento o clave indicado.",
      ja: "リスト・文字列・辞書に指定した要素やキーが含まれるかを判定します。",
      id: "Memeriksa apakah daftar, teks, atau kamus memuat item atau kunci tertentu.",
    },
    snippet: 'ipakita laman(["a", "b"], "a")',
  },
  split: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'hati text, ","',
    descriptions: {
      en: "Splits a string into a list of substrings using a separator.",
      tl: "Hinahati ang teksto sa isang listahan gamit ang napiling panghiwalay.",
      es: "Divide una cadena de texto en una lista usando un separador.",
      ja: "区切り文字を使って文字列を分割し、部分文字列のリストを返します。",
      id: "Memecah string menjadi daftar potongan teks menggunakan pemisah.",
    },
    snippet: 'mga_salita = hati "isa,dalawa,tatlo", ","\nipakita mga_salita',
  },
  join: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'dugtong list, " - "',
    descriptions: {
      en: "Joins list elements into a single string with the given separator.",
      tl: "Pinagdurugtong ang mga laman ng listahan sa iisang teksto gamit ang pangdugtong.",
      es: "Une los elementos de una lista en un solo texto con el separador indicado.",
      ja: "リストの各要素を指定した区切り文字で連結し、1つの文字列にします。",
      id: "Menggabungkan elemen daftar menjadi satu teks dengan pemisah tertentu.",
    },
    snippet: 'ipakita dugtong(["isa", "dalawa"], " - ")',
  },
  upper: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'malaki(text) / upper(text)',
    descriptions: {
      en: "Converts all characters in a text string to uppercase.",
      tl: "Ginagawang malalaking titik (uppercase) ang lahat ng letra sa teksto.",
      es: "Convierte todos los caracteres de una cadena de texto a mayúsculas.",
      ja: "文字列内のすべての文字を大文字に変換します。",
      id: "Mengubah semua karakter dalam string teks menjadi huruf besar.",
    },
    snippet: 'ipakita malaki("kumusta diwa")',
  },
  lower: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'maliit(text) / lower(text)',
    descriptions: {
      en: "Converts all characters in a text string to lowercase.",
      tl: "Ginagawang maliliit na titik (lowercase) ang lahat ng letra sa teksto.",
      es: "Convierte todos los caracteres de una cadena de texto a minúsculas.",
      ja: "文字列内のすべての文字を小文字に変換します。",
      id: "Mengubah semua karakter dalam string teks menjadi huruf kecil.",
    },
    snippet: 'ipakita maliit("KUMUSTA DIWA")',
  },
  trim: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'linisin_teksto(text) / trim(text)',
    descriptions: {
      en: "Removes leading and trailing whitespace from a text string.",
      tl: "Tinatanggal ang mga sobrang espasyo sa unahan at dulo ng teksto.",
      es: "Elimina los espacios en blanco al inicio y al final de una cadena de texto.",
      ja: "文字列の先頭と末尾にある余分な空白を取り除きます。",
      id: "Menghapus spasi berlebih di awal dan akhir string teks.",
    },
    snippet: 'ipakita linisin_teksto("   kumusta mundo   ")',
  },
  replace: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'palitan text, "old", "new"',
    descriptions: {
      en: "Replaces every occurrence of a substring with another string.",
      tl: "Pinapalitan ang lahat ng tugmang bahagi ng teksto ng bagong salita.",
      es: "Reemplaza todas las apariciones de una subcadena por otro texto.",
      ja: "文字列内で一致するすべての部分文字列を別の文字列に置き換えます。",
      id: "Mengganti setiap kemunculan potongan teks dengan teks baru.",
    },
    snippet: 'ipakita palitan("mabuhay mundo", "mundo", "Diwa")',
  },
  sort: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "ayusin(list) / sort(list)",
    descriptions: {
      en: "Returns a new sorted copy of a list in ascending numeric or alphabetical order.",
      tl: "Nagbabalik ng bagong inayos na kopya ng listahan mula pinakamababa o paalpabeto.",
      es: "Devuelve una nueva copia ordenada de una lista en orden numérico o alfabético ascendente.",
      ja: "リストを昇順（数値順または辞書順）に並べ替えた新しいリストを返します。",
      id: "Mengembalikan salinan daftar baru yang diurutkan secara menaik atau alfabetis.",
    },
    snippet: "ipakita ayusin([30, 4, 12, 1])",
  },
  reverse: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "baligtarin(target) / reverse(target)",
    descriptions: {
      en: "Returns a reversed copy of a list or reverses the characters in a string.",
      tl: "Nagbabalik ng binaligtad na kopya ng listahan o binabaligtad ang mga titik ng teksto.",
      es: "Devuelve una copia invertida de una lista o invierte los caracteres de un texto.",
      ja: "リストの要素順、または文字列の文字順を反転した新しい値を返します。",
      id: "Mengembalikan salinan terbalik dari daftar atau membalikkan karakter dalam teks.",
    },
    snippet: 'ipakita baligtarin(["isa", "dalawa", "tatlo"])',
  },
  keys: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "mga_susi(dict)",
    descriptions: {
      en: "Returns a list containing all keys stored in a dictionary.",
      tl: "Ibinabalik ang listahan ng lahat ng susi sa loob ng isang talaan.",
      es: "Devuelve una lista con todas las claves almacenadas en un diccionario.",
      ja: "辞書に登録されているすべてのキーをリストとして返します。",
      id: "Mengembalikan daftar berisi semua kunci yang tersimpan dalam kamus.",
    },
    snippet: "ipakita mga_susi(player)",
  },
  index_of: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'hanapin(target, item) / index_of(target, item)',
    descriptions: {
      en: "Returns the zero-based index of an item in a list or substring in text, or -1 if not found.",
      tl: "Ibinabalik ang zero-based index ng item sa listahan o bahagi ng teksto, o -1 kapag wala.",
      es: "Devuelve el índice (desde 0) de un elemento en una lista o subcadena en un texto, o -1 si no existe.",
      ja: "リスト内の要素または文字列内の部分文字列の位置（0始まり）を返します（見つからない場合は -1）。",
      id: "Mengembalikan indeks (mulai dari 0) item dalam daftar atau subteks dalam string, atau -1 jika tidak ditemukan.",
    },
    snippet: 'ipakita hanapin(["a", "b", "c"], "b")\nipakita hanapin("Diwa Code", "Code")',
  },
  starts_with: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'nagsisimula_sa(text, prefix) / starts_with(text, prefix)',
    descriptions: {
      en: "Returns true if a text string starts with the specified prefix.",
      tl: "Nagbabalik ng tama kung nagsisimula ang teksto sa tinukoy na unlapi (prefix).",
      es: "Devuelve verdadero si el texto comienza con el prefijo especificado.",
      ja: "文字列が指定した接頭辞で始まる場合に真（true）を返します。",
      id: "Mengembalikan benar jika teks diawali dengan awalan yang ditentukan.",
    },
    snippet: 'ipakita nagsisimula_sa("https://diwa.dev", "https://")',
  },
  ends_with: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'nagtatapos_sa(text, suffix) / ends_with(text, suffix)',
    descriptions: {
      en: "Returns true if a text string ends with the specified suffix.",
      tl: "Nagbabalik ng tama kung nagtatapos ang teksto sa tinukoy na hulapi (suffix).",
      es: "Devuelve verdadero si el texto termina con el sufijo especificado.",
      ja: "文字列が指定した接尾辞で終わる場合に真（true）を返します。",
      id: "Mengembalikan benar jika teks diakhiri dengan akhiran yang ditentukan.",
    },
    snippet: 'ipakita nagtatapos_sa("laro.diwa", ".diwa")',
  },
  range: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "saklaw(stop) / saklaw(start, stop, [step])",
    descriptions: {
      en: "Generates a list of numbers from start (default 0) up to before stop, with an optional step.",
      tl: "Gumagawa ng listahan ng mga numero mula start (default 0) hanggang bago ang stop, na may opsyonal na hakbang.",
      es: "Genera una lista de números desde inicio (0 por defecto) hasta antes del límite, con paso opcional.",
      ja: "開始値（省略時は0）から終了値未満までの数値リストを、任意の間隔で生成します。",
      id: "Membuat daftar angka dari nilai awal (bawaan 0) hingga sebelum batas akhir dengan langkah opsional.",
    },
    snippet: "para_sa i sa saklaw(1, 10, 2)\n    ipakita i",
  },
  sin: {
    category: "Math & Random",
    kind: "builtin",
    signature: "sin(radians)",
    descriptions: {
      en: "Computes the trigonometric sine of an angle in radians.",
      tl: "Kinukuwenta ang trigonometric sine ng anggulong nasa radians.",
      es: "Calcula el seno trigonométrico de un ángulo en radianes.",
      ja: "ラジアン単位の角度に対する正弦（サイン）を計算します。",
      id: "Menghitung nilai sinus trigonometri dari sudut dalam radian.",
    },
    snippet: "ipakita sin(1.5708)",
  },
  cos: {
    category: "Math & Random",
    kind: "builtin",
    signature: "cos(radians)",
    descriptions: {
      en: "Computes the trigonometric cosine of an angle in radians.",
      tl: "Kinukuwenta ang trigonometric cosine ng anggulong nasa radians.",
      es: "Calcula el coseno trigonométrico de un ángulo en radianes.",
      ja: "ラジアン単位の角度に対する余弦（コサイン）を計算します。",
      id: "Menghitung nilai kosinus trigonometri dari sudut dalam radian.",
    },
    snippet: "ipakita cos(0)",
  },
  tan: {
    category: "Math & Random",
    kind: "builtin",
    signature: "tan(radians)",
    descriptions: {
      en: "Computes the trigonometric tangent of an angle in radians.",
      tl: "Kinukuwenta ang trigonometric tangent ng anggulong nasa radians.",
      es: "Calcula la tangente trigonométrica de un ángulo en radianes.",
      ja: "ラジアン単位の角度に対する正接（タンジェント）を計算します。",
      id: "Menghitung nilai tangen trigonometri dari sudut dalam radian.",
    },
    snippet: "ipakita tan(0.7854)",
  },
  pow: {
    category: "Math & Random",
    kind: "builtin",
    signature: "a ** b  /  lakas(base, exp)  /  pow(base, exp)",
    descriptions: {
      en: "Raises a base number to an exponent (also available via the right-associative ** operator).",
      tl: "Itinataas ang base sa kapangyarihan ng exponent (puwede rin gamitin ang ** operator).",
      es: "Eleva una base a la potencia del exponente (también disponible con el operador **).",
      ja: "底を指定した指数でべき乗します（** 演算子でも同じ計算ができます）。",
      id: "Memangkatkan bilangan dasar dengan eksponen tertentu (tersedia juga sebagai operator **).",
    },
    snippet: "ipakita 2 ** 10\nipakita lakas(3, 4)",
  },
  log: {
    category: "Math & Random",
    kind: "builtin",
    signature: "log(x, [base])",
    descriptions: {
      en: "Computes the natural logarithm of x (or base-N logarithm when a second base argument is passed).",
      tl: "Kinukuwenta ang natural logarithm ng x (o logarithm sa tinukoy na base kapag may pangalawang argumento).",
      es: "Calcula el logaritmo natural de x (o en base N si se pasa una segunda base).",
      ja: "x の自然対数を計算します（第2引数に底を渡すと任意の底の対数を求めます）。",
      id: "Menghitung logaritma natural dari x (atau logaritma berbasis N jika argumen kedua diberikan).",
    },
    snippet: "ipakita log(100, 10)",
  },
  abs: {
    category: "Math & Random",
    kind: "builtin",
    signature: "positibo(number) / abs(number)",
    descriptions: {
      en: "Returns the non-negative magnitude of a number.",
      tl: "Ibinabalik ang positibong halaga (absolute value) ng isang numero.",
      es: "Devuelve el valor absoluto no negativo de un número.",
      ja: "数値の絶対値（非負の大きさ）を返します。",
      id: "Mengembalikan nilai mutlak non-negatif dari sebuah angka.",
    },
    snippet: "ipakita positibo(-42)",
  },
  sqrt: {
    category: "Math & Random",
    kind: "builtin",
    signature: "ugat(number) / sqrt(number)",
    descriptions: {
      en: "Computes the square root of a number.",
      tl: "Kinukuwenta ang square root (parisukat na ugat) ng isang numero.",
      es: "Calcula la raíz cuadrada de un número.",
      ja: "数値の平方根（ルート）を計算します。",
      id: "Menghitung akar kuadrat dari sebuah angka.",
    },
    snippet: "ipakita ugat(144)",
  },
  min: {
    category: "Math & Random",
    kind: "builtin",
    signature: "pinakamababa a, b / min a, b",
    descriptions: {
      en: "Returns the smaller of two numeric values.",
      tl: "Ibinabalik ang mas maliit sa dalawang numero.",
      es: "Devuelve el menor de dos valores numéricos.",
      ja: "2つの数値のうち小さい方を返します。",
      id: "Mengembalikan nilai yang lebih kecil dari dua angka.",
    },
    snippet: "ipakita pinakamababa(12, 7)",
  },
  max: {
    category: "Math & Random",
    kind: "builtin",
    signature: "pinakamataas a, b / max a, b",
    descriptions: {
      en: "Returns the larger of two numeric values.",
      tl: "Ibinabalik ang mas malaki sa dalawang numero.",
      es: "Devuelve el mayor de dos valores numéricos.",
      ja: "2つの数値のうち大きい方を返します。",
      id: "Mengembalikan nilai yang lebih besar dari dua angka.",
    },
    snippet: "ipakita pinakamataas(12, 7)",
  },
  clamp: {
    category: "Math & Random",
    kind: "builtin",
    signature: "ikulong x, lo, hi",
    descriptions: {
      en: "Clamps a number within the inclusive range [lo, hi].",
      tl: "Pinananatili ang numero sa loob ng saklaw mula lo hanggang hi.",
      es: "Limita un número dentro del rango inclusivo [lo, hi].",
      ja: "数値を最小値 lo から最大値 hi の範囲内に収めます。",
      id: "Membatasi angka agar berada di dalam rentang inklusif [lo, hi].",
    },
    snippet: "ipakita ikulong(150, 0, 100)",
  },
  floor: {
    category: "Math & Random",
    kind: "builtin",
    signature: "ibaba(number) / floor(number)",
    descriptions: {
      en: "Rounds a number down to the nearest whole integer.",
      tl: "Ibinababa ang numero sa pinakamalapit na buong bilang.",
      es: "Redondea un número hacia abajo al entero más cercano.",
      ja: "数値を小数点以下切り捨てで最も近い整数にします。",
      id: "Membulatkan angka ke bawah menuju bilangan bulat terdekat.",
    },
    snippet: "ipakita ibaba(3.9)",
  },
  ceil: {
    category: "Math & Random",
    kind: "builtin",
    signature: "itaas(number) / ceil(number)",
    descriptions: {
      en: "Rounds a number up to the nearest whole integer.",
      tl: "Itinataas ang numero sa pinakamalapit na mas mataas na buong bilang.",
      es: "Redondea un número hacia arriba al entero más cercano.",
      ja: "数値を小数点以下切り上げで最も近い整数にします。",
      id: "Membulatkan angka ke atas menuju bilangan bulat terdekat.",
    },
    snippet: "ipakita itaas(3.1)",
  },
  round: {
    category: "Math & Random",
    kind: "builtin",
    signature: "bilugin(number) / round(number)",
    descriptions: {
      en: "Rounds a number to the nearest whole integer.",
      tl: "Nira-round ang numero sa pinakamalapit na buong bilang.",
      es: "Redondea un número al entero más cercano.",
      ja: "数値を四捨五入して最も近い整数にします。",
      id: "Membulatkan angka ke bilangan bulat terdekat.",
    },
    snippet: "ipakita bilugin(3.6)",
  },
  rand: {
    category: "Math & Random",
    kind: "builtin",
    signature: "random_numero lo, hi",
    descriptions: {
      en: "Generates a pseudo-random floating-point number in [lo, hi).",
      tl: "Gumagawa ng random na numero mula lo hanggang bago umabot sa hi.",
      es: "Genera un número aleatorio de punto flotante en [lo, hi).",
      ja: "lo 以上 hi 未満の範囲で擬似乱数を生成します。",
      id: "Menghasilkan angka acak desimal pada rentang [lo, hi).",
    },
    snippet: "ipakita floor(random_numero(1, 7))",
  },
  rand_int: {
    category: "Math & Random",
    kind: "builtin",
    signature: "buong_tsamba lo, hi",
    descriptions: {
      en: "Rolls a whole integer inclusively between lo and hi (ideal for dice or damage).",
      tl: "Bumubunot ng buong random na numero mula lo hanggang hi (kasama ang parehong dulo).",
      es: "Genera un número entero aleatorio inclusivo entre lo y hi.",
      ja: "lo から hi までの整数の乱数（両端を含む）を生成します。",
      id: "Menghasilkan bilangan bulat acak inklusif antara lo dan hi.",
    },
    snippet: "baryabol dice = buong_tsamba 1, 6\nipakita dice",
  },
  to_number: {
    category: "Variables & Types",
    kind: "builtin",
    signature: "gawing_numero value",
    descriptions: {
      en: "Converts numeric text or booleans into a number (throws a catchable error on invalid text).",
      tl: "Ginagawang numero ang teksto o boolean (puwedeng saluhin ng subukan kapag hindi numero).",
      es: "Convierte texto numérico o booleano a número (lanza error capturable si es inválido).",
      ja: "数値文字列や真偽値を数値へ変換します（無効な文字列では捕捉可能なエラーを出します）。",
      id: "Mengubah teks angka atau boolean menjadi angka (memicu galat yang bisa ditangkap jika tidak valid).",
    },
    snippet: 'baryabol edad = gawing_numero "25"\nipakita edad + 5',
  },
  to_text: {
    category: "Variables & Types",
    kind: "builtin",
    signature: "gawing_teksto value",
    descriptions: {
      en: "Converts any number, boolean, list, or dictionary into a text string.",
      tl: "Ginagawang teksto ang kahit anong numero, boolean, listahan, o talaan.",
      es: "Convierte cualquier número, booleano, lista o diccionario en texto.",
      ja: "数値・真偽値・リスト・辞書を文字列に変換します。",
      id: "Mengubah angka, boolean, daftar, atau kamus apa pun menjadi teks.",
    },
    snippet: 'baryabol mensahe = "Antas " + gawing_teksto 10\nipakita mensahe',
  },
  type_of: {
    category: "Variables & Types",
    kind: "builtin",
    signature: "uri_ng value",
    descriptions: {
      en: 'Returns the runtime type name ("number", "string", "boolean", "list", "dict", or "null").',
      tl: 'Ibinabalik ang uri ng halaga ("number", "string", "boolean", "list", "dict", o "null").',
      es: 'Devuelve el nombre del tipo en ejecución ("number", "string", "boolean", "list", "dict" o "null").',
      ja: '実行時の型名（"number", "string", "boolean", "list", "dict", "null"）を返します。',
      id: 'Mengembalikan nama tipe nilai saat runtime ("number", "string", "boolean", "list", "dict", atau "null").',
    },
    snippet: 'ipakita uri_ng 42\nipakita uri_ng wala',
  },
  print_color: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'kulay "green"  /  kulay "berde", "Tagumpay!"',
    descriptions: {
      en: "With 1 argument sets the active text color for upcoming output in Console & Website Mode; with 2 arguments prints colored text.",
      tl: "Kapag 1 argumento pinapalitan ang aktibong kulay ng teksto sa Console at Website Mode; kapag 2 argumento nagpi-print ng may kulay.",
      es: "Con 1 argumento fija el color de texto activo en Consola y Modo Web; con 2 imprime texto con color.",
      ja: "引数1つでコンソールとウェブサイト両方の文字色を設定し、引数2つで色付きテキストを出力します。",
      id: "Dengan 1 argumen mengatur warna teks aktif di Konsol & Mode Website; dengan 2 argumen mencetak teks berwarna.",
    },
    snippet: 'kulay "green"\nipakita "Kulay berde na ito!"\nkulay "white"',
  },
  web_title: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'pamagat "Aking Website"',
    descriptions: {
      en: "Renders a webpage heading/title in Website Mode .html output.",
      tl: "Gumagawa ng pamagat (heading) sa Website Mode .html.",
      es: "Muestra un título principal en la página web generada en Modo Web.",
      ja: "ウェブサイトモードの .html 出力に見出しタイトルを表示します。",
      id: "Menampilkan judul halaman pada keluaran .html Mode Website.",
    },
    snippet: 'pamagat "Maligayang Pagdating sa Diwa"',
  },
  web_paragraph: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'talata "Teksto ng pahina"',
    descriptions: {
      en: "Renders a paragraph block in Website Mode .html output.",
      tl: "Gumagawa ng talata (paragraph) sa Website Mode .html.",
      es: "Muestra un párrafo de texto en la página web generada en Modo Web.",
      ja: "ウェブサイトモードの .html 出力に段落テキストを表示します。",
      id: "Menampilkan paragraf teks pada keluaran .html Mode Website.",
    },
    snippet: 'talata "Ginawa gamit ang purong Diwa, offline lang!"',
  },
  web_image: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'larawan "larawan.png", ["Deskripsyon"]',
    descriptions: {
      en: "Embeds an image element in Website Mode .html using a file path, https://, or offline data:image/ URI.",
      tl: "Naglalagay ng larawan (image) sa Website Mode .html gamit ang file, https://, o offline data:image/.",
      es: "Inserta una imagen en Modo Web usando una ruta de archivo, https:// o data:image/.",
      ja: "ウェブサイトモードの .html に画像（ファイルパス、https://、または data:image/）を表示します。",
      id: "Menyisipkan gambar di Mode Website menggunakan path file, https://, atau data:image/.",
    },
    snippet: 'larawan "bayani.png", "Larawan ng Bayani"',
  },
  clear_screen: {
    category: "Console I/O",
    kind: "builtin",
    signature: "linis / linisin / clear",
    descriptions: {
      en: "Clears all previous output lines from the Console Terminal or Website preview.",
      tl: "Nililinis ang lahat ng nakaraang teksto sa Console o Website preview (linis / linisin).",
      es: "Limpia todas las líneas anteriores de la Terminal de Consola o vista web.",
      ja: "コンソール端末またはウェブサイトプレビューのこれまでの出力をすべて消去します。",
      id: "Membersihkan semua baris keluaran sebelumnya dari Terminal Konsol atau pratinjau web.",
    },
    snippet: 'linis\nipakita "Bagong eksena!"',
  },
  wait: {
    category: "Console I/O",
    kind: "builtin",
    signature: "maghintay 500",
    descriptions: {
      en: "Pauses script execution asynchronously for the specified milliseconds (up to 30,000 ms).",
      tl: "Nagpapahinto saglit sa takbo ng script nang nakasaad na millisecond (hal. maghintay 500).",
      es: "Pausa la ejecución de forma asíncrona durante los milisegundos indicados.",
      ja: "指定したミリ秒数だけスクリプトの実行を一時停止します。",
      id: "Menjeda eksekusi skrip selama jumlah milidetik yang ditentukan.",
    },
    snippet: 'ipakita "Tatlo..."\nmaghintay 400\nipakita "Dalawa!"',
  },
  play_sound: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'tunog "atake"  /  tunog 440, 200',
    descriptions: {
      en: 'Plays an offline retro Web Audio sound preset ("atake", "heal", "coin", "panalo", "error", "talo", "click") or frequency in Hz.',
      tl: 'Nagpapatugtog ng offline retro sound preset ("atake", "heal", "coin", "panalo", "error", "talo", "click") o frequency sa Hz.',
      es: "Reproduce un efecto retro sin conexión usando un preset o frecuencia en Hz.",
      ja: "オフラインの Web Audio API でレトロ効果音プリセットまたは指定周波数(Hz)を鳴らします。",
      id: "Memutar efek suara retro offline dari preset atau frekuensi Hz.",
    },
    snippet: 'tunog "coin"\ntunog 523, 180',
  },
  get_key: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'kunin_pindot "Pindot ng direksyon..."',
    descriptions: {
      en: "Waits for a single keyboard press without pressing Enter and returns the pressed key name.",
      tl: "Naghihintay ng isang pindot sa keyboard nang hindi na kailangan ng Enter (kunin_pindot).",
      es: "Espera una pulsación de tecla sin presionar Enter y devuelve el nombre de la tecla.",
      ja: "Enter キーを押さずに単一のキー入力を待機し、押されたキー名を返します。",
      id: "Menunggu satu penekanan tombol keyboard tanpa menekan Enter.",
    },
    snippet: 'baryabol key = kunin_pindot "Pindot ng kahit anong key..."\nipakita "Pinindot: {key}"',
  },
  progress_bar: {
    category: "Console I/O",
    kind: "builtin",
    signature: "bar value, max, [width]",
    descriptions: {
      en: "Builds an ASCII/Unicode progress bar string like [██████░░░░] for HP, mana, or XP.",
      tl: "Gumagawa ng text progress bar tulad ng [██████░░░░] para sa HP, mana, o XP.",
      es: "Genera una barra de progreso en texto como [██████░░░░] para HP o XP.",
      ja: "HP や経験値表示に便利な [██████░░░░] 形式のプログレスバー文字列を生成します。",
      id: "Membuat teks bilah progres seperti [██████░░░░] untuk HP atau XP.",
    },
    snippet: 'ipakita "HP " + bar(75, 100, 10)',
  },
  pick_random: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "pumili_isa list",
    descriptions: {
      en: "Returns a random element from a list, character from a string, or key from a dict (null if empty).",
      tl: "Pumipili ng isang random na item mula sa listahan, titik ng teksto, o susi ng talaan.",
      es: "Elige aleatoriamente un elemento de una lista, carácter de un texto o clave de un mapa.",
      ja: "リストの要素・文字列の文字・辞書のキーからランダムに1つ選んで返します。",
      id: "Memilih satu elemen acak dari daftar, karakter teks, atau kunci kamus.",
    },
    snippet: 'baryabol kalaban = pumili_isa(["Goblin", "Slime", "Orc"])\nipakita kalaban',
  },
  remove_at: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "alisin_sa list, index",
    descriptions: {
      en: "Removes and returns the list element at the specified index (returns null if out of bounds).",
      tl: "Tinatanggal at ibinabalik ang item sa tiyak na index ng listahan (wala kung lampas).",
      es: "Elimina y devuelve el elemento de una lista en el índice indicado.",
      ja: "指定したインデックスのリスト要素を削除して返します（範囲外は null）。",
      id: "Menghapus dan mengembalikan elemen daftar pada indeks tertentu.",
    },
    snippet: 'baryabol bag = ["potion", "espada", "susi"]\nipakita alisin_sa bag, 1',
  },
  delete_key: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'burahin_susi dict, "key"',
    descriptions: {
      en: "Deletes a key from a dictionary and returns tama/true if it existed.",
      tl: "Binubura ang susi sa talaan at nagbabalik ng tama kung nandoon ito (burahin_susi).",
      es: "Elimina una clave de un diccionario y devuelve verdadero si existía.",
      ja: "辞書から指定したキーを削除し、存在していた場合は真を返します。",
      id: "Menghapus kunci dari kamus dan mengembalikan benar jika kunci tersebut ada.",
    },
    snippet: 'baryabol talaan p = gumawa_talaan\np.shield = 10\nburahin_susi p, "shield"',
  },
  slice: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "hiwain target, start, [end]",
    descriptions: {
      en: "Extracts a sub-slice of a list or text string from start index up to optional end index.",
      tl: "Kumukuha ng bahagi ng listahan o teksto mula sa start index hanggang bago ang end.",
      es: "Extrae una porción de una lista o texto desde inicio hasta un fin opcional.",
      ja: "リストや文字列の start から end 未満までの部分を取り出します。",
      id: "Mengambil potongan daftar atau teks dari indeks awal hingga akhir opsional.",
    },
    snippet: 'ipakita hiwain("Mabuhay", 0, 4)\nipakita hiwain([10, 20, 30, 40], 1, 3)',
  },
  repeat_text: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'ulit_teksto "=", 20',
    descriptions: {
      en: "Repeats a string a specified number of times.",
      tl: "Inuulit ang teksto nang nakasaad na dami ng beses (ulit_teksto).",
      es: "Repite una cadena de texto la cantidad de veces especificada.",
      ja: "文字列を指定された回数だけ繰り返して連結します。",
      id: "Mengulang sebuah teks sebanyak jumlah kali yang ditentukan.",
    },
    snippet: 'ipakita ulit_teksto("=", 24)',
  },
  save_data: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'isave "slot1", data',
    descriptions: {
      en: "Saves any value, list, or dictionary offline to browser storage under a slot key.",
      tl: "Sini-save nang offline ang data (numero, listahan, o talaan) sa napiling pangalan (isave).",
      es: "Guarda sin conexión cualquier dato, lista o mapa en el almacenamiento local.",
      ja: "数値・リスト・辞書などのデータを指定したキー名でローカルにオフライン保存します。",
      id: "Menyimpan data, daftar, atau kamus apa pun secara offline ke penyimpanan lokal.",
    },
    snippet: 'isave "bayani", {"hp": 100, "gold": 50}',
  },
  load_data: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'iload "slot1"',
    descriptions: {
      en: "Loads previously saved offline data for a key, or returns null/wala if not found.",
      tl: "Binabasa ang nai-save na offline data gamit ang pangalan ng slot (iload; wala kung wala pang save).",
      es: "Carga los datos guardados sin conexión para una clave, o devuelve nulo si no existe.",
      ja: "保存したオフラインデータを読み込みます（未保存の場合は null を返します）。",
      id: "Memuat data offline yang sebelumnya disimpan, atau kosong jika belum ada.",
    },
    snippet: 'baryabol data = iload "bayani"',
  },
  has_save: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'may_save "slot1"',
    descriptions: {
      en: "Returns tama/true if saved offline data exists for the given slot key.",
      tl: "Sinusuri kung may naka-save nang data para sa pangalan ng slot (may_save).",
      es: "Devuelve verdadero si ya existen datos guardados para la clave indicada.",
      ja: "指定したキーの保存データが存在するかどうかを真偽値で返します。",
      id: "Mengembalikan benar jika data simpanan untuk kunci tersebut sudah ada.",
    },
    snippet: 'kung may_save "bayani"\n    ipakita "May save file!"',
  },
  delete_save: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'burahin_save "slot1"',
    descriptions: {
      en: "Deletes stored offline save data for the given slot key.",
      tl: "Binubura ang naka-save na data para sa tinukoy na slot (burahin_save).",
      es: "Elimina los datos guardados sin conexión de la clave indicada.",
      ja: "指定したキーのローカル保存データを削除します。",
      id: "Menghapus data simpanan offline untuk kunci yang ditentukan.",
    },
    snippet: 'burahin_save "bayani"',
  },
  export_save: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'ilabas_save "bayani", [data]',
    descriptions: {
      en: "Downloads a portable .diwasave.json file from saved slot data or a direct value.",
      tl: "Nagda-download ng portable na .diwasave.json file mula sa save slot o ibinigay na data (ilabas_save).",
      es: "Descarga un archivo .diwasave.json con los datos del slot o el valor indicado.",
      ja: "保存スロットまたは指定データから .diwasave.json ファイルを書き出してダウンロードします。",
      id: "Mengunduh file .diwasave.json portabel dari data simpanan atau nilai langsung.",
    },
    snippet: 'ilabas_save "bayani", {"gold": 250}',
  },
  import_save: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'ipasok_save ["Pumili ng save file"]',
    descriptions: {
      en: "Prompts the user to choose a .json save file from their device and returns its parsed value.",
      tl: "Nagbubukas ng file picker para mag-import ng .json save file at ibabalik ang laman nito (ipasok_save).",
      es: "Solicita elegir un archivo .json guardado del dispositivo y devuelve su contenido.",
      ja: "端末から .json セーブファイルを選択して読み込み、解析した値を返します。",
      id: "Meminta pengguna memilih file simpanan .json lalu mengembalikan isinya.",
    },
    snippet: 'baryabol loaded = ipasok_save "Buksan ang save"\nipakita loaded',
  },
  to_json: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: "gawing_json value",
    descriptions: {
      en: "Serializes any Diwa value, list, or dictionary into a JSON text string.",
      tl: "Ginagawang JSON string ang anumang halaga, listahan, o talaan (gawing_json).",
      es: "Serializa cualquier valor, lista o mapa en una cadena JSON.",
      ja: "任意の値・リスト・辞書を JSON 文字列に変換します。",
      id: "Mengubah nilai, daftar, atau kamus apa pun menjadi string JSON.",
    },
    snippet: 'ipakita gawing_json([1, 2, 3])',
  },
  from_json: {
    category: "Lists & Dictionaries",
    kind: "builtin",
    signature: 'basahin_json jsonText',
    descriptions: {
      en: "Parses a JSON text string back into a Diwa value, list, or dictionary (null if invalid).",
      tl: "Binabasa ang JSON text pabalik sa listahan, talaan, o halaga (basahin_json).",
      es: "Convierte una cadena JSON nuevamente en un valor, lista o diccionario.",
      ja: "JSON 文字列を Diwa の値・リスト・辞書として読み込みます。",
      id: "Mengurai string JSON kembali menjadi nilai, daftar, atau kamus.",
    },
    snippet: 'baryabol info = basahin_json \'{"hp": 100}\'\nipakita info.hp',
  },
  time_now: {
    category: "Math & Random",
    kind: "builtin",
    signature: "oras / oras_ngayon / time_now",
    descriptions: {
      en: "Returns the current local clock time formatted as HH:MM:SS.",
      tl: "Ibinabalik ang kasalukuyang oras sa anyong HH:MM:SS (oras / oras_ngayon).",
      es: "Devuelve la hora local actual en formato HH:MM:SS.",
      ja: "現在のローカル時刻を HH:MM:SS 形式の文字列で返します。",
      id: "Mengembalikan waktu lokal saat ini dalam format JJ:MM:DD.",
    },
    snippet: 'ipakita "Oras: {oras}"',
  },
  date_now: {
    category: "Math & Random",
    kind: "builtin",
    signature: "petsa / petsa_ngayon / date_now",
    descriptions: {
      en: "Returns the current local calendar date formatted as YYYY-MM-DD.",
      tl: "Ibinabalik ang kasalukuyang petsa sa anyong YYYY-MM-DD (petsa / petsa_ngayon).",
      es: "Devuelve la fecha local actual en formato YYYY-MM-DD.",
      ja: "現在の日付を YYYY-MM-DD 形式の文字列で返します。",
      id: "Mengembalikan tanggal lokal saat ini dalam format YYYY-MM-DD.",
    },
    snippet: 'ipakita "Petsa: {petsa}"',
  },
  timestamp_ms: {
    category: "Math & Random",
    kind: "builtin",
    signature: "oras_ms / timestamp_ms",
    descriptions: {
      en: "Returns the current Unix epoch timestamp in milliseconds.",
      tl: "Ibinabalik ang kasalukuyang timestamp sa millisecond (oras_ms).",
      es: "Devuelve la marca de tiempo Unix actual en milisegundos.",
      ja: "現在の Unix エポック時刻（ミリ秒）を返します。",
      id: "Mengembalikan stempel waktu Unix saat ini dalam milidetik.",
    },
    snippet: 'ipakita oras_ms',
  },
  start_timer: {
    category: "Math & Random",
    kind: "builtin",
    signature: "simulan_timer / start_timer",
    descriptions: {
      en: "Resets the built-in stopwatch timer to zero.",
      tl: "Nire-reset sa zero ang built-in na stopwatch timer (simulan_timer).",
      es: "Reinicia a cero el cronómetro integrado.",
      ja: "組み込みストップウォッチタイマーを 0 にリセットします。",
      id: "Mengatur ulang timer stopwatch bawaan ke nol.",
    },
    snippet: 'simulan_timer\nmaghintay 200\nipakita lumipas_ms',
  },
  elapsed_ms: {
    category: "Math & Random",
    kind: "builtin",
    signature: "lumipas_ms / elapsed_ms",
    descriptions: {
      en: "Returns elapsed milliseconds since the script started or since start_timer was called.",
      tl: "Ibinabalik ang lumipas na millisecond mula nang magsimula o tumawag ng simulan_timer.",
      es: "Devuelve los milisegundos transcurridos desde iniciar_reloj o el inicio del script.",
      ja: "スクリプト開始または taima_kaishi 呼び出しからの経過ミリ秒数を返します。",
      id: "Mengembalikan milidetik yang telah berlalu sejak mulai_timer dipanggil.",
    },
    snippet: 'simulan_timer\nipakita "Lumipas: {lumipas_ms} ms"',
  },
  read: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'basahin() / basahin("Prompt o file.txt")',
    descriptions: {
      en: "Reads user console input, a virtual file path, or an open buksan() file handle.",
      tl: "Bumabasa ng sagot ng user sa console, laman ng virtual file, o bukas na file handle mula sa buksan().",
      es: "Lee una entrada de usuario en consola, un archivo virtual o un identificador abierto con buksan().",
      ja: "コンソール入力、仮想ファイル、または buksan() で開いたファイルの内容を読み取ります。",
      id: "Membaca masukan konsol pengguna, file virtual, atau handle file dari buksan().",
    },
    snippet: 'baryabol sagot = basahin("Pangalan: ")\nipakita "Kumusta, {sagot}!"',
  },
  open_file: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'buksan("tala.txt", ["rw" | "r" | "w" | "a"])',
    descriptions: {
      en: "Opens a virtual Diwa file offline and returns a file handle for basahin() and isulat().",
      tl: "Nagbubukas ng virtual na file nang offline at nagbabalik ng handle para sa basahin() at isulat().",
      es: "Abre un archivo virtual sin conexión y devuelve un identificador para basahin() e isulat().",
      ja: "オフラインの仮想ファイルを開き、basahin() / isulat() 用のハンドルを返します。",
      id: "Membuka file virtual secara offline dan mengembalikan handle untuk basahin() dan isulat().",
    },
    snippet: 'baryabol f = buksan("ulat.txt", "w")\nisulat(f, "Tapos na!")\nipakita basahin(f)',
  },
  write: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'isulat "teksto"  /  isulat("file.txt", "laman")',
    descriptions: {
      en: "With 1 argument prints text to output; with 2 arguments writes text to a virtual file or buksan() handle.",
      tl: "Kapag 1 argumento nagpi-print sa screen; kapag 2 argumento nagsusulat sa virtual file o buksan() handle.",
      es: "Con 1 argumento imprime en pantalla; con 2 argumentos escribe en un archivo virtual.",
      ja: "引数が1つのときは出力し、2つのときは仮想ファイルまたはファイルハンドルに書き込みます。",
      id: "Dengan 1 argumen mencetak ke layar; dengan 2 argumen menulis ke file virtual.",
    },
    snippet: 'isulat("nota.txt", "Kumusta mula sa Diwa!")\nipakita basahin("nota.txt")',
  },
  run_linux: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'takbo_linux("ls / pwd / mkdir / cat ...")',
    descriptions: {
      en: "Runs safe offline Linux sandbox commands (pwd, cd, ls, mkdir, touch, cat, echo, rm, cp, mv, head, tail, wc, grep, uname, whoami, date, env, help).",
      tl: "Nagpapatakbo ng ligtas at offline na mga virtual Linux command tulad ng pwd, cd, ls, mkdir, touch, cat, echo, grep, at uname.",
      es: "Ejecuta comandos Linux virtuales seguros sin conexión en el sandbox de Diwa.",
      ja: "安全なオフライン仮想 Linux サンドボックスコマンド（ls, pwd, cd, mkdir, cat など）を実行します。",
      id: "Menjalankan perintah sandbox Linux virtual offline yang aman di dalam Diwa.",
    },
    snippet: 'takbo_linux("mkdir laro && cd laro && echo Handa > status.txt && cat status.txt")',
  },
  help: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'tulong() / help("open")',
    descriptions: {
      en: "Displays built-in offline Diwa command documentation in the selected language (Tagalog or English).",
      tl: "Ipinapakita ang built-in na gabay ng mga utos sa Diwa nang offline ayon sa napiling wika (Tagalog o English).",
      es: "Muestra la guía integrada de comandos de Diwa sin conexión según el idioma elegido.",
      ja: "選択した言語（タガログ語または英語）で組み込みのオフライン Diwa コマンドヘルプを表示します。",
      id: "Menampilkan panduan perintah Diwa bawaan secara offline sesuai bahasa yang dipilih.",
    },
    snippet: 'tulong()\nhelp("open")',
  },
  run_fn: {
    category: "Functions",
    kind: "builtin",
    signature: 'takbo("pangalan_ng_gawa", arg1, ...)',
    descriptions: {
      en: "Dynamically runs a declared gawa function, built-in command, or virtual Linux script file.",
      tl: "Dynamic na pinapatakbo ang isang gawa function, built-in na utos, o script sa virtual file.",
      es: "Ejecuta dinámicamente una función gawa declarada, comando integrado o script virtual.",
      ja: "宣言済みの gawa 関数、組み込みコマンド、または仮想スクリプトを動的に実行します。",
      id: "Menjalankan fungsi gawa, perintah bawaan, atau skrip virtual secara dinamis.",
    },
    snippet: 'gawa suma a, b\n    balik a + b\n\nipakita takbo("suma", 4, 5)',
  },
  goto_target: {
    category: "Functions",
    kind: "builtin",
    signature: 'punta("folder" | "pangalan_ng_gawa" | "#seksyon")',
    descriptions: {
      en: "Jumps to a declared gawa function, changes the virtual Linux working directory, or scrolls/links to an anchor target.",
      tl: "Lumilipat sa virtual folder, tumatalon sa isang gawa function, o pumupunta sa #seksyon sa Website Mode.",
      es: "Salta a una función gawa, cambia de carpeta virtual o navega a un ancla en Modo Web.",
      ja: "gawa 関数へのジャンプ、仮想ディレクトリの移動、またはアンカー先への移動を行います。",
      id: "Melompat ke fungsi gawa, berpindah folder virtual, atau menuju target jangkar.",
    },
    snippet: 'takbo_linux("mkdir mga_tala")\npunta("mga_tala")\nipakita takbo_linux("pwd")',
  },
  list_wifi: {
    category: "Console I/O",
    kind: "builtin",
    signature: "listahan_wifi()",
    descriptions: {
      en: "Scans and returns a list of nearby Wi-Fi networks with ssid, signal, security, and connected status.",
      tl: "Naghahanap at nagbabalik ng listahan ng mga malapit na Wi-Fi network (ssid, signal, seguridad, at konektado).",
      es: "Escanea y devuelve una lista de redes Wi-Fi cercanas con ssid, señal, seguridad y estado.",
      ja: "周囲の Wi-Fi ネットワーク一覧（SSID・信号強度・暗号化・接続状態）を返します。",
      id: "Memindai dan mengembalikan daftar jaringan Wi-Fi terdekat beserta SSID, sinyal, dan status koneksi.",
    },
    snippet: 'baryabol mga_wifi = listahan_wifi()\npara_sa w sa mga_wifi\n    ipakita "{w.ssid} ({w.signal}%)"',
  },
  connect_wifi: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'konekta_wifi("DiwaLab-5G", "diwa2025")',
    descriptions: {
      en: 'Connects to or disconnects from a Wi-Fi network ("disconnect"), or returns current status with no args.',
      tl: 'Kumokonekta sa Wi-Fi network gamit ang SSID at password, o gumagamit ng "disconnect" upang kumalas.',
      es: 'Conecta o desconecta ("disconnect") de una red Wi-Fi, o devuelve el estado actual sin argumentos.',
      ja: '指定した SSID とパスワードで Wi-Fi に接続します（引数なしは状態確認、"disconnect" で切断）。',
      id: 'Menyambungkan atau memutuskan ("disconnect") jaringan Wi-Fi, atau mengecek status saat ini.',
    },
    snippet: 'baryabol res = konekta_wifi("DiwaLab-5G", "diwa2025")\nipakita res.mensahe',
  },
  fetch_online: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'kumuha_online("https://..." | "diwa://version", ["file.txt"])',
    descriptions: {
      en: "Fetches data from an online https:// URL or virtual diwa:// endpoint, optionally saving it to a VFS file.",
      tl: "Kumukuha ng data mula sa https:// URL o offline diwa:// endpoint at puwedeng i-save sa virtual file.",
      es: "Obtiene datos de una URL https:// o endpoint virtual diwa:// y opcionalmente los guarda en un archivo.",
      ja: "https:// URL または仮想 diwa:// エンドポイントからデータを取得し、任意で仮想ファイルに保存します。",
      id: "Mengambil data dari URL https:// atau endpoint virtual diwa:// serta opsional menyimpannya ke file virtual.",
    },
    snippet: 'baryabol sagot = kumuha_online("diwa://version")\nipakita sagot',
  },
  unzip: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'i_unzip("bundle.zip", ["folder"])',
    descriptions: {
      en: "Extracts a Stored or Deflate .zip archive (VFS path or base64 archive) into Diwa virtual files and returns extracted paths.",
      tl: "Binubuksan (extract) ang .zip file sa virtual file system ng Diwa at ibinabalik ang listahan ng mga file.",
      es: "Descomprime un archivo .zip (Stored o Deflate) en el sistema de archivos virtual y devuelve las rutas.",
      ja: ".zip アーカイブ（非圧縮 / Deflate）を Diwa 仮想ファイルシステムへ展開し、展開ファイル一覧を返します。",
      id: "Mengekstrak arsip .zip (Stored atau Deflate) ke sistem file virtual Diwa dan mengembalikan daftar path.",
    },
    snippet: 'baryabol files = i_unzip("pakete.zip", "app")\nipakita files',
  },
  open_web: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'buksan_web("https://example.com")',
    descriptions: {
      en: "Validates an https:// or http:// URL safely and renders an interactive clickable link card without popups.",
      tl: "Ligtas na sinusuri ang https:// o http:// URL at naglalagay ng napipindot na web link card.",
      es: "Valida de forma segura una URL https:// o http:// y muestra una tarjeta de enlace clicable.",
      ja: "安全な https:// または http:// URL を検証し、ポップアップを使わずにクリック可能なリンクカードを表示します。",
      id: "Memvalidasi URL https:// atau http:// secara aman dan menampilkan kartu tautan yang dapat diklik.",
    },
    snippet: 'buksan_web("https://diwa.dev")',
  },
  add_menu_item: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'idagdag_sa_menu("Home", home_handler)',
    descriptions: {
      en: "Adds a clickable item to the interactive app navigation menu bar bound to a gawa handler, function, or URL.",
      tl: "Nagdadagdag ng pindutang item sa menu bar ng app na nakakabit sa gawa function o URL (idagdag_sa_menu).",
      es: "Agrega un elemento clicable a la barra de menú de la aplicación asociado a una función o URL.",
      ja: "アプリのナビゲーションメニューバーに関数または URL を紐づけたクリック項目を追加します。",
      id: "Menambahkan item ke bilah menu aplikasi yang terhubung ke fungsi gawa atau URL.",
    },
    snippet: 'gawa buksan_info\n    ipakita "Pinindot ang Impormasyon!"\n\nidagdag_sa_menu("Impormasyon", buksan_info)',
  },
  remove_menu_item: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'tanggal_sa_menu("Home")',
    descriptions: {
      en: "Removes a menu item from the interactive app menu bar by label and returns true if removed.",
      tl: "Tinatanggal ang item sa menu bar gamit ang pangalan nito (tanggal_sa_menu).",
      es: "Elimina un elemento de la barra de menú según su etiqueta y devuelve verdadero si existía.",
      ja: "指定したラベルのメニュー項目をナビゲーションバーから削除し、削除できたら真を返します。",
      id: "Menghapus item dari bilah menu berdasarkan label dan mengembalikan benar jika berhasil.",
    },
    snippet: 'tanggal_sa_menu("Impormasyon")',
  },
  version_check: {
    category: "Math & Random",
    kind: "builtin",
    signature: 'bersyon_check(["2.0.0"])',
    descriptions: {
      en: "With no args returns the current Diwa runtime version string; with a minimum version checks semver compatibility.",
      tl: "Kapag walang argumento ibinabalik ang bersyon ng Diwa; kapag may minimum na bersyon sinusuri kung tugma ito.",
      es: "Sin argumentos devuelve la versión actual de Diwa; con una versión mínima verifica compatibilidad semántica.",
      ja: "引数なしでは現在の Diwa バージョンを返し、バージョン文字列を渡すと互換性をチェックします。",
      id: "Tanpa argumen mengembalikan versi Diwa saat ini; dengan argumen memeriksa kompatibilitas versi minimal.",
    },
    snippet: 'ipakita "Diwa v{bersyon_check()}"\nkung bersyon_check("2.0.0")\n    ipakita "Tugma ang bersyon!"',
  },
  protect: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'proteksyon(["teksto"], ["hash" | "mask" | "sanitize" | "encrypt" | "decrypt"], [key])',
    descriptions: {
      en: "Enables protected runtime mode (0 args), hashes text with SHA-256 (1 arg), or masks, sanitizes, encrypts, and decrypts values.",
      tl: 'Nagbubukas ng protektadong mode (0 args), nagha-hash gamit ang SHA-256 (1 arg), o gumagawa ng "mask", "sanitize", "encrypt", at "decrypt".',
      es: 'Activa el modo protegido (0 args), calcula SHA-256 (1 arg) o aplica "mask", "sanitize", "encrypt" y "decrypt".',
      ja: '保護モードの有効化（0引数）、SHA-256 ハッシュ計算（1引数）、または mask / sanitize / encrypt / decrypt を実行します。',
      id: 'Mengaktifkan mode terlindungi (0 argumen), hash SHA-256 (1 argumen), atau melakukan mask, sanitize, encrypt, dan decrypt.',
    },
    snippet: 'baryabol susi = "lihim-123"\nbaryabol tago = proteksyon("Mabuhay", "encrypt", susi)\nipakita proteksyon(tago, "decrypt", susi)',
  },
  assert: {
    category: "Control Flow",
    kind: "builtin",
    signature: 'patunayan cond, ["mensahe"]  /  assert(cond, ["message"])',
    descriptions: {
      en: "Verifies a condition is truthy; throws a catchable assertion error if it fails.",
      tl: "Sinusuri kung totoo ang kondisyon; naghahagis ng catchable error kapag nabigo (patunayan / siguruhin).",
      es: "Verifica que una condición sea verdadera; lanza un error de aserción si falla.",
      ja: "条件が真であることを検証し、偽の場合は捕捉可能なアサーションエラーを送出します。",
      id: "Memastikan kondisi bernilai benar; memicu galat asersi yang dapat ditangkap jika gagal.",
    },
    snippet: 'baryabol puntos = 10\npatunayan puntos > 0, "Kailangang positibo ang puntos"',
  },
  canvas_create: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'gumawa_canvas 360, 240, "#0f172a"',
    descriptions: {
      en: "Initializes an interactive 2D drawing canvas with width, height, and background color.",
      tl: "Gumagawa ng 2D drawing canvas na may lapad, taas, at kulay ng background (gumawa_canvas).",
      es: "Inicializa un lienzo 2D interactivo con ancho, alto y color de fondo.",
      ja: "幅・高さ・背景色を指定して 2D 描画キャンバスを作成します。",
      id: "Membuat kanvas gambar 2D interaktif dengan lebar, tinggi, dan warna latar.",
    },
    snippet: 'gumawa_canvas 360, 220, "#0f172a"\niguhit_kahon 40, 40, 60, 40, "#38bdf8", tama',
  },
  canvas_clear: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'linis_canvas ["#0f172a"]',
    descriptions: {
      en: "Clears the 2D canvas and optionally repaints it with a background color.",
      tl: "Nililinis ang buong 2D canvas at opsyonal na pinupuno ng bagong kulay ng background.",
      es: "Limpia el lienzo 2D y opcionalmente lo rellena con un color de fondo.",
      ja: "2D キャンバスを消去し、任意で指定した背景色で塗りつぶします。",
      id: "Membersihkan kanvas 2D dan opsional mengisinya dengan warna latar baru.",
    },
    snippet: 'linis_canvas "#0f172a"',
  },
  draw_rect: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'iguhit_kahon x, y, w, h, ["#38bdf8"], [fill]',
    descriptions: {
      en: "Draws a filled or outlined rectangle onto the active 2D canvas.",
      tl: "Nagdo-drawing ng parihaba (kahon) sa 2D canvas na may kulay at opsyonal na outline lamang.",
      es: "Dibuja un rectángulo relleno o con contorno en el lienzo 2D activo.",
      ja: "現在の 2D キャンバスに塗りつぶしまたは枠線の長方形を描画します。",
      id: "Menggambar persegi panjang berisi atau garis tepi pada kanvas 2D aktif.",
    },
    snippet: 'iguhit_kahon 20, 30, 80, 40, "#38bdf8", tama',
  },
  draw_circle: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'iguhit_bilog x, y, radius, ["#f59e0b"], [fill]',
    descriptions: {
      en: "Draws a filled or outlined circle onto the active 2D canvas.",
      tl: "Nagdo-drawing ng bilog sa 2D canvas gamit ang sentro (x, y), radius, at kulay.",
      es: "Dibuja un círculo relleno o con contorno en el lienzo 2D activo.",
      ja: "現在の 2D キャンバスに中心 (x, y) と半径を指定して円を描画します。",
      id: "Menggambar lingkaran berisi atau garis tepi pada kanvas 2D aktif.",
    },
    snippet: 'iguhit_bilog 160, 110, 24, "#f59e0b", tama',
  },
  draw_line: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'iguhit_linya x1, y1, x2, y2, ["#e2e8f0"], [width]',
    descriptions: {
      en: "Draws a straight line segment between two points with configurable color and stroke width.",
      tl: "Gumuguhit ng tuwid na linya mula (x1, y1) papunta sa (x2, y2) na may napiling kulay at kapal.",
      es: "Dibuja una línea recta entre dos puntos con color y grosor configurables.",
      ja: "2点間を指定した色と太さの直線で結びます。",
      id: "Menggambar garis lurus di antara dua titik dengan warna dan ketebalan tertentu.",
    },
    snippet: 'iguhit_linya 10, 10, 200, 100, "#22c55e", 3',
  },
  draw_text: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'iguhit_teksto "Puntos: 10", x, y, ["#f8fafc"], [size]',
    descriptions: {
      en: "Renders crisp canvas HUD text at (x, y) with optional color and font size.",
      tl: "Naglalagay ng teksto sa loob ng 2D canvas sa posisyong (x, y) na may kulay at laki ng font.",
      es: "Dibuja texto dentro del lienzo 2D en (x, y) con color y tamaño opcionales.",
      ja: "2D キャンバス上の (x, y) に色・サイズを指定してテキストを描画します。",
      id: "Menampilkan teks pada kanvas 2D di posisi (x, y) dengan warna dan ukuran opsional.",
    },
    snippet: 'iguhit_teksto "Puntos: 100", 16, 28, "#f8fafc", 18',
  },
  draw_sprite: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'iguhit_sprite srcOrEmoji, x, y, [w], [h], [rotDeg], [flipX], [tint], [alpha], [frame], [cols], [rows]',
    descriptions: {
      en: "Draws a 2D sprite (emoji, image URL, or sprite sheet frame) with rotation, horizontal flip, composited tint, and alpha transparency.",
      tl: "Nagpapakita ng sprite (emoji, larawan, o sprite sheet) sa 2D canvas na may ikot, flipX, composited tint, at alpha.",
      es: "Dibuja un sprite (emoji, imagen o hoja de sprites) en el lienzo 2D con rotación, volteo, tinte compuesto y transparencia alfa.",
      ja: "絵文字・画像・スプライトシートのコマを回転・左右反転・合成ティント・透過度(alpha)付きで描画します。",
      id: "Menggambar sprite (emoji, gambar, atau lembar sprite) di kanvas 2D dengan rotasi, balik horizontal, tint terkomposisi, dan alpha.",
    },
    snippet: 'iguhit_sprite "🚀", 150, 90, 36, 36, 15, mali, "#38bdf8", 0.9',
  },
  animate_loop: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'buhayin "update_fn", [fps]',
    descriptions: {
      en: "Starts a 2D game animation loop calling the named gawa function each frame (1–60 FPS).",
      tl: "Nagsisimula ng tuloy-tuloy na animation loop na tumatawag sa tinukoy na gawa function bawat frame (1–60 FPS).",
      es: "Inicia un bucle de animación llamando en cada fotograma a la función indicada (1–60 FPS).",
      ja: "指定した関数を毎フレーム（1〜60 FPS）呼び出すアニメーションループを開始します。",
      id: "Memulai loop animasi yang memanggil fungsi gawa setiap frame (1–60 FPS).",
    },
    snippet: 'gawa galaw dt\n    linis_canvas "#0f172a"\n    iguhit_bilog pos_x(), pos_y(), 16, "#22c55e", tama\n\nbuhayin "galaw", 30',
  },
  stop_animate: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "ihinto_animasyon()",
    descriptions: {
      en: "Stops the active 2D animation loop immediately.",
      tl: "Agad na pinapahinto ang kasalukuyang tumatakbong animation loop.",
      es: "Detiene inmediatamente el bucle de animación activo.",
      ja: "現在実行中の 2D アニメーションループを停止します。",
      id: "Menghentikan loop animasi 2D yang sedang berjalan.",
    },
    snippet: "ihinto_animasyon()",
  },
  collide_rect: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "banggaan_kahon a, b  /  banggaan_kahon x1, y1, w1, h1, x2, y2, w2, h2",
    descriptions: {
      en: "Checks axis-aligned rectangle collision between two {x, y, w, h} dicts or 8 numeric coordinates.",
      tl: "Sinusuri kung nagbabanggaan ang dalawang parihaba gamit ang dalawang talaan {x, y, w, h} o 8 numero.",
      es: "Comprueba colisión entre dos rectángulos usando diccionarios {x, y, w, h} u 8 coordenadas.",
      ja: "2つの {x, y, w, h} 辞書または8つの座標数値を使って矩形同士の当たり判定を行います。",
      id: "Memeriksa tabrakan dua persegi panjang menggunakan kamus {x, y, w, h} atau 8 koordinat angka.",
    },
    snippet: 'ipakita banggaan_kahon(0, 0, 40, 40, 20, 20, 40, 40)',
  },
  collide_circle: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "banggaan_bilog a, b  /  banggaan_bilog x1, y1, r1, x2, y2, r2",
    descriptions: {
      en: "Checks circle-to-circle collision between two {x, y, r} dicts or 6 numeric coordinates.",
      tl: "Sinusuri kung nagdikit ang dalawang bilog gamit ang mga talaan {x, y, r} o 6 na numero.",
      es: "Comprueba colisión entre dos círculos usando diccionarios {x, y, r} o 6 valores numéricos.",
      ja: "2つの {x, y, r} 辞書または6つの数値で円同士の当たり判定を行います。",
      id: "Memeriksa tabrakan dua lingkaran menggunakan kamus {x, y, r} atau 6 koordinat angka.",
    },
    snippet: "ipakita banggaan_bilog(50, 50, 20, 70, 50, 15)",
  },
  physics_step: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "b = pisika_galaw(b, [gravity], [dt], [friction], [floorY], [configDict])",
    descriptions: {
      en: "Returns an updated {x, y, vx, vy, w, h, grounded} physics dict with dt-invariant friction, optional bounds, bounce, and one-way platforms.",
      tl: "Nagbabalik ng bagong talaan {x, y, vx, vy, w, h, grounded} na may dt-invariant friction, bounds, talbog, at platforms (i-save ang resulta).",
      es: "Devuelve un nuevo diccionario físico {x, y, vx, vy, w, h, grounded} con fricción invariante al dt, límites, rebote y plataformas.",
      ja: "dt 非依存の摩擦・境界・跳ね返り・プラットフォーム判定を適用した新しい物理辞書 {x, y, vx, vy, w, h, grounded} を返します。",
      id: "Mengembalikan kamus fisika baru {x, y, vx, vy, w, h, grounded} dengan gesekan invarian-dt, batas dunia, pantulan, dan platform.",
    },
    snippet: 'baryabol bayani = talaan("x", 40, "y", 20, "vx", 120, "vy", 0, "w", 24, "h", 24)\nbayani = pisika_galaw(bayani, 0.016, {"max_x": 320, "bounce": 0.4, "platforms": [{"x": 20, "y": 140, "w": 120}]})\nipakita bayani',
  },
  lerp: {
    category: "Math & Random",
    kind: "builtin",
    signature: "hagod start, end, t  /  lerp(start, end, t)",
    descriptions: {
      en: "Linearly interpolates smoothly between start and end using t clamped to [0, 1].",
      tl: "Makinis na nagpapalit ng halaga mula start papunta sa end gamit ang t na nasa pagitan ng 0 at 1.",
      es: "Interpola linealmente entre inicio y fin usando t limitado entre 0 y 1.",
      ja: "開始値から終了値へ、0〜1 にクランプされた割合 t で線形補間します。",
      id: "Melakukan interpolasi linear secara halus antara nilai awal dan akhir dengan t dalam [0, 1].",
    },
    snippet: "ipakita hagod(0, 100, 0.25)",
  },
  distance: {
    category: "Math & Random",
    kind: "builtin",
    signature: "layo x1, y1, x2, y2  /  layo(puntoA, puntoB)",
    descriptions: {
      en: "Computes Euclidean distance between two 2D points (either 4 coordinates or two {x, y} dicts).",
      tl: "Kinukuwenta ang distansya sa pagitan ng dalawang punto sa 2D (4 na numero o dalawang talaang {x, y}).",
      es: "Calcula la distancia euclidiana entre dos puntos 2D (4 números o dos diccionarios {x, y}).",
      ja: "2つの 2D 点（4つの座標または2つの {x, y} 辞書）間のユークリッド距離を計算します。",
      id: "Menghitung jarak Euclidean di antara dua titik 2D (4 angka atau dua kamus {x, y}).",
    },
    snippet: "ipakita layo(0, 0, 3, 4)",
  },
  play_music: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'musika "adventure" | "C4,E4,G4", [tempoBpm], [loop]',
    descriptions: {
      en: 'Plays offline Web Audio background music using presets ("adventure", "boss", "calm", "victory") or note sequences.',
      tl: 'Nagpapatugtog ng offline background music gamit ang preset ("adventure", "boss", "calm", "victory") o mga nota.',
      es: 'Reproduce música de fondo sin conexión usando presets ("adventure", "boss", "calm", "victory") o notas.',
      ja: 'オフラインでプリセット曲（"adventure", "boss", "calm", "victory"）または音符列の BGM を再生します。',
      id: 'Memutar musik latar offline menggunakan preset ("adventure", "boss", "calm", "victory") atau urutan nada.',
    },
    snippet: 'musika "adventure", 120, tama',
  },
  stop_music: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "tigil_musika()",
    descriptions: {
      en: "Stops any currently playing background music loop immediately.",
      tl: "Agad na pinapahinto ang kasalukuyang tumutugtog na background music.",
      es: "Detiene inmediatamente la música de fondo en reproducción.",
      ja: "現在再生中の BGM ループをすぐに停止します。",
      id: "Menghentikan musik latar yang sedang diputar secara langsung.",
    },
    snippet: "tigil_musika()",
  },
  pointer_state: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "estado_mouse()",
    descriptions: {
      en: "Returns a dictionary with current canvas pointer coordinates and state: {x, y, down, dragging, clicked}.",
      tl: "Ibinabalik ang talaan ng kasalukuyang posisyon at estado ng mouse/touch sa canvas: {x, y, down, dragging, clicked}.",
      es: "Devuelve un diccionario con la posición y estado del puntero en el lienzo: {x, y, down, dragging, clicked}.",
      ja: "キャンバス上のポインター位置・状態を含む辞書 {x, y, down, dragging, clicked} を返します。",
      id: "Mengembalikan kamus posisi dan status pointer kanvas: {x, y, down, dragging, clicked}.",
    },
    snippet: "baryabol p = estado_mouse()\nipakita p",
  },
  mouse_x: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "pos_x()",
    descriptions: {
      en: "Returns the current horizontal X coordinate of the pointer over the 2D canvas.",
      tl: "Ibinabalik ang kasalukuyang pahalang na posisyon (X) ng mouse o daliri sa ibabaw ng canvas.",
      es: "Devuelve la coordenada horizontal X actual del puntero sobre el lienzo.",
      ja: "キャンバス上のポインターの現在の X 座標を返します。",
      id: "Mengembalikan koordinat X pointer saat ini di atas kanvas.",
    },
    snippet: "ipakita pos_x()",
  },
  mouse_y: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "pos_y()",
    descriptions: {
      en: "Returns the current vertical Y coordinate of the pointer over the 2D canvas.",
      tl: "Ibinabalik ang kasalukuyang patayong posisyon (Y) ng mouse o daliri sa ibabaw ng canvas.",
      es: "Devuelve la coordenada vertical Y actual del puntero sobre el lienzo.",
      ja: "キャンバス上のポインターの現在の Y 座標を返します。",
      id: "Mengembalikan koordinat Y pointer saat ini di atas kanvas.",
    },
    snippet: "ipakita pos_y()",
  },
  is_pointer_down: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: "nakapindot()",
    descriptions: {
      en: "Returns tama/true while the mouse button or touch pointer is actively pressed on the canvas.",
      tl: "Nagbabalik ng tama habang nakadiin ang mouse button o daliri sa 2D canvas.",
      es: "Devuelve verdadero mientras el botón del ratón o toque está presionado en el lienzo.",
      ja: "マウスボタンやタッチがキャンバス上で押されている間、真（true）を返します。",
      id: "Mengembalikan benar selama tombol mouse atau sentuhan sedang ditekan di kanvas.",
    },
    snippet: 'kung nakapindot()\n    ipakita "Pinipindot sa ({pos_x()}, {pos_y()})"',
  },
  is_key_down: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'nakapindot_teklado("ArrowRight") / is_key_down(["Space"])',
    descriptions: {
      en: "Non-blocking keyboard check: returns true while the specified key (or any key if omitted) is held down.",
      tl: "Hindi nakakahintong pagsusuri sa keyboard: ibinabalik ang tama habang nakadiin ang tinukoy na key (hal. \"ArrowRight\", \"kanan\", \"space\").",
      es: "Comprobación no bloqueante del teclado: devuelve verdadero mientras la tecla indicada está pulsada.",
      ja: "ノンブロッキングでキーが押され続けている間（引数省略時はいずれかのキー）に真を返します。",
      id: "Pemeriksaan keyboard non-blokir: mengembalikan benar selama tombol tertentu (atau tombol apa saja) ditahan.",
    },
    snippet: 'kung nakapindot_teklado("ArrowRight")\n    player.x += 180 * dt',
  },
  key_pressed: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'pinindot_teklado("Space") / key_pressed(["Space"])',
    descriptions: {
      en: "Edge-triggered non-blocking keyboard check: returns true only on the single frame a key is freshly pressed.",
      tl: "Isang-frame na pagsusuri sa keyboard: nagbabalik ng tama sa eksaktong frame na unang pinindot ang key.",
      es: "Comprobación por flanco del teclado: devuelve verdadero solo en el fotograma en que se presiona la tecla.",
      ja: "キーが押された最初の1フレームだけ真を返すノンブロッキング判定です。",
      id: "Pemeriksaan tepi tombol non-blokir: mengembalikan benar hanya pada satu frame saat tombol baru ditekan.",
    },
    snippet: 'kung pinindot_teklado("space")\n    player.vy = -340',
  },
  notify: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'paalala "Pamagat", "Mensahe", ["info" | "success" | "warning" | "error"], [delayMs]',
    descriptions: {
      en: "Shows an in-app toast notification banner with optional style kind and millisecond delay.",
      tl: 'Nagpapakita ng paalala banner sa loob ng app na may opsyonal na uri ("info", "success", "warning", "error") at delay.',
      es: 'Muestra una notificación en pantalla con tipo opcional ("info", "success", "warning", "error") y retraso.',
      ja: 'アプリ内通知バナーを任意の種別（"info", "success", "warning", "error"）と遅延付きで表示します。',
      id: 'Menampilkan notifikasi banner di dalam aplikasi dengan jenis ("info", "success", "warning", "error") dan jeda opsional.',
    },
    snippet: 'paalala "Tagumpay", "Handa na ang misyon!", "success", 0',
  },
  draw_chart: {
    category: "Canvas & Games",
    kind: "builtin",
    signature: 'tsart "bar" | "line" | "pie", labels, values, ["Pamagat"], ["#color"]',
    descriptions: {
      en: "Renders an interactive offline SVG bar, line, or pie chart from lists of labels and numeric values.",
      tl: 'Gumagawa ng interactive SVG bar, line, o pie chart mula sa listahan ng mga label at halaga (tsart).',
      es: 'Dibuja un gráfico SVG interactivo de barras, líneas o pastel sin conexión a partir de etiquetas y valores.',
      ja: "ラベルと数値のリストからオフラインの SVG 棒グラフ・折れ線グラフ・円グラフを描画します。",
      id: "Menampilkan grafik SVG batang, garis, atau pai interaktif secara offline dari daftar label dan nilai.",
    },
    snippet: 'tsart "bar", ["Luzon", "Visayas", "Mindanao"], [45, 30, 25], "Rehiyon", "#f59e0b"',
  },
  ui_label: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'etiketa "id", "Teksto", ["#color"]  /  ui_label("id", "Text")',
    descriptions: {
      en: "Creates an updatable named UI label/text block (returns its ID so baguhin_teksto can update it in place).",
      tl: 'Gumagawa ng may-pangalang UI teksto (etiketa) na puwedeng baguhin sa pwesto gamit ang baguhin_teksto.',
      es: 'Crea una etiqueta de texto con ID actualizable en pantalla (actualizable con set_text).',
      ja: "後から set_text で内容を書き換えられる ID 付き UI ラベルを作成します。",
      id: "Membuat label UI bernilai ID yang dapat diperbarui langsung di tempat menggunakan set_text.",
    },
    snippet: 'etiketa "puntos", "Puntos: 0"\nbaguhin_teksto "puntos", "Puntos: 10"',
  },
  set_text: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'baguhin_teksto "id", "Bagong teksto", ["#color"]  /  set_text("id", "New text")',
    descriptions: {
      en: "Updates an existing named label's text (and optional color) in place without flooding output.",
      tl: 'Pinapalitan ang teksto (at opsyonal na kulay) ng umiiral na etiketa gamit ang ID nito nang hindi dumadami ang linya.',
      es: 'Actualiza en su lugar el texto (y color opcional) de una etiqueta existente mediante su ID.',
      ja: "既存の ID 付きラベルのテキスト（および任意の色）をその場で書き換えます。",
      id: "Memperbarui teks (dan warna opsional) label yang sudah ada berdasarkan ID tanpa menambah baris baru.",
    },
    snippet: 'etiketa "buhay", "HP: 100"\nbaguhin_teksto "buhay", "HP: 80"',
  },
  set_button: {
    category: "Console I/O",
    kind: "builtin",
    signature: 'itakda_pindutan "id", "Bagong Label", [disabled?]  /  set_button("id", "Label", true)',
    descriptions: {
      en: "Updates a named button's label text and/or disabled state in place.",
      tl: 'Binabago ang pangalan o pinapagana/pinapatay (disabled) ang isang may-ID na pindutan sa pwesto.',
      es: 'Actualiza la etiqueta o el estado deshabilitado de un botón con ID en pantalla.',
      ja: "指定した ID のボタンのラベル文言や無効化状態（disabled）をその場で変更します。",
      id: "Mengubah teks label atau status nonaktif (disabled) pada tombol bernilai ID di tempat.",
    },
    snippet: 'pindutan("Simulan", simula_fn, [], "start_btn")\nitakda_pindutan "start_btn", "Tapos na", tama',
  },
};

export function getCommandDescription(
  item: CommandCatalogItem,
  lang: DocLanguage = "en"
): string {
  return item.descriptions[lang] ?? item.description;
}

export function buildCommandCatalog(): CommandCatalogItem[] {
  const groupedKeywords = new Map<string, CommandVariant[]>();

  for (const [word, entry] of Object.entries(POLYGLOT_KEYWORDS)) {
    const key = entry.canonicalValue
      ? `${entry.type}:${entry.canonicalValue}`
      : entry.type;
    const arr = groupedKeywords.get(key) ?? [];
    arr.push({ word, lang: entry.lang });
    groupedKeywords.set(key, arr);
  }

  const groupedBuiltins = new Map<string, CommandVariant[]>();
  for (const [word, entry] of Object.entries(BUILTIN_ALIASES)) {
    const arr = groupedBuiltins.get(entry.canonical) ?? [];
    arr.push({ word, lang: entry.lang });
    groupedBuiltins.set(entry.canonical, arr);
  }

  const items: CommandCatalogItem[] = [];

  for (const [key, variants] of groupedKeywords.entries()) {
    const meta = KEYWORD_META[key];
    if (!meta) continue;
    items.push({
      id: `kw:${key}`,
      canonical: key.includes(":") ? key.split(":")[1] : key.toLowerCase(),
      kind: meta.kind,
      category: meta.category,
      signature: meta.signature,
      description: meta.descriptions.en,
      descriptions: meta.descriptions,
      snippet: meta.snippet,
      variants,
    });
  }

  for (const [canonical, variants] of groupedBuiltins.entries()) {
    const meta = BUILTIN_META[canonical];
    if (!meta) continue;
    items.push({
      id: `bi:${canonical}`,
      canonical,
      kind: meta.kind,
      category: meta.category,
      signature: meta.signature,
      description: meta.descriptions.en,
      descriptions: meta.descriptions,
      snippet: meta.snippet,
      variants,
    });
  }

  const catOrder = new Map(COMMAND_CATEGORIES.map((c, idx) => [c, idx]));
  items.sort((a, b) => {
    const diff = (catOrder.get(a.category) ?? 99) - (catOrder.get(b.category) ?? 99);
    if (diff !== 0) return diff;
    return a.canonical.localeCompare(b.canonical);
  });

  return items;
}

export function extractCatalogLanguages(items: CommandCatalogItem[]): string[] {
  const langs = new Set<string>();
  for (const item of items) {
    for (const v of item.variants) {
      langs.add(v.lang);
    }
  }
  return ["All", ...Array.from(langs).sort((a, b) => a.localeCompare(b))];
}

export function filterCommandCatalog(
  items: CommandCatalogItem[],
  query: string,
  category: CommandCategory,
  language: string,
  explanationLang: DocLanguage = "en"
): CommandCatalogItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== "All" && item.category !== category) return false;
    if (language !== "All" && !item.variants.some((v) => v.lang === language)) {
      return false;
    }
    if (!q) return true;
    const localizedDesc = getCommandDescription(item, explanationLang).toLowerCase();
    if (item.canonical.toLowerCase().includes(q)) return true;
    if (item.signature.toLowerCase().includes(q)) return true;
    if (item.description.toLowerCase().includes(q)) return true;
    if (localizedDesc.includes(q)) return true;
    if (item.category.toLowerCase().includes(q)) return true;
    return item.variants.some(
      (v) => v.word.toLowerCase().includes(q) || v.lang.toLowerCase().includes(q)
    );
  });
}

export interface CommandLibraryCopy {
  explanationLangLabel: string;
  explanationLangHint: string;
  dialectFilterAriaLabel: string;
  allDialectsOption: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  categories: Record<CommandCategory, string>;
  dialectsLabel: string;
  copy: string;
  copied: string;
  insert: string;
  emptyTitle: string;
  emptySubtitle: string;
  resetFilters: string;
}

export const COMMAND_LIBRARY_COPY: Record<DocLanguage, CommandLibraryCopy> = {
  en: {
    explanationLangLabel: "Explanation Language",
    explanationLangHint: "Applies to Command Libraries explanations only",
    dialectFilterAriaLabel: "Filter by keyword dialect",
    allDialectsOption: "All Dialects",
    searchPlaceholder: "Search commands, dialect words, or purpose...",
    searchAriaLabel: "Search commands",
    categories: {
      All: "All",
      "Console I/O": "Console I/O",
      "Variables & Types": "Variables & Types",
      "Control Flow": "Control Flow",
      Functions: "Functions",
      "Lists & Dictionaries": "Lists & Dictionaries",
      "Math & Random": "Math & Random",
      "Canvas & Games": "Canvas & Games",
      "Macros & Operators": "Macros & Operators",
    },
    dialectsLabel: "Dialects:",
    copy: "Copy",
    copied: "Copied",
    insert: "Insert",
    emptyTitle: "No matching commands found",
    emptySubtitle: "Try another keyword or clear your active search and category filters.",
    resetFilters: "Reset Filters",
  },
  tl: {
    explanationLangLabel: "Wika ng Paliwanag",
    explanationLangHint: "Para lamang sa mga paliwanag sa Aklatan ng Utos",
    dialectFilterAriaLabel: "Salain ayon sa wika ng salita",
    allDialectsOption: "Lahat ng Wika",
    searchPlaceholder: "Maghanap ng utos, salita, o gamit...",
    searchAriaLabel: "Maghanap ng utos",
    categories: {
      All: "Lahat",
      "Console I/O": "Console I/O",
      "Variables & Types": "Mga Variable at Uri",
      "Control Flow": "Daloy ng Kontrol",
      Functions: "Mga Function",
      "Lists & Dictionaries": "Listahan at Talaan",
      "Math & Random": "Matematika at Random",
      "Canvas & Games": "Canvas at Laro",
      "Macros & Operators": "Macro at Operador",
    },
    dialectsLabel: "Mga Wika:",
    copy: "Kopyahin",
    copied: "Nakopya",
    insert: "Ilagay",
    emptyTitle: "Walang nahanap na katugmang utos",
    emptySubtitle: "Subukan ang ibang salita o i-reset ang mga filter.",
    resetFilters: "I-reset ang Filter",
  },
  es: {
    explanationLangLabel: "Idioma de Explicación",
    explanationLangHint: "Se aplica solo a las explicaciones de esta biblioteca",
    dialectFilterAriaLabel: "Filtrar por dialecto de palabra clave",
    allDialectsOption: "Todos los Dialectos",
    searchPlaceholder: "Buscar comandos, palabras o propósito...",
    searchAriaLabel: "Buscar comandos",
    categories: {
      All: "Todos",
      "Console I/O": "Consola E/S",
      "Variables & Types": "Variables y Tipos",
      "Control Flow": "Flujo de Control",
      Functions: "Funciones",
      "Lists & Dictionaries": "Listas y Mapas",
      "Math & Random": "Matemáticas y Azar",
      "Canvas & Games": "Lienzo y Juegos",
      "Macros & Operators": "Macros y Operadores",
    },
    dialectsLabel: "Dialectos:",
    copy: "Copiar",
    copied: "Copiado",
    insert: "Insertar",
    emptyTitle: "No se encontraron comandos",
    emptySubtitle: "Prueba otra palabra clave o restablece los filtros activos.",
    resetFilters: "Restablecer Filtros",
  },
  ja: {
    explanationLangLabel: "解説の言語",
    explanationLangHint: "コマンドライブラリの説明文のみに適用されます",
    dialectFilterAriaLabel: "キーワード言語で絞り込む",
    allDialectsOption: "すべての言語キーワード",
    searchPlaceholder: "コマンド名・言語キーワード・用途を検索...",
    searchAriaLabel: "コマンドを検索",
    categories: {
      All: "すべて",
      "Console I/O": "コンソール入出力",
      "Variables & Types": "変数と型",
      "Control Flow": "制御フロー",
      Functions: "関数",
      "Lists & Dictionaries": "リストと辞書",
      "Math & Random": "数学と乱数",
      "Canvas & Games": "キャンバスとゲーム",
      "Macros & Operators": "マクロと演算子",
    },
    dialectsLabel: "対応言語:",
    copy: "コピー",
    copied: "コピー済み",
    insert: "挿入",
    emptyTitle: "一致するコマンドが見つかりません",
    emptySubtitle: "別のキーワードを試すか、フィルターをリセットしてください。",
    resetFilters: "フィルターをリセット",
  },
  id: {
    explanationLangLabel: "Bahasa Penjelasan",
    explanationLangHint: "Hanya berlaku untuk penjelasan di Pustaka Perintah",
    dialectFilterAriaLabel: "Filter berdasarkan dialek kata kunci",
    allDialectsOption: "Semua Dialek",
    searchPlaceholder: "Cari perintah, kata dialek, atau fungsi...",
    searchAriaLabel: "Cari perintah",
    categories: {
      All: "Semua",
      "Console I/O": "Konsol I/O",
      "Variables & Types": "Variabel & Tipe",
      "Control Flow": "Alur Kontrol",
      Functions: "Fungsi",
      "Lists & Dictionaries": "Daftar & Kamus",
      "Math & Random": "Matematika & Acak",
      "Canvas & Games": "Kanvas & Game",
      "Macros & Operators": "Makro & Operator",
    },
    dialectsLabel: "Dialek:",
    copy: "Salin",
    copied: "Disalin",
    insert: "Sisipkan",
    emptyTitle: "Tidak ada perintah yang cocok",
    emptySubtitle: "Coba kata kunci lain atau setel ulang filter.",
    resetFilters: "Setel Ulang Filter",
  },
};
