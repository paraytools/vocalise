/* Notation d'une mélodie chantée (échauffements, chansons). Module pur, testé par tests/grade.test.js.

   Entre la note attendue et la note détectée il y a un retard : latence du micro (souvent 0,1 à 0,3 s
   sur Android) et temps de réaction. On l'estime à chaque essai (0 à 0,6 s), puis on juge chaque note
   sur sa partie tenue (médiane des écarts), sans compter l'attaque ni le glissement depuis la note précédente.
   Chanter toute la mélodie à une autre octave (voix grave qui reprend une voix aiguë) compte juste :
   l'octave est estimée en même temps que le retard. */
import { median } from '../util.js';

/**
 * @param {{t0:number,t1:number}[]} segs  notes attendues ; reçoivent .st = 'ok' | 'mid' | 'bad'
 * @param {{t:number,m:number|null}[]} trace  hauteurs mesurées (MIDI) au fil du temps
 * @param {number} tol  tolérance en cents
 * @param {(seg:object, t:number) => number} expAt  hauteur attendue dans seg au temps t
 * @param {number} lag0  retard supposé si l'essai ne permet pas de l'estimer
 * @returns {{lag:number, fit:number, n:number, ok:number, oct:number}}  oct : octave de la voix (−1 = une octave plus bas)
 */
export function grade(segs, trace, tol, expAt, lag0 = 0.15) {
  const T0 = segs[0].t0;
  const T1 = segs[segs.length - 1].t1;
  const voiced = trace.filter((p) => p.m != null);
  const segAt = (t) => segs.find((s) => t >= s.t0 && t < s.t1) || null;

  let lag = lag0;
  let oct = 0;
  let fit = Infinity;
  let n = 0;
  for (const O of [0, -1, 1, -2]) {
    for (let L = 0; L <= 0.6001; L += 0.02) {
      let sum = 0;
      let k = 0;
      for (const p of voiced) {
        const tt = p.t - L;
        if (tt < T0 || tt >= T1) continue;
        const s = segAt(tt);
        if (!s) continue;
        sum += Math.min(Math.abs((p.m - 12 * O - expAt(s, tt)) * 100), 300);
        k++;
      }
      if (k >= 10) {
        const c = sum / k + L * 15 + Math.abs(O) * 5; // à égalité : plus petit retard, même octave
        if (c < fit) { fit = c; lag = L; oct = O; n = k; }
      }
    }
  }

  let ok = 0;
  for (const s of segs) {
    const dur = s.t1 - s.t0;
    const a = s.t0 + lag + Math.min(0.12, dur * 0.25);
    const b = s.t1 + lag;
    let frames = 0;
    const devs = [];
    for (const p of trace) {
      if (p.t < a || p.t >= b) continue;
      frames++;
      if (p.m != null) devs.push(Math.abs((p.m - 12 * oct - expAt(s, p.t - lag)) * 100));
    }
    const cov = frames ? devs.length / frames : 0;
    const md = devs.length ? median(devs) : 999;
    s.st = cov < 0.3 ? 'bad' : md <= tol ? 'ok' : md <= tol * 2.2 ? 'mid' : 'bad';
    if (s.st === 'ok') ok++;
  }
  return { lag, fit, n, ok, oct };
}

/** Le retard estimé est-il assez fiable pour être retenu pour la suite ? */
export const lagIsReliable = (r) => r.n >= 30 && r.fit < 90;
