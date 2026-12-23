/* The graver: every picture on the site is made of these cuts. It fills a shape, works out how light would fall on it if it were carved in the round,
   and covers it with tapered cuts. Any Path2D gets volume, so it also works on the card creatures. */
(function (root) {
  "use strict";
  const rng = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c) => `rgb(${c.map(Math.round)})`;
  // ramp: hex list from shadow to light. Returns t => css, quantised so cuts can be batched.
  function ramp(list) {
    const cs = list.map(hex);
    return (t, warm = 0, lamp = [255, 190, 84]) => {
      t = Math.max(0, Math.min(0.9999, t)) * (cs.length - 1);
      return css(mix(mix(cs[t | 0], cs[(t | 0) + 1], t % 1), lamp, warm));
    };
  }
  // Paths that remember their own text, so the same drawing can also be written out as SVG.
  let writing = false;
  const r1 = (v) => Math.round(v * 10) / 10;
  class Text {
    constructor(d = "") {
      this.d = d;
    }
    moveTo(x, y) {
      this.d += `M${r1(x)} ${r1(y)}`;
    }
    quadraticCurveTo(a, b, x, y) {
      this.d += `Q${r1(a)} ${r1(b)} ${r1(x)} ${r1(y)}`;
    }
  }
  const P = (d) =>
    typeof d !== "string" ? d : writing ? new Text(d) : new Path2D(d);
  class Svg {
    constructor() {
      this.out = [];
      this.stack = [];
      this.m = "";
      this.clips = "";
      this.n = 0;
      this.id = "g" + Svg.count++;
      this.globalAlpha = 1;
      this.fillStyle = this.strokeStyle = "#000";
      this.lineWidth = 1;
    }
    save() {
      this.stack.push([this.m, this.clips, this.globalAlpha]);
    }
    restore() {
      [this.m, this.clips, this.globalAlpha] = this.stack.pop();
    }
    translate(x, y) {
      this.m += `translate(${r1(x)} ${r1(y)})`;
    }
    scale(x, y) {
      this.m += `scale(${x} ${y})`;
    }
    rotate(a) {
      this.m += `rotate(${r1((a * 180) / Math.PI)})`;
    }
    clip(p) {
      const id = `${this.id}-${this.n++}`;
      this.out.push(
        `<clipPath id="${id}"><path d="${p.d}"${this.m && ` transform="${this.m}"`}/></clipPath>`,
      );
      this.clips = id;
    }
    put(p, rest) {
      if (!p.d) return;
      const g = `<path d="${p.d}" ${rest}${this.m && ` transform="${this.m}"`}${this.globalAlpha < 1 ? ` opacity="${this.globalAlpha}"` : ""}/>`;
      this.out.push(
        this.clips ? `<g clip-path="url(#${this.clips})">${g}</g>` : g,
      );
    }
    fill(p) {
      this.put(p, `fill="${this.fillStyle}"`);
    }
    stroke(p) {
      this.put(
        p,
        `fill="none" stroke="${this.strokeStyle}" stroke-width="${r1(this.lineWidth)}" stroke-linecap="round" stroke-linejoin="round"`,
      );
    }
  }
  Svg.count = 0;
  // Run a drawing with a pen that writes SVG, and return the markup inside the <svg>.
  function write(fn) {
    writing = true;
    try {
      const c = new Svg();
      fn(c);
      return c.out.join("");
    } finally {
      writing = false;
    }
  }
  // One cut: a leaf-shaped sliver from a to b, bowed by k.
  function cut(p, x, y, a, len, wide, bow) {
    const dx = Math.cos(a),
      dy = Math.sin(a),
      ex = x + dx * len,
      ey = y + dy * len,
      mx = x + dx * len * 0.45 - dy * bow,
      my = y + dy * len * 0.45 + dx * bow;
    p.moveTo(x, y);
    p.quadraticCurveTo(mx - dy * wide, my + dx * wide, ex, ey);
    p.quadraticCurveTo(mx + dy * wide, my - dx * wide, x, y);
  }
  class Bins {
    constructor() {
      this.m = new Map();
    }
    get(color) {
      let p = this.m.get(color);
      if (!p) this.m.set(color, (p = writing ? new Text() : new Path2D()));
      return p;
    }
    flush(c) {
      for (const [k, p] of this.m) {
        c.fillStyle = k;
        c.fill(p);
      }
      this.m.clear();
    }
  }
  function blur(a, w, h, r) {
    const b = new Float32Array(a.length),
      n = 2 * r + 1;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) {
        let s = 0;
        for (let x = -r; x < w; x++) {
          s +=
            (a[y * w + x + r] || 0) * (x + r < w) -
            (x - r - 1 >= 0 ? a[y * w + x - r - 1] : 0);
          if (x >= 0) b[y * w + x] = s / n;
        }
      }
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let y = -r; y < h; y++) {
          s +=
            (y + r < h ? b[(y + r) * w + x] : 0) -
            (y - r - 1 >= 0 ? b[(y - r - 1) * w + x] : 0);
          if (y >= 0) a[y * w + x] = s / n;
        }
      }
    }
    return a;
  }
  // The shape as a soft relief. Normal at (x, y) in the shape's own units.
  function relief(path, [bx, by, bw, bh], round = 0.16) {
    const k = 110 / Math.max(bw, bh),
      w = Math.ceil(bw * k) + 8,
      h = Math.ceil(bh * k) + 8;
    const m = document.createElement("canvas");
    m.width = w;
    m.height = h;
    const c = m.getContext("2d", { willReadFrequently: true });
    c.setTransform(k, 0, 0, k, 4 - bx * k, 4 - by * k);
    for (const p of Array.isArray(path) ? path : [path])
      c.fill(p.d ? new Path2D(p.d) : p);
    const d = c.getImageData(0, 0, w, h).data,
      a = new Float32Array(w * h),
      inside = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = inside[i] = d[i * 4 + 3] / 255;
    blur(a, w, h, Math.max(1, Math.round(Math.min(w, h) * round * 0.5)));
    for (let i = 0; i < a.length; i++)
      a[i] = Math.sqrt(Math.max(0, a[i] - 0.3)) * inside[i];
    const at = (x, y) =>
      a[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
    return (x, y) => {
      const i = Math.round((x - bx) * k + 4),
        j = Math.round((y - by) * k + 4);
      if (i < 0 || j < 0 || i >= w || j >= h || inside[j * w + i] < 0.4)
        return null;
      const gx = at(i + 2, j) - at(i - 2, j),
        gy = at(i, j + 2) - at(i, j - 2),
        z = 0.32,
        n = Math.hypot(gx, gy, z);
      return [-gx / n, -gy / n, z / n, at(i, j)];
    };
  }
  /* o: box, inks (ramp list), gap, len, wide, light [x,y,z], flow(x,y)=>angle (default: around the form),
     warm(x,y)=>0..1, edge (outline width), ink (outline colour), base 0..1, seed */
  function form(c, d, o) {
    const path = P(d),
      r = ramp(o.inks),
      N = relief(o.mask || path, o.box, o.round),
      rand = rng(o.seed || 7),
      gap = o.gap || 4,
      L = o.light || [0.5, -0.75, 0.45],
      bins = new Bins(),
      rims = new Bins(),
      [bx, by, bw, bh] = o.box;
    c.save();
    c.fillStyle = r(o.base ?? 0.22);
    c.fill(path);
    c.save();
    c.clip(path);
    for (let y = by; y < by + bh; y += gap)
      for (let x = bx; x < bx + bw; x += gap * 1.7) {
        const px = x + (rand() - 0.5) * gap * 1.9,
          py = y + (rand() - 0.5) * gap * 1.1,
          n = N(px, py);
        if (!n) continue;
        const lit = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]),
          side = n[0] * L[0] + n[1] * L[1];
        const tone =
          (o.tone ? o.tone(px, py, n) : 0) +
          lit * (o.gain || 0.95) +
          (rand() - 0.5) * 0.2;
        const a =
          (o.flow ? o.flow(px, py, n) : Math.atan2(n[1], n[0]) + Math.PI / 2) +
          (rand() - 0.5) * (o.mess ?? 0.25);
        const q = Math.round(tone * 9) / 9,
          warm = o.warm
            ? Math.round(Math.max(0, Math.min(1, o.warm(px, py, n))) * 5) / 5
            : 0;
        const len = (o.len || 14) * (0.6 + rand() * 0.8);
        cut(
          bins.get(r(q, warm)),
          px - (Math.cos(a) * len) / 2,
          py - (Math.sin(a) * len) / 2,
          a,
          len,
          (o.wide || 1.5) * (0.55 + rand() * 0.7),
          (rand() - 0.5) * len * 0.14,
        );
        if (o.rim && side > 0.5 && n[3] < 0.72)
          cut(
            rims.get(o.rim),
            px - (Math.cos(a) * len) / 2,
            py - (Math.sin(a) * len) / 2,
            a,
            len * 0.9,
            (o.wide || 1.5) * 0.75,
            0,
          );
      }
    bins.flush(c);
    rims.flush(c);
    c.restore();
    if (o.edge) {
      c.strokeStyle = o.ink || "#071420";
      c.lineWidth = o.edge;
      c.lineJoin = c.lineCap = "round";
      c.stroke(path);
    }
    c.restore();
  }
  // A limb: tapering, with an outline a path can use.
  function limb(pts, w0, w1) {
    const l = [],
      r = [],
      n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(n - 1, i + 1)],
        t = i / (n - 1),
        an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2,
        w = w0 + (w1 - w0) * t ** 0.75;
      l.push([p[0] + Math.cos(an) * w, p[1] + Math.sin(an) * w]);
      r.unshift([p[0] - Math.cos(an) * w, p[1] - Math.sin(an) * w]);
    });
    return (
      "M" +
      [...l, ...r].map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") +
      "Z"
    );
  }
  root.Engrave = {
    P,
    write,
    rng,
    hex,
    mix,
    css,
    ramp,
    cut,
    Bins,
    relief,
    form,
    limb,
  };
})(globalThis);

/* Twelve creatures, drawn in code on a 400 × 400 plate, and the card they live on.
   Shape kinds: body (cut in relief and outlined), mass (parts joined in one silhouette), line, fine, gold (solid dot), dark (solid shadow). */
(function (root) {
  "use strict";
  const n = (v) => Math.round(v * 10) / 10;
  const TAU = Math.PI * 2;
  const circle = (x, y, r) =>
    `M${n(x + r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x - r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x + r)} ${n(y)}Z`;
  const poly = (points, close) =>
    "M" +
    points.map((p) => `${n(p[0])} ${n(p[1])}`).join("L") +
    (close ? "Z" : "");
  // A right-hand outline from top centre to bottom centre, mirrored into a whole shape.
  function sym(x, y, segs) {
    let d = `M${x} ${y}`;
    for (const s of segs) d += `C${s.join(" ")}`;
    const ends = [[x, y], ...segs.map((s) => [s[4], s[5]])];
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      d += `C${400 - s[2]} ${s[3]} ${400 - s[0]} ${s[1]} ${400 - ends[i][0]} ${ends[i][1]}`;
    }
    return d + "Z";
  }
  // A tapering ribbon along a curve: tails, arms, snakes.
  function ribbon(path, width, steps = 60) {
    const left = [],
      right = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        [x, y] = path(t),
        [a, b] = path(Math.min(1, t + 0.004)),
        [c, e] = path(Math.max(0, t - 0.004));
      const angle = Math.atan2(b - e, a - c) + Math.PI / 2,
        w = width(t);
      left.push([x + Math.cos(angle) * w, y + Math.sin(angle) * w]);
      right.unshift([x - Math.cos(angle) * w, y - Math.sin(angle) * w]);
    }
    return poly([...left, ...right], true);
  }
  function spark(x, y, r) {
    const k = r * 0.16;
    return `M${n(x)} ${n(y - r)}Q${n(x + k)} ${n(y - k)} ${n(x + r)} ${n(y)}Q${n(x + k)} ${n(y + k)} ${n(x)} ${n(y + r)}Q${n(x - k)} ${n(y + k)} ${n(x - r)} ${n(y)}Q${n(x - k)} ${n(y - k)} ${n(x)} ${n(y - r)}Z`;
  }
  const moon = (x, y, r) =>
    `M${n(x + r * 0.35)} ${n(y - r)}A${r} ${r} 0 1 0 ${n(x + r * 0.35)} ${n(y + r)}A${n(r * 1.05)} ${n(r * 1.05)} 0 0 1 ${n(x + r * 0.35)} ${n(y - r)}Z`;
  const range = (count, fn) =>
    Array.from({ length: count }, (_, i) =>
      fn(i, count > 1 ? i / (count - 1) : 0),
    );
  const both = (kind, d) => ({ kind, d, both: true });
  const one = (kind, d) => ({ kind, d });
  // Several overlapping parts that share one outline, so no seams show.
  const mass = (parts, twice) => ({
    kind: "mass",
    d: parts.join(""),
    parts,
    both: twice,
  });
  const bez = (a, b, c, e) => (t) =>
    [0, 1].map(
      (i) =>
        (1 - t) ** 3 * a[i] +
        3 * (1 - t) ** 2 * t * b[i] +
        3 * (1 - t) * t * t * c[i] +
        t ** 3 * e[i],
    );

  // Colours, shadow to light, worn when a creature is painted in full.
  const FUR = {
    cream: ["#8b7358", "#d2b58a", "#f5e3ba", "#fff8e2"],
    snow: ["#6f8d99", "#b9cbc6", "#f3ecd8", "#fffdf2"],
    night: ["#0d1b2e", "#24415f", "#4a7592", "#b4d3d6"],
    fawn: ["#4a2216", "#99502a", "#cf8747", "#f7c684"],
    dusk: ["#2f1612", "#5f2f1e", "#8b5230", "#c98f55"],
    horn: ["#5f4a34", "#a98a58", "#e0c78c", "#fff2c8"],
    rust: ["#5a1a1b", "#b13a24", "#dd5e30", "#f9ad63"],
    rose: ["#8a4a44", "#c97c66", "#eeb08c", "#ffd9b5"],
    gold: ["#6b3713", "#c07a28", "#f0b04a", "#ffe6a3"],
    jade: ["#0f3b35", "#2a7d62", "#74b778", "#e3efac"],
    bark: ["#2a1712", "#64351f", "#a5632f", "#e7ac5a"],
  };
  const INK = "#071420",
    GLINT = "#fff8e2";
  const SEA = range(8, () => "q8 -15 23 -11q-8 3 -6 11q10 5 20 0").join("");
  const wear = (skin, shape, marks) => ({ ...shape, skin, marks });
  const pen = (color, shape) => ({ ...shape, pen: color });
  const oval = (x, y, a, b) =>
    `M${n(x + a)} ${n(y)}A${n(a)} ${n(b)} 0 1 1 ${n(x - a)} ${n(y)}A${n(a)} ${n(b)} 0 1 1 ${n(x + a)} ${n(y)}Z`;
  // One warm eye: a dark rim, an iris, a wide pupil, and the light in it
  const eye = (x, y, r, slim = 0.66, iris = "gold") => [
    one("dark", circle(x, y, r * 1.14)),
    iris === "gold"
      ? one("gold", circle(x, y, r * 0.94))
      : pen(iris, one("gold", circle(x, y, r * 0.94))),
    one("dark", oval(x, y, r * slim, r * 0.72)),
    pen(GLINT, one("gold", circle(x + r * 0.26, y - r * 0.32, r * 0.25))),
    pen(GLINT, one("gold", circle(x - r * 0.24, y + r * 0.3, r * 0.12))),
  ];
  const eyes = (x, y, r, slim, iris) => [
    ...eye(x, y, r, slim, iris),
    ...eye(400 - x, y, r, slim, iris),
  ];
  // A ring, or part of one, for bands that follow a wing
  const band = (x, y, a, b) =>
    poly(
      [
        ...range(40, (i, t) => [
          x + Math.cos(-2 + t * 4) * b,
          y + Math.sin(-2 + t * 4) * b,
        ]),
        ...range(40, (i, t) => [
          x + Math.cos(2 - t * 4) * a,
          y + Math.sin(2 - t * 4) * a,
        ]),
      ],
      true,
    );
  const feather = (x, y, a, long, wide) => {
    const q = (u, v) =>
      `${n(x + Math.cos(a) * u - Math.sin(a) * v)} ${n(y + Math.sin(a) * u + Math.cos(a) * v)}`;
    return `M${q(0, 0)}C${q(long * 0.3, -wide)} ${q(long * 0.9, -wide * 1.1)} ${q(long, -wide * 0.1)}C${q(long * 0.96, wide * 0.7)} ${q(long * 0.4, wide)} ${q(0, 0)}Z`;
  };
  const draw = {
    moth: () => [
      both(
        "body",
        "M208 236C234 238 284 244 300 268C312 300 292 346 268 372C262 340 254 338 244 326C230 306 214 280 206 250Z",
      ),
      both(
        "body",
        "M206 176C224 116 288 64 354 63C372 63 379 78 375 94C370 110 373 122 369 136C364 154 352 162 346 180C340 224 262 244 206 222Z",
      ),
      ...range(7, (i, t) =>
        both(
          "fine",
          `M210 ${188 + i * 4}Q${270 + i * 6} ${120 + t * 90} ${368 - t * 60} ${78 + t * 146}`,
        ),
      ),
      ...range(4, (i) =>
        both(
          "fine",
          i < 3
            ? `M212 ${246 + i * 4}Q${244 - i * 4} ${268 + i * 12} ${292 - i * 14} ${290 + i * 18}`
            : "M212 258Q238 296 262 334",
        ),
      ),
      both("dark", circle(306, 138, 25)),
      both("line", circle(306, 138, 25)),
      both("gold", moon(307, 138, 15)),
      both("dark", circle(264, 284, 15)),
      both("line", circle(264, 284, 15)),
      both("gold", spark(264, 284, 11)),
      ...range(6, (i) =>
        both("gold", circle(366 - i * 3 - i * i * 1.6, 96 + i * 19, 2.6)),
      ),
      one(
        "body",
        sym(200, 142, [
          [216, 142, 220, 162, 214, 178],
          [222, 214, 214, 268, 200, 300],
        ]),
      ),
      ...range(7, (i) =>
        one(
          "fine",
          `M${188 + i * 0.8} ${200 + i * 12}Q200 ${208 + i * 12} ${212 - i * 0.8} ${200 + i * 12}`,
        ),
      ),
      ...range(9, (i) =>
        both(
          "fine",
          `M${202 + i * 1.6} ${150 + (i % 3) * 3}l${3 + i * 0.4} ${10 + (i % 2) * 4}`,
        ),
      ),
      one("body", oval(200, 128, 17, 16)),
      ...eyes(210, 126, 7),
      both("line", "M205 121C212 92 232 72 258 66"),
      ...range(9, (i, t) =>
        both(
          "fine",
          `M${206 + t * 46} ${116 - Math.sin(t * 1.5) * 50}l${9 - t * 3} ${3 + t * 6}m${-9 + t * 3} ${-3 - t * 6}l${-7 + t * 3} ${-8 + t * 1}`,
        ),
      ),
    ],
    owl: () => [
      mass([
        "M36 352C90 330 150 338 200 338C262 338 316 346 372 316C376 322 374 330 366 336C318 362 262 360 204 360C150 360 92 356 42 366C34 366 32 358 36 352Z",
        ribbon(
          bez([92, 346], [76, 332], [70, 312], [46, 304]),
          (t) => 7 * (1 - t) + 1.4,
          20,
        ),
        ribbon(
          bez([310, 342], [330, 326], [338, 304], [360, 292]),
          (t) => 7 * (1 - t) + 1.4,
          20,
        ),
      ]),
      ...[
        [44, 306, -0.9],
        [60, 308, 0.1],
        [362, 292, 0.8],
        [346, 300, -0.2],
      ].map(([x, y, a]) => {
        const p = (r, b) =>
          `${n(x + Math.sin(a + b) * r)} ${n(y - Math.cos(a + b) * r)}`;
        return one(
          "body",
          `M${x} ${y}Q${p(20, -0.6)} ${p(34, 0)}Q${p(20, 0.6)} ${x} ${y}Z`,
        );
      }),
      one(
        "body",
        sym(200, 96, [
          [226, 96, 244, 84, 268, 62],
          [274, 96, 276, 120, 276, 148],
          [300, 200, 288, 296, 236, 326],
          [224, 334, 212, 338, 200, 339],
        ]),
      ),
      both(
        "body",
        "M272 160C312 196 316 272 278 330C262 306 250 262 256 214C258 194 264 176 272 160Z",
      ),
      ...range(6, (i) =>
        both(
          "fine",
          `M${264 + i * 2} ${196 + i * 18}Q${286 - i} ${212 + i * 18} ${298 - i * 3} ${206 + i * 20}`,
        ),
      ),
      ...range(6, (row) =>
        range(5 - (row > 3 ? row - 3 : 0), (i, _) => {
          const count = 5 - (row > 3 ? row - 3 : 0),
            x = 200 + (i - (count - 1) / 2) * 22 + (row % 2 ? 0 : 0),
            y = 212 + row * 19;
          return one(
            "fine",
            `M${x - 10} ${y}Q${x} ${y + 18} ${x + 10} ${y}M${x} ${y + 3}v6`,
          );
        }),
      ).flat(),
      both("dark", circle(236, 148, 34)),
      both("line", circle(236, 148, 34)),
      both("fine", circle(236, 148, 28)),
      ...range(16, (i) =>
        both(
          "fine",
          `M${n(236 + Math.cos((i / 16) * TAU) * 21)} ${n(148 + Math.sin((i / 16) * TAU) * 21)}L${n(236 + Math.cos((i / 16) * TAU) * 27)} ${n(148 + Math.sin((i / 16) * TAU) * 27)}`,
        ),
      ),
      ...eyes(236, 148, 20),
      one("gold", "M200 158C208 166 208 180 200 192C192 180 192 166 200 158Z"),
      both("line", "M206 112C222 104 246 104 266 116"),
      one("gold", moon(196, 116, 9)),
      both(
        "body",
        "M211 332C209 342 208 352 212 358C217 356 219 348 219 340C220 350 222 358 226 359C231 355 230 346 229 338C232 348 236 354 240 354C244 348 240 336 236 328Z",
      ),
    ],
    jellyfish: () => [
      ...range(8, (i) =>
        one(
          "line",
          poly(
            range(34, (k, t) => [
              110 + i * 25.7 + Math.sin(t * 9 + i * 1.3) * (3 + t * 11),
              190 + t * (130 + ((i * 37) % 60)),
            ]),
          ),
        ),
      ),
      ...[-1, 1].flatMap((s) => [
        one(
          "body",
          ribbon(
            (t) => [200 + s * (16 + Math.sin(t * 7) * 17), 186 + t * 172],
            (t) => 15 * (1 - t) ** 0.7 + 0.5,
          ),
        ),
        one(
          "fine",
          poly(
            range(30, (k, t) => [
              200 + s * (16 + Math.sin(t * 7) * 17),
              190 + t * 160,
            ]),
          ),
        ),
      ]),
      one(
        "body",
        sym(200, 46, [
          [284, 46, 326, 112, 322, 186],
          [314, 202, 300, 200, 292, 188],
          [282, 206, 262, 206, 252, 190],
          [240, 208, 220, 208, 200, 192],
        ]),
      ),
      both("fine", "M200 58C268 58 308 114 308 178"),
      ...range(4, (i) =>
        both(
          "fine",
          `M200 60Q${216 + i * 24} ${84 + i * 6} ${222 + i * 24} ${190 - i * 3}`,
        ),
      ),
      ...eyes(232, 130, 19),
      pen("#ffb48a", both("gold", oval(258, 150, 11, 6.5))),
      ...range(3, (i) => both("gold", circle(258 + i * 21, 168 - i * 6, 2.6))),
      one("line", "M189 154Q200 165 211 154"),
      one("gold", spark(200, 88, 12)),
    ],
    whale: () => [
      one(
        "body",
        "M46 236C42 166 108 122 190 128C256 132 296 170 326 160C340 144 336 112 314 90C340 86 362 100 368 122C378 102 392 92 398 94C400 126 386 156 358 172C346 236 286 290 196 292C108 296 50 284 46 236Z",
      ),
      one("line", "M48 240C96 252 150 246 188 226"),
      ...range(8, (i) =>
        one(
          "fine",
          `M${58 + i * 13} ${254 + i * 2.2}C${110 + i * 12} ${276 - i * 2} ${160 + i * 12} ${274 - i * 4} ${206 + i * 11} ${250 - i * 5}`,
        ),
      ),
      one(
        "body",
        "M150 240C166 230 188 236 196 250C210 276 236 290 262 297C232 309 188 304 166 284C155 272 148 256 150 240Z",
      ),
      ...range(4, (i) =>
        one(
          "fine",
          `M${164 + i * 8} ${252 - i * 2}Q${182 + i * 9} ${284 - i * 4} ${228 + i * 7} ${298 - i * 2}`,
        ),
      ),
      ...eye(134, 210, 11),
      one("line", "M120 200Q136 192 150 202"),
      one(
        "line",
        "M150 122C148 96 130 78 106 80M150 122C152 92 174 74 198 82M150 120C150 100 150 84 151 62",
      ),
      one("gold", spark(100, 78, 13)),
      one("gold", spark(151, 50, 15)),
      one("gold", spark(206, 82, 11)),
      ...range(16, (i) =>
        one(
          "gold",
          circle(
            172 + ((i * 53) % 146),
            146 + ((i * 29) % 56) + (i % 3) * 5,
            1.6 + (i % 3),
          ),
        ),
      ),
      one("fine", "M338 158Q352 140 350 112M348 160Q372 140 384 112"),
      // The sea it brings along: a crest above, broken water below, and no hard rim there
      {
        ...one(
          "body",
          `M34 284${SEA}C322 298 306 307 284 301Q262 317 238 306Q210 323 184 309Q156 321 132 305Q104 314 82 299Q56 301 34 284Z`,
        ),
        edge: `M34 284${SEA}`,
      },
      pen(
        "#5aa79b",
        one(
          "gold",
          [
            [6, 287, 24],
            [22, 297, 34],
            [334, 288, 26],
            [312, 303, 36],
            [120, 318, 44],
            [206, 325, 50],
          ]
            .map(
              ([x, y, l]) =>
                `M${x} ${y}q${l / 2} 6 ${l} -1q${-l / 2} 11 ${-l} 1Z`,
            )
            .join(""),
        ),
      ),
    ],
    snail: () => {
      const spiral = (t) => {
        const a = t * TAU * 2.6 + 2.6,
          r = 104 * (1 - t) ** 0.85 + 3;
        return [222 + Math.cos(a) * r, 188 + Math.sin(a) * r];
      };
      return [
        one(
          "body",
          "M52 214C40 236 48 268 84 290C120 312 250 318 372 316C356 296 326 280 300 270C230 262 150 266 122 240C108 224 110 204 98 196C82 188 62 196 52 214Z",
        ),
        one("line", "M66 200C58 174 48 158 36 148M88 194C90 168 90 152 84 134"),
        ...eye(33, 142, 10, 0.66, "#fff1cf"),
        ...eye(83, 126, 10, 0.66, "#fff1cf"),
        one("line", "M50 250Q58 260 71 254"),
        ...range(12, (i) =>
          one("fine", `M${112 + i * 20} ${296 + Math.min(i, 5)}q5 7 11 1`),
        ),
        one("body", circle(222, 188, 104)),
        one("line", poly(range(120, (i, t) => spiral(t)))),
        ...range(46, (i, t) => {
          const [x, y] = spiral(t * 0.82),
            [a, b] = spiral(Math.min(1, t * 0.82 + 0.385));
          return one(
            "fine",
            `M${n(x)} ${n(y)}L${n(x + (a - x) * 0.62)} ${n(y + (b - y) * 0.62)}`,
          );
        }),
        // The front door, with a light on inside
        one("dark", "M247 272V236A21 21 0 0 1 289 236V272Z"),
        wear(
          ["#4a2413", "#8a4f26", "#c98a48", "#f0c27c"],
          one("body", "M252 271V236A16 16 0 0 1 284 236V271Z"),
        ),
        pen("#4a2413", one("line", "M260 246V269M268 246V269M276 246V269")),
        pen("#2b1712", one("line", "M253 244H283")),
        pen("#ffd56b", one("gold", "M257 239A11 11 0 0 1 279 239Z")),
        pen("#2b1712", one("fine", "M268 228V239M260 231L268 239L276 231")),
        one("dark", circle(279, 257, 2.8)),
        wear(FUR.cream, one("body", "M243 271H293L297 279H239Z")),
        one("dark", circle(286, 174, 15)),
        pen("#f29a3c", one("gold", circle(286, 174, 12))),
        pen("#ffd56b", one("gold", circle(284, 172, 8.5))),
        pen("#fff0b8", one("gold", circle(283, 171, 4.5))),
        one("dark", "M285 162h2v24h-2zM274 173h24v2h-24z"),
        wear(
          ["#4a2413", "#8a4f26", "#c98a48", "#f0c27c"],
          one("body", "M270 188H302L299 194H273Z"),
        ),
        one("body", "M268 97L272 62H292V112Q281 100 268 97Z"),
        one("line", "M282 54q-12-10 0-20t2-20"),
        one("gold", spark(290, 8, 7)),
      ];
    },
    cat: () => {
      const tail = bez([236, 330], [330, 366], [392, 286], [336, 232]);
      const wide = (t) => 14 * Math.sqrt(Math.max(0, 1 - t ** 9)) + 0.4;
      return [
        [
          wear(FUR.night, one("body", ribbon(tail, wide))),
          wear(
            FUR.cream,
            one(
              "body",
              ribbon(
                (t) => tail(0.8 + t * 0.2),
                (t) => wide(0.8 + t * 0.2),
                24,
              ),
            ),
          ),
        ],
        [
          wear(
            FUR.night,
            one(
              "body",
              sym(200, 174, [
                [230, 176, 248, 206, 258, 250],
                [272, 296, 276, 334, 262, 350],
                [246, 358, 220, 357, 200, 357],
              ]),
            ),
          ),
          wear(FUR.night, both("body", oval(250, 322, 27, 34))),
          pen("#0a1626", one("line", "M200 280V344")),
          pen("#0a1626", both("line", "M243 288C237 306 238 326 239 338")),
          wear(
            FUR.cream,
            both(
              "body",
              "M201 346C201 330 212 326 222 326C234 326 243 333 243 346C243 360 201 360 201 346Z",
            ),
          ),
          ...range(2, (i) =>
            pen("#7d5a3c", both("fine", `M${215 + i * 12} 345v9`)),
          ),
          wear(
            FUR.cream,
            one(
              "body",
              sym(200, 184, [
                [226, 184, 240, 194, 240, 206],
                [238, 222, 232, 230, 226, 246],
                [222, 242, 219, 244, 215, 260],
                [210, 256, 206, 262, 200, 276],
              ]),
            ),
          ),
          ...range(3, (i) =>
            pen(
              "#9b7d58",
              both("fine", `M${206 + i * 9} ${222 - i * 5}q1 11 -3 20`),
            ),
          ),
        ],
        [
          wear(
            FUR.night,
            one(
              "body",
              sym(200, 80, [
                [220, 80, 234, 82, 245, 88],
                [252, 66, 266, 44, 279, 33],
                [289, 58, 294, 84, 290, 110],
                [306, 146, 288, 178, 256, 188],
                [238, 194, 218, 195, 200, 195],
              ]),
            ),
          ),
          wear(
            FUR.rose,
            both(
              "body",
              "M257 88C261 74 268 60 275 52C281 70 282 86 279 102C272 95 265 91 257 88Z",
            ),
          ),
          ...[0, 1, 2].map((i) =>
            pen(
              "#0d1b2e",
              one(
                "line",
                `M${186 + i * 14} 82q${1 - i} 9 ${(1 - i) * 2} ${i === 1 ? 20 : 14}`,
              ),
            ),
          ),
          ...range(2, (i) =>
            pen(
              "#0d1b2e",
              both("line", `M${289 - i * 3} ${140 + i * 15}q-12 -1 -20 4`),
            ),
          ),
          ...eyes(236, 132, 20, 0.44, "#f2c14e"),
          wear(
            FUR.cream,
            mass([
              oval(188, 168, 17, 14),
              oval(212, 168, 17, 14),
              oval(200, 179, 12, 11),
            ]),
          ),
          pen(
            "#c8553d",
            one(
              "gold",
              "M190 152Q200 148 210 152Q208 162 200 165Q192 162 190 152Z",
            ),
          ),
          pen(
            INK,
            one("line", "M200 165v6M186 170Q193 179 200 171Q207 179 214 170"),
          ),
          ...range(3, (i) =>
            both(
              "fine",
              `M${230 + i * 2} ${166 + i * 5}Q272 ${154 + i * 11} 318 ${150 + i * 18}`,
            ),
          ),
          wear(
            FUR.rust,
            one("body", "M160 186Q200 208 240 186L244 196Q200 220 156 196Z"),
          ),
          one("gold", circle(200, 212, 8)),
          one("dark", circle(200, 214, 2)),
        ],
      ];
    },

    swan: () => {
      const fan = (count, from, to, long, wide) =>
        range(count, (i, t) =>
          feather(
            196 + i * 1.5,
            268 - i * 2,
            from + (to - from) * t,
            long * (1 - Math.abs(t - 0.45) * 0.2),
            wide,
          ),
        );
      const wing = [
        ...fan(8, 0.02, -1.12, 186, 15).map((d) =>
          wear(FUR.snow, one("body", d)),
        ),
        ...fan(7, 0.02, -1.1, 134, 15).map((d) =>
          wear(FUR.snow, one("body", d)),
        ),
        ...fan(7, 0.02, -1.08, 92, 15).map((d) =>
          wear(["#8aa3a6", "#d3dccf", "#fbf3df", "#fffdf4"], one("body", d)),
        ),
      ];
      return [
        [
          pen(
            "#d5e8e0",
            one(
              "gold",
              [
                [84, 336, 78, 4],
                [150, 343, 150, 5],
                [286, 336, 96, 4],
                [56, 352, 52, 3],
                [122, 357, 84, 3.5],
                [228, 356, 92, 4],
                [340, 350, 34, 2.5],
              ]
                .map(
                  ([x, y, l, h]) =>
                    `M${x} ${y}C${x + l * 0.28} ${y - h * 1.8} ${x + l * 0.7} ${y - h * 1.6} ${x + l} ${y + 1}C${x + l * 0.7} ${y + h * 0.5} ${x + l * 0.3} ${y + h * 0.4} ${x} ${y}Z`,
                )
                .join(""),
            ),
          ),
        ],
        // the far wing, a little behind
        fan(6, -0.62, -1.42, 158, 15).map((d) =>
          wear(["#4f6d7a", "#8aa6a8", "#cdd6c8", "#f3f1e0"], one("body", d)),
        ),
        [
          wear(
            FUR.snow,
            mass([
              "M112 236C92 296 146 334 226 332C296 330 346 300 372 252C340 262 316 258 292 250C240 226 170 206 126 232Z",
              ribbon(
                bez([166, 268], [40, 238], [196, 138], [122, 78]),
                (t) => 27 * (1 - t) ** 1.4 + 10.5,
              ),
              oval(114, 74, 24, 19),
            ]),
          ),
          wear(
            FUR.rust,
            one("body", "M99 68C82 70 66 82 54 97C70 101 88 97 103 86Z"),
          ),
          pen("#4a1512", one("fine", "M58 95Q78 92 96 83")),
          one(
            "dark",
            "M116 66C106 62 100 63 96 68L102 88C107 84 112 78 116 66Z",
          ),
          one("dark", "M98 66C90 64 86 68 88 74L98 76Z"),
          ...eye(114, 70, 6.4),
        ],
        wing,
        [
          wear(
            ["#8a4a18", "#e8a53c", "#ffd566", "#fff3c4"],
            one(
              "body",
              "M99 58L93 32Q102 38 108 45Q113 36 117 26Q121 36 125 45Q132 39 142 35L132 61Q115 51 99 58Z",
            ),
          ),
          pen("#8a4a18", one("line", "M100 53Q115 46 132 56")),
          pen(
            "#fff3c4",
            one(
              "gold",
              circle(93, 31, 3.2) + circle(117, 25, 3.6) + circle(142, 34, 3.2),
            ),
          ),
          pen("#b13a24", one("gold", circle(117, 47, 3.2))),
        ],
      ];
    },

    koi: () => {
      // Colour runs along the scales, so a patch never has a round edge.
      const splash = (x, y, r) =>
        poly(
          range(120, (i) => {
            const a = (i / 120) * TAU,
              q =
                r *
                (1 +
                  0.13 * Math.sin(a * 2 + x) +
                  0.07 * Math.sin(a * 5 + y) +
                  0.05 * Math.abs(Math.sin(a * 8 + x)));
            return [x + Math.cos(a) * q, y + Math.sin(a) * q];
          }),
          true,
        );
      const spine = bez([186, 30], [186, 150], [122, 226], [226, 322]);
      const w = (t) =>
        46 *
          Math.sin((Math.min(1, t / 0.24) * Math.PI) / 2) ** 0.62 *
          (1 - 0.86 * Math.max(0, (t - 0.2) / 0.8) ** 1.25) +
        0.5;
      const at = (t, side) => {
        const [x, y] = spine(t),
          [a, b] = spine(t + 0.01),
          g = Math.atan2(b - y, a - x),
          s = w(t) * side;
        return [x - Math.sin(g) * s, y + Math.cos(g) * s, g];
      };
      // Silk fins, swept back, with a rounded lobe between each ray
      const fin = (t, side, long, count) => {
        const [x, y, g] = at(t, side * 0.72),
          ray = (u, r) => {
            const a = g + side * (1.45 - u * 1.2);
            return [x + Math.cos(a) * r, y + Math.sin(a) * r];
          },
          reach = (u) => long * (1 - 0.42 * u ** 1.4);
        const front = ray(-0.12, long * 0.5);
        let d = `M${n(x)} ${n(y)}Q${front.map(n).join(" ")} ${ray(0, reach(0)).map(n).join(" ")}`;
        for (let i = 1; i <= count; i++)
          d += `Q${ray((i - 0.5) / count, reach((i - 0.5) / count) * 1.1)
            .map(n)
            .join(" ")} ${ray(i / count, reach(i / count))
            .map(n)
            .join(" ")}`;
        const [bx, by] = at(t + 0.07, side * 0.6);
        d += `Q${ray(1.06, long * 0.3)
          .map(n)
          .join(" ")} ${n(bx)} ${n(by)}Z`;
        return [
          wear(FUR.cream, one("body", d), [
            {
              d: splash(x, y, long * 0.42),
              inks: FUR.rust,
            },
          ]),
          ...range(count * 2 - 1, (i) => {
            const u = (i + 1) / (count * 2);
            return pen(
              "#a8663a",
              one("fine", poly([ray(u, long * 0.24), ray(u, reach(u) * 0.95)])),
            );
          }),
        ];
      };
      const scales = [];
      for (let r = 0; r < 15; r++)
        for (let k = -2; k <= 2; k++) {
          const t = 0.31 + r * 0.044,
            side = (k + (r % 2) * 0.5) / 2.7;
          if (Math.abs(side) > 0.8) continue;
          const [x, y, g] = at(t, side),
            q = w(t) * 0.23,
            sx = Math.sin(g),
            cx = Math.cos(g);
          scales.push(
            pen(
              "#8c5230",
              one(
                "fine",
                `M${n(x - sx * q)} ${n(y + cx * q)}Q${n(x + cx * q * 2)} ${n(y + sx * q * 2)} ${n(x + sx * q)} ${n(y - cx * q)}`,
              ),
            ),
          );
        }
      // A gill cover on each flank, and nothing across the chest
      const gills = [-1, 1].map((s) =>
        range(9, (i, u) =>
          at(0.19 + u * 0.1, s * (0.97 - 0.36 * Math.sin(u * Math.PI))).slice(
            0,
            2,
          ),
        ),
      );
      // The tail is a thin fan, opening from a narrow wrist.
      const tail = (() => {
        const o = [219, 317],
          ray = (u, q = 1) => {
            const a = -0.5 + u * 1.55,
              r = q * (104 - 40 * Math.exp(-(((u - 0.5) / 0.2) ** 2)) - 14 * u);
            return [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r];
          },
          s = (p) => p.map(n).join(" ");
        let d = `M213 307Q${s(ray(0, 0.5))} ${s(ray(0))}`;
        for (let i = 1; i <= 8; i++)
          d += `Q${s(ray((i - 0.5) / 8, 1.1))} ${s(ray(i / 8))}`;
        return { d: `${d}Q${s(ray(1, 0.45))} 208 326Z`, ray };
      })();
      const lips = [-1, 1].map((s) => at(0.02, s * 0.8));
      const blot = (t, side, q) => {
        const [x, y] = at(t, side);
        return {
          d: poly(
            range(110, (i) => {
              const a = (i / 110) * TAU,
                r =
                  q *
                  (1 +
                    0.16 * Math.sin(a * 3 + t * 20) +
                    0.08 * Math.sin(a * 5) +
                    0.06 * Math.abs(Math.sin(a * 9)));
              return [x + Math.cos(a) * r, y + Math.sin(a) * r];
            }),
            true,
          ),
          inks: FUR.rust,
        };
      };
      return [
        [
          ...fin(0.66, 1, 62, 3),
          ...fin(0.66, -1, 62, 3),
          ...fin(0.31, 1, 122, 5),
          ...fin(0.31, -1, 122, 5),
          wear(FUR.cream, mass([ribbon(spine, w, 90), tail.d]), [
            blot(0.11, 0, 34),
            blot(0.42, -0.5, 34),
            blot(0.6, 0.75, 26),
            blot(0.84, -0.1, 20),
            { d: splash(312, 266, 36), inks: FUR.rust },
            { d: splash(262, 398, 32), inks: FUR.rust },
          ]),
          ...range(15, (i, u) =>
            pen(
              "#a8663a",
              one(
                "fine",
                poly([
                  tail.ray(0.04 + u * 0.92, 0.22),
                  tail.ray(0.04 + u * 0.92, 0.96),
                ]),
              ),
            ),
          ),
          ...scales,
          pen(
            "#93301d",
            one(
              "gold",
              ribbon(
                (u) => spine(0.36 + u * 0.27),
                (u) => 4.2 * Math.sin(u * Math.PI) ** 0.8 + 0.3,
                26,
              ),
            ),
          ),
          ...gills.map((g) => pen("#7d2a1c", one("line", poly(g)))),
          pen("#7d2a1c", one("line", "M179 37Q186 43 193 37")),
          ...[-0.74, 0.74].flatMap((s) => {
            const [x, y] = at(0.1, s);
            return eye(x, y, 9.5);
          }),
          one(
            "line",
            `M${n(lips[0][0])} ${n(lips[0][1])}q18 2 27 21M${n(lips[1][0])} ${n(lips[1][1])}q-18 2 -27 21`,
          ),
        ],
        [
          [60, 300, 12],
          [340, 40, 14],
          [48, 70, 8],
          [120, 346, 7],
          [352, 176, 6],
        ].flatMap(([x, y, r]) => [
          // A bubble: a thin skin, and light on two sides of it
          one("fine", circle(x, y, r)),
          pen(
            GLINT,
            one(
              "line",
              `M${n(x - r * 0.62)} ${n(y - r * 0.05)}Q${n(x - r * 0.56)} ${n(y - r * 0.56)} ${n(x - r * 0.02)} ${n(y - r * 0.63)}`,
            ),
          ),
          pen(GLINT, one("gold", circle(x + r * 0.42, y + r * 0.44, r * 0.1))),
        ]),
      ];
    },

    stag: () => {
      const horn = (list, thick) =>
        mass(
          list.map((p, i) =>
            ribbon(
              bez(...p),
              (t) => (i ? thick * 0.66 : thick) * (1 - t) ** 0.7 + 1.5,
              24,
            ),
          ),
        );
      const near = [
        [
          [136, 96],
          [116, 58],
          [176, 60],
          [212, 14],
        ],
        [
          [137, 74],
          [128, 58],
          [112, 48],
          [116, 26],
        ],
        [
          [158, 62],
          [160, 44],
          [148, 34],
          [154, 12],
        ],
        [
          [172, 49],
          [200, 58],
          [228, 50],
          [246, 32],
        ],
      ];
      const far = [
        [
          [122, 96],
          [96, 70],
          [74, 56],
          [64, 14],
        ],
        [
          [98, 76],
          [80, 78],
          [58, 70],
          [44, 50],
        ],
        [
          [80, 56],
          [88, 42],
          [86, 28],
          [94, 12],
        ],
      ];
      const tips = [...near, ...far].map((p) => p[3]);
      return [
        [
          wear(
            FUR.dusk,
            one(
              "body",
              "M182 276C180 310 188 336 186 356L184 386H199L203 356C206 328 214 306 222 288Z",
            ),
          ),
          wear(
            FUR.dusk,
            one(
              "body",
              "M242 268C244 300 258 316 260 334C262 350 256 366 254 386H269C272 364 280 346 278 326C280 302 290 288 292 262Z",
            ),
          ),
          ...[191.5, 261.5].map((x) =>
            wear(
              ["#0d090b", "#241a1c", "#43302e", "#6d4e44"],
              one("body", `M${x - 7} 375H${x + 8}L${x + 10} 386H${x - 9}Z`),
            ),
          ),
        ],
        [
          wear(
            FUR.cream,
            one(
              "body",
              "M306 216C322 200 342 206 344 224C344 240 332 250 316 248Z",
            ),
          ),
        ],
        [
          wear(
            FUR.fawn,
            mass([
              "M120 206C150 190 206 208 250 200C290 194 318 210 324 242C328 268 312 288 290 292C250 300 206 300 176 294C140 286 118 252 120 206Z",
              "M108 132C120 112 150 112 158 134C164 170 186 194 214 206L176 292C132 282 110 238 116 196C118 172 116 152 108 132Z",
              "M136 262C138 296 147 318 145 336C144 344 146 350 145 358L142 378H156L158 356C157 348 161 342 162 334C168 314 184 302 192 276Z",
              "M268 246C258 284 286 304 292 324C295 334 293 344 294 354L291 378H305L307 354C307 344 313 334 311 320C314 296 328 278 324 240Z",
            ]),
            [
              {
                d: "M100 150C122 168 128 200 138 232C151 246 154 262 149 284L142 274L136 287L129 271L121 280L112 262L96 270Z",
                inks: FUR.cream,
              },
              {
                d: "M196 306C230 276 262 276 282 300L270 310H196Z",
                inks: FUR.cream,
              },
              ...[
                [232, 218, 7],
                [256, 214, 6],
                [280, 220, 7],
                [244, 236, 6],
                [268, 236, 7],
                [292, 240, 5],
                [220, 238, 5],
              ].map((p) => ({ d: circle(...p), inks: FUR.cream })),
            ],
          ),
          // Hooves
          ...[149, 298].flatMap((x) => [
            wear(
              FUR.dusk,
              one("body", `M${x - 7} 375H${x + 7}L${x + 10} 388H${x - 10}Z`),
            ),
            one("line", `M${x} 380V388`),
          ]),
          ...range(5, (i) =>
            pen(
              "#8b7358",
              one("fine", `M${128 + i * 5} ${196 + i * 17}q9 6 10 17`),
            ),
          ),
        ],
        [
          wear(["#3d2c20", "#7d6340", "#b99a63", "#e6cb92"], horn(far, 6.5)),
          wear(FUR.horn, horn(near, 7.5)),
          ...tips.map(([x, y]) => one("gold", spark(x, y - 4, 8))),
          wear(
            FUR.fawn,
            one("body", "M116 102C104 88 90 82 78 84C84 100 96 110 112 112Z"),
          ),
          wear(
            FUR.fawn,
            one(
              "body",
              "M158 126C158 104 140 92 122 97C104 102 90 122 68 134C55 141 53 156 65 160C84 166 112 164 130 158C148 152 158 142 158 126Z",
            ),
            [
              {
                d: "M40 130L84 126C92 142 104 152 128 158L120 176H40Z",
                inks: FUR.cream,
              },
            ],
          ),
          one(
            "dark",
            "M66 135C56 139 52 148 58 153C66 154 74 148 76 138Q72 132 66 135Z",
          ),
          pen("#4a2216", one("line", "M66 158Q82 157 92 150")),
          ...eye(119, 122, 9),
          pen("#4a2216", one("line", "M106 112Q118 104 130 110")),
          one("gold", moon(139, 108, 7)),
        ],
        [
          wear(
            FUR.fawn,
            one(
              "body",
              "M146 106C158 88 180 82 198 86C192 106 174 120 152 120Z",
            ),
            [
              {
                d: "M160 108C168 98 180 92 190 92C184 104 174 112 160 112Z",
                inks: FUR.rose,
              },
            ],
          ),
        ],
      ];
    },

    beetle: () => [
      [
        [
          [256, 218],
          [316, 206],
          [330, 226],
          [370, 212],
        ],
        [
          [250, 272],
          [306, 280],
          [310, 318],
          [346, 350],
        ],
      ].flatMap((p) => [
        wear(
          FUR.bark,
          both(
            "body",
            ribbon(bez(...p), (t) => 8 * (1 - t * 0.72), 24),
          ),
        ),
        wear(
          FUR.bark,
          both(
            "body",
            `M${p[3][0] - 5} ${p[3][1] - 3}Q${p[3][0] + 6} ${p[3][1] - 4} ${p[3][0] + 14} ${p[3][1] - 9}Q${p[3][0] + 11} ${p[3][1] - 2} ${p[3][0] + 5} ${p[3][1]}Q${p[3][0] + 11} ${p[3][1] + 3} ${p[3][0] + 13} ${p[3][1] + 10}Q${p[3][0] + 4} ${p[3][1] + 5} ${p[3][0] - 5} ${p[3][1] + 3}Z`,
          ),
        ),
      ]),
      [
        wear(
          ["#b06e24", "#eeb04a", "#ffdc8a", "#fff4cf"],
          one("body", circle(200, 48, 40)),
          [
            {
              d: "M150 0H196C170 22 168 70 194 92H150Z",
              inks: ["#8f5520", "#d6933a", "#f0bd60", "#ffe2a0"],
            },
          ],
        ),
        pen("#6b3713", both("line", "M209 45q8 7 16 0")),
        pen("#6b3713", one("line", "M192 62q8 6 16 0")),
        pen("#c8553d", both("gold", oval(226, 57, 5, 3.4))),
      ],
      [
        wear(
          FUR.bark,
          both(
            "body",
            ribbon(
              bez([250, 160], [330, 148], [312, 78], [236, 66]),
              (t) => 8 * (1 - t * 0.6),
              30,
            ),
          ),
        ),
      ],
      [
        wear(
          FUR.bark,
          one(
            "body",
            sym(200, 88, [
              [226, 88, 244, 100, 244, 122],
              [244, 138, 222, 142, 200, 142],
            ]),
          ),
        ),
        ...eyes(222, 114, 10),
        pen("#ffd9a0", one("line", "M193 123q7 6 14 0")),
        wear(
          FUR.rust,
          one(
            "body",
            sym(200, 134, [
              [246, 130, 272, 148, 270, 178],
              [240, 190, 220, 190, 200, 190],
            ]),
          ),
        ),
        one("gold", spark(200, 162, 11)),
        both("gold", spark(236, 164, 7)),
        wear(
          FUR.rust,
          one(
            "body",
            sym(200, 184, [
              [240, 182, 278, 188, 280, 240],
              [282, 308, 242, 354, 200, 364],
            ]),
          ),
        ),
        pen(INK, one("line", "M200 186V362")),
        both("dark", oval(236, 226, 17, 19)),
        both("dark", oval(248, 280, 13, 15)),
        both("dark", oval(219, 316, 10, 13)),
        both("dark", "M200 186H222Q220 204 200 210Z"),
        both("gold", spark(236, 226, 9)),
        both("gold", spark(248, 280, 6)),
      ],
    ],

    octopus: () => {
      const arm = (x0, y0, x1, y1, r, turn, a0) => (t) => {
        if (t < 0.55) {
          const k = t / 0.55;
          return bez(
            [x0, y0],
            [x0 + (x1 - x0) * 0.2, y0 + 50],
            [x1 + r - 18, y1 - 60],
            [x1 + r * Math.cos(a0), y1 + r * Math.sin(a0)],
          )(k);
        }
        const k = (t - 0.55) / 0.45,
          a = a0 + turn * k * 5.6,
          q = r * (1 - k * 0.72);
        return [x1 + Math.cos(a) * q, y1 + Math.sin(a) * q];
      };
      const raised = (t) => {
        if (t < 0.55)
          return bez([238, 196], [290, 254], [364, 246], [362, 172])(t / 0.55);
        const k = (t - 0.55) / 0.45,
          a = -k * 5.4,
          q = 27 * (1 - k * 0.72);
        return [335 + Math.cos(a) * q, 172 + Math.sin(a) * q];
      };
      const arms = [
        raised,
        arm(232, 208, 330, 316, 32, 1, -0.4),
        arm(222, 214, 252, 342, 30, 1, 0),
      ];
      const back = arm(236, 204, 366, 250, 21, 1, -0.5);
      return [
        wear(
          ["#4a1518", "#8c3222", "#c25a34", "#eea066"],
          both(
            "body",
            ribbon(back, (t) => 11 * (1 - t) ** 0.75 + 1.5, 80),
          ),
        ),
        ...arms.flatMap((f) => [
          both(
            "body",
            ribbon(f, (t) => 14 * (1 - t) ** 0.75 + 1.5, 80),
          ),
          ...range(10, (i) => {
            const [x, y] = f(0.12 + i * 0.075);
            return both("fine", circle(x, y, 4.6 - i * 0.36));
          }),
        ]),
        one(
          "body",
          sym(200, 40, [
            [270, 40, 292, 100, 272, 142],
            [262, 168, 258, 184, 252, 206],
            [234, 224, 214, 222, 200, 222],
          ]),
        ),
        pen("#ffc99a", both("gold", oval(243, 187, 9, 5.5))),
        ...eyes(234, 160, 20, 0.72),
        one("line", "M188 190Q200 202 212 190"),
        both("fine", "M212 52Q258 62 262 112M206 70Q240 78 246 118"),
        one("gold", moon(195, 96, 19)),
        both("gold", spark(240, 98, 8)),
        both("gold", circle(224, 72, 3)),
        both("gold", circle(224, 124, 3)),
      ];
    },
    serpent: () => {
      const ring = (a, r = 128) => [
        200 + Math.cos(a) * r,
        206 + Math.sin(a) * r,
      ];
      const from = -1.12,
        turn = 5.52,
        w = (t) => 0.4 + 22.4 * (1 - t) ** 0.66;
      const body = (t) => ring(from + turn * t),
        head = (t) => ring(from + 0.34 - t * 0.9);
      const at = ring(from - 0.2, 136),
        look = eye;
      return [
        ...range(24, (i) => {
          const a = (i / 24) * TAU,
            r = i % 2 ? 66 : 80;
          return one(i % 2 ? "fine" : "line", poly([ring(a, 56), ring(a, r)]));
        }),
        ...range(12, (i) => {
          const [x, y] = ring((i / 12) * TAU, 88);
          return one("gold", circle(x, y, 2));
        }),
        one("body", circle(200, 206, 50)),
        one(
          "dark",
          "M200 176A16 16 0 0 1 209 205L216 236H184L191 205A16 16 0 0 1 200 176Z",
        ),
        one(
          "line",
          "M200 176A16 16 0 0 1 209 205L216 236H184L191 205A16 16 0 0 1 200 176Z",
        ),
        mass([
          ribbon(body, w, 140),
          ribbon(
            head,
            // A neck, a jaw, and a rounded snout
            (t) => {
              const s = (a, b, u) => a + (b - a) * u * u * (3 - 2 * u),
                q =
                  t < 0.68 ? s(20, 27, t / 0.68) : s(27, 15, (t - 0.68) / 0.32);
              return (
                q *
                  Math.sqrt(
                    Math.max(0, 1 - Math.max(0, (t - 0.82) / 0.18) ** 2),
                  ) +
                0.3
              );
            },
            50,
          ),
        ]),
        ...range(44, (i, t) => {
          const u = 0.035 + t * 0.9,
            [x, y] = body(u),
            r = w(u),
            a = from + turn * u;
          if (i % 4 === 0) return one("gold", circle(x, y, r * 0.2));
          const p = ring(a, 128 - r),
            q = ring(a, 128 + r),
            m = ring(a + 0.09, 128);
          return one(
            "fine",
            `M${n(p[0])} ${n(p[1])}Q${n(m[0])} ${n(m[1])} ${n(q[0])} ${n(q[1])}`,
          );
        }),
        ...look(at[0], at[1], 10),
        pen(
          INK,
          one(
            "line",
            poly(
              range(14, (i, t) =>
                ring(from - 0.5 + t * 0.32, 118 - Math.sin(t * 3) * 5),
              ),
            ),
          ),
        ),
        pen(
          "#e8563a",
          one(
            "line",
            `${poly([from - 0.6, from - 0.66, from - 0.72].map((a) => ring(a, 127)))}${poly([ring(from - 0.79, 134), ring(from - 0.72, 127), ring(from - 0.79, 120)])}`,
          ),
        ),
        pen(INK, one("gold", circle(...ring(from - 0.47, 131), 2))),
        ...[
          [62, 66, 12],
          [340, 60, 14],
          [54, 346, 14],
          [346, 350, 11],
        ].map((p) => one("gold", spark(...p))),
      ];
    },
  };

  // The constellation behind each creature: one thread, joint to joint. It may double back.
  const joints = {
    moth: [
      [142, 66],
      [192, 118],
      [100, 70],
      [28, 68],
      [30, 124],
      [40, 182],
      [120, 214],
      [186, 222],
      [102, 268],
      [132, 372],
      [186, 268],
      [200, 302],
      [214, 268],
      [268, 372],
      [298, 268],
      [214, 222],
      [280, 214],
      [360, 182],
      [370, 124],
      [372, 68],
      [300, 70],
      [208, 118],
      [258, 66],
    ],
    owl: [
      [100, 336],
      [44, 352],
      [44, 306],
      [122, 330],
      [104, 240],
      [124, 160],
      [124, 110],
      [132, 62],
      [168, 90],
      [200, 94],
      [232, 90],
      [268, 62],
      [276, 110],
      [276, 160],
      [296, 240],
      [278, 330],
      [360, 292],
      [372, 316],
      [300, 340],
    ],
    jellyfish: [
      [118, 318],
      [106, 250],
      [112, 196],
      [78, 186],
      [90, 112],
      [138, 62],
      [200, 46],
      [262, 62],
      [310, 112],
      [322, 186],
      [288, 196],
      [294, 250],
      [282, 318],
    ],
    whale: [
      [106, 78],
      [150, 124],
      [206, 82],
      [150, 124],
      [80, 158],
      [46, 236],
      [110, 292],
      [196, 292],
      [276, 314],
      [262, 274],
      [330, 220],
      [358, 172],
      [396, 126],
      [396, 96],
      [366, 122],
      [314, 90],
      [338, 124],
      [326, 160],
      [256, 140],
      [150, 124],
    ],
    snail: [
      [36, 142],
      [62, 198],
      [84, 128],
      [66, 196],
      [50, 244],
      [84, 290],
      [170, 312],
      [280, 316],
      [372, 316],
      [306, 272],
      [326, 196],
      [294, 116],
      [222, 84],
      [146, 114],
      [118, 188],
      [132, 240],
    ],
    cat: [
      [336, 232],
      [382, 282],
      [340, 334],
      [262, 352],
      [200, 357],
      [138, 352],
      [124, 322],
      [142, 250],
      [152, 190],
      [108, 150],
      [112, 100],
      [121, 33],
      [155, 88],
      [200, 80],
      [245, 88],
      [279, 33],
      [288, 100],
      [292, 150],
      [248, 190],
      [258, 250],
      [274, 318],
    ],
    swan: [
      [50, 100],
      [92, 58],
      [117, 16],
      [148, 74],
      [146, 122],
      [136, 180],
      [180, 222],
      [214, 220],
      [232, 122],
      [280, 102],
      [330, 132],
      [364, 190],
      [384, 250],
      [330, 314],
      [226, 332],
      [140, 306],
      [94, 240],
      [104, 182],
      [110, 136],
      [50, 100],
    ],
    koi: [
      [186, 26],
      [228, 64],
      [234, 126],
      [322, 176],
      [300, 216],
      [224, 196],
      [250, 226],
      [214, 262],
      [226, 300],
      [314, 266],
      [284, 338],
      [266, 396],
      [208, 330],
      [166, 276],
      [94, 256],
      [140, 226],
      [136, 176],
      [66, 190],
      [22, 122],
      [134, 122],
      [144, 64],
      [186, 26],
    ],
    stag: [
      [56, 150],
      [92, 102],
      [44, 50],
      [64, 14],
      [116, 26],
      [154, 12],
      [212, 14],
      [246, 32],
      [198, 88],
      [160, 132],
      [196, 200],
      [250, 200],
      [314, 212],
      [344, 224],
      [324, 250],
      [312, 320],
      [307, 388],
      [288, 388],
      [276, 292],
      [188, 294],
      [158, 388],
      [140, 388],
      [142, 300],
      [118, 220],
      [118, 162],
      [56, 150],
    ],
    octopus: [
      [148, 342],
      [168, 268],
      [148, 206],
      [66, 246],
      [38, 172],
      [66, 146],
      [100, 170],
      [66, 146],
      [38, 172],
      [66, 246],
      [148, 206],
      [122, 130],
      [140, 68],
      [200, 40],
      [260, 68],
      [278, 130],
      [252, 206],
      [334, 246],
      [362, 172],
      [334, 146],
      [300, 170],
      [334, 146],
      [362, 172],
      [334, 246],
      [252, 206],
      [232, 268],
      [252, 342],
    ],
    beetle: [
      [200, 8],
      [240, 46],
      [312, 100],
      [260, 152],
      [278, 214],
      [370, 212],
      [282, 244],
      [268, 296],
      [346, 350],
      [248, 330],
      [200, 364],
      [152, 330],
      [54, 350],
      [132, 296],
      [118, 244],
      [30, 212],
      [122, 214],
      [140, 152],
      [88, 100],
      [160, 46],
      [200, 8],
    ],
    serpent: [
      [152, 87],
      [113, 112],
      [85, 149],
      [73, 193],
      [76, 240],
      [96, 281],
      [130, 313],
      [173, 331],
      [219, 333],
      [263, 318],
      [298, 288],
      [321, 248],
      [328, 202],
      [318, 157],
      [293, 118],
      [256, 91],
      [262, 84],
      [238, 56],
      [206, 58],
      [186, 74],
    ],
  };
  // A name lights stars along that thread: one a letter, where the letter's own number puts it.
  // Returns the joints and stars on the 400 plate. Each star's "at" is how far along it sits, 0 to 1.
  const traced = new Map();
  function trace(name, id = creatureFor(name).id) {
    const key = `${id} ${name}`;
    if (traced.has(key)) return traced.get(key);
    // Held a little off the creature, like a halo
    const path = joints[id].map(([x, y]) => [
        200 + (x - 200) * 1.03,
        200 + (y - 200) * 1.03,
      ]),
      far = [0];
    path
      .slice(1)
      .forEach(([x, y], i) =>
        far.push(far[i] + Math.hypot(x - path[i][0], y - path[i][1])),
      );
    const total = far.at(-1),
      { stars } = root.generateConstellation(name),
      count = stars.length,
      open = path.map((p, i) => i);
    const lit = stars.map((star, i) => {
      const own = (star.x * 97.3 + star.y * 41.7) % 1,
        want = ((i + 0.18 + Math.abs(own) * 0.64) / count) * total;
      // Settle on a joint if one is free nearby, never on another letter's star.
      let best = -1;
      for (const j of open)
        if (
          Math.abs(far[j] - want) < (total / count) * 0.32 &&
          (best < 0 || Math.abs(far[j] - want) < Math.abs(far[best] - want))
        )
          best = j;
      if (best >= 0) {
        const [x, y] = path[best];
        for (let k = open.length - 1; k >= 0; k--)
          if (Math.hypot(path[open[k]][0] - x, path[open[k]][1] - y) < 2)
            open.splice(k, 1);
        return { x, y, at: far[best] / total, size: star.size };
      }
      const j = Math.max(
          1,
          far.findIndex((d) => d >= want),
        ),
        t = (want - far[j - 1]) / (far[j] - far[j - 1] || 1);
      return {
        x: path[j - 1][0] + (path[j][0] - path[j - 1][0]) * t,
        y: path[j - 1][1] + (path[j][1] - path[j - 1][1]) * t,
        at: want / total,
        size: star.size,
      };
    });
    const result = { path, far: far.map((d) => d / total), stars: lit };
    if (traced.size > 60) traced.delete(traced.keys().next().value);
    traced.set(key, result);
    return result;
  }
  // Draws it over a creature painted at (x, y) with this side.
  function constellate(
    c,
    name,
    x,
    y,
    side,
    { progress = 1, note = -1, labels, font = "serif", flip, id } = {},
  ) {
    const { path, far, stars } = trace(name, id),
      k = side / 400,
      at = (p) => [
        x + (p[0] - 200) * k * (flip ? -1 : 1),
        y + (p[1] - 200) * k,
      ],
      way = path.map(at),
      small = Math.min(1, Math.sqrt(9 / stars.length)) * 0.3 + 0.7,
      letters = Array.from(name),
      reach = Math.min(1, Math.max(0, progress));
    const thread = (to) => {
      c.beginPath();
      c.moveTo(...way[0]);
      for (let i = 1; i < way.length; i++) {
        if (far[i] <= to) c.lineTo(...way[i]);
        else {
          const t = (to - far[i - 1]) / (far[i] - far[i - 1] || 1);
          if (t > 0)
            c.lineTo(
              way[i - 1][0] + (way[i][0] - way[i - 1][0]) * t,
              way[i - 1][1] + (way[i][1] - way[i - 1][1]) * t,
            );
          break;
        }
      }
      c.stroke();
    };
    c.save();
    c.lineCap = c.lineJoin = "round";
    if (reach > 0)
      for (const [color, width] of [
        ["#071420cc", 5.2],
        ["#fff6da", 1.9],
      ]) {
        c.strokeStyle = color;
        c.lineWidth = Math.max(width * k, width > 3 ? 1.6 : 0.6);
        thread(reach);
      }
    c.fillStyle = "#fff6da";
    way.forEach(([px, py], i) => {
      if (far[i] > reach || !reach) return;
      c.beginPath();
      c.arc(px, py, 3 * k, 0, TAU);
      c.fill();
    });
    stars.forEach((s, i) => {
      const age = (reach - s.at) / 0.12;
      if (age <= 0 && reach < 1) return;
      const [px, py] = at([s.x, s.y]),
        fresh = progress >= 1 ? 0 : 1 - Math.min(1, age),
        on = i === note,
        r = (13 + s.size * 130) * k * small * (on ? 1.8 : 1 + fresh * 1.3);
      c.fillStyle = "#071420";
      c.fill(new Path2D(spark(px, py, r * 1.45)));
      c.beginPath();
      c.arc(px, py, r * 0.42, 0, TAU);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fill(new Path2D(spark(px, py, r)));
      if (fresh || on) {
        c.strokeStyle = "#ffe9bd";
        c.lineWidth = 1.4 * k;
        c.globalAlpha = on ? 0.8 : fresh;
        c.beginPath();
        c.arc(px, py, (on ? 26 : 12 + (1 - fresh) * 30) * k, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
      }
      if (!labels || letters.length > 14 || !letters[i]?.trim()) return;
      const away = Math.atan2(s.y - 205, (s.x - 200) * (flip ? -1 : 1) || 1),
        size = 19 * k,
        tx = Math.max(
          x - side * 0.48,
          Math.min(x + side * 0.48, px + Math.cos(away) * 21 * k),
        ),
        ty = py + Math.sin(away) * 21 * k;
      c.font = `400 ${size}px ${typeof font === "function" ? font(letters[i]) : font}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.strokeStyle = "#071420";
      c.lineWidth = 4.4 * k;
      c.strokeText(letters[i], tx, ty);
      c.fillStyle = "#fff1cf";
      c.fillText(letters[i], tx, ty);
    });
    c.restore();
  }

  // name, colours (field, glow), and a short myth
  const list = [
    [
      "moth",
      "Moth",
      "#6e1f26",
      "#c4512f",
      "Ate a king’s velvet cloak, one hole at a time, until it looked like the night. The king was so pleased he made it a duke.",
    ],
    [
      "owl",
      "Owl",
      "#143c38",
      "#3b8d7e",
      "Knows the answer, but was never asked. Has been waiting politely since the invention of clocks.",
    ],
    [
      "jellyfish",
      "Jellyfish",
      "#123a5e",
      "#3a86a8",
      "Fell in love with the Moon’s reflection and followed it out to sea. They are very happy. Nobody has told it.",
    ],
    [
      "whale",
      "Whale",
      "#0e3f50",
      "#3a93a0",
      "Swallowed a lighthouse by accident. Sailors still steer by the light behind its teeth.",
    ],
    [
      "snail",
      "Snail",
      "#7d4516",
      "#dd9a35",
      "Entered a race against the dawn in the year 602. Still running. Quietly confident.",
    ],
    [
      "cat",
      "Cat",
      "#3a2a30",
      "#a8653f",
      "Sat on the map of the heavens and would not move, so astronomers drew the stars around it.",
    ],
    [
      "swan",
      "Swan",
      "#24565e",
      "#7fb8a0",
      "Stole a crown to see how it felt. It felt correct.",
    ],
    [
      "koi",
      "Koi",
      "#93321c",
      "#e5713a",
      "Swam up a waterfall to see what was at the top. Found another waterfall. Went up that too.",
    ],
    [
      "stag",
      "Stag",
      "#29471f",
      "#8a9a45",
      "Keeps lost stars in its antlers until somebody comes to collect them. Nobody ever remembers the ticket.",
    ],
    [
      "beetle",
      "Beetle",
      "#0f4a45",
      "#2f9a7c",
      "Rolls the Moon uphill every evening. Lets go every morning. Calls it a career.",
    ],
    [
      "octopus",
      "Octopus",
      "#5c1f30",
      "#c4574a",
      "Can write eight letters at once. All of them are to the same person.",
    ],
    [
      "serpent",
      "Serpent",
      "#1c3558",
      "#5c8fb0",
      "Was asked to guard a secret and forgot what it was. Guards everything now, to be safe.",
    ],
  ].map(([id, name, field, glow, myth], i) => ({
    id,
    name,
    field,
    glow,
    myth,
    number: i,
    numeral: [
      "I",
      "II",
      "III",
      "IV",
      "V",
      "VI",
      "VII",
      "VIII",
      "IX",
      "X",
      "XI",
      "XII",
    ][i],
  }));

  const omens = {
    rises: [
      "just before an apology",
      "when the kettle is nearly boiling",
      "over the last bus home",
      "whenever two people reach for the same book",
      "on the first warm night of the year",
      "at the exact end of a good film",
      "when someone hums in a lift",
      "over kitchens, after midnight",
      "when the power goes out",
      "a little late, with an excuse",
      "in the pause before a yes",
      "when it has just stopped raining",
      "during long phone calls",
      "over rooftops with one light on",
      "when a stranger holds the door too long",
      "after the second cup of tea",
      "whenever somebody says “one last thing”",
      "as the train pulls out",
      "when the dog hears it first",
      "ten minutes before the alarm",
      "whenever people clap for a landing plane",
      "over car parks, reluctantly",
      "when the soup is finally cool enough",
      "just as you sit down",
      "in the middle of a good sneeze",
      "whenever a cat changes its mind",
      "when the printer works first time",
      "at the bottom of the biscuit tin",
      "when somebody finds their glasses on their head",
      "during the quiet bit of a wedding",
      "when the washing machine starts to sing",
      "over bridges, for the view",
      "when a plan is cancelled and nobody minds",
      "the moment the music gets good",
    ],
    luck: [
      "borrowed umbrellas",
      "second dates",
      "finding the other sock",
      "letters sent without rereading",
      "new haircuts",
      "jumping the last three stairs",
      "toast that lands butter side up",
      "leaving parties at the right time",
      "naming boats",
      "parallel parking",
      "picking the fastest queue",
      "telling the truth by accident",
      "ripe avocados",
      "dancing badly on purpose",
      "window seats",
      "guessing the time",
      "being early by mistake",
      "the last slice",
      "compliments from children",
      "keys that turn first time",
      "dreams about houses",
      "coats with deep pockets",
      "saying hello to dogs",
      "knots",
      "catching things without looking",
      "getting the joke before the end",
      "tomatoes",
      "waving back at the right person",
      "long corridors",
      "second-hand books with notes in them",
      "singing the wrong words",
      "opening jars",
      "fresh sheets",
      "taking the scenic route",
    ],
    fears: [
      "Tuesdays",
      "group photos",
      "the word “actually”",
      "lids that almost fit",
      "being perceived",
      "small talk with dentists",
      "unlabelled leftovers",
      "automatic taps",
      "loose carpet",
      "other people’s alarm clocks",
      "voicemail",
      "very clean windows",
      "the end of the biscuit packet",
      "wet sleeves",
      "escalators that have stopped",
      "the phrase “we need to talk”",
      "mannequins, slightly",
      "opening the group chat",
      "geese",
      "unlit bathrooms",
      "people who read over shoulders",
      "the last page",
      "balloons near corners",
      "reply all",
      "moths, if we are honest",
      "singing Happy Birthday",
      "deep snow",
      "bananas on a Thursday",
      "revolving doors",
      "being asked for a fun fact",
      "wasps with ambition",
      "the noise a chair makes",
      "forgetting a name mid-sentence",
      "low batteries",
    ],
  };
  function hash(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    // Mix once more, so short, similar names spread across the deck.
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  }
  function creatureFor(name) {
    const key = String(name).slice(0, 60).trim().toLowerCase();
    if (!key) return null;
    const pick = (salt, items) => items[hash(`${salt}:${key}`) % items.length];
    return {
      ...list[hash(key) % list.length],
      rises: pick("rises", omens.rises),
      luck: pick("luck", omens.luck),
      fears: pick("fears", omens.fears),
    };
  }

  const cache = {};
  // Some drawings come as lists of moving parts: note where each one ends.
  function shapes(id) {
    if (cache[id]) return cache[id];
    const drawn = draw[id](),
      ends = Array.isArray(drawn[0])
        ? drawn.map((_, i) => drawn.slice(0, i + 1).flat().length - 1)
        : null;
    cache[id] = drawn.flat().map((s) => ({
      ...s,
      path: new Path2D(s.d),
      pieces: s.parts?.map((d) => new Path2D(d)),
      rim: s.edge && new Path2D(s.edge),
      box: s.kind === "body" || s.kind === "mass" ? bounds(s.d) : null,
    }));
    cache[id].ends = ends;
    return cache[id];
  }
  const partsOf = (id) => {
    const { ends } = shapes(id),
      { parts } = root.Creatures.cast[id];
    return ends ? parts.map((p, i) => ({ ...p, to: ends[i] })) : parts;
  };
  // Rasterise small and read back the box a path covers, near enough for lighting it.
  let scan = null;
  function bounds(d) {
    scan ??= Object.assign(document.createElement("canvas"), {
      width: 160,
      height: 160,
    }).getContext("2d", { willReadFrequently: true });
    const path = new Path2D(d);
    scan.setTransform(1, 0, 0, 1, 0, 0);
    scan.clearRect(0, 0, 160, 160);
    scan.setTransform(0.25, 0, 0, 0.25, 10, 10);
    scan.lineWidth = 5;
    scan.fill(path);
    scan.stroke(path);
    const a = scan.getImageData(0, 0, 160, 160).data;
    let l = 159,
      t = 159,
      r = 0,
      b = 0;
    for (let i = 3; i < a.length; i += 4)
      if (a[i]) {
        const x = ((i - 3) / 4) % 160,
          y = Math.floor((i - 3) / 640);
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
    return [(l - 10) * 4, (t - 10) * 4, (r - l) * 4 + 4, (b - t) * 4 + 4];
  }
  const solid = (color) => /^#[0-9a-f]{6}$/i.test(color || "");
  const tint = (a, b, t) => {
    const { hex, mix } = root.Engrave;
    return (
      "#" +
      mix(hex(a), hex(b), t)
        .map((v) => Math.round(v).toString(16).padStart(2, "0"))
        .join("")
    );
  };

  // Engraving takes some milliseconds, so each finished picture is kept and stamped.
  const kept = new Map();
  function stamp(c, key, w, h, alpha, fn) {
    const m = c.getTransform(),
      k = Math.hypot(m.a, m.b) || 1,
      pw = Math.ceil(w * k),
      ph = Math.ceil(h * k);
    if (pw * ph > 5e6 || !pw || !ph) return fn(c, alpha);
    key += `|${pw}x${ph}`;
    let plate = kept.get(key);
    if (plate) kept.delete(key);
    else {
      plate = document.createElement("canvas");
      plate.width = pw;
      plate.height = ph;
      const p = plate.getContext("2d");
      p.scale(pw / w, ph / h);
      fn(p, 1);
    }
    kept.set(key, plate);
    if (kept.size > 12) kept.delete(kept.keys().next().value);
    c.save();
    c.globalAlpha *= alpha;
    c.drawImage(plate, 0, 0, w, h);
    c.restore();
  }

  // Paint a creature centred on (x, y). ink: { line, gold, fill, dark }
  // A solid fill is engraved in relief. A clear or missing one leaves only the line drawing.
  function paint(c, id, x, y, size, ink, alpha = 1) {
    c.save();
    c.translate(x - size / 2, y - size / 2);
    stamp(
      c,
      `${id}|${ink.line}|${ink.gold}|${ink.fill}|${ink.dark}|${Boolean(ink.coat)}`,
      size,
      size,
      alpha,
      (p, a) => engrave(p, id, size, ink, a),
    );
    c.restore();
  }
  const full = (skin) => [
    tint(skin[0], "#05101c", 0.45),
    skin[0],
    skin[1],
    tint(skin[1], skin[2], 0.5),
    skin[2],
    skin[3],
  ];
  // from, to and only pick some of the shapes; only is one side of a mirrored pair.
  function engrave(c, id, size, ink, alpha, from = 0, to = 1e3, only = -1) {
    const { form } = root.Engrave,
      k = size / 400,
      coat = ink.coat && root.Creatures.cast?.[id],
      relief = coat || (solid(ink.fill) && solid(ink.line));
    const inks = relief && [
      tint(ink.fill, "#05101c", 0.62),
      tint(ink.fill, "#05101c", 0.3),
      tint(ink.fill, ink.line, 0.1),
      tint(ink.fill, ink.line, 0.34),
      tint(ink.fill, ink.line, 0.62),
      ink.line,
    ];
    const heavy = coat ? 5 : 3.4,
      light = coat ? 1.6 : 1.3;
    c.save();
    c.globalAlpha *= alpha;
    c.scale(k, k);
    c.lineJoin = c.lineCap = "round";
    let count = 0,
      bodies = -1,
      index = -1;
    for (const s of shapes(id)) {
      index++;
      if (s.box) bodies++;
      if (index < from || index > to) {
        if (s.box) count += s.both ? 2 : 1;
        continue;
      }
      const ownPen = coat && (s.pen || coat.pen?.[index]);
      for (const side of s.both ? [0, 1] : [0]) {
        if (only >= 0 && side !== only) continue;
        c.save();
        if (side) {
          c.translate(400, 0);
          c.scale(-1, 1);
        }
        if (s.kind === "gold" || s.kind === "dark") {
          c.fillStyle = ownPen || ink[s.kind];
          c.fill(s.path);
        } else if (s.box) {
          const skin =
            coat && full(s.skin || coat.skins[bodies] || coat.skins.at(-1));
          const parts = s.pieces || [s.path];
          c.strokeStyle = coat ? coat.edge || ink.dark : ink.line;
          c.lineWidth = heavy;
          for (const p of s.rim ? [s.rim] : parts) c.stroke(p);
          for (const p of parts)
            if (relief)
              form(c, p, {
                box: s.box,
                mask: parts,
                inks: skin || inks,
                base: skin ? 0.4 : 0.24,
                light: [side ? -0.5 : 0.5, -0.72, 0.42],
                gap: Math.max(2.6, 1.7 / k),
                len: 13,
                wide: Math.max(1.25, 0.8 / k),
                gain: 1.02,
                rim: skin ? skin[5] : ink.line,
                seed: ++count * 13 + 3,
                round: 0.2,
              });
            else if (s.pieces || !ink.fill) continue;
            else {
              c.fillStyle = ink.fill;
              c.fill(p);
            }
          for (const mark of (coat && (s.marks || coat.marks?.[bodies])) ||
            []) {
            c.save();
            const all = new Path2D();
            for (const p of parts) all.addPath(p);
            c.clip(all);
            form(c, mark.d, {
              box: s.box,
              mask: parts,
              inks: full(mark.inks),
              base: 0.4,
              light: [side ? -0.5 : 0.5, -0.72, 0.42],
              gap: Math.max(2.6, 1.7 / k),
              len: 13,
              wide: Math.max(1.25, 0.8 / k),
              gain: 1.02,
              rim: mark.inks[3],
              seed: count * 17 + 5,
              round: 0.2,
            });
            c.restore();
          }
        } else {
          const wing =
            coat?.pale && index >= coat.pale[0] && index <= coat.pale[1];
          c.strokeStyle =
            ownPen ||
            (!wing && coat && (s.kind === "fine" ? coat.fine : coat.line)) ||
            ink.line;
          if (coat?.thick?.includes(index)) {
            const own = c.strokeStyle;
            c.strokeStyle = ink.dark;
            c.lineWidth = 12;
            c.stroke(s.path);
            c.strokeStyle = own;
            c.lineWidth = 7.5;
            c.stroke(s.path);
            c.restore();
            continue;
          }
          c.lineWidth = s.kind === "fine" ? light : 2.8;
          if (s.kind === "fine") c.globalAlpha *= 0.8;
          c.stroke(s.path);
        }
        c.restore();
      }
    }
    c.restore();
  }

  /* ---------- the same creatures, alive ---------- */
  // Each moving part is engraved once, then only shifted about.
  // When a story has two of the same creature, the second wears another coat.
  const TWIN = {
    moth: 150,
    owl: 165,
    jellyfish: 250,
    whale: 95,
    snail: 215,
    cat: 175,
    koi: 190,
    stag: 170,
    beetle: 205,
    octopus: 200,
    serpent: 215,
  };
  function dye(id) {
    // White does not take a turn of colour, so the other swan is a dusky one.
    if (id === "swan")
      return [
        [0.66, 0, 0],
        [0, 0.5, 0],
        [0, 0, 0.68],
      ];
    const a = (TWIN[id] * Math.PI) / 180,
      cos = Math.cos(a),
      sin = Math.sin(a);
    // Turns the colour and leaves the light alone.
    return [
      [
        0.213 + cos * 0.787 - sin * 0.213,
        0.715 * (1 - cos - sin),
        0.072 * (1 - cos) + sin * 0.928,
      ],
      [
        0.213 * (1 - cos) + sin * 0.143,
        0.715 + cos * 0.285 + sin * 0.14,
        0.072 * (1 - cos) - sin * 0.283,
      ],
      [
        0.213 * (1 - cos) - sin * 0.787,
        0.715 * (1 - cos) + sin * 0.715,
        0.072 + cos * 0.928 + sin * 0.072,
      ],
    ];
  }
  function redye(canvas, id) {
    const c = canvas.getContext("2d"),
      picture = c.getImageData(0, 0, canvas.width, canvas.height),
      d = picture.data,
      m = dye(id);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
      for (let k = 0; k < 3; k++)
        d[i + k] = m[k][0] * r + m[k][1] * g + m[k][2] * b;
    }
    c.putImageData(picture, 0, 0);
  }
  const redyed = (hex, id) => {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `rgb(${dye(id).map((m) => Math.max(0, Math.min(255, Math.round(m[0] * rgb[0] + m[1] * rgb[1] + m[2] * rgb[2]))))})`;
  };
  const plates = new Map();
  function plate(id, i, side, px, ink) {
    const parts = partsOf(id),
      key = `${id} ${i} ${side} ${px} ${ink.fill} ${ink.twin ? 2 : 1}`;
    let p = plates.get(key);
    if (p) plates.delete(key);
    else {
      p = document.createElement("canvas");
      p.width = p.height = px;
      const c = p.getContext("2d");
      engrave(
        c,
        id,
        px,
        ink,
        1,
        i ? parts[i - 1].to + 1 : 0,
        parts[i].to,
        side,
      );
      if (ink.twin) redye(p, id);
    }
    plates.set(key, p);
    if (plates.size > 40) plates.delete(plates.keys().next().value);
    return p;
  }
  function perform(c, id, x, y, size, ink, t, asleep = false) {
    const { all = [] } = root.Creatures.cast[id],
      parts = partsOf(id),
      m = c.getTransform(),
      // A few set sizes, or a creature that sways or squashes would be cut anew each time.
      need = Math.max(8, size * Math.hypot(m.a, m.b)),
      px = Math.min(
        1400,
        Math.ceil(2 ** (Math.ceil(Math.log2(need) * 8 - 0.02) / 8)),
      );
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(size / 400, size / 400);
    for (const move of all) move(c, t);
    parts.forEach((part, i) => {
      for (const side of part.mirror ? [0, 1] : [-1]) {
        const picture = plate(id, i, side, px, ink);
        c.save();
        if (side === 1) {
          c.translate(400, 0);
          c.scale(-1, 1);
        }
        for (const move of part.move || []) move(c, t);
        if (side === 1) {
          c.translate(400, 0);
          c.scale(-1, 1);
        }
        if (part.warp && t > 0) {
          // Each strip leans to meet the next one, so a rippling edge stays smooth.
          const s = Math.max(1, Math.round(px / 100)),
            u = 400 / px;
          for (let y = 0; y < px; y += s) {
            const h = Math.min(s + 1, px - y),
              a = part.warp(y * u, t),
              q = (part.warp((y + s) * u, t) - a) / (s * u);
            c.save();
            c.transform(1, 0, q, 1, a - q * y * u, 0);
            c.drawImage(picture, 0, y, px, h, 0, y * u, 400, h * u);
            c.restore();
          }
        } else c.drawImage(picture, 0, 0, 400, 400);
        blink(c, id, part, t, asleep, ink.twin);
        c.restore();
      }
    });
    c.restore();
  }
  function blink(c, id, part, t, asleep, twin) {
    const face = asleep && part.sleep ? part.sleep : part;
    if (!face.lid || (t <= 0 && !asleep)) return;
    const p = (t % part.every) - (part.every - 0.34);
    if (p < 0 && !asleep) return;
    const shut = Math.min(1, Math.sin((p / 0.34) * Math.PI) * 1.5);
    const lid = twin ? face.lid.map((hex) => redyed(hex, id)) : face.lid;
    const eyes =
      face.lids ||
      part.eyes.map((i) => {
        const [x, y, r] = shapes(id)
          [i].d.match(/-?[\d.]+/g)
          .map(Number);
        return [x - r, y, r + 1.5];
      });
    for (const [x, y, rx, ry = rx] of eyes) {
      c.save();
      if (part.warp) c.translate(part.warp(y, t), 0);
      if (asleep || shut > 0.9) {
        sleep(c, x, y, rx + 0.8, ry + 0.8, lid);
        c.restore();
        continue;
      }
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, 7);
      c.clip();
      c.fillStyle = lid[0];
      c.fillRect(x - rx, y - ry, rx * 2, ry * 1.9 * shut);
      c.fillStyle = lid[1];
      c.fillRect(x - rx, y - ry + ry * 1.9 * shut - 2, rx * 2, 3.4);
      c.restore();
    }
  }
  // An eye that is shut for the night: a soft lid, a deep curve, and lashes
  function sleep(c, x, y, rx, ry, [skin, ink]) {
    c.save();
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fillStyle = skin;
    c.fill();
    c.clip();
    c.lineCap = "round";
    // Cuts that follow the roundness of the lid
    c.strokeStyle = ink;
    c.globalAlpha = 0.22;
    c.lineWidth = Math.max(0.8, rx * 0.06);
    c.beginPath();
    for (let i = 1; i < 6; i++) {
      const q = -0.95 + i * 0.24;
      c.moveTo(x - rx, y + q * ry + ry * 0.2);
      c.quadraticCurveTo(
        x,
        y + q * ry - ry * 0.34,
        x + rx,
        y + q * ry + ry * 0.2,
      );
    }
    c.stroke();
    c.restore();
    c.strokeStyle = ink;
    c.lineCap = "round";
    c.lineWidth = Math.max(1.8, rx * 0.15);
    const at = (u) => [
      x + rx * (u * 2 - 1),
      y + ry * (0.08 + 0.62 * 4 * u * (1 - u)),
    ];
    c.beginPath();
    c.moveTo(...at(0));
    for (let i = 1; i <= 16; i++) c.lineTo(...at(i / 16));
    c.stroke();
    c.lineWidth = Math.max(1.3, rx * 0.1);
    c.beginPath();
    for (const u of [0.2, 0.4, 0.6, 0.8]) {
      const [px, py] = at(u);
      c.moveTo(px, py);
      c.lineTo(px + (u - 0.5) * rx * 0.7, py + ry * 0.38);
    }
    c.stroke();
  }

  /* ---------- the places they live, for the window of a card ---------- */
  // Paints 0,0 to w,h behind the creature. ink: { fill, line, gold, dark, glow? }
  function world(c, id, w, h, ink) {
    const glow = ink.glow || list.find((x) => x.id === id).glow;
    stamp(
      c,
      `world|${id}|${ink.fill}|${ink.line}|${glow}|${ink.night || ""}`,
      w,
      h,
      1,
      (p, a) => {
        p.save();
        p.globalAlpha *= a;
        p.scale(w / 300, w / 300);
        scenery(p, id, (h / w) * 300, { ...ink, glow });
        p.restore();
      },
    );
  }
  function scenery(c, id, H, ink) {
    const { form, ramp, cut, Bins, rng } = root.Engrave,
      r = rng(id.length * 97 + id.charCodeAt(0)),
      W = 300;
    const deep = tint(ink.fill, "#05101c", 0.55),
      shade = tint(ink.fill, "#05101c", 0.25),
      mid = tint(ink.fill, ink.glow, 0.5),
      pale = tint(ink.glow, ink.line, 0.45);
    const T = [deep, shade, ink.fill, mid, ink.glow, pale],
      tone = ramp(T),
      bins = new Bins();
    const put = (t, ...a) =>
        cut(bins.get(tone(Math.round(Math.max(0, t) * 12) / 12)), ...a),
      done = () => bins.flush(c);
    const E = {
      inks: T,
      gap: 2.8,
      len: 13,
      wide: 1.2,
      edge: 1.3,
      ink: deep,
      light: [0.4, -0.75, 0.4],
    };
    const shape = (d, o) => form(c, d, { ...E, box: bounds(d), ...o });
    const line = (d, wd = 1.2, col = pale) => {
      c.strokeStyle = col;
      c.lineWidth = wd;
      c.lineCap = c.lineJoin = "round";
      c.stroke(new Path2D(d));
    };
    const fill = (d, col) => {
      c.fillStyle = col;
      c.fill(new Path2D(d));
    };
    const mirror = (fn) => {
      for (const s of [0, 1]) {
        c.save();
        if (s) {
          c.translate(W, 0);
          c.scale(-1, 1);
        }
        fn(s);
        c.restore();
      }
    };
    // The air: cuts turn around a light at (x, y).
    const air = (x, y, reach = 170, up = 0.62, down = 0.12) => {
      c.fillStyle = tone(0.34);
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 2600; i++) {
        const px = r() * W,
          py = r() * H,
          d = Math.hypot(px - x, py - y),
          t =
            down +
            (up - down) * Math.exp(-((d / reach) ** 2) * 1.6) +
            (r() - 0.5) * 0.16;
        put(
          t,
          px,
          py,
          Math.atan2(py - y, px - x) + 1.57,
          8 + r() * 12,
          0.5 + t * 1.3,
          1.5,
        );
      }
      done();
    };
    const disc = (x, y, q, kind = ink.gold) => {
      // At night the only Moon is the one in the story.
      if (ink.night) return;
      shape(circle(x, y, q), {
        inks: [
          tint(ink.gold, ink.fill, 0.5),
          tint(ink.gold, ink.fill, 0.2),
          kind,
          ink.line,
        ],
        base: 0.7,
        gap: 2.2,
        edge: 1.6,
        round: 0.6,
      });
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU,
          f = q * 1.14,
          l = q * (i % 2 ? 0.16 : 0.3);
        line(
          `M${n(x + Math.cos(a) * f)} ${n(y + Math.sin(a) * f)}L${n(x + Math.cos(a) * (f + l))} ${n(y + Math.sin(a) * (f + l))}`,
          0.9,
        );
      }
    };
    const land = (f, t0, seed) => {
      let d = `M-6 ${H + 6}L-6 ${n(f(-6))}`;
      for (let x = 0; x <= W + 6; x += 6) d += `L${x} ${n(f(x))}`;
      shape(d + `L${W + 6} ${H + 6}Z`, {
        box: [-6, H * 0.3, W + 12, H * 0.7 + 6],
        flow: (x) => Math.atan((f(x + 4) - f(x - 4)) / 8),
        tone: (x, y) => t0 - (y - f(x)) / 130,
        gain: 0.18,
        seed,
        len: 20,
        base: 0.12,
      });
    };
    const water = (y0, x, spread = 60) => {
      fill(`M0 ${y0}H${W}V${H}H0Z`, tone(0.16));
      for (let y = y0 + 2; y < H; y += 3.4)
        for (let px = -r() * 20; px < W; ) {
          const l = 10 + r() * 26,
            near = Math.exp(
              -(((px + l / 2 - x) / (spread * (0.4 + (y - y0) / 90))) ** 2),
            );
          put(
            0.2 + near * 0.72 + (r() - 0.5) * 0.24,
            px,
            y + Math.sin(px / 14 + y) * 0.8,
            0,
            l,
            0.9,
            Math.sin(px + y) * 1.4,
          );
          px += l * 1.05;
        }
      done();
    };
    const reeds = (x0, x1, y, tall, count) => {
      for (let i = 0; i < count; i++) {
        const x = x0 + r() * (x1 - x0),
          l = tall * (0.5 + r() * 0.6);
        put(
          0.1 + r() * 0.5,
          x,
          y + r() * 8,
          -1.57 + (r() - 0.5) * 0.5,
          l,
          1.7,
          (r() - 0.5) * 10,
        );
      }
      done();
    };
    const star = (x, y, q) => fill(spark(x, y, q), ink.gold);
    const stars = (count, y1) => {
      for (let i = 0; i < count; i++)
        star(r() * W, r() * y1, 1.6 + r() ** 4 * 5);
    };
    const trunk = (x, q, lean = 0) =>
      shape(
        `M${x - q} ${H + 4}C${x - q * 0.7} ${H * 0.6} ${x - q * 0.6 + lean} ${H * 0.3} ${x - q * 0.8 + lean} -6H${x + q * 0.7 + lean}C${x + q * 0.6 + lean} ${H * 0.3} ${x + q * 0.8} ${H * 0.6} ${x + q * 1.4} ${H + 4}Z`,
        { flow: () => 1.55, gain: 0.7, tone: () => -0.05 },
      );
    const scene = {
      moth() {
        // A velvet cloak, a candle, and holes that have turned into stars
        air(150, H * 0.72, 190, 0.86, 0.1);
        mirror(() => {
          for (let i = 0; i < 4; i++)
            shape(
              `M${-10 + i * 17} -6H${16 + i * 17}C${26 + i * 15} ${H * 0.3} ${2 + i * 12} ${H * 0.62} ${12 + i * 5} ${H + 6}H${-14 + i * 3}C${-12 + i * 12} ${H * 0.6} ${2 + i * 16} ${H * 0.3} ${-10 + i * 17} -6Z`,
              { flow: () => 1.6, light: [0.8, -0.1, 0.4], seed: i + 4 },
            );
          for (let i = 0; i < 9; i++)
            star(8 + r() * 44, r() * H, 2 + r() * 3.5);
        });
        shape(`M136 ${H * 0.88}H164V${H + 4}H136Z`, {
          inks: [mid, ink.glow, pale, ink.line],
          base: 0.5,
          flow: () => 1.57,
        });
        line(
          `M138 ${H * 0.88}q-5 14 2 26M160 ${H * 0.88}q3 10-1 16`,
          2.4,
          ink.line,
        );
        if (ink.night)
          return line(
            `M150 ${H * 0.87}C142 ${H * 0.82} 158 ${H * 0.79} 150 ${H * 0.74}C143 ${H * 0.7} 156 ${H * 0.67} 151 ${H * 0.63}`,
            1.8,
            pale,
          );
        fill(
          `M150 ${H * 0.76}C164 ${H * 0.82} 162 ${H * 0.88} 150 ${H * 0.88}C138 ${H * 0.88} 137 ${H * 0.82} 150 ${H * 0.76}Z`,
          ink.gold,
        );
        fill(
          `M150 ${H * 0.82}C156 ${H * 0.85} 155 ${H * 0.875} 150 ${H * 0.875}C145 ${H * 0.875} 145 ${H * 0.85} 150 ${H * 0.82}Z`,
          ink.line,
        );
      },
      owl() {
        // A wood that keeps the time
        air(150, H * 0.34, 150, 0.7, 0.08);
        disc(150, H * 0.33, 78, pale);
        for (const [x, q, l] of [
          [58, 7, 8],
          [236, 8, -6],
        ])
          trunk(x, q, l);
        trunk(16, 24, -8);
        trunk(290, 22, 10);
        for (const [x, y, q] of [
          [48, H * 0.27, 16],
          [256, H * 0.2, 13],
        ]) {
          line(`M${x} ${y - q}V${y - q - 26}`, 1.2);
          shape(circle(x, y, q), {
            inks: [mid, ink.glow, ink.line],
            base: 0.7,
            edge: 2,
          });
          line(
            `M${x} ${y}V${y - q * 0.7}M${x} ${y}L${x + q * 0.5} ${y + q * 0.2}`,
            1.5,
            deep,
          );
          for (let i = 0; i < 12; i++)
            fill(
              circle(
                x + Math.cos((i / 12) * TAU) * q * 0.8,
                y + Math.sin((i / 12) * TAU) * q * 0.8,
                0.8,
              ),
              deep,
            );
        }
        land((x) => H * 0.9 + Math.sin(x / 40) * 5, 0.34, 3);
        reeds(0, W, H * 0.93, 26, 90);
      },
      jellyfish() {
        // The Moon, seen from under the water
        c.fillStyle = tone(0.2);
        c.fillRect(0, 0, W, H);
        const s = H * 0.13;
        for (let i = 0; i < 2300; i++) {
          const x = r() * W,
            y = s + r() * (H - s),
            a = Math.atan2(y + 40, x - 150),
            ray = Math.sin(a * 26) * 0.12 * (1 - y / H);
          put(
            0.5 - (y / H) * 0.42 + ray + (r() - 0.5) * 0.12,
            x,
            y,
            a,
            12 + r() * 18,
            0.9,
            0,
          );
        }
        done();
        fill(
          `M0 0H${W}V${s}Q262 ${s + 7} 225 ${s}T150 ${s}T75 ${s}T0 ${s}Z`,
          tone(0.12),
        );
        disc(150, s * 0.62, 17);
        line(
          `M0 ${s}Q38 ${s - 8} 75 ${s}T150 ${s}T225 ${s}T300 ${s}M40 ${s + 9}q18-5 34 0t34 0M190 ${s + 11}q18-5 34 0t34 0`,
          1.6,
        );
        land(
          (x) =>
            H * 0.93 -
            16 * Math.exp(-(((x - 40) / 50) ** 2)) -
            22 * Math.exp(-(((x - 270) / 46) ** 2)),
          0.36,
          5,
        );
        for (const [x, y, q] of [
          [34, H * 0.9, 1],
          [64, H * 0.94, 0.7],
          [262, H * 0.88, 1.1],
          [286, H * 0.93, 0.7],
        ])
          for (let i = -2; i < 3; i++)
            shape(
              ribbon(
                bez(
                  [x, y],
                  [x + i * 5 * q, y - 20 * q],
                  [x + i * 17 * q, y - 26 * q],
                  [x + i * 13 * q, y - (56 - Math.abs(i) * 8) * q],
                ),
                (t) => 3.6 * q * (1 - t * 0.5),
                16,
              ),
              { gap: 2.2, gain: 1, seed: i + 5 },
            );
        for (let i = 0; i < 16; i++)
          line(circle(r() * W, H * (0.2 + r() * 0.7), 1.2 + r() * 2.6), 0.9);
      },
      whale() {
        // The other lighthouse, the one it has not swallowed yet
        air(188, H * 0.2, 160, 0.78, 0.12);
        c.save();
        c.translate(-50, 0);
        const y0 = H * 0.18;
        c.save();
        c.globalAlpha *= 0.34;
        fill(
          `M238 ${y0}L-10 ${H * 0.04}V${H * 0.17}ZM238 ${y0}L370 ${H * 0.1}V${H * 0.25}Z`,
          ink.gold,
        );
        c.restore();
        shape(`M230 ${H * 0.66}L233 ${y0 + 12}H245L249 ${H * 0.66}Z`, {
          inks: [shade, mid, pale, ink.line],
          base: 0.5,
          flow: () => 0,
        });
        for (const q of [0.28, 0.4, 0.52])
          fill(
            `M${234 - q * 5} ${H * q}h${10 + q * 10}v${H * 0.04}h${-10 - q * 10}z`,
            deep,
          );
        fill(`M232 ${y0 - 8}h14v20h-14zM229 ${y0 - 7}l10-13l10 13z`, deep);
        fill(circle(239, y0 + 2, 5), ink.gold);
        shape(
          `M200 ${H * 0.68}C210 ${H * 0.58} 222 ${H * 0.61} 232 ${H * 0.58}H254C264 ${H * 0.61} 280 ${H * 0.6} 290 ${H * 0.68}Z`,
        );
        c.restore();
        for (let j = 0; j < 5; j++) {
          const y = H * (0.65 + j * 0.08);
          let d = `M${-30 - j * 13} ${y}`;
          for (let i = 0; i < 9; i++)
            d += `q8 -${15 + j * 2} 24 -${11 + j}q-9 3 -7 11q12 4 27 0`;
          shape(d + `V${H + 6}H-80Z`, {
            box: [-8, y - 24, W + 16, H - y + 30],
            flow: (x) => Math.sin(x / 13 + j) * 0.5,
            tone: (x, yy) => 0.42 - (yy - y) / 60,
            gain: 0.3,
            seed: j + 2,
            base: 0.14,
            ink: pale,
            edge: 1.1,
          });
        }
        stars(14, H * 0.2);
      },
      snail() {
        // The long road to the dawn
        air(196, H * 0.3, 190, 0.98, 0.2);
        for (let i = 0; i < (ink.night ? 0 : 34); i++) {
          const a = Math.PI + (i / 33) * Math.PI;
          line(
            `M${n(196 + Math.cos(a) * 58)} ${n(H * 0.3 + Math.sin(a) * 58)}L${n(196 + Math.cos(a) * (i % 2 ? 96 : 240))} ${n(H * 0.3 + Math.sin(a) * (i % 2 ? 96 : 240))}`,
            i % 2 ? 1 : 1.5,
          );
        }
        disc(196, H * 0.3, 48, ink.line);
        land((x) => H * 0.34 + 12 * Math.sin(x / 44 + 1), 0.5, 2);
        land((x) => H * 0.5 - 16 * Math.sin(x / 70), 0.42, 4);
        shape(
          `M190 ${H * 0.5}C214 ${H * 0.55} 120 ${H * 0.6} 150 ${H * 0.66}C186 ${H * 0.72} 260 ${H * 0.76} 226 ${H * 0.86}L190 ${H + 6}H330V${H * 0.82}C290 ${H * 0.72} 210 ${H * 0.7} 172 ${H * 0.65}C148 ${H * 0.61} 226 ${H * 0.56} 198 ${H * 0.5}Z`,
          { inks: [mid, ink.glow, pale, ink.line], base: 0.6, flow: () => 0.1 },
        );
        land(
          (x) =>
            H * 0.86 +
            5 * Math.sin(x / 30) +
            (x > 170 ? (x - 170) ** 1.5 / 40 : 0),
          0.32,
          6,
        );
        reeds(0, 190, H * 0.88, 22, 70);
        shape(
          `M22 ${H * 0.92}V${H * 0.79}Q36 ${H * 0.75} 50 ${H * 0.79}V${H * 0.92}Z`,
          { inks: [shade, ink.glow, pale, ink.line], base: 0.55 },
        );
        c.fillStyle = deep;
        c.font = "700 12px Georgia, serif";
        c.textAlign = "center";
        c.fillText("602", 36, H * 0.86);
      },
      cat() {
        // Rooftops, and the map of the heavens it is sitting on
        air(150, H * 0.42, 210, 0.86, 0.14);
        for (const q of [58, 88, 92, 122, 150])
          line(circle(150, H * 0.42, q), q === 92 ? 0.7 : 1.1);
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * TAU,
            f = i % 6 ? 118 : 112;
          line(
            `M${n(150 + Math.cos(a) * f)} ${n(H * 0.42 + Math.sin(a) * f)}L${n(150 + Math.cos(a) * 122)} ${n(H * 0.42 + Math.sin(a) * 122)}`,
            0.8,
          );
        }
        for (const p of [
          [
            [34, 60],
            [70, 40],
            [96, 74],
            [66, 104],
          ],
          [
            [206, 34],
            [244, 58],
            [276, 46],
          ],
          [
            [24, 190],
            [48, 226],
            [30, 262],
          ],
          [
            [270, 168],
            [250, 210],
            [284, 240],
          ],
        ]) {
          const q = p.map(([x, y]) => [x, (y / 460) * H]);
          line(poly(q), 1);
          q.forEach(([x, y], i) => star(x, y, i ? 4.5 : 7));
        }
        const y = H * 0.84;
        for (const [x, q, t] of [
          [-20, 120, 0.1],
          [196, 130, 0.06],
          [70, 160, 0],
        ])
          shape(
            `M${x} ${H + 4}V${y + t * 100}L${x + q / 2} ${y - 34 + t * 120}L${x + q} ${y + t * 100}V${H + 4}Z`,
            { flow: (px) => (px < x + q / 2 ? -0.5 : 0.5), gap: 3 },
          );
        for (const [x, q] of [
          [22, 0.8],
          [262, 0.77],
        ]) {
          shape(
            `M${x} ${H * (q + 0.08)}V${H * q}H${x + 18}V${H * (q + 0.08)}Z`,
            { flow: () => 0 },
          );
          line(`M${x + 9} ${H * q - 4}q-9-10 0-20t0-22`, 2.2, mid);
        }
        fill(
          `M138 ${H * 0.9}h10v9h-10zM151 ${H * 0.9}h10v9h-10zM138 ${H * 0.9 + 12}h10v9h-10zM151 ${H * 0.9 + 12}h10v9h-10z`,
          ink.gold,
        );
      },
      swan() {
        // A lake, and the castle that is missing a crown
        air(150, H * 0.3, 180, 0.8, 0.22);
        disc(212, H * 0.18, 20, ink.line);
        land(
          (x) =>
            H * 0.5 -
            40 * Math.exp(-(((x - 60) / 60) ** 2)) -
            26 * Math.exp(-(((x - 240) / 70) ** 2)),
          0.5,
          2,
        );
        c.save();
        c.translate(130, 0);
        const y = H * 0.45;
        shape(
          `M34 ${y}V${y - 38}H44V${y - 56}H56V${y - 30}H66V${y - 78}H80V${y - 30}H92V${y - 50}H104V${y}Z`,
          {
            flow: () => 0.02,
            light: [0.8, -0.3, 0.4],
            inks: [shade, mid, pale, ink.line],
          },
        );
        for (const [x, t, q] of [
          [50, 56, 8],
          [73, 78, 10],
          [98, 50, 8],
        ])
          shape(
            `M${x - q} ${y - t}L${x} ${y - t - q * 2.6}L${x + q} ${y - t}Z`,
            { flow: () => 1.5 },
          );
        fill(
          `M71 ${y - 62}h4v7h-4zM48 ${y - 44}h3v6h-3zM97 ${y - 38}h3v6h-3z`,
          ink.gold,
        );
        line(`M73 ${y - 104}v-10l9 3l-9 3`, 1.4, ink.gold);
        c.restore();
        water(H * 0.54, 214, 40);
        reeds(-4, 40, H * 0.98, 120, 26);
        reeds(262, 304, H * 0.98, 140, 26);
        for (const [x, t] of [
          [14, 0.62],
          [30, 0.7],
          [276, 0.58],
          [290, 0.68],
        ])
          shape(
            `M${x - 4} ${H * t + 26}C${x - 6} ${H * t + 6} ${x - 4} ${H * t} ${x} ${H * t}C${x + 4} ${H * t} ${x + 6} ${H * t + 6} ${x + 4} ${H * t + 26}Z`,
            { gap: 2 },
          );
        for (const [x, q] of [
          [70, 0.9],
          [226, 0.93],
          [120, 0.96],
        ])
          shape(
            `M${x - 18} ${H * q}A18 6 0 1 1 ${x + 16} ${H * q - 3}L${x} ${H * q}Z`,
            { gap: 2 },
          );
      },
      koi() {
        // The second waterfall
        c.fillStyle = tone(0.4);
        c.fillRect(0, 0, W, H);
        for (let i = 0; i < 2600; i++) {
          const x = 40 + r() * 220,
            y = r() * H * 0.86 - 20,
            lane = Math.sin(x / 7.5) * 0.17 + Math.sin(x / 23) * 0.14;
          put(
            0.5 + lane - Math.abs(x - 150) / 420 + (r() - 0.5) * 0.16,
            x,
            y,
            1.57 + (x - 150) / 1100,
            18 + r() * 40,
            1.1,
            0,
          );
        }
        done();
        mirror((s) => {
          for (let i = 0; i < 6; i++) {
            const y = H * (0.02 + i * 0.155),
              q = 48 + ((i * 29) % 26);
            shape(
              `M-8 ${y}C${q * 0.6} ${y - 10} ${q} ${y + 6} ${q + 4} ${y + H * 0.08}C${q} ${y + H * 0.15} ${q * 0.5} ${y + H * 0.19} -8 ${y + H * 0.18}Z`,
              {
                flow: (x, yy) => 0.5 + Math.sin(yy / 9) * 0.3,
                light: [0.7, -0.6, 0.3],
                seed: i + s * 9 + 2,
                gain: 0.8,
              },
            );
          }
          for (let i = 0; i < 4; i++)
            shape(
              ribbon(
                bez(
                  [30, H * (0.12 + i * 0.2)],
                  [60, H * (0.06 + i * 0.2)],
                  [78, H * (0.12 + i * 0.2)],
                  [84, H * (0.2 + i * 0.2)],
                ),
                (t) => 3 * Math.sin(t * 3) + 0.6,
                16,
              ),
              { gap: 2 },
            );
        });
        for (let j = 0; j < 3; j++) {
          let d = `M-10 ${H * (0.84 + j * 0.055)}`;
          for (let i = 0; i < 9; i++)
            d += `a${18 + ((i * 7) % 9)} ${14 + ((i * 5) % 7)} 0 0 1 36 0`;
          shape(d + `V${H + 9}H-10Z`, {
            inks: [mid, ink.glow, pale, ink.line],
            base: 0.4 - j * 0.1,
            edge: 1.5,
            seed: j + 3,
            box: [-10, H * 0.78, W + 20, H * 0.26],
            mess: 0.8,
            tone: () => 0.1 - j * 0.12,
          });
        }
      },
      stag() {
        // Lost stars, waiting to be collected
        air(150, H * 0.24, 170, 0.76, 0.1);
        land((x) => H * 0.62 + 14 * Math.sin(x / 50), 0.46, 2);
        const pine = (x, y, q, i) => {
          const side = (s) => {
            const p = [];
            for (let k = 1; k < 6; k++)
              p.push(
                [x + s * (5 + k * 6) * q, y - (74 - k * 15) * q],
                [x + s * k * 3.2 * q, y - (77 - k * 15) * q],
              );
            return p;
          };
          const a = side(1),
            b = side(-1).reverse();
          shape(
            poly(
              [
                [x, y - 82 * q],
                ...a,
                [x + 2 * q, y + 8 * q],
                [x - 2 * q, y + 8 * q],
                ...b,
              ],
              true,
            ),
            { flow: (px) => 1.57 - (px - x) / (34 * q), seed: i + 2, gap: 2.6 },
          );
        };
        [
          [70, 0.66, 0.7],
          [232, 0.65, 0.74],
          [100, 0.68, 0.5],
          [204, 0.68, 0.5],
          [22, 0.82, 1.5],
          [282, 0.83, 1.6],
          [54, 0.88, 1.1],
          [250, 0.9, 1.05],
        ].forEach(([x, y, q], i) => pine(x, H * y, q, i));
        land((x) => H * 0.89 + 7 * Math.cos(x / 48), 0.3, 6);
        reeds(0, W, H * 0.94, 24, 80);
        for (const [x, y, q] of [
          [60, 0.95, 7],
          [98, 0.975, 4],
          [226, 0.955, 8],
          [256, 0.98, 4],
        ]) {
          line(circle(x, H * y, q * 1.5), 0.7);
          star(x, H * y, q);
        }
        stars(18, H * 0.4);
      },
      beetle() {
        // Uphill, every evening
        air(150, H * 0.17, 170, 0.84, 0.12);
        stars(9, H * 0.3);
        const slope = (x) => H * 0.62 - (x - 40) * 0.62 + 6 * Math.sin(x / 34);
        land(slope, 0.6, 3);
        land((x) => H * 0.86 - 26 * Math.sin((x + 30) / 80), 0.5, 5);
        land((x) => H * 0.94 + 12 * Math.sin(x / 60), 0.34, 7);
        for (let i = 0; i < 16; i++)
          line(`M${20 + i * 11} ${n(slope(20 + i * 11) + 9)}q3 -4 7 -3`, 1.2);
        for (const [x, y, q] of [
          [28, 0.95, 1],
          [272, 0.94, 1.2],
        ])
          for (let i = -3; i < 4; i++) {
            const a = -1.57 + i * 0.34;
            shape(
              ribbon(
                (t) => [
                  x + Math.cos(a) * 52 * q * t + i * t * t * 6,
                  H * y + Math.sin(a) * 52 * q * t + Math.abs(i) * t * t * 7,
                ],
                (t) => 5 * q * Math.sin(Math.min(1, t + 0.12) * 3.05) + 0.4,
                14,
              ),
              { gap: 2.2, seed: i + 7 },
            );
          }
        stars(16, H * 0.3);
      },
      octopus() {
        // Eight letters at once
        c.fillStyle = tone(0.24);
        c.fillRect(0, 0, W, H);
        for (let i = 0; i < 2300; i++) {
          const x = r() * W,
            y = r() * H,
            d = Math.hypot(x - 150, y - H * 0.4);
          put(
            0.62 * Math.exp(-((d / 150) ** 2)) + 0.12 + (r() - 0.5) * 0.14,
            x,
            y,
            Math.sin(y / 26 + x / 90) * 0.5,
            12 + r() * 16,
            1,
            2,
          );
        }
        done();
        for (const [x, l, i] of [
          [16, 0.8, 0],
          [36, 0.55, 1],
          [284, 0.86, 2],
          [262, 0.5, 3],
        ]) {
          const f = (t) => [x + Math.sin(t * 7 + i) * 11 * t, H * (1 - l * t)];
          shape(
            ribbon(f, (t) => 4.5 * (1 - t * 0.7), 40),
            { gap: 2.2 },
          );
          for (let k = 2; k < 14; k++) {
            const [a, b] = f(k / 14),
              s = k % 2 ? 1 : -1;
            shape(
              `M${n(a)} ${n(b)}q${s * 9} -12 ${s * 21} -13q${-s * 3} 13 ${-s * 21} 13Z`,
              { gap: 2, seed: k },
            );
          }
        }
        land((x) => H * 0.92 + 6 * Math.sin(x / 32), 0.36, 4);
        for (const [x, y, a] of [
          [60, 0.13, -0.3],
          [236, 0.1, 0.26],
          [92, 0.93, 0.2],
          [212, 0.95, -0.24],
          [274, 0.24, 0.4],
          [28, 0.3, -0.2],
        ]) {
          c.save();
          c.translate(x, H * y);
          c.rotate(a);
          shape("M-19 -12H19V13H-19Z", {
            inks: [ink.glow, pale, ink.line],
            base: 0.7,
            flow: () => 0,
            edge: 1.6,
          });
          line("M-19 -12L0 4L19 -12", 1.6, deep);
          fill(circle(0, 3, 4), ink.gold);
          c.restore();
        }
        shape(
          `M136 ${H * 0.98}V${H * 0.93}Q142 ${H * 0.915} 142 ${H * 0.9}H154Q154 ${H * 0.915} 162 ${H * 0.93}V${H * 0.98}Z`,
          { inks: [deep, shade, mid], edge: 1.4, ink: pale },
        );
        line(
          `M149 ${H * 0.91}C152 ${H * 0.87} 160 ${H * 0.85} 172 ${H * 0.84}`,
          2.4,
          ink.line,
        );
      },
      serpent() {
        // A wall with one door in it
        air(150, H * 0.44, 150, 0.8, 0.14);
        mirror((s) => {
          for (let y = 0, i = 0; y < H; y += 26, i++) {
            const q = 34 + (i % 2) * 14,
              k = Math.max(0, 1 - y / (H * 0.3)) * 50;
            shape(
              `M-6 ${y + 1.5}H${q + k - 2}L${q + k * 0.7} ${y + 24.5}H-6Z`,
              {
                gap: 2.7,
                seed: i + s * 31 + 2,
                light: [0.7, -0.5, 0.4],
                gain: 0.7,
                flow: () => 0.05,
              },
            );
          }
          const v = (t) => [22 + Math.sin(t * 11) * 15, H * (1.02 - t)];
          line(poly(range(60, (i, t) => v(t * 0.94))), 2.6, deep);
          for (let k = 1; k < 24; k++) {
            const [x, y] = v(k / 25),
              a = k * 2.3;
            shape(
              `M${n(x)} ${n(y)}q${n(Math.cos(a) * 9 - Math.sin(a) * 9)} ${n(Math.sin(a) * 9 + Math.cos(a) * 9)} ${n(Math.cos(a) * 21)} ${n(Math.sin(a) * 21)}q${n(-Math.cos(a) * 12 + Math.sin(a) * 9)} ${n(-Math.sin(a) * 12 - Math.cos(a) * 9)} ${n(-Math.cos(a) * 21)} ${n(-Math.sin(a) * 21)}Z`,
              { gap: 1.9, seed: k, tone: () => 0.15 },
            );
          }
        });
        for (let i = 0; i < 4; i++)
          shape(
            `M${70 - i * 16} ${H * (0.87 + i * 0.035)}H${230 + i * 16}V${H * (0.905 + i * 0.035) + 2}H${70 - i * 16}Z`,
            {
              flow: () => 0,
              gap: 2.4,
              tone: (x) => 0.3 - Math.abs(x - 150) / 300,
              seed: i + 2,
            },
          );
        stars(10, H * 0.24);
      },
    };
    scene[id]?.();
  }

  const api = {
    list,
    omens,
    creatureFor,
    paint,
    perform,
    trace,
    constellate,
    world,
    shapes,
    spark,
    moon,
  };
  root.Creatures = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
