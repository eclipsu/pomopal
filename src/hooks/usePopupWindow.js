"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * An always-on-top mini window (Document Picture-in-Picture, Chrome/Edge 116+).
 * The window belongs to this tab: we render into it with a React portal, so it
 * shares the tab's live state and handlers — no syncing needed. It closes on
 * its own when the tab closes.
 */
export function supportsPopupWindow() {
  return typeof window !== "undefined" && "documentPictureInPicture" in window;
}

function cloneStyleNode(node, targetDoc) {
  if (node.nodeName === "STYLE") {
    const el = targetDoc.createElement("style");
    el.textContent = node.textContent;
    if (node.id) el.id = node.id;
    return el;
  }
  if (node.nodeName === "LINK" && node.rel === "stylesheet") {
    const el = targetDoc.createElement("link");
    el.rel = "stylesheet";
    el.href = node.href;
    return el;
  }
  return null;
}

/** Copy the tab's stylesheets (Tailwind, fonts) and keep copying new ones. */
function mirrorStyles(sourceDoc, targetDoc) {
  for (const node of sourceDoc.querySelectorAll("style, link[rel='stylesheet']")) {
    const el = cloneStyleNode(node, targetDoc);
    if (el) targetDoc.head.appendChild(el);
  }
  // Styles added via CSSOM (no text in the <style> node) — copy their rules.
  for (const sheet of sourceDoc.styleSheets) {
    const owner = sheet.ownerNode;
    if (owner?.nodeName === "STYLE" && !owner.textContent) {
      try {
        const el = targetDoc.createElement("style");
        el.textContent = [...sheet.cssRules].map((r) => r.cssText).join("\n");
        targetDoc.head.appendChild(el);
      } catch {}
    }
  }

  // Fonts/space styles injected later (e.g. switching spaces) follow along.
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        const el = cloneStyleNode(node, targetDoc);
        if (!el) continue;
        if (el.id) targetDoc.getElementById(el.id)?.remove();
        targetDoc.head.appendChild(el);
      }
    }
  });
  observer.observe(sourceDoc.head, { childList: true });
  return () => observer.disconnect();
}

export function usePopupWindow({ width = 340, height = 240 } = {}) {
  const [popup, setPopup] = useState(null);
  const [supported, setSupported] = useState(false);

  useEffect(() => setSupported(supportsPopupWindow()), []);

  const open = useCallback(async () => {
    if (!supportsPopupWindow()) return;
    if (popup) {
      popup.focus();
      return;
    }
    let win;
    try {
      win = await window.documentPictureInPicture.requestWindow({ width, height });
    } catch {
      return;
    }
    win.document.title = "Pomopal";
    win.document.documentElement.className = document.documentElement.className;
    win.document.body.className = document.body.className;
    win.document.body.style.margin = "0";
    const stopMirroring = mirrorStyles(document, win.document);
    win.addEventListener(
      "pagehide",
      () => {
        stopMirroring();
        setPopup(null);
      },
      { once: true },
    );
    setPopup(win);
  }, [popup, width, height]);

  const close = useCallback(() => popup?.close(), [popup]);

  // Leaving the page (route change) closes the popup with it.
  useEffect(() => () => popup?.close(), [popup]);

  return { supported, popup, open, close };
}
