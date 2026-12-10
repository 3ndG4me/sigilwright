"""Build js/engine/lexicon.js from tools/cache: Wiktionary's English-Hebrew translation tables (translations.json), checked
against and filled in from its Hebrew entries (he.jsonl, via Kaikki). {word: [[hebrew, sense, transliteration], ...]}, best first.
Usage: python3 -I tools/build_lexicon.py"""
import collections, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, "tools", "cache")
NIQ = re.compile(r"[֑-ֽֿ-ׇ‎‏]")
BAD = {"vulgar", "slang", "offensive", "derogatory", "obsolete", "archaic", "form-of", "alt-of", "abbreviation", "colloquial", "dated", "rare",
       "nonstandard", "misspelling", "childish", "euphemistic", "ethnic", "slur", "historical", "informal", "pejorative", "dialectal"}
BADSENSE = re.compile(r"(?i)\b(vulgar|slang|obsolete|archaic|offensive|derogatory|sexual intercourse|coitus|penis|ejaculat|orgasm|copulate|genital|informal|colloquial|dated|rare|euphemis)")
# a sigil names a thing or an idea, so the noun comes before the verb where English uses one word for both
POS = {"noun": 0, "adj": .9, "verb": 4, "name": .8, "num": .5, "adv": .6, "intj": .8, "prep": 1, "pron": 1}
clean = lambda s: NIQ.sub("", s).replace("־", " ").strip()  # noqa: E731
ok = lambda h: re.fullmatch(r"[א-ת][א-ת '\"-]*", h) and len(h.split()) <= 3  # noqa: E731


def keys(gloss):
    for part in re.split(r"[,;](?![^(]*\))", gloss):
        limited = "(" in part or ":" in part
        part = re.sub(r"\(.*?\)", "", part)
        k = re.sub(r"^(a|an|the|to) ", "", part.strip().lower()).strip(". ")
        if re.fullmatch(r"[a-z][a-z'-]{0,24}( [a-z'-]{1,15})?", k):
            yield k, limited


back = collections.defaultdict(dict)  # english -> hebrew -> (score, gloss, translit)
verbs, others, nouns = set(), set(), set()
glosses = collections.defaultdict(list)  # hebrew -> every usable (gloss, translit)
bad_he = collections.defaultdict(lambda: [0, 0])
for line in open(os.path.join(C, "he.jsonl"), encoding="utf-8"):
    d = json.loads(line)
    pos = d.get("pos")
    h = clean(d["word"])
    if pos not in POS or not ok(h):
        continue
    tr = next((f["roman"] for f in d.get("forms", []) if f.get("roman")), "") or next((f["form"] for f in d.get("forms", []) if "romanization" in f.get("tags", [])), "")
    for i, s in enumerate(d.get("senses", [])):
        tags = set(s.get("tags", []))
        gl = (s.get("glosses") or [""])[-1]
        bad = bool(tags & BAD) or bool(BADSENSE.search(" ".join(s.get("raw_glosses", []) + [gl])))
        bad_he[h][bad] += 1
        if bad:
            continue
        glosses[h].append((gl, tr))
        for j, (k, limited) in enumerate(keys(gl)):
            sc = i + .5 * j + POS[pos] + .3 * (" " in h) + .9 * limited
            if h not in back[k] or sc < back[k][h][0]:
                back[k][h] = (sc, gl, tr)
        if pos == "verb":
            verbs.add(h)
        else:
            others.add(h)
        if pos in ("noun", "name", "num"):
            nouns.add(h)
try:
    T = json.load(open(os.path.join(C, "translations.json")))
except FileNotFoundError:
    T = {}
# Where a word's commonest sense is not the one a sigil is made for. Each choice is a match Wiktionary itself gives.
PREFER = json.load(open(os.path.join(ROOT, "tools", "prefer.json")))
try:
    TITLES = json.load(open(os.path.join(C, "titles.json")))
except FileNotFoundError:
    TITLES = {}
out, tables = {}, 0
for w in sorted(set(T) | set(back)):
    if not re.fullmatch(r"[a-z][a-z' -]*", w) or (len(w) == 1):
        continue
    c = {}
    n = 0
    for sense, hs in T.get(w) or []:
        if BADSENSE.search(sense):
            continue
        for j, (h, tr) in enumerate(hs):
            h = clean(h)
            if not ok(h) or (bad_he[h][1] and not bad_he[h][0]):
                continue
            b = back.get(w, {}).get(h)
            if sense.startswith("-"):
                sense = b[1] if b else ""
            sc = n + .6 * j + .8 * (" " in h) + 4 * (h in verbs and h not in others) + .9 * (h in others and h not in nouns) - (1.6 - min(b[0], 1.6) if b else 0)
            if h not in c or sc < c[h][0]:
                c[h] = (sc, sense, tr)
        n += 1
    tables += bool(c)
    for h, (sc, gl, tr) in back.get(w, {}).items():  # an entry the table lacks comes after it, or stands alone
        if h not in c:
            c[h] = (sc + (4 if c else 0), gl, tr)
    if c:
        if w in PREFER:
            assert PREFER[w] in c, (w, PREFER[w], list(c))
        best = sorted(c.items(), key=lambda kv: (kv[0] != PREFER.get(w), kv[1][0]))[:6]
        cut = lambda s: s if len(s) <= 90 else s[:88].rsplit(" ", 1)[0] + " …"  # noqa: E731
        out[w] = [[h.replace('"', "").replace("'", ""), cut(re.sub(r"'{2,}|\{\{.*?\}\}", "", s)), tr] for h, (_, s, tr) in best]
        if w in PREFER and back.get(w, {}).get(PREFER[w]):  # the Hebrew entry's own wording fits the chosen sense better than the table's first
            out[w][0][1] = cut(back[w][PREFER[w]][1])
# Words with no entry of their own, given the closest Hebrew word and the part of its Wiktionary entry that shows the sense.
RELATED = json.load(open(os.path.join(ROOT, "tools", "related.json")))
for w, (h, stem) in RELATED.items():
    hit = [(g, tr) for g, tr in glosses[h] if re.search(stem, g, re.I)]
    assert hit, (w, h, stem, glosses[h])
    gl, tr = hit[0]
    out.setdefault(w, [[h, cut(gl), tr]])
WRONG_TITLE = {"endurance", "clairvoyance"}  # the Hebrew article is about something narrower: fitness, and remote viewing
for w, (h, gl) in TITLES.items():  # words Wiktionary gives no Hebrew for: the title of the matching Hebrew Wikipedia article
    h = clean(h)
    if w not in out and w not in WRONG_TITLE and ok(h) and not re.search(r"(?i)\b(film|album|song|band|company|town|city|village|surname|given name|magazine|novel|series|game|singer|brand|topics|disambiguation)\b", gl):
        out[w] = [[h.replace("'", ""), gl or w, "", "Wikipedia"]]
for old, new in (("magick", "magic"), ("magickal", "magical")):  # spellings the sources use and the dictionary does not
    if new in out:
        out.setdefault(old, out[new])
p = os.path.join(ROOT, "js", "engine", "lexicon.js")
with open(p, "w", encoding="utf-8") as f:
    f.write("// Built by tools/build_lexicon.py from Wiktionary and, for a few words, Wikipedia (CC BY-SA 4.0). See THIRD_PARTY.md.\nexport default {\n")
    f.write(",\n".join(json.dumps(k, ensure_ascii=False) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in out.items()))
    f.write("\n};\n")
print(len(out), "words,", tables, "from translation tables,", os.path.getsize(p) // 1024, "KB")
