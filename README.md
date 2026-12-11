# Sigilwright

Draw accurate sigils on traditional templates. Type a word and watch its sigil trace itself, or trace a line by hand and read what it says. Every sigil can be lifted off its template, ringed with a Name, coloured, turned in 3D, and saved.

It runs entirely in the browser. Nothing you type leaves your machine.

## Templates

**Rose Cross.** Twenty-two petals, one for each Hebrew letter. A name is traced from petal to petal.

| Version | Letters as given by |
|---|---|
| Hebrew | The Order's own text: Regardie, *The Golden Dawn*, Diagram 20 and pp. 310–313; traced by the rules on pp. 482–485 |
| English | The Rose as drawn in Regardie, *How to Make and Use Talismans* (1972), lettered in English as in Kraig, *Modern Magick* (1988), Lesson Seven |

Both are the Rose Cross. They differ in one thing: K and Th (Kaph and Tau) trade petals in the English version, as each source prints it. In English, a letter already on the line is skipped unless you ask for it.

**Planetary squares.** Saturn, Jupiter, Mars, the Sun, Venus, Mercury and the Moon. Each Hebrew letter becomes a number on the planet's magic square.

### Where they come from

- **The Rose.** The rose on a cross is a Rosicrucian emblem, and the three, seven and twelve letters come from the *Sepher Yetzirah*. The Rose of twenty-two lettered petals belongs to the Golden Dawn's inner order, whose paper "Sigils from the Rose" teaches how to trace "any word or name" on it. Israel Regardie published the Order's papers in four volumes, 1937 to 1940.
- **The squares.** Magic squares given to the planets reached Europe in Latin translations of medieval Arabic texts (Sesiano, *Magic Squares*, 2019). Agrippa printed these seven in 1533. The reduction of letters to each square and the printed sigils follow Regardie, *The Golden Dawn*, pp. 497–502.

## Rings and the Book of Names

A finished sigil can wear a ring of words, as talismans traditionally do. The ring can be lettered in Hebrew, Theban, Celestial, Malachim, Passing the River, the Alphabet of the Magi, Enochian, or exactly as you type it (Latin, Greek or Hebrew). Scripts that stand for Hebrew letters use the Hebrew spelling of what you type.

The 3D print file (STL) comes two ways: only the sigil, circles and letters, as modelled, or all of it in relief on a solid disc. The preview shows the disc in a colour of its own, black unless you choose another (white under a black sigil). An STL file holds no colours, so the page gives the height where the disc ends: change the plastic there to print in two.

The Book of Names (`#/names`) holds 222 angels, choirs, intelligences and spirits ready made, each ringed with the Name a source pairs it with: AGLA round Uriel, ADNI round Michael, the sign's arrangement of YHVH round the angels of the zodiac. Each set says where its pairing is printed.

## English into Hebrew

The Hebrew Rose and the squares need Hebrew. Sigilwright finds it in this order:

1. **A name or idea whose Hebrew a source prints** (272 of them: divine names, archangels, choirs, the angels of the planets, signs, houses and decans, the seventy-two). It always gives the same Hebrew and the same sigil. Where the Golden Dawn prints the sigil itself, it is drawn as printed.
2. **The dictionary**: Wiktionary's English-Hebrew tables, best match first, with the other matches one click away.
3. **By sound**, using the Golden Dawn's letter powers (p. 52), when there is no match.

English and Hebrew rarely match one to one, so the page always says which of the three it used. Hebrew typed directly is used exactly as it is.

## Run it

```sh
npm start        # http://127.0.0.1:8137/
npm test
npm run release  # dist/, ready for any static host
```

There is nothing to install. Node 22 or later runs the preview, the tests and the command line.

## Use it from code

```js
import { ANGELS, loadLexicon, loadScripts, makeSigil, readSigil, toSVG } from './js/engine/index.js';
await loadLexicon();

const s = makeSigil('rose-hebrew', 'Michael');
s.hebrew;                                   // 'מיכאל'
toSVG(s.finished, { color: '#c8102e' });    // the sigil on its own
await loadScripts();
toSVG(s.finished, { ring: 'ADNI', ringScript: 'theban' });   // with a ring: see SCRIPTS
ANGELS[0].angels[3];                        // { name: 'Uriel', he: 'אוריאל', ring: 'AGLA', … }
readSigil('rose-hebrew', s.words).exact[0].word;   // 'Michael'
```

The engine (`js/engine/`) knows nothing about the page, so it runs the same in Node. In the browser it is also at `window.sigilwright`.

From the command line:

```sh
node bin/sigilwright.mjs draw square-sun success --svg success.svg
node bin/sigilwright.mjs draw rose-hebrew Uriel --ring AGLA --script theban --svg uriel.svg
node bin/sigilwright.mjs angels
node bin/sigilwright.mjs read rose-hebrew "mem>yod>kaph>aleph>lamed"
node bin/sigilwright.mjs hebrew protection
node bin/sigilwright.mjs templates
```

By address:

| Address | Gives |
|---|---|
| `#/rose-hebrew?q=Michael` | a word on a template |
| `&view=sigil`, `&view=3d` | the finished sigil, or the solid one |
| `&ring=AGLA&script=theban&color=c8102e` | a ring, its letters, and a colour |
| `#/names?q=venus` | the Book of Names |
| `&he=…` | the Hebrew to use instead of the first match |
| `&repeats=1` | on the English Rose, draw letters that are already on the line |
| `#/square-sun?trace=6>32>3` | a traced line, with words apart by a vertical bar |
| `#/api/draw/<template>/<text>` | JSON with the Hebrew, the path and the SVG |
| `#/api/svg/…`, `#/api/read/…`, `#/api/hebrew/…`, `#/api/templates` | the SVG alone, a reading, a translation, the templates |
| `#/api/angels` | every name in the Book of Names, with its ring |

## Rebuilding the data

`js/engine/lexicon.js` comes from `tools/fetch_translations.py` and `tools/build_lexicon.py`. The ring letters come from `tools/build_scripts.py`. The names, ready-made angels, printed sigils and test values come from the `build_*` and `make_fixtures` scripts, which read a separate folder of reference figures.

## Licence

The code is under the [MIT licence](LICENSE). The dictionary (CC BY-SA 4.0), the ring letters (CC BY 4.0 and SIL OFL 1.1), the font (SIL OFL 1.1) and three.js (MIT) keep their own licences: see [THIRD_PARTY.md](THIRD_PARTY.md).
