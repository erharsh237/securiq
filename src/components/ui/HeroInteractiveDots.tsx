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

const INFLUENCE_RADIUS = 190;
const SPREAD_FORCE = 1.05;
const VELOCITY_RETURN = 0.035;
const DAMPING = 0.93;
const LINK_DISTANCE = 135;

export function HeroInteractiveDots() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let dots: FloatingDot[] = [];
    let rafId = 0;
    let time = 0;

    const pointer = { x: -9999, y: -9999, active: false };
    const haloShift = { x: 0, y: 0, ripple: 0 };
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

      const count = Math.max(48, Math.min(115, Math.floor((width * height) / 7800)));
      dots = Array.from({ length: count }, () => {
        const speed = 0.22 + Math.random() * 0.34;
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
          size: 2.0 + Math.random() * 1.8,
          alpha: 0.34 + Math.random() * 0.36,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.01,
          phase: Math.random() * Math.PI * 2,
        };
      });
    };

    const drawOrganicHalo = (dark: boolean) => {
      const baseCx = width * 0.5;
      const baseCy = height * 0.45;

      // Smooth cursor parallax + proximity ripple on the halo
      let targetX = 0;
      let targetY = 0;
      let targetRipple = 0;
      if (pointer.active) {
        const dx = pointer.x - baseCx;
        const dy = pointer.y - baseCy;
        targetX = Math.max(-28, Math.min(28, dx * 0.045));
        targetY = Math.max(-22, Math.min(22, dy * 0.045));
        const dist = Math.hypot(dx, dy);
        const maxR = Math.min(width, height) * 0.45;
        if (dist < maxR) {
          targetRipple = (1 - dist / maxR) * 14;
        }
      }

      haloShift.x += (targetX - haloShift.x) * 0.06;
      haloShift.y += (targetY - haloShift.y) * 0.06;
      haloShift.ripple += (targetRipple - haloShift.ripple) * 0.08;

      const cx = baseCx + haloShift.x;
      const cy = baseCy + haloShift.y;
      const baseRadius = Math.min(width * 0.34, height * 0.38, 280) + haloShift.ripple;

      // 4 stepped organic ripple rings (outer -> inner), preserving crisp text legibility
      const rings = dark
        ? [
            { scale: 1.32, color: "rgba(99, 102, 241, 0.06)", amp: 14, speed: 0.7 },
            { scale: 1.14, color: "rgba(148, 163, 184, 0.09)", amp: 11, speed: -0.9 },
            { scale: 0.96, color: "rgba(56, 189, 248, 0.11)", amp: 8, speed: 1.1 },
            { scale: 0.78, color: "rgba(15, 23, 42, 0.38)", amp: 6, speed: -1.3 },
          ]
        : [
            { scale: 1.32, color: "rgba(99, 102, 241, 0.055)", amp: 14, speed: 0.7 },
            { scale: 1.14, color: "rgba(100, 116, 139, 0.075)", amp: 11, speed: -0.9 },
            { scale: 0.96, color: "rgba(71, 85, 105, 0.095)", amp: 8, speed: 1.1 },
            { scale: 0.78, color: "rgba(15, 23, 42, 0.065)", amp: 6, speed: -1.3 },
          ];

      const steps = 120;
      const pointerAngle = pointer.active ? Math.atan2(pointer.y - cy, pointer.x - cx) : 0;

      for (let rIdx = 0; rIdx < rings.length; rIdx++) {
        const ring = rings[rIdx];
        const rBase = baseRadius * ring.scale;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const n1 = Math.sin(theta * 5 + time * ring.speed + rIdx * 1.4) * ring.amp;
          const n2 = Math.cos(theta * 9 - time * ring.speed * 1.3 + rIdx) * (ring.amp * 0.55);
          const n3 = Math.sin(theta * 14 + time * 0.8) * (ring.amp * 0.25);
          // Cursor directional bulge on the halo perimeter
          const cursorBulge =
            pointer.active
              ? Math.max(0, Math.cos(theta - pointerAngle)) * haloShift.ripple * 1.35
              : 0;

          const r = rBase + n1 + n2 + n3 + cursorBulge;
          const px = cx + Math.cos(theta) * r;
          const py = cy + Math.sin(theta) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = ring.color;
        ctx.fill();
      }
    };

    const draw = () => {
      time += 0.018;
      ctx.clearRect(0, 0, width, height);

      const dark = isDark();
      drawOrganicHalo(dark);

      const baseRgb = dark ? "148, 163, 184" : "99, 102, 241";
      const accentRgb = dark ? "96, 165, 250" : "79, 70, 229";

      const cx = width * 0.5;
      const cy = height * 0.48;
      const rx = width * 0.58;
      const ry = height * 0.68;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let proximity = 0;

        const wobbleX = Math.sin(time + d.phase) * 0.05;
        const wobbleY = Math.cos(time * 0.9 + d.phase) * 0.05;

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

        d.vx += (d.baseVx + wobbleX - d.vx) * VELOCITY_RETURN;
        d.vy += (d.baseVy + wobbleY - d.vy) * VELOCITY_RETURN;
        d.vx *= DAMPING;
        d.vy *= DAMPING;

        d.x += d.vx;
        d.y += d.vy;
        d.angle += d.spin + proximity * 0.03;

        const pad = 16;
        if (d.x < -pad) d.x = width + pad;
        else if (d.x > width + pad) d.x = -pad;
        if (d.y < -pad) d.y = height + pad;
        else if (d.y > height + pad) d.y = -pad;

        // Draw subtle constellation links between nearby floating particles
        for (let j = i + 1; j < dots.length; j++) {
          const d2 = dots[j];
          const ldx = d.x - d2.x;
          const ldy = d.y - d2.y;
          const ldist = Math.hypot(ldx, ldy);
          if (ldist < LINK_DISTANCE) {
            const lineAlpha = (1 - ldist / LINK_DISTANCE) * (dark ? 0.16 : 0.18);
            ctx.strokeStyle = `rgba(${baseRgb}, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d2.x, d2.y);
            ctx.stroke();
          }
        }

        const nx = (d.x - cx) / rx;
        const ny = (d.y - cy) / ry;
        const edgeDist = nx * nx + ny * ny;
        const edgeAlpha = Math.max(0.15, 1 - edgeDist / 1.5);

        const alpha = Math.min(0.95, d.alpha * edgeAlpha + proximity * 0.45);
        const s = d.size + proximity * 2.2;

        ctx.fillStyle =
          proximity > 0.05
            ? `rgba(${accentRgb}, ${alpha.toFixed(3)})`
            : `rgba(${baseRgb}, ${alpha.toFixed(3)})`;

        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.angle);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.72, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const handlePointerMove = (e: MouseEvent) => {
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
    };

    spawnDots();
    draw();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(parent);

    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);
    window.addEventListener("resize", handleResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("mousemove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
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
