/* Mes chansons : éditeur (paroles, puis une note par syllabe), export et import. */
import { $, $$, esc, clamp, now, plural, today } from '../util.js';
import { store, save } from '../store.js';
import { SONGS } from '../data/songs.js';
import { NATURALS } from '../data/music.js';
import { UNSET, MAX_SONGS, toNotes, toL, relyric, lyricsOf, isReady, newId, uniqueTitle, exportText, readImport } from '../data/usersongs.js';
import { noteName } from '../notes.js';
import { tone, stopAll } from '../audio/synth.js';
import { stopMic } from '../audio/mic.js';
import { ac, at } from '../audio/engine.js';
import { Roll } from '../ui/roll.js';
import { modal, toast } from '../ui/dom.js';
import { stage, endRunner, setRunner, closeStage, logTime } from '../stage.js';
import { runSong } from '../exercises/song.js';

const LO = 48;
const HI = 84;
const DUR = [[0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3'], [4, '4']];
const RESTS = [[0, 'Aucun'], [0.5, '½'], [1, '1'], [2, '2'], [4, '4']];
const beats = (d) => (DUR.find(([v]) => v === d) || [0, String(d).replace('.', ',')])[1];

const builtin = SONGS.map((s) => s.n);
const mine = () => store.data.songs;

/** Ouvre l'éditeur ; sans id : nouvelle chanson. Tout est enregistré au fur et à mesure. */
export function openEditor(id) {
  let song = mine().find((s) => s.id === id);
  if (!song && mine().length >= MAX_SONGS) { toast(`${MAX_SONGS} chansons maximum.`); return; }
  endRunner();
  stopMic();
  logTime(); // écrire une chanson ne compte pas comme du temps de chant
  stage(song ? 'Modifier la chanson' : 'Nouvelle chanson', false);
  song = song || { id: newId(), n: '', bpm: 90, meter: 4, L: [] };
  let notes = toNotes(song.L);
  let sel = Math.max(0, notes.findIndex((n) => n.o === UNSET));
  let playing = null; // {segs, end}

  $('#stBody').innerHTML = `<div class="ex ed">
    <label class="fld">Titre<input id="eN" maxlength="80" autocomplete="off" placeholder="Titre de ta chanson"></label>
    <label class="fld">Paroles<textarea id="eT" rows="4" placeholder="Al-lu-me la nuit" autocomplete="off"></textarea></label>
    <p class="desc small">Une note par syllabe : sépare les syllabes d’un mot par un tiret. Une ligne par vers. Le signe « _ » tient la syllabe sur une note de plus.</p>
    <div class="ed-row">
      <label class="fld"><b id="eBv"></b><input type="range" id="eB" min="40" max="200" step="2"></label>
      <label class="fld">Mesure<select id="eM"><option value="2">2 temps</option><option value="3">3 temps</option><option value="4">4 temps</option></select></label>
    </div>
    <div id="eNotes">
      <p class="ed-h" id="eSt" aria-live="polite"></p>
      <div class="chips" id="eC"></div>
      <p class="ed-h" id="eSel"></p>
      <div class="ekb" id="eK" role="group" aria-label="Clavier : hauteur de la note"></div>
      <div class="ctrl">
        <div class="cg"><span>Durée (temps)</span>${DUR.map(([v, l]) => `<button class="btn" data-d="${v}">${l}</button>`).join('')}</div>
        <div class="cg"><span>Silence après</span>${RESTS.map(([v, l]) => `<button class="btn" data-r="${v}">${l}</button>`).join('')}</div>
      </div>
      <div class="rollw ed-roll"><canvas id="roll" class="roll" aria-hidden="true"></canvas></div>
      <div class="ex-act"><button class="btn" id="eP">Écouter</button><button class="btn" id="eH">Depuis ici</button><button class="btn pri" id="eS">Chanter</button></div>
    </div>
    <div class="ex-act"><button class="btn ghost" id="eX">Exporter</button><button class="btn ghost" id="eD">Supprimer</button></div>
    <p class="desc small">Ta chanson s’enregistre toute seule, sur cet appareil uniquement. Exporte-la pour la sauvegarder ou la passer sur un autre appareil.</p>
  </div>`;

  let kb = '';
  for (let m = LO; m <= HI; m++) {
    const white = NATURALS.includes(m % 12);
    kb += `<button data-k="${m}" class="${white ? 'w' : 'b'}" aria-label="${esc(noteName(m))}">${m % 12 === 0 ? esc(noteName(m)) : ''}</button>`;
  }
  $('#eK').innerHTML = kb;
  $('#eN').value = song.n;
  $('#eT').value = lyricsOf(notes);
  $('#eB').value = song.bpm;
  $('#eM').value = song.meter;

  const roll = new Roll($('#roll'));
  roll.ph = 0.3; roll.win = 5;
  const spb = () => 60 / song.bpm;
  const build = (list, t0) => {
    let t = t0;
    return list.map((n) => {
      const s = { t0: t, t1: t + n.d * spb(), m: n.o === UNSET ? null : 60 + n.o, syl: n.syl };
      t = s.t1 + n.r * spb();
      return s;
    });
  };

  function persist() {
    song.L = toL(notes);
    const title = $('#eN').value.trim();
    const i = mine().findIndex((s) => s.id === song.id);
    if (i < 0 && !notes.length) return; // rien à garder tant qu'il n'y a pas de paroles
    song.n = uniqueTitle(title || 'Sans titre', [...builtin, ...mine().filter((s) => s.id !== song.id).map((s) => s.n)]);
    if (i < 0) mine().push(song); else mine()[i] = song;
    save();
  }

  function stopPlay() { if (!playing) return; stopAll(); playing = null; $('#eP').textContent = 'Écouter'; draw(); }

  /** Portée figée, note choisie au repère. */
  function draw() {
    const segs = build(notes, 0);
    roll.segs = segs.filter((s) => s.m != null);
    roll.freeze = segs[sel] ? segs[sel].t0 : 0;
    const ms = roll.segs.map((s) => s.m);
    roll.lo = (ms.length ? Math.min(...ms) : 60) - 3;
    roll.hi = Math.max(roll.lo + 12, (ms.length ? Math.max(...ms) : 72) + 3);
  }

  function refresh(scroll = true) {
    sel = clamp(sel, 0, Math.max(0, notes.length - 1));
    const n = notes[sel];
    const left = notes.filter((x) => x.o === UNSET).length;
    $('#eNotes').hidden = !n;
    $('#eX').disabled = $('#eD').disabled = !n;
    $('#eBv').textContent = `Tempo : ${song.bpm}`;
    if (!n) return;
    $('#eSt').textContent = left ? `Touche le clavier pour chaque syllabe : encore ${left} ${plural(left, 'note')} à choisir` : 'Toutes les notes sont choisies';
    $('#eC').innerHTML = notes.map((x, i) => `${i && x.li !== notes[i - 1].li ? '<br>' : ''}<button data-i="${i}" class="chip${x.o === UNSET ? ' todo' : ''}" aria-pressed="${i === sel}"><b>${esc(x.syl.replace('~', '-'))}</b><small>${x.o === UNSET ? '?' : esc(noteName(60 + x.o))} · ${beats(x.d)}${x.r ? ' 𝄽' : ''}</small></button>`).join('');
    $('#eSel').textContent = `Note de « ${n.syl.replace('~', '')} »${n.o === UNSET ? '' : ` : ${noteName(60 + n.o)}`}`;
    $$('#eK [data-k]').forEach((k) => k.classList.toggle('on', n.o !== UNSET && +k.dataset.k === 60 + n.o));
    $$('[data-d]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.d === n.d));
    $$('[data-r]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.r === n.r));
    $('#eS').disabled = left > 0;
    if (scroll) {
      const c = $(`#eC [data-i="${sel}"]`);
      const box = $('#eC');
      box.scrollTop = c.offsetTop - box.offsetTop - box.clientHeight / 2 + c.clientHeight / 2;
    }
    draw();
  }

  function play(from) {
    ac();
    stopAll();
    const list = notes.slice(from);
    const segs = build(list, now() + 0.15);
    segs.forEach((s) => { if (s.m != null) tone(s.m, at(s.t0), (s.t1 - s.t0) * 0.92); });
    playing = { from, segs, end: segs[segs.length - 1].t1 };
    roll.segs = segs.filter((s) => s.m != null);
    roll.freeze = null;
    $('#eP').textContent = 'Arrêter';
  }

  const changed = (scroll) => { if (playing) stopPlay(); persist(); refresh(scroll); };
  $('#eN').onchange = () => { persist(); if (mine().includes(song)) $('#eN').value = song.n; };
  $('#eN').oninput = persist;
  $('#eT').oninput = () => { notes = relyric(notes, $('#eT').value); changed(); };
  $('#eB').oninput = () => { song.bpm = +$('#eB').value; changed(false); };
  $('#eM').onchange = () => { song.meter = +$('#eM').value; persist(); };
  $('#eC').onclick = (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    if (playing) stopPlay();
    sel = +b.dataset.i;
    refresh(false);
    const n = notes[sel];
    if (n.o !== UNSET) { ac(); stopAll(); tone(60 + n.o, at(now() + 0.03), 0.5); }
  };
  $('#eK').onclick = (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || !notes[sel]) return;
    if (playing) stopPlay();
    const m = +b.dataset.k;
    ac(); stopAll();
    tone(m, at(now() + 0.03), 0.5);
    const wasUnset = notes[sel].o === UNSET;
    notes[sel].o = m - 60;
    // Première saisie : on passe à la syllabe suivante. Correction : on reste sur la note.
    if (wasUnset && sel < notes.length - 1) sel++;
    changed();
  };
  $$('[data-d]').forEach((b) => { b.onclick = () => { notes[sel].d = +b.dataset.d; changed(false); }; });
  $$('[data-r]').forEach((b) => { b.onclick = () => { notes[sel].r = +b.dataset.r; changed(false); }; });
  $('#eP').onclick = () => (playing ? stopPlay() : play(0));
  $('#eH').onclick = () => { if (playing) stopPlay(); play(sel); };
  $('#eS').onclick = () => { persist(); runSong(song.id); };
  $('#eX').onclick = () => exportSongs([song]);
  $('#eD').onclick = () => modal(
    `<h3>Supprimer « ${esc(song.n)} » ?</h3><p>La chanson sera effacée de cet appareil. Impossible de revenir en arrière.</p>`,
    [{ t: 'Supprimer', f: () => { store.data.songs = mine().filter((s) => s.id !== song.id); save(); closeStage(); toast('Chanson supprimée.'); } }, { t: 'Annuler' }],
  );

  setRunner({
    keep: true, // passer dans une autre app (pour lire une partition, par exemple) ne ferme pas l'éditeur
    frame(t) {
      if (playing) {
        const i = playing.segs.findIndex((s) => t >= s.t0 && t < s.t1);
        $$('#eC .chip.on').forEach((x) => { if (+x.dataset.i !== i + playing.from) x.classList.remove('on'); });
        if (i >= 0) $(`#eC [data-i="${i + playing.from}"]`).classList.add('on');
        if (t > playing.end + 0.3) { $$('#eC .chip.on').forEach((x) => x.classList.remove('on')); stopPlay(); }
      }
      roll.draw(t);
    },
    stop() { roll.kill(); },
  });
  refresh();
  $('#eK').scrollLeft = $(`#eK [data-k="${clamp(notes[sel] && notes[sel].o !== UNSET ? 60 + notes[sel].o : 60, LO, HI)}"]`).offsetLeft - 40;
}

/* ---------- export et import ---------- */

const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40);

export async function exportSongs(list = mine()) {
  if (!list.length) return;
  const name = `vocalise-${list.length === 1 ? slug(list[0].n) || 'chanson' : 'chansons'}-${today()}.json`;
  const file = new File([exportText(list)], name, { type: 'application/json' });
  // Sur téléphone : feuille de partage (Fichiers, AirDrop, mail…) si elle accepte ce type de fichier.
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast(`${list.length} ${plural(list.length, 'chanson exportée', 'chansons exportées')}`);
}

/** Ajoute les chansons d'un fichier exporté. onDone : rafraîchir la liste. */
export async function importFile(file, onDone) {
  try {
    if (file.size > 5e6) throw new Error('Ce fichier est trop gros pour un export de chansons.');
    const r = readImport(await file.text(), mine(), builtin);
    mine().push(...r.added);
    save();
    onDone();
    const n = r.added.length;
    const notes = [
      r.same && `${r.same} déjà ${plural(r.same, 'présente')}, ${plural(r.same, 'ignorée')}.`,
      r.bad && `${r.bad} ${plural(r.bad, 'illisible')}, ${plural(r.bad, 'ignorée')}.`,
      r.full && `${r.full} non ${plural(r.full, 'ajoutée')} : ${MAX_SONGS} chansons maximum.`,
    ].filter(Boolean);
    if (!notes.length && n) return toast(`${n} ${plural(n, 'chanson ajoutée', 'chansons ajoutées')}`);
    modal(`<h3>${n ? `${n} ${plural(n, 'chanson ajoutée', 'chansons ajoutées')}` : 'Aucune chanson ajoutée'}</h3>${notes.map((x) => `<p>${esc(x)}</p>`).join('')}`, [{ t: 'OK' }]);
  } catch (e) {
    modal(`<h3>Import impossible</h3><p>${esc(e.message)}</p>`, [{ t: 'OK' }]);
  }
}

export function pickImport(onDone) {
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = '.json,application/json,text/plain';
  i.onchange = () => { if (i.files[0]) importFile(i.files[0], onDone); };
  i.click();
}

/** La chanson peut-elle être chantée, ou faut-il finir de l'écrire ? */
export function openOwn(id) {
  const s = mine().find((x) => x.id === id);
  if (s) (isReady(s) ? runSong : openEditor)(id);
}
