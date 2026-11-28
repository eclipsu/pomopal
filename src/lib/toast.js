/**
 * Tiny in-app toast store. API mirrors the react-toastify calls the app
 * already makes (`toast(msg)`, `toast.success`, `toast.error`, …) so call
 * sites only change their import. Rendered by <Toaster /> in the root layout.
 */

const listeners = new Set();
let toasts = [];
let counter = 0;

const MAX_VISIBLE = 4;
const DEFAULT_DURATION = { success: 3500, error: 5500, info: 4000, warning: 5000, default: 4000, loading: Infinity };

function emit() {
  for (const l of listeners) l(toasts);
}

export function subscribeToasts(listener) {
  listeners.add(listener);
  listener(toasts);
  return () => listeners.delete(listener);
}

export function getToasts() {
  return toasts;
}

function normalize(message, opts = {}) {
  if (message && typeof message === "object" && !Array.isArray(message) && ("title" in message || "description" in message)) {
    return { title: message.title ?? null, description: message.description ?? null };
  }
  return { title: typeof message === "string" ? message : String(message ?? ""), description: opts.description ?? null };
}

function push(variant, message, opts = {}) {
  const id = opts.id ?? opts.toastId ?? `t${++counter}`;
  const { title, description } = normalize(message, opts);
  const autoClose = opts.autoClose === false ? Infinity : opts.autoClose;
  const item = {
    id,
    variant,
    title,
    description,
    icon: opts.icon ?? null,
    action: opts.action ?? null,
    duration: autoClose ?? opts.duration ?? DEFAULT_DURATION[variant] ?? 4000,
    createdAt: Date.now(),
  };

  const existing = toasts.findIndex((t) => t.id === id);
  if (existing >= 0) {
    // Same id: update in place (no exit/enter animation, so no flicker).
    toasts = toasts.map((t, i) => (i === existing ? { ...item, createdAt: t.createdAt, updatedAt: Date.now() } : t));
  } else {
    // Collapse exact duplicates fired back-to-back.
    const dupe = toasts.find((t) => t.variant === variant && t.title === title && t.description === description);
    if (dupe) {
      toasts = toasts.map((t) => (t === dupe ? { ...t, updatedAt: Date.now() } : t));
      emit();
      return dupe.id;
    }
    toasts = [item, ...toasts].slice(0, MAX_VISIBLE);
  }
  emit();
  return id;
}

export function dismissToast(id) {
  if (id == null) {
    toasts = [];
  } else {
    toasts = toasts.filter((t) => t.id !== id);
  }
  emit();
}

export const toast = Object.assign((message, opts) => push("default", message, opts), {
  success: (message, opts) => push("success", message, opts),
  error: (message, opts) => push("error", message, opts),
  info: (message, opts) => push("info", message, opts),
  warning: (message, opts) => push("warning", message, opts),
  warn: (message, opts) => push("warning", message, opts),
  loading: (message, opts) => push("loading", message, opts),
  dismiss: dismissToast,
  /** Loading toast that resolves into success/error under the same id. */
  promise(promise, msgs = {}, opts = {}) {
    const id = push("loading", msgs.pending ?? msgs.loading ?? "Working…", opts);
    Promise.resolve(promise).then(
      (value) => {
        const m = typeof msgs.success === "function" ? msgs.success(value) : msgs.success;
        if (m) push("success", m, { ...opts, id });
        else dismissToast(id);
      },
      (err) => {
        const m = typeof msgs.error === "function" ? msgs.error(err) : msgs.error;
        push("error", m ?? "Something went wrong", { ...opts, id });
      },
    );
    return promise;
  },
});

export default toast;
