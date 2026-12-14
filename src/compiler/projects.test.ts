import assert from "node:assert/strict";
import test from "node:test";
import { DIWA_EXAMPLES } from "./examples.ts";
import { compileDiwa } from "./index.ts";
import {
  addFileToProject,
  buildMultiFileStarter,
  buildProjectFilesMap,
  type DiwaProject,
  getProjectActiveFile,
  getProjectEntryFile,
  getProjectFiles,
  isDiwaAppBundle,
  normalizeProject,
  parseDiwaAppBundle,
  removeFileFromProject,
  renameProjectFile,
  serializeProjectAsAppDiwa,
  setProjectEntryFile,
  updateProjectFileCode,
} from "./projects.ts";
import { runConsoleProgram } from "./vm.ts";

test("normalizeProject migrates legacy single-file project to multi-file layout cleanly", () => {
  const legacy: DiwaProject = {
    id: "legacy-1",
    name: "Lumang Laro",
    dialect: "Tagalog",
    code: 'ipakita "Kumusta"',
    updatedAt: 1000,
  };
  const norm = normalizeProject(legacy);
  assert.equal(norm.files?.length, 1);
  assert.equal(norm.files?.[0].name, "main.diwa");
  assert.equal(norm.files?.[0].code, 'ipakita "Kumusta"');
  assert.equal(getProjectEntryFile(norm).name, "main.diwa");
  assert.equal(getProjectActiveFile(norm).name, "main.diwa");
});

test("buildMultiFileStarter creates valid multi-file starter projects across dialects", () => {
  for (const dialect of ["Tagalog", "English", "Español", "日本語"] as const) {
    const starter = buildMultiFileStarter(dialect, "TestApp", true);
    assert.equal(starter.files.length, 2);
    const proj: DiwaProject = {
      id: `p-${dialect}`,
      name: "TestApp",
      dialect,
      ...starter,
      updatedAt: 1,
    };
    const entry = getProjectEntryFile(proj);
    const filesMap = buildProjectFilesMap(proj, [], entry.id);
    const compiled = compileDiwa(entry.code, { files: filesMap });
    assert.equal(
      compiled.success,
      true,
      `${dialect} starter failed: ${compiled.errors.map((e) => e.message).join("; ")}`
    );
    const run = runConsoleProgram(compiled.bytecode!);
    assert.equal(run.error, null);
    assert.ok(run.logs.length >= 1);
  }
});

test("addFileToProject, renameProjectFile, setProjectEntryFile, updateProjectFileCode, and removeFileFromProject work with gamitin", () => {
  const base = normalizeProject({
    id: "proj-rpg",
    name: "Kastilyo",
    dialect: "Tagalog",
    code: 'gamitin "sandata.diwa"\nipakita tawag lakas_ng_espada',
    updatedAt: 100,
  });

  const { project: withWeapons, createdFile } = addFileToProject(
    base,
    "sandata",
    "gawa lakas_ng_espada\n    ibalik 42\n"
  );
  assert.equal(createdFile.name, "sandata.diwa");
  assert.equal(getProjectFiles(withWeapons).length, 2);

  const entry = getProjectEntryFile(withWeapons);
  const filesMap = buildProjectFilesMap(withWeapons, [], entry.id);
  const compiled = compileDiwa(entry.code, { files: filesMap });
  assert.equal(compiled.success, true, compiled.errors.map((e) => e.message).join("; "));
  const run = runConsoleProgram(compiled.bytecode!);
  assert.deepEqual(run.logs, ["42"]);

  const renamed = renameProjectFile(withWeapons, createdFile.id, "kagamitan");
  assert.equal(getProjectFiles(renamed)[1].name, "kagamitan.diwa");

  const updated = updateProjectFileCode(renamed, entry.id, 'gamitin "kagamitan.diwa"\nipakita tawag lakas_ng_espada');
  assert.ok(updated.code.includes("kagamitan.diwa"));

  const switchedEntry = setProjectEntryFile(updated, createdFile.id);
  assert.equal(getProjectEntryFile(switchedEntry).id, createdFile.id);

  const removed = removeFileFromProject(switchedEntry, entry.id);
  assert.equal(getProjectFiles(removed).length, 1);

  // Refuses to delete the last remaining file
  const stillOne = removeFileFromProject(removed, getProjectFiles(removed)[0].id);
  assert.equal(getProjectFiles(stillOne).length, 1);
});

test("DIWA_EXAMPLES multi-file-rpg-gamitin compiles and executes all module files", () => {
  const ex = DIWA_EXAMPLES.find((e) => e.id === "multi-file-rpg-gamitin");
  assert.ok(ex);
  assert.ok(ex.files && ex.files.length === 3);

  const fileMap: Record<string, string> = {};
  for (const f of ex.files.slice(1)) {
    fileMap[f.name] = f.code;
  }
  const compiled = compileDiwa(ex.files[0].code, { files: fileMap });
  assert.equal(compiled.success, true, compiled.errors.map((e) => e.message).join("; "));
  const run = runConsoleProgram(compiled.bytecode!);
  assert.equal(run.error, null);
  assert.deepEqual(run.logs, [
    "=== BAYANI ===",
    "Lakan | HP: 120 | Ginto: 80",
    "Presyo ng Espada: 45 ginto",
    "Binili ang Espada! Natirang ginto: 35",
  ]);
});

test("app.diwa format supports starter generation, serialization/parsing roundtrip, and direct compilation", () => {
  const starter = buildMultiFileStarter("Tagalog", "DiwaHub", true, "app.diwa");
  assert.equal(starter.files[0].name, "app.diwa");
  assert.equal(starter.files[1].name, "gamit.diwa");

  const proj: DiwaProject = {
    id: "app-proj-1",
    name: "DiwaHub",
    dialect: "Tagalog",
    ...starter,
    updatedAt: 500,
  };
  const bundled = serializeProjectAsAppDiwa(proj);
  assert.equal(isDiwaAppBundle(bundled), true);

  const parsed = parseDiwaAppBundle(bundled);
  assert.ok(parsed);
  assert.equal(parsed.appName, "DiwaHub");
  assert.equal(parsed.entryName, "app.diwa");
  assert.equal(parsed.files.length, 2);

  // compileDiwa should unpack and compile # === DIWA APP FORMAT v1 === bundles directly
  const compiled = compileDiwa(bundled);
  assert.equal(compiled.success, true, compiled.errors.map((e) => e.message).join("; "));
  const run = runConsoleProgram(compiled.bytecode!);
  assert.equal(run.error, null);
  assert.deepEqual(run.logs, ["Mabuhay, Lakan!", "HP: 100"]);

  // Verify the built-in app.diwa showcase example compiles cleanly
  const hubExample = DIWA_EXAMPLES.find((e) => e.id === "diwa-app-format-hub");
  assert.ok(hubExample?.files && hubExample.files.length === 2);
  const hubCompiled = compileDiwa(hubExample.files[0].code, {
    files: { [hubExample.files[1].name]: hubExample.files[1].code },
  });
  assert.equal(hubCompiled.success, true, hubCompiled.errors.map((e) => e.message).join("; "));
});

