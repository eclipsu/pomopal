/** Quick-pick statuses shown in settings. */
export const STATUS_PRESETS = [
  "Studying",
  "Locked in",
  "Deep work",
  "Coding",
  "Exam prep",
  "On a break",
  "Vibing",
  "Resting",
];

export const STATUS_DURATIONS = [
  { value: "1h", label: "1 hour" },
  { value: "12h", label: "12 hours" },
  { value: "24h", label: "24 hours" },
  { value: "forever", label: "Forever" },
];

export function isStatusActive(status, now = Date.now()) {
  if (!status?.text) return false;
  if (!status.expires_at) return true;
  return new Date(status.expires_at).getTime() > now;
}

/** "Clears in 43m" / "Clears in 11h" / null for forever. */
export function statusTimeLeft(status, now = Date.now()) {
  if (!status?.expires_at) return null;
  const ms = new Date(status.expires_at).getTime() - now;
  if (ms <= 0) return null;
  const mins = Math.ceil(ms / 60000);
  if (mins < 60) return `${mins}m`;
  return `${Math.round(mins / 60)}h`;
}

/** Bust the ISR cache for the caller's own /username page (best-effort). */
export async function revalidateOwnProfile(username) {
  if (!username) return;
  try {
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ path: `/${username}` }),
    });
  } catch {
    // ISR bust is best-effort
  }
}
