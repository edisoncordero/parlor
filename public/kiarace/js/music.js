// Kia Quiz Race — background music. Two playlists set by the admin (Music tab): 'lobby' for the waiting
// screens and results, 'race' for the countdown and the race. A track marked 'both' is in both.
// Browsers only start audio after a tap, so play() is retried on the next tap if it was blocked.
const KEY = 'kiaMusic';

export class Music {
  constructor({ volume = 0.8 } = {}) {
    this.el = new Audio(); this.el.preload = 'auto'; this.el.crossOrigin = 'anonymous'; this.el.playsInline = true;
    this.el.addEventListener('ended', () => this.next());
    this.el.addEventListener('error', () => { if (this.mode) setTimeout(() => this.next(), 500); });
    this.tracks = []; this.mode = null; this.idx = 0; this.blocked = false; this.gain = null;
    this.on = localStorage.getItem(KEY) !== 'off'; this.vol = volume; this.el.volume = volume;
    this.listeners = new Set();
    const retry = () => { if (this.blocked) this.play(); };
    addEventListener('pointerdown', retry, true); addEventListener('keydown', retry, true);
    this.ready = fetch('/api/kiarace/music').then(r => r.json()).then(t => this.setTracks(t)).catch(() => { });
  }
  /** Route through Web Audio (phones: mixes with the engine sound and lets iOS change the volume). */
  attach(ctx, bus) {
    if (this.gain || !ctx) return;
    try { const src = ctx.createMediaElementSource(this.el); this.gain = ctx.createGain(); this.gain.gain.value = 1; src.connect(this.gain); this.gain.connect(bus || ctx.destination); this.el.volume = 1; } catch (e) { console.warn('music routing', e); }
  }
  list(mode = this.mode) { return this.tracks.filter(t => t.slot === mode || t.slot === 'both'); }
  setTracks(tracks) {
    const cur = this.el.dataset.id; this.tracks = Array.isArray(tracks) ? tracks : [];
    const L = this.list(); if (!this.mode) return this.emit();
    const i = L.findIndex(t => t.id === cur);
    if (i >= 0) this.idx = i; else { this.idx = 0; this.load(); this.play(); }
    this.emit();
  }
  /** Switch playlist ('lobby' | 'race' | null to stop). Starts from the first track of the new list. */
  setMode(mode) {
    if (mode === this.mode) return; this.mode = mode; this.idx = 0;
    if (!mode) { this.el.pause(); return this.emit(); }
    this.fadeTo(0, 400, () => { this.load(); this.play(); this.fadeTo(1, 600); });
  }
  load() { const L = this.list(); if (!L.length) { this.el.pause(); this.el.removeAttribute('src'); delete this.el.dataset.id; return; } const t = L[this.idx % L.length]; if (this.el.dataset.id !== t.id) { this.el.src = t.url; this.el.dataset.id = t.id; } }
  play() {
    if (!this.on || !this.mode || !this.list().length) { this.el.pause(); return; }
    if (!this.el.src) this.load();
    const p = this.el.play(); this.blocked = false;
    if (p && p.catch) p.catch(() => { this.blocked = true; this.emit(); }).then(() => this.emit());
  }
  next() { this.idx++; this.el.dataset.id = ''; this.load(); this.play(); }
  toggle(on = !this.on) { this.on = on; localStorage.setItem(KEY, on ? 'on' : 'off'); on ? this.play() : this.el.pause(); this.emit(); }
  fadeTo(v, ms, done) {
    cancelAnimationFrame(this.fadeRaf); const from = this.level ?? 1, t0 = performance.now();
    const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); this.setLevel(from + (v - from) * k); if (k < 1) this.fadeRaf = requestAnimationFrame(step); else done && done(); };
    if (this.el.paused) { this.setLevel(v); done && done(); } else step();
  }
  setLevel(l) { this.level = l; if (this.gain) this.gain.gain.value = l; else this.el.volume = Math.max(0, Math.min(1, l * this.vol)); }
  get playing() { return !this.el.paused && this.on; }
  get title() { const t = this.list().find(t => t.id === this.el.dataset.id); return t ? t.name : ''; }
  onChange(fn) { this.listeners.add(fn); }
  emit() { for (const f of this.listeners) try { f(this); } catch { } }
}
