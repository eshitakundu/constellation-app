const test = require("node:test");
const assert = require("node:assert/strict");
require("../frontend/creatures.js");
const { generateConstellation } = require("../frontend/constellation.js");
globalThis.generateConstellation = generateConstellation;
const { list, creatureFor, trace } = globalThis.Creatures;

test("a name always meets the same creature, whatever the capitals", () => {
  for (const name of ["Luna", "Zoë", "李雷", "🦊", "Mary Jane"]) {
    assert.deepEqual(creatureFor(name), creatureFor(name));
    assert.equal(creatureFor(name).id, creatureFor(name.toUpperCase()).id);
    for (const key of ["myth", "rises", "luck", "fears"])
      assert.ok(creatureFor(name)[key]);
  }
});
test("all twelve creatures turn up, and none takes over", () => {
  const count = {};
  for (let i = 0; i < 2400; i++) {
    const { id } = creatureFor(`${i.toString(26)}a${i}`);
    count[id] = (count[id] || 0) + 1;
  }
  assert.equal(list.length, 12);
  for (const { id } of list)
    assert.ok(count[id] > 120 && count[id] < 300, `${id} ${count[id]}`);
});
test("a name's stars sit along its creature, in order, and never on each other", () => {
  for (const { id } of list)
    for (const name of [
      "a",
      "aaaaaa",
      "Luna",
      "Hannah",
      "नमस्ते",
      "Josephine Baker",
    ]) {
      const { stars } = trace(name, id);
      assert.equal(stars.length, generateConstellation(name).stars.length);
      stars.forEach((s, i) => {
        assert.ok(
          s.x > -12 && s.x < 412 && s.y > -12 && s.y < 412,
          `${id} ${name}`,
        );
        if (i) assert.ok(s.at > stars[i - 1].at, `${id} ${name} order`);
      });
    }
});
