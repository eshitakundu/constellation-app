/* The hill in cross-section: layers of earth, things people have lost in it, and
   one long tunnel from the roots of the lantern tree down to the fox. The snail
   goes along the tunnel as the page is scrolled. */
((root) => {
  "use strict";
  const under = document.getElementById("under"),
    canvas = document.getElementById("burrow"),
    crawler = document.getElementById("crawler");
  if (!under || !canvas || !root.Scene?.kit) return;
  const { rng, Bins, ramp, cut, form, line, dot, wave, lantern, snail, vine } =
      root.Scene.kit,
    { spark } = root.Creatures,
    calm = matchMedia("(prefers-reduced-motion: reduce)"),
    BONE = ["#4b3a35", "#806451", "#b89b76", "#e6cfa0", "#fff0c4"],
    RUST = ["#3a1a1c", "#6d2c22", "#a8472c", "#d98a45", "#ffce7a"],
    BLUE = ["#0b2234", "#1f5464", "#3b8d7e", "#8cc3a0", "#e9efc8"];

  /* ---------- lost property ---------- */
  const ellipse = (x, y, a, b) =>
    `M${x - a} ${y}A${a} ${b} 0 1 1 ${x + a} ${y}A${a} ${b} 0 1 1 ${x - a} ${y}Z`;
  const solid = (c, d, box, inks, more) =>
    form(c, d, {
      box,
      inks,
      gap: 2.7,
      len: 9,
      wide: 1.2,
      edge: 1.6,
      ink: "#0d0c14",
      light: [0.3, -0.8, 0.4],
      ...more,
    });
  // Each about 100 units across, centred on nothing
  const things = {
    ammonite(c) {
      solid(c, ellipse(0, 0, 48, 46), [-48, -46, 96, 92], BONE, {
        flow: (x, y) => Math.atan2(y, x) + 0.35,
      });
      let d = "";
      for (let a = 0; a < 19; a += 0.25) {
        const r = 46 * Math.exp(-a * 0.13);
        d += `${d ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r * 0.96).toFixed(1)}`;
      }
      line(c, d, 3, "#33212a");
    },
    bone(c) {
      solid(
        c,
        "M-38 -6C-54 -26 -26 -34 -24 -14C-8 -8 10 -8 24 -12C26 -34 54 -26 42 -7C58 8 34 28 24 10C8 6 -8 6 -23 10C-32 28 -58 12 -38 -6Z",
        [-54, -32, 110, 60],
        BONE,
      );
    },
    teacup(c) {
      line(c, "M30 -14C58 -20 56 18 24 14", 10, "#0d0c14");
      line(c, "M30 -14C58 -20 56 18 24 14", 6, "#8cc3a0");
      solid(
        c,
        "M-36 -24H36C36 10 22 30 8 34H-8C-22 30 -36 10 -36 -24Z",
        [-36, -24, 72, 58],
        BLUE,
      );
      dot(c, ellipse(0, -24, 36, 8), "#0d0c14");
      dot(c, ellipse(0, -23, 31, 5.5), "#a8472c");
      line(c, "M-24 0C-12 8 12 8 26 0", 2, "#fff0c4");
    },
    key(c) {
      const d =
        "M-22 -24A24 24 0 1 0 -4 8H34V24H44V8H50V18H60V-5H-1A24 24 0 0 0 -22 -24ZM-26 -8A9 9 0 1 1 -26 10A9 9 0 1 1 -26 -8Z";
      solid(
        c,
        d,
        [-52, -24, 112, 50],
        ["#4a2c1e", "#8b5a28", "#cf8a34", "#ffc14e", "#fff0c4"],
      );
      dot(c, ellipse(-26, 1, 9, 9), "#1d1720");
    },
    boot(c) {
      solid(
        c,
        "M-26 -46H12C10 -24 12 -8 20 0C36 4 50 12 48 30H-28C-34 10 -22 -16 -26 -46Z",
        [-34, -46, 84, 76],
        RUST,
      );
      dot(c, "M-30 30H50V39H18V33H-4V40H-30Z", "#33212a");
      for (let i = 0; i < 4; i++)
        line(
          c,
          `M${2 + i * 2} ${-34 + i * 10}L${14 + i * 3} ${-37 + i * 10}`,
          2.4,
          "#fff0c4",
        );
    },
    clock(c) {
      solid(
        c,
        ellipse(0, 0, 40, 40),
        [-40, -40, 80, 80],
        ["#4a2c1e", "#8b5a28", "#cf8a34", "#ffc14e", "#fff0c4"],
      );
      dot(c, ellipse(0, 0, 30, 30), "#fff0c4");
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        dot(
          c,
          ellipse(Math.cos(a) * 25, Math.sin(a) * 25, 1.7, 1.7),
          "#33212a",
        );
      }
      line(c, "M0 0L-12 -9M0 0L4 -21", 3, "#33212a");
      line(c, "M-8 -40C-8 -54 8 -54 8 -40", 4, "#cf8a34");
    },
    // A worm, reading by its own hat
    worm(c) {
      const d = "M-48 26C-34 2 -20 40 -4 18C6 2 4 -14 20 -20";
      line(c, d, 19, "#0d0c14");
      line(c, d, 14, "#d9806a");
      line(c, "M-44 20C-32 2 -20 34 -6 14C2 0 4 -16 18 -23", 2, "#ffd0b0");
      for (const [x, y] of [
        [-34, 14],
        [-20, 24],
        [-6, 20],
        [5, 0],
      ])
        line(c, `M${x - 3} ${y - 6}L${x + 4} ${y + 6}`, 1.6, "#8f3b33");
      dot(c, ellipse(22, -18, 2.4, 3), "#1d1720");
      dot(c, "M8 -26H34L30 -37H12Z", "#cf8a34");
      dot(c, spark(21, -32, 8), "#fff6da");
      dot(c, "M22 -8L38 -14L54 -8V14L38 8L22 14Z", "#fff0c4");
      line(
        c,
        "M38 -14V8M26 -4L34 -7M26 1L34 -2M42 -7L50 -4M42 -2L50 1",
        1.5,
        "#33212a",
      );
    },
  };

  /* ---------- the plan of the hill, taken from where the page put things ---------- */
  function survey() {
    const box = under.getBoundingClientRect(),
      W = box.width,
      at = (selector) => {
        const b = document.querySelector(selector).getBoundingClientRect();
        return {
          l: b.left - box.left,
          r: b.right - box.left,
          t: b.top - box.top,
          b: b.bottom - box.top,
          w: b.width,
        };
      },
      deck = at("#deck"),
      dial = at(".dial-grid"),
      ask = at(".ask-grid"),
      den = at("footer img"),
      spare = (W - 1240) / 2,
      wide = W > 900,
      bore = wide ? 58 : 46,
      right =
        spare > 86
          ? W - spare / 2 + 12
          : wide
            ? W - bore * 0.35
            : W + bore * 1.2,
      left = spare > 86 ? spare / 2 - 12 : wide ? bore * 0.35 : -bore * 1.2,
      count = document.getElementById("deck-count").offsetHeight,
      one = (deck.b + count + dial.t) / 2,
      two = (dial.b + ask.t) / 2,
      three = (ask.b + den.t) / 2 - 8,
      tilt = wide ? 20 : 9,
      mid = (den.l + den.r) / 2;
    return {
      W,
      H: box.height,
      wide,
      bore,
      gaps: [one, two, three],
      dial: at("#dial"),
      title: at("#deck-title"),
      deck,
      ask,
      corners: [
        [wide ? W * 0.9 : W + bore, 10],
        [right, 190],
        [right, one - tilt],
        [left, one + tilt],
        [left, two - tilt],
        [right, two + tilt],
        [right, three - tilt * 0.6],
        [mid + den.w * 0.17, three + tilt * 0.6],
        [mid + den.w * 0.05, den.t + den.w * 0.09],
      ],
    };
  }
  // Round the corners and let the walls wander, then measure along it.
  function dig({ corners, bore }) {
    const raw = [corners[0]];
    for (let i = 1; i < corners.length - 1; i++) {
      const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]],
        to = (p) => {
          const d = Math.hypot(p[0] - b[0], p[1] - b[1]),
            r = Math.min(bore * 1.5, d * 0.45) / d;
          return [b[0] + (p[0] - b[0]) * r, b[1] + (p[1] - b[1]) * r];
        },
        [p, q] = [to(a), to(c)];
      for (let t = 0; t <= 1.001; t += 0.125)
        raw.push([
          p[0] * (1 - t) ** 2 + 2 * b[0] * t * (1 - t) + q[0] * t * t,
          p[1] * (1 - t) ** 2 + 2 * b[1] * t * (1 - t) + q[1] * t * t,
        ]);
    }
    raw.push(corners.at(-1));
    const pts = [];
    let long = 0;
    for (let i = 1; i < raw.length; i++) {
      const [x0, y0] = raw[i - 1],
        [x1, y1] = raw[i],
        d = Math.hypot(x1 - x0, y1 - y0),
        n = Math.max(1, Math.round(d / 9)),
        a = Math.atan2(y1 - y0, x1 - x0);
      for (let k = 0; k < n; k++) {
        const s = long + (d * k) / n,
          sway =
            (Math.sin(s / 83) * 5 + Math.sin(s / 37 + 2) * 2.4) *
            Math.min(1, s / 60);
        pts.push([
          x0 + ((x1 - x0) * k) / n - Math.sin(a) * sway,
          y0 + ((y1 - y0) * k) / n + Math.cos(a) * sway,
          a,
          s,
        ]);
      }
      long += d;
    }
    return pts;
  }

  let plan = null,
    way = [];
  function draw() {
    plan = survey();
    way = dig(plan);
    const { W, H, wide, bore, gaps } = plan,
      k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(11e6 / (W * H)));
    canvas.width = Math.round(W * k);
    canvas.height = Math.round(H * k);
    canvas.style.height = `${H}px`;
    const c = canvas.getContext("2d");
    c.scale(k, k);
    c.lineJoin = c.lineCap = "round";
    const r = rng(77),
      f = wave(9);

    // Lamps hang where the tunnel is easiest to see.
    const lamps = [];
    for (const [i, y] of gaps.entries())
      for (const q of i === 2
        ? [0.75]
        : wide
          ? [0.14, 0.5, 0.86]
          : [0.26, 0.76]) {
        const p = way
          .filter(([, py]) => Math.abs(py - y) < 50)
          .reduce(
            (a, b) => (Math.abs(b[0] - W * q) < Math.abs(a[0] - W * q) ? b : a),
            [1e6, 0],
          );
        if (p[0] < 1e6) lamps.push(p);
      }
    if (way[0] && W - 1240 > 172)
      for (const at of [0.35, 0.75])
        for (const [a, b] of [
          [190, gaps[0]],
          [gaps[0], gaps[1]],
          [gaps[1], gaps[2]],
        ]) {
          const y = a + (b - a) * at;
          lamps.push(
            way.reduce((p, q) =>
              Math.abs(q[1] - y) < Math.abs(p[1] - y) ? q : p,
            ),
          );
        }
    const lightAt = (x, y) => {
      let l = 0;
      for (const [lx, ly] of lamps)
        l = Math.max(l, 1 - Math.hypot(x - lx, y - ly) / (wide ? 250 : 170));
      return l;
    };

    // Layers. Each is older than the one above and has less to say.
    const beds = [
      [0, "#140f19", ["#1c151f", "#2b1d26", "#442a30", "#6b3d35"]],
      [gaps[0] - 120, "#1a1016", ["#26161b", "#3d2023", "#5d2f2a", "#8b4d38"]],
      [gaps[1] - 90, "#101522", ["#172033", "#22304a", "#30495c", "#5c7a78"]],
      [gaps[2] - 110, "#150f18", ["#21161f", "#372129", "#57332f", "#8b5a3c"]],
    ];
    const lip = (i, x) => beds[i][0] + f(x / 310 + i * 4) * 26;
    beds.forEach(([y, ground, inks], i) => {
      let d = `M-5 ${H + 5}`;
      for (let x = -5; x <= W + 25; x += 20)
        d += `L${x} ${i ? lip(i, x).toFixed(1) : -5}`;
      dot(c, `${d}L${W + 25} ${H + 5}Z`, ground);
      const b = new Bins(),
        S = ramp(inks),
        end = i < 3 ? beds[i + 1][0] : H;
      for (let v = y - 24; v < end + 24; v += 8)
        for (let x = -r() * 50; x < W; ) {
          const long = 16 + r() * 66,
            py = v + f(x / 310 + i * 4) * 26 + (r() - 0.5) * 3;
          if (
            (!i || py > lip(i, x) + 3) &&
            (i === 3 || py < lip(i + 1, x) - 2)
          ) {
            const near = lightAt(x, py),
              edge = i ? Math.max(0, 1 - (py - lip(i, x)) / 46) : 0,
              t = Math.min(
                1,
                0.04 + r() * 0.22 + edge * 0.35 + Math.max(0, near) * 0.75,
              );
            cut(
              b.get(S(Math.round(t * 9) / 9)),
              x,
              py,
              Math.cos(x / 310) * 0.05,
              long,
              0.8 + t * 1.9,
              1.5,
            );
          }
          x += long * (1.1 + r() * 1.1);
        }
      b.flush(c);
    });

    // Pebbles
    for (let i = 0; i < (W * H) / 60000; i++) {
      const x = r() * W,
        y = 200 + r() * (H - 260),
        q = 3 + r() ** 3 * 11,
        blue = y > gaps[1] - 60 && y < gaps[2] - 90;
      dot(c, ellipse(x, y, q * 1.25, q), "#0d0c14");
      dot(
        c,
        ellipse(x, y - 0.8, q * 1.25 - 1.6, q - 1.6),
        blue ? "#26384c" : "#3d2628",
      );
      line(
        c,
        `M${x - q * 0.7} ${y - q * 0.35}Q${x} ${y - q * 0.85} ${x + q * 0.6} ${y - q * 0.4}`,
        1,
        blue ? "#5c7a78" : "#8b4d38",
      );
    }

    // The bottom of a well: rings of stone, with the sky at the far end
    {
      const { dial } = plan,
        cx = (dial.l + dial.r) / 2,
        cy = (dial.t + dial.b) / 2,
        R = dial.w / 2;
      dot(c, ellipse(cx, cy, R * 1.17, R * 1.17), "#0a0a12");
      for (const [ring, inner, outer, n] of [
        [0, 1.075, 1.15, 34],
        [1, 1.0, 1.066, 28],
      ])
        for (let i = 0; i < n; i++) {
          const a = ((i + ring * 0.5) / n) * Math.PI * 2,
            w = (Math.PI * 2) / n - 3.4 / (R * inner),
            p = (q, e) =>
              `${(cx + Math.cos(e) * R * q).toFixed(1)} ${(cy + Math.sin(e) * R * q).toFixed(1)}`,
            up = Math.max(0, Math.sin(a + w / 2)),
            d = `M${p(inner, a)}L${p(outer, a)}A${R * outer} ${R * outer} 0 0 1 ${p(outer, a + w)}L${p(inner, a + w)}A${R * inner} ${R * inner} 0 0 0 ${p(inner, a)}Z`;
          dot(c, d, ["#1b3244", "#223c4c", "#182a3b"][(i * 7 + ring) % 3]);
          const b = new Bins(),
            S = ramp(["#2b5866", "#5c8a86", "#a9bf9f"]);
          for (let e = a + 0.012; e < a + w - 0.01; e += 0.017)
            cut(
              b.get(S(Math.round(up * 4) / 4)),
              cx + Math.cos(e) * R * (inner + 0.012),
              cy + Math.sin(e) * R * (inner + 0.012),
              e,
              R * (outer - inner) * (0.25 + r() * 0.5) * (0.5 + up * 0.5),
              1.5,
              1.6,
            );
          b.flush(c);
        }
    }

    // The tunnel
    const walls = [-1, 1].map((side) =>
        way.map(([x, y, a]) => [
          x - (Math.sin(a) * bore * side) / 2,
          y + (Math.cos(a) * bore * side) / 2,
        ]),
      ),
      tube =
        "M" +
        [...walls[0], ...walls[1].toReversed()]
          .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
          .join("L") +
        "Z";
    line(c, tube, 9, "#0a0a12");
    dot(c, tube, "#241519");
    c.save();
    c.clip(new Path2D(tube));
    for (const [x, y] of lamps) {
      const g = c.createRadialGradient(x, y, 4, x, y, wide ? 230 : 160);
      g.addColorStop(0, "#ffc14e");
      g.addColorStop(0.18, "#c9743099");
      g.addColorStop(1, "#8b4d3800");
      c.fillStyle = g;
      c.fillRect(x - 230, y - 230, 460, 460);
    }
    const b = new Bins(),
      S = ramp(["#3a2024", "#6d3f36", "#a8653f", "#e3a765", "#ffe3ac"]);
    for (const [x, y, a] of way)
      for (let j = 0; j < 5; j++) {
        const o = r() * 2 - 1,
          px = x - Math.sin(a) * o * bore * 0.5 + (r() - 0.5) * 9,
          py = y + Math.cos(a) * o * bore * 0.5,
          l = Math.max(0, lightAt(px, py));
        cut(
          b.get(S(Math.round((0.05 + l * 0.75 + r() * 0.12) * 8) / 8)),
          px,
          py,
          a,
          7 + r() * 17,
          0.8 + Math.abs(o) ** 3 * 2.4,
          1.5,
        );
      }
    b.flush(c);
    c.restore();
    // Loose earth round the edge, brightest beside a lamp
    const rim = new Bins(),
      T = ramp(["#4a2c2e", "#8b4d38", "#c98a5c", "#ffd48a"]);
    walls.forEach((wall, side) =>
      wall.forEach(([x, y], i) => {
        const a = way[i][2],
          l = Math.max(0, lightAt(x, y));
        for (let j = 0; j < 2; j++)
          cut(
            rim.get(T(Math.round(l * 6) / 6)),
            x + (r() - 0.5) * 9,
            y + (r() - 0.5) * 3,
            a + (side ? 1 : -1) * (0.25 + r() * 0.5),
            5 + r() * 8,
            1.6 + l * 1.4,
            1.6,
          );
      }),
    );
    rim.flush(c);

    // Roots come through the roof.
    for (const [i, y] of gaps.entries())
      for (let j = 0; j < (wide ? 7 : 3); j++) {
        const x = W * (0.08 + r() * 0.84);
        if (lamps.some(([lx, ly]) => Math.hypot(lx - x, ly - y) < 60)) continue;
        // Only where there is a roof to come through
        const roof = way.find(
          (p) => Math.abs(p[0] - x) < 8 && Math.abs(p[1] - y) < 60,
        );
        if (!roof) continue;
        vine(
          c,
          x,
          roof[1] - bore * 0.5 - 1,
          36 + r() * 44,
          1.57 + (r() - 0.5) * 0.7,
          (r() - 0.5) * 0.7,
          1.6 + r() * 2.2,
          i * 9 + j,
        );
      }

    // Lamps
    for (const [x, y, a] of lamps) {
      const flat = Math.abs(Math.cos(a)) > 0.6,
        q = wide ? 0.72 : 0.6,
        top = flat ? y - bore * 0.5 : y - 12;
      line(c, `M${x} ${top - 4}V${top + 8}`, 1.6, "#0d0c14");
      lantern(c, x, top + 6, q, 0);
      c.save();
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(x, top + 20, 2, x, top + 20, 90);
      g.addColorStop(0, "#ffb05070");
      g.addColorStop(1, "#ffb05000");
      c.fillStyle = g;
      c.fillRect(x - 90, top - 70, 180, 180);
      c.restore();
    }

    // Everything anyone ever dropped down a rabbit hole
    const lose = (what, x, y, size, turn) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(size / 100, size / 100);
      things[what](c);
      c.restore();
    };
    const { title, ask } = plan,
      [one, two, three] = gaps;
    if (wide) {
      lose("ammonite", W * 0.73, title.t + 66, 118, -0.3);
      lose("key", W * 0.86, title.t + 6, 58, 0.7);
      lose("bone", W * 0.6, one + bore + 26, 70, 0.35);
      lose("teacup", W * 0.67, one - bore - 14, 58, -0.5);
      lose("worm", W * 0.9, one + bore + 42, 92, 0);
      lose("clock", W * 0.86, two - bore - 26, 58, 0.4);
      lose("boot", W * 0.68, two + bore + 10, 66, 0.35);
      lose("bone", W * 0.2, three + 26, 60, -0.7);
      lose("ammonite", W * 0.13, three + 170, 84, 1.8);
      lose("key", W * 0.8, three + 150, 62, -0.6);
      lose("teacup", W * 0.88, three + 60, 56, 2.5);
    } else {
      lose("teacup", W * 0.5, one - bore + 1, 34, -0.4);
      lose("worm", W * 0.84, one + bore + 16, 48, 0);
      lose("clock", W * 0.5, two - bore - 2, 38, 0.3);
      lose("boot", W * 0.52, two + bore, 38, 0.35);
      lose("ammonite", W * 0.13, three + 26, 44, 1.2);
      lose("key", W * 0.4, three - 32, 42, -0.5);
    }
    return ask;
  }

  /* ---------- the snail's progress ---------- */
  let here = 0,
    want = 0,
    walking = 0,
    turned = 1,
    facing = 1,
    last = 0;
  function where() {
    // The snail stays level with the reader, and crosses a gap while that gap is on screen.
    const eye = innerHeight * 0.56 - under.getBoundingClientRect().top,
      { gaps, H } = plan,
      stops = [[0, 0]],
      at = (y, last) => {
        const near = way.filter((p) => Math.abs(p[1] - y) < 40);
        return (near[last ? near.length - 1 : 0] || way.at(-1))[3];
      };
    gaps.forEach((y) =>
      stops.push(
        [y - innerHeight * 0.24, at(y, false)],
        [y + innerHeight * 0.24, at(y, true)],
      ),
    );
    stops.push([H - innerHeight * 0.42, way.at(-1)[3]]);
    stops.sort((a, b) => a[0] - b[0]);
    const i = stops.findIndex(([y]) => y > eye);
    if (i < 0) return way.at(-1)[3];
    if (!i) return 0;
    const [a, b] = [stops[i - 1], stops[i]],
      t = (eye - a[0]) / (b[0] - a[0] || 1);
    return a[1] + Math.max(0, b[1] - a[1]) * t;
  }
  function put() {
    const p =
        way[
          Math.max(
            0,
            way.findIndex((q) => q[3] >= here),
          )
        ] || way[0],
      heading = p[2],
      // Feet stay on the floor when there is a floor, and on a wall when there is not.
      west = Math.cos(heading) < -0.3,
      lean = west ? heading - Math.PI : heading,
      floor = plan.bore * 0.46;
    crawler.style.transform = `translate(${(p[0] - Math.sin(lean) * floor).toFixed(1)}px, ${(p[1] + Math.cos(lean) * floor).toFixed(1)}px) rotate(${lean.toFixed(3)}rad) scale(${((west ? 1 : -1) * facing).toFixed(3)}, 1)`;
  }
  function walk(now) {
    const gap = want - here,
      dt = Math.min(50, Math.max(4, now - last));
    last = now;
    turned = gap < -2 ? -1 : gap > 2 ? 1 : turned;
    // It turns round on the spot rather than flicking over.
    facing += (turned - facing) * (1 - Math.exp(-dt / 55));
    here +=
      Math.sign(gap) *
      Math.min(Math.abs(gap) * (1 - Math.exp(-dt / 180)), 1.7 * dt);
    if (Math.abs(gap) < 0.8 || calm.matches) here = want;
    if (Math.abs(turned - facing) < 0.02 || calm.matches) facing = turned;
    put();
    walking =
      here === want && facing === turned ? 0 : requestAnimationFrame(walk);
  }
  function follow() {
    if (!plan) return;
    want = where();
    if (walking) return;
    last = performance.now();
    walking = requestAnimationFrame(walk);
  }

  let size = "",
    soon = 0;
  function remake() {
    const now = `${under.clientWidth} ${under.clientHeight}`;
    if (now === size) return;
    size = now;
    const length = way.at(-1)?.[3];
    draw();
    const q = plan.wide ? 0.42 : 0.34,
      k = Math.min(devicePixelRatio || 1, 2),
      c = crawler.getContext("2d");
    crawler.width = 190 * q * k;
    crawler.height = 130 * q * k;
    crawler.style.width = `${190 * q}px`;
    crawler.style.height = `${130 * q}px`;
    crawler.style.margin = `${-122 * q}px 0 0 ${-95 * q}px`;
    crawler.style.transformOrigin = `${95 * q}px ${122 * q}px`;
    c.setTransform(q * k, 0, 0, q * k, 95 * q * k, 122 * q * k);
    snail(c);
    // When the hill is dug again, the snail keeps its place in the tunnel.
    if (length) here *= way.at(-1)[3] / length;
    else here = where();
    put();
    crawler.hidden = false;
    follow();
  }
  new IntersectionObserver(
    ([e], watch) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      document.fonts.ready.then(remake);
      new ResizeObserver(() => {
        clearTimeout(soon);
        soon = setTimeout(remake, plan ? 420 : 0);
      }).observe(under);
      addEventListener("scroll", follow, { passive: true });
    },
    { rootMargin: "900px" },
  ).observe(under);
})(globalThis);
