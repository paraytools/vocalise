/* Chansons ajoutées par l'utilisateur : paroles → notes, vérification, export et import.
   Module pur (ni écran ni stockage), testé par tests/usersongs.test.js.

   Chanson enregistrée : { id, n: titre, bpm, meter, L } ; L est au format de songs.js, avec en plus
   UNSET à la place de la hauteur tant qu'elle n'est pas choisie. Elle reste sur l'appareil. */

export const UNSET = '?';
export const MAX_SONGS = 200;
const MAX_NOTES = 800;
const LOW = -24; // hauteurs acceptées, en demi-tons autour du do central
const HIGH = 36;

/* ---------- paroles ---------- */

/** « Al-lu-me la nuit ! » → ['Al~', 'lu~', 'me', 'la', 'nuit !'], un tableau par ligne non vide.
    « _ » prolonge la syllabe précédente sur une autre note. */
export function parseLyrics(text) {
  return String(text).replace(/~/g, '').split(/\r?\n/).map((line) => {
    const out = [];
    for (const word of line.split(/\s+/).filter(Boolean)) {
      const parts = word.split('-').filter(Boolean);
      if (!parts.length) continue;
      if (!/[\p{L}\p{N}_]/u.test(word)) { // ponctuation seule : elle va avec la syllabe d'avant
        if (out.length) out[out.length - 1] += ` ${word}`;
        continue;
      }
      parts.forEach((p, i) => out.push(i < parts.length - 1 ? `${p}~` : p));
    }
    return out;
  }).filter((l) => l.length);
}

/** Notes modifiables {o, d, syl, li, r} ; r : silence (en temps) après la note. */
export function toNotes(L) {
  const out = [];
  L.forEach((line, li) => line.forEach(([o, d, syl]) => {
    if (o != null) out.push({ o, d, syl, li, r: 0 });
    else if (out.length) out[out.length - 1].r += d;
  }));
  return out;
}

export function toL(notes) {
  const L = [];
  let li = null;
  for (const n of notes) {
    if (n.li !== li) { L.push([]); li = n.li; }
    const line = L[L.length - 1];
    line.push([n.o, n.d, n.syl]);
    if (n.r) line.push([null, n.r]);
  }
  return L;
}

export function lyricsOf(notes) {
  let s = '';
  notes.forEach((n, i) => {
    s += n.syl.replace(/~$/, '');
    const next = notes[i + 1];
    if (next) s += next.li !== n.li ? '\n' : n.syl.endsWith('~') ? '-' : ' ';
  });
  return s;
}

/** Nouvelles paroles sur les notes existantes : ce qui n'a pas changé avant et après l'endroit modifié garde ses notes. */
export function relyric(notes, text) {
  const syls = parseLyrics(text).flatMap((line, li) => line.map((syl) => ({ syl, li })));
  const min = Math.min(notes.length, syls.length);
  let a = 0;
  while (a < min && notes[a].syl === syls[a].syl) a++;
  let z = 0;
  while (z < min - a && notes[notes.length - 1 - z].syl === syls[syls.length - 1 - z].syl) z++;
  return syls.map((s, i) => {
    const fromEnd = syls.length - i;
    const old = fromEnd <= z ? notes[notes.length - fromEnd] : i < notes.length - z ? notes[i] : null;
    return { o: old ? old.o : UNSET, d: old ? old.d : 1, r: old ? old.r : 0, ...s };
  });
}

/* ---------- chanson ---------- */

/** Toutes les hauteurs sont-elles choisies ? */
export const isReady = (s) => {
  const ns = s.L.flat().filter(([o]) => o != null);
  return ns.length > 0 && ns.every(([o]) => o !== UNSET);
};

/** Ajoute ce que l'exercice et la liste attendent d'une chanson intégrée. */
export const asSong = (s) => ({ ...s, g: 'own', own: true, style: 'Ma chanson', lv: 'Perso', info: '', count: s.meter === 3 ? 3 : 4 });

export const newId = () => `own-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Titre libre : l'historique et les records sont rangés par titre. */
export function uniqueTitle(title, taken) {
  if (!taken.includes(title)) return title;
  let k = 2;
  while (taken.includes(`${title} (${k})`)) k++;
  return `${title} (${k})`;
}

const cleanText = (x, max) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');

/** Recopie seulement ce qui est attendu et valide ; null si la chanson est inutilisable. */
export function cleanSong(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.L)) return null;
  const n = cleanText(raw.n, 80);
  if (!n) return null;
  let count = 0;
  const L = [];
  for (const line of raw.L) {
    if (!Array.isArray(line)) return null;
    const out = [];
    for (const it of line) {
      if (!Array.isArray(it)) return null;
      const [o, d] = it;
      if (typeof d !== 'number' || !(d > 0 && d <= 16)) return null;
      if (o === null) { out.push([null, d]); continue; }
      const syl = cleanText(it[2], 40);
      if (!syl || (o !== UNSET && !(Number.isInteger(o) && o >= LOW && o <= HIGH))) return null;
      if (++count > MAX_NOTES) return null;
      out.push([o, d, syl]);
    }
    if (out.length) L.push(out);
  }
  if (!count) return null;
  const bpm = Number.isFinite(raw.bpm) ? Math.round(Math.max(40, Math.min(220, raw.bpm))) : 90;
  return { n, bpm, meter: [2, 3, 4].includes(raw.meter) ? raw.meter : 4, L };
}

/* ---------- export et import ---------- */

export const exportText = (songs) => JSON.stringify({
  app: 'vocalise', type: 'chansons', version: 1, songs: songs.map(({ n, bpm, meter, L }) => ({ n, bpm, meter, L })),
}, null, 1);

const body = (s) => JSON.stringify([s.bpm, s.meter, s.L]);
const base = (n) => n.replace(/ \(\d+\)$/, '');

/**
 * Lit un fichier exporté. N'écrase jamais rien : une chanson identique est ignorée, un titre déjà pris est numéroté.
 * @returns {{added: object[], same: number, bad: number, full: number}}
 * @throws {Error} si ce n'est pas un fichier de chansons (message affichable)
 */
export function readImport(text, mine, builtinTitles = []) {
  let data;
  try { data = JSON.parse(String(text).replace(/^\uFEFF/, '')); } catch (e) { throw new Error('Ce fichier n’est pas lisible : choisis un fichier exporté depuis Vocalise.'); }
  if (!data || data.app !== 'vocalise' || !Array.isArray(data.songs)) throw new Error('Ce fichier ne contient pas de chansons Vocalise.');
  const res = { added: [], same: 0, bad: 0, full: 0 };
  const all = [...mine];
  for (const raw of data.songs) {
    const s = cleanSong(raw);
    if (!s) { res.bad++; continue; }
    if (all.some((x) => base(x.n) === base(s.n) && body(x) === body(s))) { res.same++; continue; }
    if (all.length >= MAX_SONGS) { res.full++; continue; }
    const song = { id: newId(), ...s, n: uniqueTitle(s.n, [...builtinTitles, ...all.map((x) => x.n)]) };
    all.push(song);
    res.added.push(song);
  }
  return res;
}
