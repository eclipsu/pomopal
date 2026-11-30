"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";
import { persisted } from "@/lib/persistedQuery";

function toItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

function mapItems(data, fn) {
  if (Array.isArray(data)) return data.map(fn);
  if (Array.isArray(data?.items)) return { ...data, items: data.items.map(fn) };
  return data;
}

export function useNotifications(options = {}) {
  const { user } = useUser();
  const enabled = (options.enabled ?? true) && !!user;
  const queryClient = useQueryClient();

  const unreadQuery = useQuery({
    queryKey: ["notifications", "unread-count"],
    ...persisted(user?.id ? `notif-unread:${user.id}` : null, async () => {
      const { data } = await axiosClient.get("/notifications/unread-count");
      return data.count ?? 0;
    }),
    enabled,
    refetchInterval: 60_000,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const listQuery = useQuery({
    queryKey: ["notifications", "list"],
    queryFn: async () => {
      const { data } = await axiosClient.get("/notifications");
      return data;
    },
    enabled,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  // Optimistic: flip read state in the cache immediately, reconcile quietly after.
  const optimistic = (apply) => async (arg) => {
    await queryClient.cancelQueries({ queryKey: ["notifications"] });
    const prevList = queryClient.getQueryData(["notifications", "list"]);
    const prevCount = queryClient.getQueryData(["notifications", "unread-count"]);
    const now = new Date().toISOString();
    let flipped = 0;
    queryClient.setQueryData(["notifications", "list"], (old) =>
      mapItems(old, (n) => {
        if (n.read_at || !apply(n, arg)) return n;
        flipped += 1;
        return { ...n, read_at: now };
      }),
    );
    if (typeof prevCount === "number") {
      queryClient.setQueryData(["notifications", "unread-count"], Math.max(0, prevCount - flipped));
    }
    return { prevList, prevCount };
  };
  const rollback = (_err, _arg, ctx) => {
    if (!ctx) return;
    queryClient.setQueryData(["notifications", "list"], ctx.prevList);
    queryClient.setQueryData(["notifications", "unread-count"], ctx.prevCount);
  };
  const settle = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });

  const markRead = useMutation({
    mutationFn: (id) => axiosClient.patch(`/notifications/${id}/read`),
    onMutate: optimistic((n, id) => n.id === id),
    onError: rollback,
    onSettled: settle,
  });

  const markAllRead = useMutation({
    mutationFn: () => axiosClient.patch("/notifications/read-all"),
    onMutate: optimistic(() => true),
    onError: rollback,
    onSettled: settle,
  });

  return {
    unreadCount: unreadQuery.data ?? 0,
    notifications: toItems(listQuery.data),
    isLoading: listQuery.isLoading,
    isFetching: listQuery.isFetching,
    markRead: markRead.mutate,
    markAllRead: markAllRead.mutate,
    refetch: listQuery.refetch,
  };
}

export function useNotificationPreferences() {
  const { user } = useUser();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications", "preferences"],
    queryFn: async () => {
      const { data } = await axiosClient.get("/notifications/preferences");
      return data;
    },
    enabled: !!user,
  });

  const update = useMutation({
    mutationFn: (patch) => axiosClient.patch("/notifications/preferences", patch),
    onSuccess: (res) => {
      queryClient.setQueryData(["notifications", "preferences"], res.data);
    },
  });

  return {
    preferences: query.data,
    isLoading: query.isLoading,
    updatePreference: (key, value) => update.mutate({ [key]: value }),
    saving: update.isPending,
    /** Resolves once the server accepts it; keeps the cache in step. */
    savePreference: async (key, value) => {
      await axiosClient.patch("/notifications/preferences", { [key]: value });
      queryClient.setQueryData(["notifications", "preferences"], (old) =>
        old ? { ...old, [key]: value } : old,
      );
    },
  };
}
