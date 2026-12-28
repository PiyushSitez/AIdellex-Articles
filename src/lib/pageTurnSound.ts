// Plays the uploaded page-turn MP3 with zero latency via a pre-decoded Web Audio buffer
// (with an HTMLAudioElement fallback so it plays smoothly on every desktop & mobile browser).

const PAGE_TURN_AUDIO_URL = '/assets/aistudio/creatorshome-turn-a-page-336933_0e0357e6.mp3';

let sharedCtx: AudioContext | null = null;
let decodedBuffer: AudioBuffer | null = null;
let loadPromise: Promise<AudioBuffer | null> | null = null;
let fallbackAudio: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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

function preloadFallback(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!fallbackAudio) {
    try {
      const audio = new Audio(PAGE_TURN_AUDIO_URL);
      audio.preload = 'auto';
      fallbackAudio = audio;
    } catch {
      return null;
    }
  }
  return fallbackAudio;
}

function ensureBufferLoaded(ctx: AudioContext): Promise<AudioBuffer | null> {
  if (decodedBuffer) return Promise.resolve(decodedBuffer);
  if (loadPromise) return loadPromise;

  loadPromise = fetch(PAGE_TURN_AUDIO_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((arrayBuffer) => ctx.decodeAudioData(arrayBuffer))
    .then((buffer) => {
      decodedBuffer = buffer;
      return buffer;
    })
    .catch(() => {
      loadPromise = null;
      return null;
    });

  return loadPromise;
}

/**
 * Unlocks Web Audio and preloads the MP3 on the first user gesture (required by iOS Safari & Chrome mobile).
 */
export function unlockPageTurnAudio(): void {
  const ctx = getAudioContext();
  if (ctx) {
    void ensureBufferLoaded(ctx);
  }
  preloadFallback();
}

/**
 * Plays the user's exact uploaded page-turn sound effect.
 */
export function playPageTurnSound(options?: { isHardcover?: boolean }): void {
  try {
    const ctx = getAudioContext();
    const isHardcover = Boolean(options?.isHardcover);

    if (ctx && decodedBuffer) {
      const source = ctx.createBufferSource();
      source.buffer = decodedBuffer;
      // Exact original sound for interior pages; subtly deeper weight for hardcover front cover
      source.playbackRate.value = isHardcover ? 0.92 : 1.0;

      const gain = ctx.createGain();
      gain.gain.value = isHardcover ? 0.95 : 0.85;

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    }

    if (ctx) {
      void ensureBufferLoaded(ctx);
    }

    // Immediate fallback while the Web Audio buffer finishes decoding on first flip
    const base = preloadFallback();
    if (base) {
      const clone = base.cloneNode(true) as HTMLAudioElement;
      clone.volume = isHardcover ? 0.95 : 0.85;
      clone.playbackRate = isHardcover ? 0.92 : 1.0;
      void clone.play().catch(() => {});
    }
  } catch {
    // Never interrupt reading if device restricts audio playback
  }
}
