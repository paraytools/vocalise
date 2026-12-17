/* Sons de l'app : notes (piano doux, flûte, son pur) et clics du décompte.
   Réglés pour rester agréables sur un haut-parleur de téléphone : attaque douce,
   peu d'harmoniques aigus, volume modéré, pas de son « électronique » agressif. */
import { ac, audio, at, silenceBus } from './engine.js';
import { gate, micOpen, resetGate } from './mic.js';
import { midiToHz } from '../notes.js';
import { st } from '../store.js';
import { now } from '../util.js';

/* wave : amplitude des harmoniques (le 1er est le fondamental). */
const TIMBRES = {
  piano: { wave: [1, 0.3, 0.1, 0.045, 0.02], attack: 0.012, bright: 3.2, decay: true },
  flute: { wave: [1, 0.12, 0.035], attack: 0.07, bright: 2.6, vibrato: true },
  pur: { wave: [1], attack: 0.035, bright: 0 },
};
export const TIMBRE_NAMES = { piano: 'Piano doux', flute: 'Flûte douce', pur: 'Son pur' };

let waves = {};
let wavesCtx = null;
function wave(c, k) {
  if (wavesCtx !== c) { waves = {}; wavesCtx = c; }
  if (!waves[k]) {
    const a = [0, ...TIMBRES[k].wave];
    waves[k] = c.createPeriodicWave(new Float32Array(a.length), Float32Array.from(a));
  }
  return waves[k];
}

/**
 * Joue une note MIDI m de start (heure audio) pendant dur secondes.
 * o.vol : volume (0,28 par défaut), o.to : note d'arrivée pour un glissé, o.timbre : forcer un son.
 */
export function tone(m, start, dur, o = {}) {
  const c = ac();
  const k = TIMBRES[o.timbre] ? o.timbre : TIMBRES[st().timbre] ? st().timbre : 'piano';
  const T = TIMBRES[k];
  const f = midiToHz(m);
  const vol = o.vol ?? 0.28;
  const end = start + dur;

  const osc = c.createOscillator();
  osc.setPeriodicWave(wave(c, k));
  osc.frequency.setValueAtTime(f, start);
  if (o.to != null) osc.frequency.exponentialRampToValueAtTime(midiToHz(o.to), end);

  const g = c.createGain();
  const nodes = [osc];
  let out = osc;
  if (T.bright) {
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(Math.min(3000, f * T.bright), start);
    if (T.decay) lp.frequency.exponentialRampToValueAtTime(Math.max(350, f * 1.6), start + Math.min(dur, 0.9) + 0.01);
    osc.connect(lp);
    out = lp;
  }
  out.connect(g);
  g.connect(o.dest || audio.bus);

  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(vol, start + T.attack);
  if (T.decay) {
    const sus = vol * 0.38;
    g.gain.exponentialRampToValueAtTime(sus, start + Math.max(T.attack + 0.02, Math.min(0.55, dur * 0.75)));
    g.gain.setValueAtTime(sus, end);
  } else {
    g.gain.linearRampToValueAtTime(vol * 0.85, Math.max(start + T.attack + 0.01, end));
  }
  g.gain.exponentialRampToValueAtTime(0.0001, end + 0.3);

  if (T.vibrato && dur > 0.5) {
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 4.8;
    lg.gain.setValueAtTime(0, start);
    lg.gain.linearRampToValueAtTime(f * 0.0025, start + 0.5);
    lfo.connect(lg);
    lg.connect(osc.frequency);
    nodes.push(lfo);
  }
  nodes.forEach((n) => { n.start(start); n.stop(end + 0.35); });
}

/** Clic du décompte : petit « toc » boisé, plus marqué sur le premier temps. */
export function click(start, accent = false) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  const f = accent ? 1050 : 820;
  o.frequency.setValueAtTime(f, start);
  o.frequency.exponentialRampToValueAtTime(f * 0.7, start + 0.035);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(accent ? 0.14 : 0.09, start + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
  o.connect(g);
  g.connect(audio.bus);
  o.start(start);
  o.stop(start + 0.08);
}

/** Joue une suite de notes [{m, d}] puis ignore le micro le temps qu'elles sonnent. Renvoie l'heure de fin (horloge de l'app). */
export function playNotes(list, o = {}) {
  let t = now() + (st().release && micOpen() && !st().phones ? 0.45 : 0.12);
  for (const n of list) {
    tone(n.m, at(t), n.d, { vol: o.vol });
    t += n.d + (o.gap ?? 0.12);
  }
  gate(t);
  return t;
}

/** Arrête tous les sons en cours. */
export function stopAll() {
  resetGate();
  silenceBus();
}
