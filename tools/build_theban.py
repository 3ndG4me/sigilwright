"""Build js/engine/theban.js: the Theban alphabet traced from Trithemius's Polygraphia (1518).
Usage: python3 tools/build_theban.py <reference folder>"""
import json, os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(sys.argv[1], "core/skills/make_figures"))
import alphabets  # noqa: E402
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js/engine/theban.js")
d = {k: [v[0], v[1]] for k, v in alphabets.THEBAN_TRITHEMIUS.items() if len(v) == 2}
open(p, "w").write("// Built by tools/build_theban.py. Theban, from Trithemius, Polygraphia (1518): traced from the print. A box of 1000 units,\n"
                   "// centred on 500, 500: [width, path]. The alphabet has no J, V or W: I serves for J, and U for V and W.\n"
                   "export const THEBAN = " + json.dumps(d, separators=(",", ":")).replace('],"', '],\n"') + ";\n"
                   "export const thebanLetter = (c) => THEBAN[{ J: 'I', V: 'U', W: 'U' }[c.toUpperCase()] || c.toUpperCase()] || null;\n")
print(len(d), "letters,", os.path.getsize(p) // 1024, "KB;", "".join(d))
