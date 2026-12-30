// All sound is made live with Web Audio; there are no sound files. Only the intro is a recording (js/intro-sound.js).
export class Sound {
  constructor() { this.muted = false; }
  start() {
    if (this.ctx) { this.ctx.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const x = this.ctx = new C(), out = this.out = x.createGain(), comp = x.createDynamicsCompressor(); out.gain.value = this.muted ? 0 : 0.7; out.connect(comp).connect(x.destination);
    const nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = nb;
    const mkNoise = (type, f, q) => { const s = x.createBufferSource(), fl = x.createBiquadFilter(), g = x.createGain(); s.buffer = nb; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(out); s.start(); return { fl, g }; };
    this.wind = mkNoise('bandpass', 700, 0.5); this.skid = mkNoise('bandpass', 1500, 3.5); this.jet = mkNoise('lowpass', 900, 0.7);
    this.eng = x.createGain(); this.eng.gain.value = 0; this.lp = x.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 1.5; this.lp.connect(this.eng).connect(out);
    this.osc = [['sawtooth', 1, 0.5], ['sawtooth', 1.007, 0.4], ['square', 0.5, 0.45], ['triangle', 2, 0.25]].map(([t, m, v]) => { const o = x.createOscillator(), g = x.createGain(); o.type = t; g.gain.value = v; o.connect(g).connect(this.lp); o.start(); return { o, m }; });
  }
  setMuted(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.03); }
  car(c, rpm, throttle, on) {
    if (!this.ctx) return; const t = this.ctx.currentTime, S = (p, v) => p.setTargetAtTime(v, t, 0.04), f = 48 + rpm * 125;
    for (const { o, m } of this.osc) S(o.frequency, f * m);
    S(this.lp.frequency, 350 + rpm * 1500 + throttle * 900); S(this.eng.gain, on ? 0.09 + throttle * 0.09 : 0);
    S(this.wind.g.gain, on ? Math.min(0.12, (c.speed / 80) ** 2 * 0.13) : 0); S(this.skid.g.gain, on && c.drift ? Math.min(0.16, Math.abs(c.slip) * 0.45) : 0); S(this.jet.g.gain, on && c.boosting ? 0.3 : 0);
  }
  beep(f, len = 0.2, v = 0.25) { if (!this.ctx) return; const x = this.ctx, o = x.createOscillator(), g = x.createGain(), t = x.currentTime; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(this.out); o.start(); o.stop(t + len); }
  thump(v) { if (!this.ctx) return; const x = this.ctx, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), t = x.currentTime; s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(Math.min(0.9, v * 0.08), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); s.connect(f).connect(g).connect(this.out); s.start(); s.stop(t + 0.3); }
  tick() { if (!this.ctx) return; const x = this.ctx, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), t = x.currentTime; s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.07); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + 0.12); } // a small rush of air when you move over a tab
  win(good) { (good ? [523, 659, 784, 1047] : [440, 392, 330]).forEach((f, i) => setTimeout(() => this.beep(f, 0.35), i * 150)); }
}
