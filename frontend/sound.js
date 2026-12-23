/* A music box in a quiet room. Everything here is worked out in code; there are no recordings.

   Sound.lullaby(cast, done)      winds the box and plays about a minute, made of cast.name and cast.friend
                                  in the key of cast.hero. Then the spring runs down.
   Sound.tune(first, second, done) one note for each letter; two names make a duet. Resolves to
                                  { notes, end, now(), stop() }, so that stars can light up in time.
   Sound.letters(first, second)   the notes of that tune, without playing it.
   Sound.length(first, second)    how many seconds that tune takes.
   Sound.score(cast)              the lullaby on paper: [{ beat, at, midi, voice, loud }], at in seconds.
   Sound.poke(what, { i, name })  a creature by its id, or moon, star, tower, tree, sky, asleep, fox and others.
                                  A star needs i, and the name it belongs to.
   Sound.page(), Sound.unfold(wait)  paper turning, and a picture standing up.
   Sound.hush()                   stops everything softly. It also happens when the tab is hidden.
   Sound.mute(yes)                no page sounds, until it is told otherwise. Music may still play.
   Sound.render(seconds, plan)    the same, into an AudioBuffer, for checking: plan is
                                  { cast } or { first, second } or { poke, i, name } or { page } or { unfold }.

   done is called once, however the music ended. The music calls reject if the browser cannot play sound.
   The page sounds do nothing until somebody has touched the page. The same names always give the same music. */
(function (root) {
  "use strict";
  const { sin, cos, exp, abs, min, max, floor, round, sqrt, PI } = Math;
  const TAU = PI * 2;

  /* ---------- chance, but always the same chance ---------- */
  const hash = (text) => {
    let h = 2166136261;
    for (const letter of text)
      h = Math.imul(h ^ letter.codePointAt(0), 16777619);
    return h >>> 0;
  };
  function dice(text) {
    let a = hash(text);
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- keys ---------- */
  // a: a question and its answer. b: a phrase, the same a step lower, and the way back.
  // Chords are named by the step of the scale they stand on, from 0.
  const MODES = {
    major: {
      steps: [0, 2, 4, 5, 7, 9, 11],
      a: [0, 5, 3, 4, 0, 5, 4, 0],
      b: [5, 1, 4, 0, 3, 1, 4, 4],
    },
    lydian: {
      steps: [0, 2, 4, 6, 7, 9, 11],
      a: [0, 1, 5, 4, 0, 1, 4, 0],
      b: [5, 2, 4, 1, 5, 1, 4, 4],
    },
    mixolydian: {
      steps: [0, 2, 4, 5, 7, 9, 10],
      a: [0, 3, 1, 6, 0, 3, 6, 0],
      b: [5, 1, 4, 0, 3, 1, 6, 6],
    },
    dorian: {
      steps: [0, 2, 3, 5, 7, 9, 10],
      a: [0, 3, 2, 4, 0, 3, 6, 0],
      b: [2, 4, 1, 3, 0, 3, 6, 4],
    },
    minor: {
      steps: [0, 2, 3, 5, 7, 8, 10],
      a: [0, 5, 3, 4, 0, 5, 6, 0],
      b: [5, 3, 4, 2, 5, 3, 6, 6],
    },
  };
  // Home note, mode, and beats a minute. The whale is in no hurry. The snail is.
  const KEYS = {
    moth: [74, "lydian", 100],
    owl: [69, "dorian", 84],
    jellyfish: [75, "lydian", 80],
    whale: [65, "major", 74],
    snail: [72, "major", 118],
    cat: [71, "minor", 90],
    swan: [67, "major", 88],
    koi: [70, "mixolydian", 94],
    stag: [66, "dorian", 86],
    beetle: [69, "mixolydian", 98],
    octopus: [68, "mixolydian", 104],
    serpent: [67, "minor", 82],
  };
  function keyOf(id) {
    const [home, mode, pace] = KEYS[id] || KEYS.owl;
    return { home, pace, ...MODES[mode] };
  }
  const pitch = (key, step) =>
    key.home + 12 * floor(step / 7) + key.steps[((step % 7) + 7) % 7];
  const inChord = (step, chord) =>
    [0, 2, 4].includes((((step - chord) % 7) + 7) % 7);
  const lettersOf = (name) =>
    Array.from(name.toLowerCase()).filter((l) => l.trim());
  // How far a letter pulls the tune up or down
  const pull = (letters, i) => {
    const k = i % letters.length;
    return ((letters[k].codePointAt(0) * 5 + k * 2) % 7) - 3;
  };

  /* A line of notes. Each place has a wish (the shape of the phrase, bent by a letter), a chord,
     and perhaps a short list of notes it must end on. The line that gives up least is chosen,
     where steps are easier to sing than leaps, and a leap likes to turn back. */
  function line(key, places, low, high, before = []) {
    const steps = Array.from({ length: high - low + 1 }, (_, i) => low + i);
    const own = (p, d) => {
      if (p.only && !p.only.includes(d)) return Infinity;
      const chord = inChord(d, p.chord);
      return (
        abs(d - p.wish) * 1.1 +
        (chord ? 0 : p.strong ? 9 : 0.9) +
        (p.also?.(d) || 0)
      );
    };
    const move = (a, d, p) => {
      if (a === undefined) return 0;
      const leap = abs(d - a),
        size = abs(pitch(key, d) - pitch(key, a));
      return (
        [1.6, 0, 0.3, 0.9, 2, 3.6, 6, 6][min(7, leap)] +
        (leap > 7 ? 9 : 0) +
        (size === 6 ? 4 : 0) +
        (leap > 1 && !inChord(d, p.chord) ? 3 : 0)
      );
    };
    const turn = (z, a, d) => {
      if (z === undefined || a === undefined) return 0;
      if (z === a && a === d) return 4;
      return abs(a - z) > 2 && (a - z) * (d - a) > 0 ? 2 : 0;
    };
    // The best way to be at d, having come from a
    let ways = new Map([[String(before.slice(-2)), { cost: 0, path: before }]]);
    for (const p of places) {
      const next = new Map();
      for (const { cost, path } of ways.values()) {
        const a = path.at(-1),
          z = path.at(-2);
        for (const d of steps) {
          const sum = cost + own(p, d) + move(a, d, p) + turn(z, a, d);
          if (sum === Infinity) continue;
          const at = `${a},${d}`;
          if (!(next.get(at)?.cost <= sum))
            next.set(at, { cost: sum, path: [...path, d] });
        }
      }
      ways = next;
    }
    return [...ways.values()]
      .reduce((a, b) => (b.cost < a.cost ? b : a))
      .path.slice(before.length);
  }

  /* ---------- the lullaby ---------- */
  // Two bars of three, as a name might be said
  const RHYTHMS = [
    [
      [0, 2],
      [0, 1, 2],
    ],
    [
      [0, 1, 2],
      [0, 2],
    ],
    [
      [0, 1.5, 2],
      [0, 2],
    ],
    [
      [0, 2],
      [0, 1.5, 2],
    ],
    [
      [0, 2, 2.5],
      [0, 2],
    ],
    [
      [0, 1, 2],
      [0, 1, 2],
    ],
  ];
  const along = (points, t) => {
    const x = t * (points.length - 1),
      i = min(points.length - 2, floor(x));
    return points[i] + (points[i + 1] - points[i]) * (x - i);
  };
  // The places of some bars: rhythm by bar, a shape from first to last, and the letters going round
  function placesFor(bars, chords, shape, letters, from = 0) {
    const all = bars.flatMap((beats, bar) =>
      beats.map((beat) => ({ bar, beat, chord: chords[bar], strong: !beat })),
    );
    return all.map((p, i) => ({
      ...p,
      wish:
        along(shape, all.length > 1 ? i / (all.length - 1) : 0) +
        pull(letters, from + i) * 0.9,
    }));
  }
  // Where a phrase must end. It is nicest to step there.
  const last = (places, only) => {
    places.at(-1).only = only;
    places.at(-2).also = (d) =>
      1.5 * min(3, ...only.map((o) => abs(d - o) - 1));
    return places;
  };
  const beatsOf = (places, steps, first = 0) =>
    places.map((p, i) => ({
      bar: first + p.bar,
      beat: p.beat,
      step: steps[i],
    }));

  function compose({ name, friend, hero }) {
    const key = keyOf(hero.id),
      mine = lettersOf(name),
      yours = lettersOf(friend),
      rhythm = (letters) => RHYTHMS[hash(letters.join("")) % RHYTHMS.length];

    // The name asks, and answers itself: the same beginning, and this time it goes home.
    const start = rhythm(mine),
      ask = last(
        placesFor([...start, [0, 1, 2], [0]], key.a, [2, 4, 5, 5, 2], mine),
        [1, 4, 6, 8].filter((d) => inChord(d, key.a[3])),
      ),
      asked = line(key, ask, 0, 9),
      head = start.flat().length,
      reply = last(
        placesFor([[0, 1, 2], [0]], key.a.slice(6), [5, 3, 0], mine, head),
        [0, 7],
      ),
      replied = line(key, reply, 0, 9, asked.slice(0, head)),
      verse = [
        ...beatsOf(ask, asked),
        ...beatsOf(ask.slice(0, head), asked, 4),
        ...beatsOf(reply, replied, 6),
      ];

    // The other name, higher up; then the same a step lower; then the way back.
    const theirs = rhythm(yours),
      call = placesFor(theirs, key.b, [6, 7, 5], yours),
      called = line(key, call, 2, 10),
      home = last(
        placesFor(
          [...theirs.slice(0, 1), [0, 2], [0, 1, 2], [0]],
          key.b.slice(4),
          [5, 7, 6, 4],
          yours,
          call.length,
        ),
        [1, 3, 4, 6, 8].filter((d) => inChord(d, key.b[7])),
      ),
      lower = called.map((d) => d - 1),
      homed = line(key, home, 0, 10, lower),
      middle = [
        ...beatsOf(call, called),
        ...beatsOf(call, lower, 2),
        ...beatsOf(home, homed, 4),
      ];

    const chords = [0, 0, ...key.a, ...key.b, ...key.a, key.a[6], 0, 0],
      notes = [],
      put = (bar, beat, step, voice, loud) =>
        notes.push({
          beat: bar * 3 + beat,
          midi: pitch(key, step),
          step,
          voice,
          loud,
        });
    const sing = (part, first, soft = 1) =>
      part.forEach(({ bar, beat, step }) =>
        put(
          first + bar,
          beat,
          step,
          "tune",
          // Each four bars swell a little and settle.
          (beat ? 0.4 : 0.5) * soft * (0.9 + 0.16 * sin(((bar % 4) / 3) * PI)),
        ),
      );
    sing(verse, 2);
    sing(middle, 10);
    sing(verse, 18);
    // The last time home, the smallest tines double it.
    verse
      .filter((n) => n.bar > 3)
      .forEach((n) => put(18 + n.bar, n.beat, n.step + 7, "top", 0.1));
    // Once more, from further away
    sing(
      verse.filter((n) => n.bar > 5).map((n) => ({ ...n, bar: n.bar - 6 })),
      26,
      0.8,
    );

    // When the first name comes round again, the second hums underneath.
    const under = key.a.map((_, bar) => (bar % 2 ? [1] : [1, 2])),
      hum = placesFor(under, key.a, [-1, 1, 0, -2, -1], yours).map((p) => {
        const above = verse.findLast(
          (n) => n.bar * 3 + n.beat <= p.bar * 3 + p.beat,
        ).step;
        return {
          ...p,
          strong: true,
          also: (d) => (d >= above ? 20 : (above - d) % 7 ? 0 : 2),
        };
      }),
      hummed = line(key, hum, -4, 3);
    beatsOf(hum, hummed, 18).forEach((n) =>
      put(n.bar, n.beat, n.step, "second", 0.3),
    );

    // Low, high, high, as a hand rocks a cradle. The inner notes move as little as they can.
    let bass = -7,
      inner = [-3, 0];
    chords.forEach((chord, bar) => {
      if (bar === chords.length - 1) return;
      const near = [chord - 14, chord - 7].filter((d) => {
        const midi = pitch(key, d);
        return midi > 50 && midi < 65;
      });
      bass = near.reduce((a, b) => (abs(b - bass) < abs(a - bass) ? b : a));
      put(bar, 0, bass, "bass", 0.3);
      if (bar > 17 && bar < 26) return;
      const top = min(
          3,
          ...notes
            .filter((n) => n.voice === "tune" && floor(n.beat / 3) === bar)
            .map((n) => n.step - 1),
        ),
        room = [-5, -4, -3, -2, -1, 0, 1, 2, 3].filter(
          (d) => inChord(d, chord) && d <= max(top, -1),
        );
      let best = Infinity,
        pair = inner;
      for (const a of room)
        for (const b of room) {
          if (b <= a) continue;
          const cost =
            abs(a - inner[0]) +
            abs(b - inner[1]) +
            // It is better to hear the third.
            ([a, b].some((d) => (((d - chord) % 7) + 7) % 7 === 2) ? 0 : 3);
          if (cost < best) [best, pair] = [cost, [a, b]];
        }
      inner = pair;
      put(bar, 1, inner[0], "inner", 0.15);
      put(bar, 2, inner[1], "inner", 0.17);
    });
    // The last turn of the drum: one by one, and the last one almost not at all
    const close = (chords.length - 1) * 3;
    [
      [0, -7, 0.3],
      [1, -3, 0.24],
      [2, 2, 0.26],
      [3, 4, 0.26],
      [4.6, 7, 0.3],
    ].forEach(([beat, step, loud]) =>
      put(0, close + beat, step, beat > 4 ? "tune" : "inner", loud),
    );
    return { key, notes, close };
  }

  // The spring: a little quick when it is freshly wound, and very slow at the end
  function score(cast) {
    const { key, notes, close } = compose(cast),
      chance = dice(`${cast.name}&${cast.friend}`.toLowerCase()),
      grain = 1 / 16,
      times = [0],
      from = close - 12,
      end = close + 6;
    for (let b = 0; b < end; b += grain) {
      const late = max(0, (b - from) / (end - from)),
        speed = (1.04 - 0.07 * (b / end)) * (1 - 0.62 * late ** 1.4);
      times.push(times.at(-1) + (grain * 60) / key.pace / speed);
    }
    return notes
      .sort((a, b) => a.beat - b.beat || a.midi - b.midi)
      .filter(
        // One tine cannot be struck twice at once.
        (n, i, all) =>
          !all.some(
            (o, k) =>
              k !== i &&
              o.midi === n.midi &&
              o.beat === n.beat &&
              (o.loud > n.loud || (o.loud === n.loud && k < i)),
          ),
      )
      .map((n) => ({
        ...n,
        // The pins were set by hand.
        at: max(0, times[round(n.beat / grain)] + (chance() - 0.5) * 0.018),
        loud: n.loud * (0.93 + chance() * 0.14),
      }))
      .sort((a, b) => a.at - b.at);
  }

  /* ---------- one note for each letter ---------- */
  function spell(first, second = "") {
    const key = keyOf(root.Creatures?.creatureFor(first).id),
      names = [first, second]
        .filter(Boolean)
        .map((n) => Array.from(n.toLowerCase()).slice(0, 24)),
      bars = Math.ceil(max(...names.map((n) => n.length)) / 2),
      chords = Array.from({ length: bars }, (_, k) =>
        !k || k === bars - 1 ? 0 : k === bars - 2 ? key.a[6] : key.a[k % 4],
      );
    let upper = null;
    const notes = names.flatMap((letters, voice) => {
      const low = voice ? -7 : 0,
        spoken = letters.filter((l) => l.trim()),
        // The first voice goes long, short; the second goes short, long.
        places = letters.map((letter, i) => ({
          voice,
          i,
          letter,
          // In thirds of a bar
          when: floor(i / 2) * 3 + (i % 2 ? (voice ? 1 : 2) : 0),
          chord: chords[floor(i / 2)],
          strong: i % 2 === 0,
        })),
        sung = places.filter((p) => p.letter.trim());
      sung.forEach((p, k) => {
        p.wish =
          low +
          along([2, 5, 6, 5, 2], sung.length > 1 ? k / (sung.length - 1) : 0) +
          pull(spoken, k) * 1.2;
        if (upper)
          p.also = (d) => {
            const o = upper.findLast((n) => n.when <= p.when);
            if (!o) return 0;
            const gap = pitch(key, o.step) - pitch(key, d);
            return (
              (gap < 0 ? 6 : 0) +
              (gap === 0 ? 4 : 0) +
              ([1, 2, 6, 10, 11].includes(abs(gap) % 12) ? 3.5 : 0)
            );
          };
      });
      if (sung.length) {
        const p = sung.at(-1),
          rest = Array.from({ length: 10 }, (_, k) => low + k);
        p.only =
          floor(p.i / 2) === bars - 1
            ? voice
              ? [-7, -5, 0, 2]
              : [0, 7]
            : rest.filter((d) => inChord(d, p.chord));
        line(key, sung, low, low + 9).forEach((d, k) => (sung[k].step = d));
        upper ??= sung;
      }
      return places.map((p) => ({
        voice,
        i: p.i,
        when: p.when,
        // How high its star is drawn, from 0 to 9
        step: p.step === undefined ? 0 : p.step - low,
        midi: p.step === undefined ? null : pitch(key, p.step),
        pitch:
          p.step === undefined
            ? null
            : 440 * 2 ** ((pitch(key, p.step) - 69) / 12),
      }));
    });
    return { key, chords, notes };
  }
  const letters = (first, second) => spell(first, second).notes;

  function tuneScore(first, second = "") {
    const { key, chords, notes } = spell(first, second),
      chance = dice(`${first}+${second}`.toLowerCase()),
      // A short name is said twice, the second time with the cradle rocking.
      rounds = chords.length < 4 ? 2 : 1,
      third = 0.2 * (92 / key.pace) ** 0.6,
      whole = chords.length * 3,
      time = (when) => {
        const late = max(0, when - (whole * rounds - 4));
        return when * third + late * late * third * 0.06;
      },
      shaky = (when) => max(0, time(when) + (chance() - 0.5) * 0.012);
    const played = [],
      struck = [];
    for (let r = 0; r < rounds; r++) {
      notes.forEach((n, dot) => {
        if (n.midi === null) return;
        const at = shaky(r * whole + n.when),
          loud = (n.when % 3 ? 0.4 : 0.47) * (n.voice ? 0.78 : 1);
        played.push({ at, dot, i: n.i, voice: n.voice });
        struck.push({ at, midi: n.midi, loud });
      });
      if (rounds > 1 && !r) continue;
      chords.forEach((chord, bar) => {
        const when = r * whole + bar * 3,
          root = pitch(key, chord - 7);
        struck.push({ at: shaky(when), midi: root, loud: 0.24 });
        if (!second && bar < chords.length - 1)
          struck.push({
            at: shaky(when + 1),
            midi: pitch(key, chord - 3),
            loud: 0.13,
          });
      });
    }
    const close = whole * rounds;
    [-7, -3, -5, 0].forEach((step, k) =>
      struck.push({
        at: time(close + k * 0.55),
        midi: pitch(key, step),
        loud: 0.2,
      }),
    );
    const byTime = (a, b) => a.at - b.at;
    return {
      notes: played.sort(byTime),
      struck: struck.sort(byTime),
      end: time(close + 4),
    };
  }

  /* ---------- making a sound, a sample at a time ---------- */
  // A tine: a steel tongue fixed at one end. Its overtones are not in tune with it, and die first.
  function tine(rate, midi) {
    const chance = dice(`tine${midi}`),
      f = 440 * 2 ** ((midi - 69 + (chance() - 0.5) * 0.08) / 12),
      ring = min(4.6, max(1.3, 3.4 * (523 / f) ** 0.6)),
      out = new Float32Array(floor(rate * (ring + 0.05)));
    const parts = [
      [1, 1, ring],
      // A second way of shaking, very slightly off: a slow shimmer
      [1 + 0.5 / f, 0.12, ring * 0.9],
      // The wood answers an octave up.
      [2.003, 0.07, ring * 0.45],
      [6.267 * (1 + (chance() - 0.5) * 0.02), 0.28, 0.5 * sqrt(880 / f)],
      [17.55 * (1 + (chance() - 0.5) * 0.02), 0.06, 0.12],
    ];
    for (const [times, share, long] of parts) {
      const w = (TAU * f * times) / rate;
      if (w > 2.6) continue;
      // To a thousandth after so long
      const fade = exp(-6.9 / (long * rate)),
        turn = 2 * cos(w);
      let a = 0,
        b = sin(w),
        level = share;
      for (let i = 0; i < out.length && level > 1e-5; i++) {
        out[i] += a * level;
        [a, b] = [b, turn * b - a];
        level *= fade;
      }
    }
    // The pin lets go of it, and the comb gives a little knock.
    knock(out, rate, 0, [
      [310, 0.035, 0.05],
      [2900, 0.008, 0.05],
    ]);
    const tick = dice(`tick${midi}`);
    for (let i = 0, n = floor(rate * 0.004); i < n; i++)
      out[i] += (tick() * 2 - 1) * 0.05 * (1 - i / n) ** 2;
    return edges(out, rate, 0.0008, 0.05);
  }
  function edges(out, rate, soft = 0.002, end = 0.012) {
    const a = floor(rate * soft),
      b = floor(rate * end);
    for (let i = 0; i < a; i++) out[i] *= i / a;
    for (let i = 0; i < b; i++) out[out.length - 1 - i] *= i / b;
    return out;
  }
  // Something hard, struck: each part is a pitch, how long it lasts, and how loud
  function knock(out, rate, at, parts) {
    const from = floor(at * rate);
    for (const [f, long, share] of parts)
      for (
        let i = 0, n = min(out.length - from, floor(rate * long * 1.4));
        i < n;
        i++
      )
        out[from + i] +=
          sin((TAU * f * i) / rate) *
          share *
          exp((-6.9 * i) / (long * rate)) *
          min(1, i / (rate * 0.0008));
  }
  // A voice: f and a are pitch and loudness, given how far through it is (0 to 1) and the seconds
  function voice(out, rate, at, long, f, a, parts = [[1, 1]]) {
    const from = floor(at * rate),
      n = min(out.length - from, floor(long * rate));
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n,
        t = i / rate,
        level = a(p, t);
      phase += (TAU * f(p, t)) / rate;
      for (const [times, share] of parts)
        out[from + i] += sin(phase * times) * share * level;
    }
  }
  // Breath, paper, leaves: noise through a moving band. narrow is from 0 to 1.
  function breath(out, rate, at, long, f, a, narrow, chance) {
    const from = floor(at * rate),
      n = min(out.length - from, floor(long * rate)),
      k = 2 - narrow * 1.9;
    let one = 0,
      two = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n,
        t = i / rate,
        g = Math.tan((PI * min(rate * 0.45, f(p, t))) / rate),
        x = chance() * 2 - 1,
        high = (x - (g + k) * one - two) / (1 + g * (g + k)),
        band = one + g * high;
      two += g * (one + band);
      two = max(-9, min(9, two));
      one = band + g * high;
      out[from + i] += band * k * a(p, t);
    }
  }
  const hump = (p) => sin(PI * p) ** 2,
    // Up quickly and away slowly
    puff = (p, rise = 0.12) =>
      p < rise
        ? sin(((p / rise) * PI) / 2)
        : (1 - (p - rise) / (1 - rise)) ** 2,
    // A bubble rises, and its note with it.
    bubble = (out, rate, at, f, long, loud, up = 0.7) =>
      voice(
        out,
        rate,
        at,
        long,
        (p) => f * (1 + up * p * p),
        (p) => loud * puff(p, 0.05),
      );

  // What everything says when it is poked: [seconds, how]. Turn is 0 or 1, so that nobody repeats themselves exactly.
  const POKES = {
    // Wings
    moth: [
      0.62,
      (o, r, c, turn) =>
        breath(
          o,
          r,
          0,
          0.6,
          (p) => 700 + 500 * sin(p * PI),
          (p, t) => hump(p) * max(0, sin(TAU * (turn ? 19 : 16) * t)) ** 2,
          0.35,
          c,
        ),
    ],
    // Two hoots
    owl: [
      0.85,
      (o, r, c, turn) => {
        for (const [at, long, f] of [
          [0, 0.2, 392],
          [0.3, 0.46, turn ? 349 : 370],
        ]) {
          voice(
            o,
            r,
            at,
            long,
            (p) => f * (0.95 + 0.07 * sin(PI * min(1, p * 1.3))),
            (p) => hump(p ** 0.7) * 0.8,
            [
              [1, 1],
              [2, 0.12],
              [3, 0.05],
            ],
          );
          breath(
            o,
            r,
            at,
            long,
            () => f * 2,
            (p) => hump(p) * 0.16,
            0.6,
            c,
          );
        }
      },
    ],
    // A slow glassy wobble
    jellyfish: [
      1,
      (o, r, c, turn) =>
        voice(
          o,
          r,
          0,
          0.98,
          (p, t) =>
            (turn ? 587 : 523) * (1 + 0.16 * p + 0.03 * sin(TAU * 5.5 * t)),
          (p) => puff(p, 0.2) * 0.8,
          [
            [1, 1],
            [2.76, 0.12],
          ],
        ),
    ],
    // A long way down
    whale: [
      1.3,
      (o, r, c, turn) =>
        voice(
          o,
          r,
          0,
          1.28,
          (p) => (turn ? 208 : 233) * (1 - 0.3 * sin(PI * p) + 0.25 * p * p),
          (p) => hump(p ** 0.8),
          [
            [1, 0.6],
            [2, 0.6],
            [3, 0.4],
            [4, 0.2],
            [5, 0.1],
          ],
        ),
    ],
    // A shell going over a pebble, quickly
    snail: [
      0.5,
      (o, r, c, turn) => {
        for (const [at, f] of [
          [0, 1250],
          [0.075, 1420],
          [0.19, turn ? 1680 : 1120],
        ])
          knock(o, r, at, [
            [f, 0.07, 0.6],
            [f * 2.31, 0.035, 0.25],
            [420, 0.03, 0.25],
          ]);
        breath(
          o,
          r,
          0.2,
          0.28,
          (p) => 1500 + 1800 * p,
          (p) => hump(p) * 0.2,
          0.7,
          c,
        );
      },
    ],
    // A purr, in and out
    cat: [
      1.25,
      (o, r, c, turn) => {
        for (const [at, long, rate] of [
          [0, 0.58, 25],
          [0.62, 0.62, turn ? 21 : 22.5],
        ])
          for (const [f, share] of [
            [190, 0.7],
            [430, 1],
            [900, 0.5],
          ])
            breath(
              o,
              r,
              at,
              long,
              () => f,
              (p, t) =>
                share *
                hump(p ** 0.8) *
                (0.08 + max(0, sin(TAU * rate * t)) ** 3),
              0.72,
              c,
            );
      },
    ],
    // A small, superior horn
    swan: [
      0.62,
      (o, r, c, turn) => {
        for (const [at, long, f] of [
          [0, 0.17, 466],
          [0.2, 0.4, turn ? 587 : 523],
        ])
          voice(
            o,
            r,
            at,
            long,
            (p, t) =>
              f * (1 - 0.05 * (1 - min(1, p * 6)) + 0.004 * sin(TAU * 6 * t)),
            (p) => puff(p, 0.15) * 0.6,
            [
              [1, 0.8],
              [2, 0.35],
              [3, 0.4],
              [4, 0.12],
              [5, 0.14],
            ],
          );
      },
    ],
    // Bubbles
    koi: [
      0.55,
      (o, r, c, turn) => {
        [
          [0, 620],
          [0.13, turn ? 990 : 830],
          [0.23, 740],
          [0.34, 1180],
        ].forEach(([at, f], i) => bubble(o, r, at, f, 0.12, 0.8 - i * 0.12));
      },
    ],
    // A hoof on a wooden floor
    stag: [
      0.45,
      (o, r, c, turn) => {
        for (const [at, loud] of [
          [0, 0.75],
          [turn ? 0.21 : 0.17, 1],
        ])
          knock(o, r, at, [
            [330, 0.12, loud],
            [762, 0.07, loud * 0.6],
            [1390, 0.04, loud * 0.35],
            [2600, 0.012, loud * 0.2],
          ]);
      },
    ],
    // Something round, being rolled
    beetle: [
      0.6,
      (o, r, c, turn) => {
        for (let i = 0, at = 0; i < 11; i++) {
          knock(o, r, at, [
            [1900 + 500 * c(), 0.025, 0.35 + 0.6 * hump((i + 1) / 12)],
            [760, 0.03, 0.4 * hump((i + 1) / 12)],
          ]);
          at += (turn ? 0.04 : 0.034) + i * 0.0025;
        }
      },
    ],
    // Suckers letting go, one by one
    octopus: [
      0.62,
      (o, r, c, turn) => {
        (turn ? [520, 430, 610, 470, 700] : [430, 560, 470, 640, 520]).forEach(
          (f, i) => {
            bubble(o, r, i * 0.105, f, 0.06, 0.9, 1.6);
            knock(o, r, i * 0.105 + 0.05, [[2100, 0.012, 0.18]]);
          },
        );
      },
    ],
    // A secret
    serpent: [
      0.85,
      (o, r, c, turn) => {
        breath(
          o,
          r,
          0,
          0.83,
          (p) => 4300 - 1500 * p + 500 * sin(p * 9),
          (p, t) =>
            puff(p, 0.25) * (0.75 + 0.25 * sin(TAU * (turn ? 9 : 7) * t)),
          0.45,
          c,
        );
      },
    ],
    // Sniff, sniff
    fox: [
      0.5,
      (o, r, c, turn) => {
        for (const at of turn ? [0, 0.15, 0.3] : [0, 0.2])
          breath(
            o,
            r,
            at,
            0.13,
            (p) => 1300 + 1500 * p,
            (p) => hump(p ** 1.5),
            0.6,
            c,
          );
      },
    ],
    // A far bell
    moon: [
      2.6,
      (o, r, c, turn) =>
        knock(
          o,
          r,
          0,
          (turn ? [1.122] : [1]).flatMap((k) => [
            [262 * k, 2.4, 0.5],
            [523.6 * k, 1.8, 0.7],
            [628 * k, 1.1, 0.35],
            [785 * k, 0.8, 0.2],
            [1052 * k, 0.9, 0.25],
            [1435 * k, 0.4, 0.1],
          ]),
        ),
    ],
    // Stone, with a room inside
    tower: [
      0.9,
      (o, r, c, turn) => {
        knock(o, r, 0, [
          [208, 0.55, 0.8],
          [417, 0.3, 0.55],
          [563, 0.22, 0.4],
          [1130, 0.05, 0.3],
        ]);
        knock(o, r, turn ? 0.34 : 0.27, [
          [208, 0.4, 0.35],
          [417, 0.25, 0.25],
          [563, 0.15, 0.2],
        ]);
      },
    ],
    tree: [
      0.8,
      (o, r, c, turn) => {
        const leaves = Array.from({ length: 40 }, () => c());
        breath(
          o,
          r,
          0,
          0.78,
          (p) => 2600 + 900 * sin(p * 7 + turn),
          (p) => hump(p ** 0.7) * (0.35 + leaves[floor(p * 39.9)]),
          0.25,
          c,
        );
      },
    ],
    // Glass and brass: lamps, windows, crowns, cups
    glass: [
      0.7,
      (o, r, c, turn) =>
        knock(o, r, 0, [
          [turn ? 1661 : 1480, 0.6, 0.6],
          [turn ? 4480 : 3990, 0.25, 0.2],
          [2230, 0.12, 0.12],
        ]),
    ],
    // A pat on paper: letters, maps, boats
    paper: [
      0.32,
      (o, r, c) => {
        breath(
          o,
          r,
          0,
          0.13,
          (p) => 1700 - 700 * p,
          (p) => puff(p, 0.06),
          0.2,
          c,
        );
        breath(
          o,
          r,
          0.12,
          0.18,
          () => 2900,
          (p) => hump(p) * 0.35 * (c() > 0.6),
          0.2,
          c,
        );
        knock(o, r, 0, [[240, 0.06, 0.4]]);
      },
    ],
    water: [
      0.5,
      (o, r, c, turn) => {
        bubble(o, r, 0, turn ? 480 : 540, 0.16, 0.8, 1.1);
        bubble(o, r, 0.15, turn ? 880 : 790, 0.1, 0.4);
        breath(
          o,
          r,
          0.02,
          0.4,
          (p) => 1300 - 500 * p,
          (p) => puff(p) * 0.14,
          0.4,
          c,
        );
      },
    ],
    // Anything else is made of wood.
    wood: [
      0.3,
      (o, r, c, turn) =>
        knock(o, r, 0, [
          [turn ? 560 : 510, 0.13, 0.8],
          [1240, 0.06, 0.35],
          [2300, 0.015, 0.2],
        ]),
    ],
    // One long breath out
    asleep: [
      1.5,
      (o, r, c, turn) => {
        breath(
          o,
          r,
          0,
          0.62,
          (p) => 420 + 260 * p,
          (p, t) => hump(p) * (0.5 + 0.5 * max(0, sin(TAU * 24 * t))),
          0.6,
          c,
        );
        breath(
          o,
          r,
          0.72,
          0.76,
          (p) => 900 - 380 * p,
          (p) => puff(p, 0.3) * 0.7,
          turn ? 0.55 : 0.45,
          c,
        );
      },
    ],
    // A falling star
    sky: [
      1.3,
      (o, r, c) => {
        for (let i = 0; i < 9; i++) {
          const f = 3136 * 2 ** (-[0, 2, 5, 7, 9, 12, 14, 17, 19][i] / 12);
          knock(o, r, i * 0.055 + i * i * 0.002, [
            [f, 0.5, 0.45 * (1 - i / 14)],
            [f * 2.76, 0.09, 0.06],
          ]);
        }
      },
    ],
    // A leaf of heavy paper going over, and lying down
    page: [
      0.78,
      (o, r, c, turn) => {
        const crease = Array.from({ length: 90 }, () => 0.45 + 0.55 * c() ** 2);
        breath(
          o,
          r,
          0,
          0.6,
          (p) => 900 + 2300 * p ** 1.3 - 900 * max(0, p - 0.7),
          (p) => hump(p ** (turn ? 1.2 : 1.05)) * crease[floor(p * 89.9)],
          0.12,
          c,
        );
        breath(
          o,
          r,
          0.5,
          0.16,
          (p) => 700 - 300 * p,
          (p) => puff(p, 0.08) * 0.55,
          0.3,
          c,
        );
        knock(o, r, 0.51, [
          [165, 0.09, 0.35],
          [330, 0.05, 0.18],
        ]);
      },
    ],
    // Card standing up: a slide for each layer, and a tap when it is there
    unfold: [
      0.95,
      (o, r, c) => {
        [0, 0.13, 0.27].forEach((at, i) => {
          breath(
            o,
            r,
            at,
            0.26,
            (p) => 800 + i * 350 + 1500 * p,
            (p) => hump(p ** 1.4) * 0.6,
            0.35,
            c,
          );
          knock(o, r, at + 0.24, [
            [390 + i * 95, 0.05, 0.3],
            [1180 + i * 210, 0.02, 0.16],
          ]);
        });
        breath(
          o,
          r,
          0.56,
          0.3,
          (p) => 2400 - 900 * p,
          (p) => hump(p) * 0.16,
          0.4,
          c,
        );
      },
    ],
    // The key, three clicks round
    wind: [
      0.62,
      (o, r) => {
        [0, 0.14, 0.29].forEach((at, i) => {
          knock(o, r, at, [
            [1800 + i * 90, 0.012, 0.5],
            [640, 0.03, 0.4],
            [3900, 0.006, 0.3],
          ]);
          knock(o, r, at + 0.022, [
            [2300, 0.01, 0.25],
            [480, 0.03, 0.25],
          ]);
        });
      },
    ],
  };
  // Other things in the pictures, by what they are called
  const KINDS = [
    [
      /lamp|lantern|light|window|crown|cup|bell|key|spoon|medal|glass|clock/,
      "glass",
    ],
    [
      /letter|map|boat|bunting|hat|book|ticket|post|card|paper|flag|sign/,
      "paper",
    ],
    [/pool|pond|sea|water|wave|rain|drop|puddle|river/, "water"],
    [/tree|leaf|leaves|bush|grass|reed|hedge|flower/, "tree"],
    [/tower|house|castle|wall|stone|rock/, "tower"],
    [/cloud|star|comet|night/, "sky"],
  ];
  const kindOf = (what) =>
    Object.hasOwn(POKES, what)
      ? what
      : KINDS.find(([words]) => words.test(what))?.[1] || "wood";

  // As loud as each other, as an ear would have it: rumbles count for less, and 0.4 of a second is one moment.
  function level(out, rate, target) {
    const n = floor(rate * 0.4),
      heard = new Float64Array(out.length),
      filters = [
        // The two filters broadcasters use, at any rate
        ((f, q, gain) => {
          const k = Math.tan((PI * f) / rate),
            v = 10 ** (gain / 20),
            w = v ** 0.4996667741545416,
            a = 1 + k / q + k * k;
          return [
            (v + (w * k) / q + k * k) / a,
            (2 * (k * k - v)) / a,
            (v - (w * k) / q + k * k) / a,
            (2 * (k * k - 1)) / a,
            (1 - k / q + k * k) / a,
          ];
        })(1681.974450955533, 0.7071752369554196, 3.999843853973347),
        ((f, q) => {
          const k = Math.tan((PI * f) / rate),
            a = 1 + k / q + k * k;
          return [1, -2, 1, (2 * (k * k - 1)) / a, (1 - k / q + k * k) / a];
        })(38.13547087602444, 0.5003270373238773),
      ];
    heard.set(out);
    for (const [b0, b1, b2, a1, a2] of filters) {
      let x1 = 0,
        x2 = 0,
        y1 = 0,
        y2 = 0;
      for (let i = 0; i < heard.length; i++) {
        const x = heard[i],
          y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
        [x2, x1, y2, y1] = [x1, x, y1, y];
        heard[i] = y;
      }
    }
    let sum = 0,
      most = 0,
      peak = 0;
    for (let i = 0; i < heard.length; i++) {
      sum += heard[i] ** 2 - (i >= n ? heard[i - n] ** 2 : 0);
      most = max(most, sum);
      peak = max(peak, abs(out[i]));
    }
    const by = min(target / sqrt(most / n), 0.42 / peak);
    for (let i = 0; i < out.length; i++) out[i] *= by;
    return out;
  }
  const QUIET = {
    page: 0.02,
    unfold: 0.017,
    wind: 0.011,
    asleep: 0.022,
    wood: 0.024,
    whale: 0.038,
    glass: 0.022,
  };
  function effect(rate, what, turn) {
    const [seconds, how] = POKES[what],
      out = new Float32Array(floor(rate * seconds));
    how(out, rate, dice(what + turn), turn);
    return level(edges(out, rate), rate, QUIET[what] || 0.03);
  }

  /* ---------- the box, and the room it is in ---------- */
  function furnish(audio) {
    const { sampleRate: rate, destination } = audio,
      gain = (value) => {
        const g = audio.createGain();
        g.gain.value = value;
        return g;
      },
      filter = (type, f, q, lift = 0) => {
        const b = audio.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        b.gain.value = lift;
        return b;
      };
    // Straight up to a half, then it leans over: nothing can pass 0.69, which is 3.2 dB below full.
    const ceiling = audio.createWaveShaper(),
      curve = new Float32Array(4097);
    for (let i = 0; i < curve.length; i++) {
      const x = i / 2048 - 1,
        a = abs(x);
      curve[i] =
        a < 0.5 ? x : Math.sign(x) * (0.5 + 0.19 * Math.tanh((a - 0.5) / 0.19));
    }
    ceiling.curve = curve;
    ceiling.connect(destination);

    // A small room with a rug in it: a few early walls, then a short dim tail
    const chance = dice("room"),
      long = floor(rate * 0.95),
      walls = audio.createBuffer(2, long, rate);
    for (let side = 0; side < 2; side++) {
      const d = walls.getChannelData(side);
      let dim = 0,
        sum = 0;
      for (let i = 0; i < long; i++) {
        const t = i / rate,
          dull = 0.5 * exp(-t * 3.5) + 0.06;
        dim += dull * (chance() * 2 - 1 - dim);
        d[i] = (dim / sqrt(dull)) * exp(-t * 8.5) * min(1, t / 0.012);
      }
      for (const [at, loud] of [
        [0.0071, 1.6],
        [0.0113, -1.2],
        [0.0172, 1],
        [0.0239, -0.7],
        [0.0331, 0.5],
      ])
        d[floor((at + side * 0.0013) * rate)] += loud * 2;
      for (const x of d) sum += x * x;
      for (let i = 0; i < long; i++)
        d[i] *= min(1, (long - i) / (rate * 0.05)) / sqrt(sum);
    }
    const room = audio.createConvolver(),
      wet = gain(0.34);
    room.normalize = false;
    room.buffer = walls;
    room
      .connect(filter("highpass", 180, 0.5))
      .connect(wet)
      .connect(ceiling);

    // The wooden case, which has a few notes of its own
    const music = filter("highpass", 95, 0.6),
      wood = [
        filter("peaking", 265, 2.2, 4),
        filter("peaking", 540, 2.6, 2.5),
        filter("peaking", 1180, 2, 2),
        filter("highshelf", 6500, 0, -5),
      ].reduce((from, to) => from.connect(to), music);
    wood.connect(ceiling);
    wood.connect(room);
    const page = gain(1),
      distant = gain(0.7);
    page.connect(ceiling);
    page.connect(distant).connect(room);
    return { audio, music, page, kept: new Map() };
  }
  // Sounds are made once, when they are first needed.
  function keep(house, name, make) {
    if (!house.kept.has(name)) {
      const { audio } = house,
        data = make(audio.sampleRate),
        buffer = audio.createBuffer(1, data.length, audio.sampleRate);
      buffer.copyToChannel(data, 0);
      house.kept.set(name, buffer);
    }
    return house.kept.get(name);
  }
  // Something that can be stopped all at once
  function group(house, into) {
    const { audio } = house,
      bus = audio.createGain(),
      sources = new Set();
    bus.connect(into);
    const play = (buffer, at, loud, speed = 1) => {
      const from = audio.createBufferSource(),
        g = audio.createGain();
      from.buffer = buffer;
      from.playbackRate.value = speed;
      g.gain.value = loud;
      from.connect(g).connect(bus);
      from.start(at);
      sources.add(from);
      from.onended = () => {
        sources.delete(from);
        g.disconnect();
      };
      return (when) => {
        // A damper, just before the tine is struck again
        g.gain.setValueAtTime(loud, when - 0.014);
        g.gain.linearRampToValueAtTime(0, when - 0.002);
        from.stop(when);
      };
    };
    const stop = (soft = 0.06) => {
      const now = audio.currentTime;
      bus.gain.setTargetAtTime(0, now, soft);
      for (const s of sources) s.stop(now + soft * 8);
      setTimeout(() => bus.disconnect(), soft * 8000 + 200);
    };
    return { play, stop };
  }
  const LEVEL = 0.2;
  function strike(house, to, note, begin, ringing) {
    const at = begin + note.at,
      buffer = keep(house, note.midi, (rate) => tine(rate, note.midi));
    ringing.get(note.midi)?.(at);
    ringing.set(note.midi, to.play(buffer, at, note.loud * LEVEL));
  }

  /* ---------- playing ---------- */
  let house = null,
    touched = false,
    muted = false,
    music = null,
    noises = null,
    idle = 0,
    turns = 0;
  async function wake() {
    if (!house) {
      const Audio = root.AudioContext || root.webkitAudioContext;
      if (!Audio) throw new Error("This browser has no sound");
      house = furnish(new Audio());
    }
    clearTimeout(idle);
    if (house.audio.state !== "running") await house.audio.resume();
    rest();
    return house;
  }
  // The machinery is let go when nothing has been heard for a while.
  function rest(wait = 9000) {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (music) return rest();
      house?.audio.suspend().catch(() => {});
    }, wait);
  }
  async function perform(struck, end, tail, lead, done, before) {
    music?.stop();
    const mine = { stop };
    let timer = 0,
      to = null;
    function stop() {
      if (music !== mine) return;
      music = null;
      clearInterval(timer);
      to?.stop();
      done?.();
    }
    music = mine;
    try {
      await wake();
    } catch (error) {
      if (music === mine) music = null;
      throw error;
    }
    if (music !== mine) return null;
    const { audio } = house,
      begin = audio.currentTime + lead,
      ringing = new Map();
    to = group(house, house.music);
    before?.(to, audio.currentTime + 0.05);
    let next = 0;
    const roll = () => {
      while (
        next < struck.length &&
        begin + struck[next].at < audio.currentTime + 1.6
      )
        strike(house, to, struck[next++], begin, ringing);
      if (audio.currentTime > begin + end + tail) stop();
    };
    roll();
    timer = setInterval(roll, 300);
    return Object.assign(mine, { end, now: () => audio.currentTime - begin });
  }
  async function lullaby(cast, done) {
    const struck = score(cast);
    return perform(struck, struck.at(-1).at, 2.6, 0.95, done, (to, at) =>
      to.play(
        keep(house, "wind0", (rate) => effect(rate, "wind", 0)),
        at,
        1,
      ),
    );
  }
  async function tune(first, second, done) {
    const { notes, struck, end } = tuneScore(first, second);
    const player = await perform(struck, end, 1.2, 0.09, done);
    return player && Object.assign(player, { notes });
  }
  async function noise(what, wait = 0) {
    if (!touched || muted || root.document?.hidden) return;
    const mine = (noises ??= {});
    try {
      await wake();
    } catch {
      return; // A quiet book is still a book.
    }
    if (noises !== mine) return;
    mine.to ??= group(house, house.page);
    const turn = turns++ % 2,
      now = house.audio.currentTime;
    // Poked again, it starts again.
    mine.last?.get(what)?.(now + 0.02);
    (mine.last ??= new Map()).delete(what);
    const buffer = keep(house, what + turn, (rate) => effect(rate, what, turn)),
      at = max(now, house.audio.currentTime) + 0.022 + wait;
    if (wait) mine.to.play(buffer, at, 1);
    else mine.last.set(what, mine.to.play(buffer, at, 1));
  }
  function starNote({ i = 0, name = "" }) {
    const sung = letters(name || "star").filter((n) => n.midi !== null);
    return (sung[i % sung.length]?.midi ?? 72) + 12;
  }
  async function poke(what, about = {}) {
    if (what !== "star") return noise(kindOf(String(what)));
    if (!touched || muted) return;
    const midi = starNote(about),
      mine = (noises ??= {});
    try {
      await wake();
    } catch {
      return;
    }
    if (noises !== mine) return;
    mine.stars ??= group(house, house.music);
    mine.stars.play(
      keep(house, midi, (rate) => tine(rate, midi)),
      house.audio.currentTime + 0.01,
      0.055,
    );
  }
  function hush() {
    music?.stop();
    noises?.to?.stop(0.03);
    noises?.stars?.stop(0.03);
    noises = null;
    if (house) rest(900);
  }
  function mute(yes) {
    if (yes) {
      noises?.to?.stop(0.03);
      noises?.stars?.stop(0.03);
      noises = null;
    }
    muted = Boolean(yes);
  }

  async function render(seconds, plan, rate = 44100) {
    const place = furnish(
        new (root.OfflineAudioContext || root.webkitOfflineAudioContext)(
          2,
          floor(seconds * rate),
          rate,
        ),
      ),
      to = group(place, place.music),
      page = group(place, place.page),
      say = (what) =>
        page.play(
          keep(place, what, (r) => effect(r, what, plan.turn || 0)),
          0.05,
          1,
        );
    const box = (struck) => {
      const ringing = new Map();
      for (const n of struck) strike(place, to, n, 0.05, ringing);
    };
    if (plan.cast) box(score(plan.cast));
    else if (plan.first) box(tuneScore(plan.first, plan.second).struck);
    else if (plan.midi) box([{ at: 0, midi: plan.midi, loud: 0.5 }]);
    else if (plan.poke === "star")
      to.play(
        keep(place, "star", (r) => tine(r, starNote(plan))),
        0.05,
        0.055,
      );
    else say(plan.page ? "page" : plan.unfold ? "unfold" : kindOf(plan.poke));
    return place.audio.startRendering();
  }

  if (root.document) {
    const touch = (event) => {
      if (!event.isTrusted) return;
      touched = true;
      // Phones only let sound begin during a touch, and the pages turn a moment after it.
      if (
        !muted &&
        event.type !== "keydown" &&
        event.target.closest?.(
          "#bedtime, #tale-book, #tale-on, #tale-back, #tale-again",
        )
      )
        wake().catch(() => {});
    };
    for (const type of ["pointerup", "click", "keydown"])
      addEventListener(type, touch, true);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hush();
    });
    addEventListener("pagehide", hush);
  }
  root.Sound = {
    lullaby,
    tune,
    letters,
    length: (first, second) => tuneScore(first, second).end,
    score,
    poke,
    page: () => noise("page"),
    unfold: (wait = 0) => noise("unfold", wait),
    hush,
    mute,
    render,
  };
})(globalThis);
