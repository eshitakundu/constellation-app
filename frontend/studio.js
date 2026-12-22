/* Star map studio: live preview and print downloads. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { themes, layouts, sizes, pixels, drawPoster, pdfFromJpeg } = Poster;
  const form = $("poster-form"),
    preview = $("poster-preview");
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

  function radio(group, id, name, extra) {
    const label = document.createElement("label");
    label.className = "swatch";
    const input = document.createElement("input");
    Object.assign(input, { type: "radio", name: group, value: id });
    label.append(input, ...(extra ? [extra] : []), name);
    return label;
  }
  for (const [id, item] of Object.entries(layouts)) {
    const label = radio("layout", id, item.name);
    const note = document.createElement("small");
    note.textContent = item.note;
    label.append(note);
    $("layouts").append(label);
  }
  for (const [id, item] of Object.entries(themes)) {
    const chip = document.createElement("span");
    chip.style.background = `radial-gradient(circle, ${item.disc} 0 44%, ${item.bg} 46%)`;
    $("themes").append(radio("theme", id, item.name, chip));
  }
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
        const plain = (s) =>
          s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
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
    const starts = [],
      inside = [];
    for (const place of places) {
      if (place.search.startsWith(q)) starts.push(place);
      else if (place.search.includes(q)) inside.push(place);
      if (starts.length === limit) break;
    }
    return [...starts, ...inside].slice(0, limit);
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
    if (!value.date || !value.place) return null;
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
      time: value.time || "21:00",
    };
  }

  const usesSky = () => state.layout !== "names";
  function options() {
    const values = Object.fromEntries(
      Object.keys(fields).map((id) => [id, $(id).value]),
    );
    const nights =
      usesSky() && skyData
        ? nightInputs
            .slice(0, state.layout === "nights" ? 3 : 1)
            .map(resolveNight)
        : [];
    const good = nights.filter((n) => n?.sky);
    let auto = "";
    if (good.length && state.layout !== "nights") {
      const [n] = good;
      auto = `${n.where} · ${n.when} · ${n.time}`;
    }
    $("line").placeholder = auto || "14 February 2027";
    return {
      ...values,
      line: values.line.trim() || auto,
      layout: state.layout,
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
    if (!good.length) return "Add a date and a place to draw the sky.";
    if (state.layout === "nights")
      return good.length < 2
        ? "Add a second date to join two nights together."
        : "";
    const [n] = good;
    const notes = [`Sky over ${n.place.label || n.where}.`];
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
      Object.keys(fields)
        .map((id) => $(id).value)
        .join("") + "aA&°·";
    try {
      await Promise.all(
        [500, 600].map((w) => document.fonts.load(`${w} 40px Cormorant`, text)),
      );
    } catch {
      // Georgia is the fallback.
    }
  }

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
          $("sky-status").textContent =
            "The star data did not load. Check your connection and refresh the page.";
          return;
        }
      }
      await loadFonts();
      const values = options();
      if (usesSky()) $("sky-status").textContent = describe(values.nights);
      drawPoster(preview.getContext("2d"), preview.width, preview.height, {
        ...values,
      });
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
          nightFields.forEach(
            (name) =>
              inputs[name].value.trim() &&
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
    const values = options();
    if (usesSky() && !values.nights.some((n) => n?.sky)) {
      $("poster-status").textContent = "Add a date and a place first.";
      nightInputs[0].date.focus();
      return;
    }
    if (
      state.layout === "names" &&
      !values.first.trim() &&
      !values.second.trim()
    ) {
      $("poster-status").textContent = "Enter a name first.";
      $("first").focus();
      return;
    }
    const { w, h } = pixels(sizes[id]);
    const pdf = $("print-format").value === "pdf" && !sizes[id].pixels;
    button.disabled = true;
    $("poster-status").textContent = "Drawing your poster…";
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

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", async (event) => {
    const { name, value, dataset } = event.target;
    if (name === "theme" || name === "layout") state[name] = value;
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
  addEventListener("hashchange", read);
  read();
})();
