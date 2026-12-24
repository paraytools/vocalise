/* Listes des onglets Justesse, Échauffer et Chansons. */
import { $, esc } from '../util.js';
import { st, store, save } from '../store.js';
import { LEVELS } from '../data/music.js';
import { MODES, WARMUPS } from '../data/exercises.js';
import { SONGS, SONG_GROUPS, notesOf } from '../data/songs.js';
import { asSong, isReady } from '../data/usersongs.js';
import { noteName } from '../notes.js';
import { ICONS } from '../ui/icons.js';

const item = (attr, icon, title, sub, badge = '') =>
  `<button class="mode" ${attr}><span class="ic"><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span>
   <span><b>${esc(title)}${badge}</b><span>${esc(sub)}</span></span><span class="go" aria-hidden="true">›</span></button>`;

export function renderPractice() {
  $('#lvSeg').innerHTML = Object.entries(LEVELS)
    .map(([k, v]) => `<button data-lv="${k}" aria-pressed="${st().level === k}">${v.n}</button>`).join('');
  const L = LEVELS[st().level];
  $('#pZone').innerHTML = `Tolérance ± ${L.tol} cents autour du centre de la note (le vibrato est accepté) · notes entre ${esc(noteName(st().lo + 1))} et ${esc(noteName(st().hi - 2))}.`
    + (st().measured ? '' : ' <button class="link" data-go="tess">Mesure ta tessiture</button> pour des notes à ta hauteur.');
  $('#pModes').innerHTML = MODES.map((m) => item(`data-m="${m.id}"`, ICONS[m.id], m.n, m.d)).join('');
}

export function bindPractice(onLevel) {
  $('#lvSeg').onclick = (e) => {
    const b = e.target.closest('[data-lv]');
    if (!b) return;
    st().level = b.dataset.lv;
    save();
    onLevel();
  };
}

const warmDuration = (w) => (w.type ? w.dur : `≈ ${Math.max(1, Math.round((6 * (w.P.reduce((a, p) => a + p[1], 0) * 2 + 3) * 60) / w.bpm / 60))} min`);

export function renderWarm() {
  $('#wList').innerHTML = WARMUPS.map((w) => item(`data-w="${w.id}"`, ICONS.warm, w.n, `${warmDuration(w)} · ${w.d}`, w.adv ? '<em>avancé</em>' : '')).join('');
}

export function renderSongs() {
  const card = (s) => {
    const os = notesOf(s).map((n) => n.o);
    const span = Math.max(...os) - Math.min(...os);
    const best = store.data.hist.filter((h) => h.k === 'song' && h.t === s.n && h.s != null).reduce((a, h) => Math.max(a, h.s), -1);
    return item(`data-${s.own ? 'own' : 's'}="${esc(s.id)}"`, ICONS.song, s.n, `${s.style} · ${s.lv} · ambitus ${span} demi-tons${best >= 0 ? ` · record ${best}/100` : ''}`);
  };
  const mine = store.data.songs;
  const own = mine.map((s) => (isReady(s) ? card(asSong(s))
    : item(`data-edit="${esc(s.id)}"`, ICONS.song, s.n, 'Il reste des notes à choisir', '<em>à terminer</em>'))).join('');
  $('#sList').innerHTML = `<h2 class="sgrp">Mes chansons</h2>${own}
    ${own ? '' : '<p class="desc">Ajoute les chansons que tu aimes : écris les paroles, puis choisis les notes au clavier. Elles restent sur ton appareil.</p>'}
    <div class="own-b"><button class="btn pri" data-own="new">Ajouter une chanson</button><button class="btn" data-own="import">Importer</button>${own ? '<button class="btn" data-own="export">Exporter tout</button>' : ''}</div>`
    + SONG_GROUPS.map(([g, title]) => `<h2 class="sgrp">${esc(title)}</h2>${SONGS.filter((s) => s.g === g).map(card).join('')}`).join('');
}
