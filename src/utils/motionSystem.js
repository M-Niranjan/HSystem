// MediCare Fluid Motion — Centralized Spring Physics, Adaptive Performance & Rendering System
// Targets consistent 60 FPS using GPU-only transform/opacity properties and adaptive device scaling.

export const SPRING_CRISP = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.72
};

export const SPRING_FLUID = {
  type: 'spring',
  stiffness: 320,
  damping: 26,
  mass: 0.78
};

export const SPRING_GENTLE = {
  type: 'spring',
  stiffness: 260,
  damping: 24,
  mass: 0.85
};

export const SPRING_MORPH = {
  type: 'spring',
  stiffness: 340,
  damping: 28,
  mass: 0.8
};

export const EASE_CROSSFADE = [0.22, 1, 0.36, 1];

export const TRANSITION_CROSSFADE = {
  duration: 0.16,
  ease: EASE_CROSSFADE
};

/**
 * Detects device capabilities & accessibility preferences so complex blurs/staggers
 * automatically adapt on lower-power devices or when data-saver / reduced-motion is active.
 */
export const getAdaptiveMotionProfile = () => {
  if (typeof window === 'undefined') return 'balanced';
  try {
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ||
      document.documentElement?.getAttribute('data-motion') === 'reduced';
    if (prefersReduced) return 'minimal';

    const saveData = Boolean(navigator?.connection?.saveData);
    const lowCores = typeof navigator?.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;
    const lowMemory = typeof navigator?.deviceMemory === 'number' && navigator.deviceMemory <= 2;
    if (saveData || lowCores || lowMemory) return 'balanced';
  } catch {
    return 'balanced';
  }
  return 'full';
};

export const POPOVER_VARIANTS = {
  initial: { opacity: 0, y: -6, scale: 0.96 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: SPRING_CRISP
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.97,
    transition: { duration: 0.12, ease: EASE_CROSSFADE }
  }
};

export const MODAL_SPRING_VARIANTS = {
  initial: { opacity: 0, scale: 0.94, y: 12 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SPRING_FLUID
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 8,
    transition: { duration: 0.13, ease: EASE_CROSSFADE }
  }
};

export const TAB_CROSSFADE_VARIANTS = {
  initial: (dir = 1) => ({
    opacity: 0,
    x: dir * 16,
    y: 4,
    scale: 0.994
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: SPRING_FLUID
  },
  exit: (dir = 1) => ({
    opacity: 0,
    x: dir * -12,
    y: -2,
    scale: 0.996,
    transition: { duration: 0.11, ease: EASE_CROSSFADE }
  })
};

export const STAGGER_CONTAINER_VARIANTS = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.015
    }
  }
};

export const STAGGER_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 10, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: SPRING_GENTLE
  }
};

export const buildBlurRevealVariants = (profile = getAdaptiveMotionProfile()) => {
  if (profile === 'minimal') {
    return {
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { duration: 0.12 } }
    };
  }
  return {
    hidden: {
      opacity: 0,
      y: 12,
      filter: profile === 'full' ? 'blur(6px)' : 'none'
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: SPRING_GENTLE
    }
  };
};

// Session memory so revisiting or re-rendering a section never replays initial mount entrance
const renderedStageKeys = new Set();

export const hasRenderedStage = (key) => (key ? renderedStageKeys.has(key) : false);
export const markStageRendered = (key) => {
  if (key) renderedStageKeys.add(key);
};
export const clearRenderedStages = () => {
  renderedStageKeys.clear();
};
