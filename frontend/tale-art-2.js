/* Pictures for four of the bedtime tales: the snail, the cat, the swan and the koi. See Tale.kit in tale.js. */
(() => {
  "use strict";
  const art = (globalThis.TaleArt ??= {}),
    K = Tale.kit,
    { rng, Bins, ramp, cut, form, line, dot, grass, wave } = Scene.kit,
    { limb } = Engrave,
    { sin, cos, min, max, PI, abs, exp, hypot, atan2 } = Math,
    INK = "#0b1119",
    clamp = (v) => max(0, min(1, v)),
    ease = (v) => ((v = clamp(v)), v * v * (3 - 2 * v)),
    R1 = (v) => Math.round(v * 10) / 10;

  // Shadow to light
  const RUST = ["#260d12", "#6b2420", "#b0452a", "#dd7a3a", "#f8bf78"],
    PUMPKIN = ["#4a1f12", "#9c4a1c", "#d8792a", "#f2a94a", "#ffe6a8"],
    SLATE = ["#10161f", "#222d38", "#3d4b55", "#6b7a7c", "#a9b3a6", "#ece6c8"],
    WOOD = ["#25110e", "#5c321c", "#96602f", "#d09a54", "#f4d795"],
    CREAM = ["#7d6a58", "#c9a97c", "#f1dcae", "#fff6da"],
    PAPER = ["#ceb285", "#e8d2a2", "#f7e6bd", "#fffaf0"],
    BRASS = ["#5a2c12", "#b0702a", "#f0b04a", "#fff0bd"],
    LEAF = ["#0b1614", "#1c3029", "#3d5a3c", "#7f8f4e", "#d3c878"],
    SNOW = ["#54707c", "#9db8b8", "#dfe9da", "#fffdf0"];

  /* ---------- tools ---------- */
  // What the page is doing now. Small things stand up out of the ground (at y) like everything else.
  let now = { pop: 99 };
  const risen = (c, y, work, delay = 0.55) =>
    K.rise(c, y, K.spring(now.pop, delay), work);
  // The room a path takes, found by looking
  let scan = null;
  function room(d) {
    scan ??= K.sheet(180, 180).getContext("2d", { willReadFrequently: true });
    const path = typeof d === "string" ? new Path2D(d) : d;
    scan.setTransform(1, 0, 0, 1, 0, 0);
    scan.clearRect(0, 0, 180, 180);
    scan.setTransform(0.2, 0, 0, 0.2, 60, 60);
    scan.lineWidth = 6;
    scan.fill(path);
    scan.stroke(path);
    const a = scan.getImageData(0, 0, 180, 180).data;
    let l = 179,
      t = 179,
      r = 0,
      b = 0;
    for (let i = 3; i < a.length; i += 4)
      if (a[i]) {
        const x = (i >> 2) % 180,
          y = Math.floor((i >> 2) / 180);
        l = min(l, x);
        r = max(r, x);
        t = min(t, y);
        b = max(b, y);
      }
    return [(l - 60) * 5, (t - 60) * 5, (r - l) * 5 + 5, (b - t) * 5 + 5];
  }
  // Any closed shape, carved in the round
  const solid = (c, d, inks, o = {}) => {
    const box = o.box || room(d),
      q = min(box[2], box[3]);
    form(c, d, {
      box,
      inks,
      gap: max(1.7, min(3.4, q / 16)),
      len: max(7, min(18, q / 4)),
      wide: max(0.9, min(1.5, q / 40)),
      edge: 1.8,
      ink: INK,
      ...o,
    });
  };
  // Things cut once and then only moved. [x, y, w, h] is the room round its own (0, 0).
  const cuts = new Map();
  function sprite(c, key, [bx, by, bw, bh], work, show = true) {
    const m = c.getTransform(),
      k = min(3, max(0.5, Math.ceil(hypot(m.a, m.b) * 4 - 0.02) / 4));
    key += `|${k}`;
    let s = cuts.get(key);
    if (s) cuts.delete(key);
    else {
      s = K.sheet(Math.ceil(bw * k), Math.ceil(bh * k));
      const p = s.getContext("2d");
      p.scale(k, k);
      p.translate(-bx, -by);
      work(p);
    }
    cuts.set(key, s);
    if (cuts.size > 60) cuts.delete(cuts.keys().next().value);
    if (show) c.drawImage(s, bx, by, bw, bh);
    return s;
  }
  const put = (c, x, y, a, s, work, flip) => {
    c.save();
    c.translate(x, y);
    if (a) c.rotate(a);
    if (s !== 1 || flip) c.scale(flip ? -s : s, s);
    work(c);
    c.restore();
  };
  // Something in front of everybody: it stands up last.
  const near = (c, show, key, work, delay = 0.5) =>
    K.rise(c, 600, K.spring(show.pop, delay), () => {
      c.translate(show.lean * 16, 0);
      sprite(c, key, [-40, 0, 680, 600], work);
    });
  // 1 for a moment after a poke, then gone
  const poked = (show, what, long = 1.4) => {
    const t = K.since(show, what) / long;
    return t < 0 || t > 1 ? 0 : 1 - ease(t);
  };
  const shake = (show, what, long = 1.4, speed = 22) =>
    sin(K.since(show, what) * speed) * poked(show, what, long);
  // How far the tale has got between two moments; all of it, in a still picture
  const from = (show, a, b) =>
    show.still ? 1 : ease((show.pop - a) / (b - a));

  /* ---------- air, land, water ---------- */
  // The engraved night, in another colour
  function night(c, seed, hue, deep = 0.25, bright = 0) {
    K.sky(c, seed);
    c.save();
    c.globalCompositeOperation = "color";
    c.fillStyle = hue;
    c.fillRect(0, 0, 600, 600);
    if (bright) {
      c.globalCompositeOperation = "color-dodge";
      c.globalAlpha = bright;
      c.fillRect(0, 0, 600, 600);
    }
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = deep;
    c.fillRect(0, 0, 600, 600);
    c.restore();
  }
  const wash = (c, stops, y0, y1, mode = "source-over", alpha = 1) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    c.save();
    c.globalCompositeOperation = mode;
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(-40, y0, 680, y1 - y0);
    c.restore();
  };
  const halo = (c, x, y, r, color, alpha = 1, mode = "screen") => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, `${color}00`);
    c.save();
    c.globalCompositeOperation = mode;
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  };
  // Darker corners, as if by one lamp
  const hush = (c, x = 300, y = 300, r0 = 220, r1 = 430, color = "#0a0d1c") => {
    const g = c.createRadialGradient(x, y, r0, x, y, r1);
    g.addColorStop(0, `${color}00`);
    g.addColorStop(1, color);
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = 0.72;
    c.fillStyle = g;
    c.fillRect(-40, 0, 680, 600);
    c.restore();
  };
  // Cuts laid over any shape, each with its own tone and direction
  function hatch(c, d, inks, o) {
    const [bx, by, bw, bh] = o.box || room(d),
      r = rng(o.seed || 3),
      ink = ramp(inks),
      b = new Bins(),
      gap = o.gap || 4,
      path = typeof d === "string" ? new Path2D(d) : d;
    c.save();
    c.fillStyle = ink(o.base ?? 0.1);
    c.fill(path);
    c.save();
    c.clip(path);
    for (let y = by; y < by + bh; y += gap * (o.near ? o.near(y) : 1))
      for (let x = bx - r() * 20; x < bx + bw; ) {
        const q = o.near ? o.near(y) : 1,
          len = (o.len || 22) * q * (0.5 + r()),
          px = x,
          py = y + (r() - 0.5) * gap,
          t = o.tone(px + len / 2, py) + (r() - 0.5) * (o.mess ?? 0.22),
          a = (o.flow ? o.flow(px, py) : 0) + (r() - 0.5) * 0.1;
        if (t > -0.1)
          cut(
            b.get(ink(Math.round(max(0, t) * 10) / 10)),
            px,
            py,
            a,
            len,
            (0.5 + clamp(t) * 1.2) * (o.wide || 1) * q,
            (r() - 0.5) * 2.5,
          );
        x += o.step ? o.step * q : len * (0.7 + r() * 0.5);
      }
    b.flush(c);
    c.restore();
    if (o.edge !== 0) {
      c.strokeStyle = INK;
      c.lineWidth = o.edge || 2;
      c.lineJoin = "round";
      c.stroke(path);
    }
    c.restore();
  }
  const crest = (f, foot = 612, x0 = -40, x1 = 640) => {
    let d = `M${x0} ${foot}`;
    for (let x = x0; x <= x1; x += 8) d += `L${x} ${R1(f(x))}`;
    return `${d}L${x1} ${foot}Z`;
  };
  // Ground that falls away from its brow. lit(x, y) adds light.
  const land = (c, f, inks, o = {}) =>
    hatch(c, crest(f, o.foot), inks, {
      box: [-40, o.top ?? 200, 680, (o.foot || 612) - (o.top ?? 200)],
      flow: (x, y) =>
        ((f(x + 8) - f(x - 8)) / 16) * exp(-max(0, y - f(x)) / 160),
      ...o,
      tone: (x, y) =>
        y < f(x) - 6
          ? -1
          : 0.1 +
            (o.sun ?? 0.45) * exp(-(y - f(x)) / (o.fall || 60)) +
            (o.lit ? o.lit(x, y) : 0) -
            ((f(x + 8) - f(x - 8)) / 16) * 0.35,
    });
  const spot =
    (x, y, r, k = 1.6) =>
    (px, py) =>
      exp(-(((px - x) / r) ** 2) - (((py - y) * k) / r) ** 2);
  // Flat water: every cut lies down, and shines under the light at x.
  const water = (c, d, inks, x, o = {}) => {
    const box = o.box || room(d);
    hatch(c, d, inks, {
      box,
      gap: 3.6,
      len: 26,
      near: (y) => 0.55 + (0.8 * (y - box[1])) / box[3],
      base: 0.16,
      ...o,
      tone: (px, py) =>
        0.14 +
        0.14 * sin(py / 5 + sin(px / 50) * 2) +
        0.75 *
          exp(
            -(
              ((px - x) / ((o.spread || 60) * (0.35 + (py - box[1]) / 170))) **
              2
            ),
          ) +
        (o.lit ? o.lit(px, py) : 0),
    });
  };
  // A single blade as tall as a tree
  function blade(c, x, y, h, lean, w, inks, seed = 3) {
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      pts.push([
        x + lean * t ** 2.1,
        y - h * (t - 0.12 * abs(lean / h) * t ** 3),
      ]);
    }
    solid(c, limb(pts, w, 0.4), inks, {
      seed,
      len: 24,
      flow: (px, py) => {
        const t = clamp((y - py) / h);
        return atan2(-h, lean * 2.1 * t ** 1.1);
      },
      mess: 0.12,
    });
    line(
      c,
      `M${pts
        .slice(0, 20)
        .map((p) => p.map(R1).join(" "))
        .join("L")}`,
      0.9,
      `${inks.at(-1)}99`,
    );
  }
  // A shape like a pebble, a cloud or a treetop, depending
  const blob = (x, y, rx, ry, n, bump, seed = 5) => {
    const r = rng(seed),
      at = (a, q) => `${R1(x + cos(a) * rx * q)} ${R1(y + sin(a) * ry * q)}`;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 2 * PI,
        q = 1 + sin(i * 2.4 + seed) * 0.05 * (i % n ? 1 : 1);
      if (!i || i === n) d += i ? "" : `M${at(a, 1)}`;
      if (i < n)
        d += `Q${at(a + PI / n, 1 + bump * (0.7 + r() * 0.6))} ${at(a + (2 * PI) / n, i === n - 1 ? 1 : q)}`;
    }
    return `${d}Z`;
  };
  const oval = (x, y, rx, ry = rx) =>
    `M${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}Z`;
  const shade = (c, x, y, rx, ry, alpha = 0.5) => {
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = "#04080f";
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
    c.restore();
  };
  // A thread of smoke that widens as it goes, and wanders
  function smoke(
    c,
    x,
    y,
    s,
    time,
    bend = () => 0,
    tint = "#d9cfb4",
    tall = 90,
  ) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pts.push([
        x + (sin(t * 5.2 - time * 1.1) * 9 * t + bend(t)) * s,
        y - tall * t * s,
      ]);
    }
    const d = new Path2D(limb(pts, 1.4 * s, 6.5 * s)),
      up = clamp((now.pop - 0.7) * 1.5);
    if (!up) return;
    c.save();
    c.lineJoin = "round";
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.globalAlpha = 0.55 * up;
    c.stroke(d);
    c.globalAlpha = 0.85 * up;
    const g = c.createLinearGradient(0, y - tall * s, 0, y);
    g.addColorStop(0, `${tint}00`);
    g.addColorStop(0.5, tint);
    g.addColorStop(1, tint);
    c.fillStyle = g;
    c.fill(d);
    c.globalAlpha = 0.4 * up;
    c.lineWidth = 1;
    c.beginPath();
    pts
      .slice(2, 12)
      .forEach(([px, py], i) => c[i ? "lineTo" : "moveTo"](px + 1.4 * s, py));
    c.stroke();
    c.restore();
  }

  /* ---------- who else is there ---------- */
  // Parts of the 400 square: the top of each head
  const HEADS = {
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
  };
  const LIFT = { moth: 34, jellyfish: 26, koi: 22, serpent: 8 };
  // Where the top of a head is when somebody is put down with K.stand
  const headOf = (creature, x, ground, size, flip) => {
    const [hx, hy] = HEADS[creature.id];
    return [
      x + (((hx - 200) * size) / 400) * (flip ? -1 : 1),
      ground -
        K.stance(creature) * size -
        (LIFT[creature.id] || 0) * (size / 260) +
        ((hy - 200) * size) / 400,
    ];
  };
  // Asleep where it lies; poked, it only grumbles.
  function doze(c, creature, x, y, size, show, flip, turn = 0) {
    const t = K.since(show, "hero"),
      breath = sin(show.time * 1.3) * 0.012,
      foot = K.stance(creature) * size;
    c.save();
    c.translate(x + (t < 0.6 ? sin(t * 34) * 5 * (1 - t / 0.6) : 0), y + foot);
    c.rotate(turn);
    c.scale(flip ? -1 : 1, 1 + breath);
    Creatures.perform(c, creature.id, 0, -foot, size, K.ink(creature), 0, true);
    c.restore();
  }
  function zed(c, show, x, y) {
    c.save();
    c.fillStyle = "#ffe9b8";
    for (let i = 0; i < 3; i++) {
      const t = (show.time * 0.2 + i / 3 + 0.2) % 1;
      c.globalAlpha = sin(t * PI) * 0.9;
      c.font = `400 ${16 + t * 20}px 'Berkshire Swash', serif`;
      c.fillText("z", x + t * 52 + sin(t * 7) * 7, y - t * 90);
    }
    c.restore();
  }
  // The fox: its tail has a mind of its own.
  const fox = (c, x, y, s, show, flip) =>
    risen(c, y, () => sit(c, x, y, s, show, flip));
  function sit(c, x, y, s, show, flip) {
    const hop = K.jump(K.since(show, "fox")) * 0.6;
    shade(c, x, y + 2, 62 * s, 6 * s, 0.5);
    put(
      c,
      x,
      y - hop,
      0,
      s,
      () => {
        put(c, -40, -20, sin(show.time * 1.1) * 0.05, 1, () =>
          sprite(c, `fox tail ${s}`, [-190, -135, 200, 160], (p) => {
            p.translate(40, 20);
            Scene.kit.fox(p, { part: "tail" });
          }),
        );
        c.scale(1, 1 + sin(show.time * 1.6) * 0.008);
        sprite(c, `fox ${s}`, [-130, -250, 210, 256], (p) => {
          for (const part of [
            "scarf0",
            "scarf1",
            "body",
            "head",
            "ear",
            "collar",
          ])
            Scene.kit.fox(p, { part });
        });
      },
      flip,
    );
  }
  const starry = (c, { hero, name }, show, [x, y, size], faint = 0.4) => {
    c.save();
    c.globalAlpha = faint * min(1, show.progress * 1.5);
    if (faint) Creatures.paint(c, hero.id, x, y, size, K.ink(hero), 1);
    c.restore();
    Creatures.constellate(c, name, x, y, size, {
      progress: show.progress,
      note: K.since(show, "star") < 0.7 ? show.pokes.star.i : -1,
      labels: true,
      id: hero.id,
      font: Card.body,
    });
  };
  // Words on things in the pictures
  const letters = (
    c,
    text,
    x,
    y,
    size,
    wide = 999,
    color = "#2b1712",
    face = Card.display,
  ) => {
    c.save();
    c.font = `400 ${size}px ${face}`;
    const w = c.measureText(text).width;
    if (w > wide) c.font = `400 ${(size * wide) / w}px ${face}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.fillText(text, x, y);
    c.restore();
  };

  /* ---------- the snail: a road goes through every picture ---------- */
  // prettier-ignore
  const DUST = ["#3a2a26", "#75563c", "#b58a55", "#e2bd7c", "#fff0c4"];
  // The road is lightest where the cart wheels have been.
  // prettier-ignore
  const road = (c, d, box, o = {}) =>
	hatch(c, d, DUST, {
		box,
		base: 0.42,
		gap: 4,
		len: 30,
		edge: 2.4,
		...o,
	});
  // prettier-ignore
  function milestone(c, x, y, s, text = "602") {
	put(c, x, y, 0.03, s, () => {
		solid(c, "M-26 4C-28 -20 -27 -44 -24 -58C-18 -78 20 -80 25 -57C28 -40 28 -18 27 4Z", SLATE.slice(1), {
			light: [0.6, -0.6, 0.45],
			mess: 0.5,
		});
		line(c, "M-18 -50q8 -20 26 -17M-20 -8l9 5M14 -66l5 10", 1.2, "#22303a88");
		letters(c, text, 1, -34, 25, 44);
		grass(c, -34, 34, () => 6, 0.42, 5, { inks: LEAF, step: 2.4 });
	});
}
  // prettier-ignore
  function bottle(c, x, y, s) {
	put(c, x, y, 0, s, () => {
		solid(c, "M-7 0C-9 -8 -8 -16 -4 -21V-30H4V-21C8 -16 9 -8 7 0Q0 3 -7 0Z", ["#8a9a94", "#d8dcc8", "#fffaf0"], { edge: 1.4 });
		dot(c, "M-5 -29h10v-4h-10z", "#c9472e");
		line(c, "M-4 -4C-5 -9 -5 -13 -3 -17", 1.2, "#ffffff");
	});
}
  // prettier-ignore
  const FLAGS = [RUST, CREAM, PUMPKIN, ["#1b3a44", "#3f7274", "#8fb8a0", "#e6efc4"]];
  // Strings of flags from one stalk to the next
  // prettier-ignore
  function bunting(c, spans, show, key = "") {
	const stir = 1 + 3 * poked(show, "bunting", 2.2);
	for (const [i, [x0, y0, x1, y1, sag, n]] of spans.entries()) {
		const at = (t) => [
			x0 + (x1 - x0) * t,
			y0 + (y1 - y0) * t + sag * 4 * t * (1 - t) + sin(show.time * 0.9 + i) * 2 * sin(t * PI) * stir,
		];
		c.beginPath();
		for (let k = 0; k <= 20; k++) c[k ? "lineTo" : "moveTo"](...at(k / 20));
		c.strokeStyle = INK;
		c.lineWidth = 3.4;
		c.stroke();
		c.strokeStyle = "#e2bd7c";
		c.lineWidth = 1.4;
		c.stroke();
		for (let k = 0; k < n; k++) {
			const t = (k + 0.5) / n,
				[x, y] = at(t),
				[xx, yy] = at(t + 0.01),
				j = (k + i) % 4;
			put(c, x, y, atan2(yy - y, xx - x) + sin(show.time * 1.5 + k * 0.8) * 0.09 * stir, 1, () =>
				sprite(c, `flag${key}${j}`, [-16, -4, 32, 44], (p) =>
					solid(p, "M-13 -1Q0 2 13 -1Q8 16 1 36Q-7 18 -13 -1Z", FLAGS[j], { flow: () => 1.5, light: [0.5, -0.5, 0.6] }),
				),
			);
		}
	}
}
  // prettier-ignore
  const acorn = (c, x, y, s) =>
	put(c, x, y, 0, s, () => {
		shade(c, 2, 1, 24, 5);
		solid(c, "M-5 2L-3 -9H4L6 2Z", WOOD);
		solid(c, "M-24 -29C-23 -10 -10 -5 0 -5C11 -5 23 -10 24 -29Q0 -19 -24 -29Z", ["#2a160f", "#6b4524", "#a87a3c", "#e2bd7c"], { gap: 2.4, len: 6, wide: 1.5, mess: 0.9 });
		solid(c, "M-24 -29C-18 -37 18 -37 24 -29C18 -21 -18 -21 -24 -29Z", ["#1a0d0b", "#3a2115", "#7c5630", "#c99a5a"], { light: [0.2, 0.9, 0.3] });
	});

  // prettier-ignore
  const STARTLED = { bunting: ["Hip hip."], window: ["Are we there?"] };
  // prettier-ignore
  art.snail = {
	1: {
		shape: K.arch,
		layers: [
			(c) => {
				night(c, 62, "#55525f", 0.35);
				wash(c, ["#8a3a2200", "#8a4326", "#e09448"], 90, 300, "screen", 0.6);
				K.moon(c, 156, 196, 50);
			},
			(c) => {
				// All the way back to where it began, some time ago
				const H = [[(x) => 262 + 16 * sin(x / 70 + 0.6), RUST, 3], [(x) => 322 + 20 * sin(x / 84 + 3), SLATE.slice(0, 5), 5], [(x) => 392 + 18 * sin(x / 96 + 0.4), PUMPKIN.slice(0, 4), 7]];
				for (const [f, inks, seed] of H) land(c, f, inks, { top: f(300) - 60, foot: 612, fall: 40, sun: 0.44, seed, gap: 4, len: 20 });
				const S = [[150, 256], [196, 274], [262, 288], [230, 312], [120, 334], [96, 362], [250, 384], [420, 404], [450, 436], [300, 462]],
					pts = [];
				for (let i = 0; i < S.length - 1; i++)
					for (let t = 0; t < 1; t += 0.08) {
						const p = [S[max(0, i - 1)], S[i], S[i + 1], S[min(S.length - 1, i + 2)]];
						pts.push([0, 1].map((k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3)));
					}
				road(c, limb(pts, 2.5, 17), [60, 240, 440, 250], { gap: 3, len: 12, flow: () => 0.1, tone: () => 0.62, edge: 1.8 });
				const r = rng(4);
				for (let i = 0; i < 16; i++) {
					const x = 30 + r() * 550,
						y = 290 + r() * 150;
					if (pts.some((p) => hypot(p[0] - x, (p[1] - y) * 1.6) < 34)) continue;
					shade(c, x + 3, y + 4, 13 * (y / 330), 4, 0.4);
					solid(c, blob(x, y - 7, 11 * (y / 330), 10 * (y / 330), 8, 0.2, i + 2), LEAF.slice(0, 4), { edge: 1.4, gap: 2.2, len: 6 });
				}
				// The starting arch. Nobody has liked to take it down.
				for (const x of [112, 198]) solid(c, `M${x - 4} 268V178H${x + 4}V270Z`, WOOD, { flow: () => 1.57 });
				solid(c, "M98 164L212 158L214 190Q198 186 190 194Q176 184 160 193Q140 186 128 194Q112 188 100 194Z", CREAM, { flow: () => 0, light: [0, -0.2, 0.9] });
				letters(c, "START  602", 156, 176, 20, 98, "#6b2420");
				for (const x of [112, 198]) solid(c, oval(x, 154, 5), BRASS);
				milestone(c, 330, 380, 0.34);
				milestone(c, 494, 420, 0.5);
			},
			(c) => {
				road(c, crest((x) => 474 - 14 * sin(x / 200 + 1), 612), [-40, 455, 680, 157], {
					near: (y) => 0.5 + (y - 450) / 120,
					tone: (x, y) => 0.42 + 0.22 * sin((y - 455) / 15) + 0.26 * spot(330, 540, 220, 1.6)(x, y),
				});
				grass(c, -40, 640, (x) => 475 - 14 * sin(x / 200 + 1), 0.6, 8, { inks: LEAF, step: 2.8 });
				grass(c, -40, 640, () => 598, 1.2, 6, { inks: LEAF, step: 2.2 });
				hush(c, 320, 400, 240, 420);
			},
		],
		sky: (c, cast, show) => K.moonlit(c, show, 156, 196, 50),
		live(c, { hero }, show) {
			const x = 330 + min(24, show.time * 0.24);
			shade(c, x - 4, 556, 150, 10, 0.5);
			K.stand(c, hero, K.at(x, 564, 356), show, "hero", 0.5, { flip: true });
			shutter(c, x, 564, 356, hero, show, true);
		},
		spots: { window: [253, 434, 22], start: [156, 190, 52], hero: [345, 450, 130] },
		says: { start: ["Best of luck."], window: ["Are we there?"] },
	},
	2: {
		shape: K.square,
		layers: [
			(c) => {
				night(c, 5, "#5b5566", 0.35);
				wash(c, ["#c4622a00", "#a8512a", "#e89a4a"], 230, 420, "screen", 0.55);
				K.moon(c, 456, 176, 52);
			},
			(c) => {
				// Grass a long way off is still very tall.
				for (const [x, h, l] of [[30, 330, 60], [92, 240, -64], [150, 300, 70], [214, 200, -70], [252, 330, 40], [330, 240, 74], [386, 180, -60], [414, 290, 30], [490, 160, -60], [540, 250, -80], [590, 320, -40]])
					blade(c, x, 420, h, l, 6 + h / 46, ["#141a20", "#2e302c", "#5a4a30", "#a06a34", "#e8a95a"], x);
				land(c, (x) => 398 + 8 * sin(x / 60), RUST, { top: 385, foot: 470, fall: 16, sun: 0.5 });
			},
			(c) => {
				road(c, "M-40 452C200 440 420 412 520 399L534 399C560 414 600 440 640 470V612H-40Z", [-40, 396, 680, 216], {
					near: (y) => 0.3 + (y - 396) / 130,
					flow: (x, y) => atan2(y - 394, x - 530) + (x < 530 ? PI : 0),
					tone: (x, y) => {
						const lane = (x - 530) / (y - 392);
						return 0.5 + 0.26 * sin(lane * 2.2) + 0.22 * spot(400, 470, 220)(x, y) - 0.26 * clamp((y - 520) / 90);
					},
				});
				grass(c, -40, 470, (x) => 452 - (x + 40) ** 2 / 5200, 0.7, 4, { inks: LEAF, step: 2 });
				for (const [x, y, s] of [[34, 452, 1.05], [84, 448, 0.92], [128, 444, 0.8]]) acorn(c, x, y, s);
				for (const [x, y, s] of [[474, 420, 0.4], [492, 416, 0.34], [506, 412, 0.28]]) acorn(c, x, y, s);
				// One pebble, enormous
				shade(c, 520, 556, 74, 12);
				solid(c, "M446 552C440 516 470 484 512 484C556 482 590 512 588 550C560 564 476 566 446 552Z", SLATE.slice(1), { light: [0.1, -0.85, 0.4], mess: 0.5 });
				line(c, "M480 512q14 -14 34 -12M540 520l12 10l-3 14M470 540q20 6 34 2", 1.3, "#1c2630");
				// The finishing rope, coiled up, in case
				put(c, 104, 556, 0, 1, () => {
					shade(c, 0, 8, 46, 9);
					for (let i = 0; i < 4; i++) {
						solid(c, `M${-38 + i * 5} ${2 - i * 8}A${38 - i * 5} ${11 - i} 0 1 0 ${38 - i * 5} ${2 - i * 8}A${38 - i * 5} ${11 - i} 0 1 0 ${-38 + i * 5} ${2 - i * 8}Z`, i % 2 ? RUST : CREAM, { flow: (x) => 0.9 + x * 0.004, gap: 2.4 });
					}
					line(c, "M-14 -23q12 4 28 0", 2.4);
					line(c, "M30 0C52 6 60 -8 74 2", 6);
					line(c, "M30 0C52 6 60 -8 74 2", 3, "#f1dcae");
				});
				hush(c, 320, 330, 240, 430);
			},
		],
		sky(c, cast, show) {
			K.moonlit(c, show, 456, 176, 52);
		},
		far(c, cast, show) {
			bunting(c, [[70, 96, 262, 92, 34, 6], [262, 92, 404, 106, 24, 4], [404, 106, 560, 70, 34, 5]], show);
		},
		live(c, { hero }, show) {
			const x = 262 + min(28, show.time * 0.24);
			shade(c, x - 6, 484, 140, 9, 0.5);
			K.stand(c, hero, K.at(x, 492, 330), show, "hero", 0.4, { flip: true });
			shutter(c, x, 492, 330, hero, show, true);
			near(c, show, "s2", (p) => {
				for (const [bx, h, l, w] of [[-14, 560, 96, 20], [22, 420, -46, 14], [46, 260, 60, 10], [604, 580, -110, 22], [578, 380, 40, 13], [630, 440, -90, 16]])
					blade(p, bx, 612, h, l, w, ["#070c10", "#141d1c", "#26352a", "#4d5a34", "#a89a54"], bx + 50);
			});
		},
		spots: {
			window: [234, 372, 22],
			hero: [280, 390, 130],
			bunting: [300, 110, 90],
			moon: [456, 176, 54],
		},
		says: STARTLED,
	},
};
  // The upstairs window in the shell: it opens, somebody looks, it shuts.
  // prettier-ignore
  function shutter(c, x, ground, size, hero, show, flip, dark = 0) {
	const k = size / 400,
		t = K.since(show, "window"),
		open = t < 2 ? min(1, t * 5, (2 - t) * 5) : 0,
		wx = x + (flip ? -86 : 86) * k,
		wy = ground - K.stance(hero) * size - 26 * k;
	if (dark) {
		c.save();
		c.globalAlpha = dark * 0.9;
		c.fillStyle = "#1c2230";
		c.beginPath();
		c.arc(wx, wy, 13 * k, 0, 7);
		c.fill();
		c.restore();
	}
	if (open <= 0) return;
	c.save();
	c.translate(wx, wy);
	c.scale(k, k);
	K.glow(c, 0, 0, 60, open * 0.8);
	c.beginPath();
	c.arc(0, 0, 14, 0, 7);
	c.fillStyle = "#ffe08a";
	c.fill();
	c.lineWidth = 3;
	c.strokeStyle = INK;
	c.stroke();
	c.clip();
	// A nightcap, and two eyes under it
	c.translate(0, 16 - open * 14);
	dot(c, "M-8 14C-10 2 -6 -4 0 -4C6 -4 10 2 8 14Z", "#e9b362");
	dot(c, "M-9 -1Q0 -6 9 -1Q10 -12 15 -8Q8 -16 0 -13Q-8 -10 -9 -1Z", "#c9472e");
	dot(c, "M-5 4a2 2.400 0 1 0 4 0a2 2.400 0 1 0 -4 0M1 4a2 2.400 0 1 0 4 0a2 2.400 0 1 0 -4 0", INK);
	c.restore();
}
  // Somebody looks the other way, by turning round as paper does.
  let paper = null;
  // work is drawn upright on a sheet of its own, 600 a side with x = 0 in the middle; then that is laid down.
  // prettier-ignore
  function flat(c, work, lay) {
	const m = c.getTransform(),
		k = hypot(m.a, m.b),
		n = Math.ceil(600 * k);
	paper ??= K.sheet(n, n);
	if (paper.width !== n) paper.width = paper.height = n;
	const p = paper.getContext("2d");
	p.setTransform(1, 0, 0, 1, 0, 0);
	p.clearRect(0, 0, n, n);
	p.setTransform(k, 0, 0, k, n / 2, 0);
	work(p);
	c.save();
	lay();
	c.drawImage(paper, -300, 0, 600, 600);
	c.restore();
}
  // prettier-ignore
  function facing(c, x, q, work) {
	if (abs(q) > 0.999) return put(c, x, 0, 0, 1, () => work(c), q < 0);
	flat(c, work, () => {
		c.translate(x, 0);
		c.scale(abs(q) < 0.06 ? 0.06 : q, 1);
	});
}
  // Fields and hedges a long way off, one behind another
  // prettier-ignore
  function plain(c, y, seed) {
	land(c, (x) => y - 12 - 9 * sin(x / 88 + seed) - 5 * sin(x / 31), SLATE.slice(0, 5), { top: y - 34, foot: y + 60, fall: 22, sun: 0.3, gap: 3, len: 14 });
	const r = rng(seed);
	for (let i = 0; i < 9; i++) {
		const x = 20 + i * 70 + r() * 40;
		if (i % 3) solid(c, blob(x, y - 6, 12 + r() * 12, 7 + r() * 4, 7, 0.2, i + 2), ["#0d1319", "#1d272c", "#3b4640", "#6b6a4c"], { edge: 1.2, gap: 2, len: 6 });
		else
			solid(c, `M${x - 5} ${y}C${x - 9} ${y - 20} ${x - 3} ${y - 44} ${x} ${y - 52}C${x + 4} ${y - 42} ${x + 9} ${y - 18} ${x + 5} ${y}Z`, ["#0d1319", "#1d272c", "#3b4640", "#7a714c"], { edge: 1.2, gap: 2, flow: () => 1.5 });
	}
	land(c, (x) => y + 4 * sin(x / 70 + seed * 2), RUST, { top: y - 8, foot: 612, fall: 34, sun: 0.52, gap: 3.6, len: 20 });
}
  // prettier-ignore
  const dusk = (c, seed) => {
	night(c, seed, "#5e5a63", 0.3);
	wash(c, ["#8a3a2200", "#8a4326", "#d98a42", "#f0b868"], 150, 440, "screen", 0.72);
	// Long, low bars of cloud with nothing behind them
	const r = rng(seed),
		b = new Bins(),
		ink = ramp(["#3a2c38", "#6b3f3a", "#b0633c", "#eda95c"]);
	for (let i = 0; i < 190; i++) {
		const y = 215 + r() ** 0.8 * 190,
			x = r() * 700 - 60 - (r() > 0.5 ? 20 : 0);
		if (sin(y / 11) + sin(x / 90 + y / 40) < 0.1) continue;
		cut(b.get(ink(Math.round(((y - 200) / 220) * 8) / 8)), x, y, 0.01, 40 + r() * 90, 0.9 + r() * 1.2, 2);
	}
	b.flush(c);
};
  // Left, right, and back again
  // prettier-ignore
  const looking = (show, off = 0) => {
	if (show.still) return 1;
	let q = 1;
	const t = (show.pop - off) % 13;
	for (const [at, to] of [[1.7, -1], [3.1, 1]]) q += (to - q) * ease((t - at) / 0.55);
	return q;
};
  // prettier-ignore
  Object.assign(art.snail, {
	3: {
		shape: K.square,
		layers: [
			(c) => dusk(c, 14),
			(c) => plain(c, 424, 3),
			(c) => {
				road(c, crest((x) => 462 + 3 * sin(x / 90), 556), [-40, 455, 680, 105], {
					near: (y) => 0.6 + (y - 455) / 140,
					tone: (x, y) => 0.42 + 0.24 * sin((y - 455) / 13) + 0.26 * spot(300, 505, 260, 3)(x, y),
				});
				milestone(c, 330, 474, 0.9);
				grass(c, -40, 640, (x) => 462 + 3 * sin(x / 90), 0.5, 8, { inks: LEAF, step: 3.4 });
				land(c, (x) => 552 + 5 * sin(x / 60), LEAF, { top: 540, fall: 26, sun: 0.4 });
				grass(c, -40, 640, (x) => 554 + 5 * sin(x / 60), 1, 6, { inks: LEAF, step: 2.2 });
				hush(c, 300, 370, 260, 450);
			},
		],
		sky: (c, cast, show) => K.meteor(c, show),
		live(c, { hero, pal }, show) {
			const x = 196 + min(10, show.time * 0.12);
			// Speed, or at any rate the lines for it
			c.save();
			for (let i = 0; i < 5; i++) {
				const y = 330 + i * 25,
					q = show.time ? (show.time * 0.5 + i * 0.37) % 1 : 0.35;
				c.globalAlpha = 0.9 * sin(PI * (0.15 + q * 0.75)) * from(show, 1, 1.7);
				const p = new Path2D();
				cut(p, 108 - q * 16 - (i % 2) * 12 - (i > 2 ? 14 : 0), y, PI, 52 + (i % 3) * 14, 2.6, 0);
				c.strokeStyle = INK;
				c.lineWidth = 2.4;
				c.stroke(p);
				c.fillStyle = "#fff0c4";
				c.fill(p);
			}
			c.restore();
			put(c, x, 512, 0.06, 1, () => {
				c.translate(-x, -512);
				shade(c, x, 504, 116, 8, 0.5);
				K.stand(c, hero, K.at(x, 512, 264), show, "hero", 0.4, { flip: true });
				risen(c, 500, () => sprite(c, "bottle", [40, 440, 40, 60], (p) => bottle(p, 66, 496, 0.8)));
				shutter(c, x, 512, 264, hero, show, true);
			});
			facing(c, 444, looking(show), (p) => K.stand(p, pal, K.at(0, 496, 240), show, "pal", 0.7));
			const lit = poked(show, "stone", 1.6);
			if (lit) K.glow(c, 330, 440, 70, lit * 0.8);
		},
		spots: { window: [130, 412, 20], stone: [324, 442, 32], hero: [196, 420, 118], pal: [444, 400, 112] },
		says: { stone: ["Since 602."], window: ["Are we there?"] },
	},
	4: {
		shape: K.arch,
		layers: [
			(c) => {
				// The country from above, a field at a time
				const F = [
					["M-40 0H330L270 210L-40 280Z", RUST, 0.5],
					["M330 -10H640V210L420 250L270 210Z", ["#1c211f", "#4c4a30", "#8f7a3e", "#d3b565"], -0.5],
					["M-40 280L270 210L230 420L-40 452Z", ["#241c1a", "#5e4a30", "#a8803e", "#e6bf74"], 1.2],
					["M270 210L420 250L640 210V440L420 470L230 420Z", RUST, 2.6],
					["M-40 452L230 420L330 612H-40Z", ["#1c211f", "#4c4a30", "#8f7a3e", "#d3b565"], 0.2],
					["M230 420L420 470L640 440V612H330Z", PUMPKIN.slice(0, 4), 1],
				];
				for (const [i, [d, inks, a]] of F.entries()) {
					const lane = (x, y) => -x * sin(a) + y * cos(a);
					hatch(c, d, inks, { flow: () => a, gap: 4.4, len: 26, base: 0.14, edge: 3, seed: i + 3, tone: (x, y) => 0.24 + 0.2 * sin(lane(x, y) / 4.6) + 0.24 * spot(330, 330, 270)(x, y) });
				}
				// Hedges
				const r = rng(8);
				for (const h of [[-40, 280, 270, 210], [270, 210, 420, 250], [420, 250, 640, 210], [270, 210, 230, 420], [-40, 452, 230, 420], [230, 420, 420, 470], [420, 470, 640, 440], [230, 420, 330, 612], [330, 0, 270, 210]])
					for (let t = 0.02; t < 1; t += 15 / hypot(h[2] - h[0], h[3] - h[1])) {
						const x = h[0] + (h[2] - h[0]) * t + r() * 4,
							y = h[1] + (h[3] - h[1]) * t + r() * 4;
						shade(c, x + 6, y + 6, 9, 7, 0.35);
						solid(c, blob(x, y, 8 + r() * 4, 7 + r() * 3, 6, 0.24, x + 3), LEAF.slice(0, 4), { edge: 1.3, gap: 2.2, len: 6 });
					}
				const pts = [];
				const S = [[400, 640], [492, 520], [440, 420], [300, 366], [150, 300], [140, 216], [250, 168], [400, 140], [396, 40], [330, -30]];
				for (let i = 0; i < S.length - 1; i++)
					for (let t = 0; t < 1; t += 0.07) {
						const p = [S[max(0, i - 1)], S[i], S[i + 1], S[min(S.length - 1, i + 2)]];
						pts.push([0, 1].map((k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3)));
					}
				const close = (x, y) => {
					let best = 0,
						m = 1e9;
					pts.forEach((p, i) => {
						const e = (p[0] - x) ** 2 + (p[1] - y) ** 2;
						if (e < m) [m, best] = [e, i];
					});
					const a = pts[max(0, best - 1)],
						b = pts[min(pts.length - 1, best + 1)];
					return [Math.sqrt(m), atan2(b[1] - a[1], b[0] - a[0])];
				};
				c.save();
				c.translate(4, 6);
				dot(c, limb(pts, 40, 22), "#0b0f1488");
				c.restore();
				road(c, limb(pts, 38, 20), [60, -20, 480, 640], { gap: 4.4, len: 22, flow: (x, y) => close(x, y)[1], tone: (x, y) => 0.44 + 0.22 * cos(close(x, y)[0] / 3.8) + 0.2 * spot(320, 350, 220)(x, y) });
				hush(c, 320, 330, 200, 400, "#0c1022");
			},
			(c) => {
				// All of this evening's progress
				c.save();
				c.lineCap = "round";
				for (const [w, col] of [[15, "#0b1119"], [11, "#7f97a3"], [6, "#e4efe6"], [2, "#ffffff"]]) {
					c.strokeStyle = col;
					c.lineWidth = w;
					c.beginPath();
					c.moveTo(434, 414);
					c.bezierCurveTo(414, 396, 376, 390, 340, 380);
					c.stroke();
				}
				c.restore();
				dot(c, "M462 352L330 318L334 330L454 368Z", "#0b0f1477");
				milestone(c, 462, 366, 0.72);
				// A picnic, for one
				shade(c, 196, 516, 112, 34, 0.45);
				solid(c, "M92 508L196 470L306 506L206 556Z", CREAM, { flow: () => 0.4, light: [0.2, -0.3, 0.9] });
				c.save();
				c.clip(new Path2D("M92 508L196 470L306 506L206 556Z"));
				c.globalAlpha = 0.75;
				for (let i = -8; i < 12; i++) {
					line(c, `M${80 + i * 26} 556l150 -62`, 5, "#b0452a");
					line(c, `M${60 + i * 26} 456l120 104`, 5, "#b0452a");
				}
				c.restore();
				line(c, "M92 508L196 470L306 506L206 556Z", 2);
				for (const [x, y, q] of [[286, 502, 4], [274, 514, 3], [262, 508, 3.4], [268, 522, 2]]) solid(c, blob(x, y, q, q * 0.8, 5, 0.3, x), CREAM, { edge: 1.1 });
				// The map-maker's compass
				put(c, 78, 540, -0.1, 0.85, () => {
					for (let i = 0; i < 8; i++) put(c, 0, 0, (i * PI) / 4, i % 2 ? 0.55 : 1, () => {
						dot(c, "M0 -34L5 -6L0 0Z", "#f1dcae");
						dot(c, "M0 -34L-5 -6L0 0Z", "#b0452a");
						line(c, "M0 -34L5 -6L0 0L-5 -6Z", 1.2);
					});
				});
			},
			(c) => {
				const tree = (x, y, r, seed) => {
					shade(c, x - 26, y + 26, r * 1.12, r, 0.45);
					const q = rng(seed);
					solid(c, blob(x, y, r, r * 0.94, 13, 0.17, seed), LEAF, { gap: 3.6, len: 13, mess: 0.7, edge: 2.2 });
					for (let ring = 0; ring < 2; ring++)
						for (let i = 0; i < 7 - ring * 3; i++) {
							const a = (i / (7 - ring * 3)) * 6.28 + q() + ring,
								d = r * (0.6 - ring * 0.36);
							solid(c, blob(x + cos(a) * d + ring * 4, y + sin(a) * d - ring * 5, r * 0.33, r * 0.3, 8, 0.2, seed + i), LEAF, { gap: 2.6, len: 9, mess: 0.8, edge: 1.3 });
						}
					const b = new Bins();
					for (let i = 0; i < 14; i++) cut(b.get(i % 3 ? "#dd7a3a" : "#f8bf78"), x + (q() - 0.5) * r * 1.3, y + (q() - 0.5) * r * 1.2, q() * 6, 9, 2.6, 2);
					b.flush(c);
				};
				// Somebody's ears, behind the first tree
				put(c, 262, 96, 0.35, 0.5, () => {
					c.translate(10, 176);
					Scene.kit.fox(c, { part: "ear", tilt: -0.1 });
					c.translate(26, 5);
					Scene.kit.fox(c, { part: "ear", tilt: 0.12 });
				});
				tree(236, 122, 52, 5);
				tree(512, 268, 50, 9);
			},
		],
		far(c, cast, show) {
			const lit = poked(show, "trail", 2);
			for (let i = 0; i < 6; i++) {
				const t = i / 5,
					q = max(lit * abs(sin(show.time * 9 + i * 1.7)), max(0, sin(show.time * 1.4 + i * 2.1)) * 0.6, show.still ? 0.5 * (i % 2) : 0);
				if (q > 0.05) dot(c, Creatures.spark(432 - 90 * t, 412 - 30 * t - 4 * sin(i * 3), 12 * q), "#ffffff");
			}
		},
		live(c, { hero, pal }, show) {
			// The friend has already been there and back.
			const P = [[250, 458], [286, 416], [268, 376], [214, 340], [176, 306], [170, 262], [196, 232], [160, 250], [130, 296], [150, 340], [196, 372], [226, 412], [216, 448]],
				N = 34,
				go = show.still ? N : ((max(0, show.pop - 1.2) * 5) % (N + 26));
			for (let i = 0; i < N; i++) {
				const f = (i / N) * (P.length - 1),
					j = f | 0,
					u = f - j,
					a = P[j],
					b = P[min(P.length - 1, j + 1)],
					an = atan2(b[1] - a[1], b[0] - a[0]),
					side = i % 2 ? 4 : -4,
					al = clamp(go - i) * clamp((N + 24 - go) / 8);
				if (al <= 0) continue;
				c.globalAlpha = al;
				c.beginPath();
				c.ellipse(a[0] + (b[0] - a[0]) * u - sin(an) * side, a[1] + (b[1] - a[1]) * u + cos(an) * side, 4.6, 2.8, an, 0, 7);
				c.fillStyle = "#2a1410";
				c.fill();
				c.strokeStyle = "#ffe6a8";
				c.lineWidth = 0.9;
				c.stroke();
			}
			c.globalAlpha = 1;
			K.stand(c, pal, K.at(196, 524, 172), show, "pal", 0.7, { flip: true });
			shade(c, 314, 396, 58, 6, 0.4);
			K.stand(c, hero, K.at(314 - min(8, show.time * 0.1), 402, 142), show, "hero", 0.4);
			for (const [what, x, y] of [["tree", 236, 122], ["later", 512, 268]]) {
				const q = poked(show, what, 1.6);
				if (!q) continue;
				for (let i = 0; i < 9; i++) {
					const t = 1 - q,
						p = new Path2D();
					cut(p, x + (i - 4) * 13 + sin(t * 9 + i) * 8, y - 20 + t * 120 + (i % 3) * 14, i + t * 4, 13, 3.4, 3);
					c.globalAlpha = q;
					c.fillStyle = i % 2 ? "#dd7a3a" : "#d3c878";
					c.fill(p);
				}
				c.globalAlpha = 1;
			}
		},
		spots: { hero: [314, 352, 58], pal: [196, 458, 78], trail: [392, 404, 34], tree: [236, 122, 54], later: [512, 268, 52] },
		says: { trail: ["A personal best."], tree: ["A tree."], later: ["You again."] },
	},
	5: {
		shape: K.square,
		stars: [394, 186, 308],
		layers: [
			(c) => {
				night(c, 40, "#55525f", 0.45);
				wash(c, ["#8a3a2200", "#8a4326", "#c97a3a"], 330, 450, "screen", 0.6);
			},
			(c) => {
				plain(c, 436, 5);
				road(c, crest((x) => 486 - 7 * sin(x / 130), 574), [-40, 476, 680, 104], {
					near: (y) => 0.5 + (y - 470) / 150,
					tone: (x, y) => 0.36 + 0.2 * sin((y - 470) / 11) + 0.36 * spot(300, 525, 190, 2.4)(x, y),
				});
				grass(c, -40, 640, (x) => 487 - 7 * sin(x / 130), 0.5, 8, { inks: LEAF, step: 3 });
				land(c, (x) => 570 + 4 * sin(x / 60), LEAF, { top: 560, fall: 26, sun: 0.36 });
				grass(c, -40, 640, (x) => 572 + 4 * sin(x / 60), 0.9, 6, { inks: LEAF, step: 2.4 });
			},
			(c) => {
				// The finish: two posts and a ribbon
				for (const [x, y, h] of [[396, 566, 96], [434, 494, 66]]) {
					solid(c, `M${x - 5} ${y}V${y - h}H${x + 5}V${y}Z`, WOOD, { flow: () => 1.57 });
					solid(c, oval(x, y - h - 5, 7), BRASS);
				}
				// The score
				for (const x of [40, 142]) solid(c, `M${x - 6} 566L${x - 5} 268H${x + 5}L${x + 6} 566Z`, WOOD, { flow: () => 1.57 });
				solid(c, "M22 262L160 258L164 372L20 376Z", ["#1a0f0d", "#3a2016", "#6b4224", "#a8743c"], { flow: () => 0.02, light: [0.3, -0.5, 0.7], edge: 3 });
				solid(c, "M14 262L92 232L170 258L168 270L92 246L16 274Z", RUST, { flow: (x) => (x < 92 ? -0.36 : 0.34) });
				line(c, "M54 350H148", 2, "#e2bd7c");
				line(c, "M54 312H148", 1, "#e2bd7c66");
				letters(c, "1", 37, 296, 27, 99, "#ffe6a8");
				letters(c, "2", 38, 342, 27, 99, "#ffe6a8");
				dot(c, "M99 326a3 3 0 1 1-.1 0Z", "#f4c566");
				line(c, "M99 330q5 7 -1 9", 2, "#f4c566");
				hush(c, 330, 300, 280, 470);
			},
		],
		sky(c, cast, show) {
			const q = 0.24 * min(1, show.progress * 1.5);
			K.glow(c, 420, 176, 120, q);
			starry(c, cast, show, this.stars);
			K.signature(c, cast.name, 142, 134, 202, show.progress);
			K.meteor(c, show);
		},
		far(c) {
			c.save();
			c.lineCap = "round";
			for (const [w, col] of [[9, INK], [5.6, "#f1dcae"], [1.4, "#c9472e"]]) {
				c.beginPath();
				c.moveTo(396, 484);
				c.quadraticCurveTo(418, 468, 434, 438);
				c.strokeStyle = col;
				c.lineWidth = w;
				c.stroke();
			}
			c.restore();
		},
		live(c, { hero, pal, name }, show) {
			letters(c, name, 101, 297, 24, 96, "#fff0c4");
			const t = K.since(show, "score"),
				turn = t < 3 ? ease(t * 2.4) * ease((3 - t) * 2.4) : 0;
			if (turn > 0.02)
				put(c, 99, 332, sin(t * 7) * 0.08 * (1 - clamp(t / 2)), 1, () => {
					c.scale(1, turn);
					sprite(c, "nil", [-46, 0, 92, 40], (p) => {
						solid(p, "M-42 4H42V36H-42Z", CREAM, { flow: () => 0, light: [0, -0.4, 0.9] });
						letters(p, "One – nil", 0, 21, 21, 76);
					});
				});
			K.stand(c, pal, K.at(208, 520, 128), show, "pal", 0.7, { flip: true });
			const x = 318 + min(26, show.time * 0.2);
			shade(c, x, 550, 44, 5);
			K.stand(c, hero, K.at(x, 555, 112), show, "hero", 0.5, { flip: true });
			// Whoever lives upstairs can read, too.
			dot(c, oval(x - 24, 509, 3.4), "#ffe08a");
			dot(c, "M" + R1(x - 26.6) + " 511q2.6 -6 5.2 0z", INK);
			fox(c, 508, 558, 0.6, show, true);
		},
		spots: { score: [92, 306, 62], hero: [322, 520, 46], pal: [208, 470, 56], fox: [505, 490, 78] },
		says: { score: ["One nil."] },
	},
	6: {
		shape: K.round,
		layers: [
			(c) => {
				night(c, 71, "#4a4c5c", 0.6);
				wash(c, ["#3a2c3000", "#5a3a34"], 300, 420, "screen", 0.4);
				K.moon(c, 404, 128, 46);
			},
			(c) => {
				plain(c, 398, 8);
				road(c, "M-40 440C120 420 300 404 640 424V612H-40Z", [-40, 404, 680, 208], {
					near: (y) => 0.5 + (y - 400) / 150,
					flow: (x, y) => -0.06 + (y - 400) / 2600,
					tone: (x, y) => 0.22 + 0.16 * sin((y - 400) / 14) + 0.34 * spot(330, 480, 170, 1.7)(x, y),
				});
				// Eleven inches of silver
				c.save();
				c.lineCap = "round";
				for (const [w, col] of [[16, INK], [12, "#6d8794"], [5, "#dbe8e2"]]) {
					c.strokeStyle = col;
					c.lineWidth = w;
					c.beginPath();
					c.moveTo(72, 505);
					c.quadraticCurveTo(140, 494, 210, 496);
					c.stroke();
				}
				c.restore();
				c.save();
				c.globalCompositeOperation = "source-atop";
				c.globalAlpha = 0.34;
				c.fillStyle = "#0c1230";
				c.fillRect(-40, 0, 680, 600);
				c.restore();
				K.glow(c, 236, 420, 150, 0.22);
				grass(c, 20, 580, (x) => 566 - ((x - 300) / 60) ** 2, 1.1, 6, { inks: LEAF, step: 2.2 });
				hush(c, 310, 370, 190, 360, "#070a18");
			},
		],
		sky: (c, cast, show) => K.moonlit(c, show, 404, 128, 46),
		far(c, cast, show) {
			// The very edge of the morning. Nobody has seen it.
			const q = poked(show, "pink", 1.6);
			c.save();
			const g = c.createLinearGradient(30, 0, 150, 0);
			g.addColorStop(0, "#ff9db0");
			g.addColorStop(1, "#ff9db000");
			c.strokeStyle = g;
			c.lineWidth = 2 + q * 3;
			c.beginPath();
			c.moveTo(24, 378);
			c.quadraticCurveTo(80, 372, 150, 383);
			c.stroke();
			c.restore();
		},
		live(c, { hero, pal }, show) {
			K.stand(c, pal, K.at(128, 482, 138), show, "pal", 0.4);
			shade(c, 322, 494, 132, 10, 0.55);
			doze(c, hero, 322, 408, 306, show, true);
			put(c, 236, 402, 0, 1, () => {
				const out = from(show, 3, 4.4);
				c.translate(-236, -402);
				shutter(c, 322, 408 + K.stance(hero) * 306, 306, hero, show, true, out);
			});
			sprite(c, "bottle6", [180, 440, 50, 66], (p) => bottle(p, 203, 498, 0.95));
			zed(c, show, 452, 296);
		},
		spots: { pink: [70, 376, 30], moon: [404, 128, 48], window: [256, 388, 20], hero: [320, 410, 116], pal: [128, 440, 58] },
		says: { pink: ["Not yet."], window: ["Lights out."] },
	},
});

  /* ---------- the cat: rooftops, and a chart of the heavens with a hole in it ---------- */
  // prettier-ignore
  const BRICK = ["#2a1018", "#5e2430", "#a04434", "#d87a4e", "#f6c08a"],
	TILE = ["#160f1f", "#31213f", "#573b5c", "#8f6878", "#dcb79c"],
	PLASTER = ["#241a30", "#4d3c58", "#80677c", "#b99a92", "#ecd3ac"],
	ROBE = ["#161233", "#322a66", "#5b4d9c", "#9a8bcb", "#dccff0"],
	CHART = "#efe8ff",
	VOID = "#07060f";
  // The cat's own outline
  // prettier-ignore
  const TAIL = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24,
      u = 1 - t;
    TAIL.push(
      [0, 1].map(
        (k) =>
          u ** 3 * [236, 330][k] +
          3 * u * u * t * [330, 366][k] +
          3 * u * t * t * [392, 286][k] +
          t ** 3 * [336, 232][k],
      ),
    );
  }
  // prettier-ignore
  const CAT = [
	limb(TAIL, 14, 12) + oval(336, 233, 12),
	"M200 174C230 176 248 206 258 250C272 296 276 334 262 350C246 358 220 357 200 357C180 357 154 358 138 350C124 334 128 296 142 250C152 206 170 176 200 174Z",
	"M200 80C220 80 234 82 245 88C252 66 266 44 279 33C289 58 294 84 290 110C306 146 288 178 256 188C238 194 218 195 200 195C182 195 162 194 144 188C112 178 94 146 110 110C106 84 111 58 121 33C134 44 148 66 155 88C166 82 180 80 200 80Z",
];
  // Where a cat has been left out. dots is how much of the pencil line there is.
  // prettier-ignore
  function gap(c, x, y, sx, sy, dots = 1, fill = VOID) {
	c.save();
	c.translate(x, y);
	c.scale(sx / 400, sy / 400);
	c.translate(-200, -200);
	c.lineJoin = c.lineCap = "round";
	const parts = CAT.map((d) => new Path2D(d)),
		k = 400 / abs(sx);
	if (dots > 0) {
		c.save();
		if (dots < 1) {
			c.beginPath();
			c.moveTo(200, 200);
			c.arc(200, 200, 400, -PI / 2, -PI / 2 + dots * 2 * PI);
			c.clip();
		}
		c.lineWidth = 26 * k;
		c.strokeStyle = fill;
		for (const p of parts) c.stroke(p);
		c.lineWidth = 20 * k;
		c.strokeStyle = CHART;
		c.setLineDash([0.01, 13 * k]);
		c.lineWidth = 17 * k;
		// Dots, and then everything inside them is rubbed out.
		for (const p of parts) c.stroke(p);
		c.setLineDash([]);
		c.restore();
	}
	c.fillStyle = c.strokeStyle = fill;
	c.lineWidth = 13 * k;
	for (const p of parts) {
		c.stroke(p);
		c.fill(p);
	}
	c.restore();
}
  // Arcs, degrees and roses, drawn on the night
  // prettier-ignore
  function chart(c, x, y, r, seed, ink = CHART, alpha = 0.85) {
	const q = rng(seed),
		ring = (a, w, dash) => {
			c.setLineDash(dash || []);
			c.lineWidth = w;
			c.beginPath();
			c.arc(x, y, r * a, 0, 7);
			c.stroke();
			c.setLineDash([]);
		};
	c.save();
	c.globalAlpha = alpha;
	c.strokeStyle = c.fillStyle = ink;
	ring(1, 2);
	ring(0.965, 0.8);
	ring(0.9, 1);
	ring(0.66, 0.9, [5, 4]);
	ring(0.4, 1);
	ring(1.24, 0.7, [2, 6]);
	for (let i = 0; i < 180; i++) {
		const a = (i / 180) * 2 * PI,
			f = i % 5 ? 0.94 : i % 15 ? 0.92 : 0.9;
		line(c, `M${x + cos(a) * r * f} ${y + sin(a) * r * f}L${x + cos(a) * r * 0.965} ${y + sin(a) * r * 0.965}`, i % 5 ? 0.6 : 1.1, ink);
		if (i % 15) continue;
		line(c, `M${x + cos(a) * r * 0.2} ${y + sin(a) * r * 0.2}L${x + cos(a) * r * 0.9} ${y + sin(a) * r * 0.9}`, 0.55, ink);
		put(c, x + cos(a) * r * 1.06, y + sin(a) * r * 1.06, a + PI / 2, 1, () => letters(c, `${i * 2}`, 0, 0, max(8, r * 0.062), 99, ink, Card.body));
	}
	// The path of the planets, a little askew
	c.lineWidth = 1.4;
	for (const w of [0.86, 0.8]) {
		c.beginPath();
		c.ellipse(x, y, r * w, r * w * 0.46, -0.45, 0, 7);
		c.stroke();
	}
	for (let i = 0; i < 9; i++) {
		let a = q() * 6.28,
			d = r * (0.3 + q() * 0.52),
			px = x + cos(a) * d,
			py = y + sin(a) * d;
		for (let j = 0; j < 4; j++) {
			dot(c, Creatures.spark(px, py, (j ? 4.4 : 7) * (r / 150) ** 0.5), "#fff6da");
			const b = q() * 6.28,
				nx = px + cos(b) * r * 0.17,
				ny = py + sin(b) * r * 0.17;
			if (j < 3 && hypot(nx - x, ny - y) < r * 0.88) {
				line(c, `M${px} ${py}L${nx} ${ny}`, 0.9, ink);
				[px, py] = [nx, ny];
			} else break;
		}
	}
	c.restore();
}
  // prettier-ignore
  const rose = (c, x, y, s) =>
	put(c, x, y, 0.12, s, () => {
		for (const [n, r, w] of [[8, 15, 2.4], [4, 24, 4]])
			for (let i = 0; i < n; i++)
				put(c, 0, 0, ((i + (n === 8 ? 0.5 : 0)) * 2 * PI) / n, 1, () => {
					dot(c, `M0 ${-r}L${w} -3L0 0Z`, CHART);
					line(c, `M0 ${-r}L${w} -3L0 0L${-w} -3Z`, 0.8, CHART);
				});
		line(c, oval(0, 0, 18) + oval(0, 0, 28), 0.8, CHART);
	});
  // Tiles, a row over a row. The path is in the picture; a is the way the ridge runs.
  // prettier-ignore
  function tiles(c, d, a, o = {}) {
	const path = new Path2D(d),
		[bx, by, bw, bh] = room(d),
		w = o.w || 24,
		h = o.h || 17,
		ink = ramp(o.inks || TILE),
		r = rng(o.seed || 4),
		R = hypot(bw, bh) / 2 + w,
		mx = bx + bw / 2,
		my = by + bh / 2;
	c.save();
	c.fillStyle = ink(0.05);
	c.fill(path);
	c.save();
	c.clip(path);
	c.translate(mx, my);
	c.rotate(a);
	for (let y = R, j = 0; y > -R; y -= h, j++) {
		const b = new Bins(),
			g = new Bins(),
			all = new Path2D();
		for (let x = -R + (j % 2) * w * 0.5; x < R; x += w) {
			const px = mx + x * cos(a) - y * sin(a),
				py = my + x * sin(a) + y * cos(a);
			if (px < bx - w || px > bx + bw + w || py < by - w || py > by + bh + w) continue;
			const t = clamp((o.tone ? o.tone(px, py) : 0.3) + (r() - 0.5) * 0.2),
				e = `M${x - w / 2} ${y - h}V${y + h * 0.2}Q${x - w / 2} ${y + h * 0.75} ${x} ${y + h * 0.8 + r() * 2}Q${x + w / 2} ${y + h * 0.75} ${x + w / 2} ${y + h * 0.2}V${y - h}Z`,
				p = new Path2D(e);
			b.get(ink(Math.round(t * 7) / 7)).addPath(p);
			all.addPath(p);
			for (let k = 0; k < 6; k++)
				cut(g.get(ink(Math.round(clamp(t + (k < 3 ? 0.24 : -0.16)) * 7) / 7)), x + (k - 2.5) * w * 0.15, y + h * (k < 3 ? 0.62 : 0.56) - r() * 3, -1.57, h * (0.5 + r() * 0.5), w * 0.05, 0);
		}
		b.flush(c);
		g.flush(c);
		c.strokeStyle = INK;
		c.lineWidth = o.edge || 1.6;
		c.stroke(all);
	}
	c.restore();
	c.strokeStyle = INK;
	c.lineWidth = 2.4;
	c.stroke(path);
	c.restore();
}
  // The capping along the top of a roof
  // prettier-ignore
  function ridge(c, x0, y0, x1, y1, s = 1) {
	const n = Math.round(hypot(x1 - x0, y1 - y0) / (30 * s));
	for (let i = 0; i < n; i++)
		put(c, x0 + ((x1 - x0) * (i + 0.5)) / n, y0 + ((y1 - y0) * (i + 0.5)) / n, atan2(y1 - y0, x1 - x0), s, () =>
			solid(c, "M-17 7V-3Q0 -13 17 -3V7Q0 1 -17 7Z", BRICK, { seed: i + 3, light: [0.3, -0.85, 0.4], gap: 2, len: 9 }),
		);
}
  // prettier-ignore
  function chimney(c, x, y, w, h, pots, o = {}) {
	solid(c, `M${-w / 2 + x} ${y}V${y - h}H${x + w / 2}V${y}Z`, BRICK, { flow: () => 0, light: o.light || [0.7, -0.3, 0.45], gap: 2.6, len: 11, tone: () => o.dim || 0 });
	const r = rng(x + 7);
	for (let j = 1; j * 9 < h; j++) {
		let d = `M${x - w / 2} ${y - j * 9}h${w}`;
		for (let i = 0; i < w / 15; i++) if (r() < 0.8) d += `M${x - w / 2 + 5 + i * 15 + (j % 2) * 7} ${y - j * 9}v9`;
		line(c, d, 0.9, "#1a0b1299");
	}
	solid(c, `M${x - w / 2 - 5} ${y - h}v-9h${w + 10}v9Z`, BRICK, { flow: () => 0, tone: () => o.dim || 0 });
	for (let i = 0; i < pots; i++) {
		const px = x + (i - (pots - 1) / 2) * (w / pots);
		solid(c, `M${px - 6} ${y - h - 9}L${px - 5} ${y - h - 28}H${px + 5}L${px + 6} ${y - h - 9}ZM${px - 8} ${y - h - 27}v-5h16v5Z`, PUMPKIN.slice(0, 4), { flow: () => 0, tone: () => o.dim || 0 });
	}
}
  // A town asleep: gables one behind another, a window or two still lit
  // prettier-ignore
  function town(c, y, seed, dim, s = 1) {
	const r = rng(seed);
	for (let x = -30; x < 640; ) {
		const w = (44 + r() * 40) * s,
			h = (30 + r() * 46) * s,
			g = w * (0.5 + r() * 0.24),
			T = TILE.slice(0, 4);
		solid(c, `M${x} 612V${y - h}L${x + w / 2} ${y - h - g}L${x + w} ${y - h}V612Z`, PLASTER.slice(0, 4), { box: [x, y - h - g, w, h + g + 40], flow: () => 0.02, tone: () => -dim, light: [0.8, -0.2, 0.4] });
		solid(c, `M${x - 6} ${y - h + 4}L${x + w / 2} ${y - h - g - 6}L${x + w + 6} ${y - h + 4}L${x + w + 1} ${y - h + 9}L${x + w / 2} ${y - h - g + 7}L${x - 1} ${y - h + 9}Z`, T, { tone: () => -dim * 0.6 });
		if (r() < 0.66) {
			const wx = x + w * 0.5,
				wy = y - h * 0.7;
			dot(c, `M${wx - 5 * s} ${wy}v${-13 * s}h${10 * s}v${13 * s}z`, INK);
			dot(c, `M${wx - 3.6 * s} ${wy - 1.4}v${-10 * s}h${7.2 * s}v${10 * s}z`, r() < 0.7 ? "#f4b04e" : "#3a3154");
			line(c, `M${wx} ${wy}v${-12 * s}M${wx - 4 * s} ${wy - 6 * s}h${8 * s}`, 1.1);
		}
		x += w * (0.8 + r() * 0.16);
	}
}
  // An open skylight: it gives more light than it needs to.
  // prettier-ignore
  function skylight(c, x, y, a, s, open) {
	put(c, x, y, a, s, () => {
		solid(c, "M-40 26L-34 -24H34L40 26Z", WOOD);
		dot(c, "M-32 20L-28 -18H28L32 20Z", "#ffcf6a");
		const g = c.createLinearGradient(0, -18, 0, 20);
		g.addColorStop(0, "#fff3c0");
		g.addColorStop(1, "#ef9a3e");
		c.fillStyle = g;
		c.fill(new Path2D("M-32 20L-28 -18H28L32 20Z"));
		const l = -26 - open * 34;
		solid(c, `M-34 -24L-38 ${l}H38L34 -24Z`, WOOD);
		dot(c, `M-28 -27L-31 ${l + 6}H-3V-27ZM28 -27L31 ${l + 6}H3V-27Z`, "#6d5f8e");
		line(c, `M-26 -30L-14 ${l + 9}M8 -29L18 ${l + 9}`, 1.4, "#cfc4ea");
	});
}
  // prettier-ignore
  const beam = (c, d, x, y, r, alpha) => {
	const g = c.createRadialGradient(x, y, 0, x, y, r);
	g.addColorStop(0, "#ffd77acc");
	g.addColorStop(1, "#ffb84a00");
	c.save();
	c.globalAlpha = alpha * clamp((now.pop - 0.7) * 1.4);
	c.fillStyle = g;
	c.fill(new Path2D(d));
	c.restore();
};
  // An astronomer, as far as the elbow, with an offer
  // prettier-ignore
  const OFFER = {
	fish(c) {
		line(c, "M0 -2V18", 1.4, "#efe8ff");
		put(c, 0, 18, 1.35, 1, () => {
			solid(c, "M0 0C8 -11 26 -12 38 -3L50 -11Q47 0 50 11L38 3C26 12 8 11 0 0Z", ["#3b4a5c", "#8199a6", "#cfe0dc", "#ffffff"], { gap: 1.8 });
			dot(c, oval(8, -2, 1.8), INK);
			line(c, "M14 -6q4 6 0 12M22 -6q3 3 0 6M28 -5q3 3 0 6", 1.1);
		});
	},
	wool(c) {
		put(c, 0, -14, 0, 1, () => {
			solid(c, oval(0, 0, 20), RUST, { flow: (x, y) => 0.6 + y * 0.03, gap: 2.2 });
			line(c, "M-17 -6Q0 -14 16 6M-18 4Q-2 -6 10 16M-8 -18Q8 -8 18 -4M-14 12Q-4 4 0 19", 1.2, "#260d12");
			line(c, "M18 6C34 16 20 30 34 38", 2.6);
			line(c, "M18 6C34 16 20 30 34 38", 1.4, "#dd7a3a");
		});
	},
	cushion(c) {
		put(c, 0, -16, -0.1, 1, () => {
			solid(c, "M-34 -12C-38 -20 -30 -20 -26 -15C-10 -21 10 -21 26 -15C30 -20 38 -20 34 -12C38 -2 38 4 34 10C38 18 30 18 26 14C10 20 -10 20 -26 14C-30 18 -38 18 -34 10C-38 4 -38 -2 -34 -12Z", PUMPKIN);
			line(c, "M-24 -10Q0 0 24 -10M-24 10Q0 0 24 10", 1.2, "#9c4a1c");
			dot(c, oval(0, 0, 3), "#ffe6a8");
		});
	},
	none() {},
};
  // prettier-ignore
  function sleeve(c, item, x, y, a, s, show, foot = 700) {
	const sway = sin(show.time * 1.2) * 0.04 + shake(show, "sleeve", 1.2, 14) * 0.1;
	// It comes out of something, so nothing is seen of it below foot.
	c.save();
	c.beginPath();
	c.rect(-40, -40, 680, foot + 40);
	c.clip();
	risen(c, min(600, foot), () => put(
		c,
		x,
		y,
		a + sway,
		s,
		() =>
			sprite(c, `sleeve ${item}`, [-60, -170, 120, 250], (p) => {
				solid(p, "M-22 74C-24 30 -20 0 -14 -34H16C22 0 26 30 26 74Z", ROBE, { flow: (px) => 1.57 + px * 0.004, gap: 2.4 });
				for (const [px, py, q] of [[-8, 44, 6], [10, 20, 5], [-4, -6, 4.4], [14, 56, 4]]) dot(p, Creatures.spark(px, py, q), "#f4c566");
				solid(p, "M-17 -28C-18 -36 -17 -42 -15 -46H17C19 -42 19 -36 18 -28Q0 -22 -17 -28Z", CREAM);
				// A hand: it has held out better things than this.
				const SKIN = ["#6e3a2c", "#b9745a", "#e6b08c", "#ffe2c4"];
				p.save();
				p.translate(0, item === "fish" ? -84 : -92);
				if (item !== "fish") OFFER[item](p);
				p.restore();
				solid(p, "M-10 -46C-15 -58 -16 -66 -12 -76C-10 -82 -5 -80 -5 -74C-4 -84 3 -85 4 -76C6 -84 13 -82 12 -73C15 -78 20 -75 18 -68C17 -58 15 -52 12 -46Z", SKIN, { gap: 1.8, len: 8 });
				line(p, "M-5 -74V-64M4 -76V-64M12 -73L11 -63", 1.2, "#6e3a2c");
				p.save();
				p.translate(12, -70);
				if (item === "fish") OFFER.fish(p);
				p.restore();
			}),
	), 0.8);
	c.restore();
}
  // prettier-ignore
  const blinkers = (c, show, x, y, sx, sy) => {
	const t = K.since(show, "gap"),
		open = t < 1.5 ? min(1, t * 6, (1.5 - t) * 6) : 0;
	if (open <= 0) return;
	for (const q of [-36, 36]) {
		c.save();
		c.translate(x + (q * sx) / 400, y - (68 * sy) / 400);
		c.beginPath();
		c.ellipse(0, 0, (22 * abs(sx)) / 400, ((21 * sy) / 400) * open, 0, 0, 7);
		c.fillStyle = "#f2c14e";
		c.fill();
		c.beginPath();
		c.ellipse(0, 0, (6 * abs(sx)) / 400, ((18 * sy) / 400) * open, 0, 0, 7);
		c.fillStyle = VOID;
		c.fill();
		c.restore();
	}
};
  // prettier-ignore
  const attic = (c, seed, deep = 0.2) => {
	night(c, seed, "#5a3f7c", deep);
};
  // prettier-ignore
  art.cat = {
	1: {
		shape: K.arch,
		layers: [
			(c) => {
				attic(c, 14, 0.35);
				halo(c, 300, 250, 260, "#7a5aa8", 0.6);
				town(c, 420, 31, 0.2, 0.86);
				hush(c, 300, 260, 200, 380);
			},
			(c) => {
				// The observatory: one very large window, and a table in front of it
				const D = "M-40 -10H640V612H-40ZM112 440V250C112 130 208 84 300 40C392 84 488 130 488 250V440Z";
				c.save();
				c.clip(new Path2D(D), "evenodd");
				solid(c, "M-40 -10H640V612H-40Z", PLASTER.slice(0, 4), { box: [-40, 0, 680, 612], flow: () => 0.02, light: [0, 0, 1], gap: 4.4, len: 26, edge: 0, tone: (x, y) => -0.62 + 0.36 * spot(80, 400, 170)(x, y) + 0.2 * spot(300, 250, 330)(x, y) });
				c.restore();
				for (const [w, col] of [[20, INK], [15, "#5c321c"], [9, "#96602f"], [2, "#f4d795"]]) line(c, "M112 440V250C112 130 208 84 300 40C392 84 488 130 488 250V440", w, col);
				for (const [w, col] of [[7, INK], [3.4, "#96602f"]]) line(c, "M300 44V440M112 262H488M206 90V440M394 90V440", w, col);
				// The telescope has given up for the evening.
				put(c, 78, 330, 0.5, 1, () => {
					for (const [x, y, w, h] of [[0, 0, 19, 86], [0, -80, 15, 60], [0, -134, 20, 16]]) solid(c, `M${-w} ${y}L${-w * 0.92} ${y - h}H${w * 0.92}L${w} ${y}Z`, BRASS, { flow: () => 0 });
					solid(c, "M-9 0H9V22H-9Z", WOOD);
				});
				line(c, "M76 322L44 480M78 322L112 480M78 322V470", 9);
				line(c, "M76 322L44 480M78 322L112 480M78 322V470", 5, "#96602f");
				solid(c, "M-40 452C120 440 480 440 640 452V612H-40Z", WOOD.slice(0, 4), { box: [-40, 440, 680, 172], flow: () => 0.01, len: 34, light: [0, -0.4, 0.8], tone: (x, y) => -0.34 + 0.34 * spot(300, 500, 260, 1.6)(x, y) });
				// The map of the heavens, or as much as can be got at
				shade(c, 306, 556, 222, 18, 0.5);
				const M = "M124 470Q300 460 470 468Q488 510 506 552Q300 570 92 560Q104 512 124 470Z";
				solid(c, M, PAPER, { flow: () => 0, light: [0, -0.2, 1], gap: 3.2, len: 20, mess: 0.08, edge: 2.4 });
				c.save();
				c.clip(new Path2D(M));
				put(c, 300, 514, 0, 1, () => {
					c.scale(1, 0.27);
					chart(c, 0, 0, 186, 5, "#4b2f6b", 0.95);
				});
				for (const [x, y, q] of [[142, 490, 7], [168, 536, 9], [446, 486, 7], [420, 540, 9], [478, 532, 6], [122, 546, 6], [230, 552, 7], [352, 556, 6]]) dot(c, Creatures.spark(x, y, q), "#a04434");
				line(c, "M142 490L168 536L230 552M446 486L420 540L352 556", 1.2, "#a04434");
				c.restore();
				// Corners that have been rolled up for years
				for (const [x, y, a] of [[118, 472, -0.5], [472, 470, 0.5], [98, 558, 0.42]])
					put(c, x, y, a, 1, () => {
						solid(c, "M-20 6C-24 -8 -14 -14 0 -14C14 -14 24 -8 20 6C10 12 -10 12 -20 6Z", PAPER, { flow: () => 0 });
						line(c, "M-12 -2q6 -6 12 0t10 0", 1.4, "#7d6a58");
					});
				// It has been asked nicely.
				put(c, 78, 500, -0.05, 1, () => {
					shade(c, 4, 6, 44, 6);
					solid(c, "M-42 4L-38 -40H40L44 4Z", PAPER, { flow: () => 0, light: [0, -0.2, 1] });
					letters(c, "AMABO TE", 1, -18, 18, 70, "#2a1a3e", Card.body);
				});
				hush(c, 300, 380, 230, 420);
			},
		],
		sky: (c, cast, show) => K.meteor(c, show),
		live(c, { hero }, show) {
			const tug = shake(show, "map", 1.6, 16) * 6 + max(0, sin(show.time * 1.1)) ** 6 * 5;
			K.stand(c, hero, K.at(292, 540, 358.37), show, "hero", 0.45);
			// Somebody would like it back.
			c.save();
			c.translate(tug, 0);
			risen(c, 580, () => {
				shade(c, 486, 560, 42, 7, 0.5);
				sprite(c, "corner", [430, 490, 110, 80], (p) => {
					solid(p, "M436 556C458 556 494 530 502 500C514 510 530 524 534 532C524 552 500 566 470 564C458 564 446 562 436 556Z", PAPER, { flow: () => -0.7, light: [-0.4, -0.5, 0.7] });
					line(p, "M456 556C482 550 504 532 510 516", 1.4, "#a04434");
				});
			}, 0.5);
			sleeve(c, "none", 578, 556, -1.2, 0.98, show);
			c.restore();
		},
		spots: { hero: [292, 380, 128], sleeve: [540, 535, 40], map: [160, 530, 44] },
		says: { sleeve: ["Please?"], map: ["Handle with care."] },
	},
	2: {
		shape: K.square,
		layers: [
			(c) => {
				attic(c, 6, 0.55);
				halo(c, 382, 206, 260, "#6a4c9a", 0.55);
				const own = K.sheet(1200, 1200),
					p = own.getContext("2d");
				p.scale(2, 2);
				chart(p, 382, 210, 168, 5);
				rose(p, 74, 90, 1);
				rose(p, 556, 420, 0.7);
				c.drawImage(own, 0, 0, 600, 600);
				gap(c, 382, 206, 292, 292, 0);
			},
			(c) => town(c, 498, 5, 0.34, 0.8),
			(c) => {
				chimney(c, 548, 470, 62, 92, 2);
				tiles(c, "M-40 556L640 440V612H-40Z", -0.169, { w: 30, h: 21, inks: TILE, tone: (x, y) => 0.2 + 0.5 * spot(436, 520, 110, 1.4)(x, y) + 0.16 * spot(180, 540, 120)(x, y) });
				ridge(c, -30, 551, 640, 437, 1.1);
				skylight(c, 432, 540, -0.169, 1.05, 1);
				hush(c, 340, 400, 230, 430);
			},
		],
		sky(c, cast, show) {
			gap(c, 382, 206, 292, 292, from(show, 0.8, 5));
			blinkers(c, show, 382, 206, 292, 292);
			K.meteor(c, show);
		},
		live(c, { hero }, show) {
			beam(c, "M392 520L330 330L560 300L478 510Z", 434, 530, 210, 0.3 + 0.03 * sin(show.time * 2));
			smoke(c, 534, 340, 0.9, show.time, (t) => 22 * t * t);
			smoke(c, 564, 336, 0.7, show.time + 2, (t) => 20 * t * t);
			sleeve(c, "fish", 420, 528, -0.32, 0.92, show, 556);
			K.stand(c, hero, K.at(182, 527, 262), show, "hero", 0.5);
		},
		spots: { hero: [180, 410, 112], sleeve: [410, 470, 52], gap: [382, 200, 130] },
		says: { gap: ["No."], sleeve: ["Fish?"] },
	},
	3: {
		shape: K.square,
		layers: [
			(c) => {
				attic(c, 21, 0.5);
				halo(c, 300, 150, 300, "#7a5aa8", 0.5);
			},
			(c) => town(c, 430, 11, 0.24, 1.05),
			(c) => {
				solid(c, "M-40 520H640V612H-40Z", PLASTER, { box: [-40, 520, 680, 92], flow: () => 0, tone: () => -0.2 });
				hush(c, 300, 260, 260, 440);
			},
		],
		sky: (c, cast, show) => K.meteor(c, show),
		far(c, cast, show) {
			// One of the pins is not very good.
			const t = K.since(show, "sheet"),
				swing = t < 3 ? sin(min(1, t * 2) * PI * 0.5) * exp(-max(0, t - 1.1) * 2.6) * (0.2 + 0.05 * sin(t * 7)) : 0;
			c.save();
			c.translate(172, 42);
			c.rotate(-0.03 + swing + sin(show.time * 0.8) * 0.004);
			sprite(c, "sheet", [-16, -14, 300, 270], (p) => {
				p.scale(1.2, 1.2);
				shade(p, 116, 104, 112, 100, 0.25);
				solid(p, "M0 0Q104 6 214 0Q210 92 216 190Q110 184 2 192Q6 96 0 0Z", PAPER, { flow: () => 0, light: [0.1, -0.2, 1], gap: 3.4, len: 20, mess: 0.08, edge: 2.4 });
				p.save();
				p.clip(new Path2D("M6 6H208V184H8Z"));
				chart(p, 108, 92, 82, 8, "#5b3f77", 0.8);
				p.restore();
				gap(p, 108, 90, 136, 136, 1, "#f7e6bd");
				gap(p, 108, 90, 136, 136, 0, "#1a1230");
				solid(p, "M82 170H134V183H82Z", BRASS, { edge: 1.4 });
			});
			for (const [x, y] of [[5, 5], [254, 5]]) if (x < 100 || swing < 0.03) dot(c, Creatures.spark(x, y, 13) + oval(x, y, 3), "#fff6da");
			c.restore();
		},
		live(c, { hero, pal }, show) {
			const lean = show.still ? 0.06 : sin(max(0, show.pop - 1.6) * 0.75) * 0.085;
			sleeve(c, "wool", 306, 520, 0.03, 1, show);
			for (const [who, x, size, delay] of [[hero, 160, 268.37, 0.4], [pal, 446, 256.37, 0.6]])
				put(c, x, 500, lean, 1, () => K.stand(c, who, K.at(0, 0, size), show, who === hero && x < 300 ? "hero" : "pal", delay));
			near(c, show, "rail", (p) => {
				solid(p, "M-40 458H640V478H-40Z", WOOD, { box: [-40, 458, 680, 20], flow: () => 0, light: [0, -0.9, 0.4], gap: 2.4 });
				for (let x = 22; x < 600; x += 46) {
					line(p, `M${x} 478V600M${x + 23} 478V600`, 6.5);
					line(p, `M${x} 478V600M${x + 23} 478V600`, 2.6, "#8f6878");
					line(p, `M${x} 530C${x - 2} 502 ${x + 25} 502 ${x + 23} 530C${x + 22} 546 ${x + 4} 544 ${x + 7} 530`, 5);
					line(p, `M${x} 530C${x - 2} 502 ${x + 25} 502 ${x + 23} 530C${x + 22} 546 ${x + 4} 544 ${x + 7} 530`, 2, "#b08a86");
				}
				solid(p, "M-40 566H640V580H-40Z", WOOD, { box: [-40, 566, 680, 14], flow: () => 0, gap: 2.4 });
			}, 0.3);
		},
		spots: { sleeve: [306, 412, 36], hero: [160, 390, 105], pal: [446, 390, 105], sheet: [302, 150, 110] },
		says: { sheet: ["Untitled."], sleeve: ["Wool?"] },
	},
	4: {
		shape: K.arch,
		layers: [
			(c) => {
				attic(c, 33, 0.4);
				halo(c, 300, 220, 300, "#7a5aa8", 0.5);
				c.save();
				c.globalAlpha = 0.5;
				chart(c, 300, 260, 250, 12, CHART, 0.42);
				c.restore();
				K.moon(c, 214, 164, 66);
			},
			(c) => {
				// The church clock, what there is to be seen of it
				solid(c, "M356 470V196H470V470Z", PLASTER, { flow: () => 0, light: [-0.7, -0.2, 0.5] });
				tiles(c, "M346 200L413 78L480 200Z", 0, { w: 16, h: 12, inks: TILE, tone: (x) => 0.55 - (x - 346) / 260 });
				line(c, "M413 78V52M405 62H421", 3, "#f4c566");
				solid(c, oval(413, 256, 42), BRASS);
				solid(c, oval(413, 256, 34), CREAM, { light: [0, 0, 1] });
				for (let i = 0; i < 12; i++) put(c, 413, 256, (i * PI) / 6, 1, () => line(c, "M0 -30V-24", i % 3 ? 1.6 : 3));
				line(c, "M413 256L410 239", 4.6);
				line(c, "M413 256L390 269", 3);
				town(c, 470, 19, 0.3, 0.8);
			},
			(c) => {
				for (const [x, y, w, h, n] of [[66, 480, 44, 84, 2], [294, 500, 40, 70, 1], [548, 470, 52, 118, 2]]) chimney(c, x, y, w, h, n);
				tiles(c, "M-40 470L130 440L300 556V612H-40Z", 0.16, { w: 28, h: 19, tone: (x, y) => 0.3 + 0.2 * spot(180, 480, 120)(x, y) });
				tiles(c, "M250 612L330 500L640 470V612Z", -0.1, { w: 28, h: 19, seed: 9, inks: BRICK, tone: (x, y) => 0.16 + 0.5 * spot(500, 530, 110)(x, y) });
				ridge(c, -40, 468, 130, 440, 0.9);
				ridge(c, 326, 502, 640, 471, 0.9);
				chimney(c, 40, 612, 56, 96, 2, { dim: -0.1 });
				skylight(c, 506, 548, -0.1, 0.95, 1);
				hush(c, 320, 330, 240, 420);
			},
		],
		sky(c, cast, show) {
			K.moonlit(c, show, 214, 164, 66);
		},
		far(c, cast, show) {
			gap(c, 312, 226, -262, 330, 1);
			blinkers(c, show, 312, 226, -262, 330);
		},
		live(c, { hero, pal }, show) {
			beam(c, "M474 530L420 320L640 260L548 526Z", 508, 540, 230, 0.34 + 0.03 * sin(show.time * 2));
			// Smoke is polite, and goes round.
			const puff = poked(show, "smoke", 2.4);
			for (const [i, [x, y, b]] of [[55, 356, -14], [78, 356, -30], [294, 392, 0], [534, 312, 12], [562, 312, 34]].entries()) {
				if (i === 2) {
					// Not smoke
					put(c, 300, 396, 0.9, 0.36, () => {
						c.rotate(sin(show.time * 1.1) * 0.07);
						sprite(c, "fox tail up", [-150, -135, 190, 160], (p) => {
							p.translate(0, 0);
							Scene.kit.fox(p, { part: "tail" });
						});
					});
					continue;
				}
				smoke(c, x, y, 0.95 + puff * 0.7 * abs(sin(show.time * 4 + i)), show.time + i * 1.4, (t) => b * t * t * 1.6);
			}
			sleeve(c, "cushion", 506, 528, 0.1, 0.86, show, 566);
			K.stand(c, hero, K.at(150, 474, 176), show, "hero", 0.5);
			K.stand(c, pal, K.at(400, 516, 172), show, "pal", 0.7);
		},
		spots: { sleeve: [510, 452, 40], skylight: [506, 548, 36], hero: [150, 400, 76], pal: [400, 440, 76], moon: [190, 160, 50], smoke: [548, 330, 56], gap: [320, 240, 100] },
		says: { skylight: ["Has it moved?"], gap: ["No."], sleeve: ["A cushion?"] },
	},
	5: {
		shape: K.square,
		stars: [396, 190, 316],
		layers: [
			(c) => {
				attic(c, 55, 0.5);
				halo(c, 396, 200, 250, "#6a4c9a", 0.5);
			},
			(c) => town(c, 500, 23, 0.36, 0.72),
			(c) => {
				chimney(c, 562, 520, 50, 74, 1);
				tiles(c, "M-40 512L640 498V612H-40Z", -0.02, { w: 30, h: 21, tone: (x, y) => 0.22 + 0.5 * spot(372, 560, 90, 1.3)(x, y) + 0.2 * spot(150, 540, 150)(x, y) });
				ridge(c, -36, 508, 640, 494, 1.05);
				skylight(c, 366, 560, -0.02, 0.9, 1);
				// Where the fox has walked, and what it walked round
				const P = [[44, 588], [70, 580], [92, 562], [118, 545], [150, 541], [182, 548], [204, 564], [226, 576], [252, 574], [268, 558]];
				P.forEach(([x, y], i) => {
					for (const [dx, dy, r] of [[0, 0, 4], [-4, -5, 1.7], [0, -6.5, 1.7], [4, -5, 1.7]]) {
						dot(c, oval(x + dx, y - 10 + dy + (i % 2) * 4, r + 1, r * 0.8 + 1), INK);
						dot(c, oval(x + dx, y - 10 + dy + (i % 2) * 4, r, r * 0.8), "#ecd3ac");
					}
				});
				// Wet paint
				put(c, 436, 580, 0, 0.95, () => {
					line(c, "M-15 -20C-14 -44 14 -44 15 -20", 2.4, "#d6b3a4");
					solid(c, "M-17 -22H17L14 6H-14Z", ["#3a4a5c", "#7f95a6", "#c9d6d8", "#ffffff"]);
					solid(c, oval(0, -22, 17, 5), [VOID, "#120e24", "#2a2348"]);
					solid(c, "M-15 -14H15V0H-14Z", CREAM, { edge: 1.2 });
					letters(c, "WET", 0, -6.5, 12);
				});
				hush(c, 330, 330, 280, 470);
			},
		],
		sky(c, cast, show) {
			const [x, y, z] = this.stars;
			gap(c, x, y, z * 0.95, z * 0.95, 0);
			starry(c, cast, show, this.stars, 0);
			const t = K.since(show, "gap");
			if (t < 1.6) blinkers(c, show, x, y, z * 0.95, z * 0.95);
			K.meteor(c, show);
		},
		live(c, { hero, pal, name }, show) {
			// The label, tied to a star
			const a = from(show, 1.4, 2.6);
			c.save();
			c.globalAlpha = a;
			dot(c, Creatures.spark(142, 52, 17), "#fff6da");
			c.translate(142, 52);
			c.rotate(sin(show.time * 0.8) * 0.025 + shake(show, "label", 2, 5) * 0.12 - 0.02);
			line(c, "M0 0L-70 78M0 0L70 78", 2.6);
			line(c, "M0 0L-70 78M0 0L70 78", 1.2, "#f1dcae");
			sprite(c, "label", [-118, 62, 236, 106], (p) => {
				solid(p, "M-92 70H96L112 84V152L96 164H-92L-112 150V86Z", PAPER, { flow: () => 0, light: [0.1, -0.2, 1], gap: 3.2, len: 18, mess: 0.08, edge: 2.6 });
				line(p, "M-88 77H92L104 87V148L92 157H-88L-104 147V89Z", 1.2, "#8f6878");
				for (const x of [-70, 70]) line(p, oval(x, 80, 3.6), 2.4, "#5a2c12");
			});
			const words = name.split(/\s+/),
				rows = [words.shift()];
			for (const w of words) if (`${rows.at(-1)} ${w}`.length > 11) rows.push(w);
				else rows[rows.length - 1] += ` ${w}`;
			c.globalAlpha = a * clamp(show.progress * 1.6 - 0.3);
			rows.forEach((row, i) => letters(c, row, 0, 121 + (i - (rows.length - 1) / 2) * (62 / rows.length), 56 / rows.length ** 0.8, 184, "#2a1a3e"));
			c.restore();
			beam(c, "M330 544L280 420L470 400L402 540Z", 366, 552, 150, 0.32);
			sleeve(c, "brush", 366, 550, 0.42, 0.72, show, 572);
			fox(c, 104, 512, 0.56, show);
			put(c, 0, 0, 0, 1, () => K.stand(c, hero, K.at(228, 512, 116), show, "hero", 0.5));
			K.stand(c, pal, K.at(504, 510, 136), show, "pal", 0.7);
		},
		spots: { label: [142, 168, 74], sleeve: [384, 516, 34], fox: [110, 440, 60], hero: [228, 465, 46], pal: [504, 455, 58], gap: [396, 200, 90] },
		says: { label: ["Mind the cat."], gap: ["No."], sleeve: ["Wet. Mind."] },
	},
	6: {
		shape: K.round,
		layers: [
			(c) => {
				// Under the roof
				solid(c, "M-40 -10H640V612H-40Z", ["#0f0b1c", "#1c1530", "#30264a", "#4d3f66"], { box: [-40, 0, 680, 612], flow: () => 1.57, gap: 4.4, len: 30, light: [0, 0, 1], tone: (x, y) => -0.5 + 0.5 * spot(120, 300, 220)(x, y), edge: 0 });
				for (const q of [0, 1]) {
					c.save();
					if (q) {
						c.translate(600, 0);
						c.scale(-1, 1);
					}
					tiles(c, "M-40 420L300 -40V-60H-40Z", -0.93, { w: 90, h: 34, inks: ["#0f0b18", "#231a30", "#3d2f45", "#6a5262"], tone: (x, y) => 0.24 + 0.4 * spot(150, 260, 150)(x, y) * (1 - q) });
					solid(c, "M-40 420L300 -44L318 -30L-26 438Z", WOOD.slice(0, 4), { flow: () => -0.93, tone: () => -0.25 });
					c.restore();
				}
				// The window, and the usual sky
				solid(c, oval(300, 150, 66), WOOD, { tone: () => -0.1 });
				c.save();
				c.beginPath();
				c.arc(300, 150, 54, 0, 7);
				c.clip();
				c.translate(210, 60);
				c.scale(0.3, 0.3);
				attic(c, 6, 0.1);
				c.restore();
				c.save();
				c.beginPath();
				c.arc(300, 150, 54, 0, 7);
				c.clip();
				chart(c, 300, 158, 56, 5, CHART, 0.7);
				gap(c, 300, 156, 78, 78, 0);
				c.restore();
				line(c, "M300 96V204M246 150H354", 7);
				line(c, "M300 96V204M246 150H354", 3.6, "#96602f");
				line(c, oval(300, 150, 54), 3);
				halo(c, 104, 320, 210, "#ffb45a", 0.55);
			},
			(c) => {
				// The bed: brass at the head, and a quilt made of everything
				for (const x of [150, 214, 278, 342, 406, 470]) {
					line(c, `M${x} 440V${318 + ((x - 310) / 160) ** 2 * 26}`, 8);
					line(c, `M${x} 440V${318 + ((x - 310) / 160) ** 2 * 26}`, 4, "#a86c30");
				}
				line(c, "M112 440V352C150 312 230 300 310 300C390 300 470 312 508 352V440", 14);
				line(c, "M112 440V352C150 312 230 300 310 300C390 300 470 312 508 352V440", 9, "#b0702a");
				line(c, "M113 420V354C150 316 230 303 310 303", 2.4, "#fff0bd");
				for (const x of [112, 508]) solid(c, oval(x, 346, 12), BRASS);
				solid(c, "M150 436C160 366 460 366 470 436Z", CREAM, { tone: () => -0.12 });
				const Q = (x) => 434 + ((x - 300) / 300) ** 2 * 60;
				land(c, Q, ROBE, { top: 430, fall: 90, sun: 0.3 });
				c.save();
				c.clip(new Path2D(crest(Q)));
				const P = [RUST, ROBE, PUMPKIN.slice(0, 4), TILE, ["#12303a", "#2b5d62", "#5f9a8c", "#b9dcb8"]];
				for (let j = 0; j < 4; j++)
					for (let i = 0; i < 9; i++) {
						const x = -30 + i * 74 + (j % 2) * 20,
							y = Q(x + 37) + j * 52 - 6,
							yb = Q(x + 111) + j * 52 - 6;
						solid(c, `M${x} ${y}Q${x + 37} ${y - 8} ${x + 74} ${yb - (yb - y) * 0}V${yb + 52}Q${x + 37} ${y + 46} ${x} ${y + 52}Z`, P[(i * 2 + j * 3) % 5], { flow: () => ((i + j) % 2 ? 0.7 : -0.7), gap: 3, tone: (px, py) => -0.24 + 0.42 * spot(140, 440, 190)(px, py), edge: 1.4 });
						line(c, `M${x + 5} ${y + 5}L${x + 69} ${yb + 5}`, 0.9, "#ffe6a855");
					}
				c.restore();
				// The important thing. Most of it is under the cat.
				shade(c, 262, 474, 156, 26, 0.4);
				for (const [x0, y0, x1, y1] of [[94, 446, 40, 494], [400, 440, 450, 492]]) {
					solid(c, x0 < 200 ? "M250 436L112 452L84 498L250 506Z" : "M240 436L402 444L440 500L240 508Z", CREAM, { flow: () => 0.05, light: [0, 0, 1], tone: () => -0.06 });
				}
				line(c, "M122 466L190 458M116 478L190 470M108 490L190 484M350 458L404 464M352 472L412 478M354 486L420 492", 1.6, "#5b3f77");
				solid(c, oval(410, 502, 9), RUST);
				solid(c, "M404 508L396 530L406 524L410 534L416 510Z", RUST);
				// A lamp, turned low
				solid(c, "M56 470V400H142V470Z", WOOD, { tone: () => -0.1 });
				solid(c, "M50 402V392H148V402Z", WOOD);
				solid(c, "M84 392Q82 376 96 370H112Q126 376 124 392Z", BRASS);
				solid(c, "M92 370C84 352 88 336 104 318C120 336 124 352 116 370Z", ["#8a4a18", "#e8a53c", "#ffe08a", "#fffbe0"], { base: 0.8, tone: () => 0.3 });
				hush(c, 260, 380, 170, 330, "#06051a");
			},
		],
		live(c, { hero, pal }, show) {
			K.glow(c, 104, 344, 120, 0.34 + 0.04 * sin(show.time * 2.1));
			// Nudged, it only becomes heavier.
			const push = show.still ? 1 : max(0, sin(show.time * 0.7)) ** 3,
				heavy = max(push, poked(show, "papers", 1.6));
			put(c, 262, 492, 0, 1, () => {
				c.scale(1, 1 - heavy * 0.034);
				c.translate(-262, -492);
				doze(c, hero, 262, 492 - K.stance(hero) * 290, 290, show);
			});
			if (poked(show, "papers")) {
				c.save();
				c.globalAlpha = poked(show, "papers");
				for (let i = 0; i < 4; i++) {
					const p = new Path2D();
					cut(p, 430 + i * 5, 470 + i * 12, -0.5 + shake(show, "papers", 1.4, 20) * 0.2, 22, 2, 2);
					c.fillStyle = "#fff6da";
					c.fill(p);
				}
				c.restore();
			}
			K.stand(c, pal, K.at(470 - push * 7, 506, 156), show, "pal", 0.4);
			near(c, show, "box", (p) => {
				// A pot of ink, and an empty box: a very good one
				put(p, 382, 548, 0, 0.9, () => {
					solid(p, "M-17 6C-20 -8 -16 -14 -8 -17V-24H8V-17C16 -14 20 -8 17 6Z", ["#0d1024", "#262c56", "#5a66a0", "#cfd6f4"]);
					solid(p, "M-10 -24V-30H10V-24Z", BRASS);
					solid(p, "M4 -28C12 -50 22 -66 40 -76C38 -56 26 -40 8 -27Z", CREAM);
				});
				solid(p, "M178 566V510H282V566Z", ["#4a2a18", "#8a5a30", "#c4925a", "#f0cf98"], { flow: () => 0.02 });
				solid(p, "M178 510L194 496H298L282 510Z", [VOID, "#20142a", "#3a2438"]);
				solid(p, "M282 510L298 496V552L282 566Z", ["#2f1a12", "#5c3a20", "#96683c", "#c4925a"]);
				solid(p, "M178 510L160 526L262 528L282 510Z", ["#4a2a18", "#8a5a30", "#c4925a", "#f0cf98"]);
				line(p, "M200 540h34M200 548h22", 1.4, "#5a2c12");
			}, 0.2);
			put(c, 292, 514, -1.9, 0.5, () => sleeve(c, "none", 0, 0, 0, 1, { ...show, time: show.time * 0.4 }));
			zed(c, show, 352, 312);
		},
		spots: { papers: [420, 490, 32], sleeve: [240, 530, 46], hero: [262, 390, 118], pal: [474, 440, 62] },
		says: { papers: ["It’s due today."], sleeve: ["Zzz."] },
	},
};
  // prettier-ignore
  OFFER.brush = (c) => {
	put(c, 2, 6, 0.5, 1, () => {
		solid(c, "M-3 10L-2 -34H3L4 10Z", WOOD);
		solid(c, "M-5 -34H6V-44H-5Z", BRASS);
		solid(c, "M-5 -44C-9 -56 -2 -62 1 -72C4 -62 11 -56 6 -44Z", ["#120e24", "#2a2348", "#54487c", "#efe8ff"]);
	});
};

  /* ---------- the swan: a lake for a stage ---------- */
  // prettier-ignore
  const TEAL = ["#071820", "#10323c", "#1f5a60", "#4f9490", "#a8d2bc", "#f3f3dc"],
	GLASS = ["#06141d", "#0d2a35", "#1a4a52", "#458284", "#a3cdbf", "#fbf8e2"],
	REED = ["#07130f", "#173028", "#3a5c40", "#80935a", "#d8cf8c"],
	STONE = ["#0d2029", "#25444c", "#4f757a", "#8fb0a6", "#dfe6c8"],
	GOLD = ["#8a4a18", "#e8a53c", "#ffd566", "#fff3c4"];
  // Its crown is the last thing the swan puts on, so it can be left off.
  // prettier-ignore
  const bare = (work) => {
	const s = Creatures.cast.swan,
		all = s.parts;
	s.parts = all.slice(0, -1);
	try {
		work();
	} finally {
		s.parts = all;
	}
};
  // The crown, standing on (x, y), w wide
  // prettier-ignore
  const crown = (c, x, y, w, a = 0) =>
	put(c, x, y, a, w / 50, () =>
		sprite(c, `crown ${Math.round(w / 20)}`, [-32, -40, 64, 50], (p) => {
			p.translate(-116, -57);
			solid(p, "M99 58L93 32Q102 38 108 45Q113 36 117 26Q121 36 125 45Q132 39 142 35L132 61Q115 51 99 58Z", GOLD, { edge: 3, gap: 1.8, len: 8 });
			line(p, "M100 53Q115 46 132 56", 1.8, "#8a4a18");
			dot(p, oval(93, 31, 3.2) + oval(117, 25, 3.6) + oval(142, 34, 3.2), "#fff3c4");
			dot(p, oval(117, 47, 3.2), "#b13a24");
		}),
	);
  // prettier-ignore
  const swanny = (creature, size, time) => (creature.id === "swan" ? (sin(time * 1.2) * 4 * size) / 400 : 0);
  // Where the crown goes on somebody put down with K.stand
  // prettier-ignore
  const brow = (creature, x, ground, size, show, who, flip) => {
	const [px, py] = headOf(creature, x, ground, size, flip);
	return [px, py + 3 - K.jump(K.since(show, who)) + swanny(creature, size, show.time + (who === "pal" ? 1.3 : 0))];
};
  // prettier-ignore
  const glint = (c, x, y, r, q) => q > 0.03 && dot(c, Creatures.spark(x, y, r * q), "#ffffff");
  // prettier-ignore
  function castle(c, x, y, s, awake) {
	put(c, x, y, 0, s, () => {
		const T = (px, w, h, roof, seed) => {
			solid(c, `M${px - w} 6V${-h}H${px + w}V6Z`, STONE, { flow: () => 0, light: [0.75, -0.2, 0.4], seed, gap: 2.8, len: 9 });
			for (let j = 0; j < h / 12; j++) line(c, `M${px - w + ((j * 13 + seed) % w)} ${-j * 12 - 4}h7v5`, 0.9, "#0d202999");
			solid(c, `M${px - w - 4} ${-h + 2}v-7h${w * 2 + 8}v7Z`, STONE, { flow: () => 0 });
			if (roof) {
				solid(c, `M${px - w - 6} ${-h - 4}Q${px - w * 0.3} ${-h - roof * 0.5} ${px} ${-h - roof}Q${px + w * 0.3} ${-h - roof * 0.5} ${px + w + 6} ${-h - 4}Z`, ["#1c1a26", "#5a2a34", "#a34a3c", "#e2915c"], { flow: (qx) => 1.57 - (qx - px) * 0.03 });
				line(c, `M${px} ${-h - roof}v-12`, 1.8, "#f4c566");
				dot(c, `M${px} ${-h - roof - 13}l13 4l-13 5z`, "#f4c566");
			} else for (let i = 0; i < w / 5; i++) solid(c, `M${px - w + i * 10} ${-h - 4}v-8h6v8Z`, STONE, { edge: 1.2 });
		};
		T(-62, 15, 74, 40, 3);
		T(66, 16, 62, 38, 5);
		T(-22, 24, 58, 0, 7);
		T(30, 26, 48, 0, 4);
		T(4, 15, 108, 56, 6);
		for (const [wx, wy, on] of [[-62, -48, 1], [-62, -20, 0], [66, -36, 1], [-28, -34, 1], [-12, -34, 0], [24, -30, 0], [40, -30, 1], [4, -84, 1], [4, -58, 0]]) {
			const d = `M${wx - 4} ${wy}v-9a4 4 0 0 1 8 0v9Z`;
			line(c, d, 3);
			dot(c, d, on || awake ? "#ffcf6a" : "#132a38");
		}
		solid(c, "M-7 6V-10A9 9 0 0 1 13 -10V6Z", WOOD, { flow: () => 1.57 });
	});
}
  // Tall reeds and a bulrush or two
  // prettier-ignore
  function reeds(c, x0, x1, y, tall, seed, inks = REED, lean = 0) {
	const r = rng(seed),
		n = Math.round((x1 - x0) / 9);
	for (let i = 0; i < n; i++) {
		const x = x0 + r() * (x1 - x0),
			h = tall * (0.5 + r() * 0.55),
			l = (r() - 0.5) * h * 0.42 + lean * h;
		if (i % 4 === 1) {
			line(c, `M${x} ${y}Q${x} ${y - h * 0.6} ${x + l * 0.4} ${y - h}`, 4.4);
			line(c, `M${x} ${y}Q${x} ${y - h * 0.6} ${x + l * 0.4} ${y - h}`, 2, inks[3]);
			put(c, x + l * 0.4, y - h, (l / h) * 0.6, tall / 260, () => {
				solid(c, "M-7 2C-9 -14 -8 -40 0 -44C8 -40 9 -14 7 2Q0 7 -7 2Z", ["#1c0d0a", "#54291a", "#94532c", "#d99a54"], { flow: () => 1.57 });
				line(c, "M0 -44V-60", 2.4);
			});
		} else blade(c, x, y + 6, h, l, 3 + tall / 60, inks, i + seed);
	}
}
  // What a duck may wear, if it has to
  // prettier-ignore
  const HATS = {
	buttercup(c) {
		for (let i = 0; i < 5; i++) solid(c, `M0 0Q${-14 + i * 7 - 5} -8 ${-14 + i * 7} -14Q${-14 + i * 7 + 6} -9 0 0Z`, ["#a8641c", "#f0b02c", "#ffe25a", "#fffbc4"], { edge: 1.2 });
	},
	thimble(c) {
		solid(c, "M-8 0L-6 -15Q0 -20 6 -15L8 0Q0 3 -8 0Z", SNOW, { edge: 1.4 });
		for (let i = 0; i < 9; i++) dot(c, oval(-4 + (i % 3) * 4, -13 + ((i / 3) | 0) * 4, 0.9), "#3b4a5c");
	},
	teacup(c) {
		put(c, 0, -1, PI, 1, () => {
			solid(c, "M-12 0H12C12 10 7 15 5 15H-5C-7 15 -12 10 -12 0Z", ["#7a8f98", "#cfdcd2", "#fffdf0", "#ffffff"], { edge: 1.5 });
			line(c, "M12 3q9 2 4 8q-3 3 -7 1", 2.2);
			line(c, "M-8 5q4 4 8 0t8 0", 1.3, "#3f7ea0");
		});
	},
	jelly(c) {
		solid(c, "M-15 0C-16 -6 -13 -8 -11 -8C-12 -14 -8 -15 -6 -15C-6 -21 6 -21 6 -15C9 -15 12 -13 11 -8C14 -8 16 -5 15 0Z", ["#6a2c14", "#c06a34", "#f0a868", "#ffe6c4"], { flow: () => 1.57, edge: 1.5 });
		line(c, "M-6 -14L-8 -1M0 -17V-1M6 -14L8 -1", 1);
	},
	none() {},
};
  // Drawn facing left. bow tips it forward.
  // prettier-ignore
  function duck(c, x, y, s, hat, bow = 0, flip = false, asleep = false) {
	risen(c, y, () => put(
		c,
		x,
		y,
		0,
		s,
		() => {
			c.translate(4, 0);
			c.rotate(-bow * 0.5);
			c.translate(-4, 0);
			sprite(c, `duck ${hat} ${asleep}`, [-44, -76, 88, 84], (p) => {
				solid(p, "M-20 -6C-24 -24 -8 -30 6 -27C16 -26 28 -30 36 -34C36 -14 26 2 4 2C-8 2 -17 0 -20 -6Z", ["#2a1812", "#6f4a2e", "#b98f5c", "#efdcae"], { gap: 2, len: 8 });
				solid(p, "M-4 -20C8 -26 22 -20 28 -22C24 -8 8 -4 0 -8C-6 -12 -8 -16 -4 -20Z", ["#1d2a3a", "#4a6672", "#93ab9c", "#e6e8c8"], { gap: 1.8, len: 8 });
				line(p, "M4 -12q8 0 14 -5M8 -8q8 0 12 -5", 1.1);
				const q = asleep ? [10, 10] : [0, 0];
				p.translate(...q);
				if (!asleep) solid(p, "M-20 -8C-24 -22 -24 -30 -22 -36H-6C-6 -28 -4 -24 0 -20Z", ["#0f3a2e", "#1f6b4e", "#58a878", "#cfe8b0"], { gap: 1.8, len: 7 });
				solid(p, oval(-14, -40, 12, 11), ["#0f3a2e", "#1f6b4e", "#58a878", "#cfe8b0"], { gap: 1.8, len: 7 });
				solid(p, "M-23 -42C-32 -42 -38 -38 -39 -35C-34 -33 -28 -34 -23 -36Z", PUMPKIN, { edge: 1.4 });
				if (asleep) line(p, "M-20 -40q4 4 8 0", 1.6, "#eaf6d0");
				else {
					dot(p, oval(-17, -43, 3), "#fff6da");
					dot(p, oval(-17.6, -42.6, 1.7), INK);
				}
				if (!asleep) line(p, "M-21 -29Q-13 -25 -5 -29", 2.4, "#fff6da");
				p.translate(-13, -49);
				p.rotate(-0.08);
				HATS[hat](p);
			});
		},
		flip,
	));
}
  // prettier-ignore
  const ripple = (c, x, y, w, time, n = 3) => {
	c.save();
	c.strokeStyle = "#cfe6d8";
	c.lineCap = "round";
	for (let i = 0; i < n; i++) {
		c.globalAlpha = (0.55 - i * 0.14) * clamp((now.pop - 0.6) * 1.6);
		c.lineWidth = 2.2 - i * 0.5;
		const q = w * (0.5 + i * 0.16) + sin(time * 1.3 + i) * 3;
		c.beginPath();
		c.ellipse(x, y + i * 3, q, q * 0.09, 0, 0.15 * PI, 0.85 * PI);
		c.stroke();
	}
	c.restore();
};
  // prettier-ignore
  const shore = (c, y, seed) =>
	land(c, (x) => y - 34 - 26 * sin(x / 95 + seed) - 9 * sin(x / 33), TEAL.slice(0, 5), { top: y - 90, foot: y + 10, fall: 40, sun: 0.36, gap: 3.4, len: 16 });
  // prettier-ignore
  const lake = (c, seed, x, y, r) => {
	night(c, seed, "#2c7478", 0.3);
	if (r) K.moon(c, x, y, r);
};
  // A flat bundle of rushes: it would carry anybody.
  // prettier-ignore
  function raft(c, x, y, w) {
	risen(c, y + 20, () => put(c, x, y, 0, w / 200, () =>
		sprite(c, "raft", [-116, -20, 232, 52], (p) => {
			solid(p, "M-104 -6C-60 -14 60 -14 106 -7C112 4 104 16 92 18C40 26 -50 26 -92 18C-106 14 -110 2 -104 -6Z", ["#1c1a12", "#5a4a28", "#a88a48", "#e8cf8c", "#fff3c4"], { flow: () => 0.02, len: 26, gap: 2.4 });
			for (const q of [-66, 0, 66]) solid(p, `M${q - 6} -11Q${q - 9} 6 ${q - 5} 23H${q + 5}Q${q + 9} 6 ${q + 6} -11Z`, RUST, { edge: 1.5 });
			line(p, "M-104 -4l-10 -6M-102 4l-13 2M106 -4l9 -7M104 6l11 3", 2.4, "#e8cf8c");
		}),
	), 0.4);
}
  // Where to stand to be slept on: x, size, and how many more bundles
  // prettier-ignore
  const LEAN = { whale: [432, 262, 2], serpent: [428, 250, 1], snail: [440, 240, 1], swan: [446, 220, 2], moth: [448, 212, 0], stag: [416, 214, 1] },
	turns = new WeakMap();
  // prettier-ignore
  art.swan = {
	1: {
		shape: K.arch,
		layers: [
			(c) => {
				lake(c, 71, 300, 104, 40);
			},
			(c) => {
				// Everybody could see it from everywhere.
				shore(c, 344, 1.5);
				for (const [x, y, w] of [[64, 332, 30], [108, 338, 26], [146, 336, 22], [186, 342, 20], [540, 332, 30], [494, 338, 26], [456, 336, 22], [418, 342, 20]]) {
					const h = w * 0.9;
					solid(c, `M${x - w / 2} ${y}V${y - h}H${x + w / 2}V${y}Z`, STONE.slice(0, 4), { flow: () => 0, edge: 1.4 });
					solid(c, `M${x - w * 0.64} ${y - h + 2}L${x} ${y - h - w * 0.62}L${x + w * 0.64} ${y - h + 2}Z`, ["#1c1a26", "#5a2a34", "#a34a3c", "#e2915c"], { edge: 1.4 });
					for (const q of [-0.22, 0.22]) dot(c, `M${x + q * w - w * 0.11} ${y - h * 0.32}v${-h * 0.36}h${w * 0.22}v${h * 0.36}z`, "#ffcf6a");
				}
				water(c, "M-40 342H640V612H-40Z", GLASS, 300, { box: [-40, 342, 680, 270], spread: 92 });
				for (const x of [64, 108, 146, 186, 418, 456, 494, 540]) water(c, `M${x - 7} 346H${x + 7}L${x + 11} 384H${x - 11}Z`, ["#0d2a35", "#5a4a3a", "#e8a53c", "#ffe08a"], x, { edge: 0, spread: 20, base: 0.05 });
				// Lily pads, at a respectful distance
				for (const [x, y, w] of [[96, 470, 34], [150, 494, 26], [508, 478, 36], [448, 502, 24]]) {
					solid(c, `M${x} ${y}L${x + w} ${y - w * 0.1}A${w} ${w * 0.3} 0 1 1 ${x + w * 0.7} ${y - w * 0.22}Z`, REED, { edge: 1.8, light: [0.2, -0.6, 0.7] });
				}
				hush(c, 300, 350, 210, 410, "#041018");
			},
		],
		sky: (c, cast, show) => K.moonlit(c, show, 300, 104, 40),
		live(c, { hero }, show) {
			const t = show.time,
				s = K.since(show, "ducks"),
				look = max(poked(show, "ducks", 1.8) * abs(sin(s * 4)), 0);
			beam(c, "M262 120H338L520 500H80Z", 300, 270, 330, 0.2 + 0.02 * sin(t));
			K.stand(c, hero, K.at(316, 482, 372), show, "hero", 0.4);
			ripple(c, 318, 458, 290, t, 4);
			glint(c, 235, 158, 17, 0.5 + 0.5 * sin(t * 1.6));
			// The stalls
			[[120, 556, true], [196, 574, true], [412, 574], [486, 554]].forEach(([x, y, flip], i) => {
				duck(c, x, y + sin(t * 1.3 + i) * 2, 1.05, "none", look * 0.6 - 0.12, flip);
				ripple(c, x, y + 2, 64, t + i, 2);
			});
			near(c, show, "s w1", (p) => {
				reeds(p, -16, 52, 612, 300, 31, REED, 0.06);
				reeds(p, 552, 620, 612, 300, 34, REED, -0.06);
			});
		},
		spots: { hero: [316, 330, 130], ducks: [300, 560, 62], moon: [300, 104, 44] },
		says: { ducks: ["Three weeks."] },
	},
	2: {
		shape: K.square,
		layers: [
			(c) => lake(c, 9, 506, 112, 44),
			(c) => {
				shore(c, 262, 1);
				castle(c, 92, 214, 0.74);
				water(c, "M-40 256H640V612H-40Z", GLASS, 500, { box: [-40, 256, 680, 356], spread: 74 });
				halo(c, 300, 300, 240, "#4f9490", 0.3, "source-atop");
				hush(c, 310, 300, 250, 440, "#041018");
			},
		],
		sky: (c, cast, show) => K.moonlit(c, show, 506, 112, 44),
		live(c, { hero }, show) {
			const X = 296,
				Z = 338,
				G = 340,
				line_ = G - 0.075 * Z,
				t = show.time,
				// Too far one way, put right, too far the other
				slip = show.still ? 0.2 : sin(t * 0.9) * 0.2 * (0.6 + 0.4 * sin(t * 0.37)),
				box = [-Z / 2, -Z / 2, Z, Z];
			duck(c, 516, 316 + sin(t * 1.4) * 2, 0.92, "buttercup", shake(show, "duck", 1, 9) * 0.3);
			ripple(c, 514, 318, 66, t);
			// The water tells the truth.
			const glass = sprite(c, "mirror", box, (p) => {
				p.scale(1, -1); // as water has it
				bare(() => Creatures.perform(p, hero.id, 0, 0, Z, K.ink(hero), 0));
				put(p, (-88 * Z) / 400, (-117 * Z) / 400, -0.62, 1, () => crown(p, 0, 0, 52));
				p.globalCompositeOperation = "source-atop";
				p.fillStyle = "#0d3540";
				p.globalAlpha = 0.42;
				p.fillRect(...box);
			}, false);
			const wet = glass.height * 0.825,
				n = 60,
				top = glass.height - wet,
				h = wet / n,
				tall = (h * 0.84 * Z) / glass.height;
			flat(
				c,
				(p) => {
					for (let i = 0; i < n; i++) p.drawImage(glass, 0, top + i * h, glass.width, h + 1, sin(i * 0.62 - t * 1.7) * (1 + (5.5 * i) / n) - Z / 2, line_ + i * tall + 1, Z, tall * 1.3);
				},
				() => {
					c.translate(X, 0);
					c.globalAlpha = 0.72 * from(show, 0.5, 1.5);
				},
			);
			bare(() => K.stand(c, hero, K.at(X, G, Z), show, "hero", 0.4));
			const [hx, hy] = brow(hero, X, G, Z, show, "hero"),
				s = K.since(show, "crown"),
				spin = s < 1.1 ? ease(s / 1.1) * PI * 2 : 0;
			if (K.spring(show.pop, 0.4) > 0.5)
				put(c, hx + slip * 40, hy + abs(slip) * 12 - (s < 1.1 ? sin((s / 1.1) * PI) * 60 : 0), slip * 1.25 + spin, 1, () => crown(c, 0, 0, 46));
			ripple(c, X + 6, line_ + 2, 250, t, 4);
			near(c, show, "s w2", (p) => {
				p.save();
				reeds(p, -14, 70, 606, 330, 11, REED, 0.05);
				reeds(p, 552, 624, 606, 360, 8, REED, -0.08);
				p.restore();
			});
		},
		spots: { crown: [226, 96, 34], duck: [512, 290, 40], hero: [300, 215, 130], moon: [506, 112, 46], castle: [92, 180, 50] },
		says: { crown: ["Correct."], duck: ["Quack. I mean, hello."], castle: ["Has anyone seen it?"] },
	},
	3: {
		shape: K.square,
		layers: [
			(c) => {
				lake(c, 27, 440, 82, 40);
			},
			(c) => {
				shore(c, 330, 4);
				water(c, "M-40 326H640V612H-40Z", GLASS, 440, { box: [-40, 326, 680, 286], spread: 110 });
				// A landing for small boats and large hats
				shade(c, 442, 548, 132, 16, 0.5);
				solid(c, "M330 484H556L574 556H314Z", STONE, { flow: () => 0, light: [-0.2, -0.3, 0.8], gap: 3 });
				line(c, "M320 520H565M372 484L364 520M440 484V520M510 484L518 520M340 520L334 556M404 520L400 556M478 520L482 556", 2, "#0d2029");
				solid(c, "M318 484Q440 470 568 484L562 496Q440 484 324 496Z", STONE, { flow: () => 0, tone: () => 0.3 });
				hush(c, 380, 330, 220, 430, "#041018");
			},
		],
		sky: (c, cast, show) => K.moonlit(c, show, 440, 82, 40),
		live(c, { hero, pal }, show) {
			const t = show.time;
			beam(c, "M404 90L476 90L580 492H316Z", 440, 250, 330, 0.3 + 0.02 * sin(t));
			const S = [186, 520, 292],
				P = [440, 486, 252];
			bare(() => {
				K.stand(c, hero, K.at(...S), show, "hero", 0.3, { flip: true });
				K.stand(c, pal, K.at(...P), show, "pal", 0.5);
			});
			ripple(c, 184, 500, 200, t, 4);
			// It goes across once by itself, and after that when it is poked.
			let side = 1,
				go = show.still ? 1 : clamp((show.pop - 1.4) / 1.1);
			if (show.pokes?.crown) {
				const m = turns.get(show.pokes) || { at: -1, side: 1 };
				if (m.at !== show.pokes.crown.at) [m.at, m.side] = [show.pokes.crown.at, 1 - m.side];
				turns.set(show.pokes, m);
				side = m.side;
				go = clamp(K.since(show, "crown") / 0.9);
			}
			const A = [...brow(hero, ...S, show, "hero", true), 50],
				B = [...brow(pal, ...P, show, "pal"), 58],
				[f, g] = side ? [A, B] : [B, A],
				e = ease(go),
				at = [0, 1, 2].map((i) => f[i] + (g[i] - f[i]) * e);
			if (show.still || show.pop > 1) crown(c, at[0], at[1] - sin(go * PI) * 96, at[2], sin(go * PI) * 0.5 * (side ? 1 : -1) + (go === 1 ? sin(t * 1.1) * 0.03 : 0));
			const since = side && !show.pokes?.crown ? show.pop - 2.5 : K.since(show, "crown") - 0.9;
			if (since > 0 && since < 0.9)
				for (let i = 0; i < 9; i++) {
					const a = PI + (i / 8) * PI,
						q = 34 + since * 46;
					glint(c, g[0] + cos(a) * q, g[1] - 12 + sin(a) * q, 11, 1 - since / 0.9);
				}
			duck(c, 268, 578 + sin(t * 1.4) * 2, 0.95, "thimble", shake(show, "duck", 1, 9) * 0.3);
			near(c, show, "s w3", (p) => {
				reeds(p, -24, 66, 610, 540, 15, REED, 0.09);
				reeds(p, 556, 628, 610, 500, 18, REED, -0.11);
				reeds(p, 60, 150, 616, 130, 21, REED, 0.05);
			});
		},
		spots: { duck: [262, 552, 34], crown: [410, 330, 46], hero: [186, 420, 112], pal: [440, 410, 100], moon: [440, 82, 42] },
		says: { crown: ["Correct on everybody."], duck: ["I’m taking notes."] },
	},
	4: {
		shape: K.arch,
		layers: [
			(c) => {
				land(c, () => -10, REED.slice(0, 4), { top: -10, fall: 900, sun: 0.08, gap: 5, lit: (x, y) => 0.24 * spot(300, 200, 330)(x, y) - 0.04 + 0.06 * sin(x / 40 + y / 27) });
				const r = rng(6);
				for (let i = 0; i < 44; i++) {
					const a = r() * 6.28,
						x = 300 + cos(a) * (268 + r() * 50),
						y = 340 + sin(a) * (206 + r() * 80);
					if (abs(x - 300) < 110 && y < 210) continue;
					shade(c, x + 6, y + 7, 17, 12, 0.4);
					solid(c, blob(x, y, 13 + r() * 9, 11 + r() * 7, 9, 0.2, i + 2), ["#08160f", "#15332a", "#2f5a40", "#6f8c52"], { gap: 2.6, len: 8, mess: 0.7, edge: 1.5 });
				}
				solid(c, blob(300, 348, 252, 196, 15, 0.05, 3), STONE.slice(0, 4), { gap: 4, flow: (x, y) => atan2((y - 348) * 1.6, x - 300) + PI / 2, light: [0, -0.3, 0.7] });
				hatch(c, oval(300, 346, 236, 180), GLASS, {
					box: [60, 160, 480, 370], gap: 4, len: 26, base: 0.42, edge: 2.6,
					flow: (x, y) => 0.05 * sin(x / 40 + y / 30),
					tone: (x, y) => 0.36 + 0.12 * sin(y / 6 + sin(x / 60) * 2) + 0.36 * spot(310, 300, 120, 1.1)(x, y) - 0.24 * spot(300, 530, 200, 2)(x, y),
				});
				// Laps already done
				for (const [q, w, a] of [[0.7, 4, 0.3], [0.65, 2, 0.6], [0.75, 1.6, 0.5]]) {
					c.save();
					c.globalAlpha = a;
					c.lineWidth = w;
					c.strokeStyle = "#fbf8e2";
					c.setLineDash([90, 14, 34, 9]);
					c.beginPath();
					c.ellipse(300, 348, 236 * q, 180 * q, 0.03, 0, 7);
					c.stroke();
					c.restore();
				}
				hush(c, 300, 340, 220, 410, "#041018");
			},
			(c) => {
				castle(c, 300, 178, 0.92);
				const r = rng(4);
				for (let i = 0; i < 30; i++) {
					const a = 0.5 + (i / 30) * 5.4 - 0.9;
					if (sin(a) < -0.72) continue;
					const x = 300 + cos(a) * 244,
						y = 354 + sin(a) * 186;
					if (y > 480 && x > 200 && x < 470) continue;
					for (let j = 0; j < 3; j++) blade(c, x + (r() - 0.5) * 22, y + 8, 26 + r() * 26, (r() - 0.5) * 24, 2.6, REED, i * 3 + j);
				}
				// Something in the reeds has a scarf.
				put(c, 22, 372, 0.1, 0.66, () => {
					c.translate(128, 128);
					Scene.kit.fox(c, { part: "scarf0" });
				});
				reeds(c, 62, 104, 424, 74, 12);
			},
		],
		live(c, { hero, pal }, show) {
			const t = show.time,
				turn = show.still ? 0 : sin(t * 0.32) * 0.2,
				on = (a) => [300 + cos(a) * 158, 340 + sin(a) * 118],
				[hx, hy] = on(2.36 + turn),
				[px, py] = on(-0.62 + turn),
				far = () => {
					raft(c, px, py + 8, 178);
					ripple(c, px, py + 20, 170, t, 3);
					bare(() => K.stand(c, pal, K.at(px, py + 6, 166), show, "pal", 0.6));
					const [bx, by] = brow(pal, px, py + 6, 166, show, "pal");
					if (show.still || show.pop > 1.3) {
						crown(c, bx, by, 42, sin(t * 0.9) * 0.05);
						glint(c, bx + 9, by - 24, 12, max(0, sin(t * 1.7)) ** 4 + (show.still ? 0.8 : 0));
					}
				};
			far();
			bare(() => K.stand(c, hero, K.at(hx, hy + 22, 176), show, "hero", 0.4));
			ripple(c, hx, hy + 13, 130, t, 4);
			// The nearest bows first, and then it goes along the line.
			["jelly", "teacup", "thimble"].forEach((hat, i) => {
				const q = show.still ? (2 - i) * 0.45 : max(poked(show, "ducks", 2.4) * sin(clamp(K.since(show, "ducks") * 1.4 - i * 0.3) * PI), max(0, sin(t * 0.9 - i * 0.55)) ** 3);
				shade(c, 296 + i * 66, 543 - i * 6, 26, 5);
				duck(c, 294 + i * 66, 542 - i * 6, 0.95, hat, q);
			});
		},
		spots: { ducks: [356, 510, 72], hero: [188, 384, 74], pal: [428, 236, 78], castle: [300, 110, 60] },
		says: { ducks: ["Your Majesties."], castle: ["Has anyone seen it?"] },
	},
	5: {
		shape: K.square,
		stars: [404, 188, 296],
		layers: [
			(c) => {
				lake(c, 47);
				halo(c, 404, 190, 240, "#1f5a60", 0.4);
			},
			(c) => {
				shore(c, 448, 2.4);
				water(c, "M-40 446H640V612H-40Z", GLASS, 350, { box: [-40, 446, 680, 166], spread: 130 });
				for (const [x, w] of [[60, 16], [112, 20], [166, 14]]) water(c, `M${x - w} 462H${x + w}L${x + w * 1.6} 540H${x - w * 1.6}Z`, ["#0d2a35", "#5a4a3a", "#e8a53c", "#ffe08a"], x, { edge: 0, spread: 30, base: 0.05 });
				solid(c, "M-40 470C40 440 180 436 262 462C200 482 40 486 -40 484Z", TEAL.slice(0, 5));
				halo(c, 108, 390, 170, "#ffb45a", 0.32, "source-atop");
				castle(c, 104, 460, 1.02, true);
				hush(c, 330, 320, 280, 480, "#041018");
			},
		],
		sky(c, cast, show) {
			starry(c, cast, show, this.stars, 0.42);
			// The notice: a thin gold frame, put up with four stars
			const q = from(show, 0.7, 2);
			c.save();
			c.globalAlpha = q;
			for (const [w, col, i] of [[7, "#071820", 0], [3.4, "#e8a53c", 0], [1.2, "#fff3c4", 0], [1.2, "#e8a53c", 8]]) line(c, `M${38 + i} ${40 + i}H${562 - i}V${346 - i}H${38 + i}Z`, w, col);
			for (const [x, y] of [[38, 40], [562, 40], [38, 346], [562, 346]]) dot(c, Creatures.spark(x, y, 17), "#fff6da");
			c.restore();
			c.globalAlpha = q;
			letters(c, "WANTED", 153, 97, 38, 190, "#071820");
			letters(c, "WANTED", 151, 95, 38, 190, "#ffd566");
			c.globalAlpha = 1;
			K.signature(c, cast.name, 152, 186, 196, show.progress);
			K.meteor(c, show);
		},
		far(c, cast, show) {
			// Everybody has been told to look, and is looking.
			const t = show.time,
				hurry = 1 + 2 * poked(show, "castle", 2.6);
			[[10, 470, 34, 1], [70, 474, 40, -1], [150, 470, 44, 1], [214, 464, 26, -1]].forEach(([x, y, w, d], i) => {
				const a = t * 0.55 * d + i * 1.9 + sin(t * 0.8 * hurry) * (hurry - 1) * 0.2,
					px = x + sin(a) * w,
					hop = abs(sin(t * 4 + i)) * 2.4 * (show.time ? 1 : 0);
				put(c, px, y - hop, sin(t * 4 + i) * 0.05, 1, () => {
					const face = cos(a) * d > 0 ? 1 : -1;
					sprite(c, `guard ${i % 2}`, [-14, -40, 28, 44], (p) => {
						solid(p, "M-7 2L-5 -20Q0 -25 5 -20L7 2Z", i % 2 ? RUST : ["#1c2440", "#3a4c80", "#7d92bc", "#dfe6f4"], { edge: 1.4 });
						solid(p, oval(0, -27, 5.4), ["#a8704c", "#e6b08c", "#ffe2c4"], { edge: 1.4 });
						solid(p, "M-7 -29Q0 -42 7 -29Z", STONE, { edge: 1.4 });
					});
					if (i === 2) {
						// The cushion, and a volunteer
						solid(c, "M-20 -34Q0 -28 20 -34Q24 -26 20 -20Q0 -24 -20 -20Q-24 -26 -20 -34Z", RUST, { edge: 1.4, box: [-24, -36, 48, 18] });
						duck(c, 0, -32, 0.42, "none");
					} else {
						K.glow(c, 10 * face, -14, 26, 0.8);
						Scene.kit.lantern(c, 10 * face, -20, 0.42, 1);
					}
				});
			});
		},
		live(c, { hero, pal }, show) {
			const t = show.time;
			// As innocent as possible, behind one reed
			K.stand(c, hero, K.at(268, 556, 122), show, "hero", 0.5, { flip: true });
			ripple(c, 268, 547, 92, t);
			raft(c, 372, 548, 142);
			bare(() => K.stand(c, pal, K.at(372, 547, 128), show, "pal", 0.7));
			risen(c, 590, () => sprite(c, "one reed", [290, 420, 60, 180], (p) => {
				reeds(p, 312, 330, 588, 130, 4);
			}));
			put(c, 0, sin(t * 1.1) * 2, 0, 1, () => {
				fox(c, 512, 548, 0.56, show, true);
				risen(c, 580, () => sprite(c, "boat", [420, 520, 180, 70], (p) => {
					solid(p, "M432 530C480 544 548 544 592 524C588 560 570 576 544 578H474C450 574 438 556 432 530Z", WOOD, { flow: (x) => 0.1 - (x - 510) * 0.002 });
					line(p, "M440 546C486 558 546 558 586 542M450 562C490 570 544 570 576 560", 1.5, "#25110e");
				}));
			});
			ripple(c, 510, 578, 150, t);
		},
		spots: { castle: [104, 390, 70], fox: [512, 480, 60], hero: [262, 516, 44], pal: [372, 496, 52] },
		says: { castle: ["Have you seen it?"] },
	},
	6: {
		shape: K.round,
		layers: [
			(c) => {
				lake(c, 63);
				wash(c, ["#04101a", "#04101a"], 0, 600, "source-over", 0.36);
				dot(c, Creatures.spark(206, 118, 17), "#fff6da");
			},
			(c) => {
				shore(c, 318, 5);
				water(c, "M-40 314H640V612H-40Z", GLASS.slice(0, 5), 206, { box: [-40, 314, 680, 298], spread: 26 });
				halo(c, 340, 420, 230, "#2f6e74", 0.4, "source-atop");
				hush(c, 320, 380, 190, 340, "#020a12");
			},
		],
		live(c, { hero, pal }, show) {
			const t = show.time,
				breath = sin(t * 0.8),
				slip = show.still ? 0.4 : max(0, sin(t * 0.8 + 0.6)) ** 2;
			glint(c, 206, 396, 13 * from(show, 0.6, 1.4), 0.7 + 0.2 * sin(t * 1.3));
			// Low friends get another bundle, so that everyone can be leaned on.
			const [px, size, more] = LEAN[pal.id] || [434, 226, 0],
				deck = 474 - more * 24;
			for (let i = 0; i <= more; i++) raft(c, px + 8 - i * 4, 476 - i * 24, 206 - i * 10);
			bare(() => K.stand(c, pal, K.at(px, deck - slip * 4, size), show, "pal", 0.3, { flip: /stag|swan/.test(pal.id) }));
			put(c, 250, 500, 0.12 + breath * 0.008, 1, () => {
				c.translate(-250, -500);
				bare(() => doze(c, hero, 250, 500 - K.stance(hero) * 292.37, 292.37, show, true));
				const [x, y] = headOf(hero, 250, 500, 292, true),
					g = poked(show, "crown", 1.4);
				crown(c, x + slip * 3, y + 3 + slip * 2, 44, 0.05 + slip * 0.12);
				glint(c, x + 12, y - 22, 15, max(g, 0.5 * max(0, sin(t * 0.9)) ** 6));
			});
			ripple(c, 252, 484, 220, t, 4);
			// Ducks in a row, and what they wore, put neatly in front
			["buttercup", "thimble", "teacup"].forEach((hat, i) => {
				const x = 212 + i * 84;
				duck(c, x, 552 + sin(t * 0.8 + i) * 1.2, 0.86, "none", 0, false, true);
				put(c, x - 40, 556, 0, 0.8, () => sprite(c, `hat ${hat}`, [-20, -26, 40, 32], (p) => HATS[hat](p)));
			});
			zed(c, show, 300, 196);
		},
		spots: { crown: [338, 260, 30], ducks: [296, 536, 92], hero: [240, 400, 110], pal: [470, 400, 76] },
		says: { crown: ["Don’t tell the castle."], ducks: ["Zzz. Quack."] },
	},
};

  /* ---------- the koi: up, and then what there is after up ---------- */
  // prettier-ignore
  const FALLS = ["#3d0f1c", "#8a2426", "#d24d34", "#f2936a", "#ffe2c8"],
	GREEN = ["#0a2826", "#1c564c", "#46957a", "#9fd3a4", "#f0f6d8"],
	SILVER = ["#111728", "#28344e", "#4c5f7e", "#8596ac", "#d3dadb"],
	CLIFF = ["#120c18", "#2a1a2a", "#51303c", "#8a5650", "#dba17a"],
	TOPROCK = ["#0c0b16", "#231f31", "#4c4359", "#8b7680", "#e6c9ac"];
  // Falling water: a long strip of cuts that joins itself, let down behind a cut-out.
  // prettier-ignore
  function stream(c, d, [x, y, w, h], key, inks, time, speed = 90) {
	const strip = (p) => {
		const r = rng(5),
			ink = ramp(inks),
			b = new Bins();
		p.fillStyle = ink(0.42);
		p.fillRect(0, 0, 160, 200);
		for (let i = 0; i < 520; i++) {
			const px = r() * 164 - 2,
				py = r() * 200,
				t = 0.5 + 0.2 * sin(px / 7.5) + 0.14 * sin(px / 23) + (r() - 0.5) * 0.34,
				l = 24 + r() * 46,
				k = b.get(ink(Math.round(clamp(t) * 9) / 9));
			for (const o of [0, -200]) cut(k, px, py + o, 1.57, l, 1.1 + r() * 0.7, 0);
		}
		b.flush(p);
	};
	const s = sprite(c, `strip ${key}`, [0, 0, 160, 200], strip, false),
		run = ((time * speed) % 200) - 200;
	c.save();
	c.clip(d);
	for (let yy = y + run; yy < y + h; yy += 200) if (yy > y - 200) c.drawImage(s, x, yy, w, 200.6);
	// Rounder at the edges
	const g = c.createLinearGradient(x, 0, x + w, 0);
	g.addColorStop(0, `${inks[0]}dd`);
	g.addColorStop(0.2, `${inks[0]}00`);
	g.addColorStop(0.8, `${inks[0]}00`);
	g.addColorStop(1, `${inks[0]}dd`);
	c.fillStyle = g;
	c.fillRect(x, y, w, h);
	c.restore();
	c.strokeStyle = INK;
	c.lineWidth = 2;
	c.lineJoin = "round";
	c.stroke(d);
}
  // White water, in scallops
  // prettier-ignore
  function foam(c, x, y, w, s, inks, key, time) {
	const lift = sin(time * 2.4 + x) * 1.4 * (time ? 1 : 0);
	put(c, x, y + lift, 0, 1, () =>
		sprite(c, `foam ${key} ${w}`, [-w / 2 - 12, -26 * s, w + 24, 48 * s], (p) => {
			for (let j = 0; j < 2; j++) {
				const n = Math.max(3, Math.round(w / (19 * s))) + j,
					q = (w + 14 - j * 4) / n;
				let d = `M${-w / 2 - 7 + j * 2} ${j * 8 * s}`;
				for (let i = 0; i < n; i++) d += `a${q * 0.52} ${(8 + ((i * 5) % 6)) * s} 0 0 1 ${q} 0`;
				solid(p, `${d}q-2 ${13 * s} -14 ${12 * s}H${-w / 2 + 7}q-12 ${1 * s} -14 ${-12 * s}Z`, [inks[1], inks[2], inks[3], inks[4], "#fffdf4"], { mess: 0.8, gap: 2.2, len: 8, edge: 1.7, tone: () => 0.12 });
			}
		}),
	);
}
  // One ledge behind, always. Rope, axe, hat.
  // prettier-ignore
  function newt(c, x, y, s, o = {}) {
	risen(c, y + 20, () => put(c, x, y, o.a || 0, s, () =>
		sprite(c, `newt ${o.tool} ${!!o.low}`, [-34, -84, 78, 120], (p) => {
			const N = ["#17301c", "#3d7a3c", "#7fb84e", "#dcea94"],
				leg = (d) => {
					line(p, d, 7);
					line(p, d, 4, "#5f9c48");
				};
			solid(p, limb([[2, -6], [8, 6], [4, 18], [-8, 26], [-20, 24], [-26, 16]], 7, 0.6), N, { edge: 2 });
			leg("M8 -8q12 2 14 10M6 -28q14 -4 18 -14");
			solid(p, "M-6 0C-12 -14 -8 -32 -4 -40C4 -46 12 -40 13 -30C14 -16 12 -4 6 2Q0 5 -6 0Z", N, { edge: 2 });
			solid(p, "M-4 -4C-8 -14 -5 -28 -1 -36C4 -34 6 -14 2 -2Z", ["#a8582c", "#e8944a", "#ffcf84", "#fff0c4"], { edge: 0, gap: 1.8 });
			leg("M-6 -8q-12 4 -13 12M-6 -30q-12 -4 -15 -14");
			solid(p, "M-14 -44C-20 -56 -8 -64 4 -62C16 -62 20 -50 14 -42C6 -36 -8 -36 -14 -44Z", N, { edge: 2 });
			if (!o.low) {
				dot(p, oval(-7, -52, 4) + oval(6, -53, 4), "#fffdf0");
				line(p, oval(-7, -52, 4) + oval(6, -53, 4), 1.3);
				dot(p, oval(-7, -53.4, 2) + oval(6, -54.4, 2), INK);
			}
			line(p, "M-8 -43q6 5 14 0", 1.5);
			p.translate(0, o.low ? 8 : 0);
			solid(p, "M-15 -58C-14 -74 14 -76 16 -59Q0 -66 -15 -58Z", RUST, { edge: 2, gap: 1.8 });
			solid(p, "M-17 -56Q0 -66 18 -57L17 -52Q0 -60 -16 -51Z", CREAM, { edge: 1.6 });
			solid(p, blob(1, -76, 5.5, 5.5, 7, 0.3), CREAM, { edge: 1.4 });
			p.translate(0, o.low ? -8 : 0);
			line(p, "M-9 -18Q2 -12 13 -18", 3.4);
			line(p, "M-9 -18Q2 -12 13 -18", 1.8, "#f1dcae");
			if (o.tool === "axe") {
				line(p, "M20 -30L30 -58", 5);
				line(p, "M20 -30L30 -58", 2.8, "#d09a54");
				solid(p, "M20 -64Q32 -66 42 -54Q32 -60 27 -56Z", SNOW, { edge: 1.6 });
			}
			if (o.tool === "flag") {
				line(p, "M25 -22V-70", 4);
				line(p, "M25 -22V-70", 2, "#f1dcae");
				solid(p, "M26 -70Q34 -74 43 -66Q36 -60 26 -58Z", RUST, { edge: 1.5 });
			}
		}),
	));
}
  // prettier-ignore
  const height = (c, seed, hue = "#3b4470") => night(c, seed, hue, 0.35);
  // The flat rock at the top of everything
  // prettier-ignore
  const slab = (c, d, o = {}) => solid(c, d, TOPROCK, { flow: (x, y) => 0.06 * sin(x / 30 + y / 9), gap: 3.4, len: 24, light: [0.1, -0.85, 0.4], edge: 2.6, ...o });
  // From up here even the clouds are down there.
  // prettier-ignore
  function clouds(c, y, seed) {
	const r = rng(seed),
		M = ["#0f1430", "#1e2a56", "#3d5286", "#7d94bc", "#d8e2ea"];
	for (const [x, h, w] of [[70, 74, 90], [236, 44, 70], [520, 92, 110]])
		solid(c, `M${x - w} ${y + 40}L${x - w * 0.3} ${y - h * 0.62}L${x - 6} ${y - h}L${x + 10} ${y - h * 0.86}L${x + w * 0.5} ${y - h * 0.3}L${x + w} ${y + 40}Z`, M.slice(0, 4), { flow: (px) => (px < x ? -1 : 1), light: [0.7, -0.5, 0.3], tone: () => -0.12 });
	for (let j = 0; j < 3; j++) {
		let d = `M-40 640V${y + 6 + j * 22}`;
		for (let x = -40; x < 650; ) {
			const q = 44 + r() * 58;
			d += `a${q * 0.55} ${q * 0.36} 0 0 1 ${q} 0`;
			x += q;
		}
		solid(c, `${d}V640Z`, M, { box: [-40, y - 30 + j * 22, 740, 90], gap: 3, len: 14, mess: 0.6, tone: (px, py) => 0.04 - (py - y - j * 22) / 60, edge: 1.8 });
	}
}
  // prettier-ignore
  const tally = (n, x, y) => {
	const out = [];
	for (let i = 0; i < n; i++) out.push(i % 5 === 4 ? `M${x + ((i / 5) | 0) * 50 - 5} ${y + 20}L${x + ((i / 5) | 0) * 50 + 35} ${y + 3}` : `M${x + ((i / 5) | 0) * 50 + (i % 5) * 10} ${y}l${(i * 3) % 4 - 2} 23`);
	return out;
};
  // prettier-ignore
  function fern(c, x, y, h, lean) {
	for (const [k, l, q] of [[-1, 0.7, 5], [1, 0.8, 6], [-0.4, 1, 7]]) {
		const pts = [];
		for (let i = 0; i <= 30; i++) {
			const t = i / 30,
				a = -1.57 + (lean + k * 0.3) * (0.4 + t * 2.4),
				[px, py] = pts.at(-1) || [x, y];
			pts.push([px + (cos(a) * h * l) / 30, py + (sin(a) * h * l) / 30]);
		}
		for (let i = 4; i < 30; i++) {
			const [px, py] = pts[i],
				a = atan2(py - pts[i - 1][1], px - pts[i - 1][0]),
				long = h * 0.24 * sin(min(1, 1.12 - i / 30) * 2.4) * l;
			for (const e of [-1, 1]) {
				const b = a + e * 1.15,
					ex = px + cos(b) * long,
					ey = py + sin(b) * long,
					d = `M${px} ${py}Q${px + cos(b - 0.35) * long * 0.6} ${py + sin(b - 0.35) * long * 0.6} ${ex} ${ey}Q${px + cos(b + 0.35) * long * 0.6} ${py + sin(b + 0.35) * long * 0.6} ${px} ${py}Z`;
				line(c, d, 2);
				dot(c, d, (i + (e > 0)) % 3 ? "#2f6a4c" : "#58935a");
				line(c, `M${px} ${py}L${px + (ex - px) * 0.8} ${py + (ey - py) * 0.8}`, 0.8, "#b9d08a");
			}
		}
		const d = limb(pts, q, 1);
		line(c, d, 2);
		dot(c, d, "#7f9f58");
	}
}
  // prettier-ignore
  const NINE = [];
  for (let i = 0; i < 9; i++) {
    // From the foot of the page to the top step
    const t = i / 8,
      h = 74 - 46 * t,
      last = NINE.at(-1);
    NINE.push({
      x: 300 + (i % 2 ? 1 : -1) * (34 - 24 * t) * (i ? 1 : 0.4),
      y: last ? last.y - last.h * 0.8 : 600,
      h,
      w: 262 - 176 * t,
    });
  }
  for (const f of NINE) {
    const { x, y, h, w } = f;
    f.d = new Path2D(
      `M${x - w * 0.44} ${y - h}Q${x} ${y - h - 7} ${x + w * 0.44} ${y - h}C${x + w * 0.5} ${y - h * 0.7} ${x + w * 0.49} ${y - h * 0.3} ${x + w * 0.52} ${y + 4}H${x - w * 0.52}C${x - w * 0.49} ${y - h * 0.3} ${x - w * 0.5} ${y - h * 0.7} ${x - w * 0.44} ${y - h}Z`,
    );
  }
  // prettier-ignore
  const drip = (c, x, y, r, color) => {
	const d = `M${x} ${y - r * 2}C${x + r * 1.5} ${y} ${x + r} ${y + r} ${x} ${y + r}C${x - r} ${y + r} ${x - r * 1.5} ${y} ${x} ${y - r * 2}Z`;
	line(c, d, 2.4);
	dot(c, d, color);
	dot(c, oval(x - r * 0.3, y, r * 0.28), "#ffffff");
};
  // prettier-ignore
  art.koi = {
	1: {
		shape: K.arch,
		layers: [
			(c) => {
				height(c, 77);
			},
			(c) => {
				for (const [q, list] of [[-1, [[60, 120, 74], [86, 230, 84], [40, 330, 92], [54, 450, 96], [30, 560, 104]]], [1, [[548, 110, 70], [520, 226, 84], [566, 320, 92], [548, 440, 96], [574, 556, 104]]]])
					for (const [x, y, r] of list) solid(c, blob(x, y, r, r * 0.78, 9, 0.12, x + y), CLIFF, { light: [-q * 0.8, -0.5, 0.35], gap: 3.2, len: 15, edge: 2.4, tone: () => -0.04 });
				for (const [x, y, w, h] of [[300, 40, 108, 60], [290, 122, 190, 80], [300, 226, 336, 420]]) solid(c, `M${x - w * 0.62} ${y + 6}Q${x} ${y - 20} ${x + w * 0.62} ${y + 6}V${y + h}H${x - w * 0.62}Z`, CLIFF, { gap: 3.2, light: [0, -0.8, 0.4] });
				fern(c, 58, 214, 84, -0.3);
				fern(c, 548, 408, 104, -0.34);
				hush(c, 300, 320, 220, 410, "#12060e");
			},
		],
		far(c, cast, show) {
			const t = show.time;
			// At the top of it, another; and at the top of that one, well.
			for (const [i, [x, y, w, h]] of [[300, 36, 96, 84], [290, 120, 168, 104], [300, 224, 304, 390]].entries()) {
				stream(c, new Path2D(`M${x - w * 0.47} ${y + 6}Q${x} ${y - 14} ${x + w * 0.47} ${y + 6}L${x + w * 0.53} ${y + h}H${x - w * 0.53}Z`), [x - w * 0.55, y - 14, w * 1.1, h + 14], "red", FALLS, t + i, 60 + i * 24);
				foam(c, x, y + h - 2, Math.round(w * 1.1), 0.6 + i * 0.2, FALLS, "red", t);
			}
			halo(c, 300, 370, 190, "#2a0a18", 0.55, "source-over");
			const q = 1 + poked(show, "water", 1.4);
			newt(c, 476, 548, 1, { tool: "axe" });
			for (let i = 0; i < 16; i++) {
				const a = PI + ((i + 0.5) / 16) * PI,
					f = show.time ? (t * 0.5 + (i * 0.37) % 1) % 1 : 0.35 + (i % 3) * 0.2;
				c.globalAlpha = 1 - f ** 2;
				drip(c, 304 + cos(a) * (60 + 90 * f) * (0.6 + q * 0.4), 556 + sin(a) * 120 * sin(f * PI) * q, 4 + (i % 3) * 1.6, "#ffe2c8");
				c.globalAlpha = 1;
			}
		},
		live(c, { hero }, show) {
			const t = show.time,
				up = show.still ? 0 : (1 - from(show, 0.4, 1.8)) * 330;
			// Up it goes.
			flat(c, (p) => Creatures.perform(p, hero.id, 0, 300, 392, K.ink(hero), t), () => {
				c.translate(306, 376 + up - sin(t * 0.9) * 9 - K.jump(K.since(show, "hero")));
				c.rotate(0.12 + sin(t * 0.9 + 0.8) * 0.05);
				c.translate(0, -300);
			});
			foam(c, 304, 566, 330, 1.7, FALLS, "spray", t);
		},
		spots: { hero: [306, 370, 130], newt: [476, 520, 38], water: [290, 160, 60] },
		says: { newt: ["After you."], water: ["And another."] },
	},
	2: {
		shape: K.arch,
		layers: [
			(c) => {
				// Nothing at all
				c.fillStyle = "#0b1030";
				c.fillRect(0, 0, 600, 600);
				hatch(c, "M-10 -10H610V610H-10Z", ["#0b1030", "#121a44", "#1d2c60", "#33508a"], { gap: 5, len: 34, edge: 0, tone: (x, y) => 0.12 + 0.5 * spot(300, 150, 180)(x, y) + 0.1 * sin(y / 9), flow: (x) => 0.0006 * (x - 300) });
			},
			(c) => {
				// The mountain the water comes down
				for (let i = 8; i >= 0; i--) {
					const { x, y, h, w } = NINE[i],
						r = rng(i + 3);
					for (const q of [-1, 1])
						for (let j = 2; j >= 0; j--) {
							const W = w * 0.5 + j * (54 - i * 3.4),
								rx = x + q * W,
								bw = 52 - i * 3 + r() * 14;
							solid(c, blob(rx, y - h * 0.42 + j * 13, bw, h * 0.74 + 8, 8, 0.12, i * 3 + j + (q > 0 ? 40 : 0)), CLIFF, { light: [-q * 0.75, -0.6, 0.3], gap: 2.8, len: 12, tone: () => -0.05 - j * 0.12, edge: 2 });
						}
					solid(c, `M${x - w * 0.6} ${y - h + 6}Q${x} ${y - h - 12} ${x + w * 0.6} ${y - h + 6}L${x + w * 0.56} ${y + 6}H${x - w * 0.56}Z`, CLIFF, { gap: 3 });
				}
				slab(c, "M214 240C206 226 226 220 246 220C280 214 330 214 362 220C384 222 392 230 384 242C366 258 330 262 298 262C262 262 226 256 214 240Z");
				hush(c, 300, 330, 260, 430, "#0a0614");
			},
		],
		sky(c, cast, show) {
			const q = poked(show, "sky", 1.6);
			if (q) K.glow(c, 300, 110, 220, q * 0.22);
		},
		far(c, cast, show) {
			for (let i = 0; i < 9; i++) {
				const { x, y, h, w, d } = NINE[i],
					hit = poked(show, `f${i}`, 1.3);
				stream(c, d, [x - w * 0.54, y - h - 6, w * 1.08, h + 12], "red", FALLS, show.time + i * 0.7, 70 - i * 4);
				foam(c, x, y - 2, Math.round(w * 1.12), 1 - i * 0.055, FALLS, "red", show.time);
				if (hit)
					for (let k = 0; k < 9; k++) {
						const a = PI + ((k + 0.5) / 9) * PI,
							t = 1.3 * (1 - hit);
						c.globalAlpha = hit;
						drip(c, x + cos(a) * w * 0.55 * (0.3 + t * 0.6), y - 8 + sin(a) * 46 * sin(min(1, t) * PI), 3.6 - i * 0.2, "#ffe2c8");
						c.globalAlpha = 1;
					}
			}
			const { x, y, w } = NINE[6];
			newt(c, x - w * 0.62, y - 10, 0.62, { tool: "axe" });
			line(c, `M${x - w * 0.6} ${y - 22}Q${x - w * 0.9} ${y + 30} ${NINE[5].x - NINE[5].w * 0.5} ${NINE[5].y - 14}`, 1.6, "#f1dcae");
		},
		live(c, { hero }, show) {
			K.stand(c, hero, K.at(300, 238, 202), show, "hero", 0.8);
		},
		spots: { hero: [300, 130, 74], ...Object.fromEntries(NINE.map(({ x, y, h, w }, i) => [`f${i}`, [x, y - h / 2, max(15, min(w * 0.5, h * 0.62))]])) },
		says: { sky: ["That’s all there is."], ...Object.fromEntries(NINE.map((f, i) => [`f${i}`, [`Number ${["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][i]}.`]])) },
	},
	3: {
		shape: K.square,
		layers: [
			(c) => {
				height(c, 19);
				halo(c, 306, 250, 280, "#3a4c9a", 0.5);
			},
			(c) => {
				clouds(c, 396, 5);
				// Two ways up
				for (const [q, x] of [[-1, 30], [1, 570]])
					for (let i = 0; i < 4; i++) solid(c, blob(x + q * (i % 2) * 22, 470 + i * 44, 74 - i * 5, 44, 8, 0.12, i + x), CLIFF, { light: [-q * 0.6, -0.6, 0.4], tone: () => -0.1 });
				slab(c, "M-40 470C20 452 110 448 200 450C300 444 420 446 500 450C560 450 600 458 640 470V520C560 536 548 612 500 640H100C60 600 40 536 -40 520Z", { tone: (x, y) => 0.3 * spot(300, 470, 260, 3)(x, y) - 0.05 });
				line(c, "M96 520q60 16 130 8M380 530q70 8 120 -8M250 566q50 8 100 0", 1.4, "#0a0a14");
				hush(c, 300, 330, 260, 450, "#080818");
			},
		],
		sky: (c, cast, show) => K.meteor(c, show),
		far(c, cast, show) {
			const t = show.time;
			stream(c, new Path2D("M-20 470C24 458 62 464 84 484C96 520 92 560 96 620H-20Z"), [-20, 456, 122, 170], "red", FALLS, t, 80);
			stream(c, new Path2D("M620 470C576 458 538 464 516 484C504 520 508 560 504 620H620Z"), [498, 456, 122, 170], "green", GREEN, t + 1, 80);
			foam(c, 26, 594, 140, 1, FALLS, "red", t);
			foam(c, 574, 594, 140, 1, GREEN, "green", t);
			// Nine, and eleven, and one that is under discussion
			const go = from(show, 2.4, 3.2),
				M = [...tally(9, 134, 496).map((d) => [d, "#ffb08a"]), ...tally(11, 336, 496).map((d) => [d, "#b9e6b4"])],
				at = K.since(show, "marks") * 9;
			M.forEach(([d, col], i) => {
				const lit = at > i && at < 34 ? min(1, (at - i) * 1.4) * clamp((34 - at) / 6) : 0;
				if (i === 19 && go < 1) {
					c.save();
					c.beginPath();
					c.rect(0, 490, 600, 32 * go);
					c.clip();
				}
				line(c, d, 5.4, "#07070f");
				line(c, d, 2.6 + lit * 2, lit ? "#fffdf0" : col);
				if (i === 19 && go < 1) c.restore();
			});
			put(c, 88, 474, -0.5, 0.86, () =>
				sprite(c, "axe", [-20, -30, 60, 80], (p) => {
					line(p, "M6 -8L22 40", 8);
					line(p, "M6 -8L22 40", 4.6, "#d09a54");
					solid(p, "M-16 0Q-2 -24 32 -10Q12 -12 4 -2Z", SNOW);
				}),
			);
		},
		live(c, { hero, pal }, show) {
			const t = show.time;
			K.stand(c, hero, K.at(180, 484, 306), show, "hero", 0.4);
			K.stand(c, pal, K.at(430, 484, 276), show, "pal", 0.6);
			for (let i = 0; i < 4; i++) {
				const q = show.time ? (t * 0.55 + i * 0.29) % 1 : 0.3 + i * 0.16;
				c.globalAlpha = 1 - q ** 4;
				drip(c, [120, 232, 176, 252][i], 340 + i * 14 + q * q * (130 - i * 14), 4.4, "#ffc4a0");
				c.globalAlpha = 1;
			}
		},
		spots: { marks: [300, 512, 70], left: [40, 540, 46], right: [560, 540, 46], hero: [180, 330, 122], pal: [430, 370, 112] },
		says: { marks: ["Nine. Eleven. Eleven?"], left: ["Steep."], right: ["Also steep."] },
	},
	4: {
		shape: K.square,
		layers: [
			(c) => {
				height(c, 31);
				halo(c, 300, 250, 300, "#3a4c9a", 0.5);
			},
			(c) => {
				clouds(c, 268, 8);
				slab(c, crest((x) => 308 + 10 * sin(x / 80 + 1) + ((x - 300) / 60) ** 2), {
					box: [-40, 290, 680, 322],
					gap: 5,
					len: 40,
					tone: (x, y) => 0.42 * spot(300, 474, 190, 1.4)(x, y) - 0.1 + 0.08 * sin(y / 13 + sin(x / 60)),
					flow: (x, y) => atan2(y - 300, x - 300) * 0.12,
				});
				for (const [x, y, r] of [[92, 398, 30], [506, 372, 24], [540, 560, 44], [214, 344, 14]]) slab(c, blob(x, y, r * 1.6, r * 0.7, 8, 0.12, x));
				line(c, "M130 330q40 30 20 60t60 30M420 336q-10 34 30 50t20 40", 1.6, "#07070f");
				// The dish the water keeps in
				slab(c, blob(300, 476, 104, 40, 14, 0.06, 4), { light: [0, 0.7, 0.4] });
				fern(c, 596, 604, 262, -0.36);
				hush(c, 300, 420, 200, 420, "#080818");
			},
		],
		far(c, cast, show) {
			const t = show.time,
				pop = poked(show, "puddle", 2);
			// Two threads. The rest is only more of them.
			stream(c, new Path2D("M222 474C150 482 120 508 84 540C50 566 20 566 -20 572V592C40 590 80 574 108 552C140 526 170 500 232 494Z"), [-20, 470, 254, 126], "red", FALLS, t, 30);
			stream(c, new Path2D("M378 474C440 478 452 520 494 540C540 560 580 540 620 548V568C580 562 540 584 484 560C440 540 430 500 370 494Z"), [366, 470, 254, 126], "green", GREEN, t, 30);
			dot(c, oval(300, 474, 86, 29), INK);
			halo(c, 300, 474, 170, "#5a86c8", 0.4);
			sprite(c, "puddle", [210, 440, 180, 70], (p) => {
				hatch(p, oval(300, 474, 83, 26.5), ["#142046", "#2f4c8a", "#7a9cc8", "#e6f0ea", "#ffffff"], { gap: 2.8, len: 20, base: 0.3, edge: 0, tone: (x, y) => 0.3 + 0.5 * spot(276, 466, 44, 2.4)(x, y) + 0.12 * sin(y / 2) });
				dot(p, Creatures.spark(292, 472, 19), "#ffffff");
			});
			c.save();
			c.beginPath();
			c.ellipse(300, 474, 83, 26, 0, 0, 7);
			c.clip();
			c.strokeStyle = "#ffffff";
			for (const s of [((t + 0.3) % 2.6) * 0.6, pop ? 1 - pop : 9]) {
				if (s > 1.1) continue;
				c.globalAlpha = clamp(1 - s);
				c.lineWidth = 2;
				c.beginPath();
				c.ellipse(340, 474, 8 + s * 80, 3 + s * 25, 0, 0, 7);
				c.stroke();
			}
			c.restore();
		},
		live(c, { hero, pal }, show) {
			const t = show.time,
				drop = show.still ? 0.55 : (t % 2.6) / 2.6,
				pop = K.since(show, "puddle");
			newt(c, 530, 476, 0.86, { tool: "flag" });
			flat(c, (p) => K.stand(p, hero, K.at(0, 420, 232), show, "hero", 0.4), () => {
				c.translate(150, 420);
				c.rotate(0.42 + sin(t * 0.7) * 0.03);
				c.translate(0, -420);
			});
			// Lifted, politely
			shade(c, 398, 414, 74, 11, 0.55);
			put(c, 0, -56 + sin(t * 1.1) * 3, 0, 1, () => K.stand(c, pal, K.at(396, 414, 236), show, "pal", 0.6));
			if (drop < 0.86) drip(c, 346, 372 + ease(drop / 0.86) ** 2 * 98, 5.4 * min(1, drop * 6), "#cfe6f4");
			for (let i = 0; i < 4; i++) {
				const q = show.time ? (t * 0.4 + i / 4) % 1 : 0.4 + i * 0.12,
					x = 262 + i * 24;
				c.globalAlpha = sin(q * PI);
				line(c, oval(x, 470 - q * 14, 2.4 + q * 3), 1.6, "#f0f8ff");
				c.globalAlpha = 1;
			}
			if (pop < 1.2)
				for (let i = 0; i < 11; i++) {
					const a = PI + ((i + 0.5) / 11) * PI,
						q = pop / 1.2;
					c.globalAlpha = 1 - q * q;
					drip(c, 300 + cos(a) * 110 * q, 466 + sin(a) * 150 * sin(q * PI) * 0.8, 5, i % 2 ? "#ffb08a" : "#b9e6b4");
					c.globalAlpha = 1;
				}
		},
		spots: { puddle: [300, 474, 68], newt: [534, 446, 36], hero: [172, 320, 100], pal: [404, 250, 104] },
		says: { puddle: ["Plop."], newt: ["First!"] },
	},
	5: {
		shape: K.square,
		stars: [420, 192, 300],
		layers: [
			(c) => {
				height(c, 43);
				c.save();
				c.globalCompositeOperation = "source-over";
				// A visitors' book, wide open
				for (const [d, x0, x1] of [["M264 62C200 30 120 30 40 52V356C120 336 200 340 264 370Z", 264, 40], ["M264 62C330 28 460 26 562 50V354C460 334 330 338 264 370Z", 264, 562]]) {
					const g = c.createLinearGradient(x0, 0, x1, 0);
					g.addColorStop(0, "#5a6ab055");
					g.addColorStop(0.12, "#9aa8dc4a");
					g.addColorStop(1, "#8a9ad43a");
					c.fillStyle = g;
					c.fill(new Path2D(d));
					line(c, d, 4, "#0b1030");
					line(c, d, 1.6, "#cfd8f4bb");
				}
				for (let i = 0; i < 7; i++) line(c, `M56 ${100 + i * 38}C130 ${84 + i * 38} 200 ${88 + i * 38} 252 ${108 + i * 38}M278 ${108 + i * 38}C340 ${84 + i * 38} 460 ${80 + i * 38} 548 ${96 + i * 38}`, 1, "#aab8ec44");
				for (let i = 1; i < 4; i++) line(c, `M40 ${356 + i * 4}C120 ${336 + i * 4} 200 ${340 + i * 4} 264 ${370 + i * 4}C330 ${338 + i * 4} 460 ${334 + i * 4} 562 ${354 + i * 4}`, 1.2, "#aab8ec66");
				line(c, "M264 62V370", 2, "#0b1030aa");
				c.restore();
				solid(c, limb([[264, 60], [266, 140], [262, 220], [265, 300], [262, 362], [252, 392], [256, 414]], 5, 6), FALLS, { flow: () => 1.57, edge: 1.6 });
			},
			(c) => {
				clouds(c, 442, 11);
				slab(c, crest((x) => 484 + 12 * sin(x / 100 + 0.6) + ((x - 300) / 74) ** 2), { box: [-40, 470, 680, 142], gap: 4, len: 30, tone: (x, y) => 0.22 * spot(320, 500, 220, 2)(x, y) - 0.05 });
				grass(c, 0, 90, () => 508, 0.7, 5, { inks: REED });
				grass(c, 540, 610, () => 500, 0.7, 7, { inks: REED });
				hush(c, 320, 320, 290, 480, "#080818");
			},
		],
		sky(c, cast, show) {
			starry(c, cast, show, this.stars, 0.42);
			put(c, 148, 178, -0.09, 1, () => {
				K.signature(c, cast.name, 0, 0, 196, show.progress);
				// A flourish, for nine waterfalls
				c.save();
				c.setLineDash([400 * from(show, 4, 5.4), 999]);
				for (const [w, col] of [[5, "#0b1030"], [2.2, "#fff0c4"]]) line(c, "M-88 62C-30 46 40 48 86 56C110 62 84 78 60 70C36 60 70 50 100 44", w, col);
				c.restore();
			});
			// Somebody small has signed as well.
			for (const [x, y, r] of [[212, 318, 4], [205, 311, 1.8], [210, 308, 1.8], [216, 308, 1.8], [220, 312, 1.8]]) dot(c, oval(x, y, r, r * 0.9), "#ffc4a0");
			const b = poked(show, "blot", 1.6);
			c.globalAlpha = from(show, 6, 7) * 0.9;
			blot(c, 86 + shake(show, "blot") * 2, 296, 1 + b * 0.4);
			c.globalAlpha = 1;
			K.meteor(c, show);
		},
		live(c, { hero, pal }, show) {
			// A rocker blotter, going carefully
			const go = show.still ? 1 : clamp((show.pop - 4.6) / 2.6),
				roll = go < 1 && go > 0 ? sin(go * PI * 5) * 0.28 : 0.05;
			fox(c, 84, 516, 0.6, show);
			K.stand(c, hero, K.at(244, 508, 146), show, "hero", 0.5);
			K.stand(c, pal, K.at(502, 508, 150), show, "pal", 0.7);
			risen(c, 524, () => put(c, 392, 520, roll + shake(show, "blotter", 1.6, 9) * 0.3, 1, () =>
				sprite(c, "blotter", [-46, -62, 92, 72], (p) => {
					solid(p, "M-40 -26H40C34 4 -34 4 -40 -26Z", CREAM, { flow: () => 0, tone: (x, y) => (y > -8 ? 0.1 : 0) });
					solid(p, "M-43 -34H43V-25H-43Z", WOOD, { flow: () => 0 });
					solid(p, "M-9 -34C-6 -42 -12 -46 -10 -52C-6 -60 6 -60 10 -52C12 -46 6 -42 9 -34Z", BRASS);
					line(p, "M-18 -14q8 6 16 0t18 2", 1.6, "#2f4c8a");
				}),
			));
		},
		spots: { blot: [86, 296, 28], blotter: [392, 494, 36], fox: [94, 440, 62], hero: [244, 444, 58], pal: [502, 444, 64] },
		says: { blot: ["Lovely stay."], blotter: ["Mind the wet bit."] },
	},
	6: {
		shape: K.round,
		layers: [
			(c, { hero }) => {
				Creatures.world(c, hero.id, 600, 600, { ...K.ink(hero), night: true });
				c.globalCompositeOperation = "multiply";
				c.fillStyle = "#3f5f96";
				c.fillRect(0, 0, 600, 600);
				c.globalCompositeOperation = "source-over";
				K.moon(c, 312, 150, 62);
			},
		],
		sky(c, cast, show) {
			const t = show.time;
			K.moonlit(c, show, 312, 150, 62);
			// The way back up, for another day. The Moon is behind it.
			flat(c, (p) => stream(p, new Path2D("M-86 -20C-94 120 -104 280 -124 470H124C104 280 94 120 86 -20Z"), [-130, -20, 260, 490], "silver", SILVER, t, 16), () => {
				c.translate(300, 0);
				c.globalAlpha = 0.7;
			});
			halo(c, 312, 150, 130, "#ffe9ae", 0.3);
			const lit = poked(show, "water", 1.8);
			if (lit) K.glow(c, 300, 330, 260, lit * 0.35);
			foam(c, 300, 470, 300, 1.2, SILVER, "silver", t * 0.4);
		},
		live(c, { hero, pal }, show) {
			const t = show.time,
				s = K.since(show, "hero"),
				rope = `M118 60Q${116 + sin(t * 0.7) * 3} 160 120 ${236 + sin(t * 0.5) * 8}`;
			line(c, rope, 3.4);
			line(c, rope, 1.6, "#f1dcae");
			newt(c, 118, 290 + sin(t * 0.5) * 8, 0.8, { low: true, a: sin(t * 0.7) * 0.06 });
			sprite(c, "bank", [360, 430, 240, 170], (p) => slab(p, "M392 500C400 476 440 466 486 468C530 466 580 466 610 470V612H420C400 580 386 536 392 500Z"));
			K.stand(c, pal, K.at(486, 484, 148), show, "pal", 0.3);
			// A koi sleeps on its side.
			flat(c, (p) => Creatures.perform(p, hero.id, 0, 300, 340, K.ink(hero), 0, true), () => {
				c.translate(252 + (s < 0.6 ? sin(s * 34) * 5 * (1 - s / 0.6) : 0), 424 + sin(t * 1.3) * 2.5);
				c.rotate(1.3);
				c.translate(0, -300);
			});
			zed(c, show, 418, 300);
		},
		spots: { pal: [486, 420, 60], moon: [312, 150, 62], hero: [250, 420, 118], water: [230, 270, 44] },
		says: { water: ["See you tomorrow."] },
	},
};
  // Every visitors' book has one.
  // prettier-ignore
  function blot(c, x, y, s) {
	put(c, x, y, 0.2, s, () =>
		sprite(c, "blot", [-26, -26, 52, 52], (p) => {
			dot(p, blob(0, 0, 13, 10, 9, 0.4, 3) + oval(17, 6, 2.6) + oval(-15, -9, 2) + oval(6, -16, 1.8), "#0b1030");
			line(p, blob(0, 0, 13, 10, 9, 0.4, 3), 1.2, "#cfd8f4aa");
			dot(p, oval(-4, -3, 2.4), "#cfd8f4");
		}),
	);
}
  for (const pages of [art.snail, art.cat, art.swan, art.koi])
    for (const page of Object.values(pages))
      for (const part of ["sky", "far", "live"]) {
        const work = page[part];
        if (work)
          page[part] = function (c, cast, show) {
            now = show;
            work.call(this, c, cast, show);
          };
      }
})();
