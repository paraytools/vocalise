/* Écran de résultat commun : anneau de score, titre, conseils, barres par élément. */
import { esc, signC } from '../util.js';
import { st } from '../store.js';
import { octaveWords } from '../audio/octave.js';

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

/** Quand la personne chante à une autre octave que les notes proposées : c'est compté juste,
    on le dit, et on propose de mesurer la voix pour que l'app joue les notes à sa hauteur. */
export function octaveHintHTML(k) {
  if (!k) return '';
  const why = k < 0 ? ' C’est normal pour une voix grave, et c’est compté juste.' : ' C’est compté juste.';
  const fix = st().measured
    ? 'Si ces notes ne sont pas confortables, refais la mesure de ta voix.'
    : 'Mesure ta voix (1 min) pour que l’app te propose des notes à ta hauteur.';
  return `<div class="card oct-hint"><p><b>Tu chantes ${octaveWords(k)} que les notes proposées.</b>${why} ${fix}</p>
    <button class="btn pri" data-go="tess">${st().measured ? 'Refaire la mesure' : 'Mesurer ma voix'}</button></div>`;
}

/** Octave dominante sur un exercice : {k: nombre de mesures}. Renvoie k si plus de la moitié des mesures y sont. */
export function dominantOctave(counts) {
  const tot = Object.values(counts).reduce((a, b) => a + b, 0);
  if (tot < 20) return 0;
  for (const [k, c] of Object.entries(counts)) if (+k !== 0 && c / tot > 0.5) return +k;
  return 0;
}

/** Conseil selon la tendance moyenne (en cents) : trop bas, trop haut ou bien centré. */
export function biasText(b) {
  if (b == null) return '';
  if (b < -12) return `Ta voix arrive un peu bas (${signC(b)} en moyenne). « Pense » la note plus haut avant de l’attaquer et garde le souffle actif jusqu’au bout.`;
  if (b > 12) return `Ta voix arrive un peu haut (${signC(b)} en moyenne). Relâche la gorge et la mâchoire, et attaque la note sans pousser.`;
  return `Ta voix est bien centrée (${signC(b)} en moyenne). Continue comme ça !`;
}
