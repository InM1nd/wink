import { useEffect } from 'react';

/**
 * Keeps the screen on while `active` (Screen Wake Lock API). Matters most for the host phone:
 * if it locks, the browser suspends the tab and the partner is stuck waiting.
 * The browser drops the lock whenever the tab is hidden, so it is re-requested on return.
 * Unsupported browsers (older iOS) and refusals (e.g. battery saver) are ignored.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let stopped = false;
    const acquire = async () => {
      if (stopped || document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
      try {
        const s = await navigator.wakeLock.request('screen');
        if (stopped) void s.release();
        else sentinel = s;
      } catch {
        /* not allowed right now */
      }
    };
    const onVisible = () => void acquire();
    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => {});
    };
  }, [active]);
}
