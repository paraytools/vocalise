/* Exercices de justesse : voir sa justesse, à l'oreille, note tenue, écho, intervalles,
   plus aigu ou plus grave, miroir. */
import { $, esc, clamp, now, median, cap, fr1, signC, plural } from '../util.js';
import { st, record } from '../store.js';
import { LEVELS, NATURALS } from '../data/music.js';
import { MODES, INTERVALS } from '../data/exercises.js';
import { noteName } from '../notes.js';
import { tone, playNotes } from '../audio/synth.js';
import { ac, at } from '../audio/engine.js';
import { ensureInput } from '../audio/input.js';
import { PitchCenter } from '../audio/grade.js';
import { foldTo, octaveOf, octaveWords } from '../audio/octave.js';
import { Roll } from '../ui/roll.js';
import { resultHTML, biasText, octaveHintHTML, dominantOctave } from '../ui/result.js';
import { stage, endRunner, setRunner, closeStage, endButtons, runtime } from '../stage.js';

/* ---------- tirage des notes, dans la zone de travail ---------- */
function pickNote(prev) {
  const { lo, hi, level } = st();
  const c = [];
  for (let m = lo + 1; m <= hi - 2; m++) {
    if (level === 'debutante' && !NATURALS.includes(m % 12)) continue;
    if (m !== prev) c.push(m);
  }
  if (!c.length) for (let m = lo; m <= hi; m++) c.push(m);
  return c[Math.floor(Math.random() * c.length)];
}

function motif(len) {
  const { lo, hi, level } = st();
  const nat = [];
  for (let m = lo; m <= hi; m++) if (NATURALS.includes(m % 12)) nat.push(m);
  const mx = level === 'debutante' ? 1 : level === 'inter' ? 2 : 4;
  let i = 1 + Math.floor(Math.random() * Math.max(1, nat.length - 2));
  const out = [nat[i]];
  let guard = 0;
  while (out.length < len && guard++ < 200) {
    let s = 0;
    while (!s) s = Math.floor(Math.random() * (2 * mx + 1)) - mx;
    i = clamp(i + s, 0, nat.length - 1);
    if (nat[i] !== out[out.length - 1]) out.push(nat[i]);
  }
  return out;
}

function pickInterval() {
  const { lo, hi, level } = st();
  const n = level === 'debutante' ? 3 : level === 'inter' ? 7 : INTERVALS.length;
  const [iv, name] = INTERVALS[Math.floor(Math.random() * n)];
  const dir = level === 'avancee' && Math.random() < 0.4 ? -1 : 1;
  const a = dir > 0 ? lo : lo + iv;
  const b = dir > 0 ? hi - iv : hi;
  const ref = a <= b ? a + Math.floor(Math.random() * (b - a + 1)) : lo;
  return { iv, ivName: name, dir, ref, target: ref + dir * iv };
}

const SING_PROMPT = {
  visuel: 'À toi, chante la note',
  oreille: 'Chante la note…',
  tenue: 'Attaque la note et tiens-la',
  echo: 'À toi : rechante la mélodie',
  intervalle: 'Trouve la note et tiens-la',
};

/** Début de note ignoré (s) : on arrive souvent sur la note en glissant, puis on l'ajuste à l'oreille. */
const ATTACK = 0.4;

export function runPitch(mode) {
  endRunner();
  const M = MODES.find((x) => x.id === mode);
  stage(M.n);
  if (mode === 'haut') return runHigherLower();
  if (mode === 'miroir') return runMirror();

  const L = LEVELS[st().level];
  const tol = L.tol;
  const N = runtime.flow ? 6 : 8;
  const unit = mode === 'echo' ? 'Mélodie' : 'Note';
  const B = $('#stBody');
  B.innerHTML = `<div class="ex">
    <div class="ex-row"><span class="pill" id="xCount">${unit} 1 sur ${N}</span><span class="pill soft">${esc(L.n)} · ± ${tol} cents</span></div>
    <div class="tgt"><div class="tgt-l" id="xLab"></div><div class="tgt-n" id="xNote">—</div><div class="tgt-s" id="xSub" aria-live="polite">Prépare-toi…</div></div>
    <div class="rollw"><canvas id="roll" class="roll" aria-hidden="true"></canvas><div class="veil" id="xVeil" hidden><div class="pulse"></div><b>Chante !</b><span>Écran masqué : fie-toi à ton oreille.</span></div></div>
    <div id="xMeter"><div class="msc"><i class="mz" style="width:${tol}%"></i><i class="mn off" id="mN"></i></div><div class="mlab"><span>trop bas</span><span>juste</span><span>trop haut</span></div></div>
    <p class="mtxt" id="mT">&nbsp;</p>
    <div class="hold" aria-hidden="true"><i id="xHold"></i></div>
    <div class="ex-act"><button class="btn" id="xRe">Réécouter</button><button class="btn" id="xHint" hidden>Indice</button><button class="btn ghost" id="xSkip">Passer</button></div>
  </div>`;

  const roll = new Roll($('#roll'));
  roll.win = 5; roll.ph = 0.82; roll.tol = tol;
  const meter = mode === 'visuel' || mode === 'tenue';
  $('#xMeter').hidden = !meter;
  $('#mT').hidden = !meter;

  let i = 0;
  let tr = null;
  const res = [];
  let prev = null;
  let lastT = now();
  let dead = false;
  let txtT = 0;
  const center = new PitchCenter(); // le vibrato ne compte pas : on juge le centre de la note
  let lastVoice = 0;
  let curOct = 0; // octave de la voix par rapport à la note attendue, en ce moment
  const octCount = {}; // sur tout l'exercice
  setRunner({ frame, stop() { dead = true; roll.kill(); } });

  $('#xRe').onclick = () => { if (tr && tr.phase !== 'done') listen(); };
  $('#xHint').onclick = () => { if (tr && tr.phase === 'sing') { playNotes([{ m: tr.target, d: 1.2 }]); tr.hinted = true; } };
  $('#xSkip').onclick = () => { if (tr && tr.phase !== 'done') endTrial(false); };
  ensureInput().then((ok) => { if (dead) return; if (!ok) return closeStage(); setTimeout(next, 250); });

  function setRange(ms) { roll.lo = Math.min(...ms) - 5; roll.hi = Math.max(...ms) + 5; }

  function next() {
    if (dead) return;
    if (i >= N) return finish();
    i++;
    $('#xCount').textContent = `${unit} ${i} sur ${N}`;
    tr = { phase: 'listen', acc: 0, devs: [], onset: null, k: 0, found: [], tot: 0, inn: 0 };
    if (mode === 'echo') { tr.seq = motif(st().level === 'debutante' ? 3 : st().level === 'inter' ? 4 : 5); tr.target = tr.seq[0]; }
    else if (mode === 'intervalle') Object.assign(tr, pickInterval());
    else tr.target = pickNote(prev);
    prev = tr.target;
    roll.trace = []; roll.segs = []; roll.freeze = null; roll.target = null; roll.ref = null;
    const lab = $('#xLab');
    const note = $('#xNote');
    $('#xSub').dataset.s = '';
    $('#xHint').hidden = mode !== 'intervalle';
    $('#xHold').style.width = '0%';
    $('#mT').innerHTML = '&nbsp;';
    $('#mN').classList.add('off');
    note.classList.toggle('sm', mode === 'echo' || mode === 'intervalle');
    if (mode === 'echo') {
      lab.textContent = 'Mélodie à répéter';
      note.innerHTML = tr.seq.map((m, j) => `<i class="dot" data-j="${j}"></i>`).join('');
      setRange(tr.seq);
    } else if (mode === 'intervalle') {
      lab.textContent = `Note de départ : ${noteName(tr.ref)}`;
      note.textContent = `${cap(tr.ivName)} ${tr.dir > 0 ? 'au-dessus ↑' : 'en dessous ↓'}`;
      roll.ref = tr.ref;
      setRange([tr.ref, tr.target]);
    } else {
      lab.textContent = mode === 'tenue' ? 'Tiens cette note 6 secondes' : 'Note à chanter';
      note.textContent = noteName(tr.target);
      roll.target = tr.target;
      setRange([tr.target]);
    }
    $('#xVeil').hidden = true;
    listen();
  }

  function listen() {
    tr.phase = 'listen';
    $('#xSub').textContent = 'Écoute…';
    $('#xVeil').hidden = true;
    const list = mode === 'echo' ? tr.seq.map((m) => ({ m, d: 0.6 })) : mode === 'intervalle' ? [{ m: tr.ref, d: 1.4 }] : [{ m: tr.target, d: 1.6 }];
    tr.singAt = playNotes(list, { gap: mode === 'echo' ? 0.08 : 0.12 }) + 0.05;
    tr.acc = 0;
    center.reset();
  }

  function frame(t, p) {
    const dt = Math.min(0.1, t - lastT);
    lastT = t;
    if (tr && tr.phase === 'listen' && t >= tr.singAt) {
      tr.phase = 'sing'; tr.start = t;
      $('#xSub').textContent = SING_PROMPT[mode];
      if (mode === 'oreille') $('#xVeil').hidden = false;
    }
    if (tr && tr.phase === 'sing') {
      // Une voix grave chante souvent la note une octave plus bas : même note, comptée juste.
      const ref = mode === 'echo' ? tr.seq[Math.min(tr.k, tr.seq.length - 1)] : tr.target;
      let pf = p;
      if (p != null) {
        curOct = octaveOf(p, ref);
        octCount[curOct] = (octCount[curOct] || 0) + 1;
        pf = foldTo(p, ref);
      }
      roll.trace.push({ t, m: pf });
      if (roll.trace.length > 2400) roll.trace.splice(0, 600);
      if (pf != null) lastVoice = t;
      // Micro-coupure (consonne, reprise d'air) : ni gagné ni perdu.
      if (pf != null || t - lastVoice > 0.25) sing(t, center.push(t, pf), dt);
    }
    roll.draw(t);
  }

  function sing(t, p, dt) {
    const el = t - tr.start;
    if (p != null && tr.onset == null) tr.onset = t;
    if (mode === 'echo') {
      const tg = tr.seq[tr.k];
      if (p != null && Math.abs((p - tg) * 100) <= tol) {
        tr.acc += dt;
        if (tr.acc >= 0.3) { tr.found[tr.k] = true; dot(tr.k, 'ok'); tr.k++; tr.acc = 0; if (tr.k >= tr.seq.length) return endTrial(true); }
      } else tr.acc = Math.max(0, tr.acc - dt * 0.5);
      $('#xHold').style.width = (tr.k / tr.seq.length) * 100 + '%';
      if (el > 5 + tr.seq.length * 2.5) endTrial(false);
      return;
    }
    const dev = p == null ? null : (p - tr.target) * 100;
    if (dev != null && Math.abs(dev) < 400 && tr.onset != null && t - tr.onset > ATTACK) tr.devs.push(dev);
    if (meter) showDev(dev, t);
    if (mode === 'visuel' || mode === 'intervalle') {
      if (dev != null && Math.abs(dev) <= tol) { tr.acc += dt; if (tr.lock == null) tr.lock = el; } else tr.acc = Math.max(0, tr.acc - dt * 0.4);
      const need = mode === 'intervalle' ? 0.8 : L.hold;
      $('#xHold').style.width = clamp((tr.acc / need) * 100, 0, 100) + '%';
      if (tr.acc >= need) return endTrial(true);
      if (el > (mode === 'intervalle' ? 15 : 12)) endTrial(false);
    } else if (mode === 'tenue') {
      if (tr.onset != null) {
        const e = t - tr.onset;
        if (e > ATTACK) { tr.tot += dt; if (dev != null && Math.abs(dev) <= tol) tr.inn += dt; }
        $('#xHold').style.width = clamp((e / 6) * 100, 0, 100) + '%';
        $('#xSub').textContent = `Tiens… ${Math.max(0, Math.ceil(6 - e))} s`;
        if (e >= 6) endTrial(null);
      } else if (el > 10) endTrial(false);
    } else if (mode === 'oreille') {
      if (tr.onset != null) {
        const e = t - tr.onset;
        $('#xHold').style.width = clamp((e / 3) * 100, 0, 100) + '%';
        if (e >= 3) endTrial(null);
      } else if (el > 10) endTrial(false);
    }
  }

  function showDev(dev, t) {
    const n = $('#mN');
    if (dev == null) { n.classList.add('off'); return; }
    n.classList.remove('off');
    n.style.left = 50 + clamp(dev, -100, 100) / 2 + '%';
    const a = Math.abs(dev);
    n.dataset.s = a <= tol ? 'ok' : a <= tol * 2.5 ? 'mid' : 'bad';
    if (t - txtT < 0.12) return;
    txtT = t;
    const tx = $('#mT');
    tx.dataset.s = a <= tol ? 'ok' : '';
    const o = curOct ? ` · ${octaveWords(curOct)}` : '';
    tx.textContent = a <= tol ? `Juste ! (${signC(dev)})${o}`
      : a >= 100 ? `${dev < 0 ? 'Trop bas' : 'Trop haut'} de ${fr1(a / 100)} demi-ton${a >= 150 ? 's' : ''} · ${dev < 0 ? 'monte ↑' : 'descends ↓'}`
      : `${dev < 0 ? 'Un peu bas · monte ↑' : 'Un peu haut · descends ↓'} (${signC(dev)})`;
  }

  function dot(j, s) { const d = document.querySelector(`.dot[data-j="${j}"]`); if (d) d.className = 'dot ' + s; }

  function endTrial(ok) {
    if (!tr || tr.phase === 'done') return;
    tr.phase = 'done';
    const tEnd = now();
    const d = tr.devs;
    const tail = d.slice(-90);
    const mean = d.length ? d.reduce((a, b) => a + b, 0) / d.length : null;
    const mabs = tail.length ? tail.reduce((a, b) => a + Math.abs(b), 0) / tail.length : null;
    let score;
    let msg;
    let bias = mean;
    if (mode === 'echo') {
      score = Math.round((tr.k / tr.seq.length) * 100);
      ok = tr.k === tr.seq.length;
      msg = ok ? 'Mélodie retrouvée !' : `${tr.k} ${plural(tr.k, 'note')} sur ${tr.seq.length}. Réécoute la mélodie.`;
      tr.seq.forEach((m, j) => { if (!tr.found[j]) dot(j, 'bad'); });
      bias = null;
    } else if (mode === 'tenue') {
      if (!tr.tot) { score = 0; ok = false; msg = 'Je n’ai rien entendu…'; }
      else { const pct = (tr.inn / tr.tot) * 100; score = Math.round(Math.min(100, pct / 0.9)); ok = pct >= 60; msg = `${Math.round(pct)} % du temps sur la note`; }
    } else if (mode === 'oreille') {
      if (!d.length) { score = 0; ok = false; msg = 'Je n’ai rien entendu…'; }
      else {
        const md = median(d);
        bias = md;
        ok = Math.abs(md) <= tol;
        score = Math.round(clamp(100 - Math.max(0, Math.abs(md) - 20) * 1.1, 0, 100));
        msg = ok ? `Juste ! (${signC(md)})` : `${md < 0 ? 'Trop bas' : 'Trop haut'} : ${signC(md)}. Écoute la bonne note.`;
      }
    } else if (ok) {
      score = Math.round(clamp(100 - Math.max(0, (mabs ?? 0) - 20) * 0.8 - Math.max(0, (tr.lock ?? 0) - 3) * 4 - (tr.hinted ? 20 : 0), 40, 100));
      msg = ['Bravo !', 'Parfait !', 'Bien joué !', 'Juste !'][Math.floor(Math.random() * 4)];
    } else {
      score = Math.round(clamp(30 - (mabs ?? 300) / 10, 0, 30));
      msg = 'Pas cette fois. Écoute la bonne note.';
    }
    res.push({ m: tr.target, ok, score, mean: bias });
    $('#xSub').textContent = msg;
    $('#xSub').dataset.s = ok ? 'ok' : 'bad';
    $('#xVeil').hidden = true;
    roll.freeze = tEnd;
    if (mode === 'intervalle' || mode === 'oreille') roll.target = tr.target;
    let wait = 1.3;
    if (!ok || mode === 'intervalle' || mode === 'oreille') {
      const end = playNotes(mode === 'echo' ? tr.seq.map((m) => ({ m, d: 0.5 })) : [{ m: tr.target, d: 1.1 }], { gap: 0.08 });
      wait = end - now() + 0.9;
    }
    setTimeout(() => { if (!dead) next(); }, wait * 1000);
  }

  function finish() {
    tr = null;
    roll.kill();
    const n = res.length;
    const okN = res.filter((r) => r.ok).length;
    const avg = Math.round(res.reduce((a, r) => a + r.score, 0) / n);
    const ms = res.map((r) => r.mean).filter((x) => x != null && Math.abs(x) < 150);
    const bias = ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null;
    record('pitch', M.n, avg, { mode, bias: bias == null ? null : Math.round(bias) });
    const k = dominantOctave(octCount);
    B.innerHTML = octaveHintHTML(k) + resultHTML({
      score: avg,
      title: `${okN} sur ${n} ${plural(okN, 'réussie')}`,
      lines: [biasText(bias), avg >= 85 && st().level !== 'avancee' ? 'Excellent ! Tu peux passer au niveau supérieur.' : ''],
      bars: res.map((r, j) => ({ l: mode === 'echo' ? `Mélodie ${j + 1}` : noteName(r.m), v: r.score })),
    });
    endButtons(() => runPitch(mode));
  }
}

function runHigherLower() {
  const lvl = st().level;
  const N = 10;
  const B = $('#stBody');
  let i = 0;
  let ok = 0;
  let q = null;
  let dead = false;
  B.innerHTML = `<div class="ex"><div class="ex-row"><span class="pill" id="hC"></span><span class="pill soft">${esc(LEVELS[lvl].n)}</span></div>
    <div class="tgt"><div class="tgt-l">Deux notes vont jouer</div><div class="tgt-n sm">La deuxième est-elle plus aiguë ou plus grave ?</div><div class="tgt-s" id="hS" aria-live="polite"></div></div>
    <div class="hl-btns"><button class="btn" id="hUp">Plus aiguë ↑</button><button class="btn" id="hDn">Plus grave ↓</button></div>
    <div class="ex-act"><button class="btn" id="hRe">Réécouter</button></div></div>`;
  setRunner({ stop() { dead = true; } });

  function ask() {
    if (dead) return;
    if (i >= N) return finish();
    i++;
    $('#hC').textContent = `Question ${i} sur ${N}`;
    const a = pickNote(null);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const size = lvl === 'debutante' ? 2 + Math.floor(Math.random() * 3) : lvl === 'inter' ? 1 : 0.3 + Math.random() * 0.3;
    q = { a, b: a + dir * size, dir, answered: false };
    $('#hS').textContent = 'Écoute…';
    $('#hS').dataset.s = '';
    play();
  }
  function play() {
    if (!q) return;
    const t = now() + 0.15;
    tone(q.a, at(t), 0.8);
    tone(q.b, at(t + 1), 0.8);
  }
  function answer(d) {
    if (!q || q.answered) return;
    q.answered = true;
    const good = d === q.dir;
    if (good) ok++;
    $('#hS').textContent = good ? 'Exact !' : `Non : elle était plus ${q.dir > 0 ? 'aiguë' : 'grave'}.`;
    $('#hS').dataset.s = good ? 'ok' : 'bad';
    setTimeout(ask, 1300);
  }
  $('#hUp').onclick = () => answer(1);
  $('#hDn').onclick = () => answer(-1);
  $('#hRe').onclick = play;
  ac();
  setTimeout(ask, 300);

  function finish() {
    const sc = Math.round((ok / N) * 100);
    record('ear', 'Plus aigu ou plus grave ?', sc);
    B.innerHTML = resultHTML({
      score: sc,
      title: `${ok} ${plural(ok, 'bonne réponse', 'bonnes réponses')} sur ${N}`,
      lines: [sc >= 90 ? 'Excellente oreille ! Essaie le niveau supérieur.' : sc >= 60 ? 'Belle oreille. Recommence pour consolider.' : 'Prends ton temps : rechante les deux notes dans ta tête avant de répondre.'],
      bars: [],
    });
    endButtons(() => runPitch('haut'));
  }
}

function runMirror() {
  const B = $('#stBody');
  B.innerHTML = `<div class="ex"><div class="tgt"><div class="tgt-l">Ta note</div><div class="tgt-n" id="mNote">—</div><div class="tgt-s" id="mC" aria-live="polite">Chante n’importe quelle note</div></div>
    <div class="rollw"><canvas id="roll" class="roll tall" aria-hidden="true"></canvas></div>
    <div class="ex-act"><button class="btn" id="mPlay">Jouer la note la plus proche</button></div>
    <p class="desc">La courbe devient verte quand tu es à moins de 25 cents d’une note : idéal pour vérifier une note tenue ou une montée de gamme.</p></div>`;
  const roll = new Roll($('#roll'));
  roll.win = 6; roll.ph = 0.85; roll.lo = st().lo - 4; roll.hi = st().hi + 4; roll.near = true; roll.tol = 25;
  let last = null;
  let lastShow = 0;
  let dead = false;
  let ready = false;
  setRunner({
    frame(t, p) {
      if (!ready) return;
      roll.trace.push({ t, m: p });
      if (roll.trace.length > 1800) roll.trace.splice(0, 600);
      if (p != null) { last = p; roll.follow(p); }
      if (t - lastShow > 0.1 && p != null) {
        lastShow = t;
        const r = Math.round(p);
        const c = (p - r) * 100;
        $('#mNote').textContent = noteName(r);
        $('#mC').textContent = Math.abs(c) <= 15 ? `Pile sur la note (${signC(c)})` : `${c < 0 ? 'Un peu bas' : 'Un peu haut'} (${signC(c)})`;
      }
      roll.draw(t);
    },
    stop() { dead = true; roll.kill(); },
  });
  $('#mPlay').onclick = () => { if (last != null) playNotes([{ m: Math.round(last), d: 1.2 }]); };
  ensureInput().then((ok) => { if (dead) return; if (!ok) return closeStage(); ready = true; });
}
