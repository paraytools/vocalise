/* Écran de résultat commun : anneau de score, titre, conseils, barres par élément. */
import { esc, signC } from '../util.js';

/** o : {score, title, lines: string[], bars?: {l, v}[]} — textes bruts, échappés ici. */
export function resultHTML(o) {
  const bars = o.bars && o.bars.length
    ? `<div class="rbars">${o.bars.map((b) => `<div class="rb"><span>${esc(b.l)}</span><i><u style="width:${b.v}%" class="${b.v >= 70 ? '' : b.v >= 40 ? 'mid' : 'bad'}"></u></i><em>${b.v}</em></div>`).join('')}</div>`
    : '';
  return `<div class="res">
    <div class="ring" style="--p:${o.score}" role="img" aria-label="Score ${o.score} sur 100"><div><b>${o.score}</b><span>/100</span></div></div>
    <h3>${esc(o.title)}</h3>
    ${o.lines.filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join('')}
    ${bars}
  </div>`;
}

/** Conseil selon la tendance moyenne (en cents) : trop bas, trop haut ou bien centré. */
export function biasText(b) {
  if (b == null) return '';
  if (b < -12) return `Ta voix arrive un peu bas (${signC(b)} en moyenne). « Pense » la note plus haut avant de l’attaquer et garde le souffle actif jusqu’au bout.`;
  if (b > 12) return `Ta voix arrive un peu haut (${signC(b)} en moyenne). Relâche la gorge et la mâchoire, et attaque la note sans pousser.`;
  return `Ta voix est bien centrée (${signC(b)} en moyenne). Continue comme ça !`;
}
