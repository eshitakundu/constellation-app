/* What the twelve creatures wear, and how they move.
   skins: shadow to light for each body, in drawing order; the last one repeats.
   marks: patches painted on a body. pen: colours for single shapes, by index.
   parts: layers, each up to a shape index, that move on their own. t is in seconds and every pose is at rest at 0. */
(function (root) {
  "use strict";
  const { sin, cos, min, max, PI } = Math;
  const turn = (x, y, a) => (c, t) => {
    c.translate(x, y);
    c.rotate(a(t));
    c.translate(-x, -y);
  };
  const swell = (x, y, sx, sy) => (c, t) => {
    c.translate(x, y);
    c.scale(sx(t), sy(t));
    c.translate(-x, -y);
  };
  const slide = (x, y) => (c, t) => c.translate(x(t), y(t));
  const none = () => 0,
    one = () => 1;
  const wave = (speed, size) => (t) => sin(t * speed) * size;
  // Starts softly, so a resting drawing never jumps into motion
  const eased = (t) => min(1, t / 1.6);
  const ripple =
    (speed, long, from, size, least = 0) =>
    (y, t) =>
      sin(y / long - t * speed) *
      (least + (max(0, y - from) / (400 - from)) * size) *
      eased(t);
  // A quick twitch every so often
  const twitch = (every, size) => (t) => {
    const p = (t % every) - every * 0.6;
    return p > 0 && p < 0.5 ? sin((p / 0.5) * PI * 2) * size : 0;
  };

  const INK = "#071420",
    CREAM = ["#7d6a58", "#c9a97c", "#f1dcae", "#fff6da"],
    GOLD = ["#6b3713", "#c07a28", "#f0b04a", "#ffe6a3"];
  const TEAL = ["#123039", "#1f5561", "#3b8d7e", "#a9d3b0"],
    DARK = ["#1d0f0d", "#3c2016", "#5d3420", "#8a5632"],
    FLAME = ["#5a241a", "#b04a2a", "#e6843f", "#fbc673"];
  // Everything between two circles: the bands on a moth's wing
  const ring = (x, y, a, b) =>
    `M${x} ${y - b}A${b} ${b} 0 1 1 ${x} ${y + b}V${y + a}${a ? `A${a} ${a} 0 1 0 ${x} ${y - a}` : ""}Z`;
  const breath = swell(200, 339, one, (t) => 1 + sin(t * 1.7) * 0.012);
  const bob = (speed, size) => slide(none, wave(speed, size));
  const stagNod = turn(136, 140, wave(0.9, 0.06));
  const pair = (x, y, r) => [
    [x, y, r],
    [400 - x, y, r],
  ];
  const rock = [turn(200, 220, wave(0.9, 0.03)), bob(1.3, 5)];
  const swanBob = bob(1.2, 4);

  root.Creatures.cast = {
    moth: {
      skins: [
        ["#6a2a1a", "#c4602c", "#eb9a48", "#ffd98a"],
        CREAM,
        ["#3c2218", "#7e4a2a", "#c08a50", "#f3d59b"],
      ],
      marks: {
        0: [
          { d: ring(200, 230, 96, 260), inks: TEAL },
          { d: ring(200, 230, 86, 98), inks: DARK },
        ],
        1: [
          { d: ring(196, 186, 0, 62), inks: FLAME },
          { d: ring(196, 186, 62, 70), inks: DARK },
          { d: ring(196, 186, 146, 162), inks: TEAL },
          { d: ring(196, 186, 162, 300), inks: FLAME },
        ],
      },
      fine: "#4b2418",
      parts: [
        {
          to: 24,
          mirror: true,
          move: [
            swell(203, 200, (t) => 0.91 + cos(t * 2.3) * 0.09, one),
            turn(203, 200, (t) => (1 - cos(t * 2.3)) * -0.025),
          ],
        },
        {
          to: 52,
          sleep: {
            lids: [
              [210, 126, 8],
              [190, 126, 8],
            ],
            lid: ["#e8b070", "#2b1712"],
          },
        },
        { to: 62, mirror: true, move: [turn(205, 121, wave(1.4, 0.06))] },
      ],
      all: [bob(2.3, 4)],
      pale: [53, 62],
    },
    owl: {
      skins: [
        ["#2e1a18", "#6b412a", "#a3703f", "#d9ab69"],
        ["#234a35", "#3f7a4f", "#8cb56a", "#dbe3a0"],
        ["#234a35", "#3f7a4f", "#8cb56a", "#dbe3a0"],
        ["#234a35", "#3f7a4f", "#8cb56a", "#dbe3a0"],
        ["#234a35", "#3f7a4f", "#8cb56a", "#dbe3a0"],
        ["#4a2718", "#96582b", "#cf8f48", "#f4ce86"],
        ["#381d18", "#763c22", "#b06a34", "#e6ac62"],
        GOLD,
      ],
      marks: {
        5: [
          {
            d: "M200 200C250 196 262 250 240 338H160C138 250 150 196 200 200Z",
            inks: CREAM,
          },
          {
            d: "M200 128C216 96 258 98 278 130C284 176 246 196 212 184L200 196L188 184C154 196 116 176 122 130C142 98 184 96 200 128Z",
            inks: CREAM,
          },
        ],
      },
      fine: "#6d3d22",
      parts: [
        { to: 4 },
        { to: 58, move: [breath] },
        {
          to: 69,
          move: [
            breath,
            slide((t) => max(-1, min(1, sin(t * 0.8) * 2.6)) * 5, none),
          ],
          lids: [
            [236, 148, 35],
            [164, 148, 35],
          ],
          lid: ["#b06a34", "#5b2f1c"],
          every: 4.1,
        },
        { to: 71, move: [breath] },
        { to: 72 },
      ],
    },
    jellyfish: {
      skins: [
        ["#7a2f3a", "#cf6650", "#f6a878", "#ffe3bd"],
        ["#7a2f3a", "#cf6650", "#f6a878", "#ffe3bd"],
        ["#6b2436", "#c4503f", "#f08a55", "#ffd9a0"],
      ],
      marks: {
        2: [
          {
            d: "M60 166Q200 128 340 166V220H60Z",
            inks: ["#8a3a42", "#e2836a", "#ffc99a", "#fff0cf"],
          },
        ],
      },
      line: "#f6a878",
      fine: "#8a2f34",
      pen: { 32: INK },
      parts: [
        { to: 11, warp: ripple(2.2, 34, 185, 26) },
        {
          to: 33,
          move: [
            swell(
              200,
              186,
              (t) => 1 + sin(t * 1.9) * 0.035,
              (t) => 1 - sin(t * 1.9) * 0.055,
            ),
          ],
          lids: [
            [232, 130, 22],
            [168, 130, 22],
          ],
          lid: ["#e27a4d", "#6b2436"],
          every: 5.3,
        },
      ],
      all: [bob(1.9, -8)],
    },
    whale: {
      skins: [
        ["#122b4a", "#2a5a86", "#5b95b5", "#c4e2d8"],
        ["#0f2440", "#234e78", "#4c86a8", "#b0d6d2"],
        ["#0c3340", "#1f6b72", "#5aa79b", "#d9efd0"],
      ],
      marks: {
        0: [
          {
            d: "M30 240C96 254 150 248 190 228C250 236 300 222 350 176L330 310H30Z",
            inks: CREAM,
          },
        ],
      },
      line: "#fff0cf",
      fine: "#8d7a62",
      pen: { 1: INK, 20: "#0c2036", 41: "#17375c" },
      parts: [
        { to: 9, move: rock },
        { to: 14, move: [...rock, turn(166, 246, wave(1.3, 0.16))] },
        {
          to: 19,
          move: rock,
          lids: [[134, 210, 13]],
          lid: ["#3d749b", "#0c2036"],
          every: 4.7,
        },
        {
          to: 24,
          move: [
            ...rock,
            swell(
              150,
              124,
              (t) => 1 + sin(t * 2.6) * 0.06,
              (t) => 1 + sin(t * 2.6) * 0.12,
            ),
          ],
        },
        { to: 41, move: rock },
        { to: 43, move: [slide(wave(1.1, 10), none)] },
      ],
    },
    snail: {
      skins: [
        ["#6b3a1c", "#b9742f", "#e9b362", "#ffe6b0"],
        ["#4d1218", "#a02c20", "#d2512c", "#f59a58"],
        ["#3a2a2c", "#77504a", "#b58168", "#ebc59a"],
      ],
      line: "#ffd48a",
      fine: "#7c1f1b",
      pen: { 1: "#e9b362", 12: INK, 26: "#ffd9a0", 13: "#8a5426" },
      thick: [1],
      parts: [
        {
          to: 0,
          move: [swell(372, 310, (t) => 1 + sin(t * 1.5) * 0.014, one)],
        },
        {
          to: 11,
          move: [
            swell(372, 310, (t) => 1 + sin(t * 1.5) * 0.014, one),
            turn(78, 200, wave(1.1, 0.1)),
          ],
          lids: [
            [32, 138, 10],
            [85, 126, 10],
          ],
          lid: ["#e9b362", "#6b3a1c"],
          every: 5.6,
        },
        { to: 24 },
        { to: 87, move: [turn(222, 296, wave(1.5, 0.022))] },
        { to: 89, move: [turn(282, 60, wave(1.8, 0.16))] },
      ],
    },
    cat: {
      skins: [CREAM],
      edge: "#05101c",
      line: "#fff0cf",
      fine: "#fff0cf",
      parts: [
        { move: [turn(238, 330, (t) => sin(t * 1.3) * 0.1)] },
        {},
        {
          move: [turn(200, 190, wave(0.8, 0.05))],
          lids: pair(236, 132, 24),
          lid: ["#35597a", "#0a1524"],
          every: 3.7,
        },
      ],
    },
    swan: {
      skins: [CREAM],
      line: "#fff0cf",
      fine: "#7d9aa0",
      parts: [
        { move: [slide(wave(1, -9), none)] },
        { move: [swanBob, turn(200, 268, (t) => (cos(t * 1.2) - 1) * 0.05)] },
        {
          move: [swanBob],
          lids: [[114, 70, 8]],
          lid: ["#d5dccd", "#22404d"],
          every: 4.4,
        },
        {
          move: [
            swanBob,
            turn(200, 268, (t) => (cos(t * 1.2 - 0.3) - cos(0.3)) * 0.07),
          ],
        },
        { move: [swanBob] },
      ],
    },
    koi: {
      skins: [CREAM],
      line: "#ffe3b0",
      fine: "#a8703f",
      parts: [
        {
          warp: ripple(2.6, 66, 0, 17, 3),
          sleep: {
            lids: [
              [209.6, 67.2, 11.4],
              [159, 62.3, 11.4],
            ],
            lid: ["#d9572f", "#2b1712"],
          },
        },
        { move: [bob(1.1, -9)] },
      ],
    },
    stag: {
      skins: [CREAM],
      line: "#fff0cf",
      fine: "#8a5a34",
      parts: [
        {},
        { move: [turn(312, 232, twitch(2.7, 0.22))] },
        {},
        {
          move: [stagNod],
          lids: [[119, 122, 11]],
          lid: ["#b9723a", "#3f1c14"],
          every: 4.3,
        },
        { move: [stagNod, turn(150, 116, twitch(3.4, 0.2))] },
      ],
    },
    beetle: {
      skins: [CREAM],
      line: "#ffe3b0",
      fine: "#6b241a",
      parts: [
        { mirror: true, move: [turn(256, 224, wave(3.4, 0.045))] },
        { move: [turn(200, 48, wave(1, 0.2))] },
        { mirror: true, move: [turn(252, 160, wave(2, 0.025))] },
        { lids: pair(222, 114, 12), lid: ["#8b5230", "#2a1712"], every: 4.2 },
      ],
      all: [bob(1.1, 3)],
    },
    octopus: {
      skins: [
        CREAM,
        ["#5e1a1c", "#b5442b", "#ea8246", "#ffc988"],
        ["#5e1a1c", "#b5442b", "#ea8246", "#ffc988"],
        ["#5e1a1c", "#b5442b", "#ea8246", "#ffc988"],
        ["#6b1f1d", "#c4502e", "#f29150", "#ffd79a"],
      ],
      line: INK,
      fine: "#ffe3b0",
      pen: { 47: "#9c3a24" },
      parts: [
        { to: 33, warp: ripple(2, 40, 165, 20) },
        {
          to: 51,
          move: [
            swell(
              200,
              214,
              (t) => 1 + sin(t * 1.7) * 0.02,
              (t) => 1 - sin(t * 1.7) * 0.03,
            ),
          ],
          lids: [
            [234, 160, 23],
            [166, 160, 23],
          ],
          lid: ["#de7440", "#5e1a1c"],
          every: 3.9,
        },
      ],
      all: [bob(1.7, -5)],
    },
    serpent: {
      skins: [
        ["#5b3114", "#b9792c", "#efb654", "#ffe9ac"],
        ["#0f3b35", "#2a7d62", "#74b778", "#e3efac"],
      ],
      line: "#ffd98a",
      fine: "#12443a",
      parts: [
        { to: 35, move: [turn(200, 206, (t) => t * 0.06)] },
        { to: 38 },
        {
          to: 91,
          move: [turn(200, 206, wave(0.8, 0.1))],
          eyes: [84],
          lid: ["#4e9a6b", "#0f3b35"],
          every: 4.6,
        },
        { to: 93 },
      ],
    },
  };
})(globalThis);
