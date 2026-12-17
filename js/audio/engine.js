/* Contexte audio partagé : sortie son (volume, limiteur doux), choix du haut-parleur, horloge. */
import { st } from '../store.js';
import { now } from '../util.js';

export const VOLUMES = { faible: 0.45, normal: 0.75, fort: 1.1, max: 1.6 };

let AC = null;
let master = null;
let bus = null;
const rebindHooks = [];

/** Accès en lecture au contexte et au bus des notes. */
export const audio = {
  get ctx() { return AC; },
  get bus() { return bus; },
};

function build() {
  // Limiteur doux : évite la saturation sans écraser le son.
  const lim = AC.createDynamicsCompressor();
  lim.threshold.value = -14;
  lim.knee.value = 18;
  lim.ratio.value = 3;
  lim.attack.value = 0.01;
  lim.release.value = 0.3;
  master = AC.createGain();
  master.gain.value = VOLUMES[st().vol] ?? VOLUMES.normal;
  master.connect(lim);
  lim.connect(AC.destination);
  bus = AC.createGain();
  bus.connect(master);
}

function applySink() {
  try { if (AC && AC.setSinkId) AC.setSinkId(st().outId || '').catch(() => {}); } catch (e) { /* non pris en charge */ }
}

/** Contexte audio prêt à jouer (le crée au premier appel, le relance s'il est en pause). */
export function ac() {
  if (!AC) {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    build();
    applySink();
  }
  if (AC.state !== 'running') AC.resume().catch(() => {});
  return AC;
}

export const onRebind = (f) => rebindHooks.push(f);

/** Rouvre la sortie son sur le périphérique actuel : quand le micro s'ouvre, le système peut changer
    de sortie (casque Bluetooth en mode « appel », carte USB…) et l'ancienne devient muette. */
export async function rebind() {
  if (!AC) return;
  try {
    const n = new (window.AudioContext || window.webkitAudioContext)();
    if (n.state !== 'running') {
      try { await Promise.race([n.resume(), new Promise((r) => setTimeout(r, 400))]); } catch (e) { /* refusé */ }
    }
    if (n.state !== 'running') { n.close(); return; }
    const old = AC;
    AC = n;
    build();
    applySink();
    try { old.close(); } catch (e) { /* déjà fermé */ }
    rebindHooks.forEach((f) => f(AC));
  } catch (e) { /* on garde l'ancien contexte */ }
}

/** Heure audio correspondant à un instant de l'horloge de l'app (secondes). */
export const at = (t) => { const c = ac(); return Math.max(c.currentTime, c.currentTime + (t - now())); };

/** Coupe net tout ce qui joue. */
export function silenceBus() {
  if (!AC) return;
  const old = bus;
  try { old.gain.cancelScheduledValues(AC.currentTime); old.gain.setTargetAtTime(0, AC.currentTime, 0.015); } catch (e) { /* ignoré */ }
  setTimeout(() => { try { old.disconnect(); } catch (e) { /* ignoré */ } }, 300);
  bus = AC.createGain();
  bus.connect(master);
}

export function applyVolume() { if (master) master.gain.value = VOLUMES[st().vol] ?? VOLUMES.normal; }
export function applyOutput() { ac(); applySink(); }

try {
  navigator.mediaDevices.addEventListener('devicechange', () => {
    clearTimeout(rebind.t);
    rebind.t = setTimeout(rebind, 600);
  });
} catch (e) { /* pas de mediaDevices (http non sécurisé) */ }
