import React, { useEffect, useRef } from 'react';

interface GridDot {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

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

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || 640;
    let animationId = 0;

    const mouse = { x: -9999, y: -9999, active: false };
    const spacing = 26;

    const buildGrid = (w: number, h: number): GridDot[] => {
      const dots: GridDot[] = [];
      const offsetX = ((w % spacing) / 2) + spacing * 0.5;
      const offsetY = ((h % spacing) / 2) + spacing * 0.5;
      for (let y = offsetY; y < h; y += spacing) {
        for (let x = offsetX; x < w; x += spacing) {
          dots.push({ ox: x, oy: y, x, y, vx: 0, vy: 0 });
        }
      }
      return dots;
    };

    let dots = buildGrid(width, height);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || 640;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = buildGrid(width, height);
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
      tick += reducedMotion ? 0.005 : 0.022;

      const isDark = document.documentElement.classList.contains('dark');
      const baseRgb = isDark ? '148, 163, 184' : '100, 116, 139';
      const accentRgb = isDark ? '56, 189, 248' : '2, 132, 199';
      const interactRadius = 155;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];

        // Spring back to origin
        d.vx += (d.ox - d.x) * 0.14;
        d.vy += (d.oy - d.y) * 0.14;

        let proximity = 0;
        if (mouse.active) {
          const dx = d.x - mouse.x;
          const dy = d.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < interactRadius && dist > 0.5) {
            proximity = 1 - dist / interactRadius;
            if (!reducedMotion) {
              const push = proximity * 0.85;
              d.vx += (dx / dist) * push;
              d.vy += (dy / dist) * push;
            }
          }
        }

        d.vx *= 0.78;
        d.vy *= 0.78;
        d.x += d.vx;
        d.y += d.vy;

        // Subtle ambient diagonal shimmer across the grid
        const shimmer = reducedMotion
          ? 0
          : (Math.sin(d.ox * 0.018 + d.oy * 0.014 - tick) * 0.5 + 0.5) * 0.08;

        const baseAlpha = (isDark ? 0.16 : 0.17) + shimmer;
        const radius = 1.05 + proximity * 1.15;

        if (proximity > 0.02) {
          const blendAlpha = baseAlpha + proximity * 0.55;
          ctx.fillStyle = `rgba(${accentRgb}, ${Math.min(0.85, blendAlpha).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(${baseRgb}, ${baseAlpha.toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      animationId = window.requestAnimationFrame(drawFrame);
    };

    animationId = window.requestAnimationFrame(drawFrame);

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
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      style={{
        maskImage:
          'radial-gradient(ellipse 85% 80% at 50% 42%, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0) 100%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 85% 80% at 50% 42%, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0) 100%)',
      }}
    />
  );
}
