"""Finds the long outlines in the line drawings: strokes that touch end to end are joined, and the longest are kept.
A light runs along these on every page (src/components/outline.tsx).

    python scripts/build_runs.py

Reads src/content/drawing-<name>.json, writes src/content/runs-<name>.json: [{d, len}], and
public/media/kart/plan.svg, the kart drawing as a plain picture for vehicles without a photo."""
import json, math, re

NUM = r"-?\d*\.?\d+"

def lines(d):
    out, x, y, cur = [], 0.0, 0.0, None
    for cmd, args in re.findall(r"([MLHVCZ])([^MLHVCZ]*)", d):
        n = [float(v) for v in re.findall(NUM, args)]
        if cmd == "M":
            x, y = n[:2]; cur = [(x, y)]; out.append(cur); n = n[2:]
        if cmd in "ML":
            for i in range(0, len(n), 2): x, y = n[i], n[i + 1]; cur.append((x, y))
        elif cmd == "H":
            for v in n: x = v; cur.append((x, y))
        elif cmd == "V":
            for v in n: y = v; cur.append((x, y))
        elif cmd == "C":
            for i in range(0, len(n), 6):
                a, p = (x, y), n[i:i + 6]
                for k in range(1, 11):
                    t = k / 10; u = 1 - t
                    cur.append(tuple(u**3 * a[j] + 3*u*u*t * p[j] + 3*u*t*t * p[2 + j] + t**3 * p[4 + j] for j in (0, 1)))
                x, y = p[4], p[5]
        elif cmd == "Z": cur.append(cur[0]); x, y = cur[0]
    return [p for p in out if len(p) > 1]

size = lambda p: sum(math.dist(p[i], p[i + 1]) for i in range(len(p) - 1))

def join(parts, gap):
    parts = sorted(parts, key=size, reverse=True)
    done = []
    while parts:
        cur = parts.pop(0)
        while math.dist(cur[0], cur[-1]) > gap:
            best = None
            for i, p in enumerate(parts):
                for end, q in ((cur[-1], p), (cur[-1], p[::-1])):
                    g = math.dist(end, q[0])
                    if g < gap and (best is None or g < best[0]): best = (g, i, q)
            if not best: break
            cur = cur + best[2]; parts.pop(best[1])
        done.append(cur)
    return sorted(done, key=size, reverse=True)

for name, layer, keep in (("kart", None, 34), ("helmet", "helmet", 22), ("side", None, 24), ("cockpit", None, 26), ("corner", None, 16), ("motor", None, 30)):
    strokes = [s for s in json.load(open(f"src/content/drawing-{name}.json")) if s.get("layer") in (layer, "fine") and not s["fill"]]
    short = 6 if name in ("side", "cockpit", "corner", "motor") else 0 # hatching and stitching only slow the search down
    runs = join([p for s in strokes for p in lines(s["d"]) if size(p) > short], 1.6)[:keep]
    json.dump([{"d": "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in p), "len": round(size(p) + 1)} for p in runs], open(f"src/content/runs-{name}.json", "w"), separators=(",", ":"))
    print(name, [round(size(p)) for p in runs])

kart = json.load(open("src/content/drawing-kart.json"))
open("public/media/kart/plan.svg", "w").write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="808 87 540 730" fill="none" stroke="#080809" stroke-width="1.5" stroke-linecap="round">' + "".join(f'<path d="{s["d"]}"/>' for s in kart) + "</svg>")
