"""Build js/engine/names.js: every name with a Hebrew spelling read from a source page.
Usage: python3 tools/build_names.py <reference folder>   (the 72 angels come from its Shem Operation page)"""
import json, os, re, sys
GD = "Regardie, The Golden Dawn, p. "
N = []


def add(he, names, gloss, page, means=(), ends=None):
    N.append(dict(he=he, names=names.split("|"), gloss=gloss, source=page if isinstance(page, str) else f"{GD}{page}",
                  **({"means": list(means)} if means else {}), **({"ends": ends} if ends else {})))


for i, (en, he, eng, more) in enumerate([("Kether", "כתר", "The Crown", []), ("Chokmah|Chokhmah|Hokhmah", "חכמה", "Wisdom", []), ("Binah", "בינה", "Understanding", []),
        ("Chesed|Hesed", "חסד", "Mercy", []), ("Geburah|Gevurah", "גבורה", "Severity", []), ("Tiphareth|Tipareth|Tiferet|Tifereth", "תפארת", "Beauty", []),
        ("Netzach", "נצח", "Victory", []), ("Hod", "הוד", "Glory", []), ("Yesod", "יסוד", "The Foundation", []), ("Malkuth|Malkhut", "מלכות", "The Kingdom", [])], 1):
    add(he, en, f"{eng}, the {['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'][i-1]} Sephirah", 51, [eng.replace("The ", "").lower()])
for he, en, g in [("אהיה", "Eheieh|Ehyeh|AHIH", "Divine name of Kether"), ("יה", "Yah", "Divine name of Chokmah"), ("יהוה", "YHVH|IHVH|Yod He Vau He|Tetragrammaton|Yahweh|Jehovah|Yehowah", "The Tetragrammaton"),
                  ("יהוה אלהים", "YHVH Elohim", "Divine name of Binah"), ("אל", "El|Al", "Divine name of Chesed"), ("אלהים גבור", "Elohim Gibor", "Divine name of Geburah"),
                  ("יהוה אלוה ודעת", "YHVH Eloah Vedaath|YHVH Eloah Va Daath", "Divine name of Tiphareth"), ("יהוה צבאות", "YHVH Tzabaoth", "Divine name of Netzach"),
                  ("אלהים צבאות", "Elohim Tzabaoth", "Divine name of Hod"), ("אדני הארץ", "Adonai ha-Aretz|Adonai ha Aretz", "Divine name of Malkuth"),
                  ("מטטרון", "Metatron", "Archangel of Kether"), ("רזיאל", "Raziel|Ratziel", "Archangel of Chokmah"), ("צפקיאל", "Tzaphqiel|Tzaphkiel", "Archangel of Binah"),
                  ("צדקיאל", "Tzadqiel|Tzadkiel|Zadkiel", "Archangel of Chesed"), ("כמאל", "Kamael|Camael", "Archangel of Geburah"), ("רפאל", "Raphael", "Archangel of Tiphareth and of Air"),
                  ("האניאל", "Haniel|Hanael", "Archangel of Netzach"), ("מיכאל", "Michael|Mikael", "Archangel of Hod and of Fire"), ("גבריאל", "Gabriel", "Archangel of Yesod and of Water"),
                  ("סנדלפון", "Sandalphon", "Archangel of Malkuth"), ("חיות הקדש", "Chayoth ha-Qadesh|Chaioth ha Qadesh", "Choir of angels of Kether"), ("אופנים", "Auphanim|Ophanim", "Choir of angels of Chokmah"),
                  ("אראלים", "Aralim", "Choir of angels of Binah"), ("חשמלים", "Chashmalim", "Choir of angels of Chesed"), ("שרפים", "Seraphim", "Choir of angels of Geburah"),
                  ("מלכים", "Melekim|Malakim", "Choir of angels of Tiphareth"), ("אלהים", "Elohim", "Choir of angels of Netzach; a divine name"), ("בני אלהים", "Beni Elohim", "Choir of angels of Hod"),
                  ("כרובים", "Kerubim|Cherubim", "Choir of angels of Yesod"), ("אשים", "Ashim", "Choir of angels of Malkuth")]:
    both = en in ("Raphael", "Michael|Mikael", "Gabriel")  # the element is on p. 80
    add(he, en, g, "Crowley, Liber 777, col. V" if he == "יהוה" else "Regardie, The Golden Dawn, pp. 64, 80" if both else 64)
add("שדי אל חי", "Shaddai El Chai", "Divine name of Yesod and of Air", "Regardie, The Golden Dawn, pp. 64, 80")
add("אדני", "Adonai|ADNI", "Lord; the LBRP's name of the South", "Crowley, Liber 777, col. V; Regardie, The Golden Dawn, p. 53")
add("אגלא", "Agla|AGLA", "The LBRP's name of the North", "Crowley, Liber 777, col. V; Regardie, The Golden Dawn, p. 53")
add("אראריתא", "Ararita", "The seven-lettered name of the Hexagram ritual", "Regardie, The Golden Dawn, pp. 288–290")
add("יהשוה", "Yeheshuah|Yeheshua", "The Pentagrammaton, name of Spirit", "Crowley, Liber 777, col. V")
for he, en, g, m in [("ארץ", "Aretz", "Earth", "earth"), ("אש", "Asch|Ash", "Fire", "fire"), ("מים", "Maim|Mayim", "Water", "water"),
                     ("צפון", "Tzaphon", "North", "north"), ("מזרח", "Mizrach", "East", "east"), ("מערב", "Maarab", "West", "west"), ("דרום", "Darom", "South", "south"),
                     ("אוריאל", "Auriel|Uriel", "Archangel of Earth", None), ("פורלאך", "Phorlakh", "Angel of Earth", None), ("כרוב", "Kerub|Cherub", "Ruler of Earth", None),
                     ("חשן", "Chassan", "Angel of Air", None), ("אריאל", "Ariel", "Ruler of Air", None), ("טליהד", "Taliahad", "Angel of Water", None), ("תרשיס", "Tharsis", "Ruler of Water", None),
                     ("אראל", "Aral", "Angel of Fire", None), ("שרף", "Seraph", "Ruler of Fire", None)]:
    add(he, en, g, 80, [m] if m else ())
for he, en, g, m in [("אצילות", "Atziluth", "The archetypal world, pure Deity", None), ("בריאה", "Briah", "The creative, archangelic world", None), ("יצירה", "Yetzirah", "The formative, angelic world", None),
                     ("עשיה", "Assiah", "The world of action and matter", None), ("מזלות", "Mazloth", "Sphere of the Zodiac", "zodiac"), ("שבתאי", "Shabbathai", "Saturn", "saturn"), ("צדק", "Tzedek|Tzedeq", "Jupiter", "jupiter"),
                     ("מדים", "Madim", "Mars, as the Golden Dawn spells it", "mars"), ("שמש", "Shemesh", "The Sun", "sun"), ("נוגה", "Nogah", "Venus", "venus"), ("כוכב", "Kokab|Kokav", "Mercury", "mercury"), ("לבנה", "Levanah", "The Moon", "moon")]:
    add(he, en, g, 63, [m] if m else ())
for p, he, en, g, e in [("saturn", "זאזל", "Zazel", "Spirit of Saturn", "O"), ("saturn", "אגיאל", "Agiel", "Intelligence of Saturn", "-"), ("jupiter", "הסמאל", "Hismael", "Spirit of Jupiter", "-"),
                        ("jupiter", "יהפיאל", "Iophiel|Yophiel", "Intelligence of Jupiter", "T"), ("mars", "גראפיאל", "Graphiel", "Intelligence of Mars", "T"), ("mars", "ברצבאל", "Bartzabel", "Spirit of Mars", "T"),
                        ("sun", "נכיאל", "Nakhiel", "Intelligence of the Sun", "T"), ("sun", "סורת", "Sorath", "Spirit of the Sun", "T"), ("venus", "הגיאל", "Hagiel", "Intelligence of Venus", "O"),
                        ("venus", "בני שרפים", "Beni Seraphim", "Choir of angels of Venus", "--"), ("venus", "קדמאל", "Kedemel|Qedemel", "Spirit of Venus", "O"), ("mercury", "טיריאל", "Tiriel", "Intelligence of Mercury", "O"),
                        ("mercury", "תפתרתרת", "Taphthartharath", "Spirit of Mercury", "C"), ("moon", "חשמודאי", "Chashmodai|Chasmodai", "Spirit of the Moon", "T"),
                        ("moon", "שד ברשהמעת שרתתן", "Schad Barschemoth ha-Shartathan|Shad Barschemoth ha-Schartathan", "Spirit of the Spirits of the Moon", "OTO"),
                        ("moon", "מלכא בתרשיתים עד ברוח שחקים", "Malkah be Tarshisim ve-ad Ruachoth Schechalim|Malcah Betarshisim ve-ad Ruachoth ha-Schechalim", "Intelligence of the Intelligences of the Moon", "OOOTO")]:
    add(he, en, g, GD + "65; sigil, pp. 498–502", (), {f"square-{p}": e})
    N[-1]["template"] = f"square-{p}"
    if p == "moon":  # p. 65 leaves out Chashmodai and prints the two long names with misreadings
        N[-1]["source"] = "Hebrew: Agrippa, 1533, used to supplement the Golden Dawn; sigil: " + GD + "502"
    if en == "Beni Seraphim":  # named on p. 500 in English only; the two words are on p. 64
        N[-1]["source"] = "Hebrew: Beni and Seraphim, each as printed in " + GD + "64; sigil: p. 500"
page = open(os.path.join(sys.argv[1], "wiki/esoteric/ceremonial_magick/rituals/modern/shem_operation/echols_angels_and_archangels.md"), encoding="utf-8").read()
shem = re.findall(r"(?m)^\| (\d+) \| ([א-ת]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|", page)
assert len(shem) == 72, len(shem)
have = {n.lower() for x in N for n in x["names"]}
for no, he, _, ech, kir, gd in shem:
    al = [a.strip() for a in (ech, kir, gd) if re.fullmatch(r"[A-Za-z' ]+", a.strip())]
    al = [a for a in dict.fromkeys(al) if a.lower() not in have]
    if al:
        add(he, "|".join(al), f"Angel {no} of the seventy-two of the Shem ha-Mephorash", "Exodus 14:19–21; names from Echols, Kircher and the Golden Dawn")
seen = {}
for x in N:
    for k in x["names"]:
        assert seen.setdefault(k.lower(), x["he"]) == x["he"] or print("same name, two spellings:", k, seen[k.lower()], x["he"]) is None
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js/engine/names.js")
open(out, "w", encoding="utf-8").write("// Built by tools/build_names.py: names whose Hebrew was read from the source given. Do not edit by hand.\nexport const NAMES = " +
                                       json.dumps(N, ensure_ascii=False, indent=0).replace("\n", " ").replace("}, {", "},\n{") + ";\n")
print(len(N), "names")
