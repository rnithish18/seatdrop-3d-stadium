/**
 * Lightweight synthesized Web Audio API stadium roar + bass drop + horn stab.
 * Sound stays OFF by default and requires explicit user toggle.
 */
class StadiumAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private stopTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.28;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public triggerGoalRoar(durationSec = 4.2) {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;

    this.stopAll();
    const now = ctx.currentTime;

    // 1. Filtered pink-noise crowd roar swelling & echoing in bowl
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const out = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      out[i] = (b0 + b1 + b2 + white * 0.04) * 0.7;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.5);
    filter.frequency.exponentialRampToValueAtTime(760, now + durationSec);
    filter.Q.value = 0.75;

    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.001, now);
    roarGain.gain.linearRampToValueAtTime(0.95, now + 0.35);
    roarGain.gain.setValueAtTime(0.85, now + durationSec * 0.65);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(roarGain);
    roarGain.connect(this.master);
    noise.start(now);

    // 2. Festival bass drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    subGain.gain.setValueAtTime(0.65, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 1.0);

    // 3. Double stadium horn stab
    [0, 0.36].forEach((offset) => {
      const horn = ctx.createOscillator();
      const horn2 = ctx.createOscillator();
      const hFilter = ctx.createBiquadFilter();
      const hGain = ctx.createGain();
      horn.type = 'sawtooth';
      horn2.type = 'sawtooth';
      horn.frequency.value = 233.08; // Bb3
      horn2.frequency.value = 293.66; // D4
      hFilter.type = 'lowpass';
      hFilter.frequency.value = 1100;
      hGain.gain.setValueAtTime(0.001, now + offset);
      hGain.gain.linearRampToValueAtTime(0.2, now + offset + 0.04);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);
      horn.connect(hFilter);
      horn2.connect(hFilter);
      hFilter.connect(hGain);
      hGain.connect(this.master!);
      horn.start(now + offset);
      horn2.start(now + offset);
      horn.stop(now + offset + 0.3);
      horn2.stop(now + offset + 0.3);
    });

    this.stopTimer = window.setTimeout(() => {
      this.stopTimer = null;
    }, durationSec * 1000);
  }

  /** Synthesized cricket crowd chant rhythm (dhol pulse + claps + crowd swell). Off by default. */
  public triggerCricketChant(durationSec = 3.6) {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    this.stopAll();
    const now = ctx.currentTime;

    // 4-beat stadium clap / chant pulse
    const beatOffsets = [0, 0.36, 0.72, 1.08, 1.65, 2.01, 2.37, 2.73];
    for (const off of beatOffsets) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'triangle';
      kick.frequency.setValueAtTime(140, now + off);
      kick.frequency.exponentialRampToValueAtTime(48, now + off + 0.14);
      kGain.gain.setValueAtTime(0.001, now + off);
      kGain.gain.linearRampToValueAtTime(0.55, now + off + 0.01);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.18);
      kick.connect(kGain);
      kGain.connect(this.master);
      kick.start(now + off);
      kick.stop(now + off + 0.2);
    }

    // Filtered crowd cheer swell
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const out = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      out[i] = (Math.random() * 2 - 1) * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(1550, now + durationSec * 0.45);
    filter.frequency.exponentialRampToValueAtTime(850, now + durationSec);
    filter.Q.value = 1.05;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.65, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(now);

    this.stopTimer = window.setTimeout(() => {
      this.stopTimer = null;
    }, durationSec * 1000);
  }

  /** Synthesized festival drop stab for Live Shows (off by default). */
  public triggerShowPulse(theme: 'edm' | 'bollywood' | 'regional' = 'edm') {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    this.stopAll();
    const now = ctx.currentTime;
    const freqs =
      theme === 'edm'
        ? [130.81, 196.0, 261.63, 311.13]
        : theme === 'bollywood'
          ? [146.83, 220.0, 277.18, 329.63]
          : [130.81, 164.81, 196.0, 293.66];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.value = f;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(2100, now + 0.25);
      filter.frequency.exponentialRampToValueAtTime(600, now + 1.4);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master!);
      osc.start(now);
      osc.stop(now + 1.55);
    });
  }

  public stopAll() {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(0.28, now);
    }
  }
}

export const stadiumAudio = new StadiumAudio();
