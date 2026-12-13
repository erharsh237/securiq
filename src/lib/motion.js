export const MOTION_EASE = [0.22, 1, 0.36, 1];

export const MOTION_DURATION = {
  fast: 0.2,
  base: 0.45,
  slow: 0.65,
};

export const MOTION_VIEWPORT = {
  once: true,
  amount: 0.15,
};

export const fadeUpVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.base,
      delay,
      ease: MOTION_EASE,
    },
  }),
};

export const diagramRevealVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: MOTION_DURATION.slow,
      delay,
      ease: MOTION_EASE,
    },
  }),
};

export const staggerContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const staggerItemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.base,
      ease: MOTION_EASE,
    },
  },
};
