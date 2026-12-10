"use client";

import { useNotificationPreferences } from "@/hooks/useNotifications";
import { useOptimisticToggles } from "@/hooks/useOptimisticToggles";
import ToggleGrid from "@/components/settings/ToggleGrid";

const TOGGLES = [
  { key: "streak_updates", title: "Streak & sessions", hint: "Updates on your streak and sessions" },
  { key: "streak_nudges", title: "Streak reminders", hint: "Daily nudges to keep your streak" },
  { key: "pause_nudges", title: "Pause nudges", hint: "When you pause and don't come back", badge: "App only" },
  { key: "inactive_reminders", title: "Comeback reminders", hint: "When you've been away a while" },
  { key: "goal_updates", title: "Goals & milestones", hint: "When you hit focus goals" },
  { key: "league_updates", title: "Leaderboard", hint: "Your weekly rank and changes" },
  { key: "product_announcements", title: "Announcements", hint: "New features and product news" },
];

export default function NotificationSettings() {
  const { preferences, isLoading, savePreference } = useNotificationPreferences();
  const { values, toggle } = useOptimisticToggles(preferences, savePreference);

  if (isLoading || !values) return null;

  return (
    <ToggleGrid
      title="Notifications"
      description="Sent in the app and by email, unless marked app only."
      items={TOGGLES.filter(({ key }) => key in values)}
      values={values}
      onToggle={toggle}
    />
  );
}
