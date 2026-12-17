/* Accueil : séance du jour, première mesure de la voix, statistiques, raccourcis, conseil. */
import { $, esc, doy, dkey, plural } from '../util.js';
import { st, store } from '../store.js';
import { VOICES } from '../data/music.js';
import { MODES, WARMUPS } from '../data/exercises.js';
import { SONGS } from '../data/songs.js';
import { TIPS } from '../data/tips.js';
import { noteName } from '../notes.js';

export const songOfDay = () => SONGS[doy() % SONGS.length];

/** Séance du jour : respiration, un échauffement, un mode de justesse, une chanson (varie chaque jour). */
export function dayFlow() {
  const d = doy();
  const sg = songOfDay();
  const wr = ['brrr', 'mmm', 'nya', 'mime', 'sirene'][d % 5];
  const pm = ['visuel', 'tenue', 'echo', 'visuel', 'oreille', 'intervalle'][d % 6];
  return [
    { k: 'warm', id: 'souffle', l: 'Respiration 4-4-6' },
    { k: 'warm', id: wr, l: 'Échauffement : ' + WARMUPS.find((w) => w.id === wr).n.toLowerCase() },
    { k: 'pitch', id: pm, l: 'Justesse : ' + MODES.find((m) => m.id === pm).n.toLowerCase() },
    { k: 'song', id: sg.id, l: 'Chanson : ' + sg.n },
  ];
}

/** Tuiles : jours d'affilée, minutes de la semaine, justesse moyenne. */
export function statsHTML() {
  const D = store.data.days;
  let streak = 0;
  const d = new Date();
  if (!(D[dkey(d)] > 0)) d.setDate(d.getDate() - 1);
  while (D[dkey(d)] > 0) { streak++; d.setDate(d.getDate() - 1); }
  let week = 0;
  const w = new Date();
  for (let i = 0; i < 7; i++) { week += D[dkey(w)] || 0; w.setDate(w.getDate() - 1); }
  const ps = store.data.hist.filter((h) => h.k === 'pitch' && h.s != null).slice(-10);
  const acc = ps.length ? Math.round(ps.reduce((a, h) => a + h.s, 0) / ps.length) : null;
  return `<div class="tile"><b>${streak}</b><span>${plural(streak, 'jour')} d’affilée</span></div>
    <div class="tile"><b>${Math.round(week)}</b><span>min cette semaine</span></div>
    <div class="tile"><b>${acc ?? '—'}</b><span>justesse /100</span></div>`;
}

export function voiceLabel() {
  if (!st().measured) return 'Voix pas encore mesurée';
  return `${VOICES[st().voice]?.n || ''} · ${noteName(st().lo)}–${noteName(st().hi)}`;
}

export function renderHome() {
  const h = new Date().getHours();
  $('#hHello').textContent = h < 5 ? 'Bonsoir !' : h < 12 ? 'Bonjour !' : h < 18 ? 'Bon après-midi !' : 'Bonsoir !';
  $('#hFirst').hidden = !!st().measured;
  $('#hSteps').innerHTML = dayFlow().map((s) => `<li>${esc(s.l)}</li>`).join('');
  $('#hStats').innerHTML = statsHTML();
  $('#hTip').textContent = TIPS[doy() % TIPS.length];
  $('#hTess').textContent = st().measured ? `${noteName(st().lo)} – ${noteName(st().hi)}` : 'À mesurer (1 min)';
  $('#hSong').textContent = songOfDay().n;
  $('#topVoice').textContent = voiceLabel();
}
