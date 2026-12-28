// Lightweight procedural Web Audio synthesizer for realistic book page-turn sound effects.
// Zero external audio files, zero network latency, works smoothly on desktop & mobile.

let sharedCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }

  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }

  return sharedCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }

  // Generate 1.2s of gently filtered organic pink-ish paper noise once and reuse forever
  const length = Math.floor(ctx.sampleRate * 1.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    b3 = 0.85 * b3 + white * 0.07;
    const pink = (b0 + b1 + b2 + b3 + white * 0.24) * 0.85;
    data[i] = Math.max(-1, Math.min(1, pink));
  }

  sharedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Unlocks Web Audio on the first user gesture (required by iOS Safari & mobile Chrome).
 */
export function unlockPageTurnAudio(): void {
  const ctx = getAudioContext();
  if (ctx) getNoiseBuffer(ctx);
}

/**
 * Plays a soft, realistic paper rustle or weightier hardcover turn sound.
 */
export function playPageTurnSound(options?: { isHardcover?: boolean }): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const buffer = getNoiseBuffer(ctx);
    const now = ctx.currentTime;
    const isHardcover = Boolean(options?.isHardcover);
    const jitter = 0.92 + Math.random() * 0.16; // natural slight variation each turn

    // Random offset inside noise buffer so consecutive flips never sound identical
    const startOffset = Math.random() * Math.max(0.05, buffer.duration - 0.55);

    if (isHardcover) {
      // Layer 1: soft deep cover thud/hinge movement
      const bodySrc = ctx.createBufferSource();
      bodySrc.buffer = buffer;

      const bodyFilter = ctx.createBiquadFilter();
      bodyFilter.type = 'lowpass';
      bodyFilter.frequency.setValueAtTime(520 * jitter, now);
      bodyFilter.frequency.exponentialRampToValueAtTime(190, now + 0.28);

      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(0.18, now + 0.035);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      bodySrc.connect(bodyFilter);
      bodyFilter.connect(bodyGain);
      bodyGain.connect(ctx.destination);
      bodySrc.start(now, startOffset, 0.34);

      // Layer 2: light cloth/paper crease brush
      const brushSrc = ctx.createBufferSource();
      brushSrc.buffer = buffer;

      const brushFilter = ctx.createBiquadFilter();
      brushFilter.type = 'bandpass';
      brushFilter.Q.setValueAtTime(1.1, now);
      brushFilter.frequency.setValueAtTime(1250 * jitter, now);
      brushFilter.frequency.exponentialRampToValueAtTime(2100 * jitter, now + 0.1);
      brushFilter.frequency.exponentialRampToValueAtTime(900, now + 0.26);

      const brushGain = ctx.createGain();
      brushGain.gain.setValueAtTime(0.0001, now);
      brushGain.gain.linearRampToValueAtTime(0.09, now + 0.05);
      brushGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

      brushSrc.connect(brushFilter);
      brushFilter.connect(brushGain);
      brushGain.connect(ctx.destination);
      brushSrc.start(now, (startOffset + 0.2) % (buffer.duration - 0.35), 0.3);
      return;
    }

    // Soft interior paper turn — Phase 1: crisp lift & air sweep
    const sweepSrc = ctx.createBufferSource();
    sweepSrc.buffer = buffer;

    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.Q.setValueAtTime(1.35, now);
    sweepFilter.frequency.setValueAtTime(1750 * jitter, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(3250 * jitter, now + 0.065);
    sweepFilter.frequency.exponentialRampToValueAtTime(1180 * jitter, now + 0.24);

    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.0001, now);
    sweepGain.gain.linearRampToValueAtTime(0.11, now + 0.042);
    sweepGain.gain.exponentialRampToValueAtTime(0.025, now + 0.14);
    sweepGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);

    sweepSrc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(ctx.destination);
    sweepSrc.start(now, startOffset, 0.28);

    // Phase 2: delicate paper settle whisper as the page lays down
    const settleStart = now + 0.095;
    const settleSrc = ctx.createBufferSource();
    settleSrc.buffer = buffer;

    const settleFilter = ctx.createBiquadFilter();
    settleFilter.type = 'bandpass';
    settleFilter.Q.setValueAtTime(0.95, settleStart);
    settleFilter.frequency.setValueAtTime(920 * jitter, settleStart);
    settleFilter.frequency.exponentialRampToValueAtTime(520 * jitter, settleStart + 0.15);

    const settleGain = ctx.createGain();
    settleGain.gain.setValueAtTime(0.0001, settleStart);
    settleGain.gain.linearRampToValueAtTime(0.055, settleStart + 0.028);
    settleGain.gain.exponentialRampToValueAtTime(0.0008, settleStart + 0.16);

    settleSrc.connect(settleFilter);
    settleFilter.connect(settleGain);
    settleGain.connect(ctx.destination);
    settleSrc.start(settleStart, (startOffset + 0.31) % (buffer.duration - 0.22), 0.19);
  } catch {
    // Never interrupt reading if device restricts Web Audio
  }
}
