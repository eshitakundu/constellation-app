/* The hill, the deck, and the reading of a card. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { creatureFor, paint, list, spark } = Creatures;
  const clean = (name) => name.slice(0, 60).trim();
  const ratio = () => Math.min(devicePixelRatio || 1, 2);
  const TAU = Math.PI * 2;

  /* ---------- the painted sky ---------- */
  const sky = $("sky"),
    stage = $("stage"),
    input = $("star-input"),
    hero = document.querySelector(".hero");
  const stars = Array.from({ length: 420 }, () => ({
    x: Math.random(),
    y: Math.random() ** 1.35 * 0.85,
    r: 0.35 + Math.random() ** 9 * 2.1,
    phase: Math.random() * TAU,
    speed: 900 + Math.random() * 2600,
    warm: Math.random() < 0.18,
  }));
  let words = null,
    backdrop = null,
    w = 0,
    h = 0,
    box = { x: 0, y: 0, w: 0, h: 0 },
    falling = null,
    bursts = [],
    planted = [],
    shown = { name: "", at: 0 },
    before = null,
    heroVisible = true,
    frame = null;

  function size(canvas) {
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight,
      k = ratio();
    if (
      canvas.width !== Math.round(cw * k) ||
      canvas.height !== Math.round(ch * k)
    ) {
      canvas.width = Math.round(cw * k);
      canvas.height = Math.round(ch * k);
    }
    const c = canvas.getContext("2d");
    c.setTransform(k, 0, 0, k, 0, 0);
    return [c, cw, ch];
  }
  // The slow parts are painted once: colour, brushed clouds, and dust.
  function paintBackdrop(cw, ch, horizon = true) {
    const canvas = Object.assign(document.createElement("canvas"), {
        width: cw,
        height: ch,
      }),
      c = canvas.getContext("2d");
    const g = c.createLinearGradient(0, 0, 0, ch);
    for (const [at, color] of horizon
      ? [
          [0, "#060b1f"],
          [0.3, "#0d2050"],
          [0.55, "#25508a"],
          [0.7, "#7f7fa8"],
          [0.8, "#e29a86"],
          [0.9, "#ffcf9a"],
        ]
      : [
          [0, "#060b1f"],
          [0.6, "#0e2356"],
          [1, "#1f4580"],
        ])
      g.addColorStop(at, color);
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    let seed = 4;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.globalCompositeOperation = "screen";
    for (let i = 0; i < 46; i++) {
      const t = random(),
        x = cw * (t * 1.2 - 0.1),
        y = ch * (0.52 - t * 0.42 + (random() - 0.5) * 0.24),
        r = Math.max(cw, ch) * (0.05 + random() * 0.13);
      const cloud = c.createRadialGradient(x, y, 0, x, y, r);
      cloud.addColorStop(
        0,
        ["#2a6fae30", "#3f8fb428", "#e07a6a1c", "#5a62c02c"][i % 4],
      );
      cloud.addColorStop(1, "#00000000");
      c.fillStyle = cloud;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#fff";
    for (let i = 0; i < 2200; i++) {
      const t = random(),
        x = cw * (t * 1.1 - 0.05),
        y =
          ch * (0.52 - t * 0.42 + (random() + random() + random() - 1.5) * 0.2);
      c.globalAlpha = random() * 0.4;
      c.fillRect(x, y, 1, 1);
    }
    return canvas;
  }
  function twinkle(c, cw, ch, time, limit = 1, quiet = null) {
    for (const s of stars) {
      const light =
          0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase + time / s.speed)),
        x = s.x * cw,
        y = s.y * ch * limit;
      c.globalAlpha = light * Math.min(1, (0.9 - s.y) * 3);
      if (
        quiet &&
        x > quiet.left - 12 &&
        x < quiet.right + 12 &&
        y > quiet.top - 12 &&
        y < quiet.bottom + 12
      )
        c.globalAlpha *= s.r > 1 ? 0 : 0.35;
      c.fillStyle = s.warm ? "#ffdca8" : "#f3f6ff";
      if (s.r > 1.7) c.fill(new Path2D(spark(x, y, s.r * (2.2 + light * 1.6))));
      else {
        c.beginPath();
        c.arc(x, y, s.r, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  // The name being typed, as stars over its creature
  function drawName(c, name, age, fade) {
    if (!name || !box.w) return;
    const cx = box.x + box.w / 2,
      cy = box.y + box.h / 2,
      side = Math.min(box.w, box.h),
      creature = creatureFor(name);
    paint(
      c,
      creature.id,
      cx,
      cy,
      side * 0.98,
      {
        line: "#ffdf9f",
        gold: "#ffd27a",
        fill: "#0d205000",
        dark: "#0d205000",
      },
      0.3 * fade * Math.min(1, age / 700),
    );
    const data = generateConstellation(name),
      points = Poster.fitStars(
        data.stars,
        cx,
        cy,
        side * 0.82,
        side * 0.78,
        side * 0.075,
      );
    c.strokeStyle = "#fff";
    c.lineWidth = 1.6;
    c.globalAlpha = 0.85 * fade;
    c.beginPath();
    for (const [i, j] of data.edges) {
      c.moveTo(...points[i]);
      c.lineTo(...points[j]);
    }
    c.stroke();
    c.globalAlpha = fade;
    data.stars.forEach((star, i) => {
      const newest =
        i === data.stars.length - 1 ? Math.max(0, 1 - age / 500) : 0;
      c.fillStyle = "#fff";
      c.shadowColor = "#bfe0ff";
      c.shadowBlur = 16;
      c.fill(
        new Path2D(
          spark(...points[i], side * (0.022 + star.size) + newest * 26),
        ),
      );
    });
    c.shadowBlur = 0;
    c.globalAlpha = 1;
  }

  function draw(time) {
    frame = null;
    const [c, cw, ch] = size(sky);
    if (!backdrop || cw !== w || ch !== h) {
      [w, h] = [cw, ch];
      backdrop = paintBackdrop(cw, ch);
      const a = stage.getBoundingClientRect(),
        b = sky.getBoundingClientRect();
      const q = document.querySelector(".hero-copy").getBoundingClientRect();
      words = {
        left: q.left - b.left,
        right: q.right - b.left,
        top: q.top - b.top,
        bottom: q.bottom - b.top,
      };
      box = { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    }
    const still = reduced.matches,
      t = still ? 0 : time;
    c.drawImage(backdrop, 0, 0);
    twinkle(c, cw, ch, t, 1, words);
    c.fillStyle = "#ffe9bd";
    for (const p of planted)
      c.fill(
        new Path2D(
          spark(p.x * cw, p.y * ch, 7 + Math.sin(t / 700 + p.x * 40) * 2),
        ),
      );
    const age = still ? 1e4 : time - shown.at;
    if (before && age < 260) drawName(c, before, 1e4, 1 - age / 260);
    drawName(c, shown.name, age, Math.min(1, age / 260));
    if (falling) {
      const p = (time - falling.at) / 1500;
      if (p > 1) falling = null;
      else {
        falling.px = falling.x + p * cw * 0.34;
        falling.py = falling.y + p * ch * 0.24;
        const tail = c.createLinearGradient(
          falling.px,
          falling.py,
          falling.px - 130,
          falling.py - 70,
        );
        tail.addColorStop(0, `rgba(255,244,214,${1 - p})`);
        tail.addColorStop(1, "rgba(255,244,214,0)");
        c.strokeStyle = tail;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(falling.px, falling.py);
        c.lineTo(falling.px - 130, falling.py - 70);
        c.stroke();
      }
    }
    bursts = bursts.filter((b) => time - b.at < 900);
    for (const b of bursts) {
      const p = (time - b.at) / 900;
      c.globalAlpha = 1 - p;
      c.fillStyle = "#ffe0a0";
      for (let i = 0; i < 10; i++)
        c.fill(
          new Path2D(
            spark(
              b.x + Math.cos((i / 10) * TAU) * p * 60,
              b.y + Math.sin((i / 10) * TAU) * p * 60 + p * p * 30,
              5 * (1 - p) + 1,
            ),
          ),
        );
      c.globalAlpha = 1;
    }
    if (!still && heroVisible && !document.hidden && !reading.open)
      frame = requestAnimationFrame(draw);
  }
  const wake = () => {
    if (frame === null && heroVisible) frame = requestAnimationFrame(draw);
  };

  function showName(name) {
    if (name === shown.name) return;
    before = shown.name;
    shown = { name, at: performance.now() };
    $("stage-name").textContent =
      input.value.trim() || !name
        ? ""
        : `This one is ${name}, the ${creatureFor(name).name}`;
    wake();
  }
  const guests = ["Luna", "Theo", "Wren", "Amara", "Josephine", "Kit"];
  let guest = 0;
  showName(guests[0]);
  setInterval(() => {
    if (
      !input.value.trim() &&
      !reduced.matches &&
      !document.hidden &&
      !reading.open
    )
      showName(guests[++guest % guests.length]);
  }, 5200);
  input.addEventListener("input", () => {
    $("entry-status").textContent = "";
    showName(clean(input.value) || guests[guest % guests.length]);
  });

  /* ---------- small surprises ---------- */
  let hush = 0;
  function whisper(text) {
    $("whisper").textContent = text;
    $("whisper").classList.add("on");
    clearTimeout(hush);
    hush = setTimeout(() => $("whisper").classList.remove("on"), 5200);
  }
  (function fall() {
    setTimeout(
      () => {
        if (heroVisible && !document.hidden && !reduced.matches) {
          falling = {
            x: w * (0.05 + Math.random() * 0.5),
            y: h * Math.random() * 0.22,
            at: performance.now(),
          };
          wake();
        }
        fall();
      },
      6000 + Math.random() * 7000,
    );
  })();
  const planting = [
    "You planted a star. It will need watering.",
    "Another one. The astronomers are going to be furious.",
    "That one looks good there.",
    "The fox saw you do that.",
    "Careful, they multiply.",
  ];
  sky.addEventListener("pointerdown", (event) => {
    const b = sky.getBoundingClientRect(),
      x = event.clientX - b.left,
      y = event.clientY - b.top;
    if (y > h * 0.72) return;
    bursts.push({ x, y, at: performance.now() });
    if (
      falling?.px &&
      Math.hypot(falling.px - 40 - x, falling.py - 20 - y) < 100
    ) {
      falling = null;
      whisper("You caught it. Make a wish, quickly, and tell no one.");
    } else {
      if (planted.length === 40) planted.shift();
      planted.push({ x: x / w, y: y / h });
      whisper(planting[(planted.length - 1) % planting.length]);
    }
    wake();
  });

  // Tonight's Moon, from the average length of a lunar month
  const age =
    (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588) /
    29.530588;
  const lit = (1 - Math.cos(age * TAU)) / 2;
  {
    const bulge = 80 * Math.cos(age * TAU),
      waxing = age < 0.5;
    // The dark part: one half of the disc, plus or minus an ellipse
    $("moon-shade").setAttribute(
      "d",
      waxing
        ? `M100 20A80 80 0 0 0 100 180A${Math.abs(bulge)} 80 0 0 ${bulge > 0 ? 0 : 1} 100 20Z`
        : `M100 20A80 80 0 0 1 100 180A${Math.abs(bulge)} 80 0 0 ${bulge > 0 ? 1 : 0} 100 20Z`,
    );
  }
  const moods = [
    "She says hello.",
    "She would like you to go to bed.",
    "She has seen worse.",
    "She liked your hair the other way, but this is nice too.",
    "She is not made of cheese and is tired of the question.",
  ];
  let mood = 0;
  $("moon").addEventListener("click", () => {
    $("moon").classList.add("awake");
    setTimeout(() => $("moon").classList.remove("awake"), 1600);
    whisper(
      `The Moon is about ${Math.round(lit * 100)}% lit tonight. ${moods[mood++ % moods.length]}`,
    );
  });
  const purrs = [
    "The fox pretends not to have enjoyed that.",
    "The fox has counted 312 stars and lost track twice.",
    "The fox would like to know if you have any cheese.",
  ];
  let purr = 0;
  document
    .querySelector(".fox")
    .addEventListener("click", () => whisper(purrs[purr++ % purrs.length]));
  document
    .querySelector(".snail")
    .addEventListener("click", () =>
      whisper(
        "Please do not rush the snail. It has been crossing this hill since 602.",
      ),
    );
  hero.addEventListener("pointermove", (event) => {
    if (reduced.matches || event.pointerType === "touch") return;
    const x = event.clientX / innerWidth - 0.5;
    for (const layer of document.querySelectorAll("[data-depth]"))
      layer.style.transform = `translateX(${-x * layer.dataset.depth}px)`;
  });

  /* ---------- the deck ---------- */
  const fonts = Promise.all(
    ["400 40px 'Elsie Swash'", "600 20px Cormorant", "500 20px Cormorant"].map(
      (f) => document.fonts.load(f, "aKé"),
    ),
  ).catch(() => {});
  function face(canvas, width, options) {
    const k = ratio();
    canvas.width = Math.round(width * k);
    canvas.height = Math.round((width / Card.RATIO) * k);
    const c = canvas.getContext("2d");
    c.scale(k, k);
    if (options) Card.draw(c, width, options);
    else Card.back(c, width);
  }
  for (const creature of list) {
    const item = document.createElement("li"),
      button = document.createElement("button"),
      canvas = document.createElement("canvas"),
      text = document.createElement("span");
    button.type = "button";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", `The ${creature.name}`);
    canvas.setAttribute("aria-hidden", "true");
    text.className = "myth";
    text.style.background = creature.field;
    text.textContent = creature.myth;
    text.setAttribute("aria-hidden", "true");
    button.append(canvas, text);
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute(
        "aria-label",
        open
          ? `The ${creature.name}. ${creature.myth}`
          : `The ${creature.name}`,
      );
    });
    item.append(button);
    $("deck").append(item);
  }
  // Draw each card only when it is about to be seen.
  const deckWatch = new IntersectionObserver(
    (entries) =>
      entries.forEach(async (e) => {
        if (!e.isIntersecting) return;
        deckWatch.unobserve(e.target);
        await fonts;
        const i = [...$("deck").children].indexOf(e.target);
        face(e.target.querySelector("canvas"), 300, { creature: list[i] });
      }),
    { rootMargin: "300px" },
  );
  [...$("deck").children].forEach((li) => deckWatch.observe(li));

  /* ---------- the reading ---------- */
  const reading = $("reading"),
    cards = [...document.querySelectorAll(".card")];
  let first = "",
    second = "",
    match = null,
    invitation = "",
    token = 0,
    recording = false;

  const CARD = 420;
  function paintFront(i, progress = 1, note = -1) {
    const name = i ? second : first;
    if (name)
      face(cards[i].querySelector(".front"), CARD, { name, progress, note });
  }
  function paintReadingSky() {
    const [c, cw, ch] = size($("reading-sky"));
    c.drawImage(paintBackdrop(cw, ch, false), 0, 0);
    twinkle(
      c,
      cw,
      ch,
      0,
      1.15,
      document.querySelector(".telling").getBoundingClientRect(),
    );
  }
  function tell() {
    const a = creatureFor(first),
      b = second ? creatureFor(second) : null;
    $("match-score").hidden = !match;
    $("omens").hidden = Boolean(match);
    if (match) {
      $("match-score").textContent = `${match.score}%`;
      $("reading-title").textContent =
        a.id === b.id
          ? `Two of the ${a.name}`
          : `The ${a.name} and the ${b.name}`;
      $("myth").textContent =
        `${match.quote} (Scored by spelling, so argue with the alphabet.)`;
    } else {
      $("reading-title").textContent = `${first}, the ${a.name}`;
      $("myth").textContent = a.myth;
      $("omens").replaceChildren(
        ...[
          ["Rises", a.rises],
          ["Lucky for", a.luck],
          ["Afraid of", a.fears],
        ].flatMap(([term, text]) => {
          const dt = document.createElement("dt"),
            dd = document.createElement("dd");
          dt.textContent = term;
          dd.textContent = text;
          return [dt, dd];
        }),
      );
    }
    $("pair-label").textContent = second
      ? "Try someone else"
      : "Who else is under this sky?";
    $("tune").textContent = second ? "Play the duet" : "Play the tune";
  }
  async function show(one, two = "") {
    one = clean(one);
    two = clean(two);
    if (!one) return;
    [first, second] = [one, two];
    match = second ? getCompatibility(first, second) : null;
    const mine = ++token;
    cards[1].hidden = !second;
    $("cards").classList.toggle("pair", Boolean(second));
    const poster = new URLSearchParams({ text: first });
    if (second) poster.set("with", second);
    $("make-poster").href = `star-map.html#${poster}`;
    $("status").textContent = "";
    $("share-fallback").hidden = true;
    $("partner-input").value = "";
    tell();
    [first, second].forEach((name, i) => {
      const creature = creatureFor(name);
      if (creature)
        cards[i]
          .querySelector(".front")
          .setAttribute(
            "aria-label",
            `Card ${creature.numeral}, the ${creature.name}, with the ${generateConstellation(name).stars.length} stars of ${name}`,
          );
      cards[i].classList.remove("face-up");
    });
    document.body.classList.add("result-open");
    if (!reading.open) reading.showModal();
    reading.scrollTop = 0;
    $("back").focus({ preventScroll: true });
    paintReadingSky();
    await fonts;
    if (mine !== token) return;
    cards.forEach((card, i) => {
      face(card.querySelector(".reverse"), CARD);
      paintFront(i, reduced.matches ? 1 : 0);
    });
    reading.classList.remove("told");
    void reading.offsetWidth;
    setTimeout(
      () =>
        mine === token &&
        cards.forEach((card) => card.classList.add("face-up")),
      reduced.matches ? 0 : 450,
    );
    reading.classList.add("told");
    if (reduced.matches) return;
    const start = performance.now() + 1100;
    const step = (now) => {
      if (mine !== token || !reading.open || recording) return;
      const p = Math.max(0, (now - start) / 1900);
      if (p > 0) cards.forEach((_, i) => paintFront(i, p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  for (const card of cards) {
    card.addEventListener("pointermove", (event) => {
      if (reduced.matches || event.pointerType === "touch") return;
      const b = card.getBoundingClientRect(),
        x = (event.clientX - b.left) / b.width - 0.5,
        y = (event.clientY - b.top) / b.height - 0.5;
      card.style.setProperty("--rx", `${-y * 14}deg`);
      card.style.setProperty("--ry", `${x * 18}deg`);
      card.style.setProperty("--shine", `${50 + x * 90}%`);
    });
    card.addEventListener("pointerleave", () =>
      ["--rx", "--ry", "--shine"].forEach((v) => card.style.removeProperty(v)),
    );
  }
  reading.addEventListener("close", () => {
    token++;
    stopTune();
    document.body.classList.remove("result-open");
    history.replaceState(null, "", location.pathname);
    invitation = "";
    greet();
    wake();
    input.focus({ preventScroll: true });
  });
  reading.addEventListener(
    "cancel",
    (event) => recording && event.preventDefault(),
  );
  $("back").addEventListener("click", () => reading.close());
  $("constellation-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = clean(input.value);
    if (!name) {
      $("entry-status").textContent = "The fox needs a name first. Any name.";
      input.focus();
      return;
    }
    $("entry-status").textContent = "";
    if (invitation) show(invitation, name);
    else show(name);
  });
  $("pair-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = clean($("partner-input").value);
    if (name) show(first, name);
    else {
      $("status").textContent = "Enter their name to compare.";
      $("partner-input").focus();
    }
  });

  /* ---------- a tune for each name ---------- */
  let audio = null,
    playing = 0;
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  function stopTune() {
    playing++;
    audio?.close();
    audio = null;
  }
  $("tune").addEventListener("click", async () => {
    stopTune();
    const mine = playing;
    try {
      audio = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      await audio.resume();
    } catch {
      $("status").textContent = "This browser would not play a sound.";
      return;
    }
    const out = audio.createGain(),
      echo = audio.createDelay(1),
      wet = audio.createGain();
    out.gain.value = 0.22;
    echo.delayTime.value = 0.33;
    wet.gain.value = 0.32;
    out.connect(audio.destination);
    out.connect(echo).connect(wet).connect(echo);
    wet.connect(audio.destination);
    const begin = audio.currentTime + 0.08,
      beat = 0.24,
      notes = [];
    [first, second].filter(Boolean).forEach((name, voice) =>
      Array.from(name.toLowerCase())
        .slice(0, 24)
        .forEach((letter, i) => {
          const at = begin + i * beat + voice * beat * 0.5;
          notes.push({ voice, i, at });
          if (!letter.trim()) return;
          const pitch =
            440 *
            2 **
              ((scale[(letter.codePointAt(0) * 7 + i * 3) % scale.length] -
                (voice ? 12 : 0)) /
                12);
          // A music box: a bright note with a quieter one far above it
          for (const [times, loud] of [
            [1, 1],
            [4.02, 0.18],
          ]) {
            const o = audio.createOscillator(),
              g = audio.createGain();
            o.type = "sine";
            o.frequency.value = pitch * times;
            g.gain.setValueAtTime(0, at);
            g.gain.linearRampToValueAtTime(loud, at + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, at + 1.3 / times ** 0.5);
            o.connect(g).connect(out);
            o.start(at);
            o.stop(at + 1.4);
          }
        }),
    );
    const end = Math.max(...notes.map((n) => n.at)) + beat;
    let last = "";
    const follow = () => {
      if (mine !== playing || !audio) return;
      const now = audio.currentTime,
        current = [0, 1].map(
          (v) =>
            notes.filter((n) => n.voice === v && n.at <= now).at(-1)?.i ?? -1,
        );
      if (String(current) !== last && !recording) {
        last = String(current);
        current.forEach((i, v) => paintFront(v, 1, now < end ? i : -1));
      }
      if (now < end) requestAnimationFrame(follow);
      else [0, 1].forEach((v) => paintFront(v));
    };
    follow();
  });

  /* ---------- keeping and sharing ---------- */
  function poster(c, pw, ph, time = Infinity) {
    c.drawImage((backs[`${pw}x${ph}`] ??= paintBackdrop(pw, ph, false)), 0, 0);
    twinkle(c, pw, ph, Number.isFinite(time) ? time : 0, 1.15);
    const pair = Boolean(second),
      foot = match ? 260 : 130,
      room = ph - foot - 90;
    const cw = pair
        ? Math.min(pw * 0.44, room * Card.RATIO)
        : Math.min(pw * 0.8, room * Card.RATIO),
      ch = cw / Card.RATIO;
    const y = (ph - foot - ch) / 2 + 20,
      ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
    (pair ? [first, second] : [first]).forEach((name, i) => {
      const x = pair
          ? pw / 2 + (i ? pw * 0.012 : -pw * 0.012 - cw)
          : (pw - cw) / 2,
        turn = ease((time - 500 - i * 250) / 900),
        squash = Math.abs(1 - turn * 2);
      c.save();
      c.translate(x + cw / 2, y);
      c.scale(Math.max(0.02, squash), 1);
      c.translate(-cw / 2, 0);
      if (turn < 0.5) Card.back(c, cw);
      else Card.draw(c, cw, { name, progress: (time - 1500) / 1900 });
      c.restore();
    });
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    if (match) {
      c.globalAlpha = ease((time - 3500) / 700);
      c.fillStyle = "#ffd27a";
      c.font = `120px ${Card.display}`;
      c.fillText(`${match.score}%`, pw / 2, y + ch + 140);
      c.fillStyle = "#fff";
      Card.fit(c, match.quote, pw - 120, 42, 500, Card.body);
      c.fillText(match.quote, pw / 2, y + ch + 205);
      c.globalAlpha = 1;
    }
    c.fillStyle = "#d5def5";
    c.font = `600 28px ${Card.body}`;
    c.fillText("constellation.eshita.dev", pw / 2, ph - 38);
  }
  const backs = {};
  function save(blob, extension) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `constellation-card.${extension}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  $("download").addEventListener("click", async () => {
    await fonts;
    const canvas = Object.assign(document.createElement("canvas"), {
      width: 1080,
      height: 1350,
    });
    poster(canvas.getContext("2d"), 1080, 1350);
    canvas.toBlob((blob) => {
      if (blob) save(blob, "png");
      $("status").textContent = blob
        ? "Saved to your downloads."
        : "Could not make the picture. Try again.";
    }, "image/png");
  });
  // H.264 MP4 first: it is what phones and social apps accept.
  const videoType =
    globalThis.MediaRecorder && HTMLCanvasElement.prototype.captureStream
      ? [
          "video/mp4;codecs=avc1.640028",
          "video/mp4;codecs=avc1.42E028",
          "video/mp4",
          "video/webm",
        ].find((t) => MediaRecorder.isTypeSupported(t))
      : null;
  $("video").hidden = !videoType;
  $("video").addEventListener("click", async () => {
    const controls = reading.querySelectorAll("button, input");
    controls.forEach((b) => (b.disabled = true));
    recording = true;
    $("status").textContent = "Filming your card. This takes 7 seconds.";
    try {
      await fonts;
      const canvas = Object.assign(document.createElement("canvas"), {
          width: 1080,
          height: 1920,
        }),
        c = canvas.getContext("2d");
      poster(c, 1080, 1920, 0);
      const stream = canvas.captureStream(30),
        chunks = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: videoType,
        videoBitsPerSecond: 8000000,
      });
      recorder.ondataavailable = (event) => chunks.push(event.data);
      const finished = new Promise((done, fail) => {
        recorder.onstop = done;
        recorder.onerror = fail;
      });
      recorder.start();
      const start = performance.now();
      await new Promise((done) => {
        const step = () => {
          const t = performance.now() - start;
          poster(c, 1080, 1920, t);
          if (t > 7000) done();
          else requestAnimationFrame(step);
        };
        step();
      });
      recorder.stop();
      await finished;
      stream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(chunks, { type: videoType });
      if (!blob.size) throw new Error("empty recording");
      save(blob, videoType.slice(6).split(";")[0]);
      $("status").textContent = "Saved to your downloads.";
    } catch {
      $("status").textContent =
        "This browser could not film the card. Save the picture instead.";
    }
    recording = false;
    controls.forEach((b) => (b.disabled = false));
    [0, 1].forEach((i) => paintFront(i));
  });
  async function share(invite) {
    const url = new URL(location.href);
    url.search = "";
    url.hash = new URLSearchParams(
      invite
        ? { invite: first }
        : second
          ? { text: first, with: second }
          : { text: first },
    ).toString();
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({
          title: "Your Constellation",
          text: invite
            ? "Add your name and see what we are."
            : match
              ? `We got ${match.score}%. ${match.quote}`
              : `I am the ${creatureFor(first).name}. What are you?`,
          url: url.href,
        });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url.href);
      $("status").textContent = invite
        ? "Invitation copied. Send it to someone with a name."
        : "Link copied. It contains the names on the cards.";
    } catch {
      $("share-fallback").hidden = false;
      $("share-url").value = url.href;
      $("share-url").focus();
      $("share-url").select();
      $("status").textContent =
        "Copy the selected link. It contains the names on the cards.";
    }
  }
  $("share").addEventListener("click", () => share(false));
  $("invite").addEventListener("click", () => share(true));

  const intro = $("intro-copy").textContent;
  function greet() {
    $("intro-copy").textContent = invitation
      ? `${invitation} has drawn a card and would like to see yours next to it.`
      : intro;
  }
  function readLink() {
    const params = new URLSearchParams(location.hash.slice(1));
    invitation = clean(params.get("invite") || "");
    greet();
    const text = clean(params.get("text") || "");
    if (text) show(text, params.get("with") || "");
    else if (reading.open) reading.close();
  }
  addEventListener("hashchange", readLink);
  addEventListener("resize", () => {
    backdrop = null;
    wake();
    if (reading.open) paintReadingSky();
  });
  document.addEventListener("visibilitychange", wake);
  reduced.addEventListener("change", wake);
  new IntersectionObserver(([e]) => {
    heroVisible = e.isIntersecting;
    wake();
  }).observe(hero);

  /* ---------- the real sky, loaded when it comes near ---------- */
  const dial = $("dial"),
    slider = $("dial-time");
  const script = (src) =>
    new Promise((done, fail) =>
      document.head.append(
        Object.assign(document.createElement("script"), {
          src,
          onload: done,
          onerror: fail,
        }),
      ),
    );
  const dialWatch = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      dialWatch.disconnect();
      try {
        await script("vendor/astronomy.min.js");
        await script("sky.js");
        const [data, cities] = await Promise.all(
          ["data/sky.json", "data/cities.json"].map(async (u) => {
            const r = await fetch(u);
            if (!r.ok) throw new Error(u);
            return r.json();
          }),
        );
        // The browser's time zone is enough to guess a nearby big city. No location prompt.
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
          at = cities.zones.indexOf(zone);
        const alias = { "Asia/Calcutta": "Kolkata, India" }[zone];
        const city =
          cities.cities.find((c) => (alias ? c[0] === alias : c[3] === at)) ||
          cities.cities.find((c) => c[0].startsWith("London, United"));
        const opened = Date.now();
        let queued = false;
        const turn = () => {
          queued = false;
          const when = new Date(opened + slider.value * 3600000),
            now = Sky.skyAt(when, city[1], city[2], data);
          Poster.drawDisc(dial.getContext("2d"), dial.width, now, "midnight");
          const clock = when.toLocaleString([], {
            weekday: "long",
            hour: "numeric",
            minute: "2-digit",
            timeZone: cities.zones[city[3]],
          });
          const light =
            now.sunAltitude > 0
              ? "The Sun is up, so you would have to take our word for it."
              : now.sunAltitude > -12
                ? "Twilight."
                : "Dark enough to look.";
          $("dial-clock").textContent =
            `${clock}, ${city[0].split(",")[0]}. ${light}`;
          dial.setAttribute(
            "aria-label",
            `The real sky over ${city[0]}, ${clock}`,
          );
        };
        const ask = () => {
          if (!queued) requestAnimationFrame(turn);
          queued = true;
        };
        slider.addEventListener("input", ask);
        let grip = null;
        dial.addEventListener("pointerdown", (event) => {
          grip = { x: event.clientX, from: Number(slider.value) };
          dial.setPointerCapture(event.pointerId);
        });
        dial.addEventListener("pointermove", (event) => {
          if (!grip) return;
          slider.value = grip.from + (event.clientX - grip.x) / 50;
          ask();
        });
        ["pointerup", "pointercancel"].forEach((type) =>
          dial.addEventListener(type, () => (grip = null)),
        );
        turn();
      } catch {
        $("dial-note").textContent =
          "The star data did not load. Refresh the page to try again.";
        slider.disabled = true;
      }
    },
    { rootMargin: "500px" },
  );
  dialWatch.observe(dial);

  readLink();
  wake();
})();
