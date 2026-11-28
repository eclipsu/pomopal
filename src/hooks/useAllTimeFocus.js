"use client";

import { useQuery } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";
import { persisted } from "@/lib/persistedQuery";
import { withPendingAllTime } from "@/lib/optimisticFocus";

async function fetchAllTimeFocus() {
  const res = await axiosClient.get("/analytics/all-time");
  return res.data?.total_focus_minutes ?? 0;
}

export function useAllTimeFocus(options = {}) {
  const { user } = useUser();
  const enabled = options.enabled ?? true;

  return useQuery({
    queryKey: ["analytics", "all-time"],
    ...persisted(user?.id ? `analytics:all-time:${user.id}` : null, async () =>
      withPendingAllTime(await fetchAllTimeFocus(), user?.id),
    ),
    enabled,
    staleTime: 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
}
