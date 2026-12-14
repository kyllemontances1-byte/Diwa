import assert from "node:assert/strict";
import test from "node:test";
import { APP_LANGUAGE_OPTIONS } from "../settings/preferences.ts";
import { getGuideBundle, GUIDE_CONTENT_BY_LANG } from "./guideContent.ts";

test("all supported languages have complete Guide & Help chapters and shortcuts", () => {
  const base = GUIDE_CONTENT_BY_LANG.en;
  for (const opt of APP_LANGUAGE_OPTIONS) {
    const bundle = getGuideBundle(opt.id);
    assert.ok(bundle.selectorLabel.trim().length > 0);
    assert.ok(bundle.shortcutsTitle.trim().length > 0);
    assert.equal(bundle.chapters.length, base.chapters.length);
    assert.equal(bundle.shortcuts.length, base.shortcuts.length);
    for (const ch of bundle.chapters) {
      assert.ok(ch.title.trim().length > 0);
      assert.ok(ch.body.trim().length > 0);
    }
    for (const sc of bundle.shortcuts) {
      assert.ok(sc.keys.trim().length > 0);
      assert.ok(sc.desc.trim().length > 0);
    }
  }
});
