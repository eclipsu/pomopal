import { useState, useCallback } from "react";
import {
  isGuestSessionId,
  newLocalSessionId,
  queueComplete,
  queueCreate,
  queueHeartbeat,
  queuePause,
  queueResume,
} from "@/lib/sessionSync";

const ACTIVE_KEY = "activeSession";

function normalizeSessionName(name) {
  const trimmed = typeof name === "string" ? name.trim() : "";
  return trimmed.slice(0, 80) || "Untitled Session";
}

const getModeType = (mode) => {
  if (mode === 0) return "pomodoro";
  if (mode === 1) return "short_break";
  return "long_break";
};

function readActive() {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeActive(value) {
  try {
    if (value) localStorage.setItem(ACTIVE_KEY, JSON.stringify(value));
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // private mode: the timer still runs, it just can't be recovered
  }
}

/** Patch the persisted active session (start time after resume, longer duration…). */
export function patchActiveSession(patch) {
  const current = readActive();
  if (current) writeActive({ ...current, ...patch });
}

/**
 * Session lifecycle with zero network on the critical path. Every call here
 * returns synchronously; server writes go through the session outbox.
 */
export function useSession() {
  const [sessionId, setSessionId] = useState(null);
  const [startTime, setStartTime] = useState(null);
  const [duration, setDuration] = useState(null);
  const [selectedMode, setSelectedMode] = useState(null);

  const createSession = useCallback(
    (mode, minutes, userId = null, sessionContext = null, sessionName = null, startedAt = Date.now()) => {
      const totalSeconds = minutes * 60;
      const name = normalizeSessionName(sessionName);
      const id = userId ? newLocalSessionId() : `guest_${startedAt}`;

      setSessionId(id);
      setStartTime(startedAt);
      setDuration(totalSeconds);
      setSelectedMode(mode);
      writeActive({ sessionId: id, startTime: startedAt, duration: totalSeconds, mode, sessionName: name });

      if (userId) {
        void queueCreate(id, {
          type: getModeType(mode),
          planned_minutes: minutes,
          session_name: name,
          session_context: sessionContext,
          started_at: new Date(startedAt).toISOString(),
        });
      }

      return { id, session_name: name };
    },
    [],
  );

  const syncable = (id, userId) => Boolean(id && userId && !isGuestSessionId(id));

  /** Kept for existing callers: completed → queue completion, otherwise no-op. */
  const updateSession = useCallback(
    (completed = false, userId = null) => {
      if (!completed || !syncable(sessionId, userId)) return Promise.resolve(null);
      return queueComplete(sessionId);
    },
    [sessionId],
  );

  const completeSession = useCallback(
    (id, userId) => (syncable(id, userId) ? queueComplete(id) : Promise.resolve(null)),
    [],
  );
  const pauseSession = useCallback(
    (id, userId) => (syncable(id, userId) ? queuePause(id) : Promise.resolve(null)),
    [],
  );
  const resumeSession = useCallback(
    (id, userId) => (syncable(id, userId) ? queueResume(id) : Promise.resolve(null)),
    [],
  );
  const heartbeat = useCallback(
    (id, userId, elapsedSeconds) =>
      syncable(id, userId) ? queueHeartbeat(id, elapsedSeconds) : Promise.resolve(null),
    [],
  );

  const clearSession = useCallback(() => {
    setSessionId(null);
    setStartTime(null);
    setDuration(null);
    setSelectedMode(null);
    writeActive(null);
  }, []);

  const recoverSession = useCallback(() => {
    const s = readActive();
    if (!s) return null;

    // A paused timer shouldn't keep counting down while the tab was closed.
    if (Number.isFinite(s.pausedRemaining) && s.pausedRemaining > 0) {
      s.startTime = Date.now() - (s.duration - s.pausedRemaining) * 1000;
    }
    const elapsed = Math.floor((Date.now() - s.startTime) / 1000);
    if (!s.sessionId || !Number.isFinite(elapsed) || elapsed >= s.duration) {
      writeActive(null);
      return null;
    }

    setSessionId(s.sessionId);
    setStartTime(s.startTime);
    setDuration(s.duration);
    setSelectedMode(s.mode);

    return {
      sessionId: s.sessionId,
      duration: s.duration,
      startTime: s.startTime,
      mode: s.mode,
      sessionName: s.sessionName ?? null,
      remaining: s.duration - elapsed,
    };
  }, []);

  return {
    sessionId,
    startTime,
    duration,
    selectedMode,
    createSession,
    updateSession,
    completeSession,
    pauseSession,
    resumeSession,
    heartbeat,
    recoverSession,
    clearSession,
  };
}
