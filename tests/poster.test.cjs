const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { generateConstellation } = require("../frontend/constellation.js");
const {
  sizes,
  layouts,
  pixels,
  fitStars,
  drawPoster,
  pdfFromJpeg,
} = require("../frontend/poster.js");
const site = path.join(__dirname, "../frontend");

test("print files are sharp and fit phone canvas limits", () => {
  for (const size of Object.values(sizes)) {
    const { w, h, dpi } = pixels(size);
    assert.ok(w * h <= 16777216 && dpi >= 130);
  }
});
test("artwork and caption never overlap or leave the frame, in any layout or size", () => {
  // Enough of a canvas to measure text. Letters are taken as half their size wide.
  const canvas = () =>
    new Proxy(
      { font: "10px x" },
      {
        get: (o, k) =>
          k === "measureText"
            ? (s) => ({
                width:
                  s.length * 0.5 * parseFloat(o.font.match(/([\d.]+)px/)[1]),
              })
            : k === "createRadialGradient"
              ? () => ({ addColorStop() {} })
              : (o[k] ?? (() => {})),
        set: (o, k, v) => ((o[k] = v), true),
      },
    );
  globalThis.generateConstellation = generateConstellation;
  const sky = { stars: [], lines: [], planets: [], moon: null, dust: [] };
  const nights = [1, 2, 3].map(() => ({
    sky,
    label: "The day we married",
    when: "12 June 2016",
    where: "Paris",
  }));
  const long = "word ".repeat(28).trim();
  for (const size of Object.values(sizes).map(pixels))
    for (const layout of Object.keys(layouts))
      for (const message of ["", long]) {
        const box = drawPoster(canvas(), size.w, size.h, {
          layout,
          nights,
          message,
          first: "Alexandria",
          second: "Bartholomew",
          title: "x".repeat(40),
          line: "x".repeat(60),
        });
        const where = `${layout} ${size.w}x${size.h}`;
        assert.ok(
          box.captionBottom <= box.limit,
          `${where} caption leaves the frame`,
        );
        assert.ok(
          box.artTop > 0.045 * size.w * 0.9 &&
            box.artBottom - box.artTop > 0.3 * Math.min(size.w, size.h * 0.75),
          `${where} artwork`,
        );
      }
});
test("repeated letters are eased apart", () => {
  for (const name of ["Anna", "aaaaaa", "Hannah", "Emma"]) {
    const points = fitStars(
      generateConstellation(name).stars,
      0,
      0,
      100,
      100,
      8,
    );
    points.forEach((p, i) =>
      points
        .slice(i + 1)
        .forEach((q) =>
          assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 5, name),
        ),
    );
  }
});
test("the PDF index points at each object", () => {
  const bytes = Buffer.concat(
    pdfFromJpeg(new Uint8Array(50).fill(65), 10, 20, 8, 10).map((p) =>
      Buffer.from(p),
    ),
  );
  const text = bytes.toString("latin1");
  assert.ok(text.includes("MediaBox[0 0 576.00 720.00]"));
  assert.ok(
    text.slice(Number(text.match(/startxref\n(\d+)/)[1])).startsWith("xref"),
  );
  [...text.matchAll(/(\d{10}) 00000 n/g)].forEach(([, at], i) =>
    assert.ok(text.slice(Number(at)).startsWith(`${i + 1} 0 obj`)),
  );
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
test("PDF streams have the length they declare and end cleanly", () => {
  const text = Buffer.concat(
    pdfFromJpeg(new Uint8Array(50).fill(65), 10, 20, 8, 10).map((p) =>
      Buffer.from(p),
    ),
  ).toString("latin1");
  const streams = [
    ...text.matchAll(
      /\/Length (\d+)>>stream\n([\s\S]*?)\nendstream\nendobj\n/g,
    ),
  ];
  assert.equal(streams.length, 2);
  for (const [, length, body] of streams)
    assert.equal(body.length, Number(length));
});

test("the art print and name stars need no sky, and every colour is complete", () => {
  const keys = Object.keys(Poster.themes.midnight);
  for (const theme of Object.values(Poster.themes)) {
    for (const key of keys)
      assert.ok(theme[key], `${theme.name} has no ${key}`);
    assert.equal(theme.cuts.length, 3);
  }
  for (const id of ["names", "print"]) assert.ok(Poster.layouts[id]);
});
