// Whether the dictionary has arrived: 'loading', 'ready' or 'failed'. The page never calls a word unknown before it has looked.
import { loadLexicon } from '../engine/index.js';
export const dictionary = {
  state: 'loading',
  load: () => loadLexicon().then(() => { dictionary.state = 'ready'; }, () => { dictionary.state = 'failed'; }),
};
