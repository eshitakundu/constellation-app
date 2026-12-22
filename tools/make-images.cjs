/* Regenerates frontend/images with the real renderer.
   Needs Playwright and the site running on http://localhost:8080. */
const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const examples = {
  anniversary: {
    first: "Amara",
    second: "Theo",
    title: "Ten years",
    message: "Still my favourite person to come home to.",
    date: "12 June 2016",
    theme: "noir",
  },
  friends: {
    first: "Maya",
    second: "Jo",
    title: "Since year seven",
    message: "Same sky, different postcodes.",
    theme: "rose",
  },
  baby: {
    first: "Elodie",
    title: "Welcome to the world",
    date: "3 March 2026",
    theme: "ivory",
  },
};
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("http://localhost:8080/poster.html");
  const files = await page.evaluate(async (examples) => {
    await Promise.all(
      ["500 40px Cormorant", "600 40px Cormorant", "40px CinzelDecorative"].map(
        (f) => document.fonts.load(f),
      ),
    );
    const make = (w, h) =>
      Object.assign(document.createElement("canvas"), { width: w, height: h });
    const poster = (w, h, options) => {
      const canvas = make(w, h);
      Poster.drawPoster(canvas.getContext("2d"), w, h, options);
      return canvas;
    };
    const jpg = (canvas) => canvas.toDataURL("image/jpeg", 0.88).split(",")[1];
    const out = {};
    for (const [name, options] of Object.entries(examples))
      out[name] = jpg(poster(800, 1000, options));
    const card = (heading, lines) => {
      const canvas = make(1200, 630),
        c = canvas.getContext("2d");
      c.fillStyle = "#080817";
      c.fillRect(0, 0, 1200, 630);
      const glow = c.createRadialGradient(850, 300, 0, 850, 300, 600);
      glow.addColorStop(0, "#3b2468");
      glow.addColorStop(1, "#08081700");
      c.fillStyle = glow;
      c.fillRect(0, 0, 1200, 630);
      c.shadowColor = "#000";
      c.shadowBlur = 40;
      c.drawImage(poster(880, 1100, examples.anniversary), 640, 60, 408, 510);
      c.drawImage(poster(880, 1100, examples.friends), 860, 110, 280, 350);
      c.shadowBlur = 0;
      c.fillStyle = "#f4efff";
      c.font = "500 76px Cormorant";
      heading.forEach((line, i) => c.fillText(line, 70, 235 + i * 80));
      c.fillStyle = "#cdbfe6";
      c.font = "500 34px Cormorant";
      lines.forEach((line, i) => c.fillText(line, 70, 420 + i * 44));
      c.fillStyle = "#e1bfff";
      c.font = "24px CinzelDecorative";
      c.fillText("Your Constellation", 70, 100);
      return jpg(canvas);
    };
    out.og = card(
      ["Two names,", "one sky"],
      ["See your constellations", "and find out your score."],
    );
    out["og-poster"] = card(
      ["Make a", "star poster"],
      ["From one name, or two."],
    );
    return out;
  }, examples);
  for (const [name, data] of Object.entries(files))
    fs.writeFileSync(
      path.join(__dirname, "../frontend/images", `${name}.jpg`),
      Buffer.from(data, "base64"),
    );
  await browser.close();
})();
