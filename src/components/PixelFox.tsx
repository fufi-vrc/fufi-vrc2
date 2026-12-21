import { useEffect, useRef, useState } from 'react';
import {
  EDGE_MARGIN,
  FOX_HALF_WIDTH,
  FOX_HEIGHT,
  FOX_WIDTH,
  clamp,
  computeThrowVelocity,
  findLandingPlatform,
  parseSnowZones,
  stepAirborneFox,
  stepGroundedFox,
  type FoxMode,
  type FoxPhysicsState,
  type PlatformRect,
  type PointerSample,
  type WorldBounds,
} from '../utils/foxPhysics';
import {
  COMPILED_FOX_SPRITES,
  SPRITE_COLS,
  SPRITE_ROWS,
  type FoxSpriteName,
} from './foxSprites';

interface PixelParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'puff' | 'heart' | 'zzz';
}

const MINECRAFT_RUS_NICK_ROWS: readonly string[] = [
  '#####...............................',
  '#...#...............................',
  '#...#.#...#..####.#.....#...#..####.',
  '#...#.#..##.#.....#.....#..#......#.',
  '#...#.#.#.#.#.....####..###....####.',
  '#...#.##..#.#.....#...#.#..#..#...#.',
  '#...#.#...#..####.####..#...#..####.',
];

const NICK_GLYPH_PIXELS: ReadonlyArray<{ x: number; y: number }> = (() => {
  const pts: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < MINECRAFT_RUS_NICK_ROWS.length; y++) {
    const row = MINECRAFT_RUS_NICK_ROWS[y];
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '#') {
        pts.push({ x, y });
      }
    }
  }
  return pts;
})();

interface FlyingSnowball {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  life: number;
  duration: number;
}

interface ScreenSnowSplat {
  id: number;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  seed: number;
}

const SPLAT_PIXELS: ReadonlyArray<{ x: number; y: number; w: number; h: number; fill: string }> = [
  { x: 5, y: 2, w: 4, h: 2, fill: '#ffffff' },
  { x: 3, y: 4, w: 9, h: 2, fill: '#ffffff' },
  { x: 2, y: 6, w: 11, h: 3, fill: '#f4f4f5' },
  { x: 4, y: 9, w: 8, h: 2, fill: '#e4e4e7' },
  { x: 6, y: 11, w: 4, h: 2, fill: '#d4d4d8' },
  // Scattered splash pixels
  { x: 1, y: 2, w: 2, h: 2, fill: '#ffffff' },
  { x: 12, y: 3, w: 2, h: 2, fill: '#e4e4e7' },
  { x: 14, y: 7, w: 2, h: 1, fill: '#ffffff' },
  { x: 0, y: 8, w: 1, h: 2, fill: '#e4e4e7' },
  { x: 3, y: 12, w: 2, h: 2, fill: '#ffffff' },
  { x: 11, y: 11, w: 2, h: 2, fill: '#e4e4e7' },
  { x: 7, y: 14, w: 2, h: 2, fill: '#ffffff' },
];

function collectPlatforms(): PlatformRect[] {
  const nodes = document.querySelectorAll<HTMLElement>(
    '.glass-panel, .glass-panel-glow, footer, [data-fox-platform]'
  );
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const seen = new Set<HTMLElement>();
  const result: PlatformRect[] = [];
  let autoIndex = 0;

  nodes.forEach((el) => {
    if (seen.has(el)) return;
    seen.add(el);

    if (el.closest('[role="dialog"]') || el.closest('header')) {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width < 72 || rect.height < 36) {
      return;
    }

    const top = rect.top + scrollY;
    if (top < 72) {
      return;
    }

    let id = el.dataset.foxId;
    if (!id) {
      id = `fox-plat-${autoIndex++}`;
      el.dataset.foxId = id;
    }

    const snowEl = el.querySelector<HTMLElement>('[data-snow-zones]');
    const snowZones = parseSnowZones(snowEl?.dataset.snowZones);

    result.push({
      id,
      left: rect.left + scrollX,
      right: rect.right + scrollX,
      top,
      bottom: rect.bottom + scrollY,
      snowZones,
    });
  });

  return result;
}

function chooseSprite(state: FoxPhysicsState): FoxSpriteName {
  switch (state.mode) {
    case 'grabbed':
      return 'grabbed';
    case 'airborne':
      return 'airborne';
    case 'happy':
      return 'happy';
    case 'scoop':
      return state.modeTimer > 0.36 ? 'scoop1' : 'scoop2';
    case 'throw':
      return 'throw';
    case 'walk': {
      const idx = Math.floor(state.animTime * 8) % 4;
      return (['walk1', 'walk2', 'walk3', 'walk4'] as const)[idx];
    }
    case 'sit': {
      const idx = Math.floor(state.animTime * 2.4) % 2;
      return idx === 0 ? 'sit1' : 'sit2';
    }
    case 'sleep': {
      const idx = Math.floor(state.animTime * 1.15) % 2;
      return idx === 0 ? 'sleep1' : 'sleep2';
    }
    case 'idle':
    default: {
      // Periodic quick blink every ~3.4 seconds
      const cycle = state.animTime % 3.4;
      if (cycle > 3.22) {
        return 'blink';
      }
      return Math.floor(state.animTime * 2) % 2 === 0 ? 'idle1' : 'idle2';
    }
  }
}

function getViewportBounds(): WorldBounds {
  const scrollY = window.scrollY;
  const docHeight = Math.max(
    document.documentElement.scrollHeight,
    window.innerHeight
  );
  return {
    minX: 0,
    maxX: window.innerWidth,
    minY: Math.max(66, scrollY + 66),
    maxY: Math.min(docHeight - 4, scrollY + window.innerHeight - 4),
  };
}

export function PixelFox() {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const spriteWrapRef = useRef<HTMLDivElement | null>(null);
  const particleLayerRef = useRef<HTMLDivElement | null>(null);
  const screenLayerRef = useRef<HTMLDivElement | null>(null);

  const [spriteName, setSpriteName] = useState<FoxSpriteName>('idle1');
  const [foxMode, setFoxMode] = useState<FoxMode>('idle');
  const [facing, setFacing] = useState<1 | -1>(1);
  const [initialized, setInitialized] = useState(false);
  const [snortText, setSnortText] = useState<string | null>(null);
  const snortTimeoutRef = useRef<number | null>(null);

  const physicsRef = useRef<FoxPhysicsState>({
    x: 720,
    y: 260,
    vx: 0,
    vy: 0,
    facing: 1,
    mode: 'walk',
    platformId: null,
    modeTimer: 1.8,
    animTime: 0,
    squash: 0,
    rotation: 0,
    spinRate: 0,
    happyTimer: 0,
    goal: null,
    snowCooldown: 2.4,
    sleepCooldown: 12.0,
    snortCooldown: 5.5,
    dropIgnoreId: null,
    dropIgnoreTimer: 0,
    throwPending: false,
  });

  const snowballsRef = useRef<FlyingSnowball[]>([]);
  const splatsRef = useRef<ScreenSnowSplat[]>([]);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
    dragDist: number;
    samples: PointerSample[];
  }>({
    active: false,
    pointerId: null,
    offsetX: 0,
    offsetY: 0,
    startX: 0,
    startY: 0,
    dragDist: 0,
    samples: [],
  });

  const particlesRef = useRef<PixelParticle[]>([]);
  const nextParticleIdRef = useRef(1);
  const lastModeRef = useRef<FoxMode>('idle');
  const lastSpriteRef = useRef<FoxSpriteName>('idle1');
  const lastFacingRef = useRef<1 | -1>(1);

  const spawnParticles = (
    x: number,
    y: number,
    kind: 'puff' | 'heart' | 'zzz',
    count: number
  ) => {
    for (let i = 0; i < count; i++) {
      if (kind === 'zzz') {
        particlesRef.current.push({
          id: nextParticleIdRef.current++,
          x: x - 6 + (Math.random() - 0.5) * 6,
          y: y - 18,
          vx: (Math.random() - 0.35) * 14,
          vy: -22 - Math.random() * 8,
          life: 0,
          maxLife: 1.55,
          kind: 'zzz',
        });
        continue;
      }
      const angle =
        kind === 'heart'
          ? -Math.PI / 2 + (Math.random() - 0.5) * 0.9
          : Math.PI + (Math.random() - 0.5) * Math.PI;
      const speed =
        kind === 'heart' ? 42 + Math.random() * 34 : 36 + Math.random() * 88;
      particlesRef.current.push({
        id: nextParticleIdRef.current++,
        x: x + (Math.random() - 0.5) * 18,
        y: y - (kind === 'heart' ? 28 : 4),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'puff' ? 28 : 20),
        life: 0,
        maxLife: kind === 'heart' ? 0.85 : 0.45,
        kind,
      });
    }
    if (particlesRef.current.length > 22) {
      particlesRef.current.splice(0, particlesRef.current.length - 22);
    }
  };

  useEffect(() => {
    let platforms = collectPlatforms();
    const state = physicsRef.current;

    // Pick initial hero showcase panel above the fold
    if (platforms.length > 0) {
      const hero =
        platforms.find(
          (p) => p.top >= 100 && p.top <= 280 && p.right - p.left >= 240
        ) ??
        platforms.find(
          (p) => p.top >= 100 && p.top <= window.innerHeight * 0.72 && p.right - p.left >= 200
        ) ??
        platforms[0];
      state.platformId = hero.id;
      state.x = hero.left + (hero.right - hero.left) * 0.34;
      state.y = hero.top;
      state.mode = 'walk';
      state.modeTimer = 1.4;

      if (buttonRef.current) {
        const leftPx = state.x - FOX_HALF_WIDTH;
        const topPx = state.y - FOX_HEIGHT;
        buttonRef.current.style.transform = `translate3d(${leftPx.toFixed(1)}px, ${topPx.toFixed(1)}px, 0)`;
        buttonRef.current.dataset.foxX = String(Math.round(state.x));
        buttonRef.current.dataset.foxY = String(Math.round(state.y));
      }
    }

    setInitialized(true);

    let lastPlatformScan = performance.now();
    let offscreenTime = 0;
    let sleepZzzTimer = 0;
    let lastFrameTime = performance.now();
    let rafId = 0;

    const refreshPlatforms = () => {
      platforms = collectPlatforms();
      lastPlatformScan = performance.now();
    };

    window.addEventListener('resize', refreshPlatforms);
    window.addEventListener('scroll', refreshPlatforms, { passive: true });

    const renderParticlesDom = (dt: number) => {
      const container = particleLayerRef.current;
      if (!container) return;

      const list = particlesRef.current;
      if (list.length === 0) {
        if (container.childElementCount > 0) {
          container.replaceChildren();
        }
        return;
      }

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'puff') {
          p.vy += 160 * dt;
        } else if (p.kind === 'heart') {
          p.vy -= 18 * dt;
        } else {
          p.vx += Math.sin(p.life * 4.5) * 8 * dt;
        }
      }

      const frag = document.createDocumentFragment();
      for (const p of list) {
        const t = p.life / p.maxLife;
        const opacity = Math.max(0, 1 - t);
        const node = document.createElement('div');
        node.style.position = 'absolute';
        node.style.left = '0';
        node.style.top = '0';
        node.style.pointerEvents = 'none';
        node.style.opacity = opacity.toFixed(2);
        node.style.transform = `translate3d(${Math.round(p.x)}px, ${Math.round(p.y)}px, 0)`;

        if (p.kind === 'heart') {
          node.innerHTML =
            '<svg width="12" height="12" viewBox="0 0 6 6" shape-rendering="crispEdges"><rect x="1" y="1" width="1" height="1" fill="#ffffff"/><rect x="4" y="1" width="1" height="1" fill="#ffffff"/><rect x="0" y="2" width="6" height="1" fill="#ffffff"/><rect x="1" y="3" width="4" height="1" fill="#e4e4e7"/><rect x="2" y="4" width="2" height="1" fill="#ffffff"/></svg>';
        } else if (p.kind === 'zzz') {
          node.innerHTML =
            '<svg width="10" height="10" viewBox="0 0 5 5" shape-rendering="crispEdges"><rect x="1" y="1" width="4" height="1" fill="#3f3f46"/><rect x="3" y="2" width="1" height="1" fill="#3f3f46"/><rect x="2" y="3" width="1" height="1" fill="#3f3f46"/><rect x="1" y="4" width="4" height="1" fill="#3f3f46"/><rect x="0" y="0" width="4" height="1" fill="#ffffff"/><rect x="2" y="1" width="1" height="1" fill="#ffffff"/><rect x="1" y="2" width="1" height="1" fill="#ffffff"/><rect x="0" y="3" width="4" height="1" fill="#ffffff"/></svg>';
        } else {
          node.style.width = '4px';
          node.style.height = '4px';
          node.style.backgroundColor = '#ffffff';
        }
        frag.appendChild(node);
      }
      container.replaceChildren(frag);
    };

    const spawnScreenSnowball = () => {
      const startX = state.x - window.scrollX;
      const startY = state.y - window.scrollY - 22;
      const targetX = clamp(
        window.innerWidth * (0.22 + Math.random() * 0.56),
        64,
        window.innerWidth - 64
      );
      const targetY = clamp(
        window.innerHeight * (0.2 + Math.random() * 0.52),
        90,
        window.innerHeight - 90
      );
      snowballsRef.current.push({
        id: nextParticleIdRef.current++,
        startX,
        startY,
        targetX,
        targetY,
        life: 0,
        duration: 0.36,
      });
    };

    const renderScreenEffectsDom = (dt: number) => {
      const screenLayer = screenLayerRef.current;
      if (!screenLayer) return;

      const balls = snowballsRef.current;
      const splats = splatsRef.current;

      if (balls.length === 0 && splats.length === 0) {
        if (screenLayer.childElementCount > 0) {
          screenLayer.replaceChildren();
        }
        return;
      }

      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.life += dt;
        if (b.life >= b.duration) {
          splats.push({
            id: nextParticleIdRef.current++,
            x: b.targetX,
            y: b.targetY,
            life: 0,
            maxLife: 4.5,
            seed: (b.id * 37) % 360,
          });
          if (splats.length > 6) {
            splats.shift();
          }
          balls.splice(i, 1);
        }
      }

      for (let i = splats.length - 1; i >= 0; i--) {
        splats[i].life += dt;
        if (splats[i].life >= splats[i].maxLife) {
          splats.splice(i, 1);
        }
      }

      const frag = document.createDocumentFragment();

      for (const s of splats) {
        const progress = s.life / s.maxLife;
        const opacity =
          progress < 0.08
            ? 0.92
            : progress < 0.55
              ? 0.85
              : Math.max(0, 0.85 * (1 - (progress - 0.55) / 0.45));
        const slideY = progress * 10;

        const el = document.createElement('div');
        el.dataset.testid = 'screen-snow-splat';
        el.style.position = 'absolute';
        el.style.left = '0';
        el.style.top = '0';
        el.style.width = '76px';
        el.style.height = '76px';
        el.style.pointerEvents = 'none';
        el.style.opacity = opacity.toFixed(2);
        el.style.filter = 'drop-shadow(0 0 8px rgba(255,255,255,0.4))';
        el.style.transform = `translate3d(${Math.round(s.x - 38)}px, ${Math.round(s.y - 38 + slideY)}px, 0) rotate(${s.seed % 20 - 10}deg)`;

        const rectsHtml = SPLAT_PIXELS.map(
          (p) =>
            `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${p.fill}"/>`
        ).join('');
        el.innerHTML = `<svg width="76" height="76" viewBox="0 0 16 16" shape-rendering="crispEdges">${rectsHtml}</svg>`;
        frag.appendChild(el);
      }

      for (const b of balls) {
        const t = clamp(b.life / b.duration, 0, 1);
        const curX = b.startX + (b.targetX - b.startX) * t;
        const arcY = -Math.sin(t * Math.PI) * 44;
        const curY = b.startY + (b.targetY - b.startY) * t + arcY;
        const scale = 0.7 + t * 2.9;

        const el = document.createElement('div');
        el.dataset.testid = 'fox-snowball';
        el.style.position = 'absolute';
        el.style.left = '0';
        el.style.top = '0';
        el.style.width = '18px';
        el.style.height = '18px';
        el.style.pointerEvents = 'none';
        el.style.filter = 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))';
        el.style.transform = `translate3d(${Math.round(curX - 9)}px, ${Math.round(curY - 9)}px, 0) scale(${scale.toFixed(2)})`;
        el.innerHTML =
          '<svg width="18" height="18" viewBox="0 0 6 6" shape-rendering="crispEdges"><rect x="1" y="0" width="4" height="6" fill="#d4d4d8"/><rect x="0" y="1" width="6" height="4" fill="#e4e4e7"/><rect x="1" y="1" width="4" height="4" fill="#ffffff"/><rect x="1" y="1" width="2" height="1" fill="#ffffff"/></svg>';
        frag.appendChild(el);
      }

      screenLayer.replaceChildren(frag);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      if (now - lastPlatformScan > 220) {
        refreshPlatforms();
      }

      const currentPlatform =
        state.platformId !== null
          ? platforms.find((p) => p.id === state.platformId) ?? null
          : null;

      if (state.mode === 'grabbed') {
        state.animTime += dt;
        state.squash = Math.max(0, state.squash - dt * 5);
        // Gentle pendulum tilt based on recent drag horizontal movement
        const samples = dragRef.current.samples;
        let dragTilt = 0;
        if (samples.length >= 2) {
          const prev = samples[Math.max(0, samples.length - 3)];
          const last = samples[samples.length - 1];
          const span = Math.max(16, last.time - prev.time);
          const vxApprox = ((last.x - prev.x) / span) * 1000;
          dragTilt = clamp(-vxApprox * 0.025, -24, 24);
        }
        state.rotation += (dragTilt - state.rotation) * Math.min(1, dt * 14);
      } else if (state.mode === 'airborne') {
        state.animTime += dt;
        const bounds = getViewportBounds();
        const res = stepAirborneFox(state, dt, platforms, bounds);
        if (res.bounced && res.impactSpeed > 180) {
          spawnParticles(state.x, state.y, 'puff', 4);
        }
        if (res.landed) {
          spawnParticles(state.x, state.y, 'puff', 5);
        }
      } else {
        // Check if fox was left behind far outside the scrolled viewport
        const viewTop = window.scrollY + 64;
        const viewBottom = window.scrollY + window.innerHeight;
        if (state.y < viewTop - 60 || state.y > viewBottom + 90) {
          offscreenTime += dt;
          if (offscreenTime > 1.35 && platforms.length > 0) {
            const visible = platforms.filter(
              (p) =>
                p.top >= viewTop + 56 &&
                p.top <= viewBottom - 36 &&
                p.right - p.left >= 90
            );
            if (visible.length > 0) {
              const target =
                visible[Math.floor(Math.random() * visible.length)];
              const margin = Math.min(EDGE_MARGIN + 10, (target.right - target.left) * 0.25);
              state.x = clamp(
                target.left + (target.right - target.left) * (0.3 + Math.random() * 0.4),
                target.left + margin,
                target.right - margin
              );
              state.y = Math.max(viewTop + FOX_HEIGHT, target.top - 96);
              state.vx = (Math.random() - 0.5) * 40;
              state.vy = 40;
              state.mode = 'airborne';
              state.platformId = null;
              state.spinRate = 0;
              offscreenTime = 0;
            }
          }
        } else {
          offscreenTime = 0;
        }

        if (state.mode !== 'airborne') {
          const groundRes = stepGroundedFox(
            state,
            dt,
            currentPlatform,
            platforms,
            Math.random,
            { top: viewTop, bottom: viewBottom }
          );
          if (state.mode === 'sleep') {
            sleepZzzTimer -= dt;
            if (sleepZzzTimer <= 0) {
              sleepZzzTimer = 1.25;
              spawnParticles(state.x, state.y, 'zzz', 1);
            }
          } else {
            sleepZzzTimer = 0.25;
          }
          if (groundRes.snortPhrase) {
            setSnortText(groundRes.snortPhrase);
            if (snortTimeoutRef.current !== null) {
              window.clearTimeout(snortTimeoutRef.current);
            }
            snortTimeoutRef.current = window.setTimeout(() => {
              setSnortText(null);
              snortTimeoutRef.current = null;
            }, 2100);
          }
          if (groundRes.scoopedSnow) {
            spawnParticles(state.x + state.facing * 12, state.y, 'puff', 4);
          }
          if (groundRes.spawnedSnowball) {
            spawnParticles(state.x + state.facing * 14, state.y - 16, 'puff', 5);
            spawnScreenSnowball();
          }
        }
      }

      // Sync DOM transforms smoothly at 60fps
      const btn = buttonRef.current;
      const spriteWrap = spriteWrapRef.current;
      if (btn) {
        const leftPx = state.x - FOX_HALF_WIDTH;
        const topPx = state.y - FOX_HEIGHT;
        btn.style.transform = `translate3d(${leftPx.toFixed(1)}px, ${topPx.toFixed(1)}px, 0)`;
        btn.dataset.foxX = String(Math.round(state.x));
        btn.dataset.foxY = String(Math.round(state.y));
        btn.dataset.foxPlatform = state.platformId ?? '';
      }

      if (spriteWrap) {
        const scaleX = state.facing * (1 + state.squash * 0.16);
        const scaleY = 1 - state.squash * 0.18;
        spriteWrap.style.transform = `rotate(${state.rotation.toFixed(1)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
      }

      renderParticlesDom(dt);
      renderScreenEffectsDom(dt);

      const nextSprite = chooseSprite(state);
      if (nextSprite !== lastSpriteRef.current) {
        lastSpriteRef.current = nextSprite;
        setSpriteName(nextSprite);
      }
      if (state.mode !== lastModeRef.current) {
        lastModeRef.current = state.mode;
        setFoxMode(state.mode);
      }
      if (state.facing !== lastFacingRef.current) {
        lastFacingRef.current = state.facing;
        setFacing(state.facing);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', refreshPlatforms);
      window.removeEventListener('scroll', refreshPlatforms);
      if (snortTimeoutRef.current !== null) {
        window.clearTimeout(snortTimeoutRef.current);
        snortTimeoutRef.current = null;
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    if (snortTimeoutRef.current !== null) {
      window.clearTimeout(snortTimeoutRef.current);
      snortTimeoutRef.current = null;
    }
    setSnortText(null);

    const docX = e.clientX + window.scrollX;
    const docY = e.clientY + window.scrollY;
    const state = physicsRef.current;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      offsetX: state.x - docX,
      offsetY: state.y - docY,
      startX: docX,
      startY: docY,
      dragDist: 0,
      samples: [{ x: docX, y: docY, time: performance.now() }],
    };

    state.mode = 'grabbed';
    state.platformId = null;
    state.goal = null;
    state.dropIgnoreId = null;
    state.dropIgnoreTimer = 0;
    state.throwPending = false;
    state.vx = 0;
    state.vy = 0;
    state.spinRate = 0;
    state.happyTimer = 0;

    lastModeRef.current = 'grabbed';
    setFoxMode('grabbed');
    setSpriteName('grabbed');

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors in synthetic environments
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const docX = e.clientX + window.scrollX;
    const docY = e.clientY + window.scrollY;
    const now = performance.now();
    const bounds = getViewportBounds();

    drag.dragDist = Math.max(
      drag.dragDist,
      Math.hypot(docX - drag.startX, docY - drag.startY)
    );
    drag.samples.push({ x: docX, y: docY, time: now });
    if (drag.samples.length > 10) {
      drag.samples.shift();
    }

    const state = physicsRef.current;
    const prevX = state.x;
    state.x = clamp(
      docX + drag.offsetX,
      bounds.minX + FOX_HALF_WIDTH,
      bounds.maxX - FOX_HALF_WIDTH
    );
    state.y = clamp(
      docY + drag.offsetY,
      bounds.minY + FOX_HEIGHT,
      bounds.maxY
    );

    if (Math.abs(state.x - prevX) > 1.5) {
      state.facing = state.x > prevX ? 1 : -1;
    }
  };

  const finishGrab = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    drag.pointerId = null;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release errors
    }

    const state = physicsRef.current;
    const now = performance.now();
    const { vx, vy } = computeThrowVelocity(drag.samples, now);
    const speed = Math.hypot(vx, vy);

    // Quick click / tiny tap = pet the fox!
    if (drag.dragDist < 8 && speed < 140) {
      const platforms = collectPlatforms();
      const landed = findLandingPlatform(state.y - 10, state.y + 12, state.x, platforms);
      state.mode = 'happy';
      state.happyTimer = 0.9;
      state.platformId = landed?.id ?? null;
      if (landed) {
        state.y = landed.top;
      }
      state.vx = 0;
      state.vy = 0;
      state.rotation = 0;
      state.squash = 0.35;
      spawnParticles(state.x, state.y, 'heart', 3);
      lastModeRef.current = 'happy';
      setFoxMode('happy');
      setSpriteName('happy');
      return;
    }

    // Launch with throw physics!
    state.mode = 'airborne';
    state.platformId = null;
    state.vx = vx;
    state.vy = vy;
    state.facing = Math.abs(vx) > 25 ? (vx >= 0 ? 1 : -1) : state.facing;
    state.spinRate = speed > 920 ? clamp(vx * 0.42, -520, 520) : 0;
    spawnParticles(state.x, state.y, 'puff', 4);

    lastModeRef.current = 'airborne';
    setFoxMode('airborne');
    setSpriteName('airborne');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const state = physicsRef.current;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      state.mode = 'airborne';
      state.platformId = null;
      state.vx = state.facing * 210;
      state.vy = -520;
      state.spinRate = 0;
      spawnParticles(state.x, state.y, 'heart', 2);
      setFoxMode('airborne');
      setSpriteName('airborne');
    }
  };

  const rects = COMPILED_FOX_SPRITES[spriteName];

  return (
    <>
      <div
        aria-hidden={!initialized}
        className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      >
        <div ref={particleLayerRef} className="pointer-events-none absolute inset-0" />
        <button
          ref={buttonRef}
          type="button"
          data-testid="pixel-fox"
          data-fox-state={foxMode}
          data-fox-facing={facing}
          data-fox-x={Math.round(physicsRef.current.x)}
          data-fox-y={Math.round(physicsRef.current.y)}
          data-fox-platform={physicsRef.current.platformId ?? ''}
          aria-label="Белая пиксельная лисичка Писька — погладьте или перетащите и бросьте"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishGrab}
          onPointerCancel={finishGrab}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onKeyDown={handleKeyDown}
          className={`pointer-events-auto absolute top-0 left-0 flex items-end justify-center w-[56px] h-[44px] touch-none select-none overflow-visible transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-lg ${
            foxMode === 'grabbed' ? 'cursor-grabbing' : 'cursor-grab'
          } ${initialized ? 'opacity-100' : 'opacity-0'}`}
        >
          {snortText && foxMode !== 'sleep' && foxMode !== 'grabbed' && (
            <span
              data-testid="fox-snort"
              className={`pointer-events-none select-none absolute bottom-[34px] font-pixel text-[10px] leading-none text-white/95 whitespace-nowrap [text-shadow:1px_1px_0_#000,-1px_0_0_#000,0_-1px_0_#000,0_2px_6px_rgba(0,0,0,0.9)] animate-price-pop ${
                facing === 1 ? 'left-full ml-1.5' : 'right-full mr-1.5'
              }`}
            >
              {snortText}
            </span>
          )}
          <span
            data-testid="pixel-fox-nametag"
            className={`pointer-events-none select-none absolute left-1/2 -translate-x-1/2 px-1.5 py-[2px] bg-black/55 inline-flex items-center justify-center transition-[bottom] duration-200 ${
              foxMode === 'sleep' ? 'bottom-[26px]' : 'bottom-[42px]'
            }`}
          >
            <svg
              width="64"
              height="14"
              viewBox="0 0 36 8"
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="block"
            >
              <g fill="#3f3f3f" transform="translate(1 1)">
                {NICK_GLYPH_PIXELS.map((p, i) => (
                  <rect key={`s-${i}`} x={p.x} y={p.y} width={1} height={1} />
                ))}
              </g>
              <g fill="#ffffff">
                {NICK_GLYPH_PIXELS.map((p, i) => (
                  <rect key={`f-${i}`} x={p.x} y={p.y} width={1} height={1} />
                ))}
              </g>
            </svg>
            <span className="sr-only">Писька</span>
          </span>
          <div
            ref={spriteWrapRef}
            className="origin-bottom will-change-transform drop-shadow-[0_3px_8px_rgba(0,0,0,0.75)]"
          >
            <svg
              viewBox={`0 0 ${SPRITE_COLS} ${SPRITE_ROWS}`}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="w-[54px] h-[43px] block"
            >
              {rects.map((r, i) => (
                <rect
                  key={i}
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={1}
                  fill={r.fill}
                />
              ))}
            </svg>
          </div>
        </button>
      </div>

      {/* Screen-space layer for flying snowballs and temporary screen snow splats */}
      <div
        ref={screenLayerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      />
    </>
  );
}
