// audio.js — every sound the game makes, synthesized live with WebAudio.
// No audio files are shipped: a kick is a filtered thump, a whistle is two
// detuned square waves, the crowd is looped noise that swells on a goal.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.crowdGain = null;
    this.crowdSource = null;
    this.muted = false;
  }

  // Browsers only let audio start after a gesture, so the first click or
  // keypress calls this; until then every play method is a silent no-op.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.startCrowdBed();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.ctx.suspend().catch(() => {});
    if (!this.muted && this.ctx) void this.ctx.resume();
    return this.muted;
  }

  // A bed of filtered noise at low volume, so the ground never feels dead.
  startCrowdBed() {
    const ctx = this.ctx;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    this.crowdGain = ctx.createGain();
    this.crowdGain.gain.value = 0.018;
    source.connect(filter).connect(this.crowdGain).connect(ctx.destination);
    source.start();
    this.crowdSource = source;
  }

  setCrowdExcitement(level) {
    // level 0..1: the bed rises and brightens as the match heats up.
    if (!this.crowdGain || !this.ctx) return;
    const target = 0.015 + level * 0.05;
    this.crowdGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  thump(strength) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(48, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.35 * strength, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  }

  whistle(blasts) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    for (let b = 0; b < blasts; b++) {
      const start = ctx.currentTime + b * 0.28;
      for (const freq of [2350, 2480]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.07, start + 0.02);
        gain.gain.setValueAtTime(0.07, start + 0.18);
        gain.gain.linearRampToValueAtTime(0.0001, start + 0.24);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.26);
      }
    }
  }

  cheer(seconds) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const swell = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * swell * 0.6;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.4;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  // A short rising horn for a goal, three notes stacked like a vuvuzela.
  goalHorn() {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    for (const freq of [220, 277, 330]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.05, ctx.currentTime + 0.7);
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    }
  }

  click() {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }
}
