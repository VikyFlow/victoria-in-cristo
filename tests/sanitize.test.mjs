import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeHtml, prepareArticle } from "../src/lib/sanitize.ts";
test("rich content retains readable markup and strips executable elements and URLs", () => {
  const result = sanitizeHtml(
    '<h2>Fede</h2><p onclick="alert(1)">Testo <strong>vero</strong></p><script>alert(1)</script><img src="javascript:alert(1)" onerror="alert(1)"><a href="javascript:alert(1)">link</a><iframe src="https://evil.test"></iframe><svg onload="alert(1)"></svg>',
  );
  assert.ok(result.includes("<h2>Fede</h2>"));
  assert.ok(result.includes("<strong>vero</strong>"));
  assert.doesNotMatch(
    result,
    /onclick|onerror|javascript:|<script|<iframe|<svg/,
  );
});
test("article headings get deterministic anchors after sanitization", () => {
  const result = prepareArticle(
    '<h2 onclick="evil()">Una domanda</h2><h3>Un passo</h3>',
  );
  assert.equal(result.headings.length, 2);
  assert.equal(result.headings[0].id, "sezione-1");
  assert.ok(result.html.includes('id="sezione-2"'));
  assert.doesNotMatch(result.html, /onclick/);
});
