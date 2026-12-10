"""Print dictionary answers for checking by eye. Usage: python3 -I tools/show_words.py [word ...]   (default: extra_words.txt)"""
import json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.loads(re.sub(r"^.*?export default ", "", open(os.path.join(R, "js/engine/lexicon.js")).read(), flags=re.S).rstrip().rstrip(";"))
for w in sys.argv[1:] or open(os.path.join(R, "tools/extra_words.txt")).read().split():
    print(w, "·", " / ".join(f"{h} ({s[:28]})" for h, s, *_ in D.get(w, [])[:3]) or "—")
