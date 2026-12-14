import { compileDiwa } from "./index";
import { createConsoleHost, DiwaVM } from "./vm";
import type { AppLanguage } from "../settings/preferences";

export interface DiwaQuest {
  id: string;
  order: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  title: Record<AppLanguage, string>;
  description: Record<AppLanguage, string>;
  objective: Record<AppLanguage, string>;
  hint: Record<AppLanguage, string>;
  starterCode: string;
  verify: (code: string) => QuestVerificationResult;
}

export interface QuestVerificationResult {
  passed: boolean;
  feedback: string;
  outputs: string[];
}

const QUEST_STORAGE_KEY = "diwa_completed_quests_v1";

function runQuickDiwaCode(code: string): {
  compileOk: boolean;
  errors: string[];
  vm: DiwaVM | null;
  outputs: string[];
  runtimeError?: string;
} {
  const compiled = compileDiwa(code);
  if (!compiled.success || !compiled.bytecode) {
    return {
      compileOk: false,
      errors: compiled.errors.map((e) => `Line ${e.line}: ${e.message}`),
      vm: null,
      outputs: [],
    };
  }
  const vm = new DiwaVM(compiled.bytecode);
  const outputs: string[] = [];
  const host = createConsoleHost((text) => outputs.push(text));
  const execRes = vm.runConsoleStart(host);
  const runtimeError = execRes.status === "error" ? execRes.error.message : undefined;
  return { compileOk: true, errors: [], vm, outputs, runtimeError };
}

export const DIWA_QUESTS: DiwaQuest[] = [
  {
    id: "quest-variables",
    order: 1,
    difficulty: "beginner",
    title: {
      en: "1. Variables & String Interpolation",
      tl: "1. Mga Baryabol at Interpolasyon",
      es: "1. Variables e Interpolación",
      ja: "1. 変数と文字列補間",
      id: "1. Variabel & Interpolasi Teks",
    },
    description: {
      en: "Declare variables and format dynamic messages inside braces {name}.",
      tl: "Gumawa ng baryabol at magpakita ng mensahe gamit ang {pangalan}.",
      es: "Declara variables y muestra mensajes dinámicos con {nombre}.",
      ja: "変数を宣言し、{変数名} を使って動的なメッセージを表示します。",
      id: "Deklarasikan variabel dan tampilkan pesan dinamis dengan {nama}.",
    },
    objective: {
      en: "Create `hero` and `score` (>= 100), then print a line containing both values.",
      tl: "Gumawa ng `hero` at `score` (>= 100), at ipakita ang linyang may parehong halaga.",
      es: "Crea `hero` y `score` (>= 100), y muestra una línea con ambos valores.",
      ja: "`hero` と `score`（100以上）を作り、両方を含む行を表示してください。",
      id: "Buat `hero` dan `score` (>= 100), lalu cetak baris yang memuat keduanya.",
    },
    hint: {
      en: 'Try: baryabol teksto hero = "Lakan" and baryabol numero score = 150, then ipakita "{hero}: {score}".',
      tl: 'Subukan: baryabol teksto hero = "Lakan", baryabol numero score = 150, at ipakita "{hero}: {score}".',
      es: 'Prueba: variable hero = "Lakan", variable score = 150, y mostrar "{hero}: {score}".',
      ja: '例: hensu hero = "Lakan"、hensu score = 150、hyouji "{hero}: {score}"',
      id: 'Coba: buat hero = "Lakan", buat score = 150, lalu tampilkan "{hero}: {score}".',
    },
    starterCode: `# Quest 1: Variables & Interpolation
baryabol teksto hero = "Lakan"
baryabol numero score = 0
# Update score to at least 100 and print hero + score!
ipakita "{hero} -> {score}"
`,
    verify: (code) => {
      const res = runQuickDiwaCode(code);
      if (!res.compileOk || !res.vm) return { passed: false, feedback: res.errors[0] || "Compile error", outputs: [] };
      if (res.runtimeError) return { passed: false, feedback: res.runtimeError, outputs: res.outputs };
      const vars = res.vm.getVariables();
      const hero = String(vars.hero ?? "").trim();
      const score = Number(vars.score ?? 0);
      if (!hero) {
        return { passed: false, feedback: 'Define a non-empty `hero` variable.', outputs: res.outputs };
      }
      if (!Number.isFinite(score) || score < 100) {
        return { passed: false, feedback: "Set `score` to a number >= 100.", outputs: res.outputs };
      }
      const joined = res.outputs.join("\n");
      if (!joined.includes(hero) || !joined.includes(String(score))) {
        return { passed: false, feedback: "Print a message containing both `{hero}` and `{score}`.", outputs: res.outputs };
      }
      return { passed: true, feedback: `Quest passed! Output verified for ${hero} (${score}).`, outputs: res.outputs };
    },
  },
  {
    id: "quest-loops",
    order: 2,
    difficulty: "beginner",
    title: {
      en: "2. Loops & Conditionals",
      tl: "2. Mga Loop at Kondisyon",
      es: "2. Bucles y Condicionales",
      ja: "2. ループと条件分岐",
      id: "2. Perulangan & Kondisi",
    },
    description: {
      en: "Combine `para_sa ... mula ... hanggang` with `kung` to filter and sum numbers.",
      tl: "Pagsamahin ang `para_sa ... mula ... hanggang` at `kung` upang magbilang.",
      es: "Combina `para_sa` / `desde ... hasta` con `si` para filtrar y sumar números.",
      ja: "範囲ループと条件分岐を組み合わせて、偶数だけを合計します。",
      id: "Gabungkan perulangan rentang dengan `jika` untuk menyaring dan menjumlahkan angka.",
    },
    objective: {
      en: "Sum all even numbers from 1 to 10 into `total` (expected `total == 30`) and print `total`.",
      tl: "Kunin ang kabuuan ng lahat ng even na bilang mula 1 hanggang 10 sa `total` (`total == 30`) at ipakita ito.",
      es: "Suma los números pares del 1 al 10 en `total` (`total == 30`) y muéstralo.",
      ja: "1から10までの偶数の合計を `total`（30）に入れて表示してください。",
      id: "Jumlahkan semua angka genap dari 1 sampai 10 ke `total` (`total == 30`) lalu tampilkan.",
    },
    hint: {
      en: "Use `kung (i % 2) == 0` inside `para_sa i mula 1 hanggang 10` and add `total += i`.",
      tl: "Gamitin ang `kung (i % 2) == 0` sa loob ng `para_sa i mula 1 hanggang 10` at `total += i`.",
      es: "Usa `si (i % 2) == 0` dentro del bucle y suma `total += i`.",
      ja: "ループ内で `moshi (i % 2) == 0` を使い、`total += i` します。",
      id: "Gunakan `jika (i % 2) == 0` di dalam perulangan dan tambahkan `total += i`.",
    },
    starterCode: `# Quest 2: Sum even numbers 1..10
baryabol numero total = 0
para_sa i mula 1 hanggang 10
    # Add condition here so only even numbers are added
    kung (i % 2) == 0
        total += 0
ipakita "Total: {total}"
`,
    verify: (code) => {
      const res = runQuickDiwaCode(code);
      if (!res.compileOk || !res.vm) return { passed: false, feedback: res.errors[0] || "Compile error", outputs: [] };
      if (res.runtimeError) return { passed: false, feedback: res.runtimeError, outputs: res.outputs };
      const vars = res.vm.getVariables();
      if (vars.total !== 30) {
        return { passed: false, feedback: `Expected \`total\` to equal 30, got ${String(vars.total)}.`, outputs: res.outputs };
      }
      if (!res.outputs.join("\n").includes("30")) {
        return { passed: false, feedback: "Print `total` (30) to the console.", outputs: res.outputs };
      }
      return { passed: true, feedback: "Quest passed! Even sum 2+4+6+8+10 = 30 verified.", outputs: res.outputs };
    },
  },
  {
    id: "quest-functions",
    order: 3,
    difficulty: "beginner",
    title: {
      en: "3. Functions & Return Values",
      tl: "3. Mga Function at Pagbabalik ng Halaga",
      es: "3. Funciones y Valores de Retorno",
      ja: "3. 関数と戻り値",
      id: "3. Fungsi & Nilai Kembalian",
    },
    description: {
      en: "Write reusable functions with `gawa` / `fn` and return computed outputs with `ibalik` / `return`.",
      tl: "Gumawa ng function gamit ang `gawa` at magbalik ng resulta gamit ang `ibalik`.",
      es: "Crea funciones reutilizables con `funcion` y devuelve resultados con `retornar`.",
      ja: "`kansu` / `gawa` で再利用可能な関数を作り、`modosu` / `ibalik` で値を返します。",
      id: "Buat fungsi dengan `fungsi` / `gawa` dan kembalikan hasil dengan `kembali` / `ibalik`.",
    },
    objective: {
      en: "Implement `kuwadrado n` returning `n * n`, and assign `result = kuwadrado(9)` (81).",
      tl: "Buuin ang `kuwadrado n` na nagbabalik ng `n * n`, at itakda ang `result = kuwadrado(9)` (81).",
      es: "Implementa `kuwadrado n` devolviendo `n * n`, y asigna `result = kuwadrado(9)` (81).",
      ja: "`kuwadrado n` が `n * n` を返すように実装し、`result = kuwadrado(9)`（81）を計算してください。",
      id: "Implementasikan `kuwadrado n` yang mengembalikan `n * n`, dan tetapkan `result = kuwadrado(9)` (81).",
    },
    hint: {
      en: "Inside `gawa kuwadrado n`, write `ibalik n * n`, then `baryabol result = tawag kuwadrado 9`.",
      tl: "Sa loob ng `gawa kuwadrado n`, ilagay ang `ibalik n * n`, tapos `baryabol result = tawag kuwadrado 9`.",
      es: "Dentro de `gawa kuwadrado n`, usa `ibalik n * n` y luego `result = kuwadrado(9)`.",
      ja: "`gawa kuwadrado n` の中で `ibalik n * n` を返し、`result = kuwadrado(9)` を呼び出します。",
      id: "Di dalam `gawa kuwadrado n`, tulis `ibalik n * n` lalu `result = kuwadrado(9)`.",
    },
    starterCode: `# Quest 3: Functions & Return
gawa kuwadrado n
    ibalik n

baryabol result = tawag kuwadrado 9
ipakita "9 squared = {result}"
`,
    verify: (code) => {
      const res = runQuickDiwaCode(code);
      if (!res.compileOk || !res.vm) return { passed: false, feedback: res.errors[0] || "Compile error", outputs: [] };
      if (res.runtimeError) return { passed: false, feedback: res.runtimeError, outputs: res.outputs };
      const vars = res.vm.getVariables();
      if (vars.result !== 81) {
        return { passed: false, feedback: `Expected \`result\` = 81, got ${String(vars.result)}.`, outputs: res.outputs };
      }
      // Verify function directly for another input (e.g. 7 -> 49)
      const testProg = compileDiwa(`${code}\nbaryabol _q_check = kuwadrado(7)`);
      if (!testProg.success || !testProg.bytecode) {
        return { passed: false, feedback: "Could not verify `kuwadrado` function.", outputs: res.outputs };
      }
      const vm2 = new DiwaVM(testProg.bytecode);
      vm2.runConsoleStart(createConsoleHost(() => {}));
      if (vm2.getVariables()._q_check !== 49) {
        return { passed: false, feedback: "`kuwadrado(7)` must return 49.", outputs: res.outputs };
      }
      return { passed: true, feedback: "Quest passed! `kuwadrado` verified for multiple inputs.", outputs: res.outputs };
    },
  },
  {
    id: "quest-collections",
    order: 4,
    difficulty: "intermediate",
    title: {
      en: "4. Lists & Dictionaries",
      tl: "4. Mga Listahan at Talaan",
      es: "4. Listas y Diccionarios",
      ja: "4. リストと辞書",
      id: "4. Daftar & Kamus",
    },
    description: {
      en: "Manage structured data with lists and `gumawa_talaan` dictionaries.",
      tl: "Ayusin ang datos gamit ang mga listahan at `gumawa_talaan`.",
      es: "Organiza datos estructurados con listas y diccionarios `crear_mapa`.",
      ja: "リストと辞書（`gumawa_talaan`）を使って構造化データを管理します。",
      id: "Kelola data terstruktur dengan daftar dan kamus `gumawa_talaan`.",
    },
    objective: {
      en: "Create a list `bag` with >= 3 items and a dict `player` with `name` and `hp >= 50`.",
      tl: "Gumawa ng listahang `bag` na may >= 3 laman at talaang `player` na may `name` at `hp >= 50`.",
      es: "Crea una lista `bag` con >= 3 elementos y un diccionario `player` con `name` y `hp >= 50`.",
      ja: "3要素以上のリスト `bag` と、`name`・`hp >= 50` を持つ辞書 `player` を作ってください。",
      id: "Buat daftar `bag` berisi >= 3 item dan kamus `player` dengan `name` serta `hp >= 50`.",
    },
    hint: {
      en: 'Use `baryabol listahan bag = ["sword", "shield", "potion"]` and `player hp = 100`.',
      tl: 'Gamitin ang `baryabol listahan bag = ["espada", "kalasag", "potion"]` at `player hp = 100`.',
      es: 'Usa `bag = ["espada", "escudo", "poción"]` y `player hp = 100`.',
      ja: '`bag = ["sword", "shield", "potion"]` と `player hp = 100` を設定します。',
      id: 'Gunakan `bag = ["pedang", "perisai", "ramuan"]` dan `player hp = 100`.',
    },
    starterCode: `# Quest 4: Lists & Dictionaries
baryabol listahan bag = ["espada"]
baryabol talaan player = gumawa_talaan
player name = "Amihan"
player hp = 25

# Add 2 more items to bag and raise player hp to >= 50
ipakita "{player name} carries {haba(bag)} items"
`,
    verify: (code) => {
      const res = runQuickDiwaCode(code);
      if (!res.compileOk || !res.vm) return { passed: false, feedback: res.errors[0] || "Compile error", outputs: [] };
      if (res.runtimeError) return { passed: false, feedback: res.runtimeError, outputs: res.outputs };
      const vars = res.vm.getVariables();
      if (!Array.isArray(vars.bag) || vars.bag.length < 3) {
        return { passed: false, feedback: "`bag` must be a list with at least 3 items.", outputs: res.outputs };
      }
      const p = vars.player as Record<string, unknown> | undefined;
      if (!p || typeof p !== "object" || Array.isArray(p)) {
        return { passed: false, feedback: "`player` must be a dictionary (`gumawa_talaan`).", outputs: res.outputs };
      }
      if (!String(p.name ?? "").trim() || Number(p.hp ?? 0) < 50) {
        return { passed: false, feedback: "`player` needs a non-empty `name` and `hp >= 50`.", outputs: res.outputs };
      }
      return { passed: true, feedback: "Quest passed! Inventory list and player dict verified.", outputs: res.outputs };
    },
  },
  {
    id: "quest-fp-tests",
    order: 5,
    difficulty: "intermediate",
    title: {
      en: "5. Callbacks & `subok` Unit Tests",
      tl: "5. Mga Callback at `subok` Unit Test",
      es: "5. Callbacks y Pruebas `prueba`",
      ja: "5. コールバックと `subok` 単体テスト",
      id: "5. Callback & Uji Unit `subok`",
    },
    description: {
      en: "Pass a function as a value to `apply_twice(fn_val, x)` and verify it inside a `subok` block.",
      tl: "Ipasa ang function bilang halaga sa `apply_twice(fn_val, x)` at beripikahin sa `subok` block.",
      es: "Pasa una función como valor a `apply_twice(fn_val, x)` y verifícala en un bloque `prueba`.",
      ja: "関数を値として `apply_twice(fn_val, x)` に渡し、`subok` テストで検証します。",
      id: "Oper fungsi sebagai nilai ke `apply_twice(fn_val, x)` dan verifikasi di dalam blok `subok`.",
    },
    objective: {
      en: "Write `apply_twice cb x` that calls `cb(cb(x))`, plus at least 1 passing `subok` unit test.",
      tl: "Isulat ang `apply_twice cb x` na tumatawag sa `cb(cb(x))`, at kahit 1 pumapasang `subok` test.",
      es: "Escribe `apply_twice cb x` llamando `cb(cb(x))`, y al menos 1 bloque `prueba` exitoso.",
      ja: "`cb(cb(x))` を呼ぶ `apply_twice` と、合格する `subok` ブロックを1つ以上書いてください。",
      id: "Tulis `apply_twice cb x` memanggil `cb(cb(x))`, serta minimal 1 blok `subok` yang lulus.",
    },
    hint: {
      en: "Pass `double_it` (no quotes) to `apply_twice(double_it, 3)` -> 12, and assert inside `subok` with `patunayan`.",
      tl: "Ipasa ang `double_it` sa `apply_twice(double_it, 3)` -> 12, at gumamit ng `patunayan` sa loob ng `subok`.",
      es: "Pasa `double_it` a `apply_twice(double_it, 3)` -> 12, y usa `afirmar` / `patunayan` en `prueba`.",
      ja: "`apply_twice(double_it, 3)` で 12 になることを `subok` 内の `patunayan` で検証します。",
      id: "Oper `double_it` ke `apply_twice(double_it, 3)` -> 12, lalu uji dengan `patunayan` di `subok`.",
    },
    starterCode: `# Quest 5: First-Class Functions + Unit Tests
gawa double_it n
    ibalik n * 2

gawa apply_twice cb x
    # Call cb twice on x and return it!
    ibalik x

baryabol answer = apply_twice(double_it, 3)
ipakita "Result: {answer}"

subok "apply_twice doubles twice"
    patunayan apply_twice(double_it, 3) == 12
`,
    verify: (code) => {
      const compiled = compileDiwa(code);
      if (!compiled.success || !compiled.bytecode) {
        return {
          passed: false,
          feedback: compiled.errors[0]?.message || "Compile error",
          outputs: [],
        };
      }
      const vm = new DiwaVM(compiled.bytecode);
      const outputs: string[] = [];
      const host = createConsoleHost((t) => outputs.push(t));
      const execRes = vm.runConsoleStart(host);
      if (execRes.status === "error") return { passed: false, feedback: execRes.error.message, outputs };
      const answerVal = vm.getVariables().answer;
      if (!compiled.bytecode.tests || compiled.bytecode.tests.length === 0) {
        return { passed: false, feedback: "Add at least one `subok` / `test` block.", outputs };
      }
      const results = vm.runTests(host);
      const failed = results.find((r) => !r.passed);
      if (failed) {
        return {
          passed: false,
          feedback: `Test "${failed.name}" failed: ${failed.error || "assertion error"}`,
          outputs,
        };
      }
      if (answerVal !== 12) {
        return {
          passed: false,
          feedback: "Set `answer = apply_twice(double_it, 3)` so it equals 12.",
          outputs,
        };
      }
      return {
        passed: true,
        feedback: `Quest passed! ${results.length} unit test(s) passed and first-class callback verified.`,
        outputs,
      };
    },
  },
  {
    id: "quest-canvas",
    order: 6,
    difficulty: "advanced",
    title: {
      en: "6. Interactive Canvas & Physics",
      tl: "6. Interaktibong Canvas at Pisika",
      es: "6. Lienzo Interactivo y Física",
      ja: "6. キャンバス描画と物理演算",
      id: "6. Kanvas Interaktif & Fisika",
    },
    description: {
      en: "Draw shapes on the Diwa 2D Canvas and simulate motion with `pisika_galaw`.",
      tl: "Gumuhit sa Diwa 2D Canvas at magpagalaw ng bagay gamit ang `pisika_galaw`.",
      es: "Dibuja formas en el lienzo 2D de Diwa y simula movimiento con `pisika_galaw`.",
      ja: "Diwa 2Dキャンバスに図形を描き、`pisika_galaw` で物理運動をシミュレートします。",
      id: "Gambar bentuk di Kanvas 2D Diwa dan simulasikan gerak dengan `pisika_galaw`.",
    },
    objective: {
      en: "Clear the canvas, draw a circle/rect, and update a physics body `ball` with `pisika_galaw`.",
      tl: "Linisin ang canvas, gumuhit ng bilog/parihaba, at pagalawin ang `ball` gamit ang `pisika_galaw`.",
      es: "Limpia el lienzo, dibuja una figura y actualiza el cuerpo `ball` con `pisika_galaw`.",
      ja: "キャンバスをクリアして図形を描き、`pisika_galaw` で `ball` を更新してください。",
      id: "Bersihkan kanvas, gambar bentuk, dan perbarui benda `ball` dengan `pisika_galaw`.",
    },
    hint: {
      en: 'Use `linis_canvas "#090d16"`, `ball = pisika_galaw(ball, 0.05, {"gravity": 320, "bounce": 0.8})`, and `iguhit_bilog ball.x, ball.y, ball.r, "#fbbf24"`.',
      tl: 'Gamitin ang `linis_canvas "#090d16"`, `ball = pisika_galaw(ball, 0.05, {"gravity": 320, "bounce": 0.8})`, at `iguhit_bilog ball.x, ball.y, ball.r, "#fbbf24"`.',
      es: 'Usa `linis_canvas`, `ball = pisika_galaw(ball, 0.05, {"gravity": 320, "bounce": 0.8})` y `iguhit_bilog ball.x, ball.y, ball.r, "#fbbf24"`.',
      ja: '`linis_canvas`、`ball = pisika_galaw(ball, 0.05, {"gravity": 320, "bounce": 0.8})`、`iguhit_bilog ball.x, ball.y, ball.r, "#fbbf24"` を呼び出します。',
      id: 'Gunakan `linis_canvas`, `ball = pisika_galaw(ball, 0.05, {"gravity": 320, "bounce": 0.8})`, dan `iguhit_bilog ball.x, ball.y, ball.r, "#fbbf24"`.',
    },
    starterCode: `# Quest 6: 2D Canvas & Physics
baryabol ball = {"x": 180, "y": 40, "vx": 60, "vy": 0, "r": 14}
linis_canvas "#090d16"
# Step the ball forward with pisika_galaw!
iguhit_bilog ball.x, ball.y, ball.r, "#fbbf24"
ipakita "Ball y={ball.y}"
`,
    verify: (code) => {
      const compiled = compileDiwa(code);
      if (!compiled.success || !compiled.bytecode) {
        return { passed: false, feedback: compiled.errors[0]?.message || "Compile error", outputs: [] };
      }
      const vm = new DiwaVM(compiled.bytecode);
      const outputs: string[] = [];
      let drawCalls = 0;
      const execRes = vm.runConsoleStart(
        createConsoleHost((t) => outputs.push(t), {
          onCanvasDraw: () => {
            drawCalls += 1;
          },
        })
      );
      if (execRes.status === "error") return { passed: false, feedback: execRes.error.message, outputs };
      if (drawCalls < 2) {
        return { passed: false, feedback: "Issue at least 2 canvas commands (e.g. clear + draw circle).", outputs };
      }
      const ball = vm.getVariables().ball as Record<string, unknown> | undefined;
      if (!ball || typeof ball !== "object" || typeof ball.y !== "number" || typeof ball.vy !== "number") {
        return { passed: false, feedback: "Ensure `ball` is a physics dictionary updated by `pisika_galaw`.", outputs };
      }
      if (ball.vy === 0) {
        return { passed: false, feedback: "Update `ball` with `pisika_galaw` so velocity/position advances.", outputs };
      }
      return { passed: true, feedback: `Quest passed! Rendered ${drawCalls} canvas ops cleanly.`, outputs };
    },
  },
  {
    id: "quest-match-control",
    order: 7,
    difficulty: "intermediate",
    title: {
      en: "7. Pattern Matching (`piliin` / `kaso`)",
      tl: "7. Pagtutugma gamit ang `piliin` / `kaso`",
      es: "7. Coincidencia de Patrones (`elegir` / `caso`)",
      ja: "7. パターン分岐（`piliin` / `kaso`）",
      id: "7. Pencocokan Pola (`piliin` / `kaso`)",
    },
    description: {
      en: "Route commands cleanly with `piliin`, multiple `kaso` patterns, and an `iba_pa` fallback.",
      tl: "Pamahalaan ang mga utos gamit ang `piliin`, `kaso`, at `iba_pa`.",
      es: "Enruta comandos usando `elegir`/`piliin`, múltiples `caso` y un respaldo `iba_pa`.",
      ja: "`piliin`、`kaso`、`iba_pa` を使ってコマンド分岐を整理します。",
      id: "Arahkan perintah secara rapi dengan `piliin`, `kaso`, dan `iba_pa`.",
    },
    objective: {
      en: 'Complete `classify_role(rank)` returning `"warrior"`, `"mage"`, or `"novice"`, and test `"knight"` -> `"warrior"`.',
      tl: 'Buuin ang `classify_role(rank)` na nagbabalik ng `"warrior"`, `"mage"`, o `"novice"`.',
      es: "Completa `classify_role(rank)` devolviendo `\"warrior\"`, `\"mage\"` o `\"novice\"`.",
      ja: "`classify_role(rank)` が `\"warrior\"`・`\"mage\"`・`\"novice\"` を返すようにしてください。",
      id: "Lengkapi `classify_role(rank)` untuk mengembalikan `\"warrior\"`, `\"mage\"`, atau `\"novice\"`.",
    },
    hint: {
      en: 'Use `piliin rank`, `kaso "knight", "paladin"` returning `"warrior"`, `kaso "mage"` returning `"mage"`, and `iba_pa` returning `"novice"`.',
      tl: 'Gamitin ang `piliin rank`, `kaso "knight", "paladin"`, `kaso "mage"`, at `iba_pa`.',
      es: 'Usa `piliin rank`, `kaso "knight", "paladin"`, `kaso "mage"` e `iba_pa`.',
      ja: '`piliin rank` の中に `kaso "knight", "paladin"` と `kaso "mage"` と `iba_pa` を書きます。',
      id: 'Gunakan `piliin rank`, `kaso "knight", "paladin"`, `kaso "mage"`, dan `iba_pa`.',
    },
    starterCode: `# Quest 7: Pattern Matching (piliin / kaso / iba_pa)
gawa classify_role rank
    piliin rank
        kaso "knight", "paladin"
            ibalik "unknown"
        kaso "mage"
            ibalik "mage"
        iba_pa
            ibalik "novice"

baryabol hero_role = classify_role("knight")
ipakita "Role: {hero_role}"
`,
    verify: (code) => {
      const res = runQuickDiwaCode(code);
      if (!res.compileOk || !res.vm) return { passed: false, feedback: res.errors[0] || "Compile error", outputs: [] };
      if (res.runtimeError) return { passed: false, feedback: res.runtimeError, outputs: res.outputs };
      const checkProg = compileDiwa(
        `${code}\nbaryabol _q7_k = classify_role("knight")\nbaryabol _q7_p = classify_role("paladin")\nbaryabol _q7_m = classify_role("mage")\nbaryabol _q7_x = classify_role("bard")`
      );
      if (!checkProg.success || !checkProg.bytecode) {
        return { passed: false, feedback: "Could not call `classify_role(rank)`.", outputs: res.outputs };
      }
      const vm2 = new DiwaVM(checkProg.bytecode);
      const exec2 = vm2.runConsoleStart(createConsoleHost(() => {}));
      if (exec2.status === "error") {
        return { passed: false, feedback: exec2.error.message, outputs: res.outputs };
      }
      const v = vm2.getVariables();
      if (v._q7_k !== "warrior" || v._q7_p !== "warrior") {
        return { passed: false, feedback: '`classify_role("knight")` and `classify_role("paladin")` must return `"warrior"`.', outputs: res.outputs };
      }
      if (v._q7_m !== "mage" || v._q7_x !== "novice") {
        return { passed: false, feedback: '`classify_role("mage")` must return `"mage"` and fallback must return `"novice"`.', outputs: res.outputs };
      }
      return { passed: true, feedback: 'Quest passed! All `piliin`/`kaso`/`iba_pa` branches verified.', outputs: res.outputs };
    },
  },
  {
    id: "quest-try-catch",
    order: 8,
    difficulty: "intermediate",
    title: {
      en: "8. Safe Error Recovery (`subukan` / `saluhin`)",
      tl: "8. Ligtas na Pagsalo ng Error (`subukan` / `saluhin`)",
      es: "8. Manejo Seguro de Errores (`intentar` / `capturar`)",
      ja: "8. 例外処理（`subukan` / `saluhin`）",
      id: "8. Penanganan Error Aman (`subukan` / `saluhin`)",
    },
    description: {
      en: "Guard risky conversions or divisions with `subukan` and recover gracefully inside `saluhin err`.",
      tl: "Protektahan ang mga delikadong operasyon gamit ang `subukan` at `saluhin err`.",
      es: "Protege conversiones o divisiones riesgosas con `subukan` y recupérate en `saluhin err`.",
      ja: "`subukan` と `saluhin err` でエラーを安全に捕捉して代替値を返します。",
      id: "Lindungi operasi berisiko dengan `subukan` dan pulihkan dengan aman di `saluhin err`.",
    },
    objective: {
      en: "Write `safe_divide a b` returning `a / b` on success and `0` on division-by-zero without crashing, setting `safe_res = safe_divide(10, 0)`.",
      tl: "Buuin ang `safe_divide a b` na nagbabalik ng `a / b` o `0` kapag zero ang `b`, at `safe_res = safe_divide(10, 0)`.",
      es: "Escribe `safe_divide a b` devolviendo `a / b` o `0` si falla, con `safe_res = safe_divide(10, 0)`.",
      ja: "ゼロ除算時にクラッシュせず `0` を返す `safe_divide a b` を作り、`safe_res = safe_divide(10, 0)` を設定してください。",
      id: "Buat `safe_divide a b` yang mengembalikan `0` saat pembagian nol, dan atur `safe_res = safe_divide(10, 0)`.",
    },
    hint: {
      en: "Wrap `ibalik a / b` inside `subukan`, and add `saluhin err` -> `ibalik 0`.",
      tl: "Ilagay ang `ibalik a / b` sa loob ng `subukan`, at `saluhin err` -> `ibalik 0`.",
      es: "Envuelve `ibalik a / b` dentro de `subukan`, y en `saluhin err` retorna `0`.",
      ja: "`subukan` の中で `ibalik a / b` を実行し、`saluhin err` で `ibalik 0` を返します。",
      id: "Bungkus `ibalik a / b` dalam `subukan`, lalu di `saluhin err` kembalikan `0`.",
    },
    starterCode: `# Quest 8: Safe Error Recovery
gawa safe_divide a b
    # Wrap division in subukan / saluhin so dividing by 0 returns 0
    ibalik a / b

baryabol safe_res = safe_divide(10, 0)
ipakita "Safe divide result: {safe_res}"
`,
    verify: (code) => {
      const res = runQuickDiwaCode(code);
      if (!res.compileOk || !res.vm) return { passed: false, feedback: res.errors[0] || "Compile error", outputs: [] };
      if (res.runtimeError) return { passed: false, feedback: `Runtime error was not caught: ${res.runtimeError}`, outputs: res.outputs };
      const checkProg = compileDiwa(
        `${code}\nbaryabol _q8_ok = safe_divide(20, 4)\nbaryabol _q8_zero = safe_divide(42, 0)`
      );
      if (!checkProg.success || !checkProg.bytecode) {
        return { passed: false, feedback: "Could not verify `safe_divide` function.", outputs: res.outputs };
      }
      const vm2 = new DiwaVM(checkProg.bytecode);
      const exec2 = vm2.runConsoleStart(createConsoleHost(() => {}));
      if (exec2.status === "error") {
        return { passed: false, feedback: `Uncaught error: ${exec2.error.message}`, outputs: res.outputs };
      }
      const v = vm2.getVariables();
      if (v._q8_ok !== 5 || v._q8_zero !== 0 || vm2.getVariables().safe_res !== 0) {
        return { passed: false, feedback: "Expected `safe_divide(20, 4) == 5` and `safe_divide(10, 0) == 0`.", outputs: res.outputs };
      }
      return { passed: true, feedback: "Quest passed! Exception recovery verified cleanly.", outputs: res.outputs };
    },
  },
  {
    id: "quest-website",
    order: 9,
    difficulty: "advanced",
    title: {
      en: "9. Interactive Website App (`eksena Website`)",
      tl: "9. Interaktibong Website App (`eksena Website`)",
      es: "9. Aplicación Web Interactiva (`eksena Website`)",
      ja: "9. インタラクティブWebアプリ（`eksena Website`）",
      id: "9. Aplikasi Web Interaktif (`eksena Website`)",
    },
    description: {
      en: "Build an interactive webpage with `eksena Website`, headings, live `etiketa`, and clickable `pindutan` buttons.",
      tl: "Gumawa ng interaktibong web page gamit ang `eksena Website`, `pamagat`, `etiketa`, at `pindutan`.",
      es: "Crea una página web interactiva con `eksena Website`, títulos, `etiketa` y botones `pindutan`.",
      ja: "`eksena Website`・見出し・`etiketa`・クリック可能な `pindutan` でWebアプリを作ります。",
      id: "Buat halaman web interaktif dengan `eksena Website`, judul, `etiketa`, dan tombol `pindutan`.",
    },
    objective: {
      en: "Render a Website with a title, at least 1 interactive `pindutan` whose callback updates `clicks` when clicked, and verify clicking increments `clicks`.",
      tl: "Magpakita ng Website na may `pamagat` at kahit 1 `pindutan` na nagpapataas ng `clicks` kapag pinindot.",
      es: "Muestra un sitio con `pamagat` y al menos 1 botón `pindutan` cuyo callback aumente `clicks` al pulsarlo.",
      ja: "タイトルと、クリック時に `clicks` を増やす `pindutan` ボタンを持つ Web ページを作ってください。",
      id: "Tampilkan Website dengan judul dan minimal 1 tombol `pindutan` yang menaikkan `clicks` saat diklik.",
    },
    hint: {
      en: 'Wire `pindutan "Click Me", on_tap` and increment `clicks += 1` inside `gawa on_tap`, then call `baguhin_teksto("counter-lbl", "Clicks: {clicks}")`.',
      tl: 'Idagdag ang `pindutan "Pindutin", on_tap`, dagdagan ang `clicks += 1` sa `gawa on_tap`, at tawagin ang `baguhin_teksto("counter-lbl", "Clicks: {clicks}")`.',
      es: 'Conecta `pindutan "Pulsar", on_tap`, incrementa `clicks += 1` en `gawa on_tap` y llama `baguhin_teksto("counter-lbl", "Clicks: {clicks}")`.',
      ja: '`pindutan "押す", on_tap` を置き、`gawa on_tap` 内で `clicks += 1` と `baguhin_teksto` を呼びます。',
      id: 'Pasang `pindutan "Klik", on_tap`, tambah `clicks += 1` di `gawa on_tap`, lalu panggil `baguhin_teksto("counter-lbl", "Clicks: {clicks}")`.',
    },
    starterCode: `# Quest 9: Interactive Website App
eksena Website
baryabol numero clicks = 0

gawa on_tap
    # Increment clicks and update the counter label!
    baguhin_teksto("counter-lbl", "Clicks: {clicks}")

pamagat "Diwa Web Counter"
etiketa "counter-lbl", "Clicks: 0"
pindutan "Tap Me", on_tap
`,
    verify: (code) => {
      const compiled = compileDiwa(code);
      if (!compiled.success || !compiled.bytecode) {
        return { passed: false, feedback: compiled.errors[0]?.message || "Compile error", outputs: [] };
      }
      if (compiled.bytecode.sceneMode !== "website") {
        return { passed: false, feedback: "Add `eksena Website` at the top of your script.", outputs: [] };
      }
      const vm = new DiwaVM(compiled.bytecode);
      const outputs: string[] = [];
      let titleCount = 0;
      const buttons: { label: string; handler: string; args?: unknown[] }[] = [];
      const host = createConsoleHost((t) => outputs.push(t), {
        onWebTitle: () => {
          titleCount += 1;
        },
        onWebButton: (label, handler, opts) => {
          buttons.push({ label, handler, args: opts?.args });
        },
      });
      const execRes = vm.runConsoleStart(host);
      if (execRes.status === "error") {
        return { passed: false, feedback: execRes.error.message, outputs };
      }
      if (titleCount < 1) {
        return { passed: false, feedback: "Add at least one `pamagat` / title on the page.", outputs };
      }
      if (buttons.length < 1) {
        return { passed: false, feedback: "Add at least one `pindutan` button on the page.", outputs };
      }
      const before = Number(vm.getVariables().clicks ?? 0);
      const clickRes = vm.runFunctionByName(buttons[0].handler, host, (buttons[0].args as never[]) ?? []);
      if (clickRes.status === "error") {
        return { passed: false, feedback: `Button click error: ${clickRes.error.message}`, outputs };
      }
      const after = Number(vm.getVariables().clicks ?? 0);
      if (!(after > before)) {
        return {
          passed: false,
          feedback: `Clicking "${buttons[0].label}" should increase \`clicks\` (was ${before}, still ${after}).`,
          outputs,
        };
      }
      return {
        passed: true,
        feedback: `Quest passed! Website title, button "${buttons[0].label}", and click state (${before} → ${after}) verified.`,
        outputs,
      };
    },
  },
];

export function verifyQuestSolution(questId: string, code: string): QuestVerificationResult {
  const quest = DIWA_QUESTS.find((q) => q.id === questId);
  if (!quest) {
    return { passed: false, feedback: "Quest not found.", outputs: [] };
  }
  return quest.verify(code);
}

export function loadCompletedQuests(): string[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(QUEST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveCompletedQuest(questId: string): string[] {
  const existing = new Set(loadCompletedQuests());
  existing.add(questId);
  const next = Array.from(existing);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(QUEST_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }
  return next;
}
