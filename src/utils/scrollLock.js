// Global background scroll-lock controller for modals, popups, and drawers.
// Prevents mouse-wheel, trackpad, scrollbar, and mobile touch-drag scrolling
// of the underlying page whenever any overlay/popup is active.

let manualLockCount = 0;
let isLocked = false;
let savedHtmlPaddingRight = '';
let touchStartY = 0;

const isElementActuallyVisible = (el) => {
  if (!el || !el.isConnected) return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (el.classList.contains('pointer-events-none') || el.classList.contains('hidden') || el.classList.contains('opacity-0')) {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.pointerEvents === 'none' ||
    parseFloat(style.opacity || '1') === 0
  ) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
};

export const getActiveOverlays = () => {
  if (typeof document === 'undefined') return [];
  const candidates = document.querySelectorAll(
    '.fixed.inset-0:not(.pointer-events-none):not(.hidden), .menu-overlay.pointer-events-auto, [role="dialog"][aria-modal="true"]'
  );
  if (candidates.length === 0) return [];
  const active = [];
  candidates.forEach((el) => {
    if (isElementActuallyVisible(el)) {
      active.push(el);
    }
  });
  return active;
};

const findScrollableContainerInsideOverlay = (target, overlayRoot) => {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const isScrollableY =
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      node.scrollHeight > node.clientHeight + 1;

    if (isScrollableY && node !== overlayRoot) {
      return node;
    }

    // If the overlay backdrop itself scrolls (e.g., tall modal on a small phone),
    // allow scrolling ONLY if one of its dialog children exceeds viewport height
    if (node === overlayRoot) {
      if (node.scrollHeight > node.clientHeight + 1 && (overflowY === 'auto' || overflowY === 'scroll')) {
        return node;
      }
      return null;
    }
    node = node.parentElement;
  }
  return null;
};

const shouldBlockScrollDelta = (target, deltaY) => {
  const overlays = getActiveOverlays();
  if (overlays.length === 0) return false;

  const matchingOverlay = overlays.find((ov) => ov.contains(target)) || overlays[overlays.length - 1];
  if (!matchingOverlay || !matchingOverlay.contains(target)) {
    return true;
  }

  const scroller = findScrollableContainerInsideOverlay(target, matchingOverlay);
  if (!scroller) {
    // Backdrop or non-scrollable modal body: block background scroll
    return true;
  }

  const { scrollTop, scrollHeight, clientHeight } = scroller;
  const atTop = scrollTop <= 0;
  const atBottom = scrollTop + clientHeight >= scrollHeight - 1;

  if ((deltaY < 0 && atTop) || (deltaY > 0 && atBottom)) {
    return true;
  }
  return false;
};

const handleWheelLock = (e) => {
  if (!isLocked) return;
  if (shouldBlockScrollDelta(e.target, e.deltaY)) {
    e.preventDefault();
  }
};

const handleTouchStartLock = (e) => {
  if (e.touches && e.touches.length > 0) {
    touchStartY = e.touches[0].clientY;
  }
};

const handleTouchMoveLock = (e) => {
  if (!isLocked) return;
  if (!e.touches || e.touches.length === 0) return;
  const currentY = e.touches[0].clientY;
  const deltaY = touchStartY - currentY;
  if (shouldBlockScrollDelta(e.target, deltaY)) {
    e.preventDefault();
  }
};

const applyLock = () => {
  if (isLocked || typeof document === 'undefined') return;
  const html = document.documentElement;
  const body = document.body;
  const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);

  savedHtmlPaddingRight = html.style.paddingRight;
  if (scrollbarWidth > 0) {
    const computedPr = parseFloat(window.getComputedStyle(html).paddingRight || '0') || 0;
    html.style.paddingRight = `${computedPr + scrollbarWidth}px`;
  }

  html.classList.add('modal-scroll-locked');
  body.classList.add('modal-scroll-locked');

  window.addEventListener('wheel', handleWheelLock, { passive: false, capture: true });
  window.addEventListener('touchstart', handleTouchStartLock, { passive: true, capture: true });
  window.addEventListener('touchmove', handleTouchMoveLock, { passive: false, capture: true });
  isLocked = true;
};

const releaseLock = () => {
  if (!isLocked || typeof document === 'undefined') return;
  const html = document.documentElement;
  const body = document.body;

  html.classList.remove('modal-scroll-locked');
  body.classList.remove('modal-scroll-locked');
  html.style.paddingRight = savedHtmlPaddingRight;

  window.removeEventListener('wheel', handleWheelLock, { capture: true });
  window.removeEventListener('touchstart', handleTouchStartLock, { capture: true });
  window.removeEventListener('touchmove', handleTouchMoveLock, { capture: true });
  isLocked = false;
};

export const syncGlobalModalScrollLock = () => {
  if (typeof document === 'undefined') return;
  const active = manualLockCount > 0 || getActiveOverlays().length > 0;
  if (active) {
    applyLock();
  } else {
    releaseLock();
  }
};

export const acquireManualScrollLock = () => {
  manualLockCount += 1;
  syncGlobalModalScrollLock();
  return () => {
    manualLockCount = Math.max(0, manualLockCount - 1);
    syncGlobalModalScrollLock();
  };
};
