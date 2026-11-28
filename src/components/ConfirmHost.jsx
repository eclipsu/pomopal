"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertTriangle } from "lucide-react";

/**
 * Promise-based replacement for window.confirm():
 *   if (!(await confirmAction({ title: "Delete?", destructive: true }))) return;
 * Rendered once by <ConfirmHost /> in the root layout.
 */
let setPending = null;

export function confirmAction(opts) {
  const o = typeof opts === "string" ? { title: opts } : opts ?? {};
  if (!setPending) return Promise.resolve(window.confirm(o.title ?? "Are you sure?"));
  return new Promise((resolve) => setPending({ ...o, resolve }));
}

export default function ConfirmHost() {
  const [pending, setState] = useState(null);

  useEffect(() => {
    setPending = setState;
    return () => {
      setPending = null;
    };
  }, []);

  const close = (value) => {
    pending?.resolve(value);
    setState(null);
  };

  const destructive = pending?.destructive ?? false;

  return (
    <DialogPrimitive.Root open={Boolean(pending)} onOpenChange={(o) => !o && close(false)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-[91] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-gray-900 p-5 text-white shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <div className="flex gap-3">
            {destructive ? (
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-400">
                <AlertTriangle className="h-4 w-4" />
              </span>
            ) : null}
            <div className="min-w-0">
              <DialogPrimitive.Title className="text-base font-semibold">
                {pending?.title ?? "Are you sure?"}
              </DialogPrimitive.Title>
              {pending?.description ? (
                <DialogPrimitive.Description className="mt-1 text-sm text-white/60">
                  {pending.description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">Confirm this action</DialogPrimitive.Description>
              )}
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => close(false)}
              className="h-9 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              {pending?.cancelLabel ?? "Cancel"}
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => close(true)}
              className={`h-9 rounded-xl px-4 text-sm font-semibold transition-colors ${
                destructive
                  ? "bg-red-500 text-white hover:bg-red-400"
                  : "bg-white text-gray-900 hover:bg-white/90"
              }`}
            >
              {pending?.confirmLabel ?? (destructive ? "Delete" : "Confirm")}
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
