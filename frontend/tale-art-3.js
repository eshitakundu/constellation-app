/* Pictures for the tales of the stag, the beetle, the octopus and the serpent.
   Everything still is cut once into a layer or a stamp; only what moves is drawn again. */
(() => {
  "use strict";
  const art = (globalThis.TaleArt ??= {});
  if (!globalThis.Tale?.kit) return;
  const K = Tale.kit,
    { form, cut, line, dot, ramp, rng, Bins, grass } = Scene.kit,
    { spark } = Creatures,
    { sin, cos, min, max, abs, hypot, atan2, round, PI } = Math,
    TAU = PI * 2,
    INK = "#0b0a10",
    clamp = (v) => max(0, min(1, v)),
    ease = (v) => ((v = clamp(v)), v * v * (3 - 2 * v)),
    n1 = (v) => round(v * 10) / 10,
    poly = (p, open) =>
      `M${p.map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}${open ? "" : "Z"}`,
    ring = (x, y, r, s = r) =>
      `M${n1(x - r)} ${n1(y)}a${r} ${s} 0 1 1 ${2 * r} 0a${r} ${s} 0 1 1 ${-2 * r} 0Z`,
    range = (n, f) =>
      Array.from({ length: n }, (_, i) => f(i, i / (n - 1 || 1)));

  // Colours, from shadow to light
  const MOSS = [
      "#07130f",
      "#10291c",
      "#234a28",
      "#4b7638",
      "#93a951",
      "#e6dc92",
    ],
    BARK = ["#0c0b0d", "#24170f", "#4a2f1b", "#7a5230", "#b38548", "#eccb86"],
    SHADE = ["#040a0b", "#091614", "#11291f", "#1f4630", "#3f6b41", "#7d955a"],
    WOOD = ["#1f0f0b", "#52291a", "#8f5529", "#c98f45", "#f3cd83"],
    BRASS = ["#3f1d0d", "#8f511c", "#dc9a38", "#ffd876", "#fff6d2"],
    PAPER = ["#8a6646", "#cfae7a", "#f3dfae", "#fff8e4"],
    RED = ["#33090f", "#7d1a1e", "#bf3526", "#ea6a3a", "#ffb77e"],
    BLUE = ["#0c2338", "#1b4c66", "#3d8796", "#a5d8cb"],
    STEEL = ["#2b3a49", "#6b8593", "#c3d6d4", "#ffffff"],
    JADE = ["#04130f", "#0b2c23", "#175040", "#2f7d5b", "#74b176", "#d5e29b"],
    PINK = ["#4d1431", "#a53059", "#e4628a", "#ffa9b6", "#ffe8dc"],
    PLUM = ["#150817", "#2f1229", "#55203c", "#8b394b", "#c86f58", "#f6bd8a"],
    NIGHT = ["#050d1f", "#0c1f3e", "#1a3d60", "#33708a", "#77b2a6", "#dcebbd"];

  /* ---------- the graver ---------- */
  // The box a path fills: a rough look first, then a closer one
  let scan = null;
  const boxes = new Map();
  function box(d) {
    if (boxes.has(d)) return boxes.get(d);
    const N = 128,
      path = new Path2D(d);
    scan ??= K.sheet(N, N).getContext("2d", { willReadFrequently: true });
    let b = [-300, -300, 1300, 1300];
    for (let pass = 0; pass < 2; pass++) {
      const k = N / max(b[2], b[3]);
      scan.setTransform(1, 0, 0, 1, 0, 0);
      scan.clearRect(0, 0, N, N);
      scan.setTransform(k, 0, 0, k, -b[0] * k, -b[1] * k);
      scan.lineWidth = 1.5 / k;
      scan.fill(path);
      scan.stroke(path);
      const { data } = scan.getImageData(0, 0, N, N);
      let [l, t, r, u] = [N, N, 0, 0];
      for (let i = 3; i < data.length; i += 4)
        if (data[i]) {
          const p = (i >> 2) % N,
            q = Math.floor((i >> 2) / N);
          l = min(l, p);
          r = max(r, p);
          t = min(t, q);
          u = max(u, q);
        }
      b = [b[0] + l / k, b[1] + t / k, (r - l + 1) / k, (u - t + 1) / k];
    }
    boxes.set(d, b);
    return b;
  }
  // Lamps in this picture: [x, y, reach, strength]. Whatever is cut near one catches its light.
  let lamps = [],
    dusk = 0;
  function under(list, dim, work) {
    [lamps, dusk] = [list, dim];
    work();
    [lamps, dusk] = [[], 0];
  }
  // Any closed path, carved in the round
  function solid(c, d, inks, o = {}) {
    const m = c.getTransform(),
      { k, x: ox, y: oy } = c.cutAt || { k: c.canvas.width / 600, x: 0, y: 0 },
      shine = (x, y) => {
        const px = (m.a * x + m.c * y + m.e) / k + ox,
          py = (m.b * x + m.d * y + m.f) / k + oy;
        let s = 0;
        for (const [lx, ly, r, q = 1] of lamps)
          s = max(s, q * max(0, 1 - hypot(px - lx, py - ly) / r) ** 1.4);
        return s;
      };
    const lit = lamps.length && !o.plain;
    form(c, d, {
      box: box(d),
      inks,
      gap: 2.5,
      len: 11,
      wide: 1.15,
      edge: 1.8,
      ink: INK,
      base: 0.3,
      light: [-0.5, -0.75, 0.42],
      ...o,
      ...(lit && {
        base: (o.base ?? 0.3) - dusk * 0.6,
        tone: (x, y, n) => (o.tone?.(x, y, n) || 0) - dusk + shine(x, y) * 0.75,
        warm: (x, y) => shine(x, y) * 0.5,
      }),
    });
  }
  const along = (a) => () => a,
    upright = along(PI / 2);
  // Cut once for this size of page, then only laid down again
  const stamps = new Map();
  function stamp(c, key, [x, y, w, h], work) {
    const m = c.getTransform(),
      k = min(2.6, Math.ceil(hypot(m.a, m.b) * 4 - 0.02) / 4) || 1,
      id = `${key} ${k}`;
    let p = stamps.get(id);
    if (!p) {
      p = K.sheet(Math.ceil(w * k), Math.ceil(h * k));
      const g = p.getContext("2d");
      g.scale(k, k);
      g.translate(-x, -y);
      g.cutAt = { k, x, y };
      work(g);
    } else stamps.delete(id);
    stamps.set(id, p);
    if (stamps.size > 70) stamps.delete(stamps.keys().next().value);
    c.drawImage(p, x, y, w, h);
  }
  const at = (c, x, y, a, s, work) => {
    c.save();
    c.translate(x, y);
    if (a) c.rotate(a);
    if (s !== 1) c.scale(...[s].flat(), ...(Array.isArray(s) ? [] : [s]));
    work(c);
    c.restore();
  };
  // Light that lies over the finished cuts, and shade that gathers
  function wash(c, x, y, rx, ry, color, alpha, how = "source-atop") {
    c.save();
    c.globalCompositeOperation = how;
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(0.45, `${color}88`);
    g.addColorStop(1, `${color}00`);
    c.fillStyle = g;
    c.globalAlpha = alpha;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  }
  // The air: cuts that turn around a light
  function air(c, inks, x, y, o = {}) {
    const r = rng(o.seed || 5),
      tone = ramp(inks),
      bins = new Bins(),
      { reach = 260, up = 0.78, down = 0.16, stars = 26, most = 600 } = o;
    c.fillStyle = tone(down + 0.1);
    c.fillRect(0, 0, 600, 600);
    for (let i = 0; i < 5200 * (most / 600); i++) {
      const px = r() * 640 - 20,
        py = r() * most,
        d = hypot(px - x, py - y),
        t =
          down +
          (up - down) * Math.exp(-((d / reach) ** 2) * 1.5) +
          (r() - 0.5) * 0.17;
      cut(
        bins.get(tone(round(max(0, t) * 14) / 14)),
        px,
        py,
        atan2(py - y, px - x) + PI / 2 + sin(px / 90 + py / 130) * 0.3,
        12 + r() * 20,
        0.7 + t * 1.7,
        2,
      );
    }
    bins.flush(c);
    for (let i = 0; i < stars; i++) {
      const q = 1.6 + r() ** 4 * 7;
      dot(c, spark(r() * 600, r() * most * 0.7, q), "#fff1c4");
    }
  }
  // Ground with short turf on its brow
  function land(c, y, inks, o = {}) {
    const d = `M-10 620L${range(43, (i) => `${i * 15 - 10} ${n1(y(i * 15 - 10))}`).join("L")}L630 620Z`,
      lift = o.lift ?? 0.42;
    solid(c, d, inks, {
      gap: 4.2,
      len: 24,
      wide: 1.8,
      base: 0.12,
      gain: 0.16,
      edge: 2,
      flow: (x) => atan2(y(x + 6) - y(x - 6), 12),
      ...o,
      tone: (px, py, n) =>
        lift - (py - y(px)) / (o.deep || 210) + (o.tone?.(px, py, n) || 0),
    });
    if (o.turf !== 0)
      grass(c, 0, 600, y, o.turf || 0.7, o.seed || 3, { inks, step: o.step });
  }
  /* ---------- the wood ---------- */
  function trunk(c, x, w, inks, o = {}) {
    const { top = -14, foot = 560, lean = 0, seed = 1, flare = 0.55 } = o,
      r = rng(seed * 77 + 5),
      p = range(5, () => r() * 6),
      side = (t, s) =>
        x +
        lean * (1 - t) +
        s * (w / 2) * (0.86 + 0.1 * sin(t * 7 + p[s + 1]) + flare * t ** 7),
      ys = range(22, (i, t) => [t, top + (foot - top) * t]);
    const d = poly([
      ...ys.map(([t, y]) => [side(t, -1), y]),
      [x - w * 0.2, foot - 5],
      [x + w * 0.05, foot + 5],
      [x + w * 0.25, foot - 4],
      ...ys.map(([t, y]) => [side(t, 1), y]).reverse(),
    ]);
    const knot = [
      x + (r() - 0.5) * w * 0.3 + lean * 0.6,
      top + (foot - top) * (0.2 + r() * 0.3),
    ];
    solid(c, d, inks, {
      gap: max(2.6, w / 28),
      len: 26,
      wide: max(1.2, w / 60),
      edge: 2.2,
      round: 0.3,
      mess: 0.14,
      seed: seed + 3,
      flow: (px, py) => {
        const a = px - knot[0],
          b = (py - knot[1]) / 2.4,
          q = Math.exp(-(a * a + b * b) / (w * w * 0.03 + 60));
        return (
          PI / 2 +
          lean / 700 +
          sin(py / 46 + px / 19 + p[3]) * 0.13 +
          q * 1.1 * Math.sign(a || 1) * (b > 0 ? 1 : -1)
        );
      },
      tone: (px, py) =>
        sin(px / 3.1 + sin(py / 37 + p[4]) * 1.7) * 0.13 + (o.lift || 0),
      ...o.cut,
    });
  }
  // A cloud of leaves
  function clump(c, x, y, r, inks, seed = 1, o = {}) {
    const q = rng(seed * 31 + 7),
      pts = range(12, (i) => {
        const a = (i / 12) * TAU,
          l = r * (0.84 + q() * 0.26);
        return [x + cos(a) * l * (o.fat || 1.25), y + sin(a) * l * 0.82, a];
      });
    let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
    pts.forEach(([px, py, a], i) => {
      const [ex, ey] = pts[(i + 1) % 12],
        k = r * 0.34;
      d += `Q${n1((px + ex) / 2 + cos(a + 0.26) * k)} ${n1((py + ey) / 2 + sin(a + 0.26) * k)} ${n1(ex)} ${n1(ey)}`;
    });
    solid(c, `${d}Z`, inks, {
      gap: max(2.6, r / 14),
      len: max(7, r / 5),
      wide: max(1.3, r / 34),
      mess: 1.5,
      seed,
      ...o,
    });
  }
  function fern(c, x, y, len, lean, inks, seed = 1) {
    const r = rng(seed * 13 + 1),
      bins = new Bins(),
      tone = ramp(inks);
    let a = -PI / 2 + lean * 0.4;
    for (let i = 0; i < 30; i++) {
      const t = i / 30,
        l = len * 0.32 * sin(min(1, t * 1.05 + 0.1) * PI) ** 0.7 + 2;
      a += lean * 0.06;
      for (const k of [-1, 1])
        cut(
          bins.get(
            tone(round((0.2 + r() * 0.3 + (k * lean < 0 ? 0.24 : 0)) * 8) / 8),
          ),
          x,
          y,
          a + k * (1.1 - t * 0.4),
          l,
          len * 0.016 + 0.9,
          k * l * 0.12,
        );
      cut(bins.get(tone(0.6)), x, y, a, len / 22, 1.5, 0);
      x += (cos(a) * len) / 30;
      y += (sin(a) * len) / 30;
    }
    bins.flush(c);
  }
  /* ---------- people ---------- */
  let tilted = null;
  // Like Tale.kit.stand, but it can lean, lie flat, and leave its stars at home.
  function actor(c, creature, x, y, size, show, who, delay, o = {}) {
    const tall = delay < 0 ? 1 : K.spring(show.pop, delay),
      foot = y + size * 0.42;
    if (tall < 0.02) return;
    c.save();
    c.translate(x + show.lean * 9, foot);
    c.scale(1, tall);
    c.translate(0, y - foot - (o.still ? 0 : K.jump(K.since(show, who))));
    if (o.tilt) c.rotate(o.tilt);
    c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
    const ink = K.ink(creature);
    if (o.bare) Object.assign(ink, { gold: "#0000", fill: "#29471e" });
    const time = o.asleep
        ? 0
        : show.time && show.time + (who === "pal" ? 1.3 : 0),
      act = (g) =>
        Creatures.perform(g, creature.id, 0, 0, size, ink, time, o.asleep);
    if (o.tilt) {
      // An arm that ripples is laid down in strips, so it is put together upright and turned once.
      const m = c.getTransform(),
        k = min(2.6, hypot(m.c, m.d) / tall / (o.sy || 1)),
        px = Math.ceil(size * 1.2 * k),
        g = (tilted ??= K.sheet(1, 1)).getContext("2d");
      if (tilted.width !== px) tilted.width = tilted.height = px;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, px, px);
      g.setTransform(k, 0, 0, k, px / 2, px / 2);
      act(g);
      c.drawImage(tilted, -px / k / 2, -px / k / 2, px / k, px / k);
    } else act(c);
    // The ball a beetle rolls is the Moon herself, and it moves as the ball does.
    if (creature.id === "beetle" && who !== "pal") {
      const R = o.moon || 50,
        q = size / 400;
      at(
        c,
        0,
        (sin(time * 1.1) * 3 - 114 - R) * q,
        sin(time) * 0.1,
        (R * q) / 100,
        () =>
          stamp(c, "the Moon", [-104, -104, 208, 208], (g) => {
            Scene.kit.moon(g, 100);
            Scene.kit.moonFace(g, 98);
            line(g, ring(0, 0, 100), 5, INK);
          }),
      );
    }
    c.restore();
  }
  const fox = (c, x, y, s, flip) =>
    at(c, x, y, 0, [flip ? -s : s, s], () => Scene.kit.fox(c));
  // Something in front of everybody, which rises with the rest
  const front = (c, show, delay, work) =>
    K.rise(c, 600, K.spring(show.pop, delay), () => {
      c.translate(show.lean * 14, 0);
      work();
    });
  // The stars, the name, and nothing behind them
  function heavens(
    c,
    { hero, name },
    show,
    [x, y, side],
    [nx, ny, wide = 200],
  ) {
    c.save();
    c.globalAlpha = 0.42 * min(1, show.progress * 1.5);
    Creatures.paint(c, hero.id, x, y, side, K.ink(hero), 1);
    c.restore();
    Creatures.constellate(c, name, x, y, side, {
      progress: show.progress,
      note: K.since(show, "star") < 0.7 ? show.pokes.star.i : -1,
      labels: true,
      id: hero.id,
      font: Card.body,
    });
    K.signature(c, name, nx, ny, wide, show.progress);
  }
  // Swings when somebody pokes it, and settles
  const wag = (show, what, size = 0.4, speed = 11) => {
    const t = K.since(show, what);
    return t < 3 ? sin(t * speed) * size * Math.exp(-t * 1.7) : 0;
  };

  /* ==================== STAG: a lost property office in a hollow of the wood ==================== */
  // Things people have lost. Each stands on (0, 0).
  const THINGS = {
    umbrella(c) {
      line(c, "M2 0C-6 2 -8 -8 -2 -9L6 -62", 3.4);
      line(c, "M2 0C-6 2 -8 -8 -2 -9L6 -62", 1.6, "#dc9a38");
      solid(
        c,
        "M-5 -14C-8 -34 0 -50 6 -60C12 -48 14 -30 7 -12Q1 -8 -5 -14Z",
        RED,
        { flow: along(-1.45) },
      );
    },
    boot(c) {
      solid(c, "M-13 -44H7L8 -20C16 -16 25 -14 25 -3V0H-13Z", WOOD, {
        flow: (x, y) => (y > -16 ? 0.2 : 1.5),
      });
      line(c, "M-13 -36H8M-13 -3H25", 1.6, "#1f0f0b");
      line(c, "M2 -30l8 3M2 -23l9 3", 1.3, "#f3dfae");
    },
    kite(c) {
      line(c, "M0 -8C12 0 -10 4 6 6", 1.4, "#f3dfae");
      solid(c, "M0 -66L22 -42L0 -6L-20 -42Z", RED, {
        flow: (x) => (x > 0 ? -0.8 : 0.8),
      });
      solid(c, "M0 -66L22 -42H-20Z", BLUE, { flow: along(0.9) });
      line(c, "M0 -66V-6M-20 -42H22", 1.3);
    },
    tooth(c) {
      dot(c, "M-15 -34H15V-3Q0 4 -15 -3Z", "#6fa7a444");
      dot(
        c,
        "M-6 -18Q-6 -26 0 -23Q7 -26 7 -18Q6 -4 3 -4Q0 -12 -2 -4Q-6 -4 -6 -18Z",
        "#fff8e4",
      );
      line(c, "M-15 -34V-3Q0 4 15 -3V-34", 1.7, "#a5d8cb");
      solid(c, "M-17 -42H17V-34H-17Z", BRASS, { flow: along(0) });
      line(c, "M-10 -30V-9", 1.8, "#e8f6ea");
    },
    teapot(c) {
      line(c, "M-14 -30C-34 -32 -30 -6 -14 -10", 5);
      line(c, "M-14 -30C-34 -32 -30 -6 -14 -10", 2.2, "#3d8796");
      solid(c, "M14 -14C24 -16 22 -32 33 -34L36 -30C28 -24 32 -8 16 -5Z", BLUE);
      solid(
        c,
        "M-19 -18C-19 -38 19 -38 19 -18C19 -4 12 0 0 0C-12 0 -19 -4 -19 -18Z",
        BLUE,
      );
      solid(c, "M-10 -33Q0 -42 10 -33ZM-3 -39a3.500 3.500 0 1 1 6 0Z", BRASS);
    },
    hat(c) {
      solid(
        c,
        "M-13 -6L-15 -40Q0 -46 15 -40L13 -6Z",
        ["#090a10", "#1b1d2b", "#3b3f55", "#8c90a6"],
        { flow: upright },
      );
      solid(c, "M-26 -7Q0 -1 26 -7Q24 2 0 2Q-24 2 -26 -7Z", [
        "#090a10",
        "#1b1d2b",
        "#3b3f55",
        "#8c90a6",
      ]);
      line(c, "M-13.500 -13Q0 -8 13.500 -13", 4, "#bf3526");
    },
    sock(c) {
      const d =
        "M-9 -46H9V-20C18 -14 25 -10 22 -3C18 4 4 0 -5 -5C-11 -9 -9 -20 -9 -46Z";
      solid(c, d, PAPER, { flow: (x, y) => (y > -16 ? 0.5 : 1.5) });
      c.save();
      c.clip(new Path2D(d));
      line(
        c,
        "M-14 -40H14M-14 -31H14M-14 -22H14M-13 -10L8 -20M0 2L13 -16M12 4L22 -12",
        4.6,
        "#bf3526",
      );
      c.restore();
      line(c, d, 1.8);
    },
    clock(c) {
      solid(
        c,
        "M-20 0C-20 -14 -16 -16 -16 -26A16 16 0 0 1 16 -26C16 -16 20 -14 20 0Z",
        WOOD,
      );
      dot(c, ring(0, -25, 10.5), "#fff8e4");
      line(c, `${ring(0, -25, 10.5)}M0 -25V-32M0 -25L5 -22`, 1.5);
    },
    ball(c) {
      solid(c, ring(0, -15, 15), RED);
      line(c, "M-14 -19Q0 -10 14 -19M-10 -26Q0 -22 10 -26", 2.2, "#fff8e4");
    },
    books(c) {
      for (const [x, y, w, h, i] of [
        [-22, -11, 42, 11, BLUE],
        [-18, -21, 38, 10, RED],
        [-21, -30, 36, 9, MOSS],
      ]) {
        solid(c, `M${x} ${y}h${w}v${h}h${-w}Z`, i, { flow: along(0) });
        line(
          c,
          `M${x + 6} ${y + 1}v${h - 2}M${x + 10} ${y + 1}v${h - 2}`,
          1.2,
          "#ffd876",
        );
      }
    },
    trumpet(c) {
      solid(
        c,
        "M-26 -20L4 -24C14 -26 18 -32 24 -38V-2C18 -8 14 -14 4 -16L-26 -16Z",
        BRASS,
        { flow: along(-0.1) },
      );
      line(c, "M-14 -16C-16 -2 6 -2 4 -16", 4);
      line(c, "M-14 -16C-16 -2 6 -2 4 -16", 2, "#ffd876");
    },
    bear(c) {
      const f = { gap: 2, len: 6 };
      solid(c, "M-13 0C-17 -14 -10 -24 0 -24C10 -24 17 -14 13 0Z", WOOD, f);
      solid(c, `${ring(-9, -44, 5)}${ring(9, -44, 5)}`, WOOD, f);
      solid(c, ring(0, -33, 13), WOOD, f);
      dot(
        c,
        `${ring(-5, -35, 1.7)}${ring(5, -35, 1.7)}${ring(0, -30, 2.2)}`,
        INK,
      );
      line(c, "M-4 -16L4 -9M4 -16L-4 -9", 1.4, "#f3dfae");
    },
    key(c) {
      line(c, "M0 -2L0 -32M0 -4H9M0 -11H7", 5);
      line(c, "M0 -2L0 -32M0 -4H9M0 -11H7", 2.4, "#ffd876");
      line(c, ring(0, -40, 7.5), 5);
      line(c, ring(0, -40, 7.5), 2.4, "#ffd876");
    },
    spoon(c) {
      solid(
        c,
        "M-2 0L-1.500 -34C-10 -40 -9 -58 0 -58C9 -58 10 -40 1.500 -34L2 0Z",
        STEEL,
        { flow: upright },
      );
    },
    glove(c) {
      solid(
        c,
        "M-12 0V-14C-18 -22 -22 -26 -19 -29C-15 -31 -12 -26 -9 -23V-42C-9 -46 -3 -46 -3 -42V-30V-46C-3 -50 3 -50 3 -46V-30V-43C3 -47 9 -47 9 -43V-28V-36C9 -40 15 -40 15 -36V-14L13 0Z",
        RED,
        { flow: along(1.4), gap: 2 },
      );
      line(c, "M-12 -6H14", 2, "#ffd876");
    },
    scissors(c) {
      solid(c, "M-3 -26L9 -62L3 -24ZM3 -26L-9 -62L-3 -24Z", STEEL, {
        flow: upright,
        edge: 1.3,
      });
      line(
        c,
        `${ring(-7, -9, 7, 9)}${ring(7, -9, 7, 9)}M-4 -17L3 -26M4 -17L-3 -26`,
        5,
      );
      line(
        c,
        `${ring(-7, -9, 7, 9)}${ring(7, -9, 7, 9)}M-4 -17L3 -26M4 -17L-3 -26`,
        2.4,
        "#bf3526",
      );
    },
  };
  const thing = (c, id, x, y, s = 1, a = 0) =>
    at(c, x, y, a, s, () => THINGS[id](c));
  const plank = (c, x, y, w, h = 9) => {
    solid(
      c,
      `M${x} ${y}Q${x + w / 2} ${y + 3} ${x + w} ${y - 1}V${y + h}Q${x + w / 2} ${y + h + 3} ${x} ${y + h}Z`,
      WOOD,
      { flow: along(0), len: 20 },
    );
    dot(c, `M${x} ${y + h}h${w}v7h${-w}Z`, "#0b0a1077");
  };
  // A hollow in a trunk, with shelves in it: rows are [y, thing, x, thing, x...]
  function hollow(c, x, y, w, h, rows, s = 1) {
    const d = `M${x} ${y + h}V${y + w * 0.4}C${x + w * 0.05} ${y - w * 0.14} ${x + w * 0.95} ${y - w * 0.14} ${x + w} ${y + w * 0.4}V${y + h}Q${x + w / 2} ${y + h + 7} ${x} ${y + h}Z`;
    line(c, d, 13);
    line(c, d, 9, "#5b3a20");
    line(c, d, 5, "#a87c45");
    solid(c, d, ["#070608", "#150d0b", "#2b1a11", "#4d3019"], {
      flow: upright,
      gain: 0.5,
      edge: 2.4,
    });
    for (const [ry, ...what] of rows) {
      plank(c, x + 2, ry, w - 4, 8);
      for (let i = 0; i < what.length; i += 2)
        thing(c, what[i], what[i + 1], ry + 1, s);
    }
  }
  // A star nobody has called for, on its string, with a luggage label
  const lostStar = (c, x, y, long, a, r, bright = 0) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    line(c, `M0 0V${long}`, 1.1, "#f3dfae");
    if (bright > 0.02) K.glow(c, 0, long + r, r * 3.4, min(1, bright));
    c.translate(0, long);
    const big = 14;
    c.scale(r / big, r / big);
    stamp(c, "star on a label", [-24, -6, 60, 66], (g) => {
      line(g, "M0 24Q10 30 13 34", 1.2, "#f3dfae");
      at(g, 13, 33, 0.24, 1, () => {
        solid(g, "M-8 6L-4 0H5L9 6V26H-8Z", PAPER, { edge: 1.6, gap: 2 });
        line(g, "M-4 12H5M-4 16H5M-4 20H2", 1, "#8a5a34");
        dot(g, ring(0.5, 4, 1.6), INK);
      });
      line(g, spark(0, 14, 19), 3.4);
      solid(g, spark(0, 14, 19), BRASS, {
        base: 0.75,
        gain: 0.7,
        edge: 1.4,
        gap: 2,
      });
      dot(g, spark(0, 14, 9), "#fffdf0");
    });
    c.restore();
  };
  const TIPS = [
    [44, 50, 20],
    [64, 14, 44],
    [94, 12, 24],
    [116, 26, 30],
    [154, 12, 40],
    [212, 14, 26],
    [246, 32, 34],
  ];
  // The stag nods, so what hangs from it has to come too.
  function hung(c, x, y, size, show, work, flip = 1) {
    const k = size / 400,
      a = show.time ? sin(show.time * 0.9) * 0.06 : 0,
      hop = K.jump(K.since(show, "hero"));
    TIPS.forEach(([tx, ty, long], i) => {
      const dx = tx - 136,
        dy = ty - 140,
        px = 136 + dx * cos(a) - dy * sin(a) - 200,
        py = 140 + dx * sin(a) + dy * cos(a) - 200;
      work(x + px * k * flip + show.lean * 9, y + py * k - hop, long, i);
    });
  }
  const bell = (c, x, y, s, a = 0) =>
    at(c, x, y, a, s, () =>
      stamp(c, "bell", [-34, -52, 68, 56], (g) => {
        solid(g, "M-30 0V-7H30V0Z", WOOD, { flow: along(0) });
        solid(g, "M-25 -7C-25 -28 -14 -37 0 -37C14 -37 25 -28 25 -7Z", BRASS, {
          gap: 2,
          base: 0.45,
        });
        solid(
          g,
          "M-3 -37V-43H3V-37ZM-6 -45a6 4 0 1 1 12 0a6 4 0 1 1 -12 0Z",
          BRASS,
          { edge: 1.4 },
        );
        line(g, "M-16 -12C-16 -22 -11 -28 -6 -30", 2.6, "#fff6d2");
      }),
    );
  const lanternAt = (c, x, y, s, long = 60) => {
    line(c, `M${x} ${y - long}V${y - 6 * s}`, 2.4);
    c.save();
    c.translate(x, y);
    Scene.kit.lantern(c, 0, 0, s);
    c.restore();
  };
  // The office itself: trunks with shelves in them, and the wood behind
  const OFFICE = [[474, 112, 250, 1]];
  function office(c, dim = 0.12, bulbs = OFFICE) {
    under(bulbs, dim, () => {
      trunk(c, 56, 214, BARK, { seed: 2, lean: -14, foot: 600 });
      trunk(c, 566, 176, BARK, { seed: 6, lean: 20, foot: 600 });
      hollow(c, 12, 118, 108, 300, [
        [212, "umbrella", 32, "clock", 66, "ball", 100],
        [298, "books", 42, "sock", 88],
        [384, "boot", 34, "teapot", 84],
      ]);
      hollow(c, 500, 150, 92, 270, [
        [232, "kite", 522, "tooth", 564],
        [316, "trumpet", 530, "bear", 570],
        [398, "hat", 530, "key", 572],
      ]);
      for (const [x, y, r, s] of [
        [30, 8, 74, 3],
        [150, -16, 62, 4],
        [560, 0, 84, 5],
        [440, -24, 66, 6],
        [298, -44, 62, 8],
      ])
        clump(c, x, y, r, MOSS, s, { tone: () => -0.12 });
    });
  }
  function glade(c, x, y, seed, up = 0.86) {
    air(c, MOSS, x, y, { reach: 250, up, down: 0.1, seed, stars: 0 });
    for (const [tx, w, t] of [
      [168, 24, 0],
      [226, 15, 1],
      [372, 18, 1],
      [424, 28, 0],
      [334, 11, 2],
    ])
      trunk(
        c,
        tx,
        w,
        t
          ? ["#173420", "#2a5230", "#47713a", "#7c9a4a"]
          : ["#0c1f16", "#183822", "#2f5a30", "#5f8042"],
        { seed: tx, foot: 470, lean: (tx - 300) / 6 },
      );
    wash(c, x, y + 40, 240, 230, "#f4e79a", 0.3);
  }
  function counter(c, night) {
    under(
      night
        ? [[150, 380, 200, 0.5]]
        : [
            [474, 112, 460, 0.75],
            [250, 300, 260, 0.45],
          ],
      night ? 0.3 : 0.05,
      () => {
        solid(c, "M-10 446H610V620H-10Z", BARK, {
          flow: (x, y) => sin(x / 70 + y / 30) * 0.12,
          len: 34,
          gap: 3.4,
          wide: 1.8,
          tone: (x, y) =>
            0.12 - (y - 446) / 300 + sin(y / 5 + sin(x / 60) * 3) * 0.16,
          gain: 0.4,
        });
        solid(c, "M-10 424Q300 412 610 422V448Q300 458 -10 450Z", WOOD, {
          flow: (x) => (x - 300) / 9000,
          len: 40,
          gap: 3,
          wide: 1.6,
          gain: 0.8,
          tone: (x, y) => 0.2 - (y - 420) / 90,
        });
        // Moss that has been there longer than the counter
        for (const [x, w, s] of [
          [-10, 150, 1],
          [420, 84, 2],
          [536, 90, 3],
        ]) {
          const r = rng(s * 91),
            n = round(w / 14);
          let d = `M${x} 438Q${x + w / 2} 426 ${x + w} 440`;
          for (let i = n; i > 0; i--)
            d += `Q${n1(x + (i - 0.2) * 14 * (w / n / 14))} ${n1(462 + r() * 30)} ${n1(x + ((i - 1) * w) / n)} ${n1(449 + r() * 6)}`;
          solid(c, `${d}Z`, MOSS, {
            flow: along(1.5),
            len: 9,
            gap: 2.6,
            mess: 0.7,
          });
          grass(c, x + 4, x + w - 4, () => 440, 0.34, s, {
            inks: MOSS,
            step: 5,
          });
        }
        solid(c, "M150 486Q300 476 452 487L448 556Q300 566 154 555Z", WOOD, {
          flow: (x) => (x - 300) / 5000,
          len: 26,
          tone: () => 0.1,
        });
        line(
          c,
          "M160 495Q300 486 442 496L439 547Q300 556 163 546Z",
          1.5,
          "#1f0f0b",
        );
        for (const [x, y] of [
          [168, 500],
          [435, 501],
          [170, 542],
          [432, 542],
        ])
          solid(c, ring(x, y, 3.2), BRASS, { edge: 1.2, gap: 1.6 });
        c.font = `400 37px ${Card.display}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        for (const [q, color] of [
          [2, "#1a0b07"],
          [0, "#ffd876"],
        ]) {
          c.fillStyle = color;
          c.fillText("Lost Things", 302, 523 + q);
        }
      },
    );
  }
  const tickets = (c) => {
    solid(
      c,
      "M462 398C462 388 516 388 516 398V422C516 432 462 432 462 422Z",
      RED,
      { flow: along(0) },
    );
    solid(c, "M462 398a27 9 0 1 1 54 0a27 9 0 1 1 -54 0Z", PAPER, {
      flow: (x, y) => atan2(y - 398, x - 489) + 1.57,
    });
    line(c, ring(489, 398, 14, 4.5) + ring(489, 398, 6, 2), 1.4, "#8a5a34");
    solid(
      c,
      "M474 424C470 440 482 446 478 462C474 480 488 486 480 504L456 499C464 482 450 476 454 458C458 442 446 438 452 426Z",
      RED,
      { flow: along(1.5) },
    );
    line(c, "M452 446L478 450M454 474L480 478", 1.3, "#ffb77e");
    for (const y of [438, 463, 489]) dot(c, spark(466, y, 5), "#fff8e4");
  };
  const S2 = [322, 322, 520];
  art.stag = {
    2: {
      shape: K.square,
      layers: [
        (c) => glade(c, 268, 170, 5),
        (c) => {
          office(c);
          lanternAt(c, 474, 96, 1.9, 120);
        },
      ],
      far(c, cast, show) {
        K.glow(
          c,
          474,
          122,
          120,
          0.42 + (show.time ? sin(show.time * 2.1) * 0.05 : 0),
        );
      },
      live(c, { hero }, show) {
        actor(c, hero, ...S2, show, "hero", 0.4);
        const t = K.since(show, "antlers"),
          up = K.spring(show.pop, 0.9);
        if (up > 0.02)
          hung(c, ...S2, show, (x, y, long, i) =>
            lostStar(
              c,
              x,
              y,
              long * up,
              (show.time
                ? sin(show.time * 1.7 + i * 1.3) * 0.09
                : (i % 3) * 0.04 - 0.04) + wag(show, "antlers", 0.5, 9 + i),
              14 * up,
              0.2 + (t < 2.4 ? max(0, sin((t - i * 0.12) * 5)) * 0.5 : 0),
            ),
          );
        front(c, show, 0.55, () => {
          stamp(c, "counter", [0, 380, 600, 220], (g) => {
            counter(g);
            tickets(g);
          });
          bell(c, 104, 432, 1.15, wag(show, "bell", 0.16, 26));
        });
        K.fireflies(c, show.time, 4, 200, 400);
      },
      spots: {
        bell: [104, 412, 40],
        antlers: [250, 130, 100],
        hero: [330, 320, 120],
        sock: [88, 275, 26],
      },
      says: {
        bell: ["Next, please."],
        antlers: ["Somebody’s. Not yours."],
        sock: ["One sock. Striped."],
      },
    },
  };
  // A back wall that is all shelves, going up out of the picture
  const ODDS =
    "clock boot umbrella teapot books hat kite ball tooth trumpet spoon bear key spoon glove books ball boot clock umbrella tooth hat bear teapot trumpet kite scissors key books ball umbrella clock boot spoon".split(
      " ",
    );
  function stacks(c) {
    solid(
      c,
      "M-10 -10H610V410H-10Z",
      ["#070608", "#120c0b", "#22160f", "#3b2616"],
      { flow: upright, gain: 0.5, gap: 4, len: 24, wide: 1.7 },
    );
    let n = 0;
    for (const y of [74, 152, 232, 314]) {
      plank(c, -10, y, 620, 10);
      for (let x = 34; x < 600; x += 47)
        if (n++ % 9 !== 4)
          thing(
            c,
            ODDS[n % 10 === 3 ? (n + 7) % 34 : n % 34],
            x + (n % 3) * 4,
            y + 1,
            0.94,
            (n % 4 === 1 ? 0.1 : 0) * (n % 8 ? 1 : -1),
          );
    }
    for (const [x, w] of [
      [2, 34],
      [206, 24],
      [398, 24],
      [598, 34],
    ])
      trunk(c, x, w, BARK, { seed: x + 3, foot: 404, flare: 0.3 });
    plank(c, -10, 396, 620, 12);
  }
  // Two circles and back again
  const WANDER = range(44, (i, t) => {
    const a = t * TAU * 2.15 - 0.5,
      r = 1 - t * 0.5;
    return [452 + cos(a) * 132 * r, 534 + sin(a) * 38 * r, a + PI / 2];
  });
  const DRAWER = "M150 520L232 503L234 547L152 567Z";
  function slant(c) {
    under(
      [
        [474, 180, 420, 0.7],
        [190, 250, 260, 0.5],
      ],
      0.06,
      () => {
        solid(c, "M-10 512L318 440V560L-10 650Z", BARK, {
          flow: along(-0.22),
          len: 30,
          gap: 3.2,
          wide: 1.7,
          gain: 0.5,
          tone: (x, y) => 0.1 + sin((y + x * 0.22) / 5) * 0.16,
        });
        solid(c, "M318 440L346 424V540L318 560Z", BARK, {
          flow: upright,
          tone: () => 0.12,
        });
        solid(
          c,
          "M-10 462L300 408L354 422L322 450L-10 524V500L-10 462Z",
          WOOD,
          {
            flow: along(-0.2),
            len: 38,
            gap: 3,
            wide: 1.5,
            gain: 0.7,
            tone: (x, y) => 0.2 - max(0, y - 498 + x * 0.21) / 40,
          },
        );
        line(c, "M-10 503L320 431L352 419", 1.6, "#1f0f0b");
        solid(c, DRAWER, WOOD, { flow: along(-0.2), tone: () => 0.12 });
        solid(c, "M34 545L116 527L118 573L36 593Z", WOOD, {
          flow: along(-0.2),
          tone: () => 0.06,
        });
        solid(c, "M250 499L306 487L308 530L252 543Z", WOOD, {
          flow: along(-0.2),
          tone: () => 0.12,
        });
        for (const [x, y] of [
          [192, 534],
          [76, 560],
          [279, 514],
        ])
          solid(c, ring(x, y, 5), BRASS, { edge: 1.5, gap: 1.6 });
        solid(c, "M-10 474L60 462L56 484L-10 498Z", MOSS, {
          flow: along(0.9),
          len: 8,
          mess: 1,
        });
      },
    );
  }
  const S3 = [176, 286, 372];
  Object.assign(art.stag, {
    3: {
      shape: K.square,
      layers: [
        (c) => {
          dot(c, "M0 400H600V600H0Z", "#0b0908");
          under(
            [
              [474, 170, 250, 0.95],
              [190, 200, 200, 0.25],
            ],
            0.2,
            () => stacks(c),
          );
          lanternAt(c, 474, 128, 1.9, 160);
        },
        (c) => {
          under([[474, 500, 250, 1.1]], 0.1, () => {
            solid(c, "M-10 404H610V620H-10Z", BARK, {
              flow: (x, y) => atan2(y - 250, (x - 420) * 1.6),
              gap: 3.6,
              len: 34,
              wide: 1.9,
              gain: 0.3,
              tone: (x, y) =>
                0.12 + (sin(((x - 420) / (y - 250)) * 21) > 0.93 ? -0.3 : 0),
            });
            solid(
              c,
              "M340 500C324 470 380 456 470 456C560 456 606 474 596 506C586 544 540 566 466 566C384 566 350 536 340 500Z",
              RED,
              {
                flow: (x, y) => atan2((y - 510) * 2.4, x - 468) + 1.57,
                tone: (x, y) =>
                  abs(hypot((x - 468) / 128, (y - 511) / 55) - 0.82) < 0.05
                    ? 0.42
                    : 0,
                gain: 0.4,
              },
            );
          });
          wash(c, 468, 500, 150, 70, "#ffd77a", 0.3);
          // The umbrella stand, and what is behind it
          c.save();
          c.beginPath();
          c.rect(320, 280, 84, 100);
          c.clip();
          fox(c, 388, 474, 0.66, true);
          c.restore();
          thing(c, "umbrella", 338, 398, 0.95, -0.22);
          thing(c, "umbrella", 372, 398, 1.05, 0.16);
          under([[474, 420, 260, 1]], 0.05, () => {
            solid(c, "M318 372H404L394 470Q361 480 328 470Z", BLUE, {
              flow: along(1.5),
              gap: 2.4,
            });
            solid(c, "M313 368Q361 380 409 368V382Q361 394 313 382Z", BRASS, {
              flow: along(0.05),
            });
          });
        },
      ],
      far(c, cast, show) {
        // Where the friend has been looking
        const b = new Path2D();
        WANDER.forEach(([x, y, a], i) => {
          if (show.pop < 0.9 + i * 0.03) return;
          const q = i % 2 ? 1 : -1;
          b.addPath(
            new Path2D("M-6 0C-6 -4 4 -4.500 6 0C4 4.500 -6 4 -6 0Z"),
            new DOMMatrix()
              .translate(x + sin(a) * q * 4, y - cos(a) * q * 2.4)
              .scale(1, 0.62)
              .rotate((a * 180) / PI),
          );
        });
        c.fillStyle = "#1a0909cc";
        c.fill(b);
        thing(c, "sock", 566, 556, 0.72, 0.5);
      },
      live(c, { hero, pal }, show) {
        const rattle = K.since(show, "shelves");
        if (rattle < 1.2)
          at(
            c,
            552,
            151 - abs(sin(rattle * 22)) * 7 * (1.2 - rattle),
            sin(rattle * 34) * 0.14 * (1.2 - rattle),
            1.05,
            () => THINGS.kite(c),
          );
        actor(c, hero, ...S3, show, "hero", 0.4, { flip: true });
        const up = K.spring(show.pop, 0.8);
        if (up > 0.02)
          hung(
            c,
            ...S3,
            show,
            (x, y, long, i) => {
              // It tries them one at a time.
              const turn = show.time
                ? (((show.time * 0.9 - i) % 8) + 8) % 8
                : 9;
              lostStar(
                c,
                x,
                y,
                long * 0.62 * up,
                (show.time ? sin(show.time * 1.5 + i * 1.7) * 0.08 : 0) +
                  wag(show, "hero", 0.4, 10),
                10 * up,
                0.12 + (turn < 1 ? sin(turn * PI) * 0.8 : 0),
              );
            },
            -1,
          );
        K.glow(
          c,
          474,
          154,
          120,
          0.4 + (show.time ? sin(show.time * 2.1) * 0.05 : 0),
        );
        front(c, show, 0.5, () => {
          stamp(c, "slant", [0, 400, 360, 200], slant);
          const t = K.since(show, "drawer"),
            out = t < 2.6 ? ease(t * 4) * ease((2.6 - t) * 3) * 26 : 0;
          if (out)
            at(c, out * 0.5, out, 0, 1, () => {
              dot(
                c,
                `M150 ${520 - out}L232 ${503 - out}L232 503L150 520Z`,
                "#070608",
              );
              stamp(c, "drawer", [140, 495, 100, 80], (g) => {
                solid(g, DRAWER, WOOD, { flow: along(-0.2), tone: () => 0.2 });
                solid(g, ring(192, 534, 5), BRASS, { edge: 1.5, gap: 1.6 });
              });
            });
          bell(c, 62, 474, 0.86, wag(show, "bell", 0.16, 26));
        });
        K.stand(c, pal, K.at(470, 516, 236), show, "pal", 0.85);
      },
      spots: {
        bell: [62, 456, 28],
        drawer: [192, 534, 40],
        hero: [190, 280, 130],
        pal: [470, 420, 110],
        shelves: [552, 120, 50],
        sock: [570, 545, 22],
      },
      says: {
        bell: ["I’m already here."],
        drawer: ["Not in here."],
        shelves: ["Mind the kite."],
        sock: ["Another one. Hm."],
      },
    },
    4: {
      shape: K.arch,
      layers: [
        (c) => {
          // Beyond the wood, all at once, a valley
          air(
            c,
            ["#0b1d2a", "#17394a", "#2f6470", "#7f9f78", "#e2b964", "#ffe9a8"],
            448,
            300,
            { reach: 270, up: 0.92, down: 0.14, seed: 8, stars: 30 },
          );
          land(
            c,
            (x) => 316 - 26 * sin(x / 74 + 1) - 14 * sin(x / 29),
            ["#143445", "#1f5060", "#3b7674", "#8fae7a"],
            { lift: 0.6, turf: 0, deep: 130, seed: 4 },
          );
          land(
            c,
            (x) => 358 - 24 * sin((x - 330) / 80),
            ["#0d2a31", "#174546", "#2f6b56", "#86a55c", "#e6dc92"],
            { lift: 0.62, turf: 0, deep: 120, seed: 5 },
          );
          const lane =
            "M404 474C420 446 520 440 506 414C496 396 440 396 456 372L466 370C462 392 520 392 530 412C544 446 470 452 474 480Z";
          solid(c, lane, ["#6b5a36", "#b9965a", "#f0cf86", "#fff3cc"], {
            flow: along(0.1),
            gap: 2.2,
          });
          under([[462, 348, 90, 1]], 0, () => {
            solid(
              c,
              "M432 366V326H490V366Z",
              ["#4a3b35", "#9a7c5a", "#e2c48a", "#fff0c4"],
              { flow: along(0), gap: 2.2 },
            );
            solid(
              c,
              "M424 330Q438 316 440 296Q461 290 482 296Q484 316 498 330Q461 324 424 330Z",
              RED,
              { flow: upright, gap: 2.2 },
            );
            solid(c, "M474 300V280H484V304Z", RED, {
              flow: along(0),
              gap: 1.8,
            });
          });
          for (const [x, y, s] of [
            [520, 398, 0.8],
            [448, 408, 0.72],
            [402, 446, 1],
          ]) {
            line(c, `M${x} ${y}v${-30 * s}`, 2.6);
            Scene.kit.lantern(c, x, y - 48 * s, 0.7 * s);
          }
          for (const [x, y, r] of [
            [404, 352, 15],
            [510, 346, 18],
            [540, 362, 22],
            [380, 372, 18],
          ])
            clump(c, x, y, r, ["#0c2420", "#1b4a3a", "#3f7a50", "#a9b865"], x);
        },
        (c) => {
          under([[455, 390, 330, 0.95]], 0.13, () => {
            for (const [x, w, l, s] of [
              [96, 44, -10, 3],
              [262, 40, 14, 5],
              [336, 30, 22, 7],
            ])
              trunk(c, x, w, SHADE, { lean: l, seed: s, foot: 492 });
            land(c, (x) => 474 + 8 * sin(x / 60), SHADE, {
              lift: 0.4,
              deep: 150,
              seed: 6,
            });
            solid(
              c,
              "M356 478C346 512 250 540 236 620H452C430 570 500 520 474 478Z",
              ["#1a1a12", "#3f3a22", "#847038", "#e0bd6a"],
              {
                flow: along(0.1),
                len: 20,
                edge: 0,
                tone: (x, y) => 0.1 - (y - 480) / 200,
              },
            );
          });
        },
        (c) => {
          under([[440, 420, 300, 0.85]], 0.2, () => {
            trunk(c, 28, 92, SHADE, { lean: -10, seed: 11, foot: 580 });
            trunk(c, 588, 92, SHADE, { lean: 10, seed: 12, foot: 580 });
            solid(
              c,
              "M40 214C90 206 130 214 158 190L160 196C140 224 100 222 40 232Z",
              SHADE,
              { flow: along(-0.1), gap: 2.2 },
            );
            for (const [x, y, r, s] of [
              [40, 130, 74, 2],
              [150, 96, 70, 3],
              [262, 58, 66, 4],
              [350, 62, 48, 5],
              [560, 148, 58, 6],
            ])
              clump(c, x, y, r, SHADE, s, { fat: 1.35 });
          });
          thing(c, "sock", 116, 262, 0.8, 0.06);
          line(c, "M110 226h13", 4, "#c98f45");
        },
      ],
      sky(c, cast, show) {
        // Somebody at home has been watching for them.
        const lit = show.still ? 1 : ease((show.pop - 2.4) / 0.9),
          hail = K.since(show, "window");
        c.save();
        for (const [x, y, w, h] of [
          [440, 336, 13, 15],
          [474, 336, 11, 14],
        ]) {
          dot(c, `M${x - 2} ${y - 2}h${w + 4}v${h + 4}h${-w - 4}Z`, INK);
          c.globalAlpha = 1;
          dot(c, `M${x} ${y}h${w}v${h}h${-w}Z`, "#17303c");
          c.globalAlpha = lit;
          dot(c, `M${x} ${y}h${w}v${h}h${-w}Z`, "#ffd876");
          c.globalAlpha = 1;
          line(c, `M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, 1.2);
        }
        dot(c, "M457 366V350a6.500 6.500 0 0 1 13 0V366Z", INK);
        dot(c, "M459 366V351a4.500 4.500 0 0 1 9 0V366Z", "#ffcf6a");
        c.restore();
        K.glow(
          c,
          463,
          350,
          84 + (hail < 1.5 ? sin((hail / 1.5) * PI) * 50 : 0),
          0.35 + lit * 0.45,
        );
      },
      live(c, { hero, pal }, show) {
        actor(c, hero, 186, 432, 236, show, "hero", 0.7, { flip: true });
        const up = K.spring(show.pop, 1.1),
          own = [0, "", "glove", 0, "scissors", 0, "spoon"];
        if (up > 0.02)
          hung(
            c,
            186,
            432,
            236,
            show,
            (x, y, long, i) => {
              if (own[i] === "") return;
              if (own[i])
                at(
                  c,
                  x,
                  y,
                  PI +
                    (show.time ? sin(show.time * 1.8 + i) * 0.1 : 0) +
                    wag(show, "hero"),
                  up * 0.62,
                  () => stamp(c, own[i], [-26, -66, 52, 70], THINGS[own[i]]),
                );
              else
                lostStar(
                  c,
                  x,
                  y,
                  long * 0.5,
                  (show.time ? sin(show.time * 1.6 + i * 1.4) * 0.09 : 0) +
                    wag(show, "hero"),
                  8 * up,
                  0.2,
                );
            },
            -1,
          );
        const glows = 0.32;
        K.glow(
          c,
          440,
          420,
          130,
          glows * (show.still ? 1 : ease((show.pop - 1) / 1.5)),
        );
        K.stand(c, pal, K.at(432, 500, 158), show, "pal", 1);
        // Everything that was under the ferns
        const FERNS = [
          ["fernA", 66, 566, "spoon"],
          ["fernB", 300, 586, "key"],
          ["fernC", 520, 572, "ball"],
        ];
        front(c, show, 0.6, () => {
          for (const [what, x, y, lost] of FERNS) {
            const t = K.since(show, what),
              open = t < 2.6 ? ease(t * 4) * ease((2.6 - t) * 2.5) : 0;
            if (open) thing(c, lost, x, y + 6, 0.8 * open);
            for (const s of [-1, 1])
              at(
                c,
                x + s * 5,
                y + 16,
                s * open * 0.75 +
                  (show.time ? sin(show.time * 1.1 + x + s) * 0.02 : 0),
                1,
                () =>
                  stamp(c, `fern ${s}`, [-90, -100, 180, 110], (g) => {
                    fern(g, 0, 4, 84, s * 0.95, SHADE, 3 + s);
                    fern(g, 0, 4, 92, s * 0.35, SHADE, 6 + s);
                  }),
              );
          }
        });
        K.fireflies(c, show.time, 5, 330, 540);
      },
      spots: {
        hero: [186, 440, 90],
        pal: [432, 440, 70],
        window: [463, 340, 44],
        fernA: [66, 545, 46],
        fernB: [300, 560, 46],
        fernC: [520, 550, 46],
        sock: [118, 246, 24],
      },
      says: {
        window: ["Supper!"],
        fernA: ["One spoon."],
        fernB: ["A key. To what?"],
        fernC: ["One marble. Large."],
        sock: ["How did it get up there?"],
      },
    },
  });
  const night5 = (c, inks, x, y, seed, up = 0.34, reach = 230) => {
    air(c, inks, x, y, { reach, up, down: 0.1, seed, stars: 0 });
    const r = rng(seed * 9);
    for (let i = 0; i < 46; i++) {
      const px = r() * 600,
        py = r() * 400;
      if (px < 262 && py > 70 && py < 260) continue;
      dot(c, spark(px, py, 1.4 + r() ** 3 * 4), "#fff1c499");
    }
  };
  const pines = (c, y, inks, seed, s) => {
    const r = rng(seed * 5);
    for (let x = -10; x < 620; x += (26 + r() * 30) * s) {
      const h = (46 + r() * 50) * s,
        w = h * 0.24,
        half = (q) =>
          range(8, (i) => [
            x + q * w * (i % 2 ? 0.5 : 1) * ((i >> 1) + 1) * 0.3,
            y - h + h * ((i >> 1) + 1) * 0.26 - (i % 2 ? 3 : 0),
          ]);
      solid(c, poly([[x, y - h], ...half(1), ...half(-1).reverse()]), inks, {
        flow: (px) => PI / 2 - (px - x) / w,
        len: 9,
        gap: 2.6,
        edge: 1.4,
      });
    }
  };
  const mole = (c, x, y, s) =>
    at(c, x, y, 0, s, () => {
      const FUR = ["#0d0b12", "#29222f", "#4d4454", "#8d8390"],
        P = ["#7a3b3a", "#d98a80", "#ffc9b6"];
      solid(c, "M-17 2C-21 -26 -11 -44 1 -44C14 -44 20 -24 17 2Z", FUR, {
        gap: 2,
        len: 7,
      });
      solid(c, "M4 -34Q16 -38 20 -30Q14 -24 4 -26Z", P, {
        gap: 1.8,
        len: 5,
        edge: 1.4,
      });
      solid(c, "M4 -14Q14 -22 19 -15Q16 -8 5 -8Z", P, {
        gap: 1.8,
        len: 5,
        edge: 1.4,
      });
      dot(c, ring(4, -36, 1.8), "#fff1c4");
    });
  const hedgehog = (c, x, y, s) =>
    at(c, x, y, 0, s, () => {
      solid(
        c,
        "M-24 2C-28 -22 -10 -34 4 -30C16 -28 30 -10 34 -4C32 0 26 2 20 2Z",
        ["#5a3a26", "#a87c50", "#e0bd8a", "#fff0c9"],
        { gap: 2, len: 7 },
      );
      const b = new Bins(),
        r = rng(5);
      for (let i = 0; i < 90; i++) {
        const a = r() * 2.6 + 2.2,
          q = 0.4 + r() * 0.6;
        cut(
          b.get(["#1a100c", "#4b3020", "#c79a62"][i % 3]),
          -4 + cos(a) * 20 * q,
          -8 + sin(a) * 20 * q,
          a - 0.2,
          12,
          1.3,
          0,
        );
      }
      b.flush(c);
      dot(c, `${ring(18, -13, 2)}${ring(33, -4, 2.4)}`, INK);
    });
  Object.assign(art.stag, {
    5: {
      shape: K.square,
      layers: [
        (c) => {
          night5(c, MOSS, 330, 500, 14, 0.74);
          pines(c, 500, ["#0d2419", "#1b4029", "#3a6636", "#7d9350"], 4, 1);
          pines(c, 522, ["#081610", "#102a1c", "#214727", "#4c6e36"], 9, 1.35);
        },
        (c) => {
          under([[380, 220, 330, 0.36]], 0.12, () => {
            // Looking up, all the trees lean in.
            for (const [x0, w0, x1, y1, w1, s] of [
              [20, 96, 74, 268, 34, 1],
              [590, 100, 536, 150, 34, 2],
            ]) {
              const p = range(12, (i, t) => [
                x0 + (x1 - x0) * t + sin(t * 5 + s) * 5,
                610 + (y1 - 610) * t,
                w0 + (w1 - w0) * t,
              ]);
              solid(
                c,
                poly([
                  ...p.map(([x, y, w]) => [x - w / 2, y]),
                  ...p.map(([x, y, w]) => [x + w / 2, y]).reverse(),
                ]),
                SHADE,
                {
                  flow: (x, y) => PI / 2 + sin(y / 40 + x / 15) * 0.14,
                  len: 26,
                  gap: 3,
                  wide: 1.4,
                },
              );
            }
            for (const [x, y, r, s] of [
              [8, 330, 62, 1],
              [70, 292, 46, 2],
              [-6, 244, 46, 3],
              [14, 40, 66, 4],
              [96, 6, 50, 5],
              [588, 40, 60, 6],
              [596, 150, 52, 7],
              [560, 392, 44, 8],
              [604, 330, 58, 9],
              [250, -26, 50, 10],
              [500, -30, 56, 11],
            ])
              clump(c, x, y, r, SHADE, s, {
                light: [x < 300 ? 0.7 : -0.7, 0.1, 0.5],
              });
          });
        },
        (c) => {
          under([[330, 470, 330, 0.5]], 0.08, () =>
            land(
              c,
              (x) => 508 + 16 * ((x - 300) / 300) ** 2 + 3 * sin(x / 30),
              MOSS,
              { lift: 0.44, deep: 130, seed: 9, turf: 0.6 },
            ),
          );
          // Next, please.
          mole(c, 44, 552, 0.92);
          at(c, 84, 568, 0, 0.88, () => mole(c, 0, 0, 1));
          hedgehog(c, 126, 578, 0.9);
          fox(c, 176, 545, 0.66);
        },
      ],
      sky(c, cast, show) {
        heavens(c, cast, show, [385, 188, 326], [138, 168, 196]);
        K.meteor(c, show);
      },
      live(c, { hero, pal, name }, show) {
        // The last star goes up on a string.
        const p = show.still ? 1 : show.progress,
          { stars } = Creatures.trace(name, hero.id),
          s = stars.at(-1),
          to = [
            385 + ((s.x - 200) * 326) / 400,
            188 + ((s.y - 200) * 326) / 400,
          ],
          from = [322, 440],
          k = ease(p),
          sag = (1 - k) * 34 + (show.time ? sin(show.time * 1.2) * 4 : 0) + 8;
        if (show.pop > 0.8) {
          line(
            c,
            `M${from}Q${(from[0] + to[0]) / 2 + sag} ${(from[1] + to[1]) / 2 + sag} ${to}`,
            1.5,
            "#f3dfaecc",
          );
          if (k < 0.985) {
            const u = k,
              cx = (from[0] + to[0]) / 2 + sag,
              cy = (from[1] + to[1]) / 2 + sag;
            lostStar(
              c,
              (1 - u) ** 2 * from[0] + 2 * u * (1 - u) * cx + u * u * to[0],
              (1 - u) ** 2 * from[1] + 2 * u * (1 - u) * cy + u * u * to[1],
              2,
              sin(show.time * 3) * 0.15,
              15,
              0.6,
            );
          }
        }
        actor(c, hero, 338, 478, 164, show, "hero", 0.7, {
          flip: true,
          bare: true,
        });
        K.stand(c, pal, K.at(484, 556, 140), show, "pal", 0.95);
        const t = K.since(show, "fox");
        if (t < 1.8) {
          c.save();
          c.globalCompositeOperation = "lighter";
          for (let i = 0; i < 3; i++)
            dot(
              c,
              spark(
                168 + i * 17,
                452 + (i % 2) * 9,
                15 * max(0, sin((t - i * 0.18) * 3)),
              ),
              "#cfeccd",
            );
          c.restore();
        }
        K.fireflies(c, show.time, 5, 420, 560);
      },
      stars: [385, 188, 326],
      spots: {
        fox: [180, 460, 74],
        hero: [338, 480, 58],
        pal: [484, 500, 60],
        queue: [70, 560, 44],
      },
      says: {
        fox: ["It’s green. Stripes.", "I can feel it. It’s close."],
        queue: ["Is this the queue?"],
      },
    },
  });

  /* ==================== BEETLE: moonlight, as a job of work ==================== */
  const INKY = [
      "#050e18",
      "#0a1d2d",
      "#143747",
      "#2f6570",
      "#7fa9a0",
      "#e9ebc6",
    ],
    HILL = ["#050d12", "#0b1f24", "#14403c", "#2f7560", "#8db78a", "#e7eebc"],
    BREAD = ["#7a4418", "#c98a3e", "#f1cd86", "#fff3d2"];
  // Everything in this tale is seen from the hill: the valley, by night or by moonlight
  const ROAD = (t) => [
    560 * t - 10 + sin(t * 7) * 26,
    414 - 104 * t + sin(t * 9 + 1) * 13,
  ];
  const ribbon = (f, w, a = 0, b = 1) => {
    const p = range(40, (i, t) => {
      const u = a + (b - a) * t,
        [x, y] = f(u),
        [p, q] = f(u + 0.01),
        g = atan2(q - y, p - x) + PI / 2;
      return [x, y, cos(g) * w(u), sin(g) * w(u)];
    });
    return poly([
      ...p.map(([x, y, i, j]) => [x + i, y + j]),
      ...p.map(([x, y, i, j]) => [x - i, y - j]).reverse(),
    ]);
  };
  const RIVER = (t) => [
    304 + cos(t * 6.5) * 130 * (1 - t * 0.55),
    250 + 262 * t,
  ];
  function cottage(c, x, y, s, wall, roof, flip = 1) {
    at(c, x, y, 0, [s * flip, s], () => {
      solid(c, "M-14 0V-18H14V0Z", wall, {
        flow: along(0),
        gap: 1.7,
        len: 6,
        wide: 0.8,
        edge: 1.3,
      });
      solid(
        c,
        "M-19 -16Q-10 -24 -8 -33Q2 -35 11 -32Q12 -24 19 -16Q0 -19 -19 -16Z",
        roof,
        { flow: upright, gap: 1.7, len: 5, wide: 0.8, edge: 1.3 },
      );
      solid(c, "M5 -31V-41H9V-31Z", roof, { gap: 1.5, len: 4, edge: 1.1 });
      dot(c, "M-9 -13h5v6h-5ZM3 0v-9a3 3 0 0 1 6 0v9Z", INK);
    });
  }
  function valley(c, lit) {
    const far = lit
        ? ["#23475a", "#4d7f8b", "#9cc4bd", "#eef3da"]
        : ["#0a1b2a", "#102b3b", "#1b4352", "#2f6069"],
      mid = lit
        ? ["#1d4a4c", "#4a8a7c", "#a3cfae", "#f6f7da"]
        : ["#081820", "#0e272c", "#173f3f", "#2b5b52"],
      near = lit
        ? ["#183f3e", "#3b7a68", "#8fc29c", "#f0f5cf"]
        : ["#06131a", "#0b2024", "#133632", "#234e44"],
      water = lit
        ? ["#1f5f94", "#3f8fbe", "#82c0dc", "#f4fcff"]
        : ["#081521", "#0f2838", "#173c4c", "#265560"],
      way = lit
        ? ["#8b9a90", "#d8dcc4", "#fffbe6", "#ffffff"]
        : ["#0c1d22", "#16302f", "#22443d", "#30574b"],
      wall = lit
        ? ["#7f979c", "#cfdcd2", "#ffffff", "#ffffff"]
        : ["#0b1c26", "#13303a", "#1e4650", "#2c5a60"],
      roof = lit
        ? ["#3b2a3f", "#8f5a5e", "#d99a86", "#ffe0c2"]
        : ["#0a1420", "#101f2c", "#1a303b", "#274450"],
      o = { turf: 0, deep: 190, lift: lit ? 0.7 : 0.6 };
    land(c, (x) => 236 - 40 * sin(x / 88 + 0.6) - 15 * sin(x / 33), far, {
      ...o,
      seed: 2,
    });
    land(c, (x) => 268 - 20 * sin(x / 70 + 2.4), mid, { ...o, seed: 3 });
    land(c, (x) => 330 - 12 * sin(x / 60 + 4), near, {
      ...o,
      seed: 4,
      tone: (x, y) =>
        sin((x + y * 1.4) / 9) > 0.2 && x > 330 && y < 400 ? 0.12 : 0,
    });
    solid(
      c,
      ribbon(RIVER, (t) => 1.5 + 34 * t * t),
      water,
      {
        flow: (x) => sin(x / 7) * 0.3,
        len: 16,
        gap: 3,
        gain: 0.3,
        tone: (x, y) =>
          0.08 + (sin(y / 2.6 + sin(x / 11) * 1.6) > 0.72 ? 0.5 : 0),
      },
    );
    solid(
      c,
      ribbon(ROAD, (t) => 10 - 6 * t, -0.05, 1.08),
      way,
      { flow: along(-0.2), gap: 2.2, tone: () => 0.25 },
    );
    // A bridge, where one crosses the other
    const over = range(200, (i, t) => t).reduce(
      (a, t) =>
        hypot(
          ...[0, 1].map((k) => ROAD(t)[k] - RIVER((ROAD(t)[1] - 250) / 262)[k]),
        ) < 12
          ? t
          : a,
      0.4,
    );
    const on = (t, d) => [
      ROAD(t)[0],
      ROAD(t)[1] - 7 * sin(clamp((t - over + 0.075) / 0.15) * PI) + d,
    ];
    solid(
      c,
      ribbon(
        (t) => on(t, -10),
        () => 3,
        over - 0.08,
        over + 0.08,
      ),
      wall,
      { flow: along(-0.2), gap: 1.7, len: 5 },
    );
    solid(
      c,
      ribbon(
        (t) => on(t, 0),
        () => 8,
        over - 0.08,
        over + 0.08,
      ),
      way,
      { flow: along(-0.2), gap: 1.9, len: 6, tone: () => 0.2 },
    );
    solid(
      c,
      poly([
        ...range(14, (i, t) => on(over - 0.08 + 0.16 * t, 5)),
        ...range(14, (i, t) => [
          ROAD(over + 0.08 - 0.16 * t)[0],
          ROAD(over + 0.08 - 0.16 * t)[1] + 22,
        ]),
      ]),
      wall,
      { flow: along(-0.1), gap: 1.7, len: 5, light: [-0.3, 0.2, 0.7] },
    );
    const [bx, by] = on(over, 29);
    solid(
      c,
      `M${n1(bx - 17)} ${n1(by)}C${n1(bx - 15)} ${n1(by - 20)} ${n1(bx + 13)} ${n1(by - 22)} ${n1(bx + 16)} ${n1(by - 3)}Z`,
      ["#081a2c", "#0f3452", "#1f5f94", "#3f8fbe"],
      { flow: along(0), gap: 1.8, len: 6 },
    );
    for (const [x, y, s, f] of [
      [420, 324, 1.05, 1],
      [458, 316, 0.9, -1],
      [492, 324, 1.15, 1],
      [535, 302, 0.8, -1],
      [118, 378, 1.1, -1],
      [386, 306, 0.72, 1],
    ])
      cottage(c, x, y, s, wall, roof, f);
    for (const [x, y, r] of [
      [60, 340, 20],
      [92, 326, 15],
      [334, 352, 18],
      [362, 362, 13],
      [552, 352, 24],
      [300, 296, 12],
      [182, 318, 13],
      [520, 372, 17],
    ])
      clump(c, x, y, r, near, x, { light: [-0.7, -0.5, 0.4] });
  }
  const ant = (c, x, y, s, a = 0, crumb = 1, sleepy) =>
    at(c, x, y, a, s, () =>
      stamp(c, `ant ${crumb} ${sleepy || ""}`, [-24, -26, 54, 34], (g) => {
        line(g, "M-4 -5L-9 3M0 -5V3M4 -5L10 3M-6 -5L-14 2", 1.7);
        if (!sleepy) line(g, "M9 -10Q13 -16 17 -15M8 -11Q9 -18 13 -19", 1.4);
        const B = ["#2b0d0c", "#7a2a1c", "#cf6236", "#ffc490"],
          o = { gap: 1.5, len: 4, wide: 0.8, edge: 1.5 };
        solid(g, "M-15 -7C-15 -13 -4 -13 -4 -7C-4 -2 -15 -2 -15 -7Z", B, o);
        solid(g, ring(0, -7, 3.6, 3.2), B, o);
        solid(g, ring(8, -8, 4.6, 4.2), B, o);
        if (sleepy) line(g, "M7 -8q2 2 4 0", 1.2);
        else dot(g, ring(9.6, -9, 1.3), "#fff8e4");
        if (crumb)
          solid(
            g,
            crumb > 1
              ? "M15 2L14 -8L22 -12L29 -5L27 3Z"
              : "M10 1C9 -8 14 -13 19 -12C26 -11 26 -3 24 1Z",
            BREAD,
            o,
          );
      }),
    );
  // A sandwich as big as somebody's head, cut across. The lid comes off.
  const CRUMB = ["#b07a3c", "#ecc98a", "#fdeec6", "#fffaea"];
  const loaf = (c) => {
    solid(c, "M-86 -2Q0 8 88 -4L86 -26Q0 -14 -84 -24Z", CRUMB, {
      gap: 2.2,
      len: 5,
      mess: 2,
    });
    solid(
      c,
      "M-90 -20C-84 -36 -72 -24 -60 -34C-46 -24 -34 -38 -20 -28C-8 -38 6 -24 20 -34C32 -24 46 -38 58 -28C70 -38 86 -32 92 -22Q74 -8 56 -18Q38 -6 18 -16Q0 -6 -20 -16Q-38 -4 -56 -14Q-74 -6 -90 -20Z",
      ["#0f3a1c", "#2c7a34", "#7dbb4c", "#e2f0a0"],
      { gap: 2, len: 9, mess: 0.8 },
    );
    for (const x of [-54, 0, 52])
      solid(
        c,
        `M${x - 28} -34C${x - 28} -43 ${x + 28} -43 ${x + 28} -34C${x + 28} -27 ${x - 28} -27 ${x - 28} -34Z`,
        RED,
        { flow: along(0), gap: 2 },
      );
    solid(
      c,
      "M-84 -46L84 -48L90 -40L50 -37L43 -20L32 -37L-32 -36L-44 -21L-52 -36L-90 -38Z",
      ["#a35f10", "#e9a52c", "#ffd95e", "#fff6bd"],
      { flow: along(0), gap: 2.2 },
    );
  };
  const lid = (c) => {
    solid(
      c,
      "M-86 -46Q0 -38 88 -48L86 -70L22 -122Q12 -128 4 -121L-88 -66Z",
      BREAD,
      { flow: along(0.6), base: 0.1, gain: 0.5 },
    );
    solid(c, "M-78 -68L6 -116Q12 -120 18 -116L78 -71Q0 -60 -78 -68Z", CRUMB, {
      gap: 2.4,
      len: 6,
      mess: 2,
      tone: () => 0.1,
    });
    solid(c, "M-86 -46Q0 -38 88 -48L86 -70Q0 -58 -88 -66Z", CRUMB, {
      gap: 2.2,
      len: 5,
      mess: 2,
      tone: () => -0.12,
    });
  };
  const cloth = (c, d, box4) => {
    solid(c, d, PAPER, { gap: 2.4, flow: along(0), tone: () => 0.15 });
    c.save();
    c.clip(new Path2D(d));
    const [a, b, e, f] = box4,
      p = (u, v) => [
        (a[0] + (b[0] - a[0]) * u) * (1 - v) + (f[0] + (e[0] - f[0]) * u) * v,
        (a[1] + (b[1] - a[1]) * u) * (1 - v) + (f[1] + (e[1] - f[1]) * u) * v,
      ];
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++)
        dot(
          c,
          poly([
            p(i / 7, j / 4),
            p((i + 1) / 7, j / 4),
            p((i + 1) / 7, (j + 1) / 4),
            p(i / 7, (j + 1) / 4),
          ]),
          (i + j) % 2 ? "#a3222299" : i % 2 ? "#c9402855" : "#0000",
        );
    c.restore();
    line(c, d, 2);
  };
  const beam = (show, s = 1) =>
    show.time ? 1 + sin(show.time * 1.1) * 0.12 * s : 1;
  const shadow = (c, d, a = "#02080d99") => dot(c, d, a);
  const crest2 = (x) => 486 - x * 0.07 + 26 * ((x - 280) / 300) ** 2;
  art.beetle = {
    2: {
      shape: K.square,
      layers: [
        (c) => {
          air(c, INKY, 224, 150, { reach: 250, up: 0.9, seed: 21, stars: 30 });
          land(
            c,
            (x) => 388 - 42 * sin(x / 92 + 0.4) - 12 * sin(x / 31),
            ["#0b2030", "#173c4d", "#336976", "#8fb6ab"],
            { turf: 0, lift: 0.55, deep: 150, seed: 2 },
          );
          land(
            c,
            (x) => 432 + 20 * sin(x / 76 + 1),
            ["#081a24", "#103038", "#23554f", "#6b9a80"],
            { turf: 0, lift: 0.5, deep: 130, seed: 6 },
          );
        },
        (c) => {
          under(
            [
              [225, 470, 300, 0.62],
              [462, 452, 170, 0.5],
            ],
            0.02,
            () =>
              land(c, crest2, HILL, {
                lift: 0.4,
                deep: 150,
                seed: 7,
                turf: 0.95,
              }),
          );
          shadow(
            c,
            "M236 486C330 480 480 540 610 590L560 620C420 590 300 540 180 504Z",
            "#02080d88",
          );
          const d = "M352 486L560 470L596 542L330 560Z";
          shadow(c, "M330 566L604 548L610 566L340 584Z");
          cloth(c, d, [
            [352, 486],
            [560, 470],
            [596, 542],
            [330, 560],
          ]);
          shadow(
            c,
            "M392 522C440 512 540 512 590 540L540 556C470 556 420 548 392 522Z",
            "#3b0d1088",
          );
        },
      ],
      sky(c, cast, show) {
        const t = K.since(show, "moon"),
          b = beam(show) + (t < 1.4 ? sin((t / 1.4) * PI) * 0.5 : 0);
        K.glow(c, 224, 146, 210 * b, 0.42);
        c.save();
        c.strokeStyle = "#f6efc6";
        for (let i = 0; i < 3; i++) {
          c.globalAlpha = 0.34 - i * 0.1;
          c.lineWidth = 2.4 - i * 0.6;
          c.beginPath();
          c.arc(224, 146, (62 + i * 30) * b, 0, 7);
          c.setLineDash([3 + i * 5, 7 + i * 3]);
          c.stroke();
        }
        c.restore();
      },
      live(c, { hero }, show) {
        actor(c, hero, 224, 304, 412, show, "hero", 0.35);
        const up = K.spring(show.pop, 0.75),
          t = K.since(show, "sandwich"),
          open = t < 2.4 ? ease(t * 4) * ease((2.4 - t) * 3) : 0;
        if (up > 0.02)
          at(c, 468, 528, 0, [0.92, 0.92 * up], () => {
            stamp(c, "loaf", [-92, -46, 184, 58], loaf);
            at(c, -80, -40, -open * 0.36, 1, () =>
              at(c, 80, 40, 0, 1, () =>
                stamp(c, "lid", [-94, -128, 188, 94], lid),
              ),
            );
          });
        // The first of them, already leaving
        const w = show.time ? (show.time * 5) % 60 : 20;
        ant(c, 352 - w, crest2(352 - w) + 62 - w * 0.1, [-1.25, 1.25]);
        K.fireflies(c, show.time, 4, 430, 560);
      },
      spots: {
        moon: [224, 148, 50],
        sandwich: [466, 486, 84],
        hero: [224, 330, 140],
      },
      says: { moon: ["Zzz. Left a bit."], sandwich: ["Cheese."] },
    },
  };
  const slope = (x) => 556 - x * 0.5 - 16 * sin((x / 600) * PI);
  Object.assign(art.beetle, {
    3: {
      shape: K.square,
      layers: [
        (c) => {
          air(c, INKY, 456, 120, { reach: 260, up: 0.88, seed: 33, stars: 34 });
          land(
            c,
            (x) => 452 + 26 * sin(x / 60 + 2) + x * 0.1,
            ["#0b2030", "#173c4d", "#336976", "#8fb6ab"],
            { turf: 0, lift: 0.55, deep: 150, seed: 2 },
          );
        },
        (c) => {
          under([[420, 300, 330, 0.6]], 0.04, () => {
            fox(c, 640, 330, 0.74);
            land(c, slope, HILL, {
              lift: 0.44,
              deep: 520,
              seed: 5,
              turf: 0.95,
              tone: (x, y) => sin((y + x * 0.5) / 15) * 0.05,
            });
            // The groove that a great many Moons have made
            solid(
              c,
              "M-10 588C160 520 380 380 610 292V324C400 416 190 560 60 620H-10Z",
              ["#1b2a22", "#4a5a3c", "#93945c", "#f0e2a0"],
              {
                flow: along(-0.5),
                len: 26,
                gap: 3,
                edge: 0,
                gain: 0.3,
                tone: () => 0.18,
              },
            );
            // One flat step for a visitor
            solid(
              c,
              "M38 512Q150 498 266 508L286 540L262 548Q150 536 26 552Z",
              ["#1b2a22", "#4a5a3c", "#93945c", "#f0e2a0"],
              { flow: along(0), tone: () => 0.18 },
            );
            solid(c, "M26 552Q150 536 262 548L266 600Q150 590 16 606Z", BARK, {
              flow: along(0.1),
              tone: () => 0.06,
            });
          });
          for (const [x, y, h, s] of [
            [40, 604, 34, 1],
            [300, 590, 30, 2],
            [540, 470, 38, 3],
          ])
            fern(c, x, y, h * 2, s % 2 ? 0.8 : -0.8, HILL, s);
          shadow(
            c,
            "M270 420C330 400 430 392 500 420C440 446 330 456 270 420Z",
            "#02080d66",
          );
        },
      ],
      sky: (c, cast, show) => K.glow(c, 456, 116, 190 * beam(show), 0.45),
      far(c, cast, show) {
        const t = K.since(show, "stone");
        at(
          c,
          302,
          412 - (t < 0.5 ? sin(t * TAU) * 12 : 0),
          t < 0.5 ? sin(t * 12) * 0.2 : -0.3,
          1,
          () =>
            stamp(c, "stone", [-40, -36, 80, 46], (g) =>
              solid(
                g,
                "M-32 4C-36 -14 -16 -30 4 -28C24 -26 36 -8 30 6Q0 12 -32 4Z",
                ["#13202a", "#3a4f58", "#7f9694", "#dfe6cf"],
                { flow: along(0.3) },
              ),
            ),
        );
        const w = show.time ? (show.time * 7) % 74 : 0;
        for (let i = 0; i < 6; i++) {
          const ax = 330 + i * 74 - 74 + w;
          if (ax > 296)
            ant(c, ax, slope(ax) + 158 - (ax - 300) * 0.06, 1.1, -0.47);
        }
      },
      live(c, { hero, pal }, show) {
        // Two steps up, one step back
        const p = show.time % 5,
          back = show.still
            ? 0
            : p < 3.2
              ? 0
              : p < 3.7
                ? ease((p - 3.2) * 2)
                : 1 - ease((p - 3.7) / 1.3),
          x = 366 - back * 20,
          y = 254 + back * 11;
        K.glow(c, x + 90, y - 134, 90, 0.4);
        actor(c, hero, x, y, 380, show, "hero", 0.4, { tilt: 0.55 });
        K.stand(c, pal, K.at(150, 530, 232), show, "pal", 0.85);
      },
      spots: {
        stone: [302, 404, 36],
        moon: [456, 118, 52],
        hero: [350, 270, 130],
        pal: [150, 430, 108],
      },
      says: { stone: ["Take your time."], moon: ["Zzz. Left a bit."] },
    },
  });
  // Someone on the way home, with the shadow the Moon gives them
  const walker = (c, step) => {
    dot(c, "M0 0L34 7L30 11L-3 2Z", "#10303c88");
    line(c, `M0 -9L${-3 + step} 0M0 -9L${3 - step} 0`, 2.6);
    solid(c, "M-5 -7L-3 -20H3L6 -7Z", RED, { gap: 1.4, len: 4, edge: 1.3 });
    dot(c, ring(0, -23, 3.4), "#ffd9a8");
  };
  Object.assign(art.beetle, {
    4: {
      shape: K.arch,
      layers: [
        (c) => {
          air(c, INKY, 168, 300, {
            reach: 120,
            up: 0.3,
            down: 0.12,
            seed: 44,
            stars: 44,
            most: 330,
          });
          valley(c);
        },
        (c) => {
          under(
            [
              [172, 470, 280, 0.75],
              [410, 520, 160, 0.45],
            ],
            0.06,
            () => {
              // The one tree
              trunk(c, 556, 34, SHADE, {
                top: 330,
                foot: 520,
                lean: -16,
                seed: 4,
              });
              for (const [x, y, r, s] of [
                [540, 322, 44, 1],
                [580, 300, 44, 2],
                [506, 350, 30, 3],
                [576, 360, 34, 4],
              ])
                clump(c, x, y, r, HILL, s, { light: [-0.8, 0, 0.4] });
              land(
                c,
                (x) => 488 + 26 * ((x - 230) / 300) ** 2 - 14 * sin(x / 130),
                HILL,
                { lift: 0.4, deep: 130, seed: 8, turf: 1 },
              );
            },
          );
        },
      ],
      sky(c, cast, show) {
        // Silver, spreading from the Moon to everything it can reach
        const go = show.still ? 1 : ease((show.pop - 1.1) / 2.6),
          R = go * 620;
        c.save();
        c.beginPath();
        c.arc(172, 372, R, 0, 7);
        c.clip();
        if (go)
          stamp(c, "silver valley", [0, 0, 600, 600], (g) => {
            air(
              g,
              [
                "#0d2436",
                "#1c4456",
                "#3f7480",
                "#8bb2ae",
                "#dfe8cf",
                "#ffffff",
              ],
              172,
              372,
              {
                reach: 330,
                up: 0.85,
                down: 0.16,
                seed: 44,
                stars: 44,
                most: 330,
              },
            );
            valley(g, true);
          });
        c.restore();
        if (go > 0 && go < 1) {
          c.strokeStyle = "#ffffff";
          c.lineWidth = 7 * (1 - go);
          c.beginPath();
          c.arc(172, 372, R, 0, 7);
          c.stroke();
        }
        if (go > 0.3) {
          const u = show.still ? 0.56 : min(0.8, 0.47 + show.pop * 0.012),
            [x, y] = ROAD(u),
            t = K.since(show, "walker"),
            hat = t < 1.6 ? sin((t / 1.6) * PI) * 9 : 0;
          c.globalAlpha = ease((go - 0.3) * 4);
          at(c, x, y + 1, 0, 1.15 - u * 0.4, () => {
            walker(c, show.time ? sin(show.time * 6) * 4 : 3);
            dot(
              c,
              `M-6 ${-25 - hat}H6V${-27 - hat}H4V${-32 - hat}H-4V${-27 - hat}H-6Z`,
              INK,
            );
          });
          c.globalAlpha = 1;
        }
        const g = K.since(show, "river");
        for (let i = 0; i < 12; i++) {
          const [x, y] = RIVER(0.12 + i * 0.07),
            a =
              g < 2
                ? sin(clamp(g * 1.2 - i * 0.08) * PI)
                : show.time && go === 1
                  ? max(0, sin(show.time * 1.3 + i * 2.1)) ** 6 * 0.7
                  : 0;
          if (a > 0.03)
            dot(c, spark(x + sin(i * 5) * 7, y, 4 + a * 9), "#ffffff");
        }
      },
      live(c, { hero, pal }, show) {
        K.glow(c, 172, 366, 120 * beam(show), 0.6);
        actor(c, hero, 172, 434, 184, show, "hero", 0.5);
        K.stand(c, pal, K.at(404, 526, 176), show, "pal", 0.85);
        const w = show.time ? (show.time * 6) % 46 : 0;
        for (let i = 0; i < 12; i++)
          ant(c, 30 + i * 46 + w, 566 - 8 * sin((i * 46 + w) / 60), 0.86, 0.04);
      },
      spots: {
        hero: [172, 440, 76],
        pal: [404, 450, 72],
        walker: [300, 355, 44],
        river: [380, 300, 50],
      },
      says: { walker: ["Lovely night for it."], river: ["Look at me shine."] },
    },
  });
  const SIGN =
    "0 -24,-7 -19,7 -19,0 -14,-9 -9,9 -9,-20 -6,20 -6,-11 0,11 0,0 0,-10 8,10 8,-20 14,20 14,0 17,-5 14,5 14,-14 -22,14 -22"
      .split(",")
      .map((p) => p.split(" ").map(Number));
  const LITTLE = range(44, (i) => {
    const h = (k) => abs(sin(i * 127.1 + k * 311.7) * 43758.5) % 1;
    return [30 + h(1) * 540, 36 + h(2) * 350, 2 + h(3) ** 2 * 4.5];
  }).filter(([x, y]) => abs(x - 385) > 125 || y > 350);
  Object.assign(art.beetle, {
    5: {
      shape: K.square,
      layers: [
        (c) => {
          air(c, INKY, 385, 96, {
            reach: 170,
            up: 0.5,
            down: 0.09,
            seed: 54,
            stars: 0,
          });
          land(
            c,
            (x) => 436 - 26 * sin(x / 80) - 10 * sin(x / 27),
            ["#102a3a", "#24505f", "#5b8d92", "#cfe0cf"],
            { turf: 0, lift: 0.62, deep: 90, seed: 2 },
          );
        },
        (c) => {
          under([[385, 480, 320, 0.7]], 0.06, () =>
            land(
              c,
              (x) => 498 + 16 * sin(x / 100 + 2.6),
              ["#071216", "#12302f", "#2f6a5c", "#93bf9d", "#f1f3cf"],
              { lift: 0.42, deep: 140, seed: 5, turf: 0.9 },
            ),
          );
          fox(c, 146, 556, 0.68);
          // The ants have made one as well, in crumbs.
          for (const [x, y] of SIGN)
            solid(c, ring(306 + x * 1.5, 562 + y * 0.7, 3.6, 2.8), BREAD, {
              gap: 1.4,
              len: 3,
              edge: 1.3,
              base: 0.6,
            });
          ant(c, 244, 578, 0.9);
          ant(c, 368, 572, [-0.9, 0.9], 0, 0);
        },
      ],
      sky(c, cast, show) {
        const p = show.still ? 1 : show.progress,
          sorry = K.since(show, "small"),
          [x0, y0, x1, y1] = [36, 108, 250, 246];
        // The small ones get out of the way of the name, and stay there.
        for (const [i, [x, y, r]] of LITTLE.entries()) {
          let [px, py] = [x, y];
          if (x > x0 && x < x1 && y > y0 && y < y1)
            py +=
              (y < 177 ? y0 - 8 - y : y1 + 10 - y) *
              ease(p * 2.4 - 0.4 - (i % 5) * 0.08);
          px += (385 - x) * 0.03 * ease(p);
          const bow = sorry < 1.6 ? sin((sorry / 1.6) * PI) : 0;
          at(
            c,
            px,
            py + bow * 6,
            (x < 385 ? 1 : -1) * (0.25 * p + bow * 0.7),
            1 + bow * 0.6,
            () => dot(c, spark(0, 0, r), "#f4efd0"),
          );
        }
        const g = K.since(show, "star") < 1 ? 0.2 : 0;
        K.glow(c, 385, 79, 120 * beam(show), (0.5 + g) * p);
        heavens(c, cast, show, [385, 200, 320], [142, 168, 190]);
        c.globalAlpha = ease(p * 2);
        line(c, `M46 234H${46 + 194 * ease(p * 2)}`, 2.2, "#d9e3cc");
        line(c, `M46 239H${46 + 194 * ease(p * 2 - 0.3)}`, 1, "#d9e3cc");
        c.globalAlpha = 1;
      },
      live(c, { hero, pal }, show) {
        K.glow(c, 326, 440, 74, 0.4);
        actor(c, hero, 326, 484, 142, show, "hero", 0.7, { tilt: 0.12 });
        K.stand(c, pal, K.at(486, 556, 156), show, "pal", 0.85);
        K.fireflies(c, show.time, 4, 430, 560);
      },
      stars: [385, 200, 320],
      spots: {
        fox: [150, 466, 80],
        hero: [326, 480, 54],
        pal: [486, 490, 66],
        sign: [306, 560, 30],
        small: [90, 330, 60],
      },
      says: { small: ["We do apologise."], sign: ["We made one too."] },
    },
  });

  /* ==================== OCTOPUS: a harbour town after rain, and paper everywhere ==================== */
  const COAT = ["#3a1018", "#7c2a20", "#c4502e", "#f29150", "#ffd79a"],
    TOWN = ["#1c0d1c", "#3d1a33", "#6b3247", "#a5605a", "#e2a878"],
    ROOFS = ["#120a18", "#27142b", "#472640", "#7a4457", "#b77a70"],
    COBBLE = ["#120b18", "#261a30", "#473450", "#806a7c", "#cfa9a0"],
    SEA = ["#101226", "#1f2445", "#3b3f66", "#7d6f8e", "#e3b6a0"];
  // Tall, thin, and leaning on each other
  function row(c, list) {
    for (const [x, y, w, h, s] of list) {
      const r = rng(s * 71 + 3),
        t = (r() - 0.5) * 8,
        lit = (px, py, pw, ph) => {
          const on = r() < 0.62;
          dot(c, `M${px - 2} ${py - 2}h${pw + 4}v${ph + 4}h${-pw - 4}Z`, INK);
          dot(
            c,
            `M${px} ${py}h${pw}v${ph}h${-pw}Z`,
            on ? "#ffc65a" : "#2a2140",
          );
          if (on)
            dot(
              c,
              `M${px} ${py + ph * 0.5}h${pw}v${ph * 0.5}h${-pw}Z`,
              "#ffe9ae",
            );
          line(
            c,
            `M${px + pw / 2} ${py}v${ph}M${px} ${py + ph / 2}h${pw}`,
            1.2,
          );
        };
      solid(
        c,
        `M${x} ${y}L${x + t} ${y - h}H${x + w + t}L${x + w} ${y}Z`,
        TOWN,
        {
          flow: along(0),
          gap: 2.8,
          len: 9,
          seed: s,
          tone: (px, py) => (y - py) / 900 - 0.06,
        },
      );
      solid(
        c,
        `M${x + t - 7} ${y - h + 3}Q${x + t + w * 0.3} ${y - h - w * 0.3} ${x + t + w * 0.46} ${y - h - w * 0.78}Q${x + t + w * 0.7} ${y - h - w * 0.3} ${x + t + w + 7} ${y - h + 3}Z`,
        ROOFS,
        {
          flow: (px) => PI / 2 - (px - x - w / 2) / w,
          gap: 2.4,
          len: 8,
          seed: s,
        },
      );
      solid(
        c,
        `M${x + t + w * 0.66} ${y - h - w * 0.24}v${-w * 0.42}h${w * 0.15}v${w * 0.66}Z`,
        RED,
        { flow: along(0), gap: 2 },
      );
      const pw = w * 0.2,
        n = Math.floor(h / (w * 0.62));
      for (let i = 0; i < n; i++)
        for (const q of [0.17, 0.61])
          lit(
            x + t * (1 - i / n) + w * q,
            y - h + w * 0.18 + i * w * 0.58,
            pw,
            w * 0.28,
          );
      lit(x + t + w * 0.4, y - h - w * 0.32, w * 0.13, w * 0.16);
    }
  }
  function cobbles(c, y0, o = {}) {
    solid(c, `M-10 ${y0}H610V620H-10Z`, COBBLE, {
      flow: along(0),
      gap: 4,
      len: 18,
      wide: 1.6,
      gain: 0.3,
      tone: () => -0.05,
      edge: 0,
    });
    const r = rng(o.seed || 3),
      b = new Bins(),
      tone = ramp(COBBLE);
    for (let y = y0 + 5, h = 6; y < 610; y += h, h *= 1.16) {
      const w = h * 2.5;
      for (let x = r() * w - w; x < 610; x += w * (0.95 + r() * 0.12)) {
        const s = max(
          0,
          ...lamps.map(
            ([lx, ly, q, k = 1]) => k * max(0, 1 - hypot(x - lx, y - ly) / q),
          ),
        );
        line(
          c,
          `M${n1(x)} ${n1(y + h * 0.86)}C${n1(x)} ${n1(y - h * 0.1)} ${n1(x + w * 0.94)} ${n1(y - h * 0.1)} ${n1(x + w * 0.94)} ${n1(y + h * 0.86)}`,
          1.5,
          "#0b0710",
        );
        for (let i = 0; i < 4; i++)
          cut(
            b.get(
              tone(round((0.36 + r() * 0.16 + s * 0.55 - i * 0.08) * 9) / 9),
            ),
            x + w * (0.2 + r() * 0.1),
            y + h * (0.24 + i * 0.13),
            0,
            w * 0.5,
            h * 0.055 + 0.4,
            -h * 0.05,
          );
      }
    }
    b.flush(c);
  }
  // Light, doubled in the wet: short broken cuts straight below it
  function wet(c, x, y0, y1, w, color, seed = 2) {
    const r = rng(seed * 19),
      p = new Path2D();
    for (let y = y0; y < y1; y += 4.2) {
      const q = (1 - (y - y0) / (y1 - y0)) ** 0.7;
      for (let i = 0; i < 4; i++)
        if (r() < q)
          cut(
            p,
            x + (r() - 0.5) * w - w * 0.22,
            y + r() * 3,
            0,
            w * (0.24 + r() * 0.34),
            1.7,
            0.6,
          );
    }
    c.fillStyle = color;
    c.fill(p);
  }
  const lampPost = (c, x, y, h, a = 0) =>
    at(c, x, y, a, 1, () => {
      solid(
        c,
        `M-9 3L-4 -14L-3 ${-h}H3L4 -14L9 3Z`,
        ["#0c0a14", "#252036", "#4c4560", "#a58c8e"],
        { flow: upright, gap: 2 },
      );
      line(c, `M-12 ${-h + 8}Q0 ${-h - 2} 12 ${-h + 8}`, 3);
      at(c, 0, -h - 45, 0, 1.55, () => Scene.kit.lantern(c, 0, 0, 1));
    });
  const letter = (c, x, y, s = 1, a = 0, k = 0) =>
    at(c, x, y, a, s, () =>
      stamp(c, `letter ${k}`, [-54, -38, 108, 76], (g) => {
        solid(g, "M-50 -33L50 -35L51 33L-49 34Z", PAPER, {
          flow: along(0.03),
          tone: () => 0.12,
          edge: 2.2,
          light: [-0.3, -0.5, 0.8],
        });
        if (k === 9) {
          line(
            g,
            "M-49 -32L2 6L50 -34M-48 33L-12 -4M50 32L14 -3",
            1.7,
            "#8a5a34",
          );
          solid(g, ring(2, 5, 10), RED, { gap: 1.8, edge: 1.6 });
          return;
        }
        solid(g, "M24 -29H44V-6H24Z", RED, { gap: 1.8, len: 5, edge: 1.4 });
        dot(g, spark(34, -17.5, 7), "#fff8e4");
        line(
          g,
          `M-36 -2q8 -5 14 0t14 0t12 -1M-30 9q7 -5 13 0t13 0t12 0t10 -1M-24 20q7 -4 12 0t${10 + k * 2} 0`,
          1.9,
          "#4a2434",
        );
        line(
          g,
          `${ring(12, -18, 9)}M20 -22q6 -3 9 0t9 0M20 -15q6 -3 9 0t9 0`,
          1.1,
          "#4a243499",
        );
        // The same tiny blot
        dot(
          g,
          "M-38 22q5 -6 9 0q6 3 1 7q-8 4 -10 -7ZM-26 30a1.500 1.500 0 1 1 .1 0Z",
          "#2a1530",
        );
      }),
    );
  // A gull in a postman's cap: "", "asleep", "letter" or "map"
  const gull = (c, x, y, s, mood = "", a = 0) =>
    at(c, x, y, a, s, () =>
      stamp(c, `gull ${mood}`, [-66, -96, 120, 104], (g) => {
        const down = mood === "asleep",
          F = ["#5d6078", "#a9a8b8", "#eae4e2", "#ffffff"],
          o = { gap: 2, len: 8 };
        if (!down) line(g, "M-2 -12L-4 2L-12 3M10 -12L9 2L1 3", 3.4, "#e89a3a");
        solid(
          g,
          "M-26 -34C-24 -8 6 -4 26 -14L50 -10L40 -22C30 -40 2 -48 -12 -46Z",
          F,
          { ...o, flow: along(0.3) },
        );
        const h = down ? 14 : 0;
        solid(
          g,
          `M-28 -30C-36 ${-44 + h} -36 ${-70 + h} -18 ${-72 + h}C0 ${-72 + h} 2 -52 2 -34Q-14 -20 -28 -30Z`,
          F,
          { ...o },
        );
        solid(
          g,
          "M-6 -36C10 -44 30 -34 48 -14C30 -10 8 -12 -2 -22Z",
          ["#2f3148", "#5a5f7c", "#8f95ab", "#c9cddb"],
          { ...o, flow: along(0.5) },
        );
        solid(
          g,
          `M-32 ${-60 + h}L-56 ${-52 + h}Q-58 ${-46 + h} -52 ${-47 + h}L-30 ${-49 + h}Z`,
          BRASS,
          { ...o, edge: 1.5 },
        );
        if (down) line(g, "M-26 -41q5 4 9 0", 1.8);
        else {
          dot(g, ring(-21, -58, 4), "#fff8e4");
          line(g, ring(-21, -58, 4), 1.4);
          dot(
            g,
            ring(mood === "map" ? -20 : -22.5, mood === "map" ? -56 : -58, 1.8),
            INK,
          );
        }
        at(g, -16, -68 + h, down ? -0.34 : -0.08, 1, () => {
          if (down) g.translate(-5, 7);
          solid(
            g,
            "M-17 2C-22 -14 -10 -20 2 -19C16 -20 22 -10 17 2Z",
            ["#0e1330", "#1f2d5c", "#3f5794", "#9db4da"],
            { ...o, flow: along(0) },
          );
          solid(g, "M-18 -1H18V6H-18Z", RED, { ...o, flow: along(0) });
          solid(
            g,
            "M-16 5L-34 9Q-36 13 -28 12L-6 7Z",
            ["#0b0a14", "#1b1a2c", "#3a3a56", "#8b8ba8"],
            { ...o, edge: 1.4 },
          );
          dot(g, ring(-3, -8, 3.4), "#ffd876");
        });
        if (mood === "letter") letter(g, -52, -34, 0.36, -0.2);
      }),
    );
  // The end of an arm, feeling about
  const arm = (c, x, y, a, s, k) =>
    at(c, x, y, a, s, () =>
      stamp(c, `arm ${k}`, [-50, -10, 100, 100], (g) => {
        const f = (t) => {
          const u = t < 0.5 ? 0 : (t - 0.5) * 2,
            q = 17 * (1 - u * 0.72);
          return t < 0.5
            ? [sin(t * 5) * 5, t * 84]
            : [
                5 +
                  16 * (k % 2 ? -1 : 1) +
                  cos(PI + u * 5.2) * q * (k % 2 ? -1 : 1),
                42 + sin(u * 5.2) * q + u * 4,
              ];
        };
        solid(
          g,
          ribbon(f, (t) => 11 * (1 - t) ** 0.7 + 1.5, 0, 0.985),
          COAT,
          { gap: 2, len: 7, edge: 2.4 },
        );
        for (let i = 1; i < 10; i++) {
          const [px, py] = f(i / 11);
          line(g, ring(px - 1, py, 2.6 * (1 - i / 14)), 1.4, "#ffe3b0");
        }
      }),
    );
  const plumSky = (c, x, y, seed, o) =>
    air(c, PLUM, x, y, { seed, reach: 230, up: 0.8, down: 0.14, ...o });
  art.octopus = {
    2: {
      shape: K.square,
      layers: [
        (c) => plumSky(c, 496, 180, 12, { stars: 14 }),
        (c) => {
          under([[498, 216, 260, 0.8]], 0.1, () => {
            row(c, [
              [-30, 440, 92, 260, 1],
              [58, 436, 78, 200, 2],
              [132, 432, 70, 150, 3],
              [430, 432, 62, 130, 4],
              [488, 438, 74, 178, 5],
              [556, 446, 92, 262, 6],
            ]);
          });
          under(
            [
              [498, 470, 230, 0.9],
              [320, 500, 190, 0.35],
            ],
            0,
            () => cobbles(c, 430),
          );
          wet(c, 500, 470, 590, 60, "#ffcf7acc", 3);
          wet(c, 316, 562, 600, 190, "#d8432fcc", 5);
          for (const [x, y, w] of [
            [92, 470, 40],
            [40, 500, 30],
          ])
            wet(c, x, y - 30, y + 60, w, "#ffb86a66", x);
          under([[498, 300, 300, 0.5]], 0, () => lampPost(c, 500, 470, 208));
        },
        (c) => {
          under([[520, 300, 340, 0.5]], 0, () => {
            shadow(
              c,
              "M212 566C170 574 120 590 60 600L240 604L420 580Z",
              "#0b0710aa",
            );
            solid(
              c,
              "M226 552H414L420 582Q320 596 220 582Z",
              ["#08070d", "#1d1a2b", "#403a55", "#9a8a9c"],
              { flow: along(0) },
            );
            solid(c, "M236 258H404V554Q320 566 236 554Z", RED, {
              flow: upright,
              gap: 2.8,
              len: 18,
              gain: 1.05,
            });
            solid(c, "M250 388H390V538H250Z", RED, {
              flow: upright,
              gap: 2.8,
              len: 16,
              round: 0.05,
            });
            for (const y of [414, 510])
              solid(c, `M244 ${y}h26v9h-26Z`, BRASS, {
                flow: along(0),
                gap: 1.8,
              });
            at(c, 320, 0, 0, [1.27, 1], () => {
              c.translate(-320, 0);
              solid(
                c,
                "M222 262C222 236 252 216 320 214C388 216 418 236 418 262Q320 278 222 262Z",
                RED,
                { flow: (x) => (x - 320) / 260, gap: 2.6 },
              );
              solid(c, "M220 258Q320 276 420 258V276Q320 294 220 276Z", RED, {
                flow: along(0),
                tone: () => 0.1,
              });
            });
            solid(
              c,
              "M258 322H382V352H258Z",
              ["#0b0509", "#1a0a10", "#2c1118", "#4a1a20"],
              { edge: 3 },
            );
            solid(c, "M286 408H354V476H286Z", PAPER, {
              flow: along(0),
              tone: () => 0.08,
            });
            line(
              c,
              "M294 420H346M298 432H342M298 442H342M298 452H330M298 462H338",
              2,
              "#6b3a3a",
            );
            line(c, "M250 270V312M390 270V312", 1.4, "#33090f");
          });
          // The kerb, and somebody on it
          solid(c, "M-10 552L176 540L196 556L190 586L-10 604Z", COBBLE, {
            flow: along(-0.06),
            tone: () => 0.1,
          });
          gull(c, 98, 552, 1.02, "asleep");
        },
      ],
      sky(c, cast, show) {
        // Not that anybody is counting
        for (let i = 0; i < 19; i++) {
          const x = (i < 10 ? 48 : 410) + ((i < 10 ? i : i - 10) % 5) * 37,
            y = (i < 10 ? i : i - 10) < 5 ? 48 : 84,
            t = show.still ? 1 : ease((show.pop - 0.5 - i * 0.12) * 4);
          dot(c, spark(x, y, 9), "#ffe3b0");
          if (t)
            line(
              c,
              `M${x - 8} ${y + 8}L${x - 8 + 17 * t} ${y + 8 - 17 * t}`,
              2.6,
              "#ea6a3a",
            );
        }
      },
      far: (c, cast, show) =>
        K.glow(
          c,
          500,
          232,
          120 + (show.time ? sin(show.time * 2.3) * 4 : 0),
          0.55,
        ),
      live(c, { hero }, show) {
        const up = K.spring(show.pop, 0.8),
          t = K.since(show, "box");
        if (up > 0.02)
          [0, 1, 2, 3].forEach((k) =>
            arm(
              c,
              273 + k * 31,
              322,
              (k - 1.5) * -0.2 +
                (show.time
                  ? sin(show.time * (1.3 + k * 0.3) + k * 2) * 0.24
                  : 0) +
                wag(show, "box", 0.3, 15),
              [0.84 * up, 0.9 * up],
              k,
            ),
          );
        stamp(c, "hood", [240, 300, 160, 40], (g) =>
          solid(g, "M250 312Q320 304 390 312L396 330Q320 322 244 330Z", RED, {
            flow: along(0),
            tone: () => 0.12,
          }),
        );
        // Four of them are in the box as far as they will go: four here, and four ends down there.
        c.save();
        c.beginPath();
        c.rect(0, 0, 600, 600);
        c.moveTo(196, 262);
        c.bezierCurveTo(196, 236, 234, 216, 320, 214);
        c.bezierCurveTo(406, 216, 444, 236, 444, 262);
        c.lineTo(490, 252);
        c.lineTo(490, 620);
        c.lineTo(150, 620);
        c.lineTo(150, 252);
        c.closePath();
        c.clip("evenodd");
        actor(c, hero, 320, 158, 330, show, "nobody", 0.55);
        c.restore();
        if (t < 2.4)
          at(
            c,
            330 - t * 74,
            344 + t * t * 84 - t * 60,
            t * 2.6 + sin(t * 6) * 0.4,
            1.5,
            () =>
              solid(c, "M-14 0C-6 -10 8 -9 15 0C8 9 -6 10 -14 0Z", MOSS, {
                gap: 1.7,
                len: 6,
                edge: 1.6,
              }),
          );
        const p = K.since(show, "puddle");
        if (p < 1.8 || show.time) {
          c.strokeStyle = "#ffcf9a";
          c.lineWidth = 1.7;
          for (let i = 0; i < 3; i++) {
            const q =
                p < 1.8 ? p - i * 0.25 : ((show.time * 0.5 + i / 3) % 1) * 1.4,
              big = p < 1.8 ? 60 : 26;
            if (q <= 0 || q > 1.4) continue;
            c.globalAlpha = (1 - q / 1.4) * 0.7;
            c.beginPath();
            c.ellipse(502, 552, big * q, big * q * 0.24, 0, 0, 7);
            c.stroke();
          }
          c.globalAlpha = 1;
        }
      },
      spots: {
        hero: [320, 160, 120],
        box: [320, 420, 100],
        puddle: [502, 552, 46],
        gull: [96, 530, 48],
        lamp: [500, 220, 40],
      },
      says: {
        box: ["Not that."],
        puddle: ["Bloop."],
        gull: ["Zzz. Undelivered. Zzz."],
        lamp: ["No post for you, either."],
      },
    },
    3: {
      shape: K.square,
      layers: [
        (c) => {
          plumSky(c, 300, 170, 15, { reach: 210, up: 0.92, stars: 18 });
          under([[300, 170, 330, 0.7]], 0.08, () =>
            row(c, [
              [14, 420, 84, 210, 7],
              [90, 420, 66, 130, 8],
              [452, 420, 64, 140, 9],
              [510, 420, 84, 220, 10],
            ]),
          );
          under([[300, 170, 330, 0.7]], 0.02, () =>
            lampPost(c, 302, 420, 214, 0.02),
          );
        },
      ],
      sky: (c, cast, show) =>
        K.glow(
          c,
          300,
          186,
          150,
          0.5 + (show.time ? sin(show.time * 2.2) * 0.04 : 0),
        ),
      live(c, { hero, pal }, show) {
        actor(c, pal, 432, 262, 262, show, "pal", 0.7, { tilt: -0.12 });
        actor(c, hero, 172, 244, 312, show, "hero", 0.4, { tilt: 0.14 });
        K.rise(c, 600, K.spring(show.pop, 0.05), () => {
          stamp(c, "satchel", [0, 0, 600, 600], (g) =>
            under([[300, 190, 420, 0.65]], 0.06, () => {
              const LEATHER = [
                "#130907",
                "#3a1c12",
                "#6e3a1e",
                "#ac6a34",
                "#eebb78",
              ];
              solid(
                g,
                `M-10 -10V610H610V-10Z${ring(300, 236, 268, 194)}`,
                LEATHER,
                {
                  flow: (x, y) => atan2((y - 236) * 1.8, x - 300) + PI / 2,
                  gap: 3.4,
                  len: 20,
                  wide: 1.7,
                  gain: 0.7,
                  edge: 0,
                },
              );
              solid(
                g,
                `M18 226C18 506 582 506 582 226L562 226C562 474 38 474 38 226Z`,
                LEATHER,
                {
                  flow: (x, y) => atan2((y - 236) * 1.8, x - 300) + PI / 2,
                  tone: () => 0.22,
                },
              );
              solid(
                g,
                "M-10 -10H610V60C520 104 430 116 300 116C170 116 80 104 -10 60Z",
                LEATHER,
                {
                  flow: (x) => (300 - x) / 700,
                  gap: 3,
                  len: 22,
                  tone: () => 0.1,
                },
              );
              g.setLineDash([9, 8]);
              line(
                g,
                "M-10 42C80 88 170 100 300 100C430 100 520 88 610 42M54 330C110 468 490 468 546 330",
                2.4,
                "#ffd9a0",
              );
              g.setLineDash([]);
              solid(g, "M268 40H332V156Q300 172 268 156Z", LEATHER, {
                flow: upright,
                tone: () => 0.16,
              });
              solid(
                g,
                `M256 82C256 72 262 70 270 70H330C338 70 344 72 344 82V138C344 148 338 150 330 150H270C262 150 256 148 256 138Z`,
                BRASS,
                { gap: 2.2, base: 0.4 },
              );
              solid(
                g,
                "M269 82H331V138H269Z",
                ["#5c3416", "#a86a2a", "#e9b860", "#fff0bd"],
                { flow: along(-0.7), light: [0.6, -0.3, 0.5] },
              );
              // What the brass can see
              at(g, 303, 134, 0, 0.44, () => gull(g, 0, 0, 1, "asleep"));
              line(g, "M276 128L300 88M288 134L322 92", 2, "#fff6d288");
            }),
          );
        });
        // Eight of them, and each more embarrassing than the last
        const ORDER = [3, 5, 1, 6, 2, 7, 0, 4];
        for (const i of [0, 7, 1, 6, 2, 5, 3, 4]) {
          const up = show.still ? 1 : K.spring(show.pop, 1.1 + ORDER[i] * 0.32),
            t = K.since(show, i < 4 ? "wet" : "weather"),
            y = 560 - 52 * sin(((i + 0.5) / 8) * PI) + (i % 2) * 10;
          if (up > 0.02)
            letter(
              c,
              66 + i * 67,
              y +
                (1 - up) * 130 -
                (t < 1.6 ? max(0, sin((t - (i % 4) * 0.14) * 4)) * 26 : 0),
              1.42,
              (i - 3.5) * 0.09 +
                sin(i * 2.4) * 0.07 +
                (show.time ? sin(show.time * 0.9 + i) * 0.012 : 0),
              i % 4,
            );
        }
      },
      spots: {
        hero: [172, 230, 120],
        pal: [432, 250, 100],
        wet: [170, 540, 90],
        weather: [430, 540, 90],
        buckle: [300, 110, 40],
      },
      says: {
        wet: ["Still wet."],
        weather: ["More weather."],
        buckle: ["Who’s that behind us?"],
      },
    },
  };
  const swellSea = (c, y0, y1, x, color) => {
    solid(c, `M-10 ${y0}H610V${y1}H-10Z`, SEA, {
      flow: (px, y) => sin(px / 16 + y / 5) * 0.16,
      gap: 3,
      len: 20,
      wide: 1.4,
      gain: 0.3,
      tone: (px) => 0.3 * Math.exp(-(((px - x) / 130) ** 2)),
    });
    wet(c, x, y0 + 3, y1 + 26, 70, color, 4);
  };
  // The steps they came down, and the ones still to come
  const STEPS = [
    [-10, 590],
    [36, 590],
    [36, 566],
    [84, 566],
    [84, 540],
    [132, 540],
    [132, 512],
    [500, 512],
    [500, 482],
    [532, 482],
    [532, 450],
    [566, 450],
    [566, 416],
    [610, 416],
  ];
  Object.assign(art.octopus, {
    4: {
      shape: K.arch,
      layers: [
        (c) => {
          plumSky(c, 150, 262, 19, { reach: 230, up: 0.9, stars: 26 });
          K.moon(c, 150, 262, 38);
          swellSea(c, 372, 540, 150, "#ffdf9ecc");
          at(c, 78, 384, 0, 1, () => {
            solid(c, "M-26 0H28L20 12H-18Z", WOOD, { flow: along(0) });
            solid(
              c,
              "M0 -4L-22 -6Q-12 -34 0 -46ZM4 -4V-42Q22 -24 26 -6Z",
              PAPER,
              { gap: 2 },
            );
          });
        },
        (c) => {
          under(
            [
              [330, 330, 300, 0.75],
              [548, 262, 190, 0.6],
            ],
            0.04,
            () => {
              row(c, [
                [250, 520, 78, 172, 21],
                [326, 520, 70, 238, 22],
                [392, 516, 80, 196, 23],
                [470, 500, 74, 258, 24],
                [540, 460, 90, 226, 27],
              ]);
              lampPost(c, 552, 424, 126);
            },
          );
          K.glow(c, 552, 268, 74, 0.7);
        },
        (c) => {
          under(
            [
              [330, 480, 260, 0.8],
              [560, 400, 170, 0.6],
              [120, 560, 120, 0.4],
            ],
            0,
            () => {
              solid(
                c,
                `${poly([...STEPS, [610, 620], [-10, 620]], true)}Z`,
                COBBLE,
                {
                  flow: along(0),
                  gap: 3.2,
                  len: 15,
                  wide: 1.6,
                  gain: 0.5,
                  tone: (x, y) => (sin(y / 4.4) > 0.86 ? -0.25 : 0.06),
                },
              );
              for (const [i, [x, y]] of STEPS.entries())
                if (i % 2 && STEPS[i - 1])
                  solid(
                    c,
                    `M${STEPS[i - 1][0] - 3} ${y - 3}H${x + 3}V${y + 6}H${STEPS[i - 1][0] - 3}Z`,
                    COBBLE,
                    { flow: along(0), tone: () => 0.36, gap: 2.2 },
                  );
              const r = rng(8);
              for (let y = 526; y < 610; y += 15)
                for (
                  let x = 132 - (y - 512) * 1.6 + r() * 20;
                  x < 610;
                  x += 27 + r() * 12
                )
                  line(
                    c,
                    `M${n1(x)} ${y + 12}v-9q0 -3 4 -3h${n1(18 + r() * 8)}`,
                    1.3,
                    "#0b0710aa",
                  );
            },
          );
          wet(c, 306, 520, 590, 60, "#ffcf7a99", 5);
          // Somebody round the corner has found one, and is reading it
          fox(c, 600, 628, 0.72, true);
          letter(c, 548, 566, 0.6, -0.12, 9);
          for (const [x, y, a, k] of [
            [516, 478, 0.2, 1],
            [550, 446, -0.3, 2],
            [462, 572, 0.24, 3],
            [586, 410, 0.1, 0],
          ])
            letter(c, x, y, 0.34, a, k);
          gull(c, 62, 562, 0.72, "letter");
        },
      ],
      live(c, { hero, pal }, show) {
        // The line of ink that has been following the pens
        const go = show.still ? 1 : ease((show.pop - 1) / 2.4),
          p = range(80, (i, t) => {
            const x = 486 - t * 244;
            return [
              x,
              534 +
                sin(x / 7 + (show.time ? show.time * 2 : 0)) * 3.4 * (0.5 + t) -
                22 * Math.exp(-(((x - 326) / 15) ** 2)),
            ];
          }).slice(0, max(2, round(80 * go)));
        if (go) line(c, poly(p, true), 3.6, "#0b0714");
        if (go) line(c, poly(p, true), 1.4, "#7d8fd0");
        const ouch = K.since(show, "lamp"),
          jolt = show.still
            ? 0
            : K.since({ time: show.pop, pokes: { a: { at: 2 } } }, "a"),
          ring2 = (t) =>
            t > 0 && t < 3 ? sin(t * 9) * 0.4 * Math.exp(-t * 1.4) : 0;
        front(c, show, 0.45, () => {
          stamp(c, "bent lamp", [290, 270, 100, 260], (g) => {
            solid(
              g,
              "M322 520L327 500C326 440 336 420 326 382C318 350 330 322 348 306L354 310C340 326 328 350 335 380C346 420 335 440 336 500L342 520Z",
              ["#0c0a14", "#252036", "#4c4560", "#a58c8e"],
              { flow: upright, gap: 2 },
            );
          });
          const a =
            0.16 +
            ring2(ouch) +
            ring2(jolt) +
            (show.time ? sin(show.time * 1.5) * 0.04 : 0);
          at(c, 352, 304, a, 1, () => {
            K.glow(c, 0, 30, 96, 0.62);
            Scene.kit.lantern(c, 0, 14, 1.5);
          });
        });
        actor(c, hero, 214, 412, 224, show, "hero", 0.8, { tilt: -0.17 });
        K.stand(c, pal, K.at(436, 546, 166), show, "pal", 1);
        // Half the post, on the top of somebody's head
        const top = {
            moth: [200, 96],
            owl: [200, 70],
            jellyfish: [200, 46],
            whale: [130, 135],
            snail: [222, 84],
            cat: [200, 80],
            swan: [117, 58],
            koi: [186, 30],
            stag: [150, 100],
            octopus: [200, 40],
            beetle: [200, 8],
            serpent: [256, 64],
          }[pal.id],
          up = K.spring(show.pop, 1.1),
          lift =
            ({ moth: 34, jellyfish: 26, koi: 22, serpent: 8 }[pal.id] || 0) *
            (166 / 260),
          hop = K.jump(K.since(show, "pal")),
          y = 546 - K.stance(pal) * 166 - lift + ((top[1] - 200) * 166) / 400,
          flap = K.since(show, "post");
        if (up > 0.02)
          range(5, (i) => {
            const away = i === 4 && flap < 1.8 ? sin((flap / 1.8) * PI) : 0;
            letter(
              c,
              436 +
                ((top[0] - 200) * 166) / 400 +
                show.lean * 11 +
                sin(i * 2.6) * 5 +
                (show.time ? sin(show.time * 1.6 + i * 0.4) * i * 0.7 : 0) +
                away * 60,
              y - 13 - i * 10 * up - hop * (1 + i * 0.1) - away * 70,
              [0.5 * up, 0.27 * up],
              sin(i * 3.1) * 0.1 + away * 4,
              i % 4,
            );
          });
      },
      spots: {
        hero: [214, 410, 88],
        pal: [436, 480, 66],
        lamp: [350, 330, 40],
        gull: [64, 530, 40],
        post: [440, 392, 36],
      },
      says: { lamp: ["Ow."], post: ["Got it."], gull: ["This way. I think."] },
    },
    5: {
      shape: K.square,
      layers: [
        (c) => {
          air(c, PLUM, 300, 500, {
            seed: 51,
            reach: 190,
            up: 0.62,
            down: 0.12,
            stars: 0,
          });
          swellSea(c, 446, 540, 316, "#ffd59a99");
        },
        (c) => {
          under([[316, 520, 340, 0.6]], 0.02, () => {
            solid(c, "M-10 508Q300 496 610 508V620H-10Z", COBBLE, {
              flow: along(0),
              gap: 3,
              len: 16,
              gain: 0.4,
              tone: (x, y) => 0.1 - (y - 508) / 260,
            });
            const r = rng(6);
            for (let y = 528, i = 0; y < 610; y += 22, i++)
              for (let x = -20 + i * 23; x < 620; x += 50 + r() * 22)
                line(
                  c,
                  `M${n1(x)} ${y + 20}V${y}H${n1(x + 44)}`,
                  1.8,
                  "#0b0710bb",
                );
            solid(c, "M-10 498Q300 486 610 498V516Q300 504 -10 516Z", COBBLE, {
              flow: along(0),
              gap: 2.6,
              len: 18,
              tone: () => 0.28,
            });
          });
          fox(c, 138, 510, 0.68);
          gull(c, 402, 506, 0.72, "map");
          // Its map, which is upside down
          at(c, 366, 512, -0.12, 0.9, () => {
            solid(
              c,
              "M-24 2L-19 -24L-6 -20L7 -25L20 -20L23 4L8 -1L-6 4Z",
              PAPER,
              { flow: along(0.1) },
            );
            line(
              c,
              "M-14 -14q8 6 14 0t12 2M-6 -19v22M7 -24v22",
              1.2,
              "#8a5a34",
            );
            line(c, "M8 -10l6 6M14 -10l-6 6", 1.8, "#bf3526");
          });
        },
      ],
      sky(c, cast, show) {
        const p = show.still ? 1 : show.progress,
          t = K.since(show, "postmark"),
          thump = t < 0.7 ? 1 + 0.35 * (1 - ease(t * 3)) : 1;
        at(c, 104, 112, t < 0.7 ? 0.1 * (1 - ease(t * 3)) : 0, thump, () =>
          stamp(c, "postmark", [-100, -100, 200, 200], (g) => {
            K.moon(g, 0, 0, 40);
            line(g, ring(0, 0, 72) + ring(0, 0, 49), 2.6, "#ffe3b0");
            g.fillStyle = "#ffe3b0";
            g.font = `400 15px ${Card.body}`;
            g.textAlign = "center";
            for (const [text, from, q] of [
              ["BY MOONLIGHT", -PI / 2, 1],
              ["SECOND CLASS", PI / 2, -1],
            ])
              [...text].forEach((ch, i) =>
                at(
                  g,
                  0,
                  0,
                  from + q * (i - 5.5) * 0.2 + (q > 0 ? PI / 2 : -PI / 2),
                  1,
                  () => g.fillText(ch, 0, q > 0 ? -56 : 66),
                ),
              );
          }),
        );
        for (let i = 0; i < 5; i++) {
          const pts = range(40, (k, u) => [
            182 + u * 46 - abs(i - 2) * 5,
            82 + i * 15 + sin(u * 9 + 1) * 4,
          ]).slice(0, round(40 * ease(p * 2 - i * 0.12)));
          if (pts.length > 1) line(c, poly(pts, true), 2.4, "#ffe3b0");
        }
        heavens(c, cast, show, [414, 288, 304], [408, 84, 268]);
        K.meteor(c, show);
      },
      live(c, { hero, pal }, show) {
        actor(c, hero, 288, 498, 160, show, "hero", 0.7);
        K.stand(c, pal, K.at(502, 584, 150), show, "pal", 0.95);
        // Still writing
        const up = K.spring(show.pop, 0.8);
        if (up < 0.02) return;
        at(c, 258, 562, 0.05, up, () => letter(c, 0, 0, 0.62, 0, 2));
        at(
          c,
          282 + (show.time ? sin(show.time * 5) * 5 : 0),
          546,
          0.5 + (show.time ? sin(show.time * 5) * 0.06 : 0),
          up,
          () =>
            stamp(c, "quill", [-14, -60, 40, 64], (g) => {
              solid(
                g,
                "M0 0L4 -18C-6 -34 0 -50 18 -58C24 -40 18 -26 7 -17L2 1Z",
                PAPER,
                { flow: along(-1.2), gap: 2 },
              );
              line(g, "M0 1L14 -48", 1.2, "#8a5a34");
            }),
        );
      },
      stars: [414, 288, 304],
      spots: {
        fox: [140, 420, 84],
        hero: [288, 520, 60],
        pal: [502, 520, 62],
        postmark: [104, 112, 76],
        gull: [396, 480, 36],
      },
      says: { postmark: ["Second class."], gull: ["It’s not on here."] },
    },
  });

  /* ==================== SERPENT: a walled garden, and a party nobody is mentioning ==================== */
  const WALL = ["#0a1430", "#182a52", "#33507a", "#6d8ea6", "#c3d3bd"],
    GRAVEL = ["#171c30", "#3f4256", "#857a70", "#cbb48a", "#f8e8b8"],
    CLAY = ["#3d1510", "#8a3b22", "#cc6d3a", "#f3ae6c"];
  const flame = (c, x, y, s, t = 0) => {
    const w = t ? sin(t * 9 + x) * 1.2 : 0;
    dot(
      c,
      `M${x + w} ${y - 15 * s}Q${x + 7 * s} ${y - 4 * s} ${x} ${y}Q${x - 6 * s} ${y - 4 * s} ${x + w} ${y - 15 * s}Z`,
      "#ff9d3c",
    );
    dot(
      c,
      `M${x + w * 0.6} ${y - 9 * s}Q${x + 3 * s} ${y - 3 * s} ${x} ${y - 1}Q${x - 3 * s} ${y - 3 * s} ${x + w * 0.6} ${y - 9 * s}Z`,
      "#fff6c8",
    );
  };
  // The cake. Its foot is at (0, 0), and it is 170 tall without the candles.
  const WICKS = [
    [-26, -172],
    [-13, -168],
    [0, -174],
    [13, -168],
    [26, -172],
  ];
  const cake = (c) => {
    solid(c, "M-96 -4Q0 12 96 -4Q92 10 0 14Q-92 10 -96 -4Z", STEEL, {
      flow: along(0),
    });
    for (const [w, y, h, i] of [
      [82, 0, 62, 0],
      [60, -58, 52, 1],
      [38, -106, 42, 2],
    ]) {
      solid(
        c,
        `M${-w} ${y - 4}V${y - h}H${w}V${y - 4}Q0 ${y + 9} ${-w} ${y - 4}Z`,
        i % 2 ? PINK : PAPER,
        { flow: along(0), tone: () => 0.06 },
      );
      let d = `M${-w - 3} ${y - h + 6}Q0 ${y - h - 16} ${w + 3} ${y - h + 6}`;
      const n = 7 - i;
      for (let k = n; k > 0; k--)
        d += `Q${n1(-w + ((k - 0.5) * 2 * w) / n)} ${y - h + 34 + (k % 2) * 9} ${n1(-w + ((k - 1) * 2 * w) / n)} ${y - h + 11}`;
      solid(c, `${d}Z`, i % 2 ? PAPER : PINK, { gap: 2, len: 7 });
      for (let k = 0; k < n; k++)
        solid(
          c,
          ring(
            -w + ((k + 0.5) * 2 * w) / n,
            y - 3 + 5 * (1 - (((k + 0.5) * 2) / n - 1) ** 2),
            5,
          ),
          RED,
          { gap: 1.6, len: 4, edge: 1.4 },
        );
    }
    WICKS.forEach(([x, y], i) => {
      solid(c, `M${x - 3} -146V${y + 6}H${x + 3}V-146Z`, i % 2 ? BLUE : RED, {
        flow: along(0.7),
        gap: 1.6,
        edge: 1.4,
      });
      line(c, `M${x} ${y + 6}v-6`, 1.4);
    });
  };
  const candles = (c, x, y, s, show, tall = 1) => {
    K.glow(
      c,
      x,
      y - 178 * s,
      70 * s + 20,
      0.5 + (show.time ? sin(show.time * 6) * 0.05 : 0),
    );
    WICKS.forEach(([wx, wy]) =>
      flame(c, x + wx * s, y + wy * s, s * 1.15 * tall, show.time),
    );
  };
  const stones = (c, y0, y1, seed) => {
    solid(c, `M-10 ${y0}H610V${y1}H-10Z`, WALL, {
      flow: along(0.02),
      gap: 3.4,
      len: 16,
      wide: 1.6,
      gain: 0.35,
      tone: () => 0.04,
    });
    const r = rng(seed * 13 + 1);
    for (let y = y0, i = 0; y < y1; y += 27, i++)
      for (let x = -40 + (i % 2) * 26; x < 610; ) {
        const w = 40 + r() * 30;
        if (r() < 0.55)
          solid(
            c,
            `M${n1(x + 3)} ${y + 3}H${n1(x + w - 2)}L${n1(x + w - 4)} ${y + 25}H${n1(x + 2)}Z`,
            WALL,
            {
              flow: along(0),
              gap: 3,
              seed: round(x + 60),
              tone: () => r() * 0.02 + 0.08,
              edge: 1.6,
            },
          );
        else
          line(
            c,
            `M${n1(x + 3)} ${y + 3}H${n1(x + w - 2)}V${y + 25}H${n1(x + 2)}Z`,
            1.6,
            "#0a1028",
          );
        x += w;
      }
    solid(c, `M-10 ${y0 - 14}H610V${y0 + 5}H-10Z`, WALL, {
      flow: along(0),
      tone: () => 0.24,
    });
  };
  function ivy(c, pts, seed, size = 11) {
    const r = rng(seed * 7 + 2),
      b = new Bins(),
      tone = ramp(JADE);
    line(c, poly(pts, true), 3.4);
    for (const [x, y] of pts)
      for (let i = 0; i < 7; i++) {
        const px = x + (r() - 0.5) * size * 3.4,
          py = y + (r() - 0.5) * size * 3,
          a = r() * TAU,
          s = size * (0.7 + r() * 0.6),
          t = 0.25 + r() * 0.45;
        cut(
          b.get(INK),
          px - cos(a) * 2,
          py - sin(a) * 2,
          a,
          s * 1.35,
          s * 0.62,
          0,
        );
        cut(b.get(tone(round(t * 7) / 7)), px, py, a, s, s * 0.42, 0);
        cut(b.get(tone(0.9)), px, py, a, s * 0.8, 0.9, 0);
        b.flush(c);
      }
  }
  // Little flags on a string, from one place to another
  const bunting = (c, a, b, n, sag, s = 1) => {
    const f = (t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t),
    ];
    line(
      c,
      poly(
        range(20, (i, t) => f(t)),
        true,
      ),
      1.8,
      "#f3dfae",
    );
    for (let i = 0; i < n; i++) {
      const [x, y] = f((i + 0.5) / n);
      solid(
        c,
        `M${n1(x - 9 * s)} ${n1(y)}H${n1(x + 9 * s)}L${n1(x)} ${n1(y + 20 * s)}Z`,
        [PINK, PAPER, BRASS, JADE][i % 4],
        { gap: 2, len: 6, edge: 1.5 },
      );
    }
  };
  art.serpent = {
    2: {
      shape: K.square,
      layers: [
        (c) => {
          air(c, NIGHT, 452, 96, { reach: 250, up: 0.88, seed: 61, stars: 36 });
          for (const [x, y, r, s] of [
            [60, 200, 62, 1],
            [150, 226, 44, 2],
            [560, 214, 58, 3],
            [350, 240, 34, 4],
            [470, 232, 46, 5],
          ])
            clump(c, x, y, r, ["#081a2c", "#123750", "#2b6570", "#7fb29a"], s, {
              light: [0.4, -0.7, 0.4],
            });
          K.moon(c, 452, 96, 40);
        },
        (c) => {
          stones(c, 246, 350, 3);
          ivy(
            c,
            range(16, (i, t) => [28 + sin(t * 8) * 18, 240 + t * 110]),
            1,
            12,
          );
          ivy(
            c,
            range(12, (i, t) => [520 + sin(t * 7) * 22, 240 + t * 90]),
            2,
            12,
          );
          under([[300, 440, 420, 0.5]], 0.04, () =>
            land(c, (x) => 336 + 4 * sin(x / 40), JADE, {
              lift: 0.42,
              deep: 330,
              seed: 5,
            }),
          );
          under([[300, 420, 330, 0.35]], 0, () => {
            solid(c, ring(300, 456, 286, 134), WALL, {
              flow: (x, y) => atan2((y - 456) * 2.1, x - 300) + PI / 2,
              tone: () => 0.14,
              edge: 3,
            });
            for (let i = 0; i < 26; i++) {
              const a = (i / 26) * TAU,
                [ca, sa] = [cos(a), sin(a)];
              line(
                c,
                `M${n1(300 + ca * 254)} ${n1(448 + sa * 110)}L${n1(300 + ca * 286)} ${n1(456 + sa * 134)}`,
                2.2,
                "#0a1028",
              );
            }
            solid(
              c,
              ring(300, 448, 254, 110),
              ["#071230", "#12305a", "#2a6280", "#7dbdb4", "#f1f1cc"],
              {
                flow: (x, y) => sin(x / 26 + y / 6) * 0.13,
                gap: 3,
                len: 24,
                wide: 1.4,
                gain: 0.3,
                edge: 3,
                tone: (x, y) =>
                  0.1 +
                  0.42 *
                    Math.exp(-(((x - 300) / 110) ** 2) - ((y - 446) / 60) ** 2),
              },
            );
          });
          for (const [x, y, s] of [
            [112, 430, 1],
            [142, 462, 0.7],
            [486, 486, 1],
            [470, 408, 0.7],
          ]) {
            solid(
              c,
              `M${x} ${y}L${x + 30 * s} ${y - 5 * s}A32 ${13} 0 1 1 ${x + 22 * s} ${y - 9 * s}Z`.replace(
                /A32 13/,
                `A${32 * s} ${13 * s}`,
              ),
              JADE,
              { gap: 2.2, len: 9, tone: () => 0.1 },
            );
          }
          at(c, 112, 424, 0, 1, () =>
            range(5, (i) =>
              solid(
                c,
                `M0 0C${(i - 2) * 9 - 5} -8 ${(i - 2) * 10} -20 ${(i - 2) * 8} -24C${(i - 2) * 12 + 5} -14 6 -4 0 0Z`,
                PINK,
                { gap: 1.8, len: 6, edge: 1.4 },
              ),
            ),
          );
        },
        (c) => {
          for (const [x, y, l, q, s] of [
            [34, 612, 110, 0.7, 1],
            [84, 622, 84, -0.5, 2],
            [560, 614, 112, -0.7, 3],
            [508, 624, 76, 0.5, 4],
          ])
            fern(c, x, y, l, q, JADE, s);
        },
      ],
      sky(c, cast, show) {
        K.moonlit(c, show, 452, 96, 40);
        // Three candles, going past on the other side
        const x = show.still ? 250 : 150 + ((show.time * 9) % 330);
        const late = (1 - ease(show.pop - 0.7)) * 70;
        c.save();
        c.beginPath();
        c.rect(0, 0, 600, 236);
        c.clip();
        range(3, (i) => {
          const px = x + i * 26,
            y =
              214 +
              late -
              (i === 1) * 9 +
              (show.time ? abs(sin(show.time * 3 + i * 0.4)) * -3 : 0);
          line(c, `M${px} 250V${y}`, 9);
          line(c, `M${px} 250V${y}`, 6, ["#ff9fb0", "#fff0c4", "#a5d8cb"][i]);
          K.glow(c, px, y - 8, 36, 0.6);
          flame(c, px, y - 2, 1.2, show.time);
        });
        c.restore();
      },
      live(c, { hero }, show) {
        const t = K.since(show, "pond"),
          k = t < 3 ? 1 - t / 3 : 0;
        c.strokeStyle = "#e9f2cf";
        for (let i = 0; i < 4; i++) {
          const q = show.time ? (show.time * 0.16 + i / 4) % 1 : i / 4;
          c.globalAlpha = (1 - q) * (0.35 + k * 0.5) * ease(show.pop - 0.5);
          c.lineWidth = 1.6 + k * 1.6;
          c.beginPath();
          c.ellipse(300, 446, 60 + q * 185, (60 + q * 185) * 0.42, 0, 0, 7);
          c.stroke();
        }
        c.globalAlpha = 1;
        actor(c, hero, 300, 424, 500, show, "hero", 0.4, {
          sy: 0.62,
          tilt: show.time ? sin(show.time * 0.7) * 0.035 : 0,
        });
        const up = K.spring(show.pop, 0.6);
        if (up > 0.02)
          at(
            c,
            300 + (k ? sin(t * 16) * 7 * k : 0),
            428 - K.jump(K.since(show, "hero")),
            0,
            [up * 1.06, up * 0.7],
            () => {
              stamp(c, "pond moon", [-180, -180, 360, 360], (g) =>
                K.moon(g, 0, 0, 74),
              );
              // It breaks up a little where the water moves.
              for (let i = 0; i < 5; i++) {
                const y = 14 + i * 14,
                  w = Math.sqrt(max(0, 74 * 74 - y * y)) * 0.9;
                line(
                  c,
                  `M${n1(-w + (show.time ? sin(show.time * 1.4 + i * 2) * 8 : 0))} ${y}q${n1(w * 0.5)} -5 ${n1(w)} 0t${n1(w * 0.8)} 0`,
                  2.6,
                  i % 2 ? "#2a628099" : "#fffbe9",
                );
              }
            },
          );
        K.fireflies(c, show.time, 6, 300, 560);
      },
      spots: {
        pond: [300, 428, 62],
        moon: [452, 96, 46],
        hero: [300, 440, 170],
      },
      says: { pond: ["You’ve got me."], moon: ["Nobody guards me, dear."] },
    },
    3: {
      shape: K.square,
      layers: [
        (c) =>
          air(c, NIGHT, 300, 330, { reach: 250, up: 0.8, seed: 63, stars: 40 }),
        (c) => {
          // Through the arch: hedges, and a light that nobody has mentioned
          under([[300, 330, 160, 0.9]], 0, () => {
            solid(
              c,
              "M190 180H410V460H190Z",
              ["#0b1a34", "#4d2a55", "#a8506a", "#f3a274", "#ffe6b0"],
              {
                flow: (x, y) => atan2(y - 330, x - 300) + PI / 2,
                tone: (x, y) => 0.4 - hypot(x - 300, y - 330) / 220,
                gain: 0.3,
              },
            );
            for (const [x, y, w, h] of [
              [190, 372, 84, 60],
              [326, 372, 90, 60],
              [186, 402, 66, 60],
              [348, 402, 70, 60],
            ])
              solid(
                c,
                `M${x} ${y + h}V${y + 8}Q${x + w / 2} ${y - 6} ${x + w} ${y + 8}V${y + h}Z`,
                JADE,
                { mess: 1.5, len: 8, gap: 2.4 },
              );
            solid(c, "M274 470L290 396H312L330 470Z", GRAVEL, {
              flow: along(0),
            });
          });
          c.save();
          c.beginPath();
          c.rect(-10, 100, 620, 380);
          c.moveTo(214, 480);
          c.lineTo(214, 300);
          c.bezierCurveTo(214, 184, 386, 184, 386, 300);
          c.lineTo(386, 480);
          c.closePath();
          c.clip("evenodd");
          under([[300, 330, 270, 0.62]], 0.02, () => stones(c, 140, 470, 5));
          c.restore();
          // The arch itself, stone by stone
          under([[300, 340, 240, 0.7]], 0, () => {
            for (let i = 0; i < 11; i++) {
              const a = PI + (i / 11) * PI + 0.012,
                b = a + PI / 11 - 0.024,
                p = (q, r) => [300 + cos(q) * r, 296 + sin(q) * r * 1.02];
              solid(c, poly([p(a, 84), p(a, 118), p(b, 118), p(b, 84)]), WALL, {
                flow: along((a + b) / 2),
                tone: () => 0.2,
                seed: i + 2,
              });
            }
            for (const x of [182, 384])
              for (let y = 298; y < 460; y += 41)
                solid(c, `M${x} ${y}h34v39h-34Z`, WALL, {
                  flow: along(0),
                  tone: () => 0.2,
                  seed: y,
                });
          });
          bunting(c, [404, 262], [470, 236], 4, 10, 1.1);
          ivy(
            c,
            range(30, (i, t) => [
              168 + 264 * t,
              206 - sin(t * PI) * 62 + sin(t * 20) * 7,
            ]),
            4,
            13,
          );
          ivy(
            c,
            range(18, (i, t) => [430 + sin(t * 6) * 18, 220 + t * 220]),
            5,
            13,
          );
          ivy(
            c,
            range(14, (i, t) => [166 - sin(t * 5) * 16, 214 + t * 120]),
            6,
            13,
          );
          ivy(
            c,
            range(16, (i, t) => [-6 + t * 130, 132 + sin(t * 7) * 14]),
            7,
            12,
          );
        },
        (c) => {
          under([[300, 430, 330, 0.7]], 0, () => {
            land(c, (x) => 462 + 5 * sin(x / 50), JADE, {
              lift: 0.46,
              deep: 200,
              seed: 8,
            });
            solid(
              c,
              "M214 464C216 500 160 560 100 620H500C450 560 386 500 386 464Z",
              GRAVEL,
              {
                flow: (x) => (x - 300) / 900,
                len: 13,
                gap: 3.4,
                wide: 2,
                gain: 0.3,
                tone: (x, y) => 0.42 - (y - 460) / 300,
                edge: 2,
              },
            );
          });
        },
      ],
      sky(c, cast, show) {
        const x = show.still ? 470 : 440 + sin(show.time * 0.3) * 60,
          y = 214 + (1 - ease(show.pop - 0.8)) * 130;
        c.save();
        c.beginPath();
        c.rect(0, 0, 600, 130);
        c.clip();
        at(c, x, y, 0, 0.78, () =>
          stamp(c, "cake", [-104, -184, 208, 204], cake),
        );
        candles(c, x, y, 0.78, show);
        c.restore();
      },
      far(c, cast, show) {
        K.glow(
          c,
          300,
          350,
          130,
          0.45 + (show.time ? sin(show.time * 1.9) * 0.05 : 0),
        );
        // The gate opens. Somebody shuts it.
        const t = K.since(show, "gate"),
          w =
            1 -
            (t < 1.5
              ? ease(t / 1.2) * 0.72
              : t < 1.75
                ? 0.72 * (1 - (t - 1.5) * 4)
                : 0);
        for (const s of [1, -1])
          at(c, 300 - s * 82, 0, 0, [s * (s > 0 ? w : 1), 1], () =>
            stamp(c, "gate", [-4, 230, 90, 236], (g) => {
              const bars =
                "M3 464V300M22 464V262M41 464V240M60 464V230M79 464V226M0 320H82M0 440H82M0 306C10 262 44 226 82 222M22 380a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0 -19 0M41 380a9.500 9.500 0 1 0 19 0a9.500 9.500 0 1 0 -19 0";
              line(g, bars, 5.6);
              line(g, bars, 2.2, "#4d6c84");
            }),
          );
      },
      live(c, { hero, pal }, show) {
        actor(c, hero, 142, 420, 316, show, "hero", 0.4);
        const up = K.spring(show.pop, 0.55),
          t = K.since(show, "pot");
        if (up > 0.02)
          at(
            c,
            142,
            486 - K.jump(K.since(show, "hero")),
            t < 1 ? sin(t * 26) * 0.09 * (1 - t) : 0,
            [up, up],
            () =>
              stamp(c, "pot", [-70, -150, 140, 160], (g) => {
                for (const [q, l, s] of [
                  [-0.8, 74, 1],
                  [0.1, 84, 2],
                  [0.9, 70, 3],
                ])
                  fern(g, 0, -66, l, q, JADE, s);
                solid(g, "M-40 -72H40L30 0Q0 7 -30 0Z", CLAY, {
                  flow: along(0),
                });
                solid(g, "M-47 -84Q0 -76 47 -84V-62Q0 -54 -47 -62Z", CLAY, {
                  flow: along(0),
                  tone: () => 0.12,
                });
                for (const [x, y] of [
                  [-22, -118],
                  [16, -128],
                  [34, -104],
                ]) {
                  range(5, (i) =>
                    dot(
                      g,
                      ring(x + cos(i * 1.257) * 7, y + sin(i * 1.257) * 7, 6.2),
                      INK,
                    ),
                  );
                  range(5, (i) =>
                    solid(
                      g,
                      ring(
                        x + cos(i * 1.257) * 6.5,
                        y + sin(i * 1.257) * 6.5,
                        4.8,
                      ),
                      PINK,
                      { gap: 1.6, len: 4, edge: 0 },
                    ),
                  );
                  dot(g, ring(x, y, 3.4), "#ffd876");
                }
              }),
          );
        // One small jump, and then another that was not meant
        const j = (a, d, h) =>
            show.pop > a && show.pop < a + d
              ? sin(((show.pop - a) / d) * PI) * h
              : 0,
          hop = show.still
            ? 26
            : j(1.6, 0.6, 34) +
              j(2.7, 0.35, 13) +
              j(6.2, 0.6, 30) +
              j(7.2, 0.3, 9);
        K.stand(c, pal, K.at(456, 536, 246), show, "pal", 0.85, { hop });
        if (hop > 4)
          for (let i = 0; i < 7; i++) {
            const a = PI * (1.08 + i * 0.14),
              q = 138 + hop * 0.5;
            dot(
              c,
              spark(456 + cos(a) * q, 420 + sin(a) * q * 0.94, 5 + (i % 2) * 5),
              i % 2 ? "#ffd876" : "#ffb3c0",
            );
          }
        K.fireflies(c, show.time, 5, 330, 560);
      },
      spots: {
        pot: [142, 432, 52],
        hero: [142, 420, 140],
        pal: [456, 420, 110],
        gate: [300, 330, 70],
        flags: [440, 250, 34],
      },
      says: {
        pot: ["I’m just a pot."],
        gate: ["Not yet!"],
        flags: ["You didn’t see that."],
      },
    },
  };
  // A maze a finger can solve: six by six, with one room in the middle.
  const CELL = 97,
    HEART = [1, 2].flatMap((r) => [2, 3].map((q) => r * 6 + q)),
    MAZE = (() => {
      const r = rng(77),
        gone = new Set(), // walls that are not there, as "a b"
        home = range(36, (i) => i),
        root = (i) => (home[i] === i ? i : root(home[i])),
        open = (a, b) => {
          gone.add(`${a} ${b}`);
          home[root(b)] = root(a);
        },
        all = range(36, (i) =>
          [i % 6 < 5 && [i, i + 1], i < 30 && [i, i + 6]].filter(Boolean),
        ).flat();
      for (const [a, b] of all)
        if (HEART.includes(a) && HEART.includes(b)) open(a, b);
      for (const a of [24, 25, 26, 27, 28]) open(a, a + 1);
      for (const [a, b] of all
        .map((e) => [r(), e])
        .sort((p, q) => p[0] - q[0])
        .map((e) => e[1]))
        if (root(a) !== root(b)) open(a, b);
      const walls = all.filter(([a, b]) => !gone.has(`${a} ${b}`)),
        // From the gate at the bottom left to the room in the middle
        came = { 30: -1 },
        line = [30];
      for (const a of line)
        for (const b of [a - 6, a - 1, a + 1, a + 6])
          if (!(b in came) && gone.has(`${min(a, b)} ${max(a, b)}`))
            line.push(((came[b] = a), b));
      const way = [];
      for (let a = line.find((i) => HEART.includes(i)); a >= 0; a = came[a])
        way.push(a);
      return { walls, way: way.reverse() };
    })(),
    mid = (i) => [
      9 + ((i % 6) + 0.5) * CELL,
      9 + (Math.floor(i / 6) + 0.5) * CELL,
    ];
  const guest = (c, id, x, y, s, hat = 1) => {
    const g = Creatures.list.find((l) => l.id === id),
      [hx, hy] = {
        cat: [200, 80],
        owl: [200, 70],
        snail: [222, 84],
        jellyfish: [200, 46],
        swan: [117, 58],
        koi: [186, 30],
      }[id];
    dot(
      c,
      `M${x - s * 0.34} ${y + s * 0.42}a${s * 0.34} ${s * 0.06} 0 1 0 ${s * 0.68} 0a${s * 0.34} ${s * 0.06} 0 1 0 ${-s * 0.68} 0Z`,
      "#04101a99",
    );
    Creatures.paint(c, id, x, y, s, K.ink(g), 1);
    if (hat)
      partyHat(
        c,
        x + ((hx - 200) * s) / 400,
        y + ((hy - 200) * s) / 400 + 2,
        s / 130,
        0.08,
      );
  };
  const partyHat = (c, x, y, s, a = 0) =>
    at(c, x, y, a, s, () => {
      solid(c, "M-17 2L0 -42L17 2Q0 8 -17 2Z", PINK, {
        flow: along(0.5),
        gap: 2,
        len: 8,
      });
      line(c, "M-13 -8L9 -16M-9 -20L5 -26", 3, "#ffd876");
      solid(c, ring(0, -43, 6), BRASS, { gap: 1.7, len: 4, edge: 1.5 });
    });
  const wrap = (c) => {
    solid(
      c,
      "M-54 -166C-30 -186 34 -186 56 -164C66 -120 92 -60 104 -8C92 6 84 -8 70 2C56 14 44 -6 26 4C8 14 -10 -6 -28 6C-44 14 -58 -6 -74 2C-86 8 -98 6 -104 -6C-92 -60 -66 -120 -54 -166Z",
      ["#0b2a24", "#1b5a48", "#3f9170", "#9ccf9a", "#eef0b8"],
      {
        flow: (x) => PI / 2 + x / 190,
        len: 20,
        gap: 2.8,
        tone: (x, y) => sin(x / 8 + y / 60) * 0.16,
      },
    );
    // Somebody has pinned leaves on it.
    const r = rng(4);
    for (let i = 0; i < 16; i++)
      at(c, (r() - 0.5) * 120, -150 + r() * 130, r() * 6, 1, () =>
        solid(c, "M-11 0Q0 -9 11 0Q0 9 -11 0Z", JADE, {
          gap: 1.8,
          len: 6,
          edge: 1.4,
        }),
      );
  };
  Object.assign(art.serpent, {
    4: {
      shape: K.arch,
      layers: [
        (c) => {
          under(
            [
              [300, 205, 240, 1],
              [58, 330, 130, 0.6],
              [540, 540, 150, 0.6],
              [446, 60, 130, 0.5],
              [210, 560, 130, 0.5],
            ],
            0.17,
            () => {
              solid(c, "M-10 -10H610V610H-10Z", GRAVEL, {
                gap: 4,
                len: 8,
                mess: 3,
                wide: 1.8,
                gain: 0.3,
                edge: 0,
                tone: () => 0.12,
              });
              const T = 13,
                seg = ([a, b], dy, up) => {
                  const [x, y] = mid(b),
                    h = CELL / 2;
                  return b - a === 1
                    ? `M${x - h - T} ${y - h - T + dy}H${x - h + T}V${y + h + T + up}H${x - h - T}Z`
                    : `M${x - h - T} ${y - h - T + dy}H${x + h + T}V${y - h + T + up}H${x - h - T}Z`;
                },
                edge =
                  "M-20 -20H620V22H-20ZM-20 578H620V620H-20ZM-20 -20H22V620H-20ZM578 -20H620V620H578Z";
              c.save();
              c.translate(12, 22);
              dot(
                c,
                MAZE.walls.map((w) => seg(w, -4, 0)).join(""),
                "#0b142a88",
              );
              c.restore();
              const side = MAZE.walls.map((w) => seg(w, 0, 15)).join("") + edge,
                top = MAZE.walls.map((w) => seg(w, -6, 0)).join("") + edge;
              line(c, side, 4);
              solid(c, side, ["#020b0a", "#06201a", "#0f3a2c", "#1f5a40"], {
                flow: upright,
                len: 9,
                gap: 3,
                edge: 0,
                mess: 0.8,
              });
              line(c, top, 3.4);
              solid(c, top, JADE, {
                flow: along(0),
                mess: 3,
                len: 9,
                gap: 3,
                wide: 1.9,
                edge: 0,
                tone: () => 0.14,
                gain: 0.7,
              });
            },
          );
          for (const [x, y] of [
            [58, 330],
            [540, 540],
            [446, 62],
            [210, 566],
          ]) {
            K.glow(c, x, y - 18, 56, 0.6);
            line(c, `M${x} ${y + 24}V${y - 8}`, 4);
            at(c, x, y - 34, 0, 1.05, () => Scene.kit.lantern(c, 0, 0, 1, 1));
          }
          // The way there
          const steps = MAZE.way.map(mid);
          c.setLineDash([1, 12]);
          line(c, poly(steps, true), 6.5, "#1a1020cc");
          c.setLineDash([]);
          for (const [id, i, s] of [
            ["snail", 11, 66],
            ["cat", 4, 70],
            ["owl", 23, 68],
            ["jellyfish", 7, 62],
            ["koi", 33, 62],
          ])
            guest(c, id, mid(i)[0], mid(i)[1] - 6, s);
          // A tail, behind the wrong hedge
          c.save();
          c.beginPath();
          c.rect(380, 380, 200, 101);
          c.clip();
          at(c, 512, 506, 0, 0.62, () => Scene.kit.fox(c, { part: "tail" }));
          c.restore();
        },
      ],
      live(c, { hero, pal }, show) {
        const [mx, my] = [300, 250],
          t = K.since(show, "cloth"),
          tug =
            (t < 1.4 ? sin(t * 9) * (1.4 - t) * 0.07 : 0) +
            (show.time
              ? 0.012 * sin(show.time * 2) +
                max(0, sin(show.time * 0.8)) ** 18 * 0.05
              : 0),
          up = K.spring(show.pop, 0.3);
        K.glow(c, 300, 205, 150, 0.4);
        if (up > 0.02) {
          at(c, mx, my, 0, [0.52, 0.52 * up], () =>
            stamp(c, "cake", [-104, -184, 208, 204], cake),
          );
          at(c, mx + tug * 30, my - 24, tug, [0.44, 0.41 * up], () =>
            stamp(c, "wrap", [-112, -190, 224, 210], wrap),
          );
          candles(c, mx, my, 0.52, show);
        }
        // Along the lane, one behind the other
        const go = show.still ? 1 : ease((show.pop - 0.6) / 3.6),
          far = (1 - go) * 175,
          hop = (s) => (go < 1 ? abs(sin(far / 17 + s)) * 9 : 0);
        for (const [who, x] of [
          [pal, 124],
          [hero, 312],
        ]) {
          if (x > 200) K.glow(c, x + far, 430, 84, 0.6);
          K.stand(
            c,
            who,
            K.at(x + far, 477, 122),
            show,
            x === 124 ? "pal" : "hero",
            0.4,
            { hop: hop(x) },
          );
        }
        const hush = K.since(show, "hedge");
        if (hush < 1.2)
          for (let i = 0; i < 9; i++)
            at(
              c,
              460 + i * 9 + sin(i * 5) * 12,
              412 - hush * 50 * (0.6 + (i % 3) * 0.4) + hush * hush * 60,
              i + hush * 5,
              1,
              () =>
                dot(
                  c,
                  "M-7 0Q0 -6 7 0Q0 6 -7 0Z",
                  i % 2 ? "#4f9a68" : "#1f5a40",
                ),
            );
      },
      spots: {
        cloth: [300, 205, 54],
        pal: [124, 425, 58],
        hero: [312, 425, 58],
        hedge: [500, 400, 60],
      },
      says: { cloth: ["I am a hedge."], hedge: ["Shh!"] },
    },
  });
  // A rocket, opened into a flower
  const burst = (c, key, inks) =>
    stamp(c, key, [-84, -84, 168, 168], (g) => {
      const b = new Bins(),
        tone = ramp(inks);
      for (const [n, a0, a1, t] of [
        [22, 30, 74, 0.5],
        [22, 22, 54, 0.75],
        [16, 10, 34, 0.98],
      ])
        for (let i = 0; i < n; i++) {
          const a = ((i + (n > 20 && t > 0.6 ? 0.5 : 0)) / n) * TAU,
            r1 = a1 * (0.86 + (i % 2) * 0.14);
          cut(b.get(tone(t)), cos(a) * a0, sin(a) * a0, a, r1 - a0, 4.4, 2);
          if (t < 0.9)
            dot(g, spark(cos(a) * (r1 + 5), sin(a) * (r1 + 5), 5), inks.at(-2));
        }
      b.flush(g);
      dot(g, spark(0, 0, 15), "#fffdf0");
    });
  const ROCKETS = [
    [62, 62, 0.72, 0],
    [212, 60, 0.6, 1],
    [548, 62, 0.66, 1],
    [62, 286, 0.74, 1],
    [208, 292, 0.62, 0],
    [552, 316, 0.74, 0],
    [300, 356, 0.5, 1],
  ];
  Object.assign(art.serpent, {
    5: {
      shape: K.square,
      layers: [
        (c) =>
          air(c, NIGHT, 390, 560, {
            reach: 250,
            up: 0.74,
            down: 0.1,
            seed: 65,
            stars: 0,
          }),
        (c) => {
          under([[410, 450, 330, 0.75]], 0.06, () => {
            for (const [x, s, y, id] of [
              [232, 66, 432, "owl"],
              [552, 70, 428, "cat"],
              [318, 58, 436, "snail"],
            ])
              guest(c, id, x, y, s);
            // One who has not heard yet that it is over
            guest(c, "jellyfish", 34, 458, 62, 0);
            for (const [y, h, s] of [
              [446, 90, 1],
              [476, 90, 2],
            ]) {
              const r = rng(s * 40);
              let d = `M-10 ${y + h}V${y}`;
              for (let x = -10; x < 610; x += 31)
                d += `Q${x + 15} ${n1(y - 14 - r() * 8)} ${x + 31} ${n1(y + r() * 5)}`;
              solid(c, `${d}V${y + h}Z`, JADE, {
                flow: along(0.6),
                mess: 2.6,
                len: 10,
                gap: 3,
                wide: 1.8,
                seed: s,
                gain: 0.7,
              });
            }
            solid(c, "M-10 528Q300 506 610 528V620H-10Z", GRAVEL, {
              flow: along(0),
              mess: 0.6,
              len: 12,
              gap: 3.4,
              gain: 0.3,
              tone: (x, y) => 0.24 - (y - 510) / 260,
            });
          });
          bunting(c, [-6, 398], [236, 404], 9, 26);
          bunting(c, [236, 404], [606, 392], 13, 34);
          fox(c, 116, 556, 0.66);
          partyHat(c, 126, 440, 0.92, 0.16);
        },
      ],
      sky(c, cast, show) {
        const p = show.still ? 1 : show.progress,
          t = show.still ? 9 : (p - 0.95) * 3.2 + max(0, show.pop - 4.15);
        // Everything at once
        if (p > 0.95) {
          ROCKETS.forEach(([x, y, s, k], i) => {
            const q = t - (i % 4) * 0.13,
              big = 1 - Math.exp(-max(0, q) * 3.4);
            if (big < 0.02) return;
            const slow = show.time ? sin(show.time * 0.6 + i) * 0.05 : 0;
            c.globalAlpha =
              0.62 +
              0.38 * Math.exp(-max(0, q - 0.6) * 0.8) +
              (show.time ? sin(show.time * 2 + i * 1.7) * 0.06 : 0);
            K.glow(c, x, y, 80 * s * big, 0.35);
            at(c, x, y, slow + (1 - big) * 0.5, s * big, () =>
              burst(
                c,
                `burst ${k}`,
                k
                  ? ["#a53059", "#e4628a", "#ffb3c0", "#ffe8dc"]
                  : ["#a85a18", "#eeaa3c", "#ffdf80", "#fffbe0"],
              ),
            );
            c.globalAlpha = 1;
          });
          if (show.time)
            for (let i = 0; i < 26; i++) {
              const u = (show.time * 0.16 + i * 0.137) % 1,
                [x, y] = ROCKETS[i % 7];
              c.globalAlpha = sin(u * PI) * 0.8;
              dot(
                c,
                spark(
                  x + sin(i * 4.1) * 46 + sin(show.time + i) * 5,
                  y + u * 100,
                  3 + (i % 3),
                ),
                i % 2 ? "#ffd876" : "#ffa9b6",
              );
            }
          c.globalAlpha = 1;
        }
        heavens(c, cast, show, [388, 192, 312], [136, 172, 204]);
      },
      live(c, { hero, pal }, show) {
        const t = K.since(show, "cake"),
          up = K.spring(show.pop, 0.7),
          s = 0.86;
        if (up > 0.02) {
          at(c, 410, 574, 0, [s, s * up], () =>
            stamp(c, "cake", [-104, -184, 208, 204], cake),
          );
          if (up > 0.9)
            candles(
              c,
              410,
              574,
              s,
              show,
              1 + (t < 1.6 ? sin((t / 1.6) * PI) * 1.6 : 0),
            );
        }
        K.glow(c, 256, 508, 110, 0.55);
        actor(c, hero, 256, 502, 166, show, "hero", 0.75, {
          flip: true,
          tilt: -0.2,
        });
        K.stand(c, pal, K.at(524, 582, 136), show, "pal", 0.95);
        const y = K.since(show, "bunting");
        if (y < 2)
          for (let i = 0; i < 24; i++)
            at(
              c,
              300 + (i - 12) * 21 + sin(i * 7) * 12,
              414 - y * 170 * (0.5 + (i % 4) * 0.17) + y * y * 130,
              i + y * 6,
              1,
              () =>
                dot(
                  c,
                  "M-5 -3H5V3H-5Z",
                  ["#ffa9b6", "#ffd876", "#a5d8cb"][i % 3],
                ),
            );
      },
      stars: [388, 192, 312],
      spots: {
        fox: [126, 480, 72],
        hero: [256, 508, 60],
        cake: [410, 500, 70],
        pal: [530, 530, 54],
        bunting: [330, 428, 34],
        shy: [34, 440, 30],
      },
      says: {
        cake: ["Make a wish. Quickly."],
        bunting: ["Surprise!"],
        shy: ["Is it time yet?"],
      },
    },
  });

  /* ==================== The last pages: the same places, with the lights down ==================== */
  const dimmed = (c, color = "#3c5288") => {
    c.save();
    c.globalCompositeOperation = "multiply";
    dot(c, "M0 0H600V600H0Z", color);
    c.restore();
  };
  const zs = (c, show, x, y) => {
    c.fillStyle = "#ffe9b8";
    range(3, (i) => {
      const t = (show.time * 0.2 + i / 3 + (show.time ? 0 : 0.2)) % 1;
      c.globalAlpha = sin(t * PI);
      c.font = `400 ${18 + t * 20}px ${Card.display}`;
      c.fillText("z", x + t * 50 + sin(t * 7) * 7, y - t * 90);
    });
    c.globalAlpha = 1;
  };
  const sixth = K.pictures[6];
  art.stag[6] = {
    shape: K.round,
    layers: [
      (c) => {
        glade(c, 300, 120, 5, 0.6);
        dimmed(c, "#6d86a8");
        K.moon(c, 330, 92, 40);
      },
      (c) => {
        office(c, 0.24, [[150, 330, 230, 0.7]]);
        // Together at last, on the top shelf
        dot(c, "M22 156H116V211H22Z", "#120b0a");
        thing(c, "sock", 60, 212, 0.96, -0.05);
        thing(c, "sock", 88, 212, 0.96, 0.07);
        line(c, "M60 170H92", 3, "#ffd876");
      },
    ],
    sky: (c, cast, show) => K.moonlit(c, show, 330, 92, 40),
    live(c, { hero, pal }, show) {
      const spot = [350, 340, 476],
        t = K.since(show, "hero");
      actor(
        c,
        hero,
        spot[0] + (t < 0.6 ? sin(t * 34) * 5 : 0),
        spot[1] + (show.time ? sin(show.time * 1.3) * 2 : 0),
        spot[2],
        show,
        "nobody",
        -1,
        { asleep: true },
      );
      TIPS.forEach(([x, y, long], i) =>
        lostStar(
          c,
          spot[0] + (x - 200) * 1.19,
          spot[1] + (y - 200) * 1.19,
          long * 0.8,
          show.time ? sin(show.time * 0.8 + i) * 0.04 : 0,
          12,
          show.still
            ? 0.12
            : 0.12 + 0.5 * (1 - ease((show.pop - 1.5 - i * 0.7) / 1.5)),
        ),
      );
      stamp(c, "night counter", [0, 380, 600, 220], (g) => counter(g, true));
      const s = K.since(show, "stamp"),
        thump = s < 0.7 ? -abs(sin(s * 9)) * 22 * (1 - s / 0.7) : 0,
        tk = K.since(show, "bell");
      at(c, 214, 432, 0, 1, () =>
        stamp(c, "tickets", [-40, -40, 84, 50], (g) => {
          range(6, (i) =>
            solid(
              g,
              `M${-30 + sin(i * 3) * 3} ${-i * 5}h60v-6h-60Z`,
              i % 2 ? RED : PAPER,
              { flow: along(0), gap: 1.8, edge: 1.5 },
            ),
          );
          dot(g, spark(0, -32, 6), INK);
        }),
      );
      at(c, 214, 402 + thump, 0, 1, () =>
        stamp(c, "stamp", [-26, -56, 52, 60], (g) => {
          solid(g, "M-20 0V-12H20V0Z", RED, { flow: along(0), gap: 1.8 });
          solid(
            g,
            "M-16 -12Q-5 -18 -6 -28H6Q5 -18 16 -12ZM-10 -36a10 11 0 1 1 20 0a10 11 0 1 1 -20 0Z",
            WOOD,
            { gap: 2 },
          );
        }),
      );
      if (s > 0.35 && s < 1.6) {
        c.globalAlpha = 1 - s / 1.6;
        dot(c, spark(250, 400 - s * 20, 11), "#ffd876");
        c.globalAlpha = 1;
      }
      K.stand(c, pal, K.at(126, 436, 152), show, "pal", -1);
      at(c, 470, 434, tk < 0.4 ? sin(tk * 40) * 0.06 : 0, 1.1, () => {
        bell(c, 0, 0, 1);
        stamp(c, "tea cloth", [-46, -56, 92, 64], (g) => {
          solid(
            g,
            "M-26 -36C-18 -54 18 -54 26 -36C32 -22 36 -8 40 2L26 -3L14 4L0 -2L-14 4L-27 -3L-40 3C-36 -10 -32 -22 -26 -36Z",
            PAPER,
            { flow: (x) => PI / 2 + x / 60 },
          );
          line(g, "M-32 -14Q0 -24 32 -14M-36 -6Q0 -16 36 -6", 2.4, "#bf3526");
        });
      });
      zs(c, show, 452, 262);
    },
    spots: {
      moon: [330, 92, 44],
      hero: [350, 320, 110],
      pal: [126, 370, 66],
      stamp: [214, 398, 34],
      bell: [470, 408, 38],
      socks: [76, 186, 36],
    },
    says: { stamp: ["Paid."], bell: ["tk"], socks: ["Oh! There you are."] },
  };
  art.beetle[6] = {
    shape: K.round,
    layers: [
      (c) => {
        air(c, INKY, 236, 210, {
          reach: 170,
          up: 0.42,
          down: 0.1,
          seed: 44,
          stars: 40,
          most: 330,
        });
        valley(c);
        cottage(
          c,
          444,
          344,
          1.75,
          ["#0b1c26", "#1b3d48", "#336068", "#5f8c8a"],
          ["#160f1c", "#2f1c2a", "#573240", "#8f5a56"],
        );
      },
      (c) => {
        under(
          [
            [236, 440, 280, 0.6],
            [430, 520, 150, 0.4],
          ],
          0.06,
          () =>
            land(c, (x) => 470 + 24 * ((x - 250) / 300) ** 2, HILL, {
              lift: 0.36,
              deep: 130,
              seed: 12,
              turf: 0.9,
            }),
        );
        at(c, 62, 118, 0, 0.8, () => {
          const d = "M340 484L560 474L598 528L326 540Z";
          cloth(c, d, [
            [340, 484],
            [560, 474],
            [598, 528],
            [326, 540],
          ]);
          dimmedCloth(c, d);
        });
        for (const [x, y, s] of [
          [158, 524, 1.1],
          [206, 540, -1.05],
          [262, 552, 1],
        ])
          ant(c, x, y, [s, abs(s)], 0, 2, true);
      },
    ],
    sky(c, cast, show) {
      // Down there a door opens, and closes, and a window lights. Then that goes out as well.
      const p = show.still ? 5 : show.pop,
        k = K.since(show, "door"),
        poked = k < 2.4,
        q = poked ? 1.2 + k : p,
        open = ease((q - 1.2) * 3) * ease((3.2 - q) * 3),
        lit = poked
          ? 1
          : ease((p - 3.2) * 3) * (show.still ? 1 : ease((7 - p) / 0.8));
      at(c, 444, 344, 0, 1.75, () => {
        if (lit) dot(c, "M-9 -13h5v6h-5Z", `rgba(255,216,118,${lit})`);
        line(c, "M-6.500 -13v6M-9 -10h5", 0.8);
        if (open > 0.02) {
          dot(c, `M3 0V-9a3 3 0 0 1 ${6 * open} 0V0Z`, "#ffd876");
          dot(
            c,
            `M3 0H${3 + 6 * open}L${6 + 16 * open} 16H-4Z`,
            `rgba(255,205,106,${open * 0.45})`,
          );
        }
      });
      if (open > 0.02) K.glow(c, 454, 336, 60, open * 0.8);
      if (lit > 0.02) K.glow(c, 432, 326, 36, lit * 0.5);
      if (q < 2.7 && !show.still) {
        const u = clamp(q / 2.3);
        c.globalAlpha = 1 - ease((q - 2.2) * 2.5);
        at(c, 510 - 54 * u, 350 - 4 * u, 0, 0.86, () =>
          walker(c, sin(show.time * 6) * 3),
        );
        c.globalAlpha = 1;
      }
    },
    live(c, { hero, pal }, show) {
      const t = K.since(show, "hero"),
        y = 330 + (show.time ? sin(show.time * 1.2) * 2.4 : 0);
      K.glow(c, 232, y - 116, 120, 0.26);
      actor(
        c,
        hero,
        232 + (t < 0.6 ? sin(t * 34) * 5 : 0),
        y,
        330,
        show,
        "nobody",
        -1,
        { asleep: true },
      );
      K.stand(c, pal, K.at(430, 514, 156), show, "pal", -1);
      for (const [x, k, bite] of [
        [366, 1, 0],
        [492, -1, 1],
      ])
        at(
          c,
          x,
          550 - (x > 400 ? 6 : 0),
          0,
          [0.36 * k, 0.36 * K.spring(show.pop, 0.3) + 0.001],
          () =>
            stamp(c, `half ${bite}`, [-94, -130, 188, 142], (g) => {
              loaf(g);
              lid(g);
              if (bite) {
                g.globalCompositeOperation = "destination-out";
                dot(
                  g,
                  `${ring(-80, -60, 26)}${ring(-66, -28, 20)}${ring(-88, -20, 22)}`,
                  "#000",
                );
              }
            }),
        );
      zs(c, show, 296, 196);
    },
    spots: {
      door: [446, 326, 44],
      hero: [232, 340, 130],
      pal: [430, 450, 68],
      ants: [206, 532, 44],
    },
    says: { door: ["I’m back!"], ants: ["Zzz. Crumb. Zzz."] },
  };
  function dimmedCloth(c, d) {
    c.save();
    c.clip(new Path2D(d));
    dot(c, "M300 460H610V560H300Z", "#0a162a88");
    c.restore();
  }
  art.octopus[6] = {
    shape: K.round,
    layers: [
      (c, { hero }) => {
        Creatures.world(c, hero.id, 600, 600, { ...K.ink(hero), night: true });
        dimmed(c, "#5a5fa8");
        K.moon(c, 190, 112, 46);
        // A shelf at the bottom of the sea, and who has gone to sleep on it
        solid(c, "M60 512Q300 502 560 514V536Q300 526 40 536Z", WOOD, {
          flow: along(0),
          tone: () => -0.1,
        });
        solid(
          c,
          "M86 512C78 474 90 462 104 460V446H140V460C154 462 166 474 158 512Z",
          BLUE,
          { gap: 2.2 },
        );
        solid(c, "M98 450V438H146V450Z", BRASS, { flow: along(0), gap: 2 });
        solid(c, "M100 474H144V498H100Z", PAPER, { flow: along(0), gap: 2 });
        dot(c, "M112 486q6 -9 12 0t10 0q-2 8 -12 6t-10 -6Z", "#2a1530");
        gull(c, 124, 440, 0.86, "asleep");
        solid(
          c,
          "M470 512C458 490 468 470 492 472C520 472 530 492 520 512Z",
          ["#2a120a", "#5a2f1a", "#8f552c", "#d29a58"],
          { gap: 2.2 },
        );
        line(
          c,
          "M474 490Q496 502 520 488M480 472C486 446 508 446 510 472",
          3,
          "#2a120a",
        );
      },
      (c) => {
        // A window into somebody's room, a long way up
        K.glow(c, 418, 176, 130, 0.5);
        solid(c, ring(418, 176, 98), BRASS, {
          flow: (x, y) => atan2(y - 176, x - 418) + PI / 2,
          gap: 2.4,
        });
        for (let i = 0; i < 8; i++)
          solid(
            c,
            ring(
              418 + cos(i * 0.785 + 0.39) * 90,
              176 + sin(i * 0.785 + 0.39) * 90,
              4.2,
            ),
            BRASS,
            { gap: 1.5, edge: 1.4, len: 4 },
          );
        solid(
          c,
          ring(418, 176, 81),
          ["#5a2a24", "#a8583a", "#e09a58", "#ffd48a", "#fff0c4"],
          {
            flow: (x, y) => atan2(y - 130, x - 418) + PI / 2,
            edge: 3,
            tone: () => 0.1,
            round: 0.05,
          },
        );
        c.save();
        c.clip(new Path2D(ring(418, 176, 80)));
        solid(c, "M330 232H510V262H330Z", WOOD, { flow: along(0) });
        c.restore();
      },
    ],
    sky: (c, cast, show) => K.moonlit(c, show, 190, 112, 46),
    live(c, { hero, pal }, show) {
      const dip = K.since(show, "porthole"),
        t = K.since(show, "hero");
      c.save();
      c.clip(new Path2D(ring(418, 176, 79)));
      // All eight, where they can be seen
      line(
        c,
        "M334 116Q418 134 502 116M334 146Q418 164 502 146",
        1.6,
        "#5a2a24",
      );
      range(8, (i) => {
        const x = 364 + (i % 4) * 36,
          y = (i < 4 ? 132 : 162) + (i % 4 === 1 || i % 4 === 2 ? 5 : 0),
          a = show.time
            ? sin(clamp(((show.time * 0.9 - i * 0.7) % 9) / 1.4) * TAU) * 0.22
            : 0;
        at(c, x, y - 9, a, 1, () => letter(c, 0, 9, 0.29, 0, i % 4));
      });
      K.stand(c, pal, K.at(418, 244, 98), show, "pal", -1);
      if (dip < 1.2)
        dot(
          c,
          ring(418, 176, 80),
          `rgba(20,8,24,${sin((dip / 1.2) * PI) * 0.6})`,
        );
      c.restore();
      const y = 396 + (show.time ? sin(show.time * 1.2) * 3 : 0),
        x = 306 + (t < 0.6 ? sin(t * 34) * 5 : 0);
      actor(c, hero, x, y, 316, show, "nobody", -1, { asleep: true });
      const flap = K.since(show, "letter");
      letter(
        c,
        x + 76,
        y + 104 - (flap < 1 ? sin(flap * PI) * 14 : 0),
        0.82,
        0.16 + (flap < 1 ? sin(flap * 12) * 0.12 : 0),
        9,
      );
      arm(c, x + 44, y + 66, -0.62, 0.62, 1);
      zs(c, show, 246, 262);
    },
    spots: {
      moon: [190, 112, 48],
      porthole: [418, 170, 84],
      letter: [384, 500, 40],
      hero: [306, 380, 120],
      gull: [124, 420, 44],
    },
    says: {
      porthole: ["It does say eight."],
      letter: ["P.S. Goodnight."],
      gull: ["Zzz. All delivered."],
    },
  };
  const slice = (c) => {
    solid(c, "M-44 0Q0 12 44 0Q40 9 0 11Q-40 9 -44 0Z", STEEL, {
      flow: along(0),
    });
    solid(c, "M-30 -2L-28 -38L32 -32L30 0Q0 6 -30 -2Z", PAPER, {
      flow: along(0.05),
      gap: 2,
    });
    solid(c, "M-29 -24L31 -18V-12L-29 -17Z", RED, {
      flow: along(0.1),
      gap: 1.7,
    });
    solid(
      c,
      "M-32 -38Q-2 -54 34 -36L33 -26Q26 -20 20 -29Q12 -18 4 -30Q-4 -20 -12 -31Q-22 -22 -31 -30Z",
      PINK,
      { gap: 2 },
    );
    solid(c, "M-3 -44V-70H4V-44Z", BLUE, { flow: along(0.7), gap: 1.6 });
    line(c, "M.5 -70v-6", 1.6);
  };
  art.serpent[6] = {
    ...sixth,
    live(c, cast, show) {
      sixth.live.call(this, c, cast, show);
      const gold = show.still
        ? 0.35
        : max(0, 1 - ease((show.pop - 1) / 4)) +
          (K.since(show, "keyhole") < 1.8
            ? sin((K.since(show, "keyhole") / 1.8) * PI)
            : 0);
      if (gold > 0.01) {
        // Whatever is left of the light on the other side
        dot(
          c,
          "M300 345A14 14 0 0 1 308 370L314 397H286L292 370A14 14 0 0 1 300 345Z",
          `rgba(255,205,106,${min(1, gold)})`,
        );
        K.glow(c, 300, 372, 70, min(0.8, gold * 0.6));
      }
      // Next year's date, in very small writing
      at(
        c,
        342,
        402,
        0.2 + (show.time ? sin(show.time * 0.9) * 0.05 : 0),
        0.9,
        () =>
          stamp(c, "tag", [-14, -22, 34, 58], (g) => {
            line(g, "M0 -20Q4 -8 0 2", 1.6, "#ffd876");
            solid(g, "M-10 6L-5 0H6L11 6V32H-10Z", PAPER, {
              gap: 2,
              edge: 1.7,
            });
            line(g, "M-6 14h12M-6 19h9M-6 24h11", 1.2, "#8a5a34");
          }),
      );
      const t = K.since(show, "slice");
      at(c, 150, 524, t < 0.8 ? sin(t * 20) * 0.06 * (1 - t) : 0, 1.12, () =>
        stamp(c, "slice", [-50, -80, 100, 96], slice),
      );
      const smoke = poly(
        range(24, (i, u) => [
          150 + sin(u * 7 - show.time * 1.4) * 9 * u,
          436 - u * 64,
        ]),
        true,
      );
      c.globalAlpha = 0.5;
      line(c, smoke, 2.4, "#e8ecd8");
      c.globalAlpha = 1;
      // Off on tiptoe, with the banner under one arm
      const go = show.still ? 0 : (1 - ease(show.pop / 3)) * -46;
      K.stand(c, cast.pal, K.at(470 + go, 504, 112), show, "pal", -1, {
        hop: go ? abs(sin(go / 6)) * 7 : 0,
      });
      at(c, 474 + go, 494 - K.jump(K.since(show, "pal")), -0.16, 0.8, () =>
        stamp(c, "banner", [-62, -16, 124, 34], (g) => {
          solid(g, "M-54 -9H50V9H-54Z", PINK, { flow: along(0), gap: 2 });
          solid(g, "M50 -9a6 9 0 1 1 0 18a6 9 0 1 1 0 -18Z", PAPER, {
            gap: 1.8,
            len: 5,
          });
          line(g, "M-24 -9V9M20 -9V9", 3, "#ffd876");
        }),
      );
    },
    spots: {
      ...sixth.spots,
      hero: [240, 350, 96],
      keyhole: [300, 372, 34],
      slice: [150, 490, 46],
      pal: [470, 452, 54],
    },
    says: { slice: ["Same time next year?"], keyhole: ["Shh."] },
  };

  /* ==================== The first pages: where each of them is to be found ==================== */
  const DUSK = [
    "#0b1b30",
    "#1b3a55",
    "#47667a",
    "#a08a84",
    "#ec9f6a",
    "#ffe0a0",
  ];
  art.stag[1] = {
    shape: K.arch,
    layers: [
      (c) => {
        air(
          c,
          ["#0b1a22", "#153a3c", "#2f6650", "#83a35c", "#e3d47e", "#fff4bf"],
          130,
          330,
          { reach: 260, up: 0.86, down: 0.13, seed: 71, stars: 46 },
        );
        land(
          c,
          (x) => 384 - 30 * sin(x / 84 + 0.8) - 8 * sin(x / 27),
          ["#12333c", "#245553", "#4c8063", "#a9b873"],
          { turf: 0, lift: 0.6, deep: 130, seed: 3 },
        );
        land(
          c,
          (x) => 424 - 16 * sin(x / 66 + 3),
          ["#0d2a28", "#1b4a38", "#3d7147", "#9bae5a", "#ece39a"],
          { turf: 0, lift: 0.55, deep: 120, seed: 5 },
        );
      },
      (c) => {
        // The edge of the wood
        under([[200, 330, 380, 0.7]], 0.1, () => {
          for (const [x, w, l, s] of [
            [392, 26, 8, 2],
            [446, 38, 12, 4],
            [500, 30, -6, 5],
          ])
            trunk(c, x, w, SHADE, { seed: s, lean: l, foot: 500 });
          for (const [x, y, r, s] of [
            [398, 176, 50, 1],
            [470, 140, 62, 2],
            [540, 190, 66, 3],
            [452, 224, 40, 4],
          ])
            clump(c, x, y, r, SHADE, s, { light: [-0.8, -0.2, 0.4] });
          land(c, (x) => 504 - 16 * sin(x / 150) + 4 * sin(x / 31), MOSS, {
            lift: 0.46,
            deep: 150,
            seed: 9,
            turf: 0.9,
          });
          trunk(c, 566, 74, BARK, { seed: 8, lean: 14, foot: 570 });
        });
        // Which way
        under([[150, 420, 260, 0.6]], 0, () => {
          solid(c, "M96 566L99 416H111L113 566Z", WOOD, {
            flow: upright,
            gap: 2.2,
          });
          solid(c, "M44 426L172 418L196 443L174 468L46 470L56 448Z", WOOD, {
            flow: along(-0.03),
            tone: () => 0.36,
            base: 0.6,
          });
          c.fillStyle = "#1f0f0b";
          c.font = `400 25px ${Card.display}`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          at(c, 116, 446, -0.03, 1, () => c.fillText("Lost stars", 0, 0));
        });
        for (const [x, y, l, q, s] of [
          [40, 590, 90, 0.6, 1],
          [520, 596, 90, -0.7, 2],
          [566, 600, 70, -0.3, 3],
        ])
          fern(c, x, y, l, q, MOSS, s);
      },
    ],
    live(c, { hero }, show) {
      const spot = [322, 366, 370];
      // They come down out of the sky, and find their own way to a branch.
      actor(c, hero, ...spot, show, "hero", 0.4);
      const ring1 = K.since(show, "falling");
      hung(c, ...spot, show, (x, y, long, i) => {
        const t = show.still
          ? i === 1 || i === 4
            ? 0.42 + i * 0.09
            : 1
          : i % 3 === 1
            ? (show.pop * 0.13 + i * 0.17) % 1.5
            : ease((show.pop - 0.9 - i * 0.22) / 1.1);
        if (t >= 1)
          return lostStar(
            c,
            x,
            y,
            long * 0.7,
            (show.time ? sin(show.time * 1.5 + i * 1.3) * 0.08 : 0) +
              wag(show, "hero"),
            11,
            0.25,
          );
        if (t <= 0) return;
        const u = ease(t),
          [ax, ay] = [60 + i * 34, 196 - i * 17],
          px = ax + (x - ax) * u,
          py = ay + (y + 16 - ay) * u - sin(u * PI) * 62,
          back = (q) => {
            const v = max(0, u - q);
            return [
              ax + (x - ax) * v,
              ay + (y + 16 - ay) * v - sin(v * PI) * 62,
            ];
          },
          p = new Path2D();
        range(9, (k) => {
          const [a, b] = back(k * 0.03),
            [d, e] = back(k * 0.03 + 0.035);
          cut(
            p,
            a,
            b,
            atan2(e - b, d - a),
            hypot(d - a, e - b) + 5,
            3.4 - k * 0.32,
            0,
          );
        });
        c.fillStyle = "#ffe9a6";
        c.globalAlpha = min(1, u * 8);
        c.fill(p);
        K.glow(c, px, py, 44, 0.7);
        line(c, spark(px, py, 17), 3.4);
        dot(
          c,
          spark(px, py, 17 + (ring1 < 1 ? sin(ring1 * PI) * 10 : 0)),
          "#ffe28a",
        );
        dot(c, spark(px, py, 8), "#fffdf0");
        c.globalAlpha = 1;
      });
      K.fireflies(c, show.time, 5, 380, 560);
    },
    spots: {
      hero: [330, 380, 130],
      falling: [150, 170, 70],
      sign: [116, 446, 60],
    },
    says: { falling: ["Going down."], sign: ["This way. Mind the roots."] },
  };
  const up1 = (x) => 270 + x * 0.47 + 10 * sin(x / 95);
  art.beetle[1] = {
    shape: K.arch,
    layers: [
      (c) => {
        // The end of the evening: the last of the light is behind the far hills.
        air(c, DUSK, 520, 372, {
          reach: 250,
          up: 0.9,
          down: 0.16,
          seed: 72,
          stars: 26,
        });
        land(
          c,
          (x) => 392 - 34 * sin(x / 70 + 1.4) - 9 * sin(x / 23),
          ["#1b3350", "#3c566c", "#8a7a80", "#e2a37a"],
          { turf: 0, lift: 0.5, deep: 120, seed: 2 },
        );
        land(
          c,
          (x) => 436 - 12 * sin(x / 50),
          ["#0e2836", "#1e4650", "#4a6f62", "#a89a6c"],
          { turf: 0, lift: 0.5, deep: 120, seed: 3 },
        );
        for (const [x, y, s] of [
          [482, 436, 0.9],
          [520, 442, 1.1],
          [560, 440, 0.95],
        ]) {
          cottage(
            c,
            x,
            y,
            s,
            ["#1c2b3a", "#4a5560", "#8f8074", "#e0b083"],
            RED,
          );
          dot(
            c,
            `M${x - 9 * s} ${y - 13 * s}h${5 * s}v${6 * s}h${-5 * s}Z`,
            "#ffd876",
          );
        }
      },
      (c) => {
        under([[196, 280, 330, 0.95]], 0.05, () => {
          land(c, up1, HILL, {
            lift: 0.42,
            deep: 420,
            seed: 7,
            turf: 0.95,
            tone: (x, y) => sin((y - x * 0.47) / 14) * 0.05,
          });
          solid(
            c,
            "M-10 298C140 380 380 470 610 588V620H560C380 520 160 420 -10 330Z",
            ["#1b2a22", "#4a5a3c", "#93945c", "#f0e2a0"],
            {
              flow: along(0.46),
              len: 26,
              gap: 3,
              edge: 0,
              gain: 0.3,
              tone: () => 0.16,
            },
          );
          // Somebody has marked the way
          solid(
            c,
            "M92 470C90 430 98 414 118 414C138 414 146 430 146 472Q118 480 92 470Z",
            ["#13202a", "#3a4f58", "#7f9694", "#dfe6cf"],
            { flow: upright, gap: 2.2, tone: () => 0.3, base: 0.6 },
          );
          c.fillStyle = INK;
          c.font = `400 25px ${Card.display}`;
          c.textAlign = "center";
          c.fillText("Up", 118, 450);
        });
        for (const [x, y, l, q, s] of [
          [50, 560, 84, 0.7, 1],
          [250, 600, 74, -0.6, 2],
          [420, 606, 60, 0.6, 3],
        ])
          fern(c, x, y, l, q, HILL, s);
      },
    ],
    live(c, { hero }, show) {
      // Heave, and breathe, and heave
      const p = show.time ? (show.time * 0.45) % 1 : 0.4,
        s = show.time
          ? (p < 0.35 ? ease(p / 0.35) : 1 - ease((p - 0.35) / 0.65)) * 14
          : 6,
        x = 352 - s,
        y = 352 - s * 0.47,
        t = K.since(show, "moon");
      K.glow(
        c,
        x - 158,
        y - 72,
        190,
        0.6 + (t < 1.4 ? sin((t / 1.4) * PI) * 0.35 : 0),
      );
      actor(c, hero, x, y, 370, show, "hero", 0.4, { tilt: -1.13, moon: 78 });
      if (show.time)
        for (let i = 0; i < 3; i++) {
          const q = (p + i * 0.1) % 1;
          c.globalAlpha = sin(q * PI) * 0.6;
          dot(
            c,
            spark(430 + i * 24 + q * 26, up1(430 + i * 24) + 6 - q * 12, 4),
            "#e7eebc",
          );
        }
      c.globalAlpha = 1;
      const w = show.time ? (show.time * 6) % 62 : 0;
      for (let i = 0; i < 5; i++) {
        const ax = 560 - i * 62 - w;
        if (ax > 200) ant(c, ax, up1(ax) + 104, [-1, 1], 0.45);
      }
    },
    spots: {
      moon: [186, 276, 66],
      hero: [360, 350, 110],
      stone: [118, 446, 32],
    },
    says: { moon: ["Zzz."], stone: ["Up. As usual."] },
  };
  // One sheet for each arm: [x, y, lean, where its pen touches]
  const EIGHT = [
    [96, 262, -0.2],
    [66, 372, -0.08],
    [118, 478, 0.12],
    [222, 524, 0.06],
    [378, 524, -0.06],
    [482, 478, -0.12],
    [534, 372, 0.08],
    [504, 262, 0.2],
  ];
  const page1 = (c, i) => {
    solid(c, "M-31 -40L30 -41L32 39L-32 41Z", PAPER, {
      flow: along(0.03),
      tone: () => 0.14,
      edge: 2.2,
      light: [-0.3, -0.5, 0.8],
    });
    line(c, "M-23 -30q5 -4 10 0t9 0", 2, "#4a2434");
    if (i === 3) {
      // This is the good one.
      dot(c, "M0 22C-22 6 -14 -12 0 -2C14 -12 22 6 0 22Z", "#bf3526");
      line(c, "M-22 -16h40M-22 32h26", 1.6, "#4a2434");
      return;
    }
    // The others are mostly about the weather.
    solid(
      c,
      "M-17 2C-24 2 -24 -9 -15 -9C-14 -19 3 -20 6 -11C17 -14 21 2 11 2Z",
      BLUE,
      { gap: 1.8, len: 5, edge: 1.4 },
    );
    line(c, "M-12 7l-3 8M-3 7l-3 8M6 7l-3 8", 2, "#1b4c66");
    line(
      c,
      `M-22 24q6 -4 11 0t11 0t11 0M-22 32q6 -4 11 0t${4 + i} 0`,
      1.6,
      "#4a2434",
    );
  };
  art.octopus[1] = {
    shape: K.arch,
    layers: [
      (c) => {
        air(
          c,
          ["#120a1e", "#2a1838", "#4a2f58", "#7a5a78", "#c49a90", "#ffe3b8"],
          300,
          96,
          { reach: 300, up: 0.8, down: 0.14, seed: 73, stars: 0 },
        );
        // Moonlight, coming down through the water
        for (const [x, w, a] of [
          [230, 40, 0.1],
          [316, 54, 0.12],
          [390, 30, 0.08],
        ])
          dot(
            c,
            `M${x - w / 2} 0H${x + w / 2}L${x + (x - 300) * 1.4 + w * 1.6} 560H${x + (x - 300) * 1.4 - w * 1.6}Z`,
            `rgba(255,226,178,${a})`,
          );
      },
      (c) => {
        const WEED = ["#160b20", "#2b1a3a", "#4b3358", "#86627c", "#cf9f94"];
        for (const [x, y, l, q, s] of [
          [28, 540, 230, 0.25, 1],
          [70, 560, 150, -0.3, 2],
          [572, 540, 240, -0.25, 3],
          [526, 566, 150, 0.3, 4],
        ])
          fern(c, x, y, l, q, WEED, s);
        under([[300, 480, 320, 0.45]], 0.04, () =>
          land(
            c,
            (x) => 520 + 10 * sin(x / 60),
            ["#1c1020", "#46293c", "#8a5a58", "#cf9a78", "#ffe0ae"],
            { turf: 0, lift: 0.4, deep: 130, seed: 6 },
          ),
        );
        solid(
          c,
          "M270 590C264 556 274 546 286 534V520H314V534C326 546 336 556 330 590Z",
          BLUE,
          { gap: 2.2 },
        );
        solid(c, "M280 524V512H320V524Z", BRASS, { flow: along(0), gap: 2 });
        solid(c, "M282 556H318V578H282Z", PAPER, { flow: along(0), gap: 2 });
        dot(c, "M290 568q5 -6 10 0t9 0q-2 7 -10 5t-9 -5Z", "#2a1530");
      },
    ],
    live(c, { hero }, show) {
      const poked = K.since(show, "letters");
      // The sheets first, then the pens over them
      EIGHT.forEach(([x, y, a], i) => {
        const up = K.spring(show.pop, 0.5 + i * 0.12);
        if (up < 0.02) return;
        at(
          c,
          x,
          y +
            (show.time ? sin(show.time * 1.1 + i) * 3 : 0) -
            (poked < 1.6 ? max(0, sin((poked - i * 0.08) * 4)) * 16 : 0),
          a,
          up,
          () => stamp(c, `page ${i}`, [-36, -46, 72, 92], (g) => page1(g, i)),
        );
      });
      actor(c, hero, 300, 300, 420, show, "hero", 0.3);
      EIGHT.forEach(([x, y], i) => {
        if (show.pop < 1 + i * 0.12) return;
        const s = i < 4 ? 1 : -1,
          w = show.time ? sin(show.time * 6 + i * 1.7) * 4 : 0;
        at(
          c,
          x + s * 13 + w,
          y + 12 + (show.time ? sin(show.time * 1.1 + i) * 3 : 0),
          s * 0.5,
          [s * 0.86, 0.86],
          () =>
            stamp(c, "quill", [-14, -60, 40, 64], (g) => {
              solid(
                g,
                "M0 0L4 -18C-6 -34 0 -50 18 -58C24 -40 18 -26 7 -17L2 1Z",
                PAPER,
                { flow: along(-1.2), gap: 2 },
              );
              line(g, "M0 1L14 -48", 1.2, "#8a5a34");
            }),
        );
      });
      c.strokeStyle = "#ffe3b8";
      c.lineWidth = 1.6;
      for (let i = 0; i < 9; i++) {
        const t = (((show.time * 0.07 + i * 0.113) % 1) + 1) % 1;
        c.globalAlpha = sin(t * PI) * 0.6;
        c.beginPath();
        c.arc(
          200 + ((i * 83) % 210) + sin(t * 9 + i) * 8,
          500 - t * 440,
          2.5 + (i % 3) * 1.8,
          0,
          7,
        );
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    spots: {
      hero: [300, 250, 100],
      letters: [222, 524, 44],
      rain: [96, 300, 60],
    },
    says: { letters: ["This is the good one."], rain: ["Rain again. Wet."] },
  };
  const notice = (c, x, y, a, text, w) => {
    solid(c, `M${x - 2} ${y}V${y - 30}H${x + 3}V${y}Z`, WOOD, {
      flow: upright,
      gap: 1.8,
      edge: 1.5,
    });
    at(c, x, y - 40, a, 1, () => {
      solid(c, `M${-w} -13L${w} -14L${w + 1} 12L${-w - 1} 13Z`, PAPER, {
        flow: along(0),
        tone: () => 0.12,
        gap: 2.2,
      });
      c.fillStyle = "#4d1431";
      c.font = `400 17px ${Card.display}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, 0, 0);
    });
  };
  art.serpent[1] = {
    shape: K.arch,
    layers: [
      (c) =>
        air(c, NIGHT, 300, 80, { reach: 230, up: 0.7, seed: 74, stars: 30 }),
      (c) => {
        under([[300, 270, 300, 0.6]], 0.04, () => {
          stones(c, 104, 470, 9);
          for (let i = 0; i < 13; i++) {
            const a = PI + (i / 13) * PI + 0.012,
              b = a + PI / 13 - 0.024,
              p = (q, r) => [300 + cos(q) * r, 270 + sin(q) * r];
            solid(c, poly([p(a, 158), p(a, 194), p(b, 194), p(b, 158)]), WALL, {
              flow: along((a + b) / 2),
              tone: () => 0.18,
              seed: i + 2,
            });
          }
          for (const x of [106, 458])
            for (let y = 272; y < 440; y += 43)
              solid(c, `M${x} ${y}h36v41h-36Z`, WALL, {
                flow: along(0),
                tone: () => 0.18,
                seed: y,
              });
          // A door, and it is shut.
          const door = "M142 448V270A158 158 0 0 1 458 270V448Z";
          solid(
            c,
            door,
            ["#160b14", "#40202a", "#7c4438", "#b9764a", "#f0bd78"],
            {
              flow: (x, y) => PI / 2 + sin(y / 40 + x / 9) * 0.05,
              len: 30,
              gap: 3,
              wide: 1.6,
              gain: 0.5,
              tone: (x) => (abs(((x - 142) % 45.2) - 1) < 3 ? -0.4 : 0.06),
            },
          );
          c.save();
          c.clip(new Path2D(door));
          for (const y of [204, 412])
            solid(
              c,
              `M142 ${y - 9}H262Q282 ${y - 9} 284 ${y}Q282 ${y + 9} 262 ${y + 9}H142Z`,
              STEEL.slice(0, 3),
              { flow: along(0), gap: 2.2, tone: () => -0.1 },
            );
          c.restore();
        });
        ivy(
          c,
          range(26, (i, t) => [96 - sin(t * 9) * 16, 130 + t * 320]),
          11,
          13,
        );
        ivy(
          c,
          range(24, (i, t) => [508 + sin(t * 8) * 16, 120 + t * 300]),
          12,
          13,
        );
        ivy(
          c,
          range(26, (i, t) => [
            130 + t * 330,
            92 - sin(t * PI) * 26 + sin(t * 17) * 7,
          ]),
          13,
          12,
        );
        // Light, and one paper streamer that did not get in in time
        solid(c, "M146 444H454V451H146Z", ["#e8703a", "#ffc65a", "#fff0b0"], {
          flow: along(0),
          gap: 1.8,
          edge: 0,
        });
        wash(c, 300, 452, 190, 60, "#ffc65a", 0.5);
      },
      (c) => {
        under([[300, 450, 250, 0.8]], 0.03, () => {
          for (const [i, [x, y, h]] of [
            [104, 450, 36],
            [62, 486, 40],
            [12, 526, 80],
          ].entries()) {
            solid(c, `M${x} ${y + 8}H${600 - x}V${y + h}H${x}Z`, WALL, {
              flow: along(0),
              gap: 3,
              len: 18,
              tone: () => -0.12,
              seed: i + 3,
            });
            solid(
              c,
              `M${x + 12} ${y - 6}H${588 - x}L${604 - x} ${y + 12}H${x - 4}Z`,
              WALL,
              {
                flow: along(0),
                gap: 2.6,
                len: 18,
                tone: () => 0.26,
                seed: i + 6,
              },
            );
          }
          // Some of the moss
          for (const [x, y, w, s] of [
            [84, 494, 104, 1],
            [398, 456, 84, 2],
            [350, 536, 170, 3],
            [30, 534, 90, 4],
          ]) {
            const r = rng(s * 17);
            let d = `M${x} ${y}Q${x + w / 2} ${y - 17} ${x + w} ${y}`;
            for (let k = 5; k > 0; k--)
              d += `Q${n1(x + ((k - 0.5) * w) / 5)} ${n1(y + 14 + r() * 16)} ${n1(x + ((k - 1) * w) / 5)} ${n1(y + 5)}`;
            solid(c, `${d}Z`, JADE, {
              mess: 1.4,
              len: 7,
              gap: 2.2,
              tone: () => 0.16,
            });
          }
        });
        solid(
          c,
          "M356 448C372 462 344 474 364 486C382 498 352 508 372 520L382 516C366 506 394 496 374 482C358 470 384 460 368 446Z",
          PINK,
          { flow: along(1), gap: 1.9, len: 6 },
        );
        notice(c, 134, 490, -0.06, "Guarded", 37);
        notice(c, 444, 536, 0.05, "Also guarded", 54);
      },
    ],
    live(c, { hero }, show) {
      K.glow(
        c,
        300,
        300,
        150,
        0.36 + (show.time ? sin(show.time * 1.7) * 0.05 : 0),
      );
      actor(c, hero, 300, 300, 330, show, "hero", 0.5);
      if (show.pop < 1) return;
      // Something is going on in there.
      const y = 300 + 5 - K.jump(K.since(show, "hero")),
        t = K.since(show, "keyhole"),
        lit =
          0.75 +
          (show.time
            ? sin(show.time * 5) * 0.1 + sin(show.time * 1.3) * 0.12
            : 0.1);
      at(c, 300 + show.lean * 9, y, 0, 0.825, () => {
        dot(
          c,
          "M0 -28A14 14 0 0 1 8 -2L14 27H-14L-8 -2A14 14 0 0 1 0 -28Z",
          `rgba(255,214,120,${min(1, lit)})`,
        );
        // Somebody goes past.
        const q = show.time ? (show.time * 0.22) % 1 : 0;
        if (q > 0.75) {
          c.save();
          c.clip(
            new Path2D(
              "M0 -28A14 14 0 0 1 8 -2L14 27H-14L-8 -2A14 14 0 0 1 0 -28Z",
            ),
          );
          dot(c, ring(-30 + (q - 0.75) * 240, 6, 9, 24), "#3a1428");
          c.restore();
        }
      });
      K.glow(c, 300, y, 60 + (t < 1.5 ? sin((t / 1.5) * PI) * 80 : 0), 0.55);
      K.fireflies(c, show.time, 4, 300, 560);
    },
    spots: {
      keyhole: [300, 304, 36],
      hero: [300, 300, 130],
      steps: [134, 460, 50],
      moss: [444, 505, 60],
    },
    says: {
      keyhole: ["No idea."],
      steps: ["Halt. Steps."],
      moss: ["This moss is taken."],
    },
  };

  // The first moment of a page is as smooth as the rest: every stamp is cut while the page before is being read.
  for (const id of ["stag", "beetle", "octopus", "serpent"])
    for (const picture of Object.values(art[id])) {
      const [first, ...rest] = picture.layers;
      picture.layers = [
        (c, cast, ...more) => {
          first(c, cast, ...more);
          const g = K.sheet(1, 1).getContext("2d"),
            show = { time: 9, pop: 9, progress: 1, lean: 0, pokes: {} };
          g.setTransform(c.getTransform());
          for (const part of ["sky", "far", "live"])
            picture[part]?.(g, cast, show);
        },
        ...rest,
      ];
    }
})();
