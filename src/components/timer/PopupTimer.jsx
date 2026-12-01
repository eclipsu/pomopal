"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, Check, Pause, Play, RotateCcw, X } from "lucide-react";
import { formatClockTime } from "@/lib/uiPreferences";

const MODE_LABELS = ["Focus", "Short break", "Long break"];
const DEFAULT_TIMER_FONT = "var(--font-space-grotesk), system-ui, sans-serif";
/** How long the "Reset?" prompt waits before quietly going away. */
const CONFIRM_TIMEOUT_MS = 4000;
/** Ring size: leaves room for the buttons underneath. */
const RING_BOX = "min(62vh, 78vw)";

/** "🔔 1:32 PM" — when the session will end, same as the main timer. */
function PopupEndTime({ endsAt, ticking, color, fontSize }) {
  if (!endsAt) return null;
  return (
    <div
      className={`flex items-center justify-center gap-1 tabular-nums leading-none transition-opacity ${
        ticking ? "opacity-60" : "opacity-40"
      }`}
      style={{ color, fontSize }}
      title="Timer ends at"
    >
      <Bell className="h-[1em] w-[1em] fill-current" strokeWidth={0} aria-hidden />
      {endsAt}
    </div>
  );
}

function DigitalPopupFace({ mins, secs, pct, color, textStyle, ticking, endsAt }) {
  return (
    <>
      <div
        role="timer"
        aria-label={`${mins}:${secs} remaining`}
        className="font-semibold tabular-nums leading-none"
        style={{
          ...textStyle,
          color,
          fontFamily: textStyle?.fontFamily || DEFAULT_TIMER_FONT,
          fontSize: `min(${String(mins).length > 2 ? 20 : 26}vw, 34vh)`,
          letterSpacing: "-0.02em",
        }}
      >
        {mins}:{secs}
      </div>
      <PopupEndTime endsAt={endsAt} ticking={ticking} color={color} fontSize="min(4vw, 5vh)" />
      <div className="h-1 w-full max-w-[85%] overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct * 100}%`,
            backgroundColor: color,
            transition: ticking ? "width 1s linear" : "none",
          }}
        />
      </div>
    </>
  );
}

function GlassPopupFace({ mins, secs, pct, color, textStyle, ticking, endsAt }) {
  const r = 92;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="timer"
      aria-label={`${mins}:${secs} remaining`}
      className="relative"
      style={{ width: RING_BOX, height: RING_BOX }}
    >
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={r} fill="none" stroke={color} strokeOpacity="0.12" strokeWidth="5" />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: ticking ? "stroke-dashoffset 1s linear" : "none" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div
          className="font-semibold tabular-nums leading-none"
          style={{
            ...textStyle,
            color,
            fontFamily: textStyle?.fontFamily || DEFAULT_TIMER_FONT,
            fontSize: `calc(${RING_BOX} * ${String(mins).length > 2 ? 0.19 : 0.24})`,
            letterSpacing: "-0.01em",
          }}
        >
          {mins}:{secs}
        </div>
        <div className="mt-[2%]">
          <PopupEndTime
            endsAt={endsAt}
            ticking={ticking}
            color={color}
            fontSize={`calc(${RING_BOX} * 0.06)`}
          />
        </div>
      </div>
    </div>
  );
}

const ROUND_BTN =
  "inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35";

/**
 * The compact timer shown inside the always-on-top popup window. Rendered
 * through a portal, so it reads the same state and calls the same handlers
 * as the main tab — both stay in step automatically.
 */
export default function PopupTimer({
  popup,
  mode = 0,
  mins,
  secs,
  progress = 1,
  ticking,
  hasStarted,
  sessionName,
  canReset,
  onPlayPause,
  onReset,
  isTimesUp,
  muteAlarm,
  backgroundStyle,
  overlayOpacity = 0,
  textStyle,
  timerStyle = "glass",
  remainingSeconds,
  onAddMinutes,
  showEndTime = true,
  clockFormat = "system",
}) {
  // Reset asks first: the button turns into "Reset? ✓ ✗".
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (!canReset) setConfirmingReset(false);
  }, [canReset]);

  useEffect(() => {
    if (!confirmingReset) return undefined;
    const t = setTimeout(() => setConfirmingReset(false), CONFIRM_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [confirmingReset]);

  const confirmReset = () => {
    setConfirmingReset(false);
    onReset?.();
  };

  // Space toggles start/pause. R asks to reset; R or Enter again confirms, Esc cancels.
  const handlers = useRef({});
  handlers.current = { onPlayPause, canReset, confirmingReset, confirmReset };
  useEffect(() => {
    if (!popup) return undefined;
    const onKey = (e) => {
      if (e.target?.tagName === "INPUT") return;
      const h = handlers.current;
      if (e.code === "Space") {
        e.preventDefault();
        h.onPlayPause?.();
      } else if (e.key === "r" || e.key === "R" || (e.key === "Enter" && h.confirmingReset)) {
        e.preventDefault();
        if (!h.canReset) return;
        if (h.confirmingReset) h.confirmReset();
        else setConfirmingReset(true);
      } else if (e.key === "Escape") {
        setConfirmingReset(false);
      }
    };
    popup.document.addEventListener("keydown", onKey);
    return () => popup.document.removeEventListener("keydown", onKey);
  }, [popup]);

  // Mirror the countdown in the popup's title bar.
  useEffect(() => {
    if (popup) popup.document.title = `${mins}:${secs} · ${MODE_LABELS[mode] ?? "Pomopal"}`;
  }, [popup, mins, secs, mode]);

  if (!popup) return null;

  const pct = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 1));
  const color = textStyle?.color || "#fff";
  const subtitle =
    mode === 0 && sessionName && sessionName !== "Untitled Session" ? sessionName : null;
  const endsAt =
    showEndTime && remainingSeconds != null
      ? formatClockTime(new Date(Date.now() + remainingSeconds * 1000), clockFormat)
      : null;
  const faceProps = { mins, secs, pct, color, textStyle, ticking, endsAt };
  // Same rule as the main timer: offer +1/+5 in the last five minutes.
  const showExtendButtons =
    onAddMinutes && remainingSeconds != null && remainingSeconds > 0 && remainingSeconds <= 300;

  return createPortal(
    <div
      className="relative flex h-screen w-screen select-none flex-col items-center justify-center overflow-hidden bg-gray-900 text-white"
      style={backgroundStyle}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ backgroundColor: `rgba(0,0,0,${Math.max(0.35, overlayOpacity / 100)})` }}
        aria-hidden
      />

      <div className="relative flex w-full flex-col items-center gap-[2vh] px-5">
        {subtitle ? (
          <div className="max-w-full truncate text-xs text-white/50">{subtitle}</div>
        ) : null}

        {timerStyle === "digital" ? (
          <DigitalPopupFace {...faceProps} />
        ) : (
          <GlassPopupFace {...faceProps} />
        )}

        <div className="mt-[1vh] flex items-center gap-3">
          {confirmingReset ? (
            <div className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 py-1 pl-3 pr-1 text-xs font-medium">
              <span>Reset?</span>
              <button
                type="button"
                onClick={confirmReset}
                aria-label="Yes, reset"
                title="Yes, reset (R / Enter)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-500/80 text-white transition hover:bg-red-500 active:scale-95"
              >
                <Check className="h-4 w-4" strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                aria-label="Cancel reset"
                title="Cancel (Esc)"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
              >
                <X className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              disabled={!canReset}
              aria-label="Reset"
              title="Reset (R)"
              className={ROUND_BTN}
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2.25} />
            </button>
          )}
          <button
            type="button"
            onClick={onPlayPause}
            aria-label={ticking ? "Pause" : hasStarted ? "Resume" : "Start"}
            title={`${ticking ? "Pause" : hasStarted ? "Resume" : "Start"} (Space)`}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white text-gray-900 shadow-lg shadow-black/30 transition hover:bg-red-50 active:scale-95"
          >
            {ticking ? (
              <Pause className="h-5 w-5 fill-current" strokeWidth={0} />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" strokeWidth={0} />
            )}
          </button>
          {showExtendButtons
            ? [1, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onAddMinutes(m)}
                  aria-label={`Add ${m} minute${m > 1 ? "s" : ""}`}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20 active:scale-95"
                >
                  +{m}
                </button>
              ))
            : null}
          {isTimesUp ? (
            <button
              type="button"
              onClick={muteAlarm}
              className="rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20"
            >
              Mute
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    popup.document.body,
  );
}
