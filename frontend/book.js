/* The book: a cover that opens on the hill, and a bestiary whose pages turn. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    { list, trace, spark } = Creatures,
    page = document.documentElement,
    calm = matchMedia("(prefers-reduced-motion: reduce)"),
    narrow = matchMedia("(max-width: 860px)"),
    // A story also has its picture and words on one leaf on a phone on its side.
    small = matchMedia(
      "(max-width: 860px), (max-width: 1000px) and (max-height: 500px)",
    ),
    make = (tag, className, text = "") =>
      Object.assign(document.createElement(tag), {
        className,
        textContent: text,
      });

  /* ---------- the cover ---------- */
  // The line of script in the head puts the cover on. It stays shut until the hill is painted.
  if (page.classList.contains("covered")) {
    const cover = $("cover"),
      hero = document.querySelector(".hero"),
      shut = performance.now();
    let opening = false;
    const open = async (quick) => {
      if (opening) return;
      opening = true;
      watch.disconnect();
      const pace = quick ? 0.5 : 1,
        ends = (animation) => animation.finished.catch(() => {});
      cover
        .querySelector(".board")
        .animate(
          [
            { transform: "rotateY(0)" },
            { transform: "rotateY(-14deg)", offset: 0.22, easing: "ease-in" },
            { transform: "rotateY(-180deg)" },
          ],
          {
            duration: 1500 * pace,
            easing: "cubic-bezier(.45,.05,.3,1)",
            fill: "forwards",
          },
        );
      // An open book is twice as wide as a shut one, so it moves over.
      await ends(
        cover
          .querySelector(".tome")
          .animate(
            [
              { transform: "none" },
              { transform: narrow.matches ? "none" : "translateX(50%)" },
            ],
            {
              duration: 1400 * pace,
              easing: "cubic-bezier(.5,.05,.2,1)",
              fill: "forwards",
            },
          ),
      );
      page.classList.remove("covered");
      page.classList.add("opening");
      // Then down into the page
      cover.querySelector(".tome").animate(
        [
          { transform: narrow.matches ? "none" : "translateX(50%)" },
          {
            transform: narrow.matches
              ? "scale(2.6)"
              : "translateX(20%) scale(3.4)",
          },
        ],
        {
          duration: 900 * pace,
          easing: "cubic-bezier(.6,0,.8,.6)",
          fill: "forwards",
        },
      );
      await ends(
        cover.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 620 * pace,
          delay: 240 * pace,
          easing: "ease-in",
          fill: "forwards",
        }),
      );
      page.classList.remove("opening");
      cover.remove();
    };
    const ready = () => {
      if (hero.classList.contains("open"))
        setTimeout(open, Math.max(150, 1500 - (performance.now() - shut)));
    };
    const watch = new MutationObserver(ready);
    watch.observe(hero, { attributes: true, attributeFilter: ["class"] });
    ready();
    setTimeout(open, 7000);
    cover.addEventListener("pointerdown", () => open(true));
    addEventListener("keydown", () => open(true), { once: true });
    try {
      sessionStorage.setItem("opened", "1");
    } catch {
      /* A book that is opened every time is still a book. */
    }
  } else $("cover")?.remove();

  /* ---------- turning a leaf, in the bestiary and in the stories ---------- */
  // Paper bends. A leaf is cut into strips, hinged one to the next, each with a
  // front and a back. The outer edge is lifted first and is the last to land.
  const STRIPS = 10,
    STEPS = 24,
    held = (n) => Math.max(0, Math.min(1, n)),
    angle = (t, far) =>
      180 *
      held(
        t * t * (3 - 2 * t) + 0.36 * Math.sin(2 * Math.PI * t) * (far - 0.3),
      );
  function curl(book, { front, back, side, reverse, duration }) {
    const sheet = front.closest(".sheet"),
      page = front.getBoundingClientRect(),
      home = book.getBoundingClientRect(),
      // A story book may still be arriving, and so be smaller than it says.
      shrunk = home.width / book.offsetWidth || 1,
      wide = page.width / shrunk,
      high = page.height / shrunk,
      stage = make("div", "curl"),
      animations = [],
      copies = [];
    stage.setAttribute("aria-hidden", "true");
    stage.inert = true;
    const spine = (page.left - home.left) / shrunk + (side > 0 ? 0 : wide);
    Object.assign(stage.style, {
      left: `${spine}px`,
      top: `${(page.top - home.top) / shrunk}px`,
      height: `${high}px`,
    });
    const originals = new Map();
    function face(source, from, width, kind) {
      const box = make("div", `face ${kind}`);
      box.style.width = `${width + 0.7}px`;
      if (!source) return box;
      const whole = source.classList.contains("sheet"),
        owner = whole ? source : source.closest(".sheet"),
        copy = source.cloneNode(true),
        holder = whole ? copy : owner.cloneNode(false);
      if (!whole) holder.append(copy);
      holder.classList.remove("on", "under", "lifted", "over");
      holder.classList.add("copy");
      if (!whole) holder.classList.add("half");
      Object.assign(holder.style, {
        left: `${-from}px`,
        width: `${wide}px`,
        height: `${high}px`,
      });
      if (!originals.has(source))
        originals.set(
          source,
          [...source.querySelectorAll("canvas")].map((canvas) => {
            const at = canvas.getBoundingClientRect(),
              left = (at.left - source.getBoundingClientRect().left) / shrunk;
            return { canvas, left, size: at.width / shrunk };
          }),
        );
      copy.querySelectorAll("canvas").forEach((canvas, i) => {
        const { canvas: from_, left, size } = originals.get(source)[i],
          seen = left < from + width && left + size > from,
          k = Math.min(1, (size * 1.5) / (from_.width || 1));
        canvas.width = seen ? Math.max(1, Math.round(from_.width * k)) : 1;
        canvas.height = seen ? Math.max(1, Math.round(from_.height * k)) : 1;
        if (seen && from_.width) copies.push([canvas, from_, kind]);
      });
      box.append(holder);
      return box;
    }
    const draw = ([to, from]) => {
      const c = to.getContext("2d");
      c.clearRect(0, 0, to.width, to.height);
      c.drawImage(from, 0, 0, to.width, to.height);
    };
    let parent = stage;
    for (let i = 0; i < STRIPS; i++) {
      const a = Math.round((i * wide) / STRIPS),
        b = Math.round(((i + 1) * wide) / STRIPS),
        strip = make("div", "strip"),
        near = side > 0 ? "left" : "right",
        before = i ? a - Math.round(((i - 1) * wide) / STRIPS) : 0;
      strip.style.width = `${b - a}px`;
      strip.style.height = `${high}px`;
      strip.style[near] = `${before}px`;
      strip.style.transformOrigin = `${side > 0 ? 0 : 100}% 50%`;
      const right = face(front, side > 0 ? a : wide - b, b - a, "front"),
        wrong = face(back, side > 0 ? wide - b : a, b - a, "back");
      strip.append(right, wrong);
      parent.append(strip);
      parent = strip;
      const options = {
          duration,
          fill: "both",
          direction: reverse ? "reverse" : "normal",
        },
        steps = Array.from({ length: STEPS + 1 }, (_, n) => n / STEPS),
        mine = (t) => angle(t, i / (STRIPS - 1)),
        last = (t) => (i ? angle(t, (i - 1) / (STRIPS - 1)) : 0);
      animations.push(
        strip.animate(
          steps.map((t) => ({
            transform: `rotateY(${-side * (mine(t) - last(t))}deg)`,
          })),
          options,
        ),
        ...[right, wrong].map((element, n) =>
          element.animate(
            steps.map((t) => ({
              opacity: (n ? 0.62 : 0.4) * Math.sin((mine(t) * Math.PI) / 180),
            })),
            { ...options, pseudoElement: "::after" },
          ),
        ),
      );
    }
    copies.forEach(draw);
    book.append(stage);
    // The picture on the back may already be moving.
    const coming = copies.filter(([, , kind]) => kind === "back");
    let again = 0;
    let beat = 0;
    const follow = () => {
      if (beat++ % 2) coming.forEach(draw);
      again = requestAnimationFrame(follow);
    };
    if (coming.length && sheet) again = requestAnimationFrame(follow);
    return {
      animations,
      remove() {
        cancelAnimationFrame(again);
        stage.remove();
      },
    };
  }
  function leaves(sheets, host) {
    let turning = null;
    sheets.forEach((sheet, i) => (sheet.dataset.leaf = i));
    function settle() {
      if (!turning) return;
      const { animations, leaf, done, old } = turning;
      turning = null;
      host.classList.remove("turning");
      animations.forEach((a) => a.cancel());
      leaf?.remove();
      [...sheets, old].forEach((s) =>
        s.classList.remove("under", "lifted", "over"),
      );
      host.querySelectorAll(".away").forEach((e) => e.classList.remove("away"));
      done?.();
    }
    const turn = (from, to) => over(sheets[from], sheets[to], to > from);
    function over(old, next, forward, done) {
      settle();
      if (calm.matches) return done?.();
      host.classList.add("turning");
      // A page that is gone back to has its words already.
      host.classList.toggle("backwards", !forward);
      old.classList.add("under");
      const half = (sheet, side) => sheet.querySelector(side),
        shade = (element, opacities, duration) =>
          element.animate(
            opacities.map((opacity) => ({ opacity })),
            { duration, easing: "ease-in-out", pseudoElement: "::after" },
          );
      let animations,
        leaf = null;
      const single = (host.id === "tale-book" ? small : narrow).matches,
        moving = single ? (forward ? old : next) : null;
      if (single && moving.offsetHeight > innerHeight * 1.25) {
        // A page longer than the window swings on its left edge.
        moving.classList.add("over");
        animations = [
          moving.animate(
            [
              { transform: "perspective(1500px) rotateY(0)", opacity: 1 },
              { opacity: 1, offset: 0.7 },
              { transform: "perspective(1500px) rotateY(-105deg)", opacity: 0 },
            ],
            {
              duration: 650,
              easing: "cubic-bezier(.45,.05,.4,1)",
              fill: "both",
              direction: forward ? "normal" : "reverse",
            },
          ),
        ];
      } else if (single) {
        leaf = curl(moving.parentNode, {
          front: moving,
          side: 1,
          reverse: !forward,
          duration: 820,
        });
        moving.classList.add("away");
        animations = leaf.animations;
      } else {
        const up = half(old, forward ? ".recto" : ".verso"),
          down = half(next, forward ? ".verso" : ".recto"),
          duration = 1100;
        leaf = curl(old.parentNode, {
          front: up,
          back: down,
          side: forward ? 1 : -1,
          duration,
        });
        up.classList.add("away");
        down.classList.add("away");
        animations = [
          ...leaf.animations,
          // The page beneath is in the shadow of the leaf, and then the other one is.
          shade(
            half(next, forward ? ".recto" : ".verso"),
            [0.75, 0.3, 0, 0],
            duration,
          ),
          shade(
            half(old, forward ? ".verso" : ".recto"),
            [0, 0, 0.3, 0.6],
            duration,
          ),
        ];
      }
      const mine = (turning = { animations, leaf, done, old });
      animations[0].finished.then(
        () => turning === mine && settle(),
        () => {},
      );
    }
    return { settle, turn, over };
  }

  /* ---------- a story book, taken down and opened ---------- */
  const tale = $("tale");
  if (tale) {
    const volume = $("tale-book"),
      board = $("tale-cover"),
      ends = $("tale-half"),
      flip = leaves([ends], volume);
    delete ends.dataset.leaf;
    let place = null,
      seen = false,
      running = [],
      wait = 0;
    // It comes from whatever was pressed, and goes back there.
    addEventListener(
      "click",
      ({ target }) => {
        const button = target.closest?.("button");
        if (button && !tale.contains(button))
          place = button.getBoundingClientRect();
      },
      true,
    );
    const dressed = () => volume.querySelectorAll(".sheet[data-leaf]");
    // Each page of words has the tale's name along the top.
    function dress() {
      const name = new URLSearchParams(location.hash.slice(1)).get("tale");
      $("tale-owner").textContent = (name || "").slice(0, 60).trim();
      for (const e of [$("tale-cover-title"), $("tale-half-title")])
        e.textContent = $("tale-title").textContent;
      dressed().forEach((sheet) => {
        const words = sheet.querySelector(".entry");
        if (!words) return;
        let head = sheet.querySelector(".running-head");
        if (!head) {
          head = make("span", "running-head");
          head.setAttribute("aria-hidden", "true");
          words.before(head);
          const close = make("i", "close");
          close.setAttribute("aria-hidden", "true");
          words.after(close);
        }
        head.textContent = $("tale-title").textContent;
        hang(words);
      });
    }
    // An opening quotation mark hangs in the margin, so that the letters line up.
    const hang = (words) =>
      words.classList.toggle("quoted", /^[“‘(]/.test(words.textContent));
    // The first picture waits behind the cover, and starts when it can be seen.
    let hidden = false;
    const curtain = (down) => {
      if (hidden === down) return;
      hidden = down;
      tale.dispatchEvent(new CustomEvent("cover", { detail: down }));
    };
    function stop() {
      curtain(false);
      clearTimeout(wait);
      running.forEach((a) => a.cancel());
      running = [];
      volume.classList.remove("opening", "arriving");
      ends.classList.remove("under");
      flip.settle();
    }
    async function begin() {
      stop();
      const box = place || {
        left: innerWidth / 2,
        top: innerHeight,
        width: 0,
        height: 0,
      };
      tale.style.setProperty(
        "--from-x",
        `${Math.round(box.left + box.width / 2 - innerWidth / 2)}px`,
      );
      tale.style.setProperty(
        "--from-y",
        `${Math.round(box.top + box.height / 2 - innerHeight / 2)}px`,
      );
      if (calm.matches) return;
      curtain(true);
      const single = small.matches,
        first = !seen,
        middle = single ? "0px" : "-25%";
      seen = true;
      volume.classList.add("opening", "arriving");
      ends.classList.add("under");
      running = [
        volume.animate(
          [
            {
              opacity: 0,
              transform: `translate(calc(var(--from-x) + ${middle}), var(--from-y)) scale(.12) rotate(-7deg)`,
            },
            { opacity: 1, offset: 0.3 },
            { transform: `translate(${middle}, 0)` },
          ],
          { duration: 620, easing: "cubic-bezier(.2,.8,.25,1)", fill: "both" },
        ),
        volume.animate(
          [{ transform: `translate(${middle}, 0)` }, { transform: "none" }],
          {
            delay: 700,
            duration: 1000,
            easing: "cubic-bezier(.5,.05,.2,1)",
            fill: "forwards",
          },
        ),
        board.animate(
          [
            { transform: "perspective(2600px) rotateY(0)" },
            {
              transform: "perspective(2600px) rotateY(-12deg)",
              offset: 0.2,
              easing: "ease-in-out",
            },
            {
              transform: `perspective(2600px) rotateY(${single ? -112 : -180}deg)`,
            },
          ],
          { delay: 620, duration: 1100, fill: "both" },
        ),
      ];
      const mine = running;
      await mine[2].finished.catch(() => {});
      if (running !== mine) return;
      volume.classList.remove("opening");
      // Long enough to read whose book it is, the first time.
      wait = setTimeout(
        () => {
          running.forEach((a) => a.cancel());
          running = [];
          const title = volume.querySelector('.sheet[data-leaf="0"]');
          curtain(false);
          if (title?.classList.contains("on"))
            flip.over(ends, title, true, stop);
          else stop();
        },
        first ? 1000 : 250,
      );
    }
    // Nobody has to wait for it.
    for (const kind of ["pointerdown", "keydown"])
      tale.addEventListener(kind, (event) => {
        if (event.key !== "Tab") stop();
      });
    new MutationObserver(() => {
      if (!tale.open) return void stop();
      dress();
      begin();
    }).observe(tale, { attributes: true, attributeFilter: ["open"] });
    new MutationObserver(() => tale.open && dress()).observe($("tale-title"), {
      childList: true,
    });
  }

  /* ---------- the bestiary ---------- */
  const lore = {
    moth: [
      "At the back of the wardrobe, near your best coat.",
      "Velvet. Wool, if it must.",
      "Bow. It is a duke, and it checks.",
      "Mine ate a curtain. It is now the Earl of Curtain.",
    ],
    owl: [
      "On any branch with a view of your homework.",
      "Mice, and long silences.",
      "Ask it something. Anything. Please.",
      "I asked. It said Tuesday. It was right.",
    ],
    jellyfish: [
      "Wherever the Moon is on the water.",
      "Moonlight, lightly salted.",
      "Admire the Moon. Do not bring up mirrors.",
      "It waved at me. Or that is just how it moves.",
    ],
    whale: [
      "Two miles out, lit from the inside.",
      "Krill, fog, one lighthouse.",
      "Steer by it, and wave to the keeper.",
      "The keeper says the rent is very reasonable.",
    ],
    snail: [
      "Slightly further on than last time.",
      "Lettuce, and other people’s doubts.",
      "Cheer. Do not offer it a lift.",
      "It overtook me while I was writing this.",
    ],
    cat: [
      "On whatever you are reading.",
      "Whatever you are eating.",
      "Wait to be noticed. This may take years.",
      "It is on this page now. I cannot turn it.",
    ],
    swan: [
      "The middle of the lake, where everyone can see.",
      "Bread, from a plate.",
      "Curtsy. It knows where you left the picnic.",
      "Took my sandwich and my hat. Looked better in both.",
    ],
    koi: [
      "One waterfall further up than you are.",
      "River flies, without stopping.",
      "Walk beside it for a while. It likes the company.",
      "Passed me on the way up. Said the view was fine.",
    ],
    stag: [
      "At the edge of the wood, just after you look away.",
      "Moss, dew, unclaimed umbrellas.",
      "Describe your star carefully. Colour helps.",
      "Got mine back! Also somebody else’s. Said nothing.",
    ],
    beetle: [
      "Halfway up a hill.",
      "A quick sandwich, one-handed.",
      "Offer to push. It will say no, and be glad you asked.",
      "I pushed. It is heavier than it looks from here.",
    ],
    octopus: [
      "At a desk on the sea floor, by the good lamp.",
      "Crab, ink, the corners of envelopes.",
      "Say you have post. Watch all eight arms stop.",
      "Whoever they are, please write back.",
    ],
    serpent: [
      "Around something. It could not say what.",
      "Mice, and its own tail on slow days.",
      "Tell it a secret. It will be thrilled to have one.",
      "It is guarding my bicycle. I did not ask.",
    ],
  };
  const book = $("codex"),
    ordinals =
      "First Second Third Fourth Fifth Sixth Seventh Eighth Ninth Tenth Eleventh Twelfth".split(
        " ",
      ),
    sheets = [book.querySelector(".sheet")],
    plates = [null];

  // A creature's constellation, drawn as an astronomer would have it
  function chart(canvas, creature) {
    const c = canvas.getContext("2d"),
      { path, stars } = trace(creature.name, creature.id),
      k = canvas.width / 430,
      at = ([x, y]) => [(x + 15) * k, (y + 15) * k];
    c.strokeStyle = c.fillStyle = "#2b1712";
    c.lineWidth = 2.4 * k;
    c.setLineDash([9 * k, 6 * k]);
    c.beginPath();
    path.forEach((p, i) => c[i ? "lineTo" : "moveTo"](...at(p)));
    c.stroke();
    c.setLineDash([]);
    for (const p of path) {
      c.beginPath();
      c.arc(...at(p), 4.4 * k, 0, 7);
      c.fill();
    }
    for (const s of stars) {
      const [x, y] = at([s.x, s.y]);
      c.fillStyle = "#f3dfae";
      c.fill(new Path2D(spark(x, y, 30 * k)));
      c.fillStyle = "#98301a";
      c.fill(new Path2D(spark(x, y, 24 * k)));
    }
  }

  list.forEach((creature, i) => {
    const [found, eats, meet, note] = lore[creature.id],
      sheet = make("article", "sheet"),
      left = make("div", "page verso"),
      right = make("div", "page recto"),
      figure = make("figure", "plate"),
      canvas = make("canvas", ""),
      facts = make("dl", "facts"),
      stars = make("canvas", "chart"),
      title = make("h3", "", `The ${creature.name}`);
    title.tabIndex = -1;
    sheet.setAttribute("aria-label", `The ${creature.name}`);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `A picture of the ${creature.name}`);
    stars.width = stars.height = 300;
    stars.setAttribute("aria-hidden", "true");
    figure.append(canvas);
    left.append(figure);
    for (const [term, text] of [
      ["Found", found],
      ["Eats", eats],
      ["If you meet one", meet],
    ])
      facts.append(make("dt", "", term), make("dd", "", text));
    right.append(
      make("p", "chapter", `The ${ordinals[i]} Creature`),
      title,
      make("p", `entry ${["red", "blue", "green"][i % 3]}`, creature.myth),
      facts,
      stars,
      make("p", "scrawl", note),
    );
    for (const [side, number] of [
      [left, i * 2 + 4],
      [right, i * 2 + 5],
    ]) {
      const folio = make("span", "folio", number);
      folio.setAttribute("aria-hidden", "true");
      side.append(folio);
    }
    sheet.append(left, right);
    book.append(sheet);
    sheets.push(sheet);
    plates.push(canvas);
  });

  const fonts = Promise.all(
    ["40px 'Berkshire Swash'", "20px 'IM Fell'"].map((f) =>
      document.fonts.load(f, "aK"),
    ),
  ).catch(() => {});
  const WIDE = 330;
  function plate(i, time) {
    const canvas = plates[i];
    if (!canvas) return;
    const k = Math.min(devicePixelRatio || 1, 2),
      w = Math.round(WIDE * k);
    if (canvas.width !== w) {
      canvas.width = w;
      canvas.height = Math.round(w / Card.RATIO);
    }
    const c = canvas.getContext("2d");
    c.setTransform(k, 0, 0, k, 0, 0);
    Card.draw(c, WIDE, { creature: list[i - 1], time });
  }
  const inked = new Set();
  async function ink(i) {
    if (!plates[i] || inked.has(i)) return;
    inked.add(i);
    await fonts;
    plate(i, 0);
    chart(sheets[i].querySelector(".chart"), list[i - 1]);
  }

  let current = 0,
    began = 0,
    seen = false,
    stirring = 0;
  const tabs = $("tabs"),
    back = $("page-back"),
    on = $("page-on");
  // On a phone the tabs are a row along the top, and this one comes first.
  const index = make("button", "index", "Contents");
  index.type = "button";
  index.addEventListener("click", () => turn(0));
  tabs.append(index);
  list.forEach((creature, i) => {
    const tab = make("button", "", creature.numeral);
    tab.type = "button";
    tab.style.setProperty("--field", creature.field);
    tab.setAttribute("aria-label", `The ${creature.name}`);
    tab.addEventListener("click", () => turn(i + 1));
    tabs.append(tab);
  });
  book
    .querySelectorAll("[data-page]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        turn(Number(button.dataset.page), true),
      ),
    );
  const title = (i) => (i ? `The ${list[i - 1].name}` : "Contents");
  function label() {
    sheets.forEach((sheet, i) => sheet.classList.toggle("on", i === current));
    [...tabs.children].forEach((tab, i) => {
      if (i === current) {
        tab.setAttribute("aria-current", "page");
        if (narrow.matches)
          tabs.scrollTo({
            left: tab.offsetLeft - tabs.clientWidth / 2 + 22,
            behavior: "smooth",
          });
      } else tab.removeAttribute("aria-current");
    });
    back.hidden = !current;
    on.hidden = current === sheets.length - 1;
    if (current) back.querySelector("span").textContent = title(current - 1);
    if (!on.hidden) on.querySelector("span").textContent = title(current + 1);
  }
  const flip = leaves(sheets, $("creatures"));
  async function turn(to, focus) {
    if (to === current || !sheets[to]) return;
    flip.settle();
    const from = current;
    // Whoever was reading the old page with a keyboard goes on to the new one.
    // So does whoever is on a corner that is about to go.
    const held = document.activeElement;
    focus ||=
      sheets[from].contains(held) ||
      (held === back && !to) ||
      (held === on && to === sheets.length - 1);
    // The drawing must be dry before the page is turned to it.
    await ink(to);
    if (current !== from) return;
    // From the foot of a long page there is no seeing the leaf turn, so it fades.
    const far =
      narrow.matches && $("creatures").getBoundingClientRect().top < -40;
    if (far && !calm.matches) {
      await book.animate([{ opacity: 1 }, { opacity: 0 }], 120).finished;
      if (current !== from) return;
    }
    current = to;
    began = performance.now();
    label();
    $("page-said").textContent = current
      ? `${title(current)}, ${current} of 12`
      : "Contents";
    if (focus)
      sheets[to].querySelector("h2, h3").focus({ preventScroll: true });
    // On a phone a new page starts at its top.
    if (far)
      $("creatures").scrollIntoView({ behavior: "instant", block: "start" });
    ink(to + 1);
    ink(to - 1);
    stir();
    if (!far) flip.turn(from, to);
    else if (!calm.matches)
      book.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 260,
        easing: "ease-out",
      });
  }
  back.addEventListener("click", () => turn(current - 1));
  on.addEventListener("click", () => turn(current + 1));
  $("creatures").addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    turn(current + step);
  });
  let grip = null;
  book.addEventListener("pointerdown", (event) => {
    grip =
      event.pointerType === "mouse" ? null : [event.clientX, event.clientY];
  });
  book.addEventListener("pointerup", (event) => {
    if (!grip) return;
    const x = event.clientX - grip[0],
      y = event.clientY - grip[1];
    grip = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4)
      turn(current + (x < 0 ? 1 : -1));
  });
  book.addEventListener("pointercancel", () => (grip = null));

  // The picture on the open page goes on living.
  const due = Scene.pacer();
  function live(now) {
    stirring = 0;
    if (!seen || !current || calm.matches || document.hidden) return;
    if (document.querySelector("dialog[open]"))
      return void setTimeout(stir, 500);
    if (due(now)) plate(current, (now - began) / 1000);
    stir();
  }
  function stir() {
    if (!stirring) stirring = requestAnimationFrame(live);
  }
  document.addEventListener("visibilitychange", stir);
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      if (!seen) return;
      ink(1);
      stir();
    },
    { rootMargin: "300px" },
  ).observe(book);
  label();

  // Whoever has had their card drawn is written on their creature's page.
  const guests = new Map();
  function sign(name) {
    const i =
      list.findIndex((c) => c.id === Creatures.creatureFor(name)?.id) + 1;
    if (!i) return;
    const names = guests.get(i) || [];
    if (names.includes(name)) return;
    guests.set(i, [...names, name].slice(-3));
    const page = sheets[i].querySelector(".recto");
    let line = page.querySelector(".visitor");
    if (!line) page.append((line = make("p", "scrawl visitor")));
    const all = guests.get(i);
    line.textContent = `${all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)} were` : `${name} was`} here.`;
    tabs.children[i].classList.add("signed");
  }
  function visit(name) {
    const to =
      list.findIndex((c) => c.id === Creatures.creatureFor(name)?.id) + 1;
    $("creatures").scrollIntoView({ behavior: "instant", block: "start" });
    // The book may be open there already.
    if (to === current)
      sheets[to].querySelector("h2, h3").focus({ preventScroll: true });
    else turn(to, true);
  }
  globalThis.Bestiary = { turn, leaves, sign, visit };
})();
