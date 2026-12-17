/* Installation sur l'écran d'accueil.
   Android (Chrome, Edge, Samsung Internet) : le navigateur annonce que l'app est installable
   (événement « beforeinstallprompt ») ; on garde cet événement et nos boutons « Installer » ouvrent
   la vraie fenêtre d'installation. iPhone : Safari n'a pas de bouton possible, on montre la marche à suivre.
   Rien n'est affiché quand l'app est déjà installée (ouverte depuis son icône). */
import { $, $$ } from './util.js';
import { toast } from './ui/dom.js';

const LATER_KEY = 'vocalise.installLater';
const LATER_DAYS = 14;
let prompt = null;

const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const later = () => { try { return Date.now() - (+localStorage.getItem(LATER_KEY) || 0) < LATER_DAYS * 864e5; } catch (e) { return false; } };

function refresh() {
  const can = !!prompt && !installed();
  $$('[data-install]').forEach((b) => { b.hidden = !can; });
  const ios = isIOS() && !installed();
  $('#hInstall').hidden = later() || !(can || ios);
  $('#hInstTxt').textContent = can
    ? 'Une icône sur ton écran d’accueil : Vocalise s’ouvre en plein écran et marche même sans connexion.'
    : 'Sur iPhone : touche le bouton Partager de Safari, puis « Sur l’écran d’accueil ».';
  $('#helpCard').hidden = installed();
}

async function install() {
  if (!prompt) return;
  const p = prompt;
  prompt = null;
  try {
    await p.prompt();
    const r = await p.userChoice;
    if (r?.outcome !== 'accepted') prompt = null;
  } catch (e) { /* fenêtre refusée par le navigateur */ }
  refresh();
}

export function initInstall() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; refresh(); });
  window.addEventListener('appinstalled', () => { prompt = null; refresh(); toast('Vocalise est installée : retrouve-la sur ton écran d’accueil.'); });
  $$('[data-install]').forEach((b) => { b.onclick = install; });
  $('#hInstNo').onclick = () => { try { localStorage.setItem(LATER_KEY, String(Date.now())); } catch (e) { /* ignoré */ } refresh(); };
  refresh();
}
