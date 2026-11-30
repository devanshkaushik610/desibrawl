(function (global) {
  "use strict";

  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureCtx() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    tone(freqStart, freqEnd, duration, type = "triangle", gainPeak = 0.16) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    noise(duration, filterFreq = 900, gainPeak = 0.18) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const len = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = filterFreq;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }

    jump() {
      this.tone(240, 520, 0.11, "sine", 0.1);
    }

    dodge() {
      this.tone(560, 220, 0.12, "triangle", 0.11);
    }

    pickup() {
      this.tone(420, 880, 0.14, "sine", 0.14);
    }

    throwWeapon() {
      this.tone(360, 170, 0.1, "sawtooth", 0.09);
    }

    hit() {
      this.noise(0.08, 1600, 0.18);
      this.tone(220, 75, 0.09, "square", 0.12);
    }

    heavyHit() {
      this.noise(0.18, 1100, 0.28);
      this.tone(180, 42, 0.22, "sawtooth", 0.22);
    }

    ko() {
      this.noise(0.45, 700, 0.34);
      this.tone(320, 40, 0.45, "sawtooth", 0.24);
    }

    victory() {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => {
        setTimeout(() => this.tone(n, n * 1.01, 0.24, "triangle", 0.15), idx * 95);
      });
    }
  }

  global.BrawlAudio = new SoundFX();
})(window);
