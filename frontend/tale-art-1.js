/* Pictures for the tales of the moth, the owl, the jellyfish and the whale. See Tale.kit in tale.js.
   Things that move are engraved once, kept, and only shifted about. */
(() => {
  "use strict";
  const art = (globalThis.TaleArt ??= {}),
    K = Tale.kit,
    { cut, Bins, ramp, rng, line, dot, grass, lantern } = Scene.kit,
    { limb } = Engrave,
    { spark } = Creatures,
    { sin, cos, min, max, PI, abs, hypot } = Math,
    INK = "#0b0f1c";
  const WOOD = ["#1d1216", "#43261f", "#7c4a2a", "#b87a3f", "#ebbd72"],
    BRASS = ["#4a2415", "#8f4f1f", "#cf8a34", "#f4c566", "#fff0bd"],
    PAPER = ["#a9825a", "#dcc08e", "#f7e6bd", "#fffaf0"],
    RED = ["#4a1420", "#8f2a22", "#c9472e", "#f08a50", "#ffc795"],
    GOLDEN = ["#9c5418", "#d98a2a", "#f6b94c", "#ffdf8e", "#fff6d2"],
    NIGHT = ["#070a1a", "#121433", "#232352", "#403b7a", "#7f6fae", "#c3aed2"],
    ROCK = ["#060d18", "#10202f", "#223b4a", "#476a70", "#93a996", "#e6d9a8"];

  /* ---------- the graver's tools ---------- */
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
    ease = (t, from = 0, long = 1) => {
      const p = clamp((t - from) / long);
      return p * p * (3 - 2 * p);
    },
    lerp = (a, b, t) => a + (b - a) * t;
  // The box round a path written with whole coordinates (M L C Q only)
  function boxOf(d) {
    const v = (Array.isArray(d) ? d.join("") : d)
        .match(/-?[\d.]+/g)
        .map(Number),
      x = v.filter((_, i) => !(i % 2)),
      y = v.filter((_, i) => i % 2),
      l = min(...x),
      t = min(...y);
    return [l, t, max(...x) - l, max(...y) - t];
  }
  // Any path, cut in relief. Small things get finer cuts.
  function rel(c, d, inks, o = {}) {
    const box = o.box || boxOf(d),
      s = max(box[2], box[3]);
    Scene.kit.form(c, d, {
      box,
      inks,
      gap: clamp(s / 34, 1.5, 4.2),
      len: clamp(s / 9, 5, 19),
      wide: clamp(s / 110, 0.7, 1.7),
      edge: clamp(s / 60, 1.1, 2.6),
      ink: INK,
      ...o,
    });
  }
  // A soft line through points
  function smooth(p, shut) {
    const n = p.length,
      at = (i) => (shut ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]),
      f = (v) => v.toFixed(1);
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < n - (shut ? 0 : 1); i++) {
      const [a, b, e, g] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      d += `C${f(b[0] + (e[0] - a[0]) / 6)} ${f(b[1] + (e[1] - a[1]) / 6)} ${f(e[0] - (g[0] - b[0]) / 6)} ${f(e[1] - (g[1] - b[1]) / 6)} ${f(e[0])} ${f(e[1])}`;
    }
    return d + (shut ? "Z" : "");
  }
  const disc = (x, y, a, b = a) =>
    smooth(
      Array.from({ length: 12 }, (_, i) => [
        x + a * cos((i * PI) / 6),
        y + b * sin((i * PI) / 6),
      ]),
      true,
    );
  // Bitten: round bites with points between them
  function bitten(r, seed, n = 10) {
    const q = rng(seed),
      p = Array.from({ length: n }, (_, i) => {
        const a = ((i + (q() - 0.5) * 0.85) / n) * 2 * PI;
        return [a, r * (0.84 + q() * 0.14)];
      });
    let d = "";
    p.forEach(([a, s], i) => {
      const [b0, t] = p[(i + 1) % n],
        b = b0 < a ? b0 + 2 * PI : b0,
        m = (a + b) / 2,
        w = ((s + t) / 2) * (1.06 + (b - a) * 0.24 + q() * 0.06);
      if (!i) d = `M${(cos(a) * s).toFixed(1)} ${(sin(a) * s).toFixed(1)}`;
      d += `Q${(cos(m) * w).toFixed(1)} ${(sin(m) * w).toFixed(1)} ${(cos(b) * t).toFixed(1)} ${(sin(b) * t).toFixed(1)}`;
    });
    return d + "Z";
  }

  // Kept drawings. zoom is device pixels for each unit of the picture being drawn.
  // settled goes from 0 to 1 once whatever they stand on is up: only then do they lean.
  let settled = 1,
    zoom = 1,
    area = 0;
  const kept = new Map();
  function spr(c, key, box, work, put = [0, 0]) {
    const [x, y, w, h] = box;
    key += `|${zoom.toFixed(2)}`;
    let s = kept.get(key);
    if (s) kept.delete(key);
    else {
      s = K.sheet(Math.ceil(w * zoom), Math.ceil(h * zoom));
      const q = s.getContext("2d");
      q.scale(zoom, zoom);
      q.translate(-x, -y);
      q.lineCap = q.lineJoin = "round";
      work(q);
      area += s.width * s.height;
    }
    kept.set(key, s);
    while (area > 14e6 && kept.size > 1) {
      const [old, was] = kept.entries().next().value;
      kept.delete(old);
      area -= was.width * was.height;
    }
    if (c) c.drawImage(s, x + put[0], y + put[1], w, h);
    return s;
  }
  // Moved, turned and scaled about its own 0, 0
  function put(c, x, y, a, s, work, sy = s) {
    c.save();
    c.translate(x, y);
    if (a) c.rotate(a);
    if (s !== 1 || sy !== 1) c.scale(s, sy);
    work(c);
    c.restore();
  }
  const seen = (c, alpha, work) => {
    if (alpha < 0.01) return;
    c.save();
    c.globalAlpha *= min(1, alpha);
    work(c);
    c.restore();
  };
  // Lamplight that keeps to whatever fading is already going on
  const glow = (c, x, y, r, alpha = 1) => {
    const was = c.globalAlpha;
    K.glow(c, x, y, r, min(1, was * alpha));
    c.globalAlpha = was;
  };
  const light = (c, alpha, work) =>
    seen(c, alpha, () => {
      c.globalCompositeOperation = "lighter";
      work(c);
    });
  // A picture; everything in it is engraved before it is first shown.
  function scene(o) {
    const known = (work) =>
      work &&
      function (c, ...rest) {
        const m = c.getTransform();
        zoom = hypot(m.a, m.b) || 1;
        return work.call(o, c, ...rest);
      };
    const acts = o.live,
      // Whoever stands on layer o.up comes up with it.
      live = known((c, cast, show) => {
        settled = o.up ? ease(show.pop, o.up * 0.22 + 0.95, 0.7) : 1;
        o.up
          ? K.rise(c, 600, K.spring(show.pop, o.up * 0.22 - 0.16), () =>
              acts.call(o, c, cast, show),
            )
          : acts.call(o, c, cast, show);
      }),
      sky = known(o.sky),
      far = known(o.far),
      layers = o.layers.map(known),
      top = layers.length - 1,
      last = layers[top];
    layers[top] = (c, cast, ...rest) => {
      last(c, cast, ...rest);
      const q = K.sheet(1, 1).getContext("2d"),
        at = { time: 0, pop: 99, progress: 1, lean: 0, still: true };
      q.setTransform(c.getTransform());
      for (const show of [{ ...at, time: 2.5, pop: 2.2, still: false }, at])
        for (const work of [sky, far, live]) work?.call(o, q, cast, show);
    };
    return { ...o, layers, sky, far, live };
  }
  // How long since the page settled, for things that happen once; still pictures have them done.
  const poked = (show, what, long) => {
    const t = K.since(show, what) / long;
    return t < 1 ? 1 - t : 0; // 1 when poked, down to 0
  };

  /* ---------- what the places are made of ---------- */
  function gradient(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  function halo(c, x, y, r, color, alpha = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.35, color + "77");
    g.addColorStop(1, color + "00");
    const was = c.globalAlpha;
    c.globalAlpha = was * alpha;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.globalAlpha = was;
  }
  // A sheet of short cuts: tone(x, y) from 0 to 1, flow(x, y) an angle
  function field(c, [x0, y0, w, h], inks, o) {
    const b = new Bins(),
      t = ramp(inks),
      r = rng(o.seed || 5),
      gap = o.gap || 5;
    for (let y = y0; y < y0 + h; y += gap)
      for (let x = x0; x < x0 + w; x += gap * (o.wideGap || 2)) {
        const px = x + (r() - 0.5) * gap * 2,
          py = y + (r() - 0.5) * gap,
          v = o.tone(px, py) + (r() - 0.5) * (o.grain ?? 0.16);
        if (v < 0) continue;
        const a = (o.flow ? o.flow(px, py) : 0) + (r() - 0.5) * (o.mess ?? 0.2),
          l = (o.len || 16) * (0.6 + r() * 0.8);
        cut(
          b.get(t(Math.round(min(1, v) * 12) / 12)),
          px - (cos(a) * l) / 2,
          py - (sin(a) * l) / 2,
          a,
          l,
          (o.wide || 1.4) * (0.6 + r() * 0.7),
          (r() - 0.5) * l * 0.12,
        );
      }
    b.flush(c);
  }
  // Seen in water: it leans to and fro, and a few broad ripples of the water's colour lie across it.
  function wet(c, image, x, y, w, h, time, o = {}) {
    const n = 40,
      px = image.height / n,
      wild = (o.wild || 0) ** 2,
      how = (v) =>
        (sin(v * 7 - time * 1.3) * 5 + sin(v * 13 - time * 7) * 17 * wild) *
        (0.3 + v);
    for (let i = 0; i < n; i++) {
      const v = i / n,
        a = how(v),
        q = ((how(v + 1 / n) - a) * n) / h;
      c.save();
      c.transform(1, 0, q, 1, x - w / 2 + a - q * (y + v * h), 0);
      c.drawImage(
        image,
        0,
        (o.flip ? n - 1 - i : i) * px,
        image.width,
        px,
        0,
        y + v * h,
        w,
        h / n + 1 / zoom,
      );
      c.restore();
    }
    const b = new Path2D(),
      m = o.ripples || 7;
    for (let i = 0; i < m; i++) {
      const v = (i + 0.6) / m,
        l =
          w *
          (0.34 + 0.22 * sin(i * 2.7 + 1)) *
          Math.sqrt(1 - (2 * v - 1.06) ** 2),
        px0 =
          x - l / 2 + sin(i * 4.1) * w * 0.17 + sin(time * 0.7 + i * 1.9) * 9;
      cut(
        b,
        px0,
        y + v * h + sin(time * 0.9 + i) * 2,
        0,
        l,
        h * (0.022 + v * 0.03),
        (i % 2 ? 1 : -1) * h * 0.035,
      );
    }
    c.fillStyle = o.color || "#0d2c5a";
    seen(c, 0.85, () => c.fill(b));
  }
  // Points along a soft curve
  const bend = (p, n = 8) => {
    const out = [],
      at = (i) => p[clamp(i, 0, p.length - 1)];
    for (let i = 0; i < p.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const t = k / n;
        out.push(
          [0, 1].map((q) => {
            const [a, b, e, g] = [-1, 0, 1, 2].map((j) => at(i + j)[q]);
            return (
              0.5 *
              (2 * b +
                (e - a) * t +
                (2 * a - 5 * b + 4 * e - g) * t * t +
                (3 * b - a - 3 * e + g) * t ** 3)
            );
          }),
        );
      }
    return [...out, p.at(-1)];
  };
  // Ground below a crest, lit by lamps [x, y, reach]
  function land(c, crest, inks, seed, o = {}) {
    c.beginPath();
    c.moveTo(-10, 610);
    for (let x = -10; x <= 610; x += 6) c.lineTo(x, crest(x));
    c.lineTo(610, 610);
    c.closePath();
    c.fillStyle = inks[0];
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    c.save();
    c.clip();
    const lamps = o.lamps || [],
      lit = (x, y) =>
        lamps.reduce(
          (v, [lx, ly, r, k = 0.7]) =>
            max(v, k * max(0, 1 - hypot(x - lx, (y - ly) * 1.6) / r)),
          0,
        );
    field(c, [-10, 0, 620, 610], inks, {
      seed,
      gap: 4.6,
      len: 20,
      wide: 1.5,
      mess: 0.18,
      ...o,
      flow: (x, y) =>
        Math.atan((crest(x + 6) - crest(x - 6)) / 12) *
          max(0, 1 - (y - crest(x)) / 160) +
        (o.lean || 0),
      tone: (x, y) => {
        const d = y - crest(x);
        return d < 0
          ? -9
          : 0.1 + (o.top ?? 0.34) * Math.exp(-d / 26) + lit(x, y);
      },
    });
    c.restore();
    if (o.grass)
      grass(c, -5, 605, crest, o.grass, seed, {
        inks,
        lamps: lamps.map(([x, y, r]) => [x, y, r * 0.8]),
      });
  }
  // A little house with its lights on
  function house(c, x, y, s, o = {}) {
    const w = 11 * (o.w || 1),
      h = 13 * (o.h || 1),
      wall = o.wall || ["#0d0f20", "#1e1f3a", "#3a3456", "#6f5a6c"],
      roof = o.roof || ["#160d1c", "#3a1a2a", "#6e2c30", "#b0593c"],
      glass = o.glass || "#ffc65a";
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const q = o.flip ? -1 : 1;
    rel(
      c,
      `M${q * w * 0.4} ${-h}L${q * w * 0.4} ${-h - 13}L${q * w * 0.75} ${-h - 13}L${q * w * 0.75} ${-h}Z`,
      wall,
      { flow: () => 0 },
    );
    rel(c, `M${-w} 1L${-w} ${-h}L${w} ${-h}L${w} 1Z`, wall, { flow: () => 0 });
    rel(
      c,
      `M${-w - 3} ${-h + 1}C${-w * 0.7} ${-h - 4} ${-w * 0.5} ${-h - 9} ${-w * 0.36} ${-h - 12}L${w * 0.36} ${-h - 12}C${w * 0.5} ${-h - 9} ${w * 0.7} ${-h - 4} ${w + 3} ${-h + 1}Z`,
      roof,
      { flow: (px) => 1.57 - px * 0.05 },
    );
    if (glass)
      for (const [a, b] of o.windows || [
        [-0.6, -0.75],
        [0.18, -0.75],
      ]) {
        dot(c, `M${a * w - 1} ${b * h - 1}h6v7h-6z`, INK);
        dot(c, `M${a * w} ${b * h}h4v5h-4z`, glass);
        line(c, `M${a * w + 2} ${b * h}v5M${a * w} ${b * h + 2.5}h4`, 0.6);
      }
    c.restore();
  }
  // The sky of the hill, in this tale's own colour
  function dusk(c, seed, color, alpha) {
    K.sky(c, seed);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillRect(0, 0, 600, 600);
    c.globalAlpha = 1;
  }
  // Water, seen flat: short level cuts, longer towards us. lit(x, y) is how much light lies on it.
  function sea(c, y0, y1, inks, seed, lit = () => 0) {
    c.fillStyle = gradient(c, 0, y0, 0, y1, [inks[2], inks[1], inks[0]]);
    c.fillRect(-5, y0, 610, y1 - y0);
    const b = new Bins(),
      t = ramp(inks),
      r = rng(seed);
    for (let y = y0 + 2; y < y1; y += 2.6 + ((y - y0) / 300) * 6) {
      const d = (y - y0) / 300;
      for (let x = -20; x < 610; x += 9 + d * 26) {
        const px = x + r() * 20,
          py = y + r() * 4,
          v =
            0.24 +
            0.16 * sin(px * 0.02 + sin(py * 0.09) * 3 + seed) +
            lit(px, py) * (0.55 + r() * 0.6) +
            (r() - 0.5) * 0.22;
        cut(
          b.get(t(Math.round(clamp(v) * 12) / 12)),
          px,
          py,
          (r() - 0.5) * 0.08,
          (12 + d * 46) * (0.5 + r()),
          1 + d * 2.2,
          (r() - 0.5) * 5 * d,
        );
      }
    }
    b.flush(c);
    line(c, `M-5 ${y0}H605`, 1.6, inks[0]);
  }
  function rope(c, x0, y0, x1, y1, w = 3, sag = 0) {
    const at = (t) => [
      lerp(x0, x1, t),
      lerp(y0, y1, t) + sag * 4 * t * (1 - t),
    ];
    const n = max(3, Math.ceil(hypot(x1 - x0, y1 - y0) / (w * 1.9)));
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
    c.strokeStyle = INK;
    c.lineWidth = w + 2.2;
    c.stroke();
    c.strokeStyle = "#8a6238";
    c.lineWidth = w;
    c.stroke();
    c.beginPath();
    const a = Math.atan2(y1 - y0, x1 - x0) + 0.8;
    for (let i = 1; i < n; i++) {
      const [x, y] = at(i / n);
      c.moveTo(x - cos(a) * w * 0.45, y - sin(a) * w * 0.45);
      c.lineTo(x + cos(a) * w * 0.45, y + sin(a) * w * 0.45);
    }
    c.strokeStyle = "#e2bd7c";
    c.lineWidth = w * 0.34;
    c.stroke();
  }
  // One creature, turned and lit; stand() is for those with their feet on something.
  // Sizes are kept off whole numbers: turning rounds a whole one up or down, and each size is engraved afresh.
  const stand = (c, creature, at, ...rest) =>
    K.stand(c, creature, { ...at, size: at.size + 0.37 }, ...rest);
  function being(c, creature, x, y, size, show, who, o = {}) {
    c.save();
    c.translate(x, y - K.jump(K.since(show, who)) * 0.6);
    if (o.turn) c.rotate(o.turn * settled);
    if (o.flip) c.scale(-1, 1);
    Creatures.perform(
      c,
      creature.id,
      0,
      0,
      size + 0.37,
      K.ink(creature),
      show.time && show.time + (who === "pal" ? 1.3 : 0),
      o.asleep,
    );
    c.restore();
  }
  // The Moon on her own, so that she can move
  const moon = (c, r) =>
    spr(c, `moon ${r}`, [-r - 2, -r - 2, r * 2 + 4, r * 2 + 4], (q) => {
      Scene.kit.moon(q, r);
      Scene.kit.moonFace(q, r * 0.98);
    });
  // Somebody as a dark shape: a shadow, or a long way off
  const coat = (creature) =>
    `${creature.id} ${Object.values(K.ink(creature)).join()}`;
  function shade(c, creature, x, y, size, color, o = {}) {
    put(c, x, y, o.turn || 0, 1, () => {
      if (o.flip) c.scale(-1, 1);
      const h = size / 2;
      spr(
        c,
        `shade ${coat(creature)} ${size} ${color}`,
        [-h, -h, size, size],
        (q) => {
          Creatures.paint(q, creature.id, 0, 0, size, K.ink(creature), 1);
          q.globalCompositeOperation = o.atop ? "source-atop" : "source-in";
          q.fillStyle = color;
          q.fillRect(-h, -h, size, size);
        },
      );
    });
  }
  // The name's creature in the sky, and the name beside it
  function written(
    c,
    { hero, name },
    show,
    [x, y, side],
    [sx, sy, wide],
    o = {},
  ) {
    seen(c, (o.faint ?? 0.4) * min(1, show.progress * 1.5), () =>
      Creatures.paint(c, hero.id, x, y, side, K.ink(hero), 1),
    );
    o.under?.();
    Creatures.constellate(c, name, x, y, side, {
      progress: show.progress,
      note: K.since(show, "star") < 0.7 ? show.pokes.star.i : -1,
      labels: o.labels ?? true,
      id: hero.id,
      font: Card.body,
    });
    K.signature(c, name, sx, sy, wide, show.progress);
    K.meteor(c, show);
  }
  // The fox: one drawing, or a piece of it. Its feet are at 0, 0.
  const fox = (c, x, y, s, o = {}) =>
    put(c, x, y, o.turn || 0, s, () => {
      if (o.flip) c.scale(-1, 1);
      const big = zoom;
      zoom *= s;
      spr(c, `fox ${o.parts || ""}`, [-185, -260, 290, 270], (q) => {
        for (const part of o.parts || [0])
          Scene.kit.fox(q, part ? { part } : {});
      });
      zoom = big;
    });
  function puff(c, x, y, r) {
    put(c, x, y, 0, r / 20, () =>
      spr(c, "puff", [-26, -26, 52, 52], (q) =>
        rel(
          q,
          smooth(
            Array.from({ length: 14 }, (_, i) => [
              cos((i * PI) / 7) * (i % 2 ? 15 : 21),
              sin((i * PI) / 7) * (i % 2 ? 14 : 19),
            ]),
            true,
          ),
          ["#3c5a60", "#7f9d95", "#c3d3b4", "#f7f0d0"],
          { edge: 1.6 },
        ),
      ),
    );
  }
  // For the last page: the dark laid over everybody, and the z's
  const night = (c, alpha, color) => {
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillRect(0, 0, 600, 600);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  };
  function sleepy(c, t, x, y) {
    c.fillStyle = "#ffe9b8";
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.22 + i / 3 + 0.2) % 1;
      c.globalAlpha = sin(u * PI);
      c.font = `400 ${22 + u * 22}px ${Card.display}`;
      c.fillText("z", x + u * 54 + sin(u * 7) * 8, y - u * 90);
    }
    c.globalAlpha = 1;
  }

  /* ---------- the moth: the night is cloth ---------- */
  const PLUM = [
      "#07071a",
      "#100f2e",
      "#1f1d4d",
      "#37316f",
      "#6a5b9c",
      "#b7a0cc",
    ],
    LINING = ["#3f1420", "#76281f", "#b5552a", "#e79a45", "#ffd784"];
  const fold = (x, y, s = 1) => {
    const u =
        (x * 0.05) / s +
        sin((x * 0.011) / s + 1) * 1.9 +
        sin(y * 0.004 + x * 0.008) * 0.5,
      v = sin(u);
    return [
      0.34 * v * abs(v) + 0.16 * cos(u * 2) * (v > 0 ? 1 : 0.3) - 0.04,
      cos(y * 0.004 + x * 0.008) * 0.05,
    ];
  };
  // The curtain: folds, a scalloped hem with braid on it, and a few stitched stars
  function curtain(c, x0, x1, top, hem, o = {}) {
    const n = Math.round((x1 - x0) / 80),
      w = (x1 - x0) / n,
      edge = (q) => {
        let d = `L${x1} ${hem - q}`;
        for (let i = n; i > 0; i--)
          d += `Q${x0 + w * (i - 0.5)} ${hem + 34 - q} ${x0 + w * (i - 1)} ${hem - q}`;
        return d;
      };
    rel(c, `M${x0} ${top}L${x1} ${top}${edge(0)}Z`, o.inks || PLUM, {
      gap: 4.3,
      len: 24,
      wide: 1.7,
      mess: 0.1,
      base: 0.14,
      gain: 0.55,
      edge: 3,
      round: 0.05,
      tone: (x, y) => fold(x, y, o.s)[0] + (o.tone?.(x, y) || 0),
      flow: (x, y) => 1.57 + fold(x, y, o.s)[1],
    });
    // The deep of each fold, and the light along its edge
    const g = c.createLinearGradient(x0, 0, x1, 0),
      [dark, pale] = o.shade || ["#04041a", "#8c7cc8"];
    for (let i = 0; i <= 120; i++) {
      const v = fold(lerp(x0, x1, i / 120), 300, o.s)[0] * 1.5;
      g.addColorStop(
        i / 120,
        (v < 0 ? dark : pale) +
          Math.round(min(abs(v) * (v < 0 ? 1.1 : 0.5), 0.6) * 255)
            .toString(16)
            .padStart(2, "0"),
      );
    }
    c.fillStyle = g;
    c.fill(new Path2D(`M${x0} ${top}L${x1} ${top}${edge(0)}Z`));
    const band = edge(16).slice(1),
      [first, ...rest] = band.split("Q");
    for (const [wide, col] of [
      [9, INK],
      [5.5, "#b87a30"],
      [1.6, "#ffe2a0"],
    ])
      line(c, `M${first}Q${rest.join("Q")}`, wide, col);
    // A tassel at each point
    for (let i = 0; i <= n; i++) {
      const x = x0 + w * i;
      if (x < x0 + 3 || x > x1 - 3) continue;
      rel(
        c,
        `M${x - 3} ${hem - 4}L${x + 3} ${hem - 4}C${x + 5} ${hem + 6} ${x + 7} ${hem + 14} ${x + 6} ${hem + 21}L${x - 6} ${hem + 21}C${x - 7} ${hem + 14} ${x - 5} ${hem + 6} ${x - 3} ${hem - 4}Z`,
        BRASS,
        { flow: () => 1.57, len: 9 },
      );
    }
    const r = rng(o.seed || 9);
    for (let i = 0; i < (o.stars ?? 22); i++) {
      const x = lerp(x0 + 20, x1 - 20, r()),
        y = lerp(top + 20, hem - 50, r()),
        s = 3 + r() * 4;
      line(
        c,
        `M${x - s} ${y}h${2 * s}M${x} ${y - s}v${2 * s}M${x - s * 0.5} ${y - s * 0.5}l${s} ${s}M${x + s * 0.5} ${y - s * 0.5}l${-s} ${s}`,
        1,
        r() < 0.3 ? "#f3d59b" : "#9d94c8",
      );
    }
  }
  // Drawn in strips, so that the hem swings and the rail does not
  function sway(c, sheet, [x, y, w, h], how) {
    const n = 40,
      px = sheet.height / n;
    for (let i = 0; i < n; i++) {
      const y0 = y + (h * i) / n,
        a = how(y0),
        q = (how(y0 + h / n) - a) / (h / n);
      c.save();
      c.transform(1, 0, q, 1, a - q * y0, 0);
      c.drawImage(
        sheet,
        0,
        i * px,
        sheet.width,
        px + 1,
        x,
        y0,
        w,
        h / n + 1 / zoom,
      );
      c.restore();
    }
  }
  // A bite: gold behind it, a chewed edge, and loose threads
  function bite(c, r, seed, o = {}) {
    const d = bitten(r, seed, o.n);
    spr(
      c,
      `bite ${r} ${seed} ${o.key || ""}`,
      [-r * 1.7, -r * 1.7, r * 3.4, r * 3.4],
      (q) => {
        if (!o.open)
          rel(q, d, o.inks || GOLDEN, {
            gap: max(1.8, r / 22),
            len: max(6, r / 4),
            wide: max(0.9, r / 60),
            base: 0.75,
            edge: 0,
            light: [0, 0, 1],
            flow: (x, y) => Math.atan2(y - r * 0.2, x + r * 0.3),
            tone: (x, y) => -0.35 * (hypot(x, y) / r) ** 2 + 0.1,
          });
        q.save();
        q.clip(new Path2D(d));
        // The thickness of the velvet, on the side away from the light
        line(q, d, r * 0.16, o.rim || "#5a2a3c");
        q.restore();
        line(q, d, max(1.4, r / 26), o.edge || "#05061a");
        const g = rng(seed + 3);
        for (let i = 0; i < 9 + r / 9; i++) {
          const a = g() * 2 * PI,
            s = r * (0.86 + g() * 0.12),
            l = r * (0.12 + g() * 0.22),
            b = a + PI + (g() - 0.5) * 2;
          line(
            q,
            `M${cos(a) * s} ${sin(a) * s}q${cos(b + 0.7) * l * 0.6} ${sin(b + 0.7) * l * 0.6} ${cos(b) * l} ${sin(b) * l}`,
            max(0.8, r / 70),
            i % 3 ? o.thread || "#3a3270" : "#8e7fc0",
          );
        }
      },
    );
  }
  // A torn scrap of the night, with loose threads
  const crumb = (c, x, y, a, s, seed = 1) =>
    put(c, x, y, a, s, () =>
      spr(c, `scrap ${seed % 5}`, [-26, -22, 52, 44], (q) => {
        const r = rng(71 + (seed % 5) * 13),
          n = 9,
          p = Array.from({ length: n }, (_, i) => {
            const t = (i / n) * 2 * PI,
              l = i % 2 ? 0.55 + r() * 0.3 : 0.85 + r() * 0.4;
            return [cos(t) * 17 * l, sin(t) * 10.5 * l];
          }),
          d = `M${p.map((v) => v.map((u) => u.toFixed(1)).join(" ")).join("L")}Z`;
        for (let i = 0; i < n; i += 2)
          line(
            q,
            `M${p[i][0]} ${p[i][1]}q${r() * 8 - 4} ${r() * 6} ${cos(i) * 7} ${r() * 6 - 2}`,
            0.9,
            "#6c6a92",
          );
        rel(q, d, ["#0b0d22", "#23264a", "#454a76", "#8286ae"], {
          edge: 1.3,
          base: 0.35,
          gap: 1.7,
          len: 7,
          flow: () => 0.5 + seed,
        });
        line(q, `M${p[5][0]} ${p[5][1]}L${p[7][0]} ${p[7][1]}`, 1, "#8d8fb8");
        if (seed % 5 === 2) line(q, "M-4 0h7M-.5 -3.500v7", 0.9, "#f3d59b");
      }),
    );
  const crumb2 = (c, x, y, t) =>
    put(c, x, y, sin(t * 8) * 0.12, 1, () =>
      spr(c, "scrap red", [-16, -14, 32, 28], (q) =>
        rel(
          q,
          "M-12 -4L-5 -10L3 -7L12 -9L9 1L13 8L2 6L-5 10L-7 3Z",
          ["#5e0f1c", "#9c1f28", "#d2483a", "#f59468"],
          { edge: 1.5 },
        ),
      ),
    );
  const TEAL_GEM = ["#123039", "#2f7a74", "#7fc0a0", "#e2f0c8"];
  function candlestick(c, x, y) {
    put(c, x, y, 0, 1, () => {
      rel(c, "M-44 -8Q0 10 44 -8L30 4Q0 12 -30 4Z", BRASS);
      rel(c, "M-15 -4L-14 -84C-8 -92 6 -92 14 -84L15 -4Q0 4 -15 -4Z", PAPER, {
        flow: () => 1.57,
      });
      rel(c, "M-15 -78C-20 -60 -16 -44 -11 -46C-8 -56 -10 -70 -8 -82Z", PAPER, {
        edge: 1.4,
      });
      line(c, "M0 -88V-98", 2.6);
    });
  }
  const flame = (c, x, y, t, k = 1) =>
    put(c, x, y, sin(t * 5) * 0.05, k, () =>
      spr(c, "flame", [-16, -48, 32, 52], (q) => {
        rel(
          q,
          "M0 -44C16 -22 14 -4 0 0C-14 -4 -16 -20 0 -44Z",
          ["#c9502a", "#ef8d36", "#ffc65a", "#fff0bd"],
          { edge: 1.4 },
        );
        dot(q, "M0 -24C8 -12 6 -2 0 -2C-6 -2 -8 -12 0 -24Z", "#fffbe0");
      }),
    );
  // Its washing instructions. from and to are how much of it is left.
  function label(c, x, y, a, s, o = {}) {
    put(c, x, y, a, s, () => {
      if (o.back) c.scale(-1, 1);
      spr(c, `label ${o.cut || ""}`, [-46, -8, 92, 66], (q) => {
        const d =
          o.cut === "left"
            ? "M-40 0L4 0L-3 9L5 17L-4 26L4 35L-2 44L-40 46Z"
            : o.cut === "right"
              ? "M40 0L4 0L-3 9L5 17L-4 26L4 35L-2 44L40 46Z"
              : "M-40 0L40 0L39 47L-41 46Z";
        rel(q, d, PAPER, { flow: () => 0.05, edge: 1.8, base: 0.6 });
        q.save();
        q.clip(new Path2D(d));
        // A tub with a wave in it, and an iron with a line through it
        line(
          q,
          "M-32 15L-28 34H-10L-6 15M-33 19q3.500 -4 7 0t7 0t7 0t7 0",
          2,
          "#5b2b3c",
        );
        line(
          q,
          "M8 33H34L30 20Q28 15 18 15M8 33Q9 23 28 23M8 13L36 37M36 13L8 37",
          2,
          "#5b2b3c",
        );
        line(q, "M-36 41H36", 1, "#b98a4e");
        q.restore();
        for (const px of [-34, -20, -6, 8, 22, 34])
          if (!(o.cut === "left" && px > 0) && !(o.cut === "right" && px < 0))
            line(q, `M${px} -4v8`, 1.8, "#c9472e");
      });
    });
  }
  // Light through a hole, falling in long strokes
  function shaft(c, key, x, y, a, spread, long, near) {
    put(c, x, y, a, 1, () =>
      spr(
        c,
        `shaft ${key}`,
        [-10, -long * spread - near, long + 20, (long * spread + near) * 2],
        (q) => {
          const g = gradient(q, 0, 0, long, 0, [
            "#ffd77a00",
            "#ffd77abb",
            "#ffc25a77",
            "#ffb84a33",
            "#ffb84a00",
          ]);
          q.fillStyle = g;
          // Brighter towards the middle
          for (const u of [1, 0.93, 0.86, 0.78, 0.68]) {
            q.globalAlpha = 0.3;
            const e = (long * spread + near) * u;
            q.fill(new Path2D(`M0 ${-near}L${long} ${-e}V${e}L0 ${near}Z`));
          }
          q.globalAlpha = 1;
          const r = rng(4),
            b = new Path2D();
          for (let i = 0; i < 90; i++) {
            const v = r() * 2 - 1,
              u = r() ** 1.3 * long * 0.8;
            cut(
              b,
              u,
              v * (near + u * spread) * 0.94,
              v * spread * 0.95,
              30 + r() * 70,
              0.9,
              0,
            );
          }
          q.fillStyle = g;
          q.fill(b);
        },
      ),
    );
  }
  // Bites out of the edges of the big name. Returns where the last letter stops.
  const names = {};
  function chewed(c, name, [x, y, wide], progress) {
    const key = `${name} ${zoom}`;
    if (names.key !== key) {
      const rows = [""],
        q = K.sheet(
          Math.ceil((wide + 60) * zoom),
          Math.ceil(190 * zoom),
        ).getContext("2d", { willReadFrequently: true });
      for (const word of name.split(/\s+/)) {
        const next = `${rows.at(-1)} ${word}`.trim();
        if (next.length > 11 && rows.at(-1)) rows.push(word);
        else rows[rows.length - 1] = next;
      }
      q.scale(zoom, zoom);
      const font = (s) => (q.font = `400 ${s}px ${Card.display}`);
      font(62);
      const long = max(...rows.map((v) => q.measureText(v).width)),
        size = max(13, min(62, (62 * wide) / long, 150 / rows.length));
      font(size);
      q.textAlign = "center";
      q.textBaseline = "middle";
      const write = () =>
        rows.forEach((v, i) =>
          q.fillText(
            v,
            wide / 2 + 30,
            95 + (i - (rows.length - 1) / 2) * size * 1.05,
          ),
        );
      write();
      const { data, width, height } = q.getImageData(
          0,
          0,
          q.canvas.width,
          q.canvas.height,
        ),
        r = rng(17),
        found = [],
        ink = (px, py) => data[(py * width + px) * 4 + 3] > 128;
      for (let i = 0; i < 9000 && found.length < name.length * 1.4 + 2; i++) {
        const px = 2 + Math.floor(r() * (width - 4)),
          py = 2 + Math.floor(r() * (height - 4));
        if (
          ink(px, py) &&
          (!ink(px - 2, py) ||
            !ink(px + 2, py) ||
            !ink(px, py - 2) ||
            !ink(px, py + 2)) &&
          found.every(([a, b]) => hypot(a - px, b - py) > size * 0.36 * zoom)
        )
          found.push([px, py]);
      }
      q.clearRect(0, 0, 999, 999);
      q.fillStyle = "#0d0d2a";
      for (const [px, py] of found)
        put(q, px / zoom, py / zoom, r() * 6, 1, () => {
          for (const e of [-1, 0, 1])
            q.fill(
              new Path2D(
                disc(e * size * 0.06, abs(e) * size * 0.03, size * 0.062),
              ),
            );
        });
      q.globalCompositeOperation = "destination-in";
      write();
      font(size);
      Object.assign(names, {
        key,
        sheet: q.canvas,
        end: [
          x + q.measureText(rows.at(-1)).width / 2,
          y + ((rows.length - 1) / 2) * size * 1.05,
        ],
      });
    }
    seen(c, progress * 1.6 - 0.6, () =>
      c.drawImage(names.sheet, x - wide / 2 - 30, y - 95, wide + 60, 190),
    );
    return names.end;
  }
  function rooftops(c, base, seed, s, o = {}) {
    const r = rng(seed);
    for (let x = -12; x < 612; ) {
      const w = 0.8 + r() * 0.7,
        k = s * (0.9 + r() * 0.35);
      house(c, x + 12 * k * w, base(x) + 3, k, {
        w,
        h: 0.8 + r() * 1.1,
        flip: r() < 0.5,
        glass: r() < 0.62 ? "#ffd06a" : "#241c34",
        ...o,
      });
      x += 23 * k * w * (0.86 + r() * 0.3);
    }
  }
  const glare = (c, y) => {
    c.fillStyle = gradient(c, 0, y, 0, 600, ["#f8bf57", "#e98f36", "#a8481f"]);
    c.fillRect(0, 0, 600, 600);
    field(
      c,
      [0, y - 20, 600, 620 - y],
      ["#b9541f", "#f0a040", "#ffd77e", "#fff2c4"],
      {
        seed: 3,
        gap: 4,
        len: 26,
        tone: (x, py) => 0.75 - ((py - y) / 170) * 0.6,
        flow: (x, py) => Math.atan2(py - 640, x - 300) * 0.0,
        mess: 0.1,
      },
    );
  };

  const ROBE = ["#2a060f", "#5e0f1c", "#9c1f28", "#d2483a", "#f59468"],
    ERMINE = ["#8a7f78", "#cfc5b0", "#f5eed8", "#ffffff"],
    // The holes in the king's cloak: x, y, size
    HOLES = [
      [330, 306, 15],
      [398, 292, 11],
      [452, 338, 17],
      [372, 366, 21],
      [306, 392, 14],
      [434, 424, 24],
      [340, 452, 17],
      [506, 420, 12],
      [500, 500, 19],
      [396, 506, 15],
      [286, 486, 21],
      [446, 556, 13],
      [336, 548, 14],
      [256, 566, 11],
      [414, 252, 7],
    ];
  art.moth = {
    1: scene({
      shape: K.arch,
      layers: [
        (c) => {
          // A room with gilt paper on the walls
          c.fillStyle = "#1d0c18";
          c.fillRect(0, 0, 600, 600);
          field(
            c,
            [0, 0, 600, 600],
            ["#1d0c18", "#3a1626", "#6b2c30", "#a85c38", "#e2a452"],
            {
              gap: 4.6,
              len: 22,
              flow: () => 1.57,
              tone: (x, y) =>
                0.12 + 0.62 * max(0, 1 - hypot(x - 90, y - 430) / 430),
            },
          );
          for (let i = 0; i < 9; i++)
            for (let j = 0; j < 8; j++) {
              const x = 24 + i * 70 + (j % 2) * 35,
                y = 50 + j * 62;
              seen(c, 0.62, () =>
                line(
                  c,
                  `M${x} ${y - 14}q12 10 0 24q-12 -14 0 -24M${x} ${y + 10}v8M${x - 9} ${y + 6}q9 8 18 0`,
                  1.6,
                  "#c98a42",
                ),
              );
            }
          land(c, () => 536, ["#160a12", "#38182a", "#6b3234", "#b8683c"], 4, {
            lamps: [[86, 550, 300, 0.7]],
          });
        },
        (c) => {
          // The king, from behind. He has just been told.
          rel(
            c,
            "M356 150C336 170 334 204 346 226L448 226C460 204 458 170 438 150Z",
            ["#8a7a68", "#c9bda2", "#f0e7cc", "#ffffff"],
            { flow: (x, y) => 1.57 + (x - 397) * 0.006 },
          );
          for (const x of [346, 448])
            rel(c, disc(x, 186, 9, 14), ["#8a4a34", "#d08a60", "#f6c79a"], {});
          rel(
            c,
            "M344 156L334 92L362 122L376 78L397 116L418 78L432 122L460 92L450 156Q397 170 344 156Z",
            BRASS,
            { flow: () => 0.05, base: 0.45 },
          );
          for (const [x, y, k] of [
            [334, 90, 6],
            [376, 75, 7],
            [418, 75, 7],
            [460, 90, 6],
          ])
            rel(c, disc(x, y, k), RED, { edge: 1.6 });
          for (const x of [364, 397, 430])
            rel(c, disc(x, 146, 5, 6), x === 397 ? TEAL_GEM : RED, {
              edge: 1.4,
            });
          const d =
            "M318 236C286 330 246 470 206 572Q300 614 400 606Q520 610 610 566C570 460 520 330 476 236Z";
          rel(c, d, ROBE, {
            gap: 4,
            len: 26,
            base: 0.2,
            gain: 0.6,
            light: [-0.7, -0.4, 0.5],
            tone: (x, y) => 0.24 * sin(((x - 397) / (y - 60)) * 34) - 0.02,
            flow: (x, y) => Math.atan2(y - 40, x - 397),
          });
          rel(
            c,
            "M206 566C300 604 500 606 604 560L610 588Q400 634 198 590Z",
            ERMINE,
            { flow: () => 0 },
          );
          rel(
            c,
            "M320 224C350 210 444 210 474 224C496 244 508 268 512 292C440 326 354 326 282 292C286 268 298 244 320 224Z",
            ERMINE,
            { flow: (x) => 1.57 + (x - 397) * 0.004 },
          );
          for (const [x, y] of [
            [318, 268],
            [350, 288],
            [382, 262],
            [412, 292],
            [444, 264],
            [478, 284],
            [352, 244],
            [440, 236],
            [240, 588],
            [320, 602],
            [400, 608],
            [480, 602],
            [556, 586],
          ])
            dot(
              c,
              `M${x - 3} ${y - 6}Q${x} ${y - 9} ${x + 3} ${y - 6}L${x + 1} ${y + 7}L${x - 1} ${y + 7}Z`,
              "#1d1418",
            );
          // Each hole has the night in it.
          for (const [i, [x, y, k]] of HOLES.entries())
            if (y > 316)
              put(c, x, y, 0, 1, () => {
                c.save();
                c.clip(new Path2D(bitten(k, i + 2)));
                c.translate(-x, -y);
                spr(c, "sky 12", [0, 0, 600, 600], (q) => K.sky(q, 12));
                c.restore();
                bite(c, k, i + 2, {
                  open: true,
                  key: "robe",
                  rim: "#e0705a",
                  edge: "#1a0610",
                  thread: "#f59468",
                });
                dot(c, spark(k * 0.1, 0, k * 0.55), "#fff2c4");
              });
        },
        (c) => {
          rel(c, "M-10 546L176 546L170 562L-10 562Z", WOOD, { flow: () => 0 });
          rel(
            c,
            "M14 562L30 562L26 612L16 612ZM136 562L152 562L150 612L140 612Z",
            WOOD,
            { flow: () => 1.57 },
          );
          candlestick(c, 82, 550);
        },
      ],
      live(c, { hero }, show) {
        const t = show.time,
          hot = poked(show, "candle", 1.6),
          star = poked(show, "cloak", 1.6);
        light(c, 0.7 + sin(t * 6) * 0.04 + hot * 0.3, () =>
          glow(c, 82, 438, 190, 1),
        );
        if (show.pop > 0.9 || show.still) flame(c, 82, 456, t, 1 + hot * 0.7);
        for (const [i, [x, y, k]] of HOLES.entries())
          if (y > 316)
            light(
              c,
              (0.06 + 0.05 * sin(t * 1.4 + i * 2)) * ease(show.pop, 1, 0.8) +
                star * 0.7,
              () => glow(c, x, y, k * 2.6, 1),
            );
        being(c, hero, 184, 292, 300, show, "hero", { turn: 0.24 });
        crumb2(c, 218 + sin(t * 8) * 1.2, 226, t);
      },
      spots: {
        candle: [82, 480, 48],
        hero: [184, 292, 110],
        cloak: [420, 420, 100],
        king: [397, 160, 60],
      },
      says: {
        cloak: ["Mostly holes."],
        king: ["Is there a draught?"],
        candle: ["Warm in here."],
      },
    }),
    2: scene({
      shape: K.square,
      layers: [
        (c) => glare(c, 470),
        (c) => {
          rooftops(c, () => 566, 5, 2.1, {
            wall: ["#1a0d1e", "#2f1728", "#5b2a34", "#c06a3c"],
          });
          land(
            c,
            (x) => 566 + sin(x / 60) * 4,
            ["#1a0d1e", "#33182a", "#6b3234", "#c9713c"],
            8,
            { top: 0.5 },
          );
        },
      ],
      sky(c, { hero }, show) {
        const t = show.time,
          shake = poked(show, "hem", 1.4),
          swing = (y) =>
            ((y + 20) / 500) ** 2 *
            (sin(t * 0.8 + y * 0.006) * 5 + sin(t * 22) * 9 * shake * shake),
          box = [-24, -10, 648, 540],
          s = spr(null, "night 2", box, (q) => {
            curtain(q, -20, 620, -10, 470, { stars: 26 });
            // The label is sewn into the hem.
            label(q, 520, 440, 0.05, 1);
          });
        sway(c, s, box, swing);
        this.hang = swing;
      },
      live(c, { hero }, show) {
        const t = show.time,
          pop = show.pop,
          open = pop < 1.2 ? 0 : K.spring(pop, 1.2),
          flare = poked(show, "bite", 1.6),
          bx = 428,
          by = 158;
        if (open > 0.02) {
          light(c, 0.5 * min(1, open) + flare * 0.4, () =>
            glow(c, bx, by, 190, 0.7),
          );
          put(c, bx, by, 0, open * (1 + flare * 0.12), () => bite(c, 62, 12));
        }
        // Its shadow on the velvet, thrown away from the light
        seen(c, 0.5 * min(1, open), () =>
          shade(c, hero, 236, 342, 352, "#04041a", { turn: 0.42 }),
        );
        being(c, hero, 262, 312, 352, show, "hero", { turn: 0.42 });
        light(
          c,
          (0.62 + sin(t * 1.3) * 0.05 + flare * 0.35) * min(1, open),
          () => shaft(c, "2", 424, 164, 2.4, 0.34, 430, 44),
        );
        // Three crumbs of dark come down.
        for (let i = 0; i < 3; i++) {
          const u = pop - 1.3 - i * 0.16;
          if (u > 0 || show.still)
            crumb(
              c,
              400 - i * 34 + sin(i * 4) * 9,
              min(576 - i * 3, 205 + 190 * max(0, u) ** 2) -
                (show.still ? 60 + i * 45 : 0),
              i + min(u, 1.5) * 2,
              0.95 - i * 0.12,
              i,
            );
        }
      },
      spots: {
        bite: [428, 158, 66],
        hero: [262, 312, 130],
        hem: [500, 455, 70],
      },
      says: { hem: ["Dry clean only."], bite: ["It’s light in there."] },
    }),
    3: scene({
      shape: K.square,
      holes: [
        [178, 296, 146, 21],
        [456, 222, 112, 33],
      ],
      layers: [
        // We are behind the cloth, on the side with the light.
        function (c) {
          curtain(c, -20, 620, -10, 520, {
            inks: LINING,
            shade: ["#3a0d14", "#ffd27a"],
            stars: 0,
            tone: (x, y) => 0.12 - (hypot(x - 330, y - 540) - 230) / 700,
          });
          for (const x of [92, 330, 566])
            for (let y = 10; y < 500; y += 15)
              line(c, `M${x} ${y}q2 4 0 8`, 1.7, "#5c231c");
          c.fillStyle = gradient(c, 0, 520, 0, 600, ["#0c0d28", "#1c1b48"]);
          const under = new Path2D("M-5 548Q300 556 605 548V605H-5Z");
          c.fill(under);
          for (const [x, y, r, seed] of [
            ...this.holes,
            [330, 466, 17, 3],
            [70, 78, 13, 4],
            [318, 70, 21, 5],
          ]) {
            put(c, x, y, 0, 1, () => {
              c.save();
              c.clip(new Path2D(bitten(r, seed)));
              c.translate(-x, -y);
              spr(c, "sky 12", [0, 0, 600, 600], (q) => K.sky(q, 12));
              c.globalAlpha = 0.45;
              c.fillStyle = "#2a1d66";
              c.fillRect(0, 0, 600, 600);
              c.restore();
              if (r < 30) dot(c, spark(1, -1, r * 0.55), "#fff2c4");
            });
          }
          label(c, 510, 492, -0.04, 1, { back: true });
        },
        (c) => rooftops(c, () => 592, 17, 1.5),
      ],
      live(c, { hero, pal }, show) {
        const [a, b] = this.holes,
          inside = ([x, y, r, seed], work) => {
            c.save();
            c.translate(x, y);
            c.clip(new Path2D(bitten(r, seed)));
            c.translate(-x, -y);
            work();
            c.restore();
          },
          come = 1 - ease(show.pop, 0.9, 1.1),
          tug = (what) =>
            1 + sin(show.time * 40) * 0.03 * poked(show, what, 0.7);
        inside(a, () =>
          being(c, hero, 180, 318, 318, show, "hero", { turn: 0.1 }),
        );
        inside(b, () =>
          being(c, pal, 456 + come * 230, 236 + come * 30, 224, show, "pal", {
            turn: come * 0.3,
          }),
        );
        for (const [i, [x, y, r, seed]] of [a, b].entries())
          put(c, x, y, 0, tug(i ? "pal" : "hero"), () =>
            bite(c, r, seed, {
              open: true,
              key: "back",
              rim: "#ffcf7a",
              edge: "#2a0f18",
              thread: "#f3b75c",
            }),
          );
        // Still chewing
        for (let i = 0; i < 4; i++) {
          const u = show.time ? (show.time * 0.45 + i / 4) % 1 : i / 4;
          seen(c, sin(u * PI) * 1.4, () =>
            crumb(c, 196 + i * 9 - u * 8, 262 + u * u * 130, u * 4 + i, 0.5, i),
          );
        }
      },
      spots: {
        hero: [178, 296, 136],
        pal: [456, 222, 104],
        label: [510, 510, 46],
      },
      says: { label: ["Do not wring."] },
    }),
    4: scene({
      shape: K.arch,
      layers: [
        (c) => {
          glare(c, 40);
          curtain(c, 40, 560, 112, 492, { s: 0.8, stars: 40, seed: 4 });
          rel(c, "M-5 98L605 98L605 112L-5 112Z", BRASS, { flow: () => 0 });
          for (let x = 52; x < 560; x += 31)
            rel(c, disc(x, 113, 8, 12), BRASS, { edge: 1.4 });
          for (let x = 52; x < 560; x += 31)
            dot(c, disc(x, 113, 4, 8), PLUM[1]);
          // Nothing much, in chalk, with a note of where it might go
          c.setLineDash([1, 10]);
          line(
            c,
            "M196 170C240 150 292 176 284 226C300 266 262 300 222 288C176 300 150 262 164 226C150 196 168 178 196 170Z",
            3.6,
            "#efe6f5",
          );
          c.setLineDash([]);
          line(
            c,
            "M214 214l22 22M236 214l-22 22M262 330q26 -4 36 -26M286 306l13 -4l3 13",
            2.6,
            "#efe6f5",
          );
          label(c, 318, 462, 0.03, 0.75);
        },
        (c) => {
          rooftops(c, (x) => 590 + sin(x / 90) * 5, 41, 2.1);
          rel(
            c,
            "M96 590L97 512L124 512L126 590Z",
            ["#1a0d1e", "#43202e", "#8a4038", "#d98a52"],
            { flow: () => 0 },
          );
          rel(
            c,
            "M92 514L92 503L129 503L129 514Z",
            ["#1a0d1e", "#43202e", "#8a4038", "#d98a52"],
            { flow: () => 0 },
          );
          // A scarf end, hanging out of the chimney
          rel(
            c,
            "M104 504C100 496 112 494 116 504C124 520 120 534 128 552L112 557C106 540 110 522 104 504Z",
            ["#1d4a4c", "#2f7a74", "#63aa95", "#b9dcb8"],
            { flow: () => 0.2 },
          );
          line(c, "M106 519l13 -3M108 533l14 -3M110 546l15 -4", 3, "#e9c765");
          line(c, "M114 557v6M119 556l1 6M125 554l2 6", 1.8, "#63aa95");
        },
        (c) => {
          const L = (t, q) => [lerp(478, 398, t) + q, lerp(606, 128, t)];
          for (let i = 1; i < 17; i++) {
            const [x, y] = L(i / 17, -17),
              [u, v] = L(i / 17, 17);
            rel(
              c,
              `M${x} ${y - 3}L${u} ${v - 3}L${u} ${v + 3}L${x} ${y + 3}Z`,
              WOOD,
              { edge: 1.4, flow: () => 0 },
            );
          }
          for (const q of [-20, 20]) {
            const [x, y] = L(0, q),
              [u, v] = L(1, q * 0.9);
            rel(
              c,
              `M${x - 5} ${y}L${u - 4} ${v}L${u + 4} ${v}L${x + 5} ${y}Z`,
              WOOD,
              { flow: () => 1.74, gap: 2, len: 16, base: 0.4 },
            );
          }
        },
      ],
      live(c, { hero, pal }, show) {
        const t = show.time,
          pop = show.pop,
          up = ease(pop, 0.7, 3.4),
          jolt = poked(show, "ropes", 1.3),
          y =
            500 -
            up * 62 +
            sin(up * 26) * 2.4 * (1 - up) +
            sin(t * 15) * 9 * jolt * jolt,
          tilt =
            (sin(t * 0.9) * 0.012 + sin(up * 19) * 0.03 * (1 - up)) *
            (t ? 1 : 0),
          twinkle = poked(show, "trial", 1.5);
        for (const [x, hy, r, seed] of [
          [340, 158, 24, 3],
          [462, 232, 15, 4],
          [318, 366, 18, 5],
        ]) {
          light(c, 0.5 + twinkle * 0.5, () => glow(c, x, hy, r * 4, 0.6));
          put(c, x, hy, 0, 1 + twinkle * 0.3, () => bite(c, r, seed));
        }
        for (const x of [108, 272])
          rope(
            c,
            x,
            113,
            x + (x < 190 ? -4 : 4),
            y - 2 + (x - 190) * tilt,
            3.4,
          );
        put(c, 190, y, tilt, 1, () => {
          spr(c, "plank", [-104, -8, 208, 44], (q) => {
            rel(q, "M-99 0L99 -2L98 13L-98 15Z", WOOD, {
              flow: () => 0,
              gap: 2.2,
            });
            line(q, "M-96 7H94M-40 1v12M30 0v13", 1.2, "#1d1216");
            rope(q, -86, -4, -86, 15, 4);
            rope(q, 86, -4, 86, 15, 4);
            rel(q, "M44 14L46 32L62 32L64 14Z", BRASS, { flow: () => 0 });
          });
          stand(c, pal, K.at(0, 1, 172), show, "pal", -1);
        });
        // It cannot decide between two places.
        const u = t % 9,
          go = t ? ease(u, 3, 1) - ease(u, 7.5, 1) : 0;
        being(
          c,
          hero,
          372 + go * 66,
          232 + go * 80 - sin(go * PI) * 34,
          158,
          show,
          "hero",
          { turn: 0.12 - sin(go * PI) * 0.3 },
        );
      },
      spots: {
        hero: [385, 245, 78],
        pal: [190, 390, 84],
        ropes: [190, 460, 60],
        trial: [318, 366, 36],
      },
      says: { ropes: ["Left a bit. Your left."] },
    }),
    5: scene({
      up: 2,
      shape: K.square,
      stars: [406, 190, 300],
      layers: [
        (c) =>
          curtain(c, -20, 620, -10, 660, {
            stars: 14,
            seed: 6,
            s: 1.25,
            shade: ["#0a0a28", "#6d60a8"],
            tone: (x, y) => -0.04 - 0.1 * (x < 270 && y < 270),
          }),
        (c) => rooftops(c, (x) => 528 - 18 * sin(x / 130), 29, 1.25),
        (c) => {
          land(
            c,
            (x) => 536 + 12 * cos(x / 95),
            ["#0a0a1c", "#1a1a3a", "#3a3158", "#7a5a70", "#e0a868"],
            8,
            {
              lamps: [[330, 500, 330, 0.5]],
              grass: 0.7,
            },
          );
          label(c, 556, 572, -0.3, 0.8, { cut: "left" });
        },
      ],
      sky(c, cast, show) {
        const [x, y, side] = this.stars,
          { stars } = Creatures.trace(cast.name, cast.hero.id),
          k = side / 400;
        const name = [128, 158, 184];
        written(c, cast, show, this.stars, name, {
          labels: false,
          under() {
            for (const [i, s] of stars.entries()) {
              const on = clamp(
                (show.progress - s.at) * 12 + (show.progress === 1),
              );
              if (!on) continue;
              put(
                c,
                x + (s.x - 200) * k,
                y + (s.y - 200) * k,
                i,
                on * clamp(1.25 - stars.length * 0.03, 0.75),
                () => {
                  light(c, 0.5, () => glow(c, 0, 0, 34, 0.6));
                  bite(c, 16, 40 + (i % 3), { n: 7 });
                },
              );
            }
          },
        });
        // The letters stand clear of the light.
        const letters = Array.from(cast.name);
        c.font = `400 17px ${Card.body}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.lineWidth = 5;
        c.lineJoin = "round";
        if (letters.length < 15)
          stars.forEach((s, i) => {
            const a = Math.atan2(s.y - 205, s.x - 200 || 1);
            seen(c, (show.progress - s.at) * 12 + (show.progress === 1), () => {
              const at = [
                letters[i],
                x + (s.x - 200) * k + cos(a) * 29,
                y + (s.y - 200) * k + sin(a) * 27,
              ];
              c.strokeStyle = "#071420";
              c.strokeText(...at);
              c.fillStyle = "#fff6da";
              c.fillText(...at);
            });
          });
        this.end = chewed(c, cast.name, name, show.progress);
      },
      live(c, { hero, name, pal }, show) {
        const { stars } = Creatures.trace(name, hero.id),
          [x, y, side] = this.stars,
          puff = poked(show, "heap", 1);
        fox(c, 158, 562, 0.84);
        let down = 0;
        stars.forEach((s, i) => {
          const u = (show.pop - 0.95 - 3.2 * s.at) / 1.1,
            sx = x + ((s.x - 200) * side) / 400,
            sy = y + ((s.y - 200) * side) / 400;
          if (u >= 1) down++;
          else if (u > 0)
            crumb(
              c,
              lerp(sx, 336, u * u),
              lerp(sy, 552, u * u),
              i + u * 5,
              0.8,
              i,
            );
        });
        // What is left of the night, in a drift
        // Here is who has been at the letters.
        const [ex, ey] = this.end,
          there = show.still ? 1 : ease(show.pop, 0.9, 1.4);
        if (there > 0.02)
          put(
            c,
            lerp(-60, ex + 22, there),
            ey + 56 + sin(there * PI) * 50,
            -0.55,
            1,
            () => {
              being(c, hero, 0, 0, 104, show, "hero");
              crumb(c, 0, -26, 0.4 + sin(show.time * 9) * 0.12, 0.5, 2);
              crumb(c, 7, -22 + sin(show.time * 9) * 1.2, 1.9, 0.34, 1);
            },
          );
        const n = min(
          20,
          Math.ceil(down * (16 / stars.length) + (down ? 4 : 0)),
        );
        for (let i = 0; i < n; i++) {
          const q = (i * 0.618) % 1,
            u = (q - 0.5) * 2,
            high = (1 - u * u) * (i / 20) * 46;
          crumb(
            c,
            340 + u * 74 + sin(i * 7) * 30 * puff,
            566 -
              high +
              sin(i * 9) * 3 -
              sin(puff * PI) * (26 + 14 * sin(i * 3)),
            sin(i * 5) * 0.7 + puff * 3 * sin(i),
            1.05 + 0.4 * sin(i * 3.3) ** 2,
            i,
          );
        }
        if (down) crumb(c, 206, 405, 0.4, 0.55, 1);
        put(c, 486, 558, -0.12 * settled, 1, () =>
          stand(c, pal, K.at(0, 0, 150), show, "pal", 0.75),
        );
      },
      spots: {
        fox: [150, 470, 90],
        hero: [200, 212, 40],
        pal: [486, 490, 66],
        heap: [336, 545, 52],
      },
      says: { heap: ["Mostly night."] },
    }),
    6: scene({
      ...K.pictures[6],
      layers: [
        (c, cast) => {
          Creatures.world(c, "moth", 600, 600, {
            ...K.ink(cast.hero),
            night: true,
          });
          night(c, 1, "#3f5f96");
          halo(c, 438, 126, 150, "#ffe9ae", 0.5);
          put(c, 438, 126, 0, 1, () => moon(c, 42));
          // There are holes in the ceiling now, too.
          for (const [i, [x, y, r]] of [
            [150, 118, 9],
            [188, 74, 6],
            [330, 92, 10],
            [404, 52, 6],
            [288, 132, 6],
            [118, 178, 6],
            [216, 126, 5],
            [246, 44, 7],
            [352, 40, 5],
            [506, 214, 7],
            [92, 236, 7],
          ].entries()) {
            light(c, 0.5, () => glow(c, x, y, r * 4, 0.7));
            put(c, x, y, i, 1, () => bite(c, r, 50 + i));
          }
        },
      ],
      live(c, cast, show) {
        const t = show.time,
          { pal } = cast,
          curl = poked(show, "smoke", 2),
          k = 1 + sin(curl * PI) * 1.6;
        put(c, 300, 598, 0, 1, () => {
          spr(c, "candle", [-62, -110, 124, 122], (q) => {
            rel(q, "M-58 -16Q0 4 58 -16L44 0Q0 10 -44 0Z", BRASS);
            rel(
              q,
              "M-34 -12L-32 -76C-20 -86 -10 -78 0 -80C12 -86 24 -78 32 -74L34 -12Q0 -2 -34 -12Z",
              PAPER,
              { flow: () => 1.57 },
            );
            line(q, "M0 -78C-1 -84 2 -88 1 -93", 3);
            dot(q, disc(1, -94, 2.4), "#e8703a");
            label(q, -2, -44, 0.12, 0.8, { cut: "right" });
          });
        });
        // In the shadow, looking at the ceiling
        seen(c, 0.66, () =>
          stand(c, pal, K.at(460, 508, 150), show, "pal", -1, { flip: true }),
        );
        K.moonlit(c, show, 438, 126, 42);
        const nudge = K.since(show, "hero");
        being(
          c,
          cast.hero,
          292 + (nudge < 0.6 ? sin(nudge * 34) * 5 * (1 - nudge / 0.6) : 0),
          312 + sin(t * 1.3) * 2.5,
          410,
          { ...show, time: 0 },
          "none",
          { asleep: true },
        );
        sleepy(c, t, 488, 226);
        // Out, and a thread of smoke to say so
        c.save();
        c.translate(301, 500);
        for (const [w, col, q] of [
          [5, "#e9dcc822", 0],
          [2.2, "#efe4d2aa", 0],
          [1.2, "#efe4d266", 1.4],
        ]) {
          c.beginPath();
          for (let i = 0; i <= 24; i++) {
            const u = i / 24;
            c.lineTo(
              sin(u * 8 - t * 1.6 + q) * 13 * u * k + 60 * u * u,
              -u * 120,
            );
          }
          c.strokeStyle = col;
          c.lineWidth = w;
          c.stroke();
        }
        c.restore();
      },
      spots: {
        moon: [438, 126, 42],
        smoke: [300, 540, 44],
        pal: [466, 450, 60],
        hero: [292, 312, 140],
      },
      says: { pal: ["I saw nothing.", "Ages. Yes."], smoke: ["Puff."] },
    }),
  };

  /* ---------- the owl: a walk to the water by lamplight ---------- */
  const PINE = [
      "#030d0e",
      "#08201f",
      "#113a35",
      "#2a6154",
      "#6d9b74",
      "#dcd796",
    ],
    RIVER = ["#04141a", "#0a2c33", "#15494d", "#3c8078", "#a2c79c", "#fdf0b8"],
    EARTH = ["#0a1312", "#1c2a22", "#47472f", "#8d7441", "#d8a95a", "#ffe3a0"];
  // A pine: tiers of boughs that droop and turn up at the ends
  function pine(c, x, y, h, seed, inks = PINE, o = {}) {
    const r = rng(seed),
      n = 8,
      side = (q) =>
        Array.from({ length: n }, (_, i) => {
          const u = (i + 1) / n,
            w = h * 0.23 * u ** 0.85 * (0.85 + r() * 0.3);
          return [
            q * w,
            -h + h * 0.92 * u,
            q * w * 0.4,
            -h + h * 0.92 * u + h * 0.012,
          ];
        });
    let d = `M0 ${-h}`;
    for (const [a, b, e, f] of side(1))
      d += `Q${e * 0.7} ${b - h * 0.03} ${a} ${b}Q${a * 0.7} ${b + h * 0.035} ${e} ${f}`;
    d += `L0 ${-h * 0.05}`;
    for (const [a, b, e, f] of side(-1).reverse())
      d += `L${e} ${f}Q${a * 0.7} ${b + h * 0.035} ${a} ${b}Q${e * 0.7} ${b - h * 0.03} ${e * 0.55} ${b - h * 0.09}`;
    put(c, x, y, 0, 1, () => {
      rel(
        c,
        `M${-h * 0.022} 4L${-h * 0.014} ${-h * 0.3}L${h * 0.014} ${-h * 0.3}L${h * 0.022} 4Z`,
        WOOD,
        { flow: () => 1.57 },
      );
      rel(c, `${d}Z`, inks, {
        flow: (px, py) => (px > 0 ? 0.75 : 2.4) + sin(py * 0.2) * 0.2,
        gap: clamp(h / 60, 1.8, 4),
        len: h * 0.07,
        light: o.light || [0.6, -0.6, 0.35],
        gain: 0.85,
        base: 0.1,
      });
    });
  }
  // The arm of a signpost, pointing right from its nail
  const arm = (c, long, a, x, y, ferry) =>
    put(c, x, y, a, 1, () =>
      spr(c, `arm ${long} ${ferry || ""}`, [-30, -26, long + 40, 52], (q) => {
        rel(
          q,
          `M-24 -15L${long * 0.4} -17L${long - 22} -15L${long} 1L${long - 24} 17L${long * 0.3} 15L-22 17L-18 3Z`,
          WOOD,
          { flow: () => 0.02, gap: 2, len: 16, base: 0.45 },
        );
        line(
          q,
          `M-14 -7C${long * 0.3} -10 ${long * 0.5} -4 ${long - 26} -8M-12 8C${long * 0.2} 5 ${long * 0.5} 11 ${long - 28} 8`,
          1,
          "#43261f",
        );
        if (ferry) {
          q.translate(long * 0.45, 1);
          line(q, "M-30 9q5 -4 10 0t10 0t10 0t10 0t10 0", 2, "#f3e3b8");
          rel(q, "M-26 -1L26 -1L18 7L-19 7Z", RED, {
            flow: () => 0,
            edge: 1.4,
          });
          rel(q, "M-14 -8L14 -8L14 -1L-14 -1Z", PAPER, {
            flow: () => 0,
            edge: 1.2,
          });
          rel(q, "M0 -15L8 -15L8 -8L0 -8Z", RED, { flow: () => 0, edge: 1.2 });
          line(q, "M8 -14q8 0 8 -4", 1.6, "#f3e3b8");
        }
        dot(q, disc(0, 0, 3.4), "#f4c566");
        line(q, disc(0, 0, 3.4), 1.3);
      }),
    );
  const post = (c, x, top, foot, w) => {
    rel(
      c,
      `M${x - w} ${foot}C${x - w * 0.8} ${(top + foot) / 2} ${x - w * 0.9} ${top + 30} ${x - w * 0.8} ${top}L${x + w * 0.7} ${top}C${x + w} ${top + 40} ${x + w * 0.8} ${(top + foot) / 2} ${x + w} ${foot}Z`,
      WOOD,
      { flow: () => 1.57, gap: 2.4, len: 20, base: 0.35 },
    );
    line(
      c,
      `M${x - 2} ${top + 30}C${x + 3} ${top + 60} ${x - 4} ${top + 90} ${x} ${foot - 30}`,
      1.2,
      "#1d1216",
    );
  };
  const lamp = (c, x, y, s, show, a = 0, hot = 0) => {
    const f = show.time
      ? sin(show.time * 7) * 0.03 + sin(show.time * 2.3) * 0.05
      : 0;
    light(c, 0.75 + f + hot * 0.4, () => glow(c, x, y + 14 * s, 62 * s, 1));
    put(c, x, y, a, 1, () =>
      spr(c, `lamp ${s}`, [-14 * s, -18 * s, 28 * s, 50 * s], (q) =>
        lantern(q, 0, 0, s, 0),
      ),
    );
  };
  // Nobody has noticed the frog. up is how high its hand is.
  function frog(c, x, y, s, up = 1, asleep) {
    put(c, x, y, 0, s, () =>
      spr(
        c,
        `frog ${Math.round(up * 8)} ${asleep || ""}`,
        [-24, -58, 48, 62],
        (q) => {
          const G = ["#173a1f", "#3b7a34", "#83b84a", "#dbe887"],
            h = lerp(-14, -50, up);
          line(q, `M10 -18Q20 ${-22 - 8 * up} 15 ${h}`, 6.4);
          line(q, `M10 -18Q20 ${-22 - 8 * up} 15 ${h}`, 3.6, "#83b84a");
          line(q, `M15 ${h}l-4 -6M15 ${h}l1 -7M15 ${h}l5 -5`, 2.4, "#a9cf5c");
          rel(
            q,
            "M-13 -2C-20 -8 -16 -22 -9 -26C-4 -30 6 -30 10 -26C17 -21 19 -8 13 -2C8 2 -8 2 -13 -2Z",
            G,
            { edge: 1.8 },
          );
          rel(
            q,
            "M-20 1C-20 -9 -12 -10 -8 -4L-3 1ZM20 1C20 -9 12 -10 8 -4L3 1Z",
            G,
            { edge: 1.6 },
          );
          for (const e of [-7, 7]) {
            rel(q, disc(e, -28, 5.6), G, { edge: 1.5 });
            if (asleep) line(q, `M${e - 4} -28q4 4 8 0`, 1.5);
            else {
              dot(q, disc(e, -28.5, 3.6), "#fff6da");
              dot(q, disc(e, -29.4, 1.9), INK);
            }
          }
          line(q, "M-6 -18Q0 -14 6 -18", 1.4);
        },
      ),
    );
  }
  const trunks = (c, list, inks, foot = 600) => {
    for (const [x, w, a] of list)
      rel(
        c,
        `M${x - w * 1.5} ${foot}C${x - w * 0.8} ${foot - 60} ${x - w} 300 ${x - w * 0.8 + a} -10L${x + w * 0.8 + a} -10C${x + w} 300 ${x + w * 0.8} ${foot - 60} ${x + w * 1.6} ${foot}Z`,
        inks,
        {
          flow: (px, py) => 1.57 + sin(py * 0.05 + px) * 0.12,
          gap: 3,
          len: 22,
          base: 0.12,
          light: [0.8, -0.2, 0.4],
          gain: 0.8,
        },
      );
  };
  const road = (c, pts, w0, w1, inks = EARTH) =>
    rel(c, limb(bend(pts), w0, w1), inks, {
      flow: (x, y) => 0.1 * sin(x + y),
      gap: 3,
      len: 15,
      base: 0.5,
      edge: 1.4,
      light: [0.3, -0.5, 0.8],
    });
  // One of them on its way somewhere: a single kept drawing, hopping
  const walker = (c, creature, size, x, y, s, hop, flip) =>
    put(c, x, y - abs(sin(hop)) * 26 * s, sin(hop) * 0.05, s, () => {
      if (flip) c.scale(-1, 1);
      const h = size / 2;
      spr(
        c,
        `walk ${coat(creature)} ${size}`,
        [-h, -h - K.stance(creature) * size, size, size],
        (q) =>
          Creatures.paint(
            q,
            creature.id,
            0,
            -K.stance(creature) * size,
            size,
            K.ink(creature),
            1,
          ),
      );
    });

  const clock = (c, i, [x, y, k, h, m], a, out = 0) =>
    put(c, x, y, a, k, () => {
      if (out > 0.02)
        put(c, 0, 34 + 20 * out, 0, 0.3 + 0.7 * out, () => {
          line(c, "M0 14V0", 3, "#8f4f1f");
          rel(
            c,
            "M-13 14C-14 2 -2 -2 6 4C12 -2 20 4 16 10L22 12L15 16C10 26 -8 26 -13 14Z",
            RED,
            { edge: 1.6 },
          );
          dot(c, disc(12, 8, 1.8), INK);
        });
      spr(c, `clock ${i % 2} ${h} ${m}`, [-28, -34, 56, 88], (q) => {
        line(q, "M0 -34V0", 2.2);
        line(q, "M0 -34V0", 1, "#c9a469");
        rel(
          q,
          disc(0, 24, 24),
          i % 2
            ? BRASS
            : ["#0b2430", "#1f5561", "#3b8d7e", "#a9d3b0", "#eef0c6"],
          { edge: 2 },
        );
        rel(q, disc(0, 24, 18), PAPER, { edge: 1.5, base: 0.6 });
        for (let j = 0; j < 12; j++) {
          const b = (j * PI) / 6;
          line(
            q,
            `M${cos(b) * 13} ${24 + sin(b) * 13}L${cos(b) * 15.5} ${24 + sin(b) * 15.5}`,
            j % 3 ? 1 : 2,
          );
        }
        const hand = (b, l, w) =>
          line(q, `M0 24L${sin(b) * l} ${24 - cos(b) * l}`, w);
        hand(((h + m / 60) * PI) / 6, 8, 2.8);
        hand((m * PI) / 30, 12.5, 1.7);
        dot(q, disc(0, 24, 2), "#8f2a22");
      });
    });

  art.owl = {
    1: scene({
      shape: K.arch,
      clocks: [
        [92, 262, 1.15, 3, 20],
        [150, 176, 0.9, 7, 45],
        [64, 392, 0.9, 10, 10],
        [462, 176, 1.05, 12, 5],
        [534, 270, 1.25, 5, 35],
        [496, 400, 0.95, 9, 0],
        [226, 118, 0.7, 2, 15],
        [388, 122, 0.75, 6, 50],
        [560, 424, 0.7, 8, 25],
        [118, 424, 0.65, 1, 40],
      ],
      layers: [
        (c) => {
          // High up, late in the day
          c.fillStyle = gradient(c, 0, 60, 0, 520, [
            "#0d3a3a",
            "#2f7365",
            "#a9b06c",
            "#efc46a",
          ]);
          c.fillRect(0, 0, 600, 600);
          field(
            c,
            [0, 0, 600, 560],
            ["#0a2e30", "#1e5a52", "#5c9170", "#c3b96c", "#ffdf8e"],
            {
              gap: 5,
              len: 34,
              seed: 9,
              mess: 0.08,
              tone: (x, y) =>
                y / 560 - 0.05 + 0.08 * sin(y / 14 + sin(x / 80) * 2),
              flow: (x, y) => 0.12 * sin(x / 90 + y / 70),
            },
          );
          const r = rng(4);
          for (let i = 0; i < 30; i++)
            pine(c, i * 21 - 5, 612, 74 + r() * 50, i + 3, [
              "#0a2927",
              "#123f3a",
              "#2f6b56",
              "#86a56c",
              "#f0cf7a",
            ]);
          rooftops(c, () => 616, 9, 0.9);
        },
        (c) => {
          const B = ["#150d10", "#35211c", "#6b4527", "#ab7638", "#eabb66"],
            bough = (p, a, b) =>
              rel(c, limb(bend(p), a, b), B, {
                gap: 2.8,
                len: 20,
                base: 0.24,
                light: [0.2, -0.75, 0.45],
              });
          bough(
            [
              [210, 250],
              [150, 214],
              [90, 220],
              [20, 196],
              [-20, 200],
            ],
            30,
            9,
          );
          bough(
            [
              [390, 250],
              [450, 210],
              [520, 226],
              [620, 190],
            ],
            32,
            10,
          );
          bough(
            [
              [180, 420],
              [120, 384],
              [60, 366],
              [-20, 370],
            ],
            24,
            8,
          );
          bough(
            [
              [420, 410],
              [480, 372],
              [540, 384],
              [620, 366],
            ],
            24,
            8,
          );
          bough(
            [
              [250, 170],
              [220, 100],
              [170, 92],
              [110, 118],
            ],
            20,
            5,
          );
          bough(
            [
              [350, 170],
              [384, 96],
              [440, 98],
              [500, 126],
            ],
            20,
            5,
          );
          rel(
            c,
            "M120 620C176 540 170 420 178 320C182 220 206 130 214 -10L392 -10C396 120 420 220 424 320C430 430 430 540 488 620Z",
            B,
            {
              gap: 3,
              len: 26,
              base: 0.24,
              light: [0.6, -0.2, 0.5],
              flow: (x, y) =>
                1.57 +
                sin(y * 0.03 + x * 0.05) * 0.16 +
                (x - 300) * 0.0009 * (y > 480 ? 4 : 1),
              tone: (x, y) => 0.16 * sin(x * 0.2 + sin(y * 0.02) * 3),
            },
          );
          // The hollow, with a lamp lit in it
          const hole = smooth(
            [
              [302, 138],
              [372, 168],
              [410, 260],
              [404, 366],
              [356, 432],
              [246, 434],
              [196, 368],
              [190, 262],
              [230, 166],
            ],
            true,
          );
          rel(
            c,
            smooth(
              [
                [302, 122],
                [386, 154],
                [428, 258],
                [420, 376],
                [366, 450],
                [238, 452],
                [180, 376],
                [172, 258],
                [218, 152],
              ],
              true,
            ),
            B,
            { flow: (x, y) => Math.atan2(y - 290, x - 300) + 1.57, base: 0.42 },
          );
          rel(
            c,
            hole,
            ["#3a1d14", "#7a451e", "#c98032", "#f6bf5a", "#ffe9a8"],
            {
              gap: 3.6,
              len: 22,
              light: [0, 0, 1],
              gain: 0.2,
              flow: (x, y) => Math.atan2(y - 250, x - 300) + 1.57,
              tone: (x, y) => 0.72 - hypot(x - 300, y - 250) / 250,
            },
          );
          rel(c, "M186 420L416 418L424 444L178 446Z", WOOD, { flow: () => 0 });
          const r = rng(8);
          for (let i = 0; i < 70; i++) {
            const [x, y] = [
              [40, 200],
              [100, 214],
              [500, 216],
              [570, 206],
              [60, 364],
              [540, 380],
              [140, 98],
              [470, 106],
              [300, 40],
              [240, 40],
              [360, 40],
            ][i % 11];
            put(
              c,
              x + r() * 90 - 45,
              y + r() * 34 - 22,
              r() * 6,
              0.9 + r() * 0.6,
              () =>
                rel(
                  c,
                  "M0 0C6 -9 18 -9 25 0C18 8 6 8 0 0Z",
                  ["#123c34", "#2f6b4c", "#7fa85a", "#f0d078"],
                  { edge: 1.5 },
                ),
            );
          }
        },
      ],
      live(c, { hero }, show) {
        const t = show.time,
          s = K.since(show, "clock"),
          out =
            s < 2.4
              ? min(1, s * 6, (2.4 - s) * 6) * (0.75 + 0.25 * sin(s * 13))
              : 0,
          dust = show.still
            ? 0.3
            : sin(t * 2.6) * 0.5 * (sin(t * 0.7) > -0.2 ? 1 : 0.1),
          shine = poked(show, "answer", 1.6);
        K.rise(c, 600, K.spring(show.pop, 0.12), () => {
          this.clocks.forEach((k, i) =>
            clock(
              c,
              i,
              k,
              sin(t * (0.9 + i * 0.06) + i * 1.7) * 0.08,
              i === 4 ? out : 0,
            ),
          );
          being(c, hero, 286, 298, 276, show, "hero");
          // The answer, under glass, and the duster for Sundays
          light(c, 0.7 + shine * 0.3, () =>
            glow(c, 392, 392, 62 + shine * 40, 1),
          );
          put(c, 392, 424, 0, 1.1, () => {
            spr(c, "answer", [-30, -72, 60, 80], (q) => {
              rel(q, "M-26 0L26 0L22 8L-22 8Z", WOOD, { flow: () => 0 });
              rel(q, "M-16 0C-14 -10 14 -10 16 0Z", RED, {});
              rel(q, spark(0, -26, 17), BRASS, { edge: 1.5, base: 0.7 });
              q.fillStyle = "#dff3e62e";
              const d = "M-22 0L-22 -36C-22 -66 22 -66 22 -36L22 0Z";
              q.fill(new Path2D(d));
              line(q, d, 3);
              line(q, d, 1.3, "#e6f6ea");
              line(q, "M-15 -10V-36Q-14 -48 -6 -53", 2.4, "#ffffffcc");
              rel(q, disc(0, -62, 4), BRASS, { edge: 1.4 });
            });
          });
          put(c, 448, 326, -0.5 + dust * 0.5, 1, () =>
            spr(c, "duster", [-26, -26, 90, 52], (q) => {
              rel(q, "M8 -3L58 -3L58 3L8 3Z", WOOD, { flow: () => 0 });
              rel(
                q,
                smooth(
                  [
                    [14, 0],
                    [6, 13],
                    [-6, 9],
                    [-12, 20],
                    [-20, 8],
                    [-25, 0],
                    [-20, -9],
                    [-11, -20],
                    [-5, -9],
                    [6, -13],
                  ],
                  true,
                ),
                ["#4a2a55", "#8a5a98", "#c79ac8", "#f6def0"],
                { flow: (x, y) => Math.atan2(y, x - 14) },
              );
            }),
          );
        });
        K.fireflies(c, t, 4, 440, 560);
      },
      spots: {
        hero: [280, 280, 90],
        answer: [394, 392, 38],
        clock: [534, 300, 40],
      },
      says: { answer: ["It is a good one."], clock: ["Cuckoo. Roughly."] },
    }),
    2: scene({
      shape: K.square,
      layers: [
        (c) => {
          dusk(c, 8, "#12503f", 0.42);
          halo(c, 440, 158, 260, "#ffe9ae", 0.55);
          K.moon(c, 440, 158, 92);
        },
        (c) => {
          const r = rng(6);
          for (let x = -10; x < 620; x += 26 + r() * 16)
            pine(
              c,
              x,
              474 + abs(x - 300) * 0.02,
              74 + r() * 60 + abs(x - 300) * 0.16,
              5 + x,
              ["#0a2927", "#123f3a", "#246055", "#4f8a72", "#a8bf8a"],
            );
          land(c, (x) => 462 + 10 * cos(x / 110), PINE, 9, {
            lamps: [[210, 500, 210, 0.5]],
            top: 0.4,
          });
          road(
            c,
            [
              [650, 458],
              [560, 470],
              [476, 480],
              [462, 498],
              [448, 520],
              [390, 556],
              [340, 640],
            ],
            2,
            44,
          );
          road(
            c,
            [
              [-40, 466],
              [50, 474],
              [118, 482],
              [136, 498],
              [146, 520],
              [200, 556],
              [250, 640],
            ],
            2,
            40,
          );
        },
        (c) => {
          land(
            c,
            (x) => 566 - 12 * Math.exp(-(((x - 295) / 90) ** 2)),
            PINE,
            4,
            { grass: 0.9, lamps: [[230, 550, 200, 0.55]] },
          );
          pine(c, 16, 612, 380, 3);
          pine(c, 590, 612, 330, 7);
          post(c, 296, 318, 572, 15);
          grass(c, 262, 332, () => 574, 0.9, 5, { inks: PINE });
        },
      ],
      sky: (c, cast, show) => K.moonlit(c, show, 440, 158, 92),
      live(c, { hero }, show) {
        const t = show.time,
          pop = show.pop,
          swing = (i) =>
            show.still
              ? 0
              : Math.exp(-max(0, pop - 0.5) * 1.3) * sin(pop * 5 + i * 2) * 0.5,
          spin = K.since(show, "arm"),
          whirl = spin < 1.6 ? ease(spin, 0, 1.6) * 4 * PI : 0;
        K.rise(c, 600, K.spring(pop, 0.3), () => {
          arm(c, 118, 1.62 + swing(3), 312, 470);
          arm(c, 104, -1.12 + swing(2), 306, 452);
          arm(c, 150, 0.07 + swing(1) + whirl, 298, 412, true);
          arm(c, 146, 3.24 + swing(0), 294, 374);
          const a = sin(t * 1.1) * 0.06 + swing(0) * 0.5;
          lamp(c, 176, 402, 1.7, show, a);
          being(c, hero, 292, 202, 332, show, "hero");
        });
        frog(c, 372, 574, 0.95);
        K.fireflies(c, t, 5, 440, 560);
      },
      spots: {
        hero: [292, 210, 110],
        moon: [440, 158, 84],
        arm: [400, 416, 60],
      },
      says: { moon: ["Never mind."], arm: ["That way. Probably."] },
    }),
    3: scene({
      up: 2,
      shape: K.square,
      layers: [
        (c) => {
          c.fillStyle = gradient(c, 0, 0, 0, 560, [
            "#0a2927",
            "#1c5348",
            "#6d9b74",
            "#c9b46a",
          ]);
          c.fillRect(0, 0, 600, 600);
          field(
            c,
            [0, 0, 600, 560],
            ["#0d2f2c", "#1f574c", "#4f8a6d", "#a8bf83", "#f1dc9a"],
            {
              gap: 4.6,
              len: 24,
              seed: 6,
              tone: (x, y) =>
                clamp(0.95 - hypot(x - 420, (y - 400) * 0.9) / 430),
              flow: (x, y) => Math.atan2(y - 400, x - 420) + 1.57,
            },
          );
          trunks(
            c,
            [
              [42, 9, 6],
              [104, 7, -4],
              [226, 8, 5],
              [292, 6, -3],
              [352, 8, 4],
              [520, 7, -6],
              [574, 10, 3],
            ],
            ["#123a35", "#1f564c", "#3f7f69", "#86ab7c"],
            480,
          );
        },
        (c) => {
          land(
            c,
            (x) => 448 + 6 * sin(x / 70),
            ["#07201e", "#113a34", "#2a6154", "#6d9b74", "#dcd796"],
            12,
            { grass: 1.1, lamps: [[440, 470, 260, 0.5]] },
          );
          trunks(
            c,
            [
              [14, 22, -8],
              [590, 24, 10],
            ],
            PINE,
            520,
          );
        },
        (c) => {
          land(c, (x) => 508 + 4 * sin(x / 90), EARTH, 5, {
            top: 0.35,
            lamps: [[440, 536, 260, 0.62]],
          });
          grass(c, -5, 90, () => 512, 1, 3, { inks: PINE });
          grass(c, 540, 605, () => 512, 1, 4, { inks: PINE });
          post(c, 160, 378, 566, 14);
          grass(c, 122, 198, () => 570, 0.9, 7, { inks: PINE });
          // The branch that the lantern hangs from
          rel(
            c,
            limb(
              [
                [620, 60],
                [560, 84],
                [510, 78],
                [464, 96],
              ],
              13,
              3,
            ),
            WOOD,
            {},
          );
          line(c, "M520 82V148", 3.6);
          line(c, "M520 82V148", 1.6, "#c9a469");
        },
      ],
      live(c, { hero, pal }, show) {
        const pop = show.pop,
          t = show.time,
          come = 1 - ease(pop, 0.5, 1.3),
          proud = show.still
            ? 1
            : ease(pop, 1.9, 0.35) * (1 - 0.8 * ease(pop, 3.4, 1.2)),
          creak = poked(show, "arm", 1.2);
        seen(c, 0.5, () => halo(c, 444, 536, 170, "#ffc65a"));
        lamp(c, 520, 156, 2.1, show, sin(t * 0.9) * 0.05);
        arm(
          c,
          168,
          0.05 + sin(t * 20) * 0.06 * creak + creak * 0.1,
          166,
          434,
          true,
        );
        put(
          c,
          160,
          384,
          0,
          1,
          () => being(c, hero, 0, -106, 292, show, "hero"),
          1 + proud * 0.07,
        );
        stand(c, pal, K.at(446 + come * 230, 552, 262), show, "pal", -1, {
          hop: come && t ? abs(sin(come * 9)) * 26 : 0,
        });
        frog(c, 302, 572, 1.05);
      },
      spots: {
        hero: [160, 280, 112],
        pal: [446, 430, 116],
        arm: [270, 440, 62],
      },
      says: { arm: ["It does say."] },
    }),
    4: scene({
      up: 2,
      shape: K.arch,
      layers: [
        (c) => {
          dusk(c, 15, "#10504a", 0.4);
          const r = rng(9);
          for (let x = 190; x < 620; x += 15 + r() * 12)
            pine(c, x, 316, 30 + r() * 34, 3 + x, [
              "#0a2927",
              "#123f3a",
              "#246055",
              "#4f8a72",
            ]);
          sea(
            c,
            312,
            600,
            RIVER,
            5,
            (x, y) =>
              0.85 *
              Math.exp(-(((x - 392) / (26 + (y - 312) * 0.3)) ** 2)) *
              (y > 340 ? 1 : 0.5),
          );
        },
        (c) => {
          // The hill, and the road down it
          const crest = (x) =>
            x < 380
              ? 150 + 296 * ease(x, -60, 420) + 6 * sin(x / 26)
              : 445 + (x - 380) * 3;
          land(c, crest, PINE, 7, { top: 0.35, lamps: [[380, 470, 240, 0.4]] });
          road(
            c,
            [
              [20, 166],
              [96, 206],
              [180, 250],
              [206, 290],
              [150, 326],
              [80, 360],
              [66, 402],
              [120, 446],
              [210, 472],
              [300, 490],
            ],
            3,
            17,
          );
          for (const [x, y, h, s] of [
            [84, 192, 110, 5],
            [142, 226, 96, 12],
            [244, 322, 150, 8],
            [276, 384, 120, 9],
            [18, 330, 250, 3],
            [138, 306, 74, 6],
            [176, 426, 104, 14],
            [30, 556, 400, 11],
            [575, 330, 120, 21],
            [604, 336, 170, 23],
          ])
            pine(c, x, y, h, s);
        },
        (c) => {
          land(
            c,
            (x) => (x < 250 ? 520 + 10 * sin(x / 40) : 520 + (x - 250) * 1.3),
            PINE,
            3,
            { grass: 0.9, lamps: [[300, 520, 200, 0.5]] },
          );
          for (const x of [262, 336, 412, 488, 556])
            rel(
              c,
              `M${x - 7} 500L${x + 7} 500L${x + 6} 610L${x - 6} 610Z`,
              WOOD,
              { flow: () => 1.57, gap: 2.4, len: 16, base: 0.2 },
            );
          rel(c, "M196 494L600 490L600 512L196 516Z", WOOD, {
            flow: () => 0,
            gap: 2.4,
            len: 22,
            base: 0.42,
          });
          for (let x = 214; x < 600; x += 27)
            line(c, `M${x} 495l3 18`, 1.7, "#1d1216");
          // The last post, for sitting on
          rel(c, "M304 498L306 446L328 446L330 498Z", WOOD, {
            flow: () => 1.57,
            gap: 2.2,
            len: 14,
            base: 0.4,
          });
          rope(c, 306, 474, 328, 474, 5);
          rel(c, "M386 496L388 256L396 256L399 496Z", WOOD, {
            flow: () => 1.57,
            gap: 2,
            len: 18,
            base: 0.4,
          });
          rel(
            c,
            limb(
              [
                [392, 264],
                [410, 252],
                [428, 260],
              ],
              4,
              2.6,
            ),
            WOOD,
            {},
          );
        },
      ],
      far(c, cast, show) {
        // The ferry has not waited.
        const t = show.time,
          go = show.still ? 1 : ease(show.pop, 1, 9),
          toot = poked(show, "ferry", 1.8);
        put(
          c,
          486 + go * 42,
          352 + sin(t * 1.2) * 1.2,
          sin(t * 0.9) * 0.012,
          1,
          () => {
            spr(c, "ferry", [-66, -84, 190, 110], (q) => {
              rel(q, "M8 -46L30 -48L31 -78L10 -76Z", RED, { flow: () => 0 });
              rel(q, "M9 -68L31 -70L31 -77L10 -75Z", PAPER, {
                flow: () => 0,
                edge: 1,
              });
              rel(q, "M-40 -14L-38 -48L110 -48L110 -14Z", PAPER, {
                flow: () => 0,
                inks: PAPER,
              });
              rel(q, "M-46 -46L-40 -54L110 -54L110 -46Z", RED, {
                flow: () => 0,
              });
              rel(
                q,
                "M-56 -16L110 -16L110 16L-42 16C-50 8 -54 -4 -56 -16Z",
                ["#0b1c22", "#1f4a4c", "#4d8a7c", "#b9dcb8"],
                { flow: () => 0 },
              );
              line(q, "M-54 -8H110", 2, "#f4c566");
              for (const x of [-22, 22]) {
                dot(q, disc(x, -31, 9), INK);
                dot(q, disc(x, -31, 7), x < 0 ? "#ffd06a" : "#26444a");
                line(q, `M${x - 7} -31h14M${x} -38v14`, 1.3);
              }
              line(
                q,
                "M-62 17q8 -5 16 0t16 0t16 0t16 0t16 0t16 0",
                2,
                "#cfe0bd",
              );
            });
            light(c, 0.8, () => glow(c, -22, -31, 34, 0.7 + toot * 0.3));
            for (let i = 0; i < 3; i++) {
              const u = t ? (t * 0.25 + i / 3) % 1 : i / 3;
              seen(c, 0.6 * sin(u * PI) + toot * 0.3, () =>
                puff(c, 24 - u * 34, -84 - u * 34, 5 + u * 9 + toot * 5),
              );
            }
          },
        );
      },
      live(c, { hero, pal }, show) {
        const t = show.time,
          pop = show.pop,
          way = bend(
            [
              [20, 166],
              [180, 250],
              [206, 290],
              [80, 360],
              [66, 402],
              [210, 472],
              [270, 490],
            ],
            4,
          ),
          at = (u) => {
            const p = clamp(u) * (way.length - 1),
              i = min(way.length - 2, p | 0),
              f = p - i;
            return [
              lerp(way[i][0], way[i + 1][0], f),
              lerp(way[i][1], way[i + 1][1], f),
            ];
          },
          bell = poked(show, "bell", 1.4),
          go = (from) => (show.still ? 1 : clamp((pop - from) / 3.2)),
          come = (creature, from, size, to, who, still) => {
            const u = go(from),
              v = ease(pop, from + 3.1, 0.9);
            if (u <= 0) return;
            if (show.still || v >= 1) return still();
            const [x, y] = at(u),
              s = lerp(0.24, 0.72, u);
            walker(
              c,
              creature,
              size,
              lerp(x, to[0], v),
              lerp(y, to[1], v) - sin(v * PI) * 40,
              lerp(s, 1, v),
              u * 26,
              who === "hero" ? false : true,
            );
          };
        light(c, 0.5, () => halo(c, 392, 480, 170, "#ffb84a", 0.6));
        come(hero, 0.6, 158, [317, 446], "hero", () =>
          stand(c, hero, K.at(317, 450, 158), show, "hero", -1),
        );
        come(pal, 0.95, 176, [478, 496], "pal", () =>
          stand(c, pal, K.at(480, 494, 176), show, "pal", -1),
        );
        lamp(
          c,
          426,
          272,
          1.5,
          show,
          sin(t * 1.4) * 0.05 + sin(t * 18) * 0.3 * bell,
          bell,
        );
        // Two bends behind, with its hand up
        frog(c, 92, 424, 0.62);
        fox(c, 270, 336, 0.27, { parts: ["tail"] });
      },
      spots: {
        hero: [317, 385, 68],
        pal: [482, 430, 76],
        ferry: [545, 330, 48],
        bell: [426, 292, 34],
      },
      says: { ferry: ["All aboard?"], bell: ["Ting."] },
    }),
    5: scene({
      up: 1,
      shape: K.square,
      stars: [412, 170, 284],
      layers: [
        (c) => {
          dusk(c, 21, "#0c4456", 0.42);
          c.fillStyle = gradient(c, 0, 170, 0, 336, ["#7fb59a00", "#8fc0a066"]);
          c.fillRect(0, 170, 600, 166);
          const r = rng(5);
          for (let x = -8; x < 620; x += 13 + r() * 13)
            pine(c, x, 338, 22 + r() * 30 + abs(x - 300) * 0.09, 3 + x, PINE);
          sea(
            c,
            334,
            610,
            ["#04141c", "#08293a", "#0f4252", "#2f7480", "#8fc0a8", "#fff0c4"],
            11,
            (x, y) =>
              0.5 *
              Math.exp(-(((x - 410) / 150) ** 2) - ((y - 450) / 110) ** 2),
          );
        },
        (c) => {
          for (const x of [34, 112, 190])
            rel(
              c,
              `M${x - 8} 480L${x + 8} 480L${x + 7} 610L${x - 7} 610Z`,
              WOOD,
              { flow: () => 1.57, gap: 2.4, base: 0.2 },
            );
          rel(c, "M-10 466L226 470L226 492L-10 494Z", WOOD, {
            flow: () => 0,
            gap: 2.4,
            len: 22,
            base: 0.42,
          });
          for (let x = 12; x < 226; x += 29)
            line(c, `M${x} 470l3 20`, 1.7, "#1d1216");
          rel(
            c,
            smooth(
              [
                [404, 612],
                [420, 560],
                [462, 546],
                [520, 540],
                [578, 548],
                [612, 566],
                [612, 612],
              ],
              true,
            ),
            ROCK,
            { flow: (x, y) => 0.3 + sin(x * 0.05) * 0.5 },
          );
          rel(
            c,
            "M268 562C280 548 330 548 340 560L308 562L336 570C318 580 276 578 268 562Z",
            ["#0d2f2a", "#2a6154", "#6d9b74", "#dcd796"],
            { flow: () => 0.1 },
          );
        },
      ],
      sky(c, cast, show) {
        written(c, cast, show, this.stars, [140, 150, 200]);
        // The same again in the river, in pieces
        const step = Math.round(show.progress * 40),
          [x, y, side] = this.stars,
          key = `${zoom} ${cast.name} ${step}`;
        if (this.key !== key) {
          this.key = key;
          this.glass ??= K.sheet(1, 1);
          this.glass.width = this.glass.height = Math.ceil((side + 40) * zoom);
          const q = this.glass.getContext("2d");
          q.scale(zoom, zoom);
          q.globalAlpha = 0.5 * min(1, show.progress * 1.5);
          Creatures.paint(
            q,
            "owl",
            side / 2 + 20,
            side / 2 + 20,
            side,
            K.ink(cast.hero),
            1,
          );
          q.globalAlpha = 1;
          Creatures.constellate(
            q,
            cast.name,
            side / 2 + 20,
            side / 2 + 20,
            side,
            { progress: show.progress, id: cast.hero.id },
          );
        }
        const wild = poked(show, "water", 2.4);
        seen(c, 0.62, () =>
          wet(c, this.glass, x, 344, side + 40, (side + 40) * 0.76, show.time, {
            wild,
            flip: true,
            color: "#0a3040",
            ripples: 9,
          }),
        );
        if (wild)
          for (const q of [0, 0.25]) {
            const u = 1 - wild - q;
            if (u > 0)
              seen(c, (1 - u) * 0.9, () =>
                line(c, disc(400, 450, 20 + u * 170, 6 + u * 46), 2, "#d8eccb"),
              );
          }
      },
      live(c, { pal }, show) {
        fox(c, 158, 472, 0.78);
        stand(c, pal, K.at(510, 552, 150), show, "pal", 0.75);
        frog(
          c,
          304,
          562,
          0.8,
          show.still ? 0.45 : 1 - 0.55 * ease(show.pop, 4.4, 5),
        );
        K.fireflies(c, show.time, 5, 350, 560);
      },
      spots: {
        fox: [150, 390, 86],
        pal: [510, 486, 66],
        water: [370, 440, 70],
      },
    }),
    6: scene({
      up: 1,
      shape: K.round,
      clocks: [
        [118, 366, 0.9, 2, 40],
        [196, 392, 1.1, 7, 5],
        [330, 366, 0.85, 10, 25],
        [352, 150, 0.9, 4, 50],
        [486, 196, 1.15, 11, 10],
        [112, 470, 0.75, 1, 15],
        [300, 232, 0.7, 8, 35],
        [412, 262, 0.72, 5, 0],
      ],
      layers: [
        (c) => {
          dusk(c, 44, "#07302f", 0.6);
          halo(c, 420, 118, 170, "#ffe9ae", 0.4);
          put(c, 420, 118, 0, 1, () => moon(c, 40));
          for (let i = 0; i < 16; i++)
            pine(c, i * 42 - 10, 520, 120 + ((i * 53) % 90), i + 2, [
              "#041514",
              "#0a2624",
              "#14403a",
              "#2a6154",
            ]);
          c.fillStyle = "#04141acc";
          c.fillRect(0, 0, 600, 600);
          c.globalAlpha = 1;
          halo(c, 420, 118, 230, "#ffe9ae", 0.3);
          put(c, 420, 118, 0, 1, () => moon(c, 40));
        },
        (c) => {
          const B = ["#050c12", "#141c20", "#2c3530", "#5b6048", "#a39a66"],
            bark = (p, a, b) =>
              rel(c, limb(bend(p), a, b), B, {
                gap: 2.8,
                len: 20,
                base: 0.2,
                light: [0.3, -0.75, 0.4],
              });
          bark(
            [
              [20, 640],
              [44, 480],
              [24, 330],
              [60, 180],
              [30, -20],
            ],
            58,
            44,
          );
          bark(
            [
              [36, 372],
              [130, 346],
              [250, 340],
              [330, 322],
              [400, 326],
            ],
            22,
            5,
          );
          bark(
            [
              [250, 342],
              [300, 356],
              [352, 350],
            ],
            8,
            3,
          );
          bark(
            [
              [52, 190],
              [170, 128],
              [300, 118],
              [390, 92],
            ],
            17,
            4,
          );
          bark(
            [
              [590, 640],
              [556, 520],
              [574, 380],
              [540, 230],
              [580, 60],
            ],
            50,
            38,
          );
          bark(
            [
              [560, 520],
              [480, 490],
              [380, 486],
              [300, 468],
              [252, 474],
            ],
            22,
            5,
          );
          bark(
            [
              [548, 226],
              [500, 170],
              [450, 164],
              [400, 182],
            ],
            14,
            4,
          );
          bark(
            [
              [540, 270],
              [470, 238],
              [400, 236],
            ],
            9,
            3,
          );
          land(c, (x) => 556 + 6 * sin(x / 50), PINE, 5, {
            grass: 0.8,
            top: 0.24,
          });
          const r = rng(12);
          for (let i = 0; i < 26; i++) {
            const [x, y] = [
              [90, 356],
              [390, 326],
              [350, 352],
              [386, 94],
              [262, 474],
              [404, 182],
              [404, 236],
            ][i % 7];
            put(
              c,
              x + r() * 40 - 20,
              y + r() * 16 - 6,
              r() * 6,
              0.8 + r() * 0.5,
              () =>
                rel(
                  c,
                  "M0 0C6 -8 16 -8 22 0C16 7 6 7 0 0Z",
                  ["#0a2624", "#1c4a3c", "#437a58", "#8cab70"],
                  { edge: 1.4 },
                ),
            );
          }
        },
      ],
      live(c, { hero, pal }, show) {
        const t = show.time,
          s = K.since(show, "clock"),
          out =
            s < 2.4
              ? min(1, s * 6, (2.4 - s) * 6) * (0.75 + 0.25 * sin(s * 13))
              : 0;
        this.clocks.forEach((k, i) =>
          clock(
            c,
            i,
            k,
            sin(t * (0.9 + i * 0.07) + i * 1.7) * 0.09,
            i === 1 ? out : 0,
          ),
        );
        being(c, hero, 214, 238 + sin(t * 1.3) * 1.6, 276, show, "hero", {
          asleep: true,
        });
        stand(c, pal, K.at(430, 486, 186), show, "pal", -1);
        frog(c, 268, 572, 0.85, 1, true);
        night(c, 0.26, "#06202c");
        sleepy(c, t, 292, 168);
      },
      spots: {
        clock: [196, 420, 34],
        hero: [214, 238, 100],
        pal: [420, 400, 84],
        moon: [420, 118, 38],
      },
      says: { clock: ["Cuckoo. Roughly."], pal: ["What time is it?"] },
    }),
  };

  /* ---------- the jellyfish: two moons, one up and one down ---------- */
  const DEEP = [
      "#030a20",
      "#08183c",
      "#123463",
      "#2c6a98",
      "#8cc0cd",
      "#fdf0c8",
    ],
    TEAL = ["#0b2430", "#1f5561", "#3b8d7e", "#a9d3b0", "#eef0c6"],
    BLUE = { key: "blue", inks: ["#123039", "#2f7a74", "#7fc0a0", "#e2f0c8"] };
  // Fish, who have seen it and are saying nothing. They look right unless turned round.
  const fish = (c, x, y, s, a = 0, o = {}) =>
    put(c, x, y, a, s, () => {
      if (o.flip) c.scale(-1, 1);
      spr(c, `fish ${o.key || ""}`, [-30, -26, 56, 44], (q) => {
        const F = o.inks || ["#5a241a", "#c4602c", "#f0a24c", "#ffe0a0"];
        rel(
          q,
          "M-14 -1C-20 -6 -26 -12 -27 -9C-24 -3 -24 3 -27 9C-24 12 -19 6 -14 1Z",
          F,
          { edge: 1.4 },
        );
        rel(q, "M-4 -7C0 -15 8 -14 9 -7Z", F, { edge: 1.3 });
        rel(q, "M-17 0C-10 -11 12 -13 22 0C12 12 -10 10 -17 0Z", F, {
          edge: 1.6,
          flow: () => 0,
        });
        line(q, "M-7 -5q4 5 0 10M-1 -6q4 6 0 12", 1, F[0]);
        line(q, "M10 -7q5 7 1 14", 1.3, F[0]);
        if (o.shut) line(q, "M12 -2q2.500 3 5 0", 1.4);
        else {
          dot(q, disc(14.5, -2.4, 3.2), "#fff6da");
          dot(q, disc(15.4, -2.4, 1.7), INK);
        }
        if (o.cap) {
          rel(q, "M5 -8C8 -20 -4 -24 -12 -20C-6 -18 -4 -12 -3 -8Z", RED, {
            edge: 1.3,
          });
          dot(q, disc(-13, -19, 3), "#fff6da");
          line(q, "M-4 -8.500Q2 -11 7 -7.500", 2.6, "#fff6da");
        }
        if (o.yawn)
          rel(q, disc(20.5, 2, 3, 4.4), ["#2b0f1c", "#5a1d2c"], { edge: 1.2 });
      });
    });
  // A clinker-built boat, in two halves so that somebody can be in between. The rim is at y 0.
  const boat = (c, half) =>
    spr(c, `boat ${half}`, [-168, -46, 340, 156], (q) => {
      if (half === "back") {
        rel(
          q,
          "M-152 -20C-90 -42 90 -42 158 -26C120 6 60 12 0 12C-60 12 -110 6 -152 -20Z",
          ["#1d1216", "#43261f", "#7c4a2a", "#a5733f"],
          { flow: () => 0.02, light: [0, 0.7, 0.4] },
        );
        return;
      }
      const side = (a, b) =>
        `M${-152 + a * 0.42} ${-20 + a}C-104 ${4 + a} -54 ${10 + a} 0 ${10 + a}C62 ${10 + a} 116 ${4 + a} ${158 - a * 0.42} ${-26 + a}C${150 - b * 0.4} ${b * 0.6} ${140 - b * 0.5} ${b * 0.8} ${120 - b * 0.4} ${b}C60 ${14 + b} -60 ${14 + b} ${-114 + b * 0.4} ${b}C${-134 + b * 0.5} ${b * 0.8} ${-146 + b * 0.4} ${b * 0.6} ${-152 + a * 0.42} ${-20 + a}Z`;
      for (const [a, b, inks] of [
        [60, 88, WOOD],
        [44, 72, WOOD],
        [28, 54, WOOD],
        [12, 38, TEAL],
        [0, 20, RED],
      ])
        rel(q, side(a, b), inks, {
          flow: (x) => -x * 0.0012,
          gap: 2.4,
          len: 20,
          base: 0.4,
          edge: 2,
        });
      for (const [w, col] of [
        [8, INK],
        [4.6, "#e6b565"],
      ])
        line(q, "M-150 -20C-104 4 -54 10 0 10C62 10 116 4 156 -26", w, col);
    });
  const oar = (c, x, y, a, s = 1) =>
    put(c, x, y, a, s, () =>
      spr(c, "oar", [-14, -70, 28, 190], (q) =>
        rel(
          q,
          "M-3 -66L3 -66L3 70C12 78 11 108 6 116L-6 116C-11 108 -12 78 -3 70Z",
          WOOD,
          { flow: () => 1.57, edge: 1.7, base: 0.5 },
        ),
      ),
    );
  // Little waves along the foot of something that floats
  const wash = (c, x, y, w, t, inks = DEEP) =>
    put(c, x + sin(t * 1.1) * 4, y, 0, 1, () =>
      spr(c, `wash ${w} ${inks[1]}`, [-w / 2 - 12, -16, w + 24, 50], (q) => {
        const n = Math.round(w / 26),
          s = w / n;
        let d = `M${-w / 2} 6`;
        for (let i = 0; i < n; i++)
          d += `q${s * 0.35} ${-15 - 3 * sin(i * 3)} ${s * 0.72} -8q${-s * 0.24} 6 ${s * 0.28} 8`;
        q.fillStyle = gradient(q, 0, 0, 0, 34, [
          inks[2],
          inks[1],
          `${inks[1]}00`,
        ]);
        q.fill(new Path2D(`${d}L${w / 2 - 14} 24Q0 44 ${-w / 2 + 14} 24Z`));
        line(q, d, 3.6);
        line(q, d, 1.7, "#cfe6dd");
        line(
          q,
          `M${-w * 0.36} 14q12 5 26 0M${w * 0.08} 18q14 5 30 0M${w * 0.26} 12q10 4 20 0`,
          1.4,
          inks[4],
        );
      }),
    );
  // The other Moon, who lives in the sea
  const glassy = (c, x, y, r, show, tall = 0.8) => {
    seen(c, 0.92, () =>
      wet(c, moon(null, r), x, y - r * tall, r * 2.1, r * 2 * tall, show.time, {
        wild: poked(show, "glass", 2.2),
        color: "#143a6c",
      }),
    );
    const at = show.pokes?.glass;
    if (at && show.time - at.at > 0.2)
      put(
        c,
        x,
        y,
        0,
        -1,
        () =>
          K.moonlit(
            c,
            { time: show.time, pokes: { moon: { ...at, at: at.at + 0.2 } } },
            0,
            0,
            r,
          ),
        tall,
      );
  };
  const moonpath = (px, w) => (x, y) =>
    Math.exp(-(((x - px) / (w + (y - 300) * 0.2)) ** 2)) * 0.75;
  const rock = (c, p, seed = 1, inks = ROCK) =>
    rel(c, smooth(p, true), inks, {
      flow: (x, y) => 0.5 + sin(x * 0.045 + seed) * 0.8,
      light: [0.6, -0.65, 0.4],
      base: 0.16,
    });
  const ledges = (c, list) => {
    for (const [x, y] of list)
      line(
        c,
        `M${x} ${y}q14 -6 34 2M${x + 6} ${y + 8}q10 -3 22 2`,
        2,
        "#060d18",
      );
  };
  function bubbles(c, t, list) {
    for (const [i, [x, y, r, rise]] of list.entries()) {
      const u = t ? (t * 0.22 + i * 0.29) % 1 : 0.4;
      seen(c, sin(u * PI) * 1.2, () =>
        put(c, x + sin(u * 9 + i) * 5, y - u * rise, 0, 1, () => {
          line(c, disc(0, 0, r), 1.5, "#bfe3e2");
          line(
            c,
            `M${-r * 0.5} ${-r * 0.3}q${r * 0.2} ${-r * 0.4} ${r * 0.5} ${-r * 0.4}`,
            1.3,
            "#ffffff",
          );
        }),
      );
    }
  }
  const drip = (c, x, y) =>
    dot(c, `M${x} ${y}q5 8 0 11q-5 -3 0 -11z`, "#c8ecec");

  const CORAL = ["#6b2436", "#c4503f", "#f08a55", "#ffd9a0"];
  const rays = (c, inks, top, px) =>
    field(c, [0, top, 600, 600 - top], inks, {
      gap: 5,
      len: 34,
      seed: 8,
      wide: 1.5,
      mess: 0.08,
      flow: (x, y) => Math.atan2(y + 60, x - px),
      tone: (x, y) =>
        0.78 -
        (y - top) / 560 -
        abs(sin(Math.atan2(y + 60, x - px) * 11)) * 0.18 -
        abs(x - px) / 1300,
    });
  const weed = (c, x, y, h, seed, inks) => {
    const r = rng(seed);
    for (let i = 0; i < 6; i++) {
      const q = (i - 2.5) * 11,
        l = h * (0.55 + r() * 0.5);
      rel(
        c,
        limb(
          bend([
            [x + q * 0.4, y],
            [x + q + 7, y - l * 0.35],
            [x + q - 7, y - l * 0.7],
            [x + q * 1.5 + 5, y - l],
          ]),
          6,
          1.4,
        ),
        inks,
        { flow: () => 1.57 },
      );
    }
  };
  // The top of the water, seen from the side
  const surface = (c, t, y, k = 1) => {
    for (const [q, w, col] of [
      [0, 9, "#0d3a6a88"],
      [0, 4, "#dff3e6"],
      [7, 1.8, "#8cc6d4"],
    ]) {
      let d = `M-5 ${y + q}`;
      for (let i = 0; i < 16; i++)
        d += `q10 ${(-9 - 4 * sin(t * 1.6 + i * 1.3 + q)) * k} 20 0t20 0`;
      line(c, d, w * (0.5 + k / 2), col);
    }
  };
  art.jellyfish = {
    1: scene({
      shape: K.arch,
      layers: [
        (c) => {
          c.fillStyle = "#0b2656";
          c.fillRect(0, 0, 600, 600);
          rays(
            c,
            ["#071a44", "#0f3a70", "#1f6696", "#58a3b8", "#bfe0d2", "#fff2c8"],
            0,
            300,
          );
          for (const [x, h] of [
            [70, 150],
            [140, 90],
            [470, 120],
            [540, 170],
          ])
            rock(
              c,
              [
                [-80, 0],
                [-52, -h * 0.6],
                [-16, -h],
                [24, -h * 0.8],
                [70, 0],
              ].map(([a, b]) => [x + a, 560 + b]),
              x,
              ["#0a2250", "#143f74", "#2a6a94", "#5fa3b4"],
            );
        },
        (c) => {
          const S = ["#06142f", "#123a62", "#2f7488", "#7db8a4", "#f0e2a8"];
          land(
            c,
            (x) => 540 + 10 * cos(x / 70),
            ["#0c1f3c", "#2d4a5c", "#6f8570", "#c4b27c", "#f7e2a8"],
            6,
            { top: 0.3, lamps: [[300, 560, 300, 0.45]] },
          );
          weed(c, 60, 566, 190, 4, S);
          weed(c, 548, 566, 220, 7, S);
          // Laid for two
          rel(c, "M404 552L408 500L420 500L426 552Z", WOOD, {
            flow: () => 1.57,
          });
          rel(
            c,
            disc(414, 498, 56, 9),
            ["#8a3b3a", "#d2714e", "#f6b07a", "#ffe6c0"],
            { flow: () => 0 },
          );
          for (const x of [388, 440]) {
            line(c, `M${x + 9} 482q11 1 1 9`, 3);
            line(c, `M${x + 9} 482q11 1 1 9`, 1.4, "#f7e6bd");
            rel(
              c,
              `M${x - 11} 478L${x + 11} 478C${x + 10} 492 ${x + 5} 496 ${x} 496C${x - 5} 496 ${x - 10} 492 ${x - 11} 478Z`,
              PAPER,
              { edge: 1.6 },
            );
            line(c, `M${x - 9} 484q9 4 18 0`, 1.6, "#3b8d7e");
          }
        },
      ],
      sky(c, cast, show) {
        light(c, 0.7, () => halo(c, 300, 124, 210, "#ffe9ae", 0.9));
        glassy(c, 300, 128, 70, show, 0.9);
      },
      live(c, { hero }, show) {
        const t = show.time;
        surface(c, t, 44, 0.6);
        being(c, hero, 262, 352, 330, show, "hero", { turn: 0.16 });
        bubbles(c, t, [
          [120, 420, 6, 220],
          [140, 440, 4, 200],
          [430, 460, 5, 200],
          [500, 400, 4, 180],
        ]);
        // Nobody says anything.
        for (const [i, [x, y, flip]] of [
          [92, 330, true],
          [64, 372, true],
          [112, 402, true],
          [486, 318],
          [528, 352],
          [482, 392],
          [544, 408],
        ].entries())
          fish(c, x, y + sin(t * 1.3 + i * 1.3) * 4, 1.25, sin(t + i) * 0.05, {
            flip,
            ...(i % 2 ? BLUE : {}),
          });
      },
      spots: {
        hero: [262, 330, 110],
        glass: [300, 128, 66],
        fish: [510, 360, 60],
        tea: [414, 490, 44],
      },
      says: {
        glass: ["Goodnight, you."],
        fish: ["Say nothing."],
        tea: ["Two sugars. For the Moon."],
      },
    }),
    2: scene({
      up: 1,
      shape: K.square,
      layers: [
        (c) => {
          dusk(c, 14, "#0d2a6a", 0.4);
          halo(c, 352, 136, 300, "#ffe9ae", 0.6);
          rock(
            c,
            [
              [508, 318],
              [526, 286],
              [552, 276],
              [580, 262],
              [612, 270],
              [616, 318],
            ],
            3,
          );
          sea(c, 306, 606, DEEP, 4, moonpath(352, 34));
        },
        (c) => {
          c.fillStyle = "#030a20bb";
          c.fill(new Path2D(disc(152, 452, 168, 26)));
          rock(
            c,
            [
              [-14, 452],
              [8, 398],
              [44, 372],
              [72, 344],
              [130, 334],
              [206, 338],
              [244, 362],
              [262, 402],
              [300, 424],
              [312, 450],
              [240, 462],
              [100, 464],
            ],
            2,
          );
          ledges(c, [
            [36, 420],
            [96, 396],
            [216, 412],
            [262, 436],
            [150, 436],
          ]);
          for (const [x, y] of [
            [224, 356],
            [246, 374],
            [36, 388],
          ])
            rel(c, `M${x - 8} ${y}Q${x} ${y - 16} ${x + 8} ${y}Z`, PAPER, {
              edge: 1.4,
              flow: () => 1.57,
            });
          field(c, [0, 460, 320, 14], DEEP, {
            tone: () => 0.7,
            len: 26,
            gap: 5,
          });
        },
      ],
      sky(c, cast, show) {
        put(c, 352, 136, 0, 1, () => moon(c, 78));
        K.moonlit(c, show, 352, 136, 78);
        glassy(c, 352, 470, 78, show, 0.72);
      },
      live(c, { hero }, show) {
        const t = show.time;
        being(c, hero, 146, 254, 268, show, "hero", { turn: 0.07 });
        for (let i = 0; i < 4; i++) {
          const u = t ? (t * 0.5 + i * 0.27) % 1 : 0.3 + i * 0.1;
          seen(c, 1 - u * u, () => drip(c, 84 + i * 42, 252 + u * u * 90));
        }
        for (const [i, [x, y, s]] of [
          [446, 536, 1.15],
          [496, 548, 1.3],
          [548, 532, 1.1],
        ].entries())
          fish(
            c,
            x,
            y + sin(t * 1.3 + i) * 3,
            s,
            0.55 + sin(t * 2 + i) * 0.05,
            i === 1 ? BLUE : {},
          );
      },
      spots: {
        hero: [146, 236, 108],
        moon: [352, 136, 76],
        glass: [352, 470, 76],
      },
      says: { glass: ["Hello, you."] },
    }),
    3: scene({
      up: 1,
      shape: K.square,
      layers: [
        (c) => {
          dusk(c, 27, "#0d2a6a", 0.4);
          halo(c, 300, 74, 260, "#ffe9ae", 0.6);
          fox(c, 322, 326, 0.36, { parts: ["ear"] });
          rock(
            c,
            [
              [236, 330],
              [256, 298],
              [290, 288],
              [318, 266],
              [352, 270],
              [378, 296],
              [410, 306],
              [430, 330],
            ],
            5,
          );
          sea(c, 318, 606, DEEP, 9, moonpath(300, 40));
        },
        (c) => {
          c.fillStyle = "#030a20bb";
          c.fill(new Path2D(disc(110, 520, 180, 30)));
          rock(
            c,
            [
              [-20, 520],
              [-10, 440],
              [36, 414],
              [94, 398],
              [168, 400],
              [212, 424],
              [226, 466],
              [262, 492],
              [268, 522],
              [160, 532],
            ],
            4,
          );
          ledges(c, [
            [30, 462],
            [110, 440],
            [168, 476],
            [70, 500],
          ]);
          field(c, [0, 528, 270, 12], DEEP, {
            tone: () => 0.7,
            len: 26,
            gap: 5,
          });
        },
      ],
      sky(c, cast, show) {
        put(c, 300, 74, 0, 1, () => moon(c, 54));
        K.moonlit(c, show, 300, 74, 54);
        glassy(c, 302, 548, 50, show, 0.6);
      },
      live(c, { hero, pal }, show) {
        const t = show.time,
          come = 1 - ease(show.pop, 0.5, 1.6),
          kick = poked(show, "oar", 1.3),
          x = 438 + come * 330,
          y = 436 + sin(t * 1.4) * 4 + sin(t * 9) * 5 * kick;
        being(c, hero, 116, 292, 290, show, "hero", { turn: 0.05 });
        fish(c, 278, 470, 0.8, 0.9, { flip: true });
        put(
          c,
          x,
          y,
          (sin(t * 1.4 + 1) * 0.025 + come * 0.05) * settled,
          1.06,
          () => {
            boat(c, "back");
            stand(c, pal, K.at(2, 62, 268), show, "pal", -1);
            oar(
              c,
              -128,
              26,
              0.85 - sin(t * 1.4) * 0.05 + sin(kick * PI) * 0.6,
              1.1,
            );
            boat(c, "front");
          },
        );
        wash(c, x, y + 78, 300, t);
        if (kick)
          for (let i = 0; i < 6; i++)
            drip(
              c,
              x - 141 + i * 10,
              500 - sin(kick * PI) * (26 + ((i * 9) % 30)),
            );
      },
      spots: {
        hero: [116, 270, 112],
        moon: [300, 74, 52],
        glass: [302, 548, 44],
        pal: [440, 350, 100],
        oar: [430, 480, 84],
      },
      says: { glass: ["Hello, you."], oar: ["Splash."] },
    }),
    4: scene({
      shape: K.arch,
      layers: [
        (c) => {
          c.fillStyle = gradient(c, 0, 0, 0, 600, [
            "#8fc6cc",
            "#2f77a4",
            "#123f74",
            "#0a2350",
            "#050f2c",
          ]);
          c.fillRect(0, 0, 600, 600);
          dusk(c, 14, "#0d2a6a", 0.4);
          halo(c, 286, 92, 230, "#ffe9ae", 0.7);
          c.fillStyle = "#123f74";
          c.fillRect(0, 214, 600, 400);
          rays(
            c,
            ["#050f2c", "#0b2656", "#17508a", "#3c86ad", "#a5d4d4", "#fff2c8"],
            214,
            290,
          );
        },
        (c) => {
          const S = ["#040c26", "#0a1f49", "#184372", "#3f7f9c"];
          weed(c, 56, 590, 210, 4, S);
          weed(c, 548, 590, 170, 7, S);
          land(c, (x) => 548 + 18 * cos(x / 80), S, 6, { top: 0.4 });
          weed(c, 110, 602, 90, 9, S);
          for (const [x, y, s] of [
            [470, 572, 1],
            [236, 580, 0.7],
          ])
            rock(
              c,
              [
                [-46, 24],
                [-30, -4],
                [0, -18],
                [30, -6],
                [48, 24],
              ].map(([a, b]) => [x + a * s, y + b * s]),
              x,
              S,
            );
        },
      ],
      sky(c, { pal }, show) {
        const t = show.time;
        put(c, 286, 92, sin(poked(show, "moon", 1.6) * PI * 4) * 0.2, 1, () =>
          moon(c, 56),
        );
        K.moonlit(c, show, 286, 92, 56);
        // And the one who lives here
        light(c, 0.35, () => halo(c, 290, 396, 120, "#ffe9ae"));
        seen(c, 0.9, () => glassy(c, 290, 396, 58, show, 0.86));
        put(c, 408 + sin(t * 1.2) * 4, 214, sin(t * 1.2) * 0.03, 0.82, () => {
          boat(c, "back");
          stand(c, pal, K.at(-6, 34, 192), show, "pal", -1);
        });
      },
      live(c, { hero }, show) {
        const t = show.time,
          x = 408 + sin(t * 1.2) * 4;
        // The belly of the boat, seen from the fishes' side
        put(c, x, 212, sin(t * 1.2) * 0.03, 0.82, () => {
          boat(c, "front");
          oar(c, -104, 40, 0.5 + sin(t * 1.2) * 0.3);
          oar(c, 96, 40, -0.4 + sin(t * 1.2 + 0.6) * 0.3);
        });
        // Plenty to wave with
        for (const [k, [x, a, l, q]] of [
          [112, -0.12, 134, -1],
          [226, 0.06, 122, 1],
          [84, -0.3, 92, -1],
        ].entries())
          put(c, x, 226, a + sin(t * 2.6 + k * 1.1) * 0.17, 1, () =>
            spr(c, `arm up ${k}`, [-54, -160, 108, 170], (g) =>
              rel(
                g,
                limb(
                  bend([
                    [0, 6],
                    [q * 10, -l * 0.35],
                    [-q * 8, -l * 0.68],
                    [q * 6, -l * 0.92],
                    [q * 24, -l],
                    [q * 30, -l + 14],
                  ]),
                  7.5,
                  2.2,
                ),
                CORAL,
                { flow: () => 1.57, edge: 2.2 },
              ),
            ),
          );
        put(c, 164, 252, sin(t * 1.5) * 0.1, 1, () =>
          being(c, hero, 0, -10, 270, show, "hero"),
        );
        surface(c, t, 214);
        bubbles(c, t, [
          [300, 330, 6, 100],
          [488, 340, 7, 110],
          [316, 350, 4, 120],
          [500, 360, 4, 120],
          [96, 480, 5, 200],
        ]);
        for (let i = 0; i < 7; i++)
          fish(
            c,
            i > 3 ? 330 + (i - 4) * 62 : 300 + i * 60,
            (i > 3 ? 526 : 482) + (i % 2) * 10 + sin(t * 1.6 + i) * 4,
            1.05,
            sin(t * 3 + i * 0.7) * 0.16,
            i % 3 === 1 ? BLUE : {},
          );
      },
      spots: {
        hero: [168, 214, 110],
        pal: [408, 130, 74],
        moon: [286, 92, 54],
        glass: [290, 396, 56],
        fish: [390, 500, 60],
      },
      says: {
        moon: ["Somebody waved."],
        glass: ["Friend of yours?"],
        fish: ["We saw nothing."],
      },
    }),
    5: scene({
      shape: K.square,
      stars: [408, 178, 300],
      layers: [
        (c) => {
          dusk(c, 33, "#0d2a6a", 0.4);
          sea(
            c,
            446,
            606,
            DEEP,
            7,
            (x) =>
              0.8 * Math.exp(-(((x - 112) / 60) ** 2)) +
              0.35 * Math.exp(-(((x - 410) / 120) ** 2)),
          );
        },
      ],
      sky(c, cast, show) {
        const pink = poked(show, "moon", 2.6);
        light(c, 0.8, () => halo(c, 112, 112, 210, "#ffdf98", 0.75));
        put(c, 112, 112, sin(show.time * 1.1) * 0.07, 1 + pink * 0.03, () => {
          moon(c, 78);
          // Beaming
          line(c, "M-30 26Q2 58 36 26", 2.8, "#8a2f1c");
          line(c, "M-34 24l5 3M40 24l-5 3", 2.2, "#8a2f1c");
          seen(c, 0.35 + sin(pink * PI) * 0.6, () => {
            for (const x of [-42, 46]) halo(c, x, 16, 24, "#e8553c");
          });
        });
        written(c, cast, show, this.stars, [142, 262, 200]);
      },
      live(c, { pal }, show) {
        const t = show.time;
        put(
          c,
          132,
          516 + sin(t * 1.3 + 1) * 3,
          sin(t * 1.3) * 0.03,
          0.7,
          () => {
            boat(c, "back");
            fox(c, 14, 40, 0.86);
            boat(c, "front");
          },
        );
        wash(c, 132, 566, 200, t);
        put(
          c,
          452,
          504 + sin(t * 1.1) * 3,
          sin(t * 1.1 + 2) * 0.03,
          0.78,
          () => {
            boat(c, "back");
            stand(c, pal, K.at(2, 52, 196), show, "pal", -1);
            boat(c, "front");
          },
        );
        wash(c, 452, 560, 226, t);
        for (let i = 0; i < 4; i++)
          fish(
            c,
            262 + i * 27,
            540 + (i % 2) * 9 + sin(t * 1.4 + i) * 2,
            0.78,
            0,
            i === 1 ? { ...BLUE, flip: true } : {},
          );
      },
      spots: { moon: [112, 112, 76], fox: [140, 460, 76], pal: [452, 460, 74] },
      says: { moon: ["Who, me?"] },
    }),
    6: scene({
      shape: K.round,
      layers: [
        (c) => {
          c.fillStyle = "#050f2a";
          c.fillRect(0, 0, 600, 600);
          field(
            c,
            [0, 0, 600, 600],
            ["#030818", "#071534", "#0e2a58", "#245c88", "#7fb4c0"],
            {
              gap: 5,
              len: 32,
              seed: 5,
              mess: 0.08,
              flow: (x, y) => (y < 100 ? 0.04 : Math.atan2(y + 30, x - 300)),
              tone: (x, y) =>
                (y < 100 ? 0.3 : 0.12) +
                0.5 * max(0, 1 - hypot(x - 300, (y - 130) * 0.7) / 260),
            },
          );
        },
        (c) => {
          const S = ["#02060f", "#06132c", "#0f2d52", "#2a5f80"];
          land(c, (x) => 530 - 14 * cos(x / 90), S, 6, { top: 0.4 });
          for (const [x, h] of [
            [96, 130],
            [120, 90],
            [480, 150],
            [506, 100],
            [456, 80],
          ])
            rel(
              c,
              limb(
                bend([
                  [x, 560],
                  [x + 9, 550 - h * 0.4],
                  [x - 8, 545 - h * 0.75],
                  [x + 6, 540 - h],
                ]),
                8,
                1.6,
              ),
              S,
              { flow: () => 1.57 },
            );
        },
      ],
      live(c, { hero }, show) {
        const t = show.time,
          go = show.still ? 0.5 : ease(show.pop, 0.4, 8),
          x = 398 + go * 60;
        light(c, 0.55, () => halo(c, 300, 132, 230, "#ffe9ae", 0.8));
        glassy(c, 300, 138, 76, show, 0.88);
        // Going home, so as not to break anything
        put(c, x, 78, sin(t) * 0.02, 0.42, () => {
          boat(c, "front");
          oar(c, -84, 40, 0.5 + sin(t * 0.8) * 0.35, 0.9);
        });
        for (const [q, w, col] of [
          [0, 7, "#0a254c99"],
          [0, 2.6, "#a9cfd6"],
          [6, 1.3, "#4f8aa8"],
        ]) {
          let d = `M60 ${84 + q}`;
          for (let i = 0; i < 12; i++)
            d += `q10 ${-5 - 2 * sin(t * 0.9 + i * 1.3)} 20 0t20 0`;
          line(c, d, w, col);
        }
        const u = t ? (t * 0.16) % 1 : 0.4;
        seen(c, (1 - u) * 0.8, () =>
          line(c, disc(x - 66, 90, 10 + u * 44, 2 + u * 6), 1.6, "#cfe6dd"),
        );
        being(
          c,
          hero,
          300,
          366 + sin(t * 0.9) * 3,
          330,
          { ...show, time: 0 },
          "none",
          { asleep: true },
        );
        const f = K.since(show, "hero");
        if (f < 1.4)
          bubbles(c, f, [
            [250, 300, 5, 120],
            [340, 310, 6, 120],
            [300, 296, 4, 120],
          ]);
        for (let i = 0; i < 5; i++)
          fish(
            c,
            196 + i * 54,
            522 - (i % 2) * 14 + sin(t * 0.8 + i) * 2.5,
            0.95,
            0.06,
            { ...(i % 2 ? BLUE : {}), key: `nap ${i % 2}`, shut: true },
          );
        night(c, 0.22, "#0a1a4a");
        sleepy(c, t, 396, 262);
      },
      spots: {
        glass: [300, 134, 72],
        hero: [300, 340, 120],
        fish: [306, 520, 60],
      },
      says: { glass: ["And then what?"], fish: ["We never said a word."] },
    }),
  };

  /* ---------- the whale: one warm light in a great deal of dark ---------- */
  const PETROL = [
      "#02090d",
      "#061b22",
      "#0d3841",
      "#1f6a70",
      "#74ac9c",
      "#ffe9a6",
    ],
    GUM = ["#3b0f1c", "#7a2534", "#b9505a", "#ea9488", "#ffcfb0"],
    WHITE = ["#6d7f86", "#b5c4bd", "#ece8cf", "#fffdf0"];
  // The keeper's washing. Each thing hangs from 0, 0.
  const WASH = {
    johns: (q) => {
      rel(
        q,
        "M-15 0L15 0L17 24C18 40 16 52 15 62L3 62L1 30L-1 30L-3 62L-15 62C-16 52 -18 40 -17 24Z",
        RED,
        { flow: () => 1.5 },
      );
      line(q, "M0 3V26M-15 57H-4M4 57H15", 1.3, "#ffd9a8");
      for (const y of [7, 14, 21]) dot(q, disc(3.4, y, 1.4), "#fff6da");
    },
    sock: (q) => {
      rel(
        q,
        "M-6 0L6 0L6 20C10 24 17 25 18 30C18 35 8 36 1 34C-6 32 -6 26 -6 20Z",
        WHITE,
        { flow: () => 0 },
      );
      line(q, "M-6 5H6M-6 11H6M-6 17H6", 2.4, "#c9472e");
    },
    jersey: (q) => {
      rel(
        q,
        "M-16 0L-7 -2Q0 4 7 -2L16 0L34 20L26 28L16 18L17 44L-17 44L-16 18L-26 28L-34 20Z",
        ["#0d2a44", "#23567c", "#5b95b5", "#c4e2d8"],
        { flow: () => 0 },
      );
      line(q, "M-16 20H16M-17 28H17M-17 36H17", 2.6, "#fff0cf");
    },
  };
  function washing(c, x0, y0, x1, y1, sag, t, list, s = 1) {
    line(
      c,
      `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`,
      3.4,
    );
    line(
      c,
      `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`,
      1.6,
      "#e2bd7c",
    );
    list.forEach((what, i) => {
      const u = (i + 0.8) / (list.length + 0.6);
      put(
        c,
        lerp(x0, x1, u),
        lerp(y0, y1, u) + sag * 4 * u * (1 - u),
        sin(t * 1.3 + i * 1.7) * 0.09,
        s,
        () => {
          spr(c, `wash ${what}`, [-37, -7, 74, 74], WASH[what]);
          line(c, "M-5 -4v7M6 -4v7", 2.6, "#ebbd72");
        },
      );
    });
  }
  // The lighthouse. Its foot is at 0, 0 and its lamp at 0, -250.
  const tower = (c, s, o = {}) =>
    put(c, 0, 0, 0, s, () => {
      const big = zoom;
      zoom *= s;
      spr(c, `tower ${o.out || ""}`, [-62, -306, 124, 316], (q) => {
        const edge = (y) => 44 - (y / 216) * 17,
          B = o.out
            ? {
                P: ["#0a1a20", "#17363c", "#2f5a5a", "#5f8c80"],
                R: ["#0d1218", "#22222e", "#453540", "#7a5a56"],
              }
            : { P: PAPER, R: RED };
        for (let i = 0; i < 6; i++) {
          const a = i * 36,
            b = a + 36;
          rel(
            q,
            `M${-edge(a)} ${-a}Q0 ${-a + 7} ${edge(a)} ${-a}L${edge(b)} ${-b}Q0 ${-b + 6} ${-edge(b)} ${-b}Z`,
            i % 2 ? B.P : B.R,
            { flow: () => 0, gap: 2, len: 12, light: [0.75, -0.3, 0.42] },
          );
        }
        // The door is open: those are the stairs.
        dot(q, "M-19 3V-40Q0 -62 19 -40V3Z", INK);
        dot(q, "M-16 2V-39Q0 -57 16 -39V2Z", o.out ? "#0b1d22" : "#f2ab4a");
        if (!o.out)
          for (let i = 0; i < 6; i++)
            rel(
              q,
              `M${-15 + i * 4} ${2 - i * 8}L16 ${2 - i * 8}L16 ${-5 - i * 8}L${-15 + i * 4} ${-5 - i * 8}Z`,
              ["#6b3713", "#a8622a", "#e0a458", "#ffe3a0"],
              { flow: () => 0, edge: 1.1 },
            );
        for (const [x, y] of [
          [-4, -96],
          [6, -164],
        ]) {
          dot(q, `M${x - 7} ${y}v-13q7 -9 14 0v13z`, INK);
          dot(
            q,
            `M${x - 4.5} ${y - 2}v-10q4.500 -6 9 0v10z`,
            o.out ? "#0b1d22" : "#ffd06a",
          );
        }
        rel(q, "M-37 -214L37 -214L32 -226L-32 -226Z", B.P, { flow: () => 0 });
        line(
          q,
          "M-35 -226V-241M-21 -226V-241M-7 -226V-241M7 -226V-241M21 -226V-241M35 -226V-241M-37 -241H37",
          2.2,
        );
        dot(q, "M-19 -227L-19 -270L19 -270L19 -227Z", INK);
        dot(
          q,
          "M-16 -229L-16 -268L16 -268L16 -229Z",
          o.out ? "#12303a" : "#ffe08a",
        );
        if (!o.out) dot(q, disc(0, -250, 10, 13), "#fffbe0");
        line(q, "M-6 -229V-268M6 -229V-268", 1.6);
        rel(
          q,
          "M-25 -268L25 -268C20 -282 10 -291 0 -296C-10 -291 -20 -282 -25 -268Z",
          B.R,
          { flow: (x) => 1.57 - x * 0.03 },
        );
        rel(q, disc(0, -299, 4), BRASS, { edge: 1.3 });
      });
      zoom = big;
    });
  // The keeper is the size of a thumb.
  const keeper = (c, x, y, s, wag) =>
    put(c, x, y, 0, s, () => {
      line(c, `M5 -17Q12 -22 ${13 + wag * 3} ${-31 - wag}`, 5.4);
      line(c, `M5 -17Q12 -22 ${13 + wag * 3} ${-31 - wag}`, 2.8, "#23567c");
      dot(c, disc(13 + wag * 3, -33 - wag, 2.6), "#f2c79a");
      spr(c, "keeper", [-14, -42, 28, 46], (q) => {
        rel(
          q,
          "M-8 2C-9 -8 -8 -18 0 -19C8 -18 9 -8 8 2Z",
          ["#0d2a44", "#23567c", "#5b95b5", "#c4e2d8"],
          { edge: 1.4, flow: () => 1.57 },
        );
        rel(q, disc(0, -25, 6.4), ["#a5623f", "#e0a274", "#ffd9b0"], {
          edge: 1.3,
        });
        rel(q, "M-6 -24Q0 -16 6 -24Q6 -14 0 -13Q-6 -14 -6 -24Z", WHITE, {
          edge: 1,
        });
        rel(
          q,
          "M-8 -29L8 -29L6 -36L-6 -36Z",
          ["#0b1c2c", "#1b3a55", "#4a7796"],
          { edge: 1.3, flow: () => 0 },
        );
        dot(
          q,
          "M-3.300 -27.500h1.600v2h-1.600zM1.700 -27.500h1.600v2h-1.600z",
          INK,
        );
      });
    });
  const beam = (c, x, y, a, wide, long, near, alpha) =>
    light(c, alpha, () =>
      shaft(c, `beam ${wide} ${long}`, x, y, a, wide, long, near),
    );
  // The bottom of the sea, in the colours it has when somebody brings a lamp
  function seabed(c) {
    land(
      c,
      (x) => 466 + 14 * sin(x / 70 + 1) + (x > 420 ? (x - 420) * -0.12 : 0),
      ["#4a3524", "#8a6436", "#cf9f58", "#f2d08a", "#fff0c4"],
      5,
      { top: 0.2, lamps: [[190, 520, 420, 0.7]], lean: 0.05 },
    );
    const coral = (x, y, h, seed, inks) => {
      const r = rng(seed),
        grow = (px, py, a, l, w, n) => {
          const ex = px + cos(a) * l,
            ey = py + sin(a) * l;
          if (n)
            for (const q of [-1, 1])
              grow(
                ex,
                ey,
                a + q * (0.35 + r() * 0.3),
                l * 0.74,
                w * 0.72,
                n - 1,
              );
          rel(
            c,
            limb(
              [
                [px, py],
                [(px + ex) / 2 + r() * 4, (py + ey) / 2],
                [ex, ey],
              ],
              w,
              w * 0.74,
            ),
            inks,
            { edge: 1.8 },
          );
          if (!n) dot(c, disc(ex, ey, w * 0.8), inks.at(-1));
        };
      grow(x, y, -1.57, h * 0.36, h * 0.06, 3);
    };
    coral(52, 492, 150, 3, ["#5a1424", "#a8323a", "#e8694e", "#ffb48a"]);
    coral(560, 470, 250, 8, ["#4a1a4a", "#8a3a78", "#d0709a", "#ffc0c0"]);
    coral(262, 474, 74, 5, ["#5a2c12", "#b0702a", "#f0b04a", "#fff0bd"]);
    rock(
      c,
      [
        [96, 540],
        [108, 514],
        [136, 502],
        [168, 508],
        [186, 530],
        [180, 552],
        [130, 558],
      ],
      2,
      ["#17313a", "#3b6466", "#7fa58c", "#dfe3b0"],
    );
    for (const [x, y, s, a] of [
      [226, 552, 1, 0.2],
      [60, 566, 0.8, 0.9],
      [330, 520, 0.7, 0.5],
    ])
      put(c, x, y, a, s, () =>
        rel(
          c,
          `M${Array.from({ length: 10 }, (_, i) => `${(cos((i * PI) / 5) * (i % 2 ? 9 : 24)).toFixed(1)} ${(sin((i * PI) / 5) * (i % 2 ? 9 : 24) * 0.7).toFixed(1)}`).join("L")}Z`,
          ["#7a2a16", "#d2512c", "#f59a58", "#ffd9a0"],
          { edge: 2 },
        ),
      );
  }
  const spire = (c, x, y, s) =>
    put(c, x, y, 0, s, () => {
      const inks = {
        wall: ["#061b22", "#123c44", "#2c6468", "#6f9c8c"],
        roof: ["#0a1418", "#2a2028", "#5e3436", "#a55a44"],
      };
      house(c, -26, 0, 1.5, { ...inks, w: 1.3 });
      rel(c, "M-9 2L-9 -58L9 -58L9 2Z", inks.wall, { flow: () => 0 });
      rel(c, "M-12 -57L0 -112L12 -57Z", inks.roof, { flow: () => 1.4 });
      line(c, "M0 -112V-124M-4 -119H4", 1.8, "#f4c566");
      dot(c, "M-3 -36v-10q3 -5 6 0v10z", "#ffd06a");
    });
  const gull = (c, x, y, s, flap) =>
    put(c, x, y, 0, s, () => {
      for (const q of [-1, 1])
        put(c, 0, 0, -q * flap, 1, () => {
          c.scale(q, 1);
          spr(c, "gull wing", [-4, -26, 48, 34], (g) =>
            rel(g, "M0 -4C10 -22 24 -24 40 -14C28 -14 18 -6 4 4Z", WHITE, {
              edge: 1.7,
              flow: () => 0.3,
            }),
          );
        });
      spr(c, "gull", [-22, -12, 40, 26], (g) => {
        rel(g, "M-16 -1C-12 -9 2 -8 12 2L16 8L6 6C-2 8 -12 6 -16 -1Z", WHITE, {
          edge: 1.6,
          flow: () => 0.2,
        });
        dot(g, "M-15 -3l-6 3l6 2z", "#f0913a");
        dot(g, disc(-10, -2, 1.4), INK);
      });
    });
  function wall(c, d, seed) {
    const box = boxOf(d),
      r = rng(seed);
    rel(c, d, ["#0a171c", "#1d343a", "#3f5c5a", "#7d9683", "#d9cf9a"], {
      flow: () => 0,
      gap: 3,
      len: 18,
      base: 0.2,
      light: [0.3, -0.8, 0.4],
    });
    c.save();
    c.clip(new Path2D(d));
    for (let y = box[1] + 20, i = 0; y < box[1] + box[3]; y += 24, i++) {
      line(
        c,
        `M${box[0]} ${y}q${box[2] / 2} ${r() * 6 - 3} ${box[2]} 0`,
        2,
        "#0a171c",
      );
      for (
        let x = box[0] + (i % 2) * 24;
        x < box[0] + box[2];
        x += 40 + r() * 16
      )
        line(c, `M${x} ${y}v24`, 2, "#0a171c");
    }
    c.restore();
  }

  const smallShip = (c, kind) =>
    spr(c, `ship ${kind}`, [-46, -84, 96, 104], (q) => {
      line(q, "M-4 -18V-76M-4 -66L-34 -20M-4 -66L36 -18", 2.4);
      line(q, "M-4 -18V-76", 1.2, "#c9a469");
      rel(q, "M8 -20L24 -20L24 -46L10 -46Z", RED, { flow: () => 0 });
      rel(q, "M-26 -4L-24 -22L30 -22L32 -4Z", PAPER, { flow: () => 0 });
      rel(
        q,
        "M-42 -8L42 -10C40 2 34 12 28 14L-30 14C-36 8 -40 0 -42 -8Z",
        ["#04161c", "#143c44", "#357074", "#8fc0a0"],
        { flow: () => 0 },
      );
      for (const wx of [-15, 2, 19]) dot(q, disc(wx, -13, 5), "#0b1d22");
      if (kind) put(q, -5, -76, 1.35, 0.62, () => WASH.johns(q));
    });
  // Underwater it has no waves round it, and nothing to spout.
  function swimming(work) {
    const { whale } = Creatures.cast,
      all = whale.parts;
    whale.parts = all.map((p, i) =>
      i === 3 || i === 5 ? { ...p, move: [(c) => c.scale(0, 0)] } : p,
    );
    work();
    whale.parts = all;
  }
  art.whale = {
    1: scene({
      shape: K.arch,
      layers: [
        (c) => {
          dusk(c, 23, "#0a4552", 0.42);
          sea(
            c,
            330,
            606,
            PETROL,
            5,
            (x, y) =>
              0.75 * Math.exp(-(((y - 440) / 60) ** 2)) * max(0, 1 - x / 330),
          );
        },
        (c) => {
          // Two rocks. There used to be two lighthouses.
          put(c, 474, 288, 0, 1, () => tower(c, 0.5));
          rock(
            c,
            [
              [396, 346],
              [418, 306],
              [444, 288],
              [508, 284],
              [552, 302],
              [612, 316],
              [616, 350],
            ],
            3,
          );
          put(c, -250, 2, 0, 1, () => {
            rock(
              c,
              [
                [278, 342],
                [296, 306],
                [320, 292],
                [382, 292],
                [404, 312],
                [420, 342],
              ],
              5,
            );
            rel(
              c,
              "M322 294L326 272L334 276L340 268L350 278L358 270L368 276L374 294Q348 302 322 294Z",
              PAPER,
              { flow: () => 0 },
            );
            rel(c, "M320 296Q348 306 376 296L376 288Q348 298 320 288Z", RED, {
              flow: () => 0,
            });
            for (let i = 0; i < 3; i++)
              rel(
                c,
                `M${334 + i * 5} ${274 - i * 8}L${362} ${274 - i * 8}L362 ${267 - i * 8}L${334 + i * 5} ${267 - i * 8}Z`,
                WOOD,
                { flow: () => 0, edge: 1.4 },
              );
            line(c, "M392 296V262", 4);
            rel(c, "M374 250L412 247L413 265L375 267Z", WOOD, {
              flow: () => 0,
            });
            line(c, "M381 257q5 -3 10 0t14 -1", 1.6, "#1d1216");
          });
          wash(c, 100, 340, 156, 0, PETROL);
          wash(c, 510, 344, 190, 0, PETROL);
        },
      ],
      live(c, { hero }, show) {
        const t = show.time,
          on = show.still ? 1 : ease(show.pop, 0.8, 0.9),
          wink = poked(show, "hero", 1),
          lit = on * (wink && sin(wink * 40) > 0 ? 0.4 : 1),
          go = show.still ? 0.6 : (t * 0.03 + 0.3) % 1;
        light(c, 0.7, () => glow(c, 474, 163, 90, 0.8));
        // Ships, going home by it
        for (const [i, u] of [go, (go + 0.5) % 1].entries())
          seen(c, sin(u * PI) * 2.4, () =>
            put(
              c,
              30 + u * 200,
              386 + i * 6 + sin(t * 1.3 + i) * 2,
              sin(t + i) * 0.03,
              0.86,
              () => smallShip(c, i ? "" : "flag"),
            ),
          );
        beam(c, 206, 450, PI + 0.13, 0.2, 330, 14, 0.95 * lit);
        being(c, hero, 366, 430, 400, show, "hero");
        light(c, lit, () => glow(c, 204, 452, 74, 1));
      },
      spots: {
        hero: [366, 440, 120],
        stump: [98, 282, 44],
        tower: [474, 210, 60],
        ships: [120, 384, 50],
      },
      says: {
        stump: ["Back soon."],
        tower: ["I don’t yawn near it."],
        ships: ["Toot."],
      },
    }),
    2: scene({
      shape: K.square,
      layers: [
        (c) => {
          c.fillStyle = "#041419";
          c.fillRect(0, 0, 600, 600);
          field(c, [0, 0, 600, 600], PETROL, {
            gap: 5,
            len: 30,
            seed: 3,
            tone: (x, y) =>
              0.06 +
              0.5 * Math.exp(-y / 46) +
              0.34 * max(0, 1 - hypot(x - 150, y - 400) / 430),
            flow: (x, y) => 0.25 * sin(x / 90 + y / 60),
          });
        },
        (c) => {
          const q = K.sheet(c.canvas.width, c.canvas.height),
            g = q.getContext("2d");
          g.setTransform(c.getTransform());
          seabed(g);
          g.globalCompositeOperation = "source-atop";
          for (const dark of ["#0a5068a0", "#031820a8"]) {
            g.fillStyle = dark;
            g.fillRect(0, 0, 600, 600);
          }
          c.drawImage(q, 0, 0, 600, 600);
        },
      ],
      live(c, { hero }, show) {
        const t = show.time,
          f = poked(show, "hero", 1.2),
          on =
            (show.still ? 1 : ease(show.pop, 0.9, 1.2)) *
            (1 - (f && sin(f * 40) > 0 ? 0.55 : 0)),
          a = 2.2 + sin(t * 0.45) * 0.1,
          x = 232,
          y = 330;
        // Where the light falls, it is daytime.
        for (const [wide, much] of [
          [0.68, 0.15],
          [0.64, 0.25],
          [0.6, 0.35],
          [0.55, 0.5],
          [0.49, 1],
        ]) {
          const cone = new Path2D();
          for (const [q, l] of [
            [-1.4, 16],
            [-wide, 520],
            [wide, 520],
            [1.4, 16],
          ])
            cone.lineTo(x + cos(a + q) * l, y + sin(a + q) * l);
          c.save();
          c.clip(cone);
          c.globalAlpha = on * much;
          spr(c, "seabed", [0, 200, 600, 400], seabed);
          c.restore();
        }
        beam(c, x, y, a, 0.62, 440, 16, 0.62 * on);
        for (const [i, [fx, fy, s, o]] of [
          [92, 398, 1.45, { key: "yawn", yawn: true }],
          [176, 448, 1.5, { ...BLUE, key: "cap", cap: true }],
          [52, 446, 1.05, { key: "shut", shut: true }],
          [252, 508, 1, { key: "" }],
        ].entries())
          fish(
            c,
            fx,
            fy + sin(t * 1.4 + i * 2) * 4,
            s,
            sin(t * 1.1 + i) * 0.06,
            o,
          );
        washing(c, 494, 196, 556, 330, 26, t, ["sock", "johns", "sock"], 0.86);
        swimming(() =>
          being(c, hero, 352, 270, 372, show, "hero", { turn: -0.24 }),
        );
        light(c, 0.75 * on, () => glow(c, 224, 326, 60, 1));
        seen(c, 0.6, () => surface(c, t * 0.6, 40, 0.6));
        bubbles(c, t, [
          [206, 300, 8, 220],
          [190, 280, 5, 200],
          [222, 270, 4, 190],
          [176, 310, 6, 230],
          [240, 200, 5, 130],
          [300, 170, 6, 110],
          [420, 170, 5, 110],
          [520, 150, 7, 90],
          [470, 420, 4, 200],
          [90, 300, 4, 180],
        ]);
      },
      spots: { hero: [360, 270, 124], fish: [150, 430, 80] },
      says: { fish: ["Is it morning?", "Five more minutes."] },
    }),
    3: scene({
      shape: K.arch,
      layers: [
        (c) => {
          dusk(c, 19, "#0c4a58", 0.4);
          sea(
            c,
            392,
            606,
            PETROL,
            6,
            (x, y) => 0.6 * Math.exp(-(((x - 420) / 110) ** 2)),
          );
        },
        (c) => {
          // The roof of the mouth, and its teeth
          const roof =
            "M-10 -10L610 -10L610 606L560 606C590 480 590 330 520 236C440 176 170 170 84 246C30 330 20 480 46 606L-10 606Z";
          for (let i = 0; i < 11; i++) {
            const x = 96 + i * 41,
              y = 236 - 52 * sin((i / 10) * PI),
              h = 34 + 6 * sin(i * 2);
            rel(
              c,
              `M${x - 17} ${y - 12}L${x + 17} ${y - 12}C${x + 18} ${y + h * 0.7} ${x + 10} ${y + h} ${x} ${y + h}C${x - 10} ${y + h} ${x - 18} ${y + h * 0.7} ${x - 17} ${y - 12}Z`,
              ["#8a6a5a", "#d8bc92", "#fbebc6", "#fffdf0"],
              { flow: () => 1.57, light: [-0.5, 0.4, 0.6] },
            );
          }
          rel(c, roof, GUM, {
            gap: 4,
            len: 24,
            base: 0.2,
            gain: 0.35,
            light: [0, 0, 1],
            flow: (x, y) => Math.atan2(y - 400, x - 300) + 1.57,
            tone: (x, y) =>
              0.3 * sin(hypot(x - 300, (y - 420) * 1.1) * 0.19) +
              0.42 -
              hypot(x - 170, y - 270) / 560,
          });
        },
        (c) => {
          // A tongue, like a good carpet
          const top = (x) =>
            494 + 26 * ((x - 300) / 300) ** 2 + 5 * sin(x / 50);
          land(c, top, GUM, 5, {
            gap: 4,
            top: 0.42,
            lamps: [[190, 540, 620, 0.72]],
          });
          const r = rng(4);
          for (let i = 0; i < 46; i++) {
            const x = r() * 600,
              y = top(x) + 12 + r() * 80;
            dot(c, disc(x, y, 3.4, 2.2), "#7a2534");
            dot(c, disc(x, y - 1, 2.4, 1.4), "#ffcfb0");
          }
        },
      ],
      sky(c, { pal }, show) {
        // Somebody is looking in.
        light(c, 0.55, () => halo(c, 412, 384, 210, "#ffc65a"));
        const come = 1 - ease(show.pop, 0.8, 1.2);
        stand(c, pal, K.at(408 + come * 160, 512, 288), show, "pal", -1);
      },
      live(c, cast, show) {
        const t = show.time,
          ahh = sin(poked(show, "hero", 1.1) * PI) * 16,
          wink = K.since(show, "lamp"),
          on = wink < 0.9 && wink % 0.3 < 0.15 ? 0.15 : 1,
          turn = t * 0.7 + 0.5;
        washing(
          c,
          330,
          206,
          520,
          246,
          16,
          t,
          ["jersey", "sock", "johns"],
          0.74,
        );
        K.rise(c, 540, K.spring(show.pop, 0.35), () =>
          put(c, 168, 536 - ahh, sin(t * 0.8) * 0.006, 1, () => {
            light(c, 0.8 * on, () => glow(c, 0, -300, 190, 1));
            const k = cos(turn);
            for (const q of [1, -1])
              put(
                c,
                0,
                -300,
                0,
                q * (abs(k) < 0.12 ? 0.12 * Math.sign(k || 1) : k),
                () =>
                  beam(
                    c,
                    12,
                    0,
                    -0.06,
                    0.16,
                    420,
                    12,
                    0.8 * on * (0.45 + 0.55 * abs(k)),
                  ),
                1,
              );
            tower(c, 1.2);
            keeper(
              c,
              -36,
              -272,
              1.15,
              t ? sin(t * 7) * 1.6 * (1 + poked(show, "keeper", 1) * 1.5) : 0,
            );
          }),
        );
        if (ahh > 0.2)
          seen(c, ahh / 16, () =>
            line(c, "M330 560q14 -8 28 0M350 576q14 -8 28 0", 2.4, "#ffcfb0"),
          );
      },
      spots: {
        hero: [380, 556, 56],
        lamp: [168, 236, 34],
        keeper: [132, 246, 30],
        pal: [412, 384, 110],
      },
      says: { hero: ["Ahhh."], keeper: ["Evening."], lamp: ["Blink."] },
    }),
    4: scene({
      up: 2,
      shape: K.square,
      layers: [
        (c) => {
          dusk(c, 41, "#0a4552", 0.42);
          sea(
            c,
            474,
            606,
            PETROL,
            8,
            (x) => 0.55 * Math.exp(-(((x - 420) / 80) ** 2)),
          );
        },
        (c) => {
          land(
            c,
            (x) => 476 - 20 * ease(x, 640, -220) * (x > 420 ? 1 : 0),
            PETROL,
            2,
          );
          spire(c, 556, 474, 0.92);
          for (const [x, s] of [
            [470, 0.9],
            [586, 1.1],
          ])
            house(c, x, 476, s, {
              wall: ["#061b22", "#123c44", "#2c6468", "#6f9c8c"],
              roof: ["#0a1418", "#2a2028", "#5e3436", "#a55a44"],
            });
          sea(
            c,
            478,
            606,
            PETROL,
            8,
            (x) => 0.6 * Math.exp(-(((x - 420) / 90) ** 2)),
          );
        },
        (c) => {
          wall(
            c,
            "M-10 446L322 446C334 450 338 458 338 470L346 610L-10 610Z",
            4,
          );
          rel(
            c,
            "M-10 436L326 436C340 438 340 452 326 454L-10 456Z",
            ["#1d343a", "#4d6a64", "#98a98a", "#f0dfa6"],
            { flow: () => 0 },
          );
          for (const x of [26, 128]) {
            rel(
              c,
              `M${x - 8} 442L${x - 6} 330L${x + 6} 330L${x + 8} 442Z`,
              WOOD,
              { flow: () => 1.57, base: 0.4 },
            );
            rel(c, disc(x, 328, 10, 6), WOOD, {});
          }
          // A lobster pot, and what is behind it
          fox(c, 96, 440, 0.32, { parts: ["tail"] });
          rel(c, "M52 440L52 416C54 398 100 398 102 416L102 440Z", WOOD, {
            edge: 2.2,
          });
          line(
            c,
            "M52 424H102M62 404V440M76 401V440M91 404V440M56 412H99",
            2.2,
          );
          line(c, "M52 424H102M62 404V440M76 401V440M91 404V440", 1, "#ebbd72");
        },
      ],
      live(c, { hero, pal }, show) {
        const t = show.time,
          // From the water to straight up, a little too far, and back
          p = show.still ? 1 : ease(show.pop, 1, 2.6),
          a =
            lerp(-2.95, -1.72, p) +
            sin(p * PI * 3) * 0.03 * (1 - p) +
            sin(t * 0.5) * 0.012 * p,
          bx = 348,
          by = 458,
          hit = poked(show, "beam", 1.8),
          gx = lerp(214, bx + cos(a) * 270, sin(hit * PI));
        beam(c, bx, by, a, 0.1, 520, 10, 0.95);
        gull(c, gx, 176 + sin(t) * 5, 1.05, sin(t * 3.4) * 0.35);
        gull(c, 494, 262 + sin(t * 0.9 + 2) * 5, 0.72, sin(t * 3 + 1) * 0.35);
        washing(c, 26, 340, 128, 340, 10, t, ["sock", "johns", "sock"], 0.72);
        put(c, 228, 438, 0.07 * p * settled, 1, () =>
          stand(c, pal, K.at(0, 0, 196), show, "pal", -1),
        );
        being(c, hero, 444, 492 + sin(t * 1.3) * 3, 270, show, "hero", {
          turn: 0.3,
        });
        light(c, 0.9, () => glow(c, bx, by, 54, 1));
      },
      spots: {
        hero: [470, 490, 96],
        pal: [228, 356, 84],
        beam: [330, 210, 90],
      },
      says: { beam: ["Do you mind?"] },
    }),
    5: scene({
      up: 2,
      shape: K.square,
      stars: [404, 186, 310],
      fleet: [
        [262, 0.52],
        [318, 0.66],
        [386, 0.56],
        [446, 0.74],
        [540, 0.6],
      ],
      layers: [
        (c) => {
          dusk(c, 52, "#0a4552", 0.42);
          sea(
            c,
            414,
            606,
            PETROL,
            12,
            (x, y) =>
              0.55 *
              Math.exp(-(((x - 400) / 130) ** 2)) *
              max(0.2, 1 - (y - 414) / 170),
          );
        },
        (c) => {
          // The old lighthouse has the night off.
          rock(
            c,
            [
              [16, 420],
              [30, 404],
              [52, 396],
              [78, 400],
              [96, 420],
            ],
            3,
            PETROL,
          );
          put(c, 54, 400, 0, 1, () => tower(c, 0.36, { out: true }));
        },
        (c) => {
          wall(c, "M-10 520L232 524L236 610L-10 610Z", 6);
          rel(
            c,
            "M-10 508L240 512L240 526L-10 526Z",
            ["#1d343a", "#4d6a64", "#98a98a", "#f0dfa6"],
            { flow: () => 0 },
          );
          wall(c, "M392 552L610 546L610 610L388 610Z", 9);
          rel(
            c,
            "M386 540L610 534L610 548L386 554Z",
            ["#1d343a", "#4d6a64", "#98a98a", "#f0dfa6"],
            { flow: () => 0 },
          );
          // A telescope, for reading it properly
          line(c, "M222 474L208 512M222 474L236 512M222 474V512", 5);
          line(
            c,
            "M222 474L208 512M222 474L236 512M222 474V512",
            2.4,
            "#b87a3f",
          );
          put(c, 222, 470, -0.62, 1, () => {
            rel(c, "M-24 -5L8 -7L8 7L-24 5Z", BRASS, { flow: () => 0 });
            rel(c, "M8 -9L32 -10L32 10L8 9Z", RED, { flow: () => 0 });
          });
        },
      ],
      sky(c, cast, show) {
        written(c, cast, show, this.stars, [142, 168, 206], {
          under: () => {
            const [x, y, side] = this.stars;
            for (const s of Creatures.trace(cast.name, cast.hero.id).stars) {
              const on = clamp(
                (show.progress - s.at) * 12 + (show.progress === 1),
              );
              if (on)
                light(c, on * 0.7, () =>
                  glow(
                    c,
                    x + ((s.x - 200) * side) / 400,
                    y + ((s.y - 200) * side) / 400,
                    38,
                    1,
                  ),
                );
            }
          },
        });
      },
      live(c, { pal }, show) {
        const t = show.time,
          toot = poked(show, "ships", 1.6);
        this.fleet.forEach(([x, s], i) => {
          const at = (i + 0.6) / 5.4,
            lit = ease(show.progress, at, 0.06),
            turned = 1 - 2 * ease(show.progress, at - 0.06, 0.12);
          put(
            c,
            x,
            422 + s * 26 + sin(t * 1.2 + i * 2) * 1.6,
            sin(t + i) * 0.02,
            s,
            () => {
              c.save();
              c.scale(abs(turned) < 0.1 ? 0.1 : turned, 1);
              smallShip(c, i === 3 ? "flag" : "");
              if (lit) {
                for (const wx of [-15, 2, 19])
                  seen(c, lit, () => dot(c, disc(wx, -13, 3.8), "#ffd978"));
                light(c, lit * 0.8, () => glow(c, 2, -13, 46, 0.8));
              }
              c.restore();
              for (let k = 0; k < 2; k++) {
                const u = toot
                  ? 1 - toot
                  : t
                    ? (t * 0.2 + k / 2 + i * 0.3) % 1
                    : 0.4 + k * 0.3;
                seen(c, sin(u * PI) * (0.5 + toot * 0.4), () =>
                  puff(
                    c,
                    -16 - u * 14 - k * 5,
                    -50 - u * 26,
                    (5 + u * 7) * (1 + toot * 0.7),
                  ),
                );
              }
            },
          );
        });
        fox(c, 128, 512, 0.7);
        stand(c, pal, K.at(502, 540, 158), show, "pal", 0.75);
      },
      spots: {
        fox: [120, 440, 78],
        pal: [502, 480, 66],
        ships: [350, 424, 60],
      },
      says: { ships: ["Toot."] },
    }),
    6: scene({
      shape: K.round,
      layers: [
        (c) => {
          dusk(c, 61, "#0f4a58", 0.4);
          halo(c, 408, 124, 210, "#8fc8b4", 0.6);
          c.fillStyle = gradient(c, 0, 180, 0, 600, [
            "#0b3640",
            "#062028",
            "#02090d",
          ]);
          c.fillRect(0, 186, 600, 420);
          field(
            c,
            [0, 190, 600, 410],
            ["#02090d", "#06202a", "#0e3c48", "#22626c", "#5f9c94"],
            {
              gap: 5,
              len: 32,
              seed: 4,
              tone: (x, y) =>
                0.42 -
                (y - 160) / 900 -
                abs(x - 300) / 1600 +
                0.08 * sin(y / 16 + sin(x / 60)),
              flow: (x, y) => 0.14 * sin(x / 70 + y / 50),
            },
          );
          line(
            c,
            "M0 186q15 -7 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0",
            2.4,
            "#6fa59c",
          );
        },
        (c) => {
          wall(
            c,
            "M322 166L610 160L610 300L346 282C332 250 328 200 322 166Z",
            5,
          );
          land(
            c,
            (x) => 546 - 10 * cos(x / 80),
            ["#02090d", "#08222a", "#14444c", "#33706e"],
            6,
            { top: 0.36 },
          );
          night(c, 0.45, "#0c3440");
        },
      ],
      live(c, { hero, pal }, show) {
        const t = show.time,
          pop = show.still ? 99 : show.pop,
          big = 1 - ease(pop, 0.6, 1.5),
          low = poked(show, "lamp", 1.4),
          small = ease(pop, 3, 0.7) * (1 - 0.6 * low * abs(sin(low * 14))),
          walk = show.still ? 0.4 : ease(pop, 0.5, 14);
        shade(
          c,
          pal,
          lerp(366, 432, walk),
          165 -
            K.stance(pal) * 112 -
            abs(sin(walk * 34)) * 3 * (walk < 1 ? 1 : 0),
          112,
          "#2f78a090",
          { flip: true, atop: true },
        );
        swimming(() =>
          being(
            c,
            hero,
            288,
            380 + sin(t * 0.9) * 3,
            400,
            { ...show, time: 0 },
            "none",
            { asleep: true },
          ),
        );
        night(c, 0.5 - big * 0.4, "#123a52");
        light(c, big * 0.9, () => glow(c, 152, 420, 190, 1));
        // The little one, on the stairs
        put(c, 322, 412 + sin(t * 0.9) * 3, 0, 1, () => {
          light(c, small * 0.7, () => glow(c, 0, 0, 112, 1));
          seen(c, small, () =>
            spr(c, "stairs", [-46, -46, 92, 92], (q) => {
              q.save();
              q.clip(new Path2D(disc(0, 0, 40)));
              q.fillStyle = "#f0b04a";
              q.fillRect(-46, -46, 92, 92);
              field(
                q,
                [-46, -46, 92, 92],
                ["#a85a24", "#e09a44", "#ffd37c", "#fff4cc"],
                {
                  gap: 2.4,
                  len: 10,
                  wide: 1,
                  tone: (x, y) => 1 - hypot(x - 10, y + 12) / 52,
                  flow: (x, y) => Math.atan2(y + 12, x - 10) + 1.57,
                },
              );
              for (let i = 0; i < 3; i++)
                rel(
                  q,
                  `M${-34 + i * 19} ${30 - i * 14}L46 ${30 - i * 14}L46 ${17 - i * 14}L${-34 + i * 19} ${17 - i * 14}Z`,
                  WOOD,
                  { flow: () => 0, edge: 1.6 },
                );
              line(q, "M-30 14V-12M8 -12V-36M-34 -10L14 -40", 3.4);
              line(q, "M-30 14V-12M8 -12V-36M-34 -10L14 -40", 1.6, "#ebbd72");
              for (const [x, y] of [
                [-22, -16],
                [-9, -24],
              ])
                put(q, x, y, 0.1, 0.62, () => WASH.sock(q));
              lantern(q, 26, -20, 0.95, 0);
              q.restore();
              line(q, disc(0, 0, 40), 3.4, "#17375c");
              line(q, disc(0, 0, 37.5), 1.2, "#ffe3a0");
            }),
          );
        });
        sleepy(c, t, 168, 300);
      },
      spots: {
        lamp: [322, 412, 44],
        hero: [252, 378, 130],
        pal: [400, 120, 50],
      },
      says: { lamp: ["Night, then."], pal: ["Goodnight."] },
    }),
  };
})();
