import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { animate } from 'framer-motion';

let lenisInstance = null;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Initializes Lenis smooth scrolling for physical mouse wheels and anchor navigation.
 * Uses shorter, snappier interpolation when prefers-reduced-motion is active.
 */
export function initLenisSmoothScroll() {
  if (typeof window === 'undefined') {
    return () => {};
  }

  if (lenisInstance) {
    return () => {};
  }

  const lenis = new Lenis({
    lerp: 0.08,
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.0,
    syncTouch: false,
    respectReducedMotion: false,
  });

  lenisInstance = lenis;

  let rafId = 0;
  function raf(time) {
    lenis.raf(time);
    rafId = window.requestAnimationFrame(raf);
  }
  rafId = window.requestAnimationFrame(raf);

  return () => {
    window.cancelAnimationFrame(rafId);
    lenis.destroy();
    if (lenisInstance === lenis) {
      lenisInstance = null;
    }
  };
}

/**
 * Programmatically scrolls the window to a target element with a smooth cubic-bezier curve.
 */
export function smoothScrollToSelector(selector, offset = 72) {
  const elem = document.querySelector(selector);
  if (!elem) return;

  if (lenisInstance) {
    lenisInstance.resize();
    lenisInstance.scrollTo(elem, {
      offset: -offset,
      duration: prefersReducedMotion() ? 0.35 : 1.0,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
    return;
  }

  const targetTop = Math.max(
    0,
    elem.getBoundingClientRect().top + window.scrollY - offset
  );
  const startTop = window.scrollY;
  if (Math.abs(targetTop - startTop) < 2) return;

  if (prefersReducedMotion()) {
    window.scrollTo({ top: targetTop, behavior: 'instant' });
    return;
  }

  animate(startTop, targetTop, {
    duration: 0.85,
    ease: [0.22, 1, 0.36, 1],
    onUpdate: (latest) => {
      window.scrollTo({ top: latest, behavior: 'instant' });
    },
  });
}

export function smoothScrollToTop() {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { duration: prefersReducedMotion() ? 0.25 : 0.75 });
    return;
  }

  const startTop = window.scrollY;
  if (startTop < 2) return;

  if (prefersReducedMotion()) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  animate(startTop, 0, {
    duration: 0.65,
    ease: [0.22, 1, 0.36, 1],
    onUpdate: (latest) => {
      window.scrollTo({ top: latest, behavior: 'instant' });
    },
  });
}
