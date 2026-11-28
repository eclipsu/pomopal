/**
 * Remembers custom font faces (id → family + file URL) on this device, so a
 * space's font still resolves and loads after a reload or on another page,
 * not only on the page where the space was first opened.
 */
const KEY = "pomopalFontFaces";
const MAX = 40;

function readAll() {
  if (typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function registerFontFace({ id, family, url }) {
  if (typeof window === "undefined" || !id || !family || !url) return;
  try {
    const all = readAll();
    const key = String(id).toLowerCase();
    if (all[key]?.family === family && all[key]?.url === url) return;
    all[key] = { family, url, t: Date.now() };
    const entries = Object.entries(all).sort((a, b) => (b[1].t ?? 0) - (a[1].t ?? 0)).slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // quota / private mode
  }
}

export function readRegisteredFontFace(id) {
  if (!id) return null;
  return readAll()[String(id).toLowerCase()] ?? null;
}
