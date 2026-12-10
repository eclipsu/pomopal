"use client";

import { useEffect, useId, useState } from "react";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import axiosClient from "@/utils/axios";
import { useUser } from "@/hooks/useUser";
import { BODY_FONT, SettingsHeading } from "@/components/settings/ToggleGrid";
import {
  runProfileUpload,
  uploadErrorText,
  useProfileUpload,
  warmImageChecks,
} from "@/lib/profileUploads";
import {
  STATUS_DURATIONS,
  STATUS_PRESETS,
  isStatusActive,
  revalidateOwnProfile,
  statusTimeLeft,
} from "@/lib/profileStatus";

const BIO_MAX = 190;
const STATUS_MAX = 64;

function errorText(err, fallback) {
  const msg = err?.response?.data?.message || err?.message || fallback;
  return Array.isArray(msg) ? msg.join(", ") : String(msg);
}

function SectionTitle({ children }) {
  return <SettingsHeading>{children}</SettingsHeading>;
}

function StatusEditor({ user, onSaved }) {
  const current = isStatusActive(user?.status) ? user.status : null;
  const [text, setText] = useState(current?.text || "");
  const [duration, setDuration] = useState("1h");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (current) setText(current.text);
    // Only resync when the saved status itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.text]);

  const save = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      await axiosClient.put("/user/status", {
        text: text.trim(),
        emoji: null,
        duration,
      });
      await onSaved();
    } catch (err) {
      setError(errorText(err, "Could not set status."));
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    setBusy(true);
    setError("");
    try {
      await axiosClient.delete("/user/status");
      setText("");
      await onSaved();
    } catch (err) {
      setError(errorText(err, "Could not clear status."));
    } finally {
      setBusy(false);
    }
  };

  const left = statusTimeLeft(current);

  return (
    <div>
      <SectionTitle>Status</SectionTitle>

      {current ? (
        <div className="mb-3 flex items-center justify-between gap-3 border-l-2 border-emerald-400 py-1 pl-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-900">
              {current.text}
            </p>
            <p className="text-xs text-gray-500">
              {left ? `Clears in ${left}` : "Stays until you clear it"}
            </p>
          </div>
          <button
            type="button"
            onClick={clear}
            disabled={busy}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-400 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
            aria-label="Clear status"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {STATUS_PRESETS.map((preset) => {
          const on = text === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => setText(preset)}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                on
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50"
              }`}
            >
              {preset}
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, STATUS_MAX))}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
          aria-label="Status text"
          placeholder="What are you up to?"
          className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-blue-400"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex rounded-lg border border-gray-200 p-0.5"
          role="radiogroup"
          aria-label="Clear status after"
        >
          {STATUS_DURATIONS.map((d) => (
            <button
              key={d.value}
              type="button"
              role="radio"
              aria-checked={duration === d.value}
              onClick={() => setDuration(d.value)}
              className={`rounded-md px-2.5 py-1 text-xs transition ${
                duration === d.value ? "bg-blue-500 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={save}
          disabled={busy || !text.trim()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Set status
        </button>
      </div>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

function BioEditor({ user, onSaved }) {
  const [bio, setBio] = useState(user?.bio || "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setBio(user?.bio || "");
  }, [user?.bio]);

  const dirty = (user?.bio || "") !== bio.trim();

  const save = async () => {
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await axiosClient.patch("/user/bio", { bio: bio.trim() || null });
      await onSaved();
      setSaved(true);
    } catch (err) {
      setError(errorText(err, "Could not save bio."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <SectionTitle>Bio</SectionTitle>
      <textarea
        value={bio}
        onChange={(e) => {
          setBio(e.target.value.slice(0, BIO_MAX));
          setSaved(false);
        }}
        rows={3}
        placeholder="CS student. Pomodoros, coffee, lo-fi."
        className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-blue-400"
      />
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="text-xs text-gray-400">
          {bio.length}/{BIO_MAX}
        </span>
        <div className="flex items-center gap-2">
          {saved && !dirty ? <span className="text-xs text-green-600">Saved</span> : null}
          <button
            type="button"
            onClick={save}
            disabled={busy || !dirty}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-500 px-3 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Save bio
          </button>
        </div>
      </div>
      {error ? <p className="mt-1 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

function BackgroundEditor({ user, onSaved }) {
  const inputId = useId();
  const pending = useProfileUpload("banner");
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const saving = Boolean(pending);
  const busy = saving || removing;
  // Optimistic: show the picked file while the server checks and compresses it.
  const bg = pending?.previewUrl || user?.background_url || null;

  const upload = async (file) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be 8 MB or smaller.");
      return;
    }
    setError("");
    const form = new FormData();
    form.append("image", file);
    try {
      await runProfileUpload("banner", URL.createObjectURL(file), async () => {
        await axiosClient.post("/user/background", form);
        await onSaved();
      });
    } catch (err) {
      setError(uploadErrorText(err, "Could not upload background."));
    }
  };

  const remove = async () => {
    setRemoving(true);
    setError("");
    try {
      await axiosClient.delete("/user/background");
      await onSaved();
    } catch (err) {
      setError(errorText(err, "Could not remove background."));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <SectionTitle>Profile background</SectionTitle>
      <div className="relative h-28 overflow-hidden rounded-lg bg-gray-800">
        {bg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bg} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-white/60">
            No background yet
          </span>
        )}
        {saving ? (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 text-xs text-white">
            <Loader2 className="h-3 w-3 animate-spin" />
            Saving…
          </span>
        ) : null}
        {removing ? (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-xs text-gray-400">JPG, PNG, WebP or GIF · 8 MB max · 480×120 min</span>
        <div className="flex gap-2">
          {bg && !saving ? (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-gray-200 px-2.5 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          ) : null}
          <label
            htmlFor={inputId}
            onClick={warmImageChecks}
            className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-gray-800 px-3 text-sm font-medium text-white transition hover:bg-gray-700 ${
              busy ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {bg ? "Change" : "Upload"}
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              upload(file);
            }}
          />
        </div>
      </div>
      {error ? <p className="mt-1 text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

/** Status, bio and background for the public /username page. */
export default function ProfileCustomization() {
  const { user, refetch } = useUser();
  if (!user) return null;

  const onSaved = async () => {
    await refetch();
    void revalidateOwnProfile(user.username);
  };

  return (
    <section className="mt-5" style={BODY_FONT}>
      <div className="mb-4 h-px w-full bg-gray-200" />
      <div className="space-y-6">
        <StatusEditor user={user} onSaved={onSaved} />
        <BioEditor user={user} onSaved={onSaved} />
        <BackgroundEditor user={user} onSaved={onSaved} />
      </div>
    </section>
  );
}
