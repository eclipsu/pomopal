"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import pomoCry from "@/app/assets/pomo-cry.png";
import pomoYay from "@/app/assets/pomo-yay.png";
import { useUser } from "@/hooks/useUser";
import { useWrapped, useWrappedYears } from "@/hooks/useWrapped";
import WrappedStory from "@/components/wrapped/WrappedStory";
import demoWrapped from "@/components/wrapped/demoWrapped.json";

function Shell({ image, title, children }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#1b1035] px-6 text-center text-white">
      <Image src={image} alt="" width={120} height={120} />
      <h1 className="mt-6 text-3xl font-bold" style={{ fontFamily: "var(--font-space-grotesk), system-ui" }}>
        {title}
      </h1>
      <div className="mt-3 max-w-sm text-white/75">{children}</div>
    </main>
  );
}

const linkCls = "inline-block rounded-full bg-[#c6f432] px-5 py-2.5 font-semibold text-black transition hover:brightness-110";
const ghostCls = "inline-block rounded-full border border-white/30 px-5 py-2.5 font-semibold transition hover:bg-white/10";

export default function WrappedClient() {
  const params = useSearchParams();
  const demo = params.get("demo") === "1";
  const yearParam = Number(params.get("year")) || null;
  const { user, loading: userLoading } = useUser();

  const years = useWrappedYears();
  const year = yearParam ?? years.data?.[0]?.year ?? null;
  const wrapped = useWrapped(year, { enabled: !demo });

  if (demo) return <WrappedStory data={demoWrapped} closeHref="/wrapped" />;

  if (userLoading || (user && (years.isLoading || (year && wrapped.isLoading)))) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-black">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-[#c6f432]" />
      </div>
    );
  }

  if (!user) {
    return (
      <Shell image={pomoYay} title="Your year in focus">
        <p>Sign in to see your Pomopal Wrapped — hours, streaks, top subjects and your focus personality.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/login?returnTo=/wrapped" className={linkCls}>Sign in</Link>
          <Link href="/wrapped?demo=1" className={ghostCls}>See a demo</Link>
        </div>
      </Shell>
    );
  }

  if (wrapped.data) return <WrappedStory data={wrapped.data} />;

  const notFound = !year || wrapped.error?.response?.status === 404;
  return (
    <Shell image={pomoCry} title={notFound ? "Not wrapped yet" : "Something went wrong"}>
      <p>
        {notFound
          ? "We crunch everyone's numbers once a year. Keep those timers running — your Wrapped will show up here."
          : "We couldn't load your Wrapped. Try again in a moment."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className={linkCls}>Back to timer</Link>
        <Link href="/wrapped?demo=1" className={ghostCls}>See a demo</Link>
      </div>
    </Shell>
  );
}
