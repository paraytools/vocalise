/* Point d'entrée : navigation, liaisons des boutons, boucle d'animation. */
import { $, $$, now } from './util.js';
import { ac, audio } from './audio/engine.js';
import { readPitch, micOpen, micLevel, sim } from './audio/mic.js';
import { bindSim } from './audio/input.js';
import { runtime, registerRunners, onStageClose, startFlow, bindStage } from './stage.js';
import { runPitch } from './exercises/pitch.js';
import { runWarm } from './exercises/warmup.js';
import { runSong } from './exercises/song.js';
import { runRange } from './exercises/range.js';
import { renderHome, dayFlow, songOfDay } from './views/home.js';
import { renderPractice, bindPractice, renderWarm, renderSongs } from './views/lists.js';
import { openEditor, openOwn, exportSongs, pickImport } from './views/editor.js';
import { renderProgress, bindSettings } from './views/progress.js';
import { ROUTINE } from './data/exercises.js';
import { initUpdates, showUpdate } from './update.js';
import { initInstall } from './install.js';

function renderAll() {
  renderHome();
  renderPractice();
  renderWarm();
  renderSongs();
  renderProgress();
}

function go(view) {
  $$('.view').forEach((x) => { x.hidden = x.id !== 'v-' + view; });
  $$('.tabs button').forEach((b) => (b.dataset.v === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  scrollTo(0, 0);
}

registerRunners({ warm: runWarm, pitch: runPitch, song: runSong });
onStageClose(() => { renderAll(); setTimeout(showUpdate, 800); });
bindStage();
bindSim();
bindPractice(renderPractice);
bindSettings(renderAll);

$$('.tabs button').forEach((b) => { b.onclick = () => go(b.dataset.v); });
$('#hStart').onclick = () => startFlow('Séance du jour', dayFlow());
$('#wAll').onclick = () => startFlow('Routine d’échauffement', ROUTINE.map((id) => ({ k: 'warm', id })));

/* Boutons « data-go » partout dans l'app (raccourcis, liens). */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go],[data-m],[data-w],[data-s],[data-own],[data-edit]');
  if (!b) return;
  if (b.dataset.edit) return openEditor(b.dataset.edit);
  if (b.closest('#stage') && b.dataset.go !== 'tess') return; // dans un exercice : seul « Mesurer ma voix » mène ailleurs
  if (b.dataset.m) return runPitch(b.dataset.m);
  if (b.dataset.w) return runWarm(b.dataset.w);
  if (b.dataset.own === 'new') return openEditor();
  if (b.dataset.own === 'import') return pickImport(renderSongs);
  if (b.dataset.own === 'export') return exportSongs();
  if (b.dataset.own) return openOwn(b.dataset.own);
  if (b.dataset.s) return runSong(b.dataset.s);
  const g = b.dataset.go;
  if (g === 'tess') return runRange();
  if (g === 'song:today') return runSong(songOfDay().id);
  if (g.startsWith('pitch:')) return runPitch(g.split(':')[1]);
  if (g.startsWith('tab:')) return go(g.split(':')[1]);
});
$('#pTess').onclick = runRange;
$('#sTest').onclick = () => runPitch('miroir');

/* Son : sur Android, seul un vrai « clic » (pas un simple appui) autorise l'audio. */
document.addEventListener('pointerdown', () => { try { ac(); } catch (e) { /* ignoré */ } }, { once: true, capture: true });
document.addEventListener('click', () => {
  try { const c = audio.ctx; if (c && c.state !== 'running') c.resume().catch(() => {}); } catch (e) { /* ignoré */ }
}, { capture: true });

/* Bandeau « J'écoute » : montre que le micro marche (niveau d'entrée) et prévient s'il n'envoie rien. */
let barT = 0;
let deadSince = 0;
let barLv = 0;
function micBar(t) {
  if (t - barT < 0.08) return;
  barT = t;
  const on = !$('#stage').hidden && $('#micWait').hidden && (micOpen() || sim.on);
  $('#micBar').hidden = !on;
  if (!on) { deadSince = 0; return; }
  const lv = sim.on ? (sim.active ? 0.05 : 0) : micLevel();
  barLv = Math.max(Math.min(100, Math.sqrt(lv) * 220), barLv * 0.8);
  $('#micLv').style.width = barLv + '%';
  if (lv > 1e-5 || sim.on) deadSince = 0; else if (!deadSince) deadSince = t;
  const dead = deadSince && t - deadSince > 3;
  $('#micBar').classList.toggle('warn', !!dead);
  $('#micT').textContent = dead ? 'Le micro n’envoie aucun son : vérifie qu’il n’est pas coupé ou pris par une autre app.' : 'J’écoute';
}

/* Boucle principale : une mesure de la voix et un dessin par image. */
let reported = false;
function loop() {
  const t = now();
  const p = readPitch(t);
  micBar(t);
  if (runtime.R && runtime.R.frame) {
    try { runtime.R.frame(t, p); } catch (err) { if (!reported) { reported = true; console.error(err); } }
  }
  requestAnimationFrame(loop);
}

renderAll();
requestAnimationFrame(loop);
initUpdates();
initInstall();
