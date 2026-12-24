/* Chansons façon karaoké : écoute, puis chant noté note par note, transposé pour ta voix. */
import { $, $$, esc, clamp, now, plural } from '../util.js';
import { st, store, save, record, getLag, learnLag, getOct, learnOct } from '../store.js';
import { OctaveTracker } from '../audio/octave.js';
import { LEVELS } from '../data/music.js';
import { SONGS, notesOf } from '../data/songs.js';
import { asSong } from '../data/usersongs.js';
import { keyName, noteName } from '../notes.js';
import { tone, click, stopAll } from '../audio/synth.js';
import { ac, at } from '../audio/engine.js';
import { gate, micLevel, setFloor } from '../audio/mic.js';
import { ensureInput } from '../audio/input.js';
import { grade, lagIsReliable, liveDev, PitchCenter } from '../audio/grade.js';
import { Roll } from '../ui/roll.js';
import { resultHTML, octaveHintHTML } from '../ui/result.js';
import { stage, endRunner, setRunner, nextStepButton } from '../stage.js';

const GUIDE_VOL = 0.14; // mélodie d'accompagnement pendant le chant, plus douce que l'écoute

export function runSong(id) {
  const mine = store.data.songs.find((x) => x.id === id);
  const s = mine ? asSong(mine) : SONGS.find((x) => x.id === id);
  endRunner();
  stage(s.n);
  const B = $('#stBody');
  const tol = LEVELS[st().level].tol + 10; // en chantant des paroles, on est moins précis que sur une note tenue
  const meter = s.meter || 4;
  const count = s.count || 4; // temps de décompte (la chanson peut commencer par une levée);

  const flat = notesOf(s);
  const omin = Math.min(...flat.map((n) => n.o));
  const omax = Math.max(...flat.map((n) => n.o));
  // Transposition : le milieu de la chanson au milieu de ta zone de travail.
  let tr = clamp(Math.round((st().lo + st().hi) / 2 - (60 + (omin + omax) / 2)), -12, 12);
  let tempo = 1;
  let mode = 'idle'; // idle | listen | count | sing | done
  let segs = [];
  let tEnd = 0;
  let cur = -1;
  let dead = false;
  let lag = getLag();
  let guided = false;
  let oct = new OctaveTracker(getOct()); // une voix grave chante souvent une octave plus bas : on aligne sa courbe
  const center = new PitchCenter();
  let calib = null; // mesure du guide entendu par le micro pendant le décompte : {from, to, q, t0, v: []}

  let idx = 0;
  const lyrics = s.L.map((line) => `<p>${line.filter(([o]) => o != null).map(([, , syl]) => `<span data-i="${idx++}">${esc(syl.replace('~', ''))}</span>${syl.endsWith('~') ? '' : ' '}`).join('')}</p>`).join('');

  B.innerHTML = `<div class="ex">
    <div class="ex-row"><span class="pill" id="sKey"></span><span class="pill soft">${esc(s.style)} · ${esc(s.lv)}</span></div>
    <div class="rollw"><canvas id="roll" class="roll" aria-hidden="true"></canvas></div>
    <div class="lyr" id="sLy">${lyrics}</div>
    <div class="tgt-s center" id="sStat" aria-live="polite"></div>
    <div class="ex-act"><button class="btn" id="sL">Écouter</button><button class="btn pri" id="sS">Chanter</button></div>
    <div id="sRes"></div>
    <details class="opts"><summary>Réglages de la chanson</summary>
      <div class="ctrl">
        <div class="cg"><span>Tonalité</span><button class="btn" id="sTd" aria-label="Plus grave">−</button><b id="sTr"></b><button class="btn" id="sTu" aria-label="Plus aigu">+</button></div>
        <div class="cg"><span>Tempo</span><button class="btn" data-tp="0.75">Lent</button><button class="btn" data-tp="1">Normal</button></div>
        <div class="cg"><span>Mélodie pendant le chant</span><button class="btn" data-gd="1">Oui</button><button class="btn" data-gd="0">Non</button></div>
      </div>
      <p class="desc" id="sGd"></p>
    </details>
    ${s.own ? `<div class="ex-act"><button class="btn ghost" data-edit="${esc(id)}">Modifier la chanson</button></div>` : `<p class="desc">${esc(s.info)}</p>`}
  </div>`;

  const spans = $$('#sLy span');
  const roll = new Roll($('#roll'));
  roll.ph = 0.25; roll.win = 5.5; roll.playhead = true; roll.tol = tol;
  roll.devAt = (p) => {
    if (mode !== 'sing' && mode !== 'done') return null;
    return liveDev(segs, p.t - lag, p.c ?? p.m, (x) => x.m);
  };
  const spb = () => 60 / (s.bpm * tempo);
  const build = (t0) => flat.map((n, i) => ({ t0: t0 + n.b0 * spb(), t1: t0 + n.b1 * spb(), m: 60 + n.o + tr, syl: n.syl, i, li: n.li }));
  const status = (txt) => { $('#sStat').textContent = txt; };

  function guideText() {
    $$('[data-gd]').forEach((x) => x.setAttribute('aria-pressed', (x.dataset.gd === '1') === !!st().guide));
    $('#sGd').textContent = !st().guide
      ? 'Tu chantes a cappella en suivant la portée : le piano ne joue que pendant l’écoute.'
      : st().phones
        ? 'Avec tes écouteurs, le piano joue la mélodie pendant que tu chantes.'
        : 'Le piano joue doucement la mélodie pendant que tu chantes. Avec des écouteurs, la note est plus fiable (Réglages › J’utilise des écouteurs).';
  }

  function refresh() {
    $('#sKey').textContent = s.own ? `Première note : ${noteName(60 + flat[0].o + tr)}` : `Tonalité : ${keyName(tr, s.minor)}`;
    $('#sTr').textContent = tr > 0 ? '+' + tr : tr < 0 ? '−' + -tr : '0';
    $$('[data-tp]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.tp === tempo));
    roll.lo = 60 + omin + tr - 3;
    roll.hi = 60 + omax + tr + 3;
    if (mode === 'idle' || mode === 'done') { segs = build(0); roll.segs = segs; roll.freeze = -0.6; roll.trace = []; }
  }

  function buttons() {
    const busy = mode === 'listen' || mode === 'count' || mode === 'sing';
    $('#sL').textContent = busy ? 'Arrêter' : 'Écouter';
    $('#sS').disabled = busy;
    $$('#sTd,#sTu,[data-tp],[data-gd]').forEach((x) => { x.disabled = busy; });
  }

  function clearColors() { spans.forEach((x) => { x.className = ''; }); cur = -1; }
  function stopSong() { setFloor(0); stopAll(); mode = 'idle'; spans.forEach((x) => x.classList.remove('on')); status(''); refresh(); buttons(); }

  $('#sTd').onclick = () => { tr = Math.max(-12, tr - 1); mode = 'idle'; clearColors(); refresh(); };
  $('#sTu').onclick = () => { tr = Math.min(12, tr + 1); mode = 'idle'; clearColors(); refresh(); };
  $$('[data-tp]').forEach((x) => { x.onclick = () => { tempo = +x.dataset.tp; mode = 'idle'; clearColors(); refresh(); }; });
  $$('[data-gd]').forEach((x) => { x.onclick = () => { st().guide = x.dataset.gd === '1'; save(); guideText(); }; });

  $('#sL').onclick = () => {
    if (mode === 'listen' || mode === 'count' || mode === 'sing') return stopSong();
    ac(); stopAll(); clearColors();
    $('#sRes').innerHTML = '';
    mode = 'listen'; roll.freeze = null; roll.trace = [];
    segs = build(now() + 0.5);
    segs.forEach((x) => tone(x.m, at(x.t0), (x.t1 - x.t0) * 0.92));
    tEnd = segs[segs.length - 1].t1;
    gate(tEnd);
    roll.segs = segs;
    status('Écoute la mélodie…');
    buttons();
  };

  $('#sS').onclick = () => {
    ac();
    ensureInput().then((ok) => {
      if (!ok || dead) return;
      stopAll(); clearColors();
      $('#sRes').innerHTML = '';
      mode = 'count'; roll.freeze = null; roll.trace = [];
      const t0 = now() + 0.4;
      const q = spb();
      for (let i = 0; i < count; i++) click(at(t0 + i * q), i % meter === 0);
      gate(t0 + (count - 1) * q + 0.06);
      lag = getLag();
      segs = build(t0 + count * q);
      guided = st().phones || st().guide;
      calib = null;
      if (guided) {
        // Pendant le décompte, le guide donne la note de départ. Sur haut-parleur, on mesure au passage
        // son niveau dans le micro : pendant le chant, seul un son nettement plus fort comptera comme ta voix.
        const vol = st().phones ? 0.12 : GUIDE_VOL;
        tone(segs[0].m, at(t0 + 0.1), (count - 1) * q - 0.15, { vol });
        if (!st().phones) calib = { t0, q, from: t0 + 0.12, to: t0 + (count - 1) * q - 0.05, v: [] };
        segs.forEach((x) => tone(x.m, at(x.t0), (x.t1 - x.t0) * 0.9, { vol }));
      }
      tEnd = segs[segs.length - 1].t1;
      roll.segs = segs;
      status(`Prépare-toi… ${count} temps`);
      buttons();
    });
  };

  setRunner({ frame, stop() { dead = true; setFloor(0); roll.kill(); } });
  refresh();
  buttons();
  guideText();

  function frame(t, p) {
    if (mode === 'listen' || mode === 'count' || mode === 'sing') {
      if (mode === 'count' && calib) {
        const sinceClick = (t - calib.t0) % calib.q;
        if (t >= calib.from && t <= calib.to && sinceClick > 0.09) calib.v.push(micLevel());
      }
      if (mode === 'count' && t >= segs[0].t0 - 0.05) {
        mode = 'sing';
        status('À toi !');
        if (calib && calib.v.length > 5) {
          const v = calib.v.sort((a, b) => a - b);
          setFloor(v[Math.floor(v.length * 0.95)] * 1.4);
        }
      }
      const i = segs.findIndex((x) => t >= x.t0 && t < x.t1);
      if (i !== cur) {
        if (cur >= 0) spans[cur].classList.remove('on');
        if (i >= 0) { spans[i].classList.add('on'); const ly = $('#sLy'); ly.scrollTop = spans[i].offsetTop - ly.offsetTop - 34; }
        cur = i;
      }
      if (mode === 'sing') {
        const sg = segs.find((x) => t - lag >= x.t0 && t - lag < x.t1);
        oct.push(p, sg ? sg.m : null);
        const m = oct.shift(p);
        roll.trace.push({ t, m, c: center.push(t, m) });
        if (t >= tEnd + 0.7) evaluate();
      }
      else if (mode === 'listen' && t >= tEnd + 0.3) stopSong();
    }
    roll.draw(t);
  }

  function evaluate() {
    mode = 'done';
    setFloor(0);
    if (cur >= 0) spans[cur].classList.remove('on');
    cur = -1;
    const r = grade(segs, roll.trace, tol, (x) => x.m, getLag());
    lag = r.lag;
    const voiceOct = oct.k + r.oct;
    if (lagIsReliable(r)) { learnLag(r.lag); learnOct(voiceOct); }
    oct = new OctaveTracker(getOct());
    const perLine = {};
    for (const x of segs) {
      spans[x.i].className = x.st;
      (perLine[x.li] = perLine[x.li] || [0, 0])[1]++;
      if (x.st === 'ok') perLine[x.li][0]++;
    }
    const sc = r.score;
    let worst = null;
    let wv = 2;
    for (const li in perLine) { const v = perLine[li][0] / perLine[li][1]; if (v < wv) { wv = v; worst = +li; } }
    record('song', s.n, sc);
    const rework = worst != null && wv < 0.7 ? `À retravailler : « ${s.L[worst].filter((x) => x[0] != null).map((x) => x[2]).join(' ').replace(/~ /g, '')} »` : '';
    const speaker = guided && !st().phones && !r.n ? 'Je n’ai pas entendu ta voix au-dessus du piano : chante plus fort, rapproche-toi du téléphone, ou mets des écouteurs.' : '';
    $('#sRes').innerHTML = (lagIsReliable(r) ? octaveHintHTML(voiceOct) : '') + resultHTML({
      score: sc,
      title: `${r.ok} ${plural(r.ok, 'note juste', 'notes justes')} sur ${segs.length}`,
      lines: [sc >= 80 ? 'Superbe interprétation !' : sc >= 50 ? 'Joli ! Les syllabes en orange ou en rouge sont à revoir.' : 'Écoute la chanson une ou deux fois de plus, puis rechante-la au tempo lent.', rework, speaker],
      bars: [],
    });
    status('');
    buttons();
    nextStepButton();
    $('#sRes').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
