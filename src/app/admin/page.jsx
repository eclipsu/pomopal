"use client";

import { confirmAction } from "@/components/ConfirmHost";

import { toast } from "@/lib/toast";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Award,
  ArrowLeft,
  Bell,
  FileImage,
  Flame,
  FlaskConical,
  ImageIcon,
  Megaphone,
  Music,
  PauseCircle,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Type,
} from "lucide-react";
import StatusPanel from "@/components/admin/StatusPanel";
import { useUser } from "@/hooks/useUser";
import { getApiBaseUrl } from "@/utils/apiBase";
import Button from "@/components/Button";
import TemplateForm from "@/components/admin/TemplateForm";
import TemplateImage from "@/components/admin/TemplateImage";
import TemplateTestModal from "@/components/admin/TemplateTestModal";
import TestSendPanel from "@/components/admin/TestSendPanel";
import ReviveStreakPanel from "@/components/admin/ReviveStreakPanel";
import StreakPausesPanel from "@/components/admin/StreakPausesPanel";
import BadgesPanel from "@/components/admin/BadgesPanel";
import AnnouncementPanel from "@/components/admin/AnnouncementPanel";
import ImageLibraryPanel from "@/components/admin/ImageLibraryPanel";
import BlogImagesPanel from "@/components/admin/BlogImagesPanel";
import SoundsPanel from "@/components/admin/SoundsPanel";
import FontsPanel from "@/components/admin/FontsPanel";
import {
  useAdminTemplates,
  useCreateTemplate,
  useDeleteTemplate,
  useUpdateTemplate,
} from "@/hooks/useAdminTemplates";
import { NOTIFICATION_TYPE_OPTIONS } from "@/constants/notificationTypes";

const NOTIFICATION_TYPES = [
  { value: "", label: "All categories" },
  ...NOTIFICATION_TYPE_OPTIONS,
];

const NAV = [
  {
    group: "Overview",
    items: [{ id: "status", label: "Status", Icon: Activity, title: "System status", subtitle: "Live health checks, uptime and incidents" }],
  },
  {
    group: "Engagement",
    items: [
      { id: "templates", label: "Templates", Icon: Bell, title: "Notification templates", subtitle: "Copy, images and test sends for every nudge" },
      { id: "announcement", label: "Announcement", Icon: Megaphone, title: "Announcement", subtitle: "Broadcast to every user" },
    ],
  },
  {
    group: "Streaks",
    items: [
      { id: "revive", label: "Revive streak", Icon: Flame, title: "Revive streak", subtitle: "Restore a user's broken streak" },
      { id: "pauses", label: "Streak pauses", Icon: PauseCircle, title: "Streak pauses", subtitle: "Freeze streaks during outages" },
    ],
  },
  {
    group: "Community",
    items: [
      { id: "badges", label: "Badges", Icon: Award, title: "Badges", subtitle: "Give Bug Hunter and see who has what" },
    ],
  },
  {
    group: "Content",
    items: [
      { id: "images", label: "Images", Icon: ImageIcon, title: "Image library", subtitle: "Images used by notification templates" },
      { id: "blog", label: "Blog images", Icon: FileImage, title: "Blog images", subtitle: "Assets for blog posts" },
      { id: "sounds", label: "Sounds", Icon: Music, title: "Sounds", subtitle: "Focus and ring sound library" },
      { id: "fonts", label: "Fonts", Icon: Type, title: "Fonts", subtitle: "Custom timer fonts" },
    ],
  },
];
const TABS = NAV.flatMap((g) => g.items);

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function AdminContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, loading, refetch, logout } = useUser();
  const [access, setAccess] = useState("checking");
  const [profile, setProfile] = useState(null);
  const tabParam = searchParams.get("tab");
  const tab = TABS.some((t) => t.id === tabParam) ? tabParam : "status";
  const current = TABS.find((t) => t.id === tab);
  const setTab = (id) => router.replace(`${pathname}?tab=${id}`, { scroll: false });
  const [typeFilter, setTypeFilter] = useState("");
  const [testTemplate, setTestTemplate] = useState(null);

  const isAdmin = profile?.role === "admin";
  const { data: templates = [], isLoading } = useAdminTemplates(isAdmin);
  const createTemplate = useCreateTemplate();
  const updateTemplate = useUpdateTemplate();
  const deleteTemplate = useDeleteTemplate();

  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);

  const filteredTemplates = useMemo(() => {
    if (!typeFilter) return templates;
    return templates.filter((t) => t.type === typeFilter);
  }, [templates, typeFilter]);

  useEffect(() => {
    if (loading) return;

    let cancelled = false;
    (async () => {
      if (!user) {
        router.replace(`/login?returnTo=${encodeURIComponent("/admin")}`);
        return;
      }

      const latest = user.role === "admin" ? user : await refetch();
      if (cancelled) return;

      if (!latest) {
        router.replace(`/login?returnTo=${encodeURIComponent("/admin")}`);
        return;
      }

      setProfile(latest);
      setAccess(latest.role === "admin" ? "allowed" : "denied");
    })();

    return () => {
      cancelled = true;
    };
  }, [user, loading, router, refetch]);

  const handleGoogleLogin = () => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const params = new URLSearchParams({ timezone, returnTo: "/admin" });
    window.location.href = `${getApiBaseUrl()}/auth/google/login?${params}`;
  };

  if (loading || access === "checking") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gray-950">
        <div className="flex items-center gap-3 text-sm text-white/50">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white/70" />
          Checking access…
        </div>
      </div>
    );
  }

  if (access === "denied") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gray-950 p-4">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center shadow-2xl">
          <span className="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-500/15 text-red-400">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <p className="mb-2 font-semibold text-white">Admin access required</p>
          <p className="text-gray-400 text-sm mb-6">
            Signed in as <span className="text-white">{profile?.email}</span>. This account does not
            have the admin role.
          </p>
          <div className="flex flex-col gap-3">
            <Button
              onClick={handleGoogleLogin}
              className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg"
            >
              Sign in with Google (admin account)
            </Button>
            <Button
              onClick={async () => {
                await logout();
                router.push(`/login?returnTo=${encodeURIComponent("/admin")}`);
              }}
              className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-lg"
            >
              Log out and try another account
            </Button>
            <Link href="/" className="text-sm text-gray-500 hover:text-gray-300">
              Back to app
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-gray-950 text-white">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-white/[0.06] bg-gray-950 lg:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/15 text-base">🍅</span>
          <div>
            <p className="text-sm font-semibold leading-4">Pomopal</p>
            <p className="text-[11px] text-white/40">Admin console</p>
          </div>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2" aria-label="Admin sections">
          {NAV.map((g) => (
            <div key={g.group}>
              <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-white/30">{g.group}</p>
              <ul className="space-y-0.5">
                {g.items.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setTab(t.id)}
                      aria-current={tab === t.id ? "page" : undefined}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                        tab === t.id
                          ? "bg-white/[0.08] font-medium text-white"
                          : "text-white/55 hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      <t.Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      {t.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/[0.06] p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold uppercase">
              {(profile?.name || profile?.email || "?").slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white/80">{profile?.name || "Admin"}</p>
              <p className="truncate text-[11px] text-white/40">{profile?.email}</p>
            </div>
          </div>
          <Link href="/" className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Back to app
          </Link>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-gray-950/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold">{current?.title}</h1>
              <p className="truncate text-xs text-white/45">{current?.subtitle}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link href="/" className="rounded-lg px-3 py-2 text-sm text-white/55 hover:bg-white/5 hover:text-white lg:hidden">
                Back to app
              </Link>
              {tab === "templates" && (
                <Button
                  onClick={() => {
                    setCreating(true);
                    setEditing(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-gray-900 hover:bg-white/90"
                >
                  <Plus className="h-4 w-4" />
                  New template
                </Button>
              )}
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-4 pb-3 sm:px-6 lg:hidden" aria-label="Admin sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors ${
                  tab === t.id ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/5 hover:text-white"
                }`}
              >
                <t.Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.label}
              </button>
            ))}
          </nav>
        </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
        {tab === "status" && <StatusPanel />}
        {tab === "revive" && <ReviveStreakPanel templates={templates} />}
        {tab === "pauses" && <StreakPausesPanel />}
        {tab === "badges" && <BadgesPanel />}
        {tab === "announcement" && <AnnouncementPanel templates={templates} />}
        {tab === "images" && <ImageLibraryPanel />}
        {tab === "blog" && <BlogImagesPanel />}
        {tab === "sounds" && <SoundsPanel />}
        {tab === "fonts" && <FontsPanel />}

        {tab === "templates" && (
          <>
            <TestSendPanel templates={templates} />

            {(creating || editing) && (
              <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <h2 className="text-lg font-medium mb-4">
                  {editing ? `Edit: ${editing.name}` : "Create template"}
                </h2>
                <TemplateForm
                  initial={editing}
                  saving={createTemplate.isPending || updateTemplate.isPending}
                  onCancel={() => {
                    setCreating(false);
                    setEditing(null);
                  }}
                  onSubmit={async (payload) => {
                    if (editing) {
                      await updateTemplate.mutateAsync({ id: editing.id, payload });
                    } else {
                      await createTemplate.mutateAsync(payload);
                    }
                    setCreating(false);
                    setEditing(null);
                  }}
                />
              </section>
            )}

            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-lg font-medium">Templates</h2>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-10 rounded-md border border-white/20 bg-white/10 text-white px-3 text-sm w-full sm:w-56"
                >
                  {NOTIFICATION_TYPES.map((t) => (
                    <option key={t.value || "all"} value={t.value} className="bg-gray-900">
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              {isLoading ? (
                <p className="text-gray-400">Loading templates...</p>
              ) : filteredTemplates.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-gray-400">
                  <p>No templates in this category.</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {filteredTemplates.map((template) => (
                    <article
                      key={template.id}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 flex flex-col md:flex-row gap-4"
                    >
                      <div className="shrink-0 flex items-start">
                        {template.image_url ? (
                          <TemplateImage
                            src={template.image_url}
                            alt={template.name}
                            maxHeightClass="max-h-24"
                          />
                        ) : (
                          <span className="text-xs text-gray-500 px-2 py-1">No image</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-semibold truncate">{template.name}</h3>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                            {template.type}
                          </span>
                          {!template.active && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">
                              inactive
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-300 font-medium">{template.title}</p>
                        <p className="text-sm text-gray-500 line-clamp-2 mt-1">{template.body.replace(/<[^>]+>/g, "")}</p>
                        <p className="text-xs text-gray-500 mt-2">
                          Created {formatDate(template.created_at)}
                          {template.created_by_email ? ` · by ${template.created_by_email}` : ""}
                        </p>
                      </div>
                      <div className="flex md:flex-col gap-2 shrink-0">
                        <Button
                          onClick={() => setTestTemplate(template)}
                          className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-200 rounded-lg text-sm"
                        >
                          <FlaskConical className="w-4 h-4" />
                          Test
                        </Button>
                        <Button
                          onClick={() => {
                            setEditing(template);
                            setCreating(false);
                          }}
                          className="inline-flex items-center gap-2 px-3 py-2 bg-white/10 hover:bg-white/15 rounded-lg text-sm"
                        >
                          <Pencil className="w-4 h-4" />
                          Edit
                        </Button>
                        <Button
                          onClick={async () => {
                            if (!(await confirmAction({ title: `Delete "${template.name}"?`, description: "This template will stop being sent.", destructive: true }))) return;
                            try {
                              await deleteTemplate.mutateAsync(template.id);
                              if (editing?.id === template.id) setEditing(null);
                            } catch (err) {
                              toast.error(err?.response?.data?.message || "Failed to delete");
                            }
                          }}
                          className="inline-flex items-center gap-2 px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-200 rounded-lg text-sm"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
      </div>

      {testTemplate && (
        <TemplateTestModal template={testTemplate} onClose={() => setTestTemplate(null)} />
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-gray-950" />
      }
    >
      <AdminContent />
    </Suspense>
  );
}
