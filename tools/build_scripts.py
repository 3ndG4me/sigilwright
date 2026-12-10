"""Build js/engine/glyphs.js: the letters of every ring script as outlines.
Usage: python3 tools/build_scripts.py <font folder>      needs: pip install fonttools brotli skia-pathops

The folder holds Joseph H. Peterson's fonts (https://www.esotericarchives.com/fonts/, CC BY 4.0): Theban_TGEA, celestial_TGEA,
Malachim_TGEA, Transitus_Fluvii_TGEA, Magi and Enochian-3188; and GFSDidot (SIL OFL) as gfsdidot.ttf. Hebrew and Latin come
from fonts/FrankRuhlLibre.woff2 (SIL OFL). Passing the River has no Ayin in the font (its O key repeats Samekh), so that letter is traced
from Peterson's chart: tools/river_ayin.json. Each font key below was matched by eye to its Hebrew letter on Peterson's own charts."""
import json, os, statistics, sys
import pathops
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE, D = os.path.dirname(os.path.abspath(__file__)), sys.argv[1]
HE, LATIN, GREEK = "אבגדהוזחטיכלמנסעפצקרשת", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ"
same = lambda s: {c: c for c in s}
SETS = {  # script: [(font, {our letter: font key})]
    "hebrew": [("ruhl", same(HE + "ךםןףץ"))],
    "plain": [("ruhl", same(LATIN + "0123456789&")), ("gfsdidot", same(GREEK))],
    "theban": [("Theban_TGEA", same("ABCDEFGHIKLMNOPQRSTUXYZ"))],
    "celestial": [("celestial_TGEA", dict(zip(HE, "abgdhvzctiklmnsepjqrxT")))],
    "malachim": [("Malachim_TGEA", dict(zip(HE, "abgdhVZctiklmn$epzqrsT")))],
    "river": [("Transitus_Fluvii_TGEA", dict(zip(HE, "abgdhvzcfiklmns*pJqrxt")))],
    "magi": [("Magi", dict(zip(HE, "abgdhvzcmiklmnSepjqrsT")))],
    "enochian": [("Enochian-3188", same("ABCDEFGHILMNOPQRSTUXYZ"))],
}


def load(name):
    if name == "ruhl":
        f = instantiateVariableFont(TTFont(os.path.join(HERE, "../fonts/FrankRuhlLibre.woff2")), {"wght": 500})
    else:
        f = TTFont(os.path.join(D, name + ".ttf"))
    return f, f.getGlyphSet(), f.getBestCmap()


out = {}
for script, parts in SETS.items():
    out[script] = {}
    for name, keys in parts:
        f, glyphs, cmap = load(name)
        shapes = {}
        for ours, key in keys.items():
            p = pathops.Path()
            if key == "*":  # points on the outline, joined through their midpoints
                for loop in json.load(open(os.path.join(HERE, "river_ayin.json"))):
                    pen, mids = p.getPen(), [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(loop, loop[1:] + loop[:1])]
                    pen.moveTo(mids[-1])
                    for pt, m in zip(loop, mids):
                        pen.qCurveTo(pt, m)
                    pen.closePath()
            else:
                glyphs[cmap[ord(key)]].draw(p.getPen(glyphSet=glyphs))
            p.simplify(fix_winding=True, keep_starting_points=False)
            shapes[ours] = p
        # one size for the whole script: the usual letter is 1000 units high and centred on 0, 0; flat or tall letters keep their proportion
        usual = [p.bounds for k, p in shapes.items() if k not in "לךןףץQ0123456789&"]
        lo, hi = statistics.median(b[1] for b in usual), statistics.median(b[3] for b in usual)
        k, mid = 1000 / (hi - lo), (lo + hi) / 2
        for ours, p in shapes.items():
            x0, _, x1, _ = p.bounds
            pen = SVGPathPen(None, ntos=lambda v: str(round(v)))
            p.draw(TransformPen(pen, (k, 0, 0, -k, -k * (x0 + x1) / 2, k * mid)))
            out[script][ours] = [round(k * (x1 - x0)), pen.getCommands()]
for script, letters in out.items():  # a key that repeats another letter's shape would go unnoticed
    twins = [a + b for a in letters for b in letters if a < b and letters[a] == letters[b]]
    assert twins == (["טמ"] if script == "magi" else []), (script, twins)  # Ambrosius prints Teth and Mem alike; Peterson's chart has the same
p = os.path.join(HERE, "..", "js/engine/glyphs.js")
open(p, "w", encoding="utf-8").write(
    "// Built by tools/build_scripts.py. {script: {letter: [width, outline]}}, centred on 0, 0, the usual letter 1000 units high.\n"
    "// Theban, Celestial, Malachim, Passing the River, Alphabet of the Magi and Enochian: from fonts by Joseph H. Peterson, CC BY 4.0.\n"
    "// Hebrew and Latin: Frank Ruhl Libre. Greek: GFS Didot. Both SIL Open Font License 1.1. See THIRD_PARTY.md.\n"
    "export const GLYPHS = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('],"', '],\n"') + ";\n")
print({k: len(v) for k, v in out.items()}, os.path.getsize(p) // 1024, "KB")
