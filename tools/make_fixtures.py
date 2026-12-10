"""Golden values for the tests: the reference Python figures' own tracing functions, run on the sourced names.
Usage: python3 tools/make_fixtures.py <reference folder>   -> test/fixtures.json"""
import json, os, sys
kb = sys.argv[1]
sys.path.insert(0, os.path.join(kb, "core/skills/make_figures"))
sys.path.insert(0, os.path.join(kb, "figure_sources/round5/r5-sigils"))
sys.dont_write_bytecode = True
import kamea, rose  # noqa: E402
out = {"rose": {}, "square": {}, "closed": {}}
extra = "מיכאל גבריאל אוריאל רפאל כתר חכמה תפארת שלום שמש ממון ברכה אהבה נחש ישוע".split()
for heb in list(rose.HEB_NAME.values()) + extra:
    for w in heb.split():
        ids = [rose._LETTER[c] for c in w]
        pts, cr, nz = rose.trace(ids, lambda l: rose.petal_point(l, 0, 0, 1), rose.GAP, (0, 0))
        out["rose"][w] = {"points": pts, "crooks": cr, "nooses": nz}
for planet, rows in kamea.SIGILS.items():
    n = len(kamea.KAMEAS[planet])
    c = 2 / n * 165
    pos = {v: ((x + .5) * c - 165, (y + .5) * c - 165) for v, (x, y) in kamea.cells(planet).items()}
    gap = min(.085 * 165, .16 * c)
    for _, tr, heb in rows + [("", "", w) for w in extra]:
        for w, nums in zip(heb.split(), kamea.numbers(heb, n)):
            pts, s, e, _ = kamea.sigil_path(nums, pos, gap, True)
            out["square"][f"{planet}:{w}"] = {"nums": nums, "points": pts, "start": s, "end": e, "sourced": bool(tr)}
            if tr == "Taphthartharath":
                out["closed"][f"{planet}:{w}"] = {"nums": nums, "points": kamea.closed_path(nums, pos, gap)}
json.dump(out, open(os.path.join(os.path.dirname(__file__), "..", "test", "fixtures.json"), "w"), ensure_ascii=False)
print(len(out["rose"]), len(out["square"]), len(out["closed"]))
