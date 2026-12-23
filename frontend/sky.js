/* The real sky above a place at a moment, projected onto a unit disc.
   Shared by the studio, the image tools, and the tests. */
(function (root) {
  "use strict";
  const A =
    typeof module !== "undefined"
      ? require("./vendor/astronomy.min.js")
      : root.Astronomy;
  const RAD = Math.PI / 180;

  // Turn a wall clock time in a time zone into a real instant.
  function zonedDate(date, time, zone) {
    const wall = Date.parse(`${date}T${time || "21:00"}:00Z`);
    if (Number.isNaN(wall)) return null;
    const format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      era: "short",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    const shown = (ms) => {
      const p = Object.fromEntries(
        format.formatToParts(ms).map((x) => [x.type, x.value]),
      );
      return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    };
    // Repeat once, so times close to a clock change settle on the right offset.
    let guess = wall - (shown(wall) - wall);
    guess += wall - shown(guess);
    return new Date(guess);
  }

  // Unit vector from right ascension and declination, or azimuth and altitude.
  const vector = (lon, lat) => [
    Math.cos(lat * RAD) * Math.cos(lon * RAD),
    Math.cos(lat * RAD) * Math.sin(lon * RAD),
    Math.sin(lat * RAD),
  ];
  // Stereographic, looking up: north at the top, east on the left, horizon at radius 1.
  // The input is (north, west, up).
  const project = ([n, w, up]) => [w / (1 + up), -n / (1 + up)];

  function skyAt(date, latitude, longitude, data) {
    const time = A.MakeTime(date);
    const observer = new A.Observer(latitude, longitude, 0);
    const m = A.Rotation_EQJ_HOR(time, observer).rot;
    const turn = (v) =>
      [0, 1, 2].map((j) => m[0][j] * v[0] + m[1][j] * v[1] + m[2][j] * v[2]);
    const stars = [];
    for (const [ra, dec, mag] of data.stars) {
      const v = turn(vector(ra, dec));
      if (v[2] > 0) stars.push([...project(v), mag]);
    }
    const lines = [];
    for (const line of data.lines) {
      const points = line.map(([ra, dec]) => turn(vector(ra, dec)));
      for (let i = 1; i < points.length; i++)
        if (points[i - 1][2] > 0 || points[i][2] > 0)
          lines.push([project(points[i - 1]), project(points[i])]);
    }
    const locate = (body) => {
      const e = A.Equator(body, time, observer, true, true);
      const h = A.Horizon(time, observer, e.ra, e.dec);
      return { ...h, v: vector(-h.azimuth, h.altitude) };
    };
    const sun = locate("Sun"),
      moonAt = locate("Moon");
    const planets = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"]
      .map((name) => ({ name, at: locate(name) }))
      .filter(({ at }) => at.altitude > 0)
      .map(({ name, at }) => ({ name, point: project(at.v) }));
    let moon = null;
    if (moonAt.altitude > 0) {
      const a = moonAt.v,
        dot = a.reduce((s, x, i) => s + x * sun.v[i], 0);
      const step = a.map((x, i) => x + 0.001 * (sun.v[i] - dot * x));
      const p = project(a),
        q = project(step);
      moon = {
        point: p,
        lit: A.Illumination("Moon", time).phase_fraction,
        // Direction, on the poster, of the Moon's bright side.
        angle: Math.atan2(q[1] - p[1], q[0] - p[0]),
        altitude: moonAt.altitude,
        azimuth: moonAt.azimuth,
      };
    }
    // A soft Milky Way: seeded dust, scattered around the galactic plane.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pole = vector(192.859, 27.128),
      centre = vector(266.405, -28.936);
    const side = [
      pole[1] * centre[2] - pole[2] * centre[1],
      pole[2] * centre[0] - pole[0] * centre[2],
      pole[0] * centre[1] - pole[1] * centre[0],
    ];
    const dust = [];
    for (let i = 0; i < 9000; i++) {
      const l = random() * 2 * Math.PI;
      // The band is brighter towards the centre of the galaxy.
      const skip = random() > 0.45 + 0.55 * Math.cos(l / 2) ** 2;
      const b = (random() + random() + random() - 1.5) * 15 * RAD;
      const bright = random();
      if (skip) continue;
      const v = turn(
        [0, 1, 2].map(
          (k) =>
            Math.cos(b) * (Math.cos(l) * centre[k] + Math.sin(l) * side[k]) +
            Math.sin(b) * pole[k],
        ),
      );
      if (v[2] > 0) dust.push([...project(v), bright]);
    }
    return { stars, lines, planets, moon, dust, sunAltitude: sun.altitude };
  }

  const api = { zonedDate, skyAt };
  root.Sky = api;
  if (typeof module !== "undefined") module.exports = api;
})(globalThis);
