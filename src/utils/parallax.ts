export interface ParallaxOffsets {
  farY: number;
  midY: number;
  nearY: number;
  farX: number;
  midX: number;
  nearX: number;
  progress: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes clamped scroll + subtle pointer parallax offsets for 3 winter depth layers.
 * Scroll progress is normalized to [0, 1] so silhouettes never detach from the viewport.
 */
export function computeWinterParallax(
  scrollY: number,
  maxScroll: number,
  pointerNormX = 0,
  pointerNormY = 0
): ParallaxOffsets {
  const safeMax = Number.isFinite(maxScroll) && maxScroll > 0 ? maxScroll : 1;
  const progress = clamp(Number.isFinite(scrollY) ? scrollY / safeMax : 0, 0, 1);
  const px = clamp(Number.isFinite(pointerNormX) ? pointerNormX : 0, -1, 1);
  const py = clamp(Number.isFinite(pointerNormY) ? pointerNormY : 0, -1, 1);

  return {
    progress,
    farY: Math.round((-progress * 26 + py * 4) * 100) / 100,
    midY: Math.round((-progress * 52 + py * 8) * 100) / 100,
    nearY: Math.round((-progress * 82 + py * 12) * 100) / 100,
    farX: Math.round(px * 4 * 100) / 100,
    midX: Math.round(px * 9 * 100) / 100,
    nearX: Math.round(px * 15 * 100) / 100,
  };
}
