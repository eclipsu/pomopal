"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Timer faces. All take the same inputs; `progress` is the fraction of the
 * session still remaining (1 = full, 0 = done).
 */


const SVG_BOX = "min(68vmin, 20rem)";

/** Timer digits default to Space Grotesk (self-hosted in app/layout.js). */
const DEFAULT_TIMER_FONT = "var(--font-space-grotesk), system-ui, sans-serif";

function clamp01(n) {
  if (!Number.isFinite(n)) return 1;
  return Math.min(1, Math.max(0, n));
}

/**
 * Whether the progress bar should animate to its next value. Snaps (no
 * transition) while the tab is hidden, for the first frames after it becomes
 * visible again, and on any jump bigger than a normal one-second tick
 * (reset, mode switch, extend), so the ring never "catches up" slowly.
 */
function useProgressAnimation(progress, totalSeconds) {
  const [tabSnap, setTabSnap] = useState(false);
  const prev = useRef(progress);

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    const onVisibility = () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      if (document.hidden) {
        setTabSnap(true);
        return;
      }
      setTabSnap(true);
      // Let one frame paint at the current value with no transition first.
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setTabSnap(false));
      });
    };
    if (document.hidden) setTabSnap(true);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  const deltaSeconds = (prev.current - progress) * (totalSeconds || 0);
  const bigJump = deltaSeconds < -0.01 || deltaSeconds > 1.5;

  useEffect(() => {
    prev.current = progress;
  }, [progress]);

  return !tabSnap && !bigJump;
}

function DigitalFace({ mins, secs, textStyle }) {
  return (
    <p
      className="m-0 max-w-full min-w-[7ch] select-none text-center font-bold tabular-nums tracking-normal sm:min-w-[9ch] md:min-w-[10ch]"
      style={{ ...textStyle, fontFamily: textStyle?.fontFamily || DEFAULT_TIMER_FONT }}
    >
      {mins}:{secs}
    </p>
  );
}

function GlassFace({ mins, secs, progress, ticking, remainingSeconds, textStyle, animate }) {
  const r = 92;
  const c = 2 * Math.PI * r;
  const color = textStyle?.color || "#fff";
  const endsAt =
    remainingSeconds != null
      ? new Date(Date.now() + remainingSeconds * 1000).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })
      : null;

  return (
    <div className="relative" style={{ width: SVG_BOX, height: SVG_BOX }}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeOpacity="0.12" strokeWidth="4" />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          style={{ transition: animate ? "stroke-dashoffset 1s linear" : "none" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ color }}>
        <span
          className="select-none tabular-nums"
          style={{
            ...textStyle,
            // Sized to the ring (not the window) so the digits always sit inside it.
            fontSize: `calc(${SVG_BOX} * ${String(mins).length > 2 ? 0.19 : 0.24})`,
            letterSpacing: "-0.01em",
            lineHeight: 1,
            // Space Grotesk unless the space picked another font.
            fontFamily: textStyle?.fontFamily || DEFAULT_TIMER_FONT,
          }}
        >
          {mins}:{secs}
        </span>
        <span
          className={`mt-1 flex h-5 items-center gap-1 text-sm tabular-nums transition-opacity ${
            ticking ? "opacity-60" : "opacity-40"
          }`}
        >
          {endsAt ? (
            <>
              <BellIcon /> {endsAt}
            </>
          ) : null}
        </span>
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" />
    </svg>
  );
}

export default function TimerFace({
  timerStyle = "glass",
  mins,
  secs,
  progress,
  totalSeconds,
  remainingSeconds,
  ticking,
  mode = 0,
  textStyle,
}) {
  const p = clamp01(progress);
  const animate = useProgressAnimation(p, totalSeconds);
  const props = { mins, secs, progress: p, totalSeconds, remainingSeconds, ticking, mode, textStyle, animate };
  const face = timerStyle === "digital" ? <DigitalFace {...props} /> : <GlassFace {...props} />;

  return (
    <div role="timer" aria-live="off" aria-label={`${mins}:${secs} remaining`}>
      {face}
    </div>
  );
}
