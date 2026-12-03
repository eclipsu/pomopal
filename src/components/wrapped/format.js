export const MONTH_SHORT = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
export const DOW_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function fmtNumber(n) {
  return Math.round(n ?? 0).toLocaleString("en-US");
}

export function fmtHours(h) {
  if (h == null) return "0";
  return h >= 100 ? fmtNumber(h) : (Math.round(h * 10) / 10).toLocaleString("en-US");
}

export function fmtDuration(minutes) {
  const m = Math.round(minutes ?? 0);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r}m`;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function hourLabel(h) {
  const hour = ((Math.round(h) % 24) + 24) % 24;
  const suffix = hour < 12 ? "AM" : "PM";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve} ${suffix}`;
}

/** "2026-10-24" -> "Saturday, October 24" (no time-zone shift). */
export function fmtDate(iso, opts = { weekday: "long", month: "long", day: "numeric" }) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", opts);
}

export function fmtPct(x, digits = 0) {
  return `${(Math.round((x ?? 0) * 100 * 10 ** digits) / 10 ** digits).toLocaleString("en-US")}%`;
}

export function firstName(user) {
  return (user?.name || user?.username || "you").trim().split(/\s+/)[0];
}
