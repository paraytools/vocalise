/* Micro : ouverture, fermeture pendant les notes jouées (si demandé), lecture de la hauteur chantée. */
import { ac, audio, onRebind, rebind } from './engine.js';
import { yin, PitchTracker } from './pitch.js';
import { st } from '../store.js';
import { now } from '../util.js';
import { MIC_SENS } from '../data/music.js';
import { a4 } from '../notes.js';

let stream = null;
let analyser = null;
let buf = null;
let wanted = false;
let reopenT = 0;
let gateUntil = 0;
let lastRead = 0;
let lastPitch = null;
let lastRms = 0;
let floor = 0;
let pending = false;
const tracker = new PitchTracker();

/** Vrai pendant l'ouverture du micro (fenêtre d'autorisation affichée, démarrage du flux). */
export const micPending = () => pending;

/** Attend que le micro envoie vraiment du son : sur Android, les premières centaines de millisecondes
    après l'autorisation sont souvent muettes. Faux si rien n'arrive (par ex. son de l'app pas encore débloqué). */
export async function waitSignal(ms = 1500) {
  const t0 = performance.now();
  const b = new Float32Array(2048);
  while (analyser && performance.now() - t0 < ms) {
    analyser.getFloatTimeDomainData(b);
    let e = 0;
    for (let i = 0; i < b.length; i += 4) e += Math.abs(b[i]);
    if (e > 1e-4) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

/** Voix simulée (mode démo, adresse terminée par #demo). */
export const sim = { on: false, active: false, m: 66 };

function connect(s) {
  const c = audio.ctx;
  const src = c.createMediaStreamSource(s);
  analyser = c.createAnalyser();
  analyser.fftSize = 2048;
  src.connect(analyser);
  buf = new Float32Array(analyser.fftSize);
}
onRebind(() => { if (stream) connect(stream); });

export async function startMic(reopen = false) {
  if (analyser) return true;
  pending = true;
  try {
    ac();
    const s = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false, noiseSuppression: false, autoGainControl: false,
        ...(st().inId ? { deviceId: { ideal: st().inId } } : {}),
      },
    });
    stream = s;
    wanted = true;
    if (!reopen) await rebind();
    if (!analyser) connect(s);
    if (!reopen) await waitSignal();
    return true;
  } catch (e) {
    return false;
  } finally {
    pending = false;
  }
}

function release() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  analyser = null;
}

export function stopMic() {
  wanted = false;
  clearTimeout(reopenT);
  release();
  tracker.reset();
}

export const micOpen = () => !!analyser;
export const hasInput = () => sim.on || !!analyser;

/** Pendant qu'une note est jouée (jusqu'à tEnd), on ignore le micro pour ne pas détecter le haut-parleur.
    Avec l'option « couper le micro », on le ferme vraiment puis on le rouvre. */
export function gate(tEnd) {
  if (st().phones) return;
  gateUntil = Math.max(gateUntil, tEnd + 0.25);
  if (st().release && wanted) {
    release();
    clearTimeout(reopenT);
    reopenT = setTimeout(() => { if (wanted && !stream) startMic(true); }, Math.max(0, (tEnd - now()) * 1000 + 60));
  }
}
export const resetGate = () => { gateUntil = 0; floor = 0; };

/** Niveau du micro (RMS) à la dernière mesure, même pendant un gate : sert à mesurer ce que le haut-parleur
    renvoie dans le micro. */
export const micLevel = () => lastRms;

/** Pendant qu'un guide joue sur le haut-parleur : on ignore tout son qui n'est pas nettement plus fort que
    le guide entendu seul (sinon le piano serait pris pour ta voix). 0 pour désactiver. */
export function setFloor(rms) { floor = rms; }

function measure(t) {
  if (sim.on) return sim.active ? sim.m + (Math.random() - 0.5) * 0.08 : null;
  if (!analyser) return null;
  analyser.getFloatTimeDomainData(buf);
  let e = 0;
  for (let i = buf.length - 1024; i < buf.length; i++) e += buf[i] * buf[i];
  lastRms = Math.sqrt(e / 1024);
  const ref = a4();
  const r = yin(buf, audio.ctx.sampleRate, { minRms: MIC_SENS[st().sens] ?? MIC_SENS.normale, prefHz: tracker.prefHz(t, ref) });
  return tracker.push(t, r, ref);
}

/** Hauteur chantée en MIDI (fractionnaire), ou null s'il n'y a pas de voix. Mesure au plus toutes les 20 ms. */
export function readPitch(t) {
  if (!sim.on && !analyser) return null;
  if (t - lastRead >= 0.02) { lastRead = t; lastPitch = measure(t); }
  if (t < gateUntil) return null;
  return floor && !sim.on && lastRms < floor ? null : lastPitch;
}
