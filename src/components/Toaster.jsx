"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from "lucide-react";
import { dismissToast, subscribeToasts } from "@/lib/toast";

const VARIANT = {
  success: { Icon: CheckCircle2, accent: "text-emerald-400", bar: "bg-emerald-400" },
  error: { Icon: XCircle, accent: "text-red-400", bar: "bg-red-400" },
  warning: { Icon: AlertTriangle, accent: "text-amber-400", bar: "bg-amber-400" },
  info: { Icon: Info, accent: "text-sky-400", bar: "bg-sky-400" },
  loading: { Icon: Loader2, accent: "text-white/70 animate-spin", bar: "bg-white/40" },
  default: { Icon: null, accent: "text-white/70", bar: "bg-white/40" },
};

function ToastCard({ item }) {
  const [hovered, setHovered] = useState(false);
  const remainingRef = useRef(item.duration);
  const startedRef = useRef(Date.now());

  // Reset the clock when the toast is updated in place (e.g. loading → success).
  useEffect(() => {
    remainingRef.current = item.duration;
    startedRef.current = Date.now();
  }, [item.duration, item.variant, item.updatedAt]);

  useEffect(() => {
    if (!Number.isFinite(item.duration)) return;
    if (hovered) {
      remainingRef.current -= Date.now() - startedRef.current;
      return;
    }
    startedRef.current = Date.now();
    const t = setTimeout(() => dismissToast(item.id), Math.max(0, remainingRef.current));
    return () => clearTimeout(t);
  }, [hovered, item.id, item.duration, item.variant, item.updatedAt]);

  const v = VARIANT[item.variant] ?? VARIANT.default;
  const Icon = v.Icon;

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: -12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.6}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 80) dismissToast(item.id);
      }}
      role={item.variant === "error" ? "alert" : "status"}
      className="pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border border-white/10 bg-gray-950/85 px-4 py-3 text-sm text-white shadow-2xl shadow-black/40 backdrop-blur-xl"
    >
      {item.icon ? (
        <span className="mt-px text-base leading-5" aria-hidden>{item.icon}</span>
      ) : Icon ? (
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${v.accent}`} strokeWidth={2.25} aria-hidden />
      ) : null}
      <div className="min-w-0 flex-1">
        {item.title ? <p className="font-medium leading-5 text-white">{item.title}</p> : null}
        {item.description ? <p className="mt-0.5 text-[13px] leading-5 text-white/60">{item.description}</p> : null}
        {item.action ? (
          <button
            type="button"
            onClick={() => {
              item.action.onClick?.();
              dismissToast(item.id);
            }}
            className="mt-2 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-white/20"
          >
            {item.action.label}
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => dismissToast(item.id)}
        aria-label="Dismiss"
        className="-mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white/40 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.li>
  );
}

export default function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => subscribeToasts(setItems), []);

  return (
    <ol
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[100] mx-auto flex w-full max-w-sm flex-col gap-2 px-4 sm:left-auto sm:right-4 sm:mx-0 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <ToastCard key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </ol>
  );
}
