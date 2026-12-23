/* The hill, the deck, and the reading of a card. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { creatureFor, paint, perform, list, spark } = Creatures;
  const clean = (name) => name.slice(0, 60).trim();
  const ratio = () => Math.min(devicePixelRatio || 1, 2);
  const TAU = Math.PI * 2;

  /* ---------- the painted sky ---------- */
  const sky = $("sky"),
    stage = $("stage"),
    input = $("star-input"),
    hero = document.querySelector(".hero");
  let w = 0,
    stale = true,
    h = 0,
    box = { x: 0, y: 0, w: 0, h: 0 },
    falling = null,
    bursts = [],
    planted = [],
    shown = { name: "", at: 0, inked: 0, alpha: 0 },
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
  // The engraved sky is slow to carve, so each size is kept.
  const carved = new Map();
  function carve(cw, ch) {
    const key = `${cw} ${ch}`;
    if (!carved.has(key)) {
      const canvas = Object.assign(document.createElement("canvas"), {
        width: cw,
        height: ch,
      });
      Scene.sky(canvas.getContext("2d"), cw, ch);
      if (carved.size > 2) carved.delete(carved.keys().next().value);
      carved.set(key, canvas);
    }
    return carved.get(key);
  }

  // The name being typed, as stars over its creature
  const NIGHT = {
    fill: "#134a5c",
    line: "#f3dfae",
    gold: "#ffd58a",
    dark: "#071c2c",
    coat: true,
  };
  function drawName(c, { name, at, inked }, time, fade) {
    const age = time - at;
    if (!name || !box.w) return;
    const cx = box.x + box.w / 2,
      cy = box.y + box.h / 2,
      side = Math.round(Math.min(box.w, box.h) * 1.04),
      creature = creatureFor(name),
      grown = 0.94 + 0.06 * Math.min(1, age / 500);
    c.save();
    c.globalAlpha = fade;
    c.translate(cx, cy);
    c.scale(grown, grown);
    if (reduced.matches) paint(c, creature.id, 0, 0, side, NIGHT, 1);
    else perform(c, creature.id, 0, 0, side, NIGHT, age / 1000);
    c.restore();
    c.save();
    c.globalAlpha = fade;
    // The thread runs through the animal as soon as it is named.
    Creatures.constellate(c, name, cx, cy, side, {
      progress: reduced.matches
        ? 1
        : Math.max(0, Math.min(1, (time - inked) / 900)),
    });
    c.restore();
  }

  function draw(time) {
    frame = null;
    const [c, cw, ch] = size(sky);
    if (stale || cw !== w || ch !== h) {
      [w, h] = [cw, ch];
      stale = false;
      const a = stage.getBoundingClientRect(),
        b = sky.getBoundingClientRect();

      // The hill leans in while a card is read, and that must not be measured.
      const zoom = b.width / sky.offsetWidth || 1;
      box = {
        x: (a.left - b.left) / zoom,
        y: (a.top - b.top) / zoom,
        w: a.width / zoom,
        h: a.height / zoom,
      };
    }
    const still = reduced.matches,
      t = still ? 0 : time;
    c.clearRect(0, 0, cw, ch);
    c.fillStyle = "#ffe9bd";
    for (const p of planted)
      c.fill(
        new Path2D(
          spark(p.x * cw, p.y * ch, 7 + Math.sin(t / 700 + p.x * 40) * 2),
        ),
      );
    // One leaves, from however solid it had become, before the next arrives.
    if (before && !still && time < before.out + 160)
      drawName(c, before, time, before.alpha * (1 - (time - before.out) / 160));
    else before = null;
    const p = still ? 1 : Math.max(0, Math.min(1, (time - shown.at) / 260));
    shown.alpha = 1 - (1 - p) ** 2;
    if (p) drawName(c, shown, time, shown.alpha);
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
      c.fillStyle = "#ffd98a";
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

  let naming = 0,
    typing = 0;
  function showName(name) {
    clearTimeout(typing);
    clearTimeout(naming);
    const now = performance.now(),
      creature = creatureFor(name);
    let wait = 0;
    if (name !== shown.name) {
      const same = creatureFor(shown.name)?.id === creature.id;
      if (same)
        // The animal stays where it is. Only its stars are drawn again.
        shown = { ...shown, name, inked: now };
      else {
        if (shown.alpha > 0.02 && !reduced.matches)
          before = { ...shown, out: now };
        wait = before ? Math.max(0, before.out + 160 - now) : 0;
        shown = { name, at: now + wait, inked: now + wait, alpha: 0 };
      }
    }
    // The caption changes with the creature, not before it.
    const who = `${name}, the ${creature.name}`;
    naming = setTimeout(
      () =>
        ($("stage-name").textContent = input.value.trim()
          ? who
          : `This one is ${who}`),
      wait,
    );
    wake();
  }
  const guests = ["Luna", "Theo", "Wren", "Amara", "Josephine", "Kit"];
  let guest = 0;
  showName(guests[0]);
  setInterval(() => {
    if (
      !input.value.trim() &&
      !invitation &&
      !reduced.matches &&
      !document.hidden &&
      !reading.open
    )
      showName(guests[++guest % guests.length]);
  }, 5200);
  input.addEventListener("input", () => {
    $("entry-status").textContent = "";
    const name = clean(input.value);
    // The creature waits for a pause, so that a quick typist does not set off a stampede.
    if (name) {
      clearTimeout(naming);
      $("stage-name").textContent = name;
    }
    clearTimeout(typing);
    typing = setTimeout(
      () => showName(name || guests[guest % guests.length]),
      180,
    );
  });

  /* ---------- small surprises ---------- */
  let hush = 0;
  // Said beside whoever is speaking, and kept on the page.
  function whisper(text, x = w / 2, y = h * 0.9) {
    const note = $("whisper"),
      say = () => {
        note.textContent = text;
        const wide = note.offsetWidth / 2 + 14;
        note.style.left = `${Math.max(wide, Math.min(w - wide, x))}px`;
        note.style.top = `${Math.max(70, Math.min(h - 80, y - 66))}px`;
        note.classList.add("on");
        hush = setTimeout(() => note.classList.remove("on"), 5200);
      };
    clearTimeout(hush);
    // One note goes before the next is put up somewhere else.
    if (!note.classList.contains("on") || reduced.matches) return say();
    note.classList.remove("on");
    hush = setTimeout(say, 140);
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
  const near = (element) => {
    const a = element.getBoundingClientRect(),
      b = hero.getBoundingClientRect();
    return [a.left + a.width / 2 - b.left, a.top - b.top];
  };
  const planting = [
    "You planted a star. It will need watering.",
    "Another one. The astronomers are going to be furious.",
    "That one looks good there.",
    "The fox saw you do that.",
    "Careful, they multiply.",
    "It says thank you. It has never had a hill before.",
    "Somewhere, a map is now wrong.",
    "You are getting better at this.",
    "That is where Tuesday used to be.",
    "The snail will wish on it, eventually.",
  ];
  const towers = [
    "The astronomer is asleep. The telescope is doing its best.",
    "Nobody answers. Somebody turns a page.",
    "The door says pull. The snail has been pushing.",
  ];
  let knocks = 0;
  sky.addEventListener("pointerdown", (event) => {
    const b = sky.getBoundingClientRect(),
      x = event.clientX - b.left,
      y = event.clientY - b.top;
    const place = Scene.touch?.(x, y);
    if (place === "tree") {
      const out = hero.classList.toggle("lights-out");
      bursts.push({ x, y, at: performance.now() });
      wake();
      return whisper(
        out
          ? "You blew out the lanterns. The stars look pleased."
          : "The lanterns are back on. The moths thank you.",
        x,
        y,
      );
    }
    if (place === "tower") {
      Scene.pulse?.(x, h * 0.2);
      return whisper(towers[knocks++ % towers.length], x, y);
    }
    if (y > h * 0.62) return;
    bursts.push({ x, y, at: performance.now() });
    if (
      falling?.px &&
      Math.hypot(falling.px - 40 - x, falling.py - 20 - y) < 100
    ) {
      falling = null;
      whisper("You caught it. Make a wish, quickly, and tell no one.", x, y);
    } else {
      if (planted.length === 40) planted.shift();
      planted.push({ x: x / w, y: y / h });
      whisper(planting[(planted.length - 1) % planting.length], x, y);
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
      near($("moon"))[0],
      near($("moon"))[1] + $("moon").offsetHeight + 74,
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
    .addEventListener("click", (event) =>
      whisper(purrs[purr++ % purrs.length], ...near(event.target)),
    );
  document
    .querySelector(".snail")
    .addEventListener("click", (event) =>
      whisper(
        "Please do not rush the snail. It has been crossing this hill since 602.",
        ...near(event.target),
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
    ["40px 'Berkshire Swash'", "20px 'IM Fell'", "20px Cormorant"].map((f) =>
      document.fonts.load(f, "aKé"),
    ),
  ).catch(() => {});
  function face(canvas, width, options) {
    const k = ratio();
    if (
      canvas.width !== Math.round(width * k) ||
      canvas.height !== Math.round((width / Card.RATIO) * k)
    ) {
      canvas.width = Math.round(width * k);
      canvas.height = Math.round((width / Card.RATIO) * k);
    }
    const c = canvas.getContext("2d");
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, width, width / Card.RATIO);
    if (options) Card.draw(c, width, options);
    else Card.back(c, width);
  }
  // A card leans towards the pointer, and its foil catches the light.
  function lean(target) {
    target.addEventListener("pointermove", (event) => {
      if (reduced.matches || event.pointerType === "touch") return;
      const b = target.getBoundingClientRect(),
        x = (event.clientX - b.left) / b.width - 0.5,
        y = (event.clientY - b.top) / b.height - 0.5;
      target.style.setProperty("--rx", `${-y * 14}deg`);
      target.style.setProperty("--ry", `${x * 18}deg`);
      target.style.setProperty("--shine", `${50 + x * 90}%`);
    });
    target.addEventListener("pointerleave", () =>
      ["--rx", "--ry", "--shine"].forEach((v) =>
        target.style.removeProperty(v),
      ),
    );
  }
  const make = (tag, className, text = "") =>
    Object.assign(document.createElement(tag), {
      className,
      textContent: text,
    });
  list.forEach((creature, i) => {
    const item = make("li", ""),
      button = make("button", ""),
      turn = make("span", "turn"),
      front = make("canvas", "front"),
      reverse = make("span", "reverse"),
      small = make("canvas", "");
    button.type = "button";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", `The ${creature.name}`);
    turn.setAttribute("aria-hidden", "true");
    item.style.setProperty("--i", i);
    item.style.setProperty(
      "--lean",
      `${[-2.4, 1.1, -0.7, 2.1, -1.6, 1.8, 1.5, -2, 0.8, -1.2, 2.3, -0.9][i]}deg`,
    );
    item.style.setProperty(
      "--drop",
      `${[6, -8, 10, 0, 12, -4, -6, 8, -2, 11, -5, 5][i]}px`,
    );
    reverse.style.background = creature.field;
    reverse.append(
      make("span", "numeral", creature.numeral),
      small,
      make("span", "myth", creature.myth),
    );
    turn.append(front, reverse);
    button.append(turn);
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      for (const other of $("deck").querySelectorAll("button")) {
        const mine = open && other === button,
          name = list[[...$("deck").children].indexOf(other.parentNode)];
        if (!mine && other.getAttribute("aria-expanded") === "true") {
          other.classList.add("closing");
          setTimeout(() => other.classList.remove("closing"), 700);
        }
        other.setAttribute("aria-expanded", String(mine));
        other.setAttribute(
          "aria-label",
          mine ? `The ${name.name}. ${name.myth}` : `The ${name.name}`,
        );
      }
    });
    lean(button);
    item.append(button);
    $("deck").append(item);
  });
  // Cards are painted just before they are seen, and dealt when they are.
  const deckWatch = new IntersectionObserver(
    (entries) =>
      entries.forEach(async (e) => {
        if (!e.isIntersecting) return;
        deckWatch.unobserve(e.target);
        await fonts;
        const creature = list[[...$("deck").children].indexOf(e.target)],
          small = e.target.querySelector(".reverse canvas"),
          c = small.getContext("2d");
        face(e.target.querySelector(".front"), 300, { creature });
        small.width = small.height = 240;
        paint(c, creature.id, 120, 120, 236, Card.inkOf(creature), 1);
        e.target.ready = true;
      }),
    { rootMargin: "400px" },
  );
  [...$("deck").children].forEach((li) => deckWatch.observe(li));
  const dealWatch = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      dealWatch.disconnect();
      $("deck").classList.add("dealt");
    },
    { threshold: 0.12 },
  );
  dealWatch.observe($("deck"));
  $("deck").addEventListener(
    "scroll",
    () => {
      const middle = innerWidth / 2,
        away = (li) => {
          const b = li.getBoundingClientRect();
          return Math.abs(b.left + b.width / 2 - middle);
        };
      const near = [...$("deck").children].reduce((a, b) =>
        away(b) < away(a) ? b : a,
      );
      if (matchMedia("(pointer: coarse)").matches) rouse(near);
      $("deck-count").textContent =
        `${list[[...$("deck").children].indexOf(near)].numeral} of XII`;
    },
    { passive: true },
  );

  // Whoever is pointed at, picked, or in the middle on a phone wakes up.
  let lively = null,
    woken = 0,
    stirring = null;
  function stir(now) {
    stirring = null;
    if (!lively || reading.open) return;
    const creature = list[[...$("deck").children].indexOf(lively)],
      time = (now - woken) / 1000;
    if (lively.ready && now - (lively.last || 0) > 30) {
      lively.last = now;
      if (
        lively.querySelector("button").getAttribute("aria-expanded") === "true"
      ) {
        const c = lively.querySelector(".reverse canvas").getContext("2d");
        c.clearRect(0, 0, 240, 240);
        perform(c, creature.id, 120, 120, 236, Card.inkOf(creature), time);
      } else face(lively.querySelector(".front"), 300, { creature, time });
    }
    stirring = requestAnimationFrame(stir);
  }
  function rouse(li) {
    if (reduced.matches || li === lively) return;
    if (lively?.ready)
      face(lively.querySelector(".front"), 300, {
        creature: list[[...$("deck").children].indexOf(lively)],
      });
    lively = li;
    woken = performance.now();
    if (li && stirring === null) stirring = requestAnimationFrame(stir);
  }
  for (const li of $("deck").children) {
    li.addEventListener("pointerenter", () => rouse(li));
    li.addEventListener("focusin", () => rouse(li));
  }
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) rouse(null);
    else if (matchMedia("(pointer: coarse)").matches)
      rouse($("deck").firstElementChild);
  }).observe($("deck"));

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
  const pose = [];
  let born = 0;
  function paintFront(i, progress = 1, note = -1, ink = 1) {
    const name = i ? second : first;
    pose[i] = [progress, note, ink];
    if (name)
      face(cards[i].querySelector(".front"), CARD, {
        name,
        progress,
        note,
        ink,
        time: reduced.matches ? 0 : (performance.now() - born) / 1000,
      });
  }
  function paintReadingSky() {
    const canvas = $("reading-sky");
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    canvas.getContext("2d").drawImage(carve(innerWidth, innerHeight), 0, 0);
  }
  function tell() {
    const a = creatureFor(first),
      b = second ? creatureFor(second) : null;
    $("match-score").hidden = $("fine-print").hidden = !match;
    $("omens").hidden = Boolean(match);
    if (match) {
      $("match-score").textContent = `${match.score}%`;
      $("reading-title").textContent =
        a.id === b.id
          ? `Two of the ${a.name}`
          : `The ${a.name} and the ${b.name}`;
      $("myth").textContent = match.quote;
    } else {
      $("reading-title").textContent = `${first}, the ${a.name}`;
      $("myth").textContent = a.myth;
      $("omens").replaceChildren(
        ...[
          ["Rises", a.rises],
          ["Lucky for", a.luck],
          ["Afraid of", a.fears],
        ].flatMap(([term, text]) => [
          make("dt", "", term),
          make("dd", "", text),
        ]),
      );
    }
    $("reading-title").classList.toggle(
      "long",
      $("reading-title").textContent.length > 30,
    );
    $("pair-label").textContent = second
      ? "Try someone else"
      : "Who else is under this sky?";
    nameTune();
    $("notes").style.setProperty(
      "--count",
      Math.min(24, Math.max(first.length, second.length)),
    );
    $("notes").classList.toggle("duet", Boolean(second));
    $("notes").replaceChildren(
      ...melody().map((n) => {
        const dot = make(
          "i",
          n.pitch === null ? "rest" : n.voice ? "second" : "",
        );
        dot.style.setProperty("--up", n.step ?? 0);
        dot.style.gridColumn = n.i + 1;
        dot.style.gridRow = n.voice + 1;
        return dot;
      }),
    );
    reading.style.setProperty("--glow", a.glow);
    reading.style.setProperty("--glow-2", (b || a).glow);
  }

  /* Gold dust, the thread between two cards, and the score counting up */
  let dust = [],
    flock = [],
    acts = null,
    loop = null;
  const smooth = (t) => {
    t = Math.min(1, Math.max(0, t));
    return t * t * (3 - 2 * t);
  };
  function starOnPage(i, last) {
    // Where a star is on the page, allowing for the lean of a paired card
    const name = i ? second : first,
      width = cards[i].offsetWidth,
      at = Card.points(name, width),
      [x, y] = at.reduce((a, b) =>
        (last ? b[0] > a[0] : b[0] < a[0]) ? b : a,
      ),
      box = cards[i].getBoundingClientRect(),
      home = $("sparks").getBoundingClientRect(),
      angle = second ? ((i ? 4 : -4) * Math.PI) / 180 : 0,
      dx = x - width / 2,
      dy = y - width / Card.RATIO / 2;
    return [
      box.left +
        box.width / 2 -
        home.left +
        dx * Math.cos(angle) -
        dy * Math.sin(angle),
      box.top +
        box.height / 2 -
        home.top +
        dx * Math.sin(angle) +
        dy * Math.cos(angle),
    ];
  }
  function burst(i, amount) {
    const box = cards[i].getBoundingClientRect(),
      home = $("sparks").getBoundingClientRect();
    for (let k = 0; k < amount; k++) {
      const a = Math.random() * TAU,
        v = 60 + Math.random() * 420;
      dust.push({
        x: box.left + box.width / 2 - home.left + Math.cos(a) * 20,
        y: box.top + box.height * (0.15 + Math.random() * 0.7) - home.top,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 60,
        life: 0.9 + Math.random() * 1.3,
        age: 0,
        size: 2 + Math.random() * 7,
        warm: Math.random() < 0.7,
      });
    }
  }
  let before2 = 0,
    posed = 0;
  function tick(now) {
    loop = null;
    if (!reading.open) return;
    const dt = Math.min(0.05, (now - before2) / 1000 || 0),
      [c, cw, ch] = size($("sparks"));
    before2 = now;
    c.clearRect(0, 0, cw, ch);
    if (acts && !recording) play(now);
    // Once revealed, the creatures go on breathing, at 30 pictures a second.
    if (!recording && now - posed > 30) {
      posed = now;
      [0, 1].forEach((i) => {
        if (pose[i]?.[2] && (!acts?.turning.includes(i) || acts.done[i]))
          paintFront(i, ...pose[i]);
      });
    }
    if (second && acts) {
      const p = smooth((now - acts.stars - acts.tie + 950) / 900);
      if (p > 0) {
        const [ax, ay] = starOnPage(0, true),
          [bx, by] = starOnPage(1, false),
          mx = (ax + bx) / 2,
          my = Math.max(ay, by) + 46,
          on = (t) => [
            (1 - t) ** 2 * ax + 2 * (1 - t) * t * mx + t * t * bx,
            (1 - t) ** 2 * ay + 2 * (1 - t) * t * my + t * t * by,
          ];
        c.fillStyle = "#ffd98a";
        for (let t = 0; t <= p; t += 0.045) {
          c.beginPath();
          c.arc(...on(t), 2.1, 0, TAU);
          c.fill();
        }
        if (p === 1) {
          const t = (now / 2600) % 2;
          c.fillStyle = "#fff";
          c.fill(new Path2D(spark(...on(t > 1 ? 2 - t : t), 10)));
        }
      }
    }
    // The letters of a name leave the box they were typed in, turn into stars, and fly into the card.
    flock = flock.filter((f) => now < f.at + 1000);
    for (const f of flock) {
      const t = (now - f.at) / 1000;
      if (t < 0) continue;
      const box = cards[f.card].getBoundingClientRect(),
        home = $("sparks").getBoundingClientRect(),
        go = smooth((t - 0.28) / 0.72),
        x0 = f.x - home.left,
        y0 = f.y - home.top - 34 * smooth(t / 0.3),
        x1 = box.left + box.width * f.to[0] - home.left,
        y1 = box.top + box.height * f.to[1] - home.top,
        x = x0 + (x1 - x0) * go,
        y = y0 + (y1 - y0) * go - Math.sin(go * Math.PI) * 130,
        star = smooth((t - 0.22) / 0.2);
      c.globalAlpha = Math.min(1, t * 8) * (1 - star);
      c.fillStyle = "#ffe9bd";
      c.font = `400 ${34 + star * 14}px ${Card.display}`;
      c.textAlign = "center";
      c.fillText(f.letter, x, y);
      c.globalAlpha = star * (1 - smooth((t - 0.9) / 0.1));
      c.fillStyle = "#fff";
      c.fill(new Path2D(spark(x, y - 10, 9 + star * 9)));
      if (star > 0.5 && Math.random() < 0.6)
        dust.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 30,
          vy: 0,
          life: 0.7,
          age: 0,
          size: 1.5 + Math.random() * 3,
          warm: true,
        });
    }
    c.globalAlpha = 1;
    // A few motes always drift up past the cards.
    if (Math.random() < dt * 5)
      dust.push({
        x: Math.random() * cw,
        y: ch * (0.4 + Math.random() * 0.6),
        vx: 0,
        vy: -16 - Math.random() * 20,
        life: 5,
        age: 0,
        size: 1.5 + Math.random() * 2.5,
        warm: true,
        mote: true,
      });
    dust = dust.filter((d) => (d.age += dt) < d.life);
    for (const d of dust) {
      if (!d.mote) {
        d.vx *= 1 - 2.2 * dt;
        d.vy = d.vy * (1 - 2.2 * dt) + 70 * dt;
      } else d.vx = Math.sin(d.age * 1.6 + d.size * 9) * 10;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      c.globalAlpha =
        Math.sin((1 - d.age / d.life) * (d.mote ? Math.PI : Math.PI / 2)) *
        (d.mote ? 0.55 : 1);
      c.fillStyle = d.warm ? "#ffc14e" : "#fff7e2";
      c.fill(new Path2D(spark(d.x, d.y, d.size)));
    }
    c.globalAlpha = 1;
    loop = requestAnimationFrame(tick);
  }
  // The acts of a reveal, by the clock. Each part is painted once when done.
  function play(now) {
    for (const i of acts.turning) {
      if (!acts.flashed[i] && now > acts.edge + i * 220) {
        acts.flashed[i] = true;
        burst(i, 46);
      }
      const ink = smooth((now - acts.ink - i * 220) / 800),
        p = Math.max(0, (now - acts.stars - i * 220) / acts.length);
      if (!acts.done[i] && ink > 0) {
        paintFront(i, Math.min(1.25, p), -1, ink);
        if (p >= 1.25) acts.done[i] = true;
      }
    }
    // The thread is tied, then the number lands.
    if (now > acts.stars + (match ? acts.tie : 0)) unveil(true);
    if (match && !acts.counted && now > acts.stars + acts.tie + 50) {
      acts.counted = true;
      burst(0, 22);
      burst(1, 22);
    }
  }
  // Nothing beside the card can be seen, clicked or reached until it is told.
  const telling = document.querySelector(".telling");
  function unveil(told) {
    if (!telling.inert) return;
    telling.inert = false;
    reading.classList.toggle("told", told);
    if ([document.body, reading].includes(document.activeElement))
      $("reading-title").focus({ preventScroll: true });
    if (!told || !match) return;
    const { score } = match,
      from = performance.now();
    (function count(now) {
      if (telling.inert || match?.score !== score) return;
      const p = skipped ? 1 : Math.min(1, Math.max(0, (now - from) / 700));
      $("match-score").textContent =
        `${Math.round(score * (1 - (1 - p) ** 3))}%`;
      if (p < 1) requestAnimationFrame(count);
    })(from);
  }
  let moving = [],
    skipped = false;
  function finish() {
    skipped = true;
    unveil(true);
    moving.forEach((a) => a.finish());
    moving = [];
    reading.classList.add("skip");
    if (acts) {
      const past = performance.now() - 9000;
      Object.assign(acts, {
        edge: Infinity,
        ink: past,
        stars: past,
        counted: true,
        done: [true, true],
      });
    }
    flock = [];
    [0, 1].forEach((i) => paintFront(i));
  }

  async function show(one, two = "") {
    one = clean(one);
    two = clean(two);
    if (!one) return;
    clearTimeout(leaving);
    leaving = 0;
    reading.classList.remove("leaving");
    const mine = ++token,
      still = reduced.matches;
    // Someone joining a card that is already up: only their card is dealt.
    const joining = reading.open && one === first && Boolean(two),
      typed = (
        reading.open ? $("partner-input") : input
      ).getBoundingClientRect();
    if (joining && !still) {
      if (acts) finish();
      stopTune();
      // The page is cleared first, and whoever was second takes their card away.
      const out = [
        telling.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 180,
          easing: "ease-in",
          fill: "forwards",
        }),
      ];
      if (second)
        out.push(
          cards[1].animate(
            [
              { transform: "none" },
              {
                transform: `translateY(${innerHeight * 0.95}px) rotate(12deg)`,
              },
            ],
            {
              duration: 300,
              easing: "cubic-bezier(.5,0,.9,.4)",
              fill: "forwards",
            },
          ),
        );
      await Promise.allSettled(out.map((a) => a.finished));
      telling.inert = true;
      out.forEach((a) => a.cancel());
      if (mine !== token || !reading.open) return;
    }
    const from = cards[0].getBoundingClientRect(),
      wide = cards[0].offsetWidth,
      leant = getComputedStyle(cards[0]).rotate;
    [first, second] = [one, two];
    match = second ? getCompatibility(first, second) : null;
    skipped = false;
    stopTune();
    moving.forEach((a) => a.cancel());
    moving = [];
    acts = null;
    dust = [];
    flock = [];
    cards[1].hidden = !second;
    document
      .querySelector(".reading")
      .classList.toggle("pair", Boolean(second));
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
    });
    document.body.classList.add("result-open");
    reading.classList.remove("told", "skip");
    telling.inert = !still;
    if (!reading.open) reading.showModal();
    reading.scrollTop = 0;
    (still ? $("reading-title") : reading).focus({ preventScroll: true });
    paintReadingSky();
    await Promise.race([fonts, new Promise((go) => setTimeout(go, 900))]);
    if (mine !== token) return;
    const turning = second ? (joining ? [1] : [0, 1]) : [0];
    cards.forEach((card, i) => {
      face(card.querySelector(".reverse"), CARD);
      paintFront(
        i,
        still || !turning.includes(i) ? 1 : 0,
        -1,
        still || !turning.includes(i) ? 1 : 0,
      );
    });
    void reading.offsetWidth;
    if (still) return;
    if (!joining) born = performance.now() - 1;
    if (joining) {
      const to = cards[0].getBoundingClientRect();
      moving.push(
        cards[0].animate(
          [
            {
              transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${wide / cards[0].offsetWidth})`,
              rotate: leant === "none" ? "0deg" : leant,
            },
            { transform: "none", rotate: getComputedStyle(cards[0]).rotate },
          ],
          { duration: 800, easing: "cubic-bezier(.3,0,.1,1)" },
        ),
      );
    }
    // Time for the letters to arrive before anything turns
    const hold = joining ? 420 : 760,
      spin = joining ? 1500 : 2180,
      start = performance.now() + hold,
      longest = Math.max(first.length, second.length);
    acts = {
      turning,
      edge: start + spin * 0.65,
      ink: start + spin * 0.8,
      stars: start + spin + 170,
      length: Math.min(2800, 900 + longest * 170),
      // When the thread is tied and the number lands
      tie: joining ? 900 : 1450,
      flashed: [],
      done: [],
      counted: false,
    };
    for (const i of turning) {
      const letters = Array.from([first, second][i])
        .filter((l) => l.trim())
        .slice(0, 24);
      letters.forEach((letter, k) =>
        flock.push({
          letter,
          card: i,
          x: typed.left + 34 + k * Math.min(20, typed.width / letters.length),
          y: typed.top + typed.height * 0.7,
          to: [0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4],
          at:
            performance.now() +
            120 +
            k * Math.min(55, 500 / letters.length) +
            i * 180,
        }),
      );
    }
    // The card holds the middle of the stage until there is something to read beside it.
    if (!joining) {
      const box = $("cards").getBoundingClientRect(),
        shift = innerWidth / 2 - box.left - box.width / 2;
      if (shift > 60)
        moving.push(
          $("cards").animate(
            [{ transform: `translateX(${shift}px)` }, { transform: "none" }],
            {
              duration: 900,
              delay: acts.stars - performance.now() - 250,
              easing: "cubic-bezier(.5,0,.1,1)",
              fill: "backwards",
            },
          ),
        );
    }
    for (const i of turning) {
      const delay = i * 220;
      // Dealt from below, a breath, then a slow turn
      moving.push(
        cards[i].animate(
          [
            {
              transform: `translateY(${innerHeight * 0.9}px) rotate(${i ? 16 : -14}deg)`,
            },
            { transform: "none" },
          ],
          {
            duration: 720,
            delay,
            easing: "cubic-bezier(.16,1,.3,1)",
            fill: "backwards",
          },
        ),
        cards[i].querySelector(".turn").animate(
          [
            { transform: "rotateY(-180deg)", offset: 0 },
            {
              transform: "rotateY(-184deg) scale(.985)",
              offset: 0.36,
              easing: "cubic-bezier(.6,0,.25,1)",
            },
            {
              transform: "rotateY(-90deg) scale(1.1)",
              offset: 0.65,
              easing: "cubic-bezier(.2,.4,.2,1)",
            },
            { transform: "rotateY(0) scale(1)", offset: 1 },
          ],
          { duration: spin, delay: delay + hold, fill: "backwards" },
        ),
      );
    }
    if (loop === null) loop = requestAnimationFrame(tick);
  }
  cards.forEach(lean);
  $("cards").addEventListener("click", () => {
    if (acts && performance.now() < acts.stars + acts.length) finish();
  });
  let leaving = 0;
  function leave() {
    if (reduced.matches) return reading.close();
    if (leaving) return;
    reading.classList.add("leaving");
    leaving = setTimeout(() => reading.close(), 250);
  }
  reading.addEventListener("close", () => {
    token++;
    clearTimeout(leaving);
    leaving = 0;
    acts = null;
    reading.classList.remove("leaving");
    stopTune();
    document.body.classList.remove("result-open");
    history.replaceState(null, "", location.pathname);
    invitation = "";
    greet();
    wake();
    input.focus({ preventScroll: true });
  });
  reading.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (!recording) leave();
  });
  $("back").addEventListener("click", leave);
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
  const BEAT = 0.24;
  function melody() {
    return [first, second].filter(Boolean).flatMap((name, voice) =>
      Array.from(name.toLowerCase())
        .slice(0, 24)
        .map((letter, i) => {
          const step = (letter.codePointAt(0) * 7 + i * 3) % scale.length;
          return {
            voice,
            i,
            step,
            at: i * BEAT + voice * BEAT * 0.5,
            pitch: letter.trim()
              ? 440 * 2 ** ((scale[step] - (voice ? 12 : 0)) / 12)
              : null,
          };
        }),
    );
  }
  function nameTune() {
    $("tune-label").textContent = $("tune").classList.contains("on")
      ? "Stop"
      : second
        ? "Play the duet"
        : "Play the tune";
  }
  function stopTune() {
    playing++;
    if (audio) {
      // Let go of the note gently, so that it does not click.
      const old = audio;
      old.level?.gain.setTargetAtTime(0, old.currentTime, 0.025);
      setTimeout(() => old.close(), 160);
    }
    audio = null;
    $("tune").classList.remove("on");
    nameTune();
    for (const dot of $("notes").children) dot.classList.remove("now");
  }
  $("tune").addEventListener("click", async () => {
    const wasOn = $("tune").classList.contains("on");
    stopTune();
    if (acts && performance.now() < acts.stars + acts.length * 1.3) finish();
    if (wasOn) return [0, 1].forEach((v) => paintFront(v));
    const mine = playing;
    try {
      audio = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
      await audio.resume();
    } catch {
      $("status").textContent = "This browser would not play a sound.";
      return;
    }
    $("tune").classList.add("on");
    nameTune();
    const out = audio.createGain(),
      echo = audio.createDelay(1),
      wet = audio.createGain();
    audio.level = audio.createGain();
    audio.level.connect(audio.destination);
    out.gain.value = 0.22;
    echo.delayTime.value = 0.33;
    wet.gain.value = 0.32;
    out.connect(audio.level);
    out.connect(echo).connect(wet).connect(echo);
    wet.connect(audio.level);
    const begin = audio.currentTime + 0.08,
      notes = melody();
    for (const n of notes) {
      if (n.pitch === null) continue;
      const at = begin + n.at;
      // A music box: a bright note with a quieter one far above it
      for (const [times, loud] of [
        [1, 1],
        [4.02, 0.18],
      ]) {
        const o = audio.createOscillator(),
          g = audio.createGain();
        o.type = "sine";
        o.frequency.value = n.pitch * times;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(loud, at + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, at + 1.3 / times ** 0.5);
        o.connect(g).connect(out);
        o.start(at);
        o.stop(at + 1.4);
      }
    }
    const end = Math.max(...notes.map((n) => n.at)) + BEAT * 1.5;
    let last = "";
    const follow = () => {
      if (mine !== playing || !audio) return;
      const now = audio.currentTime - begin,
        current = [0, 1].map((v) =>
          notes.findLastIndex((n) => n.voice === v && n.at <= now),
        );
      if (String(current) !== last && !recording) {
        last = String(current);
        [...$("notes").children].forEach((dot, k) =>
          dot.classList.toggle("now", current.includes(k)),
        );
        current.forEach((k, v) => paintFront(v, 1, notes[k]?.i ?? -1));
      }
      if (now < end) return requestAnimationFrame(follow);
      $("tune").classList.remove("on");
      nameTune();
      for (const dot of $("notes").children) dot.classList.remove("now");
      [0, 1].forEach((v) => paintFront(v));
    };
    follow();
  });

  /* ---------- keeping and sharing ---------- */
  function poster(c, pw, ph, time = Infinity) {
    c.drawImage(carve(pw, ph), 0, 0);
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
      else
        Card.draw(c, cw, {
          name,
          ink: ease((time - 1100) / 700),
          progress: (time - 1700) / 1900,
          time: Number.isFinite(time) ? time / 1000 : 0,
        });
      c.restore();
    });
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    if (match) {
      c.globalAlpha = ease((time - 3500) / 700);
      c.fillStyle = "#ffc14e";
      c.font = `120px ${Card.display}`;
      c.fillText(`${match.score}%`, pw / 2, y + ch + 140);
      c.fillStyle = "#fff";
      Card.fit(c, match.quote, pw - 120, 46, 400, Card.body);
      c.fillText(match.quote, pw / 2, y + ch + 205);
      c.globalAlpha = 1;
    }
    c.fillStyle = "#fbebc6";
    c.font = `400 28px ${Card.body}`;
    c.fillText("constellation.eshita.dev", pw / 2, ph - 38);
  }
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
      $("share-fallback").scrollIntoView({ block: "nearest" });
      $("share-url").focus({ preventScroll: true });
      $("share-url").select();
      $("status").textContent =
        "Copy the selected link. It contains the names on the cards.";
    }
  }
  $("share").addEventListener("click", () => share(false));
  $("invite").addEventListener("click", () => share(true));

  const intro = $("intro-copy").textContent;
  function greet() {
    const host = invitation && creatureFor(invitation);
    $("intro-copy").textContent = host
      ? `${invitation} is the ${host.name}, and is waiting up there for you. Add your name to see what you two are.`
      : intro;
    $("draw-card").textContent = host ? "Meet them" : "Draw my card";
    if (host) {
      showName(invitation);
    }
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
    stale = true;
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
          $("crank").style.rotate =
            `${(slider.value * 15) / (city[1] < 0 ? 1 : -1) - 42}deg`;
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
        // Turned like a dial: a full circle is a day. The sky turns the other
        // way south of the equator.
        const way = city[1] < 0 ? 1 : -1,
          clamp = (v) => Math.max(-12, Math.min(12, v)),
          angleOf = (event) => {
            const b = dial.getBoundingClientRect();
            return Math.atan2(
              event.clientY - b.top - b.height / 2,
              event.clientX - b.left - b.width / 2,
            );
          };
        let grip = null,
          spin = 0,
          last = 0,
          gliding = 0;
        // Hours a millisecond, dying away, and never more than an hour and a half
        const glide = (now) => {
          const dt = Math.min(50, Math.max(0, now - last));
          last = now;
          slider.value = clamp(Number(slider.value) + spin * dt);
          spin *= Math.exp(-dt / 260);
          turn();
          gliding = Math.abs(spin) > 0.00012 ? requestAnimationFrame(glide) : 0;
        };
        dial.addEventListener("pointerdown", (event) => {
          cancelAnimationFrame(gliding);
          gliding = spin = 0;
          opening = false;
          grip = angleOf(event);
          last = performance.now();
          dial.setPointerCapture(event.pointerId);
        });
        dial.addEventListener("pointermove", (event) => {
          if (grip === null) return;
          const now = angleOf(event);
          let moved = now - grip;
          if (moved > Math.PI) moved -= TAU;
          if (moved < -Math.PI) moved += TAU;
          grip = now;
          const hours = (way * moved * 24) / TAU;
          const time = performance.now();
          spin = spin * 0.5 + (hours / Math.max(8, time - last)) * 0.5;
          last = time;
          slider.value = clamp(Number(slider.value) + hours);
          ask();
        });
        ["pointerup", "pointercancel"].forEach((type) =>
          dial.addEventListener(type, () => {
            if (grip === null) return;
            grip = null;
            // Held still and then let go, it stays where it was put.
            const now = performance.now();
            if (reduced.matches || now - last > 80) return;
            spin = Math.max(-0.0058, Math.min(0.0058, spin));
            last = now;
            glide(now);
          }),
        );
        // The first time it is seen, the night winds on to now.
        let opening = !reduced.matches;
        if (opening) {
          slider.value = -5;
          const seen = new IntersectionObserver(
            ([s]) => {
              if (!s.isIntersecting) return;
              seen.disconnect();
              const began = performance.now();
              const wind = (time) => {
                if (!opening) return;
                const p = Math.min(1, (time - began) / 2600);
                slider.value = -5 * (1 - p) ** 3;
                turn();
                if (p < 1) requestAnimationFrame(wind);
              };
              requestAnimationFrame(wind);
            },
            { threshold: 0.4 },
          );
          seen.observe(dial);
        }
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

  /* ---------- the owl who was finally asked ---------- */
  let watching = false;
  const owl = $("owl").getContext("2d"),
    owlInk = { ...NIGHT, fill: "#1d5b55", gold: "#ffc14e" };
  function perch(now) {
    owl.clearRect(0, 0, 760, 760);
    if (reduced.matches) return paint(owl, "owl", 380, 380, 760, owlInk, 1);
    perform(owl, "owl", 380, 380, 760, owlInk, now / 1000);
    if (watching && !reading.open) setTimeout(requestAnimationFrame, 30, perch);
    else watching = false;
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !watching) {
      watching = true;
      requestAnimationFrame(perch);
    } else watching = e.isIntersecting;
  }).observe($("owl"));

  /* ---------- the way down ---------- */
  for (const [id, art] of Object.entries(Scene.edges || {})) {
    const place = document.querySelector(`[data-edge="${id}"]`);
    if (place) place.innerHTML = art;
  }

  readLink();
  wake();
})();
