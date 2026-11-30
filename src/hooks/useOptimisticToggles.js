"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** How long a toggle waits for more clicks before it saves. */
const SETTLE_MS = 400;

/**
 * On/off settings that flip instantly and save in the background.
 *
 * - Optimistic: the UI changes on click; nothing is ever disabled or "loading".
 * - Throttled: rapid clicks on one key collapse into a single save of the
 *   final value, sent once clicks stop for SETTLE_MS.
 * - Idempotent: if the final value matches what the server already has
 *   (e.g. on → off → on), no request is sent at all.
 * - Ordered: saves run one at a time, so a slow request can't land after a
 *   newer one and overwrite it.
 * - On failure the key goes back to the server's value, unless the user has
 *   already clicked it again.
 *
 * `save(key, value)` must resolve when the server accepted the change.
 * `onSaved(key, value)` runs after each successful save.
 */
export function useOptimisticToggles(serverValues, save, onSaved) {
  const [values, setValues] = useState(serverValues ?? null);
  const confirmed = useRef(serverValues ?? null);
  const valuesRef = useRef(values);
  const timers = useRef({});
  /** Keys changed locally and not yet settled with the server. */
  const dirty = useRef({});
  const queue = useRef(Promise.resolve());
  const fns = useRef({ save, onSaved });
  fns.current = { save, onSaved };

  valuesRef.current = values;

  // Take fresh server data for every key that isn't mid-edit.
  useEffect(() => {
    if (!serverValues) return;
    confirmed.current = { ...confirmed.current, ...serverValues };
    setValues((cur) => {
      if (!cur) return serverValues;
      const next = { ...cur };
      for (const k of Object.keys(serverValues)) {
        if (!dirty.current[k]) next[k] = serverValues[k];
      }
      return next;
    });
  }, [serverValues]);

  const commit = useCallback((key) => {
    delete timers.current[key];
    // Clean once nothing newer is waiting for this key.
    const settle = () => {
      if (!timers.current[key]) delete dirty.current[key];
    };
    const value = valuesRef.current?.[key];
    if (value === undefined || value === confirmed.current?.[key]) {
      settle();
      return;
    }

    queue.current = queue.current.then(async () => {
      // Skip if an earlier save in the queue already got us here.
      if (value === confirmed.current?.[key]) {
        settle();
        return;
      }
      try {
        await fns.current.save(key, value);
        confirmed.current = { ...confirmed.current, [key]: value };
        fns.current.onSaved?.(key, value);
      } catch {
        // Roll back only if the user hasn't moved on to another value.
        if (!timers.current[key] && valuesRef.current?.[key] === value) {
          const prev = confirmed.current?.[key];
          valuesRef.current = { ...valuesRef.current, [key]: prev };
          setValues((cur) => (cur ? { ...cur, [key]: prev } : cur));
        }
      } finally {
        // Only the newest queued save for this key may clear it.
        if (valuesRef.current?.[key] === value || valuesRef.current?.[key] === confirmed.current?.[key]) {
          settle();
        }
      }
    });
  }, []);

  const toggle = useCallback(
    (key) => {
      const cur = valuesRef.current;
      if (!cur) return;
      const next = { ...cur, [key]: !cur[key] };
      valuesRef.current = next;
      setValues(next);
      dirty.current[key] = true;
      clearTimeout(timers.current[key]);
      timers.current[key] = setTimeout(() => commit(key), SETTLE_MS);
    },
    [commit],
  );

  // Closing the panel mid-wait still saves the last click.
  useEffect(
    () => () => {
      for (const key of Object.keys(timers.current)) {
        clearTimeout(timers.current[key]);
        commit(key);
      }
    },
    [commit],
  );

  return { values, toggle };
}
