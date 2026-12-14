import assert from "node:assert/strict";
import test from "node:test";
import { APP_LANGUAGE_OPTIONS } from "../settings/preferences.ts";
import {
  buildCommandCatalog,
  COMMAND_LIBRARY_COPY,
  extractCatalogLanguages,
  filterCommandCatalog,
  getCommandDescription,
} from "./commandCatalog.ts";
import { BUILTIN_ALIASES, POLYGLOT_KEYWORDS } from "./lexer.ts";

test("buildCommandCatalog derives keywords and builtins from lexer", () => {
  const catalog = buildCommandCatalog();
  assert.ok(catalog.length >= 30);

  const printCmd = catalog.find((c) => c.id === "bi:print");
  assert.ok(printCmd);
  assert.equal(printCmd.category, "Console I/O");
  assert.ok(printCmd.variants.some((v) => v.word === "ipakita" && v.lang === "Tagalog"));
  assert.ok(printCmd.variants.some((v) => v.word === "hyouji"));

  const whileCmd = catalog.find((c) => c.id === "kw:WHILE");
  assert.ok(whileCmd);
  assert.ok(whileCmd.variants.some((v) => v.word === "habang"));
});

test("every command has localized explanations in every supported DocLanguage", () => {
  const catalog = buildCommandCatalog();
  for (const item of catalog) {
    for (const opt of APP_LANGUAGE_OPTIONS) {
      const desc = getCommandDescription(item, opt.id);
      assert.ok(
        desc && desc.trim().length > 0,
        `Missing ${opt.id} explanation for command ${item.id}`
      );
      assert.ok(COMMAND_LIBRARY_COPY[opt.id].categories[item.category]);
    }
  }
});

test("filterCommandCatalog filters by query, category, language, and localized explanation", () => {
  const catalog = buildCommandCatalog();

  const byTagalogWord = filterCommandCatalog(catalog, "magtanong", "All", "All");
  assert.equal(byTagalogWord.length, 1);
  assert.equal(byTagalogWord[0].canonical, "input");

  const byJapaneseExplanation = filterCommandCatalog(catalog, "平方根", "All", "All", "ja");
  assert.equal(byJapaneseExplanation.length, 1);
  assert.equal(byJapaneseExplanation[0].canonical, "sqrt");

  const mathItems = filterCommandCatalog(catalog, "", "Math & Random", "All");
  assert.ok(mathItems.length >= 8);
  assert.ok(mathItems.every((i) => i.category === "Math & Random"));

  const spanishOnly = filterCommandCatalog(catalog, "", "All", "Español");
  assert.ok(spanishOnly.length > 0);
  assert.ok(spanishOnly.every((i) => i.variants.some((v) => v.lang === "Español")));
});

test("extractCatalogLanguages includes All and Tagalog", () => {
  const langs = extractCatalogLanguages(buildCommandCatalog());
  assert.equal(langs[0], "All");
  assert.ok(langs.includes("Tagalog"));
  assert.ok(langs.includes("English"));
});

test("command catalog includes string and list utilities with multilingual aliases", () => {
  const catalog = buildCommandCatalog();
  const expected = ["upper", "lower", "trim", "replace", "sort", "reverse"];
  for (const name of expected) {
    const item = catalog.find((c) => c.id === `bi:${name}`);
    assert.ok(item, `Expected builtin ${name} in command catalog`);
    assert.equal(item.category, "Lists & Dictionaries");
  }

  const sortSearch = filterCommandCatalog(catalog, "ayusin", "All", "All", "tl");
  assert.ok(sortSearch.some((c) => c.canonical === "sort"));

  const reverseSearch = filterCommandCatalog(catalog, "baligtarin", "All", "All", "en");
  assert.ok(reverseSearch.some((c) => c.canonical === "reverse"));
});

test("command catalog includes match, try/catch, type conversions, and rand_int", () => {
  const catalog = buildCommandCatalog();
  for (const id of ["kw:MATCH", "kw:CASE", "kw:DEFAULT", "kw:TRY", "kw:CATCH", "bi:to_number", "bi:to_text", "bi:rand_int"]) {
    const item = catalog.find((c) => c.id === id);
    assert.ok(item, `Expected command ${id} in catalog`);
  }
  assert.ok(filterCommandCatalog(catalog, "buong_tsamba", "All", "All").some((c) => c.canonical === "rand_int"));
  assert.ok(filterCommandCatalog(catalog, "saluhin", "All", "All").some((c) => c.id === "kw:CATCH"));
  assert.ok(filterCommandCatalog(catalog, "pinakamababa", "All", "All").some((c) => c.canonical === "min"));
  assert.ok(filterCommandCatalog(catalog, "bilugin", "All", "All").some((c) => c.canonical === "round"));
  assert.ok(filterCommandCatalog(catalog, "terbesar", "All", "Bahasa").some((c) => c.canonical === "max"));
});

test("command catalog includes all 13 new offline RPG, struct, import, range, audio, and save commands", () => {
  const catalog = buildCommandCatalog();
  const expectedIds = [
    "kw:STRUCT",
    "kw:NEW",
    "kw:IMPORT",
    "kw:FROM",
    "kw:TO",
    "kw:STEP",
    "kw:NULL:null",
    "bi:save_data",
    "bi:load_data",
    "bi:has_save",
    "bi:delete_save",
    "bi:export_save",
    "bi:import_save",
    "bi:to_json",
    "bi:from_json",
    "bi:clear_screen",
    "bi:wait",
    "bi:print_color",
    "bi:play_sound",
    "bi:get_key",
    "bi:type_of",
    "bi:pick_random",
    "bi:remove_at",
    "bi:delete_key",
    "bi:slice",
    "bi:repeat_text",
    "bi:progress_bar",
    "bi:time_now",
    "bi:date_now",
    "bi:timestamp_ms",
    "bi:start_timer",
    "bi:elapsed_ms",
  ];
  for (const id of expectedIds) {
    assert.ok(catalog.some((c) => c.id === id), `Expected command ${id} in catalog`);
  }
  assert.ok(filterCommandCatalog(catalog, "isave", "All", "All").some((c) => c.canonical === "save_data"));
  assert.ok(filterCommandCatalog(catalog, "tunog", "All", "All").some((c) => c.canonical === "play_sound"));
  assert.ok(filterCommandCatalog(catalog, "anyo", "All", "All").some((c) => c.id === "kw:STRUCT"));
});

test("command catalog documents basahin, listahan, buksan, isulat, takbo_linux, punta, takbo, tulong, kung_hindi, talaan, huminto, and balik", () => {
  const catalog = buildCommandCatalog();
  for (const id of [
    "bi:read",
    "bi:make_list",
    "bi:make_dict",
    "bi:open_file",
    "bi:write",
    "bi:run_linux",
    "bi:goto_target",
    "bi:run_fn",
    "bi:help",
    "kw:ELSE",
    "kw:BREAK",
    "kw:RETURN",
    "kw:FN",
  ]) {
    assert.ok(catalog.some((c) => c.id === id), `Expected ${id} in catalog`);
  }
  assert.ok(filterCommandCatalog(catalog, "takbo_linux", "All", "All").some((c) => c.canonical === "run_linux"));
  assert.ok(filterCommandCatalog(catalog, "tulong", "All", "All").some((c) => c.canonical === "help"));
  assert.ok(filterCommandCatalog(catalog, "kung_hindi", "All", "All").some((c) => c.id === "kw:ELSE"));
  assert.ok(filterCommandCatalog(catalog, "huminto", "All", "All").some((c) => c.id === "kw:BREAK"));
});

test("command catalog includes konekta_wifi, listahan_wifi, kumuha_online, i_unzip, buksan_web, menu, bersyon_check, oras, petsa, linis, and proteksyon", () => {
  const catalog = buildCommandCatalog();
  for (const id of [
    "bi:list_wifi",
    "bi:connect_wifi",
    "bi:fetch_online",
    "bi:unzip",
    "bi:open_web",
    "bi:add_menu_item",
    "bi:remove_menu_item",
    "bi:version_check",
    "bi:protect",
  ]) {
    assert.ok(catalog.some((c) => c.id === id), `Expected ${id} in catalog`);
  }
  assert.ok(filterCommandCatalog(catalog, "konekta_wifi", "All", "All").some((c) => c.canonical === "connect_wifi"));
  assert.ok(filterCommandCatalog(catalog, "i_unzip", "All", "All").some((c) => c.canonical === "unzip"));
  assert.ok(filterCommandCatalog(catalog, "proteksyon", "All", "All").some((c) => c.canonical === "protect"));
  assert.ok(filterCommandCatalog(catalog, "oras", "All", "All").some((c) => c.canonical === "time_now"));
  assert.ok(filterCommandCatalog(catalog, "petsa", "All", "All").some((c) => c.canonical === "date_now"));
  assert.ok(filterCommandCatalog(catalog, "linis", "All", "All").some((c) => c.canonical === "clear_screen"));
});

test("command catalog includes THROW, assert, pow, ceil, tan, log, index_of, starts_with, ends_with, and range", () => {
  const catalog = buildCommandCatalog();
  for (const id of [
    "kw:THROW",
    "bi:assert",
    "bi:pow",
    "bi:ceil",
    "bi:tan",
    "bi:log",
    "bi:index_of",
    "bi:starts_with",
    "bi:ends_with",
    "bi:range",
  ]) {
    assert.ok(catalog.some((c) => c.id === id), `Expected ${id} in catalog`);
  }
  assert.ok(filterCommandCatalog(catalog, "ihagis", "All", "All").some((c) => c.id === "kw:THROW"));
  assert.ok(filterCommandCatalog(catalog, "patunayan", "All", "All").some((c) => c.canonical === "assert"));
  assert.ok(filterCommandCatalog(catalog, "hanapin", "All", "All").some((c) => c.canonical === "index_of"));
  assert.ok(filterCommandCatalog(catalog, "saklaw", "All", "All").some((c) => c.canonical === "range"));
  assert.ok(filterCommandCatalog(catalog, "lakas", "All", "All").some((c) => c.canonical === "pow"));
  assert.ok(filterCommandCatalog(catalog, "itaas", "All", "All").some((c) => c.canonical === "ceil"));
  assert.ok(filterCommandCatalog(catalog, "nagsisimula_sa", "All", "All").some((c) => c.canonical === "starts_with"));
  assert.ok(filterCommandCatalog(catalog, "nagtatapos_sa", "All", "All").some((c) => c.canonical === "ends_with"));
});

test("command catalog covers 100% of lexer keywords and builtins and excludes camera/mic", () => {
  const catalog = buildCommandCatalog();
  const catalogIds = new Set(catalog.map((c) => c.id));

  for (const entry of Object.values(POLYGLOT_KEYWORDS)) {
    const key = entry.canonicalValue ? `${entry.type}:${entry.canonicalValue}` : entry.type;
    assert.ok(catalogIds.has(`kw:${key}`), `Keyword ${key} is missing from commandCatalog`);
  }

  for (const entry of Object.values(BUILTIN_ALIASES)) {
    assert.ok(
      catalogIds.has(`bi:${entry.canonical}`),
      `Builtin ${entry.canonical} is missing from commandCatalog`
    );
  }

  for (const removedBuiltin of ["camera_start", "camera_capture", "camera_stop", "mic_level", "mic_stop"]) {
    assert.equal(catalogIds.has(`bi:${removedBuiltin}`), false, `Removed builtin ${removedBuiltin} still in catalog`);
  }
  for (const removedAlias of ["buksan_kamera", "camera_start", "kumuha_larawan", "antas_mik", "mic_level"]) {
    assert.equal(BUILTIN_ALIASES[removedAlias], undefined, `Removed alias ${removedAlias} still in lexer`);
  }
});

test("command catalog documents Canvas 2D, Sprites, Animation, Physics, Music, Pointer, Charts, and Notifications", () => {
  const catalog = buildCommandCatalog();
  const canvasAndGameIds = [
    "bi:canvas_create",
    "bi:canvas_clear",
    "bi:draw_rect",
    "bi:draw_circle",
    "bi:draw_line",
    "bi:draw_text",
    "bi:draw_sprite",
    "bi:animate_loop",
    "bi:stop_animate",
    "bi:collide_rect",
    "bi:collide_circle",
    "bi:physics_step",
    "bi:lerp",
    "bi:distance",
    "bi:play_music",
    "bi:stop_music",
    "bi:pointer_state",
    "bi:mouse_x",
    "bi:mouse_y",
    "bi:is_pointer_down",
    "bi:notify",
    "bi:draw_chart",
  ];
  for (const id of canvasAndGameIds) {
    assert.ok(catalog.some((c) => c.id === id), `Expected ${id} in catalog`);
  }

  const canvasItems = filterCommandCatalog(catalog, "", "Canvas & Games", "All");
  assert.ok(canvasItems.length >= 19);
  assert.ok(filterCommandCatalog(catalog, "gumawa_canvas", "All", "All").some((c) => c.canonical === "canvas_create"));
  assert.ok(filterCommandCatalog(catalog, "pisika_galaw", "All", "All").some((c) => c.canonical === "physics_step"));
  assert.ok(filterCommandCatalog(catalog, "hagod", "All", "All").some((c) => c.canonical === "lerp"));
  assert.ok(filterCommandCatalog(catalog, "tsart", "All", "All").some((c) => c.canonical === "draw_chart"));
  assert.ok(filterCommandCatalog(catalog, "paalala", "All", "All").some((c) => c.canonical === "notify"));
});

