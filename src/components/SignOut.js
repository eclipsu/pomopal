"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/hooks/useUser";
import axiosClient from "../utils/axios";
import AvatarSettings from "./AvatarSettings";
import ProfileCustomization from "./profile/ProfileCustomization";

function SignOut({ setOpenSettings, openSettings }) {
  const { user, logout } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  // True while a photo is being picked, cropped or uploaded. People used to
  // hit the big Sign out button thinking it saved their new photo.
  const [photoBusy, setPhotoBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!openSettings) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpenSettings(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSettings, setOpenSettings]);

  const handleSignout = async () => {
    try {
      setIsLoading(true);
      axiosClient.post(`/auth/logout`);
      await logout();
      router.push("/login");
    } catch (error) {
      console.error("Error signing out:", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!openSettings || !mounted) return null;

  const profileHref = user?.username ? `/${user.username}` : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30"
      onClick={() => setOpenSettings(false)}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Account"
        className="max-h-[90vh] w-11/12 max-w-xl overflow-y-auto rounded-md bg-white p-5 sm:w-86"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between text-gray-400">
          {user?.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="h-10 w-10 rounded-full object-cover"
              src={user.avatar}
              alt={user.name || "User"}
            />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-600">
              {user?.name ? user.name[0].toUpperCase() : "U"}
            </span>
          )}
          <h1 className="font-bold uppercase tracking-wider text-gray-800">
            {user?.name || "User"}
          </h1>
          <FiX
            className="cursor-pointer text-2xl"
            onClick={() => setOpenSettings(false)}
          />
        </div>

        <div className="my-5 h-1 w-full bg-gray-400" />

        <div className="-mt-5">
          <AvatarSettings divider={false} onActiveChange={setPhotoBusy} />
        </div>

        <ProfileCustomization />

        <div className="mb-4 mt-5 h-px w-full bg-gray-200" />

        {profileHref ? (
          <Link
            href={profileHref}
            onClick={() => setOpenSettings(false)}
            className="flex w-full items-center justify-between py-2 text-sm text-gray-800 hover:text-blue-600"
          >
            <span>
              View profile
              {user?.username ? (
                <span className="ml-1 text-gray-400">@{user.username}</span>
              ) : null}
            </span>
            <span aria-hidden className="text-gray-400">→</span>
          </Link>
        ) : null}

        {photoBusy ? null : (
          <button
            type="button"
            disabled={isLoading}
            onClick={handleSignout}
            className="mt-1 flex w-full items-center py-2 text-sm text-gray-500 transition hover:text-red-600 disabled:opacity-60"
          >
            {isLoading ? "Signing out…" : "Sign out"}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

export default React.memo(SignOut);
