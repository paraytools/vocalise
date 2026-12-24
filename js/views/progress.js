/* Onglet Progrès : minutes, scores, voix, historique, et réglages. */
import { $, esc, dkey } from '../util.js';
import { st, store, save, resetAll } from '../store.js';
import { VOICES, NATURALS } from '../data/music.js';
import { noteName } from '../notes.js';
import { statsHTML } from './home.js';
import { playNotes } from '../audio/synth.js';
import { applyVolume, applyOutput } from '../audio/engine.js';
import { stopMic } from '../audio/mic.js';
import { modal, toast } from '../ui/dom.js';
import { APP_VERSION } from '../version.js';

const KIND = { pitch: 'Justesse', ear: 'Oreille', warm: 'Échauffement', song: 'Chanson', tess: 'Tessiture' };

export function renderProgress() {
  $('#pStats').innerHTML = statsHTML();

  const days = [];
  const d = new Date();
  d.setDate(d.getDate() - 13);
  for (let i = 0; i < 14; i++) { days.push({ l: 'DLMMJVS'[d.getDay()], v: store.data.days[dkey(d)] || 0 }); d.setDate(d.getDate() + 1); }
  const mx = Math.max(10, ...days.map((x) => x.v));
  $('#pDays').innerHTML = days.map((x) => `<div title="${Math.round(x.v)} min"><i class="${x.v ? '' : 'z'}" style="height:${x.v ? Math.max(6, (x.v / mx) * 100) : 3}%"></i><span>${x.l}</span></div>`).join('');

  const g = {};
  store.data.hist.filter((h) => h.s != null).forEach((h) => { (g[h.t] = g[h.t] || []).push(h.s); });
  const ks = Object.keys(g);
  $('#pAvg').innerHTML = ks.length
    ? ks.map((k) => {
      const a = g[k].slice(-10);
      const v = Math.round(a.reduce((x, y) => x + y, 0) / a.length);
      return `<div class="rb"><span>${esc(k)}</span><i><u style="width:${v}%" class="${v >= 70 ? '' : v >= 40 ? 'mid' : 'bad'}"></u></i><em>${v}</em></div>`;
    }).join('')
    : '<p class="desc">Tes scores apparaîtront ici après ta première séance.</p>';

  const v = VOICES[st().voice];
  $('#pVoice').innerHTML = st().measured
    ? `<b>${esc(v ? v.n : '')}</b> · zone de travail ${esc(noteName(st().lo))} – ${esc(noteName(st().hi))}`
    : 'Ta voix n’est pas encore mesurée : les exercices utilisent une zone moyenne.';
  let kb = '';
  for (let m = 40; m <= 84; m++) kb += `<i class="${NATURALS.includes(m % 12) ? '' : 'b'} ${m >= st().lo && m <= st().hi ? 'on' : ''}" title="${esc(noteName(m))}"></i>`;
  $('#pKb').innerHTML = kb;
  $('#pKbl').innerHTML = `<span>${esc(noteName(40))}</span><span>${esc(noteName(60))}</span><span>${esc(noteName(84))}</span>`;
  $('#pTess').textContent = st().measured ? 'Refaire la mesure' : 'Mesurer ma tessiture';

  const hs = store.data.hist.slice(-12).reverse();
  $('#pHist').innerHTML = hs.length
    ? hs.map((h) => `<li><small>${esc(new Date(h.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</small><span>${esc(h.t)} <small>· ${esc(KIND[h.k] || '')}</small></span><b>${h.s != null ? h.s : h.k === 'tess' ? esc(noteName(h.lo) + '–' + noteName(h.hi)) : '✓'}</b></li>`).join('')
    : '<li class="empty"><span class="desc">Aucune séance pour l’instant.</span></li>';

  renderSettings();
}

function renderSettings() {
  $('#sNames').value = st().names;
  $('#sVoice').innerHTML = Object.entries(VOICES).map(([k, x]) => `<option value="${k}">${esc(x.n)} (${esc(noteName(x.lo))}–${esc(noteName(x.hi))})</option>`).join('');
  $('#sVoice').value = st().voice;
  $('#sPhones').checked = !!st().phones;
  $('#sRel').checked = !!st().release;
  $('#sSens').value = st().sens;
  $('#sA4').value = String(st().a4);
  $('#sVol').value = st().vol;
  $('#sTim').value = st().timbre;
  $('#sVer').textContent = 'Vocalise · version ' + APP_VERSION;
  listDevices();
}

async function listDevices() {
  try {
    if (!window.AudioContext || !('setSinkId' in AudioContext.prototype)) $('#sOutL').hidden = true;
    const ds = await navigator.mediaDevices.enumerateDevices();
    const opt = (kind, def) => `<option value="">${def}</option>` + ds
      .filter((d) => d.kind === kind && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications')
      .map((d) => `<option value="${esc(d.deviceId)}">${esc(d.label || 'Appareil sans nom')}</option>`).join('');
    $('#sOut').innerHTML = opt('audiooutput', 'Sortie par défaut');
    $('#sIn').innerHTML = opt('audioinput', 'Micro par défaut');
    $('#sOut').value = st().outId;
    $('#sIn').value = st().inId;
    if ($('#sOut').value !== st().outId) $('#sOut').value = '';
    if ($('#sIn').value !== st().inId) $('#sIn').value = '';
    $('#sDevHint').textContent = ds.some((d) => d.label) ? '' : 'Touche « Détecter mes appareils » pour choisir un micro ou une carte son externe.';
  } catch (e) { /* pas d'accès aux appareils */ }
}

export function testSound() {
  const b = Math.round((st().lo + st().hi) / 2) - 4;
  playNotes([{ m: b, d: 0.45 }, { m: b + 4, d: 0.45 }, { m: b + 7, d: 0.45 }, { m: b + 12, d: 0.9 }], { gap: 0.04 });
}

/** onChange : rafraîchir les écrans qui dépendent des réglages. */
export function bindSettings(onChange) {
  const set = (k, v) => { st()[k] = v; save(); };
  $('#sNames').onchange = (e) => { set('names', e.target.value); onChange(); };
  $('#sVoice').onchange = (e) => {
    const v = VOICES[e.target.value];
    Object.assign(st(), { voice: e.target.value, lo: v.lo, hi: v.hi, measured: true, oct: 0 });
    save();
    onChange();
    toast(`Zone de travail : ${noteName(v.lo)} – ${noteName(v.hi)}`);
  };
  $('#sPhones').onchange = (e) => set('phones', e.target.checked);
  $('#sRel').onchange = (e) => set('release', e.target.checked);
  $('#sSens').onchange = (e) => set('sens', e.target.value);
  $('#sA4').onchange = (e) => set('a4', +e.target.value);
  $('#sVol').onchange = (e) => { set('vol', e.target.value); applyVolume(); testSound(); };
  $('#sTim').onchange = (e) => { set('timbre', e.target.value); testSound(); };
  $('#sSound').onclick = testSound;
  $('#sOut').onchange = (e) => { set('outId', e.target.value); applyOutput(); setTimeout(testSound, 200); };
  $('#sIn').onchange = (e) => { set('inId', e.target.value); stopMic(); toast('Micro changé : il servira au prochain exercice.'); };
  $('#sDet').onclick = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      await listDevices();
      s.getTracks().forEach((t) => t.stop());
      const n = $('#sOut').options.length - 1;
      toast(n ? `${n} ${n > 1 ? 'sorties audio trouvées' : 'sortie audio trouvée'}` : 'Le navigateur ne donne pas la liste des sorties audio.');
    } catch (e) { toast('Autorise le micro pour voir tes appareils.'); }
  };
  $('#sReset').onclick = () => modal(
    '<h3>Effacer mes données ?</h3><p>Ton historique, tes minutes et tes réglages seront supprimés de cet appareil. Impossible de revenir en arrière. Les chansons que tu as ajoutées sont gardées.</p>',
    [{ t: 'Effacer', f: () => { resetAll(); onChange(); toast('Données effacées.'); } }, { t: 'Annuler' }],
  );
  try { navigator.mediaDevices.addEventListener('devicechange', () => { if (!$('#v-prog').hidden) listDevices(); }); } catch (e) { /* ignoré */ }
}
