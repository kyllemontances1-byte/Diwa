import assert from "node:assert/strict";
import test from "node:test";
import {
  buildImportedProject,
  detectDialectFromSource,
  isSupportedDiwaFilename,
  sanitizeDiwaDownloadName,
  stripDiwaExtension,
} from "./fileTransfer.ts";
import type { DiwaProject } from "./projects.ts";

test("isSupportedDiwaFilename accepts .diwa and .txt case-insensitively", () => {
  assert.equal(isSupportedDiwaFilename("bayani.diwa"), true);
  assert.equal(isSupportedDiwaFilename("MAIN.DIWA"), true);
  assert.equal(isSupportedDiwaFilename("notes.txt"), true);
  assert.equal(isSupportedDiwaFilename("script.js"), false);
  assert.equal(isSupportedDiwaFilename("archive.zip"), false);
});

test("stripDiwaExtension removes extensions and handles paths cleanly", () => {
  assert.equal(stripDiwaExtension("C:\\scripts\\Bayani RPG.diwa"), "Bayani RPG");
  assert.equal(stripDiwaExtension("C:\\scripts\\portal.app.diwa"), "portal");
  assert.equal(stripDiwaExtension("/home/user/hello.txt"), "hello");
  assert.equal(stripDiwaExtension(".diwa"), "Imported Script");
});

test("sanitizeDiwaDownloadName produces clean .diwa filenames", () => {
  assert.equal(
    sanitizeDiwaDownloadName("Kumusta Mundo (Basics)"),
    "kumusta-mundo-basics.diwa"
  );
  assert.equal(sanitizeDiwaDownloadName("hero_script.diwa"), "hero_script.diwa");
  assert.equal(sanitizeDiwaDownloadName("   "), "diwa-script.diwa");
});

test("detectDialectFromSource classifies Tagalog, English, Taglish, Spanish, and Japanese", () => {
  assert.equal(detectDialectFromSource('baryabol x = 1\nipakita x'), "Tagalog");
  assert.equal(detectDialectFromSource('let x = 1\nprint x'), "English");
  assert.equal(detectDialectFromSource('baryabol x = 1\nprint x'), "Taglish");
  assert.equal(detectDialectFromSource('variable x = 1\nmostrar x'), "Español");
  assert.equal(detectDialectFromSource('hensu x = 1\nhyouji x'), "日本語");
});

test("buildImportedProject normalizes line endings and deduplicates existing project names", () => {
  const existing: DiwaProject[] = [
    {
      id: "p1",
      name: "Demo",
      dialect: "Tagalog",
      code: "",
      updatedAt: 100,
    },
  ];
  const created = buildImportedProject("Demo.diwa", "let x = 5\r\nprint x\r", existing);
  assert.equal(created.name, "Demo (2)");
  assert.equal(created.dialect, "English");
  assert.equal(created.code, "let x = 5\nprint x\n");
  assert.ok(created.id.startsWith("proj-"));
});

test("buildImportedProject preserves app.diwa entry filenames and unpacks app.diwa multi-file bundles", () => {
  const singleApp = buildImportedProject("app.diwa", 'ipakita "App Entry"', []);
  assert.equal(singleApp.files?.[0].name, "app.diwa");

  const bundleSource = [
    "# === DIWA APP FORMAT v1 ===",
    "# @app-name: Bayan App",
    "# @app-dialect: Tagalog",
    "# @app-entry: app.diwa",
    "# @app-version: 2.1.0",
    "",
    "# === FILE: app.diwa ===",
    'gamitin "helper.diwa"',
    'ipakita tawag ping()',
    "",
    "# === FILE: helper.diwa ===",
    "gawa ping",
    '    ibalik "pong"',
    "",
  ].join("\n");

  const unpacked = buildImportedProject("bayan.app.diwa", bundleSource, []);
  assert.equal(unpacked.name, "Bayan App");
  assert.equal(unpacked.files?.length, 2);
  assert.equal(unpacked.files?.[0].name, "app.diwa");
  assert.equal(unpacked.files?.[1].name, "helper.diwa");
});

test("buildImportedProject preserves embedded assets from .app.diwa multi-file bundles", () => {
  const svgDataUrl =
    "data:image/svg+xml;base64," +
    Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16"/></svg>').toString("base64");
  const bundleSource = [
    "# === DIWA APP FORMAT v1 ===",
    "# @app-name: Sprite Bundle",
    "# @app-dialect: Tagalog",
    "# @app-entry: app.diwa",
    "# @app-version: 2.1.0",
    "",
    "# === FILE: app.diwa ===",
    'ipakita "Sprites"',
    "",
    "# === ASSET: hero.svg ===",
    svgDataUrl,
    "",
  ].join("\n");

  const imported = buildImportedProject("sprite.app.diwa", bundleSource, []);
  assert.equal(imported.assets?.length, 1);
  assert.equal(imported.assets?.[0].name, "hero.svg");
  assert.equal(imported.assets?.[0].mimeType, "image/svg+xml");
  assert.equal(imported.assets?.[0].dataUrl, svgDataUrl);
});


