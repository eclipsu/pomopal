"use client";

import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";
import ToggleGrid from "@/components/settings/ToggleGrid";
import { useOptimisticToggles } from "@/hooks/useOptimisticToggles";
import { revalidateOwnProfile } from "@/lib/profileStatus";

const TOGGLES = [
  { key: "profile_public", title: "Public profile", hint: "Anyone can view /username" },
  { key: "show_status", title: "Custom status", hint: "Show your status (Studying, Locked in…)" },
  { key: "show_online_status", title: "Online status", hint: "Show when you're online" },
  { key: "show_current_activity", title: "Last active", hint: "Show when you were last here" },
  { key: "show_daily_stats", title: "Daily stats", hint: "Today's focus on your profile" },
  { key: "show_streak", title: "Streak", hint: "Your streak on your profile" },
  { key: "show_total_focus_time", title: "Total focus time", hint: "All-time focus on your profile" },
  { key: "show_on_leaderboard", title: "Leaderboard", hint: "Appear on the global board" },
];

const PROFILE_KEYS = new Set([
  "profile_public",
  "show_status",
  "show_daily_stats",
  "show_streak",
  "show_total_focus_time",
]);

export default function PrivacySettings() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [serverSettings, setServerSettings] = useState(null);

  useEffect(() => {
    axiosClient
      .get("/privacy")
      .then(({ data }) => setServerSettings(data))
      .catch(() => {});
  }, []);

  const save = useCallback(
    (key, value) => axiosClient.patch("/privacy", { [key]: value }),
    [],
  );

  const onSaved = useCallback(
    (key, value) => {
      queryClient.setQueryData(["privacy"], (old) => (old ? { ...old, [key]: value } : old));
      queryClient.invalidateQueries({ queryKey: ["privacy"] });
      if (key === "show_on_leaderboard") {
        queryClient.invalidateQueries({ queryKey: ["leaderboard", "global", "alltime"] });
      }
      // Profile visibility / stats affect the public /username page.
      if (PROFILE_KEYS.has(key)) void revalidateOwnProfile(user?.username);
    },
    [queryClient, user?.username],
  );

  const { values, toggle } = useOptimisticToggles(serverSettings, save, onSaved);

  if (!values) return null;

  return <ToggleGrid title="Privacy" items={TOGGLES} values={values} onToggle={toggle} />;
}
