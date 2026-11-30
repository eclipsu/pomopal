"use client";

import { BellRing, Flame, Megaphone, PauseCircle, RotateCcw, Target, Trophy } from "lucide-react";
import { useNotificationPreferences } from "@/hooks/useNotifications";
import { useOptimisticToggles } from "@/hooks/useOptimisticToggles";
import ToggleGrid from "@/components/settings/ToggleGrid";

const APP_EMAIL = "App + email";

const TOGGLES = [
  { key: "streak_updates", title: "Streak & sessions", hint: "Updates on your streak and sessions", badge: APP_EMAIL, icon: BellRing },
  { key: "streak_nudges", title: "Streak reminders", hint: "Daily nudges to keep your streak", badge: APP_EMAIL, icon: Flame },
  { key: "pause_nudges", title: "Pause nudges", hint: "When you pause and don't come back", badge: "App only", icon: PauseCircle },
  { key: "inactive_reminders", title: "Comeback reminders", hint: "When you've been away a while", badge: APP_EMAIL, icon: RotateCcw },
  { key: "goal_updates", title: "Goals & milestones", hint: "When you hit focus goals", badge: APP_EMAIL, icon: Target },
  { key: "league_updates", title: "Leaderboard", hint: "Your weekly rank and changes", badge: APP_EMAIL, icon: Trophy },
  { key: "product_announcements", title: "Announcements", hint: "New features and product news", badge: APP_EMAIL, icon: Megaphone },
];

export default function NotificationSettings() {
  const { preferences, isLoading, savePreference } = useNotificationPreferences();
  const { values, toggle } = useOptimisticToggles(preferences, savePreference);

  if (isLoading || !values) return null;

  return (
    <ToggleGrid
      title="Notifications"
      items={TOGGLES.filter(({ key }) => key in values)}
      values={values}
      onToggle={toggle}
    />
  );
}
