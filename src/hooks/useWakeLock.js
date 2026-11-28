"use client";

import { useEffect } from "react";

/**
 * Keeps the screen on while `active` is true (phones dim and lock mid-pomodoro
 * otherwise). Uses the Screen Wake Lock API (Chrome/Android 84+, Safari/iOS
 * 16.4+). The browser drops the lock whenever the tab is hidden, so it is
 * re-acquired when the page becomes visible again.
 */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;

    let sentinel = null;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      if (sentinel && !sentinel.released) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void next.release().catch(() => {});
          return;
        }
        sentinel = next;
      } catch {
        // Denied (low battery, power saver, no user gesture yet): try again on next visibility.
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisibility);
    // iOS sometimes rejects before the first tap; retry on interaction.
    window.addEventListener("pointerdown", onVisibility, { passive: true });

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", onVisibility);
      if (sentinel && !sentinel.released) void sentinel.release().catch(() => {});
      sentinel = null;
    };
  }, [active]);
}
