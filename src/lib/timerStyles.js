/** Timer faces. Keep values in sync with backend TIMER_STYLES (space layout). */
export const TIMER_STYLES = [
  { value: "glass", label: "Glass", hint: "Ring, end time, round buttons" },
  { value: "digital", label: "Digital", hint: "Big numbers" },
];

export const DEFAULT_TIMER_STYLE = "glass";

/**
 * Per-space timer style needs the backend to accept `layout.timerStyle`
 * (it rejects unknown layout keys). Flip on once that backend ships.
 */
export const SPACE_TIMER_STYLE_ENABLED = false;

export function isTimerStyle(value) {
  return TIMER_STYLES.some((s) => s.value === value);
}

/** Space style wins when set; otherwise the viewer's own preference. */
export function resolveTimerStyle(spaceStyle, personalStyle) {
  if (isTimerStyle(spaceStyle)) return spaceStyle;
  if (isTimerStyle(personalStyle)) return personalStyle;
  return DEFAULT_TIMER_STYLE;
}
