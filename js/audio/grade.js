/* Notation d'une mélodie chantée (échauffements, chansons). Module pur, testé par tests/grade.test.js.

   Une voix n'est pas une machine. On juge ce qu'une oreille entend, pas chaque image de la courbe :
   - retard général : latence du micro (souvent 0,1 à 0,3 s sur Android) et temps de réaction, estimé à chaque
     essai (0 à 0,6 s) ;
   - calage de chaque note : elle peut en plus arriver un peu en avance ou en retard (SLACK) ;
   - attaque et fin de note ignorées : on y glisse naturellement d'une note à l'autre ;
   - vibrato : seul compte le centre de la note (moyenne sur un cycle), pas l'oscillation autour ;
   - diapason : un léger décalage constant de toute la mélodie (la voix « flotte ») est en partie pardonné ;
   - notes brèves : hauteur moins nette, à chanter comme à entendre, donc tolérance un peu plus large ;
   - une note presque juste rapporte une partie des points.
   Un demi-ton d'écart reste faux dans tous les cas.
   Chanter toute la mélodie à une autre octave (voix grave qui reprend une voix aiguë) compte juste :
   l'octave est estimée en même temps que le retard. */
import { clamp, median } from '../util.js';

/** Avance ou retard accepté sur une note, en plus du retard général (s) ; réduit sur les notes courtes. */
export const SLACK = 0.16;
const slackOf = (dur) => Math.min(SLACK, dur * 0.35);

/** Tolérance (cents) pour une note de durée dur (s) : jusqu'à +30 % sur les notes très brèves. */
export const noteTol = (tol, dur) => Math.max(tol, Math.min(65, tol * (1 + 0.3 * clamp((0.4 - dur) / 0.25, 0, 1))));

/** Points d'une note, de 1 (dans la tolérance) à 0 (presque un demi-ton d'écart ou plus). */
export function credit(dev, tol) {
  const zero = Math.min(90, Math.max(tol + 30, tol * 2));
  const a = Math.abs(dev);
  return a <= tol ? 1 : clamp((zero - a) / (zero - tol), 0, 1);
}

/** Part du décalage constant g (cents) que l'on pardonne : 25 au plus, rien si la mélodie est franchement à côté. */
export const forgiven = (g) => Math.sign(g) * Math.min(Math.abs(g), 25, Math.max(0, 70 - Math.abs(g)));

/**
 * Écart (cents) affiché en direct : au voisinage d'un changement de note, on compare à la plus proche
 * des deux notes, pour ne pas colorer en rouge une note prise un peu tôt ou un peu tard.
 */
export function liveDev(segs, t, m, expAt) {
  let best = null;
  for (const s of segs) {
    const k = slackOf(s.t1 - s.t0);
    if (t < s.t0 - k || t >= s.t1 + k) continue;
    const d = (m - expAt(s, clamp(t, s.t0, s.t1))) * 100;
    if (best == null || Math.abs(d) < Math.abs(best)) best = d;
  }
  return best;
}

/** Durée d'un cycle de vibrato (s), autour de 5,5 Hz. */
const CYCLE = 0.18;

/** Hauteur entendue pour un petit paquet de mesures : moyenne, sans les valeurs aberrantes (sauts de détection). */
function middle(ms) {
  const c = median(ms);
  let sum = 0;
  let k = 0;
  for (const m of ms) if (Math.abs(m - c) <= 1.5) { sum += m; k++; }
  return sum / k;
}

/** Courbe sans vibrato : chaque point devient la moyenne du cycle qui l'entoure. */
function smooth(trace) {
  let a = 0;
  let b = 0;
  return trace.map((p) => {
    while (trace[a].t < p.t - CYCLE / 2) a++;
    while (b < trace.length && trace[b].t <= p.t + CYCLE / 2) b++;
    if (p.m == null) return p;
    const near = [];
    for (let i = a; i < b; i++) if (trace[i].m != null && Math.abs(trace[i].m - p.m) <= 1.5) near.push(trace[i].m);
    return { t: p.t, m: middle(near) };
  });
}

/** Centre de la note en direct : moyenne sur le dernier cycle de vibrato. */
export class PitchCenter {
  constructor(win = CYCLE) { this.win = win; this.q = []; }

  reset() { this.q = []; }

  push(t, m) {
    if (m == null) return null;
    const last = this.q[this.q.length - 1];
    if (last && t - last.t > 0.15) this.q = []; // reprise après un silence
    this.q.push({ t, m });
    while (t - this.q[0].t > this.win) this.q.shift();
    return middle(this.q.map((p) => p.m));
  }
}

/** Lecture d'une note : {dev, cov, near}. On essaie de petites avances et de petits retards, et on garde le passage
    où la voix est la plus stable. Le choix ne regarde jamais si elle est juste : sinon, en cherchant assez,
    on trouverait toujours un instant (attaque glissée, crête du vibrato) où une fausse note tombe juste. */
function readNote(s, pts, base, oct, tol, expAt) {
  const dur = s.t1 - s.t0;
  const from = s.t0 + Math.min(0.2, dur * 0.35);
  const to = s.t1 - Math.min(0.08, dur * 0.12);
  const steps = Math.round(slackOf(dur) / 0.02);
  let best = null;
  for (let i = -steps; i <= steps; i++) {
    const L = base + i * 0.02;
    let frames = 0;
    const devs = [];
    for (const p of pts) {
      if (p.t < from + L || p.t >= to + L) continue;
      frames++;
      if (p.m != null) devs.push((p.m - 12 * oct - expAt(s, p.t - L)) * 100);
    }
    if (!devs.length) continue;
    const dev = median(devs);
    const cov = devs.length / frames;
    // Part du son qui reste autour de la note : une voix qui balaie sans s'y poser ne compte pas.
    const near = devs.filter((d) => Math.abs(d) <= tol + 70).length / devs.length;
    const spread = devs.reduce((a, d) => a + Math.min(Math.abs(d - dev), 300), 0) / devs.length;
    // Glissé : décaler le temps ou la hauteur revient au même, seul l'écart les départage.
    const cost = spread + (s.m2 == null ? 0 : Math.abs(dev)) + (1 - cov) * 100 + Math.abs(i) * 2;
    if (!best || cost < best.cost) best = { dev, cov, near, cost };
  }
  return best;
}

/**
 * @param {{t0:number,t1:number}[]} segs  notes attendues ; reçoivent .st = 'ok' | 'mid' | 'bad'
 * @param {{t:number,m:number|null}[]} trace  hauteurs mesurées (MIDI) au fil du temps
 * @param {number} tol  tolérance en cents
 * @param {(seg:object, t:number) => number} expAt  hauteur attendue dans seg au temps t
 * @param {number} lag0  retard supposé si l'essai ne permet pas de l'estimer
 * @returns {{lag:number, fit:number, n:number, ok:number, score:number, oct:number}}
 *   ok : notes justes ; score : /100, notes presque justes comprises ; oct : octave de la voix (−1 = une octave plus bas)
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
  let best = Infinity;
  for (const O of [0, -1, 1, -2]) {
    for (let L = 0; L <= 0.6001; L += 0.02) {
      let sum = 0;
      let k = 0;
      for (const p of voiced) {
        const tt = p.t - L;
        if (tt < T0 || tt >= T1) continue;
        const s = segAt(tt);
        // Son pendant un silence écrit : léger indice que le retard essayé n'est pas le bon.
        sum += s ? Math.min(Math.abs((p.m - 12 * O - expAt(s, tt)) * 100), 300) : 40;
        k++;
      }
      if (k >= 10) {
        const c = sum / k + L * 15 + Math.abs(O) * 5; // à égalité : plus petit retard, même octave
        if (c < best) { best = c; lag = L; oct = O; fit = sum / k; n = k; }
      }
    }
  }

  const flat = smooth(trace);
  const notes = segs.map((s) => {
    const pts = flat.filter((p) => p.t >= s.t0 + lag - SLACK && p.t < s.t1 + lag + SLACK);
    return readNote(s, pts, lag, oct, tol, expAt);
  });
  const heard = (r) => r && r.cov >= 0.3 && r.near >= 0.5;
  const devs = notes.filter(heard).map((r) => r.dev);
  const shift = devs.length >= 4 ? forgiven(median(devs)) : 0;

  let ok = 0;
  let pts = 0;
  segs.forEach((s, i) => {
    const c = heard(notes[i]) ? credit(notes[i].dev - shift, noteTol(tol, s.t1 - s.t0)) : 0;
    s.st = c === 1 ? 'ok' : c > 0.15 ? 'mid' : 'bad';
    if (c === 1) ok++;
    pts += c;
  });
  return { lag, fit, n, ok, score: Math.round((pts / segs.length) * 100), oct };
}

/** Le retard estimé est-il assez fiable pour être retenu pour la suite ? */
export const lagIsReliable = (r) => r.n >= 30 && r.fit < 90;
