import { useId } from 'react';

export type PanelSnowVariant = 'hero' | 'featured' | 'wide' | 'compact' | 'currency';

interface FlakeSpec {
  posClass: string;
  sizeClass: string;
  animClass: string;
}

const FLAKES_BY_VARIANT: Record<PanelSnowVariant, FlakeSpec[]> = {
  hero: [
    { posClass: 'left-[17%] top-2', sizeClass: 'h-1.5 w-1.5', animClass: 'snow-flake-a' },
    { posClass: 'left-[48%] top-1.5', sizeClass: 'h-1 w-1', animClass: 'snow-flake-b' },
    { posClass: 'right-[16%] top-2', sizeClass: 'h-[5px] w-[5px]', animClass: 'snow-flake-c' },
  ],
  featured: [
    { posClass: 'left-[24%] top-2', sizeClass: 'h-[5px] w-[5px]', animClass: 'snow-flake-b' },
    { posClass: 'left-[58%] top-2.5', sizeClass: 'h-1 w-1', animClass: 'snow-flake-a' },
    { posClass: 'right-[19%] top-1.5', sizeClass: 'h-[5px] w-[5px]', animClass: 'snow-flake-d' },
  ],
  wide: [
    { posClass: 'left-[10%] top-2', sizeClass: 'h-[5px] w-[5px]', animClass: 'snow-flake-a' },
    { posClass: 'left-[21%] top-1.5', sizeClass: 'h-1 w-1', animClass: 'snow-flake-c' },
    { posClass: 'right-[14%] top-2', sizeClass: 'h-[5px] w-[5px]', animClass: 'snow-flake-b' },
    { posClass: 'right-[7%] top-1.5', sizeClass: 'h-1 w-1', animClass: 'snow-flake-d' },
  ],
  compact: [
    { posClass: 'right-[19%] top-1.5', sizeClass: 'h-1 w-1', animClass: 'snow-flake-c' },
    { posClass: 'right-[10%] top-2', sizeClass: 'h-[5px] w-[5px]', animClass: 'snow-flake-a' },
  ],
  currency: [
    { posClass: 'left-[11%] top-1.5', sizeClass: 'h-[5px] w-[5px]', animClass: 'snow-flake-b' },
    { posClass: 'left-[26%] top-2', sizeClass: 'h-1 w-1', animClass: 'snow-flake-a' },
  ],
};

const SNOW_ZONES_BY_VARIANT: Record<PanelSnowVariant, string> = {
  hero: '0.10-0.72',
  featured: '0.10-0.90',
  wide: '0.06-0.32,0.68-0.94',
  compact: '0.62-0.94',
  currency: '0.05-0.38',
};

function MiniSnowman({
  snowmanId,
  className = 'right-8 sm:right-11 -top-[52px] sm:-top-[56px] h-[52px] w-[50px] sm:h-[56px] sm:w-[54px]',
}: {
  snowmanId: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 60 62"
      className={`absolute drop-shadow-[0_4px_10px_rgba(255,255,255,0.22)] ${className}`}
    >
      <defs>
        <radialGradient id={`${snowmanId}-body`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="72%" stopColor="#e4e4e7" />
          <stop offset="100%" stopColor="#a1a1aa" />
        </radialGradient>
        <linearGradient id={`${snowmanId}-carrot`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>

      {/* Twig arms */}
      <g stroke="#71717a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M18 42 L7 34 M10.5 36.5 L8 31.5" />
        <path d="M42 42 L53 35 M49 37.5 L52 32.5" />
      </g>

      {/* Belly */}
      <circle cx="30" cy="46" r="13.5" fill={`url(#${snowmanId}-body)`} />
      <circle cx="30" cy="41.5" r="1.4" fill="#18181b" />
      <circle cx="30" cy="47.5" r="1.4" fill="#18181b" />

      {/* Scarf */}
      <path
        d="M21 34.5 Q30 37.8 39 34.5 L38.2 37.4 Q30 40.3 21.8 37.4 Z"
        fill="#27272a"
        stroke="#52525b"
        strokeWidth="0.6"
      />
      <path d="M33.5 36.5 L36.8 43.2 L33.4 43.8 L31.2 37.4 Z" fill="#27272a" stroke="#52525b" strokeWidth="0.5" />

      {/* Head */}
      <circle cx="30" cy="25.5" r="9.5" fill={`url(#${snowmanId}-body)`} />

      {/* Tiny monochrome top hat */}
      <g transform="rotate(-7 30 16)">
        <rect x="20" y="14.5" width="20" height="2.6" rx="1.3" fill="#18181b" stroke="#71717a" strokeWidth="0.5" />
        <rect x="23" y="5.5" width="14" height="9.5" rx="1.8" fill="#18181b" stroke="#52525b" strokeWidth="0.5" />
        <rect x="23" y="12.2" width="14" height="2.2" fill="#e4e4e7" fillOpacity="0.88" />
      </g>

      {/* Face: eyes, smile & carrot nose */}
      <circle cx="26.5" cy="23.5" r="1.4" fill="#18181b" />
      <circle cx="33" cy="23.5" r="1.4" fill="#18181b" />
      <circle cx="26" cy="23" r="0.45" fill="#ffffff" />
      <circle cx="32.5" cy="23" r="0.45" fill="#ffffff" />

      {/* Smile dots */}
      <circle cx="26.2" cy="28.6" r="0.8" fill="#27272a" />
      <circle cx="28" cy="29.6" r="0.8" fill="#27272a" />
      <circle cx="30" cy="29.9" r="0.8" fill="#27272a" />
      <circle cx="32" cy="29.6" r="0.8" fill="#27272a" />
      <circle cx="33.7" cy="28.6" r="0.8" fill="#27272a" />

      {/* Carrot nose */}
      <path d="M29.4 24.7 L40.2 26.3 L29.4 27.6 Z" fill={`url(#${snowmanId}-carrot)`} />
      <path d="M31.5 25.4 L31.7 26.8 M34.4 25.7 L34.6 26.8" stroke="#c2410c" strokeWidth="0.55" strokeLinecap="round" />
    </svg>
  );
}

function MiniPineTree({
  treeId,
  className,
}: {
  treeId: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 44 56"
      className={`absolute drop-shadow-[0_4px_10px_rgba(255,255,255,0.2)] ${className}`}
    >
      <defs>
        <linearGradient id={`${treeId}-grad`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor="#e4e4e7" />
          <stop offset="100%" stopColor="#a1a1aa" />
        </linearGradient>
      </defs>

      {/* Monochrome trunk */}
      <rect x="19" y="45" width="6" height="8" rx="1" fill="#3f3f46" stroke="#71717a" strokeWidth="0.6" />

      {/* Bottom snowy pine tier */}
      <path
        d="M22 20 L39 46 Q22 49 5 46 Z"
        fill={`url(#${treeId}-grad)`}
        stroke="#d4d4d8"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* Middle snowy pine tier */}
      <path
        d="M22 11 L36 33 Q22 36 8 33 Z"
        fill={`url(#${treeId}-grad)`}
        stroke="#e4e4e7"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* Top snowy pine tier */}
      <path
        d="M22 3 L32 21 Q22 23.5 12 21 Z"
        fill="#ffffff"
        stroke="#f4f4f5"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />

      {/* Subtle frosted rim accents */}
      <path d="M16 19 Q22 21 28 19" stroke="#a1a1aa" strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.55" />
      <path d="M12 31 Q22 33.5 32 31" stroke="#a1a1aa" strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}

function SnowCapSvg({
  variant,
  gradId,
}: {
  variant: PanelSnowVariant;
  gradId: string;
}) {
  if (variant === 'hero') {
    return (
      <svg
        viewBox="0 0 360 28"
        preserveAspectRatio="none"
        className="relative z-10 -top-[14px] left-3 right-3 h-7 w-[calc(100%-1.5rem)] drop-shadow-[0_4px_10px_rgba(255,255,255,0.24)]"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="68%" stopColor="#e4e4e7" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${gradId})`}
          d="M2,14 C14,4 36,2 58,6 C76,9 88,12 106,7 C128,2 152,0 178,5 C196,9 210,12 226,7 C246,2 272,1 296,6 C315,10 328,11 342,7 C350,5 356,8 358,14 C348,18 334,17 324,20 C315,22 308,17 296,18 C280,19 270,24 258,19 C244,14 228,18 212,20 C196,22 184,17 166,18 C148,19 138,24 122,19 C106,14 90,19 76,20 C58,22 46,16 30,17 C16,18 8,17 2,14 Z"
        />
        <circle cx="88" cy="23.5" r="1.7" fill="#f4f4f5" fillOpacity="0.85" />
        <circle cx="248" cy="23" r="1.5" fill="#f4f4f5" fillOpacity="0.75" />
      </svg>
    );
  }

  if (variant === 'featured') {
    return (
      <svg
        viewBox="0 0 280 26"
        preserveAspectRatio="none"
        className="absolute -top-[14px] left-3 right-3 h-[25px] w-[calc(100%-1.5rem)] drop-shadow-[0_4px_9px_rgba(255,255,255,0.24)]"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="70%" stopColor="#e4e4e7" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.48" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${gradId})`}
          d="M2,13 C14,4 30,1 50,4 C68,7 80,10 100,6 C122,2 144,0 168,5 C186,9 202,2 224,4 C246,6 266,4 278,13 C270,17 256,16 244,19 C232,21 224,16 208,17 C190,18 178,22 162,17 C146,13 128,17 112,18 C94,20 84,15 66,16 C48,17 38,21 24,17 C14,14 7,16 2,13 Z"
        />
        <circle cx="136" cy="21.5" r="1.6" fill="#f4f4f5" fillOpacity="0.82" />
      </svg>
    );
  }

  if (variant === 'wide') {
    return (
      <>
        <svg
          viewBox="0 0 220 24"
          preserveAspectRatio="none"
          className="absolute -top-[13px] left-5 h-6 w-40 sm:w-64 drop-shadow-[0_3px_9px_rgba(255,255,255,0.22)]"
        >
          <defs>
            <linearGradient id={`${gradId}-a`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.97" />
              <stop offset="72%" stopColor="#e4e4e7" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${gradId}-a)`}
            d="M2,12 C18,3 42,1 68,6 C92,10 112,1 142,4 C172,7 198,4 218,12 C208,16 190,16 172,18 C154,20 142,15 122,16 C100,18 86,21 66,16 C44,12 22,16 2,12 Z"
          />
        </svg>
        <svg
          viewBox="0 0 180 22"
          preserveAspectRatio="none"
          className="absolute -top-[12px] right-5 h-[22px] w-32 sm:w-48 drop-shadow-[0_3px_9px_rgba(255,255,255,0.22)]"
        >
          <defs>
            <linearGradient id={`${gradId}-b`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="72%" stopColor="#e4e4e7" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.42" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${gradId}-b)`}
            d="M2,11 C22,3 48,1 76,5 C104,9 134,1 178,11 C166,16 146,16 126,18 C104,20 92,14 70,16 C46,18 24,15 2,11 Z"
          />
        </svg>
      </>
    );
  }

  if (variant === 'currency') {
    return (
      <svg
        viewBox="0 0 180 22"
        preserveAspectRatio="none"
        className="absolute -top-[12px] left-4 h-[22px] w-36 sm:w-44 drop-shadow-[0_3px_8px_rgba(255,255,255,0.22)]"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.97" />
            <stop offset="70%" stopColor="#e4e4e7" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.44" />
          </linearGradient>
        </defs>
        <path
          fill={`url(#${gradId})`}
          d="M2,11 C18,3 44,1 72,5 C102,9 136,2 178,11 C164,16 142,15 122,17 C100,19 88,14 66,16 C42,18 20,15 2,11 Z"
        />
        <circle cx="94" cy="20" r="1.4" fill="#f4f4f5" fillOpacity="0.78" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 22"
      preserveAspectRatio="none"
      className="absolute -top-[12px] right-5 h-[22px] w-36 sm:w-48 drop-shadow-[0_3px_8px_rgba(255,255,255,0.22)]"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="72%" stopColor="#e4e4e7" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.42" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${gradId})`}
        d="M2,11 C24,3 52,1 84,5 C116,9 144,2 178,11 C168,16 146,15 128,17 C108,20 94,14 72,16 C48,18 22,15 2,11 Z"
      />
    </svg>
  );
}

const GARLAND_BULBS: Array<{
  left: string;
  top: string;
  color: string;
  glow: string;
  anim: string;
  hideOnMobile?: boolean;
}> = [
  { left: '6%', top: '12px', color: '#fef3c7', glow: 'rgba(253,230,138,0.8)', anim: 'garland-bulb-a' },
  { left: '14%', top: '16px', color: '#ffffff', glow: 'rgba(255,255,255,0.85)', anim: 'garland-bulb-b' },
  { left: '22%', top: '16px', color: '#fca5a5', glow: 'rgba(248,113,113,0.75)', anim: 'garland-bulb-c', hideOnMobile: true },
  { left: '30%', top: '11px', color: '#fef3c7', glow: 'rgba(253,230,138,0.8)', anim: 'garland-bulb-a' },
  { left: '39%', top: '13px', color: '#ffffff', glow: 'rgba(255,255,255,0.85)', anim: 'garland-bulb-b', hideOnMobile: true },
  { left: '47%', top: '17px', color: '#fde68a', glow: 'rgba(251,191,36,0.8)', anim: 'garland-bulb-c' },
  { left: '54%', top: '17px', color: '#ffffff', glow: 'rgba(255,255,255,0.85)', anim: 'garland-bulb-a' },
  { left: '61%', top: '13px', color: '#fca5a5', glow: 'rgba(248,113,113,0.75)', anim: 'garland-bulb-b', hideOnMobile: true },
  { left: '69%', top: '10px', color: '#fef3c7', glow: 'rgba(253,230,138,0.8)', anim: 'garland-bulb-c' },
  { left: '78%', top: '16px', color: '#ffffff', glow: 'rgba(255,255,255,0.85)', anim: 'garland-bulb-a', hideOnMobile: true },
  { left: '86%', top: '16px', color: '#fde68a', glow: 'rgba(251,191,36,0.8)', anim: 'garland-bulb-b' },
  { left: '94%', top: '12px', color: '#ffffff', glow: 'rgba(255,255,255,0.85)', anim: 'garland-bulb-c' },
];

function WideGarlandAndOrnaments({ uid }: { uid: string }) {
  return (
    <div className="pointer-events-none select-none absolute inset-x-0 top-0 z-10 h-[56px]">
      {/* Thin draping garland wire across the top edge of the Order panel */}
      <svg
        viewBox="0 0 1120 26"
        preserveAspectRatio="none"
        className="absolute inset-x-1 top-0 h-[24px] w-[calc(100%-0.5rem)]"
      >
        <path
          d="M0 3 Q188 26 376 4 Q560 28 744 4 Q932 26 1120 3"
          fill="none"
          stroke="rgba(212,212,216,0.52)"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 4 Q188 27 376 5 Q560 29 744 5 Q932 27 1120 4"
          fill="none"
          stroke="rgba(0,0,0,0.4)"
          strokeWidth="0.8"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Subtle twinkling fairy lights — socket anchored cleanly to the wire */}
      {GARLAND_BULBS.map((bulb, i) => (
        <span
          key={i}
          className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${bulb.hideOnMobile ? 'hidden sm:flex' : 'flex'}`}
          style={{ left: bulb.left, top: bulb.top }}
        >
          <span className="h-[3px] w-[3px] rounded-t-[1px] bg-zinc-700" />
          <span
            className={`h-[6px] w-[6px] rounded-full ${bulb.anim}`}
            style={{
              backgroundColor: bulb.color,
              boxShadow: `0 0 8px 2px ${bulb.glow}`,
            }}
          />
        </span>
      ))}

      {/* Far-left pearl silver bauble */}
      <div
        className="ornament-sway-a absolute left-[3.5%] sm:left-[2.2%] top-[5px] flex flex-col items-center"
      >
        <svg viewBox="0 0 22 36" className="h-[28px] w-[17px] sm:h-[31px] sm:w-[19px] drop-shadow-[0_3px_8px_rgba(255,255,255,0.28)]">
          <defs>
            <radialGradient id={`${uid}-orn-silver`} cx="36%" cy="34%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="58%" stopColor="#d4d4d8" />
              <stop offset="100%" stopColor="#52525b" />
            </radialGradient>
          </defs>
          <line x1="11" y1="0" x2="11" y2="12" stroke="rgba(228,228,231,0.75)" strokeWidth="1" />
          <rect x="8.5" y="11" width="5" height="3.2" rx="0.8" fill="#a1a1aa" />
          <circle cx="11" cy="22.5" r="8.2" fill={`url(#${uid}-orn-silver)`} />
          <ellipse cx="8.2" cy="19.6" rx="2.2" ry="1.4" fill="#ffffff" opacity="0.85" transform="rotate(-25 8.2 19.6)" />
        </svg>
      </div>

      {/* Center-left glossy ruby bauble (matches the hero Santa hat accent) */}
      <div
        className="ornament-sway-b hidden sm:flex absolute left-[31.8%] top-[5px] flex-col items-center"
      >
        <svg viewBox="0 0 24 42" className="h-[36px] w-[20px] drop-shadow-[0_4px_10px_rgba(239,68,68,0.35)]">
          <defs>
            <radialGradient id={`${uid}-orn-red-l`} cx="35%" cy="34%" r="68%">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="48%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
          </defs>
          <line x1="12" y1="0" x2="12" y2="13" stroke="rgba(228,228,231,0.75)" strokeWidth="1" />
          <rect x="9.2" y="12" width="5.6" height="3.6" rx="0.9" fill="#d4d4d8" />
          <circle cx="12" cy="25" r="9.2" fill={`url(#${uid}-orn-red-l)`} />
          <path d="M5.6 27.5 Q12 31.3 18.4 27.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
          <ellipse cx="8.9" cy="21.5" rx="2.5" ry="1.5" fill="#ffffff" opacity="0.72" transform="rotate(-24 8.9 21.5)" />
        </svg>
      </div>

      {/* Open center-gap delicate white snowflake charm */}
      <div
        className="ornament-sway-a absolute left-[50%] -translate-x-1/2 top-[14px] flex flex-col items-center"
      >
        <svg viewBox="0 0 26 38" className="h-[32px] w-[22px] sm:h-[36px] sm:w-[25px] drop-shadow-[0_0_8px_rgba(255,255,255,0.55)]">
          <line x1="13" y1="0" x2="13" y2="13" stroke="rgba(244,244,245,0.72)" strokeWidth="1" />
          <g transform="translate(13, 23)" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round">
            <line x1="0" y1="-8.2" x2="0" y2="8.2" />
            <line x1="-7.1" y1="-4.1" x2="7.1" y2="4.1" />
            <line x1="-7.1" y1="4.1" x2="7.1" y2="-4.1" />
            <circle cx="0" cy="0" r="1.8" fill="#ffffff" />
          </g>
        </svg>
      </div>

      {/* Center-right warm champagne-gold star ornament */}
      <div
        className="ornament-sway-b hidden sm:flex absolute left-[65%] top-[5px] flex-col items-center"
      >
        <svg viewBox="0 0 26 38" className="h-[32px] w-[22px] drop-shadow-[0_3px_10px_rgba(251,191,36,0.38)]">
          <defs>
            <linearGradient id={`${uid}-orn-gold`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <line x1="13" y1="0" x2="13" y2="12" stroke="rgba(228,228,231,0.75)" strokeWidth="1" />
          <path
            d="M13 12 L15.7 18.2 L22.4 18.8 L17.3 23.1 L18.8 29.7 L13 26.2 L7.2 29.7 L8.7 23.1 L3.6 18.8 L10.3 18.2 Z"
            fill={`url(#${uid}-orn-gold)`}
            stroke="#fef9c3"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Right corner small ruby bauble */}
      <div
        className="ornament-sway-a absolute right-[3.5%] sm:right-[2.2%] top-[5px] flex flex-col items-center"
      >
        <svg viewBox="0 0 22 36" className="h-[28px] w-[17px] sm:h-[31px] sm:w-[19px] drop-shadow-[0_3px_8px_rgba(239,68,68,0.32)]">
          <defs>
            <radialGradient id={`${uid}-orn-red-r`} cx="35%" cy="34%" r="68%">
              <stop offset="0%" stopColor="#f87171" />
              <stop offset="48%" stopColor="#dc2626" />
              <stop offset="100%" stopColor="#7f1d1d" />
            </radialGradient>
          </defs>
          <line x1="11" y1="0" x2="11" y2="12" stroke="rgba(228,228,231,0.75)" strokeWidth="1" />
          <rect x="8.5" y="11" width="5" height="3.2" rx="0.8" fill="#d4d4d8" />
          <circle cx="11" cy="22.5" r="8" fill={`url(#${uid}-orn-red-r)`} />
          <ellipse cx="8.2" cy="19.6" rx="2.1" ry="1.3" fill="#ffffff" opacity="0.72" transform="rotate(-24 8.2 19.6)" />
        </svg>
      </div>
    </div>
  );
}

export function PanelSnow({ variant }: { variant: PanelSnowVariant }) {
  const uid = useId();
  const flakes = FLAKES_BY_VARIANT[variant];

  return (
    <div
      aria-hidden="true"
      data-snow-zones={SNOW_ZONES_BY_VARIANT[variant]}
      className="pointer-events-none select-none absolute inset-x-0 top-0 z-20"
    >
      {variant === 'hero' && <MiniSnowman snowmanId={uid} />}
      {variant === 'wide' && (
        <>
          <WideGarlandAndOrnaments uid={uid} />
          {/* Left side: pair of small white snowy pine trees */}
          <MiniPineTree
            treeId={`${uid}-left-tall`}
            className="left-9 sm:left-14 -top-[42px] h-[44px] w-[35px]"
          />
          <MiniPineTree
            treeId={`${uid}-left-small`}
            className="left-[68px] sm:left-[92px] -top-[30px] h-[32px] w-[26px]"
          />
          {/* Right side: small white pine tree next to a mini snowman */}
          <MiniPineTree
            treeId={`${uid}-right-tree`}
            className="right-[68px] sm:right-[86px] -top-[38px] h-[40px] w-[32px]"
          />
          <MiniSnowman
            snowmanId={`${uid}-wide-sm`}
            className="right-6 sm:right-9 -top-[45px] sm:-top-[47px] h-[45px] w-[43px] sm:h-[47px] sm:w-[45px]"
          />
        </>
      )}
      {variant === 'currency' && (
        <>
          <MiniPineTree
            treeId={`${uid}-curr-tall`}
            className="left-7 sm:left-9 -top-[24px] h-[25px] w-[20px]"
          />
          <MiniPineTree
            treeId={`${uid}-curr-small`}
            className="left-[46px] sm:left-[54px] -top-[18px] h-[19px] w-[16px]"
          />
        </>
      )}
      {variant === 'compact' && (
        <>
          <MiniPineTree
            treeId={`${uid}-pp-tall`}
            className="right-14 sm:right-[74px] -top-[36px] h-[38px] w-[30px]"
          />
          <MiniPineTree
            treeId={`${uid}-pp-small`}
            className="right-8 sm:right-11 -top-[27px] h-[29px] w-[23px]"
          />
        </>
      )}
      <SnowCapSvg variant={variant} gradId={`snow-${uid}`} />
      {flakes.map((flake, idx) => (
        <span
          key={idx}
          className={`absolute z-20 rounded-full bg-white shadow-[0_0_7px_rgba(255,255,255,0.9)] ${flake.posClass} ${flake.sizeClass} ${flake.animClass}`}
        />
      ))}
    </div>
  );
}
