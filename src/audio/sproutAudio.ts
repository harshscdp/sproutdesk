export type AmbientSoundKind = 'off' | 'rain' | 'rain_closed' | 'brown';
export type UiClickKind = 'soft' | 'chip' | 'toggle' | 'confirm' | 'reset';

interface AudioEngineNodes {
  ctx: AudioContext;
  masterGain: GainNode;
  ambientSource: AudioBufferSourceNode | null;
  ambientFilter: BiquadFilterNode;
  glassPresenceFilter: BiquadFilterNode;
  glassPresenceGain: GainNode;
  concreteFilter: BiquadFilterNode;
  concreteGain: GainNode;
  ambientGain: GainNode;
}

const BUFFER_SECONDS = 12;
const CROSSFADE_SECONDS = 0.5;

function applyLoopCrossfade(data: Float32Array, sampleRate: number): void {
  const fadeSamples = Math.min(
    Math.floor(sampleRate * CROSSFADE_SECONDS),
    Math.floor(data.length / 2)
  );
  if (fadeSamples <= 0) return;

  for (let i = 0; i < fadeSamples; i += 1) {
    const t = i / fadeSamples;
    const fadeIn = Math.sin(t * Math.PI * 0.5);
    const fadeOut = Math.cos(t * Math.PI * 0.5);
    const tailSample = data[data.length - fadeSamples + i];
    data[i] = data[i] * fadeIn + tailSample * fadeOut;
  }
}

function createBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * BUFFER_SECONDS;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    data[i] = (lastOut + 0.02 * white) / 1.02;
    lastOut = data[i];
    data[i] *= 2.4;
  }
  applyLoopCrossfade(data, ctx.sampleRate);
  return buffer;
}

function createRainNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * BUFFER_SECONDS;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let streamLp = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / ctx.sampleRate;
    const canopySwell = 0.82 + 0.18 * Math.sin(t * Math.PI * 0.25);
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    streamLp = 0.76 * streamLp + 0.24 * white;
    const droplet = Math.random() > 0.9993 ? (Math.random() * 2 - 1) * 0.42 : 0;
    data[i] = ((b0 + b1 + b2 + white * 0.08 + droplet) * 0.52 + streamLp * 0.22) * canopySwell;
  }
  applyLoopCrossfade(data, ctx.sampleRate);
  return buffer;
}

function createClosedWindowRainBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * BUFFER_SECONDS;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lpRoom = 0;
  let streamRunoff = 0;
  let hpState = 0;
  let prevWhite = 0;
  for (let i = 0; i < length; i += 1) {
    const t = i / ctx.sampleRate;
    const gust = 0.84 + 0.16 * Math.sin(t * Math.PI * 0.22);
    const white = Math.random() * 2 - 1;
    // Keep background wash very low so glass taps & pane pings stand out
    lpRoom = 0.9 * lpRoom + 0.1 * white;
    streamRunoff = 0.62 * streamRunoff + 0.38 * white;
    const hp = white - prevWhite + 0.95 * hpState;
    hpState = hp;
    prevWhite = white;
    const spatter = Math.random() > 0.9962 ? (Math.random() * 2 - 1) * 0.55 : 0;
    data[i] = (lpRoom * 0.09 + streamRunoff * 0.16 + hp * 0.34 + spatter) * gust * 0.75;
  }
  applyLoopCrossfade(data, ctx.sampleRate);
  return buffer;
}

export class SproutAudioEngine {
  private nodes: AudioEngineNodes | null = null;
  private kind: AmbientSoundKind = 'off';
  private volume = 0.35;
  private rainTapTimer: ReturnType<typeof setTimeout> | null = null;
  private bufferCache = new Map<Exclude<AmbientSoundKind, 'off'>, AudioBuffer>();

  private getOrCreateBuffer(
    ctx: AudioContext,
    kind: Exclude<AmbientSoundKind, 'off'>
  ): AudioBuffer {
    const cached = this.bufferCache.get(kind);
    if (cached) return cached;
    const buffer =
      kind === 'brown'
        ? createBrownNoiseBuffer(ctx)
        : kind === 'rain_closed'
          ? createClosedWindowRainBuffer(ctx)
          : createRainNoiseBuffer(ctx);
    this.bufferCache.set(kind, buffer);
    return buffer;
  }

  private clearRainTapTimer(): void {
    if (this.rainTapTimer !== null) {
      clearTimeout(this.rainTapTimer);
      this.rainTapTimer = null;
    }
  }

  private scheduleNextRainTap(): void {
    this.clearRainTapTimer();
    const isRain = this.kind === 'rain' || this.kind === 'rain_closed';
    if (!isRain) return;
    const isClosed = this.kind === 'rain_closed';
    const delayMs = isClosed
      ? 75 + Math.floor(Math.random() * 210)
      : 340 + Math.floor(Math.random() * 1150);
    this.rainTapTimer = setTimeout(() => {
      this.rainTapTimer = null;
      const stillRain = this.kind === 'rain' || this.kind === 'rain_closed';
      if (!stillRain || !this.nodes || this.volume <= 0.01) {
        if (stillRain) this.scheduleNextRainTap();
        return;
      }
      const ctx = this.nodes.ctx;
      if (ctx.state === 'running') {
        const now = ctx.currentTime;
        // Concrete sill hits are practically absent (3%) so pane taps dominate
        const isConcreteHit = isClosed && Math.random() < 0.03;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        if (isConcreteHit) {
          const baseFreq = 420 + Math.random() * 260;
          const peak = 0.004 + Math.random() * 0.003;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, now + 0.035);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(peak, now + 0.004);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
          osc.connect(gain);
          gain.connect(this.nodes.concreteFilter);
          osc.start(now);
          osc.stop(now + 0.056);
        } else {
          // Punchy, glassy windowpane droplet pings (2.4-4.6 kHz)
          const baseFreq = isClosed
            ? 2400 + Math.random() * 2200
            : 1550 + Math.random() * 1350;
          const peak = isClosed
            ? 0.036 + Math.random() * 0.026
            : 0.017 + Math.random() * 0.02;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, now);
          osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.84, now + 0.018);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(peak, now + 0.0015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
          osc.connect(gain);
          gain.connect(this.nodes.masterGain);
          osc.start(now);
          osc.stop(now + 0.036);
        }
      }
      this.scheduleNextRainTap();
    }, delayMs);
  }

  private ensureContext(): AudioContext | null {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.nodes) {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = this.volume;
      masterGain.connect(ctx.destination);

      const ambientFilter = ctx.createBiquadFilter();
      ambientFilter.type = 'lowpass';
      ambientFilter.frequency.value = 900;

      const glassPresenceFilter = ctx.createBiquadFilter();
      glassPresenceFilter.type = 'bandpass';
      glassPresenceFilter.frequency.value = 3400;
      glassPresenceFilter.Q.value = 1.15;

      const glassPresenceGain = ctx.createGain();
      glassPresenceGain.gain.value = 0;

      const concreteFilter = ctx.createBiquadFilter();
      concreteFilter.type = 'lowpass';
      concreteFilter.frequency.value = 500;
      concreteFilter.Q.value = 0.8;

      const concreteGain = ctx.createGain();
      concreteGain.gain.value = 0;

      const ambientGain = ctx.createGain();
      ambientGain.gain.value = 0;

      ambientFilter.connect(ambientGain);
      ambientGain.connect(masterGain);

      glassPresenceFilter.connect(glassPresenceGain);
      glassPresenceGain.connect(masterGain);

      concreteFilter.connect(concreteGain);
      concreteGain.connect(masterGain);

      this.nodes = {
        ctx,
        masterGain,
        ambientSource: null,
        ambientFilter,
        glassPresenceFilter,
        glassPresenceGain,
        concreteFilter,
        concreteGain,
        ambientGain
      };
    }

    if (this.nodes.ctx.state === 'suspended') {
      void this.nodes.ctx.resume();
    }
    return this.nodes.ctx;
  }

  public setAmbient(kind: AmbientSoundKind): void {
    this.kind = kind;
    if (kind === 'off') {
      this.clearRainTapTimer();
      if (this.nodes) {
        const now = this.nodes.ctx.currentTime;
        this.nodes.ambientGain.gain.cancelScheduledValues(now);
        this.nodes.ambientGain.gain.setTargetAtTime(0, now, 0.12);
        this.nodes.glassPresenceGain.gain.cancelScheduledValues(now);
        this.nodes.glassPresenceGain.gain.setTargetAtTime(0, now, 0.12);
        this.nodes.concreteGain.gain.cancelScheduledValues(now);
        this.nodes.concreteGain.gain.setTargetAtTime(0, now, 0.12);
        const prevSource = this.nodes.ambientSource;
        if (prevSource) {
          this.nodes.ambientSource = null;
          prevSource.onended = () => {
            prevSource.disconnect();
          };
          try {
            prevSource.stop(now + 0.45);
          } catch {
            // Already stopped
          }
        }
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const nextBuffer = this.getOrCreateBuffer(ctx, kind);

    const nextSource = ctx.createBufferSource();
    nextSource.loop = true;
    nextSource.buffer = nextBuffer;
    nextSource.connect(this.nodes.ambientFilter);
    nextSource.connect(this.nodes.glassPresenceFilter);
    nextSource.connect(this.nodes.concreteFilter);
    nextSource.start(now);

    const prevSource = this.nodes.ambientSource;
    if (prevSource) {
      prevSource.onended = () => {
        prevSource.disconnect();
      };
      try {
        prevSource.stop(now + 0.08);
      } catch {
        // Already stopped
      }
    }
    this.nodes.ambientSource = nextSource;

    const isClosed = kind === 'rain_closed';
    if (kind === 'brown') {
      this.nodes.ambientFilter.type = 'lowpass';
      this.nodes.ambientFilter.frequency.setTargetAtTime(260, now, 0.08);
      this.nodes.ambientFilter.Q.value = 0.9;
      this.nodes.ambientGain.gain.setTargetAtTime(0.55, now, 0.15);
      this.nodes.glassPresenceGain.gain.setTargetAtTime(0, now, 0.12);
      this.nodes.concreteGain.gain.setTargetAtTime(0, now, 0.12);
    } else if (isClosed) {
      // Pane-tap-dominant Closed rain: subdued wash, prominent glass resonance, near-silent sill
      this.nodes.ambientFilter.type = 'bandpass';
      this.nodes.ambientFilter.frequency.setTargetAtTime(1250, now, 0.08);
      this.nodes.ambientFilter.Q.value = 0.65;
      this.nodes.ambientGain.gain.setTargetAtTime(0.11, now, 0.15);

      this.nodes.glassPresenceFilter.frequency.setTargetAtTime(3400, now, 0.08);
      this.nodes.glassPresenceFilter.Q.value = 1.15;
      this.nodes.glassPresenceGain.gain.setTargetAtTime(0.38, now, 0.15);

      this.nodes.concreteFilter.frequency.setTargetAtTime(480, now, 0.08);
      this.nodes.concreteGain.gain.setTargetAtTime(0.015, now, 0.15);
    } else {
      this.nodes.ambientFilter.type = 'bandpass';
      this.nodes.ambientFilter.frequency.setTargetAtTime(1420, now, 0.08);
      this.nodes.ambientFilter.Q.value = 0.4;
      this.nodes.ambientGain.gain.setTargetAtTime(0.38, now, 0.15);
      this.nodes.glassPresenceGain.gain.setTargetAtTime(0, now, 0.12);
      this.nodes.concreteFilter.frequency.setTargetAtTime(420, now, 0.08);
      this.nodes.concreteGain.gain.setTargetAtTime(0.08, now, 0.15);
    }

    if (kind === 'rain' || isClosed) {
      this.scheduleNextRainTap();
    } else {
      this.clearRainTapTimer();
    }
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (!this.nodes) return;
    this.nodes.masterGain.gain.setTargetAtTime(
      this.volume,
      this.nodes.ctx.currentTime,
      0.05
    );
  }

  public playUiClick(kind: UiClickKind = 'soft'): void {
    if (this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

    if (kind === 'chip') {
      // Crisp, light keycap/ceramic tick for presets, intentions & sound pills
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.022);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(gain);
      gain.connect(this.nodes.masterGain);
      osc.start(now);
      osc.stop(now + 0.032);
      return;
    }

    if (kind === 'toggle') {
      // Cozy two-step switch pop for mode tabs & checkboxes
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.026);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
      osc.connect(gain);
      gain.connect(this.nodes.masterGain);
      osc.start(now);
      osc.stop(now + 0.042);
      return;
    }

    if (kind === 'confirm') {
      // Warm ascending micro-chime for +5 min grace, skip break, undo
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.setValueAtTime(880, now + 0.024);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.15, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.nodes.masterGain);
      osc.start(now);
      osc.stop(now + 0.072);
      return;
    }

    if (kind === 'reset') {
      // Soft low wooden thump for Reset
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(112, now + 0.042);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);
      osc.connect(gain);
      gain.connect(this.nodes.masterGain);
      osc.start(now);
      osc.stop(now + 0.058);
      return;
    }

    // 'soft': warm tactile wooden key tap for header & drawer controls
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.02);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
    osc.connect(gain);
    gain.connect(this.nodes.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playDeskTap(kind: 'start' | 'cloche'): void {
    if (this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

    if (kind === 'start') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(this.nodes.masterGain);
      osc.start(now);
      osc.stop(now + 0.065);
      return;
    }

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.nodes.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playBellChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const partials: Array<{ ratio: number; peak: number; decay: number }> = [
      { ratio: 1, peak: 0.22, decay: 2.6 },
      { ratio: 2, peak: 0.09, decay: 1.6 },
      { ratio: 2.756, peak: 0.05, decay: 0.95 }
    ];
    const baseFreq = 528;

    for (const partial of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * partial.ratio, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(partial.peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + partial.decay);

      osc.connect(gain);
      gain.connect(this.nodes.masterGain);
      osc.start(now);
      osc.stop(now + partial.decay + 0.05);
    }
  }

  public getAmbientKind(): AmbientSoundKind {
    return this.kind;
  }

  public playSoftMeow(): void {
    if (this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const formant = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Gentle rising-then-falling pitch contour for a calm, non-piercing meow
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(690, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.28);

    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(1150, now);
    formant.frequency.exponentialRampToValueAtTime(1550, now + 0.11);
    formant.frequency.exponentialRampToValueAtTime(980, now + 0.3);
    formant.Q.value = 2.2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.025, now + 0.19);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(this.nodes.masterGain);

    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playPspsps(): void {
    if (this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.44);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 5600;
    filter.Q.value = 2.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    // Four crisp "ps-ps-ps-ps" sibilant puffs
    for (let i = 0; i < 4; i += 1) {
      const t = now + i * 0.1;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.072);
    }

    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.nodes.masterGain);
    src.start(now);
    src.stop(now + 0.44);
  }

  public playWarmSip(): void {
    if (this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    // 1. Audible warm slurp sweep (bandpass noise rising through liquid formants)
    const len = Math.floor(ctx.sampleRate * 0.32);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(2150, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.3);
    filter.Q.value = 4.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.05);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.nodes.masterGain);
    src.start(now);
    src.stop(now + 0.32);

    // 2. Soft ceramic mug set-down clink right after the sip
    const clink = ctx.createOscillator();
    const clinkGain = ctx.createGain();
    const clinkAt = now + 0.34;
    clink.type = 'sine';
    clink.frequency.setValueAtTime(1720, clinkAt);
    clink.frequency.exponentialRampToValueAtTime(1480, clinkAt + 0.05);
    clinkGain.gain.setValueAtTime(0.0001, clinkAt);
    clinkGain.gain.exponentialRampToValueAtTime(0.11, clinkAt + 0.005);
    clinkGain.gain.exponentialRampToValueAtTime(0.0001, clinkAt + 0.075);

    clink.onended = () => {
      clink.disconnect();
      clinkGain.disconnect();
    };

    clink.connect(clinkGain);
    clinkGain.connect(this.nodes.masterGain);
    clink.start(clinkAt);
    clink.stop(clinkAt + 0.085);
  }

  public playLampSwitch(): void {
    if (this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.018);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

    osc.connect(gain);
    gain.connect(this.nodes.masterGain);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  public playPageTurn(): void {
    if (this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;

    // 1. Soft hardcover lift / spine thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(195, now);
    thud.frequency.exponentialRampToValueAtTime(92, now + 0.055);
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.exponentialRampToValueAtTime(0.18, now + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    thud.onended = () => {
      thud.disconnect();
      thudGain.disconnect();
    };
    thud.connect(thudGain);
    thudGain.connect(this.nodes.masterGain);
    thud.start(now);
    thud.stop(now + 0.08);

    // 2. Crisp two-part paper rustle as the pages fan open and settle
    const len = Math.floor(ctx.sampleRate * 0.34);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750, now + 0.03);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.34);
    filter.Q.value = 1.25;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.setValueAtTime(0.0001, now + 0.03);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.11);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.19);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.nodes.masterGain);
    src.start(now + 0.03);
    src.stop(now + 0.37);
  }

  public dispose(): void {
    this.clearRainTapTimer();
    this.bufferCache.clear();
    if (!this.nodes) return;
    try {
      this.nodes.ambientSource?.stop();
    } catch {
      // Ignore already stopped
    }
    void this.nodes.ctx.close();
    this.nodes = null;
  }
}
