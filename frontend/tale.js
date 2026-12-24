/* A bedtime story: six pictures, six pages, and the names of whoever is reading. */
(() => {
  "use strict";
  const SIDE = 600, // every picture is drawn on a square this wide
    INK = "#2b1712",
    GOLD = "#e6ac3f",
    ink = (creature) => ({
      line: "#fff6da",
      gold: "#ffd978",
      fill: creature.field,
      dark: "#071420",
      glow: creature.glow,
      coat: true,
      twin: creature.twin,
    }),
    sheet = (w, h) =>
      Object.assign(document.createElement("canvas"), { width: w, height: h });

  let hills = null;
  const land = () =>
    (hills ??= new Promise((done) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = () => done(null);
      image.src = "images/poster-hill.webp";
    }));

  // How far down a creature's feet are, and how wide it stands, as parts of its square
  const stances = new Map();
  function stance(creature) {
    if (!stances.has(creature.id)) {
      const N = 120,
        canvas = sheet(N, N),
        c = canvas.getContext("2d", { willReadFrequently: true });
      Creatures.paint(c, creature.id, N / 2, N / 2, N, ink(creature), 1);
      const { data } = c.getImageData(0, 0, N, N);
      let foot = 0;
      for (let i = 3; i < data.length; i += 4)
        if (data[i] > 90) foot = Math.floor(i / 4 / N);
      stances.set(creature.id, (foot + 1) / N - 0.5);
    }
    return stances.get(creature.id);
  }
  const floats = { moth: 34, jellyfish: 26, koi: 22, serpent: 8 };

  function sky(c, seed) {
    c.fillStyle = "#0c2c40";
    c.fillRect(0, 0, SIDE, SIDE);
    Scene.sky(c, SIDE, SIDE, seed);
  }
  function moon(c, x, y, r) {
    const glow = c.createRadialGradient(x, y, r * 0.8, x, y, r * 2.4);
    glow.addColorStop(0, "#ffe9ae88");
    glow.addColorStop(1, "#ffe9ae00");
    c.fillStyle = glow;
    c.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
    c.save();
    c.translate(x, y);
    Scene.kit.moon(c, r);
    Scene.kit.moonFace(c, r * 0.98);
    c.restore();
  }
  // x is the part of the long engraving that comes to the picture's left edge.
  function hill(c, image, x, k, top) {
    if (image)
      c.drawImage(image, -x * k, top, image.width * k, image.height * k);
  }
  // The near ground, where somebody can stand
  function mound(c, crest, bow, seed) {
    const yf = (x) => crest + bow * ((x - SIDE / 2) / (SIDE / 2)) ** 2,
      { grass, cut, Bins, ramp, rng } = Scene.kit,
      G = ["#071722", "#0c2733", "#184a4c", "#3b7a66", "#a5b577"];
    c.beginPath();
    c.moveTo(-5, SIDE + 5);
    for (let x = -5; x <= SIDE + 5; x += 15) c.lineTo(x, yf(x));
    c.lineTo(SIDE + 5, SIDE + 5);
    c.closePath();
    c.fillStyle = G[0];
    c.fill();
    c.strokeStyle = "#050d15";
    c.lineWidth = 3;
    c.stroke();
    const bins = new Bins(),
      tone = ramp(G),
      r = rng(seed);
    for (let i = 0; i < 620; i++) {
      const x = r() * SIDE,
        d = r() ** 1.4,
        y = yf(x) + 6 + d * (SIDE - crest);
      cut(
        bins.get(tone(Math.round((0.62 * (1 - d) + r() * 0.2) * 8) / 8)),
        x,
        y,
        Math.atan((2 * bow * (x - SIDE / 2)) / (SIDE / 2) ** 2),
        14 + r() * 26,
        1.8,
        1.5,
      );
    }
    bins.flush(c);
    grass(c, 0, SIDE, yf, 0.8, seed, { inks: G });
    return yf;
  }
  function stand(
    c,
    creature,
    { x, ground, size },
    show,
    who,
    delay,
    flags = {},
  ) {
    const lift = (floats[creature.id] || 0) * (size / 260),
      up = jump(since(show, who)) + (flags.hop || 0),
      y = ground - stance(creature) * size - lift - up,
      tall = delay < 0 ? 1 : spring(show.pop, delay);
    if (tall < 0.02) return;
    x += show.lean * 11;
    c.fillStyle = "#040b12";
    c.globalAlpha = (lift || up ? 0.35 : 0.5) * Math.min(1, tall);
    c.beginPath();
    c.ellipse(x, ground + 3, size * 0.32, size * 0.035, 0, 0, 7);
    c.fill();
    c.globalAlpha = 1;
    c.save();
    c.translate(x, ground);
    const { squash = 0 } = flags;
    c.scale((flags.flip ? -1 : 1) * (1 + squash), tall * (1 - squash));
    c.translate(0, y - ground);
    // The two of them do not blink together.
    const time = show.time && show.time + (who === "pal" ? 1.3 : 0);
    Creatures.perform(c, creature.id, 0, 0, size, ink(creature), time);
    c.restore();
  }
  /* ---------- one thing from the tale, on the ground between the two of them ---------- */
  function prop(c, id, x, y, s) {
    const { form, line, dot } = Scene.kit,
      WOOD = ["#3a1a12", "#7c4a24", "#b87a3a", "#e8b866"],
      BRASS = ["#5a2c12", "#b0702a", "#f0b04a", "#fff0bd"],
      PAPER = ["#a9825a", "#dcc08e", "#f7e6bd", "#fffaf0"],
      RED = ["#4a1420", "#8f2a22", "#c9472e", "#f08a50"],
      BLUE = ["#0d2f48", "#1d5a74", "#3f93a0", "#a9d8cc"],
      solid = (d, box, inks, o) =>
        form(c, d, {
          box,
          inks,
          gap: 1.9,
          len: 9,
          wide: 1,
          edge: 1.7,
          ink: INK,
          flow: () => 0,
          ...o,
        }),
      pool = (rx, ry) => {
        solid(
          `M${-rx} -6C${-rx} ${-ry * 1.5} ${-rx * 0.4} ${-ry * 2} 0 ${-ry * 1.9}C${rx * 0.5} ${-ry * 2.1} ${rx} ${-ry * 1.4} ${rx} -5C${rx * 0.9} ${ry * 0.4} ${rx * 0.3} ${ry * 0.5} 0 ${ry * 0.4}C${-rx * 0.5} ${ry * 0.5} ${-rx} ${ry * 0.2} ${-rx} -6Z`,
          [-rx, -ry * 2.2, rx * 2, ry * 3],
          BLUE,
        );
      };
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ({
      moth() {
        solid("M-26 -5Q0 6 26 -5L20 1Q0 8 -20 1Z", [-26, -6, 52, 14], BRASS);
        solid(
          "M-9 -2V-40Q-4 -44 0 -40Q5 -45 9 -39V-2Q0 2 -9 -2Z",
          [-10, -46, 20, 50],
          PAPER,
          { flow: () => 1.57 },
        );
        line(c, "M0 -41V-47", 1.6);
        dot(c, "M0 -70C10 -56 9 -47 0 -46C-9 -47 -9 -56 0 -70Z", "#f0913a");
        dot(c, "M0 -60C5 -53 5 -48 0 -48C-5 -48 -4 -54 0 -60Z", "#fff0bd");
      },
      owl() {
        line(c, "M-14 -4L-20 3M14 -4L20 3M0 -49V-56", 4);
        for (const q of [-1, 1])
          solid(
            `M${q * 4} -46C${q * 4} -58 ${q * 24} -56 ${q * 22} -40Z`,
            [-26, -60, 52, 22],
            BRASS,
          );
        solid("M0 -50A24 24 0 1 1 -.1 -50Z", [-26, -52, 52, 54], BRASS, {
          flow: (px, py) => Math.atan2(py + 26, px) + 1.57,
        });
        dot(c, "M0 -44A18 18 0 1 1 -.1 -44Z", INK);
        dot(c, "M0 -42.500A16.500 16.500 0 1 1 -.1 -42.500Z", "#fff6da");
        line(c, "M0 -39v3M0 -16v3M-13 -26h3M10 -26h3", 1.5);
        line(c, "M0 -26V-36M0 -26L7 -21", 2.4, "#8f2a22");
      },
      jellyfish() {
        pool(50, 9);
        dot(
          c,
          "M0 -16C16 -16 20 -10 19 -7C16 -1 -16 -1 -19 -7C-20 -11 -14 -16 0 -16Z",
          "#fdecc0",
        );
        line(c, "M-9 -10q3 2 6 0M4 -10q3 2 6 0M-3 -5q3 2 7 0", 1.2, "#6e3d14");
        line(c, "M-40 -8h12M27 -5h13M-26 -1h10", 1.3, "#a9d8cc");
      },
      whale() {
        solid("M-22 2L-14 -58H14L22 2Z", [-24, -60, 48, 64], PAPER, {
          flow: () => 0.02,
          light: [0.7, -0.3, 0.4],
        });
        for (const [a, b, p, q] of [
          [-18.6, -23, -16.8, -38],
          [-21, -7, -20, -12],
        ])
          solid(`M${a} ${b}H${-a}L${-p} ${q}H${p}Z`, [-24, q, 48, b - q], RED);
        dot(c, "M-10 -74H10V-58H-10Z", "#ffd978");
        line(c, "M-10 -74V-58M0 -74V-58M10 -74V-58M-17 -58H17", 2.2);
        solid("M-14 -73Q0 -80 14 -73L0 -90Z", [-15, -92, 30, 20], RED);
        dot(c, "M-4 2v-9q4 -5 8 0v9z", INK);
      },
      snail() {
        solid("M-4 3L-3 -54H4L5 3Z", [-6, -56, 12, 60], WOOD, {
          flow: () => 1.57,
        });
        solid(
          "M-34 -58L30 -61L42 -46L31 -31L-33 -29L-30 -43Z",
          [-36, -62, 80, 34],
          WOOD,
        );
        c.fillStyle = "#2b1712";
        c.font = `400 22px ${Card.display}`;
        c.textAlign = "center";
        c.fillText("1–0", 0, -37);
      },
      cat() {
        solid(
          "M-40 -6L-32 -34Q0 -28 34 -36L42 -8Q4 0 -40 -6Z",
          [-44, -38, 90, 40],
          PAPER,
        );
        solid(
          "M-44 -7Q0 2 44 -9Q50 -4 45 0Q0 9 -44 2Q-50 -2 -44 -7Z",
          [-48, -10, 98, 18],
          PAPER,
        );
        line(c, "M-24 -14L-14 -24L-2 -17L10 -26L24 -18", 1.3, "#8a4f1e");
        for (const [px, py] of [
          [-24, -14],
          [-14, -24],
          [-2, -17],
          [10, -26],
          [24, -18],
        ])
          dot(c, Creatures.spark(px, py, 5), "#8f2a22");
      },
      swan() {
        solid(
          "M-38 -2C-46 -10 -40 -20 -34 -22C-20 -30 -14 -18 0 -19C14 -18 20 -30 34 -22C40 -20 46 -10 38 -2C20 5 -20 5 -38 -2Z",
          [-44, -30, 88, 36],
          RED,
          { flow: (px) => px * 0.012 },
        );
        line(
          c,
          "M-34 -20q8 6 4 18M34 -20q-8 6 -4 18M-10 -14q10 5 20 0",
          1.5,
          "#ffd978",
        );
        for (const q of [-1, 1]) {
          dot(c, `M${q * 40} -3l${q * 9} 8l${-q * 13} -1z`, "#ffd978");
          line(c, `M${q * 40} -3l${q * 9} 8l${-q * 13} -1z`, 1.2);
        }
      },
      koi() {
        pool(38, 8);
        line(c, "M-14 -8q14 8 28 0M-7 -9q7 4 14 0", 1.6, "#e8f6ea");
        for (const [px, py, q] of [
          [-9, -26, 3],
          [3, -34, 3.6],
          [13, -24, 2.4],
        ])
          dot(
            c,
            `M${px} ${py - q * 2}C${px + q * 1.6} ${py} ${px + q} ${py + q} ${px} ${py + q}C${px - q} ${py + q} ${px - q * 1.6} ${py} ${px} ${py - q * 2}Z`,
            "#a9d8cc",
          );
      },
      stag() {
        // A spoon, and somebody's glove
        c.save();
        c.rotate(0.2);
        solid(
          "M2 2L3 -40C-8 -46 -7 -68 6 -68C18 -68 18 -46 9 -40L8 2Z",
          [-8, -70, 26, 74],
          ["#3b4a5c", "#8199a6", "#cfe0dc", "#ffffff"],
          { flow: () => 1.57 },
        );
        c.restore();
        solid(
          "M-40 2V-14C-46 -22 -50 -26 -47 -29C-43 -31 -40 -26 -37 -23V-40C-37 -44 -31 -44 -31 -40V-29V-45C-31 -49 -25 -49 -25 -45V-29V-42C-25 -46 -19 -46 -19 -42V-28V-36C-19 -40 -13 -40 -13 -36V-14L-15 2Z",
          [-50, -50, 40, 54],
          RED,
          { flow: () => 1.4 },
        );
        line(c, "M-40 -6H-14M-40 -2H-15", 1.4, "#ffd978");
      },
      beetle() {
        solid(
          "M-40 -4Q0 4 40 -4Q34 6 0 6Q-34 6 -40 -4Z",
          [-42, -6, 84, 14],
          ["#5c8a86", "#a9d8cc", "#f3f6e2", "#ffffff"],
        );
        solid("M-28 -6L22 -40L32 -34L28 -6Z", [-30, -42, 64, 38], PAPER, {
          flow: () => 0.4,
        });
        dot(c, "M-27 -9Q-20 -4 -12 -9T4 -9T20 -9L28 -12V-6H-28Z", "#3f8d5a");
        dot(c, "M-24 -10L26 -14V-11L-26 -8Z", "#c9472e");
        solid(
          "M-28 -11L22 -45L32 -38L29 -14Z",
          [-30, -48, 64, 38],
          ["#8a5a2a", "#d9a45c", "#f7dfa4", "#fff6da"],
          { flow: () => 0.4 },
        );
      },
      octopus() {
        for (const [px, py, a] of [
          [-14, -2, -0.12],
          [12, -9, 0.1],
          [-4, -18, -0.05],
          [6, -29, 0.16],
        ]) {
          c.save();
          c.translate(px, py);
          c.rotate(a);
          solid("M-25 -13H25V13H-25Z", [-26, -14, 52, 28], PAPER);
          line(c, "M-25 -13L0 4L25 -13", 1.5);
          dot(c, "M0 -2A5 5 0 1 1 -.1 -2Z", "#b03a26");
          c.restore();
        }
      },
      serpent() {
        solid(
          "M-34 -4V-26H34V-4Q0 6 -34 -4Z",
          [-36, -28, 72, 32],
          ["#6b2a1c", "#a8623a", "#e0a468", "#f7dfa4"],
          { flow: () => 0.02 },
        );
        solid(
          "M-35 -18V-27Q0 -36 35 -27V-18Q30 -10 25 -18Q19 -8 13 -17Q6 -7 0 -17Q-6 -9 -13 -17Q-20 -8 -25 -18Q-31 -10 -35 -18Z",
          [-36, -36, 72, 28],
          PAPER,
        );
        for (const px of [-16, 0, 16]) {
          line(c, `M${px} -30v-14`, 3.4);
          line(c, `M${px} -30v-14`, 1.8, "#e8a04e");
          dot(c, `M${px} -56q6 8 0 11q-6 -3 0 -11z`, "#ffd978");
        }
      },
    })[id]();
    c.restore();
  }

  /* ---------- a picture is a little stage: layers that stand up, and actors ---------- */
  const round = (c) => c.arc(300, 300, 288, 0, 7),
    square = (c) => c.rect(12, 12, 576, 576),
    arch = (c) => {
      c.moveTo(12, 588);
      c.lineTo(12, 236);
      c.bezierCurveTo(16, 104, 190, 82, 300, 12);
      c.bezierCurveTo(410, 82, 584, 104, 588, 236);
      c.lineTo(588, 588);
      c.closePath();
    };
  // Up like paper in a pop-up book: a little too far, and back
  function spring(t, delay = 0) {
    const p = Math.min(1, Math.max(0, (t - delay) / 1.1));
    if (p === 0 || p === 1) return p;
    return 1 - Math.cos(p * 6.2) * Math.exp(-p * 4.2) * (1 - p);
  }
  function rise(c, ground, amount, work) {
    if (amount < 0.02) return;
    c.save();
    c.translate(0, ground);
    c.scale(1, amount);
    c.translate(0, -ground);
    work();
    c.restore();
  }
  // Seconds since somebody poked this, or a long time
  const since = (show, what) => show.time - (show.pokes?.[what]?.at ?? -99);
  // Being poked makes you jump.
  function jump(t) {
    return t < 0.55 ? Math.sin((t / 0.55) * Math.PI) * 44 : 0;
  }
  function glow(c, x, y, r, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#ffd77a");
    g.addColorStop(0.3, "#ffb84a88");
    g.addColorStop(1, "#ffb84a00");
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }
  function fireflies(c, time, count, low, high) {
    if (!time) return;
    for (let i = 0; i < count; i++) {
      const x = 300 + 270 * Math.sin(time * (0.05 + i * 0.011) + i * 2.4),
        y =
          low +
          (high - low) * (0.5 + 0.5 * Math.sin(time * (0.21 + i * 0.03) + i)),
        lit = Math.max(0, Math.sin(time * (0.9 + i * 0.17) + i * 1.7));
      if (lit < 0.05) continue;
      glow(c, x, y, 13, lit * 0.8);
      c.fillStyle = "#fff4c4";
      c.globalAlpha = lit;
      c.beginPath();
      c.arc(x, y, 1.9, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    }
  }
  // The name in letters large enough to read from a hill, one after another
  function signature(c, name, x, y, width, progress) {
    // A very long name is broken, so that it can still be read from a hill.
    const words = name
        .split(/\s+/)
        .flatMap((word) =>
          [...word].length > 20
            ? word.match(
                new RegExp(
                  `.{1,${Math.ceil([...word].length / Math.ceil([...word].length / 12))}}`,
                  "gu",
                ),
              )
            : word,
        ),
      rows = [""];
    for (const word of words) {
      const next = `${rows.at(-1)} ${word}`.trim();
      if (next.length > 11 && rows.at(-1)) rows.push(word);
      else rows[rows.length - 1] = next;
    }
    let size = 62;
    const set = () => (c.font = `400 ${size}px ${Card.display}`);
    set();
    const wide = Math.max(...rows.map((row) => c.measureText(row).width));
    size = Math.max(
      13,
      Math.min(size, (size * width) / wide, 150 / rows.length),
    );
    set();
    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.globalAlpha = Math.max(0, Math.min(1, progress * 1.6 - 0.6));
    rows.forEach((row, i) => {
      const ry = y + (i - (rows.length - 1) / 2) * size * 1.05;
      c.strokeStyle = "#071420";
      c.lineWidth = size * 0.2;
      c.strokeText(row, x, ry);
      c.fillStyle = "#fff0c4";
      c.fillText(row, x, ry);
    });
    const reach = Math.min(wide * (size / 62), width) / 2;
    for (const [q, r] of [
      [-0.8, 7],
      [0, 10],
      [0.8, 7],
    ])
      c.fill(
        new Path2D(
          Creatures.spark(
            x + q * reach,
            y + (rows.length * size) / 2 + 12 + (q ? 0 : 5),
            r,
          ),
        ),
      );
    c.restore();
  }
  function meteor(c, show) {
    const t = since(show, "sky") / 0.9,
      from = show.pokes?.sky;
    if (t > 1 || !from) return;
    const x = from.x + 190 * t,
      y = from.y + 96 * t,
      tail = c.createLinearGradient(x, y, x - 130, y - 66);
    tail.addColorStop(0, "#fff6da");
    tail.addColorStop(1, "#fff6da00");
    c.strokeStyle = tail;
    c.lineCap = "round";
    c.lineWidth = 4;
    c.globalAlpha = Math.sin(Math.PI * Math.min(1, t + 0.12));
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - 130, y - 66);
    c.stroke();
    c.fillStyle = "#ffffff";
    c.fill(new Path2D(Creatures.spark(x, y, 15)));
    c.globalAlpha = 1;
  }
  // Lamps are places on the long engraving; x, k and top are where that was put.
  const WINDOWS = [
      [2276, 338, 34],
      [2334, 309, 22],
      [2325, 433, 26],
      [2255, 434, 20],
      [2397, 408, 24],
    ],
    LANTERNS = [
      [2760, 314, 40],
      [2723, 355, 40],
      [2700, 390, 34],
      [2849, 332, 40],
      [2886, 326, 38],
      [2894, 416, 42],
    ];
  function lamps(c, show, [x, k, top], list, what) {
    if (!show.time) return;
    const bright = Math.max(0, 1 - since(show, what) / 2.6);
    c.globalCompositeOperation = "lighter";
    list.forEach(([lx, ly, r], i) =>
      glow(
        c,
        (lx - x) * k,
        ly * k + top,
        r * k * (1.6 + bright * 1.9),
        0.2 +
          0.1 * Math.sin(show.time * 2.3 + i * 1.9) +
          bright * (0.45 + 0.2 * Math.sin(show.time * 14 + i * 2)),
      ),
    );
    c.globalCompositeOperation = "source-over";
  }
  function moonlit(c, show, x, y, r) {
    // Poked, she opens one eye.
    const t = since(show, "moon");
    if (t > 1.8) return;
    const k = r / 100,
      open = Math.max(0, Math.min(1, t * 7, (1.8 - t) * 7));
    c.save();
    c.translate(x + 36 * k, y - 8 * k);
    c.scale(k, k);
    c.fillStyle = "#fdecc0";
    c.fillRect(-20, -8, 40, 18);
    c.beginPath();
    c.ellipse(0, 0, 17, 13 * open, 0, 0, 7);
    c.fillStyle = "#fffbe9";
    c.fill();
    c.lineWidth = 4.5;
    c.strokeStyle = "#6e3d14";
    c.stroke();
    c.clip();
    c.fillStyle = "#2b1712";
    c.beginPath();
    c.arc(-5, 3, 7, 0, 7);
    c.fill();
    c.restore();
  }

  const at = (x, ground, size) => ({ x, ground, size }); // layers keep still; live moves; spots can be poked.
  const pictures = [
    {
      shape: round,
      layers: [
        (c, { hero }) => Creatures.world(c, hero.id, SIDE, SIDE, ink(hero)),
      ],
      live(c, { hero, name }, show) {
        Creatures.perform(
          c,
          hero.id,
          300,
          312 - jump(since(show, "hero")),
          430,
          ink(hero),
          show.time,
        );
        // On the cover it still wears the stars of its name.
        Creatures.constellate(c, name, 300, 312, 430, {
          progress: show.still ? 1 : Math.min(1, show.pop / 2.6),
          id: hero.id,
        });
      },
      spots: { hero: [300, 312, 190] },
    },
    {
      shape: arch,
      layers: [
        (c, { hero }) => Creatures.world(c, hero.id, SIDE, SIDE, ink(hero)),
      ],
      live(c, { hero }, show) {
        rise(c, 560, spring(show.pop, 0.1), () =>
          Creatures.perform(
            c,
            hero.id,
            300 + show.lean * 7,
            330 - jump(since(show, "hero")),
            470,
            ink(hero),
            show.time,
          ),
        );
      },
      spots: { hero: [300, 340, 200] },
    },
    {
      shape: square,
      place: [1530, 0.62, 170],
      layers: [
        (c, { hero }) => {
          sky(c, hero.number + 3);
          moon(c, 438, 140, 66);
        },
        (c, cast, image, place) => hill(c, image, ...place),
        (c) => mound(c, 486, 46, 7),
      ],
      sky(c, cast, show) {
        moonlit(c, show, 438, 140, 66);
        meteor(c, show);
      },
      far(c, cast, show) {
        lamps(c, show, this.place, WINDOWS, "tower");
      },
      live(c, { hero }, show) {
        stand(c, hero, at(214, 500, 250), show, "hero", 0.55, { flip: true });
        fireflies(c, show.time, 6, 380, 540);
      },
      spots: {
        hero: [214, 420, 120],
        moon: [438, 140, 72],
        tower: [496, 380, 80],
      },
    },
    {
      shape: square,
      place: [1524, 1, -78],
      layers: [
        (c, { hero }) => sky(c, hero.number + 17),
        (c, cast, image, place) => hill(c, image, ...place),
        (c, { hero }) => {
          mound(c, 478, 26, 11);
          prop(c, hero.id, 302, 572, 1.35);
        },
      ],
      sky: (c, cast, show) => meteor(c, show),
      live(c, { hero, pal }, show) {
        stand(c, hero, at(168, 500, 268), show, "hero", 0.55, { flip: true });
        stand(c, pal, at(434, 500, 268), show, "pal", 0.85);
        fireflies(c, show.time, 6, 330, 540);
      },
      spots: { hero: [168, 400, 125], pal: [434, 400, 125] },
    },
    {
      shape: arch,
      place: [2070, 0.66, 126],
      layers: [
        (c, { hero }) => sky(c, hero.number + 31),
        (c, cast, image, place) => hill(c, image, ...place),
      ],
      sky: (c, cast, show) => meteor(c, show),
      far(c, cast, show) {
        lamps(c, show, this.place, WINDOWS, "tower");
        lamps(c, show, this.place, LANTERNS, "tree");
      },
      live(c, { hero, pal }, show) {
        // Once there is ground to walk on, they come in from the left.
        const walk = show.still
            ? 0
            : 1 - Math.min(1, Math.max(0, show.pop - 0.45) / 2.8),
          step = -(walk ** 1.6) * 430,
          going = Math.min(1, walk * 5),
          // One hop for each stretch of ground, then they only breathe.
          hop = (s) =>
            Math.abs(Math.sin(step / 38 + s)) * 11 * going +
            (show.time ? (1 + Math.sin(show.time * 2.2 + s)) * 1.2 : 0) *
              (1 - going),
          squash = (s) =>
            going * 0.05 * (1 - Math.abs(Math.sin(step / 38 + s))) ** 2;
        stand(c, pal, at(140 + step, 540, 140), show, "pal", -1, {
          flip: true,
          hop: hop(1.2),
          squash: squash(1.2),
        });
        stand(c, hero, at(292 + step, 552, 158), show, "hero", -1, {
          flip: true,
          hop: hop(0),
          squash: squash(0),
        });
        fireflies(c, show.time, 7, 340, 560);
      },
      spots: {
        hero: [292, 500, 72],
        pal: [140, 490, 66],
        tower: [160, 320, 80],
        tree: [470, 330, 100],
      },
    },
    {
      shape: square,
      place: [318, 0.6, 208],
      layers: [
        (c, { hero }) => sky(c, hero.number + 53),
        (c, cast, image, place) => hill(c, image, ...place),
      ],
      sky(c, { hero, name }, show) {
        c.save();
        c.globalAlpha = 0.42 * Math.min(1, show.progress * 1.5);
        Creatures.paint(c, hero.id, 380, 178, 316, ink(hero), 1);
        c.restore();
        Creatures.constellate(c, name, 380, 178, 316, {
          progress: show.progress,
          note: since(show, "star") < 0.7 ? show.pokes.star.i : -1,
          labels: true,
          id: hero.id,
          font: Card.body,
        });
        signature(c, name, 126, 176, 190, show.progress);
        meteor(c, show);
      },
      live(c, { pal }, show) {
        // Come to see how it turned out
        stand(c, pal, at(470, 552, 122), show, "pal", 0.75);
        fireflies(c, show.time, 6, 420, 560);
      },
      spots: { fox: [150, 430, 120], pal: [470, 510, 58] },
    },
    {
      shape: round,
      layers: [
        (c, { hero }) => {
          Creatures.world(c, hero.id, SIDE, SIDE, {
            ...ink(hero),
            night: true,
          });
          c.globalCompositeOperation = "multiply";
          c.fillStyle = "#3f5f96";
          c.fillRect(0, 0, SIDE, SIDE);
          c.globalCompositeOperation = "source-over";
          // The beetle has brought the Moon home already.
          if (hero.id !== "beetle") moon(c, 300, 142, 74);
        },
      ],
      live(c, { hero }, show) {
        const { time } = show,
          t = since(show, "hero");
        if (hero.id !== "beetle") moonlit(c, show, 300, 142, 74);
        c.save();
        // A koi sleeps on its side, in the pool.
        if (hero.id === "koi") {
          c.translate(300, 408);
          c.rotate(1.3);
          c.translate(-300, -366);
        }
        Creatures.perform(
          c,
          hero.id,
          300 + (t < 0.6 ? Math.sin(t * 34) * 5 * (1 - t / 0.6) : 0),
          366 + Math.sin(time * 1.3) * 2.5,
          350,
          ink(hero),
          0,
          true,
        );
        c.restore();
        c.fillStyle = "#ffe9b8";
        for (let i = 0; i < 3; i++) {
          const t = (((time * 0.22 + i / 3) % 1) + 1) % 1;
          c.globalAlpha = Math.sin(t * Math.PI);
          c.font = `400 ${22 + t * 22}px 'Berkshire Swash', serif`;
          c.fillText("z", 424 + t * 60 + Math.sin(t * 7) * 8, 270 - t * 110);
        }
        c.globalAlpha = 1;
      },
      spots: { moon: [300, 142, 72], hero: [300, 380, 150] },
    },
  ];

  const REMARKS = {
    moth: [
      "Is anyone wearing that?",
      "A duke does not nibble.",
      "Just a taste.",
    ],
    owl: ["Ask me something.", "I know. I always know.", "Not that one."],
    jellyfish: [
      "Have you met the Moon?",
      "This is me waving.",
      "Mind the trailing bits.",
    ],
    whale: [
      "Mind the lighthouse.",
      "Sorry. Was that a ship?",
      "I am not yawning.",
    ],
    snail: ["Can’t stop.", "Did you see that corner?", "Is anyone behind me?"],
    cat: ["No.", "I was here first.", "You may go round."],
    swan: ["You may look.", "It is not a hat.", "I am being gracious."],
    koi: ["Is that the top?", "Up, I think.", "Don’t mind the splash."],
    stag: ["Ticket, please.", "Is it this one?", "Careful. I jingle."],
    beetle: ["Careful. Moon.", "Nearly there.", "Lift with all six knees."],
    octopus: ["Any post?", "I wrote to you about this.", "Shake hands? Which?"],
    serpent: ["I can’t say.", "What was I saying?", "Halt! Oh, it’s you."],
    fox: [
      "Can you read it? I can.",
      "I like the bit at the top.",
      "I was only passing.",
    ],
    moon: ["Shh.", "I saw that.", "Somebody has to stay up."],
    asleep: ["Mmf.", "Five more minutes.", "Not asleep. Thinking."],
  };
  // What they say, on a scrap of paper above them
  function remark(c, show) {
    const said = show.said;
    if (!said) return;
    const t = show.time - said.at;
    if (t < 0 || t > 2.6) return;
    const grow = Math.min(1, spring(t * 1.6), (2.6 - t) * 6);
    c.save();
    c.font = `400 27px ${Card.body}`;
    const w = c.measureText(said.text).width + 34,
      x = Math.max(34 + w / 2, Math.min(566 - w / 2, said.x)),
      y = Math.max(said.high ? 120 : 66, said.y - 28);
    c.translate(said.x, y + 30);
    c.scale(grow, grow);
    c.translate(-said.x, -y - 30);
    c.beginPath();
    // A scrap torn off the page, with one corner turned down
    const l = x - w / 2,
      e = x + w / 2,
      torn = (n) => Math.sin(n * 2.4 + w) * 1.6 + Math.sin(n * 5.1) * 0.9;
    c.moveTo(l, y - 24);
    for (let i = l + 12; i < e - 14; i += 12) c.lineTo(i, y - 24 + torn(i));
    c.lineTo(e - 12, y - 24);
    c.lineTo(e, y - 12);
    c.lineTo(e + torn(3), y + 4);
    c.lineTo(e, y + 20);
    for (let i = e - 12; i > said.x + 12; i -= 12)
      c.lineTo(i, y + 20 + torn(i));
    c.quadraticCurveTo(said.x + 4, y + 30, said.x + 9, y + 47);
    c.quadraticCurveTo(said.x - 9, y + 36, said.x - 10, y + 20);
    for (let i = said.x - 22; i > l + 8; i -= 12) c.lineTo(i, y + 20 + torn(i));
    c.lineTo(l, y + 20);
    c.lineTo(l + torn(8), y);
    c.closePath();
    c.lineJoin = "round";
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    c.stroke();
    c.fillStyle = "#fbebc6";
    c.fill();
    c.fillStyle = "#d3a765";
    c.beginPath();
    c.moveTo(e - 12, y - 24);
    c.lineTo(e - 11, y - 13);
    c.lineTo(e, y - 12);
    c.fill();
    c.strokeStyle = "#b98a4e";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(e - 17, y - 18);
    c.lineTo(l + 6, y - 18);
    c.lineTo(l + 6, y + 14);
    c.lineTo(e - 6, y + 14);
    c.stroke();
    c.fillStyle = INK;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(said.text, x, y - 1);
    c.restore();
  }

  // A tale can have pictures of its own (tale-art-*.js); the hill does for the rest.
  // They are large, so each set is fetched when somebody opens that tale.
  const SETS = [
      ["moth", "owl", "jellyfish", "whale"],
      ["snail", "cat", "swan", "koi"],
      ["stag", "beetle", "octopus", "serpent"],
    ],
    fetched = new Map();
  // Never more than a few seconds: a story that will not start is worse than a plain hill.
  const PATIENCE = 4000;
  function artFor({ hero }) {
    const n = SETS.findIndex((set) => set.includes(hero.id)) + 1;
    if (globalThis.TaleArt?.[hero.id] || !n) return null;
    if (!fetched.has(n))
      fetched.set(
        n,
        new Promise((done) => {
          const script = document.createElement("script");
          script.src = `tale-art-${n}.js`;
          script.onload = done;
          setTimeout(done, PATIENCE);
          script.onerror = () => {
            // Without them, the hill will do. Ask again next time.
            fetched.delete(n);
            script.remove();
            done();
          };
          document.head.append(script);
        }),
      );
    return fetched.get(n);
  }
  const pictureOf = (n, { hero }) =>
    globalThis.TaleArt?.[hero.id]?.[n] ?? pictures[n];
  // What those pictures are made with
  const kit = {
    SIDE,
    INK,
    GOLD,
    ink,
    sheet,
    arch,
    round,
    square,
    sky,
    moon,
    hill,
    mound,
    stand,
    stance,
    prop,
    at,
    spring,
    rise,
    since,
    jump,
    glow,
    fireflies,
    meteor,
    lamps,
    WINDOWS,
    LANTERNS,
    moonlit,
    signature,
    pictures,
  };
  const kept = new Map(),
    keyOf = (n, cast, k) => `${n} ${cast.hero.id} ${Math.round(SIDE * k)}`;
  // k is device pixels for each unit.
  async function prepare(n, cast, k, store = kept) {
    const px = Math.round(SIDE * k),
      key = keyOf(n, cast, k);
    if (store.has(key)) return;
    const [image] = await Promise.all([land(), artFor(cast)]);
    if (store.has(key)) return;
    const picture = pictureOf(n, cast),
      { layers, place } = picture;
    const made = layers.map((work) => {
      const canvas = sheet(px, px),
        c = canvas.getContext("2d");
      c.scale(px / SIDE, px / SIDE);
      work.call(picture, c, cast, image, place);
      return canvas;
    });
    if (store.size > 4) store.delete(store.keys().next().value);
    made.picture = picture;
    store.set(key, made);
  }
  /* show: time moves things, pop is how long the page has been open, progress
     draws the stars, lean is where the pointer is. With none, it is all in place. */
  const PLACED = { time: 0, pop: 99, progress: 1, lean: 0, still: true };
  function draw(c, n, cast, k, show = PLACED, store = kept) {
    const layers = store.get(keyOf(n, cast, k)),
      picture = layers?.picture,
      edge = new Path2D();
    if (!layers) return;
    picture.shape(edge);
    c.save();
    c.save();
    c.clip(edge);
    c.fillStyle = "#0c2c40";
    c.fillRect(0, 0, SIDE, SIDE);
    layers.forEach((layer, i) => {
      if (!i) {
        c.drawImage(layer, 0, 0, SIDE, SIDE);
        picture.sky?.(c, cast, show);
        return;
      }
      // Nearer things move more when you lean.
      rise(c, SIDE, spring(show.pop, i * 0.22 - 0.16), () => {
        c.translate(show.lean * i * 4, 0);
        c.drawImage(layer, 0, 0, SIDE, SIDE);
        if (i === 1) picture.far?.(c, cast, show);
      });
    });
    picture.live(c, cast, show);
    remark(c, show);
    c.restore();
    for (const [color, width] of [
      [INK, 13],
      [GOLD, 8],
      [INK, 2],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(edge);
    }
    c.restore();
  }
  // What is at this place in the picture
  function spotAt(n, cast, x, y) {
    const { spots, stars: put = n === 5 && [380, 178, 316] } = pictureOf(
      n,
      cast,
    );
    if (put) {
      const { stars } = Creatures.trace(cast.name, cast.hero.id);
      let best = null,
        near = 26;
      stars.forEach((s, i) => {
        const d = Math.hypot(
          x - put[0] - ((s.x - 200) * put[2]) / 400,
          y - put[1] - ((s.y - 200) * put[2]) / 400,
        );
        if (d < near) [near, best] = [d, i];
      });
      if (best !== null) return { what: "star", i: best };
    }
    for (const [what, [sx, sy, r]] of Object.entries(spots))
      if (Math.hypot(x - sx, y - sy) < r)
        return { what, x: sx, y: sy - r * 0.8 };
    return n > 1 && n < 6 && y < 300 ? { what: "sky", x, y } : null;
  }

  /* ---------- who is in it, and what is said ---------- */
  const GUESTS =
      "Pim Otis Juno Wilf Marnie Bertie Odile Fitz Nell Barnaby Hattie Moss Clem Tuppence Gus Dot".split(
        " ",
      ),
    { creatureFor } = Creatures,
    article = (word) => (/^[aeiou]/i.test(word) ? "an " : "a ") + word;
  function castFor(name, other) {
    const hero = creatureFor(name);
    let friend = other;
    if (!friend) {
      // Somebody of another kind, and always the same somebody
      const others = GUESTS.filter(
        (g) =>
          g.toLowerCase() !== name.toLowerCase() &&
          creatureFor(g).id !== hero.id,
      );
      let n = 0;
      for (const letter of name.toLowerCase())
        n = (n * 31 + letter.codePointAt(0)) % 9973;
      friend = others[n % others.length];
    }
    const kind = creatureFor(friend),
      // Two owls should still be told apart.
      pal = kind.id === hero.id ? { ...kind, twin: true } : kind;
    return { name, friend, hero, pal, guest: !other };
  }
  const tell = (text, { name, friend, pal }) => {
    const kind = pal.name.toLowerCase(),
      it = globalThis.Stars?.of(name),
      left = it?.bright.year,
      words = {
        name,
        friend,
        akind: article(kind),
        stars: it?.count || "some stars",
        bright: it?.bright.name || "the brightest star",
        place: it?.lands[0] || "the edge of the sky",
        when: it ? `in ${left < 0 ? `${-left} BC` : left}` : "a long time ago",
      };
    return text
      .replace(/\{(\w+)\}/g, (all, key) => words[key] ?? all)
      .replace(/(^|[.?!:]”? “?|“)(the|some) /g, (all, a, b) =>
        all === `“${b} ` || /[.?!]/.test(a) || !a
          ? `${a}${b[0].toUpperCase()}${b.slice(1)} `
          : all,
      );
  };
  const subtitle = ({ name, friend, pal, guest }) =>
    guest
      ? `How ${name} came to be in the sky, with a guest appearance by ${friend}, ${article(pal.name.toLowerCase())}`
      : `How ${name} came to be in the sky, and what ${friend} had to do with it`;

  /* ---------- the reader ---------- */
  const $ = (id) => document.getElementById(id),
    dialog = $("tale");
  if (!dialog) {
    globalThis.Tale = { SIDE, prepare, draw, castFor, tell, kit };
    return;
  }
  const calm = matchMedia("(prefers-reduced-motion: reduce)"),
    book = $("tale-book"),
    end = $("tale-end"),
    back = $("tale-back"),
    on = $("tale-on"),
    said = $("tale-said"),
    status = $("tale-status"),
    make = (tag, className, text = "") =>
      Object.assign(document.createElement(tag), {
        className,
        textContent: text,
      });
  const plates = [],
    words = [],
    sheets = [];
  for (let i = 0; i < 7; i++) {
    const sheet = make("article", "sheet"),
      left = make("div", "page verso"),
      right = make("div", "page recto"),
      canvas = make("canvas", "picture");
    canvas.setAttribute("aria-hidden", "true");
    left.append(canvas);
    plates.push(canvas);
    if (i) {
      const text = make("p", `entry ${["red", "blue", "green"][(i - 1) % 3]}`);
      text.tabIndex = -1;
      words.push(text);
      right.append(text);
      const folio = make("span", "folio", i);
      folio.setAttribute("aria-hidden", "true");
      right.append(folio);
    } else right.append($("tale-front"));
    sheet.append(left, right);
    book.insertBefore(sheet, end);
    sheets.push(sheet);
  }
  sheets.push(end);
  plates.push(end.querySelector("img"));
  const flip = Bestiary.leaves(sheets, book);

  let cast = null,
    current = 0,
    began = 0,
    scale = 1,
    loop = 0,
    lean = 0,
    pokes = {},
    remarkNow = null,
    returning = null,
    after = null;
  const live = () => dialog.open && !document.hidden && !calm.matches;
  const last = sheets.length - 1;

  function paint(i, now = performance.now()) {
    const canvas = plates[i];
    if (!cast || i === last || !canvas.width) return;
    const c = canvas.getContext("2d"),
      t = Math.max(0, now - began) / 1000;
    const settled = calm.matches || i !== current;
    c.setTransform(canvas.width / SIDE, 0, 0, canvas.width / SIDE, 0, 0);
    c.clearRect(0, 0, SIDE, SIDE);
    // The name is written in the sky once the page has settled.
    draw(
      c,
      i,
      cast,
      scale,
      settled
        ? { ...PLACED, progress: i > current && !calm.matches ? 0 : 1 }
        : {
            time: t + 0.001,
            pop: t - 0.35,
            progress: Math.max(0, Math.min(1, (t - 1.3) / 3.2)),
            lean,
            pokes,
            said: remarkNow,
          },
    );
  }
  async function inkPage(i) {
    if (!plates[i] || !cast) return;
    if (i === last) {
      // Its picture is hidden until the page is turned, so it is sent for now.
      plates[i].loading = "eager";
      return;
    }
    const who = cast;
    await prepare(i, cast, scale);
    if (who !== cast) return;
    const px = Math.round(SIDE * scale);
    if (plates[i].width !== px || plates[i].height !== px)
      plates[i].width = plates[i].height = px;
    paint(i);
  }
  const due = Scene.pacer();
  function tick(now) {
    loop = 0;
    if (!live() || current === last) return;
    if (due(now)) paint(current, now);
    stir();
  }
  function stir() {
    if (!loop && live()) loop = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", stir);

  function label() {
    sheets.forEach((s, i) => s.classList.toggle("on", i === current));
    back.hidden = !current;
    on.hidden = current === last;
    on.querySelector("span").textContent = current ? "Turn" : "Begin";
    status.textContent = $("tale-friend-status").textContent = "";
  }
  async function turn(to) {
    if (!sheets[to] || to === current) return;
    const from = current;
    flip.settle();
    await inkPage(to);
    if (current !== from || !dialog.open) return;
    current = to;
    began = performance.now();
    pokes = {};
    remarkNow = null;
    rustle(to);
    label();
    dialog.scrollTop = 0;
    (to && to < last ? words[to - 1] : sheets[to].querySelector("h2")).focus({
      preventScroll: true,
    });
    said.textContent = to && to < last ? `Page ${to} of 6` : "";
    inkPage(to + 1);
    stir();
    flip.turn(from, to);
  }

  const address = () =>
    new URLSearchParams(
      cast.guest ? { tale: cast.name } : { tale: cast.name, with: cast.friend },
    ).toString();
  // then is called when the book is shut.
  async function open(name, other = "", then = null) {
    // The story needs to know which stars it is about.
    if (!Stars.list)
      await Promise.race([
        Stars.ready(),
        new Promise((go) => setTimeout(go, 2500)),
      ]);
    const wasOpen = dialog.open;
    stay();
    if (!wasOpen) returning = document.activeElement;
    after = then;
    cast = castFor(name, other);
    const tale = Tales[cast.hero.id];
    $("tale-title").textContent = tale.title;
    $("tale-title").classList.toggle("long", tale.title.length > 26);
    $("tale-who").textContent = subtitle(cast);
    tale.pages.forEach((text, i) =>
      // The words arrive one after another, as if just written.
      words[i].replaceChildren(
        ...tell(text, cast)
          .split(/(?<=\s)/)
          .map((word, k) => {
            const span = make("span", "", word);
            span.style.setProperty("--k", k);
            return span;
          }),
      ),
    );
    $("tale-friend").value = "";
    $("tale-fallback").hidden = true;
    scale =
      Math.round(
        Math.min(2, devicePixelRatio || 1) *
          Math.min(560, innerWidth * 0.9) *
          (1 / SIDE) *
          20,
      ) / 20;
    flip.settle();
    $("tale-where").hidden = !Stars.of(cast.name);
    current = 0;
    began = performance.now();
    pokes = {};
    remarkNow = null;
    label();
    // A book that was opened here can be shut with the Back button.
    if (wasOpen || location.hash.startsWith("#tale="))
      history.replaceState(history.state, "", `#${address()}`);
    else history.pushState({ tale: 1 }, "", `#${address()}`);
    if (!wasOpen) {
      dialog.showModal();
      document.body.classList.add("result-open");
    }
    dialog.scrollTop = 0;
    if (wasOpen && !calm.matches) Sound.unfold(0.35);
    // Somebody new in the story is somebody new in the lullaby.
    if (lull.getAttribute("aria-pressed") === "true") sing();
    $("tale-title").focus({ preventScroll: true });
    await inkPage(0);
    stir();
    inkPage(1);
  }
  // While the cover is over it, the picture on the first page holds its breath.
  dialog.addEventListener("cover", ({ detail: covered }) => {
    if (current) return;
    began = performance.now() + (covered ? 1e6 : 250);
    if (!covered && dialog.open && !calm.matches) Sound.unfold(0.35);
  });
  let shutting = 0,
    going = false;
  function stay() {
    clearTimeout(shutting);
    shutting = 0;
    going = false;
    dialog.classList.remove("shutting");
  }
  function shut() {
    if (calm.matches) return dialog.close();
    if (shutting) return;
    dialog.classList.add("shutting");
    shutting = setTimeout(() => dialog.close(), 400);
  }
  function retreat() {
    // Going back takes a moment, and must not be asked for twice.
    if (going || shutting) return;
    if (!history.state?.tale) return shut();
    going = true;
    history.back();
  }
  dialog.addEventListener("close", () => {
    stay();
    flip.settle();
    Sound.hush();
    kept.clear();
    if (!$("reading").open) document.body.classList.remove("result-open");
    if (location.hash.startsWith("#tale="))
      history.replaceState(null, "", location.pathname);
    const next = after;
    after = null;
    if (next) next();
    else returning?.focus?.({ preventScroll: true });
  });
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    retreat();
  });
  $("tale-shut").addEventListener("click", retreat);
  back.addEventListener("click", () => turn(current - 1));
  on.addEventListener("click", () => turn(current + 1));
  $("tale-again").addEventListener("click", () => turn(0));
  dialog.addEventListener("keydown", (event) => {
    if (event.target.matches("input")) return;
    const step = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[
      event.key
    ];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    // With no page to turn to, the key scrolls as usual.
    if (!sheets[current + step]) return;
    event.preventDefault();
    turn(current + step);
  });
  let grip = null;
  book.addEventListener("pointerdown", (event) => {
    grip = event.button ? null : [event.clientX, event.clientY];
  });
  book.addEventListener("pointerup", (event) => {
    if (!grip) return;
    const x = event.clientX - grip[0],
      y = event.clientY - grip[1];
    grip = null;
    if (Math.hypot(x, y) < 10) poke(event);
    if (event.pointerType === "mouse") return;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4)
      turn(current + (x < 0 ? 1 : -1));
  });
  book.addEventListener("pointercancel", () => (grip = null));

  /* ---------- poking the pictures ---------- */
  function placeOf(event) {
    const canvas = plates[current];
    if (event.target !== canvas || current === last) return null;
    const box = canvas.getBoundingClientRect();
    return spotAt(
      current,
      cast,
      ((event.clientX - box.left) / box.width) * SIDE,
      ((event.clientY - box.top) / box.height) * SIDE,
    );
  }
  let turns = 0;
  function poke(event) {
    const spot = placeOf(event);
    if (!spot || calm.matches) return;
    const time = (performance.now() - began) / 1000,
      { what } = spot;
    pokes[what] = { ...spot, at: time };
    const speaker =
      what === "hero"
        ? current === 6
          ? "asleep"
          : cast.hero.id
        : what === "pal"
          ? cast.pal.id
          : what;
    const lines = pictureOf(current, cast).says?.[what] ?? REMARKS[speaker];
    if (lines) {
      const text = lines[turns++ % lines.length];
      remarkNow = { ...spot, text, at: time, high: what === "moon" };
      said.textContent = text;
    }
    Sound.poke(what === "hero" || what === "pal" ? speaker : what, {
      i: spot.i,
      name: cast.name,
    });
  }
  book.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || calm.matches) return;
    const canvas = plates[current],
      box = book.getBoundingClientRect();
    lean = -Math.max(
      -1,
      Math.min(1, ((event.clientX - box.left) / box.width - 0.25) * 2),
    );
    if (event.target === canvas)
      canvas.style.cursor = placeOf(event) ? "pointer" : "";
  });

  /* ---------- a lullaby made of two names, on a music box ---------- */
  const lull = $("tale-lullaby");
  function lulling(yes) {
    lull.setAttribute("aria-pressed", String(yes));
    lull.querySelector("span").textContent = yes ? "Hush" : "Lullaby";
  }
  async function sing() {
    Sound.hush();
    lulling(true);
    try {
      await Sound.lullaby(cast, () => lulling(false));
    } catch {
      lulling(false);
      said.textContent = "This browser would not play a sound.";
      const words = lull.querySelector("span");
      words.textContent = "No sound here, sorry";
      setTimeout(() => {
        if (words.textContent === "No sound here, sorry") lulling(false);
      }, 4000);
    }
  }
  lull.addEventListener("click", () =>
    lull.getAttribute("aria-pressed") === "true" ? Sound.hush() : sing(),
  );
  // The pages can be quiet by themselves, for whoever is already asleep.
  const loud = $("tale-sounds");
  function pages(on, say = false) {
    Sound.mute(!on);
    loud.setAttribute("aria-pressed", String(on));
    loud.title = on ? "Page sounds are on" : "Page sounds are off";
    if (!say) return;
    if (on) Sound.page();
    try {
      if (on) localStorage.removeItem("quiet");
      else localStorage.setItem("quiet", "1");
    } catch {
      // Private windows forget, and that is their job.
    }
  }
  let quiet = null;
  try {
    quiet = localStorage.getItem("quiet");
  } catch {
    // The same
  }
  pages(!quiet);
  loud.addEventListener("click", () =>
    pages(loud.getAttribute("aria-pressed") !== "true", true),
  );
  function rustle(to) {
    Sound.page();
    if (!calm.matches && to !== last) Sound.unfold(0.35);
  }

  $("tale-recast").addEventListener("submit", (event) => {
    event.preventDefault();
    const friend = $("tale-friend").value.slice(0, 60).trim();
    if (friend) open(cast.name, friend, after);
    else {
      $("tale-friend-status").textContent =
        "The story needs a name first. Any name.";
      $("tale-friend").focus();
    }
  });
  $("tale-share").addEventListener("click", async () => {
    const url = new URL(location.pathname, location.href);
    url.hash = address();
    if (navigator.share && matchMedia("(pointer: coarse)").matches)
      try {
        return await navigator.share({
          title: Tales[cast.hero.id].title,
          text: cast.guest
            ? `A bedtime story about ${cast.name}.`
            : `A bedtime story about ${cast.name} and ${cast.friend}.`,
          url: url.href,
        });
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = "Link copied. It contains the names in the story.";
    } catch {
      $("tale-fallback").hidden = false;
      $("tale-url").value = url.href;
      $("tale-url").focus();
      $("tale-url").select();
      status.textContent =
        "Copy the selected link. It contains the names in the story.";
    }
  });

  /* ---------- the paper book: one sheet, eight pages, one cut ---------- */
  const page = (work) => {
    const image = new Image();
    return new Promise((done) => {
      image.onload = image.onerror = () => done(image);
      image.src = work;
    });
  };
  function wrap(c, text, x, y, width, line, inset = 0, rows = 0) {
    let row = "",
      n = 0;
    const put = () => {
      c.fillText(row, x + (n < rows ? inset : 0), y + n * line);
      n++;
    };
    for (const word of text.split(" ")) {
      const next = row ? `${row} ${word}` : word;
      if (row && c.measureText(next).width > width - (n < rows ? inset : 0)) {
        put();
        row = word;
      } else row = next;
    }
    put();
    return n;
  }
  // Centred lines, made smaller until they fit
  function centred(c, text, x, y, width, size, family, most = 4) {
    let lines;
    for (; ; size *= 0.94) {
      c.font = `400 ${size}px ${family}`;
      lines = [""];
      for (const word of text.split(" ")) {
        const next = `${lines.at(-1)} ${word}`.trim();
        if (c.measureText(next).width > width && lines.at(-1)) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      if (
        size < 9 ||
        (lines.length <= most &&
          lines.every((l) => c.measureText(l).width <= width))
      )
        break;
    }
    c.textAlign = "center";
    lines.forEach((l, i) => c.fillText(l, x, y + i * size * 1.12));
    c.textAlign = "left";
    return y + lines.length * size * 1.12;
  }
  // Whoever is in it now stays in it, even if the story is told anew meanwhile.
  async function paper(letter, cast) {
    const [inW, inH] = letter ? [11, 8.5] : [11.693, 8.268],
      W = Math.round(inW * 300),
      H = Math.round(inH * 300),
      w = W / 4,
      h = H / 2,
      canvas = sheet(W, H),
      c = canvas.getContext("2d"),
      { display, body } = Card,
      tale = Tales[cast.hero.id],
      m = 62;
    await Promise.all(
      [`40px ${display}`, `20px ${body}`].map((f) =>
        document.fonts.load(f, "aK"),
      ),
    ).catch(() => {});
    const [tail, ...initials] = await Promise.all(
      ["tailpiece", "initial-red", "initial-blue", "initial-green"].map((f) =>
        page(`images/${f}.webp`),
      ),
    );
    const picture = async (n, side) => {
      const k = side / SIDE,
        p = sheet(side, side),
        q = p.getContext("2d");
      const store = new Map();
      await prepare(n, cast, k, store);
      q.scale(k, k);
      draw(q, n, cast, k, PLACED, store);
      return p;
    };
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, W, H);
    const cover = async () => {
      c.fillStyle = "#7c241c";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = GOLD;
      c.lineWidth = 5;
      c.strokeRect(m, m, w - m * 2, h - m * 2);
      c.lineWidth = 2;
      c.strokeRect(m * 1.18, m * 1.18, w - m * 2.36, h - m * 2.36);
      c.fillStyle = "#ffd978";
      const y = centred(
        c,
        tale.title,
        w / 2,
        m * 2.9,
        w - m * 2.6,
        92,
        display,
      );
      const side = Math.round(Math.min(w - m * 2.4, h - y - m * 3.4));
      c.drawImage(await picture(0, side), (w - side) / 2, y - 20);
      c.fillStyle = "#ffe9b8";
      centred(
        c,
        cast.guest
          ? `How ${cast.name} came to be in the sky`
          : `How ${cast.name} came to be in the sky, with ${cast.friend}`,
        w / 2,
        h - m * 2.6,
        w - m * 2.6,
        42,
        body,
        2,
      );
    };
    const leaf = async (n) => {
      const side = Math.round(w - m * 1.7);
      c.drawImage(await picture(n, side), (w - side) / 2, m * 0.8);
      const text = tell(tale.pages[n - 1], cast),
        top = side + m * 1.75;
      c.fillStyle = INK;
      for (let size = 41; ; size -= 1.5) {
        c.font = `400 ${size}px ${body}`;
        const line = size * 1.24,
          first = n === 1,
          big = line * 2.6;
        // Try it out of sight before it goes on the paper.
        c.save();
        c.beginPath();
        c.rect(0, 0, 0, 0);
        c.clip();
        const rest = first ? text.slice(1) : text,
          rows = wrap(
            c,
            rest,
            m,
            top + size * 0.8,
            w - m * 2,
            line,
            big + 14,
            first ? 3 : 0,
          );
        c.restore();
        const wide = Math.max(
          ...rest.split(" ").map((word) => c.measureText(word).width),
        );
        if (
          (rows * line > h - top - m * 1.5 ||
            wide > w - m * 2 - (first ? big + 14 : 0)) &&
          size > 12
        )
          continue;
        if (first) {
          c.drawImage(initials[cast.hero.number % 3], m, top - 4, big, big);
          c.save();
          c.font = `400 ${big * 0.74}px ${display}`;
          c.textAlign = "center";
          c.fillStyle = "#fff1cf";
          c.fillText(text[0], m + big / 2, top - 4 + big * 0.74);
          c.restore();
        }
        wrap(
          c,
          rest,
          m,
          top + size * 0.8,
          w - m * 2,
          line,
          big + 14,
          first ? 3 : 0,
        );
        break;
      }
      c.font = `400 28px ${body}`;
      c.textAlign = "center";
      c.fillText(n, w / 2, h - m * 1);
      c.textAlign = "left";
    };
    // The stars round about, with its own joined up, to take outside
    const chart = (it, x, y, side) => {
      const k = side / 560,
        { path } = Creatures.trace(cast.name, cast.hero.id),
        dot = ([px, py], size) => {
          c.beginPath();
          c.arc(px, py, size, 0, 7);
          c.fill();
        };
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      c.beginPath();
      c.arc(0, 0, 280, 0, 7);
      c.fillStyle = "#10243a";
      c.fill();
      c.lineWidth = 4;
      c.stroke();
      c.clip();
      c.translate(-200, -200);
      c.fillStyle = "#ffe9b8";
      for (const s of Stars.list) {
        if (s.mag > 5.2) break;
        if (s.at.reduce((sum, v, i) => sum + v * it.at[i], 0) < 0.6) continue;
        dot(it.laid.onPlate(s.at), Math.max(1.2, (6 - s.mag) * 1.15));
      }
      c.strokeStyle = "#ffd978";
      c.lineWidth = 2;
      c.beginPath();
      path.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.stroke();
      c.fillStyle = "#ffd978";
      for (const p of it.laid.places)
        c.fill(new Path2D(Creatures.spark(...p, 13)));
      c.restore();
    };
    const cover4 = () => {
      c.fillStyle = "#7c241c";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = GOLD;
      c.lineWidth = 5;
      c.strokeRect(m, m, w - m * 2, h - m * 2);
      c.fillStyle = "#ffd978";
      const it = Stars.of(cast.name),
        top = it ? h * 0.17 : h * 0.4;
      centred(c, "The End", w / 2, top, w - m * 2.4, 96, display);
      c.fillStyle = "#ffe9b8";
      if (it) chart(it, w / 2, h * 0.455, w - m * 4.6);
      centred(
        c,
        it
          ? `To find ${cast.name} in the sky, look by ${it.lands[0]} for ${it.bright.name}, and go on from there.`
          : "Goodnight. Mind the snail on your way out.",
        w / 2,
        it ? h * 0.77 : top + 80,
        w - m * 3,
        39,
        body,
      );
      centred(
        c,
        "constellation.eshita.dev",
        w / 2,
        h - m * 1.6,
        w - m * 3,
        32,
        body,
        1,
      );
    };
    // Which page goes where: the top row is upside down.
    const place = async (column, top, work) => {
      c.save();
      if (top) {
        c.translate((column + 1) * w, h);
        c.rotate(Math.PI);
      } else c.translate(column * w, h);
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      await work();
      c.restore();
    };
    await place(0, false, cover4);
    await place(1, false, cover);
    await place(2, false, () => leaf(1));
    await place(3, false, () => leaf(2));
    await place(3, true, () => leaf(3));
    await place(2, true, () => leaf(4));
    await place(1, true, () => leaf(5));
    await place(0, true, () => leaf(6));
    // Where to fold, and where to cut
    c.strokeStyle = "#8a7050";
    c.lineWidth = 2;
    c.setLineDash([5, 16]);
    c.beginPath();
    for (let i = 1; i < 4; i++) {
      c.moveTo(i * w, 0);
      c.lineTo(i * w, H);
    }
    for (const x of [0, 3 * w]) {
      c.moveTo(x, h);
      c.lineTo(x + w, h);
    }
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = "#c0341d";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(w, h);
    c.lineTo(3 * w, h);
    c.stroke();
    return { canvas, inW, inH };
  }
  $("tale-where").addEventListener("click", () => {
    if (lull.getAttribute("aria-pressed") === "true") lull.click();
    Observatory.open(cast.name, cast.guest ? "" : cast.friend);
  });
  $("tale-print").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    if (button.hasAttribute("aria-disabled")) return;
    button.setAttribute("aria-disabled", "true");
    status.textContent = "Printing. The ink is still wet.";
    try {
      // The sizes differ by where you live.
      const { canvas, inW, inH } = await paper(
        /-(US|CA|MX|PH|CO|CL)\b/i.test(navigator.language),
        cast,
      );
      const blob = await new Promise((done) =>
        canvas.toBlob(done, "image/jpeg", 0.93),
      );
      const file = new Blob(
        Poster.pdfFromJpeg(
          new Uint8Array(await blob.arrayBuffer()),
          canvas.width,
          canvas.height,
          inW,
          inH,
        ),
        { type: "application/pdf" },
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = "bedtime-story.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      $("tale-fold").open = true;
      status.textContent = "Saved to your downloads. One sheet, one cut.";
    } catch {
      status.textContent = "Could not make the paper book. Try again.";
    }
    button.removeAttribute("aria-disabled");
  });
  /* ---------- the ways in ---------- */
  function readLink() {
    const params = new URLSearchParams(location.hash.slice(1)),
      name = (params.get("tale") || "").slice(0, 60).trim(),
      other = (params.get("with") || "").slice(0, 60).trim();
    if (!name) return false;
    open(name, other, () => Reading.show(name, other));
    return true;
  }
  $("bedtime-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const [name, other] = ["bedtime-name", "bedtime-friend"].map((id) =>
      $(id).value.slice(0, 60).trim(),
    );
    $("bedtime-said").textContent = name
      ? ""
      : "The story needs a name first. Any name.";
    if (name) open(name, other);
    else $("bedtime-name").focus();
  });

  // The chapter about it shows a page from somebody's story.
  const sample = $("bedtime-picture");
  new IntersectionObserver(
    async ([e], watch) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      await document.fonts.ready;
      const luna = castFor("Luna", "Theo"),
        k = sample.width / SIDE,
        c = sample.getContext("2d");
      await prepare(3, luna, k);
      c.scale(k, k);
      draw(c, 3, luna, k);
    },
    { rootMargin: "500px" },
  ).observe(sample);
  globalThis.Tale = {
    kit,
    SIDE,
    prepare,
    draw,
    castFor,
    tell,
    open,
    shut,
    readLink,
    paper: (letter) => paper(letter, cast),
    ready: (name) => artFor(castFor(name)),
  };
})();
