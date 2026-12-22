/* Poster studio: live preview, free download, and the paid print pack. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const { themes, sizes, freeSize, drawPoster } = Poster;
  const form = $("poster-form"),
    preview = $("poster-preview");
  const KEY = "print-pack-key";
  const forSale = Boolean(SHOP.checkoutUrl);
  // Link parameter names match the shared result links on the home page.
  const fields = {
    first: "text",
    second: "with",
    title: "title",
    message: "message",
    date: "date",
  };
  let theme = "midnight",
    unlocked = false,
    queued = false;
  try {
    unlocked = Boolean(localStorage.getItem(KEY));
  } catch {
    // Storage can be blocked. The key can still be entered on each visit.
  }

  for (const [id, item] of Object.entries(themes)) {
    const label = document.createElement("label");
    label.className = "swatch";
    const input = document.createElement("input");
    Object.assign(input, { type: "radio", name: "theme", value: id });
    const chip = document.createElement("span");
    chip.style.background = `radial-gradient(circle, ${item.disc} 0 44%, ${item.bg} 46%)`;
    label.append(input, chip, item.name);
    $("themes").append(label);
  }
  for (const [id, size] of Object.entries(sizes))
    $("print-size").add(
      new Option(`${size.name} (${size.w} × ${size.h} px)`, id),
    );

  const options = () => ({
    ...Object.fromEntries(Object.keys(fields).map((id) => [id, $(id).value])),
    theme,
  });

  async function loadFonts() {
    const text =
      Object.keys(fields)
        .map((id) => $(id).value)
        .join("") + "aA&";
    try {
      await Promise.all([
        document.fonts.load("500 40px Cormorant", text),
        document.fonts.load("600 40px Cormorant", text),
      ]);
    } catch {
      // Georgia is the fallback.
    }
  }

  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(async () => {
      queued = false;
      await loadFonts();
      const values = options();
      drawPoster(preview.getContext("2d"), preview.width, preview.height, {
        ...values,
        credit: !unlocked,
      });
      const names = [values.first, values.second]
        .map((s) => s.trim())
        .filter(Boolean);
      preview.setAttribute(
        "aria-label",
        `Poster preview for ${names.join(" and ") || "no name yet"}, ${themes[theme].name} theme.`,
      );
      const params = new URLSearchParams();
      for (const [id, name] of Object.entries(fields))
        if (values[id].trim()) params.set(name, values[id].trim());
      params.set("theme", theme);
      // Keep the design in the fragment, so refreshing the page does not lose it.
      history.replaceState(null, "", `#${params}`);
    });
  }

  function read() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (location.hash.includes("="))
      for (const [id, name] of Object.entries(fields))
        $(id).value = (params.get(name) || "").slice(0, $(id).maxLength);
    if (Object.hasOwn(themes, params.get("theme") || ""))
      theme = params.get("theme");
    form.elements.theme.value = theme;
    update();
  }

  function showAccess() {
    $("print-pack").hidden = !forSale && !unlocked;
    $("buy").hidden = unlocked;
    $("print").hidden = !unlocked;
    document
      .querySelectorAll("[data-for-sale]")
      .forEach((el) => (el.hidden = !forSale));
    document
      .querySelectorAll("[data-price]")
      .forEach((el) => (el.textContent = SHOP.price));
    if (forSale) $("checkout").href = SHOP.checkoutUrl;
  }

  async function save(size, credit, button) {
    if (!$("first").value.trim() && !$("second").value.trim()) {
      $("poster-status").textContent = "Enter a name first.";
      $("first").focus();
      return;
    }
    button.disabled = true;
    $("poster-status").textContent = "Drawing your poster…";
    await loadFonts();
    const output = document.createElement("canvas");
    output.width = size.w;
    output.height = size.h;
    let blob = null;
    try {
      drawPoster(output.getContext("2d"), size.w, size.h, {
        ...options(),
        credit,
      });
      blob = await new Promise((done) => output.toBlob(done, "image/png"));
    } catch {
      // Reported below, together with an empty export.
    }
    output.width = output.height = 0;
    button.disabled = false;
    if (!blob) {
      $("poster-status").textContent =
        "This device could not draw that size. Try a computer, or a smaller size.";
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `star-poster-${size.w}x${size.h}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    $("poster-status").textContent = "Saved to your browser downloads.";
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", (event) => {
    if (event.target.name === "theme") theme = event.target.value;
    update();
  });
  $("free-download").addEventListener("click", (e) =>
    save(freeSize, true, e.currentTarget),
  );
  $("print-download").addEventListener("click", (e) =>
    save(sizes[$("print-size").value], false, e.currentTarget),
  );
  $("unlock-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const key = $("license-key").value.trim(),
      button = $("unlock-form").querySelector("button");
    button.disabled = true;
    $("unlock-status").textContent = "Checking your key…";
    try {
      const response = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (!response.ok) throw new Error("unavailable");
      if ((await response.json()).valid) {
        unlocked = true;
        try {
          localStorage.setItem(KEY, key);
        } catch {
          // Unlocked for this visit only.
        }
        $("unlock-status").textContent = "";
        showAccess();
        update();
        $("poster-status").textContent =
          "Print pack unlocked. Choose a size to download.";
        $("print-size").focus();
      } else
        $("unlock-status").textContent =
          "That key did not work. Copy it exactly from your receipt email.";
    } catch {
      $("unlock-status").textContent =
        "The key could not be checked just now. Your purchase is safe. Try again in a minute.";
    }
    button.disabled = false;
  });
  addEventListener("hashchange", read);
  showAccess();
  read();
})();
