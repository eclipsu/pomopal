"use client";

import { useQuery } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";
import { persisted } from "@/lib/persistedQuery";
import { withPendingCalendar } from "@/lib/optimisticFocus";

async function fetchWeekCalendar(from, to) {
  const res = await axiosClient.get("/analytics/calendar", { params: { from, to } });
  return Array.isArray(res.data) ? res.data : [];
}

/**
 * Renders the last saved copy of this week straight from localStorage, then
 * revalidates in the background. Past weeks don't change, so they're only
 * fetched once per device.
 */
export function useWeeklyAnalytics(from, to, weekOffset, options = {}) {
  const { user } = useUser();
  const enabled = (options.enabled ?? true) && !!from && !!to;
  const past = weekOffset !== 0;
  const storageKey = user?.id && from && to ? `analytics:calendar:${user.id}:${from}:${to}` : null;

  return useQuery({
    queryKey: ["analytics", "calendar", from, to],
    ...persisted(storageKey, async () =>
      withPendingCalendar(await fetchWeekCalendar(from, to), user?.id, from, to),
    ),
    enabled,
    staleTime: past ? Infinity : 15 * 1000,
    refetchOnWindowFocus: !past,
    gcTime: 24 * 60 * 60 * 1000,
  });
}
