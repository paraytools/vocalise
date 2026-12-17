/* Détection de hauteur (algorithme YIN) et suivi dans le temps.
   Module pur, sans navigateur : testé par tests/pitch.test.js.

   Sauts d'octave : YIN se trompe parfois d'une octave, surtout avec un micro de téléphone
   (le fondamental de la voix est atténué) ou quand un autre son se mêle à la voix. Deux protections :
   1. yin() accepte une hauteur « attendue » (la note précédente) : si le résultat tombe pile une octave
      à côté et que l'autre octave est aussi plausible dans le signal, on garde l'octave attendue ;
   2. PitchTracker n'applique cette préférence que 0,2 s : si le saut persiste, c'est un vrai saut
      d'octave de la voix et on le suit. */
import { median } from '../util.js';

export const YIN_WINDOW = 1024;

/** Plus petit creux de la courbe d autour de c (±3), puis descente jusqu'au fond du creux. */
function dipNear(d, c, lo, hi) {
  let b = -1;
  let bv = Infinity;
  for (let t = Math.max(lo, c - 3); t <= Math.min(hi - 1, c + 3); t++) if (d[t] < bv) { bv = d[t]; b = t; }
  if (b < 0) return -1;
  while (b + 1 < hi && d[b + 1] < d[b]) b++;
  while (b - 1 >= lo && d[b - 1] < d[b]) b--;
  return b;
}

/**
 * @param {Float32Array} buf  échantillons (on analyse la fin du tampon : les plus récents)
 * @param {number} sr  fréquence d'échantillonnage
 * @param {{minHz?:number,maxHz?:number,threshold?:number,minRms?:number,prefHz?:number|null}} o
 * @returns {{hz:number, clarity:number, rms:number, corrected:boolean}|null}
 */
export function yin(buf, sr, o = {}) {
  const W = YIN_WINDOW;
  const tmin = Math.floor(sr / (o.maxHz ?? 1100));
  const tmax = Math.min(W - 1, Math.floor(sr / (o.minHz ?? 70)));
  const off = Math.max(0, buf.length - W - tmax - 2);
  if (buf.length < off + W + tmax + 1) return null;

  let r = 0;
  for (let i = off; i < buf.length; i++) r += buf[i] * buf[i];
  r = Math.sqrt(r / (buf.length - off));
  if (r < (o.minRms ?? 0)) return null;

  // Fonction de différence, puis différence normalisée cumulée (CMNDF).
  const d = new Float32Array(tmax + 2);
  for (let t = 1; t <= tmax + 1; t++) {
    let s = 0;
    for (let i = off; i < off + W; i++) { const x = buf[i] - buf[i + t]; s += x * x; }
    d[t] = s;
  }
  d[0] = 1;
  let run = 0;
  for (let t = 1; t <= tmax; t++) { run += d[t]; d[t] = run ? (d[t] * t) / run : 1; }

  // Premier creux sous le seuil : la plus petite période plausible (évite l'octave du dessous).
  const thr = o.threshold ?? 0.15;
  let tau = -1;
  for (let t = tmin; t < tmax; t++) {
    if (d[t] < thr) { while (t + 1 < tmax && d[t + 1] < d[t]) t++; tau = t; break; }
  }
  if (tau < 0) return null;

  let corrected = false;
  if (o.prefHz) {
    const tp = sr / o.prefHz;
    const ratio = tau / tp;
    if (ratio > 1.6) {
      /* Résultat bien plus grave que prévu (une octave ou plus) : souvent un « sous-harmonique »,
         par exemple quand deux sons se mélangent. Y a-t-il un creux net près de la note attendue (± 4 demi-tons) ?
         Une vraie chute de la voix n'en laisse pas : ses périodes sont toutes plus longues. */
      let a = -1;
      let av = Infinity;
      for (let t = Math.max(tmin, Math.round(tp / 1.26)); t <= Math.min(tmax - 1, Math.round(tp * 1.26)); t++) {
        if (d[t] < av) { av = d[t]; a = t; }
      }
      if (a > 0 && av < 0.4) { tau = a; corrected = true; }
    } else if (Math.abs(ratio - 0.5) < 0.08) {
      // Résultat une octave trop aigu : le fondamental attendu est-il présent ?
      const a = dipNear(d, tau * 2, tmin, tmax);
      if (a > 0 && d[a] < 0.3) { tau = a; corrected = true; }
    }
  }

  const a = d[tau - 1];
  const b = d[tau];
  const c = d[tau + 1];
  const den = a + c - 2 * b;
  const shift = den ? (a - c) / (2 * den) : 0;
  return { hz: sr / (tau + Math.max(-1, Math.min(1, shift))), clarity: 1 - b, rms: r, corrected };
}

export const hzToMidi = (hz, a4 = 440) => 69 + 12 * Math.log2(hz / a4);
export const midiToHz = (m, a4 = 440) => a4 * 2 ** ((m - 69) / 12);

/** Suit la voix dans le temps : lissage court (≈ 0,1 s) et garde-fou contre les sauts d'octave. */
export class PitchTracker {
  constructor() { this.reset(); }

  reset() {
    this.hist = [];
    this.last = null; // { t, m } dernière hauteur retenue
    this.corrSince = null; // depuis quand on corrige l'octave sans interruption
  }

  /** Hauteur attendue (Hz) à transmettre à yin(), ou null. */
  prefHz(t, a4 = 440) {
    if (!this.last || t - this.last.t > 0.25) return null;
    if (this.corrSince != null && t - this.corrSince > 0.2) return null; // le saut dure : on le laisse passer
    return midiToHz(this.last.m, a4);
  }

  /** @returns {number|null} hauteur lissée en MIDI (fractionnaire) */
  push(t, res, a4 = 440) {
    if (res && res.corrected) { if (this.corrSince == null) this.corrSince = t; } else if (res) this.corrSince = null;
    const m = res ? hzToMidi(res.hz, a4) : null;
    this.hist.push({ t, m });
    while (this.hist.length && this.hist[0].t < t - 0.1) this.hist.shift();
    if (m == null) return null;
    // Médiane des mesures récentes proches de la mesure actuelle : lisse sans retarder les changements de note.
    const out = median(this.hist.filter((x) => x.m != null && Math.abs(x.m - m) < 1.5).map((x) => x.m));
    this.last = { t, m: out };
    return out;
  }
}
