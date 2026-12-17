/* Chanter à l'octave. Une voix grave (souvent une voix d'homme) reprend naturellement une note
   une octave plus bas : c'est la même note, on la compte juste. Module pur, testé par tests/octave.test.js. */

/** Même note que m, ramenée dans l'octave la plus proche de ref. */
export const foldTo = (m, ref) => m - 12 * Math.round((m - ref) / 12);

/** Nombre d'octaves entre la voix et la note attendue (−1 = une octave plus bas). */
export const octaveOf = (m, ref) => Math.round((m - ref) / 12);

/**
 * Suit l'octave où chante la personne pendant une mélodie, pour afficher sa courbe au niveau des notes.
 * Il faut une nette majorité de mesures récentes dans une autre octave pour changer : une note ratée
 * ou un saut de la mélodie ne fait pas basculer l'affichage.
 */
export class OctaveTracker {
  constructor(k = 0) { this.k = k; this.votes = []; }

  /** p : hauteur chantée, ref : hauteur attendue au même moment (ou null). */
  push(p, ref) {
    if (p == null || ref == null) return;
    this.votes.push(octaveOf(p, ref));
    if (this.votes.length > 40) this.votes.shift();
    if (this.votes.length < 15) return;
    const counts = {};
    for (const v of this.votes) counts[v] = (counts[v] || 0) + 1;
    for (const [v, c] of Object.entries(counts)) {
      if (+v !== this.k && c / this.votes.length >= 0.7) { this.k = +v; this.votes = []; break; }
    }
  }

  /** Hauteur ramenée au niveau des notes attendues. */
  shift(p) { return p == null ? null : p - 12 * this.k; }
}

/** Texte pour une octave donnée, ou '' si c'est la même. */
export const octaveWords = (k) => (k === 0 ? '' : k === -1 ? 'une octave plus bas' : k === 1 ? 'une octave plus haut' : `${Math.abs(k)} octaves plus ${k < 0 ? 'bas' : 'haut'}`);
