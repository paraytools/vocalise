/* Données enregistrées sur l'appareil (localStorage) : réglages, historique, minutes par jour. */
import { clamp, today } from './util.js';

const KEY = 'vocalise.v1';
const TIMBRES = ['piano', 'flute', 'pur'];

export const DEFAULTS = {
  timbre: 'piano', vol: 'normal', outId: '', inId: '',
  names: 'fr', voice: 'mezzo', lo: 59, hi: 76, measured: false,
  phones: false, guide: true, release: false, sens: 'normale', a4: 440, level: 'debutante',
  lag: 0.15, // retard micro + réaction, appris au fil des exercices (s)
  oct: 0, // octave où la personne chante par rapport aux notes proposées (−1 : une octave plus bas), apprise
};

const fresh = () => ({ settings: { ...DEFAULTS }, hist: [], days: {}, songs: [] });

function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* données illisibles : on repart de zéro */ }
  const d = fresh();
  if (!s || typeof s !== 'object') return migrate(d);
  return migrate({
    settings: { ...d.settings, ...(s.settings || {}) },
    hist: Array.isArray(s.hist) ? s.hist : [],
    days: s.days && typeof s.days === 'object' ? s.days : {},
    songs: Array.isArray(s.songs) ? s.songs.filter((x) => x && x.id && x.n && Array.isArray(x.L)) : [], // mes chansons (js/data/usersongs.js)
  });
}

function migrate(d) {
  const s = d.settings;
  if (!TIMBRES.includes(s.timbre)) s.timbre = 'piano'; // l'ancien son « brillant » n'existe plus
  /* Sur ordinateur, certains pilotes coupent les haut-parleurs tant que le micro est ouvert :
     on ferme le micro pendant les notes jouées (réglage modifiable). */
  if (!s.relV) {
    s.relV = 1;
    try { if (!matchMedia('(pointer:coarse)').matches) s.release = true; } catch (e) { /* pas de matchMedia */ }
  }
  return d;
}

export const store = { data: load() };
export const st = () => store.data.settings;

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store.data)); } catch (e) { /* stockage plein ou interdit */ }
}

/** Enregistre un résultat. k : type d'exercice, t : titre, s : score /100 (ou null). */
export function record(k, t, s, extra = {}) {
  const h = store.data.hist;
  h.push({ d: Date.now(), k, t, s: s == null ? null : Math.round(s), ...extra });
  if (h.length > 300) h.splice(0, h.length - 300);
  save();
}

export function addMinutes(min) {
  const d = store.data.days;
  d[today()] = (d[today()] || 0) + min;
  save();
}

/** Efface tout sauf les chansons écrites par la personne. */
export function resetAll() {
  store.data = { ...fresh(), songs: store.data.songs };
  store.data.settings.relV = 1;
  save();
}

/** Retard mesuré entre la note attendue et la note détectée. */
export const getLag = () => clamp(Number.isFinite(+st().lag) ? +st().lag : 0.15, 0, 0.6);
export const getOct = () => (Number.isInteger(st().oct) ? st().oct : 0);
export function learnOct(k) { if (st().oct !== k) { st().oct = k; save(); } }
export function learnLag(lag) {
  st().lag = Math.round((getLag() * 0.6 + lag * 0.4) * 1000) / 1000;
  save();
}
