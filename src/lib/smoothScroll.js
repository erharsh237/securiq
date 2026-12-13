import { animate } from 'framer-motion';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Programmatically scrolls the window to a target element with a smooth cubic-bezier curve,
 * respecting prefers-reduced-motion.
 */
export function smoothScrollToSelector(selector, offset = 72) {
  const elem = document.querySelector(selector);
  if (!elem) return;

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
