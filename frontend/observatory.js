/* The window in the observatory: where a name's own stars are tonight, how far
   away each of them really is, and what becomes of the shape in the end. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    dialog = $("observatory");
  if (!dialog) return;
  const canvas = $("obs-sky"),
    slider = $("obs-slide"),
    says = $("obs-says"),
    calm = matchMedia("(prefers-reduced-motion: reduce)"),
    RAD = Math.PI / 180,
    make = (tag, text = "") =>
      Object.assign(document.createElement(tag), { textContent: text }),
    join = (list) =>
      list.length < 2
        ? list.join("")
        : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`,
    mix = (a, b, t) => a + (b - a) * t,
    held = (t) => Math.max(0, Math.min(1, t)),
    soft = (t) => t * t * (3 - 2 * t);
  let names = [],
    subject = null,
    other = null,
    mode = "tonight",
    place = null,
    cities = null,
    lines = [],
    hill = null,
    night = null,
    chosen = -1,
    going = 0,
    gliding = 0,
    opened = 0,
    born = 0,
    from = null,
    backdrop = null;

  /* ---------- pictures ---------- */
  const portraits = new Map();
  function portrait(creature) {
    if (!portraits.has(creature.id)) {
      const c = Object.assign(document.createElement("canvas"), {
        width: 700,
        height: 700,
      });
      Creatures.paint(c.getContext("2d"), creature.id, 350, 350, 700, {
        line: "#fff6da",
        gold: "#ffd978",
        fill: creature.field,
        dark: "#071420",
        glow: creature.glow,
        coat: true,
      });
      portraits.set(creature.id, c);
    }
    return portraits.get(creature.id);
  }
  const tint = (bv) =>
    bv < 0
      ? "#cfe0ff"
      : bv < 0.4
        ? "#eef3ff"
        : bv < 0.9
          ? "#fff6dd"
          : bv < 1.4
            ? "#ffdfae"
            : "#ffbf8c";
  function star(c, x, y, mag, bv, k = 1, strong = false) {
    const r = Math.max(0.55, (5.9 - mag) * 0.42) * k;
    c.fillStyle = tint(bv);
    if (r > 1.5 || strong) {
      c.fill(
        new Path2D(Creatures.spark(x, y, Math.max(strong ? 8 : 0, r * 2.3))),
      );
      return;
    }
    c.globalAlpha *= Math.min(1, 0.35 + r * 0.45);
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
  // Dark at the top, and engraved with fine lines like the rest of the book
  function ground(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#050d1c");
    g.addColorStop(0.6, "#0b2440");
    g.addColorStop(1, "#1b4a5e");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#7fb3c4";
    c.lineWidth = 0.7;
    c.globalAlpha = 0.09;
    c.beginPath();
    for (let y = -20; y < h + 20; y += 7) {
      c.moveTo(0, y);
      for (let x = 0; x <= w; x += 24)
        c.lineTo(
          x,
          y +
            Math.sin(x * 0.006 + y * 0.013) * 11 +
            Math.sin(x * 0.0023 - y * 0.02) * 9,
        );
    }
    c.stroke();
    c.globalAlpha = 1;
  }
  // The outline, its stars, and a letter for each
  function figure(c, { stars }, spots, path, o = {}) {
    const k = o.k || 1;
    c.lineJoin = "round";
    c.globalAlpha = o.alpha ?? 1;
    for (const [width, color] of [
      [4.6 * k, "#06121fcc"],
      [1.7 * k, "#fff0c4"],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }
    spots.forEach(([x, y], i) => {
      const s = stars[i].star,
        near = i === o.chosen,
        t = o.time ? 1 + Math.sin(o.time * 1.7 + i * 2.1) * 0.1 : 1,
        r = Math.max(8, 13 - s.mag * 1.1) * k * t * (near ? 1.35 : 1);
      if (near) {
        c.strokeStyle = "#ffd978";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, r * 1.6, 0, 7);
        c.stroke();
      }
      c.fillStyle = "#06121f";
      c.fill(new Path2D(Creatures.spark(x, y, r * 1.35)));
      c.fillStyle = tint(s.row[3]);
      c.fill(new Path2D(Creatures.spark(x, y, r)));
    });
    c.font = `${19 * k}px "IM Fell", serif`;
    c.textAlign = "center";
    c.lineWidth = 4 * k;
    c.strokeStyle = "#06121f";
    c.fillStyle = "#ffe9b8";
    const mid = spots.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]),
      n = spots.length;
    const taken = [];
    spots.forEach(([x, y], i) => {
      const dx = x - mid[0] / n,
        dy = y - mid[1] / n,
        d = Math.hypot(dx, dy) || 1,
        text = o.words ? o.words(i) : stars[i].letter;
      if (!text.trim()) return;
      const wide = c.measureText(text).width / 2 + 5;
      // Out from the middle first, and then wherever there is room
      let at = null;
      for (const [a, b] of [
        [dx / d, dy / d],
        [0, -1],
        [0, 1.15],
        [1, 0],
        [-1, 0],
        [0.8, -1.5],
        [0.8, 1.6],
        [-0.8, -1.5],
        [-0.8, 1.6],
        [0, -2.1],
        [0, 2.3],
      ]) {
        const lx = x + a * (13 * k + wide),
          ly = y + b * 21 * k + 6 * k,
          box = [lx - wide, ly - 16 * k, lx + wide, ly + 4 * k],
          bad =
            taken.some(
              (q) =>
                box[0] < q[2] &&
                q[0] < box[2] &&
                box[1] < q[3] &&
                q[1] < box[3],
            ) ||
            spots.some(
              ([sx, sy]) =>
                sx > box[0] - 5 &&
                sx < box[2] + 5 &&
                sy > box[1] - 5 &&
                sy < box[3] + 5,
            );
        at ??= [lx, ly, box];
        if (!bad) {
          at = [lx, ly, box];
          break;
        }
      }
      taken.push(at[2]);
      c.strokeText(text, at[0], at[1]);
      c.fillText(text, at[0], at[1]);
    });
    c.globalAlpha = 1;
  }

  /* ---------- tonight ---------- */
  function camera(w, h, date) {
    const v = Stars.overhead(subject.at, date, place),
      up = Math.max(6, Stars.height(v)),
      az = Math.atan2(v[0], v[1]),
      floor = h - Math.min(120, h * 0.2),
      half = subject.laid.size * 0.62,
      top = up + half + 7,
      tilt = Math.min(80, top / 2) * RAD,
      f = [
        Math.sin(az) * Math.cos(tilt),
        Math.cos(az) * Math.cos(tilt),
        Math.sin(tilt),
      ],
      r = [Math.cos(az), -Math.sin(az), 0],
      u = [
        -Math.sin(az) * Math.sin(tilt),
        -Math.cos(az) * Math.sin(tilt),
        Math.cos(tilt),
      ],
      scale = (floor - 64) / (4 * Math.tan(tilt / 2)),
      middle = floor - scale * 2 * Math.tan(tilt / 2);
    return {
      v,
      floor,
      az: (((az / RAD) % 360) + 360) % 360,
      see([e, n, z]) {
        const q = 1 + e * f[0] + n * f[1] + z * f[2];
        if (q < 0.35) return null;
        return [
          w / 2 + ((2 * (e * r[0] + n * r[1])) / q) * scale,
          middle - ((2 * (e * u[0] + n * u[1] + z * u[2])) / q) * scale,
        ];
      },
      aim(az2) {
        const a = az2 * RAD;
        return this.see([Math.sin(a), Math.cos(a), 0]);
      },
    };
  }
  function drawTonight(c, w, h, time) {
    const date = Number(slider.value) * 60000,
      eye = camera(w, h, date),
      over = (at) => eye.see(Stars.overhead(at, date, place));
    const key = `${w} ${h} ${date} ${place} ${names.join()}`;
    // Only the name's own stars twinkle, so the rest is drawn once.
    if (backdrop?.key !== key) {
      const b = (backdrop ??= { canvas: document.createElement("canvas") });
      b.key = key;
      b.canvas.width = canvas.width;
      b.canvas.height = canvas.height;
      const d = b.canvas.getContext("2d");
      d.setTransform(c.getTransform());
      ground(d, w, h);
      d.strokeStyle = "#a9d2d8";
      d.globalAlpha = 0.26;
      d.lineWidth = 1;
      d.beginPath();
      for (const line of lines) {
        let last = null;
        for (const at of line) {
          const p = over(at);
          if (p && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < w)
            (d.moveTo(...last), d.lineTo(...p));
          last = p;
        }
      }
      d.stroke();
      d.globalAlpha = 1;
      const lands = {};
      for (const s of Stars.list) {
        if (s.mag > 5.4) break;
        const p = over(s.at);
        if (!p || p[0] < -9 || p[0] > w + 9 || p[1] < -9 || p[1] > h) continue;
        star(d, p[0], p[1], s.mag, s.tint);
        if (s.mag < 3.7) (lands[s.con] ??= []).push(p);
      }
      d.font = 'italic 16px "IM Fell", serif';
      d.textAlign = "center";
      d.fillStyle = "#a9d2d8";
      d.globalAlpha = 0.75;
      for (const [id, list] of Object.entries(lands)) {
        if (list.length < 3) continue;
        const x = list.reduce((a, p) => a + p[0], 0) / list.length,
          y = list.reduce((a, p) => a + p[1], 0) / list.length;
        d.fillText(
          Stars.places[id].name.replace(/^the /, "The "),
          Math.max(64, Math.min(w - 64, x)),
          y + 22,
        );
      }
      d.globalAlpha = 1;
      for (const who of [other, subject]) if (who) hang(d, who, over);
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(backdrop.canvas, 0, 0);
    c.restore();
    for (const who of [other, subject]) {
      if (!who) continue;
      const spots = who.laid.stars.map((s) => over(s.at)),
        path = who.path.map(([x, y]) => over(who.laid.offPlate(x, y)));
      if (spots.some((p) => !p) || path.some((p) => !p)) continue;
      figure(c, who, spots, path, {
        time,
        chosen: who === subject ? chosen : -1,
        alpha: who === subject ? 1 : 0.75,
        k: w < 600 ? 0.85 : 1,
      });
    }
    // On a wide window there is room to look through the telescope as well.
    if (w > 900 && h > 380) lens(c, w - 34 - h * 0.25, h * 0.31, h * 0.25);
    if (hill?.naturalWidth) {
      // One hill, one fox: on a wide window its foot is out of sight instead.
      const ratio = hill.naturalWidth / hill.naturalHeight,
        tall = Math.max(w / ratio + 1, Math.min(230, h * 0.4)),
        wide = tall * ratio,
        seen = Math.min(tall, h * 0.44);
      c.drawImage(hill, w < 700 ? -wide * 0.1 : 0, h - seen, wide, tall);
    }
    c.font = '19px "Berkshire Swash", serif';
    c.textAlign = "center";
    c.lineWidth = 5;
    c.strokeStyle = "#06121f";
    c.fillStyle = "#ffd978";
    ["North", "East", "South", "West"].forEach((word, i) => {
      const p = eye.aim(i * 90),
        off = Math.abs(((i * 90 - eye.az + 540) % 360) - 180);
      if (!p || off > 80 || p[0] < 30 || p[0] > w - 30) return;
      c.strokeText(word, p[0], h - 42);
      c.fillText(word, p[0], h - 42);
    });
  }
  // Close to, and the right way up
  function lens(c, x, y, r) {
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = "#081a2c";
    c.fill();
    c.save();
    c.clip();
    const k = (r * 2) / 470;
    c.translate(x - 200 * k, y - 200 * k);
    c.scale(k, k);
    for (const s of field()) {
      const p = subject.laid.onPlate(s.at);
      star(c, p[0], p[1], s.mag, s.tint, 1.2);
    }
    c.drawImage(portrait(subject.creature), -10, -10, 420, 420);
    figure(c, subject, subject.laid.places, subject.path, { chosen, k: 1.5 });
    c.restore();
    for (const [width, color] of [
      [15, "#2b1712"],
      [9, "#c98a2e"],
      [2, "#ffe0a0"],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.stroke();
    }
    c.restore();
  }
  function hang(c, who, over) {
    // A small square of the plate, seen where it hangs, tells how it lies.
    const [o, x, y] = [
      [200, 200],
      [240, 200],
      [200, 240],
    ].map(([px, py]) => over(who.laid.offPlate(px, py)));
    if (!o || !x || !y) return;
    c.save();
    c.transform(
      (x[0] - o[0]) / 40,
      (x[1] - o[1]) / 40,
      (y[0] - o[0]) / 40,
      (y[1] - o[1]) / 40,
      o[0],
      o[1],
    );
    c.globalAlpha = who === subject ? 0.85 : 0.6;
    c.drawImage(portrait(who.creature), -200, -200, 400, 400);
    c.restore();
  }
  const HEIGHTS = [
    [17, "just over the rooftops"],
    [27, "about a quarter of the way up"],
    [38, "about a third of the way up"],
    [54, "about halfway up"],
    [74, "most of the way up"],
    [91, "straight up. It helps to lie down"],
  ];
  function sayTonight() {
    const date = Number(slider.value) * 60000,
      v = Stars.overhead(subject.at, date, place),
      up = Stars.height(v),
      kind = subject.creature.name,
      zone = cities.zones[place.zone],
      clock = new Date(date).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        timeZone: zone,
      }),
      day = night.days
        ? `On ${new Date(date).toLocaleDateString([], { day: "numeric", month: "long", timeZone: zone })}`
        : "Tonight";
    $("obs-when").textContent = `${clock}`;
    const parts = [];
    if (night.days)
      parts.push(
        `The ${kind} keeps other hours at the moment, and is next up after dark in a while.`,
      );
    parts.push(
      up < 4
        ? `${day} at ${clock} it is below the hill.`
        : `${day} at ${clock}, face ${Stars.wind(v)} and look ${HEIGHTS.find(([a]) => up < a)[1]}.`,
    );
    const { bright, stars } = subject,
      worst = Math.max(...stars.map((s) => s.star.mag));
    if (stars.length > 1)
      parts.push(`Find ${bright.name} first. That is your ${bright.letter}.`);
    const eye = camera(800, 600, date),
      [o, y] = [
        [200, 200],
        [200, 240],
      ].map((p) =>
        eye.see(Stars.overhead(subject.laid.offPlate(...p), date, place)),
      );
    if (o && y && y[1] < o[1] - Math.abs(y[0] - o[0]))
      parts.push("It will be upside down. It does not mind.");
    else if (worst > 4.7)
      parts.push("The faint ones need a dark place, and some patience.");
    if (other) {
      const apart =
          Math.acos(
            Math.min(
              1,
              subject.at.reduce((sum, x, k) => sum + x * other.at[k], 0),
            ),
          ) / RAD,
        fists = Math.max(1, Math.round(apart / 10));
      parts.push(
        Stars.height(Stars.overhead(other.at, date, place)) < 4
          ? `${other.name}’s is on the other side of the world just now. You will have to take turns.`
          : `${other.name}’s is ${"one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen".split(" ")[fists - 1]} fist${fists > 1 ? "s" : ""} away, held out at arm’s length.`,
      );
    }
    says.textContent = parts.join(" ");
  }

  /* ---------- from the side ---------- */
  const NEAR = 3.5,
    FAR = 3000,
    reach = (ly) => held(Math.log(ly / NEAR) / Math.log(FAR / NEAR));
  function drawSide(c, w, h, time) {
    ground(c, w, h);
    const t = soft(Number(slider.value) / 100),
      angle = t * 90 * RAD,
      size = Math.min(w * 0.86, h * 0.8),
      plate = size / 400,
      left = w * (w < 600 ? 0.17 : 0.12),
      wide = w * (w < 600 ? 0.74 : 0.8),
      y0 = h * 0.48,
      sin = Math.sin(angle),
      cos = Math.cos(angle);
    // Everything lies along its own line of sight, and the lines meet at your eye.
    const put = (x, y, ly) => {
      const z = reach(ly),
        fan = mix(1, 0.3 + z * 1.1, sin),
        flatX = (x - 200) * plate,
        flatY = (y - 200) * plate;
      return [
        w / 2 + flatX * cos + (left + z * wide - w / 2) * sin,
        y0 + flatY * fan * mix(1, 0.82, sin),
      ];
    };
    if (t > 0.02) {
      c.globalAlpha = held(t * 2 - 1);
      c.textAlign = "center";
      c.font = '16px "IM Fell", serif';
      const year = new Date().getFullYear();
      for (const ly of w < 600 ? [10, 100, 1000] : [10, 30, 100, 300, 1000]) {
        const x = left + reach(ly) * wide;
        c.strokeStyle = "#7fb3c4";
        c.setLineDash([2, 7]);
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, 74);
        c.lineTo(x, h - 84);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#a9d2d8";
        c.fillText(`${ly} light years`, x, h - 62);
        c.fillText(`left in ${year - ly}`, x, h - 43);
      }
      if (born && year - born > NEAR) {
        const x = left + reach(year - born) * wide;
        c.strokeStyle = "#ffd978";
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(x, 74);
        c.lineTo(x, h - 84);
        c.stroke();
        c.fillStyle = "#ffd978";
        c.fillText("You were born", Math.max(60, x), 66);
      }
      c.globalAlpha = 1;
    }
    const { stars, laid, path, along } = subject,
      spots = laid.places.map(([x, y], i) => put(x, y, stars[i].star.far)),
      eye = [left - 14, y0];
    // Lines of sight, from the eye
    if (t > 0.3) {
      c.globalAlpha = held(t * 1.6 - 0.5) * 0.5;
      c.strokeStyle = "#ffe9b8";
      c.lineWidth = 1;
      c.beginPath();
      for (const p of spots) {
        c.moveTo(...eye);
        c.lineTo(...p);
      }
      c.stroke();
      c.globalAlpha = held(t * 2 - 1);
      c.save();
      c.translate(eye[0] - 4, y0 + 34);
      c.scale(0.2, 0.2);
      Scene.kit.fox(c);
      c.restore();
      c.globalAlpha = 1;
    }
    const ghost = held(1 - t * 2.2);
    if (ghost > 0) {
      c.save();
      c.globalAlpha = ghost;
      c.translate(w / 2, y0);
      c.scale(cos * plate, plate);
      c.drawImage(portrait(subject.creature), -200, -200, 400, 400);
      c.restore();
    }
    // The outline runs from star to star, so it is pulled out with them.
    const order = along
        .map((at, i) => [at, stars[i].star.far])
        .sort((a, b) => a[0] - b[0]),
      deep = (at) => {
        let k = order.findIndex(([a]) => a >= at);
        if (k < 0) k = order.length - 1;
        const [a1, d1] = order[k],
          [a0, d0] = order[Math.max(0, k - 1)],
          q = held((at - a0) / (a1 - a0 || 1));
        return Math.exp(mix(Math.log(d0), Math.log(d1), q));
      };
    figure(
      c,
      subject,
      spots,
      path.map(([x, y], i) => put(x, y, deep(subject.share[i]))),
      {
        time,
        chosen,
        k: w < 600 ? 0.85 : 1,
        words: (i) =>
          t > 0.75 && stars.length < 13
            ? `${stars[i].letter} ${stars[i].year < 0 ? `${-stars[i].year} BC` : stars[i].year}`
            : stars[i].letter,
      },
    );
  }
  function saySide() {
    const t = Number(slider.value),
      { creature, stars, old, new: close, count } = subject,
      kind = creature.name.toLowerCase();
    $("obs-when").textContent =
      t < 8 ? "From here" : t > 92 ? "From the side" : "Walking";
    says.textContent =
      t < 12
        ? `From where you are standing, it is a ${kind}.`.replace(
            /a (?=[aeiou])/,
            "an ",
          )
        : t < 80
          ? "Now take a few steps to the side. A few hundred light years should do."
          : stars.length < 2
            ? `From the side it is still one star. ${close.name} is ${close.far} light years away.`
            : `There is no ${kind}. ${close.name} is ${close.far} light years away, ${old.name} is about ${old.far}, and they have never met. These ${count} are only a ${kind} from where you are.`.replace(
                /only a (?=[aeiou])/,
                "only an ",
              );
  }
  function sayBorn() {
    const year = new Date().getFullYear(),
      age = year - born;
    if (!(age > 4 && age < 121)) {
      says.textContent =
        age >= 0 && age < 5
          ? "The nearest star you could see is four light years off. Their light has not had time. Try again in a year or two."
          : "That is not a year this telescope can do.";
      return;
    }
    const match = Stars.list
        .filter((s) => Math.abs(s.far - age) < (age < 12 ? 2.6 : 1.3))
        .sort((a, b) => a.mag - b.mag)[0],
      younger = subject.stars.filter((s) => s.star.far < age);
    says.textContent =
      (match
        ? `Light that left ${Stars.called(match)} around the year you were born is arriving about now. Go out and meet it. `
        : "") +
      (younger.length
        ? `Of your own stars, the light from ${join(younger.map((s) => s.name))} is younger than you are.`
        : "All your own stars’ light is older than you are.");
  }

  /* ---------- much later ---------- */
  const years = () =>
    Math.round((1e6 * (Number(slider.value) / 100) ** 2.4) / 100) * 100;
  function drawLater(c, w, h, time) {
    ground(c, w, h);
    const y = years(),
      size = Math.min(w * 0.86, h * 0.78),
      plate = size / 400,
      { laid, path, share, along } = subject,
      now = laid.stars.map((s) => laid.onPlate(Stars.later(s, y))),
      // The window follows them as they go.
      xs = [40, 360, ...now.map((p) => p[0])],
      zs = [40, 360, ...now.map((p) => p[1])],
      [x0, x1, z0, z1] = [
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...zs),
        Math.max(...zs),
      ],
      zoom = Math.min(320 / (x1 - x0), 320 / (z1 - z0)) * plate,
      mx = (x0 + x1) / 2,
      mz = (z0 + z1) / 2,
      see = ([x, z]) => [w / 2 + (x - mx) * zoom, h * 0.48 + (z - mz) * zoom];
    for (const s of field()) {
      const p = see(laid.onPlate(Stars.later(s, y)));
      if (p[0] < -9 || p[0] > w + 9 || p[1] < -9 || p[1] > h + 9) continue;
      star(c, p[0], p[1], s.mag, s.tint, 0.9);
    }
    const moved = along
        .map((at, i) => [
          at,
          now[i][0] - laid.places[i][0],
          now[i][1] - laid.places[i][1],
        ])
        .sort((a, b) => a[0] - b[0]),
      drift = (at) => {
        let k = moved.findIndex(([a]) => a >= at);
        if (k < 0) k = moved.length - 1;
        const [a1, x1, y1] = moved[k],
          [a0, x0, y0] = moved[Math.max(0, k - 1)],
          q = held((at - a0) / (a1 - a0 || 1));
        return [mix(x0, x1, q), mix(y0, y1, q)];
      };
    c.save();
    c.globalAlpha = 0.85 - 0.6 * held(mess(y) * 5);
    c.translate(...see([200, 200]));
    c.scale(zoom, zoom);
    c.drawImage(portrait(subject.creature), -200, -200, 400, 400);
    c.restore();
    figure(
      c,
      subject,
      now.map(see),
      path.map(([x, z], i) => {
        const [dx, dy] = drift(share[i]);
        return see([x + dx, z + dy]);
      }),
      { time, chosen, k: w < 600 ? 0.85 : 1 },
    );
  }
  let near = null;
  // Only the stars that could be in the picture
  function field() {
    if (near?.who !== subject)
      near = {
        who: subject,
        list: Stars.list.filter(
          (s) =>
            s.mag < 5.6 &&
            !subject.laid.stars.includes(s) &&
            s.at.reduce((sum, x, k) => sum + x * subject.at[k], 0) > 0.6,
        ),
      };
    return near.list;
  }
  // How far the stars have wandered from the shape, as a part of its size
  const gone = (y) =>
    subject.laid.stars.map((s, i) => {
      const [x, z] = subject.laid.onPlate(Stars.later(s, y));
      return (
        Math.hypot(
          x - subject.laid.places[i][0],
          z - subject.laid.places[i][1],
        ) / 330
      );
    });
  function mess(y) {
    const all = gone(y);
    return Math.sqrt(all.reduce((a, d) => a + d * d, 0) / all.length);
  }
  function sayLater() {
    const y = years(),
      m = mess(y),
      all = gone(y || 1000),
      first = subject.stars[all.indexOf(Math.max(...all))],
      kind = subject.creature.name.toLowerCase(),
      number = y.toLocaleString("en");
    $("obs-when").textContent = y ? `In ${number} years` : "Now";
    const an = (s) => s.replace(/\ba (?=[aeiou])/g, "an ");
    says.textContent = !y
      ? an(
          `Every star is going somewhere. Move the years along, and see how long it stays a ${kind}.`,
        )
      : m < 0.012
        ? an(`Still a ${kind}. Nobody will notice a thing.`)
        : m < 0.035
          ? an(
              `Still a ${kind}, more or less. ${first.name}, your ${first.letter}, has begun to wander.`,
            )
          : m < 0.09
            ? an(
                `A ${kind}, if you squint. ${first.name}, your ${first.letter}, was the first to leave.`,
              )
            : m < 0.25
              ? `Opinions would differ. ${first.name} has gone off on its own.`
              : `Nobody would ever guess. It was only the ${kind} for a little while, and you were here for it.`;
  }

  /* ---------- one star ---------- */
  function sayStar(i) {
    const { letter, name, far, year, star: s } = subject.stars[i],
      hue =
        s.tint < 0
          ? "blue-white"
          : s.tint < 0.4
            ? "white"
            : s.tint < 0.9
              ? "pale gold"
              : s.tint < 1.4
                ? "orange"
                : "nearly red",
      then =
        far > 2020
          ? "a very long time ago"
          : `in ${far > 99 ? "about " : ""}${year}`,
      aside =
        year > 2005
          ? "Practically next door."
          : year > 1969
            ? "Telephones were attached to the wall."
            : year > 1879
              ? "Nobody had been to the Moon."
              : year > 1610
                ? "There were no electric lights to spoil the view."
                : year > 1450
                  ? "Nobody had a telescope to see it with."
                  : year > 1000
                    ? "There were no printed books in Europe to put it in."
                    : "Your name was probably spelled differently.";
    says.textContent = `${letter.trim() ? letter : "The gap in the middle"} is ${name}, ${hue}, ${far} light years away. The light you see left ${then}. ${aside}`;
  }

  /* ---------- the window itself ---------- */
  const views = {
    tonight: { draw: drawTonight, say: sayTonight, label: "Time" },
    side: { draw: drawSide, say: saySide, label: "Walk round" },
    later: { draw: drawLater, say: sayLater, label: "Years from now" },
  };
  function paint() {
    if (!dialog.open || !subject) return;
    const k = Math.min(2, devicePixelRatio || 1),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (mode === "tonight" && !place)) return;
    if (
      canvas.width !== Math.round(w * k) ||
      canvas.height !== Math.round(h * k)
    ) {
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
    }
    const c = canvas.getContext("2d");
    c.setTransform(k, 0, 0, k, 0, 0);
    views[mode].draw(
      c,
      w,
      h,
      calm.matches ? 0 : (performance.now() - opened) / 1000,
    );
  }
  const due = Scene.pacer();
  function tick(now) {
    going = 0;
    if (!dialog.open || document.hidden) return;
    if (due(now)) paint();
    if (!calm.matches) going = requestAnimationFrame(tick);
  }
  function stir() {
    if (calm.matches) return paint();
    if (!going) going = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", stir);
  addEventListener("resize", () => dialog.open && paint());

  function glide(to, ms) {
    cancelAnimationFrame(gliding);
    const start = Number(slider.value),
      began = performance.now();
    if (calm.matches) {
      slider.value = to;
      views[mode].say();
      return paint();
    }
    // The caption is for the end of the walk, and is not read out on the way.
    const step = (now) => {
      const t = held((now - began) / ms);
      slider.value = mix(start, to, soft(t));
      if (t < 1) gliding = requestAnimationFrame(step);
      else views[mode].say();
    };
    gliding = requestAnimationFrame(step);
  }
  function look(to) {
    cancelAnimationFrame(gliding);
    mode = to;
    chosen = -1;
    dialog.dataset.mode = to;
    dialog
      .querySelectorAll("[data-view]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.view === to)),
      );
    mark();
    $("obs-slide-label").textContent = views[to].label;
    slider.parentNode.hidden = false;
    if (to === "tonight") return tonight();
    slider.min = 0;
    slider.max = 100;
    slider.step = to === "side" ? 1 : 0.5;
    slider.value = 0;
    views[to].say();
    paint();
    setTimeout(
      () =>
        mode === to &&
        dialog.open &&
        glide(to === "side" ? 100 : 42, to === "side" ? 3200 : 5200),
      calm.matches ? 0 : 900,
    );
  }
  async function tonight() {
    if (!place) {
      says.textContent = "Opening the shutters.";
      try {
        const [data, towns] = await Promise.all(
          ["data/sky.json", "data/cities.json"].map(async (u) => {
            const r = await fetch(u);
            if (!r.ok) throw new Error(u);
            return r.json();
          }),
        );
        cities = towns;
        lines = data.lines.map((l) =>
          l.map(([ra, dec]) => [
            Math.cos(dec * RAD) * Math.cos(ra * RAD),
            Math.cos(dec * RAD) * Math.sin(ra * RAD),
            Math.sin(dec * RAD),
          ]),
        );
        settle(guess());
      } catch {
        says.textContent =
          "The shutters are stuck. The other two windows still open.";
        slider.parentNode.hidden = true;
        return;
      }
      if (mode !== "tonight" || !dialog.open) return;
    }
    night = Stars.when(subject.at, place);
    if (!night) {
      // Some skies are for other people.
      const south = subject.at[2] < 0;
      says.textContent = `The ${subject.creature.name} never gets properly up over ${place.town.split(",")[0]}. It is a good reason to go ${south ? "south" : "north"}. Try another town.`;
      slider.parentNode.hidden = true;
      night = { when: Date.now(), days: 0, up: 0 };
      slider.min = 0;
      slider.max = 1e9;
      slider.step = 1;
      slider.value = Math.round(Date.now() / 60000);
      return paint();
    }
    // From dusk to dawn
    const dark = (m) =>
      Stars.height(Stars.overhead(Stars.sun(m), m, place)) < -5;
    let a = night.when,
      b = night.when;
    for (let i = 0; i < 90 && dark(a - 600000); i++) a -= 600000;
    for (let i = 0; i < 90 && dark(b + 600000); i++) b += 600000;
    slider.min = Math.round(a / 60000);
    slider.max = Math.round(b / 60000);
    slider.step = 5;
    slider.value = Math.round(night.when / 60000);
    sayTonight();
    stir();
  }
  function settle(town) {
    place = Object.assign([town[1], town[2]], { zone: town[3], town: town[0] });
    $("obs-town").placeholder = town[0].split(",")[0];
    backdrop = null;
  }
  function guess() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
      at = cities.zones.indexOf(zone),
      alias = { "Asia/Calcutta": "Kolkata, India" }[zone];
    return (
      cities.cities.find((t) => (alias ? t[0] === alias : t[3] === at)) ||
      cities.cities.find((t) => t[0].startsWith("London, United"))
    );
  }

  function mark() {
    $("obs-letters")
      .querySelectorAll("button")
      .forEach((b, i) => b.setAttribute("aria-pressed", String(i === chosen)));
  }
  function choose(i) {
    chosen = chosen === i ? -1 : i;
    mark();
    if (chosen < 0) views[mode].say();
    else {
      sayStar(i);
      Sound.poke("star", { i, name: subject.name });
    }
    paint();
  }
  // Give it the outline too, which the stars themselves do not know.
  function dress(name) {
    const it = name && Stars.of(name);
    if (!it) return null;
    const { path, far, stars } = Creatures.trace(name, it.creature.id);
    return { ...it, path, share: far, along: stars.map((s) => s.at) };
  }
  function meet(i) {
    subject = dress(names[i]);
    other = names[1] ? dress(names[1 - i]) : null;
    backdrop = near = null;
    chosen = -1;
    $("obs-title").textContent =
      `${subject.name}, the ${subject.creature.name}`;
    $("obs-made").textContent =
      `${subject.count[0].toUpperCase()}${subject.count.slice(1)}, borrowed from ${join(subject.lands.slice(0, 3))}.`;
    $("obs-letters").replaceChildren(
      ...subject.stars.map((s, k) => {
        const li = make("li"),
          b = make("button", s.letter.trim() ? s.letter : "·");
        b.type = "button";
        b.setAttribute(
          "aria-label",
          `${s.letter.trim() || "Space"}: ${s.name}`,
        );
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", () => choose(k));
        li.append(b);
        return li;
      }),
    );
    $("obs-who").hidden = !other;
    $("obs-who").replaceChildren(
      ...(other
        ? names.map((n, k) => {
            const b = make("button", n);
            b.type = "button";
            b.setAttribute("aria-pressed", String(k === i));
            b.addEventListener("click", () => {
              meet(k);
              look(mode);
              $("obs-who").children[k].focus();
            });
            return b;
          })
        : []),
    );
  }
  async function open(name, second = "", view = "tonight") {
    await Stars.ready();
    if (!Stars.of(name)) return false;
    names = second && Stars.of(second) ? [name, second] : [name];
    hill ??= Object.assign(new Image(), { src: "images/poster-hill.webp" });
    hill.onload = () => paint();
    const was = dialog.open;
    if (!was) from = document.activeElement;
    opened = performance.now();
    leaving = false;
    meet(0);
    const to = new URLSearchParams({ sky: name });
    if (names[1]) to.set("with", names[1]);
    if (was || location.hash.startsWith("#sky="))
      history.replaceState(history.state, "", `#${to}`);
    else history.pushState({ sky: 1 }, "", `#${to}`);
    if (!was) dialog.showModal();
    document.body.classList.add("result-open");
    $("obs-title").focus({ preventScroll: true });
    look(view);
    stir();
    return true;
  }
  let leaving = false;
  function retreat() {
    if (leaving) return;
    if (!history.state?.sky) return dialog.close();
    leaving = true;
    history.back();
  }
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    retreat();
  });
  dialog.addEventListener("close", () => {
    cancelAnimationFrame(gliding);
    leaving = false;
    backdrop = near = null;
    if (location.hash.startsWith("#sky="))
      history.replaceState(null, "", location.pathname);
    if (!document.querySelector("dialog[open]"))
      document.body.classList.remove("result-open");
    from?.focus?.({ preventScroll: true });
  });
  $("obs-back").addEventListener("click", retreat);
  dialog
    .querySelectorAll("[data-view]")
    .forEach((b) => b.addEventListener("click", () => look(b.dataset.view)));
  slider.addEventListener("input", () => {
    cancelAnimationFrame(gliding);
    if (chosen >= 0) {
      chosen = -1;
      mark();
    }
    views[mode].say();
    paint();
  });
  $("obs-born").addEventListener("submit", (event) => {
    event.preventDefault();
    born = Number($("obs-year").value) || 0;
    slider.value = 100;
    sayBorn();
    paint();
  });
  $("obs-where").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = $("obs-town").value.trim().toLowerCase();
    if (!text || !cities) return;
    const town =
      cities.cities.find((t) => t[0].toLowerCase() === text) ||
      cities.cities.find((t) => t[0].toLowerCase().startsWith(text)) ||
      cities.cities.find((t) => t[0].toLowerCase().includes(text));
    if (!town) {
      says.textContent =
        "That town is not on our map. Try the nearest big one.";
      return;
    }
    $("obs-town").value = "";
    settle(town);
    tonight();
  });
  // Touch a star in the sky itself
  canvas.addEventListener("click", (event) => {
    if (mode !== "tonight" || !place) return;
    const box = canvas.getBoundingClientRect(),
      date = Number(slider.value) * 60000,
      eye = camera(canvas.clientWidth, canvas.clientHeight, date);
    let best = -1,
      close = 26;
    subject.laid.stars.forEach((s, i) => {
      const p = eye.see(Stars.overhead(s.at, date, place));
      if (!p) return;
      const d = Math.hypot(
        p[0] - event.clientX + box.left,
        p[1] - event.clientY + box.top,
      );
      if (d < close) [close, best] = [d, i];
    });
    if (best >= 0) choose(best);
  });
  function readLink() {
    const p = new URLSearchParams(location.hash.slice(1)),
      name = (p.get("sky") || "").slice(0, 60).trim();
    if (!name) return false;
    open(name, (p.get("with") || "").slice(0, 60).trim());
    return true;
  }
  globalThis.Observatory = {
    open,
    readLink,
    shut: () => dialog.close(),
    get isOpen() {
      return dialog.open;
    },
  };
})();
