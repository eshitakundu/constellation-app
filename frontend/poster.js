/* Poster renderer shared by the studio, the image tools, and the tests. */
(function (root) {
  "use strict";
  const themes = {
    midnight: {
      name: "Midnight",
      bg: "#0a1230",
      disc: "#12275c",
      glow: "#2f62a8",
      ink: "#fff6e6",
      soft: "#b9c6ea",
      a: "#ffd79a",
      b: "#a5dcff",
      bridge: "#ffb08e",
    },
    noir: {
      name: "Noir & gold",
      bg: "#0b0b0c",
      disc: "#151517",
      glow: "#2c2618",
      ink: "#f3e3b8",
      soft: "#b7a578",
      a: "#e8c877",
      b: "#fff3d0",
      bridge: "#e8c877",
    },
    evergreen: {
      name: "Evergreen",
      bg: "#0c1f1b",
      disc: "#12302a",
      glow: "#1f5546",
      ink: "#f1f3e4",
      soft: "#a9c2b2",
      a: "#f0d9a0",
      b: "#a9ecd2",
      bridge: "#ffffff",
    },
    rose: {
      name: "Rose dusk",
      bg: "#2a1022",
      disc: "#421a35",
      glow: "#7c3157",
      ink: "#ffeef0",
      soft: "#dcabb9",
      a: "#ffb7c5",
      b: "#ffd9a8",
      bridge: "#ffffff",
    },
    ivory: {
      name: "Ivory",
      light: true,
      bg: "#f6f1e6",
      disc: "#1e2747",
      glow: "#36457a",
      ink: "#1e2747",
      soft: "#66698a",
      a: "#f3d9a2",
      b: "#c8d8ff",
      bridge: "#ffffff",
    },
    blush: {
      name: "Blush",
      light: true,
      bg: "#f7e6e1",
      disc: "#6d3247",
      glow: "#99506a",
      ink: "#5b2638",
      soft: "#8f5a68",
      a: "#ffe1d2",
      b: "#ffc3cf",
      bridge: "#ffffff",
    },
  };
  const layouts = {
    sky: { name: "The night sky", note: "One date, one place" },
    names: { name: "Name stars", note: "A constellation from names" },
    both: {
      name: "Sky and names",
      note: "The night, and the two of you",
    },
    nights: { name: "Three nights", note: "Met, married, born" },
  };
  // Physical sizes in inches. Phone wallpaper is given in pixels.
  const sizes = {
    "8x10": { name: "8 × 10 in", w: 8, h: 10 },
    "11x14": { name: "11 × 14 in", w: 11, h: 14 },
    "12x16": { name: "12 × 16 in (30 × 40 cm)", w: 12, h: 16 },
    "16x20": { name: "16 × 20 in", w: 16, h: 20 },
    "18x24": { name: "18 × 24 in", w: 18, h: 24 },
    "24x36": { name: "24 × 36 in", w: 24, h: 36 },
    a4: { name: "A4", w: 8.27, h: 11.69 },
    a3: { name: "A3", w: 11.69, h: 16.54 },
    a2: { name: "A2", w: 16.54, h: 23.39 },
    "50x70": { name: "50 × 70 cm", w: 19.69, h: 27.56 },
    square: { name: "12 × 12 in square", w: 12, h: 12 },
    phone: { name: "Phone wallpaper", pixels: { w: 1440, h: 3120, dpi: 460 } },
  };
  // 300 dpi, or as close as fits in 16.7 million pixels: the canvas limit on many iPhones.
  function pixels(size) {
    if (size.pixels) return size.pixels;
    const dpi = Math.min(300, Math.sqrt(16700000 / (size.w * size.h)));
    return {
      w: Math.floor(size.w * dpi),
      h: Math.floor(size.h * dpi),
      dpi: Math.floor(dpi),
    };
  }

  function randomFrom(text) {
    let seed = 2166136261;
    for (const char of text)
      seed = Math.imul(seed ^ char.codePointAt(0), 16777619) >>> 0;
    return () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Fit a constellation evenly into a box, then ease apart stars that would touch.
  function fitStars(stars, cx, cy, w, h, gap = 0) {
    const place = (points) => {
      const xs = points.map((p) => p[0]),
        ys = points.map((p) => p[1]);
      const x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      const scale = Math.min(w / (x1 - x0 || 1), h / (y1 - y0 || 1));
      return points.map(([x, y]) => [
        cx + (x - (x0 + x1) / 2) * scale,
        cy + (y - (y0 + y1) / 2) * scale,
      ]);
    };
    let points = place(stars.map((s) => [s.x, s.y]));
    if (!gap) return points;
    gap = Math.min(gap, 0.6 * Math.sqrt((w * h) / points.length));
    for (let round = 0; round < 40; round++) {
      for (let i = 0; i < points.length; i++)
        for (let j = i + 1; j < points.length; j++) {
          let dx = points[j][0] - points[i][0],
            dy = points[j][1] - points[i][1],
            d = Math.hypot(dx, dy);
          if (d >= gap) continue;
          // Turn each push a little, so repeated letters curve instead of forming a line.
          const angle = (d ? Math.atan2(dy, dx) : i) + 0.12 * ((i % 3) - 1);
          const push = (gap - d) / 2;
          dx = Math.cos(angle) * push;
          dy = Math.sin(angle) * push;
          points[i] = [points[i][0] - dx, points[i][1] - dy];
          points[j] = [points[j][0] + dx, points[j][1] + dy];
        }
      points = place(points);
    }
    return points;
  }

  function wrap(c, text, width) {
    const lines = [];
    let line = "";
    for (const word of text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return line ? [...lines, line] : lines;
  }

  function drawPoster(c, w, h, options) {
    const theme = themes[options.theme] || themes.midnight;
    const layout = layouts[options.layout] ? options.layout : "names";
    const clean = (value) => (value || "").trim();
    const first = clean(options.first),
      second = clean(options.second);
    const nights = (options.nights || []).filter((n) => n && n.sky);
    const u = Math.min(w, h * 0.75),
      m = u * 0.045,
      cx = w / 2;
    const font = (size, weight = 500) =>
      `${weight} ${size}px Cormorant, Georgia, serif`;
    c.textBaseline = "alphabetic";

    // Draw one line, shrunk to fit. Returns the width used.
    const write = (
      value,
      x,
      y,
      size,
      color,
      { weight = 500, spacing = 0, max = u * 0.84, align = "center" } = {},
    ) => {
      const fit = () => {
        c.letterSpacing = `${spacing * size}px`;
        c.font = font(size, weight);
        return c.measureText(value).width;
      };
      while (fit() > max && size > u * 0.006) size *= 0.95;
      c.textAlign = align;
      c.fillStyle = color;
      // Letter spacing adds a trailing gap, so nudge centred text back.
      c.fillText(value, align === "center" ? x + (spacing * size) / 2 : x, y);
      c.letterSpacing = "0px";
    };

    // Measure the caption first. The artwork takes whatever height is left.
    const names = [first, second].filter(Boolean).join(" & ");
    const title = clean(options.title).toUpperCase();
    c.letterSpacing = "0px";
    c.font = font(u * 0.034);
    const message = wrap(c, clean(options.message), u * 0.76);
    if (message.length > 3)
      message.splice(2, message.length, message.slice(2).join(" "));
    const small = clean(options.line);
    const caption = [];
    if (names)
      caption.push([names, u * 0.088, theme.ink, { weight: 500 }, u * 0.09]);
    if (title)
      caption.push([
        title,
        u * 0.023,
        theme.soft,
        { weight: 600, spacing: 0.22 },
        u * 0.052,
      ]);
    message.forEach((line, i) =>
      caption.push([line, u * 0.034, theme.ink, {}, u * (i ? 0.043 : 0.062)]),
    );
    if (small)
      caption.push([
        small,
        u * 0.024,
        theme.soft,
        { weight: 600, spacing: 0.08 },
        u * 0.055,
      ]);
    const captionHeight =
      caption.reduce((sum, item) => sum + item[4], 0) + u * 0.012;
    const top = m + u * 0.055,
      bottom = m + u * 0.05;
    const gap = caption.length ? u * 0.045 : 0;
    const free = h - top - bottom - captionHeight - gap;

    c.globalAlpha = 1;
    c.fillStyle = theme.bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = theme.soft;
    c.lineWidth = u * 0.0016;
    c.globalAlpha = 0.6;
    c.strokeRect(m, m, w - 2 * m, h - 2 * m);
    c.globalAlpha = 1;

    const disc = (x, y, R, inside) => {
      c.save();
      c.beginPath();
      c.arc(x, y, R, 0, Math.PI * 2);
      c.clip();
      const glow = c.createRadialGradient(
        x - R * 0.25,
        y - R * 0.2,
        0,
        x,
        y,
        R,
      );
      glow.addColorStop(0, theme.glow);
      glow.addColorStop(1, theme.disc);
      c.fillStyle = glow;
      c.fillRect(x - R, y - R, 2 * R, 2 * R);
      inside();
      c.restore();
      c.strokeStyle = theme.ink;
      c.lineWidth = u * 0.0022;
      c.beginPath();
      c.arc(x, y, R * 1.03, 0, Math.PI * 2);
      c.stroke();
    };
    const dot = (x, y, r) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };

    const drawSky = (sky, x, y, R, compass) => {
      const at = ([px, py]) => [x + px * R, y + py * R];
      const k = R / (u * 0.4);
      disc(x, y, R, () => {
        c.fillStyle = "#fff";
        for (const [px, py, bright] of sky.dust) {
          c.globalAlpha = 0.05 + bright * 0.17;
          dot(...at([px, py]), u * k * (0.0006 + bright * 0.0011));
        }
        if (options.lines !== false) {
          c.globalAlpha = 0.6;
          c.strokeStyle = theme.a;
          c.lineWidth = u * 0.0012 * Math.sqrt(k);
          c.beginPath();
          for (const [p, q] of sky.lines) {
            c.moveTo(...at(p));
            c.lineTo(...at(q));
          }
          c.stroke();
        }
        c.fillStyle = "#fff";
        for (const [px, py, mag] of sky.stars) {
          c.globalAlpha = Math.min(1, Math.max(0.35, 1.15 - mag * 0.13));
          dot(
            ...at([px, py]),
            u *
              Math.sqrt(k) *
              (0.0005 + 0.0044 * Math.exp(-0.42 * (mag + 0.5))),
          );
        }
        c.globalAlpha = 1;
        if (options.planets !== false) {
          for (const { point } of sky.planets) {
            c.fillStyle = theme.bridge;
            c.shadowColor = theme.bridge;
            c.shadowBlur = u * 0.012 * k;
            dot(...at(point), u * 0.0042 * Math.sqrt(k));
            c.shadowBlur = 0;
          }
          if (sky.moon) {
            const [mx, my] = at(sky.moon.point),
              r = u * 0.017 * k;
            c.save();
            c.translate(mx, my);
            c.rotate(sky.moon.angle);
            c.fillStyle = theme.disc;
            dot(0, 0, r);
            c.fillStyle = "#fffaf0";
            c.shadowColor = "#fff";
            c.shadowBlur = r;
            // The lit half, plus or minus the bulge that makes a gibbous or a crescent.
            const bulge = 1 - 2 * sky.moon.lit;
            c.beginPath();
            c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
            c.ellipse(
              0,
              0,
              Math.abs(bulge) * r,
              r,
              0,
              Math.PI / 2,
              -Math.PI / 2,
              bulge > 0,
            );
            c.fill();
            c.restore();
          }
        }
      });
      if (compass)
        for (const [letter, dx, dy] of [
          ["N", 0, -1],
          ["E", -1, 0],
          ["S", 0, 1],
          ["W", 1, 0],
        ]) {
          const px = x + dx * R * 1.03,
            py = y + dy * R * 1.03;
          c.fillStyle = theme.bg;
          dot(px, py, u * 0.0135);
          write(letter, px, py + u * 0.0075, u * 0.023, theme.ink, {
            weight: 600,
          });
        }
    };

    // One or two name constellations inside a box.
    const drawNames = (x, y, boxW, boxH, colors, starColor, labels) => {
      const people = [first, second]
        .filter(Boolean)
        .map((name) => ({ name, data: root.generateConstellation(name) }));
      if (!people.length) return;
      const spread = people.length === 2 ? boxW * 0.27 : 0;
      const boxes = people.map((person, i) => ({
        ...person,
        color: colors[i],
        points: fitStars(
          person.data.stars,
          x + (i ? spread : -spread),
          y,
          people.length === 2 ? boxW * 0.42 : boxW,
          boxH,
          Math.min(boxW * 0.085, boxH * 0.2),
        ),
      }));
      const line = Math.max(u * 0.0016, boxW * 0.0036);
      if (boxes.length === 2) {
        let best = Infinity,
          bridge;
        for (const p of boxes[0].points)
          for (const q of boxes[1].points) {
            const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
            if (d < best) [best, bridge] = [d, [p, q]];
          }
        c.strokeStyle = colors[2];
        c.lineWidth = line;
        c.setLineDash([line * 2.5, line * 3.5]);
        c.beginPath();
        c.moveTo(...bridge[0]);
        c.lineTo(...bridge[1]);
        c.stroke();
        c.setLineDash([]);
      }
      for (const { name, data, points, color } of boxes) {
        c.strokeStyle = color;
        c.lineWidth = line;
        c.beginPath();
        for (const [i, j] of data.edges) {
          c.moveTo(...points[i]);
          c.lineTo(...points[j]);
        }
        c.stroke();
        const letters = Array.from(name);
        data.stars.forEach((star, i) => {
          const r = boxW * (0.0055 + star.size * 0.28);
          c.shadowColor = color;
          c.shadowBlur = r * 3;
          c.fillStyle = starColor;
          dot(...points[i], r);
          c.shadowBlur = 0;
          if (labels && letters.length <= 24 && letters[i]?.trim())
            write(
              letters[i],
              points[i][0],
              points[i][1] - r - boxW * 0.018,
              boxW * 0.044,
              theme.discInk || "#fff",
              { weight: 600 },
            );
        });
      }
    };

    // Only the sky, on a clear ground: the dial on the home page.
    if (options.layout === "disc") {
      c.clearRect(0, 0, w, h);
      drawSky(nights[0].sky, cx, h / 2, w * 0.455, true);
      return null;
    }

    // Artwork, then caption, centred together between the margins.
    let artHeight;
    const start = () => (free - artHeight) / 2 + top;
    if (layout === "nights" && nights.length) {
      artHeight = Math.min(free, u * (0.32 * nights.length + 0.06));
      const row = artHeight / nights.length,
        R = Math.min(row * 0.45, u * 0.18),
        y0 = start();
      const spots = nights.map((_, i) => [
        cx + (i % 2 ? 1 : -1) * u * 0.2,
        y0 + row * (i + 0.5),
      ]);
      c.strokeStyle = theme.light ? theme.ink : theme.bridge;
      c.lineWidth = u * 0.002;
      c.setLineDash([u * 0.005, u * 0.008]);
      c.beginPath();
      spots.forEach((spot, i) => (i ? c.lineTo(...spot) : c.moveTo(...spot)));
      c.stroke();
      c.setLineDash([]);
      nights.forEach((night, i) => {
        const [x, y] = spots[i];
        c.fillStyle = theme.bg;
        dot(x, y, R * 1.09);
        drawSky(night.sky, x, y, R, false);
        const tx = cx + (i % 2 ? -1 : 1) * u * 0.225,
          max = u * 0.37;
        const rows = [
          [clean(night.label), u * 0.044, theme.ink, {}],
          [clean(night.when), u * 0.026, theme.soft, { weight: 600 }],
          [clean(night.where), u * 0.026, theme.soft, { weight: 600 }],
        ].filter((r) => r[0]);
        // A backing keeps the dotted path from running through the words.
        c.fillStyle = theme.bg;
        c.fillRect(tx - max / 2, y - u * 0.055, max, u * 0.115);
        rows.forEach(([value, size, color, style], j) =>
          write(
            value,
            tx,
            y + (j - (rows.length - 1) / 2) * u * 0.041 + u * 0.01,
            size,
            color,
            { ...style, max },
          ),
        );
      });
    } else if ((layout === "sky" || layout === "both") && nights.length) {
      const band = layout === "both" && names ? u * 0.17 : 0;
      const R = Math.min(u * 0.4, (free - band - u * 0.024) / 2.06);
      artHeight = R * 2.06 + band + u * 0.024;
      const y = start() + R * 1.03 + u * 0.012;
      drawSky(nights[0].sky, cx, y, R, true);
      if (band)
        drawNames(
          cx,
          y + R * 1.03 + u * 0.115,
          u * 0.62,
          u * 0.1,
          theme.light
            ? [theme.ink, theme.soft, theme.ink]
            : [theme.a, theme.b, theme.bridge],
          theme.ink,
          false,
        );
    } else {
      const R = Math.min(u * 0.4, free / 2.06);
      artHeight = R * 2.06;
      const y = start() + R * 1.03;
      disc(cx, y, R, () => {
        const random = randomFrom(`${first}|${second}`.toLowerCase());
        c.fillStyle = "#fff";
        // Two passes: an even field, and a diagonal band of fine dust.
        for (let i = 0; i < 2600; i++) {
          const along = (random() * 2 - 1) * R,
            across =
              i < 900
                ? (random() * 2 - 1) * R
                : (random() + random() + random() - 1.5) * R * 0.5;
          c.globalAlpha =
            i < 900 ? 0.15 + random() * 0.55 : 0.05 + random() * 0.2;
          dot(
            cx + along * 0.8 + across * 0.6,
            y - along * 0.6 + across * 0.8,
            u * (0.0005 + random() ** 4 * (i < 900 ? 0.0024 : 0.0012)),
          );
        }
        c.globalAlpha = 1;
        // The creatures sit faintly behind their stars, as in an old atlas.
        const beasts = [first, second]
          .filter(Boolean)
          .map((name) => root.Creatures?.creatureFor(name));
        beasts.forEach((beast, i) => {
          if (!beast) return;
          const apart = beasts.length === 2 ? R * 0.43 * (i ? 1 : -1) : 0;
          root.Creatures.paint(
            c,
            beast.id,
            cx + apart,
            y,
            R * (beasts.length === 2 ? 0.84 : 1.4),
            {
              line: i ? theme.b : theme.a,
              gold: i ? theme.b : theme.a,
              fill: theme.disc,
              dark: theme.disc,
            },
            0.42,
          );
        });
        drawNames(
          cx,
          y,
          R * 1.42,
          R * 1.0,
          [theme.a, theme.b, theme.bridge],
          "#fff",
          true,
        );
      });
    }

    let y = start() + artHeight + gap;
    for (const [value, size, color, style, advance] of caption)
      write(value, cx, (y += advance), size, color, style);
    return {
      captionBottom: y,
      limit: h - m - u * 0.02,
      artBottom: start() + artHeight,
      artTop: start(),
    };
  }

  // Wrap a JPEG in a one-page PDF with a true physical page size.
  function pdfFromJpeg(jpeg, width, height, inchesW, inchesH) {
    const encode = (s) => new TextEncoder().encode(s);
    const pw = (inchesW * 72).toFixed(2),
      ph = (inchesH * 72).toFixed(2);
    const draw = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;
    const objects = [
      ["<</Type/Catalog/Pages 2 0 R>>"],
      ["<</Type/Pages/Kids[3 0 R]/Count 1>>"],
      [
        `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>`,
      ],
      [`<</Length ${draw.length}>>stream\n${draw}\nendstream`],
      [
        `<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`,
        jpeg,
        "\nendstream",
      ],
    ];
    const parts = [encode("%PDF-1.4\n")],
      offsets = [];
    let length = parts[0].length;
    const add = (part) => {
      const bytes = typeof part === "string" ? encode(part) : part;
      parts.push(bytes);
      length += bytes.length;
    };
    objects.forEach((body, i) => {
      offsets.push(length);
      add(`${i + 1} 0 obj`);
      body.forEach(add);
      add("\nendobj\n");
    });
    const xref = length;
    add(
      `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`,
    );
    return parts;
  }

  const drawDisc = (c, w, sky, theme) =>
    drawPoster(c, w, w, { layout: "disc", theme, nights: [{ sky }] });

  const api = {
    drawDisc,
    themes,
    layouts,
    sizes,
    pixels,
    fitStars,
    drawPoster,
    pdfFromJpeg,
  };
  root.Poster = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
