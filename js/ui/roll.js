/* Portée défilante : lignes des notes, notes attendues (segments), courbe de la voix. */
import { C } from './theme.js';
import { noteName } from '../notes.js';
import { NATURALS } from '../data/music.js';
import { clamp } from '../util.js';

export class Roll {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d');
    this.segs = []; // {t0, t1, m, m2?, syl?, st?, ghost?}
    this.trace = []; // {t, m}
    this.lo = 55;
    this.hi = 72;
    this.win = 5; // secondes visibles
    this.ph = 0.8; // position du « maintenant » (0 à 1)
    this.tol = 30;
    this.target = null;
    this.ref = null;
    this.freeze = null;
    this.devAt = null;
    this.near = false;
    this.playhead = false;
    this.w = 0;
    this.h = 0;
    this.dead = false;
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(canvas);
    this.fit();
  }

  kill() { this.ro.disconnect(); this.dead = true; }

  fit() {
    const r = this.cv.getBoundingClientRect();
    const d = Math.min(2.5, devicePixelRatio || 1);
    if (!r.width) return;
    this.w = r.width;
    this.h = r.height;
    this.cv.width = Math.round(r.width * d);
    this.cv.height = Math.round(r.height * d);
    this.c.setTransform(d, 0, 0, d, 0, 0);
  }

  y(m) { return this.h - 16 - ((m - this.lo) / (this.hi - this.lo)) * (this.h - 32); }
  yc(m) { return clamp(this.y(m), 6, this.h - 6); }
  x(t, T) { return this.w * this.ph + ((t - T) * this.w) / this.win; }

  /** Écart (cents) d'un point de la courbe par rapport à ce qui est attendu, ou null. */
  dev(p) {
    if (this.devAt) return this.devAt(p);
    if (this.target != null) return (p.m - this.target) * 100;
    if (this.near) return (p.m - Math.round(p.m)) * 100;
    return null;
  }

  col(d) {
    if (d == null) return C.segon;
    const a = Math.abs(d);
    return a <= this.tol ? C.ok : a <= this.tol * 2.5 ? C.amb : C.acc;
  }

  /** Agrandit la plage affichée si la voix en sort. */
  follow(m) {
    if (m == null) return;
    if (m < this.lo + 1) this.lo = Math.floor(m) - 2;
    if (m > this.hi - 1) this.hi = Math.ceil(m) + 2;
  }

  draw(T) {
    if (this.dead || !this.w) return;
    if (this.freeze != null) T = this.freeze;
    const { c, w, h } = this;
    const sh = (h - 32) / (this.hi - this.lo);
    c.clearRect(0, 0, w, h);
    c.textBaseline = 'middle';
    c.font = '600 11px Inter,system-ui,sans-serif';

    for (let m = Math.ceil(this.lo); m <= Math.floor(this.hi); m++) {
      const y = this.y(m);
      const pcl = ((m % 12) + 12) % 12;
      if (!NATURALS.includes(pcl)) {
        c.fillStyle = C.lil; c.globalAlpha = 0.55; c.fillRect(0, y - sh / 2, w, sh); c.globalAlpha = 1;
      } else {
        c.strokeStyle = C.line; c.lineWidth = pcl === 0 ? 1.6 : 1;
        c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
        if (sh >= 8 || pcl === 0) { c.fillStyle = C.mut; c.fillText(noteName(m, pcl === 0 || sh >= 11), 6, y - Math.min(8, sh * 0.4)); }
      }
    }

    if (this.target != null) {
      const y1 = this.y(this.target + this.tol / 100);
      const y2 = this.y(this.target - this.tol / 100);
      c.fillStyle = C.ok; c.globalAlpha = 0.16; c.fillRect(0, y1, w, y2 - y1); c.globalAlpha = 1;
      c.strokeStyle = C.ok; c.lineWidth = 2; c.setLineDash([7, 6]);
      c.beginPath(); c.moveTo(0, this.y(this.target)); c.lineTo(w, this.y(this.target)); c.stroke(); c.setLineDash([]);
    }
    if (this.ref != null) {
      const y = this.y(this.ref);
      c.strokeStyle = C.mut; c.lineWidth = 1.5; c.setLineDash([3, 5]);
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.setLineDash([]);
      c.fillStyle = C.mut; c.textAlign = 'right'; c.fillText('départ', w - 8, y - 9); c.textAlign = 'left';
    }

    for (const s of this.segs) {
      const x0 = this.x(s.t0, T);
      const x1 = this.x(s.t1, T);
      if (x1 < 0 || x0 > w) continue;
      const on = T >= s.t0 && T < s.t1;
      c.fillStyle = s.st === 'ok' ? C.ok : s.st === 'mid' ? C.amb : s.st === 'bad' ? C.acc : on ? C.segon : C.seg;
      c.globalAlpha = s.ghost ? 0.45 : 1;
      if (s.m2 != null) {
        c.strokeStyle = c.fillStyle; c.lineWidth = Math.max(7, Math.min(sh * 0.7, 20)); c.lineCap = 'round';
        c.beginPath(); c.moveTo(x0 + 4, this.y(s.m)); c.lineTo(x1 - 4, this.y(s.m2)); c.stroke();
      } else {
        const hh = Math.max(8, Math.min(sh * 0.72, 22));
        const y = this.y(s.m);
        const ww = Math.max(4, x1 - x0 - 3);
        c.beginPath();
        c.roundRect ? c.roundRect(x0 + 1, y - hh / 2, ww, hh, Math.min(hh / 2, ww / 2)) : c.rect(x0 + 1, y - hh / 2, ww, hh);
        c.fill();
        if (s.syl && x1 - x0 > 16) {
          c.fillStyle = C.ink; c.font = '600 12px Inter,system-ui,sans-serif';
          c.fillText(s.syl.replace('~', ''), x0 + 2, y - hh / 2 - 9);
        }
      }
      c.globalAlpha = 1;
    }

    if (this.playhead) {
      c.strokeStyle = C.ink; c.globalAlpha = 0.3; c.lineWidth = 2;
      c.beginPath(); c.moveTo(w * this.ph, 0); c.lineTo(w * this.ph, h); c.stroke(); c.globalAlpha = 1;
    }

    c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    const tmin = T - this.win * this.ph - 0.3;
    let prev = null;
    for (const p of this.trace) {
      if (p.t < tmin) { prev = p; continue; }
      if (p.t > T + 0.02) break;
      if (p.m != null && prev && prev.m != null && p.t - prev.t < 0.15 && Math.abs(p.m - prev.m) < 3) {
        c.strokeStyle = this.col(this.dev(p));
        c.beginPath(); c.moveTo(this.x(prev.t, T), this.yc(prev.m)); c.lineTo(this.x(p.t, T), this.yc(p.m)); c.stroke();
      }
      prev = p;
    }

    const L = this.trace[this.trace.length - 1];
    if (L && L.m != null && this.freeze == null && T - L.t < 0.2) {
      const x = this.x(L.t, T);
      const y = this.yc(L.m);
      c.fillStyle = this.col(this.dev(L));
      c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill();
      c.strokeStyle = C.card; c.lineWidth = 2.5; c.stroke();
      c.font = '700 13px Inter,system-ui,sans-serif';
      const lb = noteName(L.m);
      c.fillStyle = C.ink;
      c.fillText(lb, x - c.measureText(lb).width - 14, y < 24 ? y + 18 : y - 16);
    }
  }
}
