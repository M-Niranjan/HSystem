import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  SPRING_CRISP,
  SPRING_FLUID,
  STAGGER_CONTAINER_VARIANTS,
  STAGGER_ITEM_VARIANTS,
  TRANSITION_CROSSFADE,
  buildBlurRevealVariants,
  getAdaptiveMotionProfile,
  hasRenderedStage,
  markStageRendered
} from '../utils/motionSystem';

/**
 * Coordinated Cascade / Staggered Fade-Up Grid Container
 * Animates sequentially on initial entry and suppresses replay on component re-renders.
 */
export function MotionStaggerGrid({ children, className = '', onceKey = '' }) {
  const [shouldAnimate] = useState(() => !onceKey || !hasRenderedStage(onceKey));

  useEffect(() => {
    if (onceKey) markStageRendered(onceKey);
  }, [onceKey]);

  return (
    <motion.div
      variants={STAGGER_CONTAINER_VARIANTS}
      initial={shouldAnimate ? 'hidden' : false}
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Child Card for MotionStaggerGrid (elastic lift on interactive hover/tap + fluid layout reflow)
 */
export function MotionStaggerItem({
  children,
  className = '',
  interactive = false,
  layout = false,
  layoutId = undefined
}) {
  return (
    <motion.div
      layout={layout}
      layoutId={layoutId}
      variants={STAGGER_ITEM_VARIANTS}
      whileHover={interactive ? { y: -2, transition: SPRING_CRISP } : undefined}
      whileTap={interactive ? { scale: 0.985, transition: SPRING_CRISP } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Cinematic Soft Blur + Depth Reveal for noncritical showcase/narrative content
 */
export function CinematicReveal({ children, className = '', onceKey = '' }) {
  const [profile] = useState(() => getAdaptiveMotionProfile());
  const [shouldAnimate] = useState(() => !onceKey || !hasRenderedStage(onceKey));

  useEffect(() => {
    if (onceKey) markStageRendered(onceKey);
  }, [onceKey]);

  const variants = buildBlurRevealVariants(profile);

  return (
    <motion.div
      variants={variants}
      initial={shouldAnimate ? 'hidden' : false}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Spotlight Hover Card (Zero-rerender CSS variable cursor glow + optional shared layoutId)
 */
export function SpotlightCard({
  children,
  className = '',
  layoutId = undefined,
  layout = false,
  onClick
}) {
  const cardRef = useRef(null);

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      ref={cardRef}
      layout={layout}
      layoutId={layoutId}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      whileHover={{ y: -2, transition: SPRING_CRISP }}
      className={`spotlight-card ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Magnetic Tactile CTA Button (Subtle bounded pointer attraction <= 4px on non-touch desktop)
 */
export function MagneticButton({ children, className = '', onClick, type = 'button', disabled = false, title }) {
  const btnRef = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [canMagnet] = useState(() => getAdaptiveMotionProfile() === 'full');

  const handleMove = (e) => {
    if (!canMagnet || disabled || e.pointerType === 'touch' || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    setOffset({
      x: Math.max(-4, Math.min(4, relX * 4)),
      y: Math.max(-3, Math.min(3, relY * 3))
    });
  };

  const resetOffset = () => {
    if (offset.x !== 0 || offset.y !== 0) setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={btnRef}
      type={type}
      disabled={disabled}
      title={title}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={resetOffset}
      animate={{ x: offset.x, y: offset.y }}
      whileTap={!disabled ? { scale: 0.968 } : undefined}
      transition={SPRING_CRISP}
      className={className}
    >
      {children}
    </motion.button>
  );
}

/**
 * Smooth Height & Opacity Spring Reveal (Expandable panels, accordions, submenus)
 */
export function MotionReveal({ open, children, className = '' }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={SPRING_FLUID}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Crossfade Stage between Skeleton <-> Content or State Transitions
 */
export function MotionCrossfade({ stateKey, children, className = '' }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stateKey}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -3 }}
        transition={TRANSITION_CROSSFADE}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Instant Spring Floating Tooltip for Collapsed Navigation Icons
 */
export function MotionTooltip({ visible, label }) {
  return (
    <AnimatePresence>
      {visible && label && (
        <motion.div
          initial={{ opacity: 0, x: -6, scale: 0.94 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -4, scale: 0.96 }}
          transition={SPRING_CRISP}
          role="tooltip"
          className="pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 z-50 px-2.5 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shadow-xl border border-white/10"
        >
          {label}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Incremental Renderer for large datasets — keeps first paint instant and reveals chunks cleanly
 */
export function IncrementalList({ items = [], initialCount = 12, step = 12, renderItem, className = 'space-y-2' }) {
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const slice = items.slice(0, visibleCount);
  const remaining = Math.max(0, items.length - slice.length);

  return (
    <div className={className}>
      {slice.map((item, idx) => renderItem(item, idx))}
      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + step)}
          className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer transition"
        >
          Load {Math.min(step, remaining)} More ({remaining} remaining)
        </button>
      )}
    </div>
  );
}

/**
 * Lightweight Windowed Virtualized List for large medical/admin tables or logs
 */
export function VirtualizedList({
  items = [],
  itemHeight = 64,
  containerHeight = 460,
  overscan = 4,
  renderItem,
  className = ''
}) {
  const [scrollTop, setScrollTop] = useState(0);

  if (items.length <= 25) {
    return (
      <div className={`space-y-2 ${className}`}>
        {items.map((item, idx) => renderItem(item, idx))}
      </div>
    );
  }

  const totalHeight = items.length * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(containerHeight / itemHeight) + overscan * 2;
  const endIndex = Math.min(items.length, startIndex + visibleCount);
  const visibleSlice = items.slice(startIndex, endIndex);

  return (
    <div
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      style={{ height: containerHeight }}
      className={`overflow-y-auto overscroll-contain relative ${className}`}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${startIndex * itemHeight}px)` }} className="space-y-2">
          {visibleSlice.map((item, offset) => renderItem(item, startIndex + offset))}
        </div>
      </div>
    </div>
  );
}
