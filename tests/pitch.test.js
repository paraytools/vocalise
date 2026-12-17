/* Tests de la détection de hauteur sur des voix synthétiques. Lancer : npm test (Node 18+). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yin, PitchTracker, hzToMidi, midiToHz } from '../js/audio/pitch.js';

const SR = 48000;
const N = 2048;
const STEP = 0.02; // une mesure toutes les 20 ms, comme dans l'app

/** Voix synthétique : harmoniques, vibrato, bruit. amps[0] = fondamental. */
function voice({ amps, vibCents = 30, noise = 0.003 }) {
  let phase = 0;
  let t = 0;
  return (midiAt, n = N) => {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const m = midiAt(t);
      if (m == null) { out[i] = (Math.random() * 2 - 1) * noise; t += 1 / SR; continue; }
      const f = midiToHz(m + (vibCents / 100) * Math.sin(2 * Math.PI * 5.5 * t));
      phase += (2 * Math.PI * f) / SR;
      let s = 0;
      for (let k = 0; k < amps.length; k++) s += amps[k] * Math.sin((k + 1) * phase);
      out[i] = 0.1 * s + (Math.random() * 2 - 1) * noise;
      t += 1 / SR;
    }
    return out;
  };
}

/** Fait « chanter » une mélodie et renvoie la hauteur suivie toutes les 20 ms. */
function sing(gen, melody, { extra } = {}) {
  const tr = new PitchTracker();
  const buf = new Float32Array(N);
  const res = [];
  const hop = Math.round(STEP * SR);
  const dur = melody[melody.length - 1][1];
  for (let t = 0; t < dur; t += STEP) {
    const note = (tt) => { const x = melody.find(([a, b]) => tt >= a && tt < b); return x ? x[2] : null; };
    const chunk = gen(note, hop);
    if (extra) { const e = extra(t, hop); for (let i = 0; i < hop; i++) chunk[i] += e[i]; }
    buf.copyWithin(0, hop);
    buf.set(chunk, N - hop);
    const r = yin(buf, SR, { minRms: 0.004, prefHz: tr.prefHz(t) });
    res.push({ t, target: note(t - 0.03), m: tr.push(t, r) });
  }
  return res;
}

const NORMAL = [1, 0.7, 0.5, 0.35, 0.2, 0.12];
const PHONE = [0.12, 1, 0.8, 0.5, 0.3, 0.15]; // fondamental très atténué (petit micro)

/** Mesures prises au milieu des notes, après le temps d'installation. */
function settled(res, melody) {
  return res.filter(({ t, m }) => m != null && melody.some(([a, b]) => t > a + 0.12 && t < b - 0.03));
}

test('notes tenues : juste à 25 cents près, du grave à l’aigu', () => {
  for (let m = 43; m <= 84; m += 3) {
    const melody = [[0, 0.6, m]];
    const ok = settled(sing(voice({ amps: NORMAL, vibCents: 0 }), melody), melody);
    assert.ok(ok.length > 10, `pas de mesure pour ${m}`);
    const err = Math.max(...ok.map((x) => Math.abs(x.m - m)));
    assert.ok(err < 0.25, `note ${m} : écart ${err.toFixed(2)} demi-ton`);
  }
});

test('micro de téléphone : pas de saut d’octave en montant une gamme', () => {
  const melody = [];
  for (let i = 0; i < 15; i++) melody.push([i * 0.4, i * 0.4 + 0.4, 57 + i]);
  const res = settled(sing(voice({ amps: PHONE, vibCents: 40 }), melody), melody);
  const octaveErrors = res.filter((x) => Math.abs(x.m - x.target) > 6);
  assert.ok(octaveErrors.length <= res.length * 0.03, `${octaveErrors.length} sauts d’octave sur ${res.length} mesures`);
});

test('chanson rapide (notes de 0,3 s, grands intervalles) : pas de saut d’octave', () => {
  const seq = [66, 68, 70, 66, 70, 71, 73, 73, 75, 73, 71, 70, 66, 61, 66, 61, 66, 73, 78, 73];
  const melody = seq.map((m, i) => [i * 0.3, i * 0.3 + 0.28, m]);
  for (const amps of [NORMAL, PHONE]) {
    const res = settled(sing(voice({ amps, vibCents: 35 }), melody), melody);
    const bad = res.filter((x) => Math.abs(x.m - x.target) > 6);
    assert.ok(bad.length <= res.length * 0.03, `${bad.length} sauts d’octave sur ${res.length}`);
  }
});

/** Piano qui joue la mélodie (fuite du haut-parleur vers le micro), un peu en avance sur la voix. */
function pianoLeak(melody, { shift = 0, amp = 0.6, lead = 0.08 } = {}) {
  const p = voice({ amps: [1, 0.3, 0.1], vibCents: 0, noise: 0 });
  const note = (tt) => { const x = melody.find(([a, b]) => tt + lead >= a && tt + lead < b); return x ? x[2] + shift : null; };
  return (t, n) => p(note, n).map((x) => x * amp);
}

test('chanson avec la mélodie jouée en même temps (même octave) : pas de saut d’octave', () => {
  const seq = [66, 68, 70, 66, 70, 71, 73, 73, 75, 73, 71, 70, 66, 61, 66, 61, 66, 73, 78, 73];
  const melody = seq.map((m, i) => [i * 0.3, i * 0.3 + 0.28, m]);
  for (const amp of [0.5, 1]) {
    const res = settled(sing(voice({ amps: NORMAL, vibCents: 35 }), melody, { extra: pianoLeak(melody, { amp }) }), melody);
    const bad = res.filter((x) => Math.abs(x.m - x.target) > 6);
    assert.ok(bad.length <= res.length * 0.03, `piano ${amp} : ${bad.length} sauts d’octave sur ${res.length}`);
  }
});

test('un vrai saut d’octave de la voix est suivi en moins de 0,35 s', () => {
  const melody = [[0, 1, 60], [1, 2, 72]];
  const res = sing(voice({ amps: NORMAL, vibCents: 20 }), melody);
  const after = res.filter((x) => x.t > 1.35 && x.t < 1.95 && x.m != null);
  assert.ok(after.length > 10);
  assert.ok(after.every((x) => Math.abs(x.m - 72) < 0.6), 'le saut d’octave réel n’est pas suivi');
});

test('une vraie descente de la voix (octave, septième) est suivie tout de suite', () => {
  for (const [a, b] of [[72, 60], [71, 60], [67, 55]]) {
    const melody = [[0, 1, a], [1, 2, b]];
    const res = sing(voice({ amps: NORMAL, vibCents: 20 }), melody);
    const after = res.filter((x) => x.t > 1.15 && x.t < 1.95 && x.m != null);
    assert.ok(after.length > 10);
    assert.ok(after.every((x) => Math.abs(x.m - b) < 0.6), `descente ${a} → ${b} mal suivie`);
  }
});

test('silence et bruit faible : aucune note inventée', () => {
  const gen = voice({ amps: NORMAL, noise: 0.002 });
  const res = sing(gen, [[0, 1, null]]);
  assert.equal(res.filter((x) => x.m != null).length, 0);
});

test('hzToMidi / midiToHz sont inverses', () => {
  for (const m of [40, 57.5, 69, 81.25]) assert.ok(Math.abs(hzToMidi(midiToHz(m)) - m) < 1e-9);
});
