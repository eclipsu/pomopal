import Link from "next/link";
import { User } from "lucide-react";
import { SpaceCard } from "@/components/space/SpaceCard";
import { FocusActivityGraph } from "@/components/space/FocusActivityGraph";
import ProfileStatusBubble from "@/components/profile/ProfileStatusBubble";
import Badges from "@/components/badges/Badges";
import {
  fetchPublicProfile,
  privateProfileMetadata,
  profileShareMetadata,
} from "@/lib/seo";

/** ISR — regenerate public profiles at most every 12 hours. */
export const revalidate = 43200;


function formatFocusMinutes(minutes) {
  if (minutes == null) return null;
  const m = Math.round(minutes);
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
  }
  return `${m}m`;
}

function formatJoined(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function Stat({ value, label }) {
  return (
    <div>
      <p className="text-4xl font-bold tabular-nums leading-none text-white">
        {value}
      </p>
      <p className="mt-2 text-xs text-white/45">{label}</p>
    </div>
  );
}

function ProfileMessage({ children }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-gray-900 px-6 text-center">
      <p className="text-white/70">{children}</p>
      <Link href="/spaces" className="text-sm text-white/50 hover:text-white">
        Browse spaces →
      </Link>
    </div>
  );
}

export async function generateMetadata({ params }) {
  const resolved = typeof params?.then === "function" ? await params : params;
  const username = resolved?.username;
  if (!username) return privateProfileMetadata();

  try {
    // Unauthenticated — never leak friends-only profiles into OG caches.
    const { ok, profile } = await fetchPublicProfile(username, {
      revalidate: 12 * 60 * 60,
    });
    if (!ok || !profile) return privateProfileMetadata();
    if (!profile.profile_public) return privateProfileMetadata();
    return profileShareMetadata(profile, `/${profile.username}`);
  } catch {
    return privateProfileMetadata();
  }
}

export default async function UserProfilePage({ params }) {
  const resolved = typeof params?.then === "function" ? await params : params;
  const username =
    typeof resolved?.username === "string" ? resolved.username : null;

  if (!username) return <ProfileMessage>Profile not found</ProfileMessage>;

  let profile = null;
  try {
    // Public fetch only — cookies() would force dynamic rendering every request.
    const result = await fetchPublicProfile(username, {
      revalidate: 12 * 60 * 60,
    });
    if (result.ok && result.profile) profile = result.profile;
  } catch {
    profile = null;
  }

  if (!profile) return <ProfileMessage>Profile not found</ProfileMessage>;
  if (!profile.profile_public) {
    return <ProfileMessage>This profile is friends only.</ProfileMessage>;
  }

  const streak = profile.streak;
  const joined = formatJoined(profile.created_at);
  const spaces = profile.spaces || [];
  const displayName = profile.name || profile.username;

  const stats = [];
  if (streak) {
    stats.push({ label: "day streak", value: streak.current_streak ?? 0 });
    stats.push({ label: "best streak", value: streak.longest_streak ?? 0 });
  }
  if (profile.all_time_focus_minutes != null) {
    stats.push({ label: "focused", value: formatFocusMinutes(profile.all_time_focus_minutes) });
  }

  const bg = profile.background_url;

  return (
    <div className="min-h-dvh bg-gray-900 text-white">
      {bg ? (
        // Full-bleed banner; the back link sits on top of it.
        <div className="relative h-48 w-full sm:h-64">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bg} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/40 to-transparent" />
        </div>
      ) : null}

      <div className="mx-auto w-full max-w-2xl px-4 pb-20">
        <nav className={bg ? "absolute top-0 py-6" : "py-6"}>
          <Link
            href="/"
            className={`text-sm transition hover:text-white ${bg ? "text-white/85" : "text-white/50"}`}
          >
            ← Pomopal
          </Link>
        </nav>

        <header className={`relative ${bg ? "-mt-12" : "mt-6"}`}>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="h-24 w-24 rounded-full object-cover ring-4 ring-gray-900"
            />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-gray-500 text-4xl font-bold text-white ring-4 ring-gray-900">
              {displayName?.[0]?.toUpperCase() || <User size={32} />}
            </span>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-white">
              {displayName}
            </h1>
            <Badges badges={profile.badges} />
          </div>
          <p className="mt-1 text-sm text-white/45">
            @{profile.username}
            {joined ? <> · joined {joined}</> : null}
          </p>

          {profile.status ? (
            <ProfileStatusBubble status={profile.status} className="mt-4" />
          ) : null}

          {profile.bio ? (
            <p className="mt-3 whitespace-pre-line break-words leading-relaxed text-white/70">
              {profile.bio}
            </p>
          ) : null}
        </header>

        {stats.length > 0 ? (
          <div className="mt-10 flex flex-wrap gap-x-12 gap-y-6">
            {stats.map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </div>
        ) : null}

        {profile.focus_activity ? (
          <section className="mt-10 border-t border-white/10 pt-8">
            <FocusActivityGraph activity={profile.focus_activity} bare />
          </section>
        ) : null}

        <section className="mt-10 border-t border-white/10 pt-8">
          <h2 className="mb-4 text-sm font-semibold text-white">
            Spaces <span className="font-normal text-white/40">{spaces.length}</span>
          </h2>
          {spaces.length === 0 ? (
            <p className="text-sm text-white/40">No public spaces yet.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {spaces.map((space) => (
                <SpaceCard key={space.id} space={space} showCreator={false} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
