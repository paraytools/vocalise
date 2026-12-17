/* Tests de la notation des mélodies chantées. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade, lagIsReliable } from '../js/audio/grade.js';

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
