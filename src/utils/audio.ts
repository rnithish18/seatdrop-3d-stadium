/**
 * Synthesized Web Audio API sound engine for SEATDROP (zero copyrighted audio).
 * - Sound defaults to ON for first-time visitors, persisted in localStorage.
 * - Unlocked on the user's "TAP TO ENTER" gesture (or mute toggle click).
 * - Master gain + DynamicsCompressor limiter keeps volume comfortable with no clipping.
 * - Fades out cleanly on Skip and auto-suspends when the browser tab is hidden.
 */

const SOUND_STORAGE_KEY = 'seatdrop_sound_enabled';

export function loadSoundPreference(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === '0') return false;
    if (raw === '1') return true;
  } catch {
    // ignore storage errors
  }
  return true; // ON by default for first-time visitors
}

export function saveSoundPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

class StadiumAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private activeTimers = new Set<number>();
  private unlocked = false;
  private muted = !loadSoundPreference();
  private visibilityBound = false;
  private readonly baseVolume = 0.3;

  private bindVisibility() {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        if (this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      } else if (this.unlocked && !this.muted && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    });
  }

  private ensureContext(fromGesture = false): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!fromGesture && this.muted) return null;
    this.bindVisibility();
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0.0001 : this.baseVolume;

        this.limiter = this.ctx.createDynamicsCompressor();
        this.limiter.threshold.value = -10;
        this.limiter.knee.value = 18;
        this.limiter.ratio.value = 10;
        this.limiter.attack.value = 0.003;
        this.limiter.release.value = 0.12;

        this.master.connect(this.limiter);
        this.limiter.connect(this.ctx.destination);
      }
      if (fromGesture) {
        this.unlocked = true;
      }
      if (document.hidden) return this.ctx;
      if (this.ctx.state === 'suspended' && (fromGesture || this.unlocked) && !this.muted) {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): boolean {
    const ctx = this.ensureContext(true);
    if (!ctx || !this.master) return false;
    this.unlocked = true;
    if (!this.muted) {
      const now = ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.baseVolume, now);
      if (ctx.state === 'suspended' && !document.hidden) {
        void ctx.resume().catch(() => {});
      }
    }
    return true;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    saveSoundPreference(!muted);
    if (!this.ctx || !this.master) {
      if (!muted) this.ensureContext(true);
      return;
    }
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    if (muted) {
      this.clearTimers();
      this.master.gain.setTargetAtTime(0.0001, now, 0.04);
      if (this.ctx.state === 'running') {
        const t = window.setTimeout(() => {
          this.activeTimers.delete(t);
          if (this.muted && this.ctx?.state === 'running') {
            void this.ctx.suspend().catch(() => {});
          }
        }, 160);
        this.activeTimers.add(t);
      }
    } else {
      this.unlocked = true;
      if (this.ctx.state === 'suspended' && !document.hidden) {
        void this.ctx.resume().catch(() => {});
      }
      this.master.gain.setTargetAtTime(this.baseVolume, now, 0.03);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private clearTimers() {
    this.activeTimers.forEach((id) => window.clearTimeout(id));
    this.activeTimers.clear();
  }

  public schedule(fn: () => void, delayMs: number) {
    const id = window.setTimeout(() => {
      this.activeTimers.delete(id);
      if (this.muted || document.hidden) return;
      fn();
    }, delayMs);
    this.activeTimers.add(id);
  }

  private makeNoiseBuffer(ctx: AudioContext, durationSec: number, pink = false): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2 + white * 0.04) * 0.68;
      } else {
        out[i] = white * 0.6;
      }
    }
    return buf;
  }

  private ready(): { ctx: AudioContext; master: GainNode } | null {
    if (this.muted || !this.unlocked || (typeof document !== 'undefined' && document.hidden)) {
      return null;
    }
    const ctx = this.ensureContext(false);
    if (!ctx || !this.master) return null;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setValueAtTime(this.baseVolume, ctx.currentTime);
    return { ctx, master: this.master };
  }

  /** Soft UI click tick for interactive buttons */
  public playUiClick() {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.028);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.038);
  }

  /** Deep lub-dub stadium heartbeat */
  public playHeartbeat(intensity = 1) {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;
    [
      { off: 0, startF: 68, endF: 34, amp: 0.68 * intensity, dur: 0.19 },
      { off: 0.21, startF: 58, endF: 30, amp: 0.45 * intensity, dur: 0.16 },
    ].forEach((b) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.startF, now + b.off);
      osc.frequency.exponentialRampToValueAtTime(b.endF, now + b.off + b.dur);
      g.gain.setValueAtTime(0.001, now + b.off);
      g.gain.linearRampToValueAtTime(b.amp, now + b.off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + b.off + b.dur);
      osc.connect(g);
      g.connect(master);
      osc.start(now + b.off);
      osc.stop(now + b.off + b.dur + 0.02);
    });
  }

  /** Heavy stadium floodlight breaker thud */
  public playFloodlightThud(step = 0) {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(115 + step * 10, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.45, now + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    sub.connect(sg);
    sg.connect(master);
    sub.start(now);
    sub.stop(now + 0.27);

    // Subtle electric relay snap
    const noise = ctx.createBufferSource();
    noise.buffer = this.makeNoiseBuffer(ctx, 0.06, false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + step * 260;
    bp.Q.value = 2.0;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(master);
    noise.start(now);
  }

  /** Perforated paper ticket rip */
  public playTicketRip() {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;
    const dur = 0.42;
    const noise = ctx.createBufferSource();
    noise.buffer = this.makeNoiseBuffer(ctx, dur, false);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.exponentialRampToValueAtTime(4200, now + dur);
    bp.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.48, now + 0.05);
    g.gain.setValueAtTime(0.42, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(bp);
    bp.connect(g);
    g.connect(master);
    noise.start(now);
  }

  /** Crisp word impact hit for headline reveal */
  public playWordHit(step = 0) {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;
    const baseFreqs = [196, 246.94, 329.63];
    const f = baseFreqs[step % baseFreqs.length];

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(f * 0.65, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.16);
    sg.gain.setValueAtTime(0.4, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    sub.connect(sg);
    sg.connect(master);
    sub.start(now);
    sub.stop(now + 0.22);

    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.value = f * 2;
    pg.gain.setValueAtTime(0.001, now);
    pg.gain.linearRampToValueAtTime(0.16, now + 0.01);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    ping.connect(pg);
    pg.connect(master);
    ping.start(now);
    ping.stop(now + 0.26);
  }

  /** Wooden cricket bat crack */
  public playBatCrack() {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.makeNoiseBuffer(ctx, 0.09, false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1480, now);
    bp.frequency.exponentialRampToValueAtTime(720, now + 0.07);
    bp.Q.value = 3.2;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.85, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(master);
    noise.start(now);

    const knock = ctx.createOscillator();
    const kg = ctx.createGain();
    knock.type = 'triangle';
    knock.frequency.setValueAtTime(520, now);
    knock.frequency.exponentialRampToValueAtTime(160, now + 0.055);
    kg.gain.setValueAtTime(0.55, now);
    kg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    knock.connect(kg);
    kg.connect(master);
    knock.start(now);
    knock.stop(now + 0.075);
  }

  /** Football goal net whoosh + referee pea-whistle */
  public playGoalNetAndWhistle() {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;

    // Net thump & rustle
    const netNoise = ctx.createBufferSource();
    netNoise.buffer = this.makeNoiseBuffer(ctx, 0.35, true);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);
    lp.frequency.exponentialRampToValueAtTime(320, now + 0.32);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.65, now + 0.025);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    netNoise.connect(lp);
    lp.connect(ng);
    ng.connect(master);
    netNoise.start(now);

    // Referee trilled whistle shortly after ball hits net
    const wStart = now + 0.28;
    const wDur = 0.55;
    const whistle = ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(2860, wStart);
    whistle.frequency.linearRampToValueAtTime(2740, wStart + wDur);

    const trill = ctx.createOscillator();
    const trillGain = ctx.createGain();
    trill.type = 'sine';
    trill.frequency.value = 34;
    trillGain.gain.value = 55;
    trill.connect(trillGain);
    trillGain.connect(whistle.frequency);

    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.001, wStart);
    wg.gain.linearRampToValueAtTime(0.22, wStart + 0.03);
    wg.gain.setValueAtTime(0.2, wStart + wDur - 0.1);
    wg.gain.exponentialRampToValueAtTime(0.001, wStart + wDur);
    whistle.connect(wg);
    wg.connect(master);
    whistle.start(wStart);
    trill.start(wStart);
    whistle.stop(wStart + wDur + 0.02);
    trill.stop(wStart + wDur + 0.02);
  }

  /** Countdown pulse for 3-2-1 live show drop */
  public playCountdownBeat(num: number) {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;
    const pitch = num === 3 ? 220 : num === 2 ? 261.63 : 329.63;

    const kick = ctx.createOscillator();
    const kg = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(140, now);
    kick.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    kg.gain.setValueAtTime(0.55, now);
    kg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    kick.connect(kg);
    kg.connect(master);
    kick.start(now);
    kick.stop(now + 0.24);

    const tone = ctx.createOscillator();
    const tg = ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.value = pitch;
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.22, now + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    tone.connect(tg);
    tg.connect(master);
    tone.start(now);
    tone.stop(now + 0.3);
  }

  /** Festival bass drop + crowd burst */
  public playBassDrop(durationSec = 1.6) {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.85);
    sg.gain.setValueAtTime(0.75, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    sub.connect(sg);
    sg.connect(master);
    sub.start(now);
    sub.stop(now + durationSec + 0.04);

    [130.81, 196, 261.63].forEach((f) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(320, now);
      lp.frequency.exponentialRampToValueAtTime(2200, now + 0.22);
      lp.frequency.exponentialRampToValueAtTime(480, now + durationSec);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(lp);
      lp.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + durationSec + 0.04);
    });

    this.playCrowdRoar(Math.min(2.6, durationSec + 1.0), 0.48);
  }

  /** Filtered pink-noise crowd roar */
  public playCrowdRoar(durationSec = 2.8, volume = 0.72) {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.makeNoiseBuffer(ctx, durationSec, true);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + durationSec * 0.25);
    filter.frequency.exponentialRampToValueAtTime(760, now + durationSec);
    filter.Q.value = 0.78;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.32, durationSec * 0.2));
    gain.gain.setValueAtTime(volume * 0.85, now + durationSec * 0.62);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    noise.start(now);
  }

  public triggerGoalRoar(durationSec = 4.2) {
    const r = this.ready();
    if (!r) return;
    this.playCrowdRoar(durationSec, 0.85);
    const { ctx, master } = r;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    sub.connect(subGain);
    subGain.connect(master);
    sub.start(now);
    sub.stop(now + 1.0);

    [0, 0.36].forEach((offset) => {
      const horn = ctx.createOscillator();
      const horn2 = ctx.createOscillator();
      const hFilter = ctx.createBiquadFilter();
      const hGain = ctx.createGain();
      horn.type = 'sawtooth';
      horn2.type = 'sawtooth';
      horn.frequency.value = 233.08;
      horn2.frequency.value = 293.66;
      hFilter.type = 'lowpass';
      hFilter.frequency.value = 1100;
      hGain.gain.setValueAtTime(0.001, now + offset);
      hGain.gain.linearRampToValueAtTime(0.16, now + offset + 0.04);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);
      horn.connect(hFilter);
      horn2.connect(hFilter);
      hFilter.connect(hGain);
      hGain.connect(master);
      horn.start(now + offset);
      horn2.start(now + offset);
      horn.stop(now + offset + 0.3);
      horn2.stop(now + offset + 0.3);
    });
  }

  public triggerCricketChant(durationSec = 3.6) {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
    const now = ctx.currentTime;
    const beatOffsets = [0, 0.36, 0.72, 1.08, 1.65, 2.01, 2.37, 2.73];
    for (const off of beatOffsets) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'triangle';
      kick.frequency.setValueAtTime(140, now + off);
      kick.frequency.exponentialRampToValueAtTime(48, now + off + 0.14);
      kGain.gain.setValueAtTime(0.001, now + off);
      kGain.gain.linearRampToValueAtTime(0.45, now + off + 0.01);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.18);
      kick.connect(kGain);
      kGain.connect(master);
      kick.start(now + off);
      kick.stop(now + off + 0.2);
    }
    this.playCrowdRoar(durationSec, 0.55);
  }

  public triggerShowPulse(theme: 'edm' | 'bollywood' | 'regional' = 'edm') {
    const r = this.ready();
    if (!r) return;
    const { ctx, master } = r;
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
      gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 1.55);
    });
  }

  /** Smooth fade-out on Skip / intro stop */
  public fadeOutAndStop(fadeSec = 0.28) {
    this.clearTimers();
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, Math.max(0.03, fadeSec * 0.35));
    const restore = window.setTimeout(() => {
      this.activeTimers.delete(restore);
      if (this.master && this.ctx && !this.muted) {
        this.master.gain.setValueAtTime(this.baseVolume, this.ctx.currentTime);
      }
    }, Math.ceil(fadeSec * 1000) + 80);
    this.activeTimers.add(restore);
  }

  public stopAll() {
    this.fadeOutAndStop(0.12);
  }
}

export const stadiumAudio = new StadiumAudio();
