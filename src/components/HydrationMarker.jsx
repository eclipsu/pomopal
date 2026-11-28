"use client";

import { useLayoutEffect } from "react";
import { markHydrated } from "@/lib/hydration";

export default function HydrationMarker() {
  useLayoutEffect(() => {
    markHydrated();
  }, []);
  return null;
}
