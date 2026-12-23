/* Packs the star, constellation line, and city data into small files.
   Usage: node tools/make-data.cjs <d3-celestial folder> <city-timezones folder> */
const fs = require("node:fs");
const path = require("node:path");
const [, , sky, city] = process.argv;
const read = (...p) => JSON.parse(fs.readFileSync(path.join(...p), "utf8"));
const out = path.join(__dirname, "../frontend/data");
const round = (n) => Math.round(n * 100) / 100;
const stars = read(sky, "data/stars.6.json")
  .features.map((f) => [...f.geometry.coordinates.map(round), f.properties.mag])
  .sort((a, b) => a[2] - b[2]);
const lines = read(sky, "data/constellations.lines.json").features.flatMap(
  (f) => f.geometry.coordinates.map((line) => line.map((p) => p.map(round))),
);
fs.writeFileSync(path.join(out, "sky.json"), JSON.stringify({ stars, lines }));

const zones = [];
const zone = (z) => (zones.includes(z) ? zones.indexOf(z) : zones.push(z) - 1);
const rows = read(city, "data/cityMap.json")
  .filter((c) => c.timezone && c.city && c.country)
  .sort((a, b) => b.pop - a.pop);
const count = {};
for (const c of rows) {
  const key = `${c.city}, ${c.country}`;
  count[key] = (count[key] || 0) + 1;
}
const seen = new Set();
const cities = [];
for (const c of rows) {
  const plain = `${c.city}, ${c.country}`;
  const usa = c.iso2 === "US" && c.province;
  const label =
    usa || (count[plain] > 1 && c.province)
      ? `${c.city}, ${c.province}, ${c.country}`
      : plain;
  if (seen.has(label)) continue;
  seen.add(label);
  cities.push([label, round(c.lat), round(c.lng), zone(c.timezone)]);
}
fs.writeFileSync(
  path.join(out, "cities.json"),
  JSON.stringify({ zones, cities }),
);
console.log(
  stars.length,
  "stars",
  lines.length,
  "lines",
  cities.length,
  "cities",
  zones.length,
  "zones",
);
