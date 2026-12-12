// BELLHOLLOW sound: everything synthesised with WebAudio — the great bell,
// soft stone footsteps, relic chimes, warden stings. No audio files, no
// network. The context only starts after the player's first gesture.

export class BellAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.stepFlip = false;
  }
  ensure() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }
  tone(freq, { type = 'sine', dur = 0.2, gain = 0.12, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  // The great bell: a struck fundamental with inharmonic partials, long decay.
  bell() {
    this.tone(196, { dur: 2.4, gain: 0.22 });
    this.tone(294, { dur: 1.8, gain: 0.1 });
    this.tone(466, { dur: 1.2, gain: 0.07 });
    this.tone(784, { dur: 0.7, gain: 0.04 });
    this.tone(98, { type: 'triangle', dur: 2.8, gain: 0.12 });
  }
  step() {
    this.stepFlip = !this.stepFlip;
    this.tone(this.stepFlip ? 140 : 118, { type: 'triangle', dur: 0.05, gain: 0.025, slide: -40 });
  }
  relic() { this.tone(1318, { dur: 0.35, gain: 0.1 }); this.tone(1975, { dur: 0.5, gain: 0.07, delay: 0.07 }); }
  key() { [880, 1174, 1568].forEach((f, i) => this.tone(f, { type: 'triangle', dur: 0.3, gain: 0.1, delay: i * 0.08 })); }
  wake() { this.tone(220, { type: 'sawtooth', dur: 0.35, gain: 0.05, slide: 160 }); }
  caught() { this.tone(392, { type: 'sawtooth', dur: 0.5, gain: 0.12, slide: -260 }); this.bell(); }
  noPath() { this.tone(180, { type: 'square', dur: 0.12, gain: 0.04 }); }
  click() { this.tone(660, { type: 'triangle', dur: 0.08, gain: 0.06 }); }
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, { dur: 0.6, gain: 0.1, delay: i * 0.12 })); this.bell(); }
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, { type: 'triangle', dur: 0.55, gain: 0.1, delay: i * 0.16 })); }
  play(eventType) {
    const map = {
      bell: () => this.bell(), step: () => this.step(), relic: () => this.relic(),
      key: () => this.key(), wake: () => this.wake(), caught: () => this.caught(),
      'no-path': () => this.noPath(), win: () => this.win(),
      'lose-time': () => this.lose(),
    };
    if (eventType === 'caught') map.caught();
    else map[eventType]?.();
  }
}
