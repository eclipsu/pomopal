/**
 * Set once the first client render has been committed. Before that, render
 * exactly what the server sent (no localStorage), or React's hydration
 * mismatches. After it, components may start from cached local values.
 */
let hydrated = false;

export function markHydrated() {
  hydrated = true;
}

export function isHydrated() {
  return hydrated;
}
