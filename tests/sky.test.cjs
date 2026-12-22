const test = require("node:test");
const assert = require("node:assert/strict");
const { skyAt, zonedDate } = require("../frontend/sky.js");
const data = require("../frontend/data/sky.json");
const cities = require("../frontend/data/cities.json");
const reference = require("./sky-reference.json");

// Undo the projection: point on the disc back to azimuth and altitude.
function horizontal([x, y]) {
  const r = Math.hypot(x, y);
  return [
    ((Math.atan2(-x, -y) * 180) / Math.PI + 360) % 360,
    90 - (2 * Math.atan(r) * 180) / Math.PI,
  ];
}
function separation([az1, alt1], [az2, alt2]) {
  const r = Math.PI / 180;
  const c =
    Math.sin(alt1 * r) * Math.sin(alt2 * r) +
    Math.cos(alt1 * r) * Math.cos(alt2 * r) * Math.cos((az1 - az2) * r);
  return Math.acos(Math.min(1, c)) / r;
}

test("stars, Moon, and Jupiter match Astropy within a tenth of a degree", () => {
  let checked = 0;
  for (const item of reference.cases) {
    const at = (list) =>
      skyAt(new Date(item.time), item.lat, item.lng, {
        stars: list,
        lines: [],
      });
    for (const [name, expected] of Object.entries(item.stars)) {
      const { stars } = at([[...reference.coordinates[name], 1]]);
      if (expected[1] < 0)
        assert.equal(stars.length, 0, `${name} is below the horizon`);
      else {
        const off = separation(horizontal(stars[0]), expected);
        assert.ok(off < 0.1, `${name} ${item.time} is off by ${off}`);
        checked++;
      }
    }
    const sky = at([]);
    assert.ok(Math.abs(sky.sunAltitude - item.sun[1]) < 0.1);
    assert.equal(Boolean(sky.moon), item.moon[1] > 0);
    if (sky.moon)
      assert.ok(separation(horizontal(sky.moon.point), item.moon) < 0.1);
    const jupiter = sky.planets.find((p) => p.name === "Jupiter");
    assert.equal(Boolean(jupiter), item.jupiter[1] > 0);
    if (jupiter)
      assert.ok(separation(horizontal(jupiter.point), item.jupiter) < 0.1);
  }
  assert.ok(checked >= 10);
});
test("the bundled catalogue holds the brightest stars in the right place", () => {
  assert.ok(data.stars.length > 4500);
  const [ra, dec, mag] = data.stars[0];
  assert.ok(
    Math.abs(((ra + 360) % 360) - 101.29) < 0.05 &&
      Math.abs(dec + 16.72) < 0.05 &&
      mag < -1,
  );
});
test("local times follow each place's own clock, including summer time", () => {
  const iso = (...a) =>
    zonedDate(...a)
      .toISOString()
      .slice(0, 16);
  assert.equal(iso("2016-06-12", "23:00", "Europe/Paris"), "2016-06-12T21:00");
  assert.equal(iso("2016-12-12", "23:00", "Europe/Paris"), "2016-12-12T22:00");
  assert.equal(iso("2024-02-14", "19:00", "Asia/Kolkata"), "2024-02-14T13:30");
  assert.equal(
    iso("2024-03-10", "03:30", "America/New_York"),
    "2024-03-10T07:30",
  );
  assert.equal(
    iso("2024-11-03", "00:30", "America/New_York"),
    "2024-11-03T04:30",
  );
  assert.equal(zonedDate("", "21:00", "UTC"), null);
});
test("every city has a unique label, sane coordinates, and a usable time zone", () => {
  const labels = new Set(cities.cities.map((c) => c[0]));
  assert.equal(labels.size, cities.cities.length);
  for (const [, lat, lng, zone] of cities.cities)
    assert.ok(
      Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && cities.zones[zone],
    );
  for (const zone of cities.zones)
    new Intl.DateTimeFormat("en", { timeZone: zone });
  for (const name of [
    "London, United Kingdom",
    "Kolkata, India",
    "Paris, France",
  ])
    assert.ok(labels.has(name), name);
});
