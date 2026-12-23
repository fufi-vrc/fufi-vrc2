import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWinterParallax } from './parallax';

test('computeWinterParallax normalizes scroll progress and orders layer speeds far < mid < near', () => {
  const top = computeWinterParallax(0, 2000, 0, 0);
  assert.equal(top.progress, 0);
  assert.equal(top.farY, 0);
  assert.equal(top.midY, 0);
  assert.equal(top.nearY, 0);

  const mid = computeWinterParallax(1000, 2000, 0, 0);
  assert.equal(mid.progress, 0.5);
  assert.ok(mid.farY < 0 && mid.midY < mid.farY && mid.nearY < mid.midY);

  const bottom = computeWinterParallax(5000, 2000, 0, 0);
  assert.equal(bottom.progress, 1);
  assert.equal(bottom.farY, -26);
  assert.equal(bottom.midY, -52);
  assert.equal(bottom.nearY, -82);
});

test('computeWinterParallax clamps extreme pointer inputs and handles zero maxScroll', () => {
  const res = computeWinterParallax(250, 0, 5, -5);
  assert.equal(res.progress, 1);
  assert.equal(res.farX, 4);
  assert.equal(res.midX, 9);
  assert.equal(res.nearX, 15);
  assert.ok(res.nearY < res.midY && res.midY < res.farY);
});
