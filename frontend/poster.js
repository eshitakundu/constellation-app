/* Poster renderer shared by the studio, the image tools, and the tests. */
(function (root) {
  "use strict";
  /* The posters are printed like wood engravings: a coloured block on paper.
     cuts: the inks for the lines cut round the sky, faintest first.
     plate: inks for the hill, shadow to light. Without it, the hill keeps its own colours. */
  const themes = {
    midnight: {
      name: "Midnight",
      bg: "#0b2a40",
      disc: "#071d30",
      glow: "#174a63",
      ink: "#fbebc6",
      soft: "#cfd8c4",
      a: "#ffcb6b",
      b: "#a9dcc0",
      bridge: "#f39a54",
      cuts: ["#2b7078", "#5c9a90", "#e6cda2"],
    },
    noir: {
      name: "Black and gold",
      bg: "#17120e",
      disc: "#0a0706",
      glow: "#33260f",
      ink: "#f6e2ae",
      soft: "#c2a467",
      a: "#e8b44a",
      b: "#fff0c4",
      bridge: "#e8b44a",
      cuts: ["#4a3818", "#8f6a24", "#e8b44a"],
      plate: ["#070504", "#2a1f0e", "#6e4f1b", "#cf9a38", "#ffe9ae"],
    },
    evergreen: {
      name: "Verdigris",
      bg: "#12453f",
      disc: "#0a2a28",
      glow: "#1f6658",
      ink: "#fbebc6",
      soft: "#c4e0c0",
      a: "#f4c566",
      b: "#c4e8d0",
      bridge: "#f39a54",
      cuts: ["#2f7d6b", "#63aa95", "#dcd59b"],
    },
    rose: {
      name: "Madder red",
      bg: "#6e211d",
      disc: "#3a1014",
      glow: "#7d2c24",
      ink: "#fbebc6",
      soft: "#f2cba0",
      a: "#ffcb7d",
      b: "#ffe9c8",
      bridge: "#fff0c4",
      cuts: ["#9a3526", "#cf6238", "#f3b06a"],
      plate: ["#24090d", "#5a1a1a", "#a83a26", "#e98a4c", "#ffe0a4"],
    },
    ivory: {
      name: "Paper",
      light: true,
      bg: "#f7e8c6",
      disc: "#0d3044",
      glow: "#22586a",
      ink: "#0b2233",
      soft: "#47595a",
      a: "#ffd58a",
      b: "#c4e8d0",
      bridge: "#f6a765",
      cuts: ["#7fa096", "#2b7078", "#b8432a"],
    },
    blush: {
      name: "Ochre",
      light: true,
      bg: "#e9b565",
      disc: "#3a1614",
      glow: "#7a2c20",
      ink: "#35120f",
      soft: "#66351a",
      a: "#ffdf9f",
      b: "#fff0c4",
      bridge: "#ffb066",
      cuts: ["#c98a3a", "#a3481f", "#fff0c4"],
      plate: ["#260c0d", "#5c2018", "#9c4422", "#dd9048", "#ffe6b0"],
    },
  };
  // The hill plate is this much of its width in height.
  const HILL = 0.24;
  const layouts = {
    sky: { name: "The night sky", note: "One date, one place" },
    names: { name: "Name stars", note: "Your letters, over your creatures" },
    both: {
      name: "Sky and names",
      note: "The night, with you two in orbit",
    },
    nights: { name: "Three nights", note: "Met, married, born" },
    print: { name: "Art print", note: "One name, one creature, one moon" },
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

  const TAU = Math.PI * 2;
  const DISPLAY = '"Berkshire Swash", Cormorant, Georgia, serif';
  const BODY = '"IM Fell", Cormorant, Georgia, serif';
  const SPARE = "Cormorant, Georgia, serif";
  // One line, one typeface: names these fonts cannot spell use Cormorant throughout.
  const covered = (text) => /^[\x20-\x7e\xa0-\u017e‘’“”–—…]*$/.test(text);
  const face = (text, family) => (covered(text) ? family : SPARE);
  const PAPER = "#fbebc6";

  /* The hill is one engraving, 3000 wide, cut by the same tools as the home page.
     Other colours are the same block printed again in another ink. */
  let block = null,
    loading = null;
  const prints = new Map();
  function load() {
    loading ??= new Promise((done) => {
      const image = new Image();
      image.onload = () => done((block = image));
      image.onerror = () => done(null);
      image.src = "/images/poster-hill.webp";
    });
    return loading;
  }
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  function hillIn(inks) {
    if (!inks || !block) return block;
    const key = inks.join();
    if (!prints.has(key)) {
      const canvas = Object.assign(document.createElement("canvas"), {
          width: block.naturalWidth,
          height: block.naturalHeight,
        }),
        c = canvas.getContext("2d", { willReadFrequently: true });
      c.drawImage(block, 0, 0);
      const picture = c.getImageData(0, 0, canvas.width, canvas.height),
        d = picture.data,
        colors = inks.map(rgb);
      const table = Array.from({ length: 256 }, (_, i) => {
        const t = Math.min(0.9999, (i / 255) * 1.12) * (colors.length - 1),
          k = Math.floor(t);
        return colors[k].map((v, j) => v + (colors[k + 1][j] - v) * (t - k));
      });
      for (let i = 0; i < d.length; i += 4) {
        const row =
          table[Math.round(d[i] * 0.4 + d[i + 1] * 0.45 + d[i + 2] * 0.15)];
        [d[i], d[i + 1], d[i + 2]] = row;
      }
      c.putImageData(picture, 0, 0);
      prints.set(key, canvas);
    }
    return prints.get(key);
  }

  function sparkAt(c, x, y, r) {
    const k = r * 0.16;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + k, y - k, x + r, y);
    c.quadraticCurveTo(x + k, y + k, x, y + r);
    c.quadraticCurveTo(x - k, y + k, x - r, y);
    c.quadraticCurveTo(x - k, y - k, x, y - r);
    c.fill();
  }
  // One engraved stroke along an arc: pointed at both ends, fat in the middle.
  function arcCut(c, x, y, r, a, sweep, fat) {
    const steps = Math.max(3, Math.min(12, Math.ceil(sweep * 14)));
    for (let side = 1; side >= -1; side -= 2)
      for (let i = 0; i <= steps; i++) {
        const t = side > 0 ? i / steps : 1 - i / steps,
          q = r + side * fat * Math.sin(Math.PI * t) ** 0.7,
          at = a + sweep * t,
          px = x + Math.cos(at) * q,
          py = y + Math.sin(at) * q;
        if (side > 0 && !i) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
    c.closePath();
  }

  // The brass ring round the home page dial: hour ticks, and four letters.
  function bezel(c, x, y, inner, outer) {
    const wide = outer - inner,
      mid = (inner + outer) / 2,
      random = randomFrom("brass");
    const ring = (r, width, color) => {
      c.strokeStyle = color;
      c.lineWidth = wide * width;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
    };
    c.save();
    ring(mid, 1, "#8f4f1f");
    // Lit from the upper right, cut by cut
    const inks = ["#6b3518", "#b0702a", "#cf8a34", "#f4c566", "#fff0bd"],
      cuts = inks.map(() => []);
    for (let q = inner + wide * 0.08; q < outer - wide * 0.06; q += wide * 0.07)
      for (let a = random() * 0.1; a < TAU; ) {
        const sweep = 0.05 + random() * 0.13,
          bevel = Math.sin(((q - inner) / wide) * Math.PI),
          light = 0.5 + 0.5 * Math.cos(a + 0.9),
          tone = light * 0.62 + bevel * 0.28 + (random() - 0.5) * 0.3;
        cuts[Math.max(0, Math.min(4, Math.round(tone * 4.4)))].push([
          q,
          a,
          sweep,
        ]);
        a += sweep * 0.94;
      }
    cuts.forEach((list, i) => {
      c.fillStyle = inks[i];
      c.beginPath();
      for (const [q, a, sweep] of list)
        arcCut(c, x, y, q, a, sweep, wide * 0.034);
      c.fill();
    });
    ring(inner, 0.12, "#071420");
    ring(outer - wide * 0.04, 0.09, "#071420");
    ring(inner + wide * 0.17, 0.035, "#071420");
    // 24 hours, each cut into quarters
    c.fillStyle = "#071420";
    c.beginPath();
    for (let i = 0; i < 96; i++) {
      if (i % 24 === 0) continue;
      const hour = i % 4 === 0,
        a = (i / 96) * TAU,
        from = inner + wide * 0.17,
        to = from + wide * (hour ? 0.52 : 0.24),
        half = (wide * (hour ? 0.055 : 0.026)) / from;
      c.moveTo(x + Math.cos(a - half) * from, y + Math.sin(a - half) * from);
      c.lineTo(x + Math.cos(a) * to, y + Math.sin(a) * to);
      c.lineTo(x + Math.cos(a + half) * from, y + Math.sin(a + half) * from);
    }
    c.fill();
    c.textAlign = "center";
    c.letterSpacing = "0px";
    for (const [letter, dx, dy] of [
      ["N", 0, -1],
      ["E", -1, 0],
      ["S", 0, 1],
      ["W", 1, 0],
    ]) {
      const px = x + dx * mid,
        py = y + dy * mid;
      c.fillStyle = "#0b2a40";
      c.beginPath();
      c.arc(px, py, wide * 0.5, 0, TAU);
      c.fill();
      c.strokeStyle = "#f4c566";
      c.lineWidth = wide * 0.06;
      c.stroke();
      c.fillStyle = PAPER;
      c.font = `400 ${wide * 0.68}px ${DISPLAY}`;
      c.fillText(letter, px, py + wide * 0.24);
    }
    c.restore();
  }

  function drawPoster(c, w, h, options) {
    const theme = themes[options.theme] || themes.midnight;
    const layout = layouts[options.layout] ? options.layout : "names";
    const clean = (value) => (value || "").trim();
    const both = [clean(options.first), clean(options.second)];
    // The art print is about one person.
    const bold = layout === "print",
      [first, second] = bold ? [both[0] || both[1], ""] : both;
    const nights = (options.nights || []).filter((n) => n && n.sky);
    const u = Math.min(w, h * 0.75),
      m = u * 0.052,
      cx = w / 2;
    // Pale lines on a dark block, dark lines on paper.
    const metal = theme.light ? theme.ink : theme.a;
    c.textBaseline = "alphabetic";

    // Draw one line, shrunk to fit.
    const write = (
      value,
      x,
      y,
      size,
      color,
      { spacing = 0, max = u * 0.82, family = BODY } = {},
    ) => {
      const fit = () => {
        c.letterSpacing = `${spacing * size}px`;
        c.font = `${family === SPARE ? 600 : 400} ${size}px ${family}`;
        return c.measureText(value).width;
      };
      family = face(value, family);
      while (fit() > max && size > u * 0.006) size *= 0.95;
      c.textAlign = "center";
      c.fillStyle = color;
      // Letter spacing adds a trailing gap, so nudge centred text back.
      c.fillText(value, x + (spacing * size) / 2, y);
      c.letterSpacing = "0px";
    };

    // Measure the caption first. The artwork takes whatever height is left.
    const names = [first, second].filter(Boolean).join(" & ");
    const title = clean(options.title);
    c.letterSpacing = "0px";
    c.font = `400 ${u * 0.034}px ${BODY}`;
    const message = wrap(c, clean(options.message), u * 0.74);
    if (message.length > 3)
      message.splice(2, message.length, message.slice(2).join(" "));
    const small = clean(options.line);
    const caption = [];
    if (names)
      caption.push([
        names,
        u * (bold ? 0.158 : 0.1),
        theme.ink,
        { family: DISPLAY },
        u * (bold ? 0.12 : 0.088),
      ]);
    if (title)
      caption.push([
        title,
        u * 0.036,
        theme.light ? "#a3341f" : theme.a,
        { family: DISPLAY },
        u * (bold ? 0.068 : 0.056),
      ]);
    message.forEach((line, i) =>
      caption.push([line, u * 0.034, theme.ink, {}, u * (i ? 0.042 : 0.054)]),
    );
    if (small) caption.push([small, u * 0.0285, theme.soft, {}, u * 0.043]);
    // The telescope stands above the skyline, so a wide last line stays clear of it.
    let clear = u * 0.012;
    if (caption.length) {
      const [value, size, , { family = BODY }] = caption.at(-1);
      c.font = `400 ${size}px ${face(value, family)}`;
      const wide = c.measureText(value).width > u * 0.36;
      clear = u * (wide ? 0.074 : 0.012) + (small ? 0 : size * 0.24);
    }
    const captionHeight =
      caption.reduce((sum, item) => sum + item[4], 0) + clear;
    // The hill stands inside the frame, along its foot. A tall sheet shows it larger.
    const inset = m + u * 0.013,
      hillWidth = (w - 2 * inset) * (h > w * 1.9 ? 1.5 : 1),
      hillHeight = hillWidth * HILL,
      skyline = h - inset - hillHeight * 0.74;
    const top = m + u * 0.045,
      bottom = h - skyline;
    const gap = caption.length ? u * (bold ? 0.005 : 0.03) : 0;
    const free = h - top - bottom - captionHeight - gap;

    const dot = (x, y, r) => {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    };
    const ring = (x, y, r, width, color = metal) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
    };
    // A frame with bitten corners
    const framePath = (at, bite) => {
      const r = w - at,
        b = h - at;
      c.beginPath();
      c.moveTo(at + bite, at);
      c.lineTo(r - bite, at);
      c.arc(r, at, bite, Math.PI, Math.PI / 2, true);
      c.lineTo(r, b - bite);
      c.arc(r, b, bite, -Math.PI / 2, Math.PI, true);
      c.lineTo(at + bite, b);
      c.arc(at, b, bite, 0, -Math.PI / 2, true);
      c.lineTo(at, at + bite);
      c.arc(at, at, bite, Math.PI / 2, 0, true);
      c.closePath();
    };
    /* The night round the picture: rings of cuts, broken and uneven, that thin
       out with distance and stop before the words. */
    const halo = (x, y, from, floor, clear = []) => {
      const random = randomFrom("night"),
        step = u * (options.small ? 0.022 : 0.0098),
        far = Math.hypot(w / 2, Math.max(y, h - y)),
        lists = theme.cuts.map(() => []);
      for (let q = from + step * 0.8; q < far; q += step) {
        const t = (q - from) / (u * 0.6);
        for (let a = random() * 0.4; a < TAU + 0.2; ) {
          const long = ((0.05 + random() ** 2 * 0.36) * u * 0.55) / q,
            wave = q + Math.sin(a * 3 + q / (u * 0.07)) * step * 0.45,
            py = y + Math.sin(a + long / 2) * q,
            px = x + Math.cos(a + long / 2) * q;
          const low = Math.max(0, 1 - Math.max(0, floor - py) / (u * 0.13)),
            fade = Math.max(0.16, 1 - t * 0.8) * (1 - low);
          if (
            random() < 0.9 &&
            fade > 0.06 &&
            px > m * 0.5 &&
            px < w - m * 0.5 &&
            py > m * 0.5 &&
            !clear.some(
              ([a, b, wide, high]) =>
                ((px - a) / wide) ** 2 + ((py - b) / high) ** 2 <
                0.8 + random() * 0.4,
            )
          ) {
            const tone = (1 - t * 1.25) * 0.75 + random() * 0.5;
            lists[tone > 0.88 ? 2 : tone > 0.5 ? 1 : 0].push([
              wave,
              a,
              long,
              step * 0.36 * (0.35 + random() * 0.65) * Math.sqrt(fade),
            ]);
          }
          a += long * (0.98 + random() * 0.25);
        }
      }
      c.save();
      framePath(inset, u * 0.034);
      c.clip();
      lists.forEach((list, i) => {
        c.fillStyle = theme.cuts[i];
        c.beginPath();
        for (const [q, a, long, fat] of list) arcCut(c, x, y, q, a, long, fat);
        c.fill();
      });
      c.restore();
    };

    const disc = (x, y, R, inside) => {
      c.save();
      c.beginPath();
      c.arc(x, y, R, 0, TAU);
      c.clip();
      const glow = c.createRadialGradient(
        x - R * 0.2,
        y - R * 0.2,
        0,
        x,
        y,
        R * 1.02,
      );
      glow.addColorStop(0, theme.glow);
      glow.addColorStop(1, theme.disc);
      c.fillStyle = glow;
      c.fillRect(x - R, y - R, 2 * R, 2 * R);
      inside();
      c.restore();
    };

    const drawSky = (sky, x, y, R) => {
      const at = ([px, py]) => [x + px * R, y + py * R];
      const k = R / (u * 0.4);
      disc(x, y, R, () => {
        c.fillStyle = "#fff6da";
        // Thumbnails leave out what nobody could see at that size.
        if (!options.small)
          for (const [px, py, bright] of sky.dust) {
            c.globalAlpha = 0.06 + bright * 0.2;
            dot(...at([px, py]), u * k * (0.0006 + bright * 0.0011));
          }
        if (options.lines !== false) {
          c.globalAlpha = 0.7;
          c.strokeStyle = theme.a;
          c.lineWidth = u * 0.0013 * Math.sqrt(k);
          c.beginPath();
          for (const [p, q] of sky.lines) {
            c.moveTo(...at(p));
            c.lineTo(...at(q));
          }
          c.stroke();
        }
        c.fillStyle = "#fffaf0";
        for (const [px, py, mag] of sky.stars) {
          if (options.small && mag > 4) continue;
          c.globalAlpha = Math.min(1, Math.max(0.4, 1.15 - mag * 0.13));
          const r =
            u *
            Math.sqrt(k) *
            (0.0005 + 0.0046 * Math.exp(-0.42 * (mag + 0.5)));
          // The brightest get points, as an engraver would give them.
          if (mag < 1.7) sparkAt(c, ...at([px, py]), r * 2.6);
          dot(...at([px, py]), mag < 1.7 ? r * 0.8 : r);
        }
        c.globalAlpha = 1;
        if (options.planets !== false) {
          for (const { point } of sky.planets) {
            const [px, py] = at(point),
              r = u * 0.0046 * Math.sqrt(k);
            c.fillStyle = theme.disc;
            dot(px, py, r * 1.7);
            c.fillStyle = theme.bridge;
            dot(px, py, r);
            ring(px, py, r * 1.9, r * 0.3, theme.bridge);
          }
          if (sky.moon) {
            const [mx, my] = at(sky.moon.point),
              r = u * 0.019 * k;
            c.save();
            c.translate(mx, my);
            c.rotate(sky.moon.angle);
            c.fillStyle = theme.disc;
            dot(0, 0, r * 1.25);
            c.fillStyle = theme.glow;
            dot(0, 0, r);
            c.fillStyle = "#fff0c4";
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
            ring(0, 0, r, r * 0.09, "#fff0c4");
            c.restore();
          }
        }
      });
    };

    // Only the sky, on a clear ground: the dial on the home page.
    if (options.layout === "disc") {
      c.clearRect(0, 0, w, h);
      drawSky(nights[0].sky, cx, h / 2, w * 0.437);
      bezel(c, cx, h / 2, w * 0.436, w * 0.496);
      return null;
    }

    // The ring round a printed sky: a wedge each 5 degrees, longer each 15.
    const RIM = 1.09;
    const compass = (x, y, R, letters) => {
      c.fillStyle = theme.bg;
      dot(x, y, R * (RIM + 0.012));
      return () => {
        ring(x, y, R * 1.008, u * 0.0022);
        ring(x, y, R * RIM, u * 0.0044);
        c.fillStyle = metal;
        c.beginPath();
        for (let a = 0; a < 360; a += 5) {
          if (letters && a % 90 === 0) continue;
          const t = (a / 360) * TAU,
            large = a % 15 === 0,
            half = large ? 0.0085 : 0.004,
            from = R * RIM,
            to = R * (RIM - (large ? 0.058 : 0.03));
          c.moveTo(
            x + Math.cos(t - half) * from,
            y + Math.sin(t - half) * from,
          );
          c.lineTo(x + Math.cos(t) * to, y + Math.sin(t) * to);
          c.lineTo(
            x + Math.cos(t + half) * from,
            y + Math.sin(t + half) * from,
          );
        }
        c.fill();
        if (!letters) return;
        for (const [letter, dx, dy] of [
          ["N", 0, -1],
          ["E", -1, 0],
          ["S", 0, 1],
          ["W", 1, 0],
        ]) {
          const px = x + dx * R * 1.052,
            py = y + dy * R * 1.052;
          c.fillStyle = theme.bg;
          dot(px, py, u * 0.021);
          ring(px, py, u * 0.021, u * 0.0022);
          write(letter, px, py + u * 0.01, u * 0.028, theme.ink, {
            family: DISPLAY,
          });
        }
      };
    };

    // The stars of a name, with each letter on the side away from its lines.
    const nameStars = (name, x, y, box, { labels, face: calm } = {}) => {
      const data = root.generateConstellation(name),
        letters = Array.from(name),
        few = Math.min(1, Math.sqrt(10 / data.stars.length)),
        points = fitStars(data.stars, x, y, box, box * 0.92, box * 0.12 * few),
        ink = "#fffaf0",
        dark = "#071420";
      // Nothing crosses a creature's face: stars step aside, and threads pass behind.
      c.save();
      if (calm) {
        const [fx, fy, fr] = calm;
        points.forEach((p) => {
          const d = Math.hypot(p[0] - fx, p[1] - fy) || 1;
          if (d >= fr) return;
          p[0] = fx + ((p[0] - fx) / d) * fr * 1.04;
          p[1] = fy + ((p[1] - fy) / d) * fr * 1.04;
        });
        c.beginPath();
        c.rect(0, 0, w, h);
        c.arc(fx, fy, fr * 0.94, 0, TAU);
        c.clip("evenodd");
      }
      c.lineCap = "round";
      for (const [color, width] of [
        [dark, 0.019],
        [ink, 0.0065],
      ]) {
        c.strokeStyle = color;
        c.lineWidth = Math.max(u * 0.0014, box * width);
        c.beginPath();
        for (const [i, j] of data.edges) {
          c.moveTo(...points[i]);
          c.lineTo(...points[j]);
        }
        c.stroke();
      }
      c.restore();
      data.stars.forEach((s, i) => {
        const [px, py] = points[i],
          r = box * (0.028 + s.size * 1.5) * few;
        c.fillStyle = dark;
        sparkAt(c, px, py, r * 1.5);
        dot(px, py, r * 0.5);
        c.fillStyle = ink;
        sparkAt(c, px, py, r);
        if (!labels || letters.length > 14 || !letters[i]?.trim()) return;
        let dx = 0,
          dy = 0;
        for (const [p, q] of data.edges) {
          const other = p === i ? q : q === i ? p : -1;
          if (other < 0) continue;
          const d =
            Math.hypot(points[other][0] - px, points[other][1] - py) || 1;
          dx -= (points[other][0] - px) / d;
          dy -= (points[other][1] - py) / d;
        }
        const d = Math.hypot(dx, dy);
        [dx, dy] = d < 0.2 ? [0.7, -0.7] : [dx / d, dy / d];
        const size = Math.max(box * 0.075, u * 0.024),
          far = r + size * 0.5,
          tx = px + dx * far,
          ty = py + dy * far + size * 0.3;
        c.strokeStyle = dark;
        c.lineWidth = size * 0.24;
        c.lineJoin = "round";
        c.font = `400 ${size}px ${face(letters[i], DISPLAY)}`;
        c.textAlign = "center";
        c.strokeText(letters[i], tx, ty);
        c.fillStyle = ink;
        c.fillText(letters[i], tx, ty);
      });
    };
    // Some creatures look left. Turn one round, so that a pair face each other.
    const creature = (name, x, y, size, ink, flip) => {
      const beast = root.Creatures?.creatureFor(name);
      if (!beast) return;
      c.save();
      c.translate(x, y);
      if (flip) c.scale(-1, 1);
      root.Creatures.paint(c, beast.id, 0, 0, size, ink, 1);
      c.restore();
    };

    const faceOf = (name, x, y, size, flip) => {
      const at = root.Creatures?.creatureFor(name)?.face;
      if (!at) return null;
      const k = size / 400;
      return [
        x + (at[0] - 200) * k * (flip ? -1 : 1),
        y + (at[1] - 200) * k,
        at[2] * k,
      ];
    };

    // The block, on its paper. A phone has no paper, so there the block fills the screen.
    c.globalAlpha = 1;
    c.fillStyle = PAPER;
    c.fillRect(0, 0, w, h);
    const bleed = theme.light || h > w * 1.9 ? 0 : u * 0.026;
    c.fillStyle = theme.bg;
    if (bleed) {
      // A hand-inked edge is never quite straight.
      const random = randomFrom("edge"),
        edge = () => bleed + (random() - 0.5) * u * 0.0011;
      c.beginPath();
      for (let i = 0; i <= 90; i++)
        c.lineTo(bleed + ((w - 2 * bleed) * i) / 90, edge());
      for (let i = 1; i <= 90; i++)
        c.lineTo(w - edge(), bleed + ((h - 2 * bleed) * i) / 90);
      for (let i = 1; i <= 90; i++)
        c.lineTo(w - bleed - ((w - 2 * bleed) * i) / 90, h - edge());
      for (let i = 1; i < 90; i++)
        c.lineTo(edge(), h - bleed - ((h - 2 * bleed) * i) / 90);
      c.closePath();
      c.fill();
    } else c.fillRect(0, 0, w, h);

    // Artwork, then caption, centred together between the frame and the hill.
    let artHeight;
    const start = () => (free - artHeight) / 2 + top,
      words = () => start() + artHeight + gap;
    if (layout === "nights" && nights.length) {
      // Discs in a cluster, as large as they go, with the words between them.
      const plan = {
        1: { R: 0.34, tall: 0.9, spots: [[0, 0.375]], notes: [[0, 0.83]] },
        2: {
          R: 0.232,
          tall: 0.87,
          spots: [
            [-0.175, 0.255],
            [0.175, 0.615],
          ],
          notes: [
            [0.255, 0.13],
            [-0.255, 0.7],
          ],
        },
        3: {
          R: 0.194,
          tall: 0.95,
          spots: [
            [-0.215, 0.213],
            [0.215, 0.213],
            [0, 0.6],
          ],
          notes: [
            [-0.325, 0.51],
            [0.325, 0.51],
            [0, 0.885],
          ],
        },
      }[nights.length];
      const k = Math.min(u, free / plan.tall);
      artHeight = plan.tall * k;
      const y0 = start(),
        at = ([x, y]) => [cx + x * k, y0 + y * k],
        spots = plan.spots.map(at),
        R = plan.R * k;
      halo(
        cx,
        y0 + k * 0.32,
        R * RIM * 0.7,
        words(),
        plan.notes
          .map(at)
          .map(([x, y]) => [x, y + k * 0.018, k * 0.18, k * 0.085]),
      );
      if (nights.length > 1) {
        c.strokeStyle = theme.light ? "#a3341f" : theme.a;
        c.lineWidth = u * 0.0042;
        c.lineCap = "round";
        c.setLineDash([u * 0.0001, u * 0.0115]);
        c.beginPath();
        spots.forEach((spot, i) => (i ? c.lineTo(...spot) : c.moveTo(...spot)));
        c.stroke();
        c.setLineDash([]);
      }
      nights.forEach((night, i) => {
        const finish = compass(...spots[i], R, false);
        drawSky(night.sky, ...spots[i], R);
        finish();
      });
      nights.forEach((night, i) => {
        const [x, y] = at(plan.notes[i]),
          max = k * (nights.length === 3 && i < 2 ? 0.26 : 0.36);
        [
          [clean(night.label), 0.05, theme.ink, { family: DISPLAY }],
          [clean(night.when), 0.0285, theme.soft, {}],
          [clean(night.where), 0.0285, theme.soft, {}],
        ]
          .filter((r) => r[0])
          .forEach(([value, size, color, style], j) =>
            write(value, x, y + (j * 0.035 - 0.018) * k, size * k, color, {
              ...style,
              max,
            }),
          );
      });
    } else if (layout === "sky" && nights.length) {
      const R = Math.min(u * 0.4, free / 2 / RIM);
      artHeight = 2 * R * RIM;
      const y = start() + R * RIM;
      halo(cx, y, R * RIM, words());
      const finish = compass(cx, y, R, true);
      drawSky(nights[0].sky, cx, y, R);
      finish();
    } else if (layout === "both" && nights.length) {
      // The two of you as small moons, beside the sky you met under.
      const people = [first, second].filter(Boolean),
        tall = people.length ? 2.44 : 2 * RIM;
      const R = Math.min(u * 0.345, free / tall);
      artHeight = R * tall;
      const y = start() + R * RIM;
      halo(cx, y, R * RIM, words());
      const finish = compass(cx, y, R, true);
      drawSky(nights[0].sky, cx, y, R);
      finish();
      const r = R * 0.3,
        moons = people.map((_, i) => [
          cx + (people.length === 1 || i ? 1 : -1) * R * 0.96,
          y + R * 0.98,
        ]);
      if (moons.length === 2) {
        c.strokeStyle = theme.light ? "#a3341f" : theme.a;
        c.lineWidth = u * 0.0042;
        c.lineCap = "round";
        c.setLineDash([u * 0.0001, u * 0.0115]);
        c.beginPath();
        c.moveTo(...moons[0]);
        c.quadraticCurveTo(cx, y + R * 1.42, ...moons[1]);
        c.stroke();
        c.setLineDash([]);
      }
      people.forEach((name, i) => {
        const [x, py] = moons[i];
        c.fillStyle = theme.bg;
        dot(x, py, r * 1.17);
        disc(x, py, r, () =>
          creature(
            name,
            x,
            py,
            r * 1.72,
            {
              line: theme.a,
              gold: theme.a,
              fill: theme.glow,
              dark: theme.disc,
            },
            people.length === 2 && !i,
          ),
        );
        nameStars(name, x, py, r * 1.24, {
          face: faceOf(name, x, py, r * 1.72, people.length === 2 && !i),
        });
        ring(x, py, r * 1.01, u * 0.0022);
        ring(x, py, r * 1.1, u * 0.0044);
      });
    } else if (bold) {
      // One enormous moon, one creature cut out of it, and a name.
      artHeight = Math.min(free, u * 0.98);
      const size = artHeight,
        y = start() + size / 2,
        R = size * 0.46,
        inks = theme.light
          ? ["#8f2c1c", "#b8432a", "#dd6535"]
          : ["#cf8a34", theme.a, "#fff0c4"];
      halo(cx, y, R * 1.03, words());
      c.fillStyle = theme.bg;
      dot(cx, y, R * 1.045);
      c.fillStyle = inks[1];
      dot(cx, y, R);
      // The moon is turned on a lathe: rings of cuts, darker to the lower left.
      const random = randomFrom("moon"),
        lists = [[], []],
        step = R * (options.small ? 0.05 : 0.021);
      for (let q = step; q < R * 0.985; q += step)
        for (let a = random(); a < TAU + 1; ) {
          const long = ((0.06 + random() * 0.3) * R) / q,
            light = Math.cos(a + 0.8) * (q / R) + (random() - 0.5) * 0.5;
          if (Math.abs(light) > 0.16)
            lists[light > 0 ? 1 : 0].push([
              q,
              a,
              Math.min(long, 1.4),
              step * 0.3 * Math.min(1, Math.abs(light) * 1.3),
            ]);
          a += long * 1.06;
        }
      lists.forEach((list, i) => {
        c.fillStyle = inks[i ? 2 : 0];
        c.beginPath();
        for (const [q, a, long, fat] of list) arcCut(c, cx, y, q, a, long, fat);
        c.fill();
      });
      ring(cx, y, R, u * 0.004, theme.light ? theme.ink : "#071420");
      if (first) {
        const body = theme.light ? theme.disc : theme.bg;
        creature(first, cx, y, size * 0.97, {
          line: theme.light ? theme.a : "#fff0c4",
          gold: theme.a,
          fill: body,
          dark: "#071420",
        });
        nameStars(first, cx, y, size * 0.6, {
          face: faceOf(first, cx, y, size * 0.97),
        });
      }
    } else {
      // A window like the one on the cards, wide enough for two.
      const wide = Math.min(w - 2 * m - u * 0.09, u * 0.84);
      artHeight = Math.min(free, wide * 1.12);
      const y0 = start(),
        base = y0 + artHeight,
        rise = Math.min(wide * 0.3, artHeight * 0.36),
        cy = y0 + artHeight * 0.55;
      const arch = (grow) => {
        const l = cx - wide / 2 - grow,
          r = cx + wide / 2 + grow;
        c.beginPath();
        c.moveTo(l, base + grow);
        c.lineTo(l, y0 + rise);
        c.bezierCurveTo(
          l,
          y0 + rise * 0.36 - grow,
          cx - wide * 0.16,
          y0 + rise * 0.3 - grow,
          cx,
          y0 - grow * 1.3,
        );
        c.bezierCurveTo(
          cx + wide * 0.16,
          y0 + rise * 0.3 - grow,
          r,
          y0 + rise * 0.36 - grow,
          r,
          y0 + rise,
        );
        c.lineTo(r, base + grow);
        c.closePath();
      };
      halo(cx, cy, wide * 0.5, y0 + rise * 1.6);
      c.save();
      arch(0);
      c.fillStyle = theme.disc;
      c.fill();
      c.clip();
      // Light behind the creatures, as rays of tapered cuts
      const random = randomFrom(`${first}|${second}`.toLowerCase());
      for (const [color, count, lo, hi] of [
        [theme.glow, 260, 0.02, 0.36],
        [theme.cuts[theme.light ? 1 : 0], 200, 0.3, 0.5],
        [theme.cuts[1], 90, 0.46, 0.62],
      ]) {
        c.fillStyle = color;
        c.beginPath();
        for (let i = 0; i < count; i++) {
          const a = ((i + random() * 0.6) / count) * TAU,
            from = wide * (lo + random() * 0.06),
            to = wide * (hi + random() * 0.22),
            half = (TAU / count) * 0.36;
          c.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
          c.lineTo(
            cx + Math.cos(a - half) * to * 0.7,
            cy + Math.sin(a - half) * to * 0.7,
          );
          c.lineTo(cx + Math.cos(a) * to, cy + Math.sin(a) * to);
          c.lineTo(
            cx + Math.cos(a + half) * to * 0.7,
            cy + Math.sin(a + half) * to * 0.7,
          );
        }
        c.fill();
      }
      const people = [first, second].filter(Boolean),
        pair = people.length === 2,
        side = Math.min(
          wide * (pair ? 0.6 : 0.94),
          artHeight * (pair ? 0.62 : 0.9),
        ),
        dx = Math.min(wide * 0.225, side * 0.42),
        dy = Math.min(artHeight * 0.16, side * 0.28);
      const places = people.map((_, i) =>
        pair ? [cx + (i ? dx : -dx), cy + (i ? dy : -dy)] : [cx, cy],
      );
      people.forEach((name, i) =>
        creature(
          name,
          ...places[i],
          side,
          {
            line: i ? theme.b : theme.a,
            gold: i ? theme.b : theme.a,
            fill: theme.disc,
            dark: "#071420",
          },
          pair && !i,
        ),
      );
      people.forEach((name, i) =>
        nameStars(name, ...places[i], side * 0.62, {
          labels: true,
          face: faceOf(name, ...places[i], side, pair && !i),
        }),
      );
      c.restore();
      c.strokeStyle = metal;
      c.lineWidth = u * 0.0046;
      arch(0);
      c.stroke();
      c.lineWidth = u * 0.0018;
      arch(u * 0.012);
      c.stroke();
    }

    // The hill, then the frame over its edges.
    const land = hillIn(theme.plate);
    if (land) {
      c.save();
      framePath(inset, u * 0.034);
      c.clip();
      c.imageSmoothingQuality = "high";
      c.drawImage(land, inset, h - inset - hillHeight, hillWidth, hillHeight);
      c.restore();
    }
    c.strokeStyle = metal;
    c.lineWidth = u * 0.005;
    framePath(m, u * 0.034);
    c.stroke();
    c.lineWidth = u * 0.0018;
    framePath(inset, u * 0.034);
    c.stroke();
    c.fillStyle = metal;
    for (const x of [m + u * 0.003, w - m - u * 0.003])
      for (const y of [m + u * 0.003, h - m - u * 0.003])
        sparkAt(c, x, y, u * 0.021);

    let y = words();
    for (const [value, size, color, style, advance] of caption)
      write(value, cx, (y += advance), size, color, style);
    return {
      captionBottom: y,
      limit: skyline,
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
    load,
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
