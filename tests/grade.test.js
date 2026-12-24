/* Tests de la notation des mélodies chantées. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade, lagIsReliable, liveDev, noteTol, PitchCenter } from '../js/audio/grade.js';

const STEP = 1 / 60;

/** Mélodie de n notes de durée d, à partir de t0. */
const melody = (notes, d, t0 = 0) => notes.map((m, i) => ({ t0: t0 + i * d, t1: t0 + (i + 1) * d, m }));

/** Trace d'une voix qui chante segs avec un retard, un glissement entre notes et un écart fixe. */
function sing(segs, { lag = 0.25, offset = 0, glide = 0.08, silent = false } = {}) {
  const out = [];
  const end = segs[segs.length - 1].t1 + 0.8;
  for (let t = segs[0].t0 - 0.2; t < end; t += STEP) {
    const tt = t - lag;
    const i = segs.findIndex((s) => tt >= s.t0 && tt < s.t1);
    if (silent || i < 0) { out.push({ t, m: null }); continue; }
    const s = segs[i];
    const prev = i > 0 ? segs[i - 1].m : s.m;
    const k = Math.min(1, (tt - s.t0) / glide);
    out.push({ t, m: prev + (s.m - prev) * k + offset + 0.2 * Math.sin(2 * Math.PI * 5.5 * t) });
  }
  return out;
}

const exp = (s) => s.m;

test('voix juste avec 0,25 s de retard : toutes les notes justes, retard retrouvé', () => {
  const segs = melody([66, 68, 70, 66, 70, 71, 73, 73, 75, 73, 71, 70, 66, 61, 66], 0.3);
  const r = grade(segs, sing(segs, { lag: 0.25 }), 35, exp);
  assert.equal(r.ok, segs.length);
  assert.ok(Math.abs(r.lag - 0.25) <= 0.06, `retard estimé ${r.lag}`);
  assert.ok(lagIsReliable(r));
});

test('voix fausse d’un demi-ton : aucune note juste', () => {
  const segs = melody([60, 62, 64, 65, 67, 65, 64, 62, 60], 0.5);
  const r = grade(segs, sing(segs, { offset: 1 }), 35, exp);
  assert.equal(r.ok, 0);
});

test('silence : tout est faux et le retard n’est pas retenu', () => {
  const segs = melody([60, 62, 64], 0.5);
  const r = grade(segs, sing(segs, { silent: true }), 35, exp);
  assert.equal(r.ok, 0);
  assert.ok(!lagIsReliable(r));
});

test('glissé (sirène) : la note attendue suit la pente', () => {
  const segs = [{ t0: 0, t1: 3, m: 60, m2: 69 }, { t0: 3, t1: 6, m: 69, m2: 60 }];
  const at = (s, t) => s.m + (s.m2 - s.m) * Math.min(1, Math.max(0, (t - s.t0) / (s.t1 - s.t0)));
  const trace = [];
  for (let t = 0; t < 6.6; t += STEP) {
    const tt = t - 0.2;
    const s = segs.find((x) => tt >= x.t0 && tt < x.t1);
    trace.push({ t, m: s ? at(s, tt) : null });
  }
  const r = grade(segs, trace, 50, at);
  assert.equal(r.ok, 2);
});

test('voix grave qui chante toute la mélodie une octave plus bas : notes justes, octave −1', () => {
  const segs = melody([66, 68, 70, 66, 70, 71, 73, 73, 75, 73, 71, 70, 66, 61, 66], 0.3);
  const r = grade(segs, sing(segs, { offset: -12 }), 35, exp, 0.15);
  assert.equal(r.ok, segs.length);
  assert.equal(r.oct, -1);
});

test('une octave plus bas ET un demi-ton faux : toujours faux', () => {
  const segs = melody([66, 68, 70, 66, 70, 71, 73, 73, 75, 73, 71, 70, 66, 61, 66], 0.3);
  const r = grade(segs, sing(segs, { offset: -11 }), 35, exp, 0.15);
  assert.ok(r.ok <= 2, `${r.ok} notes comptées justes`);
});

/* ---------- une voix humaine n'est pas une machine ---------- */

/** Voix réaliste : chaque note a son avance ou son retard, son écart, une attaque glissée par en dessous et du vibrato. */
function human(segs, { lag = 0.25, jitter = 0.08, spread = 0.2, vib = 0.6, scoop = 1.2, offset = 0, seed = 1 } = {}) {
  let x = seed;
  const rnd = () => { x = (x * 16807) % 2147483647; return (x / 2147483647) * 2 - 1; };
  const starts = segs.map((s) => s.t0 + lag + rnd() * jitter);
  const errs = segs.map(() => rnd() * spread);
  const out = [];
  for (let t = segs[0].t0 - 0.2; t < segs[segs.length - 1].t1 + 1; t += STEP) {
    let i = -1;
    while (i + 1 < segs.length && t >= starts[i + 1]) i++;
    if (i < 0 || t > segs[segs.length - 1].t1 + lag) { out.push({ t, m: null }); continue; }
    const attack = -scoop * Math.max(0, 1 - (t - starts[i]) / 0.12);
    out.push({ t, m: segs[i].m + offset + errs[i] + attack + vib * Math.sin(2 * Math.PI * 5.5 * t) });
  }
  return out;
}
const TUNE = [60, 62, 64, 60, 64, 65, 67, 67, 69, 67, 65, 64, 60, 55, 60];

test('voix humaine (décalages, vibrato, attaques glissées) : comptée juste', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const segs = melody(TUNE, 0.5);
    const r = grade(segs, human(segs, { seed }), 50, exp);
    assert.ok(r.score >= 90, `essai ${seed} : ${r.score}/100`);
  }
});

test('voix humaine mais fausse d’un demi-ton (dans un sens ou dans l’autre) : reste fausse', () => {
  for (let seed = 1; seed <= 20; seed++) {
    for (const offset of [-1, 1]) {
      const segs = melody(TUNE, 0.5);
      const r = grade(segs, human(segs, { seed, offset }), 60, exp);
      assert.ok(r.score <= 20, `essai ${seed}, écart ${offset} : ${r.score}/100`);
    }
  }
});

test('une seule note tenue pendant toute la mélodie : pas de bon score', () => {
  const segs = melody(TUNE, 0.5);
  const trace = human(segs).map((p) => ({ t: p.t, m: p.m == null ? null : 64 }));
  const r = grade(segs, trace, 60, exp);
  assert.ok(r.score <= 40, `${r.score}/100`);
});

test('note presque juste : une partie des points', () => {
  const segs = melody([60, 64, 67], 1);
  const r = grade(segs, sing(segs, { offset: 0.7 }), 50, exp);
  assert.equal(r.ok, 0);
  assert.ok(r.score > 30 && r.score < 90, `${r.score}/100`);
});

test('silences écrits : le retard est retrouvé et rien n’est attendu pendant la pause', () => {
  const segs = [...melody([60, 62, 64], 0.5), ...melody([67, 65, 60], 0.5, 2.5)];
  const r = grade(segs, sing(segs, { lag: 0.25 }), 50, exp);
  assert.equal(r.ok, 6);
  assert.ok(Math.abs(r.lag - 0.25) <= 0.08, `retard estimé ${r.lag}`);
});

test('centre de la note : le vibrato est lissé', () => {
  const c = new PitchCenter();
  for (let t = 0; t < 2; t += 0.02) {
    const m = c.push(t, 60 + 0.8 * Math.sin(2 * Math.PI * 5.5 * t));
    if (t > 0.3) assert.ok(Math.abs(m - 60) < 0.35, `centre à ${m}`);
  }
});

test('couleur en direct : la note suivante prise un peu tôt n’est pas une erreur', () => {
  const segs = melody([60, 64], 1);
  assert.equal(liveDev(segs, 0.9, 64, exp), 0);
  assert.equal(liveDev(segs, 0.5, 64, exp), 400);
  assert.equal(liveDev(segs, 5, 64, exp), null);
});

test('notes brèves : tolérance un peu élargie, jamais resserrée', () => {
  assert.equal(noteTol(50, 1), 50);
  assert.ok(noteTol(35, 0.2) > 35);
  assert.ok(noteTol(60, 0.1) <= 65);
  assert.equal(noteTol(70, 0.1), 70);
});
