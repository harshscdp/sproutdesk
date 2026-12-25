export type AmbientSoundKind = 'off' | 'rain' | 'brown';

interface AudioEngineNodes {
  ctx: AudioContext;
  masterGain: GainNode;
  ambientSource: AudioBufferSourceNode;
  ambientFilter: BiquadFilterNode;
  ambientGain: GainNode;
}

const BUFFER_SECONDS = 4;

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
  return buffer;
}

function createRainNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * BUFFER_SECONDS;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    const droplet = Math.random() > 0.9992 ? (Math.random() * 2 - 1) * 0.45 : 0;
    data[i] = (b0 + b1 + b2 + white * 0.08 + droplet) * 0.55;
  }
  return buffer;
}

export class SproutAudioEngine {
  private nodes: AudioEngineNodes | null = null;
  private kind: AmbientSoundKind = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

      const ambientGain = ctx.createGain();
      ambientGain.gain.value = 0;

      const ambientSource = ctx.createBufferSource();
      ambientSource.loop = true;
      ambientSource.buffer = createRainNoiseBuffer(ctx);
      ambientSource.connect(ambientFilter);
      ambientFilter.connect(ambientGain);
      ambientGain.connect(masterGain);
      ambientSource.start();

      this.nodes = { ctx, masterGain, ambientSource, ambientFilter, ambientGain };
    }

    if (this.nodes.ctx.state === 'suspended') {
      void this.nodes.ctx.resume();
    }
    return this.nodes.ctx;
  }

  public setAmbient(kind: AmbientSoundKind): void {
    this.kind = kind;
    if (kind === 'off') {
      if (this.nodes) {
        const now = this.nodes.ctx.currentTime;
        this.nodes.ambientGain.gain.cancelScheduledValues(now);
        this.nodes.ambientGain.gain.setTargetAtTime(0, now, 0.12);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    const nextBuffer =
      kind === 'brown' ? createBrownNoiseBuffer(ctx) : createRainNoiseBuffer(ctx);

    const nextSource = ctx.createBufferSource();
    nextSource.loop = true;
    nextSource.buffer = nextBuffer;
    nextSource.connect(this.nodes.ambientFilter);
    nextSource.start(now);

    try {
      this.nodes.ambientSource.stop(now + 0.08);
    } catch {
      // Already stopped
    }
    this.nodes.ambientSource = nextSource;

    this.nodes.ambientFilter.type = kind === 'brown' ? 'lowpass' : 'bandpass';
    this.nodes.ambientFilter.frequency.setTargetAtTime(
      kind === 'brown' ? 320 : 1250,
      now,
      0.08
    );
    this.nodes.ambientFilter.Q.value = kind === 'brown' ? 0.7 : 0.45;
    this.nodes.ambientGain.gain.setTargetAtTime(
      kind === 'brown' ? 0.5 : 0.35,
      now,
      0.15
    );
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

  public playBellChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.nodes) return;

    const now = ctx.currentTime;
    // Three-partial bell chime (fundamental + 2x octave + ~2.76x metallic partial)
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

  public dispose(): void {
    if (!this.nodes) return;
    try {
      this.nodes.ambientSource.stop();
    } catch {
      // Ignore already stopped
    }
    void this.nodes.ctx.close();
    this.nodes = null;
  }
}
