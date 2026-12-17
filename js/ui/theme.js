/* Couleurs du thème (variables CSS) pour les dessins sur canvas, mises à jour en mode sombre. */
export const C = {};

function read() {
  const s = getComputedStyle(document.documentElement);
  for (const k of ['ink', 'mut', 'line', 'lil', 'acc', 'ok', 'amb', 'seg', 'segon', 'card']) C[k] = s.getPropertyValue('--' + k).trim();
}

read();
new MutationObserver(read).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', read); } catch (e) { /* ancien navigateur */ }
