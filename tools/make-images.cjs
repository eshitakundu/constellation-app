/* Regenerates frontend/images and docs/preview.png from the real site.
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
};
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("http://localhost:8080/star-map.html");
  const files = await page.evaluate(async (examples) => {
    const data = await (await fetch("data/sky.json")).json();
    await Promise.all(
      ["40px 'Berkshire Swash'", "40px 'IM Fell'"].map((f) =>
        document.fonts.load(f, "aA·°—"),
      ),
    );
    await Poster.load();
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
    for (const name of ["nights", "birth"])
      out[`frontend/images/${name}`] = jpg(poster(examples[name]));

    return out;
  }, examples);
  for (const [name, data] of Object.entries(files))
    fs.writeFileSync(
      path.join(__dirname, "..", `${name}.jpg`),
      Buffer.from(data, "base64"),
    );
  // The link previews are photographs of the site itself.
  const shots = [
    ["frontend/images/og.jpg", "/", 1200, 660, 630],
    ["frontend/images/og-star-map.jpg", "/star-map.html", 1200, 630, 630],
    ["docs/preview.png", "/#text=Luna&with=Theo", 1440, 900, 900],
  ];
  const take = async ([file, url, width, height, crop]) => {
    const shot = await browser.newPage({ viewport: { width, height } });
    // Without the cover, which would be in the way
    await shot.addInitScript(() => sessionStorage.setItem("opened", "1"));
    await shot.goto(`http://localhost:8080${url}`);
    await shot.waitForTimeout(8000);
    await shot.evaluate(() => document.activeElement?.blur());
    // The poster and what it is for, without half a form
    if (url === "/star-map.html")
      await shot.addStyleTag({
        content: `.studio-controls, .site-header { display: none !important }
          .studio-page { padding: 0 !important }
          .studio-page > header { position: absolute; z-index: 5; left: 70px; top: 190px; width: 520px; display: block !important }
          .studio-page > header :is(h1, .lead) { color: #fbebc6 }
          .studio-page > header h1 { font-size: 92px; line-height: 1; margin-bottom: 24px }
          .studio-page > header .lead { font-size: 29px !important }
          .studio-preview { --tall: 780px !important; position: absolute !important; inset: 0; justify-items: end !important; padding-right: 90px; border: 0 !important; border-radius: 0 !important }
          .studio-preview .lamp { margin-right: 160px; margin-top: -40px }
          #hang { width: 440px !important; margin-top: 4px !important }`,
      });
    await shot.waitForTimeout(500);
    await shot.screenshot({
      path: path.join(__dirname, "..", file),
      clip: { x: 0, y: 0, width, height: crop },
      ...(file.endsWith("jpg") ? { type: "jpeg", quality: 86 } : {}),
    });
    await shot.close();
  };
  await Promise.all(shots.map(take));
  await browser.close();
})();
