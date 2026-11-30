/**
 * Optimistic session sync.
 *
 * The timer never waits on the network. Starting a session hands out a local
 * id (`local_…`) right away; every server call (create, pause, resume,
 * heartbeat, complete) goes into a small outbox in localStorage and is
 * replayed in order in the background. When the create call lands we map the
 * local id to the server id and the queued calls behind it use that.
 *
 * The outbox survives reloads, offline spells and slow cold starts: it is
 * flushed on load, when the tab comes back, and when the browser goes online.
 */
import axiosClient from "@/utils/axios";

const OUTBOX_KEY = "pomopal:sessionOutbox";
const IDMAP_KEY = "pomopal:sessionIdMap";
const MAX_ATTEMPTS = 8;
const MAX_IDMAP = 50;

const isBrowser = () => typeof window !== "undefined";

export const isLocalSessionId = (id) => typeof id === "string" && id.startsWith("local_");
export const isGuestSessionId = (id) => typeof id === "string" && id.startsWith("guest_");

export function newLocalSessionId() {
  const rand =
    isBrowser() && window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `local_${rand}`;
}

function read(key, fallback) {
  if (!isBrowser()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota / private mode: the in-memory copy still drives this tab
  }
}

let outbox = null;
let idMap = null;
const waiters = new Map(); // opId -> { resolve, reject }
const listeners = new Set();

function load() {
  if (outbox) return;
  outbox = read(OUTBOX_KEY, []);
  idMap = read(IDMAP_KEY, {});
  if (!Array.isArray(outbox)) outbox = [];
  if (!idMap || typeof idMap !== "object") idMap = {};
}

function persist() {
  write(OUTBOX_KEY, outbox);
  const entries = Object.entries(idMap);
  if (entries.length > MAX_IDMAP) idMap = Object.fromEntries(entries.slice(-MAX_IDMAP));
  write(IDMAP_KEY, idMap);
}

function emit(event) {
  for (const l of listeners) {
    try {
      l(event);
    } catch {
      // listener errors must not break the queue
    }
  }
}

/** Subscribe to sync events: { type: "created" | "failed" | "synced", … }. */
export function onSessionSync(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Server id for a local id, or the id itself when it already is one. */
export function resolveSessionId(id) {
  load();
  if (!isLocalSessionId(id)) return id;
  return idMap[id] ?? null;
}

export function pendingCount() {
  load();
  return outbox.length;
}

function enqueue(op) {
  load();
  const full = {
    opId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: Date.now(),
    attempts: 0,
    ...op,
  };

  // Heartbeats are snapshots: keep only the newest one per session.
  if (full.kind === "heartbeat") {
    outbox = outbox.filter((o) => !(o.kind === "heartbeat" && o.sessionId === full.sessionId));
  }
  // A pause directly followed by a resume (or vice versa) cancels out.
  const last = outbox[outbox.length - 1];
  if (
    last &&
    last.sessionId === full.sessionId &&
    ((last.kind === "pause" && full.kind === "resume") || (last.kind === "resume" && full.kind === "pause")) &&
    !waiters.has(last.opId)
  ) {
    outbox.pop();
    persist();
    scheduleFlush(0);
    return Promise.resolve(null);
  }

  outbox.push(full);
  persist();
  const promise = new Promise((resolve, reject) => waiters.set(full.opId, { resolve, reject }));
  // Callers that don't care about the result shouldn't see unhandled rejections.
  promise.catch(() => {});
  scheduleFlush(0);
  return promise;
}

function settle(opId, ok, value) {
  const w = waiters.get(opId);
  if (!w) return;
  waiters.delete(opId);
  if (ok) w.resolve(value);
  else w.reject(value);
}

let flushing = false;
let timer = null;
let backoffMs = 0;

function scheduleFlush(delay) {
  if (!isBrowser()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void flush();
  }, delay);
}

function errorMessage(err) {
  const m = err?.response?.data?.message;
  return Array.isArray(m) ? m.join(", ") : typeof m === "string" ? m : err?.message ?? "";
}

/** Network failure, timeout, or server error: worth retrying later. */
function isTransient(err) {
  const status = err?.response?.status;
  return !status || status >= 500 || status === 408 || status === 429 || status === 401;
}

async function runCreate(op) {
  try {
    const { data } = await axiosClient.post("/sessions", op.payload);
    return data;
  } catch (err) {
    // Backends that predate `started_at` reject unknown fields: retry without.
    if (err?.response?.status === 400 && /started_at/.test(errorMessage(err))) {
      const { started_at: _omit, ...rest } = op.payload;
      const { data } = await axiosClient.post("/sessions", rest);
      return data;
    }
    throw err;
  }
}

async function runOp(op, serverId) {
  switch (op.kind) {
    case "pause": {
      const { data } = await axiosClient.patch(`/sessions/${serverId}/pause`);
      return data;
    }
    case "resume": {
      const { data } = await axiosClient.patch(`/sessions/${serverId}/resume`);
      return data;
    }
    case "heartbeat": {
      const { data } = await axiosClient.patch(`/sessions/${serverId}/heartbeat`, {
        elapsed_seconds: op.elapsedSeconds,
      });
      return data;
    }
    case "complete": {
      const { data } = await axiosClient.patch(`/sessions/${serverId}/complete`);
      return data;
    }
    default:
      return null;
  }
}

export async function flush() {
  load();
  if (flushing || outbox.length === 0) return;
  if (isBrowser() && navigator.onLine === false) return;
  flushing = true;

  try {
    while (outbox.length > 0) {
      const op = outbox[0];
      try {
        if (op.kind === "create") {
          const data = await runCreate(op);
          if (!data?.id) throw Object.assign(new Error("No id in response"), { response: { status: 422 } });
          idMap[op.sessionId] = data.id;
          outbox.shift();
          persist();
          settle(op.opId, true, data);
          emit({ type: "created", localId: op.sessionId, serverId: data.id, data });
        } else {
          const serverId = resolveSessionId(op.sessionId);
          if (!serverId) {
            // Its create was dropped (or belongs to a stale outbox): nothing to attach to.
            outbox.shift();
            persist();
            settle(op.opId, true, null);
            continue;
          }
          const data = await runOp(op, serverId);
          outbox.shift();
          persist();
          settle(op.opId, true, data);
          emit({ type: "synced", kind: op.kind, sessionId: op.sessionId, serverId, data });
        }
        backoffMs = 0;
      } catch (err) {
        op.attempts = (op.attempts ?? 0) + 1;
        const status = err?.response?.status;

        if (status === 404 && (op.kind === "pause" || op.kind === "resume")) {
          // Older backend without the pause/resume endpoints. They only drive
          // the pause nudge, so the session itself is fine — skip quietly.
          outbox.shift();
          persist();
          settle(op.opId, false, err);
          continue;
        }

        if (isTransient(err) && op.attempts < MAX_ATTEMPTS) {
          persist();
          backoffMs = Math.min(60_000, backoffMs ? backoffMs * 2 : 2_000);
          scheduleFlush(backoffMs);
          return;
        }

        // Permanent failure: drop it so it can't block everything behind it.
        outbox.shift();
        if (op.kind === "create") {
          // Nothing queued for this session can succeed now.
          const dropped = outbox.filter((o) => o.sessionId === op.sessionId);
          outbox = outbox.filter((o) => o.sessionId !== op.sessionId);
          for (const d of dropped) settle(d.opId, false, err);
        }
        persist();
        settle(op.opId, false, err);
        // "Already completed" is the server agreeing with us.
        if (!(op.kind === "complete" && /already completed/i.test(errorMessage(err)))) {
          emit({ type: "failed", kind: op.kind, sessionId: op.sessionId, error: err, message: errorMessage(err) });
        }
      }
    }
  } finally {
    flushing = false;
  }
}

/* ---------- public operations (all return immediately-resolving work) ---------- */

export function queueCreate(localId, payload) {
  return enqueue({ kind: "create", sessionId: localId, payload });
}

export function queuePause(sessionId) {
  return enqueue({ kind: "pause", sessionId });
}

export function queueResume(sessionId) {
  return enqueue({ kind: "resume", sessionId });
}

export function queueHeartbeat(sessionId, elapsedSeconds) {
  return enqueue({ kind: "heartbeat", sessionId, elapsedSeconds });
}

export function queueComplete(sessionId) {
  // A heartbeat queued before completion is redundant.
  load();
  outbox = outbox.filter((o) => !(o.kind === "heartbeat" && o.sessionId === sessionId));
  return enqueue({ kind: "complete", sessionId });
}

/** Drop everything for a session that was discarded before it ever synced. */
export function discardSession(sessionId) {
  load();
  if (resolveSessionId(sessionId)) return; // already on the server; keep its history
  const dropped = outbox.filter((o) => o.sessionId === sessionId);
  outbox = outbox.filter((o) => o.sessionId !== sessionId);
  for (const d of dropped) settle(d.opId, true, null);
  persist();
}

/** Clears the outbox, e.g. on sign-out so another account never inherits it. */
export function resetSessionSync() {
  load();
  for (const o of outbox) settle(o.opId, true, null);
  outbox = [];
  idMap = {};
  persist();
}

let started = false;
export function startSessionSync() {
  if (started || !isBrowser()) return;
  started = true;
  load();
  window.addEventListener("online", () => scheduleFlush(0));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") scheduleFlush(0);
  });
  // Another tab may have queued work.
  window.addEventListener("storage", (e) => {
    if (e.key === OUTBOX_KEY || e.key === IDMAP_KEY) {
      outbox = null;
      load();
    }
  });
  scheduleFlush(500);
}
