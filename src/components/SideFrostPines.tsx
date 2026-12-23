interface SimpleWhitePineProps {
  id: string;
  x: number;
  baseY: number;
  scale: number;
  opacity?: number;
}

/**
 * Simple three-tier snowy white pine matching the minimalist monochrome trees
 * on the site panels.
 */
function SimpleWhitePine({ id, x, baseY, scale, opacity = 1 }: SimpleWhitePineProps) {
  const gradId = `${id}-grad`;

  return (
    <g transform={`translate(${x}, ${baseY}) scale(${scale})`} opacity={opacity}>
      <defs>
        <linearGradient id={gradId} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="65%" stopColor="#e4e4e7" stopOpacity="0.84" />
          <stop offset="100%" stopColor="#a1a1aa" stopOpacity="0.52" />
        </linearGradient>
      </defs>

      {/* Monochrome trunk */}
      <rect x="-6" y="-22" width="12" height="26" rx="2" fill="#3f3f46" fillOpacity="0.7" />

      {/* Bottom tier */}
      <path
        d="M0 -138 L66 -22 Q0 -12 -66 -22 Z"
        fill={`url(#${gradId})`}
        stroke="#f4f4f5"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Middle tier */}
      <path
        d="M0 -216 L52 -96 Q0 -86 -52 -96 Z"
        fill={`url(#${gradId})`}
        stroke="#f4f4f5"
        strokeOpacity="0.52"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Top tier */}
      <path
        d="M0 -286 L36 -166 Q0 -158 -36 -166 Z"
        fill="#ffffff"
        fillOpacity="0.95"
        stroke="#ffffff"
        strokeOpacity="0.65"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </g>
  );
}

interface SideFrostVeilProps {
  side: 'left' | 'right';
}

function SideFrostVeil({ side }: SideFrostVeilProps) {
  const dir = side === 'left' ? 'to right' : 'to left';

  return (
    <>
      {/* Smooth dark-frost mist veiling the outer edges of the pines */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${dir}, rgba(5,5,8,0.84) 0%, rgba(6,6,10,0.48) 26%, rgba(8,8,12,0.12) 56%, rgba(8,8,12,0) 82%)`,
        }}
      />
      {/* Subtle inner transition mist dissolving pines smoothly into the background */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${dir}, rgba(5,5,8,0) 48%, rgba(5,5,8,0.4) 72%, rgba(5,5,8,0.88) 100%)`,
        }}
      />
      {/* Gentle bottom and top horizon fade */}
      <div
        className="absolute inset-x-0 bottom-0 h-[26%]"
        style={{
          background:
            'linear-gradient(to top, rgba(5,5,8,0.68) 0%, rgba(5,5,8,0.2) 50%, rgba(5,5,8,0) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[34%]"
        style={{
          background:
            'linear-gradient(to bottom, rgba(5,5,8,0.72) 0%, rgba(5,5,8,0.2) 55%, rgba(5,5,8,0) 100%)',
        }}
      />
    </>
  );
}

/**
 * Simple blurred white pine trees with smooth frosted side vignettes framing
 * wide viewports without overlapping central content panels.
 */
export function SideFrostPines() {
  return (
    <div
      aria-hidden="true"
      data-testid="side-frost-pines"
      className="pointer-events-none select-none fixed inset-0 -z-[5] hidden min-[1340px]:block overflow-hidden"
    >
      {/* Left side margin */}
      <div
        className="absolute inset-y-0 left-0 w-[clamp(150px,calc((100vw-1152px)/2+48px),420px)]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 54%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 54%, rgba(0,0,0,0) 100%)',
        }}
      >
        <div className="absolute inset-0 blur-[2.4px] opacity-85">
          <svg
            viewBox="0 0 360 900"
            preserveAspectRatio="xMinYMax slice"
            className="h-full w-full"
          >
            <SimpleWhitePine id="lp-back" x={198} baseY={892} scale={1.18} opacity={0.42} />
            <SimpleWhitePine id="lp-mid" x={108} baseY={904} scale={1.5} opacity={0.68} />
            <SimpleWhitePine id="lp-front" x={28} baseY={912} scale={1.26} opacity={0.82} />
          </svg>
        </div>
        <SideFrostVeil side="left" />
      </div>

      {/* Right side margin */}
      <div
        className="absolute inset-y-0 right-0 w-[clamp(150px,calc((100vw-1152px)/2+48px),420px)]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 54%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 54%, rgba(0,0,0,0) 100%)',
        }}
      >
        <div className="absolute inset-0 blur-[2.4px] opacity-85">
          <svg
            viewBox="0 0 360 900"
            preserveAspectRatio="xMaxYMax slice"
            className="h-full w-full"
          >
            <SimpleWhitePine id="rp-back" x={166} baseY={896} scale={1.06} opacity={0.42} />
            <SimpleWhitePine id="rp-mid" x={256} baseY={906} scale={1.42} opacity={0.68} />
            <SimpleWhitePine id="rp-front" x={332} baseY={912} scale={1.18} opacity={0.82} />
          </svg>
        </div>
        <SideFrostVeil side="right" />
      </div>
    </div>
  );
}
