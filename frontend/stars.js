/* The real stars. Each letter of a name is given one, so that together they make its creature.
   Star data: HYG 4.1 (see licenses.txt). Shared by the page, the tools, and the tests. */
(function (root) {
  "use strict";
  const RAD = Math.PI / 180;
  let sky = null;
  // Every star: ra, dec, magnitude, colour, light years, velocity (parsecs in ten million years), constellation, names
  function use(rows) {
    sky = rows.map((r) => ({
      ra: r[0],
      dec: r[1],
      mag: r[2],
      tint: r[3],
      far: r[4],
      v: [r[5], r[6], r[7]],
      con: r[8],
      row: r,
      at: [
        Math.cos(r[1] * RAD) * Math.cos(r[0] * RAD),
        Math.cos(r[1] * RAD) * Math.sin(r[0] * RAD),
        Math.sin(r[1] * RAD),
      ],
    }));
    found.clear();
    return sky;
  }
  // A flat map of the sky around a direction, seen from below: north up, east left. In degrees near the middle.
  function flat([x, y, z], { e, n, u }) {
    const w = 1 + x * u[0] + y * u[1] + z * u[2],
      k = 2 / RAD / w;
    return [
      -(x * e[0] + y * e[1] + z * e[2]) * k,
      -(x * n[0] + y * n[1] + z * n[2]) * k,
    ];
  }
  function frame(u) {
    const h = Math.hypot(u[0], u[1]) || 1e-9,
      e = [-u[1] / h, u[0] / h, 0],
      n = [-u[2] * e[1], u[2] * e[0], h];
    return { e, n, u };
  }

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // And back again, from the map to the sky
  function round(x, y, { e, n, u }) {
    const p = (x * RAD) / 2,
      q = (y * RAD) / 2,
      s = 1 + p * p + q * q,
      w = (1 - p * p - q * q) / s;
    return [0, 1, 2].map((k) => (-2 * p * e[k] - 2 * q * n[k]) / s + w * u[k]);
  }

  const found = new Map();
  // The stars within reach of one, on a flat map with that one in the middle
  function around(i, limit, reach) {
    const f = frame(sky[i].at),
      c = Math.cos(reach * RAD),
      list = [],
      cells = new Map();
    for (let j = 0; j < sky.length && sky[j].mag <= limit; j++) {
      const { at } = sky[j];
      if (at[0] * f.u[0] + at[1] * f.u[1] + at[2] * f.u[2] < c) continue;
      const [x, y] = flat(at, f),
        entry = [x, y, j],
        cell = Math.floor(x / 2) * 1000 + Math.floor(y / 2);
      list.push(entry);
      cells.has(cell) ? cells.get(cell).push(entry) : cells.set(cell, [entry]);
    }
    return { list, cells };
  }
  // Low and high enough that most people on Earth can see it at some time of year
  const HIGH = 62,
    LOW = -36,
    MOST = 24; // letters that will fit in one patch of sky
  // Where a name would like to be, so that they are not all in Orion
  function wish(name) {
    let h = 2166136261;
    for (const ch of name.toLowerCase())
      h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
    const ra = (h % 3600) / 10,
      dec = -14 + ((h >>> 12) % 480) / 10;
    return [
      Math.cos(dec * RAD) * Math.cos(ra * RAD),
      Math.cos(dec * RAD) * Math.sin(ra * RAD),
      Math.sin(dec * RAD),
    ];
  }
  /* Lay the shape on the sky every way it will go, and keep the best fit.
     points: where the letters are on a 400 plate. Gives a star for each, and how the plate lies. */
  function fit(points, name = "") {
    const n = points.length;
    if (!sky || !n || n > MOST) return null;
    const home = wish(name);
    let a = 0,
      b = 0,
      most = 0;
    points.forEach((p, i) =>
      points.forEach((q, j) => {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d > most) [a, b, most] = [i, j, d];
      }),
    );
    if (n === 1) {
      // One letter, one star: the best bright one near by
      const [k] = sky
        .map((s, k) => [k, s])
        .filter(([, s]) => s.mag < 2.6 && s.dec > LOW && s.dec < HIGH)
        .sort(([, p], [, q]) => dot(q.at, home) - dot(p.at, home))[0];
      const f = frame(sky[k].at),
        [px, py] = points[0];
      return {
        stars: [sky[k]],
        places: [[px, py]],
        size: 24,
        onPlate: (at) => {
          const [x, y] = flat(at, f);
          return [px + x * 12, py + y * 12];
        },
        offPlate: (x, y) => round((x - px) / 12, (y - py) / 12, f),
      };
    }
    if (!most) return null;
    // The rest, seen from the first: turned and stretched along with the second
    const [ax, ay] = points[a],
      bx = points[b][0] - ax,
      by = points[b][1] - ay,
      dd = bx * bx + by * by,
      rest = points
        .map(([x, y], i) => [
          ((x - ax) * bx + (y - ay) * by) / dd,
          ((y - ay) * bx - (x - ax) * by) / dd,
          i,
        ])
        .filter((_, i) => i !== a && i !== b)
        // Whatever is furthest out is hardest to please, so it is asked first.
        .sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
    let best = null;
    // Bright stars first. Fainter ones, and a looser fit, only for names that need them.
    for (const [limit, slack] of [
      [3.6, 0.055],
      [4.1, 0.05],
      [4.6, 0.05],
      [5.1, 0.05],
      [5.6, 0.055],
      [6, 0.07],
      [6, 0.1],
    ]) {
      for (let i = 0; i < sky.length && sky[i].mag <= limit; i++) {
        if (sky[i].dec > HIGH || sky[i].dec < LOW) continue;
        // Far from where this name belongs, nothing could win.
        const away = Math.acos(Math.min(1, dot(sky[i].at, home))) / RAD,
          toll = away * 0.045;
        if (away > 75) continue;
        const { list, cells } = around(i, limit, 34);
        for (const [sx, sy, j] of list) {
          const size = Math.hypot(sx, sy);
          if (size < 13 || size > 33) continue;
          const allow = slack * size;
          let cost = 0,
            light = sky[i].mag + sky[j].mag;
          const used = [i, j],
            own = new Array(n);
          own[a] = i;
          own[b] = j;
          let ok = true;
          for (const [u, v, k] of rest) {
            const x = sx * u - sy * v,
              y = sy * u + sx * v,
              r = Math.ceil(allow / 2);
            let close = allow,
              who = -1;
            const cx = Math.floor(x / 2),
              cy = Math.floor(y / 2);
            for (let p = cx - r; p <= cx + r; p++)
              for (let q = cy - r; q <= cy + r; q++)
                for (const s of cells.get(p * 1000 + q) || []) {
                  const d = Math.hypot(s[0] - x, s[1] - y);
                  if (d < close && !used.includes(s[2]))
                    [close, who] = [d, s[2]];
                }
            if (who < 0) {
              ok = false;
              break;
            }
            used.push(who);
            own[k] = who;
            cost += (close / size) ** 2;
            light += sky[who].mag;
          }
          if (!ok) continue;
          const score = Math.sqrt(cost / n) * 40 + light / n + toll;
          if (!best || score < best.score)
            best = { score, own, i, j, sx, sy, size, limit };
        }
      }
      if (best) break;
    }
    if (!best) return null;
    // Back onto the plate: the same turn and stretch, the other way
    const f = frame(sky[best.i].at),
      ss = best.sx ** 2 + best.sy ** 2,
      onPlate = (at) => {
        const [x, y] = flat(at, f),
          u = (x * best.sx + y * best.sy) / ss,
          v = (y * best.sx - x * best.sy) / ss;
        return [ax + bx * u - by * v, ay + by * u + bx * v];
      };
    const offPlate = (px, py) => {
      const u = ((px - ax) * bx + (py - ay) * by) / dd,
        v = ((py - ay) * bx - (px - ax) * by) / dd;
      return round(best.sx * u - best.sy * v, best.sy * u + best.sx * v, f);
    };
    return {
      ...best,
      stars: best.own.map((k) => sky[k]),
      places: best.own.map((k) => onPlate(sky[k].at)),
      onPlate,
      offPlate,
    };
  }

  /* ---------- what they are called, and where they are ---------- */
  const PLACES = Object.fromEntries(
    "And:Andromedae:Andromeda|Ant:Antliae:the Air Pump|Aps:Apodis:the Bird of Paradise|Aqr:Aquarii:the Water Carrier|Aql:Aquilae:the Eagle|Ara:Arae:the Altar|Ari:Arietis:the Ram|Aur:Aurigae:the Charioteer|Boo:Boötis:the Herdsman|Cae:Caeli:the Chisel|Cam:Camelopardalis:the Giraffe|Cnc:Cancri:the Crab|CVn:Canum Venaticorum:the Hunting Dogs|CMa:Canis Majoris:the Great Dog|CMi:Canis Minoris:the Little Dog|Cap:Capricorni:the Sea Goat|Car:Carinae:the Keel|Cas:Cassiopeiae:Cassiopeia|Cen:Centauri:the Centaur|Cep:Cephei:Cepheus|Cet:Ceti:the Sea Monster|Cha:Chamaeleontis:the Chameleon|Cir:Circini:the Compasses|Col:Columbae:the Dove|Com:Comae Berenices:Berenice’s Hair|CrA:Coronae Australis:the Southern Crown|CrB:Coronae Borealis:the Northern Crown|Crv:Corvi:the Crow|Crt:Crateris:the Cup|Cru:Crucis:the Southern Cross|Cyg:Cygni:the Swan|Del:Delphini:the Dolphin|Dor:Doradus:the Goldfish|Dra:Draconis:the Dragon|Equ:Equulei:the Little Horse|Eri:Eridani:the River|For:Fornacis:the Furnace|Gem:Geminorum:the Twins|Gru:Gruis:the Crane|Her:Herculis:Hercules|Hor:Horologii:the Clock|Hya:Hydrae:the Water Snake|Hyi:Hydri:the Little Water Snake|Ind:Indi:the Indian|Lac:Lacertae:the Lizard|Leo:Leonis:the Lion|LMi:Leonis Minoris:the Little Lion|Lep:Leporis:the Hare|Lib:Librae:the Scales|Lup:Lupi:the Wolf|Lyn:Lyncis:the Lynx|Lyr:Lyrae:the Lyre|Men:Mensae:Table Mountain|Mic:Microscopii:the Microscope|Mon:Monocerotis:the Unicorn|Mus:Muscae:the Fly|Nor:Normae:the Set Square|Oct:Octantis:the Octant|Oph:Ophiuchi:the Serpent Bearer|Ori:Orionis:Orion|Pav:Pavonis:the Peacock|Peg:Pegasi:Pegasus|Per:Persei:Perseus|Phe:Phoenicis:the Phoenix|Pic:Pictoris:the Easel|Psc:Piscium:the Fishes|PsA:Piscis Austrini:the Southern Fish|Pup:Puppis:the Stern|Pyx:Pyxidis:the Ship’s Compass|Ret:Reticuli:the Reticle|Sge:Sagittae:the Arrow|Sgr:Sagittarii:the Archer|Sco:Scorpii:the Scorpion|Scl:Sculptoris:the Sculptor|Sct:Scuti:the Shield|Ser:Serpentis:the Serpent|Sex:Sextantis:the Sextant|Tau:Tauri:the Bull|Tel:Telescopii:the Telescope|Tri:Trianguli:the Triangle|TrA:Trianguli Australis:the Southern Triangle|Tuc:Tucanae:the Toucan|UMa:Ursae Majoris:the Great Bear|UMi:Ursae Minoris:the Little Bear|Vel:Velorum:the Sails|Vir:Virginis:the Maiden|Vol:Volantis:the Flying Fish|Vul:Vulpeculae:the Fox"
      .split("|")
      .map((s) => {
        const [id, of, name] = s.split(":");
        return [id, { of, name }];
      }),
  );
  const GREEK = Object.fromEntries(
    "Alpha Beta Gamma Delta Epsilon Zeta Eta Theta Iota Kappa Lambda Mu Nu Xi Omicron Pi Rho Sigma Tau Upsilon Phi Chi Psi Omega"
      .split(" ")
      .map((g) => [g.slice(0, 3), g]),
  );
  function called(star) {
    const [, , , , , , , , con, proper, bayer, flam, hr] = star.row,
      of = PLACES[con]?.of || "";
    if (proper) return proper;
    if (bayer) {
      const [letter, n] = bayer.split("-");
      return `${GREEK[letter] || letter}${n ? "¹²³⁴⁵⁶⁷⁸⁹"[n - 1] || "" : ""} ${of}`;
    }
    if (flam) return `${flam} ${of}`;
    return hr ? `HR ${hr}` : "a star with no name at all";
  }
  // Distances are measured, but the far ones not very well, so they are said in rounder numbers.
  const about = (far) =>
    far < 100
      ? Math.round(far)
      : far < 400
        ? Math.round(far / 5) * 5
        : Math.round(far / 50) * 50;
  const COUNT =
    "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(
      " ",
    );
  // A name, as the stars it is made of
  function of(name) {
    if (!sky) return null;
    const creature = root.Creatures.creatureFor(name);
    if (!creature) return null;
    const key = `${creature.id} ${name}`;
    if (found.has(key)) return found.get(key);
    const { fit: laid, letters } = root.Creatures.trace(name, creature.id);
    if (!laid) return null;
    const now = new Date().getFullYear(),
      written = [...name.slice(0, 60).trim()],
      stars = laid.stars.map((star, i) => ({
        letter: written[i] ?? letters[i],
        star,
        name: called(star),
        far: about(star.far),
        year: now - about(star.far),
      })),
      tally = {};
    for (const { star } of stars) tally[star.con] = (tally[star.con] || 0) + 1;
    const lands = Object.keys(tally)
        .sort((a, b) => tally[b] - tally[a])
        .map((id) => PLACES[id]?.name)
        .filter(Boolean),
      middle = [0, 1, 2].map((k) =>
        laid.stars.reduce((sum, s) => sum + s.at[k], 0),
      ),
      long = Math.hypot(...middle),
      dim = (s) => s.star.mag + (s.star.row[9] ? 0 : 1.2),
      made = {
        name,
        creature,
        laid,
        stars,
        lands,
        at: middle.map((v) => v / long),
        bright: [...stars].sort((a, b) => dim(a) - dim(b))[0],
        old: [...stars].sort((a, b) => b.far - a.far)[0],
        new: [...stars].sort((a, b) => a.far - b.far)[0],
        count: `${COUNT[stars.length] || stars.length} star${stars.length > 1 ? "s" : ""}`,
      };
    if (found.size > 40) found.delete(found.keys().next().value);
    found.set(key, made);
    return made;
  }

  /* ---------- when it is up ---------- */
  // Good to a fraction of a degree, which is better than anybody can point.
  const days = (date) => date / 86400000 - 10957.5,
    turn = (d, lon) => (280.46062 + 360.98564737 * d + lon) % 360;
  function overhead([x, y, z], date, [lat, lon]) {
    const t = turn(days(date), lon) * RAD,
      c = Math.cos(t),
      s = Math.sin(t),
      a = x * c + y * s, // along the meridian
      west = x * s - y * c,
      la = lat * RAD,
      up = a * Math.cos(la) + z * Math.sin(la),
      north = -a * Math.sin(la) + z * Math.cos(la);
    return [-west, north, up]; // east, north, up
  }
  function sun(date) {
    const d = days(date),
      g = (357.528 + 0.9856003 * d) * RAD,
      l =
        (280.46 +
          0.9856474 * d +
          1.915 * Math.sin(g) +
          0.02 * Math.sin(2 * g)) *
        RAD,
      e = 23.439 * RAD;
    return [Math.cos(l), Math.cos(e) * Math.sin(l), Math.sin(e) * Math.sin(l)];
  }
  const height = (v) => Math.asin(Math.max(-1, Math.min(1, v[2]))) / RAD,
    bearing = (v) => (((Math.atan2(v[0], v[1]) / RAD) % 360) + 360) % 360,
    WINDS = [
      "north",
      "north-east",
      "east",
      "south-east",
      "south",
      "south-west",
      "west",
      "north-west",
    ],
    wind = (v) => WINDS[Math.round(bearing(v) / 45) % 8];
  // The best dark moment of a night, which begins at the noon before it
  function best(at, noon, place) {
    let top = null;
    for (let m = 0; m < 1440; m += 10) {
      const when = noon + m * 60000,
        dark = height(overhead(sun(when), when, place));
      if (dark > -10) continue;
      const v = overhead(at, when, place),
        up = height(v),
        // Not in the middle of the night, if it can be helped
        hour = Math.abs(m - 570) / 60,
        worth = Math.min(up, 60) - Math.max(0, hour - 1.5) * 9;
      if (!top || worth > top.worth) top = { when, up, v, worth };
    }
    return top;
  }
  // Tonight if it can be seen, or else the next night that it can
  function when(at, place, from = Date.now()) {
    // Midday, by the Sun, so that a night is never cut in half
    const noon =
      Math.floor((from + place[1] * 240000) / 86400000 - 0.5) * 86400000 +
      43200000 -
      place[1] * 240000;
    // High enough to clear the houses, or failing that, at least the hedge
    for (const least of [18, 7])
      for (let d = 0; d < 370; d += d ? 3 : 1) {
        const night = best(at, noon + d * 86400000, place);
        if (night && night.up > least && night.worth > (d ? least - 4 : -15))
          return { ...night, days: d };
      }
    return null;
  }

  /* ---------- and when it is not there any more ---------- */
  // Where a star will be, seen from here, in so many years
  function later(star, years) {
    const pc = star.far / 3.26156,
      p = star.at.map((x, k) => x * pc + (star.v[k] * years) / 1e7),
      r = Math.hypot(...p);
    return p.map((x) => x / r);
  }

  let coming = null;
  // Fetched once. Without it, the letters are still stars, only not real ones.
  const ready = () =>
    (coming ??= fetch("/data/stars.json")
      .then((r) => {
        if (!r.ok) throw new Error("no stars");
        return r.json();
      })
      .then(use)
      .catch(() => {
        coming = null;
        return null;
      }));

  root.Stars = {
    ready,
    use,
    fit,
    of,
    flat,
    frame,
    round,
    overhead,
    height,
    wind,
    sun,
    when,
    later,
    called,
    places: PLACES,
    get list() {
      return sky;
    },
  };
  if (typeof module !== "undefined") module.exports = root.Stars;
})(globalThis);
