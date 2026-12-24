/* Repères musicaux : types de voix, niveaux, noms des notes. Les hauteurs sont en MIDI (60 = do central). */

export const VOICES = {
  soprano: { n: 'Soprano', lo: 62, hi: 79 },
  mezzo: { n: 'Mezzo-soprano', lo: 59, hi: 76 },
  alto: { n: 'Alto', lo: 55, hi: 72 },
  tenor: { n: 'Ténor', lo: 50, hi: 67 },
  baryton: { n: 'Baryton', lo: 47, hi: 64 },
  basse: { n: 'Basse', lo: 43, hi: 60 },
};

/* tol : écart accepté (cents) sur le centre de la note. Repères : 50 cents est la norme des études sur le chant ;
   un auditeur commence à entendre « faux » vers 20 à 40 cents. En dessous de 25, on noterait une machine.
   Les identifiants restent ceux des premières versions (données déjà enregistrées sur les téléphones). */
export const LEVELS = {
  debutante: { n: 'Facile', tol: 50, hold: 0.8 },
  inter: { n: 'Moyen', tol: 35, hold: 1.0 },
  avancee: { n: 'Exigeant', tol: 25, hold: 1.2 },
};

/** Classes de hauteur des notes naturelles (touches blanches). */
export const NATURALS = [0, 2, 4, 5, 7, 9, 11];
export const NAMES_FR = ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si'];
export const NAMES_EN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
export const KEYS_FR = ['Do', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
export const KEYS_EN = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

/** Seuil de volume (RMS) sous lequel on considère qu'il n'y a pas de voix. */
export const MIC_SENS = { faible: 0.02, normale: 0.009, forte: 0.004 };
