// Every template has its own room: the colours its source gives it, carried to the whole screen.
const planet = (name, sign, bg, ink, lit, metal) => ({ name, sign, bg, ink, sigil: ink, lit, metal, line: ink, tone: bg });
const pale = 'rgba(255,255,255,.22)', glare = 'rgba(255,255,255,.5)';
export const ROOMS = {
  'golden-dawn-rose': { name: 'Rose of the Golden Dawn', bg: '#070709', ink: '#f3efe6', line: '#17171b', sigil: '#ffffff', lit: 'none', metal: '#ffc93c', tone: '#070709',
    about: 'Hebrew letters in their colours. English is put into Hebrew.', from: 'Regardie, The Golden Dawn' },
  'fundamental-magick-rose': { name: 'Rose of Fundamental Magick', bg: '#04191b', ink: '#d9f0ea', line: '#6fb5a9', sigil: '#ff6a4d', lit: 'rgba(111,181,169,.26)', metal: '#ff7a52', tone: '#04191b',
    about: 'English letters, each used only once.', from: 'Erdmann, Fundamental Magick' },
  'ritual-rose': { name: 'Rose of Ritual', bg: '#ffffff', ink: '#0c0c0d', line: '#0c0c0d', sigil: '#0c0c0d', lit: '#e4e4e6', metal: '#2a2b2e', tone: '#ffffff',
    about: 'English letters, every one of them drawn.', from: 'Echols and Davis, Ritual' },
  'square-saturn': planet('Saturn', '♄', '#0c0c0e', '#ece8dd', pale, '#9b9ba3'),
  'square-jupiter': planet('Jupiter', '♃', '#6a28d2', '#ffffff', pale, '#c7d0e0'),
  'square-mars': planet('Mars', '♂', '#cf1b16', '#ffffff', pale, '#d8d4d0'),
  'square-sun': planet('Sun', '☉', '#ff8c1a', '#1c0d00', glare, '#ffd04a'),
  'square-venus': planet('Venus', '♀', '#00a962', '#00160c', glare, '#e08a5a'),
  'square-mercury': planet('Mercury', '☿', '#ffd21f', '#1b1600', glare, '#dfe6ee'),
  'square-moon': planet('Moon', '☽', '#2250e6', '#ffffff', pale, '#e8edf6'),
};
export const SQUARES = Object.keys(ROOMS).filter((k) => k.startsWith('square-'));
for (const k of SQUARES) Object.assign(ROOMS[k], { title: `Square of ${['Sun', 'Moon'].includes(ROOMS[k].name) ? 'the ' : ''}${ROOMS[k].name}`, about: 'Letters become numbers on the planet’s magic square.', from: 'Regardie, The Golden Dawn' });
export const titleOf = (id) => ROOMS[id].title || ROOMS[id].name;
/** Names to start from, all with their Hebrew or their worked example in the source. */
export const TRY = {
  'golden-dawn-rose': ['Metatron', 'Elohim', 'Binah', 'Michael', 'protection'],
  'fundamental-magick-rose': ['Michael', 'Uriel', 'clarity', 'courage'],
  'ritual-rose': ['magick', 'harmony', 'protection', 'Raphael'],
  'square-saturn': ['Zazel', 'Agiel', 'patience'], 'square-jupiter': ['Hismael', 'Iophiel', 'abundance'], 'square-mars': ['Graphiel', 'Bartzabel', 'courage'],
  'square-sun': ['Nakhiel', 'Sorath', 'success'], 'square-venus': ['Hagiel', 'Kedemel', 'friendship'], 'square-mercury': ['Tiriel', 'Taphthartharath', 'knowledge'],
  'square-moon': ['Chashmodai', 'dream', 'secret'],
};
export function enter(node, id) {
  const r = ROOMS[id];
  for (const k of ['bg', 'ink', 'line', 'sigil', 'lit']) node.style.setProperty(`--${k}`, r[k]);
  node.dataset.room = id;
}
