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

  const draw = {
    moth: () => [
      both(
        "body",
        "M208 236C234 238 284 244 300 268C312 300 292 346 268 372C262 340 254 338 244 326C230 306 214 280 206 250Z",
      ),
      both(
        "body",
        "M206 176C224 116 292 60 382 66C388 86 372 104 378 124C384 146 362 160 360 182C340 224 262 244 206 222Z",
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
          `M212 ${246 + i * 4}Q${244 - i * 4} ${268 + i * 12} ${292 - i * 14} ${290 + i * 18}`,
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
      one("body", circle(200, 132, 13)),
      both("gold", circle(206, 130, 3)),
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
      both("gold", circle(236, 148, 17)),
      both("dark", circle(233, 146, 9)),
      both("gold", circle(236, 142, 2.5)),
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
      both("dark", circle(231, 128, 19)),
      both("line", circle(231, 128, 19)),
      both("gold", circle(231, 128, 11)),
      both("dark", circle(228, 126, 5.5)),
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
        "M150 240C166 230 188 236 196 250C214 284 246 306 274 314C240 330 190 318 166 288C156 274 148 256 150 240Z",
      ),
      ...range(4, (i) =>
        one(
          "fine",
          `M${164 + i * 8} ${252 - i * 2}Q${184 + i * 9} ${292 - i * 5} ${238 + i * 7} ${315 - i * 3}`,
        ),
      ),
      one("dark", circle(136, 212, 10)),
      one("gold", circle(136, 212, 6)),
      one("dark", circle(134, 211, 3)),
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
      one("line", "M20 330q18-14 36 0t36 0t36 0M250 336q18-14 36 0t36 0t36 0"),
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
        one("gold", circle(33, 144, 8)),
        one("gold", circle(83, 128, 8)),
        one("dark", circle(31, 143, 3)),
        one("dark", circle(82, 127, 3)),
        one("line", "M58 238Q68 248 80 242"),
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
        one("dark", "M252 268V236A16 16 0 0 1 284 236V252Z"),
        one("line", "M252 272V236A16 16 0 0 1 284 236V258"),
        one("gold", circle(278, 246, 2.6)),
        one("dark", circle(286, 176, 13)),
        one("gold", circle(286, 176, 11)),
        one("dark", "M285 164h2v24h-2zM274 175h24v2h-24z"),
        one("body", "M270 98L272 62H292L294 116Z"),
        one("line", "M282 54q-12-10 0-20t2-20"),
        one("gold", spark(290, 8, 7)),
      ];
    },
    cat: () => [
      one(
        "body",
        ribbon(
          bez([238, 326], [330, 350], [388, 270], [330, 214]),
          (t) => 13 - t * 4,
        ),
      ),
      one("gold", circle(328, 210, 4)),
      ...range(6, (i) => {
        const [x, y] = bez(
          [238, 326],
          [330, 350],
          [388, 270],
          [330, 214],
        )(0.35 + i * 0.1);
        return one("fine", `M${n(x - 9)} ${n(y - 5)}L${n(x + 8)} ${n(y + 6)}`);
      }),
      one(
        "body",
        sym(200, 176, [
          [236, 176, 252, 208, 262, 250],
          [280, 300, 268, 346, 236, 350],
          [220, 352, 210, 352, 200, 352],
        ]),
      ),
      one(
        "body",
        sym(200, 92, [
          [216, 92, 228, 92, 238, 82],
          [250, 66, 262, 52, 272, 40],
          [280, 70, 280, 100, 276, 126],
          [280, 172, 240, 196, 200, 196],
        ]),
      ),
      both("fine", "M246 84C256 72 262 64 267 56C271 74 271 88 270 100"),
      both("dark", "M214 134Q234 112 256 130Q236 150 214 134Z"),
      both("gold", "M217 134Q234 117 252 130Q236 146 217 134Z"),
      both("dark", "M235 121q6 10 0 20q-6-10 0-20z"),
      one("gold", "M192 152h16l-8 9z"),
      both("line", "M200 161q4 12 16 9"),
      ...range(3, (i) =>
        both(
          "fine",
          `M228 ${156 + i * 6}Q266 ${146 + i * 10} 312 ${142 + i * 17}`,
        ),
      ),
      one("gold", moon(196, 112, 10)),
      both("line", "M226 350C214 330 216 300 224 280"),
      ...range(2, (i) => both("line", `M${212 + i * 10} 350q-2-7 0-11`)),
      one("gold", circle(200, 212, 7)),
      one("line", "M160 196Q200 218 240 196"),
      ...range(5, (i) =>
        both("fine", `M${262 - i * 0.5} ${262 + i * 14}q-14 0 -20 8`),
      ),
      ...range(9, (i) =>
        one(
          "gold",
          circle(182 + ((i * 17) % 38), 236 + i * 9, 1.4 + (i % 3) * 0.7),
        ),
      ),
    ],
    swan: () => [
      one(
        "line",
        "M40 330q20-12 40 0t40 0t40 0t40 0t40 0t40 0t40 0M90 352q20-12 40 0t40 0t40 0t40 0",
      ),
      mass([
        "M112 226C84 292 146 332 232 328C302 324 352 286 376 208C342 234 322 230 300 224C250 196 180 192 126 226Z",
        ribbon(
          bez([158, 276], [34, 226], [206, 142], [118, 76]),
          (t) => 30 * (1 - t) ** 1.5 + 11.5,
        ),
        "M138 82C134 58 110 46 90 58C78 66 72 82 58 98C74 104 90 100 106 98C122 100 138 96 138 82Z",
      ]),
      one(
        "dark",
        "M92 66C80 74 72 86 58 98C72 103 84 101 96 97C92 88 90 78 92 66Z",
      ),
      one("gold", "M88 76C78 82 70 90 58 98C70 102 82 100 92 97Z"),
      one("gold", circle(106, 72, 4)),
      ...range(6, (i) =>
        one(
          "body",
          `M${164 + i * 4} ${280 - i * 6}C${206 + i * 10} ${246 - i * 17} ${276 + i * 9} ${226 - i * 17} ${372 - i * 6} ${190 - i * 20}C${352 - i * 6} ${236 - i * 18} ${280} ${300 - i * 9} ${164 + i * 4} ${280 - i * 6}Z`,
        ),
      ),
      ...range(6, (i) =>
        one(
          "fine",
          `M${190 + i * 8} ${274 - i * 9}Q${280 + i * 4} ${252 - i * 16} ${346 - i * 6} ${208 - i * 19}`,
        ),
      ),
      one(
        "gold",
        "M94 52L90 30L102 42L110 24L116 42L130 34L124 54Q108 46 94 52Z",
      ),
      ...range(5, (i) =>
        one("gold", circle(150 + i * 26, 304 + Math.sin(i) * 4, 2.4)),
      ),
    ],
    koi: () => {
      const spine = bez([150, 40], [244, 120], [96, 226], [226, 322]);
      const w = (t) =>
        47 *
          Math.min(1, t / 0.2) ** 0.5 *
          (1 - 0.88 * Math.max(0, (t - 0.2) / 0.8) ** 1.25) +
        0.5;
      const at = (t, side) => {
        const [x, y] = spine(t),
          [a, b] = spine(t + 0.01),
          g = Math.atan2(b - y, a - x),
          s = w(t) * side;
        return [x - Math.sin(g) * s, y + Math.cos(g) * s, g];
      };
      const scales = [];
      for (let r = 0; r < 14; r++)
        for (let k = -2; k <= 2; k++) {
          const t = 0.3 + r * 0.046,
            side = (k + (r % 2) * 0.5) / 2.7;
          if (Math.abs(side) > 0.8) continue;
          const [x, y, g] = at(t, side),
            q = w(t) * 0.23,
            sx = Math.sin(g),
            cx = Math.cos(g);
          scales.push(
            one(
              "fine",
              `M${n(x - sx * q)} ${n(y + cx * q)}Q${n(x + cx * q * 2)} ${n(y + sx * q * 2)} ${n(x + sx * q)} ${n(y - cx * q)}`,
            ),
          );
          if ((r * 3 + k * 5) % 7 === 0)
            scales.push(one("gold", circle(x, y, q * 0.8)));
        }
      const gill = range(12, (i, t) => {
        const p = at(0.24 + 0.05 * Math.sin(t * Math.PI), -0.98 + t * 1.96);
        return [p[0], p[1]];
      });
      const eyes = [-0.72, 0.72].map((s) => at(0.11, s));
      const lips = [-1, 1].map((s) => at(0.03, s));
      return [
        ...[
          [0.3, 1, 116, 0.95],
          [0.3, -1, 116, 0.95],
          [0.62, 1, 66, 0.7],
          [0.62, -1, 66, 0.7],
        ].flatMap(([t, side, long, open]) => {
          const [x, y, g] = at(t, side * 0.6);
          const q = (r, a) =>
            `${n(x + Math.cos(g + side * a) * r)} ${n(y + Math.sin(g + side * a) * r)}`;
          return [
            one(
              "body",
              `M${n(x)} ${n(y)}C${q(long * 0.5, open + 0.72)} ${q(long * 0.9, open + 0.62)} ${q(long, open + 0.3)}Q${q(long * 0.93, open + 0.12)} ${q(long * 0.96, open - 0.04)}Q${q(long * 0.8, open - 0.16)} ${q(long * 0.76, open - 0.36)}Q${q(long * 0.4, open - 0.5)} ${q(long * 0.24, 0)}Z`,
            ),
            ...range(5, (i) =>
              one(
                "fine",
                `M${q(long * 0.3, open + 0.36 - i * 0.12)}L${q(long * (0.86 - i * 0.035), open + 0.36 - i * 0.15)}`,
              ),
            ),
          ];
        }),
        mass([
          ribbon(spine, w, 90),
          "M208 296C246 300 286 292 338 262C330 292 318 306 296 322C312 332 326 350 328 390C288 384 246 366 214 334Z",
        ]),
        ...range(7, (i, t) =>
          one(
            "fine",
            `M228 316Q${n(264 + t * 4)} ${n(302 + t * 28)} ${n(320 - Math.sin(t * 3.1) * 22)} ${n(280 + t * 96)}`,
          ),
        ),
        ...scales,
        one("line", poly(gill)),
        ...eyes.flatMap(([x, y]) => [
          one("dark", circle(x, y, 7.5)),
          one("gold", circle(x, y, 5.5)),
          one("dark", circle(x, y, 2.4)),
        ]),
        one(
          "line",
          `M${n(lips[0][0])} ${n(lips[0][1])}q-4 -22 -26 -24M${n(lips[1][0])} ${n(lips[1][1])}q-22 0 -28 20`,
        ),
        one("gold", spark(166, 72, 12)),
        ...[
          [60, 300, 12],
          [340, 40, 14],
          [58, 80, 8],
          [120, 346, 7],
          [348, 190, 6],
        ].map((p) => one("line", circle(...p))),
      ];
    },
    stag: () => {
      const branch = [
        [
          [214, 128],
          [226, 84],
          [300, 104],
          [316, 26],
        ],
        [
          [240, 97],
          [242, 72],
          [226, 50],
          [236, 24],
        ],
        [
          [268, 88],
          [286, 74],
          [276, 52],
          [282, 34],
        ],
        [
          [292, 72],
          [318, 84],
          [348, 70],
          [360, 46],
        ],
        [
          [250, 92],
          [290, 120],
          [332, 114],
          [352, 96],
        ],
      ];
      return [
        mass(
          branch.map((p, i) =>
            ribbon(bez(...p), (t) => (i ? 6 : 10) * (1 - t) ** 0.8 + 1.4, 24),
          ),
          true,
        ),
        ...branch.map((p) => both("gold", spark(p[3][0], p[3][1] - 5, 8))),
        both(
          "body",
          "M240 156C268 132 304 130 330 146C314 178 278 190 246 182Z",
        ),
        both("fine", "M250 168Q286 150 318 150M254 174Q284 170 306 162"),
        one(
          "body",
          sym(200, 236, [
            [246, 250, 256, 290, 288, 318],
            [276, 320, 272, 322, 266, 322],
            [280, 340, 274, 346, 268, 356],
            [258, 350, 254, 350, 248, 348],
            [252, 366, 242, 374, 236, 384],
            [226, 374, 220, 374, 214, 370],
            [210, 382, 206, 388, 200, 396],
          ]),
        ),
        ...range(9, (i, t) =>
          both(
            "fine",
            `M${204 + i * 6} ${316 - i + (i % 3) * 7}q2 14 ${1 + t * 4} 26`,
          ),
        ),
        one(
          "body",
          sym(200, 116, [
            [232, 116, 252, 138, 252, 172],
            [250, 216, 234, 252, 228, 282],
            [224, 304, 212, 312, 200, 312],
          ]),
        ),
        both("dark", "M218 190Q234 174 246 188Q236 204 218 190Z"),
        both("gold", circle(233, 189, 5.5)),
        both("line", "M214 176Q234 162 248 176"),
        one(
          "dark",
          sym(200, 280, [
            [216, 280, 224, 286, 218, 296],
            [212, 306, 206, 306, 200, 306],
          ]),
        ),
        both("gold", circle(210, 291, 3)),
        one("gold", moon(196, 154, 14)),
        both("fine", "M206 200Q214 240 210 272"),
        ...range(4, (i) => one("gold", circle(200, 196 + i * 18, 3 - i * 0.5))),
      ];
    },
    beetle: () => [
      ...[
        [
          [250, 158],
          [302, 142],
          [308, 112],
          [346, 84],
        ],
        [
          [258, 214],
          [316, 206],
          [330, 226],
          [370, 212],
        ],
        [
          [250, 268],
          [306, 280],
          [310, 318],
          [346, 350],
        ],
      ].map((p) =>
        both(
          "body",
          ribbon(bez(...p), (t) => 7.5 * (1 - t * 0.75), 24),
        ),
      ),
      ...[
        [346, 84, 8, -14],
        [370, 212, 13, 5],
        [346, 350, 4, 14],
      ].map(([x, y, a, b]) =>
        both("line", `M${x} ${y}l${a} ${b}m${-a} ${-b}l12 2`),
      ),
      one(
        "body",
        sym(200, 82, [
          [222, 82, 238, 94, 238, 116],
          [238, 128, 220, 134, 200, 134],
        ]),
      ),
      one("body", "M184 88Q200 62 200 44Q200 62 216 88Z"),
      one("gold", moon(196, 26, 20)),
      both("gold", circle(224, 106, 5)),
      both("line", "M230 92Q250 70 276 74"),
      both("gold", circle(278, 74, 4)),
      one(
        "body",
        sym(200, 124, [
          [246, 122, 270, 140, 266, 172],
          [240, 184, 220, 184, 200, 184],
        ]),
      ),
      both("gold", spark(232, 154, 9)),
      one("gold", circle(200, 154, 5)),
      one(
        "body",
        sym(200, 180, [
          [238, 178, 274, 182, 274, 232],
          [276, 304, 240, 350, 200, 362],
        ]),
      ),
      one("line", "M200 182V360"),
      ...range(4, (i) =>
        both(
          "fine",
          `M${212 + i * 15} 188Q${222 + i * 17} ${264} ${208 + i * 12} ${344 - i * 20}`,
        ),
      ),
      both("dark", circle(238, 236, 19)),
      both("line", circle(238, 236, 19)),
      ...range(8, (i) =>
        both(
          "fine",
          `M${n(238 + Math.cos((i / 8) * TAU) * 22)} ${n(236 + Math.sin((i / 8) * TAU) * 22)}L${n(238 + Math.cos((i / 8) * TAU) * 29)} ${n(236 + Math.sin((i / 8) * TAU) * 29)}`,
        ),
      ),
      both("gold", circle(238, 236, 11)),
      both("gold", circle(226, 288, 6)),
      both("gold", circle(218, 316, 4)),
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
      return [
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
        both("dark", circle(232, 160, 16)),
        both("line", circle(232, 160, 16)),
        both("gold", circle(232, 160, 10)),
        both("dark", "M222 158h20v4h-20z"),
        one("line", "M190 190Q200 198 210 190"),
        both("gold", circle(250, 186, 3)),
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
        turn = 5.62,
        w = (t) => 3 + 20 * (1 - t) ** 0.62;
      const body = (t) => ring(from + turn * t),
        head = (t) => ring(from + 0.12 - t * 0.62);
      const eye = ring(from - 0.2, 134);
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
            (t) => 31 * Math.sin((0.2 + t * 0.74) * Math.PI) ** 0.8 + 1,
            50,
          ),
        ]),
        ...range(44, (i, t) => {
          const u = 0.035 + t * 0.9,
            [x, y] = body(u),
            r = w(u),
            a = from + turn * u;
          if (i % 4 === 0) return one("gold", spark(x, y, r * 0.66));
          const p = ring(a, 128 - r),
            q = ring(a, 128 + r),
            m = ring(a + 0.09, 128);
          return one(
            "fine",
            `M${n(p[0])} ${n(p[1])}Q${n(m[0])} ${n(m[1])} ${n(q[0])} ${n(q[1])}`,
          );
        }),
        one("dark", circle(eye[0], eye[1], 9)),
        one("gold", circle(eye[0], eye[1], 7)),
        one("dark", `M${n(eye[0] - 1.4)} ${n(eye[1] - 6.5)}h2.8v13h-2.8z`),
        one(
          "line",
          poly(range(10, (i, t) => ring(from - 0.5 + t * 0.32, 117 + t * 2))),
        ),
        one("gold", moon(218, 74, 6)),
        ...[
          [62, 66, 12],
          [340, 60, 14],
          [54, 346, 14],
          [346, 350, 11],
        ].map((p) => one("gold", spark(...p))),
      ];
    },
  };

  // The part of each plate a name's stars should not cross: centre and radius.
  const faces = {
    moth: [200, 130, 26],
    owl: [200, 150, 74],
    jellyfish: [200, 136, 56],
    whale: [130, 214, 40],
    snail: [82, 234, 44],
    cat: [200, 138, 64],
    swan: [100, 78, 44],
    koi: [172, 78, 42],
    stag: [200, 214, 72],
    beetle: [200, 106, 36],
    octopus: [200, 168, 60],
    serpent: [230, 84, 44],
  };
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
    face: faces[id],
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
  const shapes = (id) =>
    (cache[id] ??= draw[id]().map((s) => ({
      ...s,
      path: new Path2D(s.d),
      pieces: s.parts?.map((d) => new Path2D(d)),
      box: s.kind === "body" || s.kind === "mass" ? bounds(s.d) : null,
    })));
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
      `${id}|${ink.line}|${ink.gold}|${ink.fill}|${ink.dark}`,
      size,
      size,
      alpha,
      (p, a) => engrave(p, id, size, ink, a),
    );
    c.restore();
  }
  function engrave(c, id, size, ink, alpha) {
    const { form } = root.Engrave,
      k = size / 400,
      relief = solid(ink.fill) && solid(ink.line);
    const inks = relief && [
      tint(ink.fill, "#05101c", 0.62),
      tint(ink.fill, "#05101c", 0.3),
      tint(ink.fill, ink.line, 0.1),
      tint(ink.fill, ink.line, 0.34),
      tint(ink.fill, ink.line, 0.62),
      ink.line,
    ];
    const heavy = 3.4,
      light = 1.3;
    c.save();
    c.globalAlpha *= alpha;
    c.scale(k, k);
    c.lineJoin = c.lineCap = "round";
    let count = 0;
    for (const s of shapes(id))
      for (const side of s.both ? [0, 1] : [0]) {
        c.save();
        if (side) {
          c.translate(400, 0);
          c.scale(-1, 1);
        }
        if (s.kind === "gold" || s.kind === "dark") {
          c.fillStyle = ink[s.kind];
          c.fill(s.path);
        } else if (s.box) {
          const parts = s.pieces || [s.path];
          c.strokeStyle = ink.line;
          c.lineWidth = heavy;
          for (const p of parts) c.stroke(p);
          for (const p of parts)
            if (relief)
              form(c, p, {
                box: s.box,
                mask: parts,
                inks,
                base: 0.24,
                light: [side ? -0.5 : 0.5, -0.72, 0.42],
                gap: Math.max(2.6, 1.7 / k),
                len: 13,
                wide: Math.max(1.25, 0.8 / k),
                gain: 1.02,
                rim: ink.line,
                seed: ++count * 13 + 3,
                round: 0.2,
              });
            else if (s.pieces || !ink.fill) continue;
            else {
              c.fillStyle = ink.fill;
              c.fill(p);
            }
        } else {
          c.strokeStyle = ink.line;
          c.lineWidth = s.kind === "fine" ? light : heavy * 0.8;
          if (s.kind === "fine") c.globalAlpha *= 0.8;
          c.stroke(s.path);
        }
        c.restore();
      }
    c.restore();
  }

  /* ---------- the places they live, for the window of a card ---------- */
  // Paints 0,0 to w,h behind the creature. ink: { fill, line, gold, dark, glow? }
  function world(c, id, w, h, ink) {
    const glow = ink.glow || list.find((x) => x.id === id).glow;
    stamp(c, `world|${id}|${ink.fill}|${ink.line}|${glow}`, w, h, 1, (p, a) => {
      p.save();
      p.globalAlpha *= a;
      p.scale(w / 300, w / 300);
      scenery(p, id, (h / w) * 300, { ...ink, glow });
      p.restore();
    });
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
          [84, 4, 4],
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
        disc(150, s * 0.4, 26);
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
        air(238, H * 0.2, 160, 0.78, 0.12);
        const y0 = H * 0.18;
        c.save();
        c.globalAlpha *= 0.34;
        fill(
          `M238 ${y0}L-10 ${H * 0.04}V${H * 0.17}ZM238 ${y0}L310 ${H * 0.12}V${H * 0.23}Z`,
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
        for (let i = 0; i < 34; i++) {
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
          `M136 ${H * 0.92}h11v13h-11zM151 ${H * 0.92}h11v13h-11z`,
          ink.gold,
        );
      },
      swan() {
        // A lake, and the castle that is missing a crown
        air(150, H * 0.3, 180, 0.8, 0.22);
        disc(236, H * 0.13, 22, ink.line);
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
        air(226, H * 0.13, 180, 0.84, 0.12);
        disc(232, H * 0.12, 42, ink.line);
        for (const [x, y, q] of [
          [218, 0.1, 7],
          [248, 0.13, 5],
          [232, 0.17, 4],
        ])
          line(circle(x, H * y, q), 1, mid);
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

  const api = { list, omens, creatureFor, paint, world, shapes, spark, moon };
  root.Creatures = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
