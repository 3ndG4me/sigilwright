// Every template has its own room: the colours its source gives it, carried to the whole screen.
const planet = (name, sign, bg, ink, lit, metal) => ({ name, sign: sign + String.fromCharCode(0xfe0e), bg, ink, sigil: ink, lit, metal, line: ink });
const pale = 'rgba(255,255,255,.22)', glare = 'rgba(255,255,255,.5)';
const rose = { name: 'Rose Cross', bg: '#070709', ink: '#f3efe6', line: '#17171b', sigil: '#ffffff', lit: '#2a2a31', metal: '#ffc93c' };
export const ROOMS = {
  'rose-hebrew': { ...rose, about: 'Twenty-two petals, one for each Hebrew letter. Type in English and it is put into Hebrew.' },
  'rose-english': { ...rose, about: 'The same Rose lettered in English, so a word goes straight onto the petals.' },
  'square-saturn': planet('Saturn', '♄', '#0c0c0e', '#ece8dd', pale, '#9b9ba3'),
  'square-jupiter': planet('Jupiter', '♃', '#6a28d2', '#ffffff', pale, '#c7d0e0'),
  'square-mars': planet('Mars', '♂', '#cf1b16', '#ffffff', pale, '#d8d4d0'),
  'square-sun': planet('Sun', '☉', '#ff8c1a', '#1c0d00', glare, '#ffd04a'),
  'square-venus': planet('Venus', '♀', '#00a962', '#00160c', glare, '#e08a5a'),
  'square-mercury': planet('Mercury', '☿', '#ffd21f', '#1b1600', glare, '#dfe6ee'),
  'square-moon': planet('Moon', '☽', '#2250e6', '#ffffff', pale, '#e8edf6'),
};
for (const [k, r] of Object.entries(ROOMS)) if (k.startsWith('square-')) r.about = 'Each letter becomes a number on the planet’s magic square.';
/** The two templates, and the versions of each. */
export const FAMILIES = {
  rose: { name: 'Rose Cross', ids: Object.keys(ROOMS).filter((k) => k.startsWith('rose-')), label: (id) => (id === 'rose-hebrew' ? 'Hebrew' : 'English'), choose: 'Letters',
    about: 'A sigil traced across the petals of the Rose, letter by letter.',
    origin: 'The rose on a cross is the emblem of the Rosicrucians, and the grouping of the letters by three, seven and twelve comes from the Sepher Yetzirah. This Rose of twenty-two lettered petals, and tracing names on it, is first found in the papers of the Golden Dawn’s inner order, which Israel Regardie published. We have found no older example.',
    english: 'The English letters were published as the Rose Cross Sigil Creator on the Wisdom’s Door website by 2002, over the Rose in Donald Michael Kraig’s Modern Magick. Echols and Davis (Ritual) and Erdmann (Fundamental Magick) print the same letters. It swaps two petals of Regardie’s Rose: K changes places with Th.' },
  squares: { name: 'Planetary squares', ids: Object.keys(ROOMS).filter((k) => k.startsWith('square-')), label: (id) => ROOMS[id].name, choose: 'Planets',
    about: 'A sigil traced from number to number on one of seven magic squares.',
    origin: 'Magic squares given to the seven planets reached Europe in Latin translations of medieval Arabic texts. Agrippa printed these seven in 1533, with the names of their intelligences and spirits. The rules for reducing a letter to the square, and the printed sigils, follow the Golden Dawn’s papers as Regardie published them.' },
};
export const familyOf = (id) => FAMILIES[id.startsWith('rose-') ? 'rose' : 'squares'];
export const titleOf = (id) => (id.startsWith('rose-') ? 'Rose Cross' : `Square of ${['Sun', 'Moon'].includes(ROOMS[id].name) ? 'the ' : ''}${ROOMS[id].name}`);
/** Names to start from, all with their Hebrew or their worked example in the source. */
export const TRY = {
  'rose-hebrew': ['Metatron', 'Elohim', 'Binah', 'Michael', 'protection'],
  'rose-english': ['Michael', 'harmony', 'magick', 'clarity', 'Uriel'],
  'square-saturn': ['Zazel', 'Agiel', 'patience'], 'square-jupiter': ['Hismael', 'Iophiel', 'abundance'], 'square-mars': ['Graphiel', 'Bartzabel', 'courage'],
  'square-sun': ['Nakhiel', 'Sorath', 'success'], 'square-venus': ['Hagiel', 'Kedemel', 'friendship'], 'square-mercury': ['Tiriel', 'Taphthartharath', 'knowledge'],
  'square-moon': ['Chashmodai', 'dream', 'secret'],
};
export function enter(node, id) {
  const r = ROOMS[id];
  for (const k of ['bg', 'ink', 'line', 'sigil', 'lit']) node.style.setProperty(`--${k}`, r[k]);
  node.dataset.room = id;
  node.dataset.family = id.split('-')[0];
}
