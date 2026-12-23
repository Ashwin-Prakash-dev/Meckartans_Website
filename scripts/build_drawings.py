"""Turns the exported line drawings into stroke lists the site can draw on screen.

    python scripts/build_drawings.py <export.svg> <helmet-export.svg>
    python scripts/build_drawings.py cockpit=<cockpit.svg> corner=<track.svg> motor=<motor.svg>     # any of these

The first form writes src/content/drawing-{kart,track,helmet}.json, the second one file for each name: [{d, w, o, red, fill, len, t}], where `len` is the longest
single stroke in the group (its dash length) and `t` (0..1) is when the group starts to draw.
"""
import json, math, re, sys

NUM = r"-?\d*\.?\d+(?:e-?\d+)?"

def points(d):
    """Flattened points of one subpath (absolute M L H V C Z only, which is all the exports use)."""
    x = y = 0.0
    out = []
    for cmd, args in re.findall(r"([MLHVCZ])([^MLHVCZ]*)", d):
        n = [float(v) for v in re.findall(NUM, args)]
        if cmd in "ML":
            for i in range(0, len(n), 2):
                x, y = n[i], n[i + 1]; out.append((x, y))
        elif cmd == "H":
            for v in n: x = v; out.append((x, y))
        elif cmd == "V":
            for v in n: y = v; out.append((x, y))
        elif cmd == "C":
            for i in range(0, len(n), 6):
                a, b, c, e, p, q = n[i:i + 6]; x0, y0 = x, y
                for k in range(1, 9):
                    s = k / 8; r = 1 - s
                    out.append((r**3 * x0 + 3 * r * r * s * a + 3 * r * s * s * c + s**3 * p, r**3 * y0 + 3 * r * r * s * b + 3 * r * s * s * e + s**3 * q))
                x, y = p, q
        elif cmd == "Z" and out:
            x, y = out[0]; out.append(out[0])
    return out

def absolute(d):
    """Relative `v` and half-circle `a` rewritten as the absolute commands used here."""
    out, x, y = [], 0.0, 0.0
    for cmd, args in re.findall(r"([MLHVCZva])([^MLHVCZva]*)", d):
        n = [float(v) for v in re.findall(NUM, args)]
        if cmd == "v": y += n[0]; out.append(f"V{y:g}"); continue
        if cmd == "a":
            r, dx = n[0], n[5]; k = r * 4 / 3 * (1 if n[4] == 0 else -1) * (1 if dx > 0 else -1)
            out.append(f"C{x:g} {y + k:g} {x + dx:g} {y + k:g} {x + dx:g} {y:g}"); x += dx; continue
        out.append(cmd + args)
        if cmd == "H": x = n[-1]
        elif cmd == "V": y = n[-1]
        elif n: x, y = n[-2:]
    return "".join(out)

length = lambda p: sum(math.dist(a, b) for a, b in zip(p, p[1:]))
tidy = lambda d: re.sub(r"-?\d*\.\d+", lambda m: f"{float(m.group(0)):.1f}".removesuffix(".0"), d.strip())

def paths(file):
    for tag in re.findall(r"<path\b[^>]*>", open(file, encoding="utf8").read()):
        yield dict(re.findall(r'([\w-]+)="([^"]*)"', tag))

def group(p, bands, axis, lo, hi):
    """Splits one path's strokes into bands along an axis, so the drawing grows across the page."""
    red = any(c in ("#e5202e", "#d3131f") for c in (p.get("stroke", "").lower(), p.get("fill", "").lower()))
    base = {"w": float(p.get("stroke-width", 1)), "o": float(p.get("stroke-opacity", p.get("fill-opacity", 1))), "red": red, "fill": p.get("fill", "none") != "none"}
    if base["fill"]:
        return [{**base, "d": tidy(p["d"]), "len": 0, "t": 1}]
    found = {}
    for d in re.findall(r"M[^M]+", p["d"]):
        pts = points(d)
        t = min(1, max(0, (sum(q[axis] for q in pts) / len(pts) - lo) / (hi - lo)))
        found.setdefault(round(t * (bands - 1)), []).append((d, length(pts)))
    return [{**base, "d": "".join(tidy(d) for d, _ in v), "len": math.ceil(max(n for _, n in v)) + 1, "t": round(k / max(1, bands - 1), 3)} for k, v in sorted(found.items())]

named = [a.split("=", 1) for a in sys.argv[1:] if re.match(r"\w+=", a)]
for name, file in named:
    # the way each drawing grows: down the road to the hands, round the corner, from the sprocket to the motor
    axis, hi = {"cockpit": (1, 900), "corner": (0, 1440), "motor": (0, 1440)}[name]
    data = []
    for i, p in enumerate(paths(file)):
        if i == 0: continue  # background grid
        p["d"] = absolute(p["d"])
        if p.get("fill", "none") != "none":
            # kerbs come in block by block; anything else that is filled (letters, dots, the road) as one
            blocks = re.findall(r"M[^M]+", p["d"])
            if name == "motor" or not all(len(points(b)) <= 12 for b in blocks) or len(blocks) < 5: blocks = [p["d"]]
            for b in blocks:
                q = points(b); g = group({**p, "d": b}, 1, axis, 0, hi)[0]
                data.append({**g, "t": round(min(1, max(0, sum(v[axis] for v in q) / len(q) / hi)), 3) if len(blocks) > 1 else 0.75})
        elif name == "motor":
            # it draws itself while the page scrolls: short strokes are swept in as one still picture (Outline, `fine`)
            parts = re.findall(r"M[^M]+", p["d"]); fine = [b for b in parts if length(points(b)) < 60]; bold = [b for b in parts if length(points(b)) >= 60]
            if bold: data += group({**p, "d": "".join(bold)}, 6, axis, 0, hi)
            if fine: data.append({**group({**p, "d": "".join(fine)}, 1, axis, 0, hi)[0], "layer": "fine"})
        else: data += group(p, 10, axis, 0, hi)
    f = f"src/content/drawing-{name}.json"
    open(f, "w", encoding="utf8").write(json.dumps(data, separators=(",", ":")))
    print(f, len(data), "groups", len(json.dumps(data)) // 1024, "KB")
if named: sys.exit()

kart, helmet = [], []
for i, p in enumerate(paths(sys.argv[1])):
    name = p.get("id", "")
    if p.get("fill"): continue  # outlined labels
    layer = "kart" if name == "Vector_28" else "track" if i < 14 else "guide"
    for g in group(p, 28 if layer == "kart" else 6, 1, 110, 800): kart.append({**g, "layer": layer})
for i, p in enumerate(paths(sys.argv[2])):
    if i == 0 or (p.get("fill") and i > 20): continue  # background grid, outlined label
    layer = "track" if i in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10) else "guide" if i in (11, 27, 28) else "helmet"
    for g in group(p, 1 if layer == "helmet" else 6, 0, 0, 1440): helmet.append({**g, "layer": layer})
plan = [{k: v for k, v in g.items() if k != "layer"} for g in kart if g["layer"] == "kart"]
track = [g for g in kart if g["layer"] != "kart"]
for name, data in (("kart", plan), ("track", track), ("helmet", helmet)):
    f = f"src/content/drawing-{name}.json"
    open(f, "w", encoding="utf8").write(json.dumps(data, separators=(",", ":")))
    print(f, len(data), "groups", len(json.dumps(data)) // 1024, "KB")
