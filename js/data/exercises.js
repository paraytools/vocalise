/* Exercices de justesse et échauffements. Textes rédigés sans marque de genre. */

export const MODES = [
  { id: 'visuel', n: 'Voir sa justesse', d: 'Écoute la note, chante-la : l’aiguille montre en direct si ta voix est trop haute ou trop basse.' },
  { id: 'oreille', n: 'À l’oreille', d: 'Même exercice, écran masqué : tu découvres ta courbe à la fin. Le vrai test !' },
  { id: 'tenue', n: 'Note tenue', d: 'Tiens la note 6 secondes, bien droite. Pour la stabilité et le souffle.' },
  { id: 'echo', n: 'Écho', d: 'Écoute une courte mélodie de 3 à 5 notes, puis rechante-la de mémoire.' },
  { id: 'intervalle', n: 'Intervalles', d: 'Une note de départ et un intervalle (tierce, quinte…) : trouve la note d’arrivée sans l’entendre.' },
  { id: 'haut', n: 'Plus aigu ou plus grave ?', d: 'Sans chanter : la deuxième note est-elle plus aiguë ou plus grave ? Pour entraîner l’oreille.' },
  { id: 'miroir', n: 'Miroir', d: 'Chante librement et regarde ta note s’afficher en direct.' },
];

/** Intervalles proposés, du plus facile au plus difficile : [demi-tons, nom]. */
export const INTERVALS = [
  [4, 'la tierce majeure'], [7, 'la quinte'], [12, 'l’octave'], [2, 'la seconde majeure'], [5, 'la quarte'],
  [3, 'la tierce mineure'], [9, 'la sixte majeure'], [1, 'la seconde mineure'], [6, 'le triton'],
  [8, 'la sixte mineure'], [10, 'la septième mineure'],
];

/* P : motif en [demi-tons depuis la tonique, durée en temps, (note d'arrivée pour un glissé)]. */
export const WARMUPS = [
  { id: 'souffle', n: 'Respiration 4-4-6', type: 'breath', dur: '1 min',
    d: 'Inspire 4 s par le nez en gonflant le ventre, bloque 4 s sans serrer la gorge, puis expire 6 s sur un « sss » régulier. Calme le trac et prépare le soutien.' },
  { id: 'brrr', n: 'Lèvres qui vibrent', syl: 'brrr', bpm: 120,
    d: 'Laisse vibrer les lèvres comme un petit moteur, sur une gamme de 5 notes. Détend le visage et relie le souffle à la voix.',
    P: [[0, 1], [2, 1], [4, 1], [5, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 2]] },
  { id: 'sirene', n: 'Sirène sur « ou »', syl: 'ou', bpm: 60,
    d: 'Glisse sans à-coups du grave vers l’aigu, puis redescends, comme une sirène douce. Assouplit le passage entre les registres.',
    P: [[0, 3, 9], [9, 3, 0]] },
  { id: 'mmm', n: 'Bouche fermée', syl: 'mmm', bpm: 100,
    d: 'Fredonne lèvres jointes, dents desserrées. Cherche la vibration dans le nez et les pommettes (le « masque »).',
    P: [[0, 1], [2, 1], [4, 1], [2, 1], [0, 2]] },
  { id: 'mime', n: 'Mi-mé-ma-mo-mu', syls: ['mi', 'mé', 'ma', 'mo', 'mu'], bpm: 100,
    d: 'Descente de 5 notes en articulant chaque voyelle, mâchoire détendue. Égalise les voyelles.',
    P: [[7, 1], [5, 1], [4, 1], [2, 1], [0, 2]] },
  { id: 'nya', n: 'Nya-nya-nya', syl: 'nya', bpm: 110,
    d: 'Arpège brillant, un peu nasal : idéal pour placer la voix vers l’avant et gagner en clarté.',
    P: [[0, 1], [4, 1], [7, 1], [4, 1], [0, 2]] },
  { id: 'ha', n: '« Ha ! » piqués', syl: 'ha', bpm: 100, stac: true, adv: true,
    d: 'Notes courtes et détachées, un petit coup de ventre sur chaque « ha ». Travaille le soutien et la précision de l’attaque.',
    P: [[0, 0.5], [4, 0.5], [7, 0.5], [12, 0.5], [7, 0.5], [4, 0.5], [0, 1]] },
  { id: 'gamme', n: 'Gamme liée sur « a »', syl: 'a', bpm: 120,
    d: 'La gamme complète, montée et descente liées sur une voyelle ouverte. Pour le legato et la justesse des demi-tons.',
    P: [[0, 1], [2, 1], [4, 1], [5, 1], [7, 1], [9, 1], [11, 1], [12, 1], [11, 1], [9, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 2]] },
];

export const ROUTINE = ['souffle', 'brrr', 'sirene', 'mime', 'nya'];
