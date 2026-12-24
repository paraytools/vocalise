/* Échauffements : le piano joue le motif, décompte, puis c'est à toi ; chaque répétition monte d'un demi-ton. */
import { $, esc, clamp, now, plural } from '../util.js';
import { st, record, getLag, learnLag, getOct, learnOct } from '../store.js';
import { OctaveTracker } from '../audio/octave.js';
import { LEVELS } from '../data/music.js';
import { WARMUPS } from '../data/exercises.js';
import { noteName } from '../notes.js';
import { tone, click, stopAll } from '../audio/synth.js';
import { at } from '../audio/engine.js';
import { gate } from '../audio/mic.js';
import { ensureInput } from '../audio/input.js';
import { grade, lagIsReliable, liveDev, PitchCenter } from '../audio/grade.js';
import { Roll } from '../ui/roll.js';
import { resultHTML, octaveHintHTML } from '../ui/result.js';
import { stage, endRunner, setRunner, closeStage, endButtons } from '../stage.js';

export function runWarm(id) {
  const w = WARMUPS.find((x) => x.id === id);
  endRunner();
  stage(w.n);
  if (w.type === 'breath') return runBreath(w);

  const B = $('#stBody');
  const glide = w.P[0][2] != null;
  const tol = LEVELS[st().level].tol + (glide ? 20 : 10);
  const spb = 60 / w.bpm;
  const span = Math.max(...w.P.map((p) => Math.max(p[0], p[2] ?? p[0])));
  const tonics = [];
  for (let k = 0; k < 6; k++) { const t = st().lo + k; if (t + span > st().hi + 2) break; tonics.push(t); }
  if (tonics.length < 2) { tonics.length = 0; tonics.push(st().lo, st().lo + 1); }

  B.innerHTML = `<div class="ex">
    <div class="ex-row"><span class="pill" id="wC"></span><span class="pill soft" id="wK"></span></div>
    <div class="tgt"><div class="tgt-l">Sur la syllabe</div><div class="tgt-n sm">« ${esc(w.syl || w.syls.join('-'))} »</div><div class="tgt-s" id="wS" aria-live="polite">Prépare-toi…</div></div>
    <div class="rollw"><canvas id="roll" class="roll" aria-hidden="true"></canvas></div>
    <p class="desc">${esc(w.d)}</p>
    <div class="ex-act"><button class="btn" id="wP">Pause</button><button class="btn ghost" id="wN">Répétition suivante</button></div>
  </div>`;

  const roll = new Roll($('#roll'));
  roll.ph = 0.3; roll.playhead = true; roll.tol = tol;
  roll.win = Math.max(4.5, w.P.reduce((a, p) => a + p[1], 0) * spb * 1.1);
  roll.lo = tonics[0] - 3;
  roll.hi = tonics[tonics.length - 1] + span + 3;

  let k = -1;
  let ph = 'idle';
  let segs = [];
  let sStart = 0;
  let sEnd = 0;
  let lEnd = 0;
  let paused = false;
  let dead = false;
  let timer = 0;
  let pausedAt = 0;
  let lag = getLag();
  const res = [];
  const center = new PitchCenter();
  const octs = []; // octave de la voix à chaque répétition
  const oct = new OctaveTracker(getOct()); // une voix grave chante souvent une octave plus bas : on aligne sa courbe
  const expAt = (s, t) => (s.m2 == null ? s.m : s.m + (s.m2 - s.m) * clamp((t - s.t0) / (s.t1 - s.t0), 0, 1));
  const segAt = (t) => segs.find((s) => t >= s.t0 && t < s.t1);
  roll.devAt = (p) => {
    if (ph !== 'sing' && ph !== 'eval') return null;
    return liveDev(segs, p.t - lag, p.c ?? p.m, expAt);
  };
  const build = (t0, ton) => {
    let t = t0;
    return w.P.map((p, j) => {
      const d = p[1] * spb;
      const s = { t0: t, t1: t + d, m: ton + p[0], m2: p[2] != null ? ton + p[2] : null, syl: w.syls ? w.syls[j] : w.syl };
      t += d;
      return s;
    });
  };
  const play = (ls, vol) => ls.forEach((s) => tone(s.m, at(s.t0), (s.t1 - s.t0) * (w.stac ? 0.5 : 0.95), { to: s.m2, vol }));

  setRunner({ frame, stop() { dead = true; clearTimeout(timer); roll.kill(); } });
  $('#wP').onclick = () => {
    if (dead) return;
    if (!paused) {
      paused = true; pausedAt = now(); stopAll(); clearTimeout(timer); ph = 'idle';
      $('#wP').textContent = 'Reprendre'; $('#wS').textContent = 'En pause';
    } else {
      paused = false; $('#wP').textContent = 'Pause'; k--; rep();
    }
  };
  $('#wN').onclick = () => { if (dead || paused) return; stopAll(); clearTimeout(timer); rep(); };
  ensureInput().then((ok) => { if (dead) return; if (!ok) return closeStage(); timer = setTimeout(rep, 300); });

  function rep() {
    if (dead) return;
    k++;
    if (k >= tonics.length) return finish();
    const ton = tonics[k];
    $('#wC').textContent = `Répétition ${k + 1} sur ${tonics.length}`;
    $('#wK').textContent = `Départ : ${noteName(ton)}`;
    ph = 'listen';
    lag = getLag();
    $('#wS').textContent = 'Écoute le modèle…';
    $('#wS').dataset.s = '';
    const ls = build(now() + 0.4, ton);
    play(ls);
    lEnd = ls[ls.length - 1].t1;
    const c1 = lEnd + spb * 0.5;
    const c2 = c1 + spb;
    click(at(c1));
    click(at(c2), true);
    gate(c2 + 0.06);
    sStart = c2 + spb;
    segs = build(sStart, ton);
    sEnd = segs[segs.length - 1].t1;
    if (st().phones) play(segs, 0.12);
    roll.segs = [...ls.map((s) => ({ ...s, ghost: true })), ...segs];
    roll.trace = [];
  }

  function frame(t, p) {
    if (paused) { roll.draw(pausedAt); return; }
    if (ph === 'sing') { const s = segAt(t - lag); oct.push(p, s ? expAt(s, t - lag) : null); }
    const m = ph === 'sing' || ph === 'eval' ? oct.shift(p) : p;
    roll.trace.push({ t, m, c: glide ? m : center.push(t, m) });
    if (roll.trace.length > 2400) roll.trace.splice(0, 600);
    if (ph === 'listen' && t >= lEnd) { ph = 'count'; $('#wS').textContent = 'Prépare-toi… 2, 1'; }
    if (ph === 'count' && t >= sStart - 0.05) { ph = 'sing'; $('#wS').textContent = 'À toi !'; }
    if (ph === 'sing' && t >= sEnd + 0.7) evaluate();
    roll.draw(t);
  }

  function evaluate() {
    ph = 'eval';
    const r = grade(segs, roll.trace, tol, expAt, getLag());
    lag = r.lag;
    if (lagIsReliable(r)) { learnLag(r.lag); octs.push(oct.k + r.oct); learnOct(oct.k + r.oct); }
    res.push({ ton: tonics[k], v: r.score });
    $('#wS').textContent = `${r.ok} ${plural(r.ok, 'note juste', 'notes justes')} sur ${segs.length}`;
    $('#wS').dataset.s = r.score >= 60 ? 'ok' : 'bad';
    timer = setTimeout(rep, 1300);
  }

  function finish() {
    ph = 'done';
    roll.kill();
    const avg = res.length ? Math.round(res.reduce((a, r) => a + r.v, 0) / res.length) : 0;
    record('warm', w.n, res.length ? avg : null);
    const k = octs.length && octs.filter((x) => x === octs[octs.length - 1]).length > octs.length / 2 ? octs[octs.length - 1] : 0;
    B.innerHTML = octaveHintHTML(k) + resultHTML({
      score: avg,
      title: 'Échauffement terminé',
      lines: [avg >= 70 ? 'Voix bien réveillée !' : 'Pas de souci : l’échauffement sert d’abord à préparer la voix, la justesse viendra.'],
      bars: res.map((r) => ({ l: noteName(r.ton), v: r.v })),
    });
    endButtons(() => runWarm(w.id));
  }
}

function runBreath(w) {
  const B = $('#stBody');
  const PH = [['Inspire par le nez', 4, 'in'], ['Bloque doucement', 4, 'hold'], ['Expire sur « sss »', 6, 'out']];
  const CYCLES = 5;
  B.innerHTML = `<div class="ex"><div class="ex-row"><span class="pill" id="bC">5 cycles · 70 s</span></div>
    <div class="bwrap"><div class="bcirc" id="bO"></div><div class="btx"><b id="bP">On y va ?</b><span id="bT"></span></div></div>
    <p class="desc">${esc(w.d)}</p><div class="ex-act" id="bA"><button class="btn pri" id="bGo">Commencer</button></div></div>`;
  let t0 = null;
  let dead = false;
  setRunner({
    frame(t) {
      if (t0 == null) return;
      const e = t - t0;
      const cy = Math.floor(e / 14);
      if (cy >= CYCLES) return done();
      let r = e - cy * 14;
      let i = 0;
      while (r >= PH[i][1]) { r -= PH[i][1]; i++; }
      const [lab, len, kind] = PH[i];
      $('#bC').textContent = `Cycle ${cy + 1} sur ${CYCLES}`;
      $('#bP').textContent = lab;
      $('#bT').textContent = Math.ceil(len - r) + ' s';
      $('#bO').style.transform = `scale(${kind === 'in' ? 0.55 + 0.45 * (r / len) : kind === 'hold' ? 1 : 1 - 0.45 * (r / len)})`;
    },
    stop() { dead = true; },
  });
  $('#bGo').onclick = () => {
    t0 = now();
    $('#bA').innerHTML = '<button class="btn ghost" id="bEnd">Terminer maintenant</button>';
    $('#bEnd').onclick = done;
  };
  function done() {
    if (dead || t0 == null) return;
    t0 = null;
    record('warm', w.n, null);
    B.innerHTML = '<div class="res"><h3>Souffle prêt !</h3><p>Garde cette sensation de ventre souple et de côtes ouvertes pendant que tu chantes.</p></div>';
    endButtons(() => runWarm(w.id));
  }
}
