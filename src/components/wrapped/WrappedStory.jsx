"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pause,
  Play,
  Share2,
  X,
} from "lucide-react";
import { buildSlides } from "./slides";
import { fmtHours } from "./format";
import { toast } from "@/lib/toast";

const HOLD_MS = 180;

/**
 * Instagram/Spotify-style story player.
 * Tap right = next, tap left = back, press-and-hold = pause, ← → / space / Esc on desktop.
 */
export default function WrappedStory({ data, closeHref = "/" }) {
  const slides = useMemo(() => buildSlides(data), [data]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [runId, setRunId] = useState(0); // remounts the slide on replay
  const elapsed = useRef(0);
  const holdTimer = useRef(null);
  const held = useRef(false);
  // Where the next slide's circle wipe grows from (last tap, or centre).
  const origin = useRef({ x: 50, y: 50 });

  const slide = slides[index];

  const go = useCallback(
    (next) => {
      setIndex((i) => Math.min(Math.max(i + next, 0), slides.length - 1));
      elapsed.current = 0;
      setProgress(0);
    },
    [slides.length],
  );

  const replay = useCallback(() => {
    elapsed.current = 0;
    setProgress(0);
    setIndex(0);
    setRunId((r) => r + 1);
    setPaused(false);
  }, []);

  // Auto-advance clock (rAF so it pauses cleanly and survives tab switches).
  useEffect(() => {
    if (paused || !slide.ms) return undefined;
    let raf;
    let prev = performance.now();
    const tick = (now) => {
      elapsed.current += now - prev;
      prev = now;
      const p = Math.min(elapsed.current / slide.ms, 1);
      setProgress(p);
      if (p >= 1) {
        go(1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, slide, go]);

  useEffect(() => {
    const onVis = () => document.hidden && setPaused(true);
    const onKey = (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        origin.current = { x: 50, y: 50 };
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Escape") window.location.assign(closeHref);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("keydown", onKey);
    };
  }, [go, closeHref]);

  const onPointerDown = (e) => {
    if (e.target.closest("[data-no-nav]")) return;
    held.current = false;
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, HOLD_MS);
  };

  const onPointerUp = (e) => {
    if (e.target.closest("[data-no-nav]")) return;
    clearTimeout(holdTimer.current);
    if (held.current) {
      held.current = false;
      setPaused(false);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    origin.current = {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
    go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
  };

  // ------------------------------------------------------------ images
  // Each slide's element, by key. (A single ref would be nulled when the
  // previous slide finishes its exit animation after the new one mounted.)
  const slideEls = useRef({});
  const [capturing, setCapturing] = useState(false);
  const slideKey = `${runId}-${slide.key}`;
  const shareText = `My ${data.year} on Pomopal: ${fmtHours(data.totals.focus_hours)} hours of focus, ${
    data.totals.sessions
  } pomodoros — I'm ${data.archetype.title}. 🍅`;

  /** Render the current slide to a story-sized PNG (1080 px wide). */
  const captureSlide = async () => {
    const el = slideEls.current[slideKey];
    if (!el) throw new Error("slide not mounted");
    const wasPaused = paused;
    setPaused(true);
    setCapturing(true);
    try {
      // Let the watermark render and running springs settle for a frame.
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      const { toBlob } = await import("html-to-image");
      const blob = await toBlob(el, {
        pixelRatio: 1080 / el.offsetWidth,
        backgroundColor: slide.theme.bg,
        // Buttons stay out of the picture; cross-origin images that refuse CORS become blank.
        filter: (node) =>
          !(
            node instanceof HTMLElement && node.dataset.noCapture !== undefined
          ),
        imagePlaceholder: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
      });
      if (!blob) throw new Error("empty image");
      return blob;
    } finally {
      setCapturing(false);
      setPaused(wasPaused);
    }
  };

  const fileName = () => `pomopal-wrapped-${data.year}-${slide.key}.png`;

  const download = (blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const [busy, setBusy] = useState(null); // "save" | "share" | null

  const saveImage = async () => {
    if (busy) return;
    setBusy("save");
    try {
      download(await captureSlide());
      toast.success("Saved to your downloads");
    } catch {
      toast.error("Couldn't make the image — try again");
    } finally {
      setBusy(null);
    }
  };

  /** Phones: share the image itself (Instagram story, WhatsApp…). Desktop: save it + copy the caption. */
  const share = async () => {
    if (busy) return;
    setBusy("share");
    const url = `${window.location.origin}/wrapped`;
    try {
      const blob = await captureSlide();
      const file = new File([blob], fileName(), { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Pomopal Wrapped ${data.year}`,
          text: `${shareText} ${url}`,
        });
      } else {
        download(blob);
        await navigator.clipboard
          ?.writeText(`${shareText} ${url}`)
          .catch(() => {});
        toast.success("Image saved and caption copied — paste it anywhere");
      }
    } catch (err) {
      if (err?.name !== "AbortError")
        toast.error("Couldn't share — try Save instead");
    } finally {
      setBusy(null);
    }
  };

  const Current = slide.C;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black">
      {/* Desktop: the current slide's colour glows around the card. */}
      <motion.div
        className="pointer-events-none absolute inset-0 hidden sm:block"
        animate={{
          background: `radial-gradient(60% 70% at 50% 50%, ${slide.theme.bg} 0%, ${slide.theme.accent}33 45%, #000 80%)`,
        }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        aria-hidden
      />
      <div className="pointer-events-none absolute bottom-[1.5dvh] left-1/2 hidden -translate-x-1/2 text-xs font-semibold uppercase tracking-[0.25em] text-white/40 sm:block">
        ← → to navigate · space to pause · esc to close
      </div>
      <button
        type="button"
        aria-label="Previous slide"
        onClick={() => {
          origin.current = { x: 50, y: 50 };
          go(-1);
        }}
        disabled={index === 0}
        className="absolute left-[calc(50%-min(44dvh,430px)*0.5625-4.5rem)] z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-0 sm:flex"
      >
        <ChevronLeft size={26} />
      </button>
      <button
        type="button"
        aria-label="Next slide"
        onClick={() => {
          origin.current = { x: 50, y: 50 };
          go(1);
        }}
        disabled={index === slides.length - 1}
        className="absolute right-[calc(50%-min(44dvh,430px)*0.5625-4.5rem)] z-10 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 disabled:opacity-0 sm:flex"
      >
        <ChevronRight size={26} />
      </button>
      <div
        className="relative h-full w-full select-none overflow-hidden sm:h-[min(88dvh,860px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[2rem] sm:shadow-[0_30px_120px_-20px_rgba(0,0,0,0.9)] sm:ring-1 sm:ring-white/10"
        style={{ background: slide.theme.bg, touchAction: "manipulation" }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerLeave={() => clearTimeout(holdTimer.current)}
        onContextMenu={(e) => e.preventDefault()}
        role="region"
        aria-roledescription="story"
        aria-label={`Pomopal Wrapped ${data.year}, slide ${index + 1} of ${slides.length}`}
      >
        {/* progress bars + controls */}
        <div className="absolute inset-x-0 top-0 z-30 px-3 pt-3" data-no-nav>
          <div className="flex gap-1">
            {slides.map((s, i) => (
              <div
                key={s.key}
                className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
              >
                <div
                  className="h-full rounded-full bg-white"
                  style={{
                    width: `${i < index ? 100 : i === index ? (slide.ms ? progress * 100 : 100) : 0}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <div
            className="mt-3 flex items-center justify-between"
            style={{ color: slide.theme.fg }}
          >
            <span className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">
              Wrapped {data.year}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Save this slide as an image"
                title="Save image"
                onClick={saveImage}
                disabled={!!busy}
                className="rounded-full p-2 transition hover:bg-black/10 disabled:opacity-50"
              >
                {busy === "save" ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Download size={18} />
                )}
              </button>
              <button
                type="button"
                aria-label="Share this slide"
                title="Share"
                onClick={share}
                disabled={!!busy}
                className="rounded-full p-2 transition hover:bg-black/10 disabled:opacity-50"
              >
                {busy === "share" ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Share2 size={18} />
                )}
              </button>
              <button
                type="button"
                aria-label={paused ? "Play" : "Pause"}
                onClick={() => setPaused((p) => !p)}
                className="rounded-full p-2 transition hover:bg-black/10"
              >
                {paused ? <Play size={18} /> : <Pause size={18} />}
              </button>
              <Link
                href={closeHref}
                aria-label="Close"
                className="rounded-full p-2 transition hover:bg-black/10"
              >
                <X size={20} />
              </Link>
            </div>
          </div>
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={slideKey}
            className="absolute inset-0"
            initial={{
              clipPath: `circle(0% at ${origin.current.x}% ${origin.current.y}%)`,
            }}
            animate={{
              clipPath: `circle(150% at ${origin.current.x}% ${origin.current.y}%)`,
            }}
            exit={{
              scale: 0.9,
              opacity: 0.4,
              transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
            }}
            transition={{ duration: 0.75, ease: [0.65, 0, 0.35, 1] }}
          >
            {/* ref lives on an inner node: AnimatePresence popLayout reads its direct child's ref (React 19 warning) */}
            <div
              className="absolute inset-0"
              ref={(el) => {
                if (el) slideEls.current[slideKey] = el;
              }}
            >
              <Current
                d={data}
                theme={slide.theme}
                onReplay={replay}
                onShare={share}
                onSave={saveImage}
              />
              {capturing && (
                // Watermark that only exists inside the exported image.
                <div
                  className="absolute inset-x-0 bottom-0 z-40 flex items-center justify-center gap-2 pb-4 pt-8 text-sm font-bold tracking-wide"
                  style={{
                    color: slide.theme.fg,
                    background: `linear-gradient(to top, ${slide.theme.bg}, transparent)`,
                  }}
                >
                  <span className="text-base">🍅</span> pomopal.lol/wrapped ·{" "}
                  {data.year}
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
