/* The card: a creature, the stars of a name, and a gold frame. */
(function (root) {
  "use strict";
  const { paint, creatureFor, spark, moon } = root.Creatures;
  const GOLD = "#ffd27a",
    PALE = "#ffe9bd",
    NIGHT = "#0b1026";
  const RATIO = 0.6;
  const display = '"Elsie Swash", Cormorant, Georgia, serif';
  const body = "Cormorant, Georgia, serif";

  function fit(c, text, max, size, weight, family) {
    do c.font = `${weight} ${size}px ${family}`;
    while (c.measureText(text).width > max && (size *= 0.94) > 5);
    return size;
  }
  function randomFrom(seed) {
    return () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  }
  function frame(c, w, h) {
    const line = (inset, width, r) => {
      c.lineWidth = w * width;
      c.beginPath();
      c.roundRect(
        w * inset,
        w * inset,
        w - 2 * w * inset,
        h - 2 * w * inset,
        w * r,
      );
      c.stroke();
    };
    c.strokeStyle = c.fillStyle = GOLD;
    line(0.03, 0.007, 0.035);
    line(0.048, 0.0025, 0.022);
    for (const x of [0.085, 0.915])
      for (const y of [w * 0.085, h - w * 0.085])
        c.fill(new Path2D(spark(w * x, y, w * 0.026)));
  }

  // Everything is measured from the card width, so any size looks the same.
  function draw(
    c,
    w,
    { name = "", creature = creatureFor(name), progress = 1, note = -1 } = {},
  ) {
    const h = w / RATIO,
      cx = w / 2;
    c.save();
    c.beginPath();
    c.roundRect(0, 0, w, h, w * 0.055);
    c.clip();
    c.fillStyle = creature.field;
    c.fillRect(0, 0, w, h);

    // The arched window
    const arch = new Path2D(),
      l = w * 0.1,
      r = w * 0.9,
      top = w * 0.2,
      base = h * 0.8,
      mid = top + w * 0.3;
    arch.moveTo(l, base);
    arch.lineTo(l, mid);
    arch.bezierCurveTo(l, top + w * 0.1, w * 0.36, top + w * 0.09, cx, top);
    arch.bezierCurveTo(w * 0.64, top + w * 0.09, r, top + w * 0.1, r, mid);
    arch.lineTo(r, base);
    arch.closePath();
    const cy = h * 0.475;
    c.save();
    c.clip(arch);
    const glow = c.createRadialGradient(cx, cy, 0, cx, cy, w * 0.72);
    glow.addColorStop(0, creature.glow);
    glow.addColorStop(1, creature.field);
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = PALE;
    c.lineWidth = w * 0.0015;
    c.globalAlpha = 0.28;
    c.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2,
        from = w * (i % 2 ? 0.44 : 0.4);
      c.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
      c.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w);
    }
    c.stroke();
    const random = randomFrom(creature.number * 977 + 5);
    c.fillStyle = "#fff";
    for (let i = 0; i < 130; i++) {
      c.globalAlpha = 0.2 + random() * 0.5;
      c.beginPath();
      c.arc(
        w * random(),
        h * (0.1 + random() * 0.72),
        w * (0.001 + random() ** 4 * 0.004),
        0,
        7,
      );
      c.fill();
    }
    c.globalAlpha = 1;
    paint(
      c,
      creature.id,
      cx,
      cy,
      w * 0.74,
      { line: PALE, gold: GOLD, fill: creature.field, dark: NIGHT },
      name ? 0.62 : 1,
    );
    if (name) stars(c, name, cx, cy, w, progress, note);
    c.restore();
    c.strokeStyle = GOLD;
    c.lineWidth = w * 0.006;
    c.stroke(arch);

    // Numeral between a waxing and a waning moon
    c.fillStyle = GOLD;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.font = `700 ${w * 0.064}px ${body}`;
    c.fillText(creature.numeral, cx, w * 0.137);
    for (const s of [-1, 1]) {
      c.fill(
        new Path2D(
          `M${cx + s * w * 0.14} ${w * 0.117}h${s * w * 0.13}v${w * 0.003}h${-s * w * 0.13}z`,
        ),
      );
      c.save();
      c.translate(cx + s * w * 0.32, w * 0.118);
      c.scale(s, 1);
      c.fill(new Path2D(moon(0, 0, w * 0.02)));
      c.restore();
    }
    c.fillStyle = PALE;
    const label = `The ${creature.name}`;
    if (name) {
      const size = fit(c, name, w * 0.78, w * 0.125, 400, display);
      c.fillText(name, cx, h * 0.8 + w * 0.085 + size * 0.36);
      c.fillStyle = GOLD;
      c.font = `600 ${w * 0.048}px ${body}`;
      c.fillText(label, cx, h - w * 0.092);
    } else {
      fit(c, label, w * 0.78, w * 0.115, 400, display);
      c.fillText(label, cx, h * 0.8 + w * 0.17);
    }
    frame(c, w, h);
    c.restore();
  }

  function place(name, cx, cy, w) {
    const data = root.generateConstellation(name);
    return {
      data,
      points: root.Poster.fitStars(
        data.stars,
        cx,
        cy,
        w * 0.62,
        w * 0.72,
        w * 0.07,
      ),
    };
  }
  function stars(c, name, cx, cy, w, progress, note) {
    const { data, points } = place(name, cx, cy, w);
    const count = data.edges.length * Math.min(1, progress),
      seen = new Set([0]);
    c.lineCap = "round";
    // A dark line beneath keeps the pattern clear of the creature.
    for (const [color, width] of [
      ["#0b1026b0", 0.017],
      ["#ffffff", 0.006],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = w * width;
      c.beginPath();
      data.edges.forEach(([i, j], k) => {
        const f = Math.min(1, count - k);
        if (f <= 0) return;
        c.moveTo(...points[i]);
        c.lineTo(
          points[i][0] + (points[j][0] - points[i][0]) * f,
          points[i][1] + (points[j][1] - points[i][1]) * f,
        );
        if (f === 1) seen.add(j);
      });
      c.stroke();
    }
    for (const i of seen) {
      const s = w * (0.027 + data.stars[i].size * 0.9) * (i === note ? 1.8 : 1),
        [x, y] = points[i];
      c.fillStyle = "#0b1026b0";
      c.beginPath();
      c.arc(x, y, s * 0.62, 0, 7);
      c.fill();
      c.shadowColor = "#fff";
      c.shadowBlur = s * 0.9;
      c.fillStyle = "#fff";
      c.fill(new Path2D(spark(x, y, s)));
      c.shadowBlur = 0;
    }
  }

  function back(c, w) {
    const h = w / RATIO,
      cx = w / 2,
      cy = h / 2;
    c.save();
    c.beginPath();
    c.roundRect(0, 0, w, h, w * 0.055);
    c.clip();
    c.fillStyle = "#12275c";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = GOLD;
    c.lineWidth = w * 0.003;
    c.globalAlpha = 0.5;
    const step = w * 0.1;
    for (let y = 0; y * step * 0.5 < h + step; y++)
      for (let x = -1; x * step < w + step; x++) {
        const px = (x + (y % 2) / 2) * step,
          py = y * step * 0.5;
        c.beginPath();
        for (const q of [0.5, 0.32]) {
          c.moveTo(px + step * q, py);
          c.arc(px, py, step * q, 0, Math.PI);
        }
        c.stroke();
      }
    c.globalAlpha = 1;
    c.fillStyle = "#12275c";
    c.beginPath();
    c.ellipse(cx, cy, w * 0.34, w * 0.5, 0, 0, 7);
    c.fill();
    c.lineWidth = w * 0.006;
    c.stroke();
    c.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2,
        q = i % 2 ? 0.27 : 0.31;
      c.moveTo(cx + Math.cos(a) * w * 0.2, cy + Math.sin(a) * w * 0.2);
      c.lineTo(cx + Math.cos(a) * w * q, cy + Math.sin(a) * w * q);
    }
    c.stroke();
    // A sleeping moon
    c.fillStyle = GOLD;
    c.beginPath();
    c.arc(cx, cy, w * 0.17, 0, 7);
    c.fill();
    c.strokeStyle = "#12275c";
    c.lineCap = "round";
    c.lineWidth = w * 0.009;
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(cx + s * w * 0.095, cy - w * 0.02);
      c.quadraticCurveTo(
        cx + s * w * 0.06,
        cy + w * 0.012,
        cx + s * w * 0.028,
        cy - w * 0.02,
      );
    }
    c.moveTo(cx - w * 0.03, cy + w * 0.06);
    c.quadraticCurveTo(cx, cy + w * 0.085, cx + w * 0.03, cy + w * 0.06);
    c.stroke();
    c.fillStyle = "#f08a6c";
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(cx + s * w * 0.1, cy + w * 0.035, w * 0.02, 0, 7);
      c.fill();
    }
    c.fillStyle = GOLD;
    for (const s of [-1, 1])
      c.fill(new Path2D(spark(cx, cy + s * w * 0.4, w * 0.05)));
    frame(c, w, h);
    c.restore();
  }

  root.Card = { draw, back, RATIO, fit, display, body };
})(globalThis);
