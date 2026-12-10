#!/usr/bin/env python3
"""Fetch the English->Hebrew translation tables of English Wiktionary for every English meaning that its Hebrew
entries give, plus data/extra_words.txt. Output: tools/cache/translations.json {word: [[sense, [[hebrew, translit]]]]}.

Usage: python3 -I tools/fetch_translations.py   (resumes; about one request every five seconds)
"""
import collections, json, os, re, sys, time, urllib.parse, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, "tools", "cache")
SUB = os.path.join(C, "subpages.json")
OUT = os.path.join(C, "translations.json")
UA = "sigil-lexicon-builder/1.0 (automated dictionary build; low rate)"
NIQ = re.compile(r"[֑-ֽֿ-ׇ‎‏]")


def keys():
    ks = collections.Counter()
    for l in open(os.path.join(C, "he.jsonl"), encoding="utf-8"):
        for s in json.loads(l).get("senses", []):
            if {"form-of", "alt-of"} & set(s.get("tags", [])):
                continue
            for g in s.get("glosses", []):
                for part in re.split(r"[,;]", re.sub(r"\(.*?\)", "", g)):
                    k = re.sub(r"^(a|an|the|to) ", "", part.strip().lower()).strip(". ")
                    if re.fullmatch(r"[a-z][a-z'-]{1,24}( [a-z'-]{1,15})?", k):
                        ks[k] += 1
    p = os.path.join(ROOT, "tools", "extra_words.txt")
    if os.path.exists(p):
        for w in open(p).read().split():
            ks[w] += 100
    return [k for k, _ in ks.most_common()]


def with_subpage():
    """Words whose translation tables are on a page of their own: those that use the template that points there."""
    out, more = [], {}
    while True:
        d = ask(dict(list="embeddedin", eititle="Template:see translation subpage", einamespace=0, eilimit=500, **more))
        out += [p["title"] for p in d["query"]["embeddedin"]]
        more = {k: v for k, v in d.get("continue", {}).items() if k != "continue"}
        if not more:
            return out
        time.sleep(5)


def get(titles):
    return ask(dict(prop="revisions", rvprop="content", rvslots="main", titles="|".join(titles)))


def ask(params):
    q = urllib.parse.urlencode(dict(action="query", format="json", formatversion=2, maxlag=5, **params))
    r = urllib.request.Request("https://en.wiktionary.org/w/api.php", data=q.encode(), headers={"User-Agent": UA})
    for k in range(6):
        try:
            d = json.load(urllib.request.urlopen(r, timeout=60))
            if "error" not in d:
                return d
        except Exception as e:
            print("retry", e, file=sys.stderr)
        time.sleep(30 * (k + 1))
    raise SystemExit("Wiktionary is not answering; run again later")


def parse(txt):
    m = re.search(r"(?m)^==\s*English\s*==\s*$(.*?)(?=^==[^=]|\Z)", txt, re.S)
    body = m.group(1) if m else txt
    out, see = [], "/translations" in body
    for t in re.finditer(r"\{\{(?:trans-top|trans-top-also)\|?([^\n]*?)\}\}\s*\n(.*?)\{\{trans-bottom\}\}", body, re.S):
        sense = re.sub(r"^id=[^|]*\|", "", t.group(1)).split("|")[0]
        sense = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", sense)
        he = re.search(r"(?m)^\*:? ?Hebrew:(.*(?:\n\*[:*].*)*)", t.group(2))
        if not he:
            continue
        ws = []
        for x in re.finditer(r"\{\{t\+?\|he\|([^}]*)\}\}", he.group(1)):
            parts = x.group(1).split("|")
            kv = dict(p.split("=", 1) for p in parts[1:] if "=" in p)
            w = NIQ.sub("", re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", parts[0])).strip()
            if re.fullmatch(r"[א-ת][א-ת '\"־-]*", w):
                ws.append([w, kv.get("tr", "")])
        if ws:
            out.append([sense, ws])
    return out, see


def main():
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    seen = json.load(open(SUB)) if os.path.exists(SUB) else {}  # {word: True if its tables are on a /translations subpage}
    todo = [k for k in keys() if k not in done or k not in seen]
    print(len(todo), "to fetch", flush=True)
    for i in range(0, len(todo), 50):
        chunk = todo[i:i + 50]
        got = {p["title"]: p["revisions"][0]["slots"]["main"]["content"] for p in get(chunk)["query"]["pages"] if "revisions" in p}
        for k in chunk:
            done[k], see = parse(got.get(k, ""))
            seen[k] = see
        if i % 500 == 0:
            json.dump(done, open(OUT, "w"), ensure_ascii=False); json.dump(seen, open(SUB, "w")); print(i, flush=True)
        time.sleep(5)
    json.dump(done, open(OUT, "w"), ensure_ascii=False); json.dump(seen, open(SUB, "w"))
    sub = [k for k in with_subpage() if k in done]
    print(len(sub), "subpages", flush=True)
    for i in range(0, len(sub), 25):
        chunk = sub[i:i + 25]
        for p in get([k + "/translations" for k in chunk])["query"]["pages"]:
            if "revisions" in p:
                k = p["title"].rsplit("/", 1)[0]
                new = parse(p["revisions"][0]["slots"]["main"]["content"])[0]
                done[k] = new + [x for x in done.get(k, []) if x not in new]  # the main senses come first
        time.sleep(5)
    json.dump(done, open(OUT, "w"), ensure_ascii=False)
    print("done", len(done), sum(1 for v in done.values() if v), "with Hebrew")


main()
