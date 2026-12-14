import type { AppLanguage } from "../settings/preferences";

export interface GuideChapter {
  title: string;
  body: string;
  snippet: string | null;
  actionLabel: string | null;
}

export interface GuideShortcut {
  keys: string;
  desc: string;
}

export interface GuideBundle {
  selectorLabel: string;
  selectorHint: string;
  shortcutsTitle: string;
  chapters: GuideChapter[];
  shortcuts: GuideShortcut[];
}

export const GUIDE_CONTENT_BY_LANG: Record<AppLanguage, GuideBundle> = {
  en: {
    selectorLabel: "Explanation Language",
    selectorHint: "Applies to Guide & Help only",
    shortcutsTitle: "Editor Keyboard Shortcuts",
    chapters: [
      {
        title: "01. Write & Run Polyglot Code",
        body: "Diwa lets you write clean, indentation-based code in Tagalog, Cebuano, English, Español, 日本語, Français, Deutsch, or Bahasa—even mixing languages in the same file. Click Compile & Run in the top bar or press Ctrl+Enter (Cmd+Enter on Mac) inside the editor.",
        snippet: 'baryabol teksto pangalan = "Diwa"\nipakita "Kumusta, {pangalan}!"',
        actionLabel: "Try Greeting Example",
      },
      {
        title: "02. Interactive Console Prompts",
        body: "Use magtanong (or input / preguntar / kiku) to ask the user for input at runtime. The Console Terminal pauses cleanly and reveals an input prompt bar where you can submit answers.",
        snippet: 'pangalan = magtanong "Ano ang pangalan mo? "\nipakita "Maligayang pagdating, {pangalan}!"',
        actionLabel: "Insert Prompt Snippet",
      },
      {
        title: "03. Custom Dialect Macros",
        body: "Want to teach Diwa your own regional words or personal shorthand? Declare a macro with salita (or alias / pulong / sao) at the top of your script to map any custom word to a built-in keyword or command.",
        snippet: 'salita sabihin = ipakita\nsalita bayat = habang\n\ngold = 3\nbayat gold > 0\n    sabihin "Ginto: {gold}"\n    gold -= 1',
        actionLabel: "Insert Macro Example",
      },
      {
        title: "04. Machine IR, Inspector & Export",
        body: "When you want to inspect the compiler's internal stages (Tokens, AST, SSA IR, LLVM IR, x86-64, ARM64, or WebAssembly), open Settings → Machine IR. You can also toggle the live Workspace Inspector or import/export .diwa files from the Workspace toolbar.",
        snippet: null,
        actionLabel: null,
      },
      {
        title: "05. Canvas 2D, Physics, Music & Charts",
        body: "Build interactive offline 2D games, data charts, and retro chiptunes directly in Diwa using gumawa_canvas / canvas_create, iguhit_kahon, iguhit_bilog, pisika_galaw, banggaan_kahon, buhayin / animate_loop, musika / play_music, tsart / draw_chart, and paalala / notify.",
        snippet: 'gumawa_canvas 320, 180, "#0f172a"\niguhit_kahon 24, 40, 64, 40, "#38bdf8", tama\niguhit_bilog 210, 80, 26, "#f59e0b", tama\niguhit_teksto "Diwa 2D!", 24, 150, "#f8fafc", 16\ntsart "bar", ["HP", "MP", "ATK"], [90, 65, 80], "Stats", "#22c55e"',
        actionLabel: "Try Canvas & Chart",
      },
    ],
    shortcuts: [
      { keys: "Ctrl + Enter / Cmd + Enter", desc: "Compile and run the active script in the Console Terminal" },
      { keys: "Ctrl + Z / Cmd + Z", desc: "Undo the previous editor change and restore cursor position" },
      { keys: "Ctrl + Y / Ctrl + Shift + Z", desc: "Redo the previously undone editor change" },
      { keys: "Tab / Shift + Tab", desc: "Indent or unindent the current line or selected block by 4 spaces" },
      { keys: "Enter (after kung / gawin / habang)", desc: "Automatically indents the next line by 4 spaces" },
      { keys: "Enter (after ibalik / return / pass)", desc: "Automatically dedents back out of the current block" },
      { keys: "Backspace (on leading spaces)", desc: "Unindents cleanly to the previous 4-space tab stop" },
      { keys: "Escape", desc: "Dismiss autocomplete suggestions or close Settings" },
    ],
  },
  tl: {
    selectorLabel: "Wika ng Paliwanag",
    selectorHint: "Para lamang sa Gabay at Tulong",
    shortcutsTitle: "Mga Shortcut sa Keyboard ng Editor",
    chapters: [
      {
        title: "01. Sumulat at Magpatakbo ng Polyglot Code",
        body: "Pinapayagan ka ng Diwa na sumulat ng malinis at walang-brace na code sa Tagalog, Cebuano, English, Español, 日本語, Français, Deutsch, o Bahasa—kahit magkahalo sa iisang file. Pindutin ang Compile & Run o Ctrl+Enter (Cmd+Enter sa Mac) sa loob ng editor.",
        snippet: 'baryabol teksto pangalan = "Diwa"\nipakita "Kumusta, {pangalan}!"',
        actionLabel: "Subukan ang Halimbawa",
      },
      {
        title: "02. Interactive na Tanong sa Console",
        body: "Gamitin ang magtanong (o input / preguntar / kiku) upang humingi ng sagot mula sa user habang tumatakbo ang script. Hihinto ang Console Terminal at magpapakita ng kahon para sa iyong sagot.",
        snippet: 'pangalan = magtanong "Ano ang pangalan mo? "\nipakita "Maligayang pagdating, {pangalan}!"',
        actionLabel: "Ilagay ang Prompt Snippet",
      },
      {
        title: "03. Sariling Salita at Rehiyonal na Macro",
        body: "Gusto mong turuan ang Diwa ng sariling salita o rehiyonal na kataga? Gumamit ng salita (o alias / pulong / sao) sa itaas ng script upang itali ang kahit anong salita sa isang utos ng Diwa.",
        snippet: 'salita sabihin = ipakita\nsalita bayat = habang\n\ngold = 3\nbayat gold > 0\n    sabihin "Ginto: {gold}"\n    gold -= 1',
        actionLabel: "Ilagay ang Macro Example",
      },
      {
        title: "04. Machine IR, Inspektor at Pag-save ng File",
        body: "Kung nais mong tingnan ang mga yugto ng compiler (Tokens, AST, SSA IR, LLVM IR, x86-64, ARM64, o WebAssembly), buksan ang Mga Setting → Machine IR. Maaari ka ring mag-import o mag-export ng .diwa file mula sa Workspace toolbar.",
        snippet: null,
        actionLabel: null,
      },
      {
        title: "05. Canvas 2D, Pisika, Musika at Tsart",
        body: "Gumawa ng offline na 2D laro, tsart ng datos, at retro background music gamit ang gumawa_canvas, iguhit_kahon, iguhit_bilog, pisika_galaw, banggaan_kahon, buhayin, musika, tsart, at paalala.",
        snippet: 'gumawa_canvas 320, 180, "#0f172a"\niguhit_kahon 24, 40, 64, 40, "#38bdf8", tama\niguhit_bilog 210, 80, 26, "#f59e0b", tama\niguhit_teksto "Diwa 2D!", 24, 150, "#f8fafc", 16\ntsart "bar", ["HP", "MP", "ATK"], [90, 65, 80], "Estadistika", "#22c55e"',
        actionLabel: "Subukan ang Canvas at Tsart",
      },
    ],
    shortcuts: [
      { keys: "Ctrl + Enter / Cmd + Enter", desc: "I-compile at patakbuhin ang kasalukuyang script sa Console" },
      { keys: "Ctrl + Z / Cmd + Z", desc: "Ibalik sa nakaraang pagbabago sa editor pati ang posisyon ng cursor" },
      { keys: "Ctrl + Y / Ctrl + Shift + Z", desc: "Ulitin ang binawing pagbabago sa editor" },
      { keys: "Tab / Shift + Tab", desc: "Magdagdag o magbawas ng 4 na espasyong indention sa napiling linya" },
      { keys: "Enter (pagkatapos ng kung / gawin / habang)", desc: "Kusang nag-i-indent ng 4 na espasyo sa kasunod na linya" },
      { keys: "Enter (pagkatapos ng ibalik / return / pass)", desc: "Kusang bumabalik palabas sa kasalukuyang bloke" },
      { keys: "Backspace (sa mga unang espasyo)", desc: "Malinis na nagbabawas ng indention pabalik sa naunang 4-space stop" },
      { keys: "Escape", desc: "Isara ang listahan ng suhestiyon o ang Mga Setting" },
    ],
  },
  es: {
    selectorLabel: "Idioma de Explicación",
    selectorHint: "Se aplica solo a Guía y Ayuda",
    shortcutsTitle: "Atajos de Teclado del Editor",
    chapters: [
      {
        title: "01. Escribir y Ejecutar Código Políglota",
        body: "Diwa te permite escribir código limpio por indentación en Tagalog, Cebuano, English, Español, 日本語, Français, Deutsch o Bahasa, incluso mezclando idiomas en un mismo archivo. Pulsa Compilar y Ejecutar o Ctrl+Enter (Cmd+Enter en Mac).",
        snippet: 'variable texto nombre = "Diwa"\nmostrar "¡Hola, {nombre}!"',
        actionLabel: "Probar Ejemplo",
      },
      {
        title: "02. Entrada Interactiva en Consola",
        body: "Usa preguntar (o magtanong / input / kiku) para solicitar datos al usuario en tiempo de ejecución. La terminal se detiene de forma limpia y muestra un campo para enviar respuestas.",
        snippet: 'nombre = preguntar "¿Cómo te llamas? "\nmostrar "¡Bienvenido, {nombre}!"',
        actionLabel: "Insertar Ejemplo de Entrada",
      },
      {
        title: "03. Macros de Dialecto Personalizadas",
        body: "¿Quieres enseñar a Diwa tus propias palabras o modismos regionales? Declara una macro con alias (o salita / pulong / sao) al inicio del script para mapear cualquier palabra a un comando.",
        snippet: 'alias decir = mostrar\nalias mientras_que = mientras\n\noro = 3\nmientras_que oro > 0\n    decir "Oro: {oro}"\n    oro -= 1',
        actionLabel: "Insertar Ejemplo de Macro",
      },
      {
        title: "04. Machine IR, Inspector y Archivos .diwa",
        body: "Para revisar las etapas internas del compilador (Tokens, AST, SSA IR, LLVM IR, x86-64, ARM64 o WebAssembly), abre Ajustes → Machine IR. También puedes importar o exportar archivos .diwa desde la barra superior.",
        snippet: null,
        actionLabel: null,
      },
      {
        title: "05. Lienzo 2D, Física, Música y Gráficos",
        body: "Crea juegos 2D sin conexión, gráficos SVG y música chiptune en Diwa con crear_lienzo / canvas_create, dibujar_rectangulo, dibujar_circulo, paso_fisica, colision_rect, animar, musica, grafico y notificar.",
        snippet: 'crear_lienzo 320, 180, "#0f172a"\ndibujar_rectangulo 24, 40, 64, 40, "#38bdf8", verdadero\ndibujar_circulo 210, 80, 26, "#f59e0b", verdadero\ndibujar_texto "Diwa 2D!", 24, 150, "#f8fafc", 16\ngrafico "bar", ["HP", "MP", "ATK"], [90, 65, 80], "Estado", "#22c55e"',
        actionLabel: "Probar Lienzo y Gráfico",
      },
    ],
    shortcuts: [
      { keys: "Ctrl + Enter / Cmd + Enter", desc: "Compilar y ejecutar el script actual en la Consola" },
      { keys: "Ctrl + Z / Cmd + Z", desc: "Deshacer el último cambio en el editor y restaurar el cursor" },
      { keys: "Ctrl + Y / Ctrl + Shift + Z", desc: "Rehacer el cambio deshecho en el editor" },
      { keys: "Tab / Shift + Tab", desc: "Indentar o desindentar 4 espacios la línea o bloque seleccionado" },
      { keys: "Enter (tras si / funcion / mientras)", desc: "Indenta automáticamente la siguiente línea 4 espacios" },
      { keys: "Enter (tras retornar / return / pass)", desc: "Reduce automáticamente un nivel de indentación al salir del bloque" },
      { keys: "Backspace (en espacios iniciales)", desc: "Desindenta limpiamente hasta la marca anterior de 4 espacios" },
      { keys: "Escape", desc: "Cerrar sugerencias de autocompletado o la ventana de Ajustes" },
    ],
  },
  ja: {
    selectorLabel: "解説の言語",
    selectorHint: "ガイドとヘルプのみに適用されます",
    shortcutsTitle: "エディタのキーボードショートカット",
    chapters: [
      {
        title: "01. ポリグロットコードを書いて実行する",
        body: "Diwa では、タガログ語・英語・スペイン語・日本語・フランス語・ドイツ語・インドネシア語などで括弧なしのインデント構文を書け、1つのファイル内で混在させることもできます。実行ボタンまたは Ctrl+Enter（Mac は Cmd+Enter）で即座に実行できます。",
        snippet: 'hensu namae = "Diwa"\nhyouji "こんにちは、" + namae + "!"',
        actionLabel: "挨拶サンプルを挿入",
      },
      {
        title: "02. コンソールでの対話入力",
        body: "kiku（または magtanong / input / preguntar）を使うと、実行中にユーザーからの入力を受け取れます。コンソールが一時停止し、回答用の入力欄が表示されます。",
        snippet: 'namae = kiku "お名前は？ "\nhyouji "ようこそ、" + namae + "さん!"',
        actionLabel: "対話入力サンプルを挿入",
      },
      {
        title: "03. カスタム方言マクロ",
        body: "独自のキーワードや略語を Diwa に追加したい場合は、スクリプトの先頭で alias（または salita / pulong / sao）を使い、任意の単語を既存のキーワードや組み込み関数に割り当てられます。",
        snippet: 'alias kaku = hyouji\nalias loop = aida\n\ngold = 3\nloop gold > 0\n    kaku "Gold: " + gold\n    gold -= 1',
        actionLabel: "マクロ例を挿入",
      },
      {
        title: "04. マシン IR・インスペクター・.diwa 入出力",
        body: "トークン・AST・SSA IR・LLVM IR・x86-64・ARM64・WebAssembly の生成結果を確認するには、設定 → マシン IR を開きます。ワークスペースのツールバーから .diwa ファイルの読み込み・書き出しも行えます。",
        snippet: null,
        actionLabel: null,
      },
      {
        title: "05. 2D キャンバス・物理・音楽・グラフ",
        body: "kyanbasu_tsukuru、shikaku_egaku、en_egaku、butsuri_susumu、shikaku_ataru、anime_kaishi、ongaku、gurafu、tsuchi を使って、オフラインの 2D ゲームや SVG グラフ、チップチューン音楽を作れます。",
        snippet: 'kyanbasu_tsukuru 320, 180, "#0f172a"\nshikaku_egaku 24, 40, 64, 40, "#38bdf8", true\nen_egaku 210, 80, 26, "#f59e0b", true\nmoji_egaku "Diwa 2D!", 24, 150, "#f8fafc", 16\ngurafu "bar", ["HP", "MP", "ATK"], [90, 65, 80], "Stats", "#22c55e"',
        actionLabel: "キャンバスとグラフを試す",
      },
    ],
    shortcuts: [
      { keys: "Ctrl + Enter / Cmd + Enter", desc: "現在のスクリプトをコンパイルしてコンソールで実行" },
      { keys: "Ctrl + Z / Cmd + Z", desc: "直前の編集を元に戻してカーソル位置を復元" },
      { keys: "Ctrl + Y / Ctrl + Shift + Z", desc: "元に戻した編集をやり直す" },
      { keys: "Tab / Shift + Tab", desc: "現在行または選択ブロックを 4 スペース単位で字下げ・解除" },
      { keys: "Enter (kung / gawin / habang などの後)", desc: "次の行を自動的に 4 スペース字下げ" },
      { keys: "Enter (ibalik / return / pass の後)", desc: "ブロックの終端として自動的にインデントを戻す" },
      { keys: "Backspace (行頭の空白上)", desc: "前の 4 スペース単位まできれいにインデント解除" },
      { keys: "Escape", desc: "入力補完ポップアップまたは設定ウィンドウを閉じる" },
    ],
  },
  id: {
    selectorLabel: "Bahasa Penjelasan",
    selectorHint: "Hanya berlaku untuk Panduan & Bantuan",
    shortcutsTitle: "Pintasan Keyboard Editor",
    chapters: [
      {
        title: "01. Tulis & Jalankan Kode Poliglot",
        body: "Diwa memungkinkan Anda menulis kode berindentasi yang rapi dalam Bahasa Indonesia, Tagalog, English, Español, 日本語, Français, atau Deutsch—bahkan mencampurnya dalam satu file. Klik Kompilasi & Jalankan atau tekan Ctrl+Enter (Cmd+Enter di Mac).",
        snippet: 'tetapkan nama = "Diwa"\nipakita "Halo, {nama}!"',
        actionLabel: "Coba Contoh Sapaan",
      },
      {
        title: "02. Input Interaktif di Konsol",
        body: "Gunakan input (atau magtanong / preguntar / kiku) untuk meminta masukan pengguna saat program berjalan. Terminal Konsol akan berhenti sejenak dan menampilkan kolom isian.",
        snippet: 'nama = input "Siapa nama Anda? "\nprint "Selamat datang, {nama}!"',
        actionLabel: "Sisipkan Contoh Input",
      },
      {
        title: "03. Makro Dialek Kustom",
        body: "Ingin mengajarkan kata daerah atau singkatan pribadi ke Diwa? Deklarasikan makro dengan alias (atau salita / pulong / sao) di bagian atas skrip untuk memetakan kata baru ke perintah bawaan.",
        snippet: 'alias tulis = print\nalias selama_masih = selama\n\nemas = 3\nselama_masih emas > 0\n    tulis "Emas: {emas}"\n    emas -= 1',
        actionLabel: "Sisipkan Contoh Makro",
      },
      {
        title: "04. Machine IR, Inspektor & Ekspor .diwa",
        body: "Untuk memeriksa tahapan internal kompilator (Token, AST, SSA IR, LLVM IR, x86-64, ARM64, atau WebAssembly), buka Pengaturan → Machine IR. Anda juga dapat mengimpor atau mengekspor file .diwa dari bilah alat.",
        snippet: null,
        actionLabel: null,
      },
      {
        title: "05. Kanvas 2D, Fisika, Musik & Grafik",
        body: "Buat game 2D offline, grafik SVG, dan musik latar chiptune langsung di Diwa dengan buat_kanvas, gambar_kotak, gambar_lingkaran, langkah_fisika, tabrakan_kotak, mulai_animasi, putar_musik, grafik, dan ingatkan.",
        snippet: 'buat_kanvas 320, 180, "#0f172a"\ngambar_kotak 24, 40, 64, 40, "#38bdf8", benar\ngambar_lingkaran 210, 80, 26, "#f59e0b", benar\ngambar_teks "Diwa 2D!", 24, 150, "#f8fafc", 16\ngrafik "bar", ["HP", "MP", "ATK"], [90, 65, 80], "Statistik", "#22c55e"',
        actionLabel: "Coba Kanvas & Grafik",
      },
    ],
    shortcuts: [
      { keys: "Ctrl + Enter / Cmd + Enter", desc: "Kompilasi dan jalankan skrip aktif di Terminal Konsol" },
      { keys: "Ctrl + Z / Cmd + Z", desc: "Urungkan perubahan editor sebelumnya dan pulihkan posisi kursor" },
      { keys: "Ctrl + Y / Ctrl + Shift + Z", desc: "Ulangi perubahan editor yang diurungkan" },
      { keys: "Tab / Shift + Tab", desc: "Tambah atau kurangi indentasi 4 spasi pada baris atau blok terpilih" },
      { keys: "Enter (setelah kung / fn / jika)", desc: "Otomatis memberi indentasi 4 spasi pada baris berikutnya" },
      { keys: "Enter (setelah ibalik / return / pass)", desc: "Otomatis keluar satu tingkat indentasi dari blok saat ini" },
      { keys: "Backspace (pada spasi awal)", desc: "Mengurangi indentasi dengan rapi ke kelipatan 4 spasi sebelumnya" },
      { keys: "Escape", desc: "Menutup daftar saran otomatis atau jendela Pengaturan" },
    ],
  },
};

export function getGuideBundle(lang: AppLanguage): GuideBundle {
  return GUIDE_CONTENT_BY_LANG[lang] ?? GUIDE_CONTENT_BY_LANG.en;
}
