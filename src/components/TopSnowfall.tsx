import type { CSSProperties } from 'react';

interface SnowFlakeConfig {
  left: string;
  size: number;
  duration: number;
  delay: number;
  sway: number;
  opacity: number;
  blurClass: string;
}

// Deterministic varied distribution across 3 visual depth layers
const TOP_SNOW_FLAKES: SnowFlakeConfig[] = Array.from({ length: 58 }, (_, i) => {
  const layer = i % 3; // 0 = far tiny, 1 = mid soft, 2 = near gentle bokeh
  const leftPct = ((i * 37.13 + (i % 5) * 4.7) % 98) + 1;
  const size =
    layer === 0 ? 2.6 + (i % 2) * 0.9 : layer === 1 ? 4.4 + (i % 3) * 1 : 7 + (i % 2) * 2.2;
  const duration =
    layer === 0 ? 14.5 + (i % 5) * 1.8 : layer === 1 ? 10 + (i % 4) * 1.3 : 7.8 + (i % 4) * 1.1;
  // Negative delays scatter flakes across the full fall height immediately on load
  const delay = -((i * 1.77) % duration);
  const swayDir = i % 2 === 0 ? 1 : -1;
  const sway =
    swayDir * (layer === 0 ? 14 + (i % 4) * 5 : layer === 1 ? 24 + (i % 4) * 6 : 34 + (i % 3) * 9);
  const opacity =
    layer === 0 ? 0.5 + (i % 3) * 0.1 : layer === 1 ? 0.72 + (i % 3) * 0.08 : 0.56 + (i % 2) * 0.16;
  const blurClass = layer === 0 ? '' : layer === 1 ? '' : 'blur-[1.2px]';

  return {
    left: `${leftPct.toFixed(2)}%`,
    size,
    duration,
    delay,
    sway,
    opacity,
    blurClass,
  };
});

/**
 * Pure CSS GPU-composited snowfall drifting gently across the upper portion
 * of the site and dissolving softly before reaching lower sections.
 */
export function TopSnowfall() {
  return (
    <div
      aria-hidden="true"
      data-testid="top-snowfall"
      className="pointer-events-none select-none absolute inset-x-0 top-0 h-[780px] overflow-hidden -z-[2]"
      style={{
        WebkitMaskImage:
          'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 52%, rgba(0,0,0,0.35) 82%, rgba(0,0,0,0) 100%)',
        maskImage:
          'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 52%, rgba(0,0,0,0.35) 82%, rgba(0,0,0,0) 100%)',
      }}
    >
      {TOP_SNOW_FLAKES.map((flake, idx) => {
        const style: CSSProperties = {
          left: flake.left,
          top: 0,
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          animationDuration: `${flake.duration}s`,
          animationDelay: `${flake.delay}s`,
          ['--flake-sway' as string]: `${flake.sway}px`,
          ['--flake-opacity' as string]: String(flake.opacity),
        };

        return (
          <span
            key={idx}
            className={`top-snow-flake absolute rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.65)] will-change-transform ${flake.blurClass}`}
            style={style}
          />
        );
      })}
    </div>
  );
}
