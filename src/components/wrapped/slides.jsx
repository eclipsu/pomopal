"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import pomoYay from "@/app/assets/pomo-yay.png";
import pomoSuper from "@/app/assets/pomo-super.png";
import {
  Burst,
  Confetti,
  CountUp,
  DISPLAY_FONT,
  EASE,
  Kicker,
  Marquee,
  MorphBlob,
  Pulse,
  Reveal,
  SPRING,
  Slide,
  SlotNumber,
  SplitText,
  Squiggle,
  Sticker,
} from "./primitives";
import { DOW_SHORT, MONTH_SHORT, firstName, fmtDate, fmtDuration, fmtHours, fmtNumber, fmtPct, hourLabel } from "./format";

export const THEMES = {
  intro: { bg: "#1b1035", fg: "#fff", accent: "#c6f432", pop: "#ff4fa3" },
  hours: { bg: "#c6f432", fg: "#12131a", accent: "#5b21b6", pop: "#ff4fa3" },
  sessions: { bg: "#ff5c39", fg: "#1a0b2e", accent: "#fff3e0", pop: "#ffd23f" },
  breaks: { bg: "#ffb020", fg: "#1f1302", accent: "#7c2d12", pop: "#fff7e6" },
  sitting: { bg: "#0e7490", fg: "#f0fdff", accent: "#fde047", pop: "#ff7a59" },
  monthBests: { bg: "#fff1f7", fg: "#2a0a1f", accent: "#e11d74", pop: "#7c3aed" },
  bestWeek: { bg: "#1e1b4b", fg: "#eef2ff", accent: "#fb923c", pop: "#c6f432" },
  comeback: { bg: "#fef3c7", fg: "#1c1917", accent: "#dc2626", pop: "#16a34a" },
  months: { bg: "#2d0a4e", fg: "#fff", accent: "#ffcf3f", pop: "#ff4fa3" },
  clock: { bg: "#0b1d3a", fg: "#e9f2ff", accent: "#7cc6ff", pop: "#ffe066" },
  heatmap: { bg: "#ffe7d1", fg: "#2b0f14", accent: "#ff3d7f", pop: "#5b21b6" },
  bestDay: { bg: "#ff3d7f", fg: "#fff", accent: "#ffe45c", pop: "#2b0f14" },
  streak: { bg: "#0f2e22", fg: "#eafff4", accent: "#4ff0a3", pop: "#ffe45c" },
  labels: { bg: "#f9f871", fg: "#13111c", accent: "#13111c", pop: "#ff4fa3" },
  sounds: { bg: "#17121f", fg: "#f3eefe", accent: "#a78bfa", pop: "#c6f432" },
  buddy: { bg: "#6c4bff", fg: "#fff", accent: "#ffd6f5", pop: "#c6f432" },
  rank: { bg: "#0d0d10", fg: "#fff", accent: "#ff9f1c", pop: "#ff3d7f" },
  growth: { bg: "#00c2a8", fg: "#062925", accent: "#fff", pop: "#ffe45c" },
  archetype: { bg: "#140b2b", fg: "#fff", accent: "#ff7ac6", pop: "#c6f432" },
  summary: { bg: "#0f0a1e", fg: "#fff", accent: "#c6f432", pop: "#ff4fa3" },
};

const D = { fontFamily: DISPLAY_FONT };

/** Font size that keeps a giant number on one line on a phone. */
function hugeSize(text) {
  const n = String(text).length;
  if (n <= 3) return "8.5rem";
  if (n <= 4) return "7rem";
  if (n <= 6) return "5.2rem";
  return "4rem";
}

// ================================================================ INTRO

function Intro({ d, theme }) {
  const year = String(d.year);
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Marquee text={`${year} ✦ WRAPPED ✦`} className="top-[6%] text-6xl opacity-25" outline color={theme.accent} speed={22} />
          <Marquee text={`FOCUS ✦ STREAKS ✦ ${year} ✦`} className="top-[78%] text-5xl" color={theme.pop} reverse speed={16} rotate={6} />
          <Burst size={180} color={theme.accent} className="-right-12 top-24" />
          <MorphBlob size={260} color="#5b21b6" className="-left-24 bottom-24" />
        </>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={{ scale: 0, rotate: -40, y: 80 }}
          animate={{ scale: 1, rotate: 0, y: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 10, delay: 0.3 }}
        >
          <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", delay: 1.2 }}>
            <Image src={pomoYay} alt="" width={130} height={130} priority />
          </motion.div>
        </motion.div>
        <Reveal delay={0.7} className="mt-4 text-lg font-semibold opacity-90">
          Hey {firstName(d.user)} 👋
        </Reveal>
        <SplitText delay={0.9} stagger={0.12} className="mt-2 text-[4.2rem] font-bold leading-[0.9] tracking-tighter">
          Your {year}
        </SplitText>
        <motion.div
          className="mt-1 text-[4.6rem] font-bold leading-[0.9] tracking-tighter"
          style={{ ...D, color: theme.accent }}
          initial={{ scale: 0.3, opacity: 0, rotate: -8 }}
          animate={{ scale: 1, opacity: 1, rotate: -3 }}
          transition={{ type: "spring", stiffness: 300, damping: 12, delay: 1.3 }}
        >
          Wrapped
        </motion.div>
      </div>
      <motion.div
        className="text-center text-sm font-semibold uppercase tracking-[0.3em]"
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.8, repeat: Infinity, delay: 2 }}
      >
        Tap to start
      </motion.div>
    </Slide>
  );
}

// ================================================================ HOURS

const STICKER_STYLES = [
  { bg: "#5b21b6", fg: "#fff", r: -5 },
  { bg: "#12131a", fg: "#c6f432", r: 4 },
  { bg: "#ff4fa3", fg: "#fff", r: -2 },
];

function Hours({ d, theme }) {
  const t = d.totals;
  const h = fmtHours(t.focus_hours);
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Burst size={200} color={theme.accent} className="-right-16 -top-6" speed={24} />
          <Marquee text="HOURS ✦ HOURS ✦" className="bottom-[34%] text-7xl" outline color={theme.fg} speed={14} rotate={-6} style={{ opacity: 0.18 }} />
          <Squiggle color={theme.pop} className="-left-4 top-[44%] w-[110%]" delay={1} />
        </>
      }
    >
      <Kicker>This year you focused for</Kicker>
      <div className="mt-4 flex flex-1 flex-col justify-center">
        <SlotNumber value={h} delay={0.3} className="font-bold tracking-tighter" style={{ ...D, fontSize: hugeSize(h) }} />
        <SplitText delay={1.4} className="mt-2 text-4xl font-bold">
          hours.
        </SplitText>
        <Reveal delay={1.9} className="mt-3 max-w-[18rem] text-base font-medium">
          That&apos;s {fmtNumber(t.focus_minutes)} minutes of timed, real focus.
        </Reveal>
      </div>
      {d.equivalents?.length > 0 && (
        <div className="relative flex flex-wrap gap-3">
          {d.equivalents.slice(0, 3).map((e, i) => {
            const st = STICKER_STYLES[i % 3];
            return (
              <Sticker
                key={e.key}
                delay={2.3 + i * 0.3}
                rotate={st.r}
                className="rounded-2xl px-4 py-3 shadow-[0_8px_0_rgba(0,0,0,0.25)]"
                style={{ background: st.bg, color: st.fg }}
              >
                <div className="text-3xl font-bold leading-none" style={D}>{fmtNumber(e.value)}</div>
                <div className="mt-1 text-xs font-semibold">{e.label}</div>
              </Sticker>
            );
          })}
        </div>
      )}
    </Slide>
  );
}

// ============================================================= SESSIONS

function Ring({ value, color, track, size = 200 }) {
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth="18" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - value) }}
        transition={{ duration: 1.8, delay: 1, ease: EASE }}
      />
    </svg>
  );
}

function Sessions({ d, theme }) {
  const t = d.totals;
  return (
    <Slide
      theme={theme}
      decor={<Marquee text="POMODORO ✦ POMODORO ✦" className="top-[12%] text-6xl" outline color={theme.fg} speed={20} style={{ opacity: 0.15 }} />}
    >
      <Kicker>Timers started</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.6rem] font-bold leading-[1] tracking-tight">
        You ran{" "}
        <span style={{ color: theme.accent }}>
          <SlotNumber value={fmtNumber(t.sessions)} delay={0.4} />
        </span>{" "}
        pomodoros
      </SplitText>
      <div className="relative flex flex-1 items-center justify-center">
        <Burst size={290} color={theme.pop} points={16} style={{ marginLeft: -145, marginTop: -145, left: "50%", top: "50%" }} delay={0.6} speed={40} />
        <div className="relative">
          <Ring value={t.completion_rate} color={theme.fg} track="rgba(26,11,46,0.18)" />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl font-bold" style={D}>
              <CountUp value={t.completion_rate * 100} format={(n) => `${Math.round(n)}%`} delay={1} />
            </span>
            <span className="text-xs font-bold uppercase tracking-widest">finished</span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Sticker delay={2} rotate={-3} className="rounded-2xl bg-[#1a0b2e] p-4 text-[#fff3e0]">
          <div className="text-4xl font-bold" style={D}>{fmtNumber(t.deep_work_sessions)}</div>
          <div className="text-xs font-semibold">deep-work blocks (50+ min)</div>
        </Sticker>
        <Sticker delay={2.25} rotate={3} className="rounded-2xl bg-[#fff3e0] p-4 text-[#1a0b2e]">
          <div className="text-4xl font-bold" style={D}>{fmtDuration(t.avg_session_minutes)}</div>
          <div className="text-xs font-semibold">average session</div>
        </Sticker>
      </div>
    </Slide>
  );
}

// =============================================================== BREAKS

/** Pick the 4 most telling numbers about what happened between pomodoros. */
function breakFacts(b) {
  const facts = [];
  if (b.overruns > 0 && b.median_overrun > 0)
    facts.push({ value: `+${Math.round(b.median_overrun)}m`, label: `your breaks ran over (typical). Worst: +${fmtDuration(b.longest_overrun)}` });
  if (b.skipped_breaks > 0) facts.push({ value: fmtNumber(b.skipped_breaks), label: "times you skipped the break and went straight back in" });
  if (b.untimed_breaks > 0)
    facts.push({ value: fmtNumber(b.untimed_breaks), label: `breaks off the clock, about ${Math.round(b.median_untimed_gap)} min each` });
  if (b.vanished > 0) facts.push({ value: fmtNumber(b.vanished), label: b.vanished === 1 ? "break you never came back from 👻" : "breaks you never came back from 👻" });
  if (b.on_time_returns > 0) facts.push({ value: fmtNumber(b.on_time_returns), label: "breaks where you came back right on time" });
  if (b.breaks_taken > 0) facts.push({ value: fmtNumber(b.breaks_taken), label: `break timers started · ${fmtDuration(b.break_minutes)} of rest` });
  return facts.slice(0, 4);
}

const BREAK_CARDS = [
  { bg: "#1f1302", fg: "#ffb020", r: -4 },
  { bg: "#fff7e6", fg: "#1f1302", r: 3 },
  { bg: "#7c2d12", fg: "#fff7e6", r: 2 },
  { bg: "#ffffff", fg: "#7c2d12", r: -3 },
];

function Breaks({ d, theme }) {
  const b = d.breaks;
  const facts = breakFacts(b);
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Marquee text="BREAK TIME ☕ BREAK TIME ☕" className="top-[30%] text-6xl" outline color={theme.fg} speed={18} rotate={-10} style={{ opacity: 0.16 }} />
          <MorphBlob size={240} color="#ff8a00" className="-right-20 -top-10" />
        </>
      }
    >
      <Kicker>Between the pomodoros</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[1.6rem] font-bold">
        You&apos;re
      </SplitText>
      <motion.div
        className="text-[3rem] font-bold leading-[0.95] tracking-tight"
        style={{ ...D, color: theme.accent }}
        initial={{ scale: 2, opacity: 0, rotate: 10 }}
        animate={{ scale: 1, opacity: 1, rotate: -2 }}
        transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.5 }}
      >
        {b.style.label}
      </motion.div>
      <Reveal delay={1.1} className="mt-3 text-base font-semibold">
        {b.style.blurb}
      </Reveal>
      <div className="mt-5 grid flex-1 grid-cols-2 content-center gap-3">
        {facts.map((f, i) => {
          const c = BREAK_CARDS[i % 4];
          return (
            <Sticker
              key={f.label}
              delay={1.6 + i * 0.3}
              rotate={c.r}
              className="rounded-2xl p-4 shadow-[0_8px_0_rgba(0,0,0,0.2)]"
              style={{ background: c.bg, color: c.fg }}
            >
              <div className="text-4xl font-bold tabular-nums leading-none" style={D}>{f.value}</div>
              <div className="mt-2 text-xs font-semibold leading-snug">{f.label}</div>
            </Sticker>
          );
        })}
      </div>
    </Slide>
  );
}

// ============================================================== SITTING

function Sitting({ d, theme }) {
  const l = d.sittings.longest;
  const n = Math.min(l.pomodoros, 12);
  const dur = fmtDuration(l.focus_minutes);
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Pulse color={theme.accent} className="-right-24 -top-24 h-[320px] w-[320px]" />
          <Marquee text="ONE MORE ✦ ONE MORE ✦" className="bottom-[8%] text-5xl" color={theme.pop} speed={15} rotate={-4} style={{ opacity: 0.35 }} />
        </>
      }
    >
      <Kicker color={theme.accent}>Your longest sitting</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.2rem] font-bold leading-[1.02] tracking-tight">
        {`${fmtDate(l.date, { weekday: "long", month: "short", day: "numeric" })},`}
      </SplitText>
      <SplitText delay={0.5} className="text-[2.2rem] font-bold leading-[1.02] tracking-tight" style={{ color: theme.accent }}>
        {`from ${hourLabel(Number(l.start_time.slice(0, 2)))}`}
      </SplitText>
      <div className="flex flex-1 flex-col justify-center">
        <div className="relative">
          <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2">
            <motion.line x1="0" y1="2" x2="100" y2="2" stroke={theme.accent} strokeWidth="4" strokeDasharray="2 2"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 * n + 0.6, delay: 0.8, ease: "linear" }} />
          </svg>
          <div className="relative flex flex-wrap justify-between gap-y-3">
            {Array.from({ length: n }, (_, i) => (
              <motion.div
                key={i}
                initial={{ scale: 0, y: -60 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 10, delay: 0.9 + i * 0.25 }}
              >
                <Image src={pomoYay} alt="" width={n > 6 ? 34 : 46} height={n > 6 ? 34 : 46} />
              </motion.div>
            ))}
          </div>
        </div>
        <div className="mt-8">
          <SlotNumber value={dur} delay={1 + n * 0.25} className="font-bold tracking-tighter" style={{ ...D, fontSize: "4.2rem", color: theme.accent }} />
          <Reveal delay={1.6 + n * 0.25} className="mt-2 text-lg font-semibold">
            of focus across {l.pomodoros} pomodoros, in one {fmtDuration(l.span_minutes)} stretch.
          </Reveal>
        </div>
      </div>
      <Reveal delay={2.4 + n * 0.2} className="text-sm opacity-90">
        Most days you sat down for about <b>{d.sittings.avg_pomodoros}</b> pomodoros before calling it.
      </Reveal>
    </Slide>
  );
}

// =========================================================== MONTH BESTS

const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function MonthBests({ d, theme }) {
  const bests = d.highlights.month_bests;
  const maxM = Math.max(...bests.map((b) => b?.minutes ?? 0), 1);
  const shown = bests.filter(Boolean).length;
  return (
    <Slide theme={theme} decor={<Marquee text="SHOWED UP ✦ SHOWED UP ✦ " className="top-[6%] text-5xl" outline color={theme.accent} speed={16} rotate={-5} style={{ opacity: 0.2 }} />}>
      <Kicker color={theme.accent}>Month by month</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.2rem] font-bold leading-[1.02] tracking-tight">
        {shown >= 6 ? "Month after month, you had days you showed up big." : "Your biggest day, month by month."}
      </SplitText>
      <div className="mt-6 grid flex-1 grid-cols-3 content-center gap-2">
        {bests.map((b, i) => {
          const isTop = b && b.minutes === maxM;
          return (
            <motion.div
              key={i}
              className="relative overflow-hidden rounded-xl p-2.5"
              style={{
                background: !b ? "rgba(42,10,31,0.05)" : isTop ? theme.accent : "#fff",
                color: isTop ? "#fff" : theme.fg,
                boxShadow: b ? "0 4px 0 rgba(42,10,31,0.12)" : "none",
              }}
              initial={{ opacity: 0, rotateY: 90 }}
              animate={{ opacity: 1, rotateY: 0 }}
              transition={{ duration: 0.5, delay: 0.7 + i * 0.09, ease: EASE }}
            >
              <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">{MONTH_LONG[i].slice(0, 3)}</div>
              {b ? (
                <>
                  <div className="text-2xl font-bold leading-tight" style={D}>
                    {Number(b.date.slice(8))}
                    <span className="ml-0.5 text-xs font-semibold opacity-70">
                      {fmtDate(b.date, { weekday: "short" })}
                    </span>
                  </div>
                  <div className="text-xs font-bold">{fmtDuration(b.minutes)}</div>
                </>
              ) : (
                <div className="py-2 text-lg font-bold opacity-30" style={D}>—</div>
              )}
              {isTop && <span className="absolute right-1.5 top-1 text-sm">★</span>}
            </motion.div>
          );
        })}
      </div>
    </Slide>
  );
}

// ============================================================ BEST WEEK

function BestWeek({ d, theme }) {
  const w = d.highlights.best_week;
  const max = Math.max(...w.days, 1);
  const hrs = fmtHours(w.minutes / 60);
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Burst size={220} color="#312e81" className="-right-16 -top-10" speed={30} />
          <Marquee text="GRIND WEEK ✦ " className="bottom-[6%] text-6xl" outline color={theme.accent} speed={12} rotate={-6} style={{ opacity: 0.3 }} />
        </>
      }
    >
      <Kicker color={theme.accent}>Your hardest-working week</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.4rem] font-bold leading-[1] tracking-tight">
        {`${fmtDate(w.start, { month: "short", day: "numeric" })} – ${fmtDate(w.end, { month: "short", day: "numeric" })}`}
      </SplitText>
      <Reveal delay={0.6} className="mt-2 text-base font-semibold opacity-90">
        You put your head down and did the work.
      </Reveal>
      <div className="mt-6 flex items-baseline gap-3">
        <SlotNumber value={hrs} delay={0.8} className="font-bold tracking-tighter" style={{ ...D, fontSize: "5.5rem", color: theme.accent }} />
        <SplitText delay={1.6} className="text-3xl font-bold">hours</SplitText>
      </div>
      <div className="mt-4 flex flex-1 items-end gap-2">
        {w.days.map((m, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            {m > 0 && (
              <Reveal delay={1.8 + i * 0.1} className="text-[10px] font-bold opacity-80" y={8}>
                {fmtDuration(m)}
              </Reveal>
            )}
            <motion.div
              className="w-full rounded-t-lg"
              style={{ background: m === max ? theme.pop : m > 0 ? theme.accent : "rgba(255,255,255,0.12)" }}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max((m / max) * 100, 4)}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 13, delay: 1.2 + i * 0.1 }}
            />
            <span className="text-xs font-semibold opacity-70">{DOW_SHORT[i].slice(0, 2)}</span>
          </div>
        ))}
      </div>
      <Reveal delay={2.6} className="mt-4 text-sm font-semibold opacity-90">
        {w.active_days} days · {w.sessions} sessions · one very good week
      </Reveal>
    </Slide>
  );
}

// ============================================================= COMEBACK

function Comeback({ d, theme }) {
  const c = d.highlights.comeback;
  return (
    <Slide theme={theme} decor={<MorphBlob size={300} color="#fde68a" className="-right-24 -top-20" />}>
      <Kicker color={theme.accent}>You don&apos;t give up</Kicker>
      <div className="flex flex-1 flex-col justify-center">
        <div className="flex items-baseline gap-3">
          <SlotNumber value={c.gap_days} delay={0.3} className="font-bold tracking-tighter" style={{ ...D, fontSize: "6.5rem", color: theme.accent }} />
          <SplitText delay={1} className="text-3xl font-bold">days away.</SplitText>
        </div>
        {/* the gap: an empty dotted stretch, then a tomato hops back in */}
        <div className="relative mt-6 h-14">
          <svg viewBox="0 0 300 20" className="absolute left-0 top-1/2 w-[80%] -translate-y-1/2" preserveAspectRatio="none">
            <motion.line x1="0" y1="10" x2="300" y2="10" stroke={theme.fg} strokeOpacity="0.35" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 1.2, ease: "linear" }} />
          </svg>
          <motion.div
            className="absolute right-0 top-0"
            initial={{ y: -120, opacity: 0, rotate: -30 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 9, delay: 2.4 }}
          >
            <Image src={pomoYay} alt="" width={52} height={52} />
          </motion.div>
        </div>
        <SplitText delay={2.8} className="mt-6 text-[2.2rem] font-bold leading-[1.05] tracking-tight">
          {`Then on ${fmtDate(c.returned_on, { month: "long", day: "numeric" })}, you came back.`}
        </SplitText>
        <Reveal delay={3.4} className="mt-3 text-lg font-semibold">
          Life got busy. You came back anyway. That&apos;s the whole game.
        </Reveal>
      </div>
      <Sticker delay={3.9} rotate={-3} className="self-start rounded-full px-4 py-2 text-base font-bold" style={{ background: theme.pop, color: "#fff" }}>
        So proud of you 💪
      </Sticker>
    </Slide>
  );
}

// =============================================================== MONTHS

function Months({ d, theme }) {
  const max = Math.max(...d.months, 1);
  const top = d.top_month.month - 1;
  return (
    <Slide
      theme={theme}
      decor={
        <Marquee text={`${d.top_month.name.toUpperCase()} ✦ `} className="top-[34%] text-8xl" outline color={theme.accent} speed={16} rotate={-8} style={{ opacity: 0.18 }} />
      }
    >
      <Kicker color={theme.accent}>Your biggest month</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.6rem] font-bold leading-[1] tracking-tight">
        {d.top_month.name}
      </SplitText>
      <SplitText delay={0.45} className="text-[2.6rem] font-bold leading-[1] tracking-tight" style={{ color: theme.accent }}>
        was all you.
      </SplitText>
      <Reveal delay={0.9} className="mt-2 text-base opacity-90">
        {fmtDuration(d.top_month.minutes)} of focus in a single month.
      </Reveal>
      <div className="mt-14 flex flex-1 items-end gap-1.5">
        {d.months.map((m, i) => (
          <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end gap-2">
            <motion.div
              className="relative w-full rounded-t-xl"
              style={{ background: i === top ? theme.accent : "rgba(255,255,255,0.2)", originY: 1 }}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max((m / max) * 100, m ? 3 : 0)}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.9 + i * 0.07 }}
            >
              {i === top && (
                <Sticker delay={1.9} rotate={-12} className="absolute -top-9 left-1/2 z-10 -ml-4 whitespace-nowrap rounded-full px-2 py-1 text-xs font-bold" style={{ background: theme.pop, color: "#fff" }}>
                  #1
                </Sticker>
              )}
            </motion.div>
            <span className={`text-xs ${i === top ? "font-bold" : "opacity-60"}`}>{MONTH_SHORT[i]}</span>
          </div>
        ))}
      </div>
    </Slide>
  );
}

// ================================================================ CLOCK

function Stars({ color }) {
  const reduce = useReducedMotion();
  const stars = Array.from({ length: 22 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 61) % 100, s: 2 + (i % 3) }));
  return stars.map((s, i) => (
    <motion.span
      key={i}
      className="absolute rounded-full"
      style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, background: color }}
      animate={reduce ? undefined : { opacity: [0.1, 1, 0.1] }}
      transition={{ duration: 2 + (i % 4), repeat: Infinity, delay: (i % 5) * 0.4 }}
    />
  ));
}

function RadialClock({ hours, peak, accent }) {
  const size = 280;
  const c = size / 2;
  const inner = 50;
  const outer = c - 40;
  const max = Math.max(...hours, 1);
  const peakDeg = ((peak + 0.5) / 24) * 360;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[300px] overflow-visible">
      <circle cx={c} cy={c} r={inner - 8} fill="rgba(255,255,255,0.08)" />
      {hours.map((m, h) => {
        const a = ((h + 0.5) / 24) * 2 * Math.PI - Math.PI / 2;
        const len = inner + ((outer - inner) * m) / max;
        return (
          <motion.line
            key={h}
            x1={c + Math.cos(a) * inner}
            y1={c + Math.sin(a) * inner}
            stroke={h === peak ? accent : "rgba(255,255,255,0.4)"}
            strokeWidth="8"
            strokeLinecap="round"
            initial={{ x2: c + Math.cos(a) * inner, y2: c + Math.sin(a) * inner }}
            animate={{ x2: c + Math.cos(a) * Math.max(len, inner + 1), y2: c + Math.sin(a) * Math.max(len, inner + 1) }}
            transition={{ type: "spring", stiffness: 90, damping: 12, delay: 0.8 + h * 0.04 }}
          />
        );
      })}
      {/* the hand sweeps round and lands on your peak hour */}
      <motion.g
        style={{ originX: `${c}px`, originY: `${c}px` }}
        initial={{ rotate: 0 }}
        animate={{ rotate: peakDeg + 360 }}
        transition={{ duration: 2.2, delay: 1.6, ease: [0.3, 1.3, 0.5, 1] }}
      >
        <line x1={c} y1={c} x2={c} y2={c - inner + 10} stroke={accent} strokeWidth="5" strokeLinecap="round" />
      </motion.g>
      <circle cx={c} cy={c} r="6" fill={accent} />
      {[0, 6, 12, 18].map((h) => {
        const a = (h / 24) * 2 * Math.PI - Math.PI / 2;
        return (
          <text key={h} x={c + Math.cos(a) * (outer + 18)} y={c + Math.sin(a) * (outer + 18)} fill="currentColor" opacity="0.6" fontSize="11" textAnchor="middle" dominantBaseline="middle">
            {hourLabel(h)}
          </text>
        );
      })}
    </svg>
  );
}

function Clock({ d, theme }) {
  const ch = d.chronotype;
  const night = ["night_owl", "evening_focuser"].includes(ch.key);
  return (
    <Slide theme={theme} decor={night ? <Stars color={theme.pop} /> : <Burst size={240} color="#1d4ed8" className="-right-20 -top-16" />}>
      <Kicker color={theme.accent}>Your focus clock</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[1.8rem] font-bold">
        You&apos;re an
      </SplitText>
      <motion.div
        className="text-[3rem] font-bold leading-[0.95] tracking-tight"
        style={{ ...D, color: theme.accent }}
        initial={{ opacity: 0, filter: "blur(12px)", scale: 1.3 }}
        animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
        transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
      >
        {ch.label}
      </motion.div>
      <Reveal delay={1} className="mt-2 text-base opacity-90">
        {ch.blurb}
      </Reveal>
      <div className="flex flex-1 items-center justify-center">
        <RadialClock hours={d.hours} peak={ch.peak_hour} accent={theme.accent} />
      </div>
      {d.highlights?.power_window ? (
        <Sticker delay={3.6} rotate={-2} className="self-center rounded-2xl px-5 py-3 text-center" style={{ background: theme.accent, color: theme.bg }}>
          <div className="text-xs font-bold uppercase tracking-widest">Your hardest-working hours</div>
          <div className="text-2xl font-bold" style={D}>
            {hourLabel(d.highlights.power_window.start_hour)} – {hourLabel(d.highlights.power_window.end_hour)}
          </div>
          <div className="text-xs font-semibold">{fmtPct(d.highlights.power_window.share)} of all your focus happened here</div>
        </Sticker>
      ) : (
        <Sticker delay={3.6} rotate={-3} className="self-center rounded-full px-5 py-2 text-lg font-bold" style={{ background: theme.accent, color: theme.bg }}>
          Peak hour: {hourLabel(ch.peak_hour)}
        </Sticker>
      )}
    </Slide>
  );
}

// ============================================================== HEATMAP

function Heatmap({ d, theme }) {
  const max = Math.max(...d.heatmap, 1);
  const top = d.top_weekday.dow;
  return (
    <Slide
      theme={theme}
      decor={<Marquee text={`${d.top_weekday.name.toUpperCase()}S ✦ `} className="bottom-[10%] text-7xl" outline color={theme.accent} speed={14} rotate={-6} style={{ opacity: 0.25 }} />}
    >
      <Kicker>When you locked in</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.6rem] font-bold leading-[1] tracking-tight">
        {`${d.top_weekday.name}s`}
      </SplitText>
      <SplitText delay={0.45} className="text-[2.6rem] font-bold leading-[1] tracking-tight" style={{ color: theme.accent }}>
        were your day.
      </SplitText>
      <Reveal delay={0.9} className="mt-2 text-base opacity-90">
        {fmtDuration(d.top_weekday.minutes)} of focus across every {d.top_weekday.name} this year.
      </Reveal>
      <div className="relative flex flex-1 flex-col justify-center gap-[3px]">
        {DOW_SHORT.map((day, r) => (
          <div key={day} className="relative flex items-center gap-[3px]">
            {r === top && (
              <motion.div
                className="absolute -inset-y-[3px] left-8 right-[-6px] rounded-md border-2"
                style={{ borderColor: theme.pop }}
                initial={{ scaleX: 0, originX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: 2.4, ease: EASE }}
              />
            )}
            <span className={`w-9 text-xs ${r === top ? "font-bold" : "opacity-60"}`}>{day}</span>
            {Array.from({ length: 24 }, (_, h) => {
              const v = d.heatmap[r * 24 + h] / max;
              return (
                <motion.span
                  key={h}
                  className="aspect-square flex-1 rounded-[3px]"
                  style={{ background: v > 0 ? theme.accent : "rgba(43,15,20,0.08)" }}
                  initial={{ opacity: 0, scale: 0, rotate: 45 }}
                  animate={{ opacity: v > 0 ? 0.18 + 0.82 * Math.sqrt(v) : 1, scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15, delay: 0.9 + (h + r) * 0.035 }}
                />
              );
            })}
          </div>
        ))}
        <div className="ml-9 mt-1 flex justify-between pl-[3px] text-[10px] opacity-60">
          <span>12 AM</span>
          <span>6 AM</span>
          <span>12 PM</span>
          <span>6 PM</span>
          <span>11 PM</span>
        </div>
      </div>
    </Slide>
  );
}

// ============================================================= BEST DAY

function BestDay({ d, theme }) {
  const [y, m, day] = d.best_day.date.split("-").map(Number);
  const dt = new Date(y, m - 1, day);
  const dur = fmtDuration(d.best_day.minutes);
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Burst size={260} color={theme.accent} className="-right-24 top-28" speed={20} />
          <Marquee text="PERSONAL BEST ✦ " className="bottom-[4%] text-5xl" color={theme.pop} speed={12} rotate={-5} style={{ opacity: 0.3 }} />
        </>
      }
    >
      <Kicker color={theme.accent}>Your day</Kicker>
      <div className="flex flex-1 flex-col items-start justify-center">
        {/* tear-off calendar page flips down */}
        <motion.div
          className="w-40 overflow-hidden rounded-2xl bg-white text-center text-[#2b0f14] shadow-[0_14px_0_rgba(0,0,0,0.25)]"
          style={{ transformPerspective: 800, originY: 0 }}
          initial={{ rotateX: -100, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1, rotate: -4 }}
          transition={{ type: "spring", stiffness: 120, damping: 11, delay: 0.3 }}
        >
          <div className="py-1.5 text-sm font-bold uppercase tracking-widest text-white" style={{ background: theme.pop }}>
            {dt.toLocaleDateString("en-US", { month: "long" })}
          </div>
          <div className="text-7xl font-bold leading-none" style={{ ...D, paddingTop: 10 }}>{day}</div>
          <div className="pb-3 text-sm font-semibold">{dt.toLocaleDateString("en-US", { weekday: "long" })}</div>
        </motion.div>
        <Reveal delay={1.2} className="mt-8 text-lg font-semibold">
          You sat down, and you just didn&apos;t stop. You focused for
        </Reveal>
        <SlotNumber value={dur} delay={1.5} className="mt-1 font-bold tracking-tighter" style={{ ...D, fontSize: hugeSize(dur.replace(/\s/g, "")), color: theme.accent }} />
        <Reveal delay={2.4} className="mt-2 text-lg font-semibold">
          across {d.best_day.sessions} sessions. In one day.
        </Reveal>
        <Sticker delay={2.9} rotate={-4} className="mt-4 rounded-full bg-white px-4 py-2 text-base font-bold text-[#ff3d7f]">
          I&apos;m so proud of you.
        </Sticker>
      </div>
      <Sticker delay={3} rotate={2} className="self-start rounded-2xl px-4 py-3" style={{ background: theme.pop, color: "#fff" }}>
        <div className="text-xs font-bold uppercase tracking-widest opacity-80">Longest single session</div>
        <div className="text-3xl font-bold" style={D}>{fmtDuration(d.totals.longest_session_minutes)}</div>
        {d.highlights?.big_days > 0 && (
          <div className="mt-1 text-xs font-semibold opacity-80">
            + {d.highlights.big_days} {d.highlights.big_days === 1 ? "day" : "days"} you went 4 hours or more
          </div>
        )}
      </Sticker>
    </Slide>
  );
}

// =============================================================== STREAK

function dayKey(dt) {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function HalfYear({ year, firstMonth, byDate, max, accent, delay, streak }) {
  const start = new Date(year, firstMonth, 1);
  const end = new Date(year, firstMonth + 6, 1);
  const lead = (start.getDay() + 6) % 7;
  const cells = Array(lead).fill(null);
  for (let dt = new Date(start); dt < end; dt.setDate(dt.getDate() + 1)) {
    const k = dayKey(dt);
    cells.push({ m: byDate.get(k) ?? 0, inStreak: streak.start && k >= streak.start && k <= streak.end });
  }
  const weeks = Math.ceil(cells.length / 7);
  return (
    <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)`, gridTemplateRows: "repeat(7, auto)", gridAutoFlow: "column" }}>
      {cells.map((c, i) => (
        <motion.span
          key={i}
          className="aspect-square rounded-[3px]"
          style={{
            background: !c ? "transparent" : c.inStreak ? "#ffe45c" : c.m > 0 ? accent : "rgba(255,255,255,0.08)",
            opacity: c && c.m > 0 && !c.inStreak ? 0.3 + 0.7 * Math.sqrt(c.m / max) : 1,
            boxShadow: c?.inStreak ? "0 0 8px #ffe45c" : undefined,
          }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 18, delay: delay + Math.floor(i / 7) * 0.035 }}
        />
      ))}
    </div>
  );
}

function Streak({ d, theme }) {
  const s = d.streak;
  const byDate = new Map(d.calendar.map(([date, m]) => [date, m]));
  const max = Math.max(...d.calendar.map(([, m]) => m), 1);
  return (
    <Slide theme={theme} decor={<MorphBlob size={300} color="#065f46" className="-right-28 -top-24" />}>
      <Kicker color={theme.accent}>Showing up</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.4rem] font-bold leading-[1] tracking-tight">
        You showed up on
      </SplitText>
      <div className="flex items-baseline gap-3">
        <SlotNumber value={d.totals.active_days} delay={0.5} className="font-bold tracking-tighter" style={{ ...D, fontSize: "4.5rem", color: theme.accent }} />
        <SplitText delay={1.2} className="text-[2.4rem] font-bold">days</SplitText>
      </div>
      <div className="flex flex-1 flex-col justify-center space-y-4">
        {[0, 6].map((m, i) => (
          <div key={m}>
            <div className="mb-1.5 text-xs uppercase tracking-widest opacity-60">{m === 0 ? "Jan – Jun" : "Jul – Dec"}</div>
            <HalfYear year={d.year} firstMonth={m} byDate={byDate} max={max} accent={theme.accent} delay={1 + i * 0.7} streak={s} />
          </div>
        ))}
      </div>
      <Sticker delay={2.8} rotate={-2} className="rounded-2xl bg-[#ffe45c] p-4 text-[#0f2e22]">
        <div className="flex items-baseline gap-2">
          <motion.span className="text-2xl" animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 0.8, repeat: Infinity, delay: 3.2 }}>
            🔥
          </motion.span>
          <span className="text-4xl font-bold" style={D}>{s.longest_in_year}</span>
          <span className="text-base font-bold">day streak</span>
        </div>
        {s.start && (
          <div className="text-sm font-semibold opacity-80">
            your longest this year · {fmtDate(s.start, { month: "short", day: "numeric" })} → {fmtDate(s.end, { month: "short", day: "numeric" })}
          </div>
        )}
      </Sticker>
    </Slide>
  );
}

// =============================================================== LABELS

function Labels({ d, theme }) {
  const [top, ...rest] = d.labels;
  const maxM = top.minutes || 1;
  return (
    <Slide
      theme={theme}
      decor={<Marquee text="TOP SUBJECTS ✦ " className="top-[4%] text-6xl" outline color={theme.fg} speed={18} rotate={-4} style={{ opacity: 0.12 }} />}
    >
      <Kicker>Your top subjects</Kicker>
      {/* #1 gets the big treatment, like Spotify's top song */}
      <div className="relative mt-4">
        <motion.div
          className="absolute -left-2 -top-6 text-[9rem] font-bold leading-none"
          style={{ ...D, WebkitTextStroke: `3px ${theme.fg}`, color: "transparent" }}
          initial={{ x: -80, opacity: 0 }}
          animate={{ x: 0, opacity: 0.9 }}
          transition={{ ...SPRING, delay: 0.3 }}
        >
          1
        </motion.div>
        <div className="relative pl-20 pt-6">
          <SplitText delay={0.6} className="text-[2.4rem] font-bold leading-[1] tracking-tight">
            {top.name}
          </SplitText>
          <Reveal delay={1} className="mt-2 text-sm font-semibold">
            {fmtDuration(top.minutes)} · {top.sessions} sessions
            {top.share >= 0.15 ? ` · ${fmtPct(top.share)} of all your focus` : ""}
          </Reveal>
        </div>
      </div>
      <ol className="mt-8 flex flex-1 flex-col justify-center gap-3">
        {rest.map((l, i) => (
          <motion.li
            key={l.name}
            className="relative overflow-hidden rounded-xl bg-black/[0.06] px-4 py-3"
            initial={{ x: 300, opacity: 0, rotate: 4 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            transition={{ ...SPRING, delay: 1.4 + i * 0.25 }}
          >
            <motion.span
              className="absolute inset-y-0 left-0"
              style={{ background: theme.pop, opacity: 0.35 }}
              initial={{ width: 0 }}
              animate={{ width: `${(l.minutes / maxM) * 100}%` }}
              transition={{ duration: 1, delay: 1.8 + i * 0.25, ease: EASE }}
            />
            <div className="relative flex items-center gap-4">
              <span className="w-6 text-2xl font-bold" style={D}>{i + 2}</span>
              <span className="min-w-0 flex-1 truncate text-lg font-bold">{l.name}</span>
              <span className="text-sm font-semibold">{fmtDuration(l.minutes)}</span>
            </div>
          </motion.li>
        ))}
      </ol>
    </Slide>
  );
}

// =============================================================== SOUNDS

function Vinyl({ accent }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto h-60 w-60">
      <motion.div
        className="absolute inset-0"
        initial={{ x: -200, rotate: -180 }}
        animate={{ x: 0, rotate: reduce ? 0 : [0, 360] }}
        transition={{
          x: { ...SPRING, delay: 0.3 },
          rotate: { duration: 2.4, repeat: Infinity, ease: "linear", delay: 0.3 },
        }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-2xl">
          <circle cx="50" cy="50" r="49" fill="#0a0a0a" />
          {[44, 40, 36, 32, 28, 24].map((r) => (
            <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#2a2a2a" strokeWidth="0.6" />
          ))}
          <path d="M20 30 A 35 35 0 0 1 50 15" stroke="rgba(255,255,255,0.25)" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="50" r="17" fill={accent} />
          <circle cx="50" cy="50" r="2.2" fill="#0a0a0a" />
        </svg>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <Image src={pomoYay} alt="" width={44} height={44} />
        </div>
      </motion.div>
      {/* tone arm swings onto the record */}
      <motion.div
        className="absolute -right-4 -top-2 h-32 w-2 rounded-full bg-[#d4d4d8]"
        style={{ originX: 0.5, originY: 0 }}
        initial={{ rotate: -40 }}
        animate={{ rotate: 22 }}
        transition={{ ...SPRING, delay: 1 }}
      >
        <span className="absolute -bottom-1 -left-1.5 h-5 w-5 rounded-sm bg-[#a1a1aa]" />
      </motion.div>
    </div>
  );
}

function Equalizer({ color, bars = 16 }) {
  return (
    <div className="flex h-12 items-end justify-center gap-1" aria-hidden>
      {Array.from({ length: bars }, (_, i) => (
        <motion.span
          key={i}
          className="w-1.5 rounded-full"
          style={{ background: color }}
          animate={{ height: ["20%", `${40 + ((i * 37) % 60)}%`, "35%", "100%", "20%"] }}
          transition={{ duration: 1 + (i % 5) * 0.15, repeat: Infinity, ease: "easeInOut", delay: i * 0.05 }}
        />
      ))}
    </div>
  );
}

function Sounds({ d, theme }) {
  const [top, ...rest] = d.sounds;
  return (
    <Slide theme={theme} decor={<Marquee text="ON REPEAT ✦ " className="top-[44%] text-7xl" outline color={theme.accent} speed={12} rotate={-8} style={{ opacity: 0.2 }} />}>
      <Kicker color={theme.accent}>Your focus soundtrack</Kicker>
      <div className="flex flex-1 flex-col justify-center">
        <Vinyl accent={theme.accent} />
        <Reveal delay={1.4} className="mt-6 text-center text-sm font-semibold uppercase tracking-[0.25em] opacity-80">
          On repeat all year
        </Reveal>
        <SplitText delay={1.6} className="mt-1 text-center text-[2.6rem] font-bold leading-[1] tracking-tight" style={{ color: theme.accent }}>
          {top.name}
        </SplitText>
        <Reveal delay={2} className="mt-2 text-center text-base">
          {fmtDuration(top.minutes)} of focus with it playing
        </Reveal>
        <Reveal delay={2.2} className="mt-3">
          <Equalizer color={theme.pop} />
        </Reveal>
      </div>
      {rest.map((s, i) => (
        <Reveal key={s.name} delay={2.6 + i * 0.25} className="mt-2 flex items-center justify-between rounded-xl bg-white/5 px-4 py-3">
          <span className="truncate">
            <span className="mr-3 opacity-50">{i + 2}</span>
            {s.name}
          </span>
          <span className="text-sm opacity-70">{fmtDuration(s.minutes)}</span>
        </Reveal>
      ))}
    </Slide>
  );
}

// ================================================================ BUDDY

function Avatar({ user, size = 104, ring }) {
  const initial = (user?.name || user?.username || "?").trim()[0]?.toUpperCase();
  return (
    <div
      className="flex items-center justify-center overflow-hidden rounded-full bg-white/25 text-4xl font-bold"
      style={{ width: size, height: size, boxShadow: `0 0 0 5px ${ring}` }}
    >
      {user?.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatar_url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span style={D}>{initial}</span>
      )}
    </div>
  );
}

function Buddy({ d, theme }) {
  const b = d.buddy;
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Marquee text="BETTER TOGETHER ✦ " className="top-[16%] text-6xl" outline color={theme.accent} speed={16} rotate={-6} style={{ opacity: 0.22 }} />
          <MorphBlob size={280} color="#8b5cf6" className="-bottom-20 -left-24" />
        </>
      }
    >
      <Kicker color={theme.accent}>Your focus buddy</Kicker>
      <div className="relative flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative flex items-center">
          <motion.div initial={{ x: -220, rotate: -40 }} animate={{ x: 14, rotate: -6 }} transition={{ type: "spring", stiffness: 140, damping: 12, delay: 0.3 }}>
            <Avatar user={d.user} ring={theme.bg} />
          </motion.div>
          <motion.div initial={{ x: 220, rotate: 40 }} animate={{ x: -14, rotate: 6 }} transition={{ type: "spring", stiffness: 140, damping: 12, delay: 0.3 }}>
            <Avatar user={b} ring={theme.bg} />
          </motion.div>
          <Confetti colors={[theme.pop, theme.accent, "#fff"]} count={20} delay={0.75} />
        </div>
        <SplitText delay={1.1} className="mt-8 text-[2.6rem] font-bold leading-none tracking-tight">
          {`You & ${firstName(b)}`}
        </SplitText>
        <Reveal delay={1.5} className="mt-3 max-w-xs text-lg font-semibold opacity-90">
          had timers running at the exact same time for
        </Reveal>
        <SlotNumber value={fmtDuration(b.shared_minutes)} delay={1.8} className="mt-2 font-bold tracking-tighter" style={{ ...D, fontSize: "4rem", color: theme.pop }} />
        <Reveal delay={2.8} className="mt-3 text-sm opacity-80">
          Studying together, apart.
        </Reveal>
      </div>
    </Slide>
  );
}

// ================================================================= RANK

function Rank({ d, theme }) {
  const r = d.rank;
  const usePosition = r.cohort_size < 100 && r.position != null;
  const big = usePosition ? `#${r.position}` : `top ${r.top_percent}%`;
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Marquee text="TOP FOCUSER ✦ " className="top-[10%] text-6xl" color={theme.accent} speed={10} rotate={-6} style={{ opacity: 0.18 }} />
          <Marquee text="TOP FOCUSER ✦ " className="bottom-[12%] text-6xl" outline color={theme.pop} speed={10} reverse rotate={-6} style={{ opacity: 0.35 }} />
        </>
      }
    >
      <Kicker color={theme.accent}>Among every Pomopal focuser</Kicker>
      <motion.div
        className="relative flex flex-1 flex-col justify-center"
        animate={{ x: [0, -10, 10, -6, 6, 0] }}
        transition={{ duration: 0.45, delay: 1.05 }}
      >
        <Reveal delay={0.3} className="text-2xl font-semibold">
          {usePosition ? "You finished" : "You were in the"}
        </Reveal>
        <motion.div
          className="font-bold leading-none tracking-tighter"
          style={{
            ...D,
            fontSize: usePosition ? "10rem" : "6rem",
            background: `linear-gradient(90deg, ${theme.accent}, ${theme.pop})`,
            WebkitBackgroundClip: "text",
            color: "transparent",
          }}
          initial={{ scale: 4, opacity: 0, rotate: -20 }}
          animate={{ scale: 1, opacity: 1, rotate: -4 }}
          transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.7 }}
        >
          {big}
        </motion.div>
        <Confetti colors={[theme.accent, theme.pop, "#fff", "#7cc6ff"]} delay={1.05} />
        <Reveal delay={1.6} className="mt-4 text-lg font-semibold opacity-90">
          out of {fmtNumber(r.cohort_size)} people who focused with Pomopal in {d.year}
          {usePosition && r.position === 1 ? ". Nobody focused more." : "."}
        </Reveal>
      </motion.div>
      <Reveal delay={2.2} className="rounded-2xl bg-white/5 p-4 text-sm opacity-90">
        Together the community logged <b>{fmtNumber(d.community.total_hours)} hours</b>. The typical focuser did{" "}
        {fmtHours(d.community.median_hours)} hours. You did <b>{fmtHours(d.totals.focus_hours)}</b>.
      </Reveal>
    </Slide>
  );
}

// =============================================================== GROWTH

function Growth({ d, theme }) {
  const g = d.growth;
  const up = g.change_pct >= 0;
  const pct = `${up ? "+" : "−"}${Math.round(Math.abs(g.change_pct) * 100)}%`;
  return (
    <Slide theme={theme} decor={<Burst size={240} color={theme.pop} className="-right-20 -top-10" />}>
      <Kicker>Versus {d.year - 1}</Kicker>
      <SplitText delay={0.2} className="mt-3 text-[2.2rem] font-bold leading-[1]">
        {up ? "You leveled up." : "A quieter year. That's okay."}
      </SplitText>
      <div className="flex flex-1 flex-col justify-center">
        <SlotNumber value={pct} delay={0.6} className="font-bold tracking-tighter" style={{ ...D, fontSize: hugeSize(pct) }} />
        <svg viewBox="0 0 300 120" className="mt-6 w-full overflow-visible">
          <motion.path
            d={up ? "M10 100 C 90 100, 150 80, 200 50 S 270 15, 290 12" : "M10 20 C 90 20, 150 50, 200 70 S 270 95, 290 100"}
            fill="none"
            stroke={theme.fg}
            strokeWidth="8"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.4, delay: 1.4, ease: EASE }}
          />
          <motion.circle cx="290" cy={up ? 12 : 100} r="12" fill={theme.accent} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...SPRING, delay: 2.7 }} />
          <circle cx="10" cy={up ? 100 : 20} r="8" fill={theme.fg} />
        </svg>
        <div className="mt-2 flex justify-between text-sm font-bold">
          <span>
            {d.year - 1}: {fmtHours(g.prev_year_minutes / 60)}h
          </span>
          <span>
            {d.year}: {fmtHours(d.totals.focus_hours)}h
          </span>
        </div>
      </div>
    </Slide>
  );
}

// ============================================================ ARCHETYPE

function Archetype({ d, theme }) {
  const a = d.archetype;
  return (
    <Slide
      theme={theme}
      decor={
        <>
          <Burst size={420} color="#2a1450" points={20} style={{ left: "50%", top: "50%", marginLeft: -210, marginTop: -260 }} speed={50} />
          <Marquee text="WHO ARE YOU? ✦ " className="top-[8%] text-5xl" outline color={theme.accent} speed={14} rotate={-5} style={{ opacity: 0.3 }} />
        </>
      }
    >
      <Kicker color={theme.accent}>Your focus personality</Kicker>
      <div className="flex flex-1 flex-col items-center justify-center text-center" style={{ perspective: 1000 }}>
        {/* face-down card flips over to reveal you */}
        <motion.div
          className="relative h-72 w-56"
          style={{ transformStyle: "preserve-3d" }}
          initial={{ rotateY: 0, scale: 0.6, y: 40 }}
          animate={{ rotateY: 180, scale: 1, y: 0 }}
          transition={{ rotateY: { duration: 1.1, delay: 1.2, ease: [0.6, 0, 0.2, 1] }, scale: { ...SPRING, delay: 0.2 }, y: { ...SPRING, delay: 0.2 } }}
        >
          <div
            className="absolute inset-0 flex items-center justify-center rounded-3xl text-8xl font-bold"
            style={{ ...D, backfaceVisibility: "hidden", background: `repeating-linear-gradient(45deg, ${theme.accent}, ${theme.accent} 14px, #ff4fa3 14px, #ff4fa3 28px)`, color: theme.bg }}
          >
            ?
          </div>
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-white p-4 text-[#140b2b] shadow-[0_0_60px_rgba(255,122,198,0.6)]"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <Image src={pomoSuper} alt="" width={120} height={120} className="rounded-2xl" />
            <div className="mt-3 text-[1.7rem] font-bold leading-tight" style={D}>
              {a.title}
            </div>
          </div>
        </motion.div>
        <Reveal delay={2.5} className="mt-6 max-w-xs text-lg font-semibold">
          {a.blurb}
        </Reveal>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {a.traits.map((t, i) => (
            <Sticker
              key={t}
              delay={2.9 + i * 0.2}
              rotate={[-4, 3, -2][i % 3]}
              className="rounded-full px-3 py-1 text-sm font-bold"
              style={{ background: [theme.accent, theme.pop, "#fff"][i % 3], color: theme.bg }}
            >
              {t}
            </Sticker>
          ))}
        </div>
      </div>
    </Slide>
  );
}

// ============================================================== SUMMARY

const TILE_COLORS = ["#c6f432", "#ff4fa3", "#7cc6ff", "#ffb020", "#a78bfa", "#4ff0a3"];

function Summary({ d, theme, onReplay, onShare, onSave }) {
  const stats = [
    ["Top subject", d.labels[0]?.name ?? "—"],
    ["Peak hour", hourLabel(d.chronotype.peak_hour)],
    ["Top month", d.top_month.name],
    ["Longest streak", `${d.streak.longest_in_year} days`],
    ["Break style", d.breaks?.style.label.replace(/^The /, "") ?? fmtNumber(d.totals.sessions)],
    ["Top sound", d.sounds[0]?.name ?? "Silence"],
  ];
  return (
    <Slide theme={theme} decor={<Burst size={380} color="#2a1450" points={18} className="-right-32 -top-24" speed={40} />}>
      <motion.div
        className="relative mt-1 flex flex-1 flex-col overflow-hidden rounded-[2rem] p-5"
        style={{ background: "linear-gradient(160deg,#2a1b4d,#120a24)", border: "1px solid rgba(255,255,255,0.14)" }}
        initial={{ opacity: 0, y: 120, rotate: -8, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, rotate: -1.5, scale: 1 }}
        transition={{ type: "spring", stiffness: 140, damping: 14 }}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: theme.accent }}>
            Pomopal Wrapped {d.year}
          </span>
          <motion.div animate={{ rotate: [0, -10, 10, 0] }} transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 2 }}>
            <Image src={pomoYay} alt="" width={36} height={36} />
          </motion.div>
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          <SlotNumber value={fmtHours(d.totals.focus_hours)} delay={0.4} className="font-bold tracking-tighter" style={{ ...D, fontSize: "4.2rem" }} />
          <span className="text-xl font-bold opacity-70">hours</span>
        </div>
        <Sticker delay={1.2} rotate={-3} className="mt-1 self-start rounded-full px-3 py-1 text-sm font-bold" style={{ background: theme.pop, color: "#fff" }}>
          {d.archetype.title}
        </Sticker>
        <div className="mt-4 grid flex-1 grid-cols-2 content-start gap-2">
          {stats.map(([label, value], i) => (
            <motion.div
              key={label}
              className="rounded-xl px-3 py-2.5 text-[#120a24]"
              style={{ background: TILE_COLORS[i] }}
              initial={{ opacity: 0, scale: 0.5, rotate: i % 2 ? 6 : -6 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ ...SPRING, delay: 1.4 + i * 0.12 }}
            >
              <div className="text-[10px] font-bold uppercase tracking-widest opacity-70">{label}</div>
              <div className="truncate text-base font-bold" style={D}>{value}</div>
            </motion.div>
          ))}
        </div>
        <div className="mt-3 text-xs opacity-50">pomopal.lol/wrapped</div>
      </motion.div>
      <div className="mt-4 grid grid-cols-3 gap-2" data-no-nav data-no-capture>
        <motion.button
          type="button"
          onClick={onReplay}
          whileTap={{ scale: 0.94 }}
          className="rounded-full border-2 border-white/30 py-3 font-bold transition hover:bg-white/10"
        >
          Replay
        </motion.button>
        <motion.button
          type="button"
          onClick={onSave}
          whileTap={{ scale: 0.94 }}
          className="rounded-full border-2 border-white/30 py-3 font-bold transition hover:bg-white/10"
        >
          Save
        </motion.button>
        <motion.button
          type="button"
          onClick={onShare}
          whileTap={{ scale: 0.94 }}
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ duration: 1.6, repeat: Infinity, delay: 2.5 }}
          className="rounded-full py-3 font-bold text-black"
          style={{ background: theme.accent }}
        >
          Share
        </motion.button>
      </div>
    </Slide>
  );
}

// ============================================================= ASSEMBLY

/** Ordered slide list; slides whose data is missing are skipped. */
export function buildSlides(d) {
  const has = {
    labels: d.labels?.length > 0,
    sounds: d.sounds?.length > 0,
    buddy: !!d.buddy,
    rank: d.rank?.cohort_size >= 10 && (d.rank?.top_percent <= 50 || d.rank?.position <= 3),
    growth: d.growth?.prev_year_minutes >= 60 && d.growth?.change_pct != null,
    streak: d.calendar?.length > 0,
    breaks: !!d.breaks && breakFacts(d.breaks).length >= 2,
    sitting: d.sittings?.longest?.pomodoros >= 2,
    monthBests: (d.highlights?.month_bests?.filter(Boolean).length ?? 0) >= 3,
    bestWeek: d.highlights?.best_week?.days?.length === 7 && d.highlights.best_week.minutes >= 60,
    comeback: d.highlights?.comeback?.gap_days >= 5,
  };
  return [
    { key: "intro", C: Intro, ms: 6500 },
    { key: "hours", C: Hours, ms: 9000 },
    { key: "sessions", C: Sessions, ms: 8000 },
    has.breaks && { key: "breaks", C: Breaks, ms: 10000 },
    has.sitting && { key: "sitting", C: Sitting, ms: 9000 },
    { key: "months", C: Months, ms: 8000 },
    has.monthBests && { key: "monthBests", C: MonthBests, ms: 9000 },
    has.bestWeek && { key: "bestWeek", C: BestWeek, ms: 9000 },
    { key: "clock", C: Clock, ms: 9000 },
    { key: "heatmap", C: Heatmap, ms: 8000 },
    { key: "bestDay", C: BestDay, ms: 8500 },
    has.comeback && { key: "comeback", C: Comeback, ms: 9500 },
    has.streak && { key: "streak", C: Streak, ms: 9000 },
    has.labels && { key: "labels", C: Labels, ms: 9000 },
    has.sounds && { key: "sounds", C: Sounds, ms: 8500 },
    has.buddy && { key: "buddy", C: Buddy, ms: 8000 },
    has.rank && { key: "rank", C: Rank, ms: 8000 },
    has.growth && { key: "growth", C: Growth, ms: 7500 },
    { key: "archetype", C: Archetype, ms: 9500 },
    { key: "summary", C: Summary, ms: null },
  ]
    .filter(Boolean)
    .map((s) => ({ ...s, theme: THEMES[s.key] }));
}
