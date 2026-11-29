"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Pause, Play, RotateCcw } from "lucide-react";

const MODE_LABELS = ["Focus", "Short break", "Long break"];
const DEFAULT_TIMER_FONT = "var(--font-space-grotesk), system-ui, sans-serif";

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
}) {
  // Space toggles start/pause, R resets — while the popup has focus.
  const handlers = useRef({ onPlayPause, onReset, canReset });
  handlers.current = { onPlayPause, onReset, canReset };
  useEffect(() => {
    if (!popup) return undefined;
    const onKey = (e) => {
      if (e.target?.tagName === "INPUT") return;
      if (e.code === "Space") {
        e.preventDefault();
        handlers.current.onPlayPause?.();
      } else if (e.key === "r" || e.key === "R") {
        if (handlers.current.canReset) handlers.current.onReset?.();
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
        <div className="flex max-w-full items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white/60">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              ticking ? "animate-pulse bg-emerald-400" : "bg-white/40"
            }`}
          />
          <span className="shrink-0">{MODE_LABELS[mode] ?? "Timer"}</span>
          {subtitle ? (
            <span className="truncate normal-case tracking-normal text-white/45">· {subtitle}</span>
          ) : null}
        </div>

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

        <div className="mt-[1vh] flex items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            disabled={!canReset}
            aria-label="Reset"
            title="Reset (R)"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.25} />
          </button>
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
