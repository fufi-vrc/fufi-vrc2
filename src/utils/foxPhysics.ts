export type FoxMode =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'sleep'
  | 'grabbed'
  | 'airborne'
  | 'happy'
  | 'scoop'
  | 'throw';

export interface SnowZone {
  startRatio: number;
  endRatio: number;
}

export interface PlatformRect {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  snowZones?: readonly SnowZone[];
}

export interface PointerSample {
  x: number;
  y: number;
  time: number;
}

export type FoxGoal =
  | {
      kind: 'travel';
      targetPlatformId: string;
      launchX: number;
      landingX: number;
      thenSnow: boolean;
    }
  | {
      kind: 'fetch_snow';
      targetX: number;
    };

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
  goal: FoxGoal | null;
  snowCooldown: number;
  sleepCooldown: number;
  snortCooldown: number;
  dropIgnoreId: string | null;
  dropIgnoreTimer: number;
  throwPending: boolean;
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

export interface GroundStepResult {
  spawnedSnowball: boolean;
  scoopedSnow: boolean;
  snortPhrase: string | null;
}

const FOX_SNORT_PHRASES = ['Фыр-фыр!', 'Фыр~', 'Фыр!', 'Хмф..'] as const;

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

export function parseSnowZones(raw: string | undefined): SnowZone[] {
  if (!raw) return [];
  const zones: SnowZone[] = [];
  for (const part of raw.split(',')) {
    const [aStr, bStr] = part.trim().split('-');
    const a = Number(aStr);
    const b = Number(bStr);
    if (Number.isFinite(a) && Number.isFinite(b) && b > a) {
      zones.push({
        startRatio: clamp(a, 0.02, 0.96),
        endRatio: clamp(b, 0.04, 0.98),
      });
    }
  }
  return zones;
}

export function pickSnowTargetX(
  platform: PlatformRect,
  randValue: number
): number | null {
  const zones = platform.snowZones;
  if (!zones || zones.length === 0) return null;

  const width = platform.right - platform.left;
  const margin = Math.min(EDGE_MARGIN, width * 0.2);
  const minX = platform.left + margin;
  const maxX = platform.right - margin;
  if (maxX <= minX) return null;

  const zoneIdx = Math.min(
    zones.length - 1,
    Math.floor(clamp(randValue, 0, 0.9999) * zones.length)
  );
  const zone = zones[zoneIdx];
  const frac = 0.2 + ((randValue * 7.31) % 1) * 0.6;
  const rawX =
    platform.left +
    width * (zone.startRatio + (zone.endRatio - zone.startRatio) * frac);
  return clamp(rawX, minX, maxX);
}

export function computeThrowVelocity(
  samples: readonly PointerSample[],
  now: number
): { vx: number; vy: number } {
  if (samples.length < 2) {
    return { vx: 0, vy: 0 };
  }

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
  halfFootWidth = 14,
  ignorePlatformId: string | null = null
): PlatformRect | null {
  if (nextY < prevY) {
    return null;
  }

  let best: PlatformRect | null = null;
  for (const p of platforms) {
    if (ignorePlatformId && p.id === ignorePlatformId) continue;

    const width = p.right - p.left;
    if (width < 48) continue;

    const minX = p.left + Math.min(halfFootWidth, width * 0.2);
    const maxX = p.right - Math.min(halfFootWidth, width * 0.2);
    if (x < minX || x > maxX) continue;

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

  let vy: number;
  let flightTime: number;

  if (dy > 20) {
    // Hopping/dropping down onto a lower panel: tiny graceful pop up, then clean drop!
    const hUp = 14;
    vy = -Math.sqrt(2 * GRAVITY * hUp);
    const tUp = -vy / GRAVITY;
    const hDown = dy + hUp;
    const tDown = Math.sqrt((2 * hDown) / GRAVITY);
    flightTime = clamp(tUp + tDown, 0.24, 0.9);
  } else {
    // Horizontal hop or jumping up onto a higher panel
    const clearance = dy < -180 ? 14 : 40;
    const apexY = Math.min(fromY, toY) - clearance;
    const hUp = Math.max(22, fromY - apexY);
    const hDown = Math.max(12, toY - apexY);
    vy = clamp(-Math.sqrt(2 * GRAVITY * hUp), -1540, -240);
    const tUp = -vy / GRAVITY;
    const tDown = Math.sqrt((2 * hDown) / GRAVITY);
    flightTime = clamp(tUp + tDown, 0.34, 1.05);
  }

  // Compensate for horizontal air drag (0.55^t) so landingX hits target cleanly
  const dragIntegral = (Math.pow(0.55, flightTime) - 1) / Math.log(0.55);
  const vx = clamp(dx / Math.max(0.2, dragIntegral), -960, 960);

  return { vx, vy };
}

export function planSmartJumpGoal(
  current: PlatformRect,
  foxX: number,
  platforms: readonly PlatformRect[],
  randValue: number,
  preferSnow = false,
  viewportRange?: { top: number; bottom: number }
): Extract<FoxGoal, { kind: 'travel' }> | null {
  const curMargin = Math.min(EDGE_MARGIN, (current.right - current.left) * 0.2);
  const curMinX = current.left + curMargin;
  const curMaxX = current.right - curMargin;

  const candidates = platforms.filter((p) => {
    if (p.id === current.id) return false;
    if (p.right - p.left < 68) return false;
    if (viewportRange) {
      if (p.top < viewportRange.top + 36 || p.top > viewportRange.bottom - 24) {
        return false;
      }
    }
    const nearestX = clamp(foxX, p.left, p.right);
    const horizDist = Math.abs(nearestX - foxX);
    const dy = p.top - current.top;
    return horizDist <= 540 && dy >= -520 && dy <= 560;
  });

  if (candidates.length === 0) return null;

  const snowCandidates = preferSnow
    ? candidates.filter((p) => p.snowZones && p.snowZones.length > 0)
    : [];
  const pool = snowCandidates.length > 0 ? snowCandidates : candidates;

  const idx = Math.min(
    pool.length - 1,
    Math.floor(clamp(randValue, 0, 0.9999) * pool.length)
  );
  const target = pool[idx];

  const targetMargin = Math.min(EDGE_MARGIN + 10, (target.right - target.left) * 0.22);
  const tMinX = target.left + targetMargin;
  const tMaxX = target.right - targetMargin;

  // Choose smart launchX on current panel and landingX on target panel
  let launchX: number;
  let landingX: number;

  if (target.left > current.right - 20) {
    // Target is to the right -> walk to right edge and land on target's left edge
    launchX = curMaxX;
    landingX = tMinX;
  } else if (target.right < current.left + 20) {
    // Target is to the left -> walk to left edge and land on target's right edge
    launchX = curMinX;
    landingX = tMaxX;
  } else {
    // Horizontally overlapping (above or below) -> align nicely above/below target
    const overlapLeft = Math.max(curMinX, tMinX);
    const overlapRight = Math.min(curMaxX, tMaxX);
    if (overlapRight > overlapLeft + 10) {
      const aligned = clamp(foxX, overlapLeft, overlapRight);
      launchX = aligned;
      landingX = aligned;
    } else {
      const targetCenter = (tMinX + tMaxX) / 2;
      launchX = clamp(targetCenter, curMinX, curMaxX);
      landingX = clamp(launchX, tMinX, tMaxX);
    }
  }

  return {
    kind: 'travel',
    targetPlatformId: target.id,
    launchX,
    landingX,
    thenSnow: preferSnow && Boolean(target.snowZones?.length),
  };
}

export function stepAirborneFox(
  state: FoxPhysicsState,
  dt: number,
  platforms: readonly PlatformRect[],
  bounds: WorldBounds
): StepResult {
  const clampedDt = Math.min(dt, 0.05);
  const prevY = state.y;

  if (state.dropIgnoreTimer > 0) {
    state.dropIgnoreTimer = Math.max(0, state.dropIgnoreTimer - clampedDt);
    if (state.dropIgnoreTimer === 0) {
      state.dropIgnoreId = null;
    }
  }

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

  const topLimit = bounds.minY + FOX_HEIGHT;
  if (state.y < topLimit && state.vy < 0) {
    state.y = topLimit;
    impactSpeed = Math.max(impactSpeed, Math.abs(state.vy));
    state.vy = Math.abs(state.vy) * 0.55;
    bounced = true;
  }

  if (state.vy >= 0) {
    const ignoreId = state.dropIgnoreTimer > 0 ? state.dropIgnoreId : null;
    const platform = findLandingPlatform(
      prevY,
      state.y,
      state.x,
      platforms,
      14,
      ignoreId
    );
    if (platform) {
      impactSpeed = state.vy;
      state.y = platform.top;

      if (state.vy > 480) {
        state.vy = -state.vy * 0.28;
        state.vx *= 0.68;
        state.squash = 1;
        state.spinRate *= 0.4;
        bounced = true;
      } else {
        state.vy = 0;
        state.vx *= 0.25;
        state.mode = 'idle';
        state.platformId = platform.id;
        state.modeTimer = 0.45;
        state.squash = Math.min(1, impactSpeed / 460);
        state.rotation = 0;
        state.spinRate = 0;
        state.dropIgnoreId = null;
        state.dropIgnoreTimer = 0;
        landed = true;
        landedPlatformId = platform.id;
      }
    }
  }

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
      state.modeTimer = 0.4;
      state.squash = 0.7;
      state.rotation = 0;
      state.spinRate = 0;
      state.dropIgnoreId = null;
      state.dropIgnoreTimer = 0;
      landed = true;
    }
  }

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
  rand: () => number = Math.random,
  viewportRange?: { top: number; bottom: number }
): GroundStepResult {
  const clampedDt = Math.min(dt, 0.05);
  state.animTime += clampedDt;
  state.squash = Math.max(0, state.squash - clampedDt * 6.5);
  state.rotation += (0 - state.rotation) * Math.min(1, clampedDt * 16);
  state.snowCooldown = Math.max(0, state.snowCooldown - clampedDt);
  state.sleepCooldown = Math.max(0, state.sleepCooldown - clampedDt);
  state.snortCooldown = Math.max(0, state.snortCooldown - clampedDt);

  const maybeSnort = (): string | null => {
    if (state.snortCooldown <= 0 && rand() < 0.22) {
      const idx = Math.min(
        FOX_SNORT_PHRASES.length - 1,
        Math.floor(clamp(rand(), 0, 0.9999) * FOX_SNORT_PHRASES.length)
      );
      state.snortCooldown = 16.0 + rand() * 12.0;
      return FOX_SNORT_PHRASES[idx];
    }
    return null;
  };

  if (state.happyTimer > 0) {
    state.happyTimer = Math.max(0, state.happyTimer - clampedDt);
    if (state.happyTimer === 0 && state.mode === 'happy') {
      state.mode = 'idle';
      state.modeTimer = 0.8 + rand() * 0.6;
    }
    return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
  }

  // Sleeping peacefully curled into a ball until timer wakes her up
  if (state.mode === 'sleep') {
    if (platform) {
      state.y = platform.top;
    }
    state.modeTimer -= clampedDt;
    if (state.modeTimer <= 0) {
      state.mode = 'sit';
      state.modeTimer = 1.4 + rand() * 1.1;
      state.sleepCooldown = 28 + rand() * 20;
    }
    return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
  }

  // Handle scoop -> throw snowball sequence on snowy panels
  if (state.mode === 'scoop') {
    if (platform) {
      state.y = platform.top;
    }
    state.modeTimer -= clampedDt;
    if (state.modeTimer <= 0) {
      state.mode = 'throw';
      state.modeTimer = 0.38;
      state.squash = 0.35;
      state.throwPending = true;
    }
    return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
  }

  if (state.mode === 'throw') {
    if (platform) {
      state.y = platform.top;
    }
    let spawnedSnowball = false;
    if (state.throwPending && state.modeTimer <= 0.28) {
      state.throwPending = false;
      spawnedSnowball = true;
    }
    state.modeTimer -= clampedDt;
    if (state.modeTimer <= 0) {
      state.snowCooldown = 11.0 + rand() * 7.0;
      if (platform && rand() < 0.5) {
        const travel = planSmartJumpGoal(
          platform,
          state.x,
          allPlatforms,
          rand(),
          false,
          viewportRange
        );
        if (travel) {
          state.goal = travel;
          state.mode = 'walk';
          state.modeTimer = 2.6;
          return { spawnedSnowball, scoopedSnow: false, snortPhrase: null };
        }
      }
      state.mode = 'sit';
      state.modeTimer = 1.4 + rand() * 1.4;
      state.goal = null;
    }
    return { spawnedSnowball, scoopedSnow: false, snortPhrase: null };
  }

  // If grounded on viewport floor with no panel, jump smartly onto a visible panel
  if (!platform) {
    state.goal = null;
    state.modeTimer -= clampedDt;
    if (state.modeTimer <= 0 && allPlatforms.length > 0) {
      const visible = viewportRange
        ? allPlatforms.filter(
            (p) =>
              p.top >= viewportRange.top + 36 &&
              p.top <= viewportRange.bottom - 20
          )
        : allPlatforms;
      const pool = visible.length > 0 ? visible : allPlatforms;
      const nearest = pool.reduce((best, p) => {
        const bestDist = Math.hypot((best.left + best.right) / 2 - state.x, best.top - state.y);
        const curDist = Math.hypot((p.left + p.right) / 2 - state.x, p.top - state.y);
        return curDist < bestDist ? p : best;
      }, pool[0]);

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
    return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
  }

  state.y = platform.top;
  const width = platform.right - platform.left;
  const margin = Math.min(EDGE_MARGIN, width * 0.2);
  const minX = platform.left + margin;
  const maxX = platform.right - margin;

  // Smart goal execution when walking purposefully
  if (state.goal) {
    if (state.goal.kind === 'fetch_snow') {
      const targetX = clamp(state.goal.targetX, minX, maxX);
      const dx = targetX - state.x;
      if (Math.abs(dx) <= 6) {
        state.x = targetX;
        state.goal = null;
        state.mode = 'scoop';
        state.modeTimer = 0.72;
        return { spawnedSnowball: false, scoopedSnow: true, snortPhrase: null };
      }
      state.mode = 'walk';
      state.facing = dx >= 0 ? 1 : -1;
      state.x += state.facing * 58 * clampedDt;
      state.x = clamp(state.x, minX, maxX);
      return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
    }

    if (state.goal.kind === 'travel') {
      const travelGoal = state.goal;
      const target = allPlatforms.find((p) => p.id === travelGoal.targetPlatformId);
      if (!target) {
        state.goal = null;
      } else {
        const launchX = clamp(travelGoal.launchX, minX, maxX);
        const dx = launchX - state.x;
        if (Math.abs(dx) <= 8) {
          state.x = launchX;
          const jump = computeJumpVelocity(
            state.x,
            state.y,
            travelGoal.landingX,
            target.top
          );
          state.vx = jump.vx;
          state.vy = jump.vy;
          state.facing = Math.abs(state.vx) > 8 ? (state.vx >= 0 ? 1 : -1) : state.facing;
          state.mode = 'airborne';
          state.platformId = null;
          state.spinRate = 0;

          // If jumping down onto a lower panel, ignore current platform briefly so we drop cleanly off!
          if (target.top > platform.top + 16) {
            state.dropIgnoreId = platform.id;
            state.dropIgnoreTimer = 0.48;
          }

          const shouldFetchSnowNext = travelGoal.thenSnow;
          state.goal = null;
          if (shouldFetchSnowNext) {
            const snowX = pickSnowTargetX(target, rand());
            if (snowX !== null) {
              state.goal = { kind: 'fetch_snow', targetX: snowX };
            }
          }
          return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
        }

        state.mode = 'walk';
        state.facing = dx >= 0 ? 1 : -1;
        state.x += state.facing * 58 * clampedDt;
        state.x = clamp(state.x, minX, maxX);
        return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
      }
    }
  }

  state.modeTimer -= clampedDt;

  if (state.mode === 'walk') {
    const walkSpeed = 52;
    state.x += state.facing * walkSpeed * clampedDt;

    if (state.x <= minX || state.x >= maxX) {
      state.x = clamp(state.x, minX, maxX);

      // Reached edge: decide whether to smartly jump/drop to another panel
      if (rand() < 0.55) {
        const travel = planSmartJumpGoal(
          platform,
          state.x,
          allPlatforms,
          rand(),
          state.snowCooldown <= 0 && rand() < 0.55,
          viewportRange
        );
        if (travel) {
          state.goal = travel;
          return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
        }
      }

      state.facing = state.x <= minX ? 1 : -1;
      const snortPhrase = maybeSnort();
      if (rand() < 0.52) {
        state.mode = 'sit';
        state.modeTimer = 1.6 + rand() * 1.8;
      } else {
        state.mode = 'idle';
        state.modeTimer = 0.9 + rand() * 1.1;
      }
      return { spawnedSnowball: false, scoopedSnow: false, snortPhrase };
    }

    if (state.modeTimer <= 0) {
      const hasSnow = Boolean(platform.snowZones && platform.snowZones.length > 0);
      if (state.snowCooldown <= 0 && hasSnow && rand() < 0.48) {
        const snowX = pickSnowTargetX(platform, rand());
        if (snowX !== null) {
          state.goal = { kind: 'fetch_snow', targetX: snowX };
          return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
        }
      }

      const roll = rand();
      const wantSnow = state.snowCooldown <= 0 && (!hasSnow || rand() < 0.5);
      if (roll < 0.36) {
        const travel = planSmartJumpGoal(
          platform,
          state.x,
          allPlatforms,
          rand(),
          wantSnow,
          viewportRange
        );
        if (travel) {
          state.goal = travel;
          return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
        }
      }

      const snortPhrase = maybeSnort();
      if (roll < 0.72) {
        state.mode = 'sit';
        state.modeTimer = 1.6 + rand() * 1.8;
      } else {
        state.mode = 'idle';
        state.modeTimer = 0.9 + rand() * 1.1;
      }
      return { spawnedSnowball: false, scoopedSnow: false, snortPhrase };
    }
  } else {
    // 'idle' or 'sit'
    state.x = clamp(state.x, minX, maxX);
    if (state.modeTimer <= 0) {
      const hasSnow = Boolean(platform.snowZones && platform.snowZones.length > 0);
      if (state.snowCooldown <= 0 && hasSnow && rand() < 0.48) {
        const snowX = pickSnowTargetX(platform, rand());
        if (snowX !== null) {
          state.goal = { kind: 'fetch_snow', targetX: snowX };
          state.mode = 'walk';
          state.modeTimer = 2.4;
          return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
        }
      }

      if (rand() < 0.42) {
        const travel = planSmartJumpGoal(
          platform,
          state.x,
          allPlatforms,
          rand(),
          state.snowCooldown <= 0,
          viewportRange
        );
        if (travel) {
          state.goal = travel;
          state.mode = 'walk';
          state.modeTimer = 2.6;
          return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
        }
      }

      // Quite rarely, curl up into a ball and sleep longer
      if (state.sleepCooldown <= 0 && rand() < 0.16) {
        state.goal = null;
        state.mode = 'sleep';
        state.modeTimer = 11.0 + rand() * 6.0;
        return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
      }

      const snortPhrase = maybeSnort();
      if (rand() < 0.35) {
        state.facing = state.facing === 1 ? -1 : 1;
      }
      state.mode = 'walk';
      state.modeTimer = 1.8 + rand() * 1.6;
      return { spawnedSnowball: false, scoopedSnow: false, snortPhrase };
    }
  }

  return { spawnedSnowball: false, scoopedSnow: false, snortPhrase: null };
}
