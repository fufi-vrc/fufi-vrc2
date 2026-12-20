import { useEffect, useRef } from 'react';

interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

interface Dust {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  driftPhase: number;
  twinkleSpeed: number;
}

export function AnimatedBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(320, Math.floor(window.innerWidth));
    let height = Math.max(320, Math.floor(window.innerHeight));

    const orbs: Orb[] = [
      { x: width * 0.14, y: height * 0.2, vx: 0.42, vy: 0.22, radius: 520, alpha: 0.28, phase: 0.2 },
      { x: width * 0.86, y: height * 0.18, vx: -0.36, vy: 0.26, radius: 460, alpha: 0.24, phase: 1.7 },
      { x: width * 0.46, y: height * 0.68, vx: 0.28, vy: -0.22, radius: 580, alpha: 0.2, phase: 3.1 },
      { x: width * 0.82, y: height * 0.82, vx: -0.32, vy: -0.16, radius: 440, alpha: 0.18, phase: 4.5 },
      { x: width * 0.25, y: height * 0.88, vx: 0.24, vy: -0.2, radius: 380, alpha: 0.15, phase: 5.2 },
    ];

    const dustCount = 52;
    const dust: Dust[] = Array.from({ length: dustCount }, (_, i) => ({
      x: ((i * 197.3) % 100) * (width / 100),
      y: ((i * 73.9) % 100) * (height / 100),
      vy: 0.24 + (i % 5) * 0.11,
      vx: ((i % 3) - 1) * 0.08,
      size: 0.9 + (i % 4) * 0.48,
      alpha: 0.18 + (i % 4) * 0.1,
      driftPhase: i * 0.85,
      twinkleSpeed: 1.2 + (i % 4) * 0.5,
    }));

    const pointer = {
      x: width * 0.52,
      y: height * 0.36,
      targetX: width * 0.52,
      targetY: height * 0.36,
    };

    const resize = () => {
      width = Math.max(320, Math.floor(window.innerWidth));
      height = Math.max(320, Math.floor(window.innerHeight));
      const scale = 0.65;
      canvas.width = Math.floor(width * scale);
      canvas.height = Math.floor(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };

    resize();

    const onPointerMove = (e: PointerEvent) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let frameId = 0;
    let time = 0;
    let lastDraw = 0;

    const drawFrame = (animate: boolean) => {
      if (animate) {
        time += 0.02;
        pointer.x += (pointer.targetX - pointer.x) * 0.07;
        pointer.y += (pointer.targetY - pointer.y) * 0.07;
      }

      // Cool obsidian base gradient
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#07070b');
      bgGrad.addColorStop(0.5, '#050508');
      bgGrad.addColorStop(1, '#09090f');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Luminous drifting monochrome aurora orbs
      for (const orb of orbs) {
        if (animate) {
          orb.x += orb.vx + Math.sin(time + orb.phase) * 0.55;
          orb.y += orb.vy + Math.cos(time * 0.85 + orb.phase) * 0.4;
          if (orb.x < -orb.radius * 0.4 || orb.x > width + orb.radius * 0.4) orb.vx *= -1;
          if (orb.y < -orb.radius * 0.4 || orb.y > height + orb.radius * 0.4) orb.vy *= -1;
        }

        const pulse = 1 + Math.sin(time * 0.9 + orb.phase) * 0.1;
        const r = orb.radius * pulse;
        const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, r);
        g.addColorStop(0, `rgba(248, 249, 255, ${orb.alpha})`);
        g.addColorStop(0.38, `rgba(190, 194, 210, ${orb.alpha * 0.42})`);
        g.addColorStop(0.7, `rgba(110, 114, 130, ${orb.alpha * 0.12})`);
        g.addColorStop(1, 'rgba(6, 6, 10, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft interactive spotlight following pointer
      const spot = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 380);
      spot.addColorStop(0, 'rgba(255, 255, 255, 0.13)');
      spot.addColorStop(0.5, 'rgba(220, 224, 238, 0.04)');
      spot.addColorStop(1, 'rgba(6, 6, 10, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 380, 0, Math.PI * 2);
      ctx.fill();

      // Layered flowing silk wave sheets
      for (let i = 0; i < 6; i++) {
        const baseY = height * (0.12 + i * 0.16);
        const amp = 34 + (i % 3) * 18;
        const grad = ctx.createLinearGradient(0, baseY, width, baseY);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        grad.addColorStop(0.25, `rgba(255, 255, 255, ${0.14 - i * 0.012})`);
        grad.addColorStop(0.55, `rgba(235, 238, 248, ${0.18 - i * 0.016})`);
        grad.addColorStop(0.8, `rgba(255, 255, 255, ${0.12 - i * 0.012})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = i % 2 === 0 ? 1.5 : 0.9;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 42) {
          const y =
            baseY +
            Math.sin(x * 0.0024 + time * (0.85 + i * 0.13) + i * 1.15) * amp +
            Math.cos(x * 0.0014 - time * 0.55 + i) * (amp * 0.5);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Soft volumetric ribbon haze below primary waves
        if (i < 3) {
          ctx.lineTo(width, baseY + 120);
          ctx.lineTo(0, baseY + 120);
          ctx.closePath();
          const fillG = ctx.createLinearGradient(0, baseY - amp, 0, baseY + 120);
          fillG.addColorStop(0, `rgba(255, 255, 255, ${0.032 - i * 0.006})`);
          fillG.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = fillG;
          ctx.fill();
        }
      }

      // Subtle diagonal architectural light streaks
      ctx.lineWidth = 1;
      for (let s = 0; s < 3; s++) {
        const offset = ((time * 48 + s * 420) % (width + 600)) - 300;
        const streakG = ctx.createLinearGradient(offset, 0, offset + 220, height);
        streakG.addColorStop(0, 'rgba(255, 255, 255, 0)');
        streakG.addColorStop(0.5, 'rgba(255, 255, 255, 0.05)');
        streakG.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = streakG;
        ctx.beginPath();
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset + 220, height);
        ctx.stroke();
      }

      // Twinkling silver particles at varied depths
      for (const p of dust) {
        if (animate) {
          p.y -= p.vy;
          p.x += p.vx + Math.sin(time + p.driftPhase) * 0.32;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
        const twinkle = 0.65 + 0.35 * Math.sin(time * p.twinkleSpeed + p.driftPhase);
        ctx.fillStyle = `rgba(250, 250, 255, ${p.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (prefersReduced) {
      drawFrame(false);
    } else {
      drawFrame(true);
      const loop = (now: number) => {
        if (now - lastDraw >= 33) {
          lastDraw = now;
          drawFrame(true);
        }
        frameId = window.requestAnimationFrame(loop);
      };
      frameId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      <canvas
        ref={canvasRef}
        data-testid="animated-backdrop"
        className="h-full w-full"
      />
      <div className="backdrop-dot-grid absolute inset-0" />
      <div className="backdrop-vignette absolute inset-0" />
    </div>
  );
}
