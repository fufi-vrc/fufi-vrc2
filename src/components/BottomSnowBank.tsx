/**
 * Layered monochrome snowdrifts resting seamlessly along the very bottom edge
 * of the site below the footer.
 */
export function BottomSnowBank() {
  return (
    <div
      aria-hidden="true"
      data-testid="bottom-snow-bank"
      className="pointer-events-none select-none relative w-full overflow-hidden -mt-4 sm:-mt-6 leading-none z-[5]"
    >
      {/* Subtle misty silver glow hovering right above the snow bank */}
      <div
        className="absolute inset-x-0 bottom-0 h-28 sm:h-32"
        style={{
          background:
            'radial-gradient(ellipse 85% 100% at 50% 100%, rgba(255,255,255,0.22) 0%, rgba(226,232,240,0.08) 46%, rgba(0,0,0,0) 78%)',
        }}
      />

      <svg
        viewBox="0 0 1440 128"
        preserveAspectRatio="none"
        className="relative block h-[66px] sm:h-[88px] lg:h-[106px] w-full"
      >
        <defs>
          <linearGradient id="bottom-snow-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e4e4e7" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#a1a1aa" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#27272a" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="bottom-snow-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f4f4f5" stopOpacity="0.82" />
            <stop offset="48%" stopColor="#d4d4d8" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#71717a" stopOpacity="0.62" />
          </linearGradient>
          <linearGradient id="bottom-snow-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="38%" stopColor="#f4f4f5" stopOpacity="0.96" />
            <stop offset="78%" stopColor="#d4d4d8" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Distant soft snow ridge */}
        <path
          d="M0 128 L0 74 Q140 34 290 66 Q440 96 610 54 Q790 12 965 56 Q1135 98 1295 48 Q1375 24 1440 50 L1440 128 Z"
          fill="url(#bottom-snow-far)"
        />

        {/* Middle rolling drift */}
        <path
          d="M0 128 L0 64 Q120 42 250 76 Q390 108 545 64 Q700 22 865 72 Q1035 112 1210 60 Q1335 28 1440 62 L1440 128 Z"
          fill="url(#bottom-snow-mid)"
        />

        {/* Foreground luminous snow bank */}
        <path
          d="M0 128 L0 86 Q105 56 235 88 Q365 114 505 78 Q660 44 820 84 Q975 116 1135 76 Q1285 44 1440 82 L1440 128 Z"
          fill="url(#bottom-snow-front)"
        />

        {/* Delicate crisp rim light along the front snow crest */}
        <path
          d="M0 86 Q105 56 235 88 Q365 114 505 78 Q660 44 820 84 Q975 116 1135 76 Q1285 44 1440 82"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.95"
          strokeWidth="2"
        />

        {/* Subtle snow sparkles across the lying bank */}
        <circle cx="155" cy="96" r="1.8" fill="#ffffff" opacity="0.9" />
        <circle cx="420" cy="104" r="1.5" fill="#ffffff" opacity="0.82" />
        <circle cx="675" cy="88" r="2" fill="#ffffff" opacity="0.88" />
        <circle cx="940" cy="106" r="1.6" fill="#ffffff" opacity="0.8" />
        <circle cx="1215" cy="92" r="1.8" fill="#ffffff" opacity="0.86" />
        <circle cx="1365" cy="102" r="1.4" fill="#ffffff" opacity="0.78" />
      </svg>
    </div>
  );
}
