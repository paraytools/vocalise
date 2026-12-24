/* Chansons ajoutées par l'utilisateur : paroles, export, import. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNSET, parseLyrics, toNotes, toL, lyricsOf, relyric, isReady, cleanSong, uniqueTitle, exportText, readImport } from '../js/data/usersongs.js';
import { SONGS } from '../js/data/songs.js';

const SONG = { id: 'own-1', n: 'Essai', bpm: 100, meter: 4, L: [[[0, 1, 'Bon~'], [4, 1.5, 'jour'], [null, 1]], [[-5, 2, 'toi']]] };

test('paroles : syllabes, vers et ponctuation isolée', () => {
  assert.deepEqual(parseLyrics('Al-lu-me la nuit !\n\nOh _ oh'), [['Al~', 'lu~', 'me', 'la', 'nuit !'], ['Oh', '_', 'oh']]);
  assert.deepEqual(parseLyrics(' \n - '), []);
});

test('notes ↔ format enregistré : aller-retour sans perte', () => {
  assert.deepEqual(toL(toNotes(SONG.L)), SONG.L);
  assert.deepEqual(parseLyrics(lyricsOf(toNotes(SONG.L))), [['Bon~', 'jour'], ['toi']]);
});

test('corriger les paroles garde les notes déjà choisies avant et après', () => {
  const n = relyric(toNotes(SONG.L), 'Bon-jour à\ntoi');
  assert.deepEqual(n.map((x) => x.o), [0, 4, UNSET, -5]);
  assert.deepEqual(n.map((x) => x.li), [0, 0, 0, 1]);
  assert.deepEqual(relyric(toNotes(SONG.L), 'Bon-jour').map((x) => x.o), [0, 4]);
  assert.deepEqual(relyric(toNotes(SONG.L), 'Bon-soir\ntoi').map((x) => x.o), [0, 4, -5]);
});

test('une chanson n’est prête que si toutes ses notes sont choisies', () => {
  assert.ok(isReady(SONG));
  assert.ok(!isReady({ L: [[[UNSET, 1, 'la']]] }));
  assert.ok(!isReady({ L: [] }));
});

test('export puis import sur un autre appareil : chansons identiques', () => {
  const r = readImport(exportText([SONG]), []);
  assert.equal(r.added.length, 1);
  const { id, ...rest } = r.added[0];
  const { id: old, ...src } = SONG;
  assert.deepEqual(rest, src);
  assert.notEqual(id, old);
});

test('import : rien n’est écrasé, les doublons sont ignorés, un titre pris est numéroté', () => {
  assert.deepEqual(readImport(exportText([SONG]), [SONG]), { added: [], same: 1, bad: 0, full: 0 });
  const other = { ...SONG, bpm: 80 };
  const r = readImport(exportText([other]), [SONG]);
  assert.equal(r.added[0].n, 'Essai (2)');
  assert.equal(readImport(exportText([other]), [SONG, ...r.added]).same, 1);
  assert.equal(readImport(exportText([{ ...SONG, n: SONGS[0].n }]), [], SONGS.map((s) => s.n)).added[0].n, `${SONGS[0].n} (2)`);
  assert.equal(uniqueTitle('Libre', ['Essai']), 'Libre');
});

test('import : fichier étranger refusé, chanson abîmée écartée, champs inconnus retirés', () => {
  assert.throws(() => readImport('bonjour', []), /pas lisible/);
  assert.throws(() => readImport('{"a":1}', []), /ne contient pas/);
  assert.throws(() => readImport('null', []), /ne contient pas/);
  const bad = [null, { n: 'x' }, { ...SONG, L: [[['0', 1, 'a']]] }, { ...SONG, L: [[[0, -1, 'a']]] }, { ...SONG, L: [[[0, 1e9, 'a']]] }, { ...SONG, L: [[[0, 1]]] }, { ...SONG, L: [] }];
  const r = readImport(JSON.stringify({ app: 'vocalise', songs: [...bad, { ...SONG, evil: 1 }] }), []);
  assert.equal(r.bad, bad.length);
  assert.equal(r.added.length, 1);
  assert.ok(!('evil' in r.added[0]));
  assert.equal(cleanSong({ ...SONG, bpm: 9999, meter: 7 }).bpm, 220);
  assert.equal(cleanSong({ ...SONG, bpm: 9999, meter: 7 }).meter, 4);
});
