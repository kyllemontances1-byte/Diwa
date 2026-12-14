import {
  buildCommandCatalog,
  type CommandCatalogItem,
  type CommandVariant,
  getCommandDescription,
} from "./commandCatalog";
import {
  buildDiwaErrorSuggestion,
  type ErrorFixSuggestion,
  levenshteinDistance,
} from "./errorSuggestions";
import { DIWA_EXAMPLES } from "./examples";
import { compileDiwa } from "./index";
import type {
  CompileError,
  CompileResult,
  DiwaRuntimeError,
  Expr,
  Stmt,
} from "./types";
import { runConsoleProgram } from "./vm";
import type { AppLanguage } from "../settings/preferences";

export interface GuroQuickPrompt {
  id: string;
  label: string;
  query: string;
}

export interface GuroAnswer {
  matched: boolean;
  sourceKind: "concept" | "command" | "diagnostic" | "fallback";
  title: string;
  summary: string;
  syntax?: string;
  tip?: string;
  snippet: string | null;
  variants: CommandVariant[];
  relatedQueries: { label: string; query: string }[];
}

export interface GuroWalkthroughItem {
  line: number;
  code: string;
  explanation: string;
  isFocused: boolean;
}

export interface GuroDiagnosticExplanation {
  severity: "error" | "warning";
  line: number;
  title: string;
  explanation: string;
  fixTip: string;
  quickFix?: ErrorFixSuggestion;
}

export interface GuroCodeAnalysis {
  status: "error" | "warning" | "ok";
  headline: string;
  diagnostic: GuroDiagnosticExplanation | null;
  summary: string;
  walkthrough: GuroWalkthroughItem[];
}

export interface GuroLessonStep {
  id: string;
  title: Record<AppLanguage, string>;
  goal: Record<AppLanguage, string>;
  hint: Record<AppLanguage, string>;
  exampleCode: string;
  check: (
    source: string,
    compiled: CompileResult,
    logs: string[],
    runtimeErr: string | null,
    lang: AppLanguage
  ) => { passed: boolean; feedback: string };
}

export interface GuroLesson {
  id: string;
  title: Record<AppLanguage, string>;
  subtitle: Record<AppLanguage, string>;
  steps: GuroLessonStep[];
}

export interface GuroAskContext {
  source?: string;
  compiled?: CompileResult;
  runtimeError?: DiwaRuntimeError | null;
  focusLine?: number | null;
}

interface ConceptGuide {
  id: string;
  keywords: string[];
  title: Record<AppLanguage, string>;
  summary: Record<AppLanguage, string>;
  syntax: string;
  tip: Record<AppLanguage, string>;
  snippet: string;
  related: string[];
}

const STOPWORDS = new Set([
  "the", "a", "an", "is", "are", "how", "to", "do", "i", "in", "of", "for", "with", "what", "why",
  "can", "you", "use", "make", "create", "diwa", "command", "please", "explain", "difference", "between",
  "paano", "ba", "ang", "ng", "sa", "na", "ako", "mag", "gumawa", "ano", "bakit", "may", "mga", "gamitin",
  "ito", "ko", "mo", "siya", "yung", "tungkol", "utos", "pinagkaiba", "para", "nang",
  "como", "que", "por", "para", "usar", "hacer", "en", "el", "la", "un", "una",
  "bagaimana", "apa", "cara", "membuat", "menggunakan", "di", "yang", "untuk",
]);

function normalizeQueryTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[?!.,;:()[\]{}"'`]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0 && !STOPWORDS.has(w));
}

const CONCEPT_GUIDES: ConceptGuide[] = [
  {
    id: "variables",
    keywords: ["var", "baryabol", "variable", "tandaan", "ilagay", "numero", "teksto", "totoo_ba", "hensu", "data", "type", "types"],
    title: {
      en: "Variables & Data Types",
      tl: "Mga Baryabol at Uri ng Datos",
      es: "Variables y Tipos de Datos",
      ja: "変数とデータ型",
      id: "Variabel dan Tipe Data",
    },
    summary: {
      en: "Store numbers, text, booleans (true/false), lists, or dictionaries using baryabol/var—or just assign directly with name = value.",
      tl: "Magtago ng numero, teksto, tama/mali, listahan, o talaan gamit ang baryabol—o diretsong isulat ang pangalan = halaga.",
      es: "Guarda números, texto, booleanos, listas o diccionarios usando variable/var, o asigna directamente con nombre = valor.",
      ja: "baryabol / var / hensu を使うか、直接「名前 = 値」と書いて数値・文字列・真偽値・リスト・辞書を保存します。",
      id: "Simpan angka, teks, boolean, daftar, atau kamus memakai var/baryabol, atau langsung tulis nama = nilai.",
    },
    syntax: 'baryabol pangalan = "Diwa"   |   baryabol numero edad = 18   |   buhay = tama',
    tip: {
      en: "You can embed any variable directly inside quotes using {variable} interpolation.",
      tl: "Puwedeng isingit ang kahit anong baryabol sa loob ng teksto gamit ang {baryabol}.",
      es: "Puedes insertar cualquier variable dentro de comillas usando {variable}.",
      ja: "文字列の中で {変数名} と書くと、変数の値をそのまま埋め込めます。",
      id: "Anda dapat menyisipkan variabel langsung di dalam tanda kutip memakai {variabel}.",
    },
    snippet: 'baryabol teksto pangalan = "Diwa"\nbaryabol numero puntos = 100\nipakita "Kumusta {pangalan}! Puntos: {puntos}"',
    related: ["ipakita", "magtanong", "kung"],
  },
  {
    id: "equals_vs_assign",
    keywords: ["=", "==", "assign", "equals", "compare", "comparison", "parehas", "pantay", "paghambing", "condition"],
    title: {
      en: "Difference Between = and ==",
      tl: "Pinagkaiba ng = at ==",
      es: "Diferencia entre = y ==",
      ja: "= と == の違い",
      id: "Perbedaan = dan ==",
    },
    summary: {
      en: "Use single = to store a value into a variable (score = 10). Use double == inside kung/if or habang/while to compare if two values are equal.",
      tl: "Gamitin ang iisang = kapag maglalagay ng halaga (score = 10). Gamitin ang dalawang == sa kung o habang kapag maghahambing.",
      es: "Usa un solo = para guardar un valor (score = 10). Usa doble == dentro de si/kung o mientras para comparar igualdad.",
      ja: "1つの = は代入（score = 10）、2つの == は kung / if や habang / while で値が等しいか比較するときに使います。",
      id: "Gunakan satu = untuk menyimpan nilai (score = 10). Gunakan dua == di dalam jika/kung atau selama untuk membandingkan.",
    },
    syntax: "score = 10   (store)   vs.   kung score == 10   (compare)",
    tip: {
      en: "Inside kung/if, also remember other comparisons: != (not equal), >, <, >=, <=, and at/and, o/or.",
      tl: "Sa kung/if, magagamit din ang != (hindi pantay), >, <, >=, <=, at ang mga salitang at, o, hindi.",
      es: "En condiciones también puedes usar !=, >, <, >=, <= y operadores lógicos y / o / no.",
      ja: "条件式では !=、>、<、>=、<= や、論理演算子の and / or / not（at / o / hindi）も使えます。",
      id: "Di dalam kondisi, Anda juga bisa memakai !=, >, <, >=, <= serta dan / atau / bukan.",
    },
    snippet: 'baryabol edad = 18\nkung edad == 18\n    ipakita "Eksakto sa 18!"\nkung_hindi\n    ipakita "Ibang edad"',
    related: ["kung", "habang", "piliin"],
  },
  {
    id: "conditions",
    keywords: ["if", "else", "elif", "kung", "kung_hindi", "or else", "piliin", "match", "switch", "kaso", "kondisyon", "condition"],
    title: {
      en: "Decisions (kung / if & piliin / match)",
      tl: "Mga Desisyon (kung / kung_hindi at piliin)",
      es: "Decisiones (si / sino y elegir)",
      ja: "条件分岐（kung / if と piliin / match）",
      id: "Percabangan (jika / kalau_tidak dan pilih)",
    },
    summary: {
      en: "Branch logic cleanly using 4-space indentation—no curly braces needed. Use piliin/match when checking several exact cases.",
      tl: "Gumamit ng kung at kung_hindi na may 4 na espasyong indention—walang brace. Gamitin ang piliin kung maraming tiyak na kaso.",
      es: "Ramifica decisiones usando sangría de 4 espacios sin llaves. Usa elegir/match para varios casos exactos.",
      ja: "中括弧は不要で、4スペースのインデントで分岐を書きます。複数の値に一致させる場合は piliin / match が便利です。",
      id: "Gunakan percabangan dengan indentasi 4 spasi tanpa kurung kurawal. Gunakan pilih/match untuk banyak kasus pasti.",
    },
    syntax: "kung kondisyon\n    ...\nkung_hindi\n    ...",
    tip: {
      en: "Diwa supports both kung_hindi / else and 'or else' / 'or else if'!",
      tl: "Puwede sa Diwa ang kung_hindi, else, 'or else', at 'or else if'!",
      es: "Diwa admite tanto sino / else como 'or else' y elif.",
      ja: "Diwa では kung_hindi / else の両方や 'or else' も使えます。",
      id: "Diwa mendukung kung_hindi, else, dan 'or else' sekaligus.",
    },
    snippet: 'baryabol grado = 92\nkung grado >= 90\n    ipakita "Napakahusay!"\nkung_hindi\n    ipakita "Patuloy sa pag-ensayo!"',
    related: ["equals_vs_assign", "habang", "piliin"],
  },
  {
    id: "loops",
    keywords: ["loop", "loops", "habang", "while", "ulitin", "repeat", "para_sa", "for", "huminto", "break", "tuloy", "continue", "ikot", "paulit"],
    title: {
      en: "Loops (habang, ulitin, para_sa)",
      tl: "Mga Loop (habang, ulitin, para_sa)",
      es: "Bucles (mientras, repetir, para)",
      ja: "ループ処理（habang / ulitin / para_sa）",
      id: "Perulangan (selama, ulangi, untuk)",
    },
    summary: {
      en: "Repeat actions three ways: ulitin N for a fixed count, habang/while while a condition is true, or para_sa/for over every item in a list or range.",
      tl: "May tatlong loop sa Diwa: ulitin N para sa tiyak na bilang, habang kapag may kondisyon, at para_sa para sa bawat item ng listahan o saklaw.",
      es: "Repite de tres formas: repetir N veces, mientras una condición sea verdadera, o para cada elemento de una lista.",
      ja: "ulitin N（回数指定）、habang/while（条件が真の間）、para_sa/for（リストや範囲の各要素）の3種類があります。",
      id: "Ulangi tugas dengan tiga cara: ulangi N kali, selama kondisi benar, atau untuk setiap item di daftar.",
    },
    syntax: "habang i < 5   |   ulitin 3   |   para_sa x sa [1, 2, 3]",
    tip: {
      en: "Use huminto (break) to exit a loop early, or tuloy (continue) to skip to the next iteration.",
      tl: "Gamitin ang huminto (break) para agad lumabas sa loop, o tuloy (continue) para lumaktaw sa susunod na ikot.",
      es: "Usa detener/break para salir del bucle, o continuar/continue para saltar a la siguiente vuelta.",
      ja: "huminto (break) でループを抜け、tuloy (continue) で次の反復へ進みます。",
      id: "Gunakan berhenti/break untuk keluar loop, atau lanjut/continue untuk lompat ke iterasi berikutnya.",
    },
    snippet: 'para_sa bilang sa range(1, 5)\n    ipakita "Hakbang {bilang}"',
    related: ["habang", "para_sa", "huminto"],
  },
  {
    id: "functions",
    keywords: ["function", "functions", "gawa", "gawin", "fn", "def", "tawag", "call", "ibalik", "balik", "return", "closure", "parameter", "method"],
    title: {
      en: "Functions & Return Values (gawa / ibalik)",
      tl: "Mga Function (gawa, tawag, at ibalik)",
      es: "Funciones y Retorno (funcion / devolver)",
      ja: "関数と戻り値（gawa / ibalik）",
      id: "Fungsi dan Nilai Kembali (fungsi / kembali)",
    },
    summary: {
      en: "Define reusable blocks with gawa/fn and return results with ibalik/return. You can call functions with parentheses fn(a, b) or space-style tawag fn a, b.",
      tl: "Gumawa ng sariling utos gamit ang gawa at magbalik ng sagot gamit ang ibalik. Puwedeng tawagin nang may panaklong fn(a, b) o tawag fn a, b.",
      es: "Define bloques reutilizables con funcion/fn y devuelve valores con devolver/return.",
      ja: "gawa / fn で関数を定義し、ibalik / return で結果を返します。括弧付き fn(a, b) でも tawag 形式でも呼べます。",
      id: "Buat fungsi dengan gawa/fn dan kembalikan hasil dengan ibalik/return.",
    },
    syntax: "gawa bati pangalan\n    ibalik \"Kumusta, \" + pangalan",
    tip: {
      en: "Functions in Diwa are first-class values—you can pass them into pindutan (buttons), buhayin (animation), or other functions!",
      tl: "Ang mga function sa Diwa ay naipapasa rin bilang argumento sa pindutan, buhayin, o iba pang function!",
      es: "Las funciones son valores de primera clase: puedes pasarlas a botones o bucles de animación.",
      ja: "関数は値として扱えるため、ボタン(pindutan)やアニメーション(buhayin)のコールバックにも渡せます。",
      id: "Fungsi bersifat first-class dan dapat diteruskan ke tombol atau loop animasi.",
    },
    snippet: 'gawa kuwadrado n\n    ibalik n * n\n\nipakita kuwadrado(6)',
    related: ["gawa", "ibalik", "pindutan"],
  },
  {
    id: "lists_dicts",
    keywords: ["list", "array", "listahan", "dict", "dictionary", "map", "talaan", "idagdag", "push", "pop", "bilang", "len", "laman", "contains", "mga_susi", "keys"],
    title: {
      en: "Lists & Dictionaries (listahan & talaan)",
      tl: "Listahan (Array) at Talaan (Dictionary)",
      es: "Listas y Diccionarios",
      ja: "リスト（配列）と辞書（マップ）",
      id: "Daftar (List) dan Kamus (Dictionary)",
    },
    summary: {
      en: "Use [a, b, c] for ordered lists (indexed from 0) and {\"key\": value} for named dictionaries. Inspect length with bilang/len and append with idagdag/push.",
      tl: "Gamitin ang [a, b, c] para sa listahan (nagsisimula sa 0) at {\"susi\": halaga} para sa talaan. Gamitin ang bilang para sa dami at idagdag para magdagdag.",
      es: "Usa [a, b, c] para listas y {\"clave\": valor} para diccionarios. Usa len/longitud y agregar/push.",
      ja: "順序付きリストには [a, b, c]（0始まり）、名前付きデータには {\"key\": value} を使います。長さは bilang/len、追加は idagdag/push です。",
      id: "Gunakan [a, b, c] untuk daftar berurutan dan {\"kunci\": nilai} untuk kamus data.",
    },
    syntax: 'mga_gamit = ["Espada", "Kalasag"]   |   hero = {"hp": 100}',
    tip: {
      en: "You can read or update dictionary fields with either hero[\"hp\"] or dot syntax hero.hp.",
      tl: "Puwedeng basahin o baguhin ang talaan gamit ang hero[\"hp\"] o direktang tuldok hero.hp.",
      es: "Puedes acceder a campos del diccionario con hero[\"hp\"] o hero.hp.",
      ja: "辞書フィールドには hero[\"hp\"] と hero.hp のどちらでもアクセスできます。",
      id: "Field kamus dapat diakses memakai hero[\"hp\"] maupun hero.hp.",
    },
    snippet: 'baryabol bag = ["Mansanas"]\nidagdag bag, "Saging"\nbaryabol bayani = {"pangalan": "Tala", "hp": 100}\nipakita "{bayani.pangalan} ay may {bilang(bag)} gamit"',
    related: ["para_sa", "listahan", "talaan"],
  },
  {
    id: "input_keys",
    keywords: ["input", "ask", "magtanong", "tanong", "basahin", "read", "key", "keyboard", "kunin_pindot", "nakapindot_teklado", "pinindot_teklado", "teklado"],
    title: {
      en: "Asking Input & Keyboard Controls",
      tl: "Paghingi ng Sagot at Teklado (Keyboard)",
      es: "Entrada de Usuario y Teclado",
      ja: "ユーザー入力とキーボード判定",
      id: "Input Pengguna dan Kontrol Keyboard",
    },
    summary: {
      en: "Use magtanong/input to pause and prompt the user for text. For games inside an animation loop, use nakapindot_teklado(\"ArrowRight\") so gameplay never freezes.",
      tl: "Gamitin ang magtanong kapag hihingi ng sagot mula sa user. Sa mga laro, gamitin ang nakapindot_teklado(\"ArrowRight\") para tuloy-tuloy ang galaw.",
      es: "Usa preguntar/input para pedir texto. Para juegos en tiempo real usa nakapindot_teklado / is_key_down para no pausar el juego.",
      ja: "テキスト入力には magtanong/input を使い、ゲームループ内では停止しない is_key_down / nakapindot_teklado を使います。",
      id: "Gunakan tanya/input untuk meminta teks, dan is_key_down untuk cek tombol tanpa menjeda loop game.",
    },
    syntax: 'pangalan = magtanong "Pangalan?"   |   kung nakapindot_teklado("ArrowRight")',
    tip: {
      en: "Need a number from magtanong? Convert the text safely using gawing_numero(sagot) or subukan/saluhin!",
      tl: "Kailangan ng numero mula sa magtanong? Gawing numero gamit ang gawing_numero(sagot)!",
      es: "¿Necesitas un número de preguntar? Convierte el texto con gawing_numero(respuesta) o to_number().",
      ja: "入力テキストを数値として計算したいときは gawing_numero(sagot) / to_number() で変換します。",
      id: "Perlu angka dari input? Konversi dengan gawing_numero(jawaban) atau to_number().",
    },
    snippet: 'baryabol sagot = magtanong "Ano ang paborito mong kulay? "\nipakita "Maganda ang kulay na {sagot}!"',
    related: ["magtanong", "nakapindot_teklado", "subukan"],
  },
  {
    id: "website_ui",
    keywords: ["button", "pindutan", "website", "html", "pamagat", "talata", "larawan", "etiketa", "baguhin_teksto", "itakda_pindutan", "ui", "label"],
    title: {
      en: "Interactive Buttons & Website Mode UI",
      tl: "Mga Pindutan at Website Mode UI",
      es: "Botones Interactivos e Interfaz Web",
      ja: "インタラクティブUI（ボタンとラベル）",
      id: "Tombol Interaktif dan UI Mode Website",
    },
    summary: {
      en: "Create headings (pamagat), live labels (etiketa), and clickable buttons (pindutan) whose text updates smoothly in place with baguhin_teksto.",
      tl: "Gumawa ng pamagat, napapalitang etiketa, at napipindot na pindutan. Gamitin ang baguhin_teksto para palitan ang nakasulat nang hindi nadodoble.",
      es: "Crea títulos (pamagat), etiquetas actualizables (etiketa) y botones (pindutan) con baguhin_teksto.",
      ja: "pamagat（見出し）、etiketa（更新可能ラベル）、pindutan（ボタン）を作成し、baguhin_teksto で内容を書き換えられます。",
      id: "Buat judul (pamagat), label dinamis (etiketa), dan tombol (pindutan) yang bisa diperbarui dengan baguhin_teksto.",
    },
    syntax: 'etiketa "hud", "Puntos: 0"\npindutan "Dagdag"\n    puntos += 1\n    baguhin_teksto("hud", "Puntos: {puntos}")',
    tip: {
      en: "You can also pass a function, argument list, custom id, and disabled boolean to pindutan(\"Label\", fn, [arg], \"id\", mali).",
      tl: "Puwede ring ipasa ang function at ID sa pindutan(\"Label\", fn, [arg], \"id\", mali) at baguhin gamit ang itakda_pindutan.",
      es: "También puedes pasar una función, argumentos, id y estado deshabilitado a pindutan(...).",
      ja: "pindutan(\"Label\", fn, [arg], \"id\", false) の形式でハンドラ関数と引数を直接渡せます。",
      id: "Anda juga dapat meneruskan fungsi, argumen, id, dan status nonaktif ke pindutan(...).",
    },
    snippet: 'baryabol puntos = 0\n\netiketa "iskor", "Puntos: 0", "cyan"\n\npindutan "Pindutin (+1)"\n    puntos += 1\n    baguhin_teksto("iskor", "Puntos: {puntos}", "green")',
    related: ["pindutan", "etiketa", "baguhin_teksto"],
  },
  {
    id: "canvas_games",
    keywords: ["canvas", "draw", "gumawa_canvas", "iguhit", "iguhit_kahon", "iguhit_bilog", "iguhit_linya", "iguhit_teksto", "buhayin", "animate", "game", "laro", "fps"],
    title: {
      en: "2D Canvas Drawing & Animation Loop",
      tl: "Canvas 2D at Animasyon (buhayin)",
      es: "Lienzo 2D y Bucle de Animación",
      ja: "2Dキャンバス描画とアニメーション",
      id: "Kanvas 2D dan Loop Animasi",
    },
    summary: {
      en: "Create a 2D stage with gumawa_canvas(w, h, bg), draw shapes (iguhit_kahon, iguhit_bilog, iguhit_sprite), and animate smoothly with buhayin(tick_fn, 30).",
      tl: "Gumawa ng 2D stage gamit ang gumawa_canvas(w, h, bg), iguhit ang mga hugis, at pagalawin gamit ang buhayin(tick_fn, 30).",
      es: "Crea un lienzo 2D con canvas_create, dibuja figuras y anima cada cuadro con animate_loop / buhayin.",
      ja: "gumawa_canvas でキャンバスを作り、図形やスプライトを描画し、buhayin / animate_loop で滑らかに動かします。",
      id: "Buat kanvas 2D dengan canvas_create, gambar bentuk, dan jalankan animasi dengan animate_loop / buhayin.",
    },
    syntax: "gumawa_canvas 360, 240, \"#0f172a\"\nbuhayin laro_tick, 30",
    tip: {
      en: "Remember to call linis_canvas(\"#0f172a\") at the top of your tick function so old frames don't smear across the screen!",
      tl: "Laging tawagin ang linis_canvas sa simula ng bawat frame para hindi magpatong-patong ang lumang guhit.",
      es: "Llama a canvas_clear al inicio de cada frame para limpiar el dibujo anterior.",
      ja: "毎フレームの先頭で linis_canvas / canvas_clear を呼ぶと、残像が残らず綺麗に描画できます。",
      id: "Panggil canvas_clear di awal setiap frame agar gambar sebelumnya tidak menumpuk.",
    },
    snippet: 'baryabol x = 20\ngumawa_canvas 320, 180, "#0f172a"\n\ngawa laro_tick dt\n    x = (x + 120 * dt) % 320\n    linis_canvas "#0f172a"\n    iguhit_bilog x, 90, 18, "#fbbf24", tama\n\nbuhayin laro_tick, 30',
    related: ["gumawa_canvas", "buhayin", "pisika_galaw"],
  },
  {
    id: "physics_pointer",
    keywords: ["physics", "pisika", "pisika_galaw", "collide", "banggaan", "gravity", "sprite", "mouse", "pointer", "estado_mouse", "nakapindot"],
    title: {
      en: "2D Physics, Collisions & Pointer State",
      tl: "2D Pisika, Banggaan, at Mouse/Touch",
      es: "Física 2D, Colisiones y Puntero",
      ja: "2D物理・衝突判定・ポインター入力",
      id: "Fisika 2D, Tabrakan, dan Posisi Pointer",
    },
    summary: {
      en: "pisika_galaw returns an updated body dictionary with gravity, platforms, and floor bounce—always assign its return value back (b = pisika_galaw(b, ...)). Check hits with banggaan_kahon and mouse clicks with estado_mouse().",
      tl: "Ibinabalik ng pisika_galaw ang bagong posisyon ng katawan—laging ipasok pabalik sa baryabol (b = pisika_galaw(b, ...)). Gamitin ang banggaan_kahon at estado_mouse() para sa banggaan at pindot.",
      es: "physics_step devuelve un nuevo diccionario actualizado—asígnalo siempre de vuelta (b = physics_step(b, ...)).",
      ja: "physics_step / pisika_galaw は新しい位置情報辞書を返すため必ず変数に代入し直します。衝突は collide_rect、マウスは pointer_state() で取得します。",
      id: "physics_step mengembalikan salinan data baru—selalu simpan kembali hasilnya (b = physics_step(b, ...)).",
    },
    syntax: "bayani = pisika_galaw(bayani, 600, dt, 0.85, 200)",
    tip: {
      en: "Because pisika_galaw never mutates the original dictionary, forgetting `bayani = ...` leaves your character frozen!",
      tl: "Hindi binabago ng pisika_galaw ang lumang talaan, kaya kung makakalimutan ang `bayani = ...`, hindi gagalaw ang character!",
      es: "Como physics_step no muta el diccionario original, olvidar `b = ...` hará que no se mueva.",
      ja: "元の辞書を直接書き換えない純粋関数のため、再代入 `b = ...` を忘れると動きません。",
      id: "Karena fungsi ini tidak mengubah objek lama, lupa menulis `b = ...` akan membuat karakter diam.",
    },
    snippet: 'baryabol bola = {"x": 160, "y": 40, "vx": 0, "vy": 0, "w": 24, "h": 24}\ngumawa_canvas 320, 200, "#0f172a"\n\ngawa update dt\n    bola = pisika_galaw(bola, dt, {"max_x": 320, "max_y": 200, "bounce": 0.7})\n    linis_canvas "#0f172a"\n    iguhit_kahon bola.x, bola.y, bola.w, bola.h, "#38bdf8", tama\n\nbuhayin update, 30',
    related: ["pisika_galaw", "banggaan_kahon", "estado_mouse"],
  },
  {
    id: "audio_charts",
    keywords: ["music", "musika", "sound", "tunog", "audio", "chart", "tsart", "graph", "notify", "paalala", "toast"],
    title: {
      en: "Offline Music, Sound FX, Charts & Alerts",
      tl: "Musika, Tunog, Tsart, at Paalala",
      es: "Música, Efectos, Gráficos y Alertas",
      ja: "音楽・効果音・グラフ・通知",
      id: "Musik, Efek Suara, Grafik, dan Notifikasi",
    },
    summary: {
      en: "Play built-in Web Audio chiptune themes (musika) or retro effects (tunog), render interactive SVG charts (tsart), and pop notifications (paalala)—all 100% offline.",
      tl: "Magpatugtog ng musika o tunog gamit ang Web Audio, gumuhit ng SVG tsart, at maglabas ng paalala nang walang internet.",
      es: "Reproduce música y efectos Web Audio, dibuja gráficos SVG (draw_chart) y muestra alertas sin conexión.",
      ja: "Web Audio による音楽・効果音、SVG チャート描画、通知トーストをすべてオフラインで動作させられます。",
      id: "Putar musik dan efek suara Web Audio, tampilkan grafik SVG, serta notifikasi secara offline.",
    },
    syntax: 'tunog "coin"   |   musika "adventure", 120   |   tsart "bar", ["A","B"], [10,25]',
    tip: {
      en: "Presets for tunog/play_sound include beep, coin, jump, laser, hit, explosion, and victory.",
      tl: "May mga handang tunog gaya ng beep, coin, jump, laser, hit, explosion, at victory.",
      es: "Los sonidos integrados incluyen beep, coin, jump, laser, hit, explosion y victory.",
      ja: "play_sound には beep / coin / jump / laser / hit / explosion / victory が内蔵されています。",
      id: "Preset efek suara meliputi beep, coin, jump, laser, hit, explosion, dan victory.",
    },
    snippet: 'tunog "coin"\ntsart "bar", ["Luzon", "Visayas", "Mindanao"], [85, 72, 90], "Puntos"',
    related: ["play_sound", "play_music", "draw_chart"],
  },
  {
    id: "save_multifile",
    keywords: ["save", "load", "isave", "iload", "file", "import", "gamitin", "module", "files", "json", "storage"],
    title: {
      en: "Saving Progress & Multi-File Imports (gamitin)",
      tl: "Pag-save ng Laro at Maraming File (gamitin)",
      es: "Guardado Local e Importación de Módulos",
      ja: "データの保存と複数ファイル分割（gamitin）",
      id: "Simpan Data & Impor Banyak File",
    },
    summary: {
      en: "Persist scores or state offline with isave(key, value) and iload(key). Split big projects across files in the Project Files sidebar and load them with gamitin \"file.diwa\".",
      tl: "Itago ang progreso sa device gamit ang isave(susi, halaga) at iload(susi). Hatiin ang malaking proyekto gamit ang gamitin \"module.diwa\".",
      es: "Guarda progreso localmente con save_data/load_data e importa módulos con import \"archivo.diwa\".",
      ja: "save_data / load_data で状態を保存し、gamitin / import \"module.diwa\" でコードを複数ファイルに分割できます。",
      id: "Simpan progres dengan save_data/load_data dan bagi proyek ke beberapa file dengan import \"modul.diwa\".",
    },
    syntax: 'isave("hi_score", 500)   |   gamitin "helper.diwa" bilang h',
    tip: {
      en: "Always check if iload(...) is wala/null the very first time your app runs before using it as a number.",
      tl: "Laging suriin kung wala/null ang ibinalik ng iload(...) sa unang takbo bago ito gamitin sa pagbilang.",
      es: "Comprueba siempre si load_data devuelve null en la primera ejecución.",
      ja: "初回実行時は load_data が null を返すことがあるため、null チェックを入れておくと安全です。",
      id: "Selalu periksa apakah load_data mengembalikan null pada pemakaian pertama.",
    },
    snippet: 'baryabol dati = iload("bisita")\nkung dati == wala\n    dati = 0\ndati += 1\nisave("bisita", dati)\nipakita "Bilang ng bisita: {dati}"',
    related: ["save_data", "load_data", "IMPORT"],
  },
  {
    id: "macros_dialect",
    keywords: ["macro", "macros", "salita", "alias", "dialect", "custom", "cebuano", "ilokano", "bisaya", "pulong"],
    title: {
      en: "Custom Regional Dialect Macros (salita / alias)",
      tl: "Sariling Salita / Diyalekto (salita)",
      es: "Macros de Dialecto Personalizado",
      ja: "カスタム方言マクロ（salita / alias）",
      id: "Makro Dialek Kustom (salita / alias)",
    },
    summary: {
      en: "Teach Diwa your own regional words (Cebuano, Ilokano, Bikol, etc.) by putting `salita my_word = existing_command` at the top of your script.",
      tl: "Turuan ang Diwa ng sarili mong wika o shorthand gamit ang `salita bagong_salita = utos` sa itaas ng code.",
      es: "Enseña a Diwa tus propias palabras declarando `alias mi_palabra = comando` arriba del archivo.",
      ja: "スクリプト先頭に `salita 自分の単語 = 既存のコマンド` と書くことで独自の方言や短縮語を追加できます。",
      id: "Ajari Diwa kata daerah atau singkatan sendiri menggunakan `alias kata_baru = perintah` di bagian atas skrip.",
    },
    syntax: "salita isulti = ipakita\nsalita samtang = habang",
    tip: {
      en: "Macros map 1-to-1 at lex time, so your custom words work seamlessly in highlighting, compiler errors, and exported builds.",
      tl: "Direktang kinikilala ng lexer ang mga macro, kaya gumagana agad sa highlighting at pag-export.",
      es: "Las macros se resuelven en el lexer y funcionan también al exportar.",
      ja: "レキサー段階で変換されるため、ハイライトやエクスポート先でもそのまま動きます。",
      id: "Makro diproses langsung di lexer dan bekerja hingga ke hasil ekspor.",
    },
    snippet: 'salita isulti = ipakita\nisulti "Maayong adlaw!"',
    related: ["MACRO", "ipakita", "tulong"],
  },
  {
    id: "try_tests",
    keywords: ["error", "errors", "try", "catch", "subukan", "saluhin", "test", "tests", "subok", "assert", "patunayan", "crash", "debug"],
    title: {
      en: "Handling Errors & Writing Tests (subukan & subok)",
      tl: "Pagsalo ng Error (subukan) at Unit Tests (subok)",
      es: "Manejo de Errores y Pruebas (try / test)",
      ja: "エラー処理とユニットテスト",
      id: "Penanganan Error dan Unit Test",
    },
    summary: {
      en: "Wrap risky operations like dividing or converting user input inside `subukan` / `saluhin err`. Write automated checks using `subok \"name\"` and `patunayan`.",
      tl: "Iwasan ang pag-crash gamit ang `subukan` / `saluhin mali`. Gumawa ng awtomatikong test gamit ang `subok` at `patunayan`.",
      es: "Protege operaciones riesgosas con intentar/capturar y escribe pruebas con prueba/asegurar.",
      ja: "ゼロ除算や変換失敗が起き得る処理は subukan/saluhin で保護し、subok と patunayan でテストを書けます。",
      id: "Lindungi kode berisiko dengan coba/tangkap dan tulis pengujian otomatis memakai subok/assert.",
    },
    syntax: "subukan\n    x = 10 / divisor\nsaluhin err\n    ipakita err",
    tip: {
      en: "You can click the Test (flask) button in the Console header anytime to run all `subok` / `test` blocks in your file.",
      tl: "Pindutin ang Test button sa Console header para patakbuhin ang lahat ng `subok` test sa file mo.",
      es: "Pulsa el botón de pruebas en la consola para ejecutar todos los bloques `test`.",
      ja: "コンソールヘッダーのテストボタンから、ファイル内のすべてのテストを一括実行できます。",
      id: "Klik tombol uji di header konsol kapan saja untuk menjalankan semua blok tes.",
    },
    snippet: 'subukan\n    baryabol n = gawing_numero "hindi_numero"\nsaluhin mali\n    ipakita "Ligtas na nasalo: {mali}"',
    related: ["TRY", "assert", "TEST"],
  },
];

export const GURO_QUICK_PROMPTS: Record<AppLanguage, GuroQuickPrompt[]> = {
  en: [
    { id: "loop", label: "How to loop?", query: "how to make a loop" },
    { id: "eq", label: "= vs ==", query: "difference between = and ==" },
    { id: "canvas", label: "2D Canvas", query: "how to draw on canvas" },
    { id: "btn", label: "Buttons & UI", query: "how to make a button" },
    { id: "err", label: "Explain my code", query: "explain my code and errors" },
  ],
  tl: [
    { id: "loop", label: "Paano mag-loop?", query: "paano gumawa ng loop" },
    { id: "eq", label: "= at ==", query: "ano ang pinagkaiba ng = at ==" },
    { id: "canvas", label: "Canvas 2D", query: "paano gumuhit sa canvas" },
    { id: "btn", label: "Pindutan / UI", query: "paano gumawa ng pindutan" },
    { id: "err", label: "Ipaliwanag ang code", query: "ipaliwanag ang code ko at error" },
  ],
  es: [
    { id: "loop", label: "¿Cómo hacer bucles?", query: "como hacer un bucle" },
    { id: "eq", label: "= y ==", query: "diferencia entre = y ==" },
    { id: "canvas", label: "Lienzo 2D", query: "como dibujar en canvas" },
    { id: "btn", label: "Botones Web", query: "como crear boton" },
    { id: "err", label: "Explicar mi código", query: "explicar mi codigo y errores" },
  ],
  ja: [
    { id: "loop", label: "ループの書き方", query: "loop habang para_sa" },
    { id: "eq", label: "= と == の違い", query: "= == comparison" },
    { id: "canvas", label: "2Dキャンバス", query: "canvas draw_circle animate" },
    { id: "btn", label: "ボタン作成", query: "pindutan button ui" },
    { id: "err", label: "コードを解説", query: "explain my code" },
  ],
  id: [
    { id: "loop", label: "Cara membuat loop", query: "cara membuat loop" },
    { id: "eq", label: "Perbedaan = dan ==", query: "perbedaan = dan ==" },
    { id: "canvas", label: "Kanvas 2D", query: "cara menggambar canvas" },
    { id: "btn", label: "Tombol & UI", query: "cara membuat tombol" },
    { id: "err", label: "Jelaskan kode saya", query: "explain my code" },
  ],
};

let cachedCatalog: CommandCatalogItem[] | null = null;
function getCatalog(): CommandCatalogItem[] {
  if (!cachedCatalog) cachedCatalog = buildCommandCatalog();
  return cachedCatalog;
}

function isExplainMyCodeIntent(raw: string): boolean {
  const low = raw.toLowerCase();
  return (
    /\b(explain|debug|why.*error|what.*wrong|my code|this code|current code)\b/.test(low) ||
    /\b(ipaliwanag|paliwanag|bakit.*mali|bakit.*error|ano.*mali|code ko)\b/.test(low) ||
    /\b(explicar|mi codigo|mi código|por que.*error|por qué.*error)\b/.test(low) ||
    /\b(jelaskan|kode saya|kenapa.*error)\b/.test(low) ||
    /コード.*解説|エラー.*理由/.test(low)
  );
}

function scoreConcept(concept: ConceptGuide, raw: string, tokens: string[], lang: AppLanguage): number {
  const low = raw.toLowerCase().trim();
  let score = 0;
  const titleLow = (concept.title[lang] ?? concept.title.en).toLowerCase();
  const summaryLow = (concept.summary[lang] ?? concept.summary.en).toLowerCase();

  for (const kw of concept.keywords) {
    if (low === kw) score += 120;
    else if (low.includes(kw) && kw.length >= 2) score += kw.length >= 4 ? 32 : 20;
    for (const t of tokens) {
      if (t === kw) score += 45;
      else if (t.length >= 4 && kw.length >= 4 && levenshteinDistance(t, kw) <= 1) score += 22;
    }
  }
  for (const t of tokens) {
    if (t.length >= 3 && titleLow.includes(t)) score += 18;
    if (t.length >= 4 && summaryLow.includes(t)) score += 8;
  }
  if (concept.id === "equals_vs_assign" && raw.includes("=") && raw.includes("==")) {
    score += 90;
  }
  return score;
}

function scoreCommand(item: CommandCatalogItem, raw: string, tokens: string[], lang: AppLanguage): number {
  const low = raw.toLowerCase().trim();
  const desc = getCommandDescription(item, lang).toLowerCase();
  const canonicalLow = item.canonical.toLowerCase();
  let score = 0;

  if (low === canonicalLow) score += 110;
  for (const v of item.variants) {
    const w = v.word.toLowerCase();
    if (low === w) score += 130;
    else if (tokens.includes(w)) score += 55;
    else if (low.includes(w) && w.length >= 4) score += 26;
    for (const t of tokens) {
      const dist = levenshteinDistance(t, w);
      if (t.length >= 4 && w.length >= 4 && dist <= 1) score += 24;
      else if (t.length >= 6 && w.length >= 6 && dist <= 2) score += 20;
    }
  }
  if (tokens.includes(canonicalLow)) score += 48;
  for (const t of tokens) {
    if (t.length >= 4 && desc.includes(t)) score += 10;
    if (t.length >= 4 && item.signature.toLowerCase().includes(t)) score += 12;
  }
  return score;
}

export function askGuro(
  rawQuery: string,
  lang: AppLanguage = "en",
  context?: GuroAskContext
): GuroAnswer {
  const trimmed = rawQuery.trim();
  const catalog = getCatalog();

  if (!trimmed) {
    const first = CONCEPT_GUIDES[0];
    return {
      matched: true,
      sourceKind: "concept",
      title: first.title[lang] ?? first.title.en,
      summary: first.summary[lang] ?? first.summary.en,
      syntax: first.syntax,
      tip: first.tip[lang] ?? first.tip.en,
      snippet: first.snippet,
      variants: [],
      relatedQueries: (GURO_QUICK_PROMPTS[lang] ?? GURO_QUICK_PROMPTS.en).map((q) => ({
        label: q.label,
        query: q.query,
      })),
    };
  }

  // 1. Live code/error explanation intent
  if (isExplainMyCodeIntent(trimmed) && context?.source !== undefined) {
    const compiled = context.compiled ?? compileDiwa(context.source);
    const analysis = explainEditorContext(
      context.source,
      compiled,
      context.runtimeError ?? null,
      lang,
      context.focusLine ?? null
    );
    const diag = analysis.diagnostic;
    const summaryText = diag
      ? `${analysis.headline} ${diag.explanation}`
      : `${analysis.headline} ${analysis.summary}`;
    return {
      matched: true,
      sourceKind: "diagnostic",
      title: diag ? diag.title : analysis.headline,
      summary: summaryText,
      tip: diag ? diag.fixTip : undefined,
      snippet: null,
      variants: [],
      relatedQueries: (GURO_QUICK_PROMPTS[lang] ?? GURO_QUICK_PROMPTS.en)
        .slice(0, 4)
        .map((q) => ({ label: q.label, query: q.query })),
    };
  }

  const tokens = normalizeQueryTokens(trimmed);

  // 2. Score both concepts and commands
  let bestConcept: { item: ConceptGuide; score: number } | null = null;
  for (const c of CONCEPT_GUIDES) {
    const s = scoreConcept(c, trimmed, tokens, lang);
    if (!bestConcept || s > bestConcept.score) bestConcept = { item: c, score: s };
  }

  const scoredCommands = catalog
    .map((item) => ({ item, score: scoreCommand(item, trimmed, tokens, lang) }))
    .sort((a, b) => b.score - a.score);
  const bestCmd = scoredCommands[0] ?? null;

  // Prefer exact command match if user typed a command word directly, otherwise highest score
  const exactCommandWord = bestCmd && bestCmd.item.variants.some((v) => v.word.toLowerCase() === trimmed.toLowerCase());
  const useCommand =
    bestCmd &&
    bestCmd.score >= 20 &&
    (exactCommandWord || !bestConcept || bestCmd.score > bestConcept.score + 10);

  if (useCommand && bestCmd) {
    const cmd = bestCmd.item;
    const related = scoredCommands
      .slice(1, 5)
      .filter((x) => x.score > 0 || x.item.category === cmd.category)
      .slice(0, 4)
      .map((x) => ({
        label: x.item.variants[0]?.word ?? x.item.canonical,
        query: x.item.variants[0]?.word ?? x.item.canonical,
      }));
    return {
      matched: true,
      sourceKind: "command",
      title: `${cmd.variants[0]?.word ?? cmd.canonical} (${cmd.canonical})`,
      summary: getCommandDescription(cmd, lang),
      syntax: cmd.signature,
      snippet: cmd.snippet,
      variants: cmd.variants,
      relatedQueries: related,
    };
  }

  if (bestConcept && bestConcept.score >= 16) {
    const c = bestConcept.item;
    return {
      matched: true,
      sourceKind: "concept",
      title: c.title[lang] ?? c.title.en,
      summary: c.summary[lang] ?? c.summary.en,
      syntax: c.syntax,
      tip: c.tip[lang] ?? c.tip.en,
      snippet: c.snippet,
      variants: [],
      relatedQueries: c.related.map((r) => ({ label: r, query: r })),
    };
  }

  // 3. Check built-in examples by title/description
  const low = trimmed.toLowerCase();
  const exampleMatch = DIWA_EXAMPLES.find(
    (ex) =>
      ex.title.toLowerCase().includes(low) ||
      ex.description.toLowerCase().includes(low) ||
      tokens.some((t) => t.length >= 4 && (ex.title.toLowerCase().includes(t) || ex.description.toLowerCase().includes(t)))
  );
  if (exampleMatch) {
    return {
      matched: true,
      sourceKind: "concept",
      title: exampleMatch.title,
      summary: exampleMatch.description,
      snippet: exampleMatch.code.split("\n").slice(0, 12).join("\n"),
      variants: [],
      relatedQueries: (GURO_QUICK_PROMPTS[lang] ?? GURO_QUICK_PROMPTS.en).slice(0, 3).map((q) => ({
        label: q.label,
        query: q.query,
      })),
    };
  }

  // 4. Honest offline fallback with helpful closest matches
  const fallbackRelated = (GURO_QUICK_PROMPTS[lang] ?? GURO_QUICK_PROMPTS.en).map((q) => ({
    label: q.label,
    query: q.query,
  }));

  const fallbackTitles: Record<AppLanguage, string> = {
    en: "Offline Diwa Tutor Notice",
    tl: "Offline Gabay ng Diwa",
    es: "Tutor Offline de Diwa",
    ja: "オフライン Diwa ガイド",
    id: "Tutor Offline Diwa",
  };
  const fallbackSummaries: Record<AppLanguage, string> = {
    en: `Guro Mode works 100% offline for Diwa commands, syntax, and debugging—I couldn't match "${trimmed}" directly. Try searching a Diwa keyword (like ipakita, kung, habang, pindutan, gumawa_canvas) or pick a topic below.`,
    tl: `100% offline ang Guro Mode para sa mga utos at syntax ng Diwa—walang eksaktong tugma para sa "${trimmed}". Subukang ilagay ang pangalan ng utos (hal. ipakita, kung, habang, pindutan, gumawa_canvas) o pumili ng paksa sa ibaba.`,
    es: `El Modo Tutor funciona 100% sin conexión para comandos y sintaxis de Diwa—no encontré una coincidencia exacta para "${trimmed}". Prueba buscar un comando o elegir un tema abajo.`,
    ja: `先生モードは Diwa の構文・コマンド・デバッグ専用の完全オフライン機能です。「${trimmed}」に直接一致する項目が見つかりませんでした。下のトピックまたはコマンド名（ipakita, kung, habang 等）をお試しください。`,
    id: `Mode Tutor bekerja 100% offline untuk perintah dan sintaks Diwa—tidak ditemukan kecocokan langsung untuk "${trimmed}". Coba ketik nama perintah atau pilih topik di bawah ini.`,
  };

  return {
    matched: false,
    sourceKind: "fallback",
    title: fallbackTitles[lang] ?? fallbackTitles.en,
    summary: fallbackSummaries[lang] ?? fallbackSummaries.en,
    snippet: null,
    variants: [],
    relatedQueries: fallbackRelated,
  };
}

function exprSummary(expr: Expr): string {
  switch (expr.kind) {
    case "Literal":
      return typeof expr.value === "string" ? `"${expr.value}"` : String(expr.value);
    case "Ident":
      return expr.name;
    case "Binary":
      return `${exprSummary(expr.left)} ${expr.op} ${exprSummary(expr.right)}`;
    case "Unary":
      return `${expr.op} ${exprSummary(expr.expr)}`;
    case "Call":
      return `${expr.callee}(...)`;
    case "ArrayLit":
      return `[${expr.elements.length} items]`;
    case "DictLit":
      return `{${expr.entries.length} keys}`;
    case "Index":
      return `${exprSummary(expr.target)}[...]`;
    case "Member":
      return `${exprSummary(expr.target)}.${expr.prop}`;
    case "NewStruct":
      return `${expr.structName}(...)`;
  }
}

function describeStatement(stmt: Stmt, lang: AppLanguage): string {
  const t = (en: string, tl: string, es: string, ja: string, id: string) =>
    lang === "tl" ? tl : lang === "es" ? es : lang === "ja" ? ja : lang === "id" ? id : en;

  switch (stmt.kind) {
    case "VarDecl":
      return t(
        `Creates variable "${stmt.name}" with value ${exprSummary(stmt.init)}.`,
        `Gumagawa ng baryabol na "${stmt.name}" na may halagang ${exprSummary(stmt.init)}.`,
        `Crea la variable "${stmt.name}" con valor ${exprSummary(stmt.init)}.`,
        `変数「${stmt.name}」に ${exprSummary(stmt.init)} を設定します。`,
        `Membuat variabel "${stmt.name}" dengan nilai ${exprSummary(stmt.init)}.`
      );
    case "Assign":
      return t(
        `Updates "${stmt.name}" to ${exprSummary(stmt.value)}.`,
        `Pinapalitan ang halaga ng "${stmt.name}" sa ${exprSummary(stmt.value)}.`,
        `Actualiza "${stmt.name}" a ${exprSummary(stmt.value)}.`,
        `変数「${stmt.name}」を ${exprSummary(stmt.value)} に更新します。`,
        `Memperbarui "${stmt.name}" menjadi ${exprSummary(stmt.value)}.`
      );
    case "If":
      return t(
        `Checks condition (${exprSummary(stmt.cond)}) and runs ${stmt.thenBlock.length} step(s) if true.`,
        `Sinusuri kung totoo ang (${exprSummary(stmt.cond)}) at pinapatakbo ang ${stmt.thenBlock.length} hakbang.`,
        `Evalúa la condición (${exprSummary(stmt.cond)}) y ejecuta ${stmt.thenBlock.length} paso(s) si es verdadera.`,
        `条件 (${exprSummary(stmt.cond)}) が真なら ${stmt.thenBlock.length} 行のブロックを実行します。`,
        `Memeriksa kondisi (${exprSummary(stmt.cond)}) lalu menjalankan ${stmt.thenBlock.length} langkah.`
      );
    case "Match":
      return t(
        `Matches ${exprSummary(stmt.expr)} against ${stmt.cases.length} case branch(es).`,
        `Inihahambing ang ${exprSummary(stmt.expr)} sa ${stmt.cases.length} kaso.`,
        `Compara ${exprSummary(stmt.expr)} con ${stmt.cases.length} caso(s).`,
        `${exprSummary(stmt.expr)} を ${stmt.cases.length} 個の分岐と照合します。`,
        `Mencocokkan ${exprSummary(stmt.expr)} dengan ${stmt.cases.length} cabang kasus.`
      );
    case "While":
      return t(
        `Repeats ${stmt.body.length} statement(s) while (${exprSummary(stmt.cond)}) stays true.`,
        `Inuulit ang ${stmt.body.length} utos habang totoo ang (${exprSummary(stmt.cond)}).`,
        `Repite ${stmt.body.length} instrucción(es) mientras (${exprSummary(stmt.cond)}) sea verdadero.`,
        `条件 (${exprSummary(stmt.cond)}) が真の間、${stmt.body.length} 行を繰り返します。`,
        `Mengulang ${stmt.body.length} perintah selama (${exprSummary(stmt.cond)}) bernilai benar.`
      );
    case "Repeat":
      return t(
        `Repeats ${stmt.body.length} statement(s) ${exprSummary(stmt.count)} time(s).`,
        `Inuulit ang ${stmt.body.length} utos nang ${exprSummary(stmt.count)} beses.`,
        `Repite ${stmt.body.length} instrucción(es) ${exprSummary(stmt.count)} veces.`,
        `${exprSummary(stmt.count)} 回だけ ${stmt.body.length} 行のブロックを繰り返します。`,
        `Mengulang ${stmt.body.length} perintah sebanyak ${exprSummary(stmt.count)} kali.`
      );
    case "ForEach":
      return t(
        `Loops variable "${stmt.varName}" over every element in ${exprSummary(stmt.iterable)}.`,
        `Dumaraan sa bawat item ("${stmt.varName}") sa loob ng ${exprSummary(stmt.iterable)}.`,
        `Recorre cada elemento ("${stmt.varName}") en ${exprSummary(stmt.iterable)}.`,
        `${exprSummary(stmt.iterable)} の各要素を "${stmt.varName}" に入れて繰り返します。`,
        `Melakukan iterasi "${stmt.varName}" untuk setiap elemen di ${exprSummary(stmt.iterable)}.`
      );
    case "ForRange":
      return t(
        `Counts "${stmt.varName}" from ${exprSummary(stmt.start)} to ${exprSummary(stmt.end)}.`,
        `Nagbibilang gamit ang "${stmt.varName}" mula ${exprSummary(stmt.start)} hanggang ${exprSummary(stmt.end)}.`,
        `Cuenta "${stmt.varName}" desde ${exprSummary(stmt.start)} hasta ${exprSummary(stmt.end)}.`,
        `"${stmt.varName}" を ${exprSummary(stmt.start)} から ${exprSummary(stmt.end)} までカウントします。`,
        `Menghitung "${stmt.varName}" dari ${exprSummary(stmt.start)} hingga ${exprSummary(stmt.end)}.`
      );
    case "FnDecl":
      return t(
        `Defines function "${stmt.fn.name}" (${stmt.fn.params.length} parameter(s)).`,
        `Nagdedeklara ng function na "${stmt.fn.name}" (${stmt.fn.params.length} parameter).`,
        `Define la función "${stmt.fn.name}" (${stmt.fn.params.length} parámetro(s)).`,
        `関数「${stmt.fn.name}」（引数 ${stmt.fn.params.length} 個）を定義します。`,
        `Mendefinisikan fungsi "${stmt.fn.name}" (${stmt.fn.params.length} parameter).`
      );
    case "Button":
      return t(
        `Renders interactive button ${exprSummary(stmt.label)} with a click handler.`,
        `Gumagawa ng napipindot na button ${exprSummary(stmt.label)}.`,
        `Crea un botón interactivo ${exprSummary(stmt.label)}.`,
        `クリック可能なボタン ${exprSummary(stmt.label)} を作成します。`,
        `Membuat tombol interaktif ${exprSummary(stmt.label)}.`
      );
    case "Return":
      return t(
        stmt.value ? `Returns ${exprSummary(stmt.value)} from the current function.` : "Exits the current function.",
        stmt.value ? `Nagbabalik ng ${exprSummary(stmt.value)} mula sa function.` : "Tinatapos ang kasalukuyang function.",
        stmt.value ? `Devuelve ${exprSummary(stmt.value)} de la función.` : "Sale de la función actual.",
        stmt.value ? `${exprSummary(stmt.value)} を呼び出し元に返します。` : "現在の関数から戻ります。",
        stmt.value ? `Mengembalikan ${exprSummary(stmt.value)} dari fungsi.` : "Keluar dari fungsi saat ini."
      );
    case "TryCatch":
      return t(
        "Safely runs a block and catches runtime errors in saluhin/catch.",
        "Ligtas na pinapatakbo ang bloke at sinasalo ang error sa saluhin.",
        "Ejecuta un bloque protegido y captura errores en catch/saluhin.",
        "エラーが起きても saluhin/catch で安全に受け止められるよう保護実行します。",
        "Menjalankan blok dengan aman dan menangkap error di catch/saluhin."
      );
    case "Macro":
      return t(
        `Creates dialect alias "${stmt.alias}" -> "${stmt.target}".`,
        `Nagtatakda ng sariling salitang "${stmt.alias}" -> "${stmt.target}".`,
        `Crea el alias de dialecto "${stmt.alias}" -> "${stmt.target}".`,
        `カスタム方言マクロ「${stmt.alias}」→「${stmt.target}」を定義します。`,
        `Membuat alias dialek "${stmt.alias}" -> "${stmt.target}".`
      );
    case "Import":
      return t(
        `Loads module "${stmt.path}" into this script.`,
        `Naglo-load ng file module na "${stmt.path}".`,
        `Importa el módulo "${stmt.path}".`,
        `外部モジュール「${stmt.path}」を読み込みます。`,
        `Memuat modul "${stmt.path}" ke skrip ini.`
      );
    case "ExprStmt":
      if (stmt.expr.kind === "Call" && stmt.expr.callee === "print") {
        const argTxt = stmt.expr.args[0] ? exprSummary(stmt.expr.args[0]) : "";
        return t(
          `Prints ${argTxt} to the output console.`,
          `Nagpapakita ng ${argTxt} sa output console.`,
          `Muestra ${argTxt} en la consola.`,
          `${argTxt} をコンソールに表示します。`,
          `Menampilkan ${argTxt} ke konsol keluaran.`
        );
      }
      return t(
        `Runs expression ${exprSummary(stmt.expr)}.`,
        `Pinapatakbo ang utos na ${exprSummary(stmt.expr)}.`,
        `Ejecuta ${exprSummary(stmt.expr)}.`,
        `式 ${exprSummary(stmt.expr)} を実行します。`,
        `Menjalankan ekspresi ${exprSummary(stmt.expr)}.`
      );
    default:
      return t(
        `Executes ${stmt.kind.toLowerCase()} statement.`,
        `Pinapatakbo ang utos na ${stmt.kind.toLowerCase()}.`,
        `Ejecuta la instrucción ${stmt.kind.toLowerCase()}.`,
        `${stmt.kind} 文を実行します。`,
        `Menjalankan pernyataan ${stmt.kind.toLowerCase()}.`
      );
  }
}

function explainCompileOrRuntimeDiagnostic(
  source: string,
  err: CompileError | null,
  runtimeError: DiwaRuntimeError | null,
  warning: CompileError | null,
  lang: AppLanguage
): GuroDiagnosticExplanation | null {
  const t = (en: string, tl: string, es: string, ja: string, id: string) =>
    lang === "tl" ? tl : lang === "es" ? es : lang === "ja" ? ja : lang === "id" ? id : en;

  if (runtimeError) {
    const lineText = source.split(/\r?\n/)[Math.max(0, runtimeError.line - 1)]?.trim() ?? "";
    let explanation = runtimeError.message;
    let fixTip = runtimeError.hint;
    if (runtimeError.kind === "division_by_zero" || runtimeError.kind === "modulo_by_zero") {
      explanation = t(
        `Your code tried to divide by 0 on line ${runtimeError.line} (${lineText}).`,
        `Nagtangka ang code na maghati sa 0 sa linya ${runtimeError.line} (${lineText}).`,
        `El código intentó dividir entre 0 en la línea ${runtimeError.line}.`,
        `${runtimeError.line} 行目でゼロ除算が発生しました（${lineText}）。`,
        `Kode mencoba membagi dengan nol pada baris ${runtimeError.line}.`
      );
      fixTip = t(
        "Check that the divisor variable is greater than 0 using `kung divisor != 0` before dividing.",
        "Magdagdag ng `kung hati != 0` bago mag-divide para hindi maghati sa zero.",
        "Comprueba `si divisor != 0` antes de dividir.",
        "割る前に `kung divisor != 0` で 0 でないことを確認してください。",
        "Periksa `jika pembagi != 0` sebelum membagi."
      );
    } else if (runtimeError.kind === "index_out_of_bounds") {
      explanation = t(
        `Index requested on line ${runtimeError.line} does not exist—remember Diwa lists start at index 0.`,
        `Lampas sa haba ng listahan ang index sa linya ${runtimeError.line}—tandaan na nagsisimula sa 0 ang bilang.`,
        `El índice en la línea ${runtimeError.line} está fuera de rango (empiezan en 0).`,
        `${runtimeError.line} 行目のインデックスが範囲外です（先頭は 0 番目）。`,
        `Indeks pada baris ${runtimeError.line} melebihi panjang daftar (dimulai dari 0).`
      );
      fixTip = t(
        "Check list length first with `bilang(list)` / `len(list)` before accessing an index.",
        "Gamitin muna ang `bilang(listahan)` upang masiguro na may sapat na laman.",
        "Verifica la longitud primero con `len(lista)`.",
        "アクセス前に `bilang(list)` / `len(list)` で長さを確認しましょう。",
        "Cek panjang daftar dengan `len(daftar)` sebelum mengakses indeks."
      );
    } else if (runtimeError.kind === "missing_key") {
      explanation = t(
        `A dictionary key accessed on line ${runtimeError.line} hasn't been set yet.`,
        `Hindi pa nakadeklarang susi sa talaan ang hinanap sa linya ${runtimeError.line}.`,
        `Falta la clave del diccionario consultada en la línea ${runtimeError.line}.`,
        `${runtimeError.line} 行目で参照した辞書のキーがまだ存在しません。`,
        `Kunci kamus yang diakses pada baris ${runtimeError.line} belum ada.`
      );
      fixTip = t(
        "Check first with `laman(dict, \"key\")` / `contains(dict, \"key\")` before reading it.",
        "Suriin muna gamit ang `laman(talaan, \"susi\")` bago basahin.",
        "Comprueba primero con `contains(dict, \"clave\")`.",
        "読み取る前に `laman(dict, \"key\")` で存在確認してください。",
        "Periksa terlebih dahulu dengan `contains(dict, \"kunci\")`."
      );
    }
    return {
      severity: "error",
      line: runtimeError.line,
      title: t(
        `Runtime error on line ${runtimeError.line}`,
        `Error habang tumatakbo sa linya ${runtimeError.line}`,
        `Error en tiempo de ejecución (línea ${runtimeError.line})`,
        `${runtimeError.line} 行目の実行時エラー`,
        `Kesalahan runtime di baris ${runtimeError.line}`
      ),
      explanation,
      fixTip,
    };
  }

  if (err) {
    const lines = source.split(/\r?\n/);
    const lineText = lines[Math.max(0, err.line - 1)] ?? "";
    const trimmed = lineText.trim();
    const sug = buildDiwaErrorSuggestion(err, source, lang);

    // Special beginner mistake: single '=' inside kung/if or habang/while condition
    const isCondAssign = /^(kung|if|kapag|habang|while|kung_hindi|elif|or else if)\b/.test(trimmed.toLowerCase()) &&
      /(?<![=!<>])=(?!=)/.test(trimmed);

    if (isCondAssign) {
      const fixedLine = trimmed.replace(/(?<![=!<>])=(?!=)/, "==");
      return {
        severity: "error",
        line: err.line,
        title: t(
          `Line ${err.line}: Used "=" instead of "==" in condition`,
          `Linya ${err.line}: Gumamit ng "=" sa halip na "==" sa kondisyon`,
          `Línea ${err.line}: Se usó "=" en lugar de "=="`,
          `${err.line} 行目: 条件式で「=」ではなく「==」が必要です`,
          `Baris ${err.line}: Memakai "=" alih-alih "==" pada kondisi`
        ),
        explanation: t(
          "In Diwa, single `=` assigns a variable, while double `==` checks if two things are equal inside `kung` / `if` / `habang`.",
          "Sa Diwa, ang iisang `=` ay para sa paglalagay ng halaga, habang ang dalawang `==` ang ginagamit sa paghahambing sa `kung` o `habang`.",
          "Un solo `=` asigna valores; usa `==` para comparar igualdad en condiciones.",
          "1つの `=` は代入、2つの `==` は等しいかどうかの比較に使います。",
          "Satu `=` untuk mengisi nilai, sedangkan `==` untuk membandingkan kesamaan."
        ),
        fixTip: t(
          `Change "=" to "==" on line ${err.line}.`,
          `Palitan ang "=" ng "==" sa linya ${err.line}.`,
          `Cambia "=" por "==" en la línea ${err.line}.`,
          `${err.line} 行目の "=" を "==" に変更してください。`,
          `Ubah "=" menjadi "==" di baris ${err.line}.`
        ),
        quickFix: {
          title: t("Replace = with ==", "Palitan ng ==", "Cambiar = a ==", "= を == に修正", "Ubah = ke =="),
          search: trimmed,
          replacement: fixedLine,
          line: err.line,
        },
      };
    }

    if (/indent|block|walang laman/i.test(err.message)) {
      return {
        severity: "error",
        line: err.line,
        title: t(
          `Line ${err.line}: Indentation / block structure issue`,
          `Linya ${err.line}: Problema sa indention o bloke`,
          `Línea ${err.line}: Problema de sangría o bloque`,
          `${err.line} 行目: インデント（字下げ）の問題`,
          `Baris ${err.line}: Masalah indentasi atau blok`
        ),
        explanation: t(
          "Diwa groups code blocks using 4 leading spaces instead of braces `{ }`. Lines inside `kung`, `habang`, `para_sa`, or `gawa` must be indented.",
          "Gumagamit ang Diwa ng 4 na espasyo (indent) sa halip na braces `{ }`. Kailangang naka-indent ang loob ng `kung`, `habang`, `para_sa`, o `gawa`.",
          "Diwa agrupa bloques usando sangría de 4 espacios en lugar de llaves `{ }`.",
          "Diwa では `{ }` ではなく 4 スペースのインデントでブロックを作ります。",
          "Diwa mengelompokkan blok memakai indentasi 4 spasi, bukan kurung kurawal."
        ),
        fixTip: sug?.suggestion ?? t(
          "Press Tab on the line under your kung/habang/gawa header to indent it cleanly by 4 spaces.",
          "Pindutin ang Tab sa linyang nasa ilalim ng kung/habang/gawa para mag-indent ng 4 na espasyo.",
          "Pulsa Tab en la línea debajo de la cabecera para sangrar 4 espacios.",
          "ブロック見出しの下の行で Tab キーを押して 4 スペース字下げしてください。",
          "Tekan Tab pada baris di bawah header blok untuk memberi indentasi 4 spasi."
        ),
      };
    }

    return {
      severity: "error",
      line: err.line,
      title: t(
        `Syntax / Compile issue on line ${err.line}`,
        `Mali sa syntax sa linya ${err.line}`,
        `Error de sintaxis en línea ${err.line}`,
        `${err.line} 行目の構文エラー`,
        `Kesalahan sintaks pada baris ${err.line}`
      ),
      explanation: err.message,
      fixTip:
        sug?.suggestion ??
        t(
          "Check spelling, quotes, parentheses, and indentation on this line.",
          "Suriin ang baybay ng utos, mga panipi, panaklong, at indention sa linyang ito.",
          "Revisa la ortografía, comillas, paréntesis y sangría en esta línea.",
          "この行のスペル・引用符・括弧・インデントを確認してください。",
          "Periksa ejaan perintah, tanda kutip, tanda kurung, dan indentasi baris ini."
        ),
      quickFix: sug?.quickFix,
    };
  }

  if (warning) {
    return {
      severity: "warning",
      line: warning.line,
      title: t(
        `Warning on line ${warning.line}`,
        `Paalala sa linya ${warning.line}`,
        `Advertencia en línea ${warning.line}`,
        `${warning.line} 行目の警告`,
        `Peringatan di baris ${warning.line}`
      ),
      explanation: warning.message,
      fixTip: t(
        "Assign the returned result back to your variable (for example: `player = pisika_galaw(player, ...)`).",
        "Ibalik ang resulta sa baryabol (halimbawa: `bayani = pisika_galaw(bayani, ...)`).",
        "Asigna el valor devuelto a tu variable (ej. `jugador = physics_step(jugador, ...)`).",
        "戻り値を変数に代入し直してください（例: `player = physics_step(player, ...)`）。",
        "Simpan kembali nilai kembalian ke variabel Anda (mis. `pemain = physics_step(pemain, ...)`)."
      ),
    };
  }

  return null;
}

export function explainEditorContext(
  source: string,
  compiled: CompileResult,
  runtimeError: DiwaRuntimeError | null,
  lang: AppLanguage = "en",
  focusLine: number | null = null
): GuroCodeAnalysis {
  const firstErr = compiled.errors[0] ?? null;
  const firstWarn = compiled.warnings?.[0] ?? null;
  const diagnostic = explainCompileOrRuntimeDiagnostic(
    source,
    firstErr,
    runtimeError,
    firstWarn,
    lang
  );

  const lines = source.split(/\r?\n/);
  const ast = compiled.ast;
  const walkthrough: GuroWalkthroughItem[] = [];

  if (ast) {
    const topItems: Stmt[] = [
      ...ast.globals,
      ...ast.functions.map((fn): Stmt => ({ kind: "FnDecl", fn, line: fn.line, file: fn.file })),
    ].sort((a, b) => (a.line || 0) - (b.line || 0));

    for (const stmt of topItems.slice(0, 18)) {
      const lineNum = stmt.line || 1;
      const code = (lines[lineNum - 1] ?? "").trim();
      walkthrough.push({
        line: lineNum,
        code: code || stmt.kind,
        explanation: describeStatement(stmt, lang),
        isFocused: focusLine !== null && lineNum === focusLine,
      });
    }
  }

  const varCount = ast ? ast.globals.filter((s) => s.kind === "VarDecl").length : 0;
  const fnCount = ast ? ast.functions.length : 0;
  const loopCount = ast
    ? ast.globals.filter(
        (s) =>
          s.kind === "While" ||
          s.kind === "ForEach" ||
          s.kind === "ForRange" ||
          s.kind === "Repeat"
      ).length
    : 0;

  const t = (en: string, tl: string, es: string, ja: string, id: string) =>
    lang === "tl" ? tl : lang === "es" ? es : lang === "ja" ? ja : lang === "id" ? id : en;

  const status: GuroCodeAnalysis["status"] =
    diagnostic?.severity === "error"
      ? "error"
      : diagnostic?.severity === "warning"
        ? "warning"
        : "ok";

  const headline =
    status === "error"
      ? diagnostic!.title
      : status === "warning"
        ? diagnostic!.title
        : t(
            "Your code compiled cleanly!",
            "Walang error ang code mo at handa nang patakbuhin!",
            "¡Tu código compiló sin errores!",
            "コードはエラーなしでコンパイルできました！",
            "Kode Anda berhasil dikompilasi tanpa error!"
          );

  const summary = t(
    `Detected ${compiled.detectedLanguages.join(" + ")} · ${varCount} variable(s), ${fnCount} function(s), ${loopCount} top-level loop(s).`,
    `Wika: ${compiled.detectedLanguages.join(" + ")} · ${varCount} baryabol, ${fnCount} function, ${loopCount} loop.`,
    `Idiomas: ${compiled.detectedLanguages.join(" + ")} · ${varCount} variable(s), ${fnCount} función(es), ${loopCount} bucle(s).`,
    `言語: ${compiled.detectedLanguages.join(" + ")} · 変数 ${varCount}、関数 ${fnCount}、ループ ${loopCount}。`,
    `Bahasa: ${compiled.detectedLanguages.join(" + ")} · ${varCount} variabel, ${fnCount} fungsi, ${loopCount} loop.`
  );

  return { status, headline, diagnostic, summary, walkthrough };
}

function collectAllStmts(stmts: Stmt[] | undefined | null): Stmt[] {
  if (!stmts || !Array.isArray(stmts)) return [];
  const out: Stmt[] = [];
  for (const s of stmts) {
    out.push(s);
    if (s.kind === "If") {
      out.push(...collectAllStmts(s.thenBlock));
      if (s.elseBlock) out.push(...collectAllStmts(s.elseBlock));
    } else if (
      s.kind === "While" ||
      s.kind === "Repeat" ||
      s.kind === "ForEach" ||
      s.kind === "ForRange" ||
      s.kind === "Button"
    ) {
      out.push(...collectAllStmts(s.body));
    } else if (s.kind === "FnDecl") {
      out.push(...collectAllStmts(s.fn.body));
    } else if (s.kind === "TryCatch") {
      out.push(...collectAllStmts(s.tryBlock));
      out.push(...collectAllStmts(s.catchBlock));
    } else if (s.kind === "Match") {
      for (const c of s.cases) {
        out.push(...collectAllStmts(c.body));
      }
      out.push(...collectAllStmts(s.defaultBlock));
    }
  }
  return out;
}

function hasExprCall(stmts: Stmt[], calleeName: string): boolean {
  const visitExpr = (e: Expr): boolean => {
    if (e.kind === "Call") {
      if (e.callee === calleeName) return true;
      return e.args.some(visitExpr);
    }
    if (e.kind === "Binary") return visitExpr(e.left) || visitExpr(e.right);
    if (e.kind === "Unary") return visitExpr(e.expr);
    if (e.kind === "ArrayLit") return e.elements.some(visitExpr);
    if (e.kind === "DictLit") return e.entries.some((en) => visitExpr(en.value));
    if (e.kind === "Index") return visitExpr(e.target) || visitExpr(e.index);
    if (e.kind === "Member") return visitExpr(e.target);
    return false;
  };
  for (const s of collectAllStmts(stmts)) {
    if (s.kind === "ExprStmt" && visitExpr(s.expr)) return true;
    if (s.kind === "VarDecl" && visitExpr(s.init)) return true;
    if (s.kind === "Assign" && visitExpr(s.value)) return true;
    if (s.kind === "Return" && s.value && visitExpr(s.value)) return true;
  }
  return false;
}

export const GURO_LESSONS: GuroLesson[] = [
  {
    id: "basics-vars",
    title: {
      en: "01. Variables & Output",
      tl: "01. Baryabol at Pag-print",
      es: "01. Variables y Salida",
      ja: "01. 変数と出力",
      id: "01. Variabel dan Output",
    },
    subtitle: {
      en: "Store data and display messages with interpolation.",
      tl: "Magtago ng datos at magpakita ng mensahe.",
      es: "Guarda datos y muestra mensajes.",
      ja: "データを保存し、メッセージを表示します。",
      id: "Simpan data dan tampilkan pesan.",
    },
    steps: [
      {
        id: "vars-1",
        title: {
          en: "Declare a variable and print it",
          tl: "Gumawa ng baryabol at ipakita ito",
          es: "Declara una variable y muéstrala",
          ja: "変数を宣言して表示する",
          id: "Buat variabel lalu tampilkan",
        },
        goal: {
          en: "Create at least 1 variable and print any message using ipakita / print.",
          tl: "Gumawa ng kahit 1 baryabol at mag-print gamit ang ipakita.",
          es: "Crea al menos 1 variable y muestra un mensaje.",
          ja: "変数を1つ以上作り、ipakita / print で出力してください。",
          id: "Buat minimal 1 variabel dan tampilkan pesan dengan print / ipakita.",
        },
        hint: {
          en: 'Example: baryabol pangalan = "Maya" followed by ipakita "Kumusta {pangalan}"',
          tl: 'Halimbawa: baryabol pangalan = "Maya" tapos ipakita "Kumusta {pangalan}"',
          es: 'Ejemplo: variable nombre = "Maya" y luego mostrar "Hola {nombre}"',
          ja: '例: hensu namae = "Maya" の後に hyouji "こんにちは {namae}"',
          id: 'Contoh: var nama = "Maya" lalu tampil "Halo {nama}"',
        },
        exampleCode: 'baryabol pangalan = "Maya"\nipakita "Kumusta, {pangalan}!"',
        check: (_src, compiled, logs, runtimeErr, lang) => {
          const all = compiled.ast ? collectAllStmts(compiled.ast.globals) : [];
          const hasVar = all.some((s) => s.kind === "VarDecl" || s.kind === "Assign");
          const hasPrint = hasExprCall(all, "print") && logs.length > 0 && !runtimeErr;
          if (hasVar && hasPrint) {
            return {
              passed: true,
              feedback: lang === "tl" ? "Tama! Nakagawa ka ng baryabol at naipakita ang output." : "Great! You created a variable and printed output.",
            };
          }
          if (!hasVar) {
            return {
              passed: false,
              feedback: lang === "tl" ? "Magdagdag muna ng variable (hal. baryabol x = 10)." : "Add at least one variable assignment (e.g. var x = 10).",
            };
          }
          return {
            passed: false,
            feedback: lang === "tl" ? "Gumamit ng ipakita upang ilabas ang mensahe sa console." : "Use ipakita / print to display your message.",
          };
        },
      },
      {
        id: "vars-2",
        title: {
          en: "Combine two variables with math",
          tl: "Pagsamahin ang dalawang baryabol sa matematika",
          es: "Combina dos variables con aritmética",
          ja: "2つの変数を使って計算する",
          id: "Gabungkan dua variabel dengan matematika",
        },
        goal: {
          en: "Create at least 2 variables, combine them with +, -, *, or /, and print the result.",
          tl: "Gumawa ng kahit 2 baryabol, gumamit ng +, -, *, o /, at ipakita ang sagot.",
          es: "Crea al menos 2 variables, opéralas e imprime el resultado.",
          ja: "変数を2つ以上作り、計算した結果を出力してください。",
          id: "Buat minimal 2 variabel, hitung nilainya, lalu cetak hasilnya.",
        },
        hint: {
          en: 'Example: let a = 7, let b = 8, then print "Sum: {a + b}"',
          tl: 'Halimbawa: baryabol a = 7, baryabol b = 8, tapos ipakita "Kabuuan: {a + b}"',
          es: 'Ejemplo: var a = 7, var b = 8, luego mostrar "Suma: {a + b}"',
          ja: '例: hensu a = 7, hensu b = 8 のあと hyouji "合計: {a + b}"',
          id: 'Contoh: var a = 7, var b = 8, lalu tampil "Jumlah: {a + b}"',
        },
        exampleCode: 'baryabol a = 7\nbaryabol b = 8\nipakita "Kabuuan: {a + b}"',
        check: (_src, compiled, logs, runtimeErr, lang) => {
          const all = compiled.ast ? collectAllStmts(compiled.ast.globals) : [];
          const varCount = all.filter((s) => s.kind === "VarDecl").length;
          if (varCount >= 2 && logs.length > 0 && !runtimeErr) {
            return {
              passed: true,
              feedback: lang === "tl" ? "Magaling! Gumana ang dalawang baryabol at ang pagkalkula." : "Awesome! Multiple variables and output passed.",
            };
          }
          return {
            passed: false,
            feedback: lang === "tl" ? "Gumawa ng kahit 2 baryabol at ipakita ang resulta sa console." : "Create at least 2 variables and print the computed result.",
          };
        },
      },
    ],
  },
  {
    id: "control-flow",
    title: {
      en: "02. Conditions & Loops",
      tl: "02. Kondisyon at Mga Loop",
      es: "02. Condiciones y Bucles",
      ja: "02. 条件分岐とループ",
      id: "02. Kondisi dan Perulangan",
    },
    subtitle: {
      en: "Make decisions with kung/if and repeat with habang/para_sa.",
      tl: "Magdesisyon gamit ang kung at mag-ulit gamit ang habang/para_sa.",
      es: "Toma decisiones con si/kung y repite con bucles.",
      ja: "条件分岐（kung/if）とループ（habang/para_sa）を使います。",
      id: "Buat keputusan dengan jika dan ulangi dengan loop.",
    },
    steps: [
      {
        id: "flow-1",
        title: {
          en: "Make a decision with kung / if",
          tl: "Gumawa ng desisyon gamit ang kung",
          es: "Toma una decisión con si / kung",
          ja: "kung / if で条件分岐を書く",
          id: "Buat keputusan dengan jika / kung",
        },
        goal: {
          en: "Write a kung / if condition (with 4-space indentation) and print an outcome.",
          tl: "Gumawa ng kondisyon gamit ang kung (may 4 na espasyong indent) at mag-print ng resulta.",
          es: "Escribe una condición si/kung (con 4 espacios) e imprime el resultado.",
          ja: "4スペースのインデントで kung / if 条件分岐を書き、結果を出力してください。",
          id: "Tulis kondisi jika/kung dengan indentasi 4 spasi dan cetak hasilnya.",
        },
        hint: {
          en: "Use == to compare values inside kung/if, and indent the body by 4 spaces.",
          tl: "Gamitin ang == sa paghahambing sa loob ng kung, at i-indent ng 4 na espasyo.",
          es: "Usa == para comparar igualdad y sangría de 4 espacios.",
          ja: "比較には == を使い、ブロック内は 4 スペース字下げします。",
          id: "Gunakan == untuk membandingkan nilai dan indentasi 4 spasi.",
        },
        exampleCode: 'baryabol edad = 20\nkung edad >= 18\n    ipakita "Puwede nang bumoto!"\nkung_hindi\n    ipakita "Maghintay pa ng kaunti."',
        check: (_src, compiled, logs, runtimeErr, lang) => {
          const all = compiled.ast ? collectAllStmts(compiled.ast.globals) : [];
          const hasIf = all.some((s) => s.kind === "If");
          if (hasIf && logs.length > 0 && !runtimeErr) {
            return {
              passed: true,
              feedback: lang === "tl" ? "Tama ang kondisyon at indention ng iyong kung block!" : "Great! Your conditional branch ran cleanly.",
            };
          }
          return {
            passed: false,
            feedback: lang === "tl" ? "Magdagdag ng kung / if block at ipakita ang mensahe." : "Add a kung / if block that prints output.",
          };
        },
      },
      {
        id: "flow-2",
        title: {
          en: "Write a loop and a condition together",
          tl: "Pagsamahin ang loop at kondisyon (kung)",
          es: "Combina un bucle y una condición",
          ja: "ループと条件分岐を組み合わせる",
          id: "Gabungkan loop dan kondisi",
        },
        goal: {
          en: "Write a loop (habang, ulitin, or para_sa) that contains a kung / if check and prints output.",
          tl: "Gumawa ng loop (habang, ulitin, o para_sa) na may kung sa loob at nagpi-print.",
          es: "Escribe un bucle que incluya una condición si/if e imprima algo.",
          ja: "ループ（habang / ulitin / para_sa）の中に kung / if を入れて出力してください。",
          id: "Tulis loop berisi pengecekan jika/if yang mencetak keluaran.",
        },
        hint: {
          en: "Remember 4 spaces of indentation inside both the loop and the kung block!",
          tl: "Tandaan ang 4 na espasyo ng indention sa loob ng loop at ng kung!",
          es: "¡Recuerda usar 4 espacios de sangría dentro del bucle y la condición!",
          ja: "ループと kung の両方で 4 スペースのインデントを忘れないでください！",
          id: "Ingat untuk memberi indentasi 4 spasi di dalam loop dan kondisi!",
        },
        exampleCode: 'para_sa n sa range(1, 5)\n    kung n % 2 == 0\n        ipakita "{n} ay pares"',
        check: (_src, compiled, logs, runtimeErr, lang) => {
          const all = compiled.ast ? collectAllStmts(compiled.ast.globals) : [];
          const hasLoop = all.some(
            (s) =>
              s.kind === "While" ||
              s.kind === "ForEach" ||
              s.kind === "ForRange" ||
              s.kind === "Repeat"
          );
          const hasIf = all.some((s) => s.kind === "If");
          if (hasLoop && hasIf && logs.length > 0 && !runtimeErr) {
            return {
              passed: true,
              feedback: lang === "tl" ? "Napakahusay! Gumana ang loop at kung nang sabay." : "Well done! Your loop and conditional both executed cleanly.",
            };
          }
          if (!hasLoop) {
            return {
              passed: false,
              feedback: lang === "tl" ? "Wala pang loop—subukan ang habang, ulitin, o para_sa." : "Add a loop using habang/while, ulitin/repeat, or para_sa/for.",
            };
          }
          if (!hasIf) {
            return {
              passed: false,
              feedback: lang === "tl" ? "Magdagdag ng kung / if sa loob ng iyong loop." : "Add a kung / if condition inside your loop.",
            };
          }
          return {
            passed: false,
            feedback: lang === "tl" ? "Siguraduhing may napiprint na output mula sa loop." : "Make sure your loop prints at least one line of output.",
          };
        },
      },
    ],
  },
  {
    id: "functions-canvas",
    title: {
      en: "03. Functions & 2D Canvas",
      tl: "03. Mga Function at Canvas 2D",
      es: "03. Funciones y Lienzo 2D",
      ja: "03. 関数と 2D キャンバス",
      id: "03. Fungsi dan Kanvas 2D",
    },
    subtitle: {
      en: "Organize reusable code with gawa and draw graphics offline.",
      tl: "Ayusin ang code gamit ang gawa at gumuhit sa Canvas 2D.",
      es: "Organiza código con funciones y dibuja gráficos 2D.",
      ja: "関数で処理をまとめ、2Dキャンバスに図形を描画します。",
      id: "Susun kode dengan fungsi dan gambar grafik 2D.",
    },
    steps: [
      {
        id: "fn-1",
        title: {
          en: "Define a function with ibalik & draw on canvas",
          tl: "Gumawa ng gawa na may ibalik at Canvas 2D",
          es: "Define una función con retorno y un lienzo",
          ja: "戻り値のある関数を作りキャンバスに描画する",
          id: "Buat fungsi dengan nilai kembali dan kanvas 2D",
        },
        goal: {
          en: "Define a function (`gawa`/`fn`) with `ibalik`/`return` and create a 2D canvas with at least one shape.",
          tl: "Gumawa ng `gawa` function na may `ibalik` at magbukas ng `gumawa_canvas` na may guhit.",
          es: "Define una función con return y crea un lienzo con al menos una figura.",
          ja: "`gawa`/`fn`（`ibalik`/`return` 付き）を定義し、`gumawa_canvas` に図形を描画してください。",
          id: "Definisikan fungsi dengan `return` dan buat kanvas 2D dengan minimal satu bentuk.",
        },
        hint: {
          en: "Use `gumawa_canvas 320, 180` and `iguhit_bilog` or `iguhit_kahon`.",
          tl: "Gamitin ang `gumawa_canvas 320, 180` at `iguhit_bilog` o `iguhit_kahon`.",
          es: "Usa `canvas_create 320, 180` y `draw_circle` o `draw_rect`.",
          ja: "`gumawa_canvas 320, 180` と `iguhit_bilog`（または `iguhit_kahon`）を使います。",
          id: "Gunakan `canvas_create 320, 180` dan `draw_circle` atau `draw_rect`.",
        },
        exampleCode: 'gawa doble x\n    ibalik x * 2\n\nbaryabol r = doble(20)\ngumawa_canvas 320, 180, "#0f172a"\niguhit_bilog 160, 90, r, "#38bdf8", tama',
        check: (_src, compiled, _logs, runtimeErr, lang) => {
          const allStmts = compiled.ast ? [
            ...compiled.ast.globals,
            ...compiled.ast.functions.flatMap((f) => f.body),
          ] : [];
          const hasFn = (compiled.ast?.functions.length ?? 0) > 0;
          const hasRet = collectAllStmts(allStmts).some((s) => s.kind === "Return");
          const hasCanvas = hasExprCall(allStmts, "canvas_create");
          const hasShape =
            hasExprCall(allStmts, "draw_rect") ||
            hasExprCall(allStmts, "draw_circle") ||
            hasExprCall(allStmts, "draw_line") ||
            hasExprCall(allStmts, "draw_sprite");

          if (hasFn && hasRet && hasCanvas && hasShape && !runtimeErr) {
            return {
              passed: true,
              feedback: lang === "tl" ? "Astig! Handa ka na sa sariling 2D app at laro sa Diwa." : "Awesome! Your function and 2D canvas drawing both passed.",
            };
          }
          if (!hasFn || !hasRet) {
            return {
              passed: false,
              feedback: lang === "tl" ? "Magdagdag ng gawa function na gumagamit ng ibalik." : "Define a function with gawa/fn that returns a value with ibalik/return.",
            };
          }
          if (!hasCanvas || !hasShape) {
            return {
              passed: false,
              feedback: lang === "tl" ? "Magdagdag ng gumawa_canvas at iguhit_kahon o iguhit_bilog." : "Add canvas_create/gumawa_canvas and draw at least one shape.",
            };
          }
          return {
            passed: false,
            feedback: lang === "tl" ? "Ayusin muna ang runtime error sa code." : "Fix the runtime error before completing this step.",
          };
        },
      },
    ],
  },
];

export function checkGuroLessonStep(
  lessonId: string,
  stepIndex: number,
  source: string,
  lang: AppLanguage = "en"
): { passed: boolean; feedback: string } {
  const lesson = GURO_LESSONS.find((l) => l.id === lessonId);
  const step = lesson?.steps[stepIndex];
  if (!lesson || !step) {
    return { passed: false, feedback: "Lesson step not found." };
  }
  const compiled = compileDiwa(source);
  if (!compiled.success || !compiled.bytecode) {
    const first = compiled.errors[0];
    const msg = first ? `Line ${first.line}: ${first.message}` : "Compilation failed.";
    return { passed: false, feedback: msg };
  }
  const run = runConsoleProgram(compiled.bytecode, ["DiwaUser", "10"]);
  return step.check(source, compiled, run.logs, run.error?.message ?? null, lang);
}
