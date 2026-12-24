/* The hill. A hand-coloured wood engraving: the sky is one carved field of lines (WebGL2, or cut by
   hand on a 2D canvas), the land and everybody on it is painted once, and then only moved.
   Scene mounts itself. See Scene.sky for stills and Scene.edges for the borders between places. */
(function (root) {
  "use strict";
  const { P, write, rng, ramp, cut, Bins, form, limb } = root.Engrave;
  const INK = "#06121d";
  const FOX = [
      "#3a1420",
      "#7c2a22",
      "#b8432a",
      "#dd6535",
      "#f39a54",
      "#ffd79a",
    ],
    CREAM = ["#7a5a54", "#b99478", "#e6cda2", "#fbebc6", "#fff8e2"],
    SCARF = ["#1d4a4c", "#2f7a74", "#63aa95", "#b9dcb8"],
    STONE = ["#0b1c2c", "#17364a", "#2b5866", "#5c8a86", "#a9bf9f", "#f3dfae"],
    COPPER = ["#0e2f35", "#1c5a58", "#3b8d7e", "#8cc3a0", "#e6efc4"],
    BRASS = ["#4a2415", "#8f4f1f", "#cf8a34", "#f4c566", "#fff0bd"],
    BARK = ["#06121d", "#0d2430", "#21404a", "#56736c", "#c9b98a"],
    LEAF = ["#071a22", "#0c2d33", "#17494a", "#2f7365", "#86ab7c", "#dcd59b"];
  const sm = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  const line = (c, d, w, col) => {
    c.strokeStyle = col || INK;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = "round";
    c.stroke(P(d));
  };
  const dot = (c, d, col) => {
    c.fillStyle = col;
    c.fill(P(d));
  };

  function fox(c, o = {}) {
    const has = (part) => !o.part || o.part === part;
    const light = o.light || [0.35, -0.8, 0.42],
      warm = o.warm;
    const E = { light, edge: 1.5, ink: INK, rim: "#ffe9b8", warm };
    if (has("tail")) {
      // up like a question mark
      form(
        c,
        "M-34 -6C-66 2 -146 8 -164 -32C-178 -68 -158 -104 -122 -128C-128 -104 -112 -92 -108 -74C-104 -54 -112 -36 -88 -32C-74 -30 -60 -36 -34 -46Z",
        {
          ...E,
          box: [-180, -130, 150, 140],
          inks: FOX,
          gap: 2.6,
          len: 17,
          wide: 1.5,
          mess: 0.3,
          flow: (x, y) => {
            const t = sm(-60, -150, x);
            return Math.PI + 0.1 + t * 1.25 + sm(-60, -120, y) * 0.75;
          },
        },
      );
      c.save();
      c.clip(
        new Path2D(
          "M-190 -92L-172 -84L-160 -96L-148 -80L-136 -92L-126 -78L-114 -90L-100 -80V-140H-190Z",
        ),
      );
      form(
        c,
        "M-34 -6C-66 2 -146 8 -164 -32C-178 -68 -158 -104 -122 -128C-128 -104 -112 -92 -108 -74C-104 -54 -112 -36 -88 -32C-74 -30 -60 -36 -34 -46Z",
        {
          ...E,
          box: [-180, -130, 150, 140],
          inks: CREAM,
          base: 0.35,
          gap: 2.4,
          len: 14,
          wide: 1.4,
          flow: () => -1.0,
        },
      );
      c.restore();
    }
    if (has("body")) {
      const body =
        "M24 -122C44 -106 50 -84 45 -60C41 -40 39 -24 40 -9C48 -9 58 -7 58 0H-58C-84 -6 -86 -42 -66 -68C-50 -90 -34 -108 -24 -128Z";
      form(c, body, {
        ...E,
        box: [-90, -130, 150, 132],
        inks: FOX,
        gap: 2.5,
        len: 15,
        wide: 1.4,
        flow: (x, y) =>
          1.9 - sm(-60, 40, x) * 0.55 + sm(-60, -10, y) * (x < 0 ? 0.35 : -0.1),
        tone: (x, y) => (x > 8 && x < 24 && y > -52 ? -0.35 : 0),
      });
      // bib
      form(
        c,
        "M24 -122C44 -106 50 -84 45 -60C44 -50 42 -42 41 -34C34 -44 30 -54 20 -62C24 -74 14 -82 12 -96C8 -104 6 -110 2 -116Z",
        {
          ...E,
          edge: 0,
          box: [0, -124, 52, 92],
          inks: CREAM,
          base: 0.4,
          gap: 2.3,
          len: 13,
          wide: 1.4,
          flow: (x) => 1.75 - x * 0.006,
        },
      );
      // haunch and feet
      form(
        c,
        "M2 -7C18 -8 24 -5 24 0H-54C-80 0 -84 -30 -70 -48C-54 -68 -22 -66 -8 -46C2 -32 2 -18 -6 -8Z",
        {
          ...E,
          box: [-86, -66, 112, 68],
          inks: FOX,
          gap: 2.4,
          len: 14,
          wide: 1.4,
          edge: 1.2,
          flow: (x, y) => 2.5 - (x + 80) * 0.021 + (y + 60) * 0.012,
        },
      );
      form(
        c,
        "M20 -40C22 -26 22 -12 22 -2C22 0 24 0 28 0H56C58 -7 48 -10 40 -10C39 -24 41 -34 43 -46Z",
        {
          ...E,
          edge: 0,
          box: [18, -48, 42, 48],
          inks: ["#1c0f1c", "#3a1420", "#7c2a22", "#b8432a", "#dd6535"],
          gap: 2,
          len: 12,
          wide: 1.3,
          flow: () => 1.6,
        },
      );
      line(
        c,
        "M21 -44C23 -26 22 -12 22 -1M34 -5v4M42 -6v5M8 -4v3M15 -4v3",
        1.3,
      );
    }
    // scarf tails on the wind
    for (const [pts, i] of [
      [
        [
          [-18, -112],
          [-44, -108],
          [-66, -122],
          [-88, -122],
          [-110, -108],
        ],
        0,
      ],
      [
        [
          [-18, -118],
          [-40, -124],
          [-60, -142],
          [-84, -144],
          [-104, -134],
        ],
        1,
      ],
    ]) {
      if (!has("scarf" + i)) continue;
      const q = [];
      for (let t = 0; t <= 1.001; t += 0.05) {
        const f = t * 4,
          k = Math.min(3, f | 0),
          u = f - k,
          s = u * u * (3 - 2 * u);
        q.push([
          pts[k][0] + (pts[k + 1][0] - pts[k][0]) * u,
          pts[k][1] + (pts[k + 1][1] - pts[k][1]) * s,
        ]);
      }
      const d = limb(q, 6, 10);
      form(c, d, {
        ...E,
        box: [-122, -160, 108, 66],
        inks: SCARF,
        gap: 2.4,
        len: 12,
        wide: 1.2,
        flow: () => Math.PI,
        edge: 1.4,
        rim: null,
      });
      for (const k of [0.42, 0.62, 0.8]) {
        const a = q[Math.round(k * 20)];
        line(c, `M${a[0]} ${a[1] - 8}L${a[0] - 2} ${a[1] + 8}`, 3, "#f0c667");
      }
      const e = q[20];
      for (let j = -3; j < 4; j++)
        line(
          c,
          `M${e[0]} ${e[1] + j * 3}l-9 ${j}`,
          1.3,
          i ? "#b9dcb8" : "#63aa95",
        );
    }
    if (has("head") || has("ear")) {
      c.save();
      c.translate(2, -138);
      c.rotate(o.tilt ?? -0.46);
      if (has("head")) {
        form(c, "M4 -34C2 -58 12 -78 24 -88C30 -70 30 -50 22 -30Z", {
          ...E,
          box: [0, -90, 34, 62],
          inks: ["#1c0f1c", "#4a1a20", "#7c2a22", "#b8432a", "#dd6535"],
          gap: 2,
          len: 10,
          wide: 1.2,
          flow: () => 1.5,
        });
        form(
          c,
          "M-32 6C-41 -10 -36 -28 -21 -37C-6 -45 12 -43 23 -32C31 -22 46 -17 63 -11C71 -8 73 0 67 5C56 10 45 12 35 17C27 25 18 28 12 40C4 34 2 36 -6 38C-8 30 -14 30 -22 28C-22 20 -28 16 -32 6Z",
          {
            ...E,
            box: [-42, -46, 114, 88],
            inks: FOX,
            gap: 2.2,
            len: 12,
            wide: 1.3,
            flow: (x, y) =>
              Math.PI + 0.22 - sm(10, -30, x) * 0.7 + (y > 0 ? -0.5 : 0),
            rim: "#fff0c4",
          },
        );
        form(
          c,
          "M67 5C54 4 42 -4 30 -4C16 -4 10 6 -2 10C-12 14 -22 10 -29 13C-26 18 -22 21 -22 28C-14 30 -8 30 -6 38C2 36 4 34 12 40C18 28 27 25 35 17C45 12 56 10 67 5Z",
          {
            ...E,
            edge: 0,
            box: [-30, -6, 98, 48],
            inks: CREAM,
            base: 0.42,
            gap: 2.1,
            len: 11,
            wide: 1.3,
            flow: (x) => 2.6 - sm(-20, 60, x) * -0.4,
            rim: null,
          },
        );
      }
      if (has("ear")) {
        form(
          c,
          "M-27 -30C-38 -56 -33 -80 -21 -96C-6 -82 6 -60 5 -38C-6 -44 -18 -40 -27 -30Z",
          {
            ...E,
            box: [-38, -98, 46, 70],
            inks: FOX,
            gap: 2,
            len: 12,
            wide: 1.2,
            flow: () => 1.4,
          },
        );
        form(
          c,
          "M-19 -42C-25 -58 -24 -72 -20 -82C-10 -70 -4 -56 -3 -42C-8 -44 -14 -44 -19 -42Z",
          {
            light,
            box: [-26, -84, 24, 44],
            inks: ["#1c0f1c", "#3a1420", "#6b2a30", "#c98d74"],
            gap: 1.8,
            len: 11,
            wide: 1,
            flow: () => 1.35,
          },
        );
      }
      if (has("head")) {
        dot(c, "M12 -12C15 -22 28 -24 34 -13C28 -7 18 -6 12 -12Z", INK);
        dot(c, "M17 -13C19 -19 27 -20 30 -13C26 -10 20 -10 17 -13Z", "#f4c566");
        dot(c, "M28 -15a4.4 4.4 0 1 1-8.8 0a4.4 4.4 0 1 1 8.8 0Z", INK);
        dot(
          c,
          "M28 -17.500a1.900 1.900 0 1 1-3.800 0a1.900 1.900 0 1 1 3.800 0Z",
          "#fff6da",
        );
        line(c, "M12 -12L6 -8M34 -13l6 3", 1.8);
        line(c, "M13 -26C19 -30 28 -29 32 -24", 1.5, "#ffd79a");
        dot(
          c,
          "M59 -12C66 -13 73 -9 72 -3C69 1 64 0 61 -3C59 -6 58 -9 59 -12Z",
          INK,
        );
        dot(c, "M64 -10l4 1l-2 2z", "#a9bf9f");
        line(c, "M66 4C56 6 48 4 40 8", 1.4);
        for (const [x, y] of [
          [48, 0],
          [52, 3],
          [45, 4],
        ])
          dot(c, `M${x} ${y}h1.6v1.6h-1.6z`, INK);
        line(
          c,
          "M50 2C46 10 38 18 28 22M47 1C40 6 30 10 20 10",
          0.7,
          "#fff8e2",
        );
      }
      c.restore();
    }
    if (has("collar")) {
      form(
        c,
        "M-34 -128C-30 -114 -10 -100 14 -98C24 -98 34 -102 38 -108C40 -114 36 -122 30 -124C14 -118 -10 -124 -24 -138C-32 -140 -36 -134 -34 -128Z",
        {
          ...E,
          box: [-38, -142, 80, 46],
          inks: SCARF,
          gap: 2.2,
          len: 12,
          wide: 1.2,
          flow: (x) => 0.55 - (x + 34) * 0.012,
          edge: 1.5,
        },
      );
      line(
        c,
        "M-22 -134C-22 -126 -18 -118 -14 -112M-4 -124C-4 -114 -2 -108 2 -102M16 -121C16 -112 17 -106 18 -100",
        3,
        "#f0c667",
      );
    }
  }

  let unlit = false;
  const window_ = (c, x, y, w, h, arch = true) => {
    if (unlit) {
      c.fillStyle = "#0b2234";
      c.fill(
        P(
          arch
            ? `M${x - w} ${y}V${y - h + w}A${w} ${w} 0 0 1 ${x + w} ${y - h + w}V${y}Z`
            : `M${x - w} ${y}v${-h}h${2 * w}v${h}Z`,
        ),
      );
      return;
    }
    const d = arch
      ? `M${x - w} ${y}V${y - h + w}A${w} ${w} 0 0 1 ${x + w} ${y - h + w}V${y}Z`
      : `M${x - w} ${y}v${-h}h${2 * w}v${h}Z`;
    line(c, d, 5, "#0b1c2c");
    const g = c.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, "#fff0b8");
    g.addColorStop(1, "#f29a3c");
    c.fillStyle = g;
    c.fill(P(d));
    line(
      c,
      `M${x} ${y}v${-h}M${x - w} ${y - h * 0.45}h${2 * w}`,
      1.3,
      "#4a2415",
    );
    line(c, `M${x - w - 3} ${y + 2}h${2 * w + 6}`, 2.4, "#a9bf9f");
  };
  function observatory(c, o = {}) {
    const light = o.light || [-0.6, -0.55, 0.5],
      E = { light, edge: 1.6, ink: INK, warm: o.warm };
    c.save();
    if (o.part !== "scope") c.rotate(0.05);
    // telescope, behind the dome lip
    if (o.part !== "tower") {
      c.save();
      if (o.part !== "scope") {
        c.translate(-6, -226);
        c.rotate(o.aim ?? -0.62);
      }
      form(c, "M-13 -14H13L11 -92H-11Z", {
        ...E,
        box: [-14, -94, 28, 80],
        inks: BRASS,
        gap: 2,
        len: 9,
        wide: 1.1,
        flow: () => 0,
        round: 0.4,
      });
      form(c, "M-9 -90H9L8 -128H-8Z", {
        ...E,
        box: [-10, -130, 20, 40],
        inks: BRASS,
        gap: 2,
        len: 8,
        wide: 1,
        flow: () => 0,
        round: 0.4,
      });
      form(c, "M-13 -126H13L15 -140H-15Z", {
        ...E,
        box: [-16, -141, 32, 16],
        inks: BRASS,
        gap: 1.8,
        len: 8,
        wide: 1,
        flow: () => 0,
        round: 0.4,
      });
      line(c, "M-12 -40H12M-11 -62H11M-11 -88H11", 2);
      c.restore();
    }
    if (o.part === "scope") return c.restore();
    // leaning trunk
    const trunk = "M-54 8C-44 -50 -40 -110 -46 -170H46C40 -110 46 -50 58 8Z",
      stone = (x, y, n) => 0.32 - Math.max(0, x) * 0.012 - Math.abs(x) * 0.002;
    form(c, trunk, {
      ...E,
      box: [-56, -172, 116, 182],
      inks: STONE,
      gap: 3,
      len: 12,
      wide: 1.4,
      round: 0.5,
      flow: (x) => x * 0.004,
      tone: stone,
      mess: 0.12,
    });
    const r = rng(12);
    for (let y = -160; y < 4; y += 11) {
      const w = 41 + Math.max(0, y + 110) * 0.11;
      for (let x = -w + r() * 14; x < w; x += 14 + r() * 8)
        if (r() < 0.62)
          line(
            c,
            `M${x} ${y + x * x * 0.002}h${8 + r() * 5}${r() < 0.5 ? "v9" : ""}`,
            1.1,
            x < 0 ? "#0b1c2ccc" : "#06121dcc",
          );
    }
    // turret, stuck on as an afterthought
    form(c, "M40 -112H76C76 -92 72 -80 66 -70C58 -58 50 -52 42 -48Z", {
      ...E,
      box: [38, -114, 40, 68],
      inks: STONE,
      gap: 2.6,
      len: 10,
      wide: 1.3,
      flow: () => 0.05,
      tone: (x) => 0.5 - (x - 38) * 0.018,
    });
    form(
      c,
      "M34 -110C46 -128 54 -146 60 -166C64 -146 72 -126 84 -110C68 -104 50 -104 34 -110Z",
      {
        ...E,
        box: [32, -168, 54, 62],
        inks: FOX,
        gap: 2.5,
        len: 12,
        wide: 1.4,
        flow: (x) => 1.57 - (x - 60) * 0.02,
      },
    );
    line(c, "M60 -166v-14M60 -178l10 3l-10 3", 1.6, "#f4c566");
    window_(c, 59, -80, 6, 18);
    // balcony
    form(c, "M-46 -170L-58 -184H58L46 -170Z", {
      ...E,
      box: [-60, -186, 120, 18],
      inks: STONE,
      gap: 2.4,
      len: 10,
      wide: 1.3,
      flow: () => 0,
    });
    // dome
    form(c, "M-48 -206H48V-184H-48Z", {
      ...E,
      box: [-50, -208, 100, 26],
      inks: STONE,
      gap: 2.4,
      len: 10,
      wide: 1.3,
      round: 0.8,
      flow: () => 0,
      tone: stone,
    });
    form(
      c,
      "M-52 -206C-52 -240 -30 -264 0 -266C30 -264 52 -240 52 -206C30 -200 -30 -200 -52 -206Z",
      {
        ...E,
        box: [-54, -268, 108, 66],
        inks: COPPER,
        gap: 2.6,
        len: 14,
        wide: 1.5,
        flow: (x, y) =>
          Math.atan2((y + 206) * 0.2 - 40, -x * 0.9) +
          Math.PI / 2 +
          Math.PI / 2,
        tone: (x) => 0.12 - x * 0.006,
      },
    );
    line(
      c,
      "M-34 -204C-34 -234 -22 -256 0 -266M34 -204C34 -234 22 -256 0 -266M14 -202C15 -230 10 -252 0 -266",
      1.2,
    );
    dot(
      c,
      "M-34 -204C-34 -232 -24 -250 -8 -262L2 -256C-10 -246 -16 -228 -14 -202Z",
      INK,
    );
    dot(
      c,
      "M-30 -204C-30 -226 -24 -240 -14 -250L-8 -244C-16 -234 -19 -220 -18 -203Z",
      "#f8bd58",
    );
    line(c, "M0 -266v-12", 2, "#f4c566");
    dot(c, "M0 -284a4 4 0 1 1-.1 0Z", "#f4c566");
    line(
      c,
      "M-58 -184v-15M-42 -184v-15M-26 -184v-15M-10 -184v-15M6 -184v-15M22 -184v-15M38 -184v-15M56 -184v-15M-60 -199H58",
      1.7,
      "#f4c566",
    );
    // stovepipe
    form(c, "M30 -236L42 -226L58 -258L46 -264Z", {
      ...E,
      box: [28, -266, 32, 42],
      inks: BARK,
      gap: 2,
      len: 6,
      wide: 1,
      flow: () => 0.5,
    });
    line(c, "M42 -266L62 -256", 4.5);
    window_(c, -16, -112, 10, 30);
    window_(c, 18, -138, 6, 16);
    window_(c, 16, -62, 7, 20);
    window_(c, -26, -62, 5, 13);
    dot(c, "M-20 7V-22A17 17 0 0 1 14 -22V7Z", "#a9bf9f");
    form(c, "M-16 7V-21A13 13 0 0 1 10 -21V7Z", {
      ...E,
      light: [0, -0.4, 0.8],
      box: [-17, -36, 28, 44],
      inks: FOX,
      gap: 2.2,
      len: 14,
      wide: 1.2,
      flow: () => 1.57,
    });
    dot(c, "M5 -12a2 2 0 1 1-.1 0Z", "#fff0b8");
    for (let i = 0; i < 3; i++)
      form(
        c,
        `M${-24 - i * 5} ${7 + i * 6}h${42 + i * 10}v7h${-42 - i * 10}z`,
        {
          ...E,
          box: [-40, 6 + i * 6, 74, 9],
          inks: STONE,
          gap: 2.4,
          len: 10,
          wide: 1.2,
          flow: () => 0,
          tone: () => 0.25,
        },
      );
    c.restore();
  }

  function lantern(c, x, y, s, kind, out) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    let g = "#ffc14e";
    if (c.createLinearGradient) {
      g = c.createLinearGradient(0, 0, 0, 26);
      g.addColorStop(0, "#fff4c4");
      g.addColorStop(0.6, "#ffc14e");
      g.addColorStop(1, "#e8703a");
    }
    line(c, "M0 -8a4 4 0 1 1-.1 0", 1.4, "#c9b98a");
    const d = kind
      ? "M-7 2H7C14 8 14 20 7 27H-7C-14 20 -14 8 -7 2Z"
      : "M-8 2H8L11 26H-11Z";
    c.fillStyle = out ? "#12303f" : g;
    c.fill(P(d));
    line(c, d, 1.8);
    line(
      c,
      kind ? "M-3 2C-7 10 -7 19 -3 27M3 2C7 10 7 19 3 27" : "M0 2V26M-9 14H9",
      1.2,
      "#8f4f1f",
    );
    dot(c, "M-10 2L0 -7L10 2ZM-8 26h16v3h-16z", INK);
    c.restore();
  }
  // Grown, not drawn: every limb ends in a curl, after Klimt's tree.
  function tree(c, o = {}) {
    const r = rng(o.seed || 5),
      limbs = [],
      hooks = [],
      light = o.light || [-0.6, -0.6, 0.4],
      bins = new Bins(),
      ink = ramp(LEAF);
    function grow(x, y, a, len, w, turn, depth) {
      const pts = [[x, y]],
        n = depth ? 46 : 26;
      let q = a;
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        q +=
          turn * (depth ? 0.012 + t ** 3.2 * 0.62 : Math.cos(t * 5) * 0.075) +
          (r() - 0.5) * 0.03;
        const step = (len / n) * (depth ? 1.5 - t * 1.28 : 1);
        x += Math.cos(q) * step;
        y += Math.sin(q) * step;
        pts.push([x, y]);
        if (depth && depth < 3 && (i === 10 || i === 19))
          grow(
            x,
            y,
            q - turn * (i === 10 ? 0.75 : 0.55),
            len * (i === 10 ? 0.62 : 0.5),
            w * 0.5,
            -turn,
            depth + 1,
          );
        if (depth === 1 && i === 15) hooks.push([x, y]);
      }
      limbs.push([pts, w, depth]);
      return [x, y, q];
    }
    const [tx, ty] = grow(0, 6, -1.5, 118, 15, -1, 0);
    for (const [a, l, t, w] of [
      [-3.0, 118, 1, 7.5],
      [-2.45, 128, 1, 8],
      [-1.85, 118, -1, 7.5],
      [-1.2, 132, 1, 8],
      [-0.6, 134, -1, 8],
      [-0.12, 112, -1, 7],
    ])
      grow(tx, ty + 4, a, l, w, t, 1);
    limbs.sort((a, b) => b[2] - a[2]);
    for (const [pts, w, depth] of limbs) {
      const d = limb(pts, w, depth ? 0.8 : 9);
      if (w > 6) {
        const xs = pts.map((p) => p[0]),
          ys = pts.map((p) => p[1]),
          b = [
            Math.min(...xs) - w,
            Math.min(...ys) - w,
            Math.max(...xs) - Math.min(...xs) + 2 * w,
            Math.max(...ys) - Math.min(...ys) + 2 * w,
          ];
        form(c, d, {
          box: b,
          inks: BARK,
          light,
          gap: 2,
          len: 12,
          wide: 1.1,
          edge: 1.3,
          ink: INK,
          warm: o.warm,
          mess: 0.35,
          round: 0.12,
          flow: (x, y) => {
            let k = 0,
              m = 1e9;
            pts.forEach((p, i) => {
              const e = (p[0] - x) ** 2 + (p[1] - y) ** 2;
              if (e < m) ((m = e), (k = i));
            });
            k = Math.min(k, pts.length - 2);
            return Math.atan2(
              pts[k + 1][1] - pts[k][1],
              pts[k + 1][0] - pts[k][0],
            );
          },
        });
      } else {
        line(c, d, 1.2);
        dot(c, d, "#17303c");
      }
      if (depth)
        pts.forEach((p, i) => {
          if (i < 12 || i > 36 || r() > 0.62) return;
          const s = r() < 0.5 ? 1 : -1,
            b = pts[i + 1],
            a = Math.atan2(b[1] - p[1], b[0] - p[0]) + s * (0.7 + r() * 0.5);
          cut(
            bins.get(
              r() < 0.09
                ? "#e8703a"
                : ink(
                    Math.round((0.35 + r() * 0.35 - (p[1] + 120) / 300) * 6) /
                      6,
                  ),
            ),
            p[0],
            p[1],
            a,
            8 + r() * 5,
            2.6,
            s,
          );
        });
    }
    form(c, "M-17 -8C-20 6 -34 12 -46 14H48C32 12 20 6 16 -8Z", {
      box: [-48, -10, 98, 26],
      inks: BARK,
      light,
      gap: 2,
      len: 10,
      wide: 1.1,
      warm: o.warm,
    });
    bins.flush(c);
    return hooks;
  }
  function cypress(c, h, seed = 3, o = {}) {
    const w = h * 0.13,
      r = rng(seed),
      p = [];
    const n = 9,
      prof = (t) =>
        Math.sin(Math.PI * Math.min(1, t * 0.93) ** 0.8) ** 0.7 + 0.06;
    let d = `M0 ${-h * 1.04}`;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = w * prof(t) * (0.86 + r() * 0.28) * (i === 1 ? 0.55 : 1);
      d += `Q${x * 1.25} ${-h * (1 - t + 0.09)} ${x * 0.86} ${-h * (1 - t)}`;
    }
    for (let i = n; i >= 1; i--) {
      const t = (i - 1) / n,
        x = -w * prof(t) * (0.86 + r() * 0.28);
      d += `Q${x * 1.3 - 2} ${-h * (1 - t - 0.03)} ${i === 1 ? 0 : x * 0.86} ${-h * (1 - t)}`;
    }
    d = d.replace(/Q[^Q]*Q[^Q]*(?=Q)/, (m) => m);
    form(c, `${d}Z`, {
      box: [-w * 1.6, -h * 1.04, w * 3.2, h * 1.04],
      inks: LEAF,
      light: o.light || [0.75, -0.45, 0.35],
      gap: o.gap || 3.4,
      len: h * 0.1,
      wide: 1.9,
      base: 0.1,
      mess: 0.35,
      edge: 1.2,
      ink: INK,
      warm: o.warm,
      gain: 0.8,
      flow: (x, y) =>
        -1.57 + Math.sin((y / h) * 13 + (x / w) * 1.6) * 0.42 + (x / w) * -0.16,
    });
  }
  function bush(c, r0, seed, o = {}) {
    let d = "";
    const r = rng(seed),
      n = 11;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI,
        q = r0 * (0.92 + r() * 0.16),
        b = a - Math.PI / n / 2;
      d += i
        ? `Q${Math.cos(b) * r0 * 1.16} ${Math.sin(b) * r0 * 1.12 - r0 * 0.55} ${Math.cos(a) * q} ${Math.sin(a) * q - r0 * 0.55}`
        : `M${-q} ${-r0 * 0.55}`;
    }
    d += `Q${r0 * 0.9} 0 0 0Q${-r0 * 0.9} 0 ${-r0} ${-r0 * 0.55}Z`;
    form(c, d, {
      box: [-r0 * 1.2, -r0 * 1.8, r0 * 2.4, r0 * 1.8],
      inks: o.inks || LEAF,
      light: o.light || [0.35, -0.8, 0.3],
      gap: Math.max(1.8, r0 * 0.11),
      len: r0 * 0.42,
      wide: Math.max(0.7, r0 * 0.045),
      base: 0.12,
      edge: Math.max(0.6, r0 * 0.04),
      ink: INK,
      warm: o.warm,
      mess: 0.7,
    });
  }
  function snail(c, o = {}) {
    const E = {
      light: o.light || [0.3, -0.8, 0.4],
      edge: 1.4,
      ink: INK,
      warm: o.warm,
    };
    form(
      c,
      "M-58 -2C-66 -20 -62 -40 -48 -44C-36 -46 -32 -34 -26 -22C-10 -14 34 -16 66 0C40 5 -30 4 -58 -2Z",
      {
        ...E,
        box: [-68, -46, 136, 50],
        inks: BRASS,
        gap: 2.2,
        len: 11,
        wide: 1.2,
      },
    );
    line(
      c,
      "M-54 -40C-58 -50 -62 -58 -68 -62M-46 -42C-46 -54 -46 -60 -44 -68",
      2.6,
      "#cf8a34",
    );
    dot(c, "M-68 -60a4 4 0 1 1-.1 0ZM-44 -66a4 4 0 1 1-.1 0Z", "#fff0bd");
    dot(c, "M-69 -58a2 2 0 1 1-.1 0ZM-45 -64a2 2 0 1 1-.1 0Z", INK);
    line(c, "M-59 -20q5 6 12 2", 1.7);
    dot(c, "M-45 -28a4 2.600 0 1 1-.1 0Z", "#d2553f99");
    // A brick chimney with a clay pot
    form(c, "M29 -56L31 -80H43L44 -54Z", {
      ...E,
      box: [28, -82, 17, 30],
      inks: ["#2f1517", "#6b2f22", "#a4532f", "#d98a4a", "#f3c07a"],
      gap: 1.8,
      len: 6,
      wide: 0.9,
      flow: () => 0,
    });
    line(
      c,
      "M30.5 -74H43.5M30 -68H43.6M29.6 -62H44M36 -80v6M33 -74v6M40 -74v6M36.5 -68v6",
      0.8,
    );
    form(c, "M28 -80Q36 -84 46 -80L45 -76Q36 -79 29 -76Z", {
      ...E,
      box: [27, -84, 20, 9],
      inks: BRASS,
      gap: 1.6,
      len: 6,
      wide: 0.8,
      flow: () => 0,
    });
    form(
      c,
      "M-24 -14C-40 -44 -14 -80 20 -76C52 -72 62 -34 40 -10C20 -4 -8 -4 -24 -14Z",
      {
        ...E,
        box: [-32, -78, 88, 74],
        inks: FOX,
        gap: 2.3,
        len: 11,
        wide: 1.3,
      },
    );
    line(
      c,
      "M40 -10C58 -40 38 -68 12 -66C-14 -62 -22 -34 -4 -20C14 -10 34 -26 28 -42C22 -54 4 -52 4 -38C6 -30 16 -32 15 -38",
      2.4,
    );
    line(c, "M41 -13C56 -40 37 -65 12 -63", 1, "#ffd79a");
    window_(c, -8, -38, 5, 13);
    // Its front door: planks, a lit pane over them, a knob and a step
    dot(c, "M18.5 -5v-14a8.5 8.5 0 0 1 17 0v13z", INK);
    form(c, "M21 -6v-13a6 6 0 0 1 12 0v12z", {
      ...E,
      edge: 0,
      box: [20, -26, 14, 21],
      inks: ["#4a2413", "#8a4f26", "#c98a48", "#f0c27c"],
      gap: 1.5,
      len: 7,
      wide: 0.8,
      flow: () => 1.57,
    });
    line(c, "M25 -16V-7M29 -16V-7M21 -16.5H33", 0.9);
    dot(c, "M22.5 -17.5a4.5 5 0 0 1 9 0z", "#ffd56b");
    line(c, "M27 -22.5v5", 0.8);
    dot(c, "M31.5 -11.5a1 1 0 1 1-.1 0Z", INK);
    form(c, "M17 -6H37L39 -2.5H16Z", {
      ...E,
      edge: 1,
      box: [15, -7, 25, 5],
      inks: CREAM,
      gap: 1.4,
      len: 6,
      wide: 0.7,
      flow: () => 0,
    });
  }
  function moon(c, R) {
    // Almanac moon: the disc; the face and the shadow are SVG in the page
    const r = R / 100;
    c.save();
    c.scale(r, r);
    form(c, "M100 0A100 100 0 1 1 -100 0A100 100 0 1 1 100 0Z", {
      box: [-100, -100, 200, 200],
      inks: ["#b9763c", "#dba45a", "#f3d08a", "#fdecc0", "#fffbe9"],
      base: 0.62,
      light: [0.45, -0.55, 0.72],
      gain: 0.95,
      round: 0.9,
      gap: 3.6,
      len: 20,
      wide: 1.5,
      mess: 0.12,
      flow: (x, y) => Math.atan2(y - 8, x + 6) + Math.PI / 2,
      tone: (x, y) =>
        0.12 -
        0.35 * Math.exp(-((x + 14) ** 2) / 160 - (y - 4) ** 2 / 900) -
        0.16 *
          Math.exp(-((Math.abs(x + 4) - 36) ** 2) / 400 - (y + 12) ** 2 / 120),
    });
    c.globalAlpha = 0.5;
    const b = new Path2D(),
      q = rng(4);
    for (const s of [-54, 52])
      for (let i = 0; i < 16; i++)
        cut(b, s + (q() - 0.5) * 24, 22 + (q() - 0.5) * 18, -0.6, 10, 1.1, 0);
    c.fillStyle = "#d9562f";
    c.fill(b);
    c.globalAlpha = 1;
    line(c, "M100 0A100 100 0 1 1 -100 0A100 100 0 1 1 100 0Z", 2.2, "#0b2234");
    c.restore();
  }
  // Her face, for places where she is only drawn. In the page it is SVG, and can wink.
  function moonFace(c, R) {
    c.save();
    c.scale(R / 80, R / 80);
    c.translate(-98, -104);
    c.lineCap = "round";
    c.strokeStyle = "#5b2b1c";
    const pen = (d, wide) => {
      c.lineWidth = wide;
      c.stroke(P(d));
    };
    pen(
      "M52 84C60 76 74 76 82 82M113 82C121 75 135 76 145 84M86 79C92 90 92 105 87 114C84 121 90 124 97 122C102 124 106 122 105 118",
      1.7,
    );
    pen("M54 94C60 105 76 105 82 94M114 94C121 105 137 105 143 94", 2.6);
    pen(
      "M56 98l-5 5M62 102l-3 6M69 103v6M76 101l3 6M118 98l-4 5M125 102l-2 6M133 102l2 6M140 98l5 5",
      1.5,
    );
    c.fillStyle = "#b8432a";
    c.fill(
      P(
        "M82 136C89 133 94 132 98 134C102 132 106 133 113 136C106 140 102 139 98 139C94 139 89 140 82 136Z",
      ),
    );
    pen("M79 135C89 139 105 140 116 135M89 144C95 147 102 147 106 143", 1.5);
    c.restore();
  }
  // The same windows with the lamps out, laid over the tower until somebody lights them.
  function dark(c) {
    unlit = true;
    c.save();
    c.rotate(0.05);
    window_(c, 59, -80, 6, 18);
    window_(c, -16, -112, 10, 30);
    window_(c, 18, -138, 6, 16);
    window_(c, 16, -62, 7, 20);
    window_(c, -26, -62, 5, 13);
    c.fillStyle = "#0b2234";
    c.fill(
      P(
        "M-30 -204C-30 -226 -24 -240 -14 -250L-8 -244C-16 -234 -19 -220 -18 -203Z",
      ),
    );
    c.restore();
    unlit = false;
  }
  const RIDGE = [
      "#12394b",
      "#1f5464",
      "#4a7d7e",
      "#c98a5c",
      "#f4c07c",
      "#ffe3ac",
    ],
    FAR = ["#0f3345", "#17485a", "#2c6f70", "#78a183", "#d9c98a"],
    MID = ["#0a2533", "#103846", "#1d5756", "#4c8a6c", "#b5bb79", "#efdb9b"],
    NEAR = ["#061622", "#0a2331", "#113a40", "#2a6256", "#7d9d6a", "#e3cf8c"];
  const wave = (s) => {
    const r = rng(s),
      a = Array.from({ length: 5 }, (_, i) => [
        r() * 7,
        (i + 1) * (0.8 + r() * 0.5),
        1 / (i + 1.4),
      ]);
    return (t) =>
      a.reduce((v, [p, f, k]) => v + Math.sin(t * f * 3 + p) * k, 0) / 2;
  };

  // Mountains: every cut runs downhill from the ridge; the moon side is warm.
  function ridge(c, X0, X1, y0, amp, seed, inks, s, depth) {
    const f = wave(seed),
      g = wave(seed + 9),
      y = (x) =>
        y0 -
        amp *
          (0.5 +
            0.5 * f(x / 520 / s) +
            0.13 * g(x / 90 / s) +
            0.05 * g(x / 30 / s)),
      r = rng(seed),
      ink = ramp(inks),
      b = new Bins();
    c.beginPath();
    c.moveTo(X0, y0 + depth);
    for (let x = X0; x <= X1 + 4; x += 4) c.lineTo(x, y(x));
    c.lineTo(X1, y0 + depth);
    c.fillStyle = ink(0.1);
    c.fill();
    c.save();
    c.clip();
    for (let x = X0; x < X1; x += 2.1 * s)
      for (let d = r() * 9 * s; d < depth; d += (11 + r() * 13) * s) {
        const m = (y(x + 9) - y(x - 9)) / 18,
          spur = Math.sin(x / 34 / s + g(x / 130 / s) * 5 + d / 60 / s);
        const lit =
          0.36 +
          m * 0.85 +
          spur * 0.2 -
          (d / depth) * 0.32 +
          (r() - 0.5) * 0.24;
        cut(
          b.get(ink(Math.round(Math.max(0, lit) * 10) / 10)),
          x + d * m * 0.4,
          y(x) + d - 2,
          1.57 - m * 0.8 - spur * 0.42,
          (10 + r() * 16) * s,
          (0.55 + Math.max(0, lit) * 0.9) * s,
          0,
        );
      }
    b.flush(c);
    c.restore();
    c.beginPath();
    for (let x = X0; x <= X1 + 4; x += 4) c.lineTo(x, y(x));
    c.strokeStyle = INK;
    c.lineWidth = 1.1 * s;
    c.stroke();
    return y;
  }
  // A hill: cuts follow its brow and relax with depth. style "furrow" turns it into a ploughed field.
  function hill(c, X0, X1, crest, bottom, o) {
    const s = o.s || 1,
      r = rng(o.seed || 3),
      ink = ramp(o.inks),
      b = new Bins(),
      g2 = new Bins(),
      g = wave(o.seed + 4);
    c.beginPath();
    c.moveTo(X0, bottom);
    for (let x = X0; x <= X1 + 4; x += 4) c.lineTo(x, crest(x));
    c.lineTo(X1, bottom);
    c.fillStyle = ink(o.base ?? 0.08);
    c.fill();
    c.save();
    c.clip();
    let gap = 3 * s;
    for (let d = 1; d < Math.min(bottom - o.top, o.deep || 1e9); d += gap) {
      gap = Math.min((o.gap || 5) * s, gap + 0.06 * s);
      for (let x = X0 - r() * 40; x < X1; ) {
        const relax = Math.exp(-d / (o.soft || 190) / s),
          y1 = crest(x),
          y = y1 + d + (1 - relax) * g(x / 210 / s) * 16 * s;
        const slope =
          ((crest(x + 8) - crest(x - 8)) / 16) * (0.35 + 0.65 * relax) +
          (1 - relax) * 0.12 * Math.cos(x / 90 / s);
        const len = (o.len || 26) * s * (0.5 + r());
        if (y < bottom + 10) {
          let t =
              (o.lit ?? 0.5) * Math.exp(-d / (o.fall || 70) / s) +
              slope * (o.sun ?? 0.55) +
              0.12 +
              g(x / 140 / s + d / 70 / s) * 0.1 +
              (r() - 0.5) * 0.2,
            warm = 0,
            lampT = 0;
          for (const l of o.lamps || []) {
            const q = Math.hypot(x - l[0], (y - l[1]) * 1.7) / l[2];
            if (q < 1) {
              const k = (1 - q) ** 1.6;
              t += k * 0.62;
              lampT += k * 0.62;
              warm = Math.max(warm, k * 0.95);
            }
          }
          if (o.dim) t *= o.dim(x, y);
          const furrow = o.furrow && o.furrow(x, y, d),
            a = furrow ?? Math.atan(slope) + (r() - 0.5) * 0.12;
          const bow = (r() - 0.5) * 2,
            l2 = furrow != null ? len * 0.9 : len,
            q = (v) => (0.55 + Math.max(0, Math.min(1, v)) * 1.35) * s;
          cut(
            b.get(ink(Math.round(Math.max(0, t - lampT) * 11) / 11)),
            x,
            y,
            a,
            l2,
            q(t - lampT),
            bow,
          );
          if (warm > 0.08 && o.lit2)
            cut(
              g2.get(
                ink(
                  Math.round(Math.max(0, t) * 11) / 11,
                  Math.round(warm * 5) / 5,
                ),
              ),
              x,
              y,
              a,
              l2,
              q(t),
              bow,
            );
        }
        x += o.furrow ? 4.4 * s : len * (0.75 + r() * 0.5);
      }
    }
    b.flush(c);
    if (o.lit2) g2.flush(o.lit2);
    c.restore();
    c.beginPath();
    for (let x = X0; x <= X1 + 4; x += 4) c.lineTo(x, crest(x));
    c.strokeStyle = INK;
    c.lineWidth = 1.5 * s;
    c.stroke();
  }
  function road(c, pts, w0, w1, s) {
    const q = [];
    for (let i = 0; i < pts.length - 1; i++)
      for (let t = 0; t < 1; t += 0.05) {
        const p = [
          pts[Math.max(0, i - 1)],
          pts[i],
          pts[i + 1],
          pts[Math.min(pts.length - 1, i + 2)],
        ];
        q.push(
          [0, 1].map(
            (k) =>
              0.5 *
              (2 * p[1][k] +
                (p[2][k] - p[0][k]) * t +
                (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t +
                (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3),
          ),
        );
      }
    const L = [],
      R = [];
    q.forEach(([x, y], i) => {
      const t = i / q.length,
        w = w0 + (w1 - w0) * t ** 1.6;
      L.push([x - w, y]);
      R.unshift([x + w, y + w * 0.12]);
    });
    const d =
        "M" +
        [...L, ...R]
          .map((p) => p.map((v) => v.toFixed(1)).join(" "))
          .join("L") +
        "Z",
      xs = q.map((p) => p[0]),
      ys = q.map((p) => p[1]);
    form(c, d, {
      box: [
        Math.min(...xs) - w1,
        Math.min(...ys),
        Math.max(...xs) - Math.min(...xs) + 2 * w1,
        Math.max(...ys) - Math.min(...ys),
      ],
      inks: ["#4a5a50", "#8c8a66", "#cdb67c", "#f1d99b", "#fff0c4"],
      base: 0.4,
      gap: 3.2 * s,
      len: 16 * s,
      wide: 1.3 * s,
      flow: () => 0.05,
      tone: () => 0.18,
      edge: 1.2 * s,
    });
    return q;
  }
  function house(c, x, y, s, seed) {
    const r = rng(seed);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    const w = 8 + r() * 4,
      h = 9 + r() * 5,
      side = r() < 0.5 ? -1 : 1,
      wall = {
        inks: ["#5a6a5c", "#a9a77c", "#ead9a4", "#fff0c4"],
        gap: 1.6,
        len: 6,
        wide: 0.7,
        edge: 0.8,
      },
      tiles = { inks: FOX, gap: 1.4, len: 4, wide: 0.8, edge: 0.8 },
      lit = (px, py, pw, ph) => {
        c.fillStyle = INK;
        c.fillRect(px - 0.7, py - 0.7, pw + 1.4, ph + 1.4);
        c.fillStyle = "#ffc14e";
        c.fillRect(px, py, pw, ph);
        c.fillStyle = "#fff0c4";
        c.fillRect(px, py + ph * 0.55, pw, ph * 0.45);
        c.fillStyle = "#8f4f1f";
        c.fillRect(px + pw / 2 - 0.25, py, 0.5, ph);
        c.fillRect(px, py + ph / 2 - 0.25, pw, 0.5);
      };
    // A chimney behind, and a lean-to at one end
    form(c, `M${side * w * 0.42 - 1.7} ${-h - 3}v-10h3.4v10z`, {
      ...wall,
      box: [side * w * 0.42 - 2, -h - 14, 4, 12],
      inks: ["#3a2a28", "#7c4a34", "#b87a4e"],
      flow: () => 0,
    });
    const q = w + 5.5;
    form(c, `M${side * w} 1V${-h * 0.72}L${side * q} ${-h * 0.42}V1Z`, {
      ...wall,
      box: [-q, -h, 2 * q, h + 1],
      flow: () => 0,
      base: 0.3,
    });
    form(
      c,
      `M${side * (w - 0.5)} ${-h * 0.86}L${side * (q + 1.6)} ${-h * 0.4}v2L${side * (w - 0.5)} ${-h * 0.6}Z`,
      { ...tiles, box: [-q - 2, -h, 2 * q + 4, h], flow: () => 1.3 },
    );
    form(c, `M${-w} 1V${-h}H${w}V1Z`, {
      ...wall,
      box: [-w, -h, 2 * w, h + 1],
      flow: () => 0,
      tone: (px, py) => px * 0.03 - (py < -h + 2.4 ? 0.5 : 0),
    });
    // The roof sags a little, and its eaves turn up.
    form(
      c,
      `M${-w - 2.6} ${-h + 0.6}Q${-w * 0.7} ${-h - 4} ${-w * 0.5} ${-h - 10}Q0 ${-h - 11.6} ${w * 0.5} ${-h - 10.4}Q${w * 0.75} ${-h - 4} ${w + 2.6} ${-h + 0.6}Q0 ${-h - 1} ${-w - 2.6} ${-h + 0.6}Z`,
      {
        ...tiles,
        box: [-w - 3, -h - 12, 2 * w + 6, 14],
        flow: (px) => 1.57 - px * 0.05,
        tone: (px, py) => 0.18 * Math.sin((py + h) * 2.3),
      },
    );
    lit(-side * w * 0.5 - 1.7, -h * 0.68, 3.4, 3.8);
    if (w > 9.5) lit(-0.4, -h * 0.68, 3, 3.8);
    const d = side * w * 0.5;
    c.fillStyle = INK;
    c.fill(P(`M${d - 2.4} 1v-5a2.4 2.4 0 0 1 4.800 0v5z`));
    c.fillStyle = "#a8472a";
    c.fill(P(`M${d - 1.7} 1v-4.800a1.7 1.7 0 0 1 3.400 0v4.800z`));
    c.restore();
  }
  function grass(c, x0, x1, yf, s, seed, o = {}) {
    const r = rng(seed),
      b = new Bins(),
      ink = ramp(o.inks || NEAR);
    for (let x = x0; x < x1; x += (o.step || 2.6) * s) {
      const h = (10 + r() ** 3 * 34) * s * (o.tall || 1),
        a = -1.57 + (r() - 0.35) * 0.75;
      let t = 0.1 + r() * 0.42,
        w = 0;
      for (const l of o.lamps || []) {
        const q = Math.hypot(x - l[0], yf(x) - l[1]) / l[2];
        if (q < 1) {
          t += (1 - q) * 0.5;
          w = Math.max(w, 1 - q);
        }
      }
      cut(
        b.get(ink(Math.round(t * 8) / 8, Math.round(w * 4) / 4)),
        x,
        yf(x) + 4 * s + r() * 5 * s,
        a,
        h,
        1.5 * s,
        h * 0.16 * (r() - 0.3),
      );
    }
    b.flush(c);
  }
  function flower(c, x, y, h, s, kind, seed) {
    const r = rng(seed),
      bend = (r() - 0.4) * h * 0.35,
      stem = (t) => [x + bend * t * t, y - h * (1.2 * t * (1 - t) + t * t)];
    // The stalk is thicker at the foot.
    c.fillStyle = "#2a6256";
    c.fill(
      P(
        `M${x - 1.4 * s} ${y}Q${x - s} ${y - h * 0.6} ${x + bend - 0.5 * s} ${y - h}h${s}Q${x + s} ${y - h * 0.6} ${x + 1.4 * s} ${y}Z`,
      ),
    );
    const leaf = (t, k, long) => {
      const [lx, ly] = stem(t),
        a = -1.57 + k * 0.75,
        ex = lx + Math.cos(a) * long,
        ey = ly + Math.sin(a) * long,
        mx = (lx + ex) / 2,
        my = (ly + ey) / 2;
      c.fillStyle = k > 0 ? "#3f8d74" : "#1f5a50";
      c.fill(
        P(
          `M${lx} ${ly}Q${mx + k * long * 0.02} ${my + long * 0.26} ${ex} ${ey}Q${mx - k * long * 0.06} ${my - long * 0.12} ${lx} ${ly}Z`,
        ),
      );
    };
    if (kind !== 2) {
      leaf(0.12, 1, h * 0.5);
      leaf(0.24, -1, h * 0.42);
    }
    c.save();
    c.translate(x + bend, y - h);
    c.rotate(bend / h);
    c.scale(s, s);
    if (kind === 0) {
      // A dandelion clock: seeds on fine threads, some already gone
      const threads = new Path2D(),
        seeds = new Path2D();
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * 6.283 + r() * 0.1,
          q = 7 + r() * 4,
          px = Math.cos(a) * q,
          py = Math.sin(a) * q;
        if (r() < 0.12) continue;
        cut(threads, px / 2, py / 2, a, q, 0.45, 0);
        for (const b of [-0.8, 0, 0.8]) cut(seeds, px, py, a + b, 3.2, 0.55, 0);
      }
      c.fillStyle = "#9fc0a8";
      c.fill(threads);
      c.fillStyle = "#fbebc6";
      c.fill(seeds);
      c.fillStyle = "#cf8a34";
      c.beginPath();
      c.arc(0, 0, 2, 0, 7);
      c.fill();
    } else if (kind === 1) {
      const petal = (d, base) =>
        form(c, d, {
          box: [-13, -16, 26, 22],
          inks: FOX,
          gap: 1.4,
          len: 7,
          wide: 0.8,
          edge: 0.9,
          base,
          flow: (px) => -1.57 + px * 0.09,
        });
      petal("M-3 4C-15 1 -13 -9 -9 -14C-4 -10 0 -5 1 4Z", 0.35);
      petal("M3 4C15 1 13 -9 9 -14C4 -10 0 -5 -1 4Z", 0.35);
      petal("M0 5C-9 3 -8 -8 0 -15C8 -8 9 3 0 5Z", 0.62);
      dot(c, "M-4 4Q0 8 4 4Q0 6 -4 4Z", "#1f5a50");
    } else {
      // An ear of barley: each grain is cut on its own, with a long whisker
      const hairs = new Path2D();
      for (let i = 0; i < 7; i++)
        for (const k of [-1, 1])
          cut(
            hairs,
            k * (4 - i * 0.3),
            7 - i * 4.4 - (k > 0 ? 2.2 : 0),
            -1.57 + k * (0.34 - i * 0.02),
            15 - i,
            0.6,
            k,
          );
      c.fillStyle = "#a89a5c";
      c.fill(hairs);
      for (let i = 0; i < 7; i++)
        for (const k of [-1, 1]) {
          const q = 1 - i * 0.07;
          c.save();
          c.translate(k * 2.3 * q, 9 - i * 4.4 - (k > 0 ? 2.2 : 0));
          c.rotate(k * 0.42);
          c.scale(q, q);
          c.beginPath();
          c.moveTo(0, 1);
          c.bezierCurveTo(-3.4, -1, -2.6, -6, 0, -8);
          c.bezierCurveTo(2.6, -6, 3.4, -1, 0, 1);
          c.lineWidth = 1.1;
          c.strokeStyle = INK;
          c.stroke();
          c.fillStyle = k > 0 ? "#c9a95c" : "#8d8248";
          c.fill();
          dot(
            c,
            "M.4 -6.5C1.9 -4.5 1.7 -1.5 .5 0C1 -2 1 -4.5 .4 -6.5Z",
            k > 0 ? "#f3dfa0" : "#c0ad6a",
          );
          c.restore();
        }
    }
    c.restore();
  }
  function toadstool(c, x, y, s, warm) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    form(c, "M-4 2C-3 -8 -3 -12 -4 -18H5C4 -10 5 -4 7 2Z", {
      box: [-5, -19, 13, 22],
      inks: CREAM,
      gap: 1.6,
      len: 8,
      wide: 0.8,
      edge: 1,
      flow: () => 1.57,
    });
    form(
      c,
      "M-16 -16C-15 -30 -4 -35 1 -35C8 -35 17 -28 17 -16C8 -13 -8 -13 -16 -16Z",
      {
        box: [-17, -36, 35, 22],
        inks: FOX,
        gap: 1.7,
        len: 8,
        wide: 0.9,
        edge: 1.1,
        rim: "#ffe9b8",
      },
    );
    c.fillStyle = "#fbebc6";
    for (const [a, b, r] of [
      [-7, -22, 2.4],
      [2, -28, 2.8],
      [9, -20, 2],
      [0, -18, 1.4],
    ]) {
      c.beginPath();
      c.ellipse(a, b, r, r * 0.75, 0, 0, 7);
      c.fill();
    }
    c.restore();
  }

  /* ---------- where everything stands ---------- */
  function layout(W, H, moon, stage) {
    const wide = W > 760,
      s = wide
        ? Math.max(0.74, Math.min(1.2, H / 900)) * (W < 1000 ? 0.86 : 1)
        : 0.62,
      by = (v) => H - (900 - v) * s;
    return wide
      ? {
          wide,
          s,
          hz: Math.min(H * 0.655, by(590)),
          moon,
          stage,
          fox: [W * 0.56, by(797), 1.1 * s],
          tower: [W * (W < 1000 ? 0.79 : 0.835), by(752), 0.84 * s],
          tree: [W * (W < 1000 ? 1.02 : 0.955), by(778), 1.2 * s],
          snail: [W * 0.28, by(852), 0.8 * s],
          cypress: [
            [W * 0.022, by(838), 330 * s],
            [W * 0.064, by(856), 215 * s],
          ],
        }
      : {
          wide,
          s,
          hz: H * 0.745,
          moon,
          stage,
          fox: [W * 0.33, H * 0.95, 0.56],
          tower: [W * 0.76, H * 0.89, 0.48],
          tree: [W * 0.985, H * 0.945, 0.66],
          snail: [W * 0.63, H * 0.982, 0.46],
          cypress: [[W * -0.01, H * 0.93, 118]],
        };
  }
  const el = (tag, cls, into) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    into?.append(e);
    return e;
  };
  const OVER = 36; // spare width each side, so parallax never shows an edge
  function layer(canvas, y, W, H, k) {
    canvas.width = Math.round((W + 2 * OVER) * k);
    canvas.height = Math.round((H - y) * k);
    Object.assign(canvas.style, {
      left: -OVER + "px",
      top: y + "px",
      width: W + 2 * OVER + "px",
      height: H - y + "px",
    });
    const c = canvas.getContext("2d");
    c.setTransform(k, 0, 0, k, OVER * k, -y * k);
    return c;
  }
  // A cut-out: its (0, 0) stands at (x, y) and is the point it turns on.
  function cutout(
    into,
    cls,
    [bx, by, bw, bh],
    x,
    y,
    scale,
    k,
    draw,
    px = 0,
    py = 0,
  ) {
    const e = el("canvas", cls, into);
    e.width = Math.ceil(bw * scale * k);
    e.height = Math.ceil(bh * scale * k);
    Object.assign(e.style, {
      left: x + bx * scale + "px",
      top: y + by * scale + "px",
      width: bw * scale + "px",
      height: bh * scale + "px",
      transformOrigin: `${(px - bx) * scale}px ${(py - by) * scale}px`,
    });
    const c = e.getContext("2d");
    c.setTransform(
      scale * k,
      0,
      0,
      scale * k,
      -bx * scale * k,
      -by * scale * k,
    );
    draw(c);
    return e;
  }
  const glow = (into, x, y, r, i) => {
    const g = el("i", "glow", into);
    Object.assign(g.style, {
      left: x - r + "px",
      top: y - r + "px",
      width: 2 * r + "px",
      height: 2 * r + "px",
    });
    g.style.setProperty("--i", i);
    return g;
  };
  function shadow(c, x, y, w, seed = 4) {
    const r = rng(seed),
      p = new Path2D();
    for (let i = 0; i < w * 0.9; i++) {
      const a = r() * 6.283,
        q = Math.sqrt(r());
      cut(
        p,
        x + Math.cos(a) * q * w * 0.8 - w * 0.2,
        y + Math.sin(a) * q * w * 0.09,
        0,
        w * 0.4,
        1.5,
        0,
      );
    }
    c.fillStyle = "#04101a";
    c.fill(p);
  }
  function fern(c, x, y, len, lean, seed) {
    const r = rng(seed),
      b = new Bins(),
      ink = ramp(NEAR);
    let a = -1.57 + lean * 0.4,
      px = x,
      py = y;
    for (let i = 0; i < 34; i++) {
      const t = i / 34,
        l = len * 0.3 * Math.sin(Math.min(1, t * 1.1 + 0.12) * 3) ** 0.7;
      a += lean * 0.052;
      const nx = px + (Math.cos(a) * len) / 34,
        ny = py + (Math.sin(a) * len) / 34;
      cut(b.get(ink(0.36)), px, py, a, len / 26, 1.6, 0);
      for (const k of [-1, 1])
        cut(
          b.get(
            ink(
              Math.round(
                (0.16 + r() * 0.3 + (k === Math.sign(lean) ? 0 : 0.24)) * 8,
              ) / 8,
            ),
          ),
          px,
          py,
          a + k * (1.15 - t * 0.4),
          l,
          len * 0.014 + 0.8,
          k * l * 0.12,
        );
      px = nx;
      py = ny;
    }
    b.flush(c);
  }
  // Mist in low banks: many short cuts that follow one slow wave, thick below and thin above
  function mistCuts(canvas, w, h, seed, veil) {
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d"),
      r = rng(seed),
      q = h / 120,
      banks = Math.round((veil ? 15 : 5) * Math.max(1, w / 1300));
    for (let i = 0; i < banks; i++) {
      const wide = Math.min(w * 0.6, (260 + r() * 240) * q),
        tall = (veil ? 44 : 24 + r() * 14) * q,
        x0 = ((i + 0.15 + r() * 0.7) / banks) * w - wide / 2,
        y0 = h * (veil ? 0.2 + r() * 0.6 : 0.34 + r() * 0.36),
        phase = r() * 7,
        wave = (x) => Math.sin(x / (58 * q) + phase) * 6 * q,
        cuts = veil ? 60 : 30;
      c.fillStyle = i % 2 ? "#9cc4b4" : "#cfe0c2";
      for (let n = 0; n < cuts; n++) {
        const v = 1 - r() ** 1.7, // 0 the top of the bank, 1 its foot
          half = (wide / 2) * (0.35 + 0.65 * v),
          a = (r() + r() - 1) * half,
          x = x0 + wide / 2 + a,
          y = y0 + (v - 0.5) * tall + wave(x),
          l = (26 + r() * 74) * q * (0.5 + v * 0.5),
          edge = Math.min(1, (1.15 - Math.abs(a) / half) * 2.2),
          p = new Path2D();
        cut(
          p,
          x - l / 2,
          y,
          Math.atan((wave(x + 8) - wave(x - 8)) / 16),
          l,
          (0.6 + v * 1.5) * q * (veil ? 2.2 : 1),
          (r() - 0.5) * 8 * q,
        );
        c.globalAlpha = edge * (veil ? 0.4 : 0.26);
        c.fill(p);
      }
    }
  }

  /* ---------- painting the hill, a layer at a time ---------- */
  function* paintLand(land, L, W, H, k) {
    const s = L.s,
      hz = L.hz,
      art = (n) => land.querySelector(`[data-art="${n}"]`),
      props = (n) => {
        const p = land.querySelector(`[data-props="${n}"]`);
        p.replaceChildren();
        return p;
      },
      X0 = -OVER,
      X1 = W + OVER;
    const [tx, ty, ts] = L.tower,
      [fx, fy, fs] = L.fox;
    let c = layer(art("far"), hz - 128 * s, W, H, Math.min(k, 1.5));
    ridge(c, X0, X1, hz + 8 * s, 118 * s, 21, RIDGE, s, 150 * s);
    yield;
    ridge(
      c,
      X0,
      X1,
      hz + 44 * s,
      74 * s,
      34,
      [...FAR.slice(0, 4), "#e9b06c"],
      s,
      130 * s,
    );
    yield;
    c = layer(art("mid"), hz - 70 * s, W, H, k);
    const bump = (cx, w, h, y) => (x) =>
      y - h * Math.exp(-(((x - cx) / w) ** 2));
    const mounds = [
      [0.16, 0.2, 52, 78, 5, 0],
      [0.7, 0.24, 62, 92, 6, 1],
      [0.42, 0.19, 58, 112, 7, 0],
      [0.98, 0.2, 60, 120, 8, 0],
      [0.1, 0.22, 66, 142, 9, 1],
    ];
    for (let i = 0; i < mounds.length; i++) {
      const [mx, mw, mh, my, seed, plough] = mounds[i],
        cx = mx * W,
        w = mw * W,
        f = bump(cx, w, mh * s, hz + my * s),
        r = rng(seed * 7);
      hill(c, X0, X1, f, H, {
        deep: (mh + 130) * s,
        top: hz + (my - mh) * s,
        seed,
        inks: i < 2 ? FAR : MID,
        s: s * 0.8,
        gap: 4.4,
        lit: 0.66,
        fall: 46,
        sun: -0.75,
        len: 22,
        furrow: plough ? (x) => 1.57 - ((x - cx) / w) * 0.85 : null,
      });
      if (i === 0 || i === 2)
        for (let j = 0; j < (L.wide ? 5 : 3); j++) {
          const x = cx + (j - 1.6) * 21 * s + r() * 8;
          house(
            c,
            x,
            f(x) + 5 * s + r() * 9 * s,
            s * (0.85 + r() * 0.4),
            seed + j,
          );
        }
      for (let j = 0; j < (L.wide ? 10 : 5); j++) {
        const x = cx + (r() - 0.5) * w * 1.9;
        if (Math.abs(x - cx) < 66 * s && !plough) continue;
        const y = f(x) + (2 + r() * 26) * s,
          q = (8 + r() * 6) * s;
        shadow(c, x, y, q * 1.6, j + 2);
        c.save();
        c.translate(x, y);
        r() < 0.35
          ? cypress(c, (30 + r() * 22) * s, j + 3, { gap: 2 })
          : bush(c, q, j + 2);
        c.restore();
      }
      yield;
    }
    // The crest with the observatory, and the road to its door. Lamplight is kept on its own sheet, so it can be lit.
    const near = props("near"),
      top = ty - 60 * s;
    c = layer(art("near"), Math.min(top, L.tree[1] - 60 * s), W, H, k);
    const lit = layer(
      art("lit"),
      Math.min(top, L.tree[1] - 60 * s),
      W,
      H,
      Math.min(k, 1.5),
    );
    const crest = (x) =>
      ty +
      6 * s -
      10 * s * Math.exp(-(((x - tx) / (W * 0.12)) ** 2)) +
      ((x - tx) / W) ** 2 * (L.wide ? 250 : 170) * s +
      7 * s * Math.sin(x / 95 / s);
    const way = (
      L.wide
        ? [
            [-3, 6],
            [-64, 26],
            [-20, 48],
            [-110, 78],
            [-60, 130],
            [-160, 200],
          ]
        : [
            [-3, 5],
            [-46, 26],
            [-8, 52],
            [-96, 96],
            [-60, 200],
          ]
    ).map(([x, y]) => [tx + x * s, ty + y * s]);
    const posts = (
      L.wide
        ? [
            [-88, 34, 0.62],
            [-134, 86, 0.95],
          ]
        : [
            [-74, 34, 0.8],
            [-128, 104, 1.1],
          ]
    ).map(([x, y, q]) => [tx + x * s, ty + y * s, q * s]);
    const lamps = [
      [tx - 10, ty + 14 * s, 150 * s],
      [L.tree[0] - 30 * s, L.tree[1] - 6 * s, 220 * s],
      ...posts.map(([x, y, q]) => [x + 12 * q, y + 4, 130 * q]),
    ];
    hill(c, X0, X1, crest, H, {
      top: ty - 10 * s,
      seed: 11,
      inks: MID.map((v, i) => (i < 3 ? NEAR[i + 1] : v)),
      s,
      gap: 5.4,
      lit: 0.6,
      fall: 60,
      sun: -0.5,
      len: 30,
      lamps,
      lit2: lit,
    });
    yield;
    road(c, way, 7 * s, 44 * s, s);
    for (const [dx, q] of [
      [-88, 20],
      [-116, 14],
      [92, 17],
    ]) {
      const x = tx + dx * s,
        y = crest(x) + 7 * s;
      shadow(c, x, y, q * 1.8 * s, q);
      c.save();
      c.translate(x, y);
      bush(c, q * s, q, { warm: (v) => (dx < 0 ? v / 60 : -v / 60) });
      c.restore();
    }
    shadow(c, tx, ty + 9 * ts, 120 * ts, 5);
    shadow(c, L.tree[0], L.tree[1] + 10 * s, 78 * s, 6);
    grass(
      c,
      L.tree[0] - 90 * s,
      X1,
      (x) => L.tree[1] + 10 * s + (x - L.tree[0]) * 0.03,
      s,
      41,
      { lamps },
    );
    yield;
    let n = 0;
    const lights = [];
    scope = cutout(
      near,
      "scope",
      [-17, -143, 34, 146],
      tx + (-6 * Math.cos(0.05) + 226 * Math.sin(0.05)) * ts,
      ty - 226 * Math.cos(0.05) * ts,
      ts,
      k,
      (g) => observatory(g, { part: "scope", light: [-0.7, -0.5, 0.45] }),
    );
    cutout(near, "", [-66, -292, 170, 326], tx, ty, ts, k, (g) =>
      observatory(g, {
        part: "tower",
        light: [-0.7, -0.5, 0.45],
        warm: (x, y) => (y > -30 && x < 0 ? 0.3 : 0),
      }),
    );
    cutout(
      near,
      "dark",
      [-66, -292, 170, 326],
      tx,
      ty,
      ts,
      Math.min(k, 1.5),
      dark,
    ).style.setProperty("--i", 0);
    glow(near, tx + 2, ty - 92 * ts, 150 * ts, 0);
    for (let i = 0; i < 3; i++) {
      const p = cutout(
        near,
        "puff",
        [-9, -9, 18, 18],
        tx + 66 * ts,
        ty - 262 * ts,
        ts * 1.2,
        k,
        (g) => {
          line(
            g,
            "M0 6C-8 6 -8 -5 0 -6C7 -7 8 2 2 3C-2 3 -3 -1 0 -2",
            1.7,
            "#cfe0c2",
          );
        },
      );
      p.style.setProperty("--i", i);
    }
    yield;
    let hooks;
    cutout(near, "", [-215, -262, 430, 282], ...L.tree, k, (g) => {
      hooks = tree(g, { warm: (x, y) => (y > -90 ? 0.25 : 0.08) });
    });
    hooks.forEach(([x, y], i) => {
      const X = L.tree[0] + x * L.tree[2],
        Y = L.tree[1] + y * L.tree[2];
      if (X > W - 6 || X < 0) return;
      lights.push([
        X,
        Y,
        (22 + ((i * 17) % 34)) * L.tree[2],
        0.72 * L.tree[2],
        i % 2,
      ]);
    });
    yield;
    for (const [x, y, q] of posts) {
      line(
        c,
        `M${x} ${y + 4}V${y - 44 * q}Q${x} ${y - 58 * q} ${x + 12 * q} ${y - 54 * q}`,
        4.4 * q,
      );
      line(
        c,
        `M${x - q} ${y + 2}V${y - 44 * q}Q${x - q} ${y - 57 * q} ${x + 11 * q} ${y - 55 * q}`,
        1.3 * q,
        "#c98a3c",
      );
      lights.push([x + 12 * q, y - 54 * q, 8 * q, 0.72 * q, 0]);
    }
    for (const [x, y, drop, q, kind] of lights) {
      const e = el("div", "lantern", near),
        box = [-18, -(drop / q) - 12, 36, drop / q + 48];
      e.style.transformOrigin = `${x}px ${y}px`;
      e.style.setProperty("--i", ++n);
      const at = [x, y + drop + 7 * q, q, k];
      glow(e, x, y + drop + 20 * q, 72 * q, n);
      cutout(e, "", box, ...at, (g) => {
        line(g, `M0 -8V${-drop / q - 7}`, 1.3, "#c9b98a");
        lantern(g, 0, 0, 1, kind);
      });
      cutout(e, "dark", [-18, -9, 36, 44], ...at, (g) =>
        lantern(g, 0, 0, 1, kind, true),
      );
    }
    yield;
    // The fox's knoll, darkest and closest
    const front = props("front"),
      w2 = L.wide ? W * 0.3 : W * 0.46,
      knoll = (x) =>
        fy +
        3 * s +
        (1 - Math.exp(-(((x - fx + 20 * s) / w2) ** 2))) * 60 * s +
        3 * s * Math.sin(x / 34 / s);
    c = layer(
      art("front"),
      Math.min(fy - 40 * s, ...L.cypress.map((q) => q[1] - q[2])),
      W,
      H,
      k,
    );
    for (const [x, y, h] of L.cypress) {
      c.save();
      c.translate(x, y + 14);
      cypress(c, h, Math.round(h));
      c.restore();
    }
    yield;
    hill(c, X0, X1, knoll, H + 4, {
      top: fy,
      seed: 17,
      inks: NEAR,
      s,
      gap: 5.2,
      lit: 0.56,
      fall: 32,
      sun: 0.35,
      len: 24,
      lamps: posts.slice(-1).map(([x, y]) => [x, y + 24 * s, 170 * s]),
      base: 0.02,
    });
    yield;
    grass(c, X0, X1, knoll, s, 5, {
      lamps: posts.slice(-1).map(([x, y]) => [x, y + 10 * s, 170 * s]),
      tall: 0.8,
    });
    shadow(c, fx - 20 * fs, fy + 4 * fs, 120 * fs, 9);
    shadow(c, L.snail[0] + 4, L.snail[1] + 2, 66 * L.snail[2], 3);
    const r = rng(77),
      free = (x) =>
        x > 112 * s * (L.wide ? 1 : 0) &&
        x < W - 112 * s * (L.wide ? 1 : 0) &&
        Math.abs(x - fx + 30 * s) > 150 * s &&
        Math.abs(x - L.snail[0]) > 62 * s;
    for (let i = 0; i < (L.wide ? 26 : 10); i++) {
      const x = r() * W,
        q = s * 0.85,
        h = (26 + r() * 40) * s,
        y = knoll(x) + (14 + r() * 26) * s;
      if (!free(x)) continue;
      if (i % 3) flower(c, x, y, h, q, i % 3, i + 3);
      else {
        const e = cutout(
          front,
          "flower",
          [-34, -h / q - 18, 68, h / q + 20],
          x,
          y,
          q,
          k,
          (g) => flower(g, 0, 0, h / q, 1, i % 2, i + 3),
        );
        e.style.setProperty("--i", i);
      }
    }
    for (const [d, q] of [
      [92, 0.95],
      [112, 0.62],
      [78, 0.5],
    ]) {
      const x = fx + d * s,
        y = knoll(x) + 10 * s;
      shadow(c, x, y, 20 * s * q, 4);
      toadstool(c, x, y, s * q);
    }
    for (const [x, l, a, i] of L.wide
      ? [
          [8, 150, 0.8, 1],
          [70, 118, 1, 2],
          [-14, 120, 0.5, 3],
          [W - 6, 150, -0.9, 4],
          [W - 78, 104, -1, 5],
          [W * 0.44, 62, -0.9, 6],
          [W * 0.43, 54, 0.8, 7],
        ]
      : [
          [-6, 110, 0.8, 1],
          [22, 80, 1, 2],
          [W + 4, 96, -0.9, 4],
        ])
      fern(c, x, H + 8, l * s * 1.1, a, i);
    yield;
    // The fox is six cut-outs, pinned where a paper puppet would be
    const F = land.querySelector(".fox"),
      light = {
        light: [0.3, -0.85, 0.4],
        warm: (x) => Math.max(0, (x - 28) / 160),
      };
    F.replaceChildren();
    const part = (into, name, box, px, py) =>
      cutout(
        into,
        name,
        box,
        fx,
        fy,
        fs,
        k,
        (g) => fox(g, { ...light, part: name.split(" ")[0] }),
        px,
        py,
      );
    part(F, "tail", [-184, -136, 158, 158], -46, -22);
    part(F, "body", [-92, -134, 154, 138], 0, 0);
    part(F, "scarf0", [-126, -142, 116, 60], -20, -114);
    part(F, "scarf1", [-126, -168, 116, 66], -20, -120);
    yield;
    const head = el("div", "head", F),
      nod = el("div", "nod", head);
    for (const e of [head, nod])
      e.style.transformOrigin = `${fx}px ${fy - 128 * fs}px`;
    part(nod, "head", [-52, -232, 130, 142], 0, -128);
    part(nod, "ear", [-76, -240, 88, 96], -18, -160);
    cutout(nod, "lid", [-4, -174, 46, 40], fx, fy, fs, k, (g) => {
      g.translate(2, -138);
      g.rotate(-0.46);
      g.fillStyle = "#c9512f";
      g.fill(P("M10 -11C14 -24 30 -26 36 -12C28 -4 18 -4 10 -11Z"));
      line(g, "M11 -12C17 -6 28 -6 35 -13", 2.2);
    });
    part(F, "collar", [-42, -146, 88, 54]);
    const S = land.querySelector(".snail");
    S.replaceChildren();
    cutout(
      S,
      "creep",
      [-76, -86, 148, 94],
      ...L.snail,
      k,
      (g) => snail(g),
      50,
      0,
    );
  }

  /* ---------- the carved sky ---------- */
  const GLSL = `#version 300 es
precision highp float;
uniform vec2 R; uniform float T, D; uniform vec3 M; uniform vec3 E[6]; uniform vec4 Q,S,P; uniform float H;
out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.62+vn(p*2.1+7.3)*.38;}
// Along the line: before an eddy, inside it, and how far over it has gone
float DA,DB,DW;
// x: line field, y: 0..1 how much an eddy owns this point
vec4 field(vec2 p){
  vec2 q=p/H;
  float a=fb(q*vec2(1.5,2.3)+vec2(T*.012,3.)),b=fb(q*vec2(2.6,3.4)+vec2(9.-T*.016,1.));
  float f=q.y+.36*(a-.5)+.13*(b-.5)-.13*sin(q.x*2.1+.6);
  float dash=q.x*7.+a*3., own=0.; DA=dash; DB=dash; DW=0.;
  for(int i=0;i<7;i++){
    vec3 v=i==0?M:E[i-1]; if(v.z<=0.)continue;
    vec2 d=p-v.xy; float r=length(d); 
    float reach=v.z*(i==0?3.1:1.), wob=(a-.5)*reach*.62*smoothstep(0.,reach,r);    float u=(r+wob)/reach, w=exp(-3.1*u*u*u);
    f=mix(f,(r+wob)/H*1.05+v.y/H-.13*sin(v.x/H*2.1+.6)-.12,w);
    float an=vn(d/max(r,1.)*(1.6+r/H*9.)+T*(i==0?.05:.11)+float(i)*9.)*6.;
    if(w>.35){DA=mix(DA,DB,step(.5,DW)); DB=an; DW=smoothstep(.35,.65,w);} own=max(own,w);
  }
  return vec4(f,own,dash,a);
}
float cut(float f,float freq,float w,float soft){float t=abs(fract(f*freq)-.5)*2.;return smoothstep(1.-w-soft,1.-w+soft,t);}
float dashes(float id,float z){return vn(vec2(z*1.25+fract(id*37.7)*41.+T*.09,id*58.));}
float bright(float id,float a,float b,float w){return w<=0.?dashes(id,a):w>=1.?dashes(id,b):mix(dashes(id,a),dashes(id,b),w);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D; vec2 q=p/H;
  vec4 F=field(p); float da=DA,db=DB,dw=DW;
  float e=.8; vec2 g=vec2(field(p+vec2(e,0)).x-F.x,field(p+vec2(0,e)).x-F.x)/e;
  float G=max(length(g),1e-5);
  float gap=6.4;                                   // css px between cuts
  float l=log2(1./(gap*G)); float k=floor(l), u=l-k; float freq=exp2(k);
  float soft=clamp(freq*G*2.2/D,.03,.6);
  float dm=length(p-M.xy);
  // light
  float up=q.y; 
  float hor=smoothstep(.42,.84,up);
  float glow=exp(-max(dm-M.z,0.)/(M.z*1.5));
  float band=exp(-pow((q.y-.60+q.x*.34-.10*(F.w-.5))/.15,2.));
  float t=.16+.30*F.w*F.w+.34*glow+.26*band+.38*hor+.16*F.y;
  float qd=length(max(abs(p-Q.xy-Q.zw*.5)-Q.zw*.5,0.)); float quiet=1.-smoothstep(0.,H*.17,qd);
  quiet=max(quiet,(1.-smoothstep(48.,118.,p.y))*.85);
  float sq=S.w<=0.?0.:1.-smoothstep(S.z*.55,S.z*1.15,length(p-S.xy)); // the stage: hushed behind the name
  t*=(1.-.55*quiet)*(1.-.5*sq);
  // a touched sky rings like water
  float ring=length(p-P.xy)-P.z*H*.42; t+=.5*exp(-ring*ring/(H*.6))*P.w;
  // strokes: each cut has its own length, colour, and gaps
  // Everything about a stroke hangs on which stroke it is, so nothing changes halfway across one.
  float id=floor(F.x*freq+.5)/freq, id2=(floor(F.x*freq)+.5)/freq;
  float br=bright(id,da,db,dw), br2=bright(id2,da,db,dw);
  float wd=clamp(t*(.55+.9*br),.04,.86)*smoothstep(.13,.36,br);
  float wd2=clamp(t*(.55+.9*br2),.04,.86)*smoothstep(.13,.36,br2);
  float c1=cut(F.x,freq,wd*(1.-.5*u),soft),c2=cut(F.x+.5/freq,freq,wd2*.5*smoothstep(.15,1.,u),soft)*smoothstep(.1,.4,u);
  float ink=max(c1,c2);
  if(c2>c1){id=id2; br=br2;}
  float rnd=clamp(mix(vn(vec2(id*71.,da*.35)),vn(vec2(id*71.,db*.35)),dw)*1.5-.25,0.,1.);
  // two inks and the dark of the block
  vec3 block=mix(vec3(.027,.078,.137),vec3(.043,.165,.255),smoothstep(.0,.62,up));
  block=mix(block,vec3(.10,.30,.36),smoothstep(.45,.75,up));
  block=mix(block,vec3(.72,.40,.24),smoothstep(.62,.86,up));
  block=mix(block,vec3(.16,.33,.40),glow*.55);
  vec3 blue=mix(vec3(.13,.35,.50),vec3(.22,.55,.58),br);
  vec3 cream=vec3(.965,.88,.69), ochre=vec3(.93,.66,.30), rose=vec3(.90,.47,.30);
  vec3 c=mix(blue,mix(vec3(.45,.72,.68),cream,.45),smoothstep(.45,.95,band*.55+rnd*.55));
  c=mix(c,mix(ochre,cream,rnd*.8),clamp(glow*1.35-.12+(rnd-.5)*.3,0.,1.));
  c=mix(c,mix(rose,ochre,rnd),smoothstep(.54,.72,up+(rnd-.5)*.14));
  c=mix(c,mix(ochre,cream,.35+rnd*.4),smoothstep(.70,.92,up+(rnd-.5)*.08));
  c=mix(c,blue*.72,quiet*.75); c=mix(c,vec3(.12,.34,.44),sq*.8);
  vec3 col=mix(block,c,ink);
  for(int i=0;i<6;i++){ if(E[i].z<=0.)continue; float r=length(p-E[i].xy),z=E[i].z; if(z>H*.2)continue;
    float g=exp(-r/(z*.22)); col=mix(col,mix(ochre,vec3(1.,.95,.8),g),clamp(g*1.5-.12,0.,1.)*(.55+.45*ink)); }
  // small stars, pricked through the block
  vec2 cell=p/34.; vec2 ci=floor(cell); float s=h21(ci+3.1);
  if(s>.60){vec2 at=(vec2(h21(ci+7.),h21(ci+19.))*.7+.15); vec2 d=(cell-at-ci)*34.; float r=length(d);
    float tw=.72+.28*sin(T*(.5+s)+s*90.); float big=step(.955,s); float z=mix(1.05,2.0,big)*(.6+h21(ci+31.)*.8);
    float st=smoothstep(z+.7,z-.4,r);
    if(big>.5){ d=abs(d); st=max(st,smoothstep(.9,.0,(d.x*d.y)/(1.2*z)+max(d.x,d.y)/(9.*tw)-.35)); }
    float dim=(1.-smoothstep(.55,.8,up))*(1.-.75*quiet*(1.-.4*big));
    col=mix(col,vec3(1.,.95,.82),st*tw*dim);
  }
  // paper: tooth, and places the ink missed
  float gr=h21(floor(p*1.5)); col*=.955+.09*gr; 
  float miss=smoothstep(.80,.86,vn(p*.22)*.6+vn(p*.9)*.4); col=mix(col,col*1.18+.02,miss*.6);
  o=vec4(col,1.);
}`;
  function carver(canvas, keep) {
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: keep,
      powerPreference: "low-power",
    });
    if (!gl) return null;
    const p = gl.createProgram();
    for (const [type, text] of [
      [
        gl.VERTEX_SHADER,
        "#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}",
      ],
      [gl.FRAGMENT_SHADER, GLSL],
    ]) {
      const x = gl.createShader(type);
      gl.shaderSource(x, text);
      gl.compileShader(x);
      gl.attachShader(p, x);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    const at = Object.fromEntries(
      ["R", "T", "D", "H", "M", "E", "Q", "S", "P"].map((n) => [
        n,
        gl.getUniformLocation(p, n),
      ]),
    );
    return (w, h, k, t, o) => {
      const pw = Math.round(w * k),
        ph = Math.round(h * k);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
      gl.uniform2f(at.R, pw, ph);
      gl.uniform1f(at.T, t);
      gl.uniform1f(at.D, k);
      gl.uniform1f(at.H, o.horizon || h);
      gl.uniform3fv(at.M, o.moon || [-9999, 0, 1]);
      const e = new Float32Array(18);
      o.eddies.slice(0, 6).forEach((v, i) => e.set(v, i * 3));
      gl.uniform3fv(at.E, e);
      gl.uniform4fv(at.Q, o.quiet || [-9999, 0, 1, 1]);
      gl.uniform4fv(at.S, o.stage ? [...o.stage, 1] : [0, 0, 1, 0]);
      gl.uniform4fv(at.P, o.pulse || [0, 0, 0, 0]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }
  // The same sky cut by hand, for browsers with no WebGL: slower, so it is only ever painted once.
  function handSky(c, w, h, t, o) {
    const hash = (x, y) => {
      const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const noise = (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y);
      let u = x - i,
        v = y - j;
      u *= u * (3 - 2 * u);
      v *= v * (3 - 2 * v);
      return (
        (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
        (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
      );
    };
    const H = o.horizon || h,
      spots = [
        o.moon && [o.moon[0], o.moon[1], o.moon[2] * 3.1],
        ...o.eddies,
      ].filter(Boolean),
      ease = (v) => {
        v = Math.max(0, Math.min(1, v));
        return v * v * (3 - 2 * v);
      };
    const field = (x, y) => {
      const a = noise((x / H) * 1.5, (y / H) * 2.3 + 3 + t);
      let f = y / H + 0.42 * (a - 0.5) - 0.13 * Math.sin((x / H) * 2.1 + 0.6);
      spots.forEach(([X, Y, R]) => {
        const d = Math.hypot(x - X, y - Y),
          q = Math.exp(-3.1 * (d / R) ** 3);
        const home = Y / H - 0.13 * Math.sin((X / H) * 2.1 + 0.6) - 0.12;
        f = f * (1 - q) + ((d / H) * 1.05 + home) * q;
      });
      return f;
    };
    const g = c.createLinearGradient(0, 0, 0, H);
    for (const [p, v] of [
      [0, "#071423"],
      [0.5, "#0b2a41"],
      [0.66, "#1a4d5c"],
      [0.88, "#b86a3e"],
    ])
      g.addColorStop(p, v);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const r = rng(9),
      b = new Bins(),
      cool = ramp(["#143f55", "#25606f", "#4a8f8b", "#a9c9a4", "#f4e3b4"]),
      warm = ramp(["#c9653e", "#e8a04e", "#f6e0b0"]);
    for (let y = 0; y < h; y += 6.4)
      for (let x = -20; x < w; x += 15) {
        const px = x + r() * 14,
          py = y + r() * 5,
          f = field(px, py),
          a = Math.atan2(-(field(px + 1, py) - f), field(px, py + 1) - f);
        const near = o.moon
            ? Math.exp(
                -Math.max(
                  0,
                  Math.hypot(px - o.moon[0], py - o.moon[1]) - o.moon[2],
                ) /
                  (o.moon[2] * 1.5),
              )
            : 0,
          band = Math.exp(-(((py / H - 0.6 + (px / H) * 0.34) / 0.16) ** 2));
        let v = 0.1 + near * 0.8 + band * 0.4 + r() * 0.25;
        const q = o.quiet;
        if (
          q &&
          px > q[0] - 40 &&
          px < q[0] + q[2] + 40 &&
          py > q[1] - 40 &&
          py < q[1] + q[3] + 40
        )
          v *= 0.35;
        const low = py / H > 0.6 + r() * 0.12;
        cut(
          b.get((low ? warm : cool)(Math.round(v * 8) / 8)),
          px,
          py,
          a,
          18 + r() * 24,
          0.7 + v * 1.5,
          (r() - 0.5) * 3,
        );
      }
    b.flush(c);
    c.fillStyle = "#fff3d2";
    for (let i = 0; i < w / 5; i++) {
      c.globalAlpha = 0.3 + r() * 0.6;
      c.fillRect(r() * w, r() * H * 0.55, 1.4, 1.4);
    }
    c.globalAlpha = 1;
  }
  let still = null;
  // A still painting of the same sky on any 2D canvas, for the reading and for saved pictures.
  function sky(c, W, H, seed = 0) {
    const bold = Math.max(1, Math.min(2, Math.min(W, H) / 640)),
      w = W / bold,
      h = H / bold; // big pictures get bigger cuts
    const r = rng(seed * 97 + 23),
      m = c.getTransform(),
      k = Math.min(3, (Math.hypot(m.a, m.b) || 1) * bold),
      u = Math.min(w, h),
      t = 4 + ((seed * 31.7) % 400);
    const o = {
      horizon: h * 1.7,
      moon: null,
      quiet: [w * 0.14, h * 0.12, w * 0.72, h * 0.9],
      stage: [w * 0.5, h * 0.44, u * 0.42],
      eddies: [
        [w * (0.05 + r() * 0.12), h * (0.1 + r() * 0.1), u * 0.2],
        [w * (0.86 + r() * 0.1), h * (0.07 + r() * 0.1), u * 0.17],
        [w * (0.9 + r() * 0.08), h * (0.6 + r() * 0.16), u * 0.24],
        [w * (0.02 + r() * 0.1), h * (0.72 + r() * 0.12), u * 0.17],
        [w * (0.42 + r() * 0.2), h * 0.03, u * 0.12],
      ],
    };
    // A phone may take the carver back while the page rests. Then it needs a new one.
    if (still?.canvas.getContext("webgl2")?.isContextLost()) still = null;
    still ??= { canvas: document.createElement("canvas") };
    if (still.draw === undefined) still.draw = carver(still.canvas, true);
    if (!still.draw) {
      c.save();
      c.scale(bold, bold);
      handSky(c, w, h, t, o);
      c.restore();
      return;
    }
    still.draw(w, h, k, t, o);
    c.drawImage(still.canvas, 0, 0, W, H);
    still.canvas.width = still.canvas.height = 1;
  }

  /* ---------- the edges between one place and the next, as SVG ---------- */
  const svg = (w, h, fn, fit = "xMidYMin slice") =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false">${write(fn)}</svg>`;
  const EARTH = [
    "#0d0c14",
    "#1d1720",
    "#33212a",
    "#573230",
    "#8b4d38",
    "#c98a5c",
  ];
  function strata(c, x0, x1, y0, y1, seed, fade) {
    const r = rng(seed),
      f = wave(3),
      b = new Bins(),
      S = ramp(EARTH);
    for (let y = y0; y < y1; y += 6)
      for (let x = x0 - r() * 40; x < x1; ) {
        const l = 22 + r() * 60,
          t =
            (0.2 +
              0.22 * Math.sin(y / 23 + f(x / 260) * 2) ** 2 +
              (r() - 0.5) * 0.16) *
            (1 - ((y - y0) / (y1 - y0)) * fade);
        cut(
          b.get(S(Math.round(t * 10) / 10)),
          x,
          y + f(x / 330) * 16,
          0,
          l,
          0.7 + t * 2.4,
          1.5,
        );
        x += l * (0.95 + r() * 0.7);
      }
    b.flush(c);
  }
  function root_(c, x, y, len, a, bend, w, seed) {
    const r = rng(seed),
      pts = [];
    for (let j = 0; j < 16; j++) {
      pts.push([x, y]);
      a += bend * (j / 16) * 1.6 + (r() - 0.5) * 0.24;
      x += (Math.cos(a) * len) / 16;
      y += (Math.sin(a) * len) / 16;
      if ((j === 6 || j === 10) && w > 2)
        root_(
          c,
          x,
          y,
          len * 0.42,
          a + (r() < 0.5 ? 0.7 : -0.7),
          -bend,
          w * 0.5,
          seed + j,
        );
    }
    const d = limb(pts, w, 0.5);
    line(c, d, 2.4, "#0d0c14");
    dot(c, d, ["#8b4d38", "#a8653f", "#6d3f36"][seed % 3]);
    if (w > 3)
      line(
        c,
        "M" +
          pts
            .slice(0, 10)
            .map(([px, py]) => `${(px - w * 0.3).toFixed(1)} ${py.toFixed(1)}`)
            .join("L"),
        0.8,
        "#dba06c",
      );
  }
  const edges = {
    // Turf, roots, and the first of the earth. 1600 by 240; clear below 200.
    get soil() {
      return svg(1600, 240, (c) => {
        const r = rng(19),
          f = wave(3),
          lip = (x) => 34 + f(x / 300) * 10;
        dot(c, "M-10 0H1610V240H-10Z", "#140f19");
        strata(c, 0, 1600, 30, 236, 5, 0.75);
        for (const [x, y, q] of [
          [250, 120, 17],
          [610, 150, 11],
          [905, 104, 14],
          [1290, 136, 20],
          [1500, 96, 9],
          [90, 170, 9],
        ])
          form(
            c,
            `M${x - q} ${y}C${x - q} ${y - q * 0.9} ${x + q * 0.8} ${y - q} ${x + q} ${y}C${x + q} ${y + q * 0.7} ${x - q} ${y + q * 0.8} ${x - q} ${y}Z`,
            {
              box: [x - q, y - q, 2 * q, 2 * q],
              inks: STONE.slice(0, 5),
              gap: 3,
              len: 9,
              wide: 1.2,
              edge: 1.4,
              light: [0, -0.8, 0.4],
              seed: x,
            },
          );
        for (let i = 0; i < 22; i++) {
          const x = 20 + i * 73 + r() * 40;
          root_(
            c,
            x,
            lip(x) - 6,
            50 + r() ** 2 * 130,
            1.57 + (r() - 0.5) * 0.9,
            (r() - 0.5) * 0.3,
            2 + r() * 4.5,
            i + 3,
          );
        }
        let d = "M-10 -2H1610";
        for (let x = 1610; x >= -10; x -= 20) d += `L${x} ${lip(x).toFixed(1)}`;
        dot(c, d + "Z", NEAR[0]);
        const b = new Bins(),
          G = ramp(NEAR);
        for (let x = 0; x < 1600; x += 2.6)
          cut(
            b.get(G(Math.round((0.12 + r() * 0.42) * 6) / 6)),
            x,
            lip(x) - 14 + r() * 8,
            1.57 + (r() - 0.5) * 0.8,
            12 + r() ** 3 * 26,
            1.7,
            2,
          );
        b.flush(c);
      });
    },
    get den() {
      return svg(420, 210, den, "xMidYMax meet");
    },
  };
  // A fox asleep in its burrow, under a lamp somebody else remembered to light
  function den(c) {
    dot(c, "M14 210C10 96 92 22 210 20S412 96 406 210Z", "#2a1a20");
    const r = rng(6),
      b = new Bins(),
      S = ramp(["#1d1720", "#3a2428", "#6d3f36", "#a8653f", "#e3a765"]);
    for (let i = 0; i < 620; i++) {
      const a = Math.PI * (1 + r()),
        q = Math.sqrt(r()),
        x = 210 + Math.cos(a) * q * 192,
        y = 210 + Math.sin(a) * q * 186,
        l = Math.hypot(x - 312, y - 84);
      cut(
        b.get(
          S(Math.round((0.08 + 0.85 * Math.exp(-l / 74) + r() * 0.14) * 7) / 7),
        ),
        x,
        y,
        Math.atan2((y - 210) / 186, (x - 210) / 192) + 1.57,
        10 + r() * 18,
        1.5,
        2,
      );
    }
    b.flush(c);
    line(c, "M14 210C10 96 92 22 210 20S412 96 406 210", 4, "#0d0c14");
    for (const [x, y, l, a, k] of [
      [90, 58, 50, 1.4, 0.2],
      [142, 28, 44, 1.7, -0.24],
      [262, 24, 34, 1.5, 0.3],
      [352, 74, 46, 1.9, -0.2],
      [54, 98, 34, 1.2, 0.2],
    ])
      root_(c, x, y, l, a, k, 3.4, Math.round(x));
    line(c, "M312 32V70", 1.6, "#c9b98a");
    lantern(c, 312, 78, 0.95, 1);
    shadow2(c, 204, 194, 150);
    const E = {
      edge: 1.8,
      ink: INK,
      light: [0.5, -0.75, 0.4],
      gap: 3.4,
      len: 17,
      wide: 1.8,
    };
    form(
      c,
      "M112 160C108 112 154 82 208 84C268 86 316 116 312 160C306 190 268 196 210 196C152 196 116 190 112 160Z",
      {
        ...E,
        box: [106, 80, 210, 118],
        inks: FOX,
        flow: (x, y) => Math.atan2(y - 176, x - 206) + 1.75,
      },
    );
    form(
      c,
      "M302 134C338 176 284 210 214 200C176 196 150 188 134 174C176 182 214 178 240 164C262 152 276 130 302 134Z",
      {
        ...E,
        box: [130, 128, 190, 78],
        inks: FOX,
        flow: (x) => -0.2 - Math.max(0, x - 230) * 0.012,
      },
    );
    form(
      c,
      "M134 174C150 188 172 195 200 199C192 192 188 186 192 179C172 181 152 179 134 174Z",
      {
        ...E,
        box: [130, 170, 74, 32],
        inks: CREAM,
        base: 0.45,
        edge: 0,
        gap: 2.8,
        flow: () => 0.2,
      },
    );
    form(
      c,
      "M112 146C102 130 104 114 110 100C122 106 130 114 137 121C146 119 154 119 162 123C168 112 177 104 188 100C192 118 189 132 184 144C176 164 160 175 146 176C132 175 118 163 112 146Z",
      {
        ...E,
        box: [102, 98, 92, 80],
        inks: FOX,
        gap: 2.8,
        len: 12,
        flow: (x, y) => 1.57 + (x - 147) * 0.016,
      },
    );
    form(
      c,
      "M116 152C127 145 138 150 146 161C156 150 169 145 182 150C173 166 160 175 146 176C133 175 122 165 116 152Z",
      {
        ...E,
        box: [114, 144, 70, 34],
        inks: CREAM,
        base: 0.5,
        edge: 0,
        gap: 2.6,
        len: 10,
      },
    );
    dot(
      c,
      "M113 124C112 117 112 112 114 107C119 111 124 115 128 119ZM170 119C174 113 179 109 184 107C185 114 184 121 182 127Z",
      "#4a1a20",
    );
    line(c, "M121 143Q129 151 136 143M158 143Q165 151 173 143", 2.6);
    dot(c, "M140 166Q146 163 152 166Q151 173 146 173Q141 173 140 166Z", INK);
    form(
      c,
      "M186 128C204 140 206 168 192 186C200 190 210 190 216 186C230 164 226 134 206 116C198 116 190 120 186 128Z",
      {
        ...E,
        box: [184, 112, 44, 80],
        inks: SCARF,
        gap: 2.8,
        len: 12,
        flow: () => 1.4,
      },
    );
    line(
      c,
      "M194 132L212 124M202 146L221 140M203 164L223 162M198 180L217 180",
      3,
      "#f0c667",
    );
    line(
      c,
      "M66 96h15l-15 18h15M92 66h11l-11 13h11M92 124h7l-7 8h7",
      2.6,
      "#ffc14e",
    );
    shadow2(c, 344, 200, 30);
    form(c, "M334 180H356C357 192 354 200 345 200C336 200 333 192 334 180Z", {
      ...E,
      box: [332, 178, 26, 24],
      inks: STONE,
      gap: 2.4,
      len: 8,
    });
    line(c, "M356 184c9-1 9 10-1 10M340 174q-4-6 1-11t0-10", 1.8, "#a9bf9f");
  }
  const shadow2 = (c, x, y, w) => {
    c.fillStyle = "#0d0c14";
    c.fill(
      P(
        `M${x - w} ${y}C${x - w} ${y - w * 0.11} ${x + w} ${y - w * 0.11} ${x + w} ${y}C${x + w} ${y + w * 0.11} ${x - w} ${y + w * 0.11} ${x - w} ${y}Z`,
      ),
    );
  };

  /* ---------- raising the curtain, and keeping it all alive ---------- */
  let hero,
    paper,
    land,
    view,
    carve,
    calm,
    started = 0,
    clock = 4,
    last = 0,
    frame = 0,
    seen = true,
    stopped = false,
    ring = null,
    scope = null,
    slow = 0,
    wait = 0,
    sharp = 1,
    job = 0,
    glanced = 0,
    wide = 0,
    tall = 0;
  const ease = (t) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3,
    RISE = 2600;
  // The hill leans in while a card is read, and that must not be measured.
  const box = (e, b) => {
    const r = e.getBoundingClientRect(),
      zoom = b.width / hero.clientWidth || 1;
    return [r.left - b.left, r.top - b.top, r.width, r.height].map(
      (v) => v / zoom,
    );
  };
  function measure() {
    const b = hero.getBoundingClientRect(),
      m = hero.querySelector("#moon"),
      hold = m.style.transform;
    m.style.transform = "none";
    const [mx, my, mw] = box(m, b);
    m.style.transform = hold;
    const [sx, sy, sw, sh] = box(hero.querySelector("#stage"), b),
      W = hero.clientWidth,
      H = hero.clientHeight,
      q = box(hero.querySelector(".hero-copy"), b),
      r = Math.min(sw, sh) / 2;
    const L = layout(
      W,
      H,
      [mx + mw / 2, my + mw / 2, mw * 0.4],
      [sx + sw / 2, sy + sh / 2, r * 1.04],
    );
    view = {
      W,
      H,
      L,
      look: {
        moon: L.moon,
        stage: L.stage,
        horizon: L.wide ? H * 0.86 : H * 0.98,
        quiet: q,
        eddies: [
          [...L.stage.slice(0, 2), r * 1.5],
          ...(L.wide
            ? [
                [W * 0.955, H * 0.11, H * 0.13],
                [W * 0.335, H * 0.075, H * 0.1],
                [W * 0.045, H * 0.56, H * 0.12],
                [W * 0.612, H * 0.49, H * 0.08],
              ]
            : [
                [W * 0.1, H * 0.15, H * 0.055],
                [W * 0.93, H * 0.37, H * 0.06],
              ]),
        ],
      },
    };
    wide = W;
    tall = H;
  }
  function paintSky(now) {
    const { W, H, look } = view,
      up = started ? ease((now - started) / RISE) : 0,
      drop = calm ? 0 : (1 - up) * H * 0.62,
      // She comes up by the fold, clear of the words, and then drifts over.
      aside = calm || W < 861 ? 0 : Math.sqrt(1 - up) * W * 0.14;
    hero.querySelector("#moon").style.transform = drop
      ? `translate(${aside.toFixed(1)}px, ${drop.toFixed(1)}px)`
      : "";
    const o = {
      ...look,
      moon: [look.moon[0] + aside, look.moon[1] + drop, look.moon[2]],
    };
    if (ring) {
      const a = (now - ring.at) / 1500;
      if (a > 1) ring = null;
      else o.pulse = [ring.x, ring.y, a, (1 - a) ** 1.5];
    }
    if (carve)
      carve(
        W,
        H,
        Math.min(devicePixelRatio || 1, W > 760 ? 1.5 : 2) * sharp,
        clock,
        o,
      );
    else if (!paper.dataset.done) {
      paper.dataset.done = 1;
      const k = Math.min(devicePixelRatio || 1, 1.5);
      paper.width = W * k;
      paper.height = H * k;
      const c = paper.getContext("2d");
      c.scale(k, k);
      handSky(c, W, H, 0, look);
    }
  }
  // As smooth as the screen allows. If a device cannot keep up, the sky is cut a little coarser, then less often, then it rests.
  const PACES = [0, 32, 48, 98];
  function tick(now) {
    frame = 0;
    if (!awake()) return;
    frame = requestAnimationFrame(tick);
    if (!started) return; // the painter needs the time more than the sky does
    const rising = started && now - started < RISE + 100;
    if (now - last < (ring ? 0 : wait) - 4) return;
    const gap = now - last;
    if (last && gap < 1000) {
      clock += Math.min(gap, 120) / 1000;
      if (!rising) {
        slow += gap > wait + 24 ? 1 : -0.4;
        slow = Math.max(0, slow);
        if (slow > 24) {
          slow = 0;
          if (sharp > 0.7) sharp -= 0.2;
          else wait = PACES[PACES.indexOf(wait) + 1] ?? Infinity;
        }
      }
    }
    last = now;
    paintSky(now);
  }
  const awake = () =>
    !stopped &&
    seen &&
    !document.hidden &&
    !calm &&
    !document.getElementById("reading")?.open;
  function wake() {
    hero.classList.toggle("asleep", !awake());
    if (!frame && awake()) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  }
  function look(x, y) {
    // the fox and the telescope follow whatever is interesting
    if (!view || calm) return;
    const { L } = view,
      turn = (px, py) => Math.atan2(y - py, x - px);
    const head = land.querySelector(".head"),
      f = Math.max(
        -0.2,
        Math.min(0.26, turn(L.fox[0], L.fox[1] - 130 * L.fox[2]) + 0.6),
      );
    if (head && x > L.fox[0])
      head.style.transform = `rotate(${f.toFixed(3)}rad)`;
    if (scope)
      scope.style.transform = `rotate(${Math.max(-1.36, Math.min(-0.94, turn(L.tower[0], L.tower[1] - 230 * L.tower[2]) + 1.57)).toFixed(3)}rad)`;
  }
  async function build() {
    // Still the first time if the window changed before the hill was up.
    const mine = ++job,
      first = !started;
    measure();
    if (!first) wake();
    {
      const d = hero.querySelector("#moon .disc"),
        R = view.L.moon[2],
        q = Math.min(devicePixelRatio || 1, 2);
      if (d) {
        d.width = d.height = Math.ceil(R * 2.5 * q);
        const c = d.getContext("2d");
        c.scale(q, q);
        c.translate(R * 1.25, R * 1.25);
        moon(c, R);
      }
    }
    paintSky(first ? 0 : performance.now());
    const { W, H, L } = view,
      k = Math.min(devicePixelRatio || 1, 2),
      steps = paintLand(land, L, W, H, k);
    let t = performance.now();
    for (const _ of steps)
      if (performance.now() - t > 14) {
        await new Promise((ok) =>
          document.hidden
            ? setTimeout(ok, 0)
            : requestAnimationFrame(() => setTimeout(ok, 0)),
        );
        if (mine !== job) return;
        t = performance.now();
      }
    if (scope) scope.style.transform = "rotate(-1.05rad)";
    if (!first) return;
    land
      .querySelectorAll(".mist")
      .forEach((m, i) =>
        mistCuts(
          m,
          Math.min(1900, Math.round(W * 1.3)),
          Math.round(120 * L.s),
          i + 3,
          m.classList.contains("veil"),
        ),
      );
    const flies = land.querySelector(".flies");
    flies.replaceChildren();
    for (let i = 0; i < (L.wide ? 16 : 8); i++) {
      const f = el("i", "", flies);
      f.style.left = ((i * 37.7 + 31) % 100) + "%";
      f.style.top = (L.wide ? 72 + ((i * 13) % 24) : 82 + ((i * 7) % 15)) + "%";
      f.style.setProperty("--i", i);
    }
    const bird = land.querySelector(".bird"),
      q = L.wide ? 0.5 : 0.36,
      E = {
        inks: ["#17364a", "#2b5866", "#5c8a86", "#a9bf9f", "#fff0c4"],
        light: [0.2, -0.8, 0.4],
        gap: 2.6,
        len: 12,
        wide: 1.4,
        edge: 1.6,
        ink: INK,
      };
    const wing = (g) =>
      form(
        g,
        "M0 0C-14 -26 -44 -50 -92 -54C-88 -44 -84 -40 -78 -36C-80 -30 -74 -24 -66 -22C-66 -14 -58 -10 -50 -10C-46 -2 -36 4 -24 4C-14 8 -4 8 0 0Z",
        { ...E, box: [-94, -56, 96, 66], flow: () => 0.5 },
      );
    cutout(bird, "wing", [-98, -60, 102, 72], 100 * q, 70 * q, q, k, (g) => {
      g.scale(1, 0.86);
      wing(g);
    });
    cutout(bird, "", [-40, -26, 84, 52], 100 * q, 70 * q, q, k, (g) => {
      form(
        g,
        "M-38 6C-30 -6 -10 -14 8 -14C16 -20 32 -18 34 -6C36 4 28 10 18 10C0 18 -20 14 -38 6Z",
        { ...E, box: [-40, -22, 78, 40] },
      );
      dot(g, "M26 -6a3 3 0 1 1-.1 0ZM34 -4l5 3l-6 2z", "#ffc14e");
    });
    cutout(bird, "wing", [-98, -60, 102, 72], 100 * q, 70 * q, q, k, wing);
    started = performance.now();
    hero.classList.remove("waiting");
    hero.classList.add("open");
    if (calm) paintSky(started + 1e5);
    setTimeout(() => hero.classList.add("settled"), 4200);
  }
  function mount({ reducedMotion } = {}) {
    if (hero) return api;
    hero = document.querySelector(".hero");
    paper = document.getElementById("paint");
    land = hero?.querySelector(".land");
    if (!hero || !paper || !land) return api;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    calm = reducedMotion ?? motion.matches;
    hero.classList.toggle("calm", calm);
    hero.classList.add("waiting");
    try {
      carve = carver(paper, false);
    } catch {
      carve = null;
    }
    if (!carve) {
      const c = paper.cloneNode();
      paper.replaceWith(c);
      paper = c;
    }
    paper.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      stopped = true;
      // Without its context the canvas is blank white. The colours behind it will do.
      paper.style.visibility = "hidden";
    });
    paper.addEventListener("webglcontextrestored", () => {
      carve = carver(paper, false);
      stopped = false;
      paper.style.visibility = "";
      paintSky(performance.now());
      wake();
    });
    const raise = () =>
      build().catch((e) => {
        console.error(e);
        hero.classList.remove("waiting");
        hero.classList.add("open");
      });
    raise();
    wake();
    motion.addEventListener("change", () => {
      calm = motion.matches;
      hero.classList.toggle("calm", calm);
      paintSky(performance.now());
      wake();
    });
    new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    }).observe(hero);
    document.addEventListener("visibilitychange", wake);
    const reading = document.getElementById("reading");
    if (reading)
      new MutationObserver(wake).observe(reading, {
        attributes: true,
        attributeFilter: ["open"],
      });
    hero.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const now = performance.now();
      if (now - glanced < 90) return;
      glanced = now;
      const b = hero.getBoundingClientRect();
      look(e.clientX - b.left, e.clientY - b.top);
    });
    hero.addEventListener("pointerdown", (e) => {
      if (e.target.id !== "sky") return;
      const b = hero.getBoundingClientRect();
      pulse(e.clientX - b.left, e.clientY - b.top);
    });
    setInterval(() => {
      if (awake() && performance.now() - glanced > 5000 && view)
        look(
          view.W * (0.62 + Math.random() * 0.36),
          view.H * (0.08 + Math.random() * 0.4),
        );
    }, 6400);
    let rest;
    addEventListener("resize", () => {
      clearTimeout(rest);
      rest = setTimeout(() => {
        if (
          Math.abs(hero.clientWidth - wide) > 1 ||
          Math.abs(hero.clientHeight - tall) > 60
        ) {
          delete paper.dataset.done;
          raise();
          paintSky(performance.now() + 1e5);
        }
      }, 220);
    });
    return api;
  }
  // What a click landed on: the tower, the lantern tree, or nothing in particular
  function touch(x, y) {
    if (!view) return null;
    const { tower, tree } = view.L,
      inside = ([a, b, s], left, right, up) =>
        x > a - left * s && x < a + right * s && y < b && y > b - up * s;
    if (inside(tower, 90, 90, 300)) return "tower";
    if (inside(tree, 190, 190, 270)) return "tree";
    return null;
  }
  function pulse(x, y) {
    look(x, y);
    if (!calm && view) ring = { x, y, at: performance.now() };
  }
  // Says whether it is time for another picture: every time the screen is, unless the device is slow.
  function pacer() {
    let wait = 0,
      late = 0,
      last = 0;
    return (now) => {
      const gap = now - last;
      if (gap < wait - 4) return false;
      if (last && gap < 500) {
        late = Math.max(0, late + (gap > wait + 24 ? 1 : -0.4));
        if (late > 18) [late, wait] = [0, wait ? 50 : 32];
      }
      last = now;
      return true;
    };
  }
  const api = {
    mount,
    start() {
      stopped = false;
      if (hero) wake();
    },
    stop() {
      stopped = true;
      if (hero) wake();
    },
    setPointer: look,
    touch,
    pulse,
    sky,
    edges,
    den,
    pacer,
    kit: {
      rng,
      Bins,
      ramp,
      cut,
      form,
      line,
      dot,
      wave,
      lantern,
      snail,
      moon,
      moonFace,
      grass,
      vine: root_,
      fox,
    },
    ready: () => Boolean(started),
  };
  root.Scene = api;
  if (document.querySelector(".hero #paint, #paint")) mount();
})(globalThis);
