"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosClient from "@/utils/axios";
import { toast } from "@/lib/toast";
import Input from "@/components/Input";
import { useAdminUsers } from "@/hooks/useAdminTestSend";
import { BADGES, BadgeIcon } from "@/components/badges/Badges";

/** Badges an admin can give or take. The rest are earned automatically. */
const GRANTABLE = ["bug_hunter", "max"];
const AUTOMATIC = [
  ["maintainer", "anyone with the admin role"],
  ["max", "#1 on last week's leaderboard, every Monday 00:15 UTC"],
  ["geeked", "8+ hours of focus in one day"],
  ["day_one", "account created before 2026"],
];

function errorText(err, fallback) {
  const msg = err?.response?.data?.message || err?.message || fallback;
  return Array.isArray(msg) ? msg.join(", ") : String(msg);
}

export default function BadgesPanel() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [badge, setBadge] = useState("bug_hunter");
  const [note, setNote] = useState("");

  const { data: users = [] } = useAdminUsers(search, true);
  const key = ["admin", "badges", userId];
  const { data: current = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => (await axiosClient.get(`/admin/users/${userId}/badges`)).data,
    enabled: Boolean(userId),
  });

  const onDone = (data) => queryClient.setQueryData(key, data);
  const grant = useMutation({
    mutationFn: async () =>
      (await axiosClient.post(`/admin/users/${userId}/badges`, { badge, note: note.trim() || undefined })).data,
    onSuccess: (data) => {
      onDone(data);
      setNote("");
      toast.success(`${BADGES[badge].name} given`);
    },
    onError: (err) => toast.error(errorText(err, "Could not give badge")),
  });
  const revoke = useMutation({
    mutationFn: async (k) => (await axiosClient.delete(`/admin/users/${userId}/badges/${k}`)).data,
    onSuccess: (data, k) => {
      onDone(data);
      toast.success(`${BADGES[k].name} removed`);
    },
    onError: (err) => toast.error(errorText(err, "Could not remove badge")),
  });

  const selected = users.find((u) => u.id === userId);

  return (
    <section className="space-y-6 rounded-2xl border border-white/10 bg-white/5 p-6">
      <div>
        <h2 className="text-lg font-medium">Badges</h2>
        <p className="mt-1 text-sm text-gray-400">
          Give Bug Hunter when someone's report gets fixed. Everything else is automatic:
        </p>
        <ul className="mt-2 space-y-1 text-sm text-gray-400">
          {AUTOMATIC.map(([k, rule]) => (
            <li key={k} className="flex items-center gap-2">
              <BadgeIcon badgeKey={k} size={16} />
              <span className="text-gray-200">{BADGES[k].name}</span>
              <span>· {rule}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-sm text-gray-300">User</label>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email or name"
            className="bg-white/10 text-white"
          />
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white"
          >
            <option value="">Select a user…</option>
            {users.map((u) => (
              <option key={u.id} value={u.id} className="text-black">
                {u.name || u.username || u.email} {u.username ? `(@${u.username})` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="block text-sm text-gray-300">Current badges</label>
          {!userId ? (
            <p className="text-sm text-gray-500">Pick a user to see their badges.</p>
          ) : isLoading ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : current.length === 0 ? (
            <p className="text-sm text-gray-500">No badges yet.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {current.map((b) => (
                <li key={b.key} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                  <span className="flex items-center gap-2">
                    <BadgeIcon badgeKey={b.key} size={18} />
                    {BADGES[b.key]?.name ?? b.key}
                    {b.count > 1 ? <span className="text-gray-500">×{b.count}</span> : null}
                  </span>
                  {GRANTABLE.includes(b.key) ? (
                    <button
                      type="button"
                      onClick={() => revoke.mutate(b.key)}
                      disabled={revoke.isPending}
                      className="text-xs text-gray-400 hover:text-red-400 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  ) : (
                    <span className="text-xs text-gray-600">automatic</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <form
        className="flex flex-wrap items-end gap-3 border-t border-white/10 pt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (userId) grant.mutate();
        }}
      >
        <div className="space-y-2">
          <label className="block text-sm text-gray-300">Badge</label>
          <select
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            className="rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-white"
          >
            {GRANTABLE.map((k) => (
              <option key={k} value={k} className="text-black">
                {BADGES[k].name}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-[16rem] flex-1 space-y-2">
          <label className="block text-sm text-gray-300">Note (admins only)</label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 200))}
            placeholder="e.g. Timer drift on Safari"
            className="bg-white/10 text-white"
          />
        </div>
        <button
          type="submit"
          disabled={!userId || grant.isPending}
          className="h-10 rounded-lg bg-white px-4 text-sm font-medium text-black transition hover:bg-white/90 disabled:opacity-40"
        >
          Give {BADGES[badge].name}
          {selected ? ` to ${selected.name || selected.username}` : ""}
        </button>
      </form>
    </section>
  );
}
