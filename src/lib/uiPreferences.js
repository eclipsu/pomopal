const STORAGE_KEY = "pomopalUiSettings";

export const DEFAULT_UI_PREFERENCES = {
  /** Fade nav, footer, and mode tabs while the timer is running */
  hideChromeWhileFocusing: false,
  /** Permanently hide the footer on the timer page */
  hideFooter: false,
  /** Timer face: glass | digital (a space can override) */
  timerStyle: "glass",
  /** Show "ends at" time under the timer */
  showEndTime: true,
  /** End time clock: 12h | 24h | system (follow the device clock) */
  clockFormat: "system",
};

export const CLOCK_FORMATS = [
  { value: "system", label: "System" },
  { value: "12h", label: "12-hour" },
  { value: "24h", label: "24-hour" },
];

/** Formats a time per the device clock (system), as "1:32 PM" (12h), or "13:32" (24h). */
export function formatClockTime(date, clockFormat = "system") {
  if (clockFormat === "system") {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, "0");
  if (clockFormat === "24h") return `${String(h).padStart(2, "0")}:${m}`;
  return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
}

export function readUiPreferences() {
  if (typeof window === "undefined") return DEFAULT_UI_PREFERENCES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_UI_PREFERENCES;
    const parsed = JSON.parse(raw);
    const merged = { ...DEFAULT_UI_PREFERENCES, ...parsed };
    // Retired faces (ring, clock, line) fall back to the default.
    if (merged.timerStyle !== "glass" && merged.timerStyle !== "digital") {
      merged.timerStyle = DEFAULT_UI_PREFERENCES.timerStyle;
    }
    if (!CLOCK_FORMATS.some((f) => f.value === merged.clockFormat)) {
      merged.clockFormat = DEFAULT_UI_PREFERENCES.clockFormat;
    }
    merged.showEndTime = merged.showEndTime !== false;
    return merged;
  } catch {
    return DEFAULT_UI_PREFERENCES;
  }
}

export function writeUiPreferences(prefs) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}
