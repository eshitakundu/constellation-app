/* Star map studio: live preview and print downloads. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { themes, layouts, sizes, pixels, drawPoster, pdfFromJpeg } = Poster;
  const form = $("poster-form"),
    preview = $("poster-preview"),
    ghost = $("poster-ghost");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // Link parameter names match the shared result links on the home page.
  const fields = {
    first: "text",
    second: "with",
    title: "title",
    message: "message",
    line: "date",
  };
  const nightFields = ["label", "date", "time", "place"];
  const state = { layout: "sky", theme: "midnight" };
  let queued = false,
    skyData = null,
    places = null,
    loading = null;
  const cache = new Map();
  const noData =
    "The star data did not load. Check your connection and refresh the page.";

  function radio(group, id, name, extra) {
    const label = document.createElement("label");
    label.className = "swatch";
    const input = document.createElement("input");
    Object.assign(input, { type: "radio", name: group, value: id });
    label.append(input, ...(extra ? [extra] : []), name);
    return label;
  }
  // Every choice is shown as a small copy of your own poster.
  const thumbs = [];
  function rack(group, items, into) {
    for (const [id, item] of Object.entries(items)) {
      const canvas = document.createElement("canvas");
      canvas.width = 208;
      canvas.height = 260;
      thumbs.push({ group, id, canvas });
      $(into).append(radio(group, id, item.name, canvas));
    }
  }
  rack("layout", layouts, "layouts");
  rack("theme", themes, "themes");
  for (const [id, size] of Object.entries(sizes)) {
    const { w, h, dpi } = pixels(size);
    $("print-size").add(
      new Option(
        `${size.name} (${size.pixels ? `${w} × ${h} px` : `${dpi} dpi`})`,
        id,
      ),
    );
  }
  const nightInputs = [...document.querySelectorAll(".night")].map((box) =>
    Object.fromEntries(
      nightFields.map((name) => [
        name,
        box.querySelector(`[data-night="${name}"]`),
      ]),
    ),
  );

  // The star and city files load once, and only when a real sky is needed.
  function loadData() {
    loading ??= Promise.all(
      ["data/sky.json", "data/cities.json"].map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(url);
        return response.json();
      }),
    )
      .then(([sky, cities]) => {
        skyData = sky;
        // Letters that do not come apart into a plain one and an accent.
        const letters = { ø: "o", ł: "l", đ: "d", ð: "d", ı: "i", æ: "ae" };
        const plain = (s) =>
          s
            .normalize("NFD")
            .replace(/\p{M}/gu, "")
            .toLowerCase()
            .replace(/[øłđðıæ]/g, (x) => letters[x])
            .replace(/’/g, "'");
        places = cities.cities.map(([label, lat, lng, zone]) => ({
          label,
          lat,
          lng,
          zone: cities.zones[zone],
          search: plain(label),
        }));
        places.plain = plain;
      })
      .catch((error) => {
        loading = null;
        throw error;
      });
    return loading;
  }

  function matches(text, limit = 8) {
    const q = places.plain(text.trim());
    if (q.length < 2) return [];
    // A whole name comes first, or Porto would find Porto Alegre.
    const whole = [],
      starts = [],
      inside = [];
    for (const place of places) {
      if (place.search.startsWith(`${q},`)) whole.push(place);
      else if (place.search.startsWith(q)) starts.push(place);
      else if (place.search.includes(q)) inside.push(place);
    }
    return [...whole, ...starts, ...inside].slice(0, limit);
  }
  function findPlace(text) {
    const point = text.match(
      /^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/,
    );
    if (point) {
      const lat = Number(point[1]),
        lng = Number(point[2]);
      if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
      // Coordinates borrow the clock of the nearest listed city.
      let best = Infinity,
        zone = "UTC";
      for (const p of places) {
        const east =
          (((p.lng - lng + 540) % 360) - 180) * Math.cos((lat * Math.PI) / 180);
        const d = (p.lat - lat) ** 2 + east ** 2;
        if (d < best) [best, zone] = [d, p.zone];
      }
      return { label: "", lat, lng, zone };
    }
    return matches(text, 1)[0] || null;
  }

  const longDate = (date) =>
    new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  const degrees = (n, plus, minus) =>
    `${Math.abs(n).toFixed(2)}° ${n < 0 ? minus : plus}`;

  function resolveNight(inputs) {
    const value = Object.fromEntries(
      nightFields.map((name) => [name, inputs[name].value.trim()]),
    );
    if (!value.date || !value.place)
      return { missing: value.date ? "place" : "date" };
    const place = findPlace(value.place);
    const when = place && Sky.zonedDate(value.date, value.time, place.zone);
    if (!place || !when || Number.isNaN(when.getTime()))
      return { failed: value.place };
    const id = `${when.getTime()}|${place.lat}|${place.lng}`;
    if (!cache.has(id)) {
      if (cache.size > 12) cache.clear();
      cache.set(id, Sky.skyAt(when, place.lat, place.lng, skyData));
    }
    const where = place.label
      ? place.label.split(",")[0]
      : `${degrees(place.lat, "N", "S")}  ${degrees(place.lng, "E", "W")}`;
    return {
      sky: cache.get(id),
      label: value.label,
      when: longDate(value.date),
      where,
      place,
      at: when.getTime(),
      time: value.time || "21:00",
    };
  }

  const usesSky = (layout = state.layout) =>
    layout !== "names" && layout !== "print";
  function options(layout = state.layout) {
    const values = Object.fromEntries(
      Object.keys(fields).map((id) => [id, $(id).value]),
    );
    const nights =
      usesSky(layout) && skyData
        ? nightInputs.slice(0, layout === "nights" ? 3 : 1).map(resolveNight)
        : [];
    const good = nights.filter((n) => n?.sky);
    let auto = "";
    if (good.length && layout !== "nights") {
      const [n] = good;
      auto = `${n.where} · ${n.when} · ${n.time}`;
    }
    if (layout === state.layout)
      $("line").placeholder = auto || "14 February 2027";
    return {
      ...values,
      line: values.line.trim() || auto,
      layout,
      theme: state.theme,
      lines: $("show-lines").checked,
      planets: $("show-planets").checked,
      nights,
    };
  }

  function describe(nights) {
    const failed = nights.find((n) => n?.failed);
    if (failed)
      return `“${failed.failed}” was not found. Try the nearest larger city, or type coordinates such as 48.86, 2.35.`;
    const good = nights.filter((n) => n?.sky);
    if (nights[0]?.missing || !good.length)
      return `Add a ${nights[0]?.missing || "date"} to draw the sky.`;
    const notes = [];
    if (nights.some((n, i) => n?.sky && !nightInputs[i].date.validity.valid))
      notes.push("This map is only accurate from 1900 to 2100.");
    if (state.layout === "nights") {
      if (good.length < 2)
        notes.push("Add a second date to join two nights together.");
      return notes.join(" ");
    }
    const [n] = good;
    notes.unshift(`Sky over ${n.place.label || n.where}.`);
    if (n.sky.sunAltitude > -6)
      notes.push(
        "The Sun was up or only just down then, so these stars were hidden by daylight.",
      );
    if (n.sky.moon)
      notes.push(`Moon ${Math.round(n.sky.moon.lit * 100)}% lit.`);
    return notes.join(" ");
  }

  async function loadFonts() {
    const text =
      [...Object.keys(fields).map($), ...nightInputs.map((n) => n.label)]
        .map((input) => input.value)
        .join("") + "aA&°·";
    try {
      await Promise.all(
        [
          '400 40px "Berkshire Swash"',
          '400 40px "IM Fell"',
          "600 40px Cormorant",
        ].map((font) => document.fonts.load(font, text)),
      );
    } catch {
      // Georgia is the fallback.
    }
    await Poster.load();
  }

  // Redraw the small copies after typing stops, one at a time so nothing stutters.
  let waiting = 0,
    round = 0;
  function drawThumbs() {
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      const mine = ++round,
        list = thumbs.filter(
          (t) => t.group === "layout" || !$("step-look").hidden,
        );
      const next = () => {
        const thumb = list.shift();
        if (!thumb || mine !== round) return;
        const { group, id, canvas } = thumb,
          values = options(group === "layout" ? id : undefined);
        drawPoster(canvas.getContext("2d"), canvas.width, canvas.height, {
          ...values,
          ...(group === "theme" ? { theme: id } : {}),
          small: true,
        });
        requestAnimationFrame(next);
      };
      next();
    }, 220);
  }

  /* The poster changes in one of two ways. A new design or colour fades in while
     the frame swings on its nail. A new night turns the sky until it gets there. */
  let shown = null,
    turning = 0,
    fading = null,
    swing = null;
  const paint = (values) =>
    drawPoster(preview.getContext("2d"), preview.width, preview.height, values);
  function show(values) {
    const mine = ++turning,
      look = `${values.layout}|${values.theme}`,
      [night] = values.nights,
      before = shown;
    shown = { look, at: night?.at, place: night?.place };
    if (!before || still.matches) return paint(values);
    if (before.look !== look) {
      // Whatever is on the wall now, even halfway through a change, fades out.
      const held = document.createElement("canvas"),
        c = held.getContext("2d"),
        part = Number(getComputedStyle(ghost).opacity);
      held.width = preview.width;
      held.height = preview.height;
      c.drawImage(preview, 0, 0);
      if (fading?.playState === "running") {
        c.globalAlpha = part;
        c.drawImage(ghost, 0, 0, held.width, held.height);
      }
      ghost.width = held.width;
      ghost.height = held.height;
      ghost.getContext("2d").drawImage(held, 0, 0);
      fading?.cancel();
      fading = ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 420,
        easing: "ease-in-out",
      });
      // The frame is knocked at the same moment, and swings from where it is.
      const from = getComputedStyle($("hang")).transform;
      swing?.cancel();
      swing = $("hang").animate(
        [
          { transform: from === "none" ? "rotate(0deg)" : from, offset: 0 },
          { transform: "rotate(1.6deg)", offset: 0.14 },
          { transform: "rotate(-1deg)", offset: 0.38 },
          { transform: "rotate(0.5deg)", offset: 0.64 },
          { transform: "rotate(-0.2deg)", offset: 0.84 },
          { transform: "rotate(0deg)", offset: 1 },
        ].map((k) => ({ ...k, easing: "ease-in-out" })),
        { duration: 1100 },
      );
      return paint(values);
    }
    const moved =
      night?.sky &&
      before.at &&
      values.nights.length === 1 &&
      (before.at !== night.at || before.place !== night.place);
    if (!moved) return paint(values);
    // Three hours of sky, slowing down as it arrives
    const back = night.at > before.at ? -3 : 3,
      started = performance.now();
    const step = (now) => {
      if (mine !== turning) return;
      const t = Math.min(1, (now - started) / 1000);
      if (t >= 1) return paint(values);
      const began = performance.now(),
        when = new Date(night.at + back * (1 - t) ** 3 * 3600000);
      paint({
        ...values,
        nights: [
          {
            ...night,
            sky: Sky.skyAt(when, night.place.lat, night.place.lng, skyData),
          },
        ],
      });
      // Too slow to look like turning, so go straight to the answer.
      if (performance.now() - began > 60) return paint(values);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Three steps. Arrow keys move between them, as in any set of tabs.
  const steps = ["night", "words", "look"],
    tab = (name) => $(`tab-${name}`);
  function open(name, focus) {
    for (const step of steps) {
      const on = step === name;
      tab(step).setAttribute("aria-selected", on);
      tab(step).tabIndex = on ? 0 : -1;
      $(`step-${step}`).hidden = !on;
    }
    if (focus) tab(name).focus();
    if (name === "look") drawThumbs();
  }
  steps.forEach((name, i) => {
    tab(name).addEventListener("click", () => open(name));
    tab(name).addEventListener("keydown", (event) => {
      const to = {
        ArrowRight: (i + 1) % 3,
        ArrowLeft: (i + 2) % 3,
        Home: 0,
        End: 2,
      }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      open(steps[to], true);
    });
  });
  document
    .querySelectorAll("[data-next]")
    .forEach((button) =>
      button.addEventListener("click", () => open(button.dataset.next, true)),
    );

  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(async () => {
      queued = false;
      document
        .querySelectorAll("[data-show]")
        .forEach(
          (el) =>
            (el.hidden = !el.dataset.show.split(" ").includes(state.layout)),
        );
      if (usesSky()) {
        try {
          await loadData();
        } catch {
          $("sky-status").textContent = noData;
          return;
        }
      }
      // The small copies want a sky too, but nothing waits for it.
      else if (!skyData) loadData().then(drawThumbs, () => {});
      // A name's stars are the same ones as on its card.
      await Stars.ready();
      await loadFonts();
      const values = options();
      // Never print somebody a sky they did not ask for: a bad night stops everything until it is right.
      const wrong = usesSky()
        ? values.nights.findIndex((n, i) => n?.failed || (!i && n?.missing))
        : -1;
      if (usesSky()) $("sky-status").textContent = describe(values.nights);
      nightInputs.forEach((inputs, i) =>
        nightFields.forEach((name) =>
          inputs[name].setAttribute(
            "aria-invalid",
            i === wrong && name === (values.nights[i].missing || "place"),
          ),
        ),
      );
      $("sky-status").classList.toggle("wrong", wrong >= 0);
      $("wall").classList.toggle("wrong", wrong >= 0);
      $("no-sky").hidden = wrong < 0;
      $("download").disabled = wrong >= 0;
      if (wrong >= 0) {
        const bad = values.nights[wrong];
        $("no-sky").textContent = bad.failed
          ? `We could not find ${bad.failed}`
          : `This poster needs a ${bad.missing}`;
        return;
      }
      show(values);
      drawThumbs();
      // A phone screen has no size in inches, so it has no PDF.
      const format = $("print-format"),
        flat = Boolean(sizes[$("print-size").value].pixels);
      format.options[1].disabled = flat;
      if (flat) format.value = "png";
      $("order").textContent =
        `${layouts[state.layout].name}, ${sizes[$("print-size").value].name}`;
      const names = [values.first, values.second]
        .map((s) => s.trim())
        .filter(Boolean)
        .join(" and ");
      preview.setAttribute(
        "aria-label",
        `Poster preview: ${layouts[state.layout].name}${names ? ` for ${names}` : ""}, ${themes[state.theme].name} colours. ${values.line}`,
      );
      const params = new URLSearchParams({
        layout: state.layout,
        theme: state.theme,
      });
      for (const [id, name] of Object.entries(fields))
        if ($(id).value.trim()) params.set(name, $(id).value.trim());
      if (usesSky())
        nightInputs.forEach((inputs, i) =>
          // Empty ones too, or a cleared night comes back when the link opens.
          nightFields.forEach((name) =>
            params.set(`${name}${i + 1}`, inputs[name].value.trim()),
          ),
        );
      if (!$("show-lines").checked) params.set("lines", "0");
      if (!$("show-planets").checked) params.set("planets", "0");
      // Keep the design in the fragment, so refreshing the page does not lose it.
      history.replaceState(null, "", `#${params}`);
    });
  }

  function read() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (location.hash.includes("=")) {
      for (const [id, name] of Object.entries(fields))
        $(id).value = (params.get(name) || "").slice(0, $(id).maxLength);
      nightInputs.forEach((inputs, i) =>
        nightFields.forEach((name) => {
          const value = params.get(`${name}${i + 1}`);
          if (value !== null) inputs[name].value = value.slice(0, 80);
        }),
      );
      $("show-lines").checked = params.get("lines") !== "0";
      $("show-planets").checked = params.get("planets") !== "0";
      // A result link from the home page holds names and nothing else.
      state.layout = Object.hasOwn(layouts, params.get("layout") || "")
        ? params.get("layout")
        : params.has("text")
          ? "names"
          : "sky";
      if (Object.hasOwn(themes, params.get("theme") || ""))
        state.theme = params.get("theme");
    }
    ownTitle = $("title").value !== titles[state.layout];
    skipNight();
    form.elements.layout.value = state.layout;
    form.elements.theme.value = state.theme;
    update();
  }

  function offer(blob, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  async function save(id, button) {
    if (usesSky())
      try {
        await loadData();
      } catch {
        $("poster-status").textContent = noData;
        return;
      }
    const values = options();
    if (usesSky() && !values.nights.some((n) => n?.sky)) {
      $("poster-status").textContent = "Add a date and a place first.";
      open("night");
      nightInputs[0][nightInputs[0].date.value ? "place" : "date"].focus();
      return;
    }
    if (!usesSky() && !values.first.trim() && !values.second.trim()) {
      $("poster-status").textContent = "Enter a name first.";
      open("words");
      $("first").focus();
      return;
    }
    const { w, h } = pixels(sizes[id]);
    const pdf = $("print-format").value === "pdf" && !sizes[id].pixels;
    button.disabled = true;
    $("poster-status").textContent = "Drawing your poster…";
    await Stars.ready();
    await loadFonts();
    const output = document.createElement("canvas");
    output.width = w;
    output.height = h;
    let blob = null;
    try {
      drawPoster(output.getContext("2d"), w, h, values);
      blob = await new Promise((done) =>
        output.toBlob(done, pdf ? "image/jpeg" : "image/png", 0.95),
      );
      if (pdf && blob)
        blob = new Blob(
          pdfFromJpeg(
            new Uint8Array(await blob.arrayBuffer()),
            w,
            h,
            sizes[id].w,
            sizes[id].h,
          ),
          { type: "application/pdf" },
        );
    } catch {
      blob = null;
    }
    output.width = output.height = 0;
    button.disabled = false;
    if (!blob) {
      $("poster-status").textContent =
        "This device could not draw that size. Try a computer, or a smaller size.";
      return;
    }
    offer(blob, `star-map-${id}.${pdf ? "pdf" : "png"}`);
    $("poster-status").textContent = "Saved to your browser downloads.";
  }

  // Each design suggests its own title until somebody writes one.
  const titles = {
    sky: "The night we met",
    names: "Written in the stars",
    both: "Under this sky",
    nights: "Three nights",
    print: "",
  };
  let ownTitle = false;
  // A design made only of names has no night to fill in.
  function skipNight() {
    if (!usesSky() && !$("step-night").hidden) open("words");
  }
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", async (event) => {
    const { id, name, value, dataset } = event.target;
    if (id === "title") ownTitle = true;
    // “Saved”, or “Enter a name first”, was about the poster before this change.
    $("poster-status").textContent = "";
    if (name === "theme" || name === "layout") state[name] = value;
    if (name === "layout") {
      if (!ownTitle) $("title").value = titles[value];
      skipNight();
    }
    if (dataset.night === "place") {
      try {
        await loadData();
        $("places").replaceChildren(
          ...matches(value).map((p) => new Option(p.label)),
        );
      } catch {
        // update() reports the problem.
      }
    }
    update();
  });
  $("download").addEventListener("click", (e) =>
    save($("print-size").value, e.currentTarget),
  );
  // On a phone the poster is pinned small above the form, and grows when asked.
  const enlarge = () => {
    const on = $("wall").classList.toggle("large");
    $("look-up").textContent = on ? "Shrink" : "Enlarge";
    $("look-up").setAttribute("aria-pressed", on);
  };
  $("look-up").addEventListener("click", enlarge);
  $("hang").addEventListener("click", () => {
    if (getComputedStyle($("look-up")).display !== "none") enlarge();
  });
  addEventListener("hashchange", read);
  read();
})();
