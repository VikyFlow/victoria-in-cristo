import { test } from "node:test";
import assert from "node:assert/strict";
import { bibleReferenceUrl } from "../src/lib/bibleReferences.ts";
test("scripture references resolve to the preserved book/chapter/verse routes", () => {
  assert.equal(bibleReferenceUrl("Romani 1:19–20"), "/bibbia/romani/1/19");
  assert.equal(bibleReferenceUrl("1 Giovanni 1:8–9"), "/bibbia/1-giovanni/1/8");
  assert.equal(bibleReferenceUrl("Efesini 2:10"), "/bibbia/efesini/2/10");
  assert.equal(bibleReferenceUrl("Giovanni 3"), "/bibbia/giovanni/3");
  assert.equal(bibleReferenceUrl("Salmo 23:1"), "/bibbia/salmi/23/1");
  assert.equal(bibleReferenceUrl("Un riferimento da chiarire"), "/bibbia");
});
