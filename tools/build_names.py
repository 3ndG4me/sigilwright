"""Build js/engine/names.js, every name with a Hebrew spelling read from a source page, and js/engine/angels.js, the ready-made sigils.
Usage: python3 tools/build_names.py <reference folder>   (the 72 angels come from its Shem Operation page)

tools/angels_777.json holds Liber 777, Table V, cols. CXLII-CXLVIII (p. 26), checked against the printed page."""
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
# ---- the signs and their angels: The Golden Dawn, p. 86, and Liber 777, Table V
SIGNS = [("Aries", "יהוה", "YHVH", "Red", "#e0201b"), ("Taurus", "יההו", "YHHV", "Red-orange", "#f0531c"), ("Gemini", "יוהה", "YVHH", "Orange", "#ff8a1f"), ("Cancer", "הוהי", "HVHY", "Amber", "#ffb01f"),
         ("Leo", "הויה", "HVYH", "Lemon-yellow", "#f7e733"), ("Virgo", "ההוי", "HHVY", "Yellow-green", "#9ccc2e"), ("Libra", "והיה", "VHYH", "Emerald", "#12a45c"), ("Scorpio", "וההי", "VHHY", "Green-blue", "#0fa3a3"),
         ("Sagittarius", "ויהה", "VYHH", "Blue", "#2f6bff"), ("Capricorn", "היהו", "HYHV", "Indigo", "#5646d6"), ("Aquarius", "היוה", "HYVH", "Violet", "#9340dc"), ("Pisces", "ההיו", "HHYV", "Crimson", "#d81e5b")]
T86, T777 = GD + "86", "Crowley, Liber 777, p. 26"
for sign, he, en, *_ in SIGNS[1:]:
    add(he, en, f"The Name as arranged for {sign}", f"{T86}; {T777}")
for en, he, planet in [("Cassiel|Kassiel", "כשיאל", "Saturn"), ("Sachiel", "סחיאל", "Jupiter"), ("Zamael|Samael", "זמאל", "Mars"), ("Anael", "אנאל", "Venus")]:
    add(he, en, f"Angel of {planet}", f"Hebrew: Crowley, Liber 777, p. 31; name: {GD}65")
ARCH = [("Melchidael|Malkidael|Malchidael", "מלכידאל"), ("Asmodel", "אסמודאל"), ("Ambriel", "אמבריאל"), ("Muriel", "מוריאל"), ("Verchiel", "ורכיאל"), ("Hamaliel", "המליאל"), ("Zuriel", "זוריאל"), ("Barchiel|Barachiel", "ברכיאל"),
        ("Advachiel|Adnachiel", "אדוכיאל"), ("Hanael of Capricorn", "הנאל"), ("Cambriel|Kambriel", "כאמבריאל"), ("Amnitziel", "אמניציאל")]
for (en, he), (sign, *_) in zip(ARCH, SIGNS):
    add(he, en, f"Archangel of {sign}", f"{T86}; Crowley, Liber 777, p. 31")
DEC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "angels_777.json"), encoding="utf-8"))
# where the Golden Dawn's table clearly prints another spelling
ALSO = {"Satonder": "כנדר", "Kadamidi": "כרדמדי", "Yakasaganotz": "יסגנזן", "Shehadani": "שגדני", "Bethon": "ביתור", "Rahadetz": "רהדע", "Sahiber": "סהיבה", "Rayadyah": "ראיהוה", "Mishpar": "מספר",
        "Nundohar": "נינדוהר", "Uthrodiel": "נתרודיאל", "Mishrath": "משרית", "Misnim": "מסנין"}
for i, (sign, *_) in enumerate(SIGNS):
    d = DEC[sign]
    nth = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth".split()[i]
    for (he, en), gloss in [(d["sign"], f"Angel of {sign}"), (d["house"], f"Angel of the {nth} house"), (d["day"], f"Angel of the triplicity in {sign} by day"), (d["night"], f"Angel of the triplicity in {sign} by night"),
                            *[(x, f"Angel of the {w} decan of {sign}") for x, w in zip(d["decans"], ("first", "second", "third"))]]:
        add(he, en, gloss, T777)
        if en in ALSO:
            N[-1]["also"] = [ALSO[en], "The Golden Dawn, p. 86"]
        if en in ("Saritiel", "Samqiel"):
            N[-1]["gloss"] += ". The Golden Dawn’s table has Saritiel and Samqiel the other way round"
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

# ---- the ready-made sigils: who, the Name set round them, the colour, and why
BY = {n: x for x in N for n in x["names"]}
SQ = {"Saturn": "YHVH Elohim", "Jupiter": "El", "Mars": "Elohim Gibor", "Sun": "YHVH Eloah Vedaath", "Venus": "YHVH Tzabaoth", "Mercury": "Elohim Tzabaoth", "Moon": "Shaddai El Chai"}


def one(name, of, ring, color=None, hue=None, template=None):
    x = BY[name]
    assert all(r in BY for r in [ring]), ring
    return {"name": name.replace(" of Capricorn", ""), "he": x["he"], "of": of, "ring": ring, **({"color": color, "hue": hue} if color else {}), **({"template": template} if template else {})}


AIR, FIRE, WATER, EARTH = ("#ffd21f", "Yellow"), ("#e0201b", "Red"), ("#2f6bff", "Blue"), (None, None)
QUEEN = [("#ffffff", "White"), ("#a9adb5", "Grey"), (None, None), ("#2f6bff", "Blue"), ("#e0201b", "Red"), ("#ffd21f", "Yellow"), ("#12a45c", "Green"), ("#ff8a1f", "Orange"), ("#9340dc", "Violet"), (None, None)]
SEPH = "Kether Chokmah Binah Chesed Geburah Tiphareth Netzach Hod Yesod Malkuth".split()
NAMES10 = ["Eheieh", "Yah", "YHVH Elohim", "El", "Elohim Gibor", "YHVH Eloah Vedaath", "YHVH Tzabaoth", "Elohim Tzabaoth", "Shaddai El Chai", "Adonai ha-Aretz"]
shem_names = {int(no): (he, ech.strip()) for no, he, _, ech, kir, gd in shem}
first = {x["he"]: x["names"][0] for x in N}
sign_of = lambda n: (4 + (n - 1) // 6) % 12  # the Golden Dawn counts the seventy-two from Leo
SIGNWHY = "Around each angel is the arrangement of YHVH the Golden Dawn gives its sign (p. 86), in the sign’s colour (p. 305)."
signed = lambda name, of, i: one(name, of, SIGNS[i][2], SIGNS[i][4], SIGNS[i][3])
SETS = [
    {"id": "quarters", "name": "The four quarters", "why": "Around each archangel is the Name vibrated at the same quarter in the Lesser Ritual of the Pentagram (The Golden Dawn, p. 53).",
     "angels": [one("Raphael", "East, Air", "YHVH", *AIR), one("Michael", "South, Fire", "ADNI", *FIRE), one("Gabriel", "West, Water", "AHIH", *WATER), one("Uriel", "North, Earth", "AGLA")]},
    {"id": "sephiroth", "name": "Archangels of the Sephiroth", "why": "Around each archangel is the divine name of the same Sephirah (The Golden Dawn, p. 64).",
     "angels": [one(n, s, r, *c) for n, s, r, c in zip("Metatron Raziel Tzaphqiel Tzadqiel Kamael Raphael Haniel Michael Gabriel Sandalphon".split(), SEPH, NAMES10, QUEEN)]},
    {"id": "choirs", "name": "Choirs of the Sephiroth", "why": "Around each choir is the divine name of the same Sephirah (The Golden Dawn, p. 64).",
     "angels": [one(n, s, r, *c) for n, s, r, c in zip(["Chayoth ha-Qadesh", "Auphanim", "Aralim", "Chashmalim", "Seraphim", "Melekim", "Elohim", "Beni Elohim", "Kerubim", "Ashim"], SEPH, NAMES10, QUEEN)]},
    {"id": "elements", "name": "Angels and rulers of the elements", "why": "Around each is the Great Name of its element (The Golden Dawn, p. 80).",
     "angels": [one(n, o, r, *c) for n, o, r, c in [("Chassan", "Angel of Air", "Shaddai El Chai", AIR), ("Ariel", "Ruler of Air", "Shaddai El Chai", AIR), ("Aral", "Angel of Fire", "YHVH Tzabaoth", FIRE), ("Seraph", "Ruler of Fire", "YHVH Tzabaoth", FIRE),
                ("Taliahad", "Angel of Water", "Elohim Tzabaoth", WATER), ("Tharsis", "Ruler of Water", "Elohim Tzabaoth", WATER), ("Phorlakh", "Angel of Earth", "Adonai ha-Aretz", EARTH), ("Kerub", "Ruler of Earth", "Adonai ha-Aretz", EARTH)]]},
    {"id": "planets", "name": "The planets, on their squares", "why": "Each angel, intelligence and spirit (The Golden Dawn, p. 65) is drawn on its planet’s square. Around it is the divine name of the planet’s Sephirah, the same Name the Golden Dawn uses in the planet’s hexagram.",
     "angels": [one(n, f"{w} of {'the ' if p in ('Sun', 'Moon') else ''}{p}", SQ[p], template=f"square-{p.lower()}") for p, a, i, sp in [("Saturn", "Cassiel", "Agiel", "Zazel"), ("Jupiter", "Sachiel", "Iophiel", "Hismael"), ("Mars", "Zamael", "Graphiel", "Bartzabel"),
                ("Sun", "Michael", "Nakhiel", "Sorath"), ("Venus", "Anael", "Hagiel", "Kedemel"), ("Mercury", "Raphael", "Tiriel", "Taphthartharath"),
                ("Moon", "Gabriel", "Malkah be Tarshisim ve-ad Ruachoth Schechalim", "Schad Barschemoth ha-Shartathan")] for n, w in ((a, "Angel"), (i, "Intelligence"), (sp, "Spirit"))] + [one("Chashmodai", "Spirit of the Moon", SQ["Moon"], template="square-moon")]},
    {"id": "zodiac", "name": "Archangels of the zodiac", "why": SIGNWHY, "angels": [signed(ARCH[i][0].split("|")[0], SIGNS[i][0], i) for i in range(12)]},
    {"id": "signs", "name": "Angels of the signs", "why": SIGNWHY, "angels": [signed(DEC[x[0]]["sign"][1], x[0], i) for i, x in enumerate(SIGNS)]},
    {"id": "houses", "name": "Angels of the houses", "why": SIGNWHY, "angels": [signed(DEC[x[0]]["house"][1], f"House {i + 1}, {x[0]}", i) for i, x in enumerate(SIGNS)]},
    {"id": "decans", "name": "Angels of the decans", "why": SIGNWHY, "angels": [signed(a[1], f"{x[0]}, {w} decan", i) for i, x in enumerate(SIGNS) for a, w in zip(DEC[x[0]]["decans"], ("first", "second", "third"))]},
    {"id": "triplicities", "name": "Angels of the triplicities", "why": SIGNWHY, "angels": [signed(DEC[x[0]][k][1], f"{x[0]}, by {k}", i) for i, x in enumerate(SIGNS) for k in ("day", "night")]},
    {"id": "shem", "name": "The seventy-two angels", "why": SIGNWHY + " The Golden Dawn counts the seventy-two from Leo; Damien Echols counts them from Aries. Both signs are offered when you open one.",
     "angels": [{**signed(first[shem_names[n][0]], f"Angel {n}, {SIGNS[sign_of(n)][0]}", sign_of(n)), "name": shem_names[n][1], "or": [SIGNS[(n - 1) // 6][2], f"{SIGNS[(n - 1) // 6][0]}, counting from Aries"]} for n in range(1, 73)]},
]
for s_ in SETS:
    for a in s_["angels"]:
        assert re.fullmatch(r"[A-Za-z' -]+", a["name"]), a
out = os.path.join(os.path.dirname(out), "angels.js")
open(out, "w", encoding="utf-8").write("// Built by tools/build_names.py: ready-made sigils, each with the Name that goes round it and where that pairing is printed.\n"
                                       "// {id, name, why, angels: [{name, he, of, ring, color?, hue?, template?, or?: [another ring, why]}]}\nexport const ANGELS = " +
                                       json.dumps(SETS, ensure_ascii=False, indent=0).replace("\n", " ").replace("}, {", "},\n{") + ";\n")
print({x["id"]: len(x["angels"]) for x in SETS}, sum(len(x["angels"]) for x in SETS))
