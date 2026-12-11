/** What the ready-made sigils are called, everywhere. */
export const READY = 'Book of Names';
// Every template has its own room: the colours its source gives it, carried to the whole screen.
const planet = (name, sign, bg, ink, lit) => ({ name, sign: sign + String.fromCharCode(0xfe0e), bg, ink, sigil: ink, lit, line: ink });
const pale = 'rgba(255,255,255,.22)', glare = 'rgba(255,255,255,.5)';
const rose = { name: 'Rose Cross', bg: '#070709', ink: '#f3efe6', line: '#17171b', sigil: '#ffffff', lit: '#2a2a31' };
export const ROOMS = {
  'rose-hebrew': { ...rose, variant: 'This is the Rose as the Order’s own text lays it out: Regardie, The Golden Dawn, pp. 310–313, traced by the rules on pp. 482–485.', about: 'The original Golden Dawn Rose, lettered in Hebrew. Type in English or Hebrew.' },
  'rose-english-order': { ...rose, variant: 'This English Rose keeps every petal where the Order’s own text puts it: Regardie, The Golden Dawn, pp. 310–313. The petals are lettered in English as in Donald Michael Kraig’s Modern Magick (1988), Lesson Seven.', about: 'The Golden Dawn Rose, lettered in English. Type any word as you’d spell it.' },
  'rose-english': { ...rose, variant: 'This is the English Rose as Donald Michael Kraig prints it in Modern Magick (1988), Lesson Seven. K and Th (Kaph and Tau) trade places, as they do where Regardie draws the Rose in How to Make and Use Talismans (1972).', about: 'The English Rose from Kraig’s Modern Magick, where K and Th trade places. Type any word as you’d spell it.' },
  'square-saturn': planet('Saturn', '♄', '#0c0c0e', '#ece8dd', pale),
  'square-jupiter': planet('Jupiter', '♃', '#6a28d2', '#ffffff', pale),
  'square-mars': planet('Mars', '♂', '#cf1b16', '#ffffff', pale),
  'square-sun': planet('Sun', '☉', '#ff8c1a', '#1c0d00', glare),
  'square-venus': planet('Venus', '♀', '#00a962', '#00160c', glare),
  'square-mercury': planet('Mercury', '☿', '#ffd21f', '#1b1600', glare),
  'square-moon': planet('Moon', '☽', '#2250e6', '#ffffff', pale),
};
const called = (r) => `${['Sun', 'Moon'].includes(r.name) ? 'the ' : ''}${r.name}`;
for (const [k, r] of Object.entries(ROOMS)) if (k.startsWith('square-')) r.about = `The kamea of ${called(r)}. Type in English or Hebrew, and each letter becomes a number on the square.`;
/** The two templates, and the versions of each. */
export const FAMILIES = {
  rose: { name: 'Rose Cross', ids: Object.keys(ROOMS).filter((k) => k.startsWith('rose-')), label: (id) => ({ 'rose-hebrew': 'Hebrew', 'rose-english-order': 'English', 'rose-english': 'English (Kraig)' }[id]), choose: 'Versions',
    about: 'The sigil template taught to the Golden Dawn’s inner order, with a petal for each Hebrew letter.',
    origin: 'The rose on a cross is the emblem of the Rosicrucians, and the grouping of the letters by three, seven and twelve comes from the Sepher Yetzirah. This Rose of twenty-two lettered petals belongs to the Golden Dawn’s inner order, whose paper “Sigils from the Rose” teaches how to trace “any word or name” on it. Israel Regardie published the Order’s papers in four volumes, 1937 to 1940.' },
  squares: { name: 'Planetary squares', ids: Object.keys(ROOMS).filter((k) => k.startsWith('square-')), label: (id) => ROOMS[id].name, choose: 'Planets',
    about: 'Also called kameas: one magic square for each planet, printed by Agrippa in 1533.',
    origin: 'Magic squares given to the seven planets reached Europe in Latin translations of medieval Arabic texts. Agrippa printed these seven in 1533, with the names of their intelligences and spirits. The rules for reducing a letter to the square, and the printed sigils, follow the Golden Dawn’s papers as Regardie published them.' },
};
export const familyOf = (id) => FAMILIES[id.startsWith('rose-') ? 'rose' : 'squares'];
export const titleOf = (id) => (id.startsWith('rose-') ? 'Rose Cross' : `Square of ${called(ROOMS[id])}`);
/** Names to start from, all with their Hebrew or their worked example in the source. */
export const TRY = {
  'rose-hebrew': ['Metatron', 'Elohim', 'Binah', 'Michael', 'protection'],
  'rose-english-order': ['Michael', 'harmony', 'magick', 'clarity', 'Uriel'],
  'rose-english': ['magick', 'truth', 'Michael', 'strength', 'Uriel'],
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
