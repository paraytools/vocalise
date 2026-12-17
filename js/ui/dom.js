/* Fenêtre de dialogue et messages courts. */
import { $ } from '../util.js';

/**
 * Affiche une fenêtre. btns : [{t: 'Libellé', f: () => {}}] ; le premier est le bouton principal.
 * Le contenu html doit déjà être échappé.
 */
export function modal(html, btns) {
  const m = $('#modal');
  m.querySelector('.mbody').innerHTML = html;
  const f = m.querySelector('.mbtns');
  f.innerHTML = '';
  btns.forEach((b, i) => {
    const e = document.createElement('button');
    e.className = 'btn' + (i === 0 ? ' pri' : ' ghost');
    e.textContent = b.t;
    e.onclick = () => { m.hidden = true; if (b.f) b.f(); };
    f.appendChild(e);
  });
  m.hidden = false;
  if (f.firstChild) f.firstChild.focus();
}

let toastT = 0;
export function toast(s) {
  const t = $('#toast');
  t.textContent = s;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, 2600);
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#modal').hidden) $('#modal').hidden = true;
});
