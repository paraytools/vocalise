/* Point d'entrée : navigation, liaisons des boutons, boucle d'animation. */
import { $, $$, now } from './util.js';
import { ac, audio } from './audio/engine.js';
import { readPitch } from './audio/mic.js';
import { bindSim } from './audio/input.js';
import { runtime, registerRunners, onStageClose, startFlow, bindStage } from './stage.js';
import { runPitch } from './exercises/pitch.js';
import { runWarm } from './exercises/warmup.js';
import { runSong } from './exercises/song.js';
import { runRange } from './exercises/range.js';
import { renderHome, dayFlow, songOfDay } from './views/home.js';
import { renderPractice, bindPractice, renderWarm, renderSongs } from './views/lists.js';
import { renderProgress, bindSettings } from './views/progress.js';
import { ROUTINE } from './data/exercises.js';
import { initUpdates, showUpdate } from './update.js';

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
  const b = e.target.closest('[data-go],[data-m],[data-w],[data-s]');
  if (!b || b.closest('#stage')) return;
  if (b.dataset.m) return runPitch(b.dataset.m);
  if (b.dataset.w) return runWarm(b.dataset.w);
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

/* Boucle principale : une mesure de la voix et un dessin par image. */
let reported = false;
function loop() {
  const t = now();
  const p = readPitch(t);
  if (runtime.R && runtime.R.frame) {
    try { runtime.R.frame(t, p); } catch (err) { if (!reported) { reported = true; console.error(err); } }
  }
  requestAnimationFrame(loop);
}

renderAll();
requestAnimationFrame(loop);
initUpdates();
