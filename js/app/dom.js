const NS = 'http://www.w3.org/2000/svg';
const put = (e, attrs, kids) => {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(3).filter((x) => x != null && x !== false && x !== '').map((x) => (typeof x === 'string' ? x.replace(/\b(pp?\.) (?=\d)/g, '$1\u00a0') : x)));
  return e;
};
/** h('button', { class: 'x', onclick }, 'text', child) */
export const h = (name, attrs, ...kids) => put(document.createElement(name), attrs, kids);
export const s = (name, attrs, ...kids) => put(document.createElementNS(NS, name), attrs, kids);
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Change the page through a view transition where the browser has them. */
export function change(fn) {
  if (!document.startViewTransition || still()) { fn(); return; }
  const v = document.startViewTransition(fn);
  for (const p of [v.ready, v.finished, v.updateCallbackDone]) p.catch(() => {});
}
