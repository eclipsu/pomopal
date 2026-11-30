"use client";

import { useEffect, useRef, useState } from "react";
import { formatClockTime } from "@/lib/uiPreferences";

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

/**
 * The digits. While paused they edit like Google's timer: click, then type —
 * digits slide in from the right (1 → 00:01, 10 → 00:10, 1000 → 10:00) and
 * the colon never moves. Backspace slides them back out. Enter/click away
 * saves, Esc cancels. 90 seconds is read as 1:30.
 */
function TimeDigits({ mins, secs, editable, onEditTime, className = "", style }) {
  // Digits typed so far ("" = nothing yet, show the current time).
  const [typed, setTyped] = useState(null);
  const inputRef = useRef(null);
  const cancelRef = useRef(false);
  const editing = typed != null && editable;
  const minSlots = Math.max(2, String(mins).length);
  const slots = minSlots + 2;

  const typedRef = useRef(typed);
  typedRef.current = typed;

  useEffect(() => {
    if (!editable) setTyped(null);
  }, [editable]);

  const commit = () => {
    const t = typedRef.current;
    const cancelled = cancelRef.current;
    cancelRef.current = false;
    setTyped(null);
    if (cancelled || !t) return;
    const digits = t.padStart(slots, "0");
    const total = Number(digits.slice(0, minSlots)) * 60 + Number(digits.slice(minSlots));
    if (total > 0 && total !== Number(mins) * 60 + Number(secs)) onEditTime?.(total);
  };

  const push = (digit) =>
    setTyped((t) => {
      const next = ((t ?? "") + digit).replace(/^0+/, "");
      return next.length > slots ? t : next;
    });

  const onKeyDown = (e) => {
    if (/^\d$/.test(e.key)) {
      e.preventDefault();
      push(e.key);
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      setTyped((t) => (t ?? "").slice(0, -1));
    } else if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      cancelRef.current = e.key === "Escape";
      inputRef.current?.blur();
    } else if (e.key.length === 1) {
      e.preventDefault();
    }
  };

  // Phone keyboards often skip keydown for digits; catch them here instead.
  const onInput = (e) => {
    const digits = e.target.value.replace(/\D/g, "");
    e.target.value = "";
    for (const d of digits) push(d);
  };

  let text = `${mins}:${secs}`;
  let firstTyped = 0; // index where typed (bright) digits start
  if (editing && typed) {
    const digits = typed.padStart(slots, "0");
    text = `${digits.slice(0, minSlots)}:${digits.slice(minSlots)}`;
    const untyped = slots - typed.length;
    firstTyped = untyped >= minSlots ? untyped + 1 : untyped;
  }

  return (
    <span
      className={`${className} relative inline-block ${editable ? "cursor-text" : "select-none"}`}
      style={style}
      title={editable && !editing ? "Click to edit" : undefined}
      onMouseDown={(e) => {
        if (!editable) return;
        e.preventDefault();
        inputRef.current?.focus({ preventScroll: true });
      }}
    >
      {editing ? (
        <>
          <style>{`@keyframes pomopal-caret{0%,50%{opacity:1}50.01%,100%{opacity:0}}`}</style>
          {/* Blinking caret after the last digit; absolute so nothing shifts. */}
          <span
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              right: "-0.08em",
              top: "12%",
              height: "76%",
              width: "0.045em",
              backgroundColor: "currentColor",
              animation: "pomopal-caret 1s infinite",
            }}
          />
        </>
      ) : null}
      <span>
        {text.split("").map((ch, i) => (
          <span
            key={i}
            style={editing && typed && i < firstTyped ? { opacity: 0.35 } : undefined}
          >
            {ch}
          </span>
        ))}
      </span>
      {editable ? (
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={`Edit timer, currently ${text}. Type digits, Enter to save.`}
          defaultValue=""
          onKeyDown={onKeyDown}
          onInput={onInput}
          onFocus={() => setTyped("")}
          onBlur={commit}
          className="pointer-events-none absolute left-0 top-0 h-px w-px opacity-0"
        />
      ) : null}
    </span>
  );
}

/** "🔔 1:32 PM" — when the session will end. Empty (but same height) when hidden. */
function EndTime({ endsAt, ticking, className = "" }) {
  return (
    <span
      className={`flex h-5 items-center justify-center gap-1 text-sm tabular-nums transition-opacity ${
        ticking ? "opacity-60" : "opacity-40"
      } ${className}`}
    >
      {endsAt ? (
        <>
          <BellIcon /> {endsAt}
        </>
      ) : null}
    </span>
  );
}

function DigitalFace({ mins, secs, textStyle, editable, onEditTime, endsAt, ticking }) {
  return (
    <div className="flex flex-col items-center" style={{ color: textStyle?.color }}>
      <p
        className="m-0 max-w-full min-w-[7ch] text-center font-bold tabular-nums tracking-normal sm:min-w-[9ch] md:min-w-[10ch]"
        style={{ ...textStyle, fontFamily: textStyle?.fontFamily || DEFAULT_TIMER_FONT }}
      >
        <TimeDigits
          mins={mins}
          secs={secs}
          editable={editable}
          onEditTime={onEditTime}
          className="tabular-nums"
          style={{ font: "inherit", letterSpacing: "inherit" }}
        />
      </p>
      {endsAt ? <EndTime endsAt={endsAt} ticking={ticking} className="-mt-1" /> : null}
    </div>
  );
}

function GlassFace({ mins, secs, progress, ticking, textStyle, animate, editable, onEditTime, endsAt }) {
  const r = 92;
  const c = 2 * Math.PI * r;
  const color = textStyle?.color || "#fff";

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
        <TimeDigits
          mins={mins}
          secs={secs}
          editable={editable}
          onEditTime={onEditTime}
          className="tabular-nums"
          style={{
            ...textStyle,
            // Sized to the ring (not the window) so the digits always sit inside it.
            fontSize: `calc(${SVG_BOX} * ${String(mins).length > 2 ? 0.19 : 0.24})`,
            letterSpacing: "-0.01em",
            lineHeight: 1,
            // Space Grotesk unless the space picked another font.
            fontFamily: textStyle?.fontFamily || DEFAULT_TIMER_FONT,
          }}
        />
        <EndTime endsAt={endsAt} ticking={ticking} className="mt-1" />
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
  editable = false,
  onEditTime,
  showEndTime = true,
  clockFormat = "system",
}) {
  const p = clamp01(progress);
  const animate = useProgressAnimation(p, totalSeconds);
  const endsAt =
    showEndTime && remainingSeconds != null
      ? formatClockTime(new Date(Date.now() + remainingSeconds * 1000), clockFormat)
      : null;
  const props = { mins, secs, progress: p, totalSeconds, ticking, mode, textStyle, animate, editable, onEditTime, endsAt };
  const face = timerStyle === "digital" ? <DigitalFace {...props} /> : <GlassFace {...props} />;

  return (
    <div role="timer" aria-live="off" aria-label={`${mins}:${secs} remaining`}>
      {face}
    </div>
  );
}
