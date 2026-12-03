import { Suspense } from "react";
import WrappedClient from "./WrappedClient";

export const metadata = {
  title: "Your Wrapped — Pomopal",
  description: "Your year of focus on Pomopal: hours, streaks, top subjects, focus buddy and more.",
  // Soft launch: reachable by URL only — not linked in the app, not in the sitemap, not indexed.
  robots: { index: false, follow: false },
};

export default function WrappedPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-black" />}>
      <WrappedClient />
    </Suspense>
  );
}
