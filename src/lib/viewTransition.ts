import { flushSync } from 'react-dom';

/**
 * Runs a React state update inside a View Transition, so screens cross-fade instead of jumping.
 * Falls back to a plain update where the API is missing (older iOS), with reduced motion, or in a hidden tab.
 */
export function withViewTransition(update: () => void) {
  if (
    typeof document === 'undefined' ||
    !('startViewTransition' in document) ||
    document.visibilityState !== 'visible' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update();
    return;
  }
  const transition = document.startViewTransition(() => flushSync(update));
  // A transition skipped by the next one (fast taps) or timed out rejects `ready`: expected, not an error.
  transition.ready.catch(() => {});
}
