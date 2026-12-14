import assert from "node:assert/strict";
import test from "node:test";
import { DIWA_QUESTS, verifyQuestSolution } from "./quests.ts";
import { encodeShareHash, decodeShareHash, materializeSharedProject } from "./shareLink.ts";
import { normalizeProject, addAssetToProject, PRO_SPRITE_PRESETS } from "./projects.ts";

test("DIWA_QUESTS contains 9 progressive quests whose starters fail and solutions pass", () => {
  assert.equal(DIWA_QUESTS.length, 9);

  // Verify every starter fails initially so learners must solve it
  for (const q of DIWA_QUESTS) {
    const starterRes = q.verify(q.starterCode);
    assert.equal(
      starterRes.passed,
      false,
      `Expected starter for ${q.id} to initially fail verification, but it passed`
    );
  }

  const solutions: Record<string, string> = {
    "quest-variables": [
      'baryabol teksto hero = "Lakan"',
      "baryabol numero score = 150",
      'ipakita "{hero} -> {score}"',
    ].join("\n"),
    "quest-loops": [
      "baryabol numero total = 0",
      "para_sa i mula 1 hanggang 10",
      "    kung (i % 2) == 0",
      "        total += i",
      'ipakita "Total: {total}"',
    ].join("\n"),
    "quest-functions": [
      "gawa kuwadrado n",
      "    ibalik n * n",
      "baryabol result = tawag kuwadrado 9",
      'ipakita "9 squared = {result}"',
    ].join("\n"),
    "quest-collections": [
      'baryabol listahan bag = ["espada", "kalasag", "potion"]',
      "baryabol talaan player = gumawa_talaan",
      'player name = "Amihan"',
      "player hp = 100",
      'ipakita "{player name} carries {haba(bag)} items"',
    ].join("\n"),
    "quest-fp-tests": [
      "gawa double_it n",
      "    ibalik n * 2",
      "gawa apply_twice cb x",
      "    ibalik cb(cb(x))",
      "baryabol answer = apply_twice(double_it, 3)",
      'subok "apply_twice doubles twice"',
      "    patunayan apply_twice(double_it, 3) == 12",
    ].join("\n"),
    "quest-canvas": [
      'baryabol ball = {"x": 180, "y": 40, "vx": 60, "vy": 0, "r": 14}',
      'linis_canvas "#090d16"',
      'ball = pisika_galaw(ball, 0.05, {"gravity": 320, "bounce": 0.8})',
      'iguhit_bilog ball.x, ball.y, ball.r, "#fbbf24"',
    ].join("\n"),
    "quest-match-control": [
      "gawa classify_role rank",
      "    piliin rank",
      '        kaso "knight", "paladin"',
      '            ibalik "warrior"',
      '        kaso "mage"',
      '            ibalik "mage"',
      "        iba_pa",
      '            ibalik "novice"',
      'baryabol hero_role = classify_role("knight")',
    ].join("\n"),
    "quest-try-catch": [
      "gawa safe_divide a b",
      "    subukan",
      "        ibalik a / b",
      "    saluhin err",
      "        ibalik 0",
      "baryabol safe_res = safe_divide(10, 0)",
    ].join("\n"),
    "quest-website": [
      "eksena Website",
      "baryabol numero clicks = 0",
      "gawa on_tap",
      "    clicks += 1",
      '    baguhin_teksto("counter-lbl", "Clicks: {clicks}")',
      'pamagat "Diwa Web Counter"',
      'etiketa "counter-lbl", "Clicks: 0"',
      'pindutan "Tap Me", on_tap',
    ].join("\n"),
  };

  for (const q of DIWA_QUESTS) {
    const sol = solutions[q.id];
    assert.ok(sol, `Missing solution test case for ${q.id}`);
    const res = verifyQuestSolution(q.id, sol);
    assert.equal(res.passed, true, `Expected ${q.id} solution to pass, got: ${res.feedback}`);
  }
});

test("shareLink roundtrip preserves multi-file project and offline assets", async () => {
  const base = normalizeProject({
    id: "proj-share-test",
    name: "Share Hero",
    dialect: "Tagalog",
    code: 'iguhit_sprite "asset:bayani.svg", 10, 10, 48, 48',
    updatedAt: 1000,
  });
  const withAsset = addAssetToProject(base, PRO_SPRITE_PRESETS[0].name, PRO_SPRITE_PRESETS[0].dataUrl);
  assert.equal(withAsset.ok, true);
  if (!withAsset.ok) return;

  const encoded = await encodeShareHash(withAsset.project);
  assert.equal(encoded.ok, true);
  if (!encoded.ok) return;

  const decoded = await decodeShareHash(encoded.hash);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;

  const materialized = materializeSharedProject(decoded.payload);
  assert.equal(materialized.name, "Share Hero");
  assert.equal(materialized.assets?.length, 1);
  assert.equal(materialized.assets?.[0].name, "bayani.svg");
});
