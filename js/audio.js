// Gentle Web Audio API sound effects + generative cozy lo-fi chord loop

class CozyAudio {
  constructor() {
    this.ctx = null;
    this.musicPlaying = false;
    this.loopTimer = null;
    this.chordIndex = 0;
    this.masterGain = null;
    this._bindLifecycle();
  }

  _bindLifecycle() {
    const stopNow = () => {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
      if (this.masterGain && this.ctx) {
        try {
          this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
        } catch {}
      }
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopNow();
      } else if (this.musicPlaying) {
        this._ensureCtx();
        if (this.masterGain && this.ctx) {
          this.masterGain.gain.setValueAtTime(1, this.ctx.currentTime);
        }
        clearInterval(this.loopTimer);
        this.loopTimer = setInterval(() => this._playNextChord(), 2800);
      }
    });

    window.addEventListener('pagehide', () => {
      this.musicPlaying = false;
      stopNow();
      if (this.ctx) {
        this.ctx.close().catch(() => {});
        this.ctx = null;
        this.masterGain = null;
      }
    });

    window.addEventListener('beforeunload', stopNow);
  }

  _ensureCtx() {
    if (document.hidden) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _out() {
    return this.masterGain || this.ctx?.destination;
  }

  playPop(freq = 520) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playWater() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    [440, 554, 659, 784, 880].forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.18, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(this._out());
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  playBubbles() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    [320, 480, 620, 740, 920].forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.08);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain).connect(this._out());
      osc.start(now);
      osc.stop(now + 0.11);
    });
  }

  playHeart() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const now = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain).connect(this._out());
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  playRomance() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    // Soft dreamy major-9th harp arpeggio
    [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const now = ctx.currentTime + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      osc.connect(gain).connect(this._out());
      osc.start(now);
      osc.stop(now + 0.68);
    });
  }

  playLamp() {
    this.playPop(340);
  }

  playMeow() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.34);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain).connect(this._out());
    osc.start(now);
    osc.stop(now + 0.38);
  }

  playPurr() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 277, 330].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.06, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.25);
      osc.connect(gain).connect(this._out());
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.26);
    });
  }

  setMusic(enabled) {
    if (enabled === this.musicPlaying) return;
    this.musicPlaying = enabled;
    if (enabled) {
      if (document.hidden) return;
      const ctx = this._ensureCtx();
      if (this.masterGain && ctx) {
        this.masterGain.gain.setValueAtTime(1, ctx.currentTime);
      }
      this._playNextChord();
      this.loopTimer = setInterval(() => this._playNextChord(), 2800);
    } else {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  _playNextChord() {
    if (!this.musicPlaying || document.hidden) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 164.81, 196.0, 246.94],
    ];
    const chord = chords[this.chordIndex % chords.length];
    this.chordIndex++;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, now);
    filter.connect(this._out());

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      gain.gain.linearRampToValueAtTime(0.045, now + idx * 0.045 + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.65);
      osc.connect(gain).connect(filter);
      osc.start(now + idx * 0.045);
      osc.stop(now + 2.7);
    });
  }
}

export const cozyAudio = new CozyAudio();
