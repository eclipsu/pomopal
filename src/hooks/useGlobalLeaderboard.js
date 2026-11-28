"use client";

import { useQuery } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";
import { persisted } from "@/lib/persistedQuery";
import { withPendingBoard } from "@/lib/optimisticFocus";

/** @typedef {'week' | 'alltime'} GlobalLeaderboardPeriod */

async function fetchGlobalLeaderboard(period) {
  const path =
    period === "week"
      ? "/leaderboard/global/week"
      : "/leaderboard/global/alltime";
  const res = await axiosClient.get(path);
  return Array.isArray(res.data) ? res.data : [];
}

/**
 * Shows the last saved board instantly (per viewer, since the response
 * appends "you"), then revalidates in the background.
 *
 * @param {GlobalLeaderboardPeriod} period
 * @param {{ enabled?: boolean }} [options]
 */
export function useGlobalLeaderboard(period = "week", options = {}) {
  const { user } = useUser();
  const enabled = options.enabled ?? true;
  const viewer = user?.id ?? "guest";

  return useQuery({
    queryKey: ["leaderboard", "global", period, viewer],
    ...persisted(`leaderboard:${period}:${viewer}`, async () =>
      withPendingBoard(await fetchGlobalLeaderboard(period), user?.id),
    ),
    enabled,
    staleTime: 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
  });
}
