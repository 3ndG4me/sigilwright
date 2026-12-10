#!/usr/bin/env python3
"""Fetch the English->Hebrew translation tables of English Wiktionary for every English meaning that its Hebrew
entries give, plus data/extra_words.txt. Output: tools/cache/translations.json {word: [[sense, [[hebrew, translit]]]]}.

Usage: python3 -I tools/fetch_translations.py   (resumes; about one request every five seconds)
"""
import collections, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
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


def using(template):
    """The words whose pages use a template."""
    out, more = [], {}
    while True:
        d = ask(dict(list="embeddedin", eititle="Template:" + template, einamespace=0, eilimit=500, **more))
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
        except urllib.error.HTTPError as e:
            wait = int(e.headers.get("Retry-After") or 0)
            print("retry", e, "after", wait, file=sys.stderr, flush=True)
            time.sleep(wait)
        except Exception as e:
            print("retry", e, file=sys.stderr, flush=True)
        time.sleep(20 * (k + 1))
    raise SystemExit("Wiktionary is not answering; run again later")


def parse(txt):
    m = re.search(r"(?m)^==\s*English\s*==\s*$(.*?)(?=^==[^=]|\Z)", txt, re.S)
    body = m.group(1) if m else txt
    out = []
    for t in re.finditer(r"\{\{trans-top(?:-also|-see)?(?:\|([^\n]*?))?\}\}(?:\{\{multitrans\|data=)?\s*\n(.*?)\{\{trans-bottom\}\}", body, re.S):
        sense = re.sub(r"^id=[^|]*\|", "", t.group(1) or "").split("|")[0]
        sense = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", sense)
        he = re.search(r"(?m)^\*:? ?Hebrew:(.*(?:\n\*[:*].*)*)", t.group(2))
        if not he:
            continue
        ws = []
        for x in re.finditer(r"\{\{tt?\+?\|he\|([^}]*)\}\}", he.group(1)):
            parts = x.group(1).split("|")
            kv = dict(p.split("=", 1) for p in parts[1:] if "=" in p)
            w = NIQ.sub("", re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", parts[0])).strip()
            if re.fullmatch(r"[א-ת][א-ת '\"־-]*", w):
                ws.append([w, kv.get("tr", "")])
        if ws:
            out.append([sense, ws])
    return out


def main():
    # {word: 1 read from its own page, 2 and from its /translations page}
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    seen = json.load(open(SUB)) if os.path.exists(SUB) else {}
    every = keys()
    want = set(every)

    def save():
        json.dump(done, open(OUT, "w"), ensure_ascii=False)
        json.dump(seen, open(SUB, "w"))

    def read(words, suffix, level):
        words = [w for w in words if w in want and int(seen.get(w, 0)) < level]
        print(len(words), "pages", suffix, flush=True)
        n = 25 if suffix else 50
        for i in range(0, len(words), n):
            chunk = words[i:i + n]
            for p in get([w + suffix for w in chunk])["query"]["pages"]:
                if "revisions" in p:
                    w = p["title"].rsplit("/", 1)[0] if suffix else p["title"]
                    new, old = parse(p["revisions"][0]["slots"]["main"]["content"]), done.get(w, [])
                    done[w] = new + [x for x in old if x not in new] if suffix else old + [x for x in new if x not in old]
            for w in chunk:
                done.setdefault(w, [])
                seen[w] = level
            save()
            time.sleep(5)
    # the commonest words have their tables on a page of their own, or wrapped in a template for long lists: first
    split = using("see translation subpage")
    read(split, "", 1)
    read(split, "/translations", 2)
    read(using("multitrans"), "", 1)
    read(every, "", 1)
    print("done", len(done), sum(1 for v in done.values() if v), "with Hebrew")


main()
