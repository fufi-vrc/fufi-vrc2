import { useEffect, useRef } from 'react';
import { computeWinterParallax } from '../utils/parallax';

interface TallPineProps {
  id: string;
  x: number;
  baseY: number;
  scale: number;
  variant: 'far' | 'mid' | 'near';
}

function TallPine({ id, x, baseY, scale, variant }: TallPineProps) {
  const gradId = `${id}-g`;
  const capGradId = `${id}-c`;

  const bodyColors =
    variant === 'far'
      ? ['#2f3139', '#191a20', '#0d0e13']
      : variant === 'mid'
        ? ['#6e7280', '#2b2d36', '#14151a']
        : ['#d4d4d8', '#52525b', '#1f2026'];

  const capOpacity = variant === 'far' ? 0.34 : variant === 'mid' ? 0.68 : 0.92;
  const strokeColor =
    variant === 'far'
      ? 'rgba(255,255,255,0.09)'
      : variant === 'mid'
        ? 'rgba(255,255,255,0.22)'
        : 'rgba(255,255,255,0.45)';

  return (
    <g transform={`translate(${x}, ${baseY}) scale(${scale})`}>
      <defs>
        <linearGradient id={gradId} x1="0.3" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor={bodyColors[0]} />
          <stop offset="55%" stopColor={bodyColors[1]} />
          <stop offset="100%" stopColor={bodyColors[2]} />
        </linearGradient>
        <linearGradient id={capGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={capOpacity} />
          <stop offset="100%" stopColor="#d4d4d8" stopOpacity={capOpacity * 0.45} />
        </linearGradient>
      </defs>

      {/* Trunk */}
      <rect x="-7" y="-26" width="14" height="32" rx="2" fill="#18181b" />

      {/* Tier 1 (bottom wide) */}
      <path
        d="M0 -138 Q38 -76 84 -18 Q44 -10 22 -18 Q0 -11 -22 -18 Q-44 -10 -84 -18 Q-38 -76 0 -138 Z"
        fill={`url(#${gradId})`}
        stroke={strokeColor}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      <path
        d="M0 -138 Q22 -102 48 -68 Q28 -61 12 -67 Q0 -62 -12 -67 Q-28 -61 -48 -68 Q-22 -102 0 -138 Z"
        fill={`url(#${capGradId})`}
      />

      {/* Tier 2 */}
      <path
        d="M0 -198 Q32 -140 70 -84 Q36 -76 18 -84 Q0 -77 -18 -84 Q-36 -76 -70 -84 Q-32 -140 0 -198 Z"
        fill={`url(#${gradId})`}
        stroke={strokeColor}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      <path
        d="M0 -198 Q18 -164 40 -134 Q22 -127 10 -133 Q0 -128 -10 -133 Q-22 -127 -40 -134 Q-18 -164 0 -198 Z"
        fill={`url(#${capGradId})`}
      />

      {/* Tier 3 */}
      <path
        d="M0 -256 Q26 -202 56 -148 Q28 -141 14 -148 Q0 -142 -14 -148 Q-28 -141 -56 -148 Q-26 -202 0 -256 Z"
        fill={`url(#${gradId})`}
        stroke={strokeColor}
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
      <path
        d="M0 -256 Q14 -226 32 -200 Q18 -194 8 -199 Q0 -195 -8 -199 Q-18 -194 -32 -200 Q-14 -226 0 -256 Z"
        fill={`url(#${capGradId})`}
      />

      {/* Tier 4 */}
      <path
        d="M0 -308 Q18 -260 40 -212 Q20 -206 10 -212 Q0 -207 -10 -212 Q-20 -206 -40 -212 Q-18 -260 0 -308 Z"
        fill={`url(#${gradId})`}
        stroke={strokeColor}
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path
        d="M0 -308 Q10 -282 23 -260 Q12 -255 0 -260 Q-12 -255 -23 -260 Q-10 -282 0 -308 Z"
        fill={`url(#${capGradId})`}
      />

      {/* Spire crown */}
      <path
        d="M0 -356 Q11 -318 23 -279 Q10 -274 0 -279 Q-10 -274 -23 -279 Q-11 -318 0 -356 Z"
        fill={`url(#${gradId})`}
        stroke={strokeColor}
        strokeWidth="0.75"
        strokeLinejoin="round"
      />
      <path
        d="M0 -356 Q6 -336 12 -315 Q5 -311 0 -314 Q-5 -311 -12 -315 Q-6 -336 0 -356 Z"
        fill="#ffffff"
        fillOpacity={capOpacity}
      />
    </g>
  );
}

const BOKEH_FLAKES = [
  { x: '16%', y: '14%', size: 12, opacity: 0.22, blur: 'blur-[2px]' },
  { x: '44%', y: '24%', size: 7, opacity: 0.3, blur: 'blur-[0.5px]' },
  { x: '26%', y: '38%', size: 16, opacity: 0.16, blur: 'blur-[3px]' },
  { x: '62%', y: '18%', size: 5, opacity: 0.34, blur: '' },
  { x: '52%', y: '48%', size: 10, opacity: 0.2, blur: 'blur-[1.5px]' },
  { x: '18%', y: '62%', size: 8, opacity: 0.28, blur: 'blur-[1px]' },
];

interface SideFrostBlurVeilProps {
  side: 'left' | 'right';
}

/**
 * Progressive frosted-glass blur and dark mist vignette sitting over the side
 * pine layers so both the outer viewport edges and inner transition softly veil
 * the trees without creating harsh cutoffs.
 */
function SideFrostBlurVeil({ side }: SideFrostBlurVeilProps) {
  const dir = side === 'left' ? 'to right' : 'to left';

  return (
    <>
      {/* Velvety outer-edge winter mist gradually veiling the side pines */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${dir}, rgba(5,5,9,0.92) 0%, rgba(6,6,11,0.68) 20%, rgba(8,8,13,0.28) 44%, rgba(8,8,13,0.06) 68%, rgba(8,8,13,0) 84%)`,
        }}
      />

      {/* Soft translucent frosted fog cloud hugging the outer edge */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 90% 72% at ${side === 'left' ? '0%' : '100%'} 48%, rgba(235,238,245,0.13) 0%, rgba(212,212,216,0.055) 42%, rgba(0,0,0,0) 76%)`,
        }}
      />

      {/* Gentle inner transition mist melting the pine silhouettes into the page */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${dir}, rgba(6,6,9,0) 42%, rgba(6,6,9,0.28) 64%, rgba(6,6,9,0.72) 84%, rgba(6,6,9,0.94) 100%)`,
        }}
      />

      {/* Soft cool outer-edge frost glow */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${dir}, rgba(226,232,240,0.09) 0%, rgba(226,232,240,0.035) 26%, rgba(226,232,240,0) 58%)`,
        }}
      />

      {/* Subtle lower horizon fog softening the base of the snowdrifts */}
      <div
        className="absolute inset-x-0 bottom-0 h-[36%]"
        style={{
          background:
            'linear-gradient(to top, rgba(6,6,9,0.68) 0%, rgba(8,8,12,0.24) 45%, rgba(8,8,12,0) 100%)',
        }}
      />

      {/* Subtle upper veil so tree tips dissolve gently into the night sky */}
      <div
        className="absolute inset-x-0 top-0 h-[30%]"
        style={{
          background:
            'linear-gradient(to bottom, rgba(6,6,9,0.72) 0%, rgba(8,8,12,0.26) 50%, rgba(8,8,12,0) 100%)',
        }}
      />
    </>
  );
}


export function SideWinterParallax() {
  const farLeftRef = useRef<HTMLDivElement | null>(null);
  const midLeftRef = useRef<HTMLDivElement | null>(null);
  const nearLeftRef = useRef<HTMLDivElement | null>(null);
  const farRightRef = useRef<HTMLDivElement | null>(null);
  const midRightRef = useRef<HTMLDivElement | null>(null);
  const nearRightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let currentScroll = window.scrollY;

    const apply = () => {
      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const offsets = computeWinterParallax(
        currentScroll,
        maxScroll,
        pointer.x,
        pointer.y
      );

      if (farLeftRef.current) {
        farLeftRef.current.style.transform = `translate3d(${offsets.farX}px, ${offsets.farY}px, 0)`;
      }
      if (midLeftRef.current) {
        midLeftRef.current.style.transform = `translate3d(${offsets.midX}px, ${offsets.midY}px, 0)`;
      }
      if (nearLeftRef.current) {
        nearLeftRef.current.style.transform = `translate3d(${offsets.nearX}px, ${offsets.nearY}px, 0)`;
      }
      if (farRightRef.current) {
        farRightRef.current.style.transform = `translate3d(${-offsets.farX}px, ${offsets.farY}px, 0)`;
      }
      if (midRightRef.current) {
        midRightRef.current.style.transform = `translate3d(${-offsets.midX}px, ${offsets.midY}px, 0)`;
      }
      if (nearRightRef.current) {
        nearRightRef.current.style.transform = `translate3d(${-offsets.nearX}px, ${offsets.nearY}px, 0)`;
      }
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        pointer.x += (pointer.tx - pointer.x) * 0.14;
        pointer.y += (pointer.ty - pointer.y) * 0.14;
        apply();
        if (
          Math.abs(pointer.tx - pointer.x) > 0.004 ||
          Math.abs(pointer.ty - pointer.y) > 0.004
        ) {
          schedule();
        }
      });
    };

    const onScroll = () => {
      currentScroll = window.scrollY;
      schedule();
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      schedule();
    };

    apply();

    if (prefersReduced) return;

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="side-winter-parallax"
      className="pointer-events-none select-none fixed inset-0 -z-[5] hidden min-[1340px]:block overflow-hidden opacity-88"
    >
      {/* LEFT MARGIN FOREST & SNOWDRIFTS */}
      <div
        className="absolute inset-y-0 left-0 w-[clamp(140px,calc((100vw-1152px)/2+48px),430px)]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 100%)',
        }}
      >
        {/* Single soft optical blur wrapper so pines look dreamily veiled */}
        <div className="absolute inset-0 blur-[2.2px]">
        {/* Soft atmospheric frost mist */}
        <div className="absolute -left-24 top-[14%] h-[520px] w-[360px] rounded-full bg-white/[0.045]" />

        {/* Soft bokeh snow in upper left air */}
        {BOKEH_FLAKES.map((f, i) => (
          <span
            key={`l-bokeh-${i}`}
            className={`absolute rounded-full bg-white ${f.blur}`}
            style={{
              left: f.x,
              top: f.y,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
            }}
          />
        ))}

        {/* Far pine layer */}
        <div
          ref={farLeftRef}
          className="absolute inset-x-0 -bottom-24 top-0 will-change-transform opacity-62"
        >
          <svg
            viewBox="0 0 380 900"
            preserveAspectRatio="xMinYMax slice"
            className="h-full w-full"
          >
            <path
              d="M-20 920 L-20 690 Q70 630 165 690 Q255 745 360 725 L360 920 Z"
              fill="#111218"
              fillOpacity="0.72"
            />
            <TallPine id="fl-1" x={45} baseY={735} scale={1.58} variant="far" />
            <TallPine id="fl-2" x={165} baseY={760} scale={1.18} variant="far" />
            <TallPine id="fl-3" x={252} baseY={795} scale={0.78} variant="far" />
          </svg>
        </div>

        {/* Mid frosted pine layer */}
        <div
          ref={midLeftRef}
          className="absolute inset-x-0 -bottom-24 top-0 will-change-transform opacity-82"
        >
          <svg
            viewBox="0 0 380 900"
            preserveAspectRatio="xMinYMax slice"
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="drift-mid-l" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4d4d8" stopOpacity="0.48" />
                <stop offset="42%" stopColor="#3f3f46" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#09090b" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            <path
              d="M-30 920 L-30 740 Q55 685 150 742 Q235 795 345 785 L345 920 Z"
              fill="url(#drift-mid-l)"
            />
            <TallPine id="ml-1" x={12} baseY={780} scale={1.45} variant="mid" />
            <TallPine id="ml-2" x={122} baseY={798} scale={1.08} variant="mid" />
            <TallPine id="ml-3" x={218} baseY={826} scale={0.68} variant="mid" />
          </svg>
        </div>

        {/* Near foreground drift & crisp snow-capped pine */}
        <div
          ref={nearLeftRef}
          className="absolute inset-x-0 -bottom-24 top-0 will-change-transform opacity-92"
        >
          <svg
            viewBox="0 0 380 900"
            preserveAspectRatio="xMinYMax slice"
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="drift-near-l" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
                <stop offset="18%" stopColor="#d4d4d8" stopOpacity="0.65" />
                <stop offset="55%" stopColor="#27272a" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#050507" stopOpacity="0.98" />
              </linearGradient>
            </defs>
            <TallPine id="nl-1" x={66} baseY={846} scale={0.95} variant="near" />
            <path
              d="M-30 920 L-30 806 Q62 764 166 814 Q256 854 352 848 L352 920 Z"
              fill="url(#drift-near-l)"
            />
          </svg>
        </div>
        </div>

        {/* Progressive frosted edge blur veiling the pines */}
        <SideFrostBlurVeil side="left" />
      </div>

      {/* RIGHT MARGIN FOREST & SNOWDRIFTS */}
      <div
        className="absolute inset-y-0 right-0 w-[clamp(140px,calc((100vw-1152px)/2+48px),430px)]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, rgba(0,0,0,0) 100%)',
        }}
      >
        {/* Single soft optical blur wrapper so pines look dreamily veiled */}
        <div className="absolute inset-0 blur-[2.2px]">
        {/* Soft atmospheric frost mist */}
        <div className="absolute -right-24 top-[18%] h-[500px] w-[360px] rounded-full bg-white/[0.045]" />

        {/* Soft bokeh snow in upper right air */}
        {BOKEH_FLAKES.map((f, i) => (
          <span
            key={`r-bokeh-${i}`}
            className={`absolute rounded-full bg-white ${f.blur}`}
            style={{
              right: f.x,
              top: `calc(${f.y} + 4%)`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
            }}
          />
        ))}

        {/* Far pine layer */}
        <div
          ref={farRightRef}
          className="absolute inset-x-0 -bottom-24 top-0 will-change-transform opacity-62"
        >
          <svg
            viewBox="0 0 380 900"
            preserveAspectRatio="xMaxYMax slice"
            className="h-full w-full"
          >
            <path
              d="M400 920 L400 688 Q305 628 210 688 Q120 742 20 726 L20 920 Z"
              fill="#111218"
              fillOpacity="0.72"
            />
            <TallPine id="fr-1" x={338} baseY={736} scale={1.48} variant="far" />
            <TallPine id="fr-2" x={224} baseY={768} scale={1.24} variant="far" />
            <TallPine id="fr-3" x={136} baseY={806} scale={0.68} variant="far" />
          </svg>
        </div>

        {/* Mid frosted pine layer */}
        <div
          ref={midRightRef}
          className="absolute inset-x-0 -bottom-24 top-0 will-change-transform opacity-82"
        >
          <svg
            viewBox="0 0 380 900"
            preserveAspectRatio="xMaxYMax slice"
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="drift-mid-r" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4d4d8" stopOpacity="0.48" />
                <stop offset="42%" stopColor="#3f3f46" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#09090b" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            <path
              d="M410 920 L410 742 Q325 684 228 742 Q144 794 38 784 L38 920 Z"
              fill="url(#drift-mid-r)"
            />
            <TallPine id="mr-1" x={356} baseY={784} scale={1.36} variant="mid" />
            <TallPine id="mr-2" x={246} baseY={798} scale={0.96} variant="mid" />
            <TallPine id="mr-3" x={156} baseY={830} scale={0.62} variant="mid" />
          </svg>
        </div>

        {/* Near foreground drift & crisp snow-capped pine */}
        <div
          ref={nearRightRef}
          className="absolute inset-x-0 -bottom-24 top-0 will-change-transform opacity-92"
        >
          <svg
            viewBox="0 0 380 900"
            preserveAspectRatio="xMaxYMax slice"
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="drift-near-r" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
                <stop offset="18%" stopColor="#d4d4d8" stopOpacity="0.65" />
                <stop offset="55%" stopColor="#27272a" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#050507" stopOpacity="0.98" />
              </linearGradient>
            </defs>
            <TallPine id="nr-1" x={306} baseY={846} scale={0.92} variant="near" />
            <path
              d="M410 920 L410 808 Q316 764 214 814 Q124 854 28 848 L28 920 Z"
              fill="url(#drift-near-r)"
            />
          </svg>
        </div>
        </div>

        {/* Progressive frosted edge blur veiling the pines */}
        <SideFrostBlurVeil side="right" />
      </div>
    </div>
  );
}
