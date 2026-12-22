// Tiny original WebAudio bleeps. Created only after a user gesture; silent in screenshots.
export class SoundBank {
  constructor() { this.ctx = null; }
  wake() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, seconds = 0.12, type = 'sine', gain = 0.05, slide = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), amp = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + seconds);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + seconds + 0.02);
  }
  pickup() { this.tone(880, .1, 'triangle', .06, 440); }
  boost() { this.tone(220, .35, 'sawtooth', .035, 660); }
  spin() { this.tone(620, .4, 'square', .03, -480); }
  count(final) { this.tone(final ? 1046 : 523, final ? .35 : .16, 'triangle', .07); }
  finish() { [523,659,784,1046].forEach((f,i) => setTimeout(() => this.tone(f,.22,'triangle',.06), i*130)); }
}
