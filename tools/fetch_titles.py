"""For the words in tools/extra_words.txt that Wiktionary gives no Hebrew for: the Hebrew title of the English Wikipedia article
of exactly that name (no redirects). Output: tools/cache/titles.json {word: [hebrew title, short description]}.
Usage: python3 -I tools/fetch_titles.py"""
import json, os, time, urllib.error, urllib.parse, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
words = sorted(set(open(os.path.join(ROOT, "tools/extra_words.txt")).read().split()))
out = {}
for i in range(0, len(words), 50):
    q = urllib.parse.urlencode(dict(action="query", prop="langlinks|pageprops", lllang="he", lllimit=500, ppprop="wikibase-shortdesc|disambiguation",
                                    format="json", formatversion=2, titles="|".join(w.capitalize() for w in words[i:i + 50])))
    r = urllib.request.Request("https://en.wikipedia.org/w/api.php", data=q.encode(), headers={"User-Agent": "sigil-lexicon-builder/1.0 (automated dictionary build; low rate)"})
    for k in range(6):
        try:
            d = json.load(urllib.request.urlopen(r, timeout=60))
            break
        except urllib.error.HTTPError as e:
            time.sleep(int(e.headers.get("Retry-After") or 0) + 30 * (k + 1))
    else:
        raise SystemExit("Wikipedia is not answering; run again later")
    for p in d["query"]["pages"]:
        pp = p.get("pageprops", {})
        if p.get("langlinks") and "disambiguation" not in pp:
            out[p["title"].lower()] = [p["langlinks"][0]["title"], pp.get("wikibase-shortdesc", "")]
    time.sleep(4)
json.dump(out, open(os.path.join(ROOT, "tools/cache/titles.json"), "w"), ensure_ascii=False, indent=0)
print(len(words), "words,", len(out), "titles")
