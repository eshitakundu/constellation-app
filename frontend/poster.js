/* Poster renderer shared by the studio, the example images, and the tests. */
(function (root) {
  "use strict";
  const themes = {
    midnight: {
      name: "Midnight",
      bg: "#0a0b1e",
      disc: "#11143a",
      glow: "#3b2a78",
      ink: "#f4efff",
      soft: "#b9b1d8",
      a: "#c9a6ff",
      b: "#7fe3ff",
      bridge: "#ffd98a",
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
  // Every print size stays below 16.7 million pixels, the canvas limit on many iPhones.
  const sizes = {
    r45: { name: "8×10 to 16×20 in", w: 3600, h: 4500 },
    a: { name: "A4 or A3", w: 3394, h: 4800 },
    r23: { name: "12×18 to 24×36 in", w: 3264, h: 4896 },
    square: { name: "Square, 12×12 in", w: 3600, h: 3600 },
    phone: { name: "Phone wallpaper", w: 1440, h: 3120 },
  };
  const freeSize = { w: 1080, h: 1350 };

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

  // Scale a constellation evenly so it fills, and stays inside, a w × h box.
  function fitStars(stars, cx, cy, w, h) {
    const xs = stars.map((s) => s.x),
      ys = stars.map((s) => s.y);
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    const scale = Math.min(w / (x1 - x0 || 1), h / (y1 - y0 || 1));
    return stars.map((s) => [
      cx + (s.x - (x0 + x1) / 2) * scale,
      cy + (s.y - (y0 + y1) / 2) * scale,
    ]);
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
    const first = (options.first || "").trim(),
      second = (options.second || "").trim();
    const one = root.generateConstellation(first),
      two = root.generateConstellation(second);
    const u = Math.min(w, h * 0.75);
    const serif = (size, weight = 500) =>
      `${weight} ${size}px Cormorant, Georgia, serif`;
    const text = (value, y, size, color, weight, spacing = 0) => {
      c.letterSpacing = `${spacing * size}px`;
      do c.font = serif(size, weight);
      while (
        c.measureText(value).width > u * 0.84 &&
        (size *= 0.95) > u * 0.008
      );
      c.fillStyle = color;
      // Letter spacing adds a trailing gap, so nudge the text back to centre.
      c.fillText(value, w / 2 + (spacing * size) / 2, y);
      c.letterSpacing = "0px";
    };

    // Lay out the caption first, so the whole composition can be centred.
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.font = serif(u * 0.034);
    const message = wrap(c, (options.message || "").trim(), u * 0.76).slice(
      0,
      3,
    );
    const title = (options.title || "").trim().toUpperCase();
    const date = (options.date || "").trim();
    const R = u * 0.4;
    const caption =
      u * 0.15 +
      (title ? u * 0.055 : 0) +
      message.length * u * 0.045 +
      (message.length ? u * 0.02 : 0) +
      (date ? u * 0.055 : 0);
    const cy = (h - 2 * R - caption) / 2 + R,
      cx = w / 2;

    c.fillStyle = theme.bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = theme.soft;
    c.lineWidth = u * 0.0016;
    c.globalAlpha = 0.6;
    const m = u * 0.045;
    c.strokeRect(m, m, w - 2 * m, h - 2 * m);
    c.globalAlpha = 1;

    c.save();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = theme.disc;
    c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    const glow = c.createRadialGradient(
      cx - R * 0.25,
      cy - R * 0.2,
      0,
      cx,
      cy,
      R,
    );
    glow.addColorStop(0, theme.glow);
    glow.addColorStop(1, theme.disc);
    c.fillStyle = glow;
    c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    // The background stars are seeded, so a repeat download is identical.
    const random = randomFrom(`${one.text}|${two.text}`);
    c.fillStyle = "#fff";
    for (let i = 0; i < 420; i++) {
      c.globalAlpha = 0.15 + random() * 0.6;
      c.beginPath();
      c.arc(
        cx + (random() * 2 - 1) * R,
        cy + (random() * 2 - 1) * R,
        u * (0.0005 + random() ** 3 * 0.0018),
        0,
        Math.PI * 2,
      );
      c.fill();
    }
    c.globalAlpha = 1;
    const map = (data, points, color) => {
      c.strokeStyle = color;
      c.lineWidth = u * 0.0026;
      c.beginPath();
      for (const [i, j] of data.edges) {
        c.moveTo(...points[i]);
        c.lineTo(...points[j]);
      }
      c.stroke();
      data.stars.forEach((star, i) => {
        const r = u * (0.003 + star.size * 0.16);
        c.shadowColor = color;
        c.shadowBlur = r * 4;
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(...points[i], r, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;
      });
    };
    if (one.stars.length && two.stars.length) {
      const p = fitStars(one.stars, cx - R * 0.4, cy, R * 0.68, R * 0.95);
      const q = fitStars(two.stars, cx + R * 0.4, cy, R * 0.68, R * 0.95);
      let best = Infinity,
        bridge;
      for (const s of p)
        for (const t of q) {
          const d = Math.hypot(s[0] - t[0], s[1] - t[1]);
          if (d < best) [best, bridge] = [d, [s, t]];
        }
      c.strokeStyle = theme.bridge;
      c.lineWidth = u * 0.0026;
      c.setLineDash([u * 0.006, u * 0.009]);
      c.beginPath();
      c.moveTo(...bridge[0]);
      c.lineTo(...bridge[1]);
      c.stroke();
      c.setLineDash([]);
      map(one, p, theme.a);
      map(two, q, theme.b);
    } else if (one.stars.length || two.stars.length) {
      const data = one.stars.length ? one : two;
      map(data, fitStars(data.stars, cx, cy, R * 1.25, R * 1.15), theme.a);
    }
    c.restore();
    c.strokeStyle = theme.ink;
    c.lineWidth = u * 0.0022;
    c.beginPath();
    c.arc(cx, cy, R + u * 0.012, 0, Math.PI * 2);
    c.stroke();

    let y = cy + R + u * 0.135;
    text(
      [first, second].filter(Boolean).join(" & "),
      y,
      u * 0.088,
      theme.ink,
      500,
    );
    if (title) text(title, (y += u * 0.055), u * 0.023, theme.soft, 600, 0.22);
    if (message.length) y += u * 0.02;
    for (const line of message)
      text(line, (y += u * 0.045), u * 0.034, theme.ink, 500);
    if (date) text(date, (y += u * 0.055), u * 0.026, theme.soft, 600, 0.12);
    if (options.credit)
      text(
        "constellation.eshita.dev",
        h - m - u * 0.018,
        u * 0.02,
        theme.soft,
        600,
        0.05,
      );
  }
  const api = { themes, sizes, freeSize, fitStars, drawPoster };
  root.Poster = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
