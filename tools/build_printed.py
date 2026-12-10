"""Build js/engine/printed.js: the planet sigils exactly as the Golden Dawn prints them, laid on their squares by the
reference figures' method, in the engine's unit space.
Usage: python3 tools/build_printed.py <reference folder>"""
import json, os, sys
sys.dont_write_bytecode = True
kb = sys.argv[1]
sys.path.insert(0, os.path.join(kb, "core/skills/make_figures"))
sys.path.insert(0, os.path.join(kb, "figure_sources/round5/r5-sigils"))
import kamea, prints, rose  # noqa: E402
PL = dict(sol="sun", luna="moon")
HE = {tr: h for rows in kamea.SIGILS.values() for _, tr, h in rows}
out = {}
r5 = lambda v: round(v, 5)  # noqa: E731


def strokes(words, T, s):
    res = []
    for w in words:
        lines, rings, bars = prints.geometry([w], T, s, rmin=4.6 / 165, bmin=6 / 165)
        res.append(dict(line=[[r5(x), r5(y)] for x, y in lines[0]], rings=[[r5(v) for v in g] for g in rings],
                        bars=[[[r5(x), r5(y)] for x, y in b] for b in bars]))
    return res


for name, (planet, _, words) in prints.PRINTS.items():
    if planet == "rose":
        m, k, ox, oy = rose.print_on_rose()
        out["golden-dawn-rose:" + rose.HEB_NAME["SHABBATHAI"]] = dict(
            words=[["shin", "beth", "tau", "yod"]], strokes=strokes(words, lambda x, y: (k * x + ox, k * y + oy), k))
        continue
    n = len(kamea.KAMEAS[planet])
    k, sx, sy, worst = prints.onto_square(name, kamea.cells(planet))
    T = lambda x, y: ((k * x + sx + .5) * 2 / n - 1, (k * y + sy + .5) * 2 / n - 1)  # noqa: E731
    he = HE["Iophiel" if name == "Yophiel" else name]
    w = strokes(words, T, k * 2 / n)
    if name == "Sorath":  # one word drawn in two parts: the line, then the second hook
        w[0]["extra"] = w.pop()["line"]
    out[f"square-{PL.get(planet, planet)}:{he}"] = dict(words=[[c for c, _ in cw] for cw in prints.CELLS[name]], strokes=w)
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js/engine/printed.js")
open(p, "w").write("// Built by tools/build_printed.py from the traced print (Regardie, The Golden Dawn, pp. 485, 498-502). Do not edit by hand.\n"
                   "export const PRINTED = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + ";\n")
print(len(out), os.path.getsize(p))
