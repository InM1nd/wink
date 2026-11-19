/** Short vibration on phones that support it (Android; iOS Safari ignores it). */
export function buzz(pattern: number | number[] = 30) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not allowed */
  }
}

/** A light tick on every button tap, so the app feels physical on Android. Installed once from main.tsx. */
export function installTapHaptics() {
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target instanceof Element ? e.target.closest('button, [role="button"]') : null;
      if (el && !(el as HTMLButtonElement).disabled) buzz(8);
    },
    { capture: true, passive: true },
  );
}
