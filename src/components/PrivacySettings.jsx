"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";
import { BarChart3, Circle, Clock, Flame, Globe, Hourglass, Trophy } from "lucide-react";
import ToggleGrid from "@/components/settings/ToggleGrid";

const TOGGLES = [
  { key: "profile_public", title: "Public profile", hint: "Anyone can view /username", icon: Globe },
  { key: "show_online_status", title: "Online status", hint: "Show when you're online", icon: Circle },
  { key: "show_current_activity", title: "Last active", hint: "Show when you were last here", icon: Clock },
  { key: "show_daily_stats", title: "Daily stats", hint: "Today's focus on your profile", icon: BarChart3 },
  { key: "show_streak", title: "Streak", hint: "Your streak on your profile", icon: Flame },
  { key: "show_total_focus_time", title: "Total focus time", hint: "All-time focus on your profile", icon: Hourglass },
  { key: "show_on_leaderboard", title: "Leaderboard", hint: "Appear on the global board", icon: Trophy },
];

async function revalidateOwnProfile(username) {
  if (!username) return;
  try {
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ path: `/${username}` }),
    });
  } catch {
    // ISR bust is best-effort
  }
}

export default function PrivacySettings() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(null);

  useEffect(() => {
    axiosClient
      .get("/privacy")
      .then(({ data }) => setSettings(data))
      .catch(() => {});
  }, []);

  const toggle = async (key) => {
    const prev = settings;
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    setSaving(key);
    try {
      await axiosClient.patch("/privacy", { [key]: next[key] });
      queryClient.setQueryData(["privacy"], next);
      queryClient.invalidateQueries({ queryKey: ["privacy"] });
      if (key === "show_on_leaderboard") {
        queryClient.invalidateQueries({
          queryKey: ["leaderboard", "global", "alltime"],
        });
      }
      // Profile visibility / stats affect the public /username page.
      if (
        key === "profile_public" ||
        key === "show_daily_stats" ||
        key === "show_streak" ||
        key === "show_total_focus_time"
      ) {
        await revalidateOwnProfile(user?.username);
      }
    } catch {
      setSettings(prev);
    } finally {
      setSaving(null);
    }
  };

  if (!settings) return null;

  return (
    <ToggleGrid
      title="Privacy"
      items={TOGGLES}
      values={settings}
      onToggle={toggle}
      isDisabled={(key) => saving === key}
    />
  );
}
