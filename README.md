# Sigilwright

Draw accurate sigils on traditional templates. Type a word and watch its sigil trace itself, or trace a line by hand and read what it says. Every sigil can be lifted off its template, turned in 3D, and saved.

It runs entirely in the browser. Nothing you type leaves your machine.

## Templates

| Template | Letters | Source |
|---|---|---|
| Rose of the Golden Dawn | Hebrew | Regardie, *The Golden Dawn*, Diagram 20 and pp. 482–485 |
| Rose of Fundamental Magick | English | Erdmann, *Fundamental Magick*, pp. 157–170 |
| Rose of Ritual | English | Echols and Davis, *Ritual: An Essential Grimoire*, Part 5 |
| Seven planetary squares | Hebrew, by number | Regardie, *The Golden Dawn*, pp. 497–502 |

Each template follows its own book, including where the books differ. *Fundamental Magick* skips a letter that is already on the line, and *Ritual* draws them all.

## English into Hebrew

The Rose of the Golden Dawn and the squares need Hebrew. Sigilwright finds it in this order:

1. **A name or idea whose Hebrew a source prints** (161 of them: divine names, archangels, choirs, planetary intelligences and spirits, the seventy-two angels). It always gives the same Hebrew and the same sigil. Where the Golden Dawn prints the sigil itself, it is drawn as printed.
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
import { loadLexicon, makeSigil, readSigil, toSVG } from './js/engine/index.js';
await loadLexicon();

const s = makeSigil('golden-dawn-rose', 'Michael');
s.hebrew;                                   // 'מיכאל'
toSVG(s.finished, { color: '#c8102e' });    // the sigil on its own
readSigil('golden-dawn-rose', s.words).exact[0].word;   // 'Michael'
```

The engine (`js/engine/`) knows nothing about the page, so it runs the same in Node. In the browser it is also at `window.sigilwright`.

From the command line:

```sh
node bin/sigilwright.mjs draw square-sun success --svg success.svg
node bin/sigilwright.mjs read golden-dawn-rose "mem>yod>kaph>aleph>lamed"
node bin/sigilwright.mjs hebrew protection
node bin/sigilwright.mjs templates
```

By address:

| Address | Gives |
|---|---|
| `#/golden-dawn-rose?q=Michael` | a word on a template |
| `&view=sigil`, `&view=3d` | the finished sigil, or the solid one |
| `&he=…` | the Hebrew to use instead of the first match |
| `#/square-sun?trace=6>32>3` | a traced line, with words apart by a vertical bar |
| `#/api/draw/<template>/<text>` | JSON with the Hebrew, the path and the SVG |
| `#/api/svg/…`, `#/api/read/…`, `#/api/hebrew/…`, `#/api/templates` | the SVG alone, a reading, a translation, the templates |

## Rebuilding the data

`js/engine/lexicon.js` comes from `tools/fetch_translations.py` and `tools/build_lexicon.py`. The names, printed sigils, Theban letters and test values come from the `build_*` and `make_fixtures` scripts, which read a separate folder of reference figures.

Credits and licences for the dictionary, font and 3D library are in [THIRD_PARTY.md](THIRD_PARTY.md).
