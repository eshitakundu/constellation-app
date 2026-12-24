"""Rebuild frontend/data/stars.json from the HYG Database (CC BY-SA 4.0).

python tools/make-stars.py hygdata_v41.csv frontend/data/stars.json
https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT

Each row: right ascension and declination in degrees, magnitude, colour index,
distance in light years, motion in parsecs per ten million years (x, y, z),
constellation, proper name, Bayer letter, Flamsteed number, HR number.
"""
import csv
import json
import sys

rows = []
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    try:
        mag, dist = float(r["mag"]), float(r["dist"])
    except ValueError:
        continue
    # Not the Sun, nothing too faint to see, and nothing with an unknown distance
    if r["proper"] != "Sol" and mag <= 6 and 0 < dist < 5000:
        rows.append((mag, r))
rows.sort(key=lambda a: a[0])

out, seen = [], set()
for mag, r in rows:
    ra, dec = float(r["ra"]) * 15, float(r["dec"])
    # Of two stars that look like one, keep the brighter
    spot = (round(ra * 6), round(dec * 6))
    if spot in seen:
        continue
    seen.add(spot)
    out.append(
        [
            round(ra, 3),
            round(dec, 3),
            round(mag, 2),
            round(float(r["ci"] or 0), 2),
            round(float(r["dist"]) * 3.26156, 1),
            *(round(float(r[v]) * 1e7) for v in ("vx", "vy", "vz")),
            *(r[k] for k in ("con", "proper", "bayer", "flam", "hr")),
        ]
    )
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print(len(out), "stars")
