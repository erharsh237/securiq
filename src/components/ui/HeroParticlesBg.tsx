import React, { useEffect, useRef } from 'react';

type ShapeType = 'dot' | 'plus' | 'diamond';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSize: number;
  phase: number;
  twinkleSpeed: number;
  shape: ShapeType;
  color: string;
}

const PALETTE = [
  '2, 132, 199',   // sky-600
  '79, 70, 229',   // indigo-600
  '15, 23, 42',    // slate-900
  '14, 165, 233',  // sky-500
];

export function HeroParticlesBg({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const speedScale = reducedMotion ? 0.35 : 1;
    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || 640;
    let animationId = 0;

    const mouse = { x: -9999, y: -9999, active: false };
    const shapes: ShapeType[] = ['dot', 'dot', 'diamond', 'plus'];

    const initParticles = (w: number, h: number): Particle[] => {
      const count = w < 768 ? 90 : 180;
      return Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28 * speedScale,
        vy: -(Math.random() * 0.35 + 0.12) * speedScale,
        baseSize: Math.random() * 2.4 + 1.6,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 0.025 + 0.012,
        shape: shapes[idx % shapes.length],
        color: PALETTE[idx % PALETTE.length],
      }));
    };

    let particles = initParticles(width, height);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || 640;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = initParticles(width, height);
    };

    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const onMouseLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    };

    container.addEventListener('mousemove', onMouseMove, { passive: true });
    container.addEventListener('mouseleave', onMouseLeave);

    let tick = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 1;
      const isDark = document.documentElement.classList.contains('dark');

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        let proximityBoost = 0;
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            const force = (140 - dist) / 140;
            proximityBoost = force * 0.45;
            p.vx += (dx / dist) * force * 0.14 * speedScale;
            p.vy += (dy / dist) * force * 0.14 * speedScale;
          }
        }

        // Gentle damping back toward natural upward drift
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + (-(0.22 * speedScale)) * 0.04;

        p.x += p.vx;
        p.y += p.vy;

        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.3 + 0.35 * Math.sin(tick * p.twinkleSpeed + p.phase);
        const alpha = Math.min(0.85, twinkle + proximityBoost);
        const size = p.baseSize + proximityBoost * 2.2;

        const drawColor =
          isDark && p.color === '15, 23, 42' ? '226, 232, 240' : p.color;
        ctx.save();
        ctx.fillStyle = `rgba(${drawColor}, ${alpha})`;
        ctx.strokeStyle = `rgba(${drawColor}, ${alpha})`;

        if (p.shape === 'dot') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'diamond') {
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-size, -size, size * 2, size * 2);
        } else {
          // 'plus' crosshair spark
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(p.x - size * 1.4, p.y);
          ctx.lineTo(p.x + size * 1.4, p.y);
          ctx.moveTo(p.x, p.y - size * 1.4);
          ctx.lineTo(p.x, p.y + size * 1.4);
          ctx.stroke();
        }

        ctx.restore();
      }

      animationId = window.requestAnimationFrame(drawFrame);
    };

    drawFrame();

    return () => {
      window.cancelAnimationFrame(animationId);
      observer.disconnect();
      container.removeEventListener('mousemove', onMouseMove);
      container.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [containerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1]"
    />
  );
}
