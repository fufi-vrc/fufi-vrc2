export type FoxMode = 'idle' | 'walk' | 'sit' | 'grabbed' | 'airborne' | 'happy';

export interface PlatformRect {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface PointerSample {
  x: number;
  y: number;
  time: number;
}

export interface FoxPhysicsState {
  x: number; // Horizontal center in document coordinates
  y: number; // Bottom (paws) y in document coordinates
  vx: number;
  vy: number;
  facing: 1 | -1;
  mode: FoxMode;
  platformId: string | null;
  modeTimer: number;
  animTime: number;
  squash: number; // > 0 briefly after landing for squash-and-stretch
  rotation: number; // Degrees tilt while airborne or grabbed
  spinRate: number; // Degrees/sec for very fast throws
  happyTimer: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface StepResult {
  landed: boolean;
  bounced: boolean;
  impactSpeed: number;
  landedPlatformId: string | null;
}

export const FOX_WIDTH = 56;
export const FOX_HEIGHT = 44;
export const FOX_HALF_WIDTH = FOX_WIDTH / 2;
export const GRAVITY = 2150;
export const MAX_THROW_SPEED = 1850;
export const EDGE_MARGIN = 24;

export function clamp(value: number, min: number, max: number): number {
  if (min > max) return min;
  return Math.max(min, Math.min(max, value));
}

export function computeThrowVelocity(
  samples: readonly PointerSample[],
  now: number
): { vx: number; vy: number } {
  if (samples.length < 2) {
    return { vx: 0, vy: 0 };
  }

  // Use samples within the last 100ms for responsive, accurate flick release
  const cutoff = now - 100;
  let start = samples[0];
  for (let i = samples.length - 1; i >= 0; i--) {
    start = samples[i];
    if (samples[i].time <= cutoff) {
      break;
    }
  }

  const end = samples[samples.length - 1];
  const dtSec = (end.time - start.time) / 1000;
  if (dtSec < 0.008) {
    return { vx: 0, vy: 0 };
  }

  const rawVx = (end.x - start.x) / dtSec;
  const rawVy = (end.y - start.y) / dtSec;
  const speed = Math.hypot(rawVx, rawVy);

  if (speed <= MAX_THROW_SPEED) {
    return { vx: rawVx, vy: rawVy };
  }

  const scale = MAX_THROW_SPEED / speed;
  return {
    vx: rawVx * scale,
    vy: rawVy * scale,
  };
}

export function findLandingPlatform(
  prevY: number,
  nextY: number,
  x: number,
  platforms: readonly PlatformRect[],
  halfFootWidth = 14
): PlatformRect | null {
  if (nextY < prevY) {
    return null;
  }

  let best: PlatformRect | null = null;
  for (const p of platforms) {
    const width = p.right - p.left;
    if (width < 48) continue;

    const minX = p.left + Math.min(halfFootWidth, width * 0.2);
    const maxX = p.right - Math.min(halfFootWidth, width * 0.2);
    if (x < minX || x > maxX) continue;

    // Crossed the top edge from above (with tiny tolerance for jitter)
    if (prevY <= p.top + 8 && nextY >= p.top) {
      if (!best || p.top < best.top) {
        best = p;
      }
    }
  }

  return best;
}

export function computeJumpVelocity(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): { vx: number; vy: number } {
  const dx = toX - fromX;
  const dy = toY - fromY;
  // Choose flight time proportional to horizontal distance and vertical drop/rise
  const dist = Math.hypot(dx, dy);
  const flightTime = clamp(0.36 + dist / 950, 0.36, 0.72);
  const vx = dx / flightTime;
  const vy = (dy - 0.5 * GRAVITY * flightTime * flightTime) / flightTime;
  return {
    vx: clamp(vx, -850, 850),
    vy: clamp(vy, -1250, -240),
  };
}

export function pickJumpTarget(
  current: PlatformRect,
  foxX: number,
  platforms: readonly PlatformRect[],
  randValue: number
): { platform: PlatformRect; targetX: number } | null {
  const candidates = platforms.filter((p) => {
    if (p.id === current.id) return false;
    if (p.right - p.left < 68) return false;
    const centerX = (p.left + p.right) / 2;
    const dx = Math.abs(centerX - foxX);
    const dy = p.top - current.top;
    return dx <= 440 && dy >= -220 && dy <= 340;
  });

  if (candidates.length === 0) return null;
  const idx = Math.min(
    candidates.length - 1,
    Math.floor(clamp(randValue, 0, 0.9999) * candidates.length)
  );
  const chosen = candidates[idx];
  const margin = Math.min(EDGE_MARGIN + 12, (chosen.right - chosen.left) * 0.25);
  const targetX = clamp(foxX, chosen.left + margin, chosen.right - margin);
  return { platform: chosen, targetX };
}

export function stepAirborneFox(
  state: FoxPhysicsState,
  dt: number,
  platforms: readonly PlatformRect[],
  bounds: WorldBounds
): StepResult {
  const clampedDt = Math.min(dt, 0.05);
  const prevY = state.y;

  // Exponential air damping independent of frame rate
  const drag = Math.pow(0.55, clampedDt);
  state.vx *= drag;
  state.vy += GRAVITY * clampedDt;

  state.x += state.vx * clampedDt;
  state.y += state.vy * clampedDt;

  if (Math.abs(state.vx) > 22) {
    state.facing = state.vx >= 0 ? 1 : -1;
  }

  let bounced = false;
  let landed = false;
  let impactSpeed = 0;
  let landedPlatformId: string | null = null;

  // Left/right viewport wall bounce
  const leftLimit = bounds.minX + FOX_HALF_WIDTH;
  const rightLimit = bounds.maxX - FOX_HALF_WIDTH;
  if (state.x < leftLimit) {
    state.x = leftLimit;
    state.vx = Math.abs(state.vx) * 0.68;
    state.facing = 1;
    state.spinRate = -state.spinRate * 0.6;
    bounced = true;
    impactSpeed = Math.max(impactSpeed, Math.abs(state.vx));
  } else if (state.x > rightLimit) {
    state.x = rightLimit;
    state.vx = -Math.abs(state.vx) * 0.68;
    state.facing = -1;
    state.spinRate = -state.spinRate * 0.6;
    bounced = true;
    impactSpeed = Math.max(impactSpeed, Math.abs(state.vx));
  }

  // Ceiling bounce
  const topLimit = bounds.minY + FOX_HEIGHT;
  if (state.y < topLimit && state.vy < 0) {
    state.y = topLimit;
    impactSpeed = Math.max(impactSpeed, Math.abs(state.vy));
    state.vy = Math.abs(state.vy) * 0.55;
    bounced = true;
  }

  // One-way panel landing (only when falling downward)
  if (state.vy >= 0) {
    const platform = findLandingPlatform(prevY, state.y, state.x, platforms);
    if (platform) {
      impactSpeed = state.vy;
      state.y = platform.top;

      if (state.vy > 480) {
        // Energetic bounce on top of panel
        state.vy = -state.vy * 0.28;
        state.vx *= 0.68;
        state.squash = 1;
        state.spinRate *= 0.4;
        bounced = true;
      } else {
        // Clean landing on panel
        state.vy = 0;
        state.vx *= 0.25;
        state.mode = 'idle';
        state.platformId = platform.id;
        state.modeTimer = 0.55;
        state.squash = Math.min(1, impactSpeed / 460);
        state.rotation = 0;
        state.spinRate = 0;
        landed = true;
        landedPlatformId = platform.id;
      }
    }
  }

  // Floor bounce if missed all panels
  if (!landed && state.y >= bounds.maxY) {
    state.y = bounds.maxY;
    impactSpeed = Math.max(impactSpeed, Math.abs(state.vy));
    if (state.vy > 300) {
      state.vy = -state.vy * 0.42;
      state.vx *= 0.72;
      state.squash = 1;
      state.spinRate *= 0.5;
      bounced = true;
    } else {
      state.vy = 0;
      state.vx = 0;
      state.mode = 'idle';
      state.platformId = null;
      state.modeTimer = 0.45;
      state.squash = 0.7;
      state.rotation = 0;
      state.spinRate = 0;
      landed = true;
    }
  }

  // Update visual tilt/spin while still airborne
  if (state.mode === 'airborne') {
    if (Math.abs(state.spinRate) > 20) {
      state.rotation = (state.rotation + state.spinRate * clampedDt) % 360;
    } else {
      const targetTilt = clamp((state.vy / 900) * 18 * state.facing, -24, 24);
      state.rotation += (targetTilt - state.rotation) * Math.min(1, clampedDt * 12);
    }
  }

  return { landed, bounced, impactSpeed, landedPlatformId };
}

export function stepGroundedFox(
  state: FoxPhysicsState,
  dt: number,
  platform: PlatformRect | null,
  allPlatforms: readonly PlatformRect[],
  rand: () => number = Math.random
): void {
  const clampedDt = Math.min(dt, 0.05);
  state.animTime += clampedDt;
  state.squash = Math.max(0, state.squash - clampedDt * 6.5);
  state.rotation += (0 - state.rotation) * Math.min(1, clampedDt * 16);

  if (state.happyTimer > 0) {
    state.happyTimer = Math.max(0, state.happyTimer - clampedDt);
    if (state.happyTimer === 0 && state.mode === 'happy') {
      state.mode = 'idle';
      state.modeTimer = 0.5;
    }
    return;
  }

  // If grounded on viewport floor with no panel, jump onto nearest platform shortly
  if (!platform) {
    state.modeTimer -= clampedDt;
    if (state.modeTimer <= 0 && allPlatforms.length > 0) {
      const nearest = allPlatforms.reduce((best, p) => {
        const bestDist = Math.hypot((best.left + best.right) / 2 - state.x, best.top - state.y);
        const curDist = Math.hypot((p.left + p.right) / 2 - state.x, p.top - state.y);
        return curDist < bestDist ? p : best;
      }, allPlatforms[0]);

      const margin = Math.min(EDGE_MARGIN + 10, (nearest.right - nearest.left) * 0.25);
      const targetX = clamp(state.x, nearest.left + margin, nearest.right - margin);
      const jump = computeJumpVelocity(state.x, state.y, targetX, nearest.top);
      state.vx = jump.vx;
      state.vy = jump.vy;
      state.facing = state.vx >= 0 ? 1 : -1;
      state.mode = 'airborne';
      state.platformId = null;
      state.spinRate = 0;
    }
    return;
  }

  // Keep fox resting cleanly on top of current platform (handles layout/hover shifts)
  state.y = platform.top;
  const width = platform.right - platform.left;
  const margin = Math.min(EDGE_MARGIN, width * 0.2);
  const minX = platform.left + margin;
  const maxX = platform.right - margin;

  state.modeTimer -= clampedDt;

  if (state.mode === 'walk') {
    const walkSpeed = 58;
    state.x += state.facing * walkSpeed * clampedDt;

    if (state.x <= minX || state.x >= maxX) {
      state.x = clamp(state.x, minX, maxX);

      // Chance to hop to an adjacent panel when reaching an edge!
      if (rand() < 0.42) {
        const jumpTarget = pickJumpTarget(platform, state.x, allPlatforms, rand());
        if (jumpTarget) {
          const jump = computeJumpVelocity(
            state.x,
            state.y,
            jumpTarget.targetX,
            jumpTarget.platform.top
          );
          state.vx = jump.vx;
          state.vy = jump.vy;
          state.facing = state.vx >= 0 ? 1 : -1;
          state.mode = 'airborne';
          state.platformId = null;
          state.spinRate = 0;
          return;
        }
      }

      // Otherwise turn around or pause to sit/sniff
      state.facing = state.x <= minX ? 1 : -1;
      if (rand() < 0.45) {
        state.mode = 'sit';
        state.modeTimer = 1.6 + rand() * 2.1;
      } else {
        state.mode = 'idle';
        state.modeTimer = 0.5 + rand() * 0.8;
      }
      return;
    }

    if (state.modeTimer <= 0) {
      const roll = rand();
      if (roll < 0.38) {
        state.mode = 'sit';
        state.modeTimer = 1.8 + rand() * 2.2;
      } else if (roll < 0.58) {
        const jumpTarget = pickJumpTarget(platform, state.x, allPlatforms, rand());
        if (jumpTarget) {
          const jump = computeJumpVelocity(
            state.x,
            state.y,
            jumpTarget.targetX,
            jumpTarget.platform.top
          );
          state.vx = jump.vx;
          state.vy = jump.vy;
          state.facing = state.vx >= 0 ? 1 : -1;
          state.mode = 'airborne';
          state.platformId = null;
          state.spinRate = 0;
          return;
        }
        state.mode = 'idle';
        state.modeTimer = 0.8 + rand() * 1.1;
      } else {
        state.mode = 'idle';
        state.modeTimer = 0.7 + rand() * 1.2;
      }
    }
  } else {
    // 'idle' or 'sit'
    state.x = clamp(state.x, minX, maxX);
    if (state.modeTimer <= 0) {
      if (rand() < 0.28) {
        state.facing = state.facing === 1 ? -1 : 1;
      }
      state.mode = 'walk';
      state.modeTimer = 1.8 + rand() * 2.8;
    }
  }
}
