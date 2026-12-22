/* Regenerates frontend/images and the shop pictures in listing/ with the real renderer.
   Needs Playwright and the site running on http://localhost:8080. */
const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const met = {
  label: "Met",
  when: "12 June 2016",
  where: "Paris",
  at: ["2016-06-12", "23:00", "Europe/Paris", 48.87, 2.33],
};
const married = {
  label: "Married",
  when: "21 September 2019",
  where: "London",
  at: ["2019-09-21", "20:30", "Europe/London", 51.5, -0.12],
};
const born = {
  label: "Born",
  when: "16 January 2022",
  where: "London",
  at: ["2022-01-16", "22:40", "Europe/London", 51.5, -0.12],
};
const couple = { first: "Amara", second: "Theo" };
const examples = {
  sky: {
    ...couple,
    layout: "sky",
    theme: "midnight",
    title: "The night we met",
    line: "Paris · 12 June 2016 · 23:00",
    nights: [met],
  },
  nights: {
    ...couple,
    layout: "nights",
    theme: "noir",
    title: "Three nights",
    nights: [met, married, born],
  },
  birth: {
    first: "Elodie",
    layout: "sky",
    theme: "ivory",
    title: "Welcome to the world",
    line: "London · 16 January 2022 · 22:40",
    nights: [born],
  },
  both: {
    ...couple,
    layout: "both",
    theme: "evergreen",
    title: "Under this sky",
    line: "London · 21 September 2019 · 20:30",
    nights: [married],
  },
};
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("http://localhost:8080/star-map.html");
  const files = await page.evaluate(async (examples) => {
    const data = await (await fetch("data/sky.json")).json();
    await Promise.all(
      ["500 40px Cormorant", "600 40px Cormorant", "40px CinzelDecorative"].map(
        (f) => document.fonts.load(f, "aA·°—"),
      ),
    );
    for (const e of Object.values(examples))
      e.nights = e.nights.map((n) => ({
        ...n,
        sky: Sky.skyAt(
          Sky.zonedDate(...n.at.slice(0, 3)),
          n.at[3],
          n.at[4],
          data,
        ),
      }));
    const make = (w, h) =>
      Object.assign(document.createElement("canvas"), { width: w, height: h });
    const poster = (options, w = 800, h = 1000) => {
      const canvas = make(w, h);
      Poster.drawPoster(canvas.getContext("2d"), w, h, options);
      return canvas;
    };
    const jpg = (canvas, q = 0.86) =>
      canvas.toDataURL("image/jpeg", q).split(",")[1];
    const out = {};
    for (const name of ["sky", "nights", "birth"])
      out[`frontend/images/${name}`] = jpg(poster(examples[name]));

    const card = (heading, lines, a, b) => {
      const canvas = make(1200, 630),
        c = canvas.getContext("2d");
      c.fillStyle = "#080817";
      c.fillRect(0, 0, 1200, 630);
      c.shadowColor = "#000";
      c.shadowBlur = 40;
      c.drawImage(poster(a), 640, 60, 408, 510);
      c.drawImage(poster(b), 880, 130, 272, 340);
      c.shadowBlur = 0;
      c.fillStyle = "#e1bfff";
      c.font = "24px CinzelDecorative";
      c.fillText("Your Constellation", 70, 100);
      c.fillStyle = "#f4efff";
      c.font = "500 76px Cormorant";
      heading.forEach((line, i) => c.fillText(line, 70, 235 + i * 80));
      c.fillStyle = "#cdbfe6";
      c.font = "500 34px Cormorant";
      lines.forEach((line, i) => c.fillText(line, 70, 420 + i * 44));
      return jpg(canvas);
    };
    out["frontend/images/og-star-map"] = card(
      ["The sky, the", "night you met"],
      ["A real star map for any", "date and place. Free."],
      examples.sky,
      examples.nights,
    );
    out["frontend/images/og"] = card(
      ["Two names,", "one sky"],
      ["See your constellations", "and find out your score."],
      { ...couple(), layout: "names", theme: "midnight" },
      examples.both,
    );
    function couple() {
      return { first: "Luna", second: "Nova" };
    }

    // Shop pictures: 2000 × 1600, posters in simple frames on a plain wall.
    const scene = (heading, framed, foot) => {
      const canvas = make(2000, 1600),
        c = canvas.getContext("2d");
      c.fillStyle = "#e9e4db";
      c.fillRect(0, 0, 2000, 1600);
      c.textAlign = "center";
      c.fillStyle = "#26233a";
      c.font = "600 92px Cormorant";
      c.fillText(heading, 1000, 150);
      for (const [options, x, y, w] of framed) {
        const h = w * 1.25,
          b = w * 0.035;
        c.shadowColor = "#0006";
        c.shadowBlur = 50;
        c.shadowOffsetY = 24;
        c.fillStyle = "#2b2420";
        c.fillRect(x - b, y - b, w + 2 * b, h + 2 * b);
        c.shadowColor = "transparent";
        c.drawImage(poster(options, 1200, 1500), x, y, w, h);
      }
      c.fillStyle = "#4b4660";
      c.font = "600 50px Cormorant";
      c.fillText(foot, 1000, 1535);
      return jpg(canvas, 0.9);
    };
    const { sky, nights, birth, both } = examples;
    out["listing/1-three-nights"] = scene(
      "Three nights. One poster.",
      [[nights, 540, 240, 920]],
      "Design it yourself. Download in minutes.",
    );
    out["listing/2-designs"] = scene(
      "Four designs included",
      [
        [sky, 90, 440, 560],
        [nights, 720, 440, 560],
        [both, 1350, 440, 560],
      ],
      "The night sky · Three nights · Sky and names · Name stars",
    );
    out["listing/3-colours"] = scene(
      "Six colour choices",
      ["midnight", "noir", "evergreen", "rose", "ivory", "blush"].map(
        (theme, i) => [
          { ...sky, theme },
          215 + (i % 3) * 560,
          225 + Math.floor(i / 3) * 630,
          440,
        ],
      ),
      "Change them as often as you like",
    );
    out["listing/4-birth"] = scene(
      "The sky when they were born",
      [[birth, 540, 240, 920]],
      "Real star positions for any date from 1900 to 2100",
    );
    out["listing/5-sizes"] = scene(
      "Digital files. Nothing is posted.",
      [
        [sky, 170, 330, 720],
        [both, 1110, 330, 720],
      ],
      "PDF or PNG in 11 print sizes, 8 × 10 to 24 × 36 in, including A4, A3, and A2",
    );
    return out;
  }, examples);
  fs.mkdirSync(path.join(__dirname, "../listing"), { recursive: true });
  for (const [name, data] of Object.entries(files))
    fs.writeFileSync(
      path.join(__dirname, "..", `${name}.jpg`),
      Buffer.from(data, "base64"),
    );
  await browser.close();
})();
