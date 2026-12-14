import assert from "node:assert/strict";
import test from "node:test";
import nodeVm from "node:vm";
import { DIWA_EXAMPLES } from "./examples.ts";
import {
  analyzeTargetCompatibility,
  buildStandaloneWebHtml,
  compileDiwaFileToTarget,
  deriveCompiledBaseName,
  deriveCompiledFilename,
  isWebsiteScript,
  resolveDiwaCssColor,
  sanitizeDiwaImageSrc,
} from "./exporters.ts";
import { compileDiwa } from "./index.ts";

test("deriveCompiledBaseName and deriveCompiledFilename map .diwa and .txt files to target extensions", () => {
  assert.equal(deriveCompiledBaseName("C:\\scripts\\Bayani RPG.diwa"), "bayani-rpg");
  assert.equal(deriveCompiledFilename("bayani.diwa", "web"), "bayani.html");
  assert.equal(deriveCompiledFilename("bayani.diwa", "wasm"), "bayani.wasm");
  assert.equal(deriveCompiledFilename("bayani.diwa", "windows"), "bayani.asm");
  assert.equal(deriveCompiledFilename("bayani.diwa", "macos"), "bayani.s");
  assert.equal(deriveCompiledFilename("bayani.diwa", "linux"), "bayani.ll");
  assert.equal(deriveCompiledFilename("bayani.diwa", "mobile"), "bayani.wat");
  assert.equal(deriveCompiledFilename("bayani.txt", "bytecode"), "bayani.diwac.json");
  assert.equal(deriveCompiledFilename("bayani.diwa", "app"), "bayani.app.diwa");
});

test("compileDiwaFileToTarget compiles valid .diwa source across all offline targets", () => {
  const source = [
    'baryabol pangalan = malaki "bayani"',
    'baryabol mga_kalaban = ["Orc", "Dragon"]',
    'kung bilang mga_kalaban >= 2',
    '    ipakita "Handa si {pangalan}"',
    'kung hindi',
    '    ipakita "Walang kalaban"',
  ].join("\n");

  const web = compileDiwaFileToTarget("quest.diwa", source, "web");
  assert.equal(web.success, true);
  assert.equal(web.outputFilename, "quest.html");
  assert.equal(web.isBinary, false);
  assert.ok(typeof web.content === "string");
  assert.match(web.content, /<title>quest — Diwa<\/title>/);
  assert.match(web.content, /PROGRAM = /);
  assert.match(web.content, /i\.name === "upper"/);
  assert.match(web.content, /i\.name === "reverse"/);
  assert.ok(web.sizeBytes > 0);

  const wasm = compileDiwaFileToTarget("quest.diwa", source, "wasm");
  assert.equal(wasm.success, true);
  assert.equal(wasm.outputFilename, "quest.wasm");
  assert.equal(wasm.isBinary, true);
  assert.ok(wasm.content instanceof Uint8Array);
  assert.equal(wasm.content[0], 0x00);
  assert.equal(wasm.content[1], 0x61);
  assert.equal(wasm.content[2], 0x73);
  assert.equal(wasm.content[3], 0x6d);

  const win = compileDiwaFileToTarget("quest.diwa", source, "windows");
  assert.equal(win.success, true);
  assert.equal(win.outputFilename, "quest.asm");
  assert.match(String(win.content), /Diwa Native Windows x86-64 Build Artifact/);

  const mac = compileDiwaFileToTarget("quest.diwa", source, "macos");
  assert.equal(mac.success, true);
  assert.equal(mac.outputFilename, "quest.s");

  const linux = compileDiwaFileToTarget("quest.diwa", source, "linux");
  assert.equal(linux.success, true);
  assert.equal(linux.outputFilename, "quest.ll");

  const wat = compileDiwaFileToTarget("quest.diwa", source, "mobile");
  assert.equal(wat.success, true);
  assert.equal(wat.outputFilename, "quest.wat");

  const bytecode = compileDiwaFileToTarget("quest.diwa", source, "bytecode");
  assert.equal(bytecode.success, true);
  assert.equal(bytecode.outputFilename, "quest.diwac.json");
  const parsed = JSON.parse(String(bytecode.content));
  assert.equal(parsed.compiler, "Diwa");
  assert.equal(parsed.sourceFile, "quest.diwa");
  assert.ok(Array.isArray(parsed.bytecode.instructions));
});

test("compileDiwaFileToTarget reports Tagalog errors for invalid .diwa files without crashing", () => {
  const broken = "hinto_lahat\n";
  const result = compileDiwaFileToTarget("broken.diwa", broken, "web");
  assert.equal(result.success, false);
  assert.equal(result.outputFilename, "broken.html");
  assert.equal(result.sizeBytes, 0);
  assert.ok(result.errors.length > 0);
  assert.match(result.errors[0].message, /loop/i);
});

test("buildStandaloneWebHtml includes extended string, conversion, dice, and try/catch runtime", () => {
  const compiled = compileDiwa('baryabol x = ayusin [3, 1, 2]\nipakita baligtarin x');
  assert.equal(compiled.success, true);
  const html = buildStandaloneWebHtml(compiled, "SortTest");
  assert.match(html, /SortTest — Diwa Console/);
  for (const fnName of ["upper", "lower", "trim", "replace", "sort", "reverse", "to_number", "to_text", "rand_int"]) {
    assert.ok(html.includes(`"${fnName}"`), `Missing builtin ${fnName} in HTML runtime`);
  }
  assert.match(html, /TRY_PUSH/);
  assert.match(html, /TRY_POP/);
  for (const fnName of [
    "save_data",
    "load_data",
    "print_color",
    "clear_screen",
    "wait",
    "play_sound",
    "get_key",
    "type_of",
    "pick_random",
    "remove_at",
    "delete_key",
    "slice",
    "repeat_text",
    "progress_bar",
    "to_json",
    "from_json",
    "time_now",
    "date_now",
    "timestamp_ms",
    "start_timer",
    "elapsed_ms",
    "export_save",
    "import_save",
  ]) {
    assert.ok(html.includes(`"${fnName}"`), `Missing new builtin ${fnName} in HTML runtime`);
  }
  assert.match(html, /PUSH_NULL/);
});

test("compileDiwaFileToTarget supports multi-file gamitin imports via options.files", () => {
  const artifact = compileDiwaFileToTarget(
    "main.diwa",
    'gamitin "lib.diwa"\nipakita tawag doble 21',
    "web",
    {
      files: {
        "lib.diwa": "gawa doble x\n    ibalik x * 2",
      },
    }
  );
  assert.equal(artifact.success, true, artifact.previewText);
  assert.match(String(artifact.content), /doble/);
});

test("Website Mode compiles pamagat, talata, larawan, real kulay, and clickable pindutan into 100% offline .html", () => {
  const source = [
    "eksena Website",
    "baryabol hp = 50",
    'pamagat "Klinika"',
    'talata "Maligayang pagdating"',
    'larawan "data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'20\' height=\'20\'></svg>", "Icon"',
    'kulay "green"',
    'ipakita "HP: {hp}"',
    'kulay "white"',
    'pindutan "Heal"',
    "    hp += 25",
    '    kulay "green"',
    '    ipakita "Bagong HP: {hp}"',
    '    kulay "white"',
  ].join("\n");

  const compiled = compileDiwa(source);
  assert.equal(compiled.success, true, compiled.errors.map((e) => e.message).join("; "));
  assert.equal(compiled.sceneMode, "website");
  assert.equal(isWebsiteScript(compiled), true);

  const artifact = compileDiwaFileToTarget("klinika.diwa", source, "web", {
    webMode: "website",
  });
  assert.equal(artifact.success, true);
  assert.equal(artifact.outputFilename, "klinika.html");

  const html = String(artifact.content);
  assert.match(html, /<main id="app"/);
  assert.match(html, /__diwa_btn_0/);
  assert.match(html, /MAKE_BUTTON/);
  assert.match(html, /web_title/);
  assert.match(html, /web_paragraph/);
  assert.match(html, /web_image/);
  assert.match(html, /resolveCssColor/);
  assert.match(html, /#4ADE80/);
  assert.match(html, /#FFFFFF/);
  assert.match(html, /runButtonHandler/);
  assert.match(html, /hindi mabuksan ang larawan/);
  // Must stay 100% offline with zero external CDN scripts or stylesheets
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+rel=["']stylesheet["']/i);
  // Console terminal prompt wrapper should not replace Website Mode #app
  assert.doesNotMatch(html, /id="out"/);
});

test("resolveDiwaCssColor, sanitizeDiwaImageSrc, and Console Mode fallback behave safely", () => {
  assert.equal(resolveDiwaCssColor("green"), "#4ADE80");
  assert.equal(resolveDiwaCssColor("berde"), "#4ADE80");
  assert.equal(resolveDiwaCssColor("white"), "#FFFFFF");
  assert.equal(resolveDiwaCssColor("puti"), "#FFFFFF");
  assert.equal(resolveDiwaCssColor("#22c55e"), "#22c55e");
  assert.equal(resolveDiwaCssColor("hindi_kulay"), null);

  assert.equal(sanitizeDiwaImageSrc("hero.png").ok, true);
  assert.equal(sanitizeDiwaImageSrc("https://example.com/a.png").ok, true);
  const badJs = sanitizeDiwaImageSrc("javascript:alert(1)");
  assert.equal(badJs.ok, false);
  if (!badJs.ok) assert.match(badJs.reasonTagalog, /bawal/i);

  const consoleCompiled = compileDiwa('kulay "berde", "Malinis"\nipakita "OK"');
  assert.equal(isWebsiteScript(consoleCompiled), false);
  const consoleHtml = buildStandaloneWebHtml(consoleCompiled, "OldConsole", {
    webMode: "console",
  });
  assert.match(consoleHtml, /id="out"/);
  assert.match(consoleHtml, /OldConsole — Diwa Console/);
});

function runHtmlScriptInDomStub(html: string): {
  texts: string[];
  colors: string[];
  elements: Array<{
    tag: string;
    textContent: string;
    disabled?: boolean;
    dataset: Record<string, string>;
    style: Record<string, string>;
    className: string;
    listeners: Record<string, Array<(ev?: unknown) => void>>;
  }>;
  liveChildren: () => Array<{
    tag: string;
    textContent: string;
    disabled?: boolean;
    dataset: Record<string, string>;
    style: Record<string, string>;
    className: string;
    listeners: Record<string, Array<(ev?: unknown) => void>>;
  }>;
  stepAnimationFrames: (count?: number, stepMs?: number) => void;
  submitPrompt: (value: string) => void;
} {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, "Expected <script> block in generated HTML");
  type StubEl = {
    tag: string;
    innerHTML: string;
    textContent: string;
    className: string;
    value: string;
    disabled: boolean;
    dataset: Record<string, string>;
    style: Record<string, string>;
    classList: { add: () => void; remove: () => void };
    children: StubEl[];
    listeners: Record<string, Array<(ev?: unknown) => void>>;
    appendChild: (c: StubEl) => StubEl;
    addEventListener: (ev: string, fn: (ev?: unknown) => void) => void;
    focus: () => void;
    scrollIntoView: () => void;
    replaceWith: () => void;
    remove: () => void;
  };
  const createdElements: StubEl[] = [];
  const makeEl = (tag = "div"): StubEl => {
    let htmlVal = "";
    const el: StubEl = {
      tag,
      get innerHTML() {
        return htmlVal;
      },
      set innerHTML(v: string) {
        htmlVal = String(v);
        if (htmlVal === "") el.children = [];
      },
      textContent: "",
      className: "",
      value: "",
      disabled: false,
      dataset: {} as Record<string, string>,
      style: {} as Record<string, string>,
      classList: { add: () => {}, remove: () => {} },
      children: [] as StubEl[],
      listeners: {} as Record<string, Array<(ev?: unknown) => void>>,
      appendChild: (c: StubEl) => {
        el.children.push(c);
        return c;
      },
      addEventListener: (ev: string, fn: (ev?: unknown) => void) => {
        if (!el.listeners[ev]) el.listeners[ev] = [];
        el.listeners[ev].push(fn);
      },
      focus: () => {},
      scrollIntoView: () => {},
      replaceWith: () => {},
      remove: () => {},
    };
    createdElements.push(el);
    return el;
  };
  const byId = new Map<string, ReturnType<typeof makeEl>>([
    ["app", makeEl("main")],
    ["out", makeEl("div")],
    ["menuBar", makeEl("nav")],
    ["protectBadge", makeEl("span")],
    ["promptForm", makeEl("form")],
    ["promptLabel", makeEl("label")],
    ["promptInput", makeEl("input")],
    ["keyBanner", makeEl("div")],
    ["keyPrompt", makeEl("span")],
    ["importBar", makeEl("div")],
    ["importPrompt", makeEl("span")],
    ["importFileInput", makeEl("input")],
    ["importBtn", makeEl("button")],
    ["importCancelBtn", makeEl("button")],
    ["diwaCanvasWrap", makeEl("div")],
    ["diwaCharts", makeEl("div")],
    ["toastStack", makeEl("div")],
  ]);
  const canvasCtxStub = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    fillRect: () => {},
    strokeRect: () => {},
    beginPath: () => {},
    arc: () => {},
    fill: () => {},
    stroke: () => {},
    moveTo: () => {},
    lineTo: () => {},
    fillText: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    drawImage: () => {},
  };
  const canvasEl = {
    ...makeEl("canvas"),
    width: 360,
    height: 240,
    getContext: () => canvasCtxStub,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 240 }),
  };
  (canvasCtxStub as unknown as { canvas: typeof canvasEl }).canvas = canvasEl;
  byId.set("diwaCanvas", canvasEl);

  const makeSvgEl = (tag: string) => ({
    ...makeEl(tag),
    setAttribute: () => {},
  });

  let nowMs = 0;
  let nextRafId = 1;
  const rafQueue = new Map<number, (ts: number) => void>();
  const storageMap = new Map<string, string>();
  const sandbox: Record<string, unknown> = {
    document: {
      getElementById: (id: string) => byId.get(id) ?? makeEl("div"),
      createElement: (tag: string) => makeEl(tag),
      createElementNS: (_ns: string, tag: string) => makeSvgEl(tag),
      querySelector: () => null,
      body: { appendChild: () => {} },
    },
    window: { addEventListener: () => {} },
    performance: { now: () => nowMs },
    localStorage: {
      getItem: (k: string) => (storageMap.has(k) ? storageMap.get(k)! : null),
      setItem: (k: string, v: string) => {
        storageMap.set(k, String(v));
      },
      removeItem: (k: string) => {
        storageMap.delete(k);
      },
    },
    requestAnimationFrame: (cb: (ts: number) => void) => {
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (id: number) => {
      rafQueue.delete(id);
    },
    Image: class {},
    setTimeout: (fn: (...args: unknown[]) => void, ms?: number, ...rest: unknown[]) =>
      (ms ?? 0) >= 1000 ? 0 : setTimeout(fn, ms, ...rest),
    clearTimeout,
    setInterval,
    clearInterval,
    URL,
    Blob,
    TextEncoder,
    TextDecoder,
    atob,
    btoa,
    console,
  };
  nodeVm.runInNewContext(match[1], sandbox);
  const outChildren = byId.get("out")!.children;
  const appChildren = byId.get("app")!.children;
  const items = appChildren.length > 0 ? appChildren : outChildren;
  return {
    texts: items.map((c) => c.textContent),
    colors: items.map((c) => c.style?.color ?? ""),
    elements: createdElements,
    liveChildren: () => (byId.get("app")!.children.length > 0 ? byId.get("app")!.children : byId.get("out")!.children),
    stepAnimationFrames: (count = 1, stepMs = 40) => {
      for (let f = 0; f < count; f++) {
        nowMs += stepMs;
        const pending = Array.from(rafQueue.entries());
        rafQueue.clear();
        for (const [, cb] of pending) cb(nowMs);
      }
    },
    submitPrompt: (value: string) => {
      byId.get("promptInput")!.value = value;
      byId.get("promptForm")!.listeners.submit?.[0]?.({ preventDefault: () => {} });
    },
  };
}

test("generated Console and Website .html execute basahin/buksan/isulat/listahan/talaan/takbo_linux/gawa/punta/takbo/tulong/kung_hindi/huminto/balik cleanly in browser JS", () => {
  const consoleSource = [
    'takbo_linux("mkdir proj && cd proj && echo Kamusta > hello.txt")',
    'baryabol f = buksan("note.txt", "w")',
    'isulat(f, "Offline")',
    'baryabol items = listahan("A", "B")',
    'baryabol rec = talaan("hp", 50)',
    "gawa dagdag x",
    "    balik x + 10",
    "baryabol i = 0",
    "habang i < 5",
    "    i += 1",
    "    kung i == 2",
    "        huminto",
    "kung rec.hp > 100",
    '    ipakita "Hindi"',
    "kung_hindi",
    '    ipakita basahin("hello.txt") + "|" + basahin(f) + "|" + items[1] + "|" + gawing_teksto takbo("dagdag", 5) + "|" + gawing_teksto i',
    'baryabol helpTxt = tulong("buksan")',
    'ipakita contains(helpTxt, "buksan")',
    'punta("..")',
    'ipakita takbo_linux("pwd")',
  ].join("\n");

  const consoleArtifact = compileDiwaFileToTarget("test.diwa", consoleSource, "web", { webMode: "console" });
  assert.equal(consoleArtifact.success, true, consoleArtifact.previewText);
  const consoleOut = runHtmlScriptInDomStub(String(consoleArtifact.content));
  assert.deepEqual(consoleOut.texts, ["Kamusta|Offline|B|15|2", "true", "/home/diwa"]);

  const webSource = [
    "eksena Website",
    'pamagat "Linux at File"',
    'kulay "green"',
    'isulat("greet.txt", "Mabuhay Web")',
    'talata basahin("greet.txt")',
    'kulay "white"',
  ].join("\n");
  const webArtifact = compileDiwaFileToTarget("site.diwa", webSource, "web", { webMode: "website" });
  assert.equal(webArtifact.success, true, webArtifact.previewText);
  const webOut = runHtmlScriptInDomStub(String(webArtifact.content));
  assert.deepEqual(webOut.texts, ["Linux at File", "Mabuhay Web"]);
  assert.equal(webOut.colors[1], "#4ADE80");
});

test("generated .html help() output follows appLanguage (Tagalog vs English) in Console and Website modes", () => {
  const consoleSrc = [
    "help()",
    'print help("open")',
  ].join("\n");

  const enArtifact = compileDiwaFileToTarget("help-en.diwa", consoleSrc, "web", {
    webMode: "console",
    appLanguage: "en",
  });
  assert.equal(enArtifact.success, true, enArtifact.previewText);
  const enOut = runHtmlScriptInDomStub(String(enArtifact.content));
  assert.ok(enOut.texts[0].includes("Diwa Help (Core Commands)"));
  assert.ok(enOut.texts[1].includes("Opens a virtual file"));

  const tlArtifact = compileDiwaFileToTarget("help-tl.diwa", consoleSrc, "web", {
    webMode: "console",
    appLanguage: "tl",
  });
  assert.equal(tlArtifact.success, true, tlArtifact.previewText);
  const tlOut = runHtmlScriptInDomStub(String(tlArtifact.content));
  assert.ok(tlOut.texts[0].includes("Tulong sa Diwa"));
  assert.ok(tlOut.texts[1].includes("Nagbubukas ng virtual na file"));

  const webSrc = [
    "eksena Website",
    'pamagat "Help Check"',
    'talata help("else")',
  ].join("\n");
  const webEnArtifact = compileDiwaFileToTarget("site-help.diwa", webSrc, "web", {
    webMode: "website",
    appLanguage: "en",
  });
  assert.equal(webEnArtifact.success, true, webEnArtifact.previewText);
  const webEnOut = runHtmlScriptInDomStub(String(webEnArtifact.content));
  assert.equal(webEnOut.texts[0], "Help Check");
  assert.ok(webEnOut.texts[1].includes('The "else" branch'));
});

test("compileDiwaFileToTarget exports .app.diwa package and standalone .html runs new builtins offline", () => {
  const appBundle = compileDiwaFileToTarget(
    "app.diwa",
    'gamitin "lib.diwa"\nipakita tawag bati()',
    "app",
    {
      projectName: "Super App",
      dialect: "Tagalog",
      files: {
        "lib.diwa": 'gawa bati\n    ibalik "Mula sa app bundle!"',
      },
    }
  );
  assert.equal(appBundle.success, true, appBundle.previewText);
  assert.equal(appBundle.outputFilename, "app.app.diwa");
  const bundleStr = String(appBundle.content);
  assert.match(bundleStr, /DIWA APP FORMAT v1/);
  assert.match(bundleStr, /FILE: app\.diwa/);
  assert.match(bundleStr, /FILE: lib\.diwa/);

  // Re-compile exported .app.diwa directly
  const recompiled = compileDiwa(bundleStr);
  assert.equal(recompiled.success, true, recompiled.errors.map((e) => e.message).join("; "));

  const newBuiltinsSrc = [
    "proteksyon()",
    'baryabol nets = listahan_wifi()',
    'baryabol wres = konekta_wifi("DiwaLab-5G", "diwa2025")',
    'baryabol ver = bersyon_check()',
    'baryabol onlineV = kumuha_online("diwa://version")',
    'baryabol hashed = proteksyon("abc")',
    'baryabol urlOk = buksan_web("https://diwa.dev")',
    'gawa home\n    ipakita "OK"',
    'idagdag_sa_menu("Home", home)',
    'linis()',
    'kulay "#22c55e"',
    'ipakita "{bilang nets >= 3}:{wres.konektado}:{ver == onlineV}:{hiwain(hashed, 0, 8)}:{urlOk}"',
    'ipakita "{oras()}|{petsa()}"',
  ].join("\n");

  const webHtml = compileDiwaFileToTarget("app.diwa", newBuiltinsSrc, "web", {
    webMode: "console",
  });
  assert.equal(webHtml.success, true, webHtml.previewText);
  const out = runHtmlScriptInDomStub(String(webHtml.content));
  assert.equal(out.texts[0], "true:true:true:ba7816bf:https://diwa.dev");
  assert.equal(out.colors[0], "#22c55e");
  assert.match(out.texts[1], /^\d{2}:\d{2}:\d{2}\|\d{4}-\d{2}-\d{2}$/);
});

test("generated Console and Website .html execute **, ihagis, patunayan, ceil, tan, log, hanapin, nagsisimula_sa, nagtatapos_sa, and saklaw with VM parity", () => {
  const coreSrc = [
    "baryabol p = 2 ** 3 ** 2",
    "baryabol neg = -2 ** 2",
    "baryabol c = itaas(2.2)",
    "baryabol t = bilugin(tan(0) * 10)",
    "baryabol lg = bilugin(log(8, 2))",
    'baryabol idx = hanapin("Mabuhay Diwa", "Diwa")',
    'baryabol sw = nagsisimula_sa("diwa.app", "diwa")',
    'baryabol ew = nagtatapos_sa("diwa.app", ".app")',
    "baryabol rng = saklaw(1, 7, 2)",
    'baryabol dyn = takbo("pow", 3, 3)',
    'baryabol dynRng = takbo("saklaw", 2)',
    "subukan",
    '    ihagis "Sabog"',
    "saluhin err",
    "    subukan",
    '        patunayan 1 > 2, "Maling math"',
    "    saluhin aErr",
    '        ipakita "{p}:{neg}:{c}:{t}:{lg}:{idx}:{sw}:{ew}:{dyn}:{dynRng}:{rng}:{err}:{aErr}"',
  ].join("\n");

  const consoleHtml = compileDiwaFileToTarget("essentials.diwa", coreSrc, "web", {
    webMode: "console",
  });
  assert.equal(consoleHtml.success, true, consoleHtml.previewText);
  const consoleOut = runHtmlScriptInDomStub(String(consoleHtml.content));
  assert.deepEqual(consoleOut.texts, [
    "512:-4:3:0:3:8:true:true:27:[0,1]:[1,3,5]:Sabog:Maling math",
  ]);

  const webSrc = [
    "eksena Website",
    'pamagat "Core Check"',
    'baryabol lst = saklaw(3)',
    'baryabol found = hanapin(lst, 2)',
    'patunayan found == 2, "Missing index"',
    'talata "{2 ** 5}:{itaas(1.1)}:{nagsisimula_sa(\'diwa\', \'di\')}:{nagtatapos_sa(\'diwa\', \'wa\')}:{found}"',
  ].join("\n");

  const webHtml = compileDiwaFileToTarget("site-essentials.diwa", webSrc, "web", {
    webMode: "website",
  });
  assert.equal(webHtml.success, true, webHtml.previewText);
  const webOut = runHtmlScriptInDomStub(String(webHtml.content));
  assert.deepEqual(webOut.texts, ["Core Check", "32:2:true:true:2"]);
});

test("generated Console and Website .html support Canvas 2D, Physics, Music, Pointer, Charts, Notify and exclude camera/mic permissions", () => {
  const src = [
    'gumawa_canvas 300, 180, "#0f172a"',
    'linis_canvas "#0f172a"',
    'iguhit_kahon 10, 10, 30, 30, "#38bdf8", tama',
    'iguhit_bilog 80, 60, 14, "#f59e0b", tama',
    'iguhit_linya 0, 0, 80, 60, "#ffffff", 2',
    'iguhit_teksto "OK", 10, 50, "#f8fafc", 14',
    'iguhit_sprite "🚀", 40, 40, 24, 24, 0, mali, ""',
    'musika "adventure", 120, mali',
    "tigil_musika()",
    "baryabol b = pisika_galaw(talaan(\"x\", 0, \"y\", 170, \"vx\", 10, \"vy\", 0, \"w\", 20, \"h\", 20), 800, 0.05, 0.9, 180)",
    "baryabol cr = banggaan_kahon(0, 0, 20, 20, 10, 10, 20, 20)",
    "baryabol cc = banggaan_bilog(0, 0, 10, 12, 0, 5)",
    "baryabol lp = hagod(0, 100, 0.5)",
    "baryabol ds = layo(0, 0, 3, 4)",
    "baryabol ps = estado_mouse()",
    'paalala "Info", "Handa", "info", 0',
    'tsart "bar", ["A", "B"], [10, 20], "Ulat", "#f59e0b"',
    'ipakita "{b.grounded}:{cr}:{cc}:{lp}:{ds}:{pos_x()}:{pos_y()}:{nakapindot()}:{ps.down}"',
  ].join("\n");

  for (const mode of ["console", "website"] as const) {
    const code = mode === "website" ? `eksena Website\npamagat "Stage"\n${src}` : src;
    const artifact = compileDiwaFileToTarget(`stage-${mode}.diwa`, code, "web", { webMode: mode });
    assert.equal(artifact.success, true, artifact.previewText);
    const html = String(artifact.content);
    assert.doesNotMatch(html, /getUserMedia|mediaDevices|camera_start|mic_level|buksan_kamera|antas_mik/i);
    const out = runHtmlScriptInDomStub(html);
    const expectedLine = "true:true:true:50:5:0:0:false:false";
    assert.equal(out.texts[mode === "website" ? 1 : 0], expectedLine);
  }
});

test("generated HTML physicsStep handles config dict bounds/platforms/bounce and draw_sprite alpha/frames", () => {
  const src = [
    "gumawa_canvas 200, 160",
    'iguhit_sprite "🚀", 10, 10, 24, 24, 0, mali, "#f59e0b", 0.5, 1, 4, 1',
    'baryabol body = talaan("x", 95, "y", 82, "vx", 100, "vy", 120, "w", 20, "h", 20)',
    'baryabol cfg = talaan("min_x", 0, "max_x", 110, "max_y", 160, "bounce", 0.5, "gravity", 0, "platforms", [talaan("x", 60, "y", 104, "w", 60)])',
    "baryabol next = pisika_galaw(body, 0.05, cfg)",
    'baryabol restCfg = talaan("max_y", 160, "gravity", 0, "platforms", [talaan("x", 60, "y", 104, "w", 60)])',
    "baryabol landed = pisika_galaw(body, 0.05, restCfg)",
    'ipakita "{next.x}:{next.y}:{next.vx < 0}:{next.vy < 0}:{landed.grounded}"',
  ].join("\n");

  const artifact = compileDiwaFileToTarget("physics-v2.diwa", src, "web", { webMode: "console" });
  assert.equal(artifact.success, true, artifact.previewText);
  const out = runHtmlScriptInDomStub(String(artifact.content));
  assert.deepEqual(out.texts, ["90:84:true:true:true"]);
});

test("generated Console and Website .html support interactive parameterized pindutan, etiketa, baguhin_teksto, itakda_pindutan, and file:line errors", () => {
  const src = [
    "baryabol score = 0",
    "gawa boost amt",
    "    score += amt",
    '    baguhin_teksto("score-lbl", "Score: {score}", "green")',
    '    itakda_pindutan("boost-btn", "Done", tama)',
    'etiketa "score-lbl", "Score: 0", "white"',
    'pindutan("Boost +5", boost, [5], "boost-btn", mali)',
  ].join("\n");

  for (const mode of ["console", "website"] as const) {
    const artifact = compileDiwaFileToTarget(`ui-${mode}.diwa`, src, "web", { webMode: mode });
    assert.equal(artifact.success, true, artifact.previewText);
    const out = runHtmlScriptInDomStub(String(artifact.content));
    const lblEl = out.elements.find((e) => e.dataset.diwaUiId === "score-lbl");
    const btnEl = out.elements.find((e) => e.dataset.diwaUiId === "boost-btn");
    assert.ok(lblEl, `Missing etiketa element in ${mode} mode`);
    assert.ok(btnEl, `Missing pindutan button in ${mode} mode`);
    assert.equal(lblEl.textContent, "Score: 0");
    assert.equal(btnEl.textContent, "Boost +5");
    assert.equal(btnEl.disabled, false);

    btnEl.listeners.click?.[0]?.();
    assert.equal(lblEl.textContent, "Score: 5");
    assert.equal(lblEl.style.color, "#4ADE80");
    assert.equal(btnEl.textContent, "Done");
    assert.equal(btnEl.disabled, true);
  }

  const errMain = 'gamitin "helper.diwa" bilang h\nipakita h.boom()';
  const errHelper = "// line 1\ngawa boom\n    ibalik 1 / 0";
  const errArtifact = compileDiwaFileToTarget("main.diwa", errMain, "web", {
    webMode: "console",
    files: { "helper.diwa": errHelper },
  });
  assert.equal(errArtifact.success, true);
  const errOut = runHtmlScriptInDomStub(String(errArtifact.content));
  assert.ok(errOut.texts.some((t) => t.includes("helper.diwa:3")), `Expected helper.diwa:3 in ${errOut.texts.join(" | ")}`);
});

test("analyzeTargetCompatibility detects canvas/webUi/audio/input features on headless native targets", () => {
  const interactive = compileDiwa([
    "gumawa_canvas 320, 200",
    'tunog "laser"',
    "baryabol k = nakapindot_teklado()",
    'etiketa "hud", "Ready"',
  ].join("\n"));
  assert.equal(interactive.success, true);

  const linuxReport = analyzeTargetCompatibility(interactive, "linux");
  assert.equal(linuxReport.compatible, false);
  assert.deepEqual(linuxReport.features, ["canvas", "webUi", "audio", "input"]);
  assert.equal(linuxReport.recommendedTarget, "web");

  const wasmReport = analyzeTargetCompatibility(interactive, "wasm");
  assert.equal(wasmReport.compatible, false);

  const webReport = analyzeTargetCompatibility(interactive, "web");
  assert.equal(webReport.compatible, true);
  assert.deepEqual(webReport.features, []);

  const pureMath = compileDiwa('baryabol x = 2 + 3\nipakita x');
  assert.equal(pureMath.success, true);
  const nativeMath = analyzeTargetCompatibility(pureMath, "windows");
  assert.equal(nativeMath.compatible, true);
  assert.deepEqual(nativeMath.features, []);
});

test("perya-fps-shooter example compiles to interactive Website .html and preserves buy/baon buttons across 30fps animation frames", () => {
  const perya = DIWA_EXAMPLES.find((e) => e.id === "perya-fps-shooter");
  assert.ok(perya);
  const artifact = compileDiwaFileToTarget("perya.diwa", perya.code, "web", { webMode: "website" });
  assert.equal(artifact.success, true, artifact.previewText);
  const out = runHtmlScriptInDomStub(String(artifact.content));
  assert.equal(out.texts[0], "🎯 Perya (1st-Person Shooter)");
  const hud = out.liveChildren().find((e) => e.dataset.diwaUiId === "perya_hud");
  assert.ok(hud);
  assert.match(hud.textContent, /Pitaka: ₱50 \| Bala: 0 \| Puntos: 0/);
  const buyBtn = out.liveChildren().find((e) => e.dataset.diwaUiId === "btn_bili");
  const baonBtn = out.liveChildren().find((e) => e.dataset.diwaUiId === "btn_baon");
  assert.ok(buyBtn);
  assert.ok(baonBtn);

  // Step 30fps animation frames (laro_tick) and ensure DOM nodes are NOT destroyed/recreated
  out.stepAnimationFrames(5, 40);
  assert.equal(out.liveChildren().find((e) => e.dataset.diwaUiId === "btn_bili"), buyBtn);
  assert.equal(out.liveChildren().find((e) => e.dataset.diwaUiId === "btn_baon"), baonBtn);
  assert.equal(out.liveChildren().find((e) => e.dataset.diwaUiId === "perya_hud"), hud);

  buyBtn.listeners.click?.[0]?.();
  assert.match(hud.textContent, /Pitaka: ₱40 \| Bala: 10 \| Puntos: 0/);

  // Drain wallet, verify disabled, then step animation and top up ₱50 baon
  for (let k = 0; k < 4; k++) {
    out.stepAnimationFrames(1, 40);
    buyBtn.listeners.click?.[0]?.();
  }
  assert.match(hud.textContent, /Pitaka: ₱0 \| Bala: 50 \| Puntos: 0/);
  assert.equal(buyBtn.disabled, true);

  out.stepAnimationFrames(2, 40);
  baonBtn.listeners.click?.[0]?.();
  assert.match(hud.textContent, /Pitaka: ₱50 \| Bala: 50 \| Puntos: 0/);
  assert.equal(buyBtn.disabled, false);

  buyBtn.listeners.click?.[0]?.();
  assert.match(hud.textContent, /Pitaka: ₱40 \| Bala: 60 \| Puntos: 0/);
});

test("exported HTML executes first-class functions, lexical closures, higher-order callbacks, and closure pindutan/buhayin", () => {
  const src = [
    "gawa make_acc init",
    "    baryabol n = init",
    "    gawa add x",
    "        n += x",
    "        ibalik n",
    "    ibalik add",
    "",
    "gawa twice f, v",
    "    ibalik f(v) + f(v)",
    "",
    "baryabol a = make_acc(5)",
    'etiketa "closure_res", "{twice(a, 3)}", "white"',
    "gawa on_btn amt",
    "    baryabol next = a(amt)",
    '    baguhin_teksto("closure_res", "N={next}", "green")',
    'pindutan("Add", on_btn, [4], "btn_closure", mali)',
    "baryabol ticks = 0",
    "gawa tick_fn dt",
    "    ticks += 1",
    "buhayin tick_fn, 30",
  ].join("\n");

  const artifact = compileDiwaFileToTarget("closures.diwa", src, "web", { webMode: "website" });
  assert.equal(artifact.success, true, artifact.previewText);
  const out = runHtmlScriptInDomStub(String(artifact.content));
  const lbl = out.liveChildren().find((e) => e.dataset.diwaUiId === "closure_res");
  const btn = out.liveChildren().find((e) => e.dataset.diwaUiId === "btn_closure");
  assert.ok(lbl);
  assert.ok(btn);
  assert.equal(lbl.textContent, "19");

  out.stepAnimationFrames(3, 34);
  btn.listeners.click?.[0]?.();
  assert.equal(lbl.textContent, "N=15");
});

test("exported HTML handles dynamic animate_loop dispatch and isolates locals after callback runtime errors", () => {
  const src = [
    "baryabol ticks = 0",
    "gawa step_anim dt",
    "    ticks += 1",
    '    baguhin_teksto("anim_lbl", "T={ticks}")',
    'etiketa "anim_lbl", "T=0"',
    'takbo("animate_loop", step_anim, 30)',
  ].join("\n");

  const artifact = compileDiwaFileToTarget("anim_dyn.diwa", src, "web", { webMode: "website" });
  assert.equal(artifact.success, true, artifact.previewText);
  const out = runHtmlScriptInDomStub(String(artifact.content));
  out.stepAnimationFrames(2, 40);
  const animLbl = out.liveChildren().find((e) => e.dataset.diwaUiId === "anim_lbl");
  assert.equal(animLbl?.textContent, "T=2");

  const errSrc = [
    'etiketa "ok_lbl", "init"',
    "gawa crash_tick dt",
    "    baryabol x = 999",
    "    baryabol crash = 1 / 0",
    "    ibalik crash",
    "gawa ask_flow",
    "    baryabol x = 10",
    '    baryabol ans = magtanong "Go?"',
    '    baguhin_teksto("ok_lbl", "X={x}:{ans}")',
    'takbo("animate_loop", crash_tick, 30)',
    "ask_flow()",
  ].join("\n");

  const errArtifact = compileDiwaFileToTarget("err_loc.diwa", errSrc, "web", { webMode: "website" });
  assert.equal(errArtifact.success, true, errArtifact.previewText);
  const errOut = runHtmlScriptInDomStub(String(errArtifact.content));
  errOut.stepAnimationFrames(1, 40);
  errOut.submitPrompt("hi");
  const okLbl = errOut.liveChildren().find((e) => e.dataset.diwaUiId === "ok_lbl");
  assert.equal(okLbl?.textContent, "X=10:hi");
});



