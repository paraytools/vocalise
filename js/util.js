/* Petits utilitaires sans dépendance (utilisables aussi dans les tests Node). */

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const now = () => performance.now() / 1000;

const pad = (n) => String(n).padStart(2, '0');
export const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dkey(new Date());
export const doy = () => {
  const d = new Date();
  return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
};

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  return b.length ? b[b.length >> 1] : 0;
};
export const fr1 = (x) => x.toFixed(1).replace('.', ',');
/** Écart en cents, signé : « +12 ¢ », « −30 ¢ ». */
export const signC = (c) => (c > 0.5 ? '+' : c < -0.5 ? '−' : '') + Math.abs(Math.round(c)) + ' ¢';
/** Accord simple : plural(3, 'note') → « notes ». */
export const plural = (n, one, many = one + 's') => (n > 1 ? many : one);
