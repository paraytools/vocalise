/* Mises à jour : à l'ouverture et au retour dans l'app, on compare la version en ligne à celle-ci,
   et on propose de recharger (jamais pendant un exercice). Enregistre aussi le service worker (hors ligne). */
import { $ } from './util.js';
import { APP_VERSION } from './version.js';

const hosted = () => /^https?:$/.test(location.protocol) && !/claude\.ai|claudeusercontent/.test(location.hostname);
let wanted = false;
let lastCheck = 0;

export function showUpdate() {
  if (wanted && $('#stage').hidden) $('#upd').hidden = false;
}

async function check() {
  if (!hosted() || Date.now() - lastCheck < 6e4) return;
  lastCheck = Date.now();
  try {
    const r = await fetch('js/version.js?v=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const m = (await r.text()).match(/APP_VERSION = '([^']+)'/);
    if (m && m[1] !== APP_VERSION) { wanted = true; showUpdate(); }
  } catch (e) { /* hors ligne */ }
}

export function initUpdates() {
  $('#updB').onclick = async () => {
    $('#updB').disabled = true;
    try { const k = await caches.keys(); await Promise.all(k.map((x) => caches.delete(x))); } catch (e) { /* ignoré */ }
    try { const r = await navigator.serviceWorker?.getRegistration(); await r?.update(); } catch (e) { /* ignoré */ }
    location.reload();
  };
  setTimeout(check, 2500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && hosted()) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
