const test = require("node:test");
const assert = require("node:assert/strict");
const Astronomy = require("../frontend/vendor/astronomy.min.js");
const Stars = require("../frontend/stars.js");
globalThis.Stars = Stars;
Object.assign(globalThis, require("../frontend/constellation.js"));
globalThis.Creatures = require("../frontend/creatures.js");
Stars.use(require("../frontend/data/stars.json"));

const NAMES = "A Jo Mia Theo Eshita Ada Ben Zoë Hugo Aarav Mei-Ling रवि".split(
  " ",
);

test("every letter gets a real star of its own", () => {
  for (const name of NAMES) {
    const it = Stars.of(name);
    assert.ok(it, name);
    assert.equal(new Set(it.laid.stars).size, it.stars.length, name);
    for (const s of it.stars) {
      assert.ok(s.name && s.far > 0 && s.star.mag <= 6, `${name}: ${s.name}`);
      assert.ok(Math.abs(s.star.at.reduce((a, x) => a + x * x, 0) - 1) < 1e-6);
    }
    assert.ok(it.lands.length && it.bright.name);
  }
});

test("letters are shown the way they were typed", () =>
  assert.equal(
    Stars.of("Theo")
      .stars.map((s) => s.letter)
      .join(""),
    "Theo",
  ));

test("the same name always gets the same stars", () => {
  const names = (n) =>
    Stars.of(n)
      .stars.map((s) => s.name)
      .join();
  const once = names("Mia");
  names("Ben");
  assert.equal(names("Mia"), once);
});

test("a star is overhead where an almanac says it is", () => {
  const at = new Date("2026-03-01T21:00:00Z");
  for (const [lat, lon] of [
    [51.5, -0.1],
    [-33.9, 151.2],
    [22.6, 88.4],
  ])
    for (const s of Stars.list.slice(0, 20)) {
      const [ra, dec] = [s.row[0] / 15, s.row[1]],
        turn =
          (Astronomy.SiderealTime(at) + lon / 15 - ra) * 15 * (Math.PI / 180),
        φ = (lat * Math.PI) / 180,
        δ = (dec * Math.PI) / 180,
        high =
          (Math.asin(
            Math.sin(φ) * Math.sin(δ) +
              Math.cos(φ) * Math.cos(δ) * Math.cos(turn),
          ) *
            180) /
          Math.PI;
      const ours = Stars.height(Stars.overhead(s.at, at.getTime(), [lat, lon]));
      assert.ok(Math.abs(ours - high) < 0.5, `${s.row[9]} ${ours} ${high}`);
    }
});

test("it says when to go out and look, and only after dark", () => {
  const now = Date.UTC(2026, 0, 10, 12);
  for (const name of NAMES) {
    const night = Stars.when(Stars.of(name).at, [22.6, 88.4], now);
    if (!night) continue;
    assert.ok(night.up > 5 && night.days < 372, name);
    const sun = Stars.overhead(Stars.sun(night.when), night.when, [22.6, 88.4]);
    assert.ok(Stars.height(sun) < 0, name);
  }
});
