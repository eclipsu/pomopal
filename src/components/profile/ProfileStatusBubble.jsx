"use client";

import { useEffect, useState } from "react";
import { isStatusActive } from "@/lib/profileStatus";

/**
 * Status pill on the public profile. The page is ISR-cached for hours, so the
 * client hides the status itself once it expires.
 */
export default function ProfileStatusBubble({ status, className = "" }) {
  const [active, setActive] = useState(() => Boolean(status?.text));

  useEffect(() => {
    if (!status?.text) return;
    if (!isStatusActive(status)) {
      setActive(false);
      return;
    }
    if (!status.expires_at) return;
    const ms = new Date(status.expires_at).getTime() - Date.now();
    // setTimeout caps at ~24.8 days; statuses last at most 24h.
    const t = setTimeout(() => setActive(false), Math.min(ms, 2 ** 31 - 1));
    return () => clearTimeout(t);
  }, [status]);

  if (!active || !status?.text) return null;

  return (
    <p className={`flex items-center gap-1.5 text-[15px] text-white/85 ${className}`}>
      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden />
      <span className="truncate">{status.text}</span>
    </p>
  );
}
