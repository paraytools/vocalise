/* Noms des notes et conversions hauteur ↔ fréquence (selon les réglages). */
import { st } from './store.js';
import { NAMES_FR, NAMES_EN, KEYS_FR, KEYS_EN } from './data/music.js';

/** Nom d'une note MIDI : « La3 » (français, do central = Do3) ou « A4 ». */
export function noteName(m, withOctave = true) {
  m = Math.round(m);
  const fr = st().names === 'fr';
  const n = (fr ? NAMES_FR : NAMES_EN)[((m % 12) + 12) % 12];
  return withOctave ? n + (Math.floor(m / 12) - (fr ? 2 : 1)) : n;
}

export const keyName = (semitones, minor = false) => {
  const i = ((semitones % 12) + 12) % 12;
  if (minor) return st().names === 'fr' ? `${NAMES_FR[i]} mineur` : `${NAMES_EN[i]} minor`;
  return st().names === 'fr' ? `${KEYS_FR[i]} majeur` : `${KEYS_EN[i]} major`;
};

export const a4 = () => +st().a4 || 440;
export const midiToHz = (m) => a4() * 2 ** ((m - 69) / 12);
