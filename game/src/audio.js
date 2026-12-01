// NOVA DRIFT — audio.js
// All sound is synthesised with WebAudio: no audio files, no network.
// A tiny step sequencer plays a quiet bass pulse under the game; every
// effect is one short oscillator or filtered-noise burst.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicOn = false;
    this.step = 0;
    this.stepTimer = 0;
    // A minor-key bass line that loops under play; one note per step.
    this.bassLine = [55, 0, 55, 65.41, 0, 49, 0, 58.27, 55, 0, 55, 65.41, 73.42, 0, 65.41, 49];
  }

  /** Create the context on the first user gesture; browsers block audio before one. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  tone(freq, duration, type, volume, slideTo) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration, volume, lowpass) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  shoot() { this.tone(880, 0.07, 'square', 0.10, 440); }
  explode(big) {
    this.noise(big ? 0.45 : 0.25, big ? 0.35 : 0.22, big ? 900 : 1400);
    this.tone(big ? 160 : 220, 0.3, 'sawtooth', 0.16, 40);
  }
  pickup() { this.tone(660, 0.08, 'sine', 0.14, 990); this.tone(990, 0.1, 'sine', 0.10, 1320); }
  graze() { this.tone(1320, 0.05, 'triangle', 0.08, 1760); }
  hit() {
    this.noise(0.4, 0.4, 700);
    this.tone(110, 0.5, 'sawtooth', 0.3, 30);
  }
  dash() { this.noise(0.16, 0.16, 2400); }
  waveClear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.16), i * 70);
    });
  }
  gameOver() {
    [392, 311.13, 233.08, 155.56].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.4, 'sawtooth', 0.14), i * 160);
    });
  }

  /** Advance the bass sequencer; call once per frame with the frame's dt. */
  musicTick(dt) {
    if (!this.ctx || !this.musicOn) return;
    this.stepTimer += dt;
    const stepLength = 0.24;
    while (this.stepTimer >= stepLength) {
      this.stepTimer -= stepLength;
      const freq = this.bassLine[this.step % this.bassLine.length];
      this.step += 1;
      if (freq > 0) this.tone(freq, 0.22, 'triangle', 0.10);
    }
  }
}
