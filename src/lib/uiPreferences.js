const STORAGE_KEY = "pomopalUiSettings";

export const DEFAULT_UI_PREFERENCES = {
  /** Fade nav, footer, and mode tabs while the timer is running */
  hideChromeWhileFocusing: false,
  /** Permanently hide the footer on the timer page */
  hideFooter: false,
  /** Timer face: glass | digital (a space can override) */
  timerStyle: "glass",
};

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
