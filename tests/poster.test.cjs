const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { generateConstellation } = require("../frontend/constellation.js");
const { sizes, freeSize, fitStars } = require("../frontend/poster.js");
const site = path.join(__dirname, "../frontend");

test("print files are larger than the free file and fit phone canvas limits", () => {
  for (const { w, h } of Object.values(sizes)) {
    assert.ok(w * h <= 16777216);
    assert.ok(w > freeSize.w && w * h > 2 * freeSize.w * freeSize.h);
  }
});
test("fitted stars stay inside their box, including a single star", () => {
  for (const name of ["a", "aa", "Luna", "नमस्ते", "x".repeat(60)]) {
    for (const [x, y] of fitStars(
      generateConstellation(name).stars,
      100,
      200,
      60,
      80,
    )) {
      assert.ok(x >= 70 - 1e-6 && x <= 130 + 1e-6);
      assert.ok(y >= 160 - 1e-6 && y <= 240 + 1e-6);
    }
  }
});
test("local links, scripts, styles, and images point to real files", () => {
  for (const file of fs.readdirSync(site).filter((f) => f.endsWith(".html"))) {
    const html = fs.readFileSync(path.join(site, file), "utf8");
    for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|#)/.test(url)) continue;
      const target = url.split("#")[0].replace(/^\//, "") || "index.html";
      assert.ok(fs.existsSync(path.join(site, target)), `${file} -> ${url}`);
    }
  }
});
test("every sitemap address has a page", () => {
  const xml = fs.readFileSync(path.join(site, "sitemap.xml"), "utf8");
  for (const [, slug] of xml.matchAll(/eshita\.dev\/([^<]*)<\/loc>/g))
    assert.ok(fs.existsSync(path.join(site, `${slug || "index"}.html`)), slug);
});
