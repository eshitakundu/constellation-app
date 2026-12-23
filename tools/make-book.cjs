/* Paints the parts of the book: parchment, borders, initials, the cover, and
   the two people having a disagreement in the margins.
   Needs Playwright and the site running on http://localhost:8080. */
const { chromium } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");

const paintBook = async () => {
  const { limb } = Engrave,
    { rng, form, line, dot, snail } = Scene.kit,
    { spark, moon, list, paint } = Creatures;
  const INK = "#2b1712",
    GOLD = ["#6e3d14", "#b87a26", "#e6ac3f", "#ffd978", "#fff3c4"],
    RED = ["#4a1414", "#8b2a1e", "#b8432a", "#dd7a4a", "#f7c08c"],
    BLUE = ["#0f2a44", "#1d4a6c", "#31769a", "#76b0bf", "#cfe6dc"],
    GREEN = ["#173a2c", "#2c6246", "#4f8d5c", "#94bb77", "#dbe2a6"];
  const files = {};
  const sheet = (name, w, h, draw, quality = 0.9) => {
    const canvas = Object.assign(document.createElement("canvas"), {
      width: w,
      height: h,
    });
    draw(canvas.getContext("2d"));
    files[name] = canvas.toDataURL("image/webp", quality);
    return canvas;
  };
  const ring = (x, y, a, b = a) =>
    `M${x - a} ${y}A${a} ${b} 0 1 1 ${x + a} ${y}A${a} ${b} 0 1 1 ${x - a} ${y}Z`;
  const solid = (c, d, box, inks, more) =>
    form(c, d, {
      box,
      inks,
      gap: 2.6,
      len: 9,
      wide: 1.2,
      edge: 1.8,
      ink: INK,
      light: [-0.3, -0.8, 0.4],
      ...more,
    });
  const at = (c, x, y, a, s, draw) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    draw(c);
    c.restore();
  };

  /* ---------- parchment, which joins up with itself on every side ---------- */
  sheet(
    "parchment",
    900,
    900,
    (c) => {
      const N = 900,
        r = rng(5);
      const field = (cells) => {
        const g = Array.from({ length: cells * cells }, () => r());
        return (x, y) => {
          const u = (x / N) * cells,
            v = (y / N) * cells,
            i = Math.floor(u),
            j = Math.floor(v),
            e = (t) => t * t * (3 - 2 * t),
            p = (a, b) => g[(b % cells) * cells + (a % cells)],
            s = e(u - i),
            t = e(v - j);
          return (
            (p(i, j) * (1 - s) + p(i + 1, j) * s) * (1 - t) +
            (p(i, j + 1) * (1 - s) + p(i + 1, j + 1) * s) * t
          );
        };
      };
      const a = field(4),
        b = field(9),
        d = field(28),
        e = field(110),
        image = c.createImageData(N, N);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const cloud =
              a(x, y) * 0.5 + b(x, y) * 0.3 + d(x, y) * 0.14 + e(x, y) * 0.06,
            v = (cloud - 0.5) * 46 + (r() - 0.5) * 7,
            i = (y * N + x) * 4;
          image.data[i] = 240 + v * 0.62;
          image.data[i + 1] = 221 + v * 0.86;
          image.data[i + 2] = 176 + v * 1.15;
          image.data[i + 3] = 255;
        }
      c.putImageData(image, 0, 0);
      const wrap = (x, y, m, draw) => {
        for (const p of [-N, 0, N])
          for (const q of [-N, 0, N])
            if (x + p > -m && x + p < N + m && y + q > -m && y + q < N + m) {
              c.save();
              c.translate(x + p, y + q);
              draw();
              c.restore();
            }
      };
      // Fibres, and the brown spots old paper gets
      c.lineCap = "round";
      for (let i = 0; i < 900; i++) {
        const x = r() * N,
          y = r() * N,
          t = r() * 7,
          l = 5 + r() * 16,
          q = r() - 0.5,
          light = r() < 0.5;
        wrap(x, y, 30, () => {
          c.strokeStyle = light ? "#fff6d855" : "#8a5a2a1c";
          c.lineWidth = 0.8;
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(
            Math.cos(t) * l * 0.5 + q * 8,
            Math.sin(t) * l * 0.5,
            Math.cos(t) * l,
            Math.sin(t) * l,
          );
          c.stroke();
        });
      }
      for (let i = 0; i < 60; i++) {
        const x = r() * N,
          y = r() * N,
          s = 1 + r() ** 3 * 5,
          o = Math.round(17 + r() * 26).toString(16);
        // Soft, and darker at the rim, as a drop dries
        wrap(x, y, 14, () => {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 1.5);
          g.addColorStop(0, `#8a4f1e${o}`);
          g.addColorStop(0.55, `#8a4f1e${o}`);
          g.addColorStop(1, "#8a4f1e00");
          c.fillStyle = g;
          c.beginPath();
          c.ellipse(0, 0, s * 1.5, s * (1.1 + (i % 4) * 0.1), i, 0, 7);
          c.fill();
        });
      }
    },
    0.94,
  );

  /* ---------- vines ---------- */
  const leaf = (c, x, y, a, s, inks) =>
    at(c, x, y, a, s, () => {
      solid(
        c,
        "M0 0C6 -14 20 -16 24 -30C32 -22 34 -14 32 -8C42 -12 52 -8 60 0C52 8 42 12 32 8C34 14 32 22 24 30C20 16 6 14 0 0Z",
        [0, -30, 60, 60],
        inks,
        { flow: (px, py) => py * 0.03, edge: 2 },
      );
      line(c, "M4 0H46M20 -3L26 -16M20 3L26 16", 1.4, INK);
    });
  const bloom = (c, x, y, s, inks, a = 0) =>
    at(c, x, y, a, s, () => {
      for (let i = 0; i < 5; i++)
        at(c, 0, 0, (i / 5) * Math.PI * 2, 1, () =>
          solid(
            c,
            "M0 0C-16 -10 -15 -31 0 -30C15 -31 16 -10 0 0Z",
            [-16, -32, 32, 32],
            inks,
            { flow: () => Math.PI / 2 },
          ),
        );
      dot(c, ring(0, 0, 9.5), INK);
      dot(c, ring(0, 0, 7.5), "#ffd05c");
      dot(c, ring(-2, -2, 2.6), "#fff3c4");
    });
  // A gilded ball with ink whiskers, as scribes put wherever there was room
  const bead = (c, x, y, r, a) => {
    for (const q of [-0.5, 0, 0.5])
      line(
        c,
        `M${x} ${y}l${Math.cos(a + q) * r * 2.5} ${Math.sin(a + q) * r * 2.5}`,
        1.2,
        INK,
      );
    dot(c, ring(x, y, r + 1.6), INK);
    dot(c, ring(x, y, r), "#eeb03e");
    dot(c, ring(x - r * 0.3, y - r * 0.3, r * 0.38), "#fff3c4");
  };
  const stem = (c, pts, w, inks = GREEN) => {
    const d = limb(pts, w, 0.55);
    line(c, d, 4, INK);
    dot(c, d, inks[2]);
    line(
      c,
      "M" +
        pts
          .slice(0, -4)
          .map(([x, y]) => `${(x - 1).toFixed(1)} ${(y - 1).toFixed(1)}`)
          .join("L"),
      1.3,
      inks[4],
    );
  };
  const curl = (x, y, r, from, turns, inward = 0.18) =>
    Array.from({ length: 60 }, (_, i) => {
      const t = i / 59,
        a = from + turns * Math.PI * 2 * t,
        q = r * (1 - t * (1 - inward));
      return [x + Math.cos(a) * q, y + Math.sin(a) * q];
    });

  /* ---------- the border: corners of 300, sides that repeat every 150 ---------- */
  const border = (gold) => (c) => {
    const N = 1200,
      B = 62;
    const bar = () => {
      // One side: a gilded bar, with a second colour let into it
      dot(c, `M${B - 9} ${B - 9}H${N - B + 9}V${B + 9}H${B - 9}Z`, INK);
      dot(c, `M${B - 7} ${B - 7}H${N - B + 7}V${B + 7}H${B - 7}Z`, "#e6ac3f");
      dot(c, `M${B - 7} ${B - 7}H${N - B + 7}V${B - 4}H${B - 7}Z`, "#fff0b8");
      if (gold) return;
      for (let x = 300; x < 900; x += 150) {
        dot(c, `M${x + 12} ${B - 3}H${x + 63}V${B + 3}H${x + 12}Z`, "#b8432a");
        dot(c, `M${x + 87} ${B - 3}H${x + 138}V${B + 3}H${x + 87}Z`, "#1d4a6c");
      }
    };
    for (let s = 0; s < 4; s++) {
      c.save();
      c.translate(N / 2, N / 2);
      c.rotate((s * Math.PI) / 2);
      c.translate(-N / 2, -N / 2);
      bar();
      for (let x = 300; x < 900; x += 150) {
        bead(c, x + 75, B - 23, 5.5, -Math.PI / 2);
        for (const m of [-1, 1])
          at(c, x + 75, B + 13, Math.PI / 2 + m * 0.95, 0.42, () =>
            leaf(c, 0, 0, 0, 1, m < 0 ? GREEN : gold ? GREEN : RED),
          );
      }
      c.restore();
    }
    for (let s = 0; s < 4; s++) {
      c.save();
      if (s % 2) {
        c.translate(N, 0);
        c.scale(-1, 1);
      }
      if (s > 1) {
        c.translate(0, N);
        c.scale(1, -1);
      }
      const half = (flip) => {
        c.save();
        if (flip) c.transform(0, 1, 1, 0, 0, 0);
        // A shoot along the side, with leaves above and below it
        const pts = Array.from({ length: 50 }, (_, i) => {
          const t = i / 49;
          return [
            96 + t * 176,
            B + 24 + Math.sin(t * 9.4) * 17 * (1 - t * 0.4),
          ];
        });
        stem(c, pts, 4);
        leaf(c, 142, 100, 1.15, 0.72, flip ? BLUE : RED);
        leaf(c, 186, 66, -0.95, 0.66, GREEN);
        leaf(c, 222, 98, 0.95, 0.58, flip ? RED : BLUE);
        bead(c, 279, B + 26, 7, 0.1);
        bead(c, 252, B - 26, 5.5, -1.3);
        bead(c, 168, B + 74, 5.5, 1.4);
        c.restore();
      };
      half(false);
      half(true);
      stem(c, curl(B + 6, B + 6, 47, 0.8, 1.5), 5);
      leaf(c, B + 34, B + 40, 0.785, 0.95, GREEN);
      bloom(c, B, B, 1.02, s === 0 || s === 3 ? RED : BLUE, 0.3);
      bead(c, 24, 24, 7, -2.36);
      bead(c, 118, 122, 7, 0.785);
      c.restore();
    }
  };
  sheet("border", 1200, 1200, border(false));

  /* ---------- the square an initial stands on ---------- */
  for (const [name, field, wash] of [
    ["red", "#8f2a1d", "#c2573a"],
    ["blue", "#153f5f", "#2f7596"],
    ["green", "#1f4f3b", "#4d8a62"],
  ])
    sheet(`initial-${name}`, 260, 260, (c) => {
      dot(c, "M0 0H260V260H0Z", INK);
      const g = c.createLinearGradient(0, 0, 260, 260);
      g.addColorStop(0, "#fff0b8");
      g.addColorStop(0.45, "#e6ac3f");
      g.addColorStop(1, "#a9691f");
      c.fillStyle = g;
      c.fillRect(5, 5, 250, 250);
      dot(c, "M20 20H240V240H20Z", INK);
      dot(c, "M23 23H237V237H23Z", field);
      c.save();
      c.beginPath();
      c.rect(23, 23, 214, 214);
      c.clip();
      // White vine, done with a very thin pen
      const r = rng(name.length * 7);
      for (const [x, y, q, a, t] of [
        [72, 70, 46, 0, 1.7],
        [190, 74, 44, 2, -1.7],
        [70, 188, 46, 4, -1.8],
        [188, 188, 48, 5, 1.8],
        [130, 130, 34, 1, 1.6],
      ]) {
        const pts = curl(x, y, q, a, t);
        line(
          c,
          "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L"),
          3.4,
          wash,
        );
        line(
          c,
          "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L"),
          1.3,
          "#ffe9b8cc",
        );
        for (let i = 6; i < 50; i += 9) {
          const [px, py] = pts[i],
            u = Math.atan2(py - y, px - x);
          dot(
            c,
            `M${px} ${py}q${Math.cos(u + 0.7) * 9} ${Math.sin(u + 0.7) * 9} ${Math.cos(u) * 14} ${Math.sin(u) * 14}q${-Math.cos(u - 0.7) * 9} ${-Math.sin(u - 0.7) * 9} ${-Math.cos(u) * 14} ${-Math.sin(u) * 14}z`,
            "#ffe9b8aa",
          );
        }
      }
      for (let i = 0; i < 34; i++)
        dot(
          c,
          ring(28 + r() * 204, 28 + r() * 204, 0.8 + r() * 1.4),
          "#ffe9b8aa",
        );
      c.restore();
    });

  /* ---------- a tailpiece, for the end of a chapter ---------- */
  sheet("tailpiece", 640, 150, (c) => {
    for (const m of [-1, 1]) {
      c.save();
      c.translate(320, 74);
      c.scale(m, 1);
      stem(
        c,
        Array.from({ length: 60 }, (_, i) => {
          const t = i / 59;
          return [18 + t * 220, Math.sin(t * 9) * 20 * (1 - t * 0.5)];
        }),
        4.4,
      );
      stem(c, curl(236, 14, 26, -1.6, 1.4), 3.6);
      leaf(c, 54, 14, 0.8, 0.72, RED);
      leaf(c, 92, -6, -0.9, 0.72, GREEN);
      leaf(c, 134, 0, 0.9, 0.66, BLUE);
      leaf(c, 176, -6, -0.8, 0.6, GREEN);
      bead(c, 212, -30, 6, -1.2);
      bead(c, 288, 0, 7, 0);
      bead(c, 118, 48, 5.5, 1.4);
      c.restore();
    }
    bloom(c, 320, 74, 1.2, RED);
  });

  /* ---------- the margin: a mouse in armour, and a snail ---------- */
  const STEEL = ["#33404a", "#5f7480", "#93a9ad", "#cbd8d2", "#fbf7e4"],
    FUR = ["#4c3a35", "#7c6358", "#a98f7d", "#d6c0a4", "#f7e6c6"];
  const mouse = (running) => (c) => {
    c.translate(150, 262);
    if (running) c.rotate(0.12);
    line(
      c,
      "M-30 -34C-78 -20 -104 -52 -92 -84C-86 -100 -66 -96 -70 -82",
      8,
      INK,
    );
    line(
      c,
      "M-30 -34C-78 -20 -104 -52 -92 -84C-86 -100 -66 -96 -70 -82",
      4.6,
      "#d9a08a",
    );
    // Feet
    for (const [x, y, a] of running
      ? [
          [-44, -14, 0.9],
          [38, -10, -0.5],
        ]
      : [
          [-16, 0, 0],
          [20, 0, 0],
        ])
      at(c, x, y, a, 1, () =>
        solid(
          c,
          "M-12 -26C-14 -14 -16 -6 -12 0H18C20 -8 10 -13 4 -14L4 -28Z",
          [-16, -28, 36, 28],
          STEEL,
        ),
      );
    // A tabard, with a star on it
    solid(
      c,
      "M-24 -112C-38 -84 -44 -50 -38 -22C-20 -14 22 -14 38 -22C42 -50 34 -86 20 -112C6 -120 -12 -120 -24 -112Z",
      [-44, -120, 88, 108],
      RED,
      { flow: () => 1.5 },
    );
    line(c, "M-40 -44C-14 -36 16 -36 40 -44", 7, INK);
    line(c, "M-40 -44C-14 -36 16 -36 40 -44", 4, "#e6ac3f");
    dot(c, spark(2, -76, 19), INK);
    dot(c, spark(2, -76, 16), "#ffd978");
    // A lance, or a broom handle
    const lance = running ? "M-10 -84L86 -196" : "M-88 -76L246 -104";
    line(c, lance, 10, INK);
    line(c, lance, 6.4, "#b87a3c");
    if (!running) {
      solid(c, "M224 -112L268 -106L226 -92Z", [224, -112, 44, 20], STEEL);
      solid(
        c,
        "M150 -98C160 -120 176 -108 190 -126C196 -140 204 -132 210 -142L214 -103Z",
        [150, -142, 64, 46],
        GREEN,
      );
    } else line(c, "M78 -186L92 -204L84 -178Z", 4, INK);
    // The head, in profile, with a good deal of whisker
    solid(
      c,
      "M-34 -150C-34 -178 -6 -190 18 -180C38 -174 54 -156 70 -146C76 -140 72 -132 62 -130C44 -122 14 -112 -8 -116C-26 -120 -34 -132 -34 -150Z",
      [-36, -188, 112, 78],
      FUR,
      { flow: (x, y) => Math.atan2(y + 150, x + 10) + 1.5 },
    );
    solid(c, ring(-22, -186, 27, 29), [-50, -216, 56, 60], FUR);
    dot(c, ring(-21, -183, 16, 18), "#d9907c");
    dot(c, ring(71, -141, 6.5), INK);
    dot(c, ring(69, -143, 2), "#fff");
    dot(c, ring(29, -152, 7.5, 8.5), INK);
    dot(c, ring(31.5, -155, 2.8), "#fff");
    if (running) line(c, "M20 -168Q28 -173 37 -166", 2.6, INK);
    else line(c, "M18 -165L38 -162", 3, INK);
    line(c, "M48 -127Q56 -122 62 -129", 2, INK);
    line(
      c,
      "M54 -136C68 -132 80 -124 88 -114M56 -139C72 -138 86 -134 96 -128",
      1.3,
      INK,
    );
    // A saucepan, serving as a helmet
    solid(
      c,
      "M-30 -176C-28 -206 -6 -222 16 -218C38 -214 46 -198 44 -176C20 -188 -8 -188 -30 -176Z",
      [-32, -222, 78, 48],
      STEEL,
    );
    line(c, "M-34 -174C-8 -187 22 -187 48 -174", 6.5, INK);
    line(c, "M-34 -174C-8 -187 22 -187 48 -174", 3.4, "#cbd8d2");
    // A feather
    solid(
      c,
      "M6 -218C-2 -244 -30 -262 -56 -250C-48 -244 -52 -236 -44 -234C-46 -226 -36 -226 -34 -220C-22 -220 -8 -218 6 -218Z",
      [-56, -258, 64, 42],
      BLUE,
      { flow: () => 0.5 },
    );
    // The arm that holds it
    solid(
      c,
      running
        ? "M-6 -106C14 -108 24 -94 14 -80C4 -70 -14 -76 -16 -90Z"
        : "M-10 -106C14 -108 38 -100 36 -86C34 -76 10 -74 -8 -82Z",
      [-18, -110, 56, 40],
      STEEL,
    );
    dot(c, ring(running ? 6 : 34, -88, 9.5), INK);
    dot(c, ring(running ? 6 : 34, -88, 7), "#d9a08a");
  };
  sheet("margin-knight", 440, 280, mouse(false));
  sheet("margin-flight", 300, 280, mouse(true));
  sheet("margin-snail", 300, 220, (c) => {
    c.translate(150, 206);
    c.scale(1.75, 1.75);
    snail(c);
  });

  /* ---------- the cover ---------- */
  const W = 1040,
    H = 1440;
  await Promise.all([
    document.fonts.load("80px 'Berkshire Swash'"),
    document.fonts.load("italic 46px 'IM Fell'"),
  ]);
  sheet(
    "book-cover",
    W,
    H,
    (c) => {
      const r = rng(41);
      dot(c, `M0 0H${W}V${H}H0Z`, "#4d1519");
      const glow = c.createRadialGradient(
        W * 0.46,
        H * 0.4,
        60,
        W / 2,
        H / 2,
        H * 0.72,
      );
      glow.addColorStop(0, "#8a2c26");
      glow.addColorStop(0.55, "#641c1e");
      glow.addColorStop(1, "#320c12");
      c.fillStyle = glow;
      c.fillRect(0, 0, W, H);
      // Grain
      for (let i = 0; i < 15000; i++) {
        const x = r() * W,
          y = r() * H;
        c.strokeStyle = r() < 0.5 ? "#2a070d44" : "#c8634a26";
        c.lineWidth = 1.3;
        c.beginPath();
        c.arc(x, y, 2 + r() * 4, r() * 6, r() * 6 + 2.4);
        c.stroke();
      }
      // The hinge
      const hinge = c.createLinearGradient(0, 0, 96, 0);
      hinge.addColorStop(0, "#1d060a");
      hinge.addColorStop(0.35, "#6a2020");
      hinge.addColorStop(0.72, "#1d060acc");
      hinge.addColorStop(0.84, "#a2443366");
      hinge.addColorStop(1, "#0000");
      c.fillStyle = hinge;
      c.fillRect(0, 0, 96, H);
      const foil = c.createLinearGradient(0, 0, W, H);
      [
        "#fff0b0",
        "#d9972f",
        "#ffe08a",
        "#b87423",
        "#ffd978",
        "#a4621b",
      ].forEach((q, i) => foil.addColorStop(i / 5, q));
      const stamp = (d, w) => {
        c.save();
        c.translate(1.5, 2.5);
        line(c, d, w + 1, "#22060acc");
        c.restore();
        line(c, d, w, foil);
      };
      const press = (d) => {
        c.save();
        c.translate(1.5, 2.5);
        dot(c, d, "#22060acc");
        c.restore();
        dot(c, d, foil);
      };
      const box = (x, y, q, z) => `M${x} ${y}H${q}V${z}H${x}Z`;
      stamp(box(134, 44, W - 44, H - 44), 7);
      stamp(box(150, 60, W - 60, H - 60), 2);
      stamp(box(214, 124, W - 124, H - 124), 2);
      stamp(box(222, 132, W - 132, H - 132), 5);
      // Stars and moons in the frame
      const run = (n, x0, y0, x1, y1) => {
        for (let i = 1; i < n; i++) {
          const x = x0 + ((x1 - x0) * i) / n,
            y = y0 + ((y1 - y0) * i) / n;
          press(i % 2 ? spark(x, y, 21) : moon(x - 3, y, 13));
        }
      };
      run(12, 182, 92, W - 92, 92);
      run(12, 182, H - 92, W - 92, H - 92);
      run(18, 182, 92, 182, H - 92);
      run(18, W - 92, 92, W - 92, H - 92);
      const cx = 137 + (W - 137 - 45) / 2 + 1,
        cy = 838;
      // Twelve creatures in a ring, in foil
      list.forEach(({ id }, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2,
          x = cx + Math.cos(a) * 250,
          y = cy + Math.sin(a) * 250;
        paint(
          c,
          id,
          x,
          y,
          112,
          {
            fill: "#e2a844",
            line: "#4a1216",
            gold: "#fff0b8",
            dark: "#3a0d12",
          },
          1,
        );
      });
      const circle = (q) => ring(cx, cy, q);
      stamp(circle(315), 5);
      stamp(circle(326), 1.8);
      stamp(circle(194), 5);
      stamp(circle(183), 1.8);
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2,
          q = i % 2 ? 128 : 116;
        stamp(
          `M${cx + Math.cos(a) * q} ${cy + Math.sin(a) * q}L${cx + Math.cos(a) * (i % 4 ? 152 : 172)} ${cy + Math.sin(a) * (i % 4 ? 152 : 172)}`,
          i % 4 ? 2 : 4,
        );
      }
      // The Moon, asleep in the middle of it
      solid(
        c,
        circle(100),
        [cx - 100, cy - 100, 200, 200],
        ["#8b5a28", "#cf9a45", "#f0cd7c", "#fbebc6", "#fffbe8"],
        { flow: (x, y) => Math.atan2(y - cy, x - cx) + 1.57, ink: "#22060a" },
      );
      at(c, cx, cy, 0, 1.25, () => {
        line(
          c,
          "M-46 -8Q-32 6 -18 -8M18 -8Q32 6 46 -8M-44 -4L-49 2M-32 0V8M-20 -4L-15 2M20 -4L15 2M32 0V8M44 -4L49 2",
          2.8,
          "#4a1d1a",
        );
        line(c, "M-2 -14C2 4 -10 16 2 20", 2.4, "#4a1d1a");
        line(c, "M-16 38Q0 50 16 38", 3, "#a83a2a");
        dot(c, ring(-44, 20, 11, 7), "#dd735566");
        dot(c, ring(44, 20, 11, 7), "#dd735566");
      });
      // The title
      c.textAlign = "center";
      const title = (text, y, size) => {
        c.font = `${size}px "Berkshire Swash"`;
        c.fillStyle = "#22060a";
        c.fillText(text, cx + 2, y + 4);
        c.fillStyle = foil;
        c.fillText(text, cx, y);
      };
      title("Your", 258, 108);
      title("Constellation", 378, 114);
      c.font = `italic 46px "IM Fell"`;
      c.fillStyle = "#ffd978";
      c.fillText("A Book of Names", cx, 1264);
      press(spark(cx - 214, 1250, 20));
      press(spark(cx + 214, 1250, 20));
      // Brass corners
      for (const [x, y, sx, sy] of [
        [W, 0, -1, 1],
        [W, H, -1, -1],
      ]) {
        c.save();
        c.translate(x, y);
        c.scale(sx, sy);
        solid(
          c,
          "M0 0H168C150 22 132 24 118 52C96 50 92 60 88 88C60 92 50 96 52 118C24 132 22 150 0 168Z",
          [0, 0, 168, 168],
          GOLD,
          { edge: 4, ink: "#22060a", flow: () => 0.8 },
        );
        dot(c, ring(44, 44, 17), "#22060a");
        solid(c, ring(44, 44, 14), [30, 30, 28, 28], GOLD);
        c.restore();
      }
    },
    0.88,
  );
  return files;
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error));
  await page.goto("http://localhost:8080/");
  await page.waitForFunction(() => globalThis.Scene?.kit);
  const files = await page.evaluate(paintBook);
  for (const [name, data] of Object.entries(files)) {
    const file = path.join(__dirname, "../frontend/images", `${name}.webp`);
    fs.writeFileSync(file, Buffer.from(data.split(",")[1], "base64"));
    console.log(name, Math.round(fs.statSync(file).size / 1024), "KB");
  }
  await browser.close();
})();
