"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import { onSessionSync, resetSessionSync, startSessionSync } from "@/lib/sessionSync";
import { toast } from "@/lib/toast";

/** Boots the background session outbox and surfaces sync failures once. */
export default function SessionSyncProvider() {
  const { user, loading } = useUser();
  const queryClient = useQueryClient();
  const prevUserId = useRef(undefined);

  useEffect(() => {
    if (loading) return;
    // Account switched or signed out: never replay one user's sessions as another.
    if (prevUserId.current !== undefined && prevUserId.current !== (user?.id ?? null)) {
      resetSessionSync();
    }
    prevUserId.current = user?.id ?? null;
    if (user?.id) startSessionSync();
  }, [user?.id, loading]);

  useEffect(
    () =>
      onSessionSync((e) => {
        if (e.type === "synced" && e.kind === "complete") {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
          queryClient.invalidateQueries({ queryKey: ["streak"] });
        }
        if (e.type === "failed") {
          toast.error("Couldn't save that session", {
            id: `sync-failed-${e.sessionId}`,
            description: e.message || "Your timer kept running, but the server rejected the update.",
          });
        }
      }),
    [queryClient],
  );

  return null;
}
