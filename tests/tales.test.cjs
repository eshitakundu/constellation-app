const test = require("node:test");
const assert = require("node:assert/strict");
const tales = require("../frontend/tales.js");
const { list } = require("../frontend/creatures.js");

test("every creature has a tale that fits its pages", () => {
  assert.deepEqual(Object.keys(tales).sort(), list.map((c) => c.id).sort());
  for (const [id, { title, pages }] of Object.entries(tales)) {
    assert.equal(pages.length, 6, id);
    assert.doesNotMatch(title, /[{}]/);
    // The first letter is painted, so it must be one.
    assert.match(pages[0], /^[A-Z]/, id);
    for (const page of pages) {
      assert.ok(page.split(/\s+/).length <= 48, `${id}: ${page}`);
      for (const [slot] of page.matchAll(/\{[^}]*\}/g))
        assert.match(
          slot,
          /^\{(name|friend|akind|stars|bright|place|when)\}$/,
          id,
        );
    }
    // It is the story of a constellation, so it had better mention one.
    const about = pages.filter((p) => /\{(stars|bright|place|when)\}/.test(p));
    assert.ok(about.length >= 2, `${id} is about its stars`);
    assert.ok(pages.join().includes("{friend}"), id);
    assert.ok(pages[4].includes("{name}"), `${id} has its name in the stars`);
  }
});
