/* Listes des onglets Justesse, Échauffer et Chansons. */
import { $, esc } from '../util.js';
import { st, store, save } from '../store.js';
import { LEVELS } from '../data/music.js';
import { MODES, WARMUPS } from '../data/exercises.js';
import { SONGS } from '../data/songs.js';
import { noteName } from '../notes.js';
import { ICONS } from '../ui/icons.js';

const item = (attr, icon, title, sub, badge = '') =>
  `<button class="mode" ${attr}><span class="ic"><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span>
   <span><b>${esc(title)}${badge}</b><span>${esc(sub)}</span></span><span class="go" aria-hidden="true">›</span></button>`;

export function renderPractice() {
  $('#lvSeg').innerHTML = Object.entries(LEVELS)
    .map(([k, v]) => `<button data-lv="${k}" aria-pressed="${st().level === k}">${v.n}</button>`).join('');
  const L = LEVELS[st().level];
  $('#pZone').innerHTML = `Tolérance ± ${L.tol} cents · notes entre ${esc(noteName(st().lo + 1))} et ${esc(noteName(st().hi - 2))}.`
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
  $('#sList').innerHTML = SONGS.map((s) => {
    const os = s.L.flat().map((n) => n[0]);
    const span = Math.max(...os) - Math.min(...os);
    const best = store.data.hist.filter((h) => h.k === 'song' && h.t === s.n && h.s != null).reduce((a, h) => Math.max(a, h.s), -1);
    return item(`data-s="${s.id}"`, ICONS.song, s.n, `${s.lv} · ambitus ${span} demi-tons${best >= 0 ? ` · record ${best}/100` : ''}`);
  }).join('');
}
