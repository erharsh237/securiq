import React, { useEffect, useRef } from "react";

interface Dot {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
}

const SPACING = 34;
const INFLUENCE_RADIUS = 135;
const PUSH_STRENGTH = 18;
const SPRING = 0.085;
const DAMPING = 0.78;

export function HeroInteractiveDots() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let dots: Dot[] = [];
    let rafId = 0;

    const pointer = { x: -9999, y: -9999, active: false };

    const isDark = () => document.documentElement.classList.contains("dark");

    const buildDots = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      dots = [];
      const offsetX = (width % SPACING) / 2;
      const offsetY = (height % SPACING) / 2;

      for (let y = offsetY; y <= height; y += SPACING) {
        for (let x = offsetX; x <= width; x += SPACING) {
          dots.push({
            homeX: x,
            homeY: y,
            x,
            y,
            vx: 0,
            vy: 0,
            baseRadius: 1.05,
          });
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const dark = isDark();
      const baseRgb = dark ? "148, 163, 184" : "100, 116, 139";
      const accentRgb = dark ? "96, 165, 250" : "37, 99, 235";

      const cx = width * 0.5;
      const cy = height * 0.48;
      const rx = width * 0.54;
      const ry = height * 0.62;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];

        // Elliptical edge fade so dots melt cleanly into the page
        const nx = (d.homeX - cx) / rx;
        const ny = (d.homeY - cy) / ry;
        const edgeDist = nx * nx + ny * ny;
        if (edgeDist > 1.25) continue;
        const edgeAlpha = Math.max(0, 1 - edgeDist / 1.25);

        let proximity = 0;
        if (pointer.active && !reducedMotion) {
          const dx = d.x - pointer.x;
          const dy = d.y - pointer.y;
          const dist = Math.hypot(dx, dy);

          if (dist < INFLUENCE_RADIUS && dist > 0.001) {
            const t = 1 - dist / INFLUENCE_RADIUS;
            proximity = t * t;
            const force = proximity * PUSH_STRENGTH * 0.14;
            d.vx += (dx / dist) * force;
            d.vy += (dy / dist) * force;
          }
        }

        if (!reducedMotion) {
          d.vx += (d.homeX - d.x) * SPRING;
          d.vy += (d.homeY - d.y) * SPRING;
          d.vx *= DAMPING;
          d.vy *= DAMPING;
          d.x += d.vx;
          d.y += d.vy;
        }

        const radius = d.baseRadius + proximity * 1.15;
        const baseAlpha = (dark ? 0.24 : 0.22) * edgeAlpha;
        const alpha = Math.min(0.95, baseAlpha + proximity * (dark ? 0.65 : 0.55));

        if (proximity > 0.08) {
          ctx.fillStyle = `rgba(${accentRgb}, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(${baseRgb}, ${alpha.toFixed(3)})`;
        }

        ctx.beginPath();
        // Sharp diamond/square point close to cursor, crisp dot at rest
        if (proximity > 0.22) {
          const s = radius * 1.25;
          ctx.moveTo(d.x, d.y - s);
          ctx.lineTo(d.x + s, d.y);
          ctx.lineTo(d.x, d.y + s);
          ctx.lineTo(d.x - s, d.y);
          ctx.closePath();
        } else {
          ctx.rect(d.x - radius * 0.5, d.y - radius * 0.5, radius, radius);
        }
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) {
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleResize = () => {
      buildDots();
      if (reducedMotion) draw();
    };

    buildDots();
    draw();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(parent);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("resize", handleResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

export default HeroInteractiveDots;
