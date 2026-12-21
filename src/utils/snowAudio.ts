export type SnowClickVariant = 'soft' | 'toggle' | 'primary';

export interface ClickableDescriptor {
  tagName: string;
  role?: string | null;
  disabled?: boolean;
  hasHref?: boolean;
  hasAriaPressed?: boolean;
  hasAriaExpanded?: boolean;
  isPrimary?: boolean;
}

const INTERACTIVE_ROLES = new Set(['button', 'tab', 'radio', 'switch', 'checkbox']);

export function classifyClickDescriptor(desc: ClickableDescriptor): SnowClickVariant | null {
  if (desc.disabled) return null;
  const tag = desc.tagName.toUpperCase();
  const role = desc.role?.toLowerCase() ?? '';
  const isButton = tag === 'BUTTON';
  const isLink = tag === 'A' && Boolean(desc.hasHref);
  const isInteractiveRole = INTERACTIVE_ROLES.has(role);

  if (!isButton && !isLink && !isInteractiveRole) return null;
  if (desc.isPrimary) return 'primary';
  if (
    desc.hasAriaPressed ||
    desc.hasAriaExpanded ||
    role === 'tab' ||
    role === 'radio' ||
    role === 'switch' ||
    role === 'checkbox'
  ) {
    return 'toggle';
  }
  return 'soft';
}

export function classifyClickElement(target: EventTarget | null): SnowClickVariant | null {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return null;
  const el = target.closest(
    'button, a[href], [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"]'
  );
  if (!el) return null;

  const isDisabled =
    (el instanceof HTMLButtonElement && el.disabled) ||
    el.getAttribute('aria-disabled') === 'true';

  const isPrimary =
    el.classList.contains('btn-primary-glow') ||
    el.getAttribute('data-sound') === 'primary';

  return classifyClickDescriptor({
    tagName: el.tagName,
    role: el.getAttribute('role'),
    disabled: isDisabled,
    hasHref: el.tagName === 'A' && el.hasAttribute('href'),
    hasAriaPressed: el.hasAttribute('aria-pressed'),
    hasAriaExpanded: el.hasAttribute('aria-expanded'),
    isPrimary,
  });
}

let sharedCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastPlayAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {
      // Ignore autoplay resume errors
    });
  }
  return sharedCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const durationSec = 0.09;
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Soft snow-like grain noise (smoothed white noise so it sounds powdery, not harsh)
  let prev = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    prev = prev * 0.42 + white * 0.58;
    const envelope = Math.pow(1 - i / length, 1.9);
    data[i] = prev * envelope;
  }
  noiseBuffer = buffer;
  return buffer;
}

/**
 * Plays a very soft, pleasant snowy click sound via Web Audio API.
 * Combines a delicate powdery snow crunch burst with a faint frost chime.
 */
export function playSnowClick(variant: SnowClickVariant = 'soft'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const nowMs = Date.now();
  if (nowMs - lastPlayAt < 38) return;
  lastPlayAt = nowMs;

  const now = ctx.currentTime;
  const jitter = (Math.random() - 0.5) * 0.08;

  // 1. Delicate powdery snow crunch (bandpass filtered noise)
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  const baseCenter = variant === 'primary' ? 3200 : variant === 'toggle' ? 3800 : 2800;
  filter.frequency.setValueAtTime(baseCenter * (1 + jitter), now);
  filter.frequency.exponentialRampToValueAtTime(baseCenter * 0.72, now + 0.055);
  filter.Q.setValueAtTime(variant === 'toggle' ? 2.4 : 1.7, now);

  const noiseGain = ctx.createGain();
  const noisePeak = variant === 'primary' ? 0.05 : variant === 'toggle' ? 0.036 : 0.028;
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.linearRampToValueAtTime(noisePeak, now + 0.004);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

  noiseSrc.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noiseSrc.start(now);
  noiseSrc.stop(now + 0.08);

  // 2. Subtle crystalline frost tick (quiet sine harmonic)
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  const startFreq = variant === 'primary' ? 1480 : variant === 'toggle' ? 1860 : 1240;
  const endFreq = variant === 'primary' ? 1920 : variant === 'toggle' ? 1560 : 1040;
  osc.frequency.setValueAtTime(startFreq * (1 + jitter * 0.6), now);
  osc.frequency.exponentialRampToValueAtTime(endFreq * (1 + jitter * 0.4), now + 0.05);

  const toneGain = ctx.createGain();
  const tonePeak = variant === 'primary' ? 0.022 : variant === 'toggle' ? 0.015 : 0.011;
  toneGain.gain.setValueAtTime(0.0001, now);
  toneGain.gain.linearRampToValueAtTime(tonePeak, now + 0.003);
  toneGain.gain.exponentialRampToValueAtTime(0.0001, now + (variant === 'primary' ? 0.095 : 0.062));

  osc.connect(toneGain);
  toneGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}
