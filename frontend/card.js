/* The card: a creature, the stars of a name, and a gold frame. */
(function (root) {
  "use strict";
  const { paint, creatureFor, spark, moon } = root.Creatures;
  const GOLD = "#ffc978",
    PALE = "#ffe9bd",
    NIGHT = "#071420";
  const RATIO = 0.6;
  const display = '"Berkshire Swash", Cormorant, Georgia, serif';
  const body = '"IM Fell", Cormorant, Georgia, serif';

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

  // The arched window everything looks out of
  function archOf(w) {
    const h = w / RATIO,
      cx = w / 2,
      l = w * 0.1,
      r = w * 0.9,
      top = w * 0.19,
      base = h * 0.8,
      mid = top + w * 0.3,
      arch = new Path2D();
    arch.moveTo(l, base);
    arch.lineTo(l, mid);
    arch.bezierCurveTo(l, top + w * 0.1, w * 0.36, top + w * 0.09, cx, top);
    arch.bezierCurveTo(w * 0.64, top + w * 0.09, r, top + w * 0.1, r, mid);
    arch.lineTo(r, base);
    arch.closePath();
    return {
      arch,
      l,
      top,
      width: r - l,
      height: base - top,
      cx,
      cy: h * 0.485,
    };
  }
  // The field, the world in the window, and the frame: the slow part.
  function paper(c, w, creature) {
    const h = w / RATIO,
      { arch, l, top, width, height, cx, cy } = archOf(w);
    c.fillStyle = creature.field;
    c.fillRect(0, 0, w, h);
    // Laid lines in the card stock
    c.strokeStyle = "#ffffff";
    c.globalAlpha = 0.035;
    c.lineWidth = w * 0.002;
    c.beginPath();
    for (let y = 0; y < h; y += w * 0.011) {
      c.moveTo(0, y);
      c.lineTo(w, y);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.save();
    c.clip(arch);
    const glow = c.createRadialGradient(cx, cy, 0, cx, cy, w * 0.72);
    glow.addColorStop(0, creature.glow);
    glow.addColorStop(1, creature.field);
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = PALE;
    c.lineWidth = w * 0.0015;
    c.globalAlpha = 0.2;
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
    for (let i = 0; i < 90; i++) {
      c.globalAlpha = 0.2 + random() * 0.5;
      c.beginPath();
      c.arc(
        w * random(),
        h * (0.1 + random() * 0.6),
        w * (0.001 + random() ** 4 * 0.004),
        0,
        7,
      );
      c.fill();
    }
    c.globalAlpha = 1;
    if (root.Creatures.world) {
      c.translate(l, top);
      root.Creatures.world(c, creature.id, width, height, inkOf(creature));
    }
    c.restore();
    c.strokeStyle = GOLD;
    c.lineWidth = w * 0.006;
    c.stroke(arch);
    c.fillStyle = GOLD;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.font = `400 ${w * 0.064}px ${body}`;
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
    frame(c, w, h);
  }
  const inkOf = (creature) => ({
    line: PALE,
    gold: GOLD,
    fill: creature.field,
    dark: NIGHT,
    coat: true,
  });

  // Painted layers are kept, so an animated card only redraws its stars.
  const kept = new Map();
  function layer(kind, creature, w, scale, work) {
    const key = `${kind} ${creature.id} ${Math.round(w)} ${scale}`;
    let canvas = kept.get(key);
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.width = Math.ceil(w * scale);
      canvas.height = Math.ceil((w / RATIO) * scale);
      const c = canvas.getContext("2d");
      c.scale(scale, scale);
      work(c);
      if (kept.size > 11) kept.delete(kept.keys().next().value);
      kept.set(key, canvas);
    }
    return canvas;
  }

  // ink is how much of the creature has been drawn; progress is the stars.
  function draw(
    c,
    w,
    {
      name = "",
      creature = creatureFor(name),
      ink = 1,
      progress = 1,
      note = -1,
      time = 0,
    } = {},
  ) {
    const h = w / RATIO,
      { cx, cy } = archOf(w),
      scale = Math.max(1, Math.round((c.getTransform().d || 1) * 4) / 4);
    c.save();
    c.beginPath();
    c.roundRect(0, 0, w, h, w * 0.055);
    c.clip();
    c.drawImage(
      layer("paper", creature, w, scale, (k) => paper(k, w, creature)),
      0,
      0,
      w,
      h,
    );
    if (ink > 0) {
      const alive = time > 0 && root.Creatures.cast;
      const beast =
        !alive &&
        layer("beast", creature, w, scale, (k) =>
          paint(k, creature.id, cx, cy, w * 0.92, inkOf(creature), 1),
        );
      c.save();
      if (ink < 1) {
        // It is uncovered from the heart outwards.
        c.beginPath();
        c.arc(cx, cy, w * 0.62 * ink, 0, 7);
        c.clip();
      }
      c.globalAlpha = name ? 1 - 0.14 * Math.min(1, progress * 2) : 1;
      if (alive)
        root.Creatures.perform(
          c,
          creature.id,
          cx,
          cy,
          w * 0.92,
          inkOf(creature),
          time,
        );
      else c.drawImage(beast, 0, 0, w, h);
      c.restore();
    }
    if (name) stars(c, name, creature, w, progress, note);
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = PALE;
    if (name) {
      const lines = split(c, name, w);
      const size = Math.min(
        ...lines.map((line) =>
          fit(
            c,
            line,
            w * 0.78,
            lines.length > 1 ? w * 0.075 : w * 0.125,
            400,
            display,
          ),
        ),
      );
      c.font = `400 ${size}px ${display}`;
      lines.forEach((line, i) =>
        c.fillText(
          line,
          cx,
          h * 0.8 +
            w * 0.085 +
            size * 0.36 +
            (i - (lines.length - 1) / 2) * size * 1.08,
        ),
      );
      c.fillStyle = GOLD;
      c.font = `400 ${w * 0.048}px ${body}`;
      c.fillText(`The ${creature.name}`, cx, h - w * 0.092);
    } else {
      const label = `The ${creature.name}`;
      fit(c, label, w * 0.78, w * 0.115, 400, display);
      c.fillText(label, cx, h * 0.8 + w * 0.17);
    }
    c.restore();
  }
  // A long name takes two lines, broken at the space nearest its middle.
  function split(c, name, w) {
    c.font = `400 ${w * 0.07}px ${display}`;
    if (c.measureText(name).width <= w * 0.78) return [name];
    const letters = Array.from(name),
      half = letters.length / 2;
    let at = -1;
    letters.forEach((l, i) => {
      if (l === " " && (at < 0 || Math.abs(i - half) < Math.abs(at - half)))
        at = i;
    });
    if (at < 1) at = Math.ceil(half);
    return [
      letters.slice(0, at).join("").trim(),
      letters.slice(at).join("").trim(),
    ];
  }

  // Where each star sits on a card this wide, kept clear of the creature's face
  function points(name, w, creature = creatureFor(name)) {
    const data = root.generateConstellation(name),
      { cx, cy } = archOf(w),
      n = data.stars.length,
      size = Math.min(1, Math.sqrt(9 / n));
    const placed = root.Poster.fitStars(
      data.stars,
      cx,
      cy,
      w * 0.62,
      w * 0.74,
      w * 0.075 * size,
    );
    return { data, size, points: clear(placed, creature, cx, cy, w * 0.92) };
  }
  // Moves stars off a creature's face, when there are few enough to have room.
  function clear(placed, creature, cx, cy, side) {
    const [fx, fy, fr] = creature.face,
      unit = side / 400,
      ox = cx + (fx - 200) * unit,
      oy = cy + (fy - 200) * unit,
      far = fr * unit;
    if (placed.length >= 30) return placed;
    return placed.map(([x, y]) => {
      const d = Math.hypot(x - ox, y - oy) || 1;
      return d < far
        ? [ox + ((x - ox) / d) * far, oy + ((y - oy) / d) * far]
        : [x, y];
    });
  }
  function stars(c, name, creature, w, progress, note) {
    const { data, size, points: at } = points(name, w, creature);
    const count = data.edges.length * Math.min(1, progress),
      seen = new Map();
    if (progress > 0) seen.set(0, 1);
    c.lineCap = "round";
    c.save();
    // The threads pass behind the creature's face.
    const [fx, fy, fr] = creature.face || [0, 0, 0],
      { cx, cy } = archOf(w),
      hide = new Path2D();
    hide.rect(0, 0, w, w / RATIO);
    if (fr && at.length < 30)
      hide.arc(
        cx + ((fx - 200) * w * 0.92) / 400,
        cy + ((fy - 200) * w * 0.92) / 400,
        (fr * w * 0.9) / 400,
        0,
        7,
      );
    c.clip(hide, "evenodd");
    for (const [color, width] of [
      ["#071420", 0.0125],
      ["#fff6da", 0.0045],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = w * width;
      c.beginPath();
      data.edges.forEach(([i, j], k) => {
        const f = Math.min(1, count - k);
        if (f <= 0) return;
        c.moveTo(...at[i]);
        c.lineTo(
          at[i][0] + (at[j][0] - at[i][0]) * f,
          at[i][1] + (at[j][1] - at[i][1]) * f,
        );
        if (f === 1)
          seen.set(
            j,
            Math.min(1, (count - k - 1) / 0.8 + (progress >= 1 ? 1 : 0)),
          );
      });
      c.stroke();
    }
    c.restore();
    const letters = Array.from(name);
    for (const [i, age] of seen) {
      const [x, y] = at[i],
        big = 0.6 + Math.round((data.stars[i].size / 0.03) * 2) * 0.22,
        s =
          w *
          0.036 *
          size *
          Math.min(1.3, big) *
          (i === note ? 1.9 : 1) *
          (1 + (1 - age) * 1.4);
      c.fillStyle = NIGHT;
      c.fill(new Path2D(spark(x, y, s * 1.42)));
      if (age < 1 || i === note) {
        c.strokeStyle = "#ffe9bd";
        c.lineWidth = w * 0.003;
        c.globalAlpha = i === note ? 0.8 : 1 - age;
        c.beginPath();
        c.arc(x, y, w * (0.03 + (i === note ? 0.03 : age * 0.07)), 0, 7);
        c.stroke();
        c.globalAlpha = 1;
      }
      c.fillStyle = "#fff";
      c.fill(new Path2D(spark(x, y, s)));
      if (letters.length <= 14 && letters[i]?.trim()) {
        c.fillStyle = "#fff1cf";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = `400 ${w * 0.042}px ${body}`;
        c.globalAlpha = age;
        c.strokeStyle = "#071420";
        c.lineWidth = w * 0.009;
        c.lineJoin = "round";
        const side = x > w / 2 ? 1 : -1;
        c.strokeText(letters[i], x + side * w * 0.042, y - w * 0.026);
        c.fillText(letters[i], x + side * w * 0.042, y - w * 0.026);
        c.globalAlpha = 1;
      }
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
    c.fillStyle = "#0b2a40";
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
    c.fillStyle = "#0b2a40";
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
    c.strokeStyle = "#0b2a40";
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
    c.fillStyle = "#b8432a";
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

  root.Card = { draw, back, points, clear, inkOf, RATIO, fit, display, body };
})(globalThis);
