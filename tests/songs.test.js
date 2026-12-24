/* Contrôle des chansons : une faute de frappe dans une durée décale toute la suite. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, SONG_GROUPS, notesOf } from '../js/data/songs.js';

test('identifiants et titres uniques, groupes connus', () => {
  assert.equal(new Set(SONGS.map((s) => s.id)).size, SONGS.length);
  assert.equal(new Set(SONGS.map((s) => s.n)).size, SONGS.length);
  const groups = SONG_GROUPS.map(([g]) => g);
  for (const s of SONGS) {
    assert.ok(groups.includes(s.g), s.n);
    assert.ok(s.style && s.lv && s.info && s.bpm >= 60 && s.bpm <= 180, s.n);
  }
});

test('chaque note est complète et chantable', () => {
  for (const s of SONGS) {
    for (const [o, d, syl] of s.L.flat()) {
      assert.ok(d > 0, s.n);
      if (o != null) assert.ok(Number.isInteger(o) && syl, `${s.n} : ${o} ${syl}`);
    }
    const os = notesOf(s).map((n) => n.o);
    assert.ok(Math.max(...os) - Math.min(...os) <= 16, `${s.n} : ambitus trop grand`);
    assert.ok(!s.L.at(-1).at(-1)[2].endsWith('~'), s.n);
  }
});

test('décompte + chanson = mesures entières : la dernière note tombe sur un temps fort (ou l’anticipe d’un demi-temps)', () => {
  for (const s of SONGS) {
    const b = (s.count || 4) + notesOf(s).at(-1).b0;
    const m = s.meter || 4;
    assert.ok(b % m === 0 || (m === 4 && Math.ceil(b) % 2 === 0 && b % 0.5 === 0), `${s.n} : dernière note au temps ${b}`);
  }
});
