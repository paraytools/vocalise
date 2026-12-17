/* Tests du suivi d'octave (voix grave qui chante à l'octave). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foldTo, octaveOf, OctaveTracker } from '../js/audio/octave.js';

test('foldTo ramène la note dans l’octave de la référence sans changer la note', () => {
  assert.equal(foldTo(48, 60), 60);
  assert.equal(foldTo(72.3, 60), 60.3);
  assert.equal(foldTo(61, 60), 61);
  assert.equal(foldTo(53, 60), 65); // une quinte plus bas = une quarte plus haut dans l'octave
  assert.equal(octaveOf(47.8, 60), -1);
});

test('OctaveTracker bascule pour une voix qui chante une octave plus bas, pas pour une note ratée', () => {
  const o = new OctaveTracker();
  for (let i = 0; i < 5; i++) o.push(48, 60); // quelques mesures isolées
  assert.equal(o.k, 0);
  for (let i = 0; i < 30; i++) o.push(48 + (i % 3) * 0.2, 60);
  assert.equal(o.k, -1);
  assert.equal(o.shift(50), 62);
  for (let i = 0; i < 10; i++) o.push(62, 62); // une note juste « en haut » ne refait pas basculer
  assert.equal(o.k, -1);
});
