import React, { useEffect, useRef } from "react";

interface FloatingDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseVx: number;
  baseVy: number;
  size: number;
  alpha: number;
  angle: number;
  spin: number;
  phase: number;
}

const INFLUENCE_RADIUS = 170;
const SPREAD_FORCE = 0.85;
const VELOCITY_RETURN = 0.035;
const DAMPING = 0.94;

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
    let dots: FloatingDot[] = [];
    let rafId = 0;
    let time = 0;

    const pointer = { x: -9999, y: -9999, active: false };
    const isDark = () => document.documentElement.classList.contains("dark");

    const spawnDots = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Proportional dot count so hero stays clean on both desktop and mobile
      const count = Math.max(45, Math.min(130, Math.floor((width * height) / 7000)));
      dots = Array.from({ length: count }, () => {
        const speed = 0.16 + Math.random() * 0.28;
        const dir = Math.random() * Math.PI * 2;
        const baseVx = Math.cos(dir) * speed;
        const baseVy = Math.sin(dir) * speed;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: baseVx,
          vy: baseVy,
          baseVx,
          baseVy,
          size: 1.9 + Math.random() * 1.9,
          alpha: 0.28 + Math.random() * 0.34,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.008,
          phase: Math.random() * Math.PI * 2,
        };
      });
    };

    const draw = () => {
      time += 0.015;
      ctx.clearRect(0, 0, width, height);

      const dark = isDark();
      const baseRgb = dark ? "148, 163, 184" : "71, 85, 105";
      const accentRgb = dark ? "96, 165, 250" : "37, 99, 235";

      const cx = width * 0.5;
      const cy = height * 0.48;
      const rx = width * 0.56;
      const ry = height * 0.66;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let proximity = 0;

        if (!reducedMotion) {
          // Subtle organic drift wobble
          const wobbleX = Math.sin(time + d.phase) * 0.04;
          const wobbleY = Math.cos(time * 0.9 + d.phase) * 0.04;

          if (pointer.active) {
            const dx = d.x - pointer.x;
            const dy = d.y - pointer.y;
            const dist = Math.hypot(dx, dy);

            if (dist < INFLUENCE_RADIUS && dist > 0.001) {
              const t = 1 - dist / INFLUENCE_RADIUS;
              proximity = t * t;
              const push = proximity * SPREAD_FORCE;
              d.vx += (dx / dist) * push;
              d.vy += (dy / dist) * push;
            }
          }

          // Smoothly relax velocity back to natural floating drift
          d.vx += (d.baseVx + wobbleX - d.vx) * VELOCITY_RETURN;
          d.vy += (d.baseVy + wobbleY - d.vy) * VELOCITY_RETURN;
          d.vx *= DAMPING;
          d.vy *= DAMPING;

          d.x += d.vx;
          d.y += d.vy;
          d.angle += d.spin + proximity * 0.03;

          // Wrap seamlessly around hero edges
          const pad = 16;
          if (d.x < -pad) d.x = width + pad;
          else if (d.x > width + pad) d.x = -pad;
          if (d.y < -pad) d.y = height + pad;
          else if (d.y > height + pad) d.y = -pad;
        }

        const nx = (d.x - cx) / rx;
        const ny = (d.y - cy) / ry;
        const edgeDist = nx * nx + ny * ny;
        const edgeAlpha = Math.max(0.1, 1 - edgeDist / 1.45);

        const alpha = Math.min(0.95, d.alpha * edgeAlpha + proximity * (dark ? 0.5 : 0.45));
        const s = d.size + proximity * 2.1;

        ctx.fillStyle =
          proximity > 0.05
            ? `rgba(${accentRgb}, ${alpha.toFixed(3)})`
            : `rgba(${baseRgb}, ${alpha.toFixed(3)})`;

        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.angle);
        ctx.beginPath();
        // Sharp pointed 4-point diamond / fleck
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.72, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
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
      spawnDots();
      if (reducedMotion) draw();
    };

    spawnDots();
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
