"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { markFocusToday } from "@/lib/focusDateStorage";
import { readCached, writeCached } from "@/lib/persistedQuery";
import { getWeekRange, todayYmdInTz } from "@/lib/weekDates";
import {
  addPendingFocus,
  bumpBoard,
  bumpCalendar,
  clearPendingFocus,
} from "@/lib/optimisticFocus";

/**
 * After session complete — refresh streak + analytics from server.
 * Do NOT call this on every heartbeat (causes refetch storms + races).
 */
export function useMarkFocusActivity() {
  const queryClient = useQueryClient();

  return useCallback(() => {
    markFocusToday();
    queryClient.invalidateQueries({ queryKey: ["streak"] });
    queryClient.invalidateQueries({ queryKey: ["analytics", "calendar"] });
    queryClient.invalidateQueries({ queryKey: ["analytics", "all-time"] });
    queryClient.invalidateQueries({ queryKey: ["analytics", "session-names"] });
    queryClient.invalidateQueries({ queryKey: ["leaderboard", "global"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }, [queryClient]);
}

/**
 * Credit a finished pomodoro to the cached stats + leaderboard immediately.
 * Returns `settle()`, to call once the server has confirmed (or given up):
 * it drops the pending credit so the next refetch is pure server data.
 */
export function useOptimisticFocus() {
  const queryClient = useQueryClient();

  return useCallback(
    ({ sessionId, user, minutes }) => {
      if (!sessionId || !user?.id || !(minutes > 0)) return () => {};
      const date = todayYmdInTz(user.time_zone);
      addPendingFocus(sessionId, { userId: user.id, date, minutes });

      // Update the in-memory query if loaded, else the saved copy on disk,
      // so whichever one the stats modal shows next already has the credit.
      const bump = (queryKey, storageKey, update) => {
        const current = queryClient.getQueryData(queryKey) ?? readCached(storageKey);
        if (current === undefined || current === null) return;
        const next = update(current);
        if (queryClient.getQueryData(queryKey) !== undefined) {
          queryClient.setQueryData(queryKey, next);
        }
        writeCached(storageKey, next);
      };

      const weeks = new Map([[JSON.stringify(getWeekRange(0)), getWeekRange(0)]]);
      for (const [key] of queryClient.getQueriesData({ queryKey: ["analytics", "calendar"] })) {
        const [, , from, to] = key;
        weeks.set(JSON.stringify({ from, to }), { from, to });
      }
      for (const { from, to } of weeks.values()) {
        if (!from || !to || date < from || date > to) continue;
        bump(
          ["analytics", "calendar", from, to],
          `analytics:calendar:${user.id}:${from}:${to}`,
          (rows) => bumpCalendar(rows, date, minutes),
        );
      }

      bump(["analytics", "all-time"], `analytics:all-time:${user.id}`, (total) =>
        typeof total === "number" ? total + minutes : total,
      );

      for (const period of ["week", "alltime"]) {
        bump(
          ["leaderboard", "global", period, user.id],
          `leaderboard:${period}:${user.id}`,
          (board) => bumpBoard(board, user.id, minutes),
        );
      }

      return () => clearPendingFocus(sessionId);
    },
    [queryClient],
  );
}

/** Heartbeat only — local date for fire icon, no query invalidation. */
export function useMarkFocusTodayLocal() {
  return useCallback(() => {
    markFocusToday();
  }, []);
}
