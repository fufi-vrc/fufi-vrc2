import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOX_HALF_WIDTH,
  MAX_THROW_SPEED,
  computeJumpVelocity,
  computeThrowVelocity,
  findLandingPlatform,
  stepAirborneFox,
  stepGroundedFox,
  type FoxPhysicsState,
  type PlatformRect,
  type WorldBounds,
} from './foxPhysics';

const PLATFORMS: PlatformRect[] = [
  { id: 'hero', left: 500, right: 980, top: 200, bottom: 560 },
  { id: 'currency', left: 120, right: 480, top: 480, bottom: 560 },
  { id: 'pricing-1', left: 120, right: 380, top: 900, bottom: 1280 },
];

const BOUNDS: WorldBounds = {
  minX: 0,
  maxX: 1440,
  minY: 0,
  maxY: 1600,
};

function makeState(overrides: Partial<FoxPhysicsState> = {}): FoxPhysicsState {
  return {
    x: 650,
    y: 200,
    vx: 0,
    vy: 0,
    facing: 1,
    mode: 'idle',
    platformId: 'hero',
    modeTimer: 1,
    animTime: 0,
    squash: 0,
    rotation: 0,
    spinRate: 0,
    happyTimer: 0,
    ...overrides,
  };
}

test('computeThrowVelocity computes flick vector and caps speed at MAX_THROW_SPEED', () => {
  const now = 1000;
  const normal = computeThrowVelocity(
    [
      { x: 100, y: 300, time: 940 },
      { x: 160, y: 240, time: 990 },
    ],
    now
  );
  assert.equal(Math.round(normal.vx), 1200);
  assert.equal(Math.round(normal.vy), -1200);

  const extreme = computeThrowVelocity(
    [
      { x: 0, y: 0, time: 960 },
      { x: 400, y: -300, time: 980 },
    ],
    now
  );
  assert.ok(Math.hypot(extreme.vx, extreme.vy) <= MAX_THROW_SPEED + 0.01);
});

test('findLandingPlatform is one-way: ignores upward travel and catches downward pass', () => {
  assert.equal(findLandingPlatform(210, 190, 650, PLATFORMS), null);
  const hit = findLandingPlatform(195, 212, 650, PLATFORMS);
  assert.equal(hit?.id, 'hero');
});

test('stepAirborneFox bounces off side viewport walls and lands cleanly on panel', () => {
  const fox = makeState({
    x: 12,
    y: 150,
    vx: -600,
    vy: 0,
    mode: 'airborne',
    platformId: null,
  });

  const wallStep = stepAirborneFox(fox, 0.03, PLATFORMS, BOUNDS);
  assert.equal(wallStep.bounced, true);
  assert.equal(fox.x, FOX_HALF_WIDTH);
  assert.ok(fox.vx > 0);
  assert.equal(fox.facing, 1);

  const falling = makeState({
    x: 650,
    y: 192,
    vx: 40,
    vy: 260,
    mode: 'airborne',
    platformId: null,
  });
  const landStep = stepAirborneFox(falling, 0.04, PLATFORMS, BOUNDS);
  assert.equal(landStep.landed, true);
  assert.equal(landStep.landedPlatformId, 'hero');
  assert.equal(falling.y, 200);
  assert.equal(falling.mode, 'idle');
  assert.equal(falling.platformId, 'hero');
});

test('stepAirborneFox performs an energetic bounce when slammed hard onto a panel', () => {
  const fox = makeState({
    x: 650,
    y: 185,
    vx: 100,
    vy: 750,
    mode: 'airborne',
    platformId: null,
  });

  const step = stepAirborneFox(fox, 0.03, PLATFORMS, BOUNDS);
  assert.equal(step.bounced, true);
  assert.equal(step.landed, false);
  assert.equal(fox.y, 200);
  assert.ok(fox.vy < 0);
});

test('stepGroundedFox turns around or jumps cleanly at panel edge', () => {
  const fox = makeState({
    x: 970,
    y: 200,
    facing: 1,
    mode: 'walk',
    platformId: 'hero',
    modeTimer: 2,
  });

  // Deterministic rand > 0.45 -> stays on hero, turns left into idle
  stepGroundedFox(fox, 0.04, PLATFORMS[0], PLATFORMS, () => 0.8);
  assert.equal(fox.facing, -1);
  assert.ok(fox.x <= PLATFORMS[0].right);

  const jump = computeJumpVelocity(600, 200, 300, 480);
  assert.ok(jump.vx < 0);
  assert.ok(jump.vy < 0);
});

test('all pixel fox sprite frames stay strictly inside 20x16 pixel grid', async () => {
  const { COMPILED_FOX_SPRITES, SPRITE_COLS, SPRITE_ROWS } = await import('../components/foxSprites');
  for (const [name, rects] of Object.entries(COMPILED_FOX_SPRITES)) {
    assert.ok(rects.length > 0, `sprite ${name} should not be empty`);
    for (const r of rects) {
      assert.ok(r.x >= 0 && r.x + r.w <= SPRITE_COLS, `${name} rect out of X bounds`);
      assert.ok(r.y >= 0 && r.y < SPRITE_ROWS, `${name} rect out of Y bounds`);
    }
  }
});
