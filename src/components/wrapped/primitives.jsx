"use client";

import { Children, useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";

export const DISPLAY_FONT = "var(--font-space-grotesk), system-ui, sans-serif";
export const EASE = [0.16, 1, 0.3, 1];
export const SPRING = { type: "spring", stiffness: 260, damping: 18 };

// ------------------------------------------------------------------ numbers

/** Number that counts up from 0 when it mounts. */
export function CountUp({ value, duration = 1.6, delay = 0.2, format = (n) => Math.round(n).toLocaleString("en-US") }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return undefined;
    }
    const controls = animate(0, value ?? 0, { duration, delay, ease: EASE, onUpdate: setShown });
    return () => controls.stop();
  }, [value, duration, delay, reduce]);
  return <span className="tabular-nums">{format(shown)}</span>;
}

/**
 * Slot-machine number: every digit is a 0–9 reel that spins down to its value,
 * reels land left to right. Non-digits (".", ",", "%", "#") sit still.
 */
export function SlotNumber({ value, delay = 0.2, className = "", style }) {
  const reduce = useReducedMotion();
  const chars = String(value).split("");
  let digitIndex = 0;
  return (
    <span className={`inline-flex leading-none ${className}`} style={{ ...style, lineHeight: 1 }} aria-label={String(value)}>
      {chars.map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={i} aria-hidden style={{ whiteSpace: "pre" }}>
              {ch === " " ? "\u00a0" : ch}
            </span>
          );
        }
        const n = Number(ch);
        const k = digitIndex++;
        const spins = 2 + k; // later reels spin longer, like a real slot
        return (
          <span key={i} aria-hidden className="relative inline-block overflow-hidden" style={{ height: "1em" }}>
            <span className="invisible">{n}</span>
            <motion.span
              className="absolute left-1/2 top-0 flex flex-col items-center"
              style={{ x: "-50%" }}
              initial={{ y: reduce ? `-${n}em` : "0em" }}
              animate={{ y: `-${spins * 10 + n}em` }}
              transition={{ duration: reduce ? 0 : 1.2 + k * 0.25, delay, ease: [0.22, 1.2, 0.36, 1] }}
            >
              {Array.from({ length: (spins + 1) * 10 }, (_, j) => (
                <span key={j} style={{ height: "1em" }}>
                  {j % 10}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

// --------------------------------------------------------------------- text

/** Words slam up from behind a mask, one after another. */
export function SplitText({ children, delay = 0, stagger = 0.06, className = "", style, as = "div" }) {
  const reduce = useReducedMotion();
  const Tag = as;
  // Accept strings and inline elements; split only plain strings into words.
  const parts = [];
  Children.toArray(children).forEach((child) => {
    if (typeof child === "string" || typeof child === "number") {
      String(child)
        .split(/(\s+)/)
        .forEach((w) => w && parts.push(w));
    } else parts.push(child);
  });
  let wordIdx = 0;
  return (
    <Tag className={className} style={{ fontFamily: DISPLAY_FONT, ...style }}>
      {parts.map((p, i) => {
        if (typeof p === "string" && /^\s+$/.test(p)) return " ";
        const idx = wordIdx++;
        return (
          <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <motion.span
              className="inline-block"
              initial={{ y: reduce ? 0 : "110%", rotate: reduce ? 0 : 6 }}
              animate={{ y: "0%", rotate: 0 }}
              transition={{ duration: 0.7, delay: delay + idx * stagger, ease: EASE }}
            >
              {p}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}

/** Staggered fade-up for supporting copy. */
export function Reveal({ children, delay = 0, className = "", y = 24, style }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Tilted sticker that slaps onto the slide with a spring. */
export function Sticker({ children, delay = 0, rotate = -4, className = "", style }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.8, rotate: rotate * 4, y: -30 }}
      animate={{ opacity: 1, scale: 1, rotate, y: 0 }}
      transition={{ ...SPRING, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Kicker({ children, delay = 0.05, color }) {
  return (
    <motion.div
      className="inline-flex items-center gap-2 text-[0.7rem] font-bold uppercase tracking-[0.25em]"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE }}
      style={{ color }}
    >
      <motion.span
        className="inline-block h-[2px] bg-current"
        initial={{ width: 0 }}
        animate={{ width: 22 }}
        transition={{ duration: 0.5, delay: delay + 0.1, ease: EASE }}
      />
      {children}
    </motion.div>
  );
}

// ------------------------------------------------------------- background

/** Infinite scrolling band of repeated text — the signature Wrapped move. */
export function Marquee({
  text,
  speed = 18,
  reverse = false,
  rotate = -8,
  className = "",
  style,
  outline = false,
  color = "currentColor",
}) {
  const reduce = useReducedMotion();
  const row = useMemo(() => Array.from({ length: 6 }, () => text), [text]);
  const textStyle = outline
    ? { WebkitTextStroke: `2px ${color}`, color: "transparent" }
    : { color };
  return (
    <div
      className={`pointer-events-none absolute left-[-20%] w-[140%] overflow-hidden whitespace-nowrap ${className}`}
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
      aria-hidden
    >
      <motion.div
        className="inline-flex"
        animate={reduce ? undefined : { x: reverse ? ["-50%", "0%"] : ["0%", "-50%"] }}
        transition={{ duration: speed, repeat: Infinity, ease: "linear" }}
      >
        {[...row, ...row].map((t, i) => (
          <span key={i} className="px-4 font-bold uppercase" style={{ fontFamily: DISPLAY_FONT, ...textStyle }}>
            {t}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/** Spinning starburst shape. */
export function Burst({ size = 220, color, points = 12, className = "", style, speed = 30, delay = 0 }) {
  const reduce = useReducedMotion();
  const d = useMemo(() => {
    const out = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? 50 : 36;
      const a = (i / (points * 2)) * Math.PI * 2;
      // Rounded: server and browser Math.cos differ in the last digits -> hydration mismatch.
      out.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
    }
    return `M${out.join("L")}Z`;
  }, [points]);
  return (
    <motion.svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`pointer-events-none absolute ${className}`}
      style={style}
      initial={{ scale: 0, rotate: -90 }}
      animate={reduce ? { scale: 1 } : { scale: 1, rotate: 270 }}
      transition={{
        scale: { ...SPRING, delay },
        rotate: { duration: speed, repeat: Infinity, ease: "linear", delay },
      }}
      aria-hidden
    >
      <path d={d} fill={color} />
    </motion.svg>
  );
}

/** A thick wavy line that draws itself across the slide. */
export function Squiggle({ color, className = "", style, delay = 0.3, width = 14 }) {
  return (
    <svg viewBox="0 0 400 80" className={`pointer-events-none absolute ${className}`} style={style} aria-hidden>
      <motion.path
        d="M0 40 C 40 0, 60 0, 100 40 S 160 80, 200 40 S 260 0, 300 40 S 360 80, 400 40"
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, delay, ease: EASE }}
      />
    </svg>
  );
}

/** Concentric rings pulsing outward from a point. */
export function Pulse({ color, className = "", style, rings = 3 }) {
  const reduce = useReducedMotion();
  return (
    <div className={`pointer-events-none absolute ${className}`} style={style} aria-hidden>
      {Array.from({ length: rings }, (_, i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/2 block aspect-square w-full -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
          style={{ borderColor: color }}
          initial={{ scale: 0.2, opacity: 0.8 }}
          animate={reduce ? { scale: 1, opacity: 0.3 } : { scale: 1.6, opacity: 0 }}
          transition={{ duration: 3, delay: i, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

/** Morphing blob — three shapes with the same path structure so `d` can tween. */
const BLOB_PATHS = [
  "M50,6 C72,6 94,22 94,48 C94,74 74,94 50,94 C26,94 6,76 6,50 C6,24 28,6 50,6Z",
  "M54,4 C80,10 96,30 90,54 C84,80 66,96 42,92 C18,88 4,70 8,46 C12,20 30,0 54,4Z",
  "M46,8 C70,2 92,26 94,50 C96,76 70,92 48,96 C24,98 2,74 6,50 C10,26 24,12 46,8Z",
];

export function MorphBlob({ color, size = 300, className = "", style, duration = 8 }) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`pointer-events-none absolute ${className}`}
      style={style}
      initial={{ scale: 0 }}
      animate={{ scale: 1, rotate: reduce ? 0 : 360 }}
      transition={{ scale: { ...SPRING, delay: 0.1 }, rotate: { duration: duration * 4, repeat: Infinity, ease: "linear" } }}
      aria-hidden
    >
      <motion.path
        fill={color}
        animate={reduce ? undefined : { d: [...BLOB_PATHS, BLOB_PATHS[0]] }}
        initial={{ d: BLOB_PATHS[0] }}
        transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
      />
    </motion.svg>
  );
}

/** Film grain over everything — makes flat colour feel printed. */
export function Grain({ opacity = 0.14 }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 mix-blend-overlay"
      style={{
        opacity,
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
      }}
      aria-hidden
    />
  );
}

/** Burst of confetti from the centre, once. */
export function Confetti({ colors, count = 36, delay = 0.6 }) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 + (i % 3) * 0.3;
        const dist = 140 + ((i * 53) % 120);
        return {
          x: Math.cos(a) * dist,
          y: Math.sin(a) * dist - 60,
          r: ((i * 97) % 360) - 180,
          c: colors[i % colors.length],
          w: 6 + (i % 3) * 3,
          round: i % 4 === 0,
        };
      }),
    [colors, count],
  );
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-10" aria-hidden>
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ width: b.w, height: b.round ? b.w : b.w * 2, background: b.c, borderRadius: b.round ? "50%" : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 260], opacity: [1, 1, 0], rotate: b.r * 3, scale: 1 }}
          transition={{ duration: 2.4, delay, ease: "easeOut", times: [0, 0.35, 1] }}
        />
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ layout

/** Full-bleed slide frame: theme colours, padding, decoration layer, grain. */
export function Slide({ theme, children, decor, grain = true, className = "" }) {
  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden px-6 pb-10 pt-20 sm:px-8 ${className}`}
      style={{ background: theme.bg, color: theme.fg }}
    >
      {decor && <div className="pointer-events-none absolute inset-0 overflow-hidden">{decor}</div>}
      <div className="relative z-10 flex h-full flex-col">{children}</div>
      {grain && <Grain />}
    </div>
  );
}

/** Measures width so SVG charts can be crisp at any size. */
export function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
