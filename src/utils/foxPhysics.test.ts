import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOX_HALF_WIDTH,
  MAX_THROW_SPEED,
  computeJumpVelocity,
  computeThrowVelocity,
  findLandingPlatform,
  parseSnowZones,
  pickSnowTargetX,
  planSmartJumpGoal,
  stepAirborneFox,
  stepGroundedFox,
  type FoxPhysicsState,
  type PlatformRect,
  type WorldBounds,
} from './foxPhysics';

const PLATFORMS: PlatformRect[] = [
  {
    id: 'hero',
    left: 500,
    right: 980,
    top: 200,
    bottom: 560,
    snowZones: [{ startRatio: 0.1, endRatio: 0.72 }],
  },
  {
    id: 'currency',
    left: 120,
    right: 480,
    top: 480,
    bottom: 560,
    snowZones: [{ startRatio: 0.05, endRatio: 0.38 }],
  },
  {
    id: 'kpi-right',
    left: 720,
    right: 960,
    top: 590,
    bottom: 660,
  },
  {
    id: 'pricing-1',
    left: 120,
    right: 380,
    top: 900,
    bottom: 1280,
  },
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
    goal: null,
    snowCooldown: 0,
    sleepCooldown: 0,
    snortCooldown: 0,
    dropIgnoreId: null,
    dropIgnoreTimer: 0,
    throwPending: false,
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

test('findLandingPlatform is one-way and respects dropIgnorePlatformId', () => {
  assert.equal(findLandingPlatform(210, 190, 650, PLATFORMS), null);
  const hit = findLandingPlatform(195, 212, 650, PLATFORMS);
  assert.equal(hit?.id, 'hero');

  // Ignoring 'hero' lets the fox drop down smoothly off a wide panel
  assert.equal(
    findLandingPlatform(195, 212, 650, PLATFORMS, 14, 'hero'),
    null
  );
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

test('parseSnowZones and pickSnowTargetX locate snow patches accurately', () => {
  const zones = parseSnowZones('0.06-0.32,0.68-0.94');
  assert.equal(zones.length, 2);
  const target = pickSnowTargetX(PLATFORMS[0], 0.5);
  assert.ok(target !== null && target >= 524 && target <= 956);
});

test('fox walks to snow patch, enters scoop mode, throws snowball, and jumps down onto lower panels', () => {
  const fox = makeState({
    x: 698,
    y: 200,
    mode: 'walk',
    platformId: 'hero',
    goal: { kind: 'fetch_snow', targetX: 700 },
  });

  const scoopStep = stepGroundedFox(fox, 0.04, PLATFORMS[0], PLATFORMS, () => 0.5);
  assert.equal(scoopStep.scoopedSnow, true);
  assert.equal(fox.mode, 'scoop');

  // Step through 0.72s scoop duration (clamped at 0.05s per tick)
  for (let i = 0; i < 16; i++) {
    stepGroundedFox(fox, 0.05, PLATFORMS[0], PLATFORMS, () => 0.5);
  }
  assert.equal(fox.mode, 'throw');

  let spawned = false;
  for (let i = 0; i < 6; i++) {
    const res = stepGroundedFox(fox, 0.05, PLATFORMS[0], PLATFORMS, () => 0.5);
    if (res.spawnedSnowball) spawned = true;
  }
  assert.equal(spawned, true);

  // Plan smart jump down from hero (top 200) onto kpi-right (top 590) directly below
  const jumpGoal = planSmartJumpGoal(PLATFORMS[0], 800, [PLATFORMS[0], PLATFORMS[2]], 0.1);
  assert.equal(jumpGoal?.targetPlatformId, 'kpi-right');

  const jumper = makeState({
    x: jumpGoal!.launchX,
    y: 200,
    mode: 'walk',
    platformId: 'hero',
    goal: jumpGoal,
  });
  stepGroundedFox(jumper, 0.03, PLATFORMS[0], [PLATFORMS[0], PLATFORMS[2]], () => 0.5);
  assert.equal(jumper.mode, 'airborne');
  assert.equal(jumper.dropIgnoreId, 'hero');
  assert.ok(jumper.dropIgnoreTimer > 0);
});

test('stepGroundedFox computes leftward jump arcs cleanly and supports rare sleep mode', () => {
  const jump = computeJumpVelocity(600, 200, 300, 480);
  assert.ok(jump.vx < 0);
  assert.ok(jump.vy < 0);

  // High roll keeps her awake; rare low roll with snowCooldown>0 & travel unavailable triggers longer sleep
  const sleepy = makeState({
    x: 650,
    y: 200,
    mode: 'idle',
    modeTimer: 0,
    platformId: 'hero',
    snowCooldown: 5,
    sleepCooldown: 0,
    snortCooldown: 10,
  });
  // Single platform so travel returns null, rand ~ 0.05 triggers rare sleep (< 0.16)
  stepGroundedFox(sleepy, 0.04, PLATFORMS[0], [PLATFORMS[0]], () => 0.05);
  assert.equal(sleepy.mode, 'sleep');
  assert.ok(sleepy.modeTimer >= 11.0);

  // After sleep timer runs out, fox wakes into sit and sets long sleepCooldown
  sleepy.modeTimer = 0.02;
  stepGroundedFox(sleepy, 0.04, PLATFORMS[0], [PLATFORMS[0]], () => 0.5);
  assert.equal(sleepy.mode, 'sit');
  assert.ok(sleepy.sleepCooldown >= 28);

  // Rare snortPhrase emits when snortCooldown <= 0 and enters cooldown >= 16s
  const snorter = makeState({
    x: 650,
    y: 200,
    mode: 'sit',
    modeTimer: 0,
    platformId: 'hero',
    snowCooldown: 10,
    sleepCooldown: 20,
    snortCooldown: 0,
  });
  const snortRes = stepGroundedFox(snorter, 0.04, PLATFORMS[0], [PLATFORMS[0]], () => 0.1);
  assert.equal(snortRes.snortPhrase, 'Фыр-фыр!');
  assert.ok(snorter.snortCooldown >= 16);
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
