"""Rebuilds src/styles/tokens.css from tokens.json:  python scripts/build_tokens.py"""
import json, re

T = json.load(open("tokens.json", encoding="utf8"))

def flat(node, path=()):
    if "$value" in node: yield path, node["$value"]
    else:
        for k, v in node.items(): yield from flat(v, path + (k,))

prim = {".".join(("primitive",) + p): v for p, v in flat(T["primitive"])}
solve = lambda v: re.sub(r"\{([^}]+)\}", lambda m: prim[m.group(1)], v)
block = lambda sel, rows: sel + " {\n" + "\n".join(f"  --{k}: {v};" for k, v in rows) + "\n}\n"
css = "/* Generated from tokens.json by scripts/build_tokens.py. Edit tokens.json, not this file. */\n\n"
css += block(":root", [("primitive-" + "-".join(p), v) for p, v in flat(T["primitive"])]) + "\n"
css += "/* black, the default */\n" + block(":root", [("-".join(p), solve(v)) for p, v in flat(T["semantic"])]) + "\n"
# put the class on a section and everything inside follows: .lab white (the garage), .flag red, .ink back to black
for name in ("ink", "lab", "flag"): css += block("." + name, [("-".join(p), solve(v)) for p, v in flat(T[name])]) + "\n"
open("src/styles/tokens.css", "w", encoding="utf8", newline="\n").write(css)
