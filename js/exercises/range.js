/* Mesure de la tessiture, en 3 étapes : le grave, l'aigu, le résultat.
   L'écoute démarre tout de suite ; une note tenue environ 0,6 s est retenue automatiquement
   (la barre verte se remplit, le téléphone vibre). Le bouton principal n'est actif que quand
   il y a quelque chose à valider, et dit ce qu'il fait. */
import { $, $$, clamp, median } from '../util.js';
import { st, save, record } from '../store.js';
import { VOICES } from '../data/music.js';
import { noteName } from '../notes.js';
import { ensureInput } from '../audio/input.js';
import { Roll } from '../ui/roll.js';
import { toast } from '../ui/dom.js';
import { stage, endRunner, setRunner, closeStage } from '../stage.js';

const HOLD = 0.6; // durée de tenue pour retenir une note (s)

const STEPS = {
  1: {
    label: 'Ta note la plus grave',
    help: 'Sur « a », pars d’une note confortable et descends doucement, note par note. Tiens chaque note une seconde. Arrête-toi avant de forcer ou de grogner.',
    next: 'Étape suivante : l’aigu',
    none: 'Aucune note retenue pour l’instant : tiens une note.',
    got: (n) => `Plus grave retenue : ${n}`,
  },
  2: {
    label: 'Ta note la plus aiguë',
    help: 'Maintenant, monte doucement note par note, sans crier. Arrête-toi dès que ça tire ou que ça serre : on mesure ce qui est confortable.',
    next: 'Voir mon résultat',
    none: 'Aucune note retenue pour l’instant : tiens une note.',
    got: (n) => `Plus aiguë retenue : ${n}`,
  },
};

/** Note tenue sur les HOLD dernières secondes : voix présente ≥ 60 % du temps, 70 % des mesures à moins
    d'un demi-ton de la médiane (vibrato et petites coupures du micro tolérés). Renvoie la médiane ou null. */
function heldNote(win, t) {
  while (win.length && win[0].t < t - HOLD) win.shift();
  if (!win.length || win[0].t > t - HOLD + 0.08) return null;
  const v = win.filter((x) => x.m != null).map((x) => x.m);
  if (v.length < 5 || v.length / win.length < 0.6) return null;
  const md = median(v);
  return v.filter((m) => Math.abs(m - md) <= 0.5).length / v.length >= 0.7 ? md : null;
}

export function runRange() {
  endRunner();
  stage('Mesurer ma tessiture');
  const B = $('#stBody');
  B.innerHTML = `<div class="ex">
    <ol class="stepper" aria-label="Étapes"><li data-s="1">Le grave</li><li data-s="2">L’aigu</li><li data-s="3">Résultat</li></ol>
    <div class="tgt"><div class="tgt-l" id="tL"></div><div class="tgt-n" id="tN">—</div><div class="tgt-s" id="tS" aria-live="polite"></div></div>
    <div class="rollw"><canvas id="roll" class="roll" aria-hidden="true"></canvas></div>
    <div class="holdrow"><div class="hold" aria-hidden="true"><i id="tHold"></i></div><small id="tHoldL">Tiens la note…</small></div>
    <p class="desc" id="tD"></p>
    <div class="ex-act"><button class="btn" id="tR">Recommencer l’étape</button><button class="btn pri" id="tV" disabled></button></div>
  </div>`;

  const roll = new Roll($('#roll'));
  roll.near = true; roll.tol = 20; roll.win = 6; roll.ph = 0.85;
  roll.lo = st().lo - 7; roll.hi = st().hi + 7;

  let step = 1;
  let low = null;
  let high = null;
  let win = [];
  let run = null; // note en cours de tenue {n, t0, last}
  let lastShow = 0;
  let dead = false;
  let ready = false; // on n'écoute qu'une fois le micro prêt

  function show() {
    const S = STEPS[step];
    $$('.stepper li').forEach((li) => {
      const s = +li.dataset.s;
      li.className = s < step ? 'done' : s === step ? 'on' : '';
    });
    $('#tL').textContent = S.label;
    $('#tD').textContent = S.help;
    const got = step === 1 ? low : high;
    $('#tS').textContent = got != null ? S.got(noteName(got)) : S.none;
    $('#tS').dataset.s = got != null ? 'ok' : '';
    $('#tV').textContent = S.next;
    $('#tV').disabled = got == null;
  }

  function capture(n) {
    if (step === 1 && (low == null || n < low)) low = n;
    else if (step === 2 && n > low && (high == null || n > high)) high = n;
    else return;
    try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(25); } catch (e) { /* pas de vibreur */ }
    show();
  }

  setRunner({
    frame(t, p) {
      if (!ready) return;
      roll.trace.push({ t, m: p });
      if (roll.trace.length > 1800) roll.trace.splice(0, 600);
      roll.follow(p);
      win.push({ t, m: p });
      // Barre : depuis combien de temps la même note est tenue.
      const recent = win.filter((x) => x.m != null && x.t > t - 0.15).map((x) => x.m);
      const n = recent.length ? Math.round(median(recent)) : null;
      if (n == null) { if (run && t - run.last > 0.25) run = null; }
      else if (!run || run.n !== n) run = { n, t0: t, last: t };
      else run.last = t;
      const pct = run ? clamp(((t - run.t0) / HOLD) * 100, 0, 100) : 0;
      $('#tHold').style.width = pct + '%';
      $('#tHoldL').textContent = !run ? 'Tiens une note…' : pct >= 100 ? `${noteName(run.n)} tenue ✓` : `${noteName(run.n)}… tiens-la`;
      const md = heldNote(win, t);
      if (md != null) capture(Math.round(md));
      if (p != null && t - lastShow > 0.1) { lastShow = t; $('#tN').textContent = noteName(p); }
      roll.draw(t);
    },
    stop() { dead = true; roll.kill(); },
  });

  $('#tR').onclick = () => {
    if (step === 1) low = null; else high = null;
    win = []; run = null;
    show();
  };
  $('#tV').onclick = () => {
    if (step === 1) { if (low == null) return; step = 2; win = []; run = null; show(); return; }
    if (high == null) return;
    result();
  };

  show();
  ensureInput().then((ok) => {
    if (dead) return;
    if (!ok) return closeStage();
    win = []; run = null; ready = true;
  });

  function result() {
    roll.kill();
    setRunner({ stop() {} });
    let lo = low + 2;
    let hi = high - 2;
    if (hi - lo < 9) { const c = (low + high) / 2; lo = Math.round(c - 5); hi = lo + 10; }
    const c = (low + high) / 2;
    let best = 'mezzo';
    let bd = 99;
    for (const k in VOICES) { const d = Math.abs((VOICES[k].lo + VOICES[k].hi) / 2 - c); if (d < bd) { bd = d; best = k; } }
    B.innerHTML = `<div class="ex">
      <ol class="stepper" aria-label="Étapes"><li class="done">Le grave</li><li class="done">L’aigu</li><li class="on">Résultat</li></ol>
      <div class="res">
        <p class="tgt-l">Ta voix ressemble à</p>
        <h3>${VOICES[best].n}</h3>
        <p>Étendue mesurée : <b>${noteName(low)} – ${noteName(high)}</b> (${high - low} demi-tons)</p>
        <p>Zone de travail proposée : <b>${noteName(lo)} – ${noteName(hi)}</b></p>
        <p class="desc">C’est une indication : le type de voix dépend aussi du timbre et de l’aisance dans chaque zone. Ta tessiture s’élargira avec l’entraînement : refais le test dans quelques semaines.</p>
      </div>
      <div class="ex-act"><button class="btn" id="tAgain">Refaire le test</button><button class="btn pri" id="tSave">Utiliser ces réglages</button></div>
    </div>`;
    $('#tAgain').onclick = runRange;
    $('#tSave').onclick = () => {
      Object.assign(st(), { lo, hi, voice: best, measured: true, oct: 0 });
      record('tess', 'Tessiture', null, { lo: low, hi: high });
      save();
      closeStage();
      toast('C’est noté : les exercices sont maintenant à ta hauteur.');
    };
  }
}
