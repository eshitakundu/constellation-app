/* Twelve creatures, drawn in code on a 400 × 400 plate, and the card they live on.
   Shape kinds: body (filled and outlined), line, fine, gold (solid dot), dark (solid shadow). */
(function (root) {
  "use strict";
  const n = (v) => Math.round(v * 10) / 10;
  const TAU = Math.PI * 2;
  const circle = (x, y, r) =>
    `M${n(x + r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x - r)} ${n(y)}A${n(r)} ${n(r)} 0 1 1 ${n(x + r)} ${n(y)}Z`;
  const poly = (points, close) =>
    "M" +
    points.map((p) => `${n(p[0])} ${n(p[1])}`).join("L") +
    (close ? "Z" : "");
  // A right-hand outline from top centre to bottom centre, mirrored into a whole shape.
  function sym(x, y, segs) {
    let d = `M${x} ${y}`;
    for (const s of segs) d += `C${s.join(" ")}`;
    const ends = [[x, y], ...segs.map((s) => [s[4], s[5]])];
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      d += `C${400 - s[2]} ${s[3]} ${400 - s[0]} ${s[1]} ${400 - ends[i][0]} ${ends[i][1]}`;
    }
    return d + "Z";
  }
  // A tapering ribbon along a curve: tails, arms, snakes.
  function ribbon(path, width, steps = 60) {
    const left = [],
      right = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        [x, y] = path(t),
        [a, b] = path(Math.min(1, t + 0.004)),
        [c, e] = path(Math.max(0, t - 0.004));
      const angle = Math.atan2(b - e, a - c) + Math.PI / 2,
        w = width(t);
      left.push([x + Math.cos(angle) * w, y + Math.sin(angle) * w]);
      right.unshift([x - Math.cos(angle) * w, y - Math.sin(angle) * w]);
    }
    return poly([...left, ...right], true);
  }
  function spark(x, y, r) {
    const k = r * 0.16;
    return `M${n(x)} ${n(y - r)}Q${n(x + k)} ${n(y - k)} ${n(x + r)} ${n(y)}Q${n(x + k)} ${n(y + k)} ${n(x)} ${n(y + r)}Q${n(x - k)} ${n(y + k)} ${n(x - r)} ${n(y)}Q${n(x - k)} ${n(y - k)} ${n(x)} ${n(y - r)}Z`;
  }
  const moon = (x, y, r) =>
    `M${n(x + r * 0.35)} ${n(y - r)}A${r} ${r} 0 1 0 ${n(x + r * 0.35)} ${n(y + r)}A${n(r * 1.05)} ${n(r * 1.05)} 0 0 1 ${n(x + r * 0.35)} ${n(y - r)}Z`;
  const range = (count, fn) =>
    Array.from({ length: count }, (_, i) =>
      fn(i, count > 1 ? i / (count - 1) : 0),
    );
  const both = (kind, d) => ({ kind, d, both: true });
  const one = (kind, d) => ({ kind, d });
  const bez = (a, b, c, e) => (t) =>
    [0, 1].map(
      (i) =>
        (1 - t) ** 3 * a[i] +
        3 * (1 - t) ** 2 * t * b[i] +
        3 * (1 - t) * t * t * c[i] +
        t ** 3 * e[i],
    );

  const draw = {
    moth: () => [
      both(
        "body",
        "M208 236C234 238 284 244 300 268C312 300 292 346 268 372C262 340 254 338 244 326C230 306 214 280 206 250Z",
      ),
      both(
        "body",
        "M206 176C224 116 292 60 382 66C388 86 372 104 378 124C384 146 362 160 360 182C340 224 262 244 206 222Z",
      ),
      ...range(7, (i, t) =>
        both(
          "fine",
          `M210 ${188 + i * 4}Q${270 + i * 6} ${120 + t * 90} ${368 - t * 60} ${78 + t * 146}`,
        ),
      ),
      ...range(4, (i) =>
        both(
          "fine",
          `M212 ${246 + i * 4}Q${244 - i * 4} ${268 + i * 12} ${292 - i * 14} ${290 + i * 18}`,
        ),
      ),
      both("dark", circle(306, 138, 25)),
      both("line", circle(306, 138, 25)),
      both("gold", moon(307, 138, 15)),
      both("dark", circle(264, 284, 15)),
      both("line", circle(264, 284, 15)),
      both("gold", spark(264, 284, 11)),
      ...range(6, (i) =>
        both("gold", circle(366 - i * 3 - i * i * 1.6, 96 + i * 19, 2.6)),
      ),
      one(
        "body",
        sym(200, 142, [
          [216, 142, 220, 162, 214, 178],
          [222, 214, 214, 268, 200, 300],
        ]),
      ),
      ...range(7, (i) =>
        one(
          "fine",
          `M${188 + i * 0.8} ${200 + i * 12}Q200 ${208 + i * 12} ${212 - i * 0.8} ${200 + i * 12}`,
        ),
      ),
      ...range(9, (i) =>
        both(
          "fine",
          `M${202 + i * 1.6} ${150 + (i % 3) * 3}l${3 + i * 0.4} ${10 + (i % 2) * 4}`,
        ),
      ),
      one("body", circle(200, 132, 13)),
      both("gold", circle(206, 130, 3)),
      both("line", "M205 121C212 92 232 72 258 66"),
      ...range(9, (i, t) =>
        both(
          "fine",
          `M${206 + t * 46} ${116 - Math.sin(t * 1.5) * 50}l${9 - t * 3} ${3 + t * 6}m${-9 + t * 3} ${-3 - t * 6}l${-7 + t * 3} ${-8 + t * 1}`,
        ),
      ),
    ],
    owl: () => [
      one(
        "line",
        "M84 338C140 326 260 350 324 334M300 338C316 330 326 318 340 316M112 334C104 324 92 320 82 322",
      ),
      one(
        "body",
        sym(200, 96, [
          [226, 96, 244, 84, 268, 62],
          [274, 96, 276, 120, 276, 148],
          [300, 200, 288, 296, 236, 326],
          [224, 340, 212, 350, 200, 352],
        ]),
      ),
      both(
        "body",
        "M272 160C312 196 316 272 278 330C262 306 250 262 256 214C258 194 264 176 272 160Z",
      ),
      ...range(6, (i) =>
        both(
          "fine",
          `M${264 + i * 2} ${196 + i * 18}Q${286 - i} ${212 + i * 18} ${298 - i * 3} ${206 + i * 20}`,
        ),
      ),
      ...range(6, (row) =>
        range(5 - (row > 3 ? row - 3 : 0), (i, _) => {
          const count = 5 - (row > 3 ? row - 3 : 0),
            x = 200 + (i - (count - 1) / 2) * 22 + (row % 2 ? 0 : 0),
            y = 212 + row * 19;
          return one(
            "fine",
            `M${x - 10} ${y}Q${x} ${y + 18} ${x + 10} ${y}M${x} ${y + 3}v6`,
          );
        }),
      ).flat(),
      both("dark", circle(236, 148, 34)),
      both("line", circle(236, 148, 34)),
      both("fine", circle(236, 148, 28)),
      ...range(16, (i) =>
        both(
          "fine",
          `M${n(236 + Math.cos((i / 16) * TAU) * 21)} ${n(148 + Math.sin((i / 16) * TAU) * 21)}L${n(236 + Math.cos((i / 16) * TAU) * 27)} ${n(148 + Math.sin((i / 16) * TAU) * 27)}`,
        ),
      ),
      both("gold", circle(236, 148, 17)),
      both("dark", circle(233, 146, 9)),
      both("gold", circle(236, 142, 2.5)),
      one("gold", "M200 158C208 166 208 180 200 192C192 180 192 166 200 158Z"),
      both("line", "M206 112C222 104 246 104 266 116"),
      one("gold", moon(196, 116, 9)),
      ...range(3, (i) => both("line", `M${214 + i * 9} 338q3 8 0 15`)),
    ],
    jellyfish: () => [
      ...range(8, (i) =>
        one(
          "line",
          poly(
            range(34, (k, t) => [
              110 + i * 25.7 + Math.sin(t * 9 + i * 1.3) * (3 + t * 11),
              190 + t * (130 + ((i * 37) % 60)),
            ]),
          ),
        ),
      ),
      ...[-1, 1].flatMap((s) => [
        one(
          "body",
          ribbon(
            (t) => [200 + s * (16 + Math.sin(t * 7) * 17), 186 + t * 172],
            (t) => 15 * (1 - t) ** 0.7 + 0.5,
          ),
        ),
        one(
          "fine",
          poly(
            range(30, (k, t) => [
              200 + s * (16 + Math.sin(t * 7) * 17),
              190 + t * 160,
            ]),
          ),
        ),
      ]),
      one(
        "body",
        sym(200, 46, [
          [284, 46, 326, 112, 322, 186],
          [314, 202, 300, 200, 292, 188],
          [282, 206, 262, 206, 252, 190],
          [240, 208, 220, 208, 200, 192],
        ]),
      ),
      both("fine", "M200 58C268 58 308 114 308 178"),
      ...range(4, (i) =>
        both(
          "fine",
          `M200 60Q${216 + i * 24} ${84 + i * 6} ${222 + i * 24} ${190 - i * 3}`,
        ),
      ),
      both("dark", circle(228, 124, 20)),
      both("gold", moon(231, 124, 14)),
      ...range(5, (i) => both("gold", circle(216 + i * 21, 176 - i * 4, 2.6))),
      both("gold", circle(214, 160, 4)),
      one("line", "M192 168Q200 175 208 168"),
      one("gold", spark(200, 88, 12)),
    ],
    whale: () => [
      one(
        "body",
        "M46 236C42 166 108 122 190 128C256 132 296 170 326 160C340 144 336 112 314 90C340 86 362 100 368 122C378 102 392 92 398 94C400 126 386 156 358 172C346 236 286 290 196 292C108 296 50 284 46 236Z",
      ),
      one("line", "M48 240C96 252 150 246 188 226"),
      ...range(8, (i) =>
        one(
          "fine",
          `M${58 + i * 13} ${254 + i * 2.2}C${110 + i * 12} ${276 - i * 2} ${160 + i * 12} ${274 - i * 4} ${206 + i * 11} ${250 - i * 5}`,
        ),
      ),
      one("body", "M176 236C190 262 186 308 156 336C136 318 138 274 150 244Z"),
      ...range(4, (i) =>
        one(
          "fine",
          `M${158 + i * 6} 254Q${162 + i * 4} 290 ${152 + i * 2} 322`,
        ),
      ),
      one("dark", circle(136, 212, 10)),
      one("gold", circle(136, 212, 6)),
      one("dark", circle(134, 211, 3)),
      one("line", "M120 200Q136 192 150 202"),
      one(
        "line",
        "M150 122C148 96 130 78 106 80M150 122C152 92 174 74 198 82M150 120C150 100 150 84 151 62",
      ),
      one("gold", spark(100, 78, 13)),
      one("gold", spark(151, 50, 15)),
      one("gold", spark(206, 82, 11)),
      ...range(16, (i) =>
        one(
          "gold",
          circle(
            172 + ((i * 53) % 146),
            146 + ((i * 29) % 56) + (i % 3) * 5,
            1.6 + (i % 3),
          ),
        ),
      ),
      one("fine", "M338 158Q352 140 350 112M348 160Q372 140 384 112"),
      one("line", "M20 330q18-14 36 0t36 0t36 0M250 336q18-14 36 0t36 0t36 0"),
    ],
    snail: () => {
      const spiral = (t) => {
        const a = t * TAU * 2.6 + 2.6,
          r = 104 * (1 - t) ** 0.85 + 3;
        return [222 + Math.cos(a) * r, 188 + Math.sin(a) * r];
      };
      return [
        one(
          "body",
          "M52 214C40 236 48 268 84 290C120 312 250 318 372 316C356 296 326 280 300 270C230 262 150 266 122 240C108 224 110 204 98 196C82 188 62 196 52 214Z",
        ),
        one("line", "M66 200C58 174 48 158 36 148M88 194C90 168 90 152 84 134"),
        one("gold", circle(33, 144, 8)),
        one("gold", circle(83, 128, 8)),
        one("dark", circle(31, 143, 3)),
        one("dark", circle(82, 127, 3)),
        one("line", "M58 238Q68 248 80 242"),
        ...range(12, (i) =>
          one("fine", `M${112 + i * 20} ${296 + Math.min(i, 5)}q5 7 11 1`),
        ),
        one("body", circle(222, 188, 104)),
        one("line", poly(range(120, (i, t) => spiral(t)))),
        ...range(46, (i, t) => {
          const [x, y] = spiral(t * 0.82),
            [a, b] = spiral(Math.min(1, t * 0.82 + 0.385));
          return one(
            "fine",
            `M${n(x)} ${n(y)}L${n(x + (a - x) * 0.62)} ${n(y + (b - y) * 0.62)}`,
          );
        }),
        one("dark", "M252 268V236A16 16 0 0 1 284 236V252Z"),
        one("line", "M252 272V236A16 16 0 0 1 284 236V258"),
        one("gold", circle(278, 246, 2.6)),
        one("dark", circle(286, 176, 13)),
        one("gold", circle(286, 176, 11)),
        one("dark", "M285 164h2v24h-2zM274 175h24v2h-24z"),
        one("body", "M270 98L272 62H292L294 116Z"),
        one("line", "M282 54q-12-10 0-20t2-20"),
        one("gold", spark(290, 8, 7)),
      ];
    },
    cat: () => [
      one(
        "body",
        ribbon(
          bez([238, 326], [330, 350], [388, 270], [330, 214]),
          (t) => 13 - t * 4,
        ),
      ),
      one("gold", circle(328, 210, 4)),
      ...range(6, (i) => {
        const [x, y] = bez(
          [238, 326],
          [330, 350],
          [388, 270],
          [330, 214],
        )(0.35 + i * 0.1);
        return one("fine", `M${n(x - 9)} ${n(y - 5)}L${n(x + 8)} ${n(y + 6)}`);
      }),
      one(
        "body",
        sym(200, 176, [
          [236, 176, 252, 208, 262, 250],
          [280, 300, 268, 346, 236, 350],
          [220, 352, 210, 352, 200, 352],
        ]),
      ),
      one(
        "body",
        sym(200, 92, [
          [216, 92, 228, 92, 238, 82],
          [250, 66, 262, 52, 272, 40],
          [280, 70, 280, 100, 276, 126],
          [280, 172, 240, 196, 200, 196],
        ]),
      ),
      both("fine", "M246 84C256 72 262 64 267 56C271 74 271 88 270 100"),
      both("dark", "M214 134Q234 112 256 130Q236 150 214 134Z"),
      both("gold", "M217 134Q234 117 252 130Q236 146 217 134Z"),
      both("dark", "M235 121q6 10 0 20q-6-10 0-20z"),
      one("gold", "M192 152h16l-8 9z"),
      both("line", "M200 161q4 12 16 9"),
      ...range(3, (i) =>
        both(
          "fine",
          `M228 ${156 + i * 6}Q266 ${146 + i * 10} 312 ${142 + i * 17}`,
        ),
      ),
      one("gold", moon(196, 112, 10)),
      both("line", "M226 350C214 330 216 300 224 280"),
      ...range(2, (i) => both("line", `M${212 + i * 10} 350q-2-7 0-11`)),
      one("gold", circle(200, 212, 7)),
      one("line", "M160 196Q200 218 240 196"),
      ...range(5, (i) =>
        both("fine", `M${262 - i * 0.5} ${262 + i * 14}q-14 0 -20 8`),
      ),
      ...range(9, (i) =>
        one(
          "gold",
          circle(182 + ((i * 17) % 38), 236 + i * 9, 1.4 + (i % 3) * 0.7),
        ),
      ),
    ],
    swan: () => [
      one(
        "line",
        "M40 330q20-12 40 0t40 0t40 0t40 0t40 0t40 0t40 0M90 352q20-12 40 0t40 0t40 0t40 0",
      ),
      one(
        "body",
        "M100 236C96 306 160 330 232 326C302 324 352 286 372 214C340 236 320 232 300 226C250 198 180 196 100 236Z",
      ),
      one(
        "body",
        ribbon(
          (t) => {
            const p = [
              [128, 268],
              [44, 214],
              [210, 132],
              [118, 72],
            ];
            return bez(...p)(t);
          },
          (t) => 24 - t * 12.5,
        ),
      ),
      one(
        "body",
        "M136 80C132 58 108 48 90 60C78 68 72 82 58 98C74 104 90 100 104 96C120 98 136 94 136 80Z",
      ),
      one(
        "dark",
        "M92 66C80 74 72 86 58 98C72 103 84 101 96 97C92 88 90 78 92 66Z",
      ),
      one("gold", "M88 76C78 82 70 90 58 98C70 102 82 100 92 97Z"),
      one("gold", circle(106, 72, 4)),
      ...range(6, (i) =>
        one(
          "body",
          `M${164 + i * 4} ${280 - i * 6}C${206 + i * 10} ${246 - i * 17} ${276 + i * 9} ${226 - i * 17} ${372 - i * 6} ${190 - i * 20}C${352 - i * 6} ${236 - i * 18} ${280} ${300 - i * 9} ${164 + i * 4} ${280 - i * 6}Z`,
        ),
      ),
      ...range(6, (i) =>
        one(
          "fine",
          `M${190 + i * 8} ${274 - i * 9}Q${280 + i * 4} ${252 - i * 16} ${346 - i * 6} ${208 - i * 19}`,
        ),
      ),
      one(
        "gold",
        "M94 52L90 30L102 42L110 24L116 42L130 34L124 54Q108 46 94 52Z",
      ),
      ...range(5, (i) =>
        one("gold", circle(150 + i * 26, 304 + Math.sin(i) * 4, 2.4)),
      ),
    ],
    koi: () => {
      const spine = bez([128, 44], [300, 96], [84, 214], [246, 318]);
      const w = (t) =>
        47 *
          Math.min(1, t / 0.2) ** 0.5 *
          (1 - 0.88 * Math.max(0, (t - 0.2) / 0.8) ** 1.25) +
        0.5;
      const at = (t, side) => {
        const [x, y] = spine(t),
          [a, b] = spine(t + 0.01),
          g = Math.atan2(b - y, a - x),
          s = w(t) * side;
        return [x - Math.sin(g) * s, y + Math.cos(g) * s, g];
      };
      const scales = [];
      for (let r = 0; r < 14; r++)
        for (let k = -2; k <= 2; k++) {
          const t = 0.3 + r * 0.046,
            side = (k + (r % 2) * 0.5) / 2.7;
          if (Math.abs(side) > 0.8) continue;
          const [x, y, g] = at(t, side),
            q = w(t) * 0.23,
            sx = Math.sin(g),
            cx = Math.cos(g);
          scales.push(
            one(
              "fine",
              `M${n(x - sx * q)} ${n(y + cx * q)}Q${n(x + cx * q * 2)} ${n(y + sx * q * 2)} ${n(x + sx * q)} ${n(y - cx * q)}`,
            ),
          );
          if ((r * 3 + k * 5) % 7 === 0)
            scales.push(one("gold", circle(x, y, q * 0.8)));
        }
      const gill = range(12, (i, t) => {
        const p = at(0.24 + 0.05 * Math.sin(t * Math.PI), -0.98 + t * 1.96);
        return [p[0], p[1]];
      });
      const eyes = [-0.72, 0.72].map((s) => at(0.11, s));
      const lips = [-1, 1].map((s) => at(0.03, s));
      return [
        one(
          "body",
          "M236 304C286 300 326 270 372 276C348 296 338 312 346 332C354 356 340 378 316 390C312 360 276 344 240 326Z",
        ),
        ...range(6, (i) =>
          one(
            "fine",
            `M254 316Q${296 + i} ${300 + i * 9} ${354 - i * 8} ${284 + i * 19}`,
          ),
        ),
        one("body", "M212 112C254 78 296 78 332 104C304 128 262 150 214 152Z"),
        one("body", "M126 128C84 132 54 160 46 202C86 200 130 190 158 166Z"),
        one(
          "body",
          "M196 250C230 226 262 226 284 244C262 262 232 272 208 272Z",
        ),
        one(
          "body",
          "M158 216C132 226 118 246 118 268C142 264 162 252 172 238Z",
        ),
        ...range(5, (i) =>
          one(
            "fine",
            `M222 ${120 + i * 6}Q266 ${100 + i * 8} ${316 - i * 14} ${103 + i * 7}M146 ${138 + i * 6}Q98 ${152 + i * 8} ${62 + i * 13} ${188 + i}`,
          ),
        ),
        one("body", ribbon(spine, w, 90)),
        ...scales,
        one("line", poly(gill)),
        ...eyes.flatMap(([x, y]) => [
          one("dark", circle(x, y, 7.5)),
          one("gold", circle(x, y, 5.5)),
          one("dark", circle(x, y, 2.4)),
        ]),
        one(
          "line",
          `M${n(lips[0][0])} ${n(lips[0][1])}q-4 -22 -26 -24M${n(lips[1][0])} ${n(lips[1][1])}q-22 0 -28 20`,
        ),
        one("gold", spark(166, 72, 12)),
        ...[
          [60, 300, 12],
          [340, 40, 14],
          [58, 80, 8],
          [120, 346, 7],
          [348, 190, 6],
        ].map((p) => one("line", circle(...p))),
      ];
    },
    stag: () => {
      const branch = [
        [
          [214, 128],
          [226, 84],
          [300, 104],
          [316, 26],
        ],
        [
          [238, 98],
          [240, 70],
          [226, 50],
          [236, 24],
        ],
        [
          [270, 90],
          [284, 74],
          [276, 52],
          [282, 34],
        ],
        [
          [290, 78],
          [322, 82],
          [348, 70],
          [360, 46],
        ],
        [
          [256, 96],
          [292, 116],
          [332, 114],
          [352, 96],
        ],
      ];
      return [
        ...branch.map((p, i) =>
          both(
            "body",
            ribbon(bez(...p), (t) => (i ? 5 : 8.5) * (1 - t) + 1.2, 24),
          ),
        ),
        ...branch.map((p) => both("gold", spark(p[3][0], p[3][1] - 5, 8))),
        both(
          "body",
          "M240 156C268 132 304 130 330 146C314 178 278 190 246 182Z",
        ),
        both("fine", "M250 168Q286 150 318 150M254 174Q284 170 306 162"),
        one(
          "body",
          sym(200, 236, [
            [246, 250, 256, 290, 288, 318],
            [276, 320, 272, 322, 266, 322],
            [280, 340, 274, 346, 268, 356],
            [258, 350, 254, 350, 248, 348],
            [252, 366, 242, 374, 236, 384],
            [226, 374, 220, 374, 214, 370],
            [210, 382, 206, 388, 200, 396],
          ]),
        ),
        ...range(9, (i, t) =>
          both(
            "fine",
            `M${204 + i * 6} ${316 - i + (i % 3) * 7}q2 14 ${1 + t * 4} 26`,
          ),
        ),
        one(
          "body",
          sym(200, 116, [
            [232, 116, 252, 138, 252, 172],
            [250, 216, 234, 252, 228, 282],
            [224, 304, 212, 312, 200, 312],
          ]),
        ),
        both("dark", "M218 190Q234 174 246 188Q236 204 218 190Z"),
        both("gold", circle(233, 189, 5.5)),
        both("line", "M214 176Q234 162 248 176"),
        one(
          "dark",
          sym(200, 280, [
            [216, 280, 224, 286, 218, 296],
            [212, 306, 206, 306, 200, 306],
          ]),
        ),
        both("gold", circle(210, 291, 3)),
        one("gold", moon(196, 154, 14)),
        both("fine", "M206 200Q214 240 210 272"),
        ...range(4, (i) => one("gold", circle(200, 196 + i * 18, 3 - i * 0.5))),
      ];
    },
    beetle: () => [
      ...[
        [
          [250, 158],
          [302, 142],
          [308, 112],
          [346, 84],
        ],
        [
          [258, 214],
          [316, 206],
          [330, 226],
          [370, 212],
        ],
        [
          [250, 268],
          [306, 280],
          [310, 318],
          [346, 350],
        ],
      ].map((p) =>
        both(
          "body",
          ribbon(bez(...p), (t) => 7.5 * (1 - t * 0.75), 24),
        ),
      ),
      ...[
        [346, 84, 8, -14],
        [370, 212, 13, 5],
        [346, 350, 4, 14],
      ].map(([x, y, a, b]) =>
        both("line", `M${x} ${y}l${a} ${b}m${-a} ${-b}l12 2`),
      ),
      one(
        "body",
        sym(200, 82, [
          [222, 82, 238, 94, 238, 116],
          [238, 128, 220, 134, 200, 134],
        ]),
      ),
      one("body", "M184 88Q200 62 200 44Q200 62 216 88Z"),
      one("gold", moon(196, 26, 20)),
      both("gold", circle(224, 106, 5)),
      both("line", "M230 92Q250 70 276 74"),
      both("gold", circle(278, 74, 4)),
      one(
        "body",
        sym(200, 124, [
          [246, 122, 270, 140, 266, 172],
          [240, 184, 220, 184, 200, 184],
        ]),
      ),
      both("gold", spark(232, 154, 9)),
      one("gold", circle(200, 154, 5)),
      one(
        "body",
        sym(200, 180, [
          [238, 178, 274, 182, 274, 232],
          [276, 304, 240, 350, 200, 362],
        ]),
      ),
      one("line", "M200 182V360"),
      ...range(4, (i) =>
        both(
          "fine",
          `M${212 + i * 15} 188Q${222 + i * 17} ${264} ${208 + i * 12} ${344 - i * 20}`,
        ),
      ),
      both("dark", circle(238, 236, 19)),
      both("line", circle(238, 236, 19)),
      ...range(8, (i) =>
        both(
          "fine",
          `M${n(238 + Math.cos((i / 8) * TAU) * 22)} ${n(236 + Math.sin((i / 8) * TAU) * 22)}L${n(238 + Math.cos((i / 8) * TAU) * 29)} ${n(236 + Math.sin((i / 8) * TAU) * 29)}`,
        ),
      ),
      both("gold", circle(238, 236, 11)),
      both("gold", circle(226, 288, 6)),
      both("gold", circle(218, 316, 4)),
    ],
    octopus: () => {
      const arm = (x0, y0, x1, y1, r, turn, a0) => (t) => {
        if (t < 0.55) {
          const k = t / 0.55;
          return bez(
            [x0, y0],
            [x0 + (x1 - x0) * 0.2, y0 + 50],
            [x1 + r - 18, y1 - 60],
            [x1 + r * Math.cos(a0), y1 + r * Math.sin(a0)],
          )(k);
        }
        const k = (t - 0.55) / 0.45,
          a = a0 + turn * k * 5.6,
          q = r * (1 - k * 0.72);
        return [x1 + Math.cos(a) * q, y1 + Math.sin(a) * q];
      };
      const raised = (t) => {
        if (t < 0.55)
          return bez([238, 196], [290, 254], [364, 246], [362, 172])(t / 0.55);
        const k = (t - 0.55) / 0.45,
          a = -k * 5.4,
          q = 27 * (1 - k * 0.72);
        return [335 + Math.cos(a) * q, 172 + Math.sin(a) * q];
      };
      const arms = [
        raised,
        arm(232, 208, 330, 316, 32, 1, -0.4),
        arm(222, 214, 252, 342, 30, 1, 0),
      ];
      return [
        ...arms.flatMap((f) => [
          both(
            "body",
            ribbon(f, (t) => 14 * (1 - t) ** 0.75 + 1.5, 80),
          ),
          ...range(10, (i) => {
            const [x, y] = f(0.12 + i * 0.075);
            return both("fine", circle(x, y, 4.6 - i * 0.36));
          }),
        ]),
        one(
          "body",
          sym(200, 40, [
            [270, 40, 292, 100, 272, 142],
            [262, 168, 258, 184, 252, 206],
            [234, 224, 214, 222, 200, 222],
          ]),
        ),
        both("dark", circle(232, 160, 16)),
        both("line", circle(232, 160, 16)),
        both("gold", circle(232, 160, 10)),
        both("dark", "M222 158h20v4h-20z"),
        one("line", "M190 190Q200 198 210 190"),
        both("gold", circle(250, 186, 3)),
        both("fine", "M212 52Q258 62 262 112M206 70Q240 78 246 118"),
        one("gold", moon(195, 96, 19)),
        both("gold", spark(240, 98, 8)),
        both("gold", circle(224, 72, 3)),
        both("gold", circle(224, 124, 3)),
      ];
    },
    serpent: () => {
      const ring = (a, r = 128) => [
        200 + Math.cos(a) * r,
        206 + Math.sin(a) * r,
      ];
      const from = -1.12,
        turn = 5.62,
        w = (t) => 3 + 20 * (1 - t) ** 0.62;
      const body = (t) => ring(from + turn * t),
        head = (t) => ring(from + 0.12 - t * 0.62);
      const eye = ring(from - 0.2, 134);
      return [
        ...range(24, (i) => {
          const a = (i / 24) * TAU,
            r = i % 2 ? 66 : 80;
          return one(i % 2 ? "fine" : "line", poly([ring(a, 56), ring(a, r)]));
        }),
        ...range(12, (i) => {
          const [x, y] = ring((i / 12) * TAU, 88);
          return one("gold", circle(x, y, 2));
        }),
        one("body", circle(200, 206, 50)),
        one(
          "dark",
          "M200 176A16 16 0 0 1 209 205L216 236H184L191 205A16 16 0 0 1 200 176Z",
        ),
        one(
          "line",
          "M200 176A16 16 0 0 1 209 205L216 236H184L191 205A16 16 0 0 1 200 176Z",
        ),
        one("body", ribbon(body, w, 140)),
        ...range(44, (i, t) => {
          const u = 0.035 + t * 0.9,
            [x, y] = body(u),
            r = w(u),
            a = from + turn * u;
          if (i % 4 === 0) return one("gold", spark(x, y, r * 0.66));
          const p = ring(a, 128 - r),
            q = ring(a, 128 + r),
            m = ring(a + 0.09, 128);
          return one(
            "fine",
            `M${n(p[0])} ${n(p[1])}Q${n(m[0])} ${n(m[1])} ${n(q[0])} ${n(q[1])}`,
          );
        }),
        one(
          "body",
          ribbon(
            head,
            (t) => 31 * Math.sin((0.2 + t * 0.74) * Math.PI) ** 0.8 + 1,
            50,
          ),
        ),
        one("dark", circle(eye[0], eye[1], 9)),
        one("gold", circle(eye[0], eye[1], 7)),
        one("dark", `M${n(eye[0] - 1.4)} ${n(eye[1] - 6.5)}h2.8v13h-2.8z`),
        one(
          "line",
          poly(range(10, (i, t) => ring(from - 0.5 + t * 0.32, 117 + t * 2))),
        ),
        one("gold", moon(218, 74, 6)),
        ...[
          [62, 66, 12],
          [340, 60, 14],
          [54, 346, 14],
          [346, 350, 11],
        ].map((p) => one("gold", spark(...p))),
      ];
    },
  };

  // name, colours (field, glow), and a short myth
  const list = [
    [
      "moth",
      "Moth",
      "#7a1f33",
      "#c8443f",
      "Ate a king’s velvet cloak, one hole at a time, until it looked like the night. The king was so pleased he made it a duke.",
    ],
    [
      "owl",
      "Owl",
      "#1c3b36",
      "#2f7a63",
      "Knows the answer, but was never asked. Has been waiting politely since the invention of clocks.",
    ],
    [
      "jellyfish",
      "Jellyfish",
      "#14296b",
      "#3d6fd6",
      "Fell in love with the Moon’s reflection and followed it out to sea. They are very happy. Nobody has told it.",
    ],
    [
      "whale",
      "Whale",
      "#123f5c",
      "#2791a6",
      "Swallowed a lighthouse by accident. Sailors still steer by the light behind its teeth.",
    ],
    [
      "snail",
      "Snail",
      "#8a4b14",
      "#dd9a2f",
      "Entered a race against the dawn in the year 602. Still running. Quietly confident.",
    ],
    [
      "cat",
      "Cat",
      "#3a2350",
      "#a14b8f",
      "Sat on the map of the heavens and would not move, so astronomers drew the stars around it.",
    ],
    [
      "swan",
      "Swan",
      "#255a6b",
      "#79b8b4",
      "Stole a crown to see how it felt. It felt correct.",
    ],
    [
      "koi",
      "Koi",
      "#a3351c",
      "#f0803c",
      "Swam up a waterfall to see what was at the top. Found another waterfall. Went up that too.",
    ],
    [
      "stag",
      "Stag",
      "#234a24",
      "#7d9a3c",
      "Keeps lost stars in its antlers until somebody comes to collect them. Nobody ever remembers the ticket.",
    ],
    [
      "beetle",
      "Beetle",
      "#0f4a4d",
      "#1fa08a",
      "Rolls the Moon uphill every evening. Lets go every morning. Calls it a career.",
    ],
    [
      "octopus",
      "Octopus",
      "#6b1d4f",
      "#e0607e",
      "Can write eight letters at once. All of them are to the same person.",
    ],
    [
      "serpent",
      "Serpent",
      "#29306e",
      "#5f7be0",
      "Was asked to guard a secret and forgot what it was. Guards everything now, to be safe.",
    ],
  ].map(([id, name, field, glow, myth], i) => ({
    id,
    name,
    field,
    glow,
    myth,
    number: i,
    numeral: [
      "I",
      "II",
      "III",
      "IV",
      "V",
      "VI",
      "VII",
      "VIII",
      "IX",
      "X",
      "XI",
      "XII",
    ][i],
  }));

  const omens = {
    rises: [
      "just before an apology",
      "when the kettle is nearly boiling",
      "over the last bus home",
      "whenever two people reach for the same book",
      "on the first warm night of the year",
      "at the exact end of a good film",
      "when someone hums in a lift",
      "over kitchens, after midnight",
      "when the power goes out",
      "a little late, with an excuse",
      "in the pause before a yes",
      "when it has just stopped raining",
      "during long phone calls",
      "over rooftops with one light on",
    ],
    luck: [
      "borrowed umbrellas",
      "second dates",
      "finding the other sock",
      "letters sent without rereading",
      "new haircuts",
      "jumping the last three stairs",
      "toast that lands butter side up",
      "leaving parties at the right time",
      "naming boats",
      "parallel parking",
      "picking the fastest queue",
      "telling the truth by accident",
      "ripe avocados",
      "dancing badly on purpose",
    ],
    fears: [
      "Tuesdays",
      "group photos",
      "the word “actually”",
      "lids that almost fit",
      "being perceived",
      "small talk with dentists",
      "unlabelled leftovers",
      "automatic taps",
      "loose carpet",
      "other people’s alarm clocks",
      "voicemail",
      "very clean windows",
      "the end of the biscuit packet",
      "wet sleeves",
    ],
  };
  function hash(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    // Mix once more, so short, similar names spread across the deck.
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  }
  function creatureFor(name) {
    const key = String(name).slice(0, 60).trim().toLowerCase();
    if (!key) return null;
    const pick = (salt, items) => items[hash(`${salt}:${key}`) % items.length];
    return {
      ...list[hash(key) % list.length],
      rises: pick("rises", omens.rises),
      luck: pick("luck", omens.luck),
      fears: pick("fears", omens.fears),
    };
  }

  const cache = {};
  const shapes = (id) =>
    (cache[id] ??= draw[id]().map((s) => ({ ...s, path: new Path2D(s.d) })));
  // Paint a creature centred on (x, y). ink: { line, gold, fill, dark }
  function paint(c, id, x, y, size, ink, alpha = 1) {
    const k = size / 400;
    const style = { body: 3, line: 2.8, fine: 1.2 };
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(k, k);
    c.lineJoin = c.lineCap = "round";
    for (const s of shapes(id))
      for (const side of s.both ? [0, 1] : [0]) {
        c.save();
        if (side) {
          c.translate(400, 0);
          c.scale(-1, 1);
        }
        c.globalAlpha = alpha;
        if (s.kind === "gold" || s.kind === "dark") {
          c.fillStyle = ink[s.kind];
          c.fill(s.path);
        } else {
          if (s.kind === "body") {
            c.fillStyle = ink.fill;
            c.fill(s.path);
          }
          c.globalAlpha = alpha * (s.kind === "fine" ? 0.75 : 1);
          c.strokeStyle = ink.line;
          c.lineWidth = style[s.kind];
          c.stroke(s.path);
        }
        c.restore();
      }
    c.restore();
  }

  const api = { list, omens, creatureFor, paint, spark, moon };
  root.Creatures = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
