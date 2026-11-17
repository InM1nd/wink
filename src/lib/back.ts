import { useEffect, useRef } from 'react';

/**
 * Phone back button / swipe-back support. Each active screen layer pushes one
 * history entry; the browser's back pops only the top layer's handler.
 * Closing a layer from the UI consumes its entry, so back never needs two presses.
 */
const stack: (() => void)[] = [];
let skip = 0;

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (skip > 0) {
      skip--;
      return;
    }
    stack.pop()?.();
  });
}

export function useBackLayer(active: boolean, onBack: () => void) {
  const ref = useRef(onBack);
  ref.current = onBack;
  useEffect(() => {
    if (!active) return;
    const entry = () => ref.current();
    let pushed = false;
    // Deferred so React StrictMode's mount/unmount/mount in dev doesn't push twice.
    const t = setTimeout(() => {
      history.pushState({ winkLayer: true }, '');
      stack.push(entry);
      pushed = true;
    }, 0);
    return () => {
      clearTimeout(t);
      const i = stack.lastIndexOf(entry);
      if (!pushed || i < 0) return; // already popped by the back button
      stack.splice(i, 1);
      skip++;
      history.back();
    };
  }, [active]);
}

/** New screen → start at the top (phones keep the old scroll position otherwise). */
export function useScrollTop(dep: unknown) {
  // Braces matter: newer Chrome returns a Promise from scrollTo, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [dep]);
}

/** One back-button layer for as long as it is mounted. Stack several (e.g. wizard steps) by rendering them conditionally. */
export function BackLayer({ onBack }: { onBack: () => void }) {
  useBackLayer(true, onBack);
  return null;
}
