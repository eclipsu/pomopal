"use client";

import { useEffect, useState } from "react";
import ProfilePictureUploader from "./ProfilePictureUploader";
import { useUser } from "@/hooks/useUser";
import axiosClient from "@/utils/axios";
import { SettingsHeading } from "@/components/settings/ToggleGrid";
import { revalidateOwnProfile } from "@/lib/profileStatus";
import {
  runProfileUpload,
  uploadErrorText,
  useProfileUpload,
  warmImageChecks,
} from "@/lib/profileUploads";

/**
 * Change avatar for any logged-in user (email or Google).
 * Uploads cropped image → Nest (checks, compresses, NSFW) → S3 WebP.
 *
 * `onActiveChange(true)` while the user is choosing, cropping or uploading a
 * photo, so the account dialog can hide buttons that look like "save".
 */
export default function AvatarSettings({ compact = false, divider = true, onActiveChange }) {
  const { user, refetch } = useUser();
  const pending = useProfileUpload("avatar");
  const saving = Boolean(pending);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const active = editing || saving || Boolean(message);
  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const handleFile = async (file, crop) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError("Photo must be 8 MB or smaller.");
      return;
    }
    setError("");
    setMessage("");
    const form = new FormData();
    form.append("image", file);
    if (crop) {
      form.append("crop_x", String(crop.x));
      form.append("crop_y", String(crop.y));
      form.append("crop_w", String(crop.w));
      form.append("crop_h", String(crop.h));
    }
    try {
      await runProfileUpload("avatar", URL.createObjectURL(file), async () => {
        await axiosClient.post("/user/avatar", form);
        void revalidateOwnProfile(user?.username);
        await refetch();
      });
      setMessage("Photo saved.");
    } catch (err) {
      setError(uploadErrorText(err, "Could not upload photo."));
    }
  };

  return (
    <div className={compact ? "mt-4" : "mt-5"}>
      {!compact ? (
        <>
          {divider ? <div className="mb-4 h-px w-full bg-gray-200" /> : null}
          <SettingsHeading>Profile photo</SettingsHeading>
        </>
      ) : null}
      <ProfilePictureUploader
        value={pending?.previewUrl || user?.avatar || user?.avatar_url || null}
        onChange={handleFile}
        onEditingChange={setEditing}
        onPick={warmImageChecks}
        disabled={saving}
        label={saving ? "Saving…" : "Change photo · GIFs work"}
      />
      {message ? (
        <p className="mt-2 text-center text-sm text-green-600">{message}</p>
      ) : null}
      {error ? (
        <p className="mt-2 text-center text-sm text-red-600">
          {Array.isArray(error) ? error.join(", ") : String(error)}
        </p>
      ) : null}
    </div>
  );
}
