/* Plein écran des exercices (« scène ») et enchaînement des séances (séance du jour, routine). */
import { $ } from './util.js';
import { now } from './util.js';
import { addMinutes } from './store.js';
import { stopAll } from './audio/synth.js';
import { stopMic, sim, micPending } from './audio/mic.js';
import { toast } from './ui/dom.js';

/** Exercice en cours : { frame(t, pitch), stop() }. La boucle principale appelle frame à chaque image. */
export const runtime = { R: null, flow: null };

const runners = {}; // { warm: id => …, pitch: id => …, song: id => … }
export const registerRunners = (o) => Object.assign(runners, o);

let onClose = () => {};
export const onStageClose = (f) => { onClose = f; };

let startedAt = 0;

/** Ouvre la scène avec un titre (et l'étape de la séance en cours). timed : compter ce temps comme du chant. */
export function stage(title, timed = true) {
  const f = runtime.flow;
  $('#stage').hidden = false;
  $('#sim').hidden = !sim.on;
  document.body.style.overflow = 'hidden';
  $('#stTitle').textContent = title;
  $('#stStep').textContent = f ? `${f.name} · étape ${f.i + 1} sur ${f.steps.length}` : '';
  $('#stSkip').hidden = !f;
  $('#stBody').innerHTML = '';
  $('#stage').scrollTop = 0;
  if (timed && !startedAt) startedAt = now();
}

export const setRunner = (r) => { runtime.R = r; };

export function endRunner() {
  if (runtime.R && runtime.R.stop) runtime.R.stop();
  runtime.R = null;
  stopAll();
}

export function logTime() {
  if (!startedAt) return;
  const min = (now() - startedAt) / 60;
  if (min > 0.05) addMinutes(min);
  startedAt = 0;
}

export function closeStage() {
  $('#micWait').hidden = true;
  endRunner();
  stopMic();
  logTime();
  runtime.flow = null;
  $('#stage').hidden = true;
  $('#sim').hidden = true;
  document.body.style.overflow = '';
  onClose();
}

function runFlowStep() {
  const f = runtime.flow;
  const s = f.steps[f.i];
  if (!s) {
    const name = f.name;
    closeStage();
    toast(`${name} terminée. Bravo !`);
    return;
  }
  runners[s.k](s.id);
}

export function nextFlow() {
  endRunner();
  runtime.flow.i++;
  runFlowStep();
}

export function startFlow(name, steps) {
  endRunner();
  runtime.flow = { name, steps, i: 0 };
  runFlowStep();
}

/** Boutons de fin d'exercice : Recommencer + Étape suivante (en séance) ou Terminer. */
export function endButtons(again) {
  const d = document.createElement('div');
  d.className = 'ex-act';
  const inFlow = !!runtime.flow;
  d.innerHTML = `<button class="btn" data-a="again">Recommencer</button>
    <button class="btn pri" data-a="next">${inFlow ? 'Étape suivante' : 'Terminer'}</button>`;
  $('#stBody').appendChild(d);
  d.querySelector('[data-a=again]').onclick = again;
  d.querySelector('[data-a=next]').onclick = inFlow ? nextFlow : closeStage;
}

/** Bouton « Étape suivante » seul (après une chanson en séance). */
export function nextStepButton() {
  if (!runtime.flow || $('#eNext')) return;
  const d = document.createElement('div');
  d.className = 'ex-act';
  d.innerHTML = '<button class="btn pri" id="eNext">Étape suivante</button>';
  $('#stBody').appendChild(d);
  $('#eNext').onclick = nextFlow;
}

export function bindStage() {
  $('#stX').onclick = closeStage;
  $('#stSkip').onclick = () => { if (runtime.flow) nextFlow(); };
  // Quitter l'app (écran éteint, autre app) arrête l'exercice et ferme le micro.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    // Pendant la demande d'autorisation, Android peut afficher sa propre fenêtre et masquer la page : on ne ferme pas.
    if (micPending()) return;
    if (runtime.R && runtime.R.keep) return;
    if (!$('#stage').hidden) closeStage();
  });
}
