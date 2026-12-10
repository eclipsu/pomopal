"use client";

import { useEffect, useSyncExternalStore } from "react";
import axiosClient from "@/utils/axios";
import { toast } from "@/lib/toast";

/**
 * Profile photo / banner uploads that outlive the account dialog.
 *
 * The server takes ~1 s per upload (checks, compression, NSFW model). The
 * UI shows the picked image right away, and if the dialog is closed before
 * the server answers, the result arrives as a toast instead of vanishing.
 */

const LABELS = { avatar: "Profile photo", banner: "Banner" };

let state = { avatar: null, banner: null }; // { previewUrl } while in flight
const listeners = new Set();
const watchers = { avatar: 0, banner: 0 };

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function uploadErrorText(err, fallback) {
  const msg = err?.response?.data?.message || err?.message || fallback;
  return Array.isArray(msg) ? msg.join(", ") : String(msg);
}

/**
 * Run `task` (the POST plus any refetch) for `kind`, showing `previewUrl`
 * meanwhile. Rejects like `task` does, so an open dialog can show the error
 * inline; with no dialog open we toast instead.
 */
export async function runProfileUpload(kind, previewUrl, task) {
  state = { ...state, [kind]: { previewUrl } };
  emit();
  try {
    const result = await task();
    if (!watchers[kind]) toast.success(`${LABELS[kind]} saved.`);
    return result;
  } catch (err) {
    if (!watchers[kind]) {
      toast.error(uploadErrorText(err, `Could not save ${LABELS[kind].toLowerCase()}.`));
    }
    throw err;
  } finally {
    state = { ...state, [kind]: null };
    emit();
    // Let the <img> swap to the server URL before freeing the blob.
    if (previewUrl) setTimeout(() => URL.revokeObjectURL(previewUrl), 5000);
  }
}

/** In-flight upload for `kind` ({ previewUrl } or null). Marks the UI as watching. */
export function useProfileUpload(kind) {
  useEffect(() => {
    watchers[kind] += 1;
    return () => {
      watchers[kind] -= 1;
    };
  }, [kind]);
  return useSyncExternalStore(
    subscribe,
    () => state[kind],
    () => null,
  );
}

let lastWarm = 0;

/**
 * Tell the server an upload is probably coming so it loads the NSFW model
 * while the user picks and crops. Fire-and-forget, at most every 4 minutes.
 */
export function warmImageChecks() {
  const now = Date.now();
  if (now - lastWarm < 4 * 60 * 1000) return;
  lastWarm = now;
  axiosClient.post("/user/images/warm").catch(() => {
    lastWarm = 0;
  });
}
