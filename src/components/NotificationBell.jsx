"use client";

import { memo, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, BellOff, CheckCheck } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { formatLastActive } from "@/utils/formatLastActive";
import { NOTIFICATION_TYPE_META } from "@/constants/notificationTypes";

const stripHtml = (s) => (typeof s === "string" ? s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim() : "");

function groupLabel(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Earlier";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return "Earlier";
}

const NotificationRow = memo(function NotificationRow({ item, onRead }) {
  const unread = !item.read_at;
  const emoji = NOTIFICATION_TYPE_META[item.type]?.emoji ?? "🔔";
  return (
    <li>
      <button
        type="button"
        onClick={() => unread && onRead(item.id)}
        className="group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.06]"
      >
        <span
          className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${
            unread ? "bg-white/10" : "bg-white/[0.04] opacity-70"
          }`}
          aria-hidden
        >
          {emoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <p
              className={`min-w-0 flex-1 truncate text-[13px] leading-5 transition-colors duration-300 ${
                unread ? "font-semibold text-white" : "font-medium text-white/60"
              }`}
            >
              {item.title}
            </p>
            <span className="shrink-0 text-[11px] tabular-nums text-white/35">
              {formatLastActive(item.created_at) ?? "recently"}
            </span>
          </div>
          <p className="mt-0.5 line-clamp-2 text-xs leading-[18px] text-white/45">{stripHtml(item.body)}</p>
        </div>
        <span
          className={`mt-2 h-2 w-2 shrink-0 rounded-full bg-red-500 transition-opacity duration-300 ${
            unread ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden
        />
      </button>
    </li>
  );
});

function SkeletonRows() {
  return (
    <ul className="space-y-1 p-2" aria-hidden>
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex items-start gap-3 px-3 py-2.5">
          <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-white/[0.06]" />
          <div className="flex-1 space-y-2 pt-1">
            <span className="block h-3 w-2/3 animate-pulse rounded bg-white/[0.06]" />
            <span className="block h-2.5 w-full animate-pulse rounded bg-white/[0.04]" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const { unreadCount, notifications, markRead, markAllRead, refetch, isLoading } = useNotifications();

  useEffect(() => {
    if (!open) return;
    // Cached list renders instantly; this just freshens it in the background.
    refetch();
    const onPointer = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, refetch]);

  const groups = [];
  for (const n of notifications) {
    const label = groupLabel(n.created_at);
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push(n);
    else groups.push({ label, items: [n] });
  }

  const badge = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors md:h-9 md:w-9 ${
          open ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
        }`}
      >
        <Bell className="h-5 w-5" strokeWidth={1.75} />
        <AnimatePresence initial={false}>
          {unreadCount > 0 && (
            <motion.span
              key="badge"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-gray-900"
            >
              {badge}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            style={{ transformOrigin: "top right" }}
            className="fixed inset-x-3 top-16 z-50 flex max-h-[min(70vh,32rem)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-gray-950/95 shadow-2xl shadow-black/50 backdrop-blur-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[22rem]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-3">
              <p className="text-sm font-semibold text-white">
                Notifications
                {unreadCount > 0 ? <span className="ml-2 text-xs font-medium text-white/40">{unreadCount} new</span> : null}
              </p>
              <button
                type="button"
                onClick={() => markAllRead()}
                disabled={unreadCount === 0}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-white/60 transition-colors hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-0"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {isLoading && notifications.length === 0 ? (
                <SkeletonRows />
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] text-white/40">
                    <BellOff className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-medium text-white/70">You&apos;re all caught up</p>
                  <p className="text-xs text-white/40">Streak updates and nudges will show up here.</p>
                </div>
              ) : (
                groups.map((g) => (
                  <section key={g.label} className="px-1.5 pb-1.5 pt-2">
                    <p className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-white/30">{g.label}</p>
                    <ul>
                      {g.items.map((item) => (
                        <NotificationRow key={item.id} item={item} onRead={markRead} />
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
