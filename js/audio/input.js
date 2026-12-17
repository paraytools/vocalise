/* Accès au micro avec explications si l'autorisation est refusée, et voix simulée (#demo). */
import { startMic, hasInput, sim, waitSignal } from './mic.js';
import { ac, audio } from './engine.js';
import { modal } from '../ui/dom.js';
import { $ } from '../util.js';
import { st } from '../store.js';
import { noteName } from '../notes.js';
import { signC } from '../util.js';

export function enableSim() {
  sim.on = true;
  $('#sim').hidden = false;
  document.body.classList.add('simmed');
  const r = $('#simR');
  r.value = (st().lo + st().hi) / 2;
  sim.m = +r.value;
  $('#simN').textContent = noteName(sim.m);
}

export function bindSim() {
  $('#simR').oninput = (e) => {
    sim.m = +e.target.value;
    $('#simN').textContent = `${noteName(sim.m)} ${signC((sim.m - Math.round(sim.m)) * 100)}`;
  };
  $('#simB').onclick = (e) => {
    sim.active = !sim.active;
    e.currentTarget.setAttribute('aria-pressed', sim.active);
    e.currentTarget.textContent = sim.active ? 'Je chante' : 'Je me tais';
  };
}

const HELP = `<h3>Micro non autorisé</h3>
<p>Vocalise a besoin du micro pour entendre ta voix. Rien n’est enregistré ni envoyé : tout reste sur ton téléphone.</p>
<p><b>Android (Chrome)</b> : touche l’icône à gauche de l’adresse › Autorisations › Micro › Autoriser.</p>
<p><b>iPhone (Safari)</b> : touche « aA » dans la barre d’adresse › Réglages du site web › Micro › Autoriser.</p>
<p><b>Ordinateur</b> : clique sur l’icône à gauche de l’adresse et autorise le micro.</p>`;

/** Écran d'attente posé sur l'exercice tant que le micro n'est pas prêt. */
function showWait(title, text, button) {
  $('#mwT').textContent = title;
  $('#mwP').textContent = text;
  $('#mwB').hidden = !button;
  $('#micWait').hidden = false;
}
export const hideWait = () => { $('#micWait').hidden = true; };

/** Ouvre le micro ; en cas de refus, explique comment l'autoriser. Résout true si on peut écouter.
    L'exercice ne démarre qu'une fois le micro autorisé ET le son de l'app actif. */
export function ensureInput() {
  return new Promise((resolve) => {
    if (hasInput()) return resolve(true);
    const slow = setTimeout(() => showWait('Autorise le micro', 'Si le téléphone te le demande, touche « Autoriser » : Vocalise a besoin d’entendre ta voix. Rien n’est enregistré.'), 250);
    startMic().then((ok) => {
      clearTimeout(slow);
      if (ok && audio.ctx && audio.ctx.state !== 'running') {
        // Le navigateur attend un toucher pour activer le son (fréquent sur Android après l'autorisation).
        showWait('Micro prêt', 'Touche « C’est parti » pour lancer l’exercice.', true);
        $('#mwB').onclick = async () => {
          $('#mwB').disabled = true;
          try { await ac().resume(); } catch (e) { /* ignoré */ }
          await waitSignal(800);
          $('#mwB').disabled = false;
          hideWait();
          resolve(true);
        };
        return;
      }
      hideWait();
      if (ok) return resolve(true);
      const btns = [{ t: 'Réessayer', f: () => ensureInput().then(resolve) }, { t: 'Fermer', f: () => resolve(false) }];
      if (location.hash === '#demo') btns.splice(1, 0, { t: 'Voix simulée (démo)', f: () => { enableSim(); resolve(true); } });
      modal(HELP, btns);
    });
  });
}
