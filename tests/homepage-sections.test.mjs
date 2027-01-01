import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeHomepageSections } from "../src/data/siteDefaults.ts";
test("legacy testimony section becomes faith in action without changing visibility or order", () => {
  const original = [
    { id: "paths", enabled: true },
    { id: "testimonies", enabled: false },
    { id: "newsletter", enabled: true },
  ];
  const result = normalizeHomepageSections(original);
  assert.deepEqual(result, [
    { id: "paths", enabled: true },
    { id: "action", enabled: false },
    { id: "newsletter", enabled: true },
  ]);
  assert.equal(original[1].id, "testimonies");
  assert.equal(
    normalizeHomepageSections([
      { id: "testimonies", enabled: true },
      { id: "action", enabled: true },
    ]).length,
    1,
  );
});
